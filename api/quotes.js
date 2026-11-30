export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Кэшируем на edge-сети Vercel на 5 секунд, чтобы не спамить источник при наплыве посетителей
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
    // 1. Основной источник: ProFinance (как в TV-версии)
    const [goldRes, rubRes] = await Promise.all([
      fetch('https://informers.forexpf.ru/js/legacy/commod/017864523.js', {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://www.profinance.ru/'
        }
      }),
      fetch('https://informers.forexpf.ru/export/euusrub.js', {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://www.profinance.ru/'
        }
      })
    ]);

    if (goldRes.ok && rubRes.ok) {
      const goldText = await goldRes.text();
      const rubText = await rubRes.text();

      const extract = (text, id) => {
        const regex = new RegExp(`['"]${id}['"]\\)\\.(?:innerHTML|textContent)\\s*=\\s*['"]([\\d.,\\s\\u00a0]+)['"]`);
        const match = text.match(regex);
        if (!match) return null;
        return parseFloat(match[1].replace(/[\s\u00a0]/g, '').replace(',', '.'));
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
    }

    throw new Error('ProFinance parse failed, switching to fallback');
  } catch (primaryErr) {
    // 2. Резервный источник (если ProFinance заблокировал IP дата-центра)
    try {
      const [fbGold, fbRub] = await Promise.all([
        fetch('https://api.gold-api.com/price/XAU'),
        fetch('https://www.cbr-xml-daily.ru/daily_json.js')
      ]);

      const goldJson = await fbGold.json();
      const rubJson = await fbRub.json();

      const goldUsd = Number(goldJson.price);
      const usdRub = Number(rubJson?.Valute?.USD?.Value);

      if (goldUsd > 0 && usdRub > 0) {
        return res.status(200).json({
          ok: true,
          source: 'fallback_cbr',
          timestamp: Date.now(),
          xau_usd: Number(goldUsd.toFixed(2)),
          usd_rub: Number(usdRub.toFixed(2)),
          prices: calcAssays(goldUsd, usdRub)
        });
      }
    } catch (fallbackErr) {
      return res.status(502).json({
        ok: false,
        error: 'Both primary and fallback sources failed',
        details: fallbackErr.message
      });
    }
  }
}
