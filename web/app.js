/* Growth Command Hub · SPA controller (vanilla JS, no build step).
   Sections: utils · ECharts theme · state/API · pages · chat · cmdk · tour. */
'use strict';

// ---------- utils ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const fmtInt = n => n == null ? '–' : Math.round(n).toLocaleString('id-ID');
const rp = n => {
  if (n == null) return '–';
  const a = Math.abs(n);
  if (a >= 1e9) return 'Rp ' + (n / 1e9).toFixed(2) + ' M';
  if (a >= 1e6) return 'Rp ' + (n / 1e6).toFixed(1) + ' jt';
  if (a >= 1e3) return 'Rp ' + (n / 1e3).toFixed(0) + ' rb';
  return 'Rp ' + fmtInt(n);
};
const pct = n => n == null ? '–' : n + '%';
const api = async (path) => { const r = await fetch(path); if (!r.ok) throw new Error(r.status); return r.json(); };
const mdInline = s => (s || '').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\n/g, '<br>');
const organicTag = () => '<span style="color:var(--text-faint)" title="No ad spend (organic channel)">organic</span>';
const toast = (m) => { const t = el('div', 'toast', m); $('#toasts').append(t); setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 250); }, 2600); };

// ---------- ECharts theme ----------
const CSS = getComputedStyle(document.documentElement);
const v = n => CSS.getPropertyValue(n).trim();
const SERIES = ['--c1', '--c2', '--c3', '--c4', '--c5', '--c6', '--c7'].map(v);
const charts = new Map();
function chart(node, option, key) {
  if (!node) return;
  const inst = echarts.init(node, null, { renderer: 'canvas' });
  const base = {
    color: SERIES, textStyle: { fontFamily: v('--font'), color: v('--text-dim') },
    grid: { left: 48, right: 20, top: 38, bottom: 34, containLabel: true },
    tooltip: { backgroundColor: v('--surface-3'), borderColor: v('--border-strong'),
      textStyle: { color: v('--text') }, axisPointer: { lineStyle: { color: v('--border-strong') } } },
    legend: { textStyle: { color: v('--text-dim') }, icon: 'roundRect', itemWidth: 10, itemHeight: 10 },
    xAxis: { axisLine: { lineStyle: { color: v('--border') } }, axisLabel: { color: v('--text-faint') },
      splitLine: { show: false }, axisTick: { show: false } },
    yAxis: { axisLine: { show: false }, axisLabel: { color: v('--text-faint') },
      splitLine: { lineStyle: { color: 'rgba(35,40,56,.6)' } }, axisTick: { show: false } },
  };
  inst.setOption(deepMerge(base, option));
  if (key) charts.set(key, inst);
  return inst;
}
function deepMerge(a, b) {
  const out = Array.isArray(a) ? [...a] : { ...a };
  for (const k in b) {
    if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && typeof out[k] === 'object') out[k] = deepMerge(out[k], b[k]);
    else out[k] = b[k];
  }
  return out;
}
window.addEventListener('resize', () => charts.forEach(c => c.resize()));

// ---------- state ----------
const NAV = [
  { id: 'overview', label: 'Overview', icon: 'i-overview', sub: 'Executive scorecard', section: 'Analytics' },
  { id: 'funnel', label: 'Funnel Explorer', icon: 'i-funnel', sub: 'Stage conversion & cohort lag' },
  { id: 'channels', label: 'Channels & Spend', icon: 'i-channel', sub: 'CAC · ROAS · channel mix' },
  { id: 'studios', label: 'Studios', icon: 'i-studio', sub: 'Per-location performance' },
  { id: 'revenue', label: 'Revenue & Targets', icon: 'i-revenue', sub: 'Plan mix & attainment' },
  { id: 'forecast', label: 'Forecast', icon: 'i-forecast', sub: 'Revenue projection & backtest' },
  { id: 'anomalies', label: 'Anomalies', icon: 'i-anomaly', sub: 'Statistical outlier scanner' },
  { id: 'geoflows', label: 'Member Origins', icon: 'i-globe', sub: 'Global member flows & reach' },
  { id: 'agents', label: 'AI Agents', icon: 'i-agents', sub: 'Your AI team workspace', section: 'Workspace' },
  { id: 'connectors', label: 'Data Sources', icon: 'i-database', sub: 'Connect databases, warehouses, files & APIs', section: 'Engineering' },
  { id: 'quality', label: 'Data Quality', icon: 'i-quality', sub: 'dbt tests, freshness & lineage' },
  { id: 'sheets', label: 'Data Sync', icon: 'i-sheet', sub: 'Governed sync across your sources' },
];
const state = { page: 'overview', meta: null, filters: {} };

// ---------- boot ----------
// ---------- auth gate ----------
const CREDS = { try: 'tryon' };
(function gate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.body.classList.add('no-motion');
  applyTheme(localStorage.getItem('hub-theme') || 'dark');
  if (sessionStorage.getItem('lumen-auth') === '1') { $('#login').style.display = 'none'; enterApp(); return; }
  // show login
  $('#login').style.display = 'grid';
  startLoginCanvas();
  const fill = (u, p) => { $('#loginUser').value = u; $('#loginPass').value = p; };
  $$('.login-demo code').forEach((c, i) => c.onclick = () => fill('try', 'tryon'));
  $('#loginForm').onsubmit = e => {
    e.preventDefault();
    const u = $('#loginUser').value.trim(), p = $('#loginPass').value;
    if (CREDS[u] === p) {
      sessionStorage.setItem('lumen-auth', '1');
      $('#login').classList.add('hide');
      setTimeout(() => { $('#login').style.display = 'none'; }, 520);
      enterApp();
    } else {
      const card = $('#loginForm'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      const err = $('#loginErr'); err.textContent = 'Incorrect username or password. Try the demo access below.'; err.classList.add('show');
    }
  };
})();

function enterApp() { $('#app').style.display = ''; initApp(); }

async function initApp() {
  if (state.meta) return;            // already initialized
  buildNav();
  try { state.meta = await api('/api/meta'); } catch { state.meta = { cities: [], channels: [], studios: [], months: [], llm: { enabled: false } }; }
  reflectLLM(state.meta.llm || { enabled: false });
  buildFilters();
  wireChrome();
  initChat();
  initSettings();
  route();
  if (new URLSearchParams(location.search).get('tour') === '1') setTimeout(startTour, 600);
}

