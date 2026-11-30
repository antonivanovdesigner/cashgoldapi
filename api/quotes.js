export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const withHistory = req.query.history === '1';
  res.setHeader(
    'Cache-Control',
    withHistory ? 's-maxage=300, stale-while-revalidate=600' : 's-maxage=5, stale-while-revalidate=10'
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

  // Надёжное получение живого межбанка USD/RUB с каскадом зеркал
  const getUsdRub = async () => {
    const fxSources = [
      {
        url: 'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json',
        parse: (j) => Number(j?.usd?.rub)
      },
      {
        url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json',
        parse: (j) => Number(j?.usd?.rub)
      },
      {
        url: 'https://open.er-api.com/v6/latest/USD',
        parse: (j) => Number(j?.rates?.RUB)
      }
    ];

    for (const src of fxSources) {
      try {
        const r = await fetch(src.url);
        if (!r.ok) continue;
        const j = await r.json();
        const rate = src.parse(j);
        if (rate > 0) {
          return { usdRub: rate, source: 'live_interbank' };
        }
      } catch (e) {
        // Идём к следующему зеркалу
      }
    }

    // Самый последний резерв — курс ЦБ РФ
    const cbrRes = await fetch('https://www.cbr-xml-daily.ru/daily_json.js');
    const cbrJson = await cbrRes.json();
    return {
      usdRub: Number(cbrJson?.Valute?.USD?.Value),
      source: 'fallback_cbr'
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
    const { usdRub, source } = fxData;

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

    // Если запрошена история (?history=1) — собираем 30 дней золота и доллара
