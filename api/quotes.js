export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const withHistory = req.query.history === '1';
  res.setHeader('Cache-Control', withHistory ? 's-maxage=300, stale-while-revalidate=600' : 's-maxage=5, stale-while-revalidate=10');

  const OUNCE = 31.1034768;
  const ASSAYS = [375, 500, 583, 585, 750, 850, 900, 958, 999];

  const calcAssays = (goldUsd, usdRub) => {
    const prices = {};
    ASSAYS.forEach((f) => {
      prices[f] = Math.round(((goldUsd * usdRub) / OUNCE) * (f / 1000));
    });
    return prices;
  };

  try {
    // 1. Текущие котировки: золото, серебро и живой межбанк USD/RUB
    const [goldRes, silverRes, fxRes] = await Promise.all([
      fetch('https://api.gold-api.com/price/XAU'),
      fetch('https://api.gold-api.com/price/XAG'),
      fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json')
    ]);

    const [goldJson, silverJson, fxJson] = await Promise.all([
      goldRes.json(),
      silverRes.json(),
      fxRes.json()
    ]);

    const goldUsd = Number(goldJson?.price);
    const silverUsd = Number(silverJson?.price);
    let usdRub = Number(fxJson?.usd?.rub);
    let source = 'live_interbank';

    if (!(usdRub > 0)) {
      const cbrRes = await fetch('https://www.cbr-xml-daily.ru/daily_json.js');
      const cbrJson = await cbrRes.json();
      usdRub = Number(cbrJson?.Valute?.USD?.Value);
      source = 'fallback_cbr';
    }

    if (!(goldUsd > 0 && usdRub > 0)) {
      throw new Error('Invalid quote values');
    }

    const payload = {
      ok: true,
      source,
      timestamp: Date.now(),
      xau_usd: Number(goldUsd.toFixed(2)),
      xag_usd: silverUsd > 0 ? Number(silverUsd.toFixed(2)) : null,
      usd_rub: Number(usdRub.toFixed(2)),
      prices: calcAssays(goldUsd, usdRub)
    };

    // 2. Если запрошена история (?history=1) — собираем 30 дней золота и доллара на сервере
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

      // Добавляем актуальную сегодняшнюю точку в конец массива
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