// 3D rotating point-globe on the login art (pure canvas, no deps)
function startLoginCanvas() {
  const cv = $('#loginCanvas'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const accent = v('--accent'), accent2 = v('--accent-2'), cyan = v('--info');
  let W, H, dpr = Math.min(2, window.devicePixelRatio || 1);
  const N = 200, pts = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    pts.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r });
  }
  function size() { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); window.addEventListener('resize', size);
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  cv.parentElement.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect();
    tmx = ((e.clientX - r.left) / r.width - 0.5) * 0.8; tmy = ((e.clientY - r.top) / r.height - 0.5) * 0.8;
  });
  let a = 0, raf;
  const noMotion = document.body.classList.contains('no-motion');
  function frame() {
    a += 0.0024; mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    const cx = W * 0.62, cy = H * 0.42, R = Math.min(W, H) * 0.36;
    ctx.clearRect(0, 0, W, H);
    const ay = a + mx, ax = my * 0.6;
    const proj = pts.map(p => {
      let x = p.x, y = p.y, z = p.z;
      let x1 = x * Math.cos(ay) - z * Math.sin(ay), z1 = x * Math.sin(ay) + z * Math.cos(ay);
      let y2 = y * Math.cos(ax) - z1 * Math.sin(ax), z2 = y * Math.sin(ax) + z1 * Math.cos(ax);
      const persp = 1 / (1.8 - z2);
      return { sx: cx + x1 * R * persp * 1.6, sy: cy + y2 * R * persp * 1.6, z: z2, persp };
    });
    // links between near neighbors
    for (let i = 0; i < proj.length; i++) {
      for (let j = i + 1; j < i + 6 && j < proj.length; j++) {
        const dx = proj[i].sx - proj[j].sx, dy = proj[i].sy - proj[j].sy;
        const d = Math.hypot(dx, dy);
        if (d < 70) {
          const op = (1 - d / 70) * 0.22 * Math.max(0, (proj[i].z + proj[j].z) / 2 + 1) / 2;
          ctx.strokeStyle = accent; ctx.globalAlpha = op; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(proj[i].sx, proj[i].sy); ctx.lineTo(proj[j].sx, proj[j].sy); ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    proj.forEach((p, i) => {
      const depth = (p.z + 1) / 2;
      const rad = 0.8 + depth * 2.4;
      ctx.fillStyle = i % 7 === 0 ? cyan : (i % 3 === 0 ? accent2 : accent);
      ctx.globalAlpha = 0.25 + depth * 0.6;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, rad, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (!noMotion) raf = requestAnimationFrame(frame);
  }
  frame();
  if (noMotion) frame();
}

function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem('hub-theme', t);
  const use = $('#themeToggle')?.querySelector('use');
  if (use) use.setAttribute('href', t === 'light' ? '#i-sun' : '#i-moon');
  if (state.page && charts.size) route();   // re-render charts with theme colors
}
function reflectLLM(llm) {
  state.llm = llm;
  $('#chatMode').textContent = llm.enabled
    ? `${llm.provider} · ${llm.model}` : 'built-in engine (no key)';
}

function buildNav() {
  const nav = $('#nav'); nav.innerHTML = '';
  NAV.forEach(n => {
    if (n.section) nav.append(el('div', 'nav-section', n.section));
    const item = el('div', 'nav-item', `<svg><use href="#${n.icon}"/></svg><span class="nav-label">${n.label}</span>`);
    item.dataset.page = n.id;
    item.onclick = () => go(n.id);
    nav.append(item);
  });
}

function buildFilters() {
  const m = state.meta, bar = $('#filterBar'); bar.innerHTML = '';
  const mk = (key, label, opts) => {
    const s = el('select', 'select hide-sm');
    s.append(new Option(label, ''));
    opts.forEach(o => s.append(new Option(o.label || o, o.value || o)));
    s.onchange = () => { state.filters[key] = s.value; if (key === 'city') cascadeStudios(); route(); };
    s.dataset.filter = key;
    return s;
  };
  bar.append(mk('city', 'All cities', m.cities));
  bar.append(mk('channel', 'All channels', m.channels));
  bar.append(mk('studio', 'All studios', studioOptions()));
  const months = m.months || [];
  if (months.length) {
    bar.append(mk('month_from', 'From month', months));
    bar.append(mk('month_to', 'To month', months));
  }
}
function studioOptions(city) {
  return (state.meta.studios || [])
    .filter(s => !city || s.city === city)
    .map(s => ({ label: s.studio_code + ' · ' + s.city, value: s.studio_code }));
}
// when a city is picked, narrow the studio dropdown to that city (prevents
// "Arden + a Crestline studio = empty" dead ends)
function cascadeStudios() {
  const sel = $('#filterBar select[data-filter="studio"]'); if (!sel) return;
  const city = state.filters.city;
  const cur = state.filters.studio;
  sel.innerHTML = '';
  sel.append(new Option('All studios', ''));
  studioOptions(city).forEach(o => sel.append(new Option(o.label, o.value)));
  // drop a studio selection that doesn't belong to the new city
  if (cur && !studioOptions(city).some(o => o.value === cur)) { state.filters.studio = ''; sel.value = ''; }
  else sel.value = cur || '';
}

function qs() {
  const p = new URLSearchParams();
  for (const [k, val] of Object.entries(state.filters)) if (val) p.set(k, val);
  return p.toString() ? '?' + p.toString() : '';
}

function go(page) { state.page = page; route(); $('#sidebar').classList.remove('show'); }

function route() {
  const n = NAV.find(x => x.id === state.page) || NAV[0];
  $$('.nav-item').forEach(i => i.classList.toggle('active', i.dataset.page === state.page));
  $('#pageTitle').textContent = n.label;
  $('#pageSub').textContent = n.sub;
  // filters only relevant on analytics pages
  const showFilters = ['overview', 'funnel', 'channels', 'studios'].includes(state.page);
  $('#filterBar').style.display = showFilters ? '' : 'none';
  const c = $('#content'); c.innerHTML = '';
  charts.clear();
  (PAGES[state.page] || PAGES.overview)(c);
}

// ---------- shared render helpers ----------
function card(title, hint, bodyHtml) {
  const c = el('div', 'card');
  if (title) c.append(el('div', 'card-title', `<span>${title}</span>${hint ? `<span class="hint">${hint}</span>` : ''}`));
  if (bodyHtml != null) c.insertAdjacentHTML('beforeend', bodyHtml);
  return c;
}
function chartCard(title, hint, h = '') {
  const c = card(title, hint);
  const node = el('div', 'chart' + (h ? ' ' + h : ''));
  c.append(node);
  return { card: c, node };
}
function skeletonGrid(c, cols, n) {
  const g = el('div', `grid cols-${cols}`);
  for (let i = 0; i < n; i++) { const s = el('div', 'card'); s.append(el('div', 'skel', ''), Object.assign(el('div', 'skel'), { style: 'height:60px;margin-top:10px' })); g.append(s); }
  c.append(g);
  return g;
}
function deltaBadge(d) {
  if (d == null) return `<span class="delta flat">·</span>`;
  const up = d > 0, cls = up ? 'up' : (d < 0 ? 'down' : 'flat');
  const arrow = up ? '▲' : (d < 0 ? '▼' : '–');
  return `<span class="delta ${cls}">${arrow} ${Math.abs(d)}%</span>`;
}
function sortableTable(columns, rows, fmts = {}) {
  const t = el('table', 'data');
  const thead = el('thead'); const tr = el('tr');
  columns.forEach((col, i) => {
    const th = el('th', 'sortable', col.label);
    th.onclick = () => {
      const asc = th.dataset.asc !== 'true'; th.dataset.asc = asc;
      rows.sort((a, b) => { const x = a[col.key], y = b[col.key]; return (x > y ? 1 : x < y ? -1 : 0) * (asc ? 1 : -1); });
      fill();
    };
    tr.append(th);
  });
  thead.append(tr); t.append(thead);
  const tb = el('tbody'); t.append(tb);
  function fill() {
    tb.innerHTML = '';
    rows.forEach(r => {
      const row = el('tr');
      columns.forEach(col => {
        const f = fmts[col.key]; const val = f ? f(r[col.key], r) : r[col.key];
        row.append(el('td', null, val == null ? '–' : val));
      });
      tb.append(row);
    });
  }
  fill();
  return t;
}

// ---------- animation helpers ----------
function enableTilt(scope) {
  if (document.body.classList.contains('no-motion')) return;
  $$('.tilt', scope).forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-3px)`;
      card.style.boxShadow = `${(-px * 16).toFixed(0)}px ${(18 + py * 8).toFixed(0)}px 40px rgba(0,0,0,.35)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; card.style.boxShadow = ''; });
  });
}
function countUp(node, target, fmt) {
  if (document.body.classList.contains('no-motion') || !isFinite(target)) { node.textContent = fmt(target); return; }
  const dur = 750, t0 = performance.now();
  const tick = (t) => {
    const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    node.textContent = fmt(target * e);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// ---------- pages ----------
const PAGES = {};

PAGES.overview = async (c) => {
  const sk = skeletonGrid(c, 4, 4);
  let d; try { d = await api('/api/overview' + qs()); } catch { c.innerHTML = '<div class="empty">Failed to load.</div>'; return; }
  c.innerHTML = '';
  const k = d.kpis.current, del = d.kpis.delta || {};
  const xfmt = x => (x == null ? '–' : (+x).toFixed(2)) + '×';
  const pfmt = x => (x == null ? '–' : (+x).toFixed(2)) + '%';
  const tiles = [
    ['Revenue', k.revenue, del.revenue, rp],
    ['New Members', k.members, del.members, v => fmtInt(Math.round(v))],
    ['Leads', k.leads, del.leads, v => fmtInt(Math.round(v))],
    ['Blended CAC', k.cac, del.cac == null ? null : -del.cac, rp],
    ['ROAS', k.roas, del.roas, xfmt],
    ['Conv. Rate', k.cr_overall, del.cr_overall, pfmt],
  ];
  const kg = el('div', 'grid cols-6');
  tiles.forEach(([label, raw, d, fmt], i) => {
    const t = card(); t.classList.add('kpi', 'tilt', 'reveal'); t.dataset.tour = i === 0 ? 'kpi' : '';
    t.innerHTML = `<div class="kpi-label">${label}</div><div class="kpi-value tnum count-up">${fmt(raw)}</div>
      <div class="kpi-foot">${deltaBadge(d)}<span style="color:var(--text-faint);font-size:11px">vs prev mo</span></div>`;
    kg.append(t);
    if (raw != null) countUp(t.querySelector('.kpi-value'), raw, fmt);
  });
  c.append(kg);
  enableTilt(kg);

  const row = el('div', 'grid cols-2'); row.style.marginTop = 'var(--s4)';
  const trend = chartCard('Revenue vs Ad Spend', d.kpis.last_month ? 'monthly' : '');
  trend.card.classList.add('span-2');
  const feedCard = card('Insights Feed', 'auto-generated');
  feedCard.dataset.tour = 'insights';
  const feed = el('div', 'grid'); feed.style.gap = 'var(--s2)';
  (d.insights || []).forEach(ins => {
    const it = el('div', `insight ${ins.severity}`, `<div class="insight-dot"></div>
      <div><div class="insight-title">${ins.title}</div><div class="insight-detail">${mdInline(ins.detail)}</div></div>`);
    it.onclick = () => { if (ins.filter && Object.keys(ins.filter).length) applyFilter(ins.filter); go('funnel'); };
    feed.append(it);
  });
  if (!d.insights.length) feed.append(el('div', 'empty', 'No insights yet.'));
  feedCard.append(feed);
  row.append(trend.card, feedCard);
  c.append(row);

  const row2 = el('div', 'grid cols-2'); row2.style.marginTop = 'var(--s4)';
  const cr = chartCard('Lead → Qualified CR by City', 'watch Crestline from Sep');
  cr.card.classList.add('span-2'); cr.card.dataset.tour = 'anomalystory';
  row2.append(cr.card);
  c.append(row2);

  // charts
  chart(trend.node, {
    legend: { top: 4, data: ['Revenue', 'Ad Spend'] },
    xAxis: { type: 'category', data: d.trend.map(r => r.year_month) },
    yAxis: [{ type: 'value', axisLabel: { formatter: x => (x / 1e6).toFixed(0) + 'jt' } }],
    series: [
      { name: 'Revenue', type: 'line', smooth: true, showSymbol: false, areaStyle: { opacity: .12 },
        lineStyle: { width: 3 }, data: d.trend.map(r => r.revenue) },
      { name: 'Ad Spend', type: 'line', smooth: true, showSymbol: false, lineStyle: { width: 2, type: 'dashed' }, color: v('--warn'), data: d.trend.map(r => r.spend) },
    ],
  });
  renderCityCR(cr.node, d.city_cr);
};

function renderCityCR(node, matrix, highlight) {
  const cities = [...new Set(matrix.map(r => r.city))];
  const months = [...new Set(matrix.map(r => r.year_month))].sort();
  chart(node, {
    legend: { top: 4 }, tooltip: { trigger: 'axis', valueFormatter: x => x == null ? '–' : x + '%' },
    xAxis: { type: 'category', data: months },
    yAxis: { type: 'value', axisLabel: { formatter: '{value}%' } },
    series: cities.map(city => ({
      name: city, type: 'line', smooth: true, symbol: 'circle', symbolSize: 5,
      lineStyle: { width: city === highlight ? 4 : 2 },
      emphasis: { focus: 'series' },
      data: months.map(m => { const r = matrix.find(x => x.city === city && x.year_month === m); return r ? r.cr_lead_qualified_pct : null; }),
    })),
  });
}

PAGES.funnel = async (c) => {
  skeletonGrid(c, 4, 4);
  let d; try { d = await api('/api/funnel' + qs()); } catch { c.innerHTML = '<div class="empty">Failed.</div>'; return; }
  c.innerHTML = '';
  const k = d.kpis;
  const kg = el('div', 'grid cols-4');
  [['Leads', fmtInt(k.leads)], ['Visits', fmtInt(k.visited)], ['Members', fmtInt(k.members)], ['Lead→Member', pct(k.cr_overall)]]
    .forEach(([l, val]) => { const t = card(); t.classList.add('kpi'); t.innerHTML = `<div class="kpi-label">${l}</div><div class="kpi-value tnum">${val}</div>`; kg.append(t); });
  c.append(kg);

  const row = el('div', 'grid cols-2'); row.style.marginTop = 'var(--s4)';
  const fc = chartCard('Conversion Funnel', 'cohort-attributed to lead date');
  const sc = card('Stage Conversion', '');
  const steps = d.funnel.steps.map(s => ({ ...s }));
  sc.append(sortableTable(
    [{ key: 'from', label: 'From' }, { key: 'to', label: 'To' }, { key: 'rate', label: 'Rate' }, { key: 'drop', label: 'Drop-off' }],
    steps, { rate: x => x == null ? '–' : `<strong>${x}%</strong>`, drop: x => fmtInt(x) }));
  row.append(fc.card, sc); c.append(row);

  const row2 = el('div', 'grid cols-2'); row2.style.marginTop = 'var(--s4)';
  const lag = chartCard('Lead → Purchase Lag', 'how long to convert', 'short');
  row2.append(lag.card); c.append(row2);

  chart(fc.node, {
    grid: { left: 10, right: 10, top: 20, bottom: 10 },
    xAxis: { show: false, type: 'value' }, yAxis: { show: false, type: 'category' },
    series: [{
      type: 'funnel', left: '5%', width: '90%', minSize: '24%', gap: 3, label: { color: v('--text'), formatter: '{b}: {c}' },
      itemStyle: { borderColor: v('--surface-1'), borderWidth: 2 },
      data: d.funnel.stages.map((s, i) => ({ name: s[0].toUpperCase() + s.slice(1), value: d.funnel.values[i] })),
    }],
  });
  chart(lag.node, {
    xAxis: { type: 'category', data: d.cohort_lag.map(r => r.bucket) },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: d.cohort_lag.map(r => r.n), itemStyle: { borderRadius: [6, 6, 0, 0] }, barWidth: '52%' }],
  });
};

