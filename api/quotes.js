export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');

  const OUNCE = 31.1034768;
  const ASSAYS = [375, 500, 583, 585, 750, 850, 900, 958, 999];
  const calcAssays = (g, r) => {
    const prices = {};
    ASSAYS.forEach((f) => { prices[f] = Math.round(((g * r) / OUNCE) * (f / 1000)); });
    return prices;
  };

  let debugInfo = {};

  try {
    const [goldRes, rubRes] = await Promise.all([
      fetch('https://informers.forexpf.ru/js/legacy/commod/017864523.js', {
        headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://www.profinance.ru/' }
      }),
      fetch('https://informers.forexpf.ru/export/euusrub.js', {
        headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://www.profinance.ru/' }
      })
    ]);

    const goldText = await goldRes.text();
    const rubText = await rubRes.text();

    debugInfo = {
      goldStatus: goldRes.status,
      rubStatus: rubRes.status,
      goldSample: goldText.slice(0, 300),
      rubSample: rubText.slice(0, 300)
    };

    const extract = (text, id) => {
      const regex = new RegExp(`['"]${id}['"]\\)\\.(?:innerHTML|textContent)\\s*=\\s*['"]([\\d.,\\s\\u00a0]+)['"]`);
      const match = text.match(regex);
      return match ? parseFloat(match[1].replace(/[\s\u00a0]/g, '').replace(',', '.')) : null;
    };

    const gBid = extract(goldText, 'cgoldb');
    const gAsk = extract(goldText, 'cgolda');
    const rBid = extract(rubText, 'usdrubbid');
    const rAsk = extract(rubText, 'usdrubask');

    if (gBid > 0 && gAsk > 0 && rBid > 0 && rAsk > 0) {
      const goldUsd = (gBid + gAsk) / 2;
      const usdRub = (rBid + rAsk) / 2;
      return res.status(200).json({
        ok: true,
        source: 'profinance',
        timestamp: Date.now(),
        xau_usd: Number(goldUsd.toFixed(2)),
        usd_rub: Number(usdRub.toFixed(2)),
        prices: calcAssays(goldUsd, usdRub)
      });
    }
    throw new Error('Parse mismatch');
  } catch (err) {
    const [fbGold, fbRub] = await Promise.all([
      fetch('https://api.gold-api.com/price/XAU'),
      fetch('https://www.cbr-xml-daily.ru/daily_json.js')
    ]);
    const goldUsd = Number((await fbGold.json()).price);
    const usdRub = Number((await fbRub.json())?.Valute?.USD?.Value);

    const payload = {
      ok: true,
      source: 'fallback_cbr',
      timestamp: Date.now(),
      xau_usd: Number(goldUsd.toFixed(2)),
      usd_rub: Number(usdRub.toFixed(2)),
      prices: calcAssays(goldUsd, usdRub)
    };
    if (req.query.debug === '1') payload.debug = debugInfo;
    return res.status(200).json(payload);
  }
}
