/* Peças reutilizáveis do protótipo: moldura de tela, barras, mapa, gráficos. Tudo visual, sem lógica real. */
const SCREENS = [];
const GROUPS = [
  { id: 'acesso', name: 'Acesso', color: '#8b5cf6' },
  { id: 'loja', name: 'Lojista', color: '#ffb020' },
  { id: 'ent', name: 'Entregador', color: '#22c38e' },
  { id: 'cli', name: 'Cliente', color: '#3b9bff' },
  { id: 'adm', name: 'Console admin', color: '#ff6b8b' },
];
function screen(def) {
  const s = { kind: 'phone', ...def };
  const i = def.after ? SCREENS.findIndex(x => x.id === def.after) : -1;
  if (i >= 0) { let j = i + 1; while (SCREENS[j] && SCREENS[j].after === def.after) j++; SCREENS.splice(j, 0, s); } else SCREENS.push(s);
}
function getScreen(id) { return SCREENS.find(s => s.id === id); }
function renderScreen(id) { const s = getScreen(id); return s ? s.html() : ''; }

/* ---------- moldura de telefone ---------- */
function statusBar(light) {
  return `<div class="sb ${light ? 'sb-light' : ''}"><span class="sb-time">9:41</span><span class="sb-isl"></span><span class="sb-icons">
    <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor"/><rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor"/></svg>
    <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0zM3.4 6.8a6.5 6.5 0 0 1 9.2 0l-1.4 1.4a4.5 4.5 0 0 0-6.4 0zM1 4.4a10 10 0 0 1 14 0l-1.4 1.4a8 8 0 0 0-11.2 0z" fill="currentColor"/></svg>
    <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="17" height="9" rx="2" fill="currentColor"/><rect x="25" y="4.5" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".45"/></svg>
  </span></div>`;
}
function P(body, { dark = false, light = null, cls = '' } = {}) {
  const sbLight = light ?? dark;
  return `<div class="scr ${dark ? 'scr-dark' : ''} ${cls}">${statusBar(sbLight)}${body}<div class="home-ind ${sbLight ? 'hi-light' : ''}"></div></div>`;
}
function appBar(title, { back = null, close = null, right = '', sub = '', float = false } = {}) {
  const left = back ? `<button class="ab-btn" data-go="${back}" aria-label="Voltar">${ic('chevL', 22)}</button>`
    : close ? `<button class="ab-btn" data-go="${close}" aria-label="Fechar">${ic('x', 20)}</button>` : '<span class="ab-sp"></span>';
  return `<div class="ab ${float ? 'ab-float' : ''}">${left}<div class="ab-t"><h1>${title}</h1>${sub ? `<small>${sub}</small>` : ''}</div><div class="ab-r">${right || '<span class="ab-sp"></span>'}</div></div>`;
}
const iconBtn = (name, go = '', extra = '') => `<button class="ab-btn ${extra}" ${go ? `data-go="${go}"` : ''}>${ic(name, 20)}</button>`;

function tabBar(items, active) {
  return `<nav class="tabbar">${items.map(it => it.fab
    ? `<button class="tb-fab" data-go="${it.go}" aria-label="${it.label}">${ic(it.icon, 26)}</button>`
    : `<button class="tb-it ${it.id === active ? 'on' : ''}" data-go="${it.go}">${ic(it.icon, 22)}<span>${it.label}</span></button>`).join('')}</nav>`;
}
const tabLoja = a => tabBar([
  { id: 'inicio', icon: 'home', label: 'Início', go: 'loja-inicio' },
  { id: 'pedidos', icon: 'box', label: 'Pedidos', go: 'loja-pedidos' },
  { fab: true, icon: 'plus', label: 'Novo pedido', go: 'loja-novo-pedido' },
  { id: 'rotas', icon: 'route', label: 'Rotas', go: 'loja-rotas' },
  { id: 'perfil', icon: 'user', label: 'Perfil', go: 'loja-perfil' }], a);
const tabEnt = a => tabBar([
  { id: 'inicio', icon: 'home', label: 'Início', go: 'ent-inicio' },
  { id: 'rotas', icon: 'route', label: 'Rotas', go: 'ent-mkt' },
  { id: 'carteira', icon: 'wallet', label: 'Carteira', go: 'ent-carteira' },
  { id: 'perfil', icon: 'user', label: 'Perfil', go: 'ent-perfil' }], a);
