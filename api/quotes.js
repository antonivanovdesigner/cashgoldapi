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
  const UA = 'Mozilla/5.0 (compatible; CashGoldBot/1.0)';

  const calcAssays = (goldUsd, usdRub) => {
    const prices = {};
    ASSAYS.forEach((f) => {
      prices[f] = Math.round(((goldUsd * usdRub) / OUNCE) * (f / 1000));
    });
    return prices;
  };

  const fetchWithTimeout = async (url, timeoutMs, parse) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const r = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': UA, Accept: 'application/json,text/xml,text/plain,*/*' }
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await parse(r);
    } finally {
      clearTimeout(timer);
    }
  };
  const fetchJsonWithTimeout = (url, ms = 4000) => fetchWithTimeout(url, ms, (r) => r.json());
  const fetchTextWithTimeout = (url, ms = 5000) => fetchWithTimeout(url, ms, (r) => r.text());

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

  // ---------- История ----------
  const pad = (n) => String(n).padStart(2, '0');

  // Курс USD/RUB ЦБ РФ за период — ОДИН запрос вместо 33 параллельных
  const getCbrHistory = async (days = 45) => {
    const from = new Date(Date.now() - days * 86400000);
    const to = new Date();
    const fmt = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    const url =
      `https://www.cbr.ru/scripts/XML_dynamic.asp?date_req1=${fmt(from)}&date_req2=${fmt(to)}&VAL_NM_RQ=R01235`;
    const xml = await fetchTextWithTimeout(url, 6000);
    const points = [];
    const re = /<Record[^>]*Date="(\d{2})\.(\d{2})\.(\d{4})"[^>]*>[\s\S]*?<Value>([\d,\.]+)<\/Value>/g;
    let m;
    while ((m = re.exec(xml))) {
      const value = Number(m[4].replace(',', '.'));
      if (value > 0) points.push({ date: `${m[3]}-${m[2]}-${m[1]}`, value });
    }
    return points.sort((a, b) => a.date.localeCompare(b.date));
  };

  // Серебро XAG/USD за период (дневные закрытия). Пробуем несколько тикеров Yahoo.
  const getSilverHistory = async () => {
    const tickers = ['XAGUSD=X', 'SI=F'];
    const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
    for (const t of tickers) {
      for (const h of hosts) {
        try {
          const j = await fetchJsonWithTimeout(
            `https://${h}/v8/finance/chart/${encodeURIComponent(t)}?range=2mo&interval=1d`,
            5000
          );
          const r = j?.chart?.result?.[0];
          const ts = r?.timestamp;
          const close = r?.indicators?.quote?.[0]?.close;
          if (!Array.isArray(ts) || !Array.isArray(close)) continue;
          const pts = ts
            .map((s, i) => ({ date: new Date(s * 1000).toISOString().slice(0, 10), value: Number(close[i]) }))
            .filter((p) => p.value > 5 && p.value < 500) // серебро ~ 20–100 $/oz; отсекаем мусор
            .sort((a, b) => a.date.localeCompare(b.date));
          if (pts.length >= 5) return pts;
        } catch (e) {}
      }
    }
    return [];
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
      const [histGoldSettled, cbrSettled, histSilverSettled] = await Promise.allSettled([
        fetchJsonWithTimeout('https://xaus.com/api/v1/history', 4500),
        getCbrHistory(45),
        getSilverHistory()
      ]);

      const todayStr = new Date().toISOString().slice(0, 10);

      const upsertToday = (arr, value) => {
        if (!(value > 0)) return arr;
        if (arr.length && arr[arr.length - 1].date === todayStr) {
          arr[arr.length - 1].value = value;
        } else {
          arr.push({ date: todayStr, value });
        }
        return arr;
      };

      let goldPoints = [];
      if (histGoldSettled.status === 'fulfilled' && Array.isArray(histGoldSettled.value?.points)) {
        goldPoints = histGoldSettled.value.points
          .map((p) => ({ date: p.d, value: Number(p.c) }))
          .filter((p) => p.date && p.value > 0)
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-35);
      }

      const rubPoints = cbrSettled.status === 'fulfilled' ? cbrSettled.value : [];
      const silverPoints =
        histSilverSettled.status === 'fulfilled' ? histSilverSettled.value.slice(-35) : [];

      payload.history = {
        gold_usd: upsertToday(goldPoints, payload.xau_usd),
        usd_rub: upsertToday(rubPoints, payload.usd_rub),
        // пустой массив, если источник недоступен — фронт тогда использует запасной расчёт
        silver_usd: silverPoints.length ? upsertToday(silverPoints, payload.xag_usd) : []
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
