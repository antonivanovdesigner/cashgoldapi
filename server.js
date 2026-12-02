import http from 'node:http';
import handler from './api/quotes.js';

const PORT = Number(process.env.PORT || 3000);

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    res.end();
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (reqUrl.pathname === '/api/quotes' || reqUrl.pathname === '/') {
    const query = Object.fromEntries(reqUrl.searchParams.entries());
    const wrappedReq = Object.assign(req, { query });

    const wrappedRes = {
      statusCode: 200,
      setHeader(name, value) {
        res.setHeader(name, value);
      },
      status(code) {
        this.statusCode = code;
        res.statusCode = code;
        return this;
      },
      json(data) {
        if (!res.headersSent) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.statusCode = this.statusCode || 200;
        }
        res.end(JSON.stringify(data));
        return this;
      },
      end(body) {
        res.statusCode = this.statusCode || 200;
        res.end(body);
        return this;
      }
    };

    try {
      await handler(wrappedReq, wrappedRes);
    } catch (err) {
      if (!res.headersSent) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.statusCode = 502;
      }
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ ok: false, error: 'Not found' }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`CashGold API running on port ${PORT}`);
});