const tabCli = a => tabBar([
  { id: 'pedidos', icon: 'box', label: 'Pedidos', go: 'cli-pedidos' },
  { id: 'descobrir', icon: 'sparkle', label: 'Descobrir', go: 'cli-descobrir' },
  { id: 'moedas', icon: 'gift', label: 'Moedas', go: 'cli-carteira' },
  { id: 'perfil', icon: 'user', label: 'Perfil', go: 'cli-pedidos' }], a);

/* ---------- pequenos componentes ---------- */
const av = (txt, hue = 280, size = 40) => `<span class="av" style="--h:${hue};--s:${size}px">${txt}</span>`;
const badge = (txt, tone = 'brand') => `<span class="bd bd-${tone}">${txt}</span>`;
const STATUS = {
  novo: ['Pacote novo', 'brand'], pend: ['Aguardando Pix', 'amber'], rota: ['Em rota', 'blue'],
  ok: ['Entregue', 'ok'], cancel: ['Cancelado', 'danger'], busca: ['Buscando', 'violet'], coleta: ['Coleta', 'amber'],
};
const st = k => badge(STATUS[k][0], STATUS[k][1]);
function fld(label, value = '', { icon = '', ph = '', suffix = '', prefix = '', type = 'text', hint = '', cls = '' } = {}) {
  return `<label class="fld ${cls}"><span class="fld-l">${label}</span><span class="inp">${icon ? ic(icon, 18) : ''}${prefix ? `<em class="pre">${prefix}</em>` : ''}<input type="${type}" value="${value}" placeholder="${ph}">${suffix}</span>${hint ? `<span class="fld-h">${hint}</span>` : ''}</label>`;
}
const seg = (opts, on = 0, cls = '') => `<div class="seg ${cls}" data-seg>${opts.map((o, i) => `<button class="${i === on ? 'on' : ''}">${o}</button>`).join('')}</div>`;
const toggle = (on = true) => `<span class="tg ${on ? 'on' : ''}" data-toggle><i></i></span>`;
const steps = (n, total, label) => `<div class="steps"><div class="steps-bar">${Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div><span>${label}</span></div>`;
function sheet(content, { dark = false, cls = '' } = {}) {
  return `<div class="sheet ${dark ? 'sheet-dark' : ''} ${cls}"><div class="grab"></div>${content}</div>`;
}
function overlay(baseId, content, { kind = 'sheet', dark = false, cls = '' } = {}) {
  const box = kind === 'dialog' ? `<div class="dialog ${cls}">${content}</div>` : sheet(content, { dark, cls });
  return `${renderScreen(baseId)}<div class="scrim" data-go="${baseId}"></div>${box}`;
}
const row = (left, main, sub, right = '', go = '') =>
  `<div class="row" ${go ? `data-go="${go}"` : ''}>${left}<div class="row-m"><b>${main}</b>${sub ? `<small>${sub}</small>` : ''}</div>${right}</div>`;
