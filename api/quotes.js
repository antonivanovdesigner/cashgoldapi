<div id="cg-tv-board">
  <style>
    #cg-tv-board {
      color-scheme: dark;
      --bg: #0b0d10;
      --panel: #15181d;
      --line: #282d35;
      --muted: #929ba7;
      --gold: #e7bc6c;
      --green: #57d3a0;
      --red: #ff777d;
      background: var(--bg);
      color: #f1f3f5;
      font-family: Arial, sans-serif;
      font-variant-numeric: tabular-nums;
      padding: 28px 32px;
      border-radius: 16px;
      max-width: 1400px;
      margin: 0 auto;
      box-sizing: border-box;
    }
    #cg-tv-board * { box-sizing: border-box; }
    #cg-tv-board header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 22px;
      gap: 12px;
      flex-wrap: wrap;
    }
    #cg-tv-board .brand {
      font-size: clamp(20px, 2.2vw, 36px);
      font-weight: 800;
      letter-spacing: -0.04em;
    }
    #cg-tv-board .brand b { color: var(--gold); }
    #cg-tv-board .sub {
      font-size: clamp(10px, 0.9vw, 14px);
      color: var(--muted);
      letter-spacing: 0.16em;
      margin-top: 5px;
    }
    #cg-tv-board .right { text-align: right; }
    #cg-tv-board .clock { font-size: clamp(19px, 2vw, 32px); font-weight: 700; }
    #cg-tv-board .date { color: var(--muted); font-size: clamp(11px, 0.9vw, 15px); }
    #cg-tv-board .kpis {
      display: grid;
      grid-template-columns: 1fr 1fr 1.1fr 1.25fr;
      gap: 14px;
    }
    #cg-tv-board .tile,
    #cg-tv-board .chart,
    #cg-tv-board .assays {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 18px 20px;
      min-width: 0;
    }
    #cg-tv-board .tile.primary {
      border-color: #9c7943;
      background: linear-gradient(130deg, #282219, #181a1d 75%);
    }
    #cg-tv-board .label {
      color: var(--muted);
      font-size: clamp(11px, 0.95vw, 15px);
      font-weight: 600;
    }
    #cg-tv-board .primary .label { color: var(--gold); }
    #cg-tv-board .value {
      font-size: clamp(23px, 2.6vw, 44px);
      font-weight: 750;
      white-space: nowrap;
      letter-spacing: -0.04em;
      margin: 10px 0 6px;
    }
    #cg-tv-board .primary .value { color: var(--gold); }
    #cg-tv-board .unit,
    #cg-tv-board .change {
      font-size: clamp(11px, 0.9vw, 14px);
      color: var(--muted);
    }
    #cg-tv-board .up { color: var(--green); }
    #cg-tv-board .down { color: var(--red); }
    #cg-tv-board .charts {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      margin: 16px 0;
    }
    #cg-tv-board .charthead {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      font-size: clamp(13px, 1.05vw, 18px);
      font-weight: 700;
      margin-bottom: 8px;
    }
    #cg-tv-board .charthead span {
      color: var(--muted);
      font-size: 0.85em;
      font-weight: 400;
    }
    #cg-tv-board .chart svg {
      display: block;
      width: 100%;
      height: 210px;
    }
    #cg-tv-board .assays { padding-top: 16px; padding-bottom: 16px; }
    #cg-tv-board .assayhead {
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: var(--muted);
      font-size: clamp(11px, 0.9vw, 14px);
      margin-bottom: 12px;
      flex-wrap: wrap;
      gap: 8px;
    }
    #cg-tv-board .assaygrid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 10px;
    }
    #cg-tv-board .assay {
      border-left: 1px solid var(--line);
      padding-left: 14px;
    }
    #cg-tv-board .assay:first-child { border: 0; padding-left: 0; }
    #cg-tv-board .assay b {
      display: block;
      font-size: clamp(16px, 1.5vw, 24px);
      margin-top: 6px;
      white-space: nowrap;
    }
    #cg-tv-board .assay.focus b,
    #cg-tv-board .assay.focus span { color: var(--gold); }
    #cg-tv-board .assay span {
      color: var(--muted);
      font-size: clamp(11px, 0.9vw, 14px);
    }
    #cg-tv-board footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-top: 16px;
      color: var(--muted);
      font-size: 13px;
      flex-wrap: wrap;
    }
    #cg-tv-board a { color: var(--muted); text-decoration: none; }
    #cg-tv-board button {
      background: #20252d;
      color: #d9dce2;
      border: 1px solid #363b44;
      border-radius: 6px;
      padding: 6px 12px;
      font: inherit;
      cursor: pointer;
    }
    #cg-tv-board button.active {
      color: var(--gold);
      border-color: #a4824b;
    }
    #cg-tv-board .controls {
      display: flex;
      gap: 6px;
      align-items: center;
      flex-wrap: wrap;
    }
    #cg-tv-board .dot {
      display: inline-block;
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #a2aab5;
      margin-right: 6px;
    }
    #cg-tv-board .dot.ok { background: var(--green); }
    #cg-tv-board .dot.warn { background: var(--gold); }

    @media (max-width: 960px) {
      #cg-tv-board { padding: 20px; }
      #cg-tv-board .kpis { grid-template-columns: repeat(2, 1fr); }
      #cg-tv-board .charts { grid-template-columns: 1fr; }
      #cg-tv-board .assaygrid { grid-template-columns: repeat(4, 1fr); row-gap: 14px; }
      #cg-tv-board .assay:nth-child(5) { border-left: 0; padding-left: 0; }
    }
    @media (max-width: 560px) {
      #cg-tv-board { padding: 16px; }
      #cg-tv-board .kpis { grid-template-columns: 1fr; }
      #cg-tv-board .assaygrid { grid-template-columns: repeat(2, 1fr); }
      #cg-tv-board .assay:nth-child(odd) { border-left: 0; padding-left: 0; }
      #cg-tv-board .right { text-align: left; }
    }
  </style>

  <header>
    <div>
      <div class="brand">CASH<b>GOLD</b> <span style="font-weight:400;color:#888">/</span> MARKET</div>
      <div class="sub">МОНИТОРИНГ РЫНКА ДРАГОЦЕННЫХ МЕТАЛЛОВ</div>
    </div>
    <div class="right">
      <div class="clock" id="cgtv-clock">--:--:--</div>
      <div class="date" id="cgtv-date"></div>
    </div>
  </header>

  <section class="kpis">
    <div class="tile">
      <div class="label">ЗОЛОТО · XAU/USD</div>
      <div class="value" id="cgtv-gold">—</div>
      <div class="change" id="cgtv-goldchange">USD / тр. унция</div>
    </div>
    <div class="tile">
      <div class="label">ДОЛЛАР · USD/RUB</div>
      <div class="value" id="cgtv-rub">—</div>
      <div class="change" id="cgtv-rubchange">₽ / USD · межбанк</div>
    </div>
    <div class="tile">
      <div class="label">ЗОЛОТО 999</div>
      <div class="value" id="cgtv-fine">—</div>
      <div class="unit">₽ / грамм · расчёт</div>
    </div>
    <div class="tile primary">
      <div class="label">ЗОЛОТО 585 ПРОБЫ</div>
      <div class="value" id="cgtv-g585">—</div>
      <div class="change" id="cgtv-pchange">₽ / грамм · расчёт</div>
    </div>
  </section>

  <section class="charts">
    <div class="chart">
      <div class="charthead">Золото <span>XAU/USD · $/oz</span></div>
      <svg id="cgtv-goldchart" viewBox="0 0 640 245" role="img" aria-label="График золота"></svg>
    </div>
    <div class="chart">
      <div class="charthead">Доллар / рубль <span>USD/RUB · ₽</span></div>
      <svg id="cgtv-rubchart" viewBox="0 0 640 245" role="img" aria-label="График курса доллара"></svg>
    </div>
  </section>

  <section class="assays">
    <div class="assayhead">
      <span>РАСЧЁТНАЯ СТОИМОСТЬ ПО ПРОБАМ · ₽/г</span>
      <span>Без дисконта, комиссии и спреда скупки</span>
    </div>
    <div id="cgtv-assays" class="assaygrid"></div>
  </section>

  <footer>
    <div>
      <span class="dot" id="cgtv-dot"></span>
      <span id="cgtv-status">Подключение к серверу котировок…</span>
      <span id="cgtv-times"></span>
    </div>
    <div class="controls">
      <button id="cgtv-h1">1ч</button>
      <button id="cgtv-h24" class="active">24ч</button>
      <button id="cgtv-h168">7д</button>
      <button id="cgtv-refresh">Обновить</button>
      <button id="cgtv-demo">Демо</button>
    </div>
    <span>Котировки: CashGold API</span>
  </footer>
