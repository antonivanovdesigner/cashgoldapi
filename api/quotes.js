export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Полностью отключаем кэш на время проверки
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const withHistory = req.query.history === '1';
  const OUNCE = 31.1034768;
  const ASSAYS = [375, 500, 583, 585, 750, 850, 900, 958, 999];

  const calcAssays = (goldUsd, usdRub) => {
    const prices = {};
    ASSAYS.forEach((f) => {
      prices[f] = Math.round(((goldUsd * usdRub) / OUNCE) * (f / 1000));
    });
    return prices;
  };

  const debugLog = [];

  const getUsdRub = async () => {
    const fxSources = [
      {
        name: 'pages_dev',
        url: 'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json',
        parse: (j) => Number(j?.usd?.rub)
      },
      {
        name: 'jsdelivr',
        url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json',
        parse: (j) => Number(j?.usd?.rub)
      },
      {
        name: 'er_api',
        url: 'https://open.er-api.com/v6/latest/USD',
        parse: (j) => Number(j?.rates?.RUB)
      },
      {
        name: 'exchangerate_host',
        url: 'https://api.exchangerate.host/latest?base=USD&symbols=RUB',
        parse: (j) => Number(j?.rates?.RUB)
      }
    ];

    for (const src of fxSources) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const r = await fetch(src.url, {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        clearTimeout(timer);

        if (!r.ok) {
          debugLog.push(`${src.name}: HTTP ${r.status}`);
          continue;
        }
        const j = await r.json();
        const rate = src.parse(j);
        if (rate > 0) {
          debugLog.push(`${src.name}: OK (${rate})`);
          return { usdRub: rate, source: 'live_interbank', provider: src.name };
        }
        debugLog.push(`${src.name}: invalid rate`);
      } catch (e) {
        debugLog.push(`${src.name}: ${e.name || e.message}`);
      }
    }

    const cbrRes = await fetch('https://www.cbr-xml-daily.ru/daily_json.js');
    const cbrJson = await cbrRes.json();
    return {
      usdRub: Number(cbrJson?.Valute?.USD?.Value),
      source: 'fallback_cbr',
      provider: 'cbr'
    };
  };

  try {
    const [goldRes, silverRes, fxData] = await Promise.all([
      fetch('https://api.gold-api.com/price/XAU'),
      fetch('https://api.gold-api.com/price/XAG').catch(() => null),
      getUsdRub()
    ]);

    const goldJson = await goldRes.json();
    const silverJson = silverRes && silverRes.ok ? await silverRes.json() : null;

    const goldUsd = Number(goldJson?.price);
    const silverUsd = Number(silverJson?.price);
    const { usdRub, source, provider } = fxData;

    if (!(goldUsd > 0 && usdRub > 0)) {
      throw new Error('Invalid quote values');
    }

    const payload = {
      ok: true,
      source,
      provider,
      debug: debugLog,
      timestamp: Date.now(),
      xau_usd: Number(goldUsd.toFixed(2)),
      xag_usd: silverUsd > 0 ? Number(silverUsd.toFixed(2)) : null,
      usd_rub: Number(usdRub.toFixed(2)),
      prices: calcAssays(goldUsd, usdRub)
    };

    if (withHistory) {
      const dates = [];
      for (let i = 32; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        dates.push(d);
      }

      const [histGoldRes, ...cbrResults] = await Promise.all([
        fetch('https://xaus.com/api/v1/history').catch(() => null),
        ...dates.map(async (d) => {
          const dateStr = [
            d.getFullYear(),
            String(d.getMonth() + 1).padStart(2, '0'),
            String(d.getDate()).padStart(2, '0')
          ].join('-');
          const [y, m, dd] = dateStr.split('-');
          try {
            const r = await fetch(`https://www.cbr-xml-daily.ru/archive/${y}/${m}/${dd}/daily_json.js`);
            if (!r.ok) return null;
            const j = await r.json();
            return { date: dateStr, value: j?.Valute?.USD?.Value };
          } catch (e) {
            return null;
          }
        })
      ]);

      let goldPoints = [];
      if (histGoldRes && histGoldRes.ok) {
        const hJson = await histGoldRes.json();
        goldPoints = (hJson.points || [])
          .map((p) => ({ date: p.d, value: Number(p.c) }))
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-35);
      }

      const rubPoints = cbrResults.filter((x) => x && x.value > 0);
      const todayStr = new Date().toISOString().slice(0, 10);

      if (goldPoints.length) {
        if (goldPoints[goldPoints.length - 1].date === todayStr) {
          goldPoints[goldPoints.length - 1].value = payload.xau_usd;
        } else {
          goldPoints.push({ date: todayStr, value: payload.xau_usd });
        }
      }
      if (rubPoints.length) {
        if (rubPoints[rubPoints.length - 1].date === todayStr) {
          rubPoints[rubPoints.length - 1].value = payload.usd_rub;
        } else {
          rubPoints.push({ date: todayStr, value: payload.usd_rub });
        }
      }

      payload.history = {
        gold_usd: goldPoints,
        usd_rub: rubPoints
      };
    }

    return res.status(200).json(payload);
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: err.message
    });
  }
}
