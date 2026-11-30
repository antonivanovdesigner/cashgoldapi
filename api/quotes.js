export default async function handler(req, res) {
  try {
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

    const goldText = await goldRes.text();
    const rubText = await rubRes.text();

    return res.status(200).json({
      goldStatus: goldRes.status,
      rubStatus: rubRes.status,
      goldSample: goldText.slice(0, 400),
      rubSample: rubText.slice(0, 400)
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