</div>

<script>
(function() {
  'use strict';
  var API_URL = 'https://cashgoldapi.vercel.app/api/quotes';
  var $ = function(id) { return document.getElementById('cgtv-' + id); };
  var OUNCE = 31.1034768, INTERVAL = 5000, KEY = 'cashgold-market-v2', samples = [], demo = false, hours = 24, busy = false;
  var assays = [375, 500, 585, 750, 850, 900, 999];

  var fmt = function(n, d) {
    return Number(n).toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  var price = function(p, f) { return p.g * p.r / OUNCE * f / 1000; };
  var dateFmt = function(t, opts) {
    try {
      return new Date(t).toLocaleString('ru-RU', Object.assign({ timeZone: 'Asia/Barnaul' }, opts));
    } catch (e) {
      return new Date(t).toLocaleString('ru-RU', opts);
    }
  };
  var safe = function(x) {
    return x && Number.isFinite(x.t) && Number.isFinite(x.g) && x.g > 0 && Number.isFinite(x.r) && x.r > 0;
  };

  try {
    samples = JSON.parse(localStorage.getItem(KEY) || '[]').filter(safe).sort(function(a, b) { return a.t - b.t; });
  } catch (e) {}

  function trim() {
    var cutoff = Date.now() - 7 * 86400000;
    var recent = Date.now() - 3600000, lastMinute = -1;
    samples = samples.filter(function(p) {
      if (p.t < cutoff || p.t > Date.now() + 60000) return false;
      if (p.t >= recent) return true;
      var m = Math.floor(p.t / 60000);
      if (m === lastMinute) return false;
      lastMinute = m;
      return true;
    }).slice(-12500);
  }
  trim();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(samples)); } catch (e) {}
  }

  function tick() {
    var now = Date.now();
    $('clock').textContent = dateFmt(now, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    $('date').textContent = dateFmt(now, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · Барнаул';
  }
  tick();
  setInterval(tick, 1000);

  assays.forEach(function(a) {
    var div = document.createElement('div');
    div.className = 'assay' + (a === 585 ? ' focus' : '');
    div.innerHTML = '<span>' + a + ' проба</span><b id="cgtv-a' + a + '">—</b>';
    $('assays').appendChild(div);
  });

  function demoData() {
    var a = [], now = Date.now();
    for (var i = 0; i < 97; i++) {
      a.push({
        t: now - (96 - i) * 900000,
        g: 3680 + Math.sin(i / 9) * 24 + i * 0.55 + Math.sin(i * 2.7) * 7,
        r: 82.2 + Math.sin(i / 12) * 0.55 + i * 0.008 + Math.cos(i * 2) * 0.1
      });
    }
    return a;
  }

  function windowData(a) {
    var cutoff = Date.now() - hours * 3600000;
    return a.filter(function(p) { return p.t >= cutoff; });
  }

  function draw(id, a, key, color, d) {
    var svg = $(id), W = 640, H = 245, L = 8, R = 82, T = 18, B = 33, plotW = W - L - R, plotH = H - T - B;
    svg.innerHTML = '';
    function node(tag, attrs, txt) {
      var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
      Object.keys(attrs).forEach(function(k) { el.setAttribute(k, attrs[k]); });
      if (txt !== undefined) el.textContent = txt;
      svg.appendChild(el);
      return el;
    }
    if (a.length < 2) {
      node('text', { x: W / 2, y: H / 2, fill: '#929ba7', 'text-anchor': 'middle', 'font-size': 15 }, 'График появится после накопления котировок');
      return;
    }
    if (a.length > 1600) {
      var step = Math.ceil(a.length / 1500), lastPoint = a[a.length - 1];
      a = a.filter(function(p, i) { return i % step === 0; });
      if (a[a.length - 1] !== lastPoint) a.push(lastPoint);
    }
    var vals = a.map(function(p) { return p[key]; }), min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    var pad = Math.max((max - min) * 0.12, Math.abs(max) * 0.0004);
    min -= pad; max += pad;
    var start = a[0].t, end = a[a.length - 1].t;
    if (end <= start) end = start + 1;
    function x(p) { return L + (p.t - start) / (end - start) * plotW; }
    function y(v) { return T + (max - v) / (max - min) * plotH; }

    for (var i = 0; i < 5; i++) {
      var yy = T + i * plotH / 4;
      node('line', { x1: L, y1: yy, x2: W - R, y2: yy, stroke: '#303640', 'stroke-dasharray': '3 5' });
      node('text', { x: W - R + 9, y: yy + 4, fill: '#929ba7', 'font-size': 12 }, fmt(max - (max - min) * i / 4, d));
    }
    for (var j = 0; j < 4; j++) {
      var xx = L + j * plotW / 3;
      node('text', {
        x: xx, y: H - 10, fill: '#929ba7', 'font-size': 11,
        'text-anchor': j === 0 ? 'start' : j === 3 ? 'end' : 'middle'
      }, dateFmt(start + (end - start) * j / 3, hours > 24 ? { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' } : { hour: '2-digit', minute: '2-digit' }));
    }
    var path = '';
    a.forEach(function(p, i) {
      path += (i === 0 || p.t - a[i - 1].t > Math.max(INTERVAL * 3, 120000) && !demo ? 'M' : 'L') + x(p).toFixed(2) + ' ' + y(p[key]).toFixed(2) + ' ';
    });
    node('path', { d: path, stroke: color, fill: 'none', 'stroke-width': 2.7, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    var last = a[a.length - 1];
    node('circle', { cx: x(last), cy: y(last[key]), r: 4, fill: color });
  }

  function change(id, now, first, unit) {
    var el = $(id);
    el.className = 'change';
    el.textContent = unit;
    if (!first || !now) return;
    var pc = (now / first - 1) * 100;
    el.className = 'change ' + (pc > 0 ? 'up' : pc < 0 ? 'down' : '');
    el.textContent = (pc > 0 ? '▲ +' : pc < 0 ? '▼ ' : '') + fmt(pc, 2) + '% · ' + unit;
  }

  function render() {
    var a = demo ? demoData() : samples, win = windowData(a), p = a[a.length - 1], first = win.length >= 2 ? win[0] : null;
    if (p) {
      $('gold').textContent = fmt(p.g, 2);
      $('rub').textContent = fmt(p.r, 2);
      $('fine').textContent = fmt(price(p, 999), 0) + ' ₽';
      $('g585').textContent = fmt(price(p, 585), 0) + ' ₽';
      assays.forEach(function(f) { $('a' + f).textContent = fmt(price(p, f), 0); });
      change('goldchange', p.g, first && first.g, '$/oz');
      change('rubchange', p.r, first && first.r, '₽/USD');
      change('pchange', price(p, 585), first && price(first, 585), '₽/г');
    } else {
      ['gold', 'rub', 'fine', 'g585'].forEach(function(k) { $(k).textContent = '—'; });
      assays.forEach(function(f) { $('a' + f).textContent = '—'; });
      change('goldchange', 0, 0, 'USD / тр. унция');
      change('rubchange', 0, 0, '₽/USD · межбанк');
      change('pchange', 0, 0, '₽/г · расчёт');
    }
    draw('goldchart', win, 'g', '#e7bc6c', 0);
    draw('rubchart', win, 'r', '#77a9ee', 2);
    $('times').textContent = demo ? '' : p ? ' · получено ' + dateFmt(p.t, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
  }

  function status(s, k) {
    $('status').textContent = s;
    $('dot').className = 'dot ' + (k || '');
  }

  async function refresh() {
    if (busy) return;
    busy = true;
    if (!demo && !samples.length) status('Запрос котировок…', 'warn');

    try {
      var res = await fetch(API_URL, { cache: 'no-store' });
      var data = await res.json();

      if (!data || !data.ok) throw new Error('API error');

      var p = {
        t: Date.now(),
        g: Number(data.xau_usd),
        r: Number(data.usd_rub)
      };

      if (!safe(p)) throw new Error('Invalid numbers');

      samples.push(p);
      trim();
      save();

      if (!demo) {
        render();
        var srcLabel = data.source === 'live_interbank' ? 'межбанк' : 'ЦБ РФ';
        status('Данные получены (' + srcLabel + ') · авто 5 сек', 'ok');
      }
    } catch (err) {
      if (!demo) {
        status(samples.length ? 'Нет свежих данных · показаны сохранённые' : 'Нет связи с сервером котировок', 'warn');
        render();
      }
    } finally {
      busy = false;
    }
  }

  function setHours(h) {
    hours = h;
    [1, 24, 168].forEach(function(i) { $('h' + i).className = i === h ? 'active' : ''; });
    render();
  }

  [1, 24, 168].forEach(function(h) {
    $('h' + h).onclick = function() { setHours(h); };
  });

  $('refresh').onclick = refresh;

  $('demo').onclick = function() {
    demo = !demo;
    $('demo').textContent = demo ? 'Выйти из демо' : 'Демо';
    render();
    if (demo) status('ДЕМО · условные котировки', 'warn');
    else {
      status('Проверка источника…', 'warn');
      refresh();
    }
  };

  window.addEventListener('online', refresh);
  render();
  refresh();
  setInterval(refresh, INTERVAL);
})();
</script>
