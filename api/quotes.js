export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');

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
    // 1. Запрашиваем спот золота и рыночный курс USD/RUB через быстрый CDN-фид
    const [goldRes, fxRes] = await Promise.all([
      fetch('https://api.gold-api.com/price/XAU'),
      fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json')
    ]);

    const goldJson = await goldRes.json();
    const fxJson = await fxRes.json();

    const goldUsd = Number(goldJson?.price);
    let usdRub = Number(fxJson?.usd?.rub);
    let source = 'live_interbank';

    // 2. Если основной валютный фид временно недоступен — подстраховываемся ЦБ РФ
    if (!(usdRub > 0)) {
      const cbrRes = await fetch('https://www.cbr-xml-daily.ru/daily_json.js');
      const cbrJson = await cbrRes.json();
      usdRub = Number(cbrJson?.Valute?.USD?.Value);
      source = 'fallback_cbr';
    }

    if (goldUsd > 0 && usdRub > 0) {
      return res.status(200).json({
        ok: true,
        source,
        timestamp: Date.now(),
        xau_usd: Number(goldUsd.toFixed(2)),
        usd_rub: Number(usdRub.toFixed(2)),
        prices: calcAssays(goldUsd, usdRub)
      });
    }

    throw new Error('Invalid quote values');
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: err.message
    });
  }
}
