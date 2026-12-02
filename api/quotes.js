export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const withHistory = req.query?.history === '1';
  res.setHeader(
    'Cache-Control',
    withHistory
      ? 'public, s-maxage=300, stale-while-revalidate=600'
      : 'public, s-maxage=5, stale-while-revalidate=15'
  );

  const OUNCE = 31.1034768;
  const ASSAYS = [375, 500, 583, 585, 750, 850, 900, 958, 999];

  const calcAssays = (goldUsd, usdRub) => {
    const prices = {};
    ASSAYS.forEach((f) => {
      prices[f] = Math.round(((goldUsd * usdRub) / OUNCE) * (f / 1000));
    });
    return prices;
  };

  const fetchJsonWithTimeout = async (url, timeoutMs = 4000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const r = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; CashGoldBot/1.0)',
          'Accept': 'application/json,text/plain,*/*'
        }
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } finally {
      clearTimeout(timer);
    }
  };

  const getMetalPrice = async (symbol) => {
    try {
      const j = await fetchJsonWithTimeout(`https://api.gold-api.com/price/${symbol}`, 4000);
      const val = Number(j?.price);
      if (val > 0) return val;
    } catch (e) {}

    return null;
  };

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
      }
    ];

    for (const src of fxSources) {
      try {
        const j = await fetchJsonWithTimeout(src.url, 3500);
        const rate = src.parse(j);
        if (rate > 0) {
          return { usdRub: rate, source: 'live_interbank', provider: src.name };
        }
      } catch (e) {}
    }

    try {
      const cbrJson = await fetchJsonWithTimeout('https://www.cbr-xml-daily.ru/daily_json.js', 4000);
      const rate = Number(cbrJson?.Valute?.USD?.Value);
      if (rate > 0) {
        return { usdRub: rate, source: 'fallback_cbr', provider: 'cbr' };
      }
    } catch (e) {}

    return { usdRub: null, source: 'unavailable', provider: 'none' };
  };

  try {
    const [goldSettled, silverSettled, fxSettled] = await Promise.allSettled([
      getMetalPrice('XAU'),
      getMetalPrice('XAG'),
      getUsdRub()
    ]);

    const goldUsd = goldSettled.status === 'fulfilled' ? goldSettled.value : null;
    const silverUsd = silverSettled.status === 'fulfilled' ? silverSettled.value : null;
    const fxData =
      fxSettled.status === 'fulfilled'
        ? fxSettled.value
        : { usdRub: null, source: 'unavailable', provider: 'none' };

    const usdRub = fxData.usdRub;
    const hasCore = goldUsd > 0 && usdRub > 0;

    const payload = {
      ok: Boolean(hasCore),
      source: fxData.source,
      provider: fxData.provider,
      timestamp: Date.now(),
      xau_usd: goldUsd > 0 ? Number(goldUsd.toFixed(2)) : null,
      xag_usd: silverUsd > 0 ? Number(silverUsd.toFixed(2)) : null,
      usd_rub: usdRub > 0 ? Number(usdRub.toFixed(2)) : null,
      prices: hasCore ? calcAssays(goldUsd, usdRub) : null
    };

    if (withHistory) {
      const dates = [];
      for (let i = 32; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        dates.push(d);
      }

      const [histGoldSettled, histSilverSettled, ...cbrSettled] = await Promise.allSettled([
        fetchJsonWithTimeout('https://xaus.com/api/v1/history', 4500),
        fetchJsonWithTimeout('https://xaus.com/api/v1/history?symbol=XAG', 4500),
        ...dates.map(async (d) => {
          const dateStr = [
            d.getFullYear(),
            String(d.getMonth() + 1).padStart(2, '0'),
            String(d.getDate()).padStart(2, '0')
          ].join('-');
          const [y, m, dd] = dateStr.split('-');
          const j = await fetchJsonWithTimeout(
            `https://www.cbr-xml-daily.ru/archive/${y}/${m}/${dd}/daily_json.js`,
            2500
          );
          const val = Number(j?.Valute?.USD?.Value);
          return val > 0 ? { date: dateStr, value: val } : null;
        })
      ]);

      let goldPoints = [];
      if (histGoldSettled.status === 'fulfilled' && Array.isArray(histGoldSettled.value?.points)) {
        goldPoints = histGoldSettled.value.points
          .map((p) => ({ date: p.d, value: Number(p.c) }))
          .filter((p) => p.date && p.value > 0)
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-35);
      }

      let silverPoints = [];
      if (histSilverSettled.status === 'fulfilled' && Array.isArray(histSilverSettled.value?.points)) {
        silverPoints = histSilverSettled.value.points
          .map((p) => ({ date: p.d, value: Number(p.c) }))
          .filter((p) => p.date && p.value > 0)
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-35);
      }

      const rubPoints = cbrSettled
        .filter((item) => item.status === 'fulfilled' && item.value)
        .map((item) => item.value);

      const todayStr = new Date().toISOString().slice(0, 10);

      if (goldUsd > 0) {
        if (goldPoints.length && goldPoints[goldPoints.length - 1].date === todayStr) {
          goldPoints[goldPoints.length - 1].value = payload.xau_usd;
        } else {
          goldPoints.push({ date: todayStr, value: payload.xau_usd });
        }
      }

      if (silverUsd > 0) {
        if (silverPoints.length && silverPoints[silverPoints.length - 1].date === todayStr) {
          silverPoints[silverPoints.length - 1].value = payload.xag_usd;
        } else {
          silverPoints.push({ date: todayStr, value: payload.xag_usd });
        }
      }

      if (usdRub > 0) {
        if (rubPoints.length && rubPoints[rubPoints.length - 1].date === todayStr) {
          rubPoints[rubPoints.length - 1].value = payload.usd_rub;
        } else {
          rubPoints.push({ date: todayStr, value: payload.usd_rub });
        }
      }

      payload.history = {
        gold_usd: goldPoints,
        silver_usd: silverPoints,
        usd_rub: rubPoints
      };
    }

    return res.status(hasCore ? 200 : 503).json(payload);
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: err.message
    });
  }
}