PAGES.channels = async (c) => {
  skeletonGrid(c, 3, 3);
  let d; try { d = await api('/api/channels' + qs()); } catch { c.innerHTML = '<div class="empty">Failed.</div>'; return; }
  c.innerHTML = '';
  const top = card('Channel Performance', 'sortable · click headers');
  const exp = el('button', 'btn ghost', `<svg><use href="#i-download"/></svg>CSV`);
  exp.style.cssText = 'position:absolute;top:14px;right:14px';
  exp.onclick = () => exportCSV('channels', d.league);
  top.append(exp);
  top.append(sortableTable([
    { key: 'channel', label: 'Channel' }, { key: 'group', label: 'Type' }, { key: 'leads', label: 'Leads' },
    { key: 'members', label: 'Members' }, { key: 'spend', label: 'Spend' }, { key: 'cpl', label: 'CPL' },
    { key: 'cac', label: 'CAC' }, { key: 'roas', label: 'ROAS' }, { key: 'revenue', label: 'Revenue' },
  ], d.league, {
    group: x => `<span class="pill ${x}">${x.replace('_', ' ')}</span>`,
    leads: fmtInt, members: fmtInt, revenue: rp,
    spend: (x, r) => r.spend > 0 ? rp(x) : organicTag(),
    cpl: (x, r) => r.spend > 0 ? rp(x) : organicTag(),
    cac: (x, r) => r.spend > 0 ? rp(x) : organicTag(),
    roas: (x, r) => r.spend > 0 && x != null ? `<strong>${x}×</strong>` : organicTag(),
  }));
  c.append(top);

  const flowCard = chartCard('Acquisition Flow', 'leads → channel group → outcome', 'tall');
  flowCard.card.style.marginTop = 'var(--s4)';
  c.append(flowCard.card);

  const row = el('div', 'grid cols-2'); row.style.marginTop = 'var(--s4)';
  const scatter = chartCard('Spend → Revenue Efficiency', 'bubble = members');
  const mix = chartCard('Channel Mix Over Time', 'lead share by group');
  row.append(scatter.card, mix.card); c.append(row);

  // Sankey: leads → channel group → converted / not
  const groups = [...new Set(d.league.map(x => x.group))];
  const nodes = [{ name: 'All Leads' }, ...groups.map(g => ({ name: g.replace('_', ' ') })),
    { name: 'Became Member' }, { name: 'Did Not Convert' }];
  const links = [];
  groups.forEach(g => {
    const rows = d.league.filter(x => x.group === g);
    const leads = rows.reduce((a, b) => a + (b.leads || 0), 0);
    const members = rows.reduce((a, b) => a + (b.members || 0), 0);
    const gname = g.replace('_', ' ');
    links.push({ source: 'All Leads', target: gname, value: leads });
    links.push({ source: gname, target: 'Became Member', value: members });
    links.push({ source: gname, target: 'Did Not Convert', value: Math.max(0, leads - members) });
  });
  chart(flowCard.node, {
    tooltip: { trigger: 'item', triggerOn: 'mousemove' },
    series: [{ type: 'sankey', emphasis: { focus: 'adjacency' }, nodeGap: 14,
      data: nodes, links, lineStyle: { color: 'gradient', opacity: .45, curveness: .5 },
      label: { color: v('--text'), fontSize: 11 },
      itemStyle: { borderWidth: 0 },
      levels: [
        { depth: 0, itemStyle: { color: v('--accent') } },
        { depth: 1, itemStyle: { color: v('--c5') } },
        { depth: 2, itemStyle: { color: v('--good') } },
      ] }],
  });

  if (d.scd2 && d.scd2.length) {
    const scd = card('Channel Mapping History (SCD2)', 'data-engineering: every remap kept');
    scd.style.marginTop = 'var(--s4)';
    scd.append(sortableTable([
      { key: 'channel_raw', label: 'Raw label' }, { key: 'channel_name', label: 'Channel' },
      { key: 'channel_group', label: 'Group' }, { key: 'valid_from', label: 'Valid from' }, { key: 'valid_to', label: 'Valid to' },
    ], d.scd2, { channel_group: x => `<span class="pill ${x}">${x.replace('_', ' ')}</span>`,
      valid_to: x => x === 'current' ? '<span class="pill referral">current</span>' : x }));
    c.append(scd);
  }

  chart(scatter.node, {
    grid: { left: 60, bottom: 40 },
    xAxis: { type: 'value', name: 'Ad Spend', nameLocation: 'middle', nameGap: 28, axisLabel: { formatter: x => (x / 1e6).toFixed(0) + 'jt' } },
    yAxis: { type: 'value', name: 'Revenue', axisLabel: { formatter: x => (x / 1e6).toFixed(0) + 'jt' } },
    tooltip: { formatter: p => `<b>${p.data[3]}</b><br>Spend ${rp(p.data[0])}<br>Revenue ${rp(p.data[1])}<br>${p.data[2]} members` },
    series: [{ type: 'scatter', symbolSize: d => Math.max(12, Math.sqrt(d[2]) * 2.5),
      data: d.league.filter(c => c.spend > 0).map(c => [c.spend, c.revenue, c.members, c.channel]),
      itemStyle: { opacity: .8 } }],
  });
  const mixGroups = [...new Set(d.mix.map(r => r.channel_group))];
  const mixMonths = [...new Set(d.mix.map(r => r.year_month))].sort();
  chart(mix.node, {
    legend: { top: 4 }, xAxis: { type: 'category', data: mixMonths }, yAxis: { type: 'value' },
    series: mixGroups.map(g => ({ name: g.replace('_', ' '), type: 'line', stack: 'x', areaStyle: { opacity: .5 },
      smooth: true, showSymbol: false, lineStyle: { width: 0 },
      data: mixMonths.map(m => { const r = d.mix.find(x => x.channel_group === g && x.year_month === m); return r ? r.leads : 0; }) })),
  });
};

PAGES.studios = async (c) => {
  skeletonGrid(c, 3, 3);
  let d; try { d = await api('/api/studios' + qs()); } catch { c.innerHTML = '<div class="empty">Failed.</div>'; return; }
  c.innerHTML = '';
  const maxRev = Math.max(...d.league.map(s => s.revenue || 0), 1);
  const top = card('Studio League Table', 'ranked by revenue');
  top.append(sortableTable([
    { key: 'studio_name', label: 'Studio' }, { key: 'city', label: 'City' }, { key: 'capacity_tier', label: 'Tier' },
    { key: 'leads', label: 'Leads' }, { key: 'members', label: 'Members' }, { key: 'revenue', label: 'Revenue' }, { key: 'attainment', label: 'Target %' },
  ], d.league, {
    leads: fmtInt, members: fmtInt,
    revenue: (x) => `<div class="bar-cell"><div class="bar" style="width:${(x / maxRev * 100).toFixed(0)}%"></div><span>${rp(x)}</span></div>`,
    attainment: x => x == null ? '–' : `<span class="delta ${x >= 100 ? 'up' : x >= 95 ? 'flat' : 'down'}">${x}%</span>`,
    capacity_tier: x => `<span class="pill">${x}</span>`,
  }));
  c.append(top);

  const row = el('div', 'grid cols-2'); row.style.marginTop = 'var(--s4)';
  const byCity = chartCard('Members by City', '');
  const tierChart = chartCard('Revenue by Capacity Tier', '');
  row.append(byCity.card, tierChart.card); c.append(row);

  const cityAgg = {}, tierAgg = {};
  d.league.forEach(s => { cityAgg[s.city] = (cityAgg[s.city] || 0) + (s.members || 0); tierAgg[s.capacity_tier] = (tierAgg[s.capacity_tier] || 0) + (s.revenue || 0); });
  chart(byCity.node, { xAxis: { type: 'category', data: Object.keys(cityAgg) }, yAxis: { type: 'value' },
    series: [{ type: 'bar', data: Object.values(cityAgg), itemStyle: { borderRadius: [6, 6, 0, 0], color: v('--c1') }, barWidth: '46%' }] });
  chart(tierChart.node, { tooltip: { trigger: 'item', valueFormatter: rp },
    series: [{ type: 'pie', radius: ['45%', '70%'], itemStyle: { borderColor: v('--surface-1'), borderWidth: 3 },
      label: { color: v('--text-dim') }, data: Object.entries(tierAgg).map(([k, val]) => ({ name: k, value: val })) }] });
};