const tile = (icon, tone = 'brand') => `<span class="tile tile-${tone}">${ic(icon, 20)}</span>`;
const brl = v => 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/* ---------- mapa estilizado ---------- */
function mapSVG({ w = 390, h = 420, route = '', route2 = '', ahead = '', pts = [], rider = null, dark = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark', radar = null, many = null, seed = 1, heading = 0 } = {}) {
  const c = dark
    ? { road: '#2b2639', blk: '#1b1826', park: '#18291f', water: '#13233a', main: '#3a3350', casing: '#0e0c15' }
    : { road: '#ffffff', blk: '#ecebf3', park: '#d6eedd', water: '#cfe2f7', main: '#ffeec2', casing: '#ffffff' };
  let blocks = '';
  for (let gx = -4; gx < Math.ceil(w / 52) + 4; gx++)
    for (let gy = -4; gy < Math.ceil(h / 46) + 4; gy++) {
      const r = (((gx * 7 + gy * 13 + seed * 5) % 11) + 11) % 11;
      const ww = r === 5 ? 96 : 44;
      if (r === 6) continue;
      blocks += `<rect x="${gx * 52}" y="${gy * 46}" width="${ww}" height="38" rx="6" fill="${r === 3 || r === 8 && seed % 2 ? c.park : c.blk}"/>`;
    }
  const water = `<path d="M${-40} ${h * 0.78} C ${w * 0.25} ${h * 0.62}, ${w * 0.45} ${h * 1.02}, ${w + 40} ${h * 0.86}" stroke="${c.water}" stroke-width="34" fill="none"/>`;
  const avenues = `<path d="M-20 ${h * 0.3} L ${w + 20} ${h * 0.18}" stroke="${c.main}" stroke-width="11"/><path d="M${w * 0.62} -20 L ${w * 0.5} ${h + 20}" stroke="${c.main}" stroke-width="11"/>`;
  let r = '';
  if (ahead) r += `<path d="${ahead}" stroke="${dark ? '#6b6488' : '#a9a3c4'}" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="1 9"/>`;
  if (route) r += `<path d="${route}" stroke="${c.casing}" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${route}" stroke="url(#rg)" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round" class="route-anim"/>`;
  if (route2) r += `<path d="${route2}" stroke="${c.casing}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="${route2}" stroke="#ffb020" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-dasharray="10 7"/>`;
  let m = '';
  if (radar) m += [0, 1, 2].map(i => `<circle cx="${radar[0]}" cy="${radar[1]}" r="20" class="radar" style="animation-delay:${i * 0.8}s"/>`).join('');
  if (many) m += many.map(([x, y, t]) => `<circle cx="${x}" cy="${y}" r="${t === 'r' ? 6 : 4.5}" fill="${t === 'r' ? '#6a3df0' : t === 'a' ? '#ffb020' : '#22c38e'}" stroke="${c.casing}" stroke-width="2.5"/>`).join('');
  pts.forEach(p => {
    if (p.t === 'store') m += `<g transform="translate(${p.x} ${p.y})"><rect x="-15" y="-15" width="30" height="30" rx="10" fill="#ffb020" stroke="${c.casing}" stroke-width="3"/><path d="M-6 -2 -5 -7h10l1 5M-6 -2v8h12v-8M-6 -2h12" stroke="#2a1d00" stroke-width="1.8" fill="none" stroke-linejoin="round"/></g>`;
    else if (p.t === 'done') m += `<g transform="translate(${p.x} ${p.y})"><circle r="11" fill="#22c38e" stroke="${c.casing}" stroke-width="3"/><path d="m-4.5 0 3 3 6-6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`;
    else if (p.t === 'dest') m += `<g transform="translate(${p.x} ${p.y - 18})"><path d="M0 18s-13-11-13-21a13 13 0 0 1 26 0c0 10-13 21-13 21z" fill="#6a3df0" stroke="${c.casing}" stroke-width="3"/><circle cy="-3" r="5" fill="#fff"/></g>`;
    else m += `<g transform="translate(${p.x} ${p.y})"><circle r="12" fill="${dark ? '#f2f0f8' : '#16131f'}" stroke="${c.casing}" stroke-width="3"/><text y="4.2" text-anchor="middle" font-size="11.5" font-weight="700" fill="${dark ? '#16131f' : '#fff'}" font-family="Geist, sans-serif">${p.n || ''}</text></g>`;
  });
  if (rider) m += `<g transform="translate(${rider[0]} ${rider[1]})"><circle r="26" fill="#6a3df0" opacity=".16" class="pulse"/><circle r="16" fill="#6a3df0" stroke="${c.casing}" stroke-width="3.5"/><path d="M-5.5 5 0 -7l5.5 12L0 2z" fill="#fff" transform="rotate(${heading})"/></g>`;
  return `<svg class="map" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="rg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#5b2be0"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="${c.road}"/>
    <g transform="rotate(-14 ${w / 2} ${h / 2})">${blocks}</g>${water}${avenues}${r}${m}</svg>`;
}

/* ---------- gráficos ---------- */
function spark(vals, { w = 96, h = 30, color = 'var(--brand)', fill = true } = {}) {
  const mx = Math.max(...vals), mn = Math.min(...vals), sx = w / (vals.length - 1);
  const pts = vals.map((v, i) => [i * sx, h - 3 - ((v - mn) / (mx - mn || 1)) * (h - 6)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const id = 'sp' + Math.random().toString(36).slice(2, 7);
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>${fill ? `<path d="${d} L ${w} ${h} L 0 ${h}z" fill="url(#${id})"/>` : ''}<path d="${d}" stroke="${color}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function bars(vals, { w = 300, h = 120, hi = -1, labels = [], color = 'var(--brand)', muted = 'var(--surface-3)' } = {}) {
  const mx = Math.max(...vals), bw = w / vals.length, gap = Math.min(10, bw * 0.3);
  return `<svg class="bars" viewBox="0 0 ${w} ${h + (labels.length ? 18 : 0)}" width="100%">${vals.map((v, i) => {
    const bh = Math.max(4, (v / mx) * (h - 4));
    return `<rect x="${i * bw + gap / 2}" y="${h - bh}" width="${bw - gap}" height="${bh}" rx="${Math.min(8, (bw - gap) / 2)}" fill="${i === hi ? color : muted}"/>${labels[i] ? `<text x="${i * bw + bw / 2}" y="${h + 14}" text-anchor="middle" font-size="10.5" fill="var(--muted)">${labels[i]}</text>` : ''}`;
  }).join('')}</svg>`;
}
function area(series, { w = 640, h = 200, labels = [], colors = ['#6a3df0', '#ffb020'] } = {}) {
  const all = series.flat(), mx = Math.max(...all) * 1.1;
  const grid = [0.25, 0.5, 0.75, 1].map(f => `<line x1="0" x2="${w}" y1="${h - f * h}" y2="${h - f * h}" stroke="var(--line)" stroke-dasharray="3 5"/>`).join('');
  const paths = series.map((vals, si) => {
    const sx = w / (vals.length - 1);
    const pts = vals.map((v, i) => [i * sx, h - (v / mx) * h]);
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; const cx = (x0 + x1) / 2; d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`; }
    const col = colors[si];
    return `<defs><linearGradient id="ar${si}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="${si ? .12 : .3}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${d} L ${w} ${h} L 0 ${h}z" fill="url(#ar${si})"/><path d="${d}" stroke="${col}" stroke-width="${si ? 2 : 2.6}" fill="none" ${si ? 'stroke-dasharray="5 5"' : ''}/>`;
  }).join('');
  const lab = labels.map((l, i) => `<text x="${(i / (labels.length - 1)) * w}" y="${h + 18}" text-anchor="${i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}" font-size="11" fill="var(--muted)">${l}</text>`).join('');
  return `<svg class="area" viewBox="0 0 ${w} ${h + 24}" width="100%" preserveAspectRatio="none">${grid}${paths}${lab}</svg>`;
}
function donut(segs, size = 140, thick = 18, center = '') {
  const r = (size - thick) / 2, C = 2 * Math.PI * r, tot = segs.reduce((a, s) => a + s.v, 0);
  let off = 0;
  const arcs = segs.map(s => { const len = (s.v / tot) * C; const a = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${s.c}" stroke-width="${thick}" stroke-dasharray="${len - 3} ${C - len + 3}" stroke-dashoffset="${-off}" stroke-linecap="round"/>`; off += len; return a; }).join('');
  return `<div class="donut" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" style="transform:rotate(-90deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="${thick}"/>${arcs}</svg><div class="donut-c">${center}</div></div>`;
}
function ring(pct, size = 120, thick = 10, color = 'var(--brand)', center = '') {
  const r = (size - thick) / 2, C = 2 * Math.PI * r;
  return `<div class="donut" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" style="transform:rotate(-90deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".12" stroke-width="${thick}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${thick}" stroke-dasharray="${C * pct} ${C}" stroke-linecap="round"/></svg><div class="donut-c">${center}</div></div>`;
}

/* ---------- console admin (desktop) ---------- */
const ADM_NAV = [
  ['adm-visao', 'grid', 'Visão geral'], ['adm-usuarios', 'users', 'Usuários'], ['adm-rotas', 'route', 'Rotas ao vivo'],
  ['adm-financeiro', 'dollar', 'Financeiro'], ['adm-documentos', 'shield', 'Documentos', '7'], ['adm-publicidade', 'megaphone', 'Publicidade'], ['adm-anuncios', 'chart', 'Anúncios · métricas'], ['adm-recompensas', 'gift', 'Moedas e brindes', '12'],
  ['adm-chamados', 'inbox', 'Chamados', '3'], ['adm-config', 'sliders', 'Configurações'],
];
function adm(active, title, sub, actions, body) {
  return `<div class="adm">
    <aside class="adm-side">
      <div class="adm-brand">${logoMark(30)}<b>flech</b><span>console</span></div>
      <div class="adm-search">${ic('search', 16)}<span>Buscar</span><kbd>⌘K</kbd></div>
      <nav>${ADM_NAV.map(([id, i, l, n]) => `<button class="${id === active ? 'on' : ''}" data-go="${id}">${ic(i, 18)}<span>${l}</span>${n ? `<em>${n}</em>` : ''}</button>`).join('')}</nav>
      <div class="adm-me">${av('MA', 300, 34)}<div><b>Master</b><small>Administrador</small></div><button data-go="adm-login" title="Sair">${ic('logout', 16)}</button></div>
    </aside>
    <section class="adm-main">
      <header class="adm-top"><div><h1>${title}</h1><p>${sub}</p></div><div class="adm-acts">${actions}</div></header>
      <div class="adm-body">${body}</div>
    </section></div>`;
}