PAGES.revenue = async (c) => {
  skeletonGrid(c, 2, 2);
  let d; try { d = await api('/api/revenue'); } catch { c.innerHTML = '<div class="empty">Failed.</div>'; return; }
  c.innerHTML = '';
  const row = el('div', 'grid cols-2');
  const mix = chartCard('Monthly Revenue by Plan', 'stacked'); mix.card.classList.add('span-2');
  row.append(mix.card); c.append(row);

  const row2 = el('div', 'grid cols-2'); row2.style.marginTop = 'var(--s4)';
  const att = chartCard('Revenue Attainment by City', 'vs target', 'short');
  const priceCard = card('Price Book Changes', 'effective-dated · SCD');
  priceCard.append(sortableTable([
    { key: 'plan_name', label: 'Plan' }, { key: 'monthly_price', label: 'Price' },
    { key: 'valid_from', label: 'From' }, { key: 'valid_to', label: 'To' },
  ], d.price_changes.map(p => ({ ...p, valid_from: String(p.valid_from), valid_to: String(p.valid_to) })),
    { monthly_price: rp, valid_to: x => x.startsWith('9999') ? '<span class="pill referral">current</span>' : x }));
  row2.append(att.card, priceCard); c.append(row2);

  const plans = [...new Set(d.plan_mix.map(r => r.plan_name))];
  const months = [...new Set(d.plan_mix.map(r => r.year_month))].sort();
  chart(mix.node, {
    legend: { top: 4 }, xAxis: { type: 'category', data: months },
    yAxis: { type: 'value', axisLabel: { formatter: x => (x / 1e6).toFixed(0) + 'jt' } },
    series: plans.map(pl => ({ name: pl, type: 'bar', stack: 'r',
      data: months.map(m => { const r = d.plan_mix.find(x => x.plan_name === pl && x.year_month === m); return r ? r.revenue : 0; }) })),
  });
  chart(att.node, {
    grid: { left: 90 }, xAxis: { type: 'value', axisLabel: { formatter: '{value}%' }, max: 110 },
    yAxis: { type: 'category', data: d.attainment.map(r => r.city) },
    tooltip: { trigger: 'axis' },
    series: [{ type: 'bar', data: d.attainment.map(r => ({ value: r.attainment, itemStyle: { color: r.attainment >= 100 ? v('--good') : v('--warn') } })),
      markLine: { silent: true, data: [{ xAxis: 100 }], lineStyle: { color: v('--text-faint') }, label: { formatter: 'target' } }, barWidth: '46%' }],
  });
};

PAGES.forecast = async (c) => {
  skeletonGrid(c, 2, 2);
  let d; try { d = await api('/api/forecast?horizon=3'); } catch { c.innerHTML = '<div class="empty">Failed.</div>'; return; }
  c.innerHTML = '';
  const head = el('div', 'grid cols-3');
  const nxt = d.forecast[0];
  [['Next-Month Forecast', rp(nxt.forecast), `range ${rp(nxt.lower)}–${rp(nxt.upper)}`],
   ['Chosen Method', d.best_method.replace(/_/g, ' '), 'lowest backtest MAPE'],
   ['Backtest MAPE', (d.backtest_mape[d.best_method]) + '%', 'mean abs % error']]
    .forEach(([l, val, sub]) => { const t = card(); t.classList.add('kpi'); t.innerHTML = `<div class="kpi-label">${l}</div><div class="kpi-value tnum" style="font-size:22px">${val}</div><div style="color:var(--text-faint);font-size:11px">${sub}</div>`; head.append(t); });
  c.append(head);

  const main = chartCard('Revenue Forecast (3-month horizon)', 'shaded = confidence band'); main.card.style.marginTop = 'var(--s4)';
  c.append(main.card);

  const bt = card('Method Backtest', 'honest model comparison · 1-step rolling origin'); bt.style.marginTop = 'var(--s4)';
  bt.append(sortableTable([{ key: 'method', label: 'Method' }, { key: 'mape', label: 'MAPE %' }, { key: 'note', label: '' }],
    Object.entries(d.backtest_mape).map(([k, val]) => ({ method: k.replace(/_/g, ' '), mape: val, note: k === d.best_method ? '<span class="delta up">selected</span>' : '' })),
    { mape: x => `<strong>${x}%</strong>` }));
  c.append(bt);

  const hist = d.history, fc = d.forecast;
  const cats = hist.map(h => h.year_month).concat(fc.map(f => f.year_month));
  const actual = hist.map(h => h.revenue).concat(fc.map(() => null));
  const line = hist.map(() => null); line[hist.length - 1] = hist[hist.length - 1].revenue;
  fc.forEach(f => line.push(f.forecast));
  const band = hist.map(() => null);
  const lower = [...band]; const upperDiff = [...band];
  lower[hist.length - 1] = hist[hist.length - 1].revenue; upperDiff[hist.length - 1] = 0;
  fc.forEach(f => { lower.push(f.lower); upperDiff.push(f.upper - f.lower); });
  chart(main.node, {
    legend: { top: 4, data: ['Actual', 'Forecast'] }, tooltip: { trigger: 'axis', valueFormatter: rp },
    xAxis: { type: 'category', boundaryGap: false, data: cats },
    yAxis: { type: 'value', axisLabel: { formatter: x => (x / 1e6).toFixed(0) + 'jt' } },
    series: [
      { name: 'lower', type: 'line', stack: 'band', lineStyle: { opacity: 0 }, showSymbol: false, data: lower, silent: true, tooltip: { show: false } },
      { name: 'band', type: 'line', stack: 'band', lineStyle: { opacity: 0 }, showSymbol: false, areaStyle: { color: v('--accent-glow') }, data: upperDiff, silent: true, tooltip: { show: false } },
      { name: 'Actual', type: 'line', smooth: true, showSymbol: false, lineStyle: { width: 3 }, data: actual },
      { name: 'Forecast', type: 'line', smooth: true, showSymbol: true, symbolSize: 6, lineStyle: { width: 3, type: 'dashed', color: v('--accent-2') }, itemStyle: { color: v('--accent-2') }, data: line },
    ],
  });
};

PAGES.anomalies = async (c) => {
  skeletonGrid(c, 1, 2);
  let d; try { d = await api('/api/anomalies'); } catch { c.innerHTML = '<div class="empty">Failed.</div>'; return; }
  c.innerHTML = '';
  const cr = chartCard('Lead → Qualified CR by City', 'rolling z-score scan');
  c.append(cr.card);

  // heatmap: city × month CR · the Crestline collapse shows as a cold column
  const heat = chartCard('CR Heatmap · City × Month', 'darker = lower conversion', 'short');
  heat.card.style.marginTop = 'var(--s4)';
  c.append(heat.card);
  const cities = [...new Set(d.city_cr.map(r => r.city))];
  const months = [...new Set(d.city_cr.map(r => r.year_month))].sort();
  const hdata = [];
  d.city_cr.forEach(r => { hdata.push([months.indexOf(r.year_month), cities.indexOf(r.city), Math.round(r.cr_lead_qualified_pct || 0)]); });
  const vals = hdata.map(x => x[2]);
  chart(heat.node, {
    grid: { left: 90, right: 20, top: 10, bottom: 50 },
    tooltip: { position: 'top', formatter: p => `${cities[p.value[1]]} · ${months[p.value[0]]}<br><b>${p.value[2]}%</b> lead→qualified` },
    xAxis: { type: 'category', data: months, splitArea: { show: true } },
    yAxis: { type: 'category', data: cities, splitArea: { show: true } },
    visualMap: { min: Math.min(...vals), max: Math.max(...vals), calculable: true, orient: 'horizontal',
      left: 'center', bottom: 0, itemWidth: 12, itemHeight: 120, textStyle: { color: v('--text-faint') },
      inRange: { color: ['#3b1d2a', '#7a3b2e', '#c2762e', '#34d399'] } },
    series: [{ type: 'heatmap', data: hdata, label: { show: true, color: '#fff', fontSize: 10, formatter: p => p.value[2] },
      itemStyle: { borderColor: v('--surface-1'), borderWidth: 2, borderRadius: 4 },
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,.5)' } } }],
  });

  const list = card('Detected Anomalies', `${d.anomalies.length} findings · |z| ≥ 2`); list.style.marginTop = 'var(--s4)';
  if (!d.anomalies.length) list.append(el('div', 'empty', 'No significant anomalies.'));
  else d.anomalies.forEach(a => {
    const it = el('div', `insight ${a.direction === 'drop' ? 'alert' : 'info'}`,
      `<div class="insight-dot"></div><div><div class="insight-title">${a.metric} ${a.direction} · ${a.dimension}</div>
       <div class="insight-detail">${a.value} vs expected ~${a.expected} (<strong>${a.deviation_pct}%</strong>, z=${a.z}) around ${a.label}</div></div>`);
    it.onclick = () => { applyFilter(a.filter); go('funnel'); };
    list.append(it);
  });
  c.append(list);
  // highlight the most anomalous city
  const worst = d.anomalies[0];
  renderCityCR(cr.node, d.city_cr, worst ? (worst.dimension.split(': ')[1]) : null);
};

PAGES.quality = async (c) => {
  skeletonGrid(c, 4, 4);
  let d; try { d = await api('/api/quality'); } catch { c.innerHTML = '<div class="empty">Failed.</div>'; return; }
  c.innerHTML = '';
  const s = d.summary;
  if (!s.available) { c.append(card('Data Quality', '', '<div class="empty">No dbt artifacts found. Build the funnel-warehouse project to populate.</div>')); return; }
  const kg = el('div', 'grid cols-4');
  [['Tests Passed', `${s.tests_passed}/${s.tests_total}`, `${s.pass_rate}% pass`],
   ['Models Built', s.models_built, 'dbt run'],
   ['Last Build', s.elapsed_time ? s.elapsed_time + 's' : '–', 'wall time'],
   ['dbt Version', s.dbt_version || '–', (s.generated_at || '').slice(0, 10)]]
    .forEach(([l, val, sub]) => { const t = card(); t.classList.add('kpi'); t.innerHTML = `<div class="kpi-label">${l}</div><div class="kpi-value tnum" style="font-size:22px">${val}</div><div style="color:var(--text-faint);font-size:11px">${sub}</div>`; kg.append(t); });
  c.append(kg);

  const row = el('div', 'grid cols-2'); row.style.marginTop = 'var(--s4)';
  const tb = card('Tests by Type', '');
  tb.append(sortableTable([{ key: 'kind', label: 'Test type' }, { key: 'passed', label: 'Passed' }, { key: 'total', label: 'Total' }],
    d.tests, { kind: x => `<span class="pill">${x.replace(/_/g, ' ')}</span>`, passed: (x, r) => `<span class="delta ${x === r.total ? 'up' : 'down'}">${x}</span>` }));
  const fr = card('Mart Freshness', '');
  fr.append(sortableTable([{ key: 'table', label: 'Table' }, { key: 'rows', label: 'Rows' }, { key: 'max_date', label: 'Max date' }],
    d.freshness, { rows: fmtInt }));
  row.append(tb, fr); c.append(row);

  const lin = card('Model Lineage', `${d.lineage.nodes.length} nodes · drag to explore · scroll to zoom`); lin.style.marginTop = 'var(--s4)'; lin.dataset.tour = 'lineage';
  const ln = el('div'); ln.className = 'chart'; ln.style.height = '600px'; lin.append(ln); c.append(lin);
  if (d.lineage.available && d.lineage.nodes.length) renderLineage(ln, d.lineage);
  else lin.append(el('div', 'empty', 'No manifest.json found.'));
};

function renderLineage(node, g) {
  const layerColors = [v('--c3'), v('--c5'), v('--c6'), v('--c2')];
  chart(node, {
    tooltip: { formatter: p => p.dataType === 'node' ? `<b>${p.data.name}</b><br>${p.data.layer}` : '' },
    legend: [{ data: g.categories.map((c, i) => ({ name: c })), top: 4, textStyle: { color: v('--text-dim') } }],
    series: [{
      type: 'graph', layout: 'force', roam: true, draggable: true,
      force: { repulsion: 220, edgeLength: [60, 140], gravity: .08 },
      categories: g.categories.map((c, i) => ({ name: c, itemStyle: { color: layerColors[i] } })),
      label: { show: true, color: v('--text'), fontSize: 10, position: 'right' },
      lineStyle: { color: v('--border-strong'), curveness: .15, width: 1.4 },
      edgeSymbol: ['none', 'arrow'], edgeSymbolSize: 6,
      emphasis: { focus: 'adjacency', lineStyle: { width: 2.5, color: v('--accent') } },
      data: g.nodes.map(n => ({ id: n.id, name: n.name, category: n.category, layer: n.layer, symbolSize: n.layer === 'marts' ? 26 : n.layer === 'source' ? 14 : 20 })),
      links: g.links,
    }],
  });
}

PAGES.sheets = async (c) => {
  let d; try { d = await api('/api/sheets'); } catch { d = null; }
  c.innerHTML = '';
  if (!d || !d.available) { c.append(card('Sheet Sync', '', '<div class="empty">Sheet Sync not initialized.<br>Run <code>python -m sheetsync.seed</code> then <code>python -m sheetsync.run</code>.</div>')); return; }
  renderSheets(c, d);
};

function renderSheets(c, d) {
  // header KPIs + sync button
  const t = d.totals;
  const head = el('div', 'grid cols-4');
  [['Sheets Tracked', d.sheets.length, 'studio front-desk logs'],
   ['Rows Merged', fmtInt(t.rows_merged), 'idempotent MERGE'],
   ['Quarantined', t.quarantined, 'drift held back'],
   ['Deletions Caught', t.deletes, 'vs prior snapshot']]
    .forEach(([l, val, sub]) => { const k = card(); k.classList.add('kpi'); k.innerHTML = `<div class="kpi-label">${l}</div><div class="kpi-value tnum" style="font-size:22px">${val}</div><div style="color:var(--text-faint);font-size:11px">${sub}</div>`; head.append(k); });
  c.append(head);

  const bar = el('div'); bar.style.cssText = 'display:flex;gap:8px;margin-top:var(--s4)';
  const syncBtn = el('button', 'btn primary', `<svg><use href="#i-play"/></svg> Sync now`);
  syncBtn.dataset.tour = 'sync';
  syncBtn.onclick = async () => { syncBtn.disabled = true; syncBtn.innerHTML = 'Syncing…'; try { await fetch('/api/sheets/sync', { method: 'POST' }); toast('Sync complete'); go('sheets'); } catch { toast('Sync failed'); syncBtn.disabled = false; } };
  bar.append(syncBtn);
  c.append(bar);

  // sync-source catalog: which sources feed the warehouse, and their status
  const srcCard = card('Sync Sources', 'governed pipelines into the warehouse');
  srcCard.style.marginTop = 'var(--s4)';
  const sources = [
    { name: 'Google Sheets', kind: 'Studio front-desk logs', logo: 'GS', c: 'var(--good)', state: 'active', meta: `${d.sheets.length} sheets · ${t.quarantined} quarantined`, jump: true },
    { name: 'PostgreSQL', kind: 'App database (bookings)', logo: 'PG', c: 'var(--c5)', state: 'available', meta: 'CDC or scheduled extract' },
    { name: 'S3 drop folder', kind: 'Partner CSV / Parquet', logo: 'S3', c: 'var(--c6)', state: 'available', meta: 'contract-validated on arrival' },
    { name: 'Excel upload', kind: 'Ad-hoc finance files', logo: 'XL', c: 'var(--c2)', state: 'available', meta: 'drag-drop, schema-checked' },
  ];
  const stbl = el('div'); stbl.style.cssText = 'display:flex;flex-direction:column;gap:8px';
  sources.forEach(s => {
    const row = el('div'); row.style.cssText = 'display:flex;align-items:center;gap:12px;padding:11px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-1);' + (s.jump ? 'cursor:pointer' : '');
    row.innerHTML = `<div class="conn-logo" style="width:34px;height:34px;color:${s.c}">${s.logo}</div>
      <div style="flex:1"><div style="font-weight:600">${s.name}</div><div style="font-size:11px;color:var(--text-faint)">${s.kind}</div></div>
      <div style="font-size:11px;color:var(--text-dim);text-align:right">${s.meta}</div>
      <span class="conn-status ${s.state === 'active' ? 'connected' : 'available'}">${s.state === 'active' ? '<span class="live-dot"></span> active' : 'available'}</span>`;
    if (s.jump) row.onclick = () => document.querySelector('#sheetDetail')?.scrollIntoView({ behavior: 'smooth' });
    stbl.append(row);
  });
  srcCard.append(stbl);
  c.append(srcCard);

  const detailHead = el('div', 'card-title');
  detailHead.style.cssText = 'margin-top:var(--s5)';
  detailHead.id = 'sheetDetail';
  detailHead.innerHTML = '<span>Google Sheets · sync detail</span><span class="hint">per-sheet health & drift</span>';
  c.append(detailHead);

  // per-sheet health cards
  const grid = el('div', 'grid cols-3'); grid.style.marginTop = 'var(--s4)';
  d.sheets.forEach(s => {
    const drift = s.drift && s.drift.length;
    const sev = s.status === 'quarantined' ? 'alert' : (s.status.includes('delete') ? 'info' : 'good');
    const k = card();
    k.style.borderColor = drift ? 'var(--bad)' : 'var(--border)';
    let body = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <strong>${s.sheet}</strong><span class="delta ${sev === 'good' ? 'up' : sev === 'alert' ? 'down' : 'flat'}">${s.status}</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px;color:var(--text-dim)">
        <div>In: <strong class="tnum">${fmtInt(s.rows_in)}</strong></div>
        <div>Merged: <strong class="tnum">${fmtInt(s.rows_merged)}</strong></div>
        <div>Errors: <strong class="tnum">${fmtInt(s.rows_error)}</strong></div>
        <div>Deletes: <strong class="tnum">${fmtInt(s.deletes)}</strong></div>
      </div>`;
    if (drift) {
      body += `<div style="margin-top:10px;padding:9px;border-radius:8px;background:var(--bad-dim);border:1px solid rgba(251,113,133,.3)">
        <div style="font-size:11px;color:var(--bad);font-weight:600;margin-bottom:4px">⚠ SCHEMA DRIFT · quarantined</div>`;
      s.drift.forEach(dr => {
        body += `<div style="font-size:12px;margin-top:6px">Unknown column <code>${dr.unknown_header}</code><br>
          → suggest <strong>${dr.suggestion}</strong> <span class="pill">${Math.round(dr.confidence * 100)}% conf</span>
          <div style="color:var(--text-faint);font-size:10px;margin-top:2px;font-family:var(--mono)">${dr.evidence}</div>
          <button class="btn" style="margin-top:6px;padding:4px 10px;font-size:11px" data-approve="${dr.unknown_header}|${dr.suggestion}">Approve mapping</button></div>`;
      });
      body += `</div>`;
    }
    if (s.last_sync) body += `<div style="margin-top:8px;font-size:10px;color:var(--text-faint);font-family:var(--mono)">last sync ${s.last_sync} · ${s.duration_ms}ms</div>`;
    k.insertAdjacentHTML('beforeend', body);
    grid.append(k);
  });
  c.append(grid);
  $$('[data-approve]', grid).forEach(b => b.onclick = () => {
    const [hdr, sug] = b.dataset.approve.split('|');
    toast(`Mapping approved: ${hdr} → ${sug}. In production this writes the alias to the contract YAML + re-syncs.`);
    b.disabled = true; b.textContent = 'Approved ✓';
  });

  // recent sync log
  const log = card('Recent Sync Activity', 'audit trail'); log.style.marginTop = 'var(--s4)';
  log.append(sortableTable([
    { key: 'at', label: 'When' }, { key: 'sheet', label: 'Sheet' }, { key: 'status', label: 'Status' },
    { key: 'merged', label: 'Merged' }, { key: 'deletes', label: 'Deletes' }, { key: 'sync_id', label: 'Sync ID' },
  ], d.recent, {
    status: x => `<span class="pill ${x === 'quarantined' ? 'organic' : x.includes('delete') ? 'paid_search' : 'referral'}">${x}</span>`,
    merged: fmtInt, sync_id: x => `<code>${x}</code>`,
  }));
  c.append(log);
}

PAGES.connectors = async (c) => {
  c.innerHTML = '';
  // hero
  const hero = card(); hero.classList.add('hero-card');
  hero.innerHTML = `<div class="hero-mesh"></div>
    <div style="font-size:var(--fs-xl);font-weight:700;letter-spacing:-.02em">Connect data from anywhere</div>
    <div style="color:var(--text-dim);margin-top:6px;max-width:680px;line-height:1.6">
      The hub speaks to databases, cloud warehouses, data lakes, spreadsheets, and REST APIs through one
      governed semantic layer. The <b>AI Analyst queries across every connected source</b> · so a single
      question can join product data, billing, and a spreadsheet without you writing the SQL.</div>`;
  c.append(hero);

  let live = { warehouse: '—', sheets: '—' };
  try { const q = await api('/api/quality'); live.warehouse = (q.freshness || []).reduce((a, b) => a + (b.rows || 0), 0); } catch {}
  try { const s = await api('/api/sheets'); if (s.available) live.sheets = s.sheets.length; } catch {}

  const CONNECTORS = [
    { name: 'DuckDB / Parquet', kind: 'Analytical warehouse', logo: 'DB', c: '#fbbf24', status: 'connected', desc: `Active warehouse powering every page. ${fmtInt(live.warehouse)} rows across marts.`, foot: 'live · read-only' },
    { name: 'Google Sheets', kind: 'Spreadsheet', logo: 'GS', c: '#34d399', status: 'connected', desc: `Governed sync with drift quarantine. ${live.sheets} studio sheets tracked.`, foot: 'live · see Sheet Sync' },
    { name: 'PostgreSQL', kind: 'OLTP database', logo: 'PG', c: '#38bdf8', status: 'available', desc: 'Production app database. Reads via read replica with row-level scoping.', foot: 'connector ready' },
    { name: 'BigQuery', kind: 'Cloud warehouse', logo: 'BQ', c: '#6d7dff', status: 'available', desc: 'Same dbt models run here; partition + cluster aware, cost-guarded.', foot: 'connector ready' },
    { name: 'Snowflake', kind: 'Cloud warehouse', logo: 'SF', c: '#38bdf8', status: 'available', desc: 'Warehouse-of-record option; the semantic layer compiles to Snowflake SQL.', foot: 'connector ready' },
    { name: 'Amazon S3 / Data Lake', kind: 'Object storage', logo: 'S3', c: '#a78bfa', status: 'available', desc: 'Raw event lake (JSON/Parquet). Queried directly via DuckDB httpfs.', foot: 'connector ready' },
    { name: 'Redshift', kind: 'Cloud warehouse', logo: 'RS', c: '#f472b6', status: 'available', desc: 'Legacy warehouse bridge for historical marts.', foot: 'connector ready' },
    { name: 'MySQL', kind: 'OLTP database', logo: 'MY', c: '#fbbf24', status: 'available', desc: 'Secondary operational store; CDC or batch extract.', foot: 'connector ready' },
    { name: 'Excel / CSV upload', kind: 'Flat files', logo: 'XL', c: '#34d399', status: 'available', desc: 'Drag-drop ad-hoc files; validated against a contract before load.', foot: 'connector ready' },
    { name: 'REST / Webhook API', kind: 'API source', logo: 'API', c: '#6d7dff', status: 'available', desc: 'Pull from any JSON API on a schedule, or receive webhooks.', foot: 'connector ready' },
    { name: 'Stripe', kind: 'Billing / SaaS', logo: 'ST', c: '#a78bfa', status: 'beta', desc: 'Subscriptions, invoices & MRR · joined to product data by customer.', foot: 'beta' },
    { name: 'Kafka / Streams', kind: 'Event stream', logo: 'KF', c: '#fb7185', status: 'beta', desc: 'Real-time event ingestion into the lake for near-live metrics.', foot: 'beta' },
  ];

  const kpis = el('div', 'grid cols-4'); kpis.style.marginTop = 'var(--s4)';
  const connected = CONNECTORS.filter(x => x.status === 'connected').length;
  [['Sources Connected', connected, 'live & querying'],
   ['Connectors Available', CONNECTORS.length, 'DB · warehouse · lake · API'],
   ['Unified Query Layer', 'dbt', 'one semantic model'],
   ['AI Reach', 'All', 'analyst spans every source']]
    .forEach(([l, val, sub]) => { const k = card(); k.classList.add('kpi'); k.innerHTML = `<div class="kpi-label">${l}</div><div class="kpi-value tnum" style="font-size:22px">${val}</div><div style="color:var(--text-faint);font-size:11px">${sub}</div>`; kpis.append(k); });
  c.append(kpis);

  const grid = el('div', 'grid cols-3'); grid.style.marginTop = 'var(--s4)';
  CONNECTORS.forEach(cn => {
    const card_ = card(); card_.classList.add('conn', 'tilt');
    const statusLabel = cn.status === 'connected' ? '<span class="live-dot"></span> Connected' : (cn.status === 'beta' ? 'Beta' : 'Available');
    card_.innerHTML = `
      <div class="conn-head">
        <div class="conn-logo" style="color:${cn.c}">${cn.logo}</div>
        <div><div class="conn-name">${cn.name}</div><div class="conn-kind">${cn.kind}</div></div>
      </div>
      <div class="conn-desc">${cn.desc}</div>
      <div class="conn-foot"><span class="conn-status ${cn.status}">${statusLabel}</span><span>${cn.foot}</span></div>`;
    card_.onclick = () => {
      if (cn.status === 'connected' && cn.name.includes('Sheets')) go('sheets');
      else if (cn.status === 'connected') go('quality');
      else toast(`${cn.name} connector · configure with a connection string in deployment.`);
    };
    grid.append(card_);
  });
  c.append(grid);
  enableTilt(grid);
};

// ---------- Member Origins (map + flow lines) ----------
let _worldReady = false;
async function ensureWorldMap() {
  if (_worldReady || (window.echarts && echarts.getMap && echarts.getMap('world'))) { _worldReady = true; return true; }
  const urls = ['https://cdn.jsdelivr.net/npm/echarts@4.9.0/map/json/world.json',
                'https://fastly.jsdelivr.net/npm/echarts@4.9.0/map/json/world.json'];
  for (const u of urls) {
    try { const r = await fetch(u); if (!r.ok) continue; echarts.registerMap('world', await r.json()); _worldReady = true; return true; }
    catch (e) { /* try next */ }
  }
  return false;
}

PAGES.geoflows = async (c) => {
  c.innerHTML = '';
  let d; try { d = await api('/api/geo'); } catch { d = null; }
  if (!d || !d.available) { c.append(card('Member Origins', '', '<div class="empty">Geo data not found. Run <code>python -m data_gen.geo_flows</code>.</div>')); return; }

  const kg = el('div', 'grid cols-4');
  [['Member Reach', fmtInt(d.totals.members), 'across origin cities'],
   ['Origin Cities', d.totals.origins, 'worldwide'],
   ['Hub Cities', d.hubs.length, 'Arden · Brightwater · Crestline'],
   ['Flows Mapped', d.flows.length, 'origin → hub']]
    .forEach(([l, val, sub], i) => { const t = card(); t.classList.add('kpi', 'reveal'); t.innerHTML = `<div class="kpi-label">${l}</div><div class="kpi-value tnum" style="font-size:22px">${val}</div><div style="color:var(--text-faint);font-size:11px">${sub}</div>`; kg.append(t); });
  c.append(kg);

  const mapCard = card('Global Member Flows', 'drag to pan · scroll to zoom · bubble size = members');
  mapCard.style.marginTop = 'var(--s4)';
  const node = el('div'); node.style.height = '600px'; mapCard.append(node); c.append(mapCard);

  const ok = await ensureWorldMap();
  if (!ok) { mapCard.append(el('div', 'empty', 'Could not load the base map (offline?). Flows need the world map.')); return; }

  const HUBC = { ARD: v('--c4'), BRW: v('--c6'), CRL: v('--c5') };
  const land = document.documentElement.dataset.theme === 'light' ? '#e9e2cc' : '#0c3a47';
  const flows = d.flows.map(f => ({ coords: [f.from, f.to], value: f.value, hub: f.hub }));
  const byHub = {};
  flows.forEach(f => (byHub[f.hub] = byHub[f.hub] || []).push(f));
  const origins = d.cities.filter(x => x.kind === 'origin');
  const hubs = d.cities.filter(x => x.kind === 'hub');
  const maxM = Math.max(...origins.map(x => x.members));

  const lineSeries = Object.entries(byHub).flatMap(([hub, arr]) => ([
    { type: 'lines', coordinateSystem: 'geo', zlevel: 1, effect: { show: true, period: 5, trailLength: 0.5, symbol: 'circle', symbolSize: 2.4, color: HUBC[hub] },
      lineStyle: { color: HUBC[hub], width: 0, curveness: 0.32, opacity: 0.6 }, data: arr },
    { type: 'lines', coordinateSystem: 'geo', zlevel: 0,
      lineStyle: { color: HUBC[hub], width: 0.6, opacity: 0.16, curveness: 0.32 }, data: arr },
  ]));

  chart(node, {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item', backgroundColor: v('--surface-3'), borderColor: v('--border-strong'),
      textStyle: { color: v('--text') }, formatter: p => p.seriesType === 'lines'
        ? `${p.data.value.toLocaleString()} members` : `<b>${p.name}</b><br>${(p.value[2] || 0).toLocaleString()} members` },
    geo: { map: 'world', roam: true, silent: true, zoom: 1.15, center: [20, 25],
      itemStyle: { areaColor: land, borderColor: v('--border-strong'), borderWidth: 0.6 },
      emphasis: { disabled: true }, scaleLimit: { min: 0.8, max: 6 } },
    series: [
      ...lineSeries,
      { type: 'scatter', coordinateSystem: 'geo', zlevel: 2,
        data: origins.map(o => ({ name: o.name, value: [o.lng, o.lat, o.members], hub: o.hub })),
        symbolSize: v => 4 + Math.sqrt(v[2] / maxM) * 22,
        itemStyle: { color: p => HUBC[p.data.hub], opacity: 0.85, borderColor: v('--bg'), borderWidth: 0.5 } },
      { type: 'effectScatter', coordinateSystem: 'geo', zlevel: 3, rippleEffect: { scale: 3, brushType: 'stroke' },
        data: hubs.map(h => ({ name: h.name, value: [h.lng, h.lat, h.members] })),
        symbolSize: 16, itemStyle: { color: v('--accent'), shadowBlur: 14, shadowColor: v('--accent') },
        label: { show: true, formatter: '{b}', position: 'right', color: v('--text'), fontWeight: 600, fontSize: 11 } },
    ],
  });

  // hub breakdown
  const row = el('div', 'grid cols-3'); row.style.marginTop = 'var(--s4)';
  d.hubs.forEach(h => {
    const tot = d.hub_totals[h.id];
    const k = card(); k.classList.add('tilt');
    k.innerHTML = `<div style="display:flex;align-items:center;gap:10px">
      <span style="width:12px;height:12px;border-radius:50%;background:${HUBC[h.id]};box-shadow:0 0 10px ${HUBC[h.id]}"></span>
      <div><div style="font-weight:650">${h.name}</div><div style="font-size:11px;color:var(--text-faint)">${h.region}</div></div>
      <div style="margin-left:auto;text-align:right"><div class="tnum" style="font-size:18px;font-weight:700">${fmtInt(tot)}</div><div style="font-size:11px;color:var(--text-faint)">members</div></div></div>`;
    row.append(k);
  });
  c.append(row);
  enableTilt(row);
};

// ---------- AI Agents hub ----------
const STATUS_COLOR = { active: 'var(--good)', busy: 'var(--warn)', idle: 'var(--text-faint)' };
PAGES.agents = async (c) => {
  c.innerHTML = '';
  let d; try { d = await api('/api/agents'); } catch { c.append(card('AI Agents', '', '<div class="empty">Failed to load.</div>')); return; }
  const s = d.summary;

  const hero = card(); hero.classList.add('hero-card');
  hero.innerHTML = `<div class="hero-mesh"></div>
    <div style="font-size:var(--fs-xl);font-weight:750;letter-spacing:-.02em">Your AI team</div>
    <div style="color:var(--text-dim);margin-top:6px;max-width:640px;line-height:1.6">A workspace of specialized agents that plan, build, analyze and ship. Assign them to projects, chat, and let them collaborate. Each answer is grounded in your real data.</div>`;
  c.append(hero);

  const kg = el('div', 'grid cols-4'); kg.style.marginTop = 'var(--s4)';
  [['Agents', s.total, 'specialized roles'], ['Active now', s.active, 'working'],
   ['Avg workload', s.avg_workload + '%', 'across the team'], ['Deliverables', s.deliverables, 'produced']]
    .forEach(([l, val, sub]) => { const t = card(); t.classList.add('kpi', 'reveal'); t.innerHTML = `<div class="kpi-label">${l}</div><div class="kpi-value tnum" style="font-size:22px">${val}</div><div style="color:var(--text-faint);font-size:11px">${sub}</div>`; kg.append(t); });
  c.append(kg);

  // category filter
  const cats = ['All', ...d.categories];
  let activeCat = 'All';
  const chips = el('div'); chips.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:var(--s4)';
  const grid = el('div', 'grid cols-3'); grid.style.marginTop = 'var(--s4)';
  const draw = () => {
    grid.innerHTML = '';
    d.agents.filter(a => activeCat === 'All' || a.cat === activeCat).forEach(a => grid.append(agentCard(a)));
    enableTilt(grid);
  };
  cats.forEach(cat => {
    const ch = el('div', 'chip', cat); if (cat === 'All') ch.style.borderColor = 'var(--accent)';
    ch.onclick = () => { activeCat = cat; $$('.chip', chips).forEach(x => x.style.borderColor = 'var(--border)'); ch.style.borderColor = 'var(--accent)'; draw(); };
    chips.append(ch);
  });
  c.append(chips, grid);
  draw();
};

function agentCard(a) {
  const k = card(); k.classList.add('agent-card', 'tilt');
  k.innerHTML = `
    <div class="agent-top">
      <div class="agent-avatar">${a.init}<span class="agent-dot" style="background:${STATUS_COLOR[a.status]}"></span></div>
      <div style="flex:1;min-width:0">
        <div class="agent-role">${a.role}</div>
        <div class="agent-exp">${a.expertise}</div>
      </div>
    </div>
    <div class="agent-skills">${a.skills.slice(0, 4).map(s => `<span class="skill">${s}</span>`).join('')}</div>
    <div class="agent-load"><div class="agent-load-label"><span>Workload</span><span>${a.workload}%</span></div>
      <div class="agent-load-bar"><div style="width:${a.workload}%;background:${a.workload > 80 ? 'var(--bad)' : a.workload > 60 ? 'var(--warn)' : 'var(--good)'}"></div></div></div>
    <div class="agent-metrics">
      <div><b>${a.tasks}</b><span>tasks</span></div><div><b>${a.deliverables}</b><span>deliverables</span></div><div><b>${a.rating}</b><span>rating</span></div>
    </div>
    <div class="agent-actions">
      <button class="btn primary" data-chat="${a.id}"><svg><use href="#i-ai"/></svg>Chat</button>
      <button class="btn" data-detail="${a.id}">Details</button>
    </div>`;
  k.querySelector('[data-chat]').onclick = (e) => { e.stopPropagation(); startAgentChat(a); };
  k.querySelector('[data-detail]').onclick = (e) => { e.stopPropagation(); openAgentDetail(a); };
  k.onclick = () => openAgentDetail(a);
  return k;
}

function openAgentDetail(a) {
  $('#scrim').classList.add('open');
  const m = $('#agentModal'); m.classList.add('open');
  m.innerHTML = `
    <div class="modal-head">
      <div class="agent-avatar" style="width:44px;height:44px;font-size:16px">${a.init}<span class="agent-dot" style="background:${STATUS_COLOR[a.status]}"></span></div>
      <div><div style="font-weight:700;font-size:16px">${a.role}</div><div class="page-sub">${a.cat} · ${a.status}</div></div>
      <button class="icon-btn" id="agentClose" aria-label="Close"><svg><use href="#i-close"/></svg></button>
    </div>
    <div class="modal-body">
      <div style="color:var(--text-dim);line-height:1.6">${a.expertise[0].toUpperCase() + a.expertise.slice(1)}.</div>
      <div class="field"><label>Capabilities</label><div class="agent-skills">${a.skills.map(s => `<span class="skill">${s}</span>`).join('')}</div></div>
      <div class="grid cols-3" style="gap:10px">
        ${[['Workload', a.workload + '%'], ['Open tasks', a.tasks], ['Rating', a.rating]].map(([l, val]) => `<div class="card" style="padding:12px"><div class="kpi-value tnum" style="font-size:20px">${val}</div><div style="font-size:11px;color:var(--text-faint)">${l}</div></div>`).join('')}
      </div>
      <div class="field"><label>Actions</label>
        <div class="agent-action-grid">
          ${['Chat', 'Assign Task', 'Invite to Project', 'Create Deliverable', 'Review Work', 'Collaborate'].map(x => `<button class="btn" data-act="${x}">${x}</button>`).join('')}
        </div>
      </div>
    </div>`;
  $('#agentClose').onclick = closeAgentModal;
  $$('[data-act]', m).forEach(b => b.onclick = () => {
    if (b.dataset.act === 'Chat') { closeAgentModal(); startAgentChat(a); }
    else { toast(`${b.dataset.act} → ${a.role}. (Demo action)`); }
  });
}
function closeAgentModal() { $('#scrim').classList.remove('open'); $('#agentModal').classList.remove('open'); }

function startAgentChat(a) {
  state.activeAgent = a.id;
  $('#chatPanel').classList.add('open'); $('#fab').style.display = 'none';
  closeAgentModal();
  $('#chatMode').textContent = `${a.role} · ${state.llm && state.llm.enabled ? state.llm.model : 'built-in engine'}`;
  botSay({ text: `Hi, I'm your **${a.role}**. I focus on ${a.expertise}. Ask me anything; I'll ground answers in your real data.`,
    followups: ['Revenue by channel for Q3', 'Which studios miss target?', 'Forecast next month revenue'] });
}

// ---------- filters / export ----------
function applyFilter(f) {
  state.filters = { ...state.filters };
  ['city', 'channel', 'studio'].forEach(k => { if (f[k] != null) state.filters[k] = f[k]; });
  $$('#filterBar select').forEach(s => { const k = s.dataset.filter; if (f[k] != null) s.value = f[k]; });
  toast('Filter applied: ' + Object.values(f).join(', '));
}
function exportCSV(name, rows) {
  if (!rows || !rows.length) return;
  const cols = Object.keys(rows[0]);
  const csv = [cols.join(','), ...rows.map(r => cols.map(c => JSON.stringify(r[c] ?? '')).join(','))].join('\n');
  const a = el('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `fitflow_${name}.csv`; a.click();
  toast('Exported ' + name + '.csv');
}

// ---------- chrome wiring ----------
function wireChrome() {
  $('#toggleSidebar').onclick = () => {
    if (matchMedia('(max-width:860px)').matches) $('#sidebar').classList.toggle('show');
    else $('#app').classList.toggle('collapsed');
  };
  $('#cmdkOpen').onclick = openCmdk;
  $('#scrim').onclick = () => { closeCmdk(); closeModal(); };
  $('#themeToggle').onclick = () => applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmdk(); }
    if (e.key === 'Escape') { closeCmdk(); closeModal(); $('#chatPanel').classList.remove('open'); }
  });
}

// ---------- AI settings modal ----------
const PROVIDER_HINT = {
  deepseek: 'DeepSeek · OpenAI-compatible. Default model: deepseek-chat',
  anthropic: 'Claude (Anthropic). Default model: claude-opus-4-8 · also claude-haiku-4-5, claude-sonnet-4-6',
  openai: 'Any OpenAI-compatible endpoint (OpenAI, OpenRouter, Groq, local Ollama). Default: gpt-4o-mini',
};
let aiProvider = 'deepseek';
function initSettings() {
  $('#aiSettings').onclick = openModal;
  $('#aiModalClose').onclick = closeModal;
  $$('#aiProvider button').forEach(b => b.onclick = () => {
    aiProvider = b.dataset.prov;
    $$('#aiProvider button').forEach(x => x.classList.toggle('on', x === b));
    $('#aiProviderHint').textContent = PROVIDER_HINT[aiProvider];
  });
  $('#aiSave').onclick = saveSettings;
  $('#aiDisconnect').onclick = async () => {
    await fetch('/api/settings/llm/clear', { method: 'POST' });
    reflectLLM({ enabled: false }); paintAiStatus(); toast('Switched to built-in engine');
  };
}
function openModal() { $('#scrim').classList.add('open'); $('#aiModal').classList.add('open'); paintAiStatus(); }
function closeModal() { $('#scrim').classList.remove('open'); $('#aiModal').classList.remove('open'); }
function paintAiStatus() {
  const l = $('#aiStatusLine'), t = $('#aiStatusText');
  if (state.llm && state.llm.enabled) {
    l.className = 'status-line ok'; t.textContent = `Connected: ${state.llm.provider} · ${state.llm.model}`;
  } else {
    l.className = 'status-line off'; t.textContent = 'Using built-in deterministic engine (no key needed)';
  }
}
async function saveSettings() {
  const key = $('#aiKey').value.trim();
  if (!key) { toast('Enter an API key first'); return; }
  const btn = $('#aiSave'); btn.disabled = true; btn.innerHTML = 'Testing…';
  try {
    const res = await fetch('/api/settings/llm', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: aiProvider, api_key: key, model: $('#aiModel').value.trim() || null, test: true }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) { $('#aiStatusLine').className = 'status-line err'; $('#aiStatusText').textContent = data.error || 'Connection failed'; }
    else { reflectLLM(data); paintAiStatus(); toast(`Connected to ${data.provider}`); $('#aiKey').value = ''; }
  } catch { toast('Connection failed'); }
  btn.disabled = false; btn.innerHTML = '<svg><use href="#i-check"/></svg> Test & connect';
}

// ---------- chat ----------
function initChat() {
  $('#fab').onclick = () => { state.activeAgent = null; $('#chatMode').textContent = state.llm && state.llm.enabled ? `${state.llm.provider} · ${state.llm.model}` : 'built-in engine (no key)'; $('#chatPanel').classList.add('open'); $('#chatText').focus(); $('#fab').style.display = 'none'; };
  $('#chatClose').onclick = () => { $('#chatPanel').classList.remove('open'); $('#fab').style.display = ''; };
  const ta = $('#chatText');
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#chatForm').requestSubmit(); } });
  $('#chatForm').onsubmit = e => { e.preventDefault(); const q = ta.value.trim(); if (q) { ta.value = ''; ta.style.height = 'auto'; sendChat(q); } };
  botSay({ text: `Hi! I'm your **AI Analyst** for FitFlow Studios. Ask me about revenue, members, CAC, ROAS, conversion, forecasts or anomalies · in English or Indonesian.`,
    followups: ['Revenue by channel for Q3', 'Kenapa CR Crestline turun September?', 'Which studios miss target?', 'Forecast next month revenue'] });
}
function addMsg(role) { const m = el('div', `msg ${role}`); const b = el('div', 'bubble'); m.append(b); $('#chatBody').append(m); $('#chatBody').scrollTop = 1e6; return b; }
function botSay(ans) {
  const b = addMsg('bot');
  b.innerHTML = mdInline(ans.text || '');
  if (ans.table) b.append(renderMiniTable(ans.table));
  if (ans.chart) { const cn = el('div', 'msg-chart'); b.append(cn); setTimeout(() => chart(cn, ans.chart), 30); }
  if (ans.provenance) { const p = el('div', 'prov', `ƒ ${ans.provenance}`); b.append(p); }
  if (ans.followups && ans.followups.length) {
    const chips = el('div', 'chips');
    ans.followups.forEach(f => { const ch = el('div', 'chip', f); ch.onclick = () => sendChat(f); chips.append(ch); });
    b.append(chips);
  }
  $('#chatBody').scrollTop = 1e6;
}
function renderMiniTable(t) {
  const wrap = el('div', 'msg-table'); const tbl = el('table', 'data');
  tbl.innerHTML = `<thead><tr>${t.columns.map(c => `<th>${c}</th>`).join('')}</tr></thead>
    <tbody>${t.rows.slice(0, 8).map(r => `<tr>${t.columns.map(c => `<td>${r[c] ?? '–'}</td>`).join('')}</tr>`).join('')}</tbody>`;
  wrap.append(tbl); return wrap;
}
async function sendChat(q) {
  if ($('#fab').style.display === 'none') {} else { $('#chatPanel').classList.add('open'); $('#fab').style.display = 'none'; }
  addMsg('user').textContent = q; $('#chatBody').scrollTop = 1e6;
  const typing = addMsg('bot'); typing.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
  try {
    // try streaming endpoint; fall back to JSON
    const res = await fetch('/api/ask/stream', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, agent: state.activeAgent || null }) });
    if (res.status === 429) { typing.closest('.msg').remove(); botSay({ text: '⏳ Rate limit reached · try again in a moment.' }); return; }
    const reader = res.body.getReader(); const dec = new TextDecoder();
    let buf = '', answer = null, narration = '';
    typing.closest('.msg').remove();
    const b = addMsg('bot'); let chartNode = null;
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      const parts = buf.split('\n\n'); buf = parts.pop();
      for (const part of parts) {
        const ev = part.match(/event: (\w+)/)?.[1]; const dataLine = part.match(/data: (.*)/s)?.[1];
        if (!ev || !dataLine) continue;
        const payload = JSON.parse(dataLine);
        if (ev === 'answer') {
          answer = payload;
          if (payload.table) b.append(renderMiniTable(payload.table));
          if (payload.chart) { chartNode = el('div', 'msg-chart'); }
        } else if (ev === 'token') {
          narration += payload.t; b.innerHTML = mdInline(narration);
          if (answer?.table) b.append(renderMiniTable(answer.table));
        } else if (ev === 'done') {
          if (chartNode) { b.append(chartNode); chart(chartNode, answer.chart); }
          if (answer?.provenance) b.append(el('div', 'prov', `ƒ ${answer.provenance}`));
          if (answer?.followups?.length) { const chips = el('div', 'chips'); answer.followups.forEach(f => { const ch = el('div', 'chip', f); ch.onclick = () => sendChat(f); chips.append(ch); }); b.append(chips); }
        }
      }
      $('#chatBody').scrollTop = 1e6;
    }
  } catch (err) {
    typing.closest('.msg')?.remove();
    try { const ans = await (await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q }) })).json(); botSay(ans); }
    catch { botSay({ text: 'Something went wrong reaching the analyst.' }); }
  }
}

// ---------- command palette ----------
let cmdkItems = [], cmdkSel = 0;
function openCmdk() {
  $('#scrim').classList.add('open'); $('#cmdk').classList.add('open');
  const inp = $('#cmdkInput'); inp.value = ''; inp.focus(); buildCmdk('');
  inp.oninput = () => buildCmdk(inp.value);
  inp.onkeydown = e => {
    if (e.key === 'ArrowDown') { cmdkSel = Math.min(cmdkSel + 1, cmdkItems.length - 1); paintCmdk(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { cmdkSel = Math.max(cmdkSel - 1, 0); paintCmdk(); e.preventDefault(); }
    if (e.key === 'Enter') { cmdkItems[cmdkSel]?.run(); }
  };
}
function closeCmdk() { $('#scrim').classList.remove('open'); $('#cmdk').classList.remove('open'); }
function buildCmdk(q) {
  const ql = q.toLowerCase();
  const nav = NAV.map(n => ({ icon: n.icon, label: n.label, tag: 'Page', run: () => { closeCmdk(); go(n.id); } }));
  const asks = ['Revenue by channel for Q3', 'Why did CR drop in Crestline?', 'Which studios miss target?', 'Forecast next month revenue', 'CAC per channel last month']
    .map(a => ({ icon: 'i-ai', label: a, tag: 'Ask AI', run: () => { closeCmdk(); sendChat(a); } }));
  cmdkItems = [...nav, ...asks].filter(i => !ql || i.label.toLowerCase().includes(ql));
  cmdkSel = 0; paintCmdk();
}
function paintCmdk() {
  const list = $('#cmdkList'); list.innerHTML = '';
  cmdkItems.forEach((it, i) => {
    const row = el('div', 'cmdk-row' + (i === cmdkSel ? ' sel' : ''), `<svg><use href="#${it.icon}"/></svg><span>${it.label}</span><span class="tag">${it.tag}</span>`);
    row.onclick = it.run; row.onmouseenter = () => { cmdkSel = i; };
    list.append(row);
  });
  if (!cmdkItems.length) list.append(el('div', 'empty', 'No matches'));
}

// ---------- guided tour ----------
const TOUR = [
  { sel: '[data-tour="kpi"]', title: '1 · Live KPIs', body: 'Every tile is a real aggregate from the warehouse with month-over-month deltas. No hardcoded numbers.' },
  { sel: '[data-tour="insights"]', title: '2 · Auto-Insights', body: 'This feed is generated by an anomaly + target-pace engine. Click any item to jump into a pre-filtered view.' },
  { sel: '[data-tour="anomalystory"]', title: '3 · The story it found', body: "Crestline's lead quality collapses from September · visible here, hidden in blended averages. The AI explains why.", page: 'overview' },
  { sel: '#fab', title: '4 · AI Analyst (no API key)', body: 'Ask in Indonesian or English. Answers carry real numbers, a chart, and the SQL provenance · all from a deterministic engine.' },
  { sel: '[data-tour="lineage"]', title: '5 · Real dbt lineage', body: 'Parsed live from dbt manifest.json · staging → marts. This is the data-engineering proof.', page: 'quality' },
];
let tourIdx = 0;
async function startTour() {
  tourIdx = 0; showTourStep();
}
async function showTourStep() {
  $('#tourLayer')?.remove();
  const step = TOUR[tourIdx]; if (!step) return;
  if (step.page && state.page !== step.page) { go(step.page); await new Promise(r => setTimeout(r, 450)); }
  if (step.sel === '#fab' && $('#fab').style.display === 'none') { $('#chatClose').click(); }
  const target = $(step.sel); if (!target) { tourIdx++; return showTourStep(); }
  const r = target.getBoundingClientRect();
  const layer = el('div', 'tour'); layer.id = 'tourLayer';
  const cardE = el('div', 'tour-card');
  cardE.innerHTML = `<h4>${step.title}</h4><p>${step.body}</p>
    <div class="tour-foot"><div class="tour-dots">${TOUR.map((_, i) => `<i class="${i === tourIdx ? 'on' : ''}"></i>`).join('')}</div>
    <div><button class="btn ghost" id="tourSkip">Skip</button> <button class="btn primary" id="tourNext">${tourIdx === TOUR.length - 1 ? 'Done' : 'Next'}</button></div></div>`;
  layer.append(cardE); document.body.append(layer);
  // position card near target
  let top = r.bottom + 12, left = r.left;
  if (top + 180 > innerHeight) top = Math.max(20, r.top - 190);
  left = Math.min(left, innerWidth - 340);
  cardE.style.top = top + 'px'; cardE.style.left = Math.max(16, left) + 'px';
  // spotlight ring
  target.style.outline = '2px solid var(--accent)'; target.style.outlineOffset = '3px'; target.style.borderRadius = '14px';
  target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const cleanup = () => { target.style.outline = ''; layer.remove(); };
  $('#tourSkip').onclick = cleanup;
  $('#tourNext').onclick = () => { cleanup(); tourIdx++; if (tourIdx < TOUR.length) showTourStep(); else toast('Tour complete · explore freely!'); };
}
