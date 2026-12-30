/* Gerado por tools/fx-proto/build.js a partir de design/flech-redesign — não editar à mão. */
window.FX = (function () {
/* Ícones de traço (24px), desenhados para o redesign Flech. */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  route: '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H17a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h8.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>',
  wallet: '<path d="M19 7V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V6"/><path d="M16.5 13.5h.01"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',
  chevL: '<path d="m15 18-6-6 6-6"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>',
  chevD: '<path d="m6 9 6 6 6-6"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  qr: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3zM21 14v.01M14 21v.01"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  moto: '<circle cx="6" cy="18.2" r="2.4"/><circle cx="18.6" cy="18.2" r="2.4"/><path d="M14 5h2.7l2.1 10.6M8.4 18.2h5c.6-2.7 1.9-4.2 4.4-4.9M3 16.6c.2-2.6 1.7-4.1 4.2-4.1h4l1.2 5.7M3.5 5h6v4.6h-6z"/>',
  bike: '<circle cx="5.5" cy="17" r="3.5"/><circle cx="18.5" cy="17" r="3.5"/><path d="M5.5 17 9 9.5h6.5l3 7.5M12 17l-3-7.5M14 6h2.5l-1 3.5"/>',
  car: '<path d="M5 17H3v-5l2-5h14l2 5v5h-2M3 12h18"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  shield: '<path d="M12 22s8-3 8-10V5l-8-3-8 3v7c0 7 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  store: '<path d="M3 9 4.5 4h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6"/>',
  truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUp: '<path d="M7 17 17 7M8 7h9v9"/>',
  arrowDown: '<path d="M17 7 7 17M16 17H7V8"/>',
  turnR: '<path d="M5 20v-7a4 4 0 0 1 4-4h10M15 5l4 4-4 4"/>',
  nav: '<path d="M3 11 22 2l-9 19-2-8z"/>',
  flag: '<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1zM17 9a4 4 0 0 1 0 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>',
  dollar: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  dots: '<path d="M12 5h.01M12 12h.01M12 19h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  power: '<path d="M12 2v10M18.4 6.6a9 9 0 1 1-12.8 0"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v9H5v-9M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  whats: '<path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.3-1.3-2-1-1 1a4 4 0 0 1-2.5-2.5l1-1-1-2z"/>',
  grip: '<path d="M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3M17 6l3 3M15 8l2 2"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/>',
  paperclip: '<path d="m21 11-9 9a5.5 5.5 0 0 1-8-8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3"/>',
};

function ic(name, size = 20, extra = '') {
  return `<svg class="ic ${extra}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/* Símbolo da marca: flecha cravada no alvo (redesenhado a partir do logo atual). */
function logoMark(size = 32, { dark = false, plate = true } = {}) {
  const shaft = dark ? '#ffffff' : 'var(--ink)';
  const mark = `
    <ellipse cx="64" cy="76" rx="20" ry="6.5" fill="none" stroke="#ffb020" stroke-width="5"/>
    <ellipse cx="64" cy="76" rx="8" ry="3" fill="${plate ? '#fff' : shaft}"/>
    <line x1="22" y1="20" x2="64" y2="75" stroke="${plate ? '#fff' : shaft}" stroke-width="8" stroke-linecap="round"/>
    <path d="M37 37 40 21 31 10 26 23z" fill="#ffb020"/>
    <path d="M33 41 18 40 9 29 22 26z" fill="#ffb020"/>`;
  if (!plate) return `<svg width="${size}" height="${size}" viewBox="0 0 92 92" aria-hidden="true">${mark}</svg>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="lg${size}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#5b2be0"/></linearGradient></defs><rect width="100" height="100" rx="28" fill="url(#lg${size})"/><g transform="translate(6 2)">${mark}</g></svg>`;
}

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

/* ============ PUBLICIDADE + MOEDAS (cliente) e carrosséis para lojista/entregador ============ */
Object.assign(ICONS, {
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>',
  bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M13 6v2M13 11v2M13 16v2"/>',
  candle: '<path d="M9 10h6v11H9zM12 10V7"/><path d="M12 3c1.5 1.5 1.5 3 0 4-1.5-1-1.5-2.5 0-4z"/>',
  coffee: '<path d="M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 2v3M12 2v3"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 4 13c0-6 8-10 16-10 0 8-4 16-10 16zM4 21c3-5 6-8 11-11"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  cake: '<path d="M4 21h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2zM4 16c2 1 4 1 5.3 0 1.4-1 4-1 5.4 0 1.3 1 3.3 1 5.3 0M12 12V8M12 4.5c.8.8.8 1.7 0 2.3-.8-.6-.8-1.5 0-2.3z"/>',
  pill: '<path d="M10.5 20.5 3.5 13.5a5 5 0 0 1 7-7l7 7a5 5 0 0 1-7 7zM8.5 8.5l7 7"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>',
  shirt: '<path d="M20.4 6.6 16 4a4 4 0 0 1-8 0L3.6 6.6l1.6 4.2 2.8-1V20h8V9.8l2.8 1z"/>',
});
const coin = (s = 16) => `<svg class="coin-ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="cg${s}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset=".55" stop-color="#ffb020"/><stop offset="1" stop-color="#e08600"/></linearGradient></defs><circle cx="12" cy="12" r="11" fill="url(#cg${s})" stroke="#b86e00" stroke-width="1"/><circle cx="12" cy="12" r="8" fill="none" stroke="#fff5" stroke-width="1.3"/><path d="M12 6.4v11.2M14.9 8.6h-4.1a1.7 1.7 0 0 0 0 3.4h2.4a1.7 1.7 0 0 1 0 3.4H9" stroke="#7a4500" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;


return { ic, logoMark, av, badge, st, STATUS, fld, seg, toggle, steps, sheet, row, tile, brl, mapSVG, spark, bars, area, donut, ring, tabBar, coin, ICONS };
})();

/* Comportamento de front-end das telas novas do redesign (vai junto no fx-ui.js).
   O que ainda não tem back-end fica só na tela (estático) até ser ligado. */
// Veículos 3D (img/veiculos). Sem tipo conhecido, mostra a moto.
FX.veicNome = (t) => { const n = String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(); return n === 'bike' ? 'bicicleta' : ['bicicleta', 'patinete', 'scooter', 'moto', 'carro', 'van', 'caminhao'].includes(n) ? n : 'moto'; };
FX.v3d = (t, px) => `<img class="fx-v3d" src="img/veiculos/${FX.veicNome(t)}.webp" style="width:${px}px;height:${px}px" alt="">`;
window.fxVeicPinta = (id, tipo, px) => { const el = document.getElementById(id); if (el) el.innerHTML = FX.v3d(tipo, px); };
window.fxTipoCadastro = 'loja';
window.FX_PLACEHOLDERS = {
  loja: { 'input-nome': 'Ateliê Lume', 'fx-cad-email': 'contato@sualoja.com.br', 'input-whatsapp-cad': '(11) 98765-4321', 'fx-cad-rua': 'Rua Fradique Coutinho', 'fx-cad-num': '1240', 'fx-cad-comp': 'Loja 2', 'fx-cad-bairro': 'Pinheiros', 'fx-cad-ref': 'Ao lado da padaria' },
  entrega: { 'input-nome': 'Diego Santana', 'fx-cad-email': 'diego@email.com', 'input-whatsapp-cad': '(11) 99123-4567', 'fx-cad-rua': 'Rua das Palmeiras', 'fx-cad-num': '85', 'fx-cad-comp': 'Casa 2', 'fx-cad-bairro': 'Jardim Bonfiglioli', 'fx-cad-ref': 'Portão cinza' },
};

window.fxSelecionarTipo = function (tipo) {
  if (tipo !== window.fxTipoCadastro && window.fxCadFoto) { window.fxCadFoto = ''; fxCadFotoPinta(); }
  window.fxTipoCadastro = tipo;
  if (typeof window.selecionarTipoCadastro === 'function') window.selecionarTipoCadastro(tipo);
  const gCnh = document.getElementById('group-cnh');
  if (gCnh) gCnh.classList.toggle('hidden', tipo !== 'entrega');
  fxSenhaGoogle();
  if (window.fxValidarCadastroAoVivo) window.fxValidarCadastroAoVivo();
  document.querySelectorAll('[data-fx-tipo-card]').forEach((c) => c.classList.toggle('active', c.dataset.fxTipoCard === tipo));
  document.querySelectorAll('[data-fx-so]').forEach((el) => el.classList.toggle('hidden', !el.dataset.fxSo.split(' ').includes(tipo)));
  const titulos = { loja: ['Conte sobre sua loja', 'Onde os entregadores coletam?'], entrega: ['Conte sobre você', 'Onde você mora?'] };
  const [t2, t3] = titulos[tipo] || titulos.loja;
  const h2 = document.getElementById('fx-cad-titulo-dados'); if (h2) h2.textContent = t2;
  const h3 = document.getElementById('fx-cad-titulo-endereco'); if (h3) h3.textContent = t3;
  // Exemplos (placeholders) de acordo com quem está se cadastrando.
  const ph = (window.FX_PLACEHOLDERS[tipo] || window.FX_PLACEHOLDERS.loja);
  Object.keys(ph).forEach((id) => { const el = document.getElementById(id); if (el) el.placeholder = ph[id]; });
};

window.fxForcaSenha = function (v) {
  const s = String(v || '');
  let n = 0;
  if (s.length >= 6) n++;
  if (/[A-Za-z]/.test(s) && /\d/.test(s)) n++;
  if (s.length >= 8) n++;
  if (s.length >= 10 || /[^A-Za-z0-9]/.test(s)) n++;
  const bars = document.querySelectorAll('#fx-forca-senha i');
  bars.forEach((b, i) => b.classList.toggle('on', i < n));
  const txt = document.getElementById('fx-forca-senha-txt');
  if (txt) {
    const rot = ['', 'Senha fraca', 'Senha média', 'Senha forte', 'Senha muito forte'];
    txt.textContent = s ? rot[n] || 'Senha fraca' : '';
    txt.style.color = n >= 3 ? 'var(--ok)' : n === 2 ? '#b77400' : 'var(--danger)';
  }
};

/* Logotipo da loja / foto do entregador: obrigatório no cadastro (dono, 30/12/2026). */
window.fxPreviewLogo = async function (input) {
  const f = input.files && input.files[0];
  input.value = '';
  if (!f) return;
  try { window.fxCadFoto = await window.redimensionarImagemParaDataUrl(f); } catch (e) { fxMostrarErrosCadastro('dados', [['fx-logo-box', 'Não abriu. Escolha outra imagem.']]); return; }
  fxCadFotoPinta();
  const l = document.getElementById('fx-cad-foto');
  l?.classList.remove('fx-erro');
  if (l?.nextElementSibling?.classList.contains('fx-erro-msg')) l.nextElementSibling.remove();
  window.fxValidarCadastroAoVivo();
};
window.fxCadFotoPinta = function () {
  const box = document.getElementById('fx-logo-box'); if (!box) return;
  const v = window.fxCadFoto || '';
  box.style.backgroundImage = v ? `url(${v})` : '';
  box.classList.toggle('fx-tem', !!v);
};

window.fxBuscarCep = async function (valor) {
  const cep = String(valor || '').replace(/\D/g, '');
  const card = document.getElementById('fx-cep-card');
  const badge = document.getElementById('fx-cep-badge');
  const geral = document.getElementById('fx-cep-geral');
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
  if (cep.length !== 8) { if (card) card.classList.add('hidden'); if (badge) badge.classList.add('hidden'); if (geral) geral.classList.add('hidden'); return; }
  // Trocou o CEP: apaga rua/bairro/cidade/UF do CEP anterior antes de buscar.
  if (cep !== window.fxCadCepCamposDe) { ['fx-cad-rua', 'fx-cad-bairro', 'fx-cad-cidade', 'fx-cad-uf'].forEach((id) => set(id, '')); window.fxCadCepCamposDe = cep; }
  try {
    const res = await fetch('https://viacep.com.br/ws/' + cep + '/json/');
    if (String(document.getElementById('fx-cad-cep')?.value || '').replace(/\D/g, '') !== cep) return; // já digitou outro CEP
    const d = await res.json();
    if (d.erro) throw new Error('cep');
    set('fx-cad-cidade', d.localidade); set('fx-cad-uf', d.uf);
    // CEP geral da cidade vem sem rua/bairro: o usuário digita.
    const ehGeral = !d.logradouro;
    if (!ehGeral) { set('fx-cad-rua', d.logradouro); set('fx-cad-bairro', d.bairro); }
    if (geral) geral.classList.toggle('hidden', !ehGeral);
    const gt = document.getElementById('fx-cep-geral-txt'); if (gt) gt.textContent = 'Esse é um CEP geral da cidade. Digite a rua e o bairro abaixo.';
    document.getElementById('fx-cep-rua').textContent = d.logradouro || (d.localidade + '/' + d.uf);
    document.getElementById('fx-cep-local').textContent = ehGeral ? 'CEP geral da cidade' : [d.bairro, d.localidade && (d.localidade + '/' + d.uf)].filter(Boolean).join(' · ');
    if (card) card.classList.remove('hidden');
    // EN-2: mapa de verdade do CEP (Google Maps) no lugar do desenho.
    if (window.fxMapaCep) window.fxMapaCep([d.logradouro, d.bairro, d.localidade, d.uf, cep].filter(Boolean).join(', '));
    if (badge) { badge.textContent = ehGeral ? 'CEP geral' : 'Encontrado'; badge.className = ehGeral ? 'bd bd-amber' : 'bd bd-ok'; }
    if (ehGeral) { const r = document.getElementById('fx-cad-rua'); if (r) r.focus(); }
  } catch (e) {
    // CEP que não está na base (comum em CEP geral de cidade pequena): o usuário preenche tudo.
    if (card) card.classList.add('hidden');
    if (geral) geral.classList.remove('hidden');
    const gt = document.getElementById('fx-cep-geral-txt'); if (gt) gt.textContent = 'Não achamos esse CEP. Preencha rua, bairro, cidade e UF abaixo.';
    if (badge) { badge.textContent = 'Preencha abaixo'; badge.className = 'bd bd-amber'; }
    const r = document.getElementById('fx-cad-rua'); if (r) r.focus();
  }
};

/* EN-2 (teste do dono 22/12): o "Continuar" e o "Criar minha conta" deixavam avançar
   com campo vazio ou errado. Agora cada passo é conferido: o botão fica apagado enquanto
   falta algo e, ao tocar, o campo com problema fica vermelho com o motivo embaixo. */
const fxCadVal = (id) => String(document.getElementById(id)?.value || '').trim();
const fxCadVisivel = (id) => { const el = document.getElementById(id); return !!el && !el.closest('.hidden'); };
const fxDigitos = (v) => String(v || '').replace(/\D/g, '');
function fxWhatsOk(v) { let d = fxDigitos(v); if (/^55\d{10,11}$/.test(d)) d = d.slice(2); return /^[1-9]\d(9\d{8}|[2-8]\d{7})$/.test(d); }
function fxErrosPassoCadastro(passo) {
  const tipo = window.fxTipoCadastro || 'loja';
  const e = [];
  if (passo === 'dados') {
    if (!window.fxCadFoto) e.push(['fx-logo-box', tipo === 'loja' ? 'Coloque o logotipo da loja.' : 'Coloque sua foto.']);
    if (fxCadVal('input-nome').length < 2) e.push(['input-nome', tipo === 'loja' ? 'Digite o nome da loja.' : 'Digite seu nome.']);
    if (fxCadVisivel('fx-cad-responsavel') && fxCadVal('fx-cad-responsavel').length < 2) e.push(['fx-cad-responsavel', 'Digite seu nome.']);
    if (tipo === 'entrega' && fxDigitos(fxCadVal('input-cnh')).length !== 11) e.push(['input-cnh', 'A CNH tem 11 números.']);
    if (!fxWhatsOk(fxCadVal('input-whatsapp-cad'))) e.push(['input-whatsapp-cad', 'WhatsApp com DDD, ex.: (11) 98765-4321.']);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fxCadVal('fx-cad-email'))) e.push(['fx-cad-email', 'Digite um e-mail válido.']);
    if (fxCadVisivel('fx-cad-senha-bloco') && !/^(?=.*[A-Za-z])(?=.*\d).{6,}$/.test(document.getElementById('pass-cad')?.value || '')) e.push(['pass-cad', 'Mínimo 6 caracteres, com letras e números.']);
  }
  if (passo === 'endereco') {
    if (fxDigitos(fxCadVal('fx-cad-cep')).length !== 8) e.push(['fx-cad-cep', 'O CEP tem 8 números.']);
    if (fxCadVal('fx-cad-rua').length < 3) e.push(['fx-cad-rua', 'Digite a rua.']);
    if (!fxCadVal('fx-cad-num')) e.push(['fx-cad-num', 'Digite o número (ou "s/n").']);
    if (fxCadVal('fx-cad-bairro').length < 2) e.push(['fx-cad-bairro', 'Digite o bairro.']);
    if (fxCadVal('fx-cad-cidade').length < 2) e.push(['fx-cad-cidade', 'Digite a cidade.']);
    if (!/^[A-Za-z]{2}$/.test(fxCadVal('fx-cad-uf'))) e.push(['fx-cad-uf', 'UF com 2 letras.']);
    const aceite = document.getElementById('cadastro-aceite-termos');
    if (!aceite || !aceite.classList.contains('fx-on')) e.push(['cadastro-aceite-termos', 'Aceite os Termos de uso e a Política de privacidade.']);
  }
  return e;
}
function fxMostrarErrosCadastro(passo, erros) {
  const raiz = document.querySelector(`#view-auth [data-auth-step="cadastro-${passo}"]`) || document;
  raiz.querySelectorAll('.fx-erro').forEach((x) => x.classList.remove('fx-erro'));
  raiz.querySelectorAll('.fx-erro-msg').forEach((x) => x.remove());
  erros.forEach(([id, msg]) => {
    const el = document.getElementById(id); if (!el) return;
    const caixa = el.closest('.fld') || el.closest('label') || el;
    caixa.classList.add('fx-erro');
    const m = document.createElement('div'); m.className = 'fx-erro-msg'; m.textContent = msg;
    caixa.insertAdjacentElement('afterend', m);
  });
  if (erros.length) { const p = document.getElementById(erros[0][0]); if (p && p.focus && p.tagName === 'INPUT') p.focus(); else setTimeout(() => p?.closest('.body')?.scrollTo(0, 0), 0); }
}
window.fxValidarCadastroAoVivo = function () {
  const b2 = document.getElementById('fx-cad-continuar'); if (b2) b2.classList.toggle('fx-btn-off', fxErrosPassoCadastro('dados').length > 0);
  const b3 = document.getElementById('fx-cad-criar'); if (b3) b3.classList.toggle('fx-btn-off', fxErrosPassoCadastro('endereco').length > 0);
};
document.addEventListener('input', (ev) => {
  if (!ev.target.closest || !ev.target.closest('#view-auth')) return;
  const caixa = ev.target.closest('.fx-erro');
  if (caixa) { caixa.classList.remove('fx-erro'); const m = caixa.nextElementSibling; if (m && m.classList.contains('fx-erro-msg')) m.remove(); }
  window.fxValidarCadastroAoVivo();
});
document.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('#cadastro-aceite-termos')) setTimeout(window.fxValidarCadastroAoVivo, 0); });
window.fxAvancarCadastro = function () {
  const erros = fxErrosPassoCadastro('dados');
  fxMostrarErrosCadastro('dados', erros);
  if (erros.length) return;
  window.mostrarPassoAuth && window.mostrarPassoAuth('cadastro-endereco');
  setTimeout(window.fxValidarCadastroAoVivo, 0);
};

window.fxFinalizarCadastro = function () {
  // Recarregou no último passo: a senha e a foto não são guardadas, então pede de novo no passo delas.
  if (!window.fxCadFoto || (!document.getElementById('fx-cad-senha-bloco')?.classList.contains('hidden') && !document.getElementById('pass-cad')?.value)) {
    window.mostrarPassoAuth?.('cadastro-dados');
    fxMostrarErrosCadastro('dados', fxErrosPassoCadastro('dados'));
    return;
  }
  const erros = fxErrosPassoCadastro('endereco');
  fxMostrarErrosCadastro('endereco', erros);
  if (erros.length) return;
  const aceite = document.getElementById('cadastro-aceite-termos');
  if (!aceite || !aceite.classList.contains('fx-on')) { alert('Você precisa aceitar os Termos de uso e a Política de privacidade para continuar.'); return; }
  // A tela nova não tem "confirmar senha": a confirmação usa a mesma senha digitada.
  const s = document.getElementById('pass-cad'), c = document.getElementById('pass-conf');
  if (s && c) c.value = s.value;
  window.finalizarCadastroComTermos && window.finalizarCadastroComTermos();
};

/* Busca da tela de Pedidos: filtra na tela o que já está carregado (nome, código, endereço). */
window.fxFiltrarPedidos = function (txt) {
  const q = String(txt || '').trim().toLowerCase();
  document.querySelectorAll('#envios-list .fx-swipe').forEach((w) => {
    const c = w.querySelector('[data-fx-busca]');
    w.classList.toggle('hidden', !!q && !(c && c.dataset.fxBusca.includes(q)));
  });
  document.querySelectorAll('#envios-list .list').forEach((l) => {
    const vis = [...l.querySelectorAll('.fx-swipe')].some((w) => !w.classList.contains('hidden'));
    l.classList.toggle('hidden', !vis);
    const sec = l.previousElementSibling; if (sec && sec.classList.contains('sec')) sec.classList.toggle('hidden', !vis);
  });
};

/* Controles visuais das telas novas: segmentos (data-seg), interruptores (data-toggle) e contador +/- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('.fxs [data-seg] > button');
  if (b && !b.getAttribute('onclick')) { [...b.parentElement.children].forEach((x) => x.classList.toggle('on', x === b)); return; }
  const t = e.target.closest('.fxs [data-toggle]');
  if (t) t.classList.toggle('on');
});
window.fxStepper = function (btn, d) {
  const b = btn.parentElement.querySelector('b');
  if (b) b.textContent = Math.min(99, Math.max(1, (parseInt(b.textContent, 10) || 1) + d));
};

/* Criar rota: o protótipo tem o passo "Coleta e ordem" entre pacotes e pagamento.
   Ele é só visual (o app ainda não salva horário/veículo/ordem); a cobrança continua a real. */
const fxVis = (id) => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); };
function fxRotaCabecalho(passo, titulo, botao) {
  const lbl = document.getElementById('rota-flow-step-label'); if (lbl) lbl.textContent = passo;
  const t = document.getElementById('rota-flow-title'); if (t && titulo) t.textContent = titulo;
  const b = document.getElementById('rota-flow-action-btn'); if (b && botao) { b.textContent = botao; b.disabled = false; }
  const back = document.getElementById('rota-flow-back'); if (back) back.style.visibility = 'visible';
  // Botão do rodapé: só some na tela de pagamento quando o Pix está escondido (saldo cobre tudo)
  const pixOpt = document.getElementById('fx-rota-pix-opt');
  if (b) b.style.display = fxVis('rota-flow-step-2') && pixOpt && pixOpt.style.display === 'none' ? 'none' : '';
}
window.fxMontarOrdemRota = function () {
  const itens = [...document.querySelectorAll('#rota-pending-list .fx-pend.selected')];
  const ordem = document.getElementById('fx-rota-ordem');
  // Ordem real da rota (por proximidade, a mesma que vai para o entregador) e horário estimado de cada parada.
  const resumo = typeof window.fxRotaDraftResumo === 'function' ? window.fxRotaDraftResumo() : null;
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const hora = (min) => new Date(Date.now() + min * 60000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const paradas = resumo && resumo.paradas.length ? resumo.paradas : itens.map((it) => ({ nome: it.dataset.nome, endereco: it.dataset.cidade }));
  const passo = resumo && resumo.min > 0 && paradas.length ? resumo.min / paradas.length : 0;
  if (ordem) ordem.innerHTML = paradas.map((p, i) => `<div class="tl-i"><span class="tl-d">${i + 1}</span><div><b>${esc(p.nome || 'Cliente')}</b><small>${esc(p.endereco || '')}</small></div>${passo ? `<time>~${hora(passo * (i + 1))}</time>` : ''}</div>`).join('') || '<p class="tiny muted" style="margin:0">Nenhum pacote selecionado.</p>';
  const dist = document.getElementById('fx-rota-dist'); if (dist) dist.textContent = window.fxKmRota ? window.fxKmRota(resumo) : '—';
  const tempo = document.getElementById('fx-rota-tempo'); if (tempo) tempo.textContent = resumo && resumo.min > 0 ? (resumo.min >= 60 ? `~${Math.floor(resumo.min / 60)}h${String(Math.round(resumo.min % 60)).padStart(2, '0')}` : `~${Math.round(resumo.min)} min`) : '—';
  const p = document.getElementById('fx-rota-paradas'); if (p) p.textContent = itens.length;
  const c = document.getElementById('fx-rota-cidades'); const sc = document.getElementById('rota-selected-cities'); if (c && sc) c.textContent = sc.textContent.split(' ')[0];
  const f = document.getElementById('fx-rota-frete'); const tot = document.getElementById('rota-preview-total'); if (f && tot) f.textContent = tot.textContent;
  const vEl = document.getElementById('fx-rota-veiculo');
  if (vEl) {
    const lista = [...new Set(itens.map((it) => (it.dataset.veiculo || '').trim()).filter(Boolean))];
    vEl.textContent = lista.length ? lista.join(' · ') : 'Moto';
    const sub = document.getElementById('fx-rota-veiculo-sub');
    const CAP = { patinete: 'Até 1 kg · 20×20×10 cm', bicicleta: 'Até 3 kg · 30×30×20 cm', bike: 'Até 3 kg · 30×30×20 cm', moto: 'Até 10 kg · 40×40×40 cm', carro: 'Até 50 kg · porta-malas', van: 'Até 200 kg · grandes volumes' };
    if (sub) {
      let txt = '';
      if (lista.length > 1) {
        const cont = {}; itens.forEach((it) => { const v = (it.dataset.veiculo || '').trim(); if (v) cont[v] = (cont[v] || 0) + 1; });
        txt = Object.entries(cont).map(([v, n]) => `${n} ${n > 1 ? 'pedidos' : 'pedido'} de ${v.toLowerCase()}`).join(' · ');
      } else {
        txt = CAP[(lista[0] || 'Moto').toLowerCase()] || '';
      }
      sub.textContent = txt; sub.style.display = txt ? '' : 'none';
    }
    const icEl = document.getElementById('fx-rota-veiculo-ic');
    if (icEl) icEl.innerHTML = FX.v3d(lista[0], 60);
  }
  const loc = document.getElementById('fx-rota-coleta-local'); const uf = document.getElementById('local-coleta-cidade-uf'); if (loc && uf && uf.textContent.trim() && uf.textContent.trim() !== '--') loc.textContent = window.fxColetaTexto?.() || uf.textContent.trim();
};
// Rodapé do criar rota: a soma ("5 pacotes selecionados · R$ 64,50") só no passo 1, como no protótipo.
function fxRotaRodape() {
  const sum = document.getElementById('fx-rota-foot-sum');
  const foot = document.getElementById('fx-rota-foot');
  const passo1 = fxVis('rota-flow-step-1');
  if (sum) sum.style.display = passo1 ? '' : 'none';
  if (foot) foot.classList.toggle('foot-card', passo1);
  const b = document.getElementById('rota-flow-action-btn');
  if (b && passo1) b.innerHTML = `Continuar ${window.FX ? FX.ic('arrowR', 18) : ''}`;
}
window.fxRotaRodape = fxRotaRodape;
// "Expira em 29:59" do Pix da rota: o Pix vale 30 min a partir de quando o código aparece.
(function () {
  let fim = 0, timer = null, forcado = 0;
  window.fxRotaPixFim = (v) => { if (v) forcado = v; return fim; }; // Pix devolvido depois de recarregar mantém o prazo dele
  function pintar() {
    const box = document.getElementById('fx-rota-pix-expira'); const t = document.getElementById('fx-rota-pix-expira-t');
    if (!box || !t) return;
    const resta = Math.max(0, fim - Date.now());
    box.style.display = fim ? 'flex' : 'none';
    t.textContent = `${String(Math.floor(resta / 60000)).padStart(2, '0')}:${String(Math.floor(resta / 1000) % 60).padStart(2, '0')}`;
    t.style.color = resta < 60000 ? 'var(--danger)' : 'var(--brand)';
    if (!resta) { clearInterval(timer); timer = null; }
  }
  document.addEventListener('DOMContentLoaded', () => {
    const code = document.getElementById('rota-pix-code');
    if (!code) return;
    new MutationObserver(() => {
      const txt = (code.textContent || '').trim();
      if (txt && txt !== '--' && txt.length > 20) { fim = forcado || Date.now() + 30 * 60000; forcado = 0; if (!timer) timer = setInterval(pintar, 1000); }
      else { fim = 0; }
      pintar();
    }).observe(code, { childList: true, characterData: true, subtree: true });
  });
})();
/* Quando coletar: Agora, Em 30 min (conta da publicação) ou Agendar (até 7 dias). */
let fxColetaM = 'agora';
function fxColetaAgendada() {
  const dia = Number(document.getElementById('fx-coleta-dia')?.value || 0);
  const [h, m] = (document.getElementById('fx-coleta-hora')?.value || '').split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  const d = new Date(); d.setDate(d.getDate() + dia); d.setHours(h, m, 0, 0);
  return d.getTime();
}
window.fxColetaEm = () => {
  if (fxColetaM === '30') return Date.now() + 30 * 60000;
  const ts = fxColetaM === 'agenda' ? fxColetaAgendada() : 0;
  return ts > Date.now() ? ts : 0; // passou da hora enquanto pagava: vale como "Agora"
};
window.fxColetaResumo = () => { const ts = window.fxColetaEm(); return ts ? 'coleta ' + window.fxDiaHora(ts) : ''; };
window.fxColetaPintar = () => {
  const dica = document.getElementById('fx-coleta-dica');
  if (!dica) return;
  const ts = window.fxColetaEm();
  dica.textContent = fxColetaM === 'agora' ? 'O entregador tem 20 min para chegar à loja depois de aceitar.'
    : ts ? `Coleta ${window.fxDiaHora(ts)}. Os entregadores já veem a rota, com esse horário.` : 'Escolha um horário que ainda não passou.';
};
window.fxColetaModo = (m) => {
  fxColetaM = m;
  document.querySelectorAll('#fx-coleta-seg button').forEach((b) => b.classList.toggle('on', b.dataset.m === m));
  document.getElementById('fx-coleta-agenda')?.classList.toggle('hidden', m !== 'agenda');
  const sel = document.getElementById('fx-coleta-dia'), hora = document.getElementById('fx-coleta-hora');
  if (m === 'agenda' && sel && hora) {
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    sel.innerHTML = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(hoje); d.setDate(d.getDate() + i);
      const nome = i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
      return `<option value="${i}">${nome}</option>`;
    }).join('');
    const s = new Date(Math.ceil((Date.now() + 60 * 60000) / 900000) * 900000); // daqui a 1 h, de 15 em 15
    sel.value = s.getDate() === hoje.getDate() ? '0' : '1';
    hora.value = `${String(s.getHours()).padStart(2, '0')}:${String(s.getMinutes()).padStart(2, '0')}`;
  }
  window.fxColetaPintar();
};
// Lê (sem argumento) ou devolve o "Quando coletar" escolhido.
window.fxColetaEstado = (e) => {
  const v = (id) => document.getElementById(id)?.value || '';
  const hoje = new Date().toDateString();
  if (!e) return { modo: fxColetaM, dia: v('fx-coleta-dia'), hora: v('fx-coleta-hora'), hoje };
  window.fxColetaModo(e.modo || 'agora');
  if (e.modo !== 'agenda' || e.hoje !== hoje) return e;
  document.getElementById('fx-coleta-dia').value = e.dia; document.getElementById('fx-coleta-hora').value = e.hora;
  window.fxColetaPintar();
  return e;
};
// Põe a rota no passo "coleta" ou "pagamento" (a rota já está calculada).
window.fxRotaNoPasso = (passo) => {
  window.fxMontarOrdemRota();
  const coleta = passo === 'coleta';
  document.getElementById('rota-flow-step-2').classList.toggle('hidden', coleta);
  document.getElementById('fx-rota-step-coleta').classList.toggle('hidden', !coleta);
  if (coleta) fxRotaCabecalho('Passo 2 de 3 · Coleta e ordem', 'Criar rota', 'Ir para pagamento');
  else { fxRotaCabecalho('Passo 3 de 3', 'Pagamento', null); document.getElementById('rota-flow-action-btn').textContent = 'Já paguei · publicar rota'; window.fxPintarResumoPagamentoRota?.(); }
  fxRotaRodape();
};
window.fxAcaoRota = async function () {
  if (fxVis('fx-rota-step-coleta')) {
    if (fxColetaM === 'agenda' && !window.fxColetaEm()) { window.notificarErro?.('Escolha um horário de coleta que ainda não passou.'); return; }
    document.getElementById('fx-rota-step-coleta').classList.add('hidden');
    document.getElementById('rota-flow-step-2').classList.remove('hidden');
    fxRotaCabecalho('Passo 3 de 3', 'Pagamento', null);
    const b = document.getElementById('rota-flow-action-btn'); if (b) { b.textContent = 'Já paguei · publicar rota'; b.disabled = true; }
    fxRotaRodape();
    await window.fxRotaPagamento();
    if (fxVis('fx-rota-step-coleta')) { window.fxRotaNoPasso('coleta'); return; } // voltou enquanto o Pix era gerado
    if (!fxVis('rota-flow-step-2')) return;
    fxRotaCabecalho('Passo 3 de 3', 'Pagamento', null);
    if (b) b.textContent = 'Já paguei · publicar rota';
    window.fxPintarResumoPagamentoRota?.();
    fxRotaRodape();
    return;
  }
  const estavaNoPasso1 = fxVis('rota-flow-step-1');
  if (typeof window.acaoPrincipalModalRota === 'function') await window.acaoPrincipalModalRota();
  setTimeout(fxRotaRodape, 0);
  if (estavaNoPasso1 && fxVis('rota-flow-step-2')) {
    window.fxMontarOrdemRota();
    document.getElementById('rota-flow-step-2').classList.add('hidden');
    document.getElementById('fx-rota-step-coleta').classList.remove('hidden');
    fxRotaCabecalho('Passo 2 de 3 · Coleta e ordem', 'Criar rota', 'Ir para pagamento');
  } else if (fxVis('rota-flow-step-2')) {
    fxRotaCabecalho('Passo 3 de 3', 'Pagamento', null);
  } else if (fxVis('rota-flow-step-3')) {
    fxRotaCabecalho('Rota criada', 'Tudo certo', 'Acompanhar busca');
    const back = document.getElementById('rota-flow-back'); if (back) back.style.visibility = 'hidden';
  }
};
window.fxVoltarRota = function (event) {
  if (fxVis('rota-flow-step-2')) {
    document.getElementById('rota-flow-step-2').classList.add('hidden');
    document.getElementById('fx-rota-step-coleta').classList.remove('hidden');
    fxRotaCabecalho('Passo 2 de 3 · Coleta e ordem', 'Criar rota', 'Ir para pagamento');
    return;
  }
  if (fxVis('fx-rota-step-coleta')) document.getElementById('fx-rota-step-coleta').classList.add('hidden');
  if (typeof window.voltarEtapaModalRota === 'function') window.voltarEtapaModalRota(event);
  if (fxVis('rota-flow-step-1')) { const lbl = document.getElementById('rota-flow-step-label'); if (lbl) lbl.textContent = 'Passo 1 de 3 · Pacotes'; }
};
window.fxEscolherOpt = function (el) { [...el.parentElement.children].forEach((x) => x.classList.toggle('active', x === el)); };

/* Detalhe do pedido: cor do status, linha do tempo e atalho de WhatsApp (front-end, a partir do que o app preencheu). */
window.fxAtualizarDetalheEnvio = function () {
  const st = document.getElementById('envio-detalhe-status');
  if (!st) return;
  const t = (st.textContent || '').toLowerCase();
  const fim = t.includes('entreg') || t.includes('conclu');
  const tom = fim ? 'ok' : t.includes('cancel') ? 'danger' : t.includes('rota') ? 'blue' : t.includes('busc') ? 'violet' : t.includes('pend') ? 'amber' : 'brand';
  st.className = 'bd bd-' + tom;
  // Entregue/Concluído: as 5 etapas ficam completas (antes "Concluído" caía na etapa 1).
  const passo = fim ? 5 : t.includes('rota') ? 3 : t.includes('colet') ? 2 : (t.includes('pago') || t.includes('busc')) ? 1 : 0;
  // Pedido entregue/cancelado: some o "Avisar cliente" (a mensagem fala de código de entrega).
  // Entregue: aparece o card "Avalie a entrega" (só visual). Pedido do dono 2026-12-12.
  const avisar = document.getElementById('fx-detalhe-avisar'); if (avisar) avisar.style.display = (fim || tom === 'danger') ? 'none' : '';
  const avaliar = document.getElementById('fx-detalhe-avaliar');
  if (avaliar) avaliar.style.display = fim ? '' : 'none';
  const lt = document.getElementById('fx-linha-tempo');
  if (lt) {
    lt.classList.toggle('cancelado', tom === 'danger');
    lt.querySelectorAll('.fx-lt-i').forEach((el) => { const i = Number(el.dataset.i); el.classList.toggle('done', i < passo); el.classList.toggle('now', i === passo); });
    const barra = lt.querySelector('.fx-lt-linha i'); if (barra) barra.style.width = (Math.min(passo, 4) / 4) * 100 + '%';
  }
};
window.fxWhatsDetalhe = function (aviso) {
  const num = (document.getElementById('envio-detalhe-whatsapp')?.textContent || '').replace(/\D/g, '');
  if (!num) { alert('Este cliente não tem WhatsApp cadastrado.'); return; }
  const cod = (document.getElementById('envio-detalhe-pedido')?.textContent || '').trim();
  const pedido = cod ? `Seu pedido ${cod}` : 'Seu pedido';
  const txt = aviso ? `Olá! ${pedido} foi registrado e você vai receber o código de entrega por aqui.` : '';
  window.open(`https://wa.me/${num.length <= 11 ? '55' + num : num}${txt ? '?text=' + encodeURIComponent(txt) : ''}`, '_blank');
};
document.addEventListener('DOMContentLoaded', () => {
  const st = document.getElementById('envio-detalhe-status');
  if (st) new MutationObserver(window.fxAtualizarDetalheEnvio).observe(st, { childList: true, characterData: true, subtree: true });
});

/* Chat: respostas rápidas preenchem o campo de mensagem. */
window.fxRespostaRapida = function (btn) {
  const inp = document.getElementById('chat-input-text');
  if (inp) { inp.value = btn.textContent.trim(); inp.focus(); }
};

/* Tema escuro das telas novas (só no visual; fica salvo neste aparelho). */
window.fxAlternarTema = function () {
  const escuro = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = escuro ? 'dark' : 'light';
  try { localStorage.setItem('fx-tema', escuro ? 'dark' : 'light'); } catch (e) { }
  document.querySelectorAll('#fx-tema-toggle, [data-fx-tema]').forEach((t) => t.classList.toggle('on', escuro));
};
try { if (localStorage.getItem('fx-tema') === 'dark') document.documentElement.dataset.theme = 'dark'; } catch (e) { }
document.addEventListener('DOMContentLoaded', () => { document.querySelectorAll('#fx-tema-toggle, [data-fx-tema]').forEach((t) => t.classList.toggle('on', document.documentElement.dataset.theme === 'dark')); });
window.fxMascaraCep = function (el) { el.value = el.value.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2').slice(0, 9); };

/* Financeiro: folha "Adicionar saldo" (só visual por enquanto). */
window.fxAbrirAddSaldo = function (abrir) { const el = document.getElementById('fx-add-saldo'); if (el) el.classList.toggle('hidden', !abrir); };
window.fxValorSaldo = function (btn, v) {
  [...btn.parentElement.children].forEach((x) => x.classList.toggle('active', x === btn));
  const el = document.getElementById('fx-add-valor'); if (el) el.textContent = v + ',00';
  const b = document.getElementById('fx-add-gerar'); if (b) b.textContent = 'Gerar Pix de R$ ' + v + ',00';
};

/* Ao abrir o cadastro, aplica títulos e exemplos do tipo já escolhido (o app reescreve alguns ao abrir). */
document.addEventListener('DOMContentLoaded', () => {
  const orig = window.alternarAuth;
  if (typeof orig !== 'function' || orig.__fx) return;
  const novo = function (modo) { const r = orig.apply(this, arguments); if (modo === 'cadastrar') window.fxSelecionarTipo(window.fxTipoCadastro || 'loja'); return r; };
  novo.__fx = true;
  window.alternarAuth = novo;
});

/* Financeiro igual ao protótipo: "Adicionar" abre a folha de valor; "Gerar Pix" leva à tela de pagamento (demonstração);
   "Extrato" abre o financeiro já no extrato. */
window.fxAbrirFinanceiro = function (modo) {
  if (typeof window.abrirPagamento === 'function') window.abrirPagamento();
  setTimeout(() => window.fxAtualizarPendencias?.(), 400);
  setTimeout(() => {
    if (modo === 'saldo') window.fxAbrirAddSaldo(true);
    if (modo === 'extrato') { const el = document.getElementById('pag-extrato-list'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  }, 260);
};
window.fxGerarPixSaldo = function () {
  const v = 'R$ ' + (document.getElementById('fx-add-valor')?.textContent || '0,00');
  ['fx-pix-valor-a', 'fx-pix-valor-b'].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = v; });
  window.fxAbrirAddSaldo(false);
  document.getElementById('fx-add-pix')?.classList.remove('hidden');
};
window.fxFecharPixSaldo = function (voltarAoValor) {
  document.getElementById('fx-add-pix')?.classList.add('hidden');
  if (voltarAoValor) window.fxAbrirAddSaldo(true);
};

/* Financeiro: Sacar, Chave Pix, Dados bancários, Histórico e Detalhe abrem em folhas (como "Adicionar saldo"). */
const fxMoedaNum = (t) => Number(String(t || '').replace(/[^\d,]/g, '').replace(',', '.')) || 0;
const fxMoeda = (n) => 'R$ ' + Number(n || 0).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
window.fxAtualizarResumoFin = function () {
  const tipo = document.getElementById('pag-pix-tipo'), chave = document.getElementById('pag-pix-chave');
  const rot = tipo && tipo.value ? tipo.options[tipo.selectedIndex].text : '';
  const temChave = !!(tipo && tipo.value && chave && chave.value.trim());
  const r = document.getElementById('fx-fin-pix-resumo'); if (r) r.textContent = temChave ? `${rot}: ${chave.value.trim()}` : 'Nenhuma chave cadastrada';
  const t = document.getElementById('fx-saque-chave-tipo'); if (t) t.textContent = temChave ? `Chave ${rot}` : 'Chave Pix';
  const c = document.getElementById('fx-saque-chave'); if (c) c.textContent = temChave ? chave.value.trim() : 'Cadastre sua chave antes de sacar';
  const banco = document.getElementById('pag-bank-name')?.value.trim();
  const ag = document.getElementById('pag-bank-agencia')?.value.trim(), cc = document.getElementById('pag-bank-conta')?.value.trim();
  const b = document.getElementById('fx-fin-banco-resumo'); if (b) b.textContent = banco ? [banco, ag && 'ag. ' + ag, cc && 'conta ' + cc].filter(Boolean).join(' · ') : 'Banco, agência e conta';
  window.fxSaqueResumo();
};
window.fxSaqueResumo = function () {
  const v = fxMoeda(fxMoedaNum(document.getElementById('pag-saque-valor')?.value));
  ['fx-saque-valor-a', 'fx-saque-valor-b'].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = v; });
};
window.fxSacarTudo = function () {
  const inp = document.getElementById('pag-saque-valor');
  const saldo = window.fxDisponivelSaque ? window.fxDisponivelSaque() : fxMoedaNum(document.getElementById('pag-saldo')?.textContent);
  if (inp) inp.value = saldo > 0 ? fxMoeda(saldo).slice(3) : '';
  window.fxSaqueResumo();
};
// "Sacar agora": abre já com o valor do cartão; dá para diminuir.
window.fxAbrirSaque = async function () {
  const trava = await window.fxSaqueTrava?.().catch(() => '');
  if (trava) { alert(trava); return; }
  window.fxSacarTudo(); window.fxFinFolha('saque');
};
window.fxFinFolha = function (nome) {
  document.querySelectorAll('.fx-folha').forEach((f) => f.classList.toggle('hidden', f.id !== 'fx-fin-folha-' + nome));
  if (nome) window.fxAtualizarResumoFin();
};
window.fxSalvarFin = async function () {
  if (typeof window.salvarDadosPagamento === 'function') await window.salvarDadosPagamento();
  window.fxAtualizarResumoFin();
  window.fxFinFolha(null);
};
document.addEventListener('DOMContentLoaded', () => {
  const orig = window.abrirPagamento;
  if (typeof orig !== 'function' || orig.__fx) return;
  const novo = function () { const r = orig.apply(this, arguments); window.fxFinFolha(null); setTimeout(window.fxAtualizarResumoFin, 900); setTimeout(window.fxAtualizarResumoFin, 2500); setTimeout(() => window.fxAtualizarPendencias?.(), 600); return r; };
  novo.__fx = true; window.abrirPagamento = novo;
});

/* Extrato fica por último: mostra as 5 movimentações mais recentes e um botão para ver todas. */
window.fxExtratoCompleto = function () {
  const l = document.getElementById('pag-extrato-list'); if (!l) return;
  const aberto = l.classList.toggle('fx-tudo');
  const b = document.getElementById('fx-extrato-mais'); if (b) b.textContent = aberto ? 'Mostrar menos' : `Ver extrato completo (${l.querySelectorAll('.row').length})`;
};
function fxAjustarExtrato() {
  const l = document.getElementById('pag-extrato-list'), b = document.getElementById('fx-extrato-mais');
  if (!l || !b) return;
  const n = l.querySelectorAll('.row').length;
  l.classList.remove('fx-tudo');
  b.classList.toggle('hidden', n <= 5);
  b.textContent = `Ver extrato completo (${n})`;
}
const fxAtualizarResumoFinBase = window.fxAtualizarResumoFin;
window.fxAtualizarResumoFin = function () {
  fxAtualizarResumoFinBase();
  const tipo = document.getElementById('pag-pix-tipo'), chave = document.getElementById('pag-pix-chave');
  const temChave = !!(tipo && tipo.value && chave && chave.value.trim());
  document.querySelectorAll('.fx-fin-aviso-pix').forEach((a) => a.classList.toggle('hidden', temChave));
};
document.addEventListener('DOMContentLoaded', () => {
  const l = document.getElementById('pag-extrato-list');
  if (l) new MutationObserver(fxAjustarExtrato).observe(l, { childList: true });
});


/* Notificações: filtro Todas / Rotas / Pagamentos (na tela, sobre o que já foi carregado). */
window.fxFiltroNotif = function (btn, cat) {
  btn.dataset.k = cat;
  [...btn.parentElement.children].forEach((x) => x.classList.toggle('active', x === btn));
  document.querySelectorAll('#notificacoes-lista .fx-notif').forEach((r) => r.classList.toggle('hidden', cat !== 'todas' && r.dataset.cat !== cat));
  document.querySelectorAll('#notificacoes-lista .list').forEach((l) => {
    const vis = [...l.querySelectorAll('.fx-notif')].some((r) => !r.classList.contains('hidden'));
    l.classList.toggle('hidden', !vis);
    const sec = l.previousElementSibling; if (sec) sec.classList.toggle('hidden', !vis);
  });
  // Aba sem nenhum aviso: mostra uma mensagem em vez da tela em branco.
  const lista = document.getElementById('notificacoes-lista');
  if (!lista) return;
  lista.querySelector('.fx-notif-vazio')?.remove();
  const algum = [...lista.querySelectorAll('.fx-notif')].some((r) => !r.classList.contains('hidden'));
  if (!algum && lista.querySelector('.fx-notif')) {
    const txt = cat === 'pag' ? ['Nenhum aviso de pagamento', 'Entradas e saídas da carteira aparecem aqui.'] : ['Nenhum aviso de rota', 'Aceites, coletas e entregas aparecem aqui.'];
    lista.insertAdjacentHTML('beforeend', `<div class="center fx-notif-vazio" style="padding:40px 12px">${window.FX?.tile ? FX.tile(cat === 'pag' ? 'wallet' : 'moto', 'brand') : ''}<b style="display:block;font-size:15px;margin-top:12px">${txt[0]}</b><small class="muted">${txt[1]}</small></div>`);
  }
};

/* Novo cliente: CEP busca sozinho ao completar 8 números e mostra a tag (OK verde, como no protótipo). */
window.fxBadgeCepCliente = function (estado) {
  const b = document.getElementById('fx-cli-cep-badge');
  if (!b) return;
  if (!estado) { b.classList.add('hidden'); return; }
  b.classList.remove('hidden');
  if (estado === 'ok') { b.className = 'bd bd-ok'; b.textContent = 'OK'; }
  else if (estado === 'busca') { b.className = 'bd bd-brand'; b.textContent = 'Buscando'; }
  else { b.className = 'bd bd-amber'; b.textContent = 'Não achado'; }
};
// Cartão abaixo do CEP com o endereço achado (igual ao protótipo).
window.fxCardCepCliente = function (d) {
  const card = document.getElementById('fx-cli-cep-card');
  if (!card) return;
  if (!d) { card.classList.add('hidden'); return; }
  const rua = document.getElementById('fx-cli-cep-rua');
  const local = document.getElementById('fx-cli-cep-local');
  if (rua) rua.textContent = d.logradouro || (d.localidade + '/' + d.uf);
  if (local) local.textContent = [d.bairro, d.localidade && (d.localidade + '/' + d.uf)].filter(Boolean).join(' · ');
  card.classList.remove('hidden');
};
// Busca própria do Novo cliente: não depende de outra função; com tempo-limite.
let fxCepClienteUltimo = '';
// CEP a que pertencem a rua/bairro/cidade/UF que estão nos campos agora.
// Trocou o CEP → esses campos são apagados ANTES da busca, para nunca sobrar
// rua ou cidade do CEP anterior (erro apontado no teste de 22/12).
let fxCepClienteCamposDe = '';
window.fxCepClienteSincronizar = function () {
  fxCepClienteCamposDe = String(document.getElementById('new-cli-cep')?.value || '').replace(/\D/g, '');
  fxCepClienteUltimo = fxCepClienteCamposDe.length === 8 ? fxCepClienteCamposDe : '';
};
let fxCepClienteTimer = null;
window.fxCepClienteDigitado = function (valor) {
  const cep = String(valor || '').replace(/[^0-9]/g, '');
  if (cep.length !== 8) { fxCepClienteUltimo = ''; window.fxBadgeCepCliente(null); window.fxCardCepCliente(null); return; }
  if (cep === fxCepClienteUltimo) return;
  fxCepClienteUltimo = cep;
  const trocouCep = cep !== fxCepClienteCamposDe;
  if (trocouCep) {
    ['new-cli-rua', 'new-cli-bairro', 'new-cli-cidade', 'new-cli-estado'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; });
    fxCepClienteCamposDe = cep;
  }
  window.fxBadgeCepCliente('busca');
  clearTimeout(fxCepClienteTimer);
  fxCepClienteTimer = setTimeout(async () => {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    // CEP não achado: cidade e UF ficam livres para digitar; achado: travadas (vêm do CEP).
    const liberar = (sim) => ['new-cli-cidade', 'new-cli-estado'].forEach((id) => { const el = document.getElementById(id); if (el) el.readOnly = !sim; });
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const limite = setTimeout(() => ctl && ctl.abort(), 8000);
    try {
      const res = await fetch('https://viacep.com.br/ws/' + cep + '/json/', ctl ? { signal: ctl.signal } : undefined);
      const d = await res.json();
      if (cep !== fxCepClienteUltimo) return; // o usuário já mudou o CEP
      if (!d || d.erro) throw new Error('cep');
      liberar(false);
      // Mesmo CEP de antes (só redigitou): não troca a rua/bairro que já estavam.
      const vazio = (id) => !String(document.getElementById(id)?.value || '').trim();
      if (d.logradouro && (trocouCep || vazio('new-cli-rua'))) set('new-cli-rua', d.logradouro);
      if (d.bairro && (trocouCep || vazio('new-cli-bairro'))) set('new-cli-bairro', d.bairro);
      set('new-cli-cidade', d.localidade);
      set('new-cli-estado', d.uf);
      window.fxBadgeCepCliente('ok');
      window.fxCardCepCliente(d);
      const foco = document.getElementById(d.logradouro ? 'new-cli-num' : 'new-cli-rua'); if (foco) foco.focus();
    } catch (e) {
      if (cep !== fxCepClienteUltimo) return;
      liberar(true);
      window.fxBadgeCepCliente('erro');
      window.fxCardCepCliente(null);
    } finally { clearTimeout(limite); }
  }, 250);
};

/* Painéis (folhas): o cabeçalho fica fixo; ao rolar ganha uma linha embaixo para separar do conteúdo. */
document.addEventListener('scroll', (e) => {
  const sh = e.target;
  if (!sh || !sh.classList || !sh.classList.contains('sheet')) return;
  const h = sh.querySelector(':scope > .sheet-h');
  if (h) h.classList.toggle('fx-preso', sh.scrollTop > 4);
}, true);

/* Novo cliente: o botão mostra "Salvando…" e não aceita toque duplo; erro vira aviso em vez de silêncio. */
document.addEventListener('DOMContentLoaded', () => {
  const original = window.salvarNovoCliente;
  if (typeof original !== 'function' || original.fxEmbrulhado) return;
  const embrulhado = async function () {
    const btn = document.getElementById('btn-salvar-cliente');
    if (btn && btn.dataset.fxSalvando === '1') return;
    const texto = btn ? btn.textContent : '';
    if (btn) { btn.dataset.fxSalvando = '1'; btn.disabled = true; btn.textContent = 'Salvando…'; }
    try {
      await original.apply(this, arguments);
    } catch (e) {
      console.error('Erro ao salvar cliente:', e);
      alert('Não foi possível salvar o cliente agora. Confira sua internet e tente de novo.');
    } finally {
      if (btn) { btn.dataset.fxSalvando = ''; btn.disabled = false; if (btn.textContent === 'Salvando…') btn.textContent = texto; }
    }
  };
  embrulhado.fxEmbrulhado = true;
  window.salvarNovoCliente = embrulhado;
});

/* Novo pedido · passo "Escolha o transporte": topo com o cliente e o prazo, rodapé com o veículo e o preço escolhidos. */
window.fxAtualizarTransporte = function () {
  const passo = document.getElementById('modal-envio-step-2');
  if (!passo || passo.classList.contains('hidden')) return;
  // Só escreve quando muda (o observador abaixo reage a mudanças; evita repetição infinita).
  const fxPor = (el, txt, cls) => { if (!el) return; if (el.textContent !== txt) el.textContent = txt; if (cls && el.className !== cls) el.className = cls; };
  const nome = (document.getElementById('card-nome')?.innerText || '').trim();
  fxPor(document.getElementById('fx-tr-nome'), nome || 'Cliente');
  const flash = document.getElementById('srv-flash')?.classList.contains('active');
  const elSrv = document.getElementById('fx-tr-servico');
  fxPor(elSrv, flash ? 'Flash · até 2 h' : 'Start · até 24 h', flash ? 'bd bd-amber' : 'bd bd-brand');
  const ativo = passo.querySelector('.veiculo-item.active');
  const elVeic = document.getElementById('fx-tr-veic'); const elPreco = document.getElementById('fx-tr-preco');
  if (ativo) {
    fxPor(elVeic, ativo.querySelector('.row-m b')?.textContent || '');
    fxPor(elPreco, ativo.querySelector('.veiculo-preco')?.textContent || '');
  }
};
document.addEventListener('DOMContentLoaded', () => {
  const passo = document.getElementById('modal-envio-step-2');
  if (!passo || typeof MutationObserver !== 'function') return;
  // Atualiza quando o passo aparece, quando o app recalcula preços e quando o veículo muda.
  new MutationObserver(() => window.fxAtualizarTransporte()).observe(passo, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true, characterData: true });
});

/* Pedido solicitado: copiar o código para repassar. */
window.fxCopiarCodigo = function (id, btn) {
  const txt = (document.getElementById(id)?.textContent || '').trim();
  if (!txt || txt.includes('-')) return;
  const ok = () => { if (btn) { btn.classList.add('fx-copiado'); setTimeout(() => btn.classList.remove('fx-copiado'), 1400); } };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok).catch(() => {});
  else { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (_) {} t.remove(); }
};

/* ===== Contas DEMO (só teste) =====
   Aparece só no PC/rede local (nunca no site publicado) e só se existir teste/demo-contas.js,
   gerado por tools/demo/criar-contas-demo.js. Um toque entra direto na conta. */
(function () {
  const h = location.hostname;
  const local = h === 'localhost' || h === '127.0.0.1' || /^192\.168\./.test(h) || /^10\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || h.endsWith('.local');
  if (!local) return;
  const ROTULO = { loja: 'Lojista', entregador: 'Entregador', cliente: 'Cliente' };
  const ICONE = { loja: 'store', entregador: 'moto', cliente: 'user' };

  function entrar(conta) {
    if (conta.tipo === 'cliente') {
      // A área do cliente é a tela #/cliente, com login próprio: abre lá e entra sozinho.
      sessionStorage.setItem('fxDemoCliente', JSON.stringify({ w: conta.whatsapp, s: conta.senha }));
      if (location.hash !== '#/cliente') location.hash = '#/cliente';
      location.reload();
      return;
    }
    const w = document.getElementById('whatsapp-login'), p = document.getElementById('pass-login');
    if (!w || !p || typeof window.loginReal !== 'function') return alert('Abra a tela de entrada para usar a conta demo.');
    w.value = conta.whatsapp; p.value = conta.senha;
    fecharPainel();
    window.loginReal();
  }

  function fecharPainel() { const el = document.getElementById('fx-demo-painel'); if (el) el.remove(); }
  function abrirPainel() {
    fecharPainel();
    const contas = window.FX_DEMO_CONTAS || [];
    const ic = (n) => (window.FX && FX.ic ? FX.ic(n, 18) : '');
    const linhas = contas.map((c, i) => `<button type="button" class="row fx-btn-row" data-i="${i}">${window.FX ? FX.tile(ICONE[c.tipo] || 'user', c.tipo === 'loja' ? 'brand' : c.tipo === 'entregador' ? 'blue' : 'ok') : ''}<div class="row-m"><b>${c.nome}</b><small>${ROTULO[c.tipo] || c.tipo} · entra direto</small></div>${ic('chevR')}</button>`).join('');
    const wrap = document.createElement('div');
    wrap.id = 'fx-demo-painel';
    wrap.className = 'fxs fx-sheet-wrap';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:99990';
    wrap.innerHTML = `<div class="scrim"></div><div class="sheet"><div class="sheet-h"><h2 class="h-md">Contas demo</h2><button type="button" class="ab-btn" data-x aria-label="Fechar">${ic('x')}</button></div>
      <p class="tiny muted" style="margin:-6px 2px 12px">Só para teste, no PC e na rede local. Elas gravam no banco de verdade.</p>
      <div class="list">${linhas || '<p class="muted">Nenhuma conta demo. Rode: node tools/demo/criar-contas-demo.js</p>'}</div></div>`;
    wrap.addEventListener('click', (e) => {
      if (e.target.closest('[data-x]') || e.target.classList.contains('scrim')) return fecharPainel();
      const b = e.target.closest('[data-i]'); if (b) entrar(contas[Number(b.dataset.i)]);
    });
    document.body.appendChild(wrap);
  }

  function botaoFlutuante() {
    if (document.getElementById('fx-demo-btn')) return;
    const b = document.createElement('button');
    b.id = 'fx-demo-btn'; b.type = 'button'; b.textContent = 'Demo';
    b.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 12px);right:12px;z-index:99980;height:34px;padding:0 14px;border-radius:12px;border:0;font:600 13px Geist,system-ui,sans-serif;color:#fff;background:#f59e0b;box-shadow:0 8px 20px -8px #f59e0b;cursor:pointer';
    b.onclick = abrirPainel;
    document.body.appendChild(b);
  }
  // Só mostra o botão enquanto ninguém está logado (tela de entrada ou área do cliente deslogada).
  function atualizarBotao() {
    const auth = document.getElementById('view-auth');
    const naEntrada = auth && auth.classList.contains('active');
    const naAreaCliente = location.hash.startsWith('#/cliente') && !!document.getElementById('rastreio-pub-auth-deslogado') && getComputedStyle(document.getElementById('rastreio-pub-auth-deslogado')).display !== 'none';
    const b = document.getElementById('fx-demo-btn');
    if ((naEntrada || naAreaCliente) && window.FX_DEMO_CONTAS) { botaoFlutuante(); } else if (b) b.remove();
  }

  const s = document.createElement('script');
  s.src = 'teste/demo-contas.js?v=' + Date.now();
  s.onload = () => {
    setInterval(atualizarBotao, 800);
    // Cliente demo: veio do botão e a tela #/cliente já carregou — entra sozinho.
    const pend = sessionStorage.getItem('fxDemoCliente');
    if (pend && location.hash.startsWith('#/cliente')) {
      sessionStorage.removeItem('fxDemoCliente');
      const { w, s: senha } = JSON.parse(pend);
      setTimeout(async () => {
        try { await window.fxClaEntrar((await window.fxClaConta(String(w).replace(/\D/g, ''))).email, senha); } catch (e) { alert('Não foi possível entrar na conta demo.'); }
      }, 1200);
    }
  };
  s.onerror = () => {}; // sem arquivo de contas demo: não mostra nada
  (document.head || document.documentElement).appendChild(s);
})();

/* ===== Login com Google =====
   Conta que já tem perfil: entra e o app abre a tela dela (o onAuthStateChanged do app cuida).
   Primeira vez: vai para o cadastro (tipo, WhatsApp, endereço) já com nome e e-mail, sem senha. */
// Loja e entregador com Google não criam senha. O cliente tem entrada própria (fxCla).
// Usa a classe "hidden": com display:none a conferência do passo 2 ainda cobrava a senha escondida.
function fxSenhaGoogle() {
  const semSenha = !!window.fxGoogleCadastro;
  const bloco = document.getElementById('fx-cad-senha-bloco'); if (bloco) bloco.classList.toggle('hidden', semSenha);
  const aviso = document.getElementById('fx-cad-google-aviso'); if (aviso) aviso.classList.toggle('hidden', !semSenha);
}
function fxModoCadastroGoogle(user) {
  const set = (id, v) => { const el = document.getElementById(id); if (el && !el.value) el.value = v || ''; };
  const em = document.getElementById('fx-cad-email');
  if (user) {
    set('input-nome', user.displayName);
    set('fx-cad-responsavel', user.displayName);
    if (em) { em.value = user.email || ''; em.readOnly = true; }
  } else if (em) {
    // desistiu do Google: e-mail volta a ser editável e vazio
    if (em.readOnly) em.value = '';
    em.readOnly = false;
  }
  fxSenhaGoogle();
  const ae = document.getElementById('fx-cad-google-email'); if (ae) ae.textContent = user ? (user.email || '') : '';
}
async function fxPosGoogle(user) {
  if (!user) return;
  const snap = await firebase.database().ref('usuarios/' + user.uid).once('value');
  if (snap.exists()) return; // já tem conta: o app abre a tela inicial sozinho
  window.fxGoogleCadastro = true;
  if (typeof window.alternarAuth === 'function') window.alternarAuth('cadastrar');
  window.fxCadRetomarGoogle?.(user.email || '');
  fxModoCadastroGoogle(user);
}
window.fxEntrarComGoogle = async function () {
  if (!window.firebase || !firebase.auth) return;
  const provider = new firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await firebase.auth().signInWithPopup(provider);
    await fxPosGoogle(cred.user);
  } catch (e) {
    const c = (e && e.code) || '';
    if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return;
    if (c === 'auth/popup-blocked' || c === 'auth/operation-not-supported-in-this-environment') {
      sessionStorage.setItem('fxGoogleRedirect', '1');
      return firebase.auth().signInWithRedirect(provider);
    }
    if (c === 'auth/unauthorized-domain') return alert('Este endereço (' + location.hostname + ') ainda não está liberado para o login com Google. No Firebase: Authentication → Settings → Domínios autorizados.');
    if (c === 'auth/operation-not-allowed') return alert('O login com Google ainda não está ativado no Firebase (Authentication → Sign-in method).');
    alert('Não foi possível entrar com o Google: ' + (typeof window.traduzirErroFirebaseAuth === 'function' ? window.traduzirErroFirebaseAuth(e) : (e && e.message)));
  }
};
document.addEventListener('DOMContentLoaded', () => {
  if (!window.firebase || !firebase.auth) return;
  const veioDoRedirect = sessionStorage.getItem('fxGoogleRedirect') === '1';
  if (veioDoRedirect) {
    window.fxGoogleCadastro = true; // segura a limpeza abaixo enquanto o resultado chega
    firebase.auth().getRedirectResult().then((r) => {
      sessionStorage.removeItem('fxGoogleRedirect');
      window.fxGoogleCadastro = false;
      if (r && r.user) return fxPosGoogle(r.user);
    }).catch((e) => { sessionStorage.removeItem('fxGoogleRedirect'); window.fxGoogleCadastro = false; alert('Não foi possível entrar com o Google: ' + (e && e.message)); });
  }
  // Entrou com Google, não terminou o cadastro e recarregou a página: sai da conta para não ficar
  // preso numa sessão sem perfil (só contas Google; o cadastro por e-mail não é afetado).
  firebase.auth().onAuthStateChanged(async (u) => {
    if (!u || window.fxGoogleCadastro) return;
    const google = (u.providerData || []).some((p) => p && p.providerId === 'google.com');
    if (!google) return;
    const snap = await firebase.database().ref('usuarios/' + u.uid).once('value').catch(() => null);
    if (snap && !snap.exists() && !window.fxGoogleCadastro) firebase.auth().signOut().catch(() => {});
  });
  // Desistiu do cadastro com Google (voltou para o início/login): sai da conta e devolve o formulário normal.
  const orig = window.mostrarPassoAuth;
  if (typeof orig === 'function' && !orig.fxGoogle) {
    const novo = function (passo) {
      if (window.fxGoogleCadastro && (passo === 'boas-vindas' || passo === 'login')) {
        window.fxGoogleCadastro = false;
        fxModoCadastroGoogle(null);
        firebase.auth().signOut().catch(() => {});
      }
      return orig.apply(this, arguments);
    };
    novo.fxGoogle = true;
    window.mostrarPassoAuth = novo;
  }
});

/* Banners em carrossel (Início do entregador): cartões lado a lado que deslizam, com bolinhas
   embaixo marcando o atual e troca automática a cada 5 s. Os banners vêm do painel master. */
window.fxCarrosselBanners = function (wrapId, dotsId) {
  const wrap = document.getElementById(wrapId);
  const dots = document.getElementById(dotsId);
  if (!wrap || !dots) return;
  const montar = () => {
    const itens = [...wrap.querySelectorAll('.rastreio-pub-banner-item')];
    dots.innerHTML = itens.length > 1 ? itens.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('') : '';
    if (wrap.fxTimer) clearInterval(wrap.fxTimer);
    if (itens.length <= 1) return;
    const atual = () => Math.round(wrap.scrollLeft / Math.max(1, itens[0].offsetWidth + 10));
    const marcar = () => { const i = Math.min(itens.length - 1, atual()); [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i)); };
    wrap.onscroll = marcar;
    wrap.fxTimer = setInterval(() => {
      if (!document.body.contains(wrap)) return clearInterval(wrap.fxTimer);
      const prox = (atual() + 1) % itens.length;
      wrap.scrollTo({ left: itens[prox].offsetLeft - itens[0].offsetLeft, behavior: 'smooth' });
    }, 5000);
  };
  montar();
  if (wrap.fxObs) wrap.fxObs.disconnect();
  wrap.fxObs = new MutationObserver(montar);
  wrap.fxObs.observe(wrap, { childList: true });
};

/* Elementos ESTÁTICOS do redesign (backend pendente): ao tocar, mostra um aviso rápido
   em vez de não fazer nada. Lista completa em docs/redesign-backend-pendente.md. */
// Aviso rápido no rodapé (mesmo visual do "em breve").
window.fxToast = function (texto) {
  let t = document.getElementById('fx-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'fx-toast';
    t.style.cssText = 'position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));translate:-50% 0;z-index:99995;max-width:88vw;padding:11px 16px;border-radius:14px;background:#17141f;color:#fff;font:600 13.5px Geist,system-ui,sans-serif;box-shadow:0 12px 30px -12px #0008;opacity:0;transition:opacity .2s;pointer-events:none;text-align:center';
    document.body.appendChild(t);
  }
  t.textContent = texto;
  t.style.opacity = '1';
  clearTimeout(t._fx); t._fx = setTimeout(() => { t.style.opacity = '0'; }, 2600);
};
window.fxEmBreve = function (nome) {
  let t = document.getElementById('fx-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'fx-toast';
    t.style.cssText = 'position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));translate:-50% 0;z-index:99995;max-width:88vw;padding:11px 16px;border-radius:14px;background:#17141f;color:#fff;font:600 13.5px Geist,system-ui,sans-serif;box-shadow:0 12px 30px -12px #0008;opacity:0;transition:opacity .2s;pointer-events:none;text-align:center';
    document.body.appendChild(t);
  }
  t.textContent = (nome ? nome + ': ' : '') + 'em breve';
  t.style.opacity = '1';
  clearTimeout(t.fxTimer);
  t.fxTimer = setTimeout(() => { t.style.opacity = '0'; }, 1800);
};

/* Abas "Minhas rotas" e "Histórico" (lista de rotas do entregador) → tela real de rotas
   (view-rotas) já na aba certa, usando a função do app alternarAbaRotasEntregador. */
window.fxIrRotasEntregador = function (aba) {
  if (typeof window.navegar === 'function') window.navegar('view-rotas');
  if (aba !== 'historico') return;
  let n = 0;
  const t = setInterval(() => {
    if (document.getElementById('rotas-tab-historico') || ++n > 40) {
      clearInterval(t);
      if (typeof window.alternarAbaRotasEntregador === 'function') window.alternarAbaRotasEntregador('historico');
    }
  }, 100);
};

/* Carteira aberta por cima: tocar em outro item da barra fecha a Carteira e segue para a tela. */
document.addEventListener('click', (e) => {
  const item = e.target.closest('#main-nav .nav-item');
  if (!item || item.classList.contains('fx-nav-carteira')) return;
  const pag = document.getElementById('modal-pagamento');
  if (pag && (pag.classList.contains('is-open') || pag.dataset.abrir === '1') && typeof window.fecharModalPagamento === 'function') window.fecharModalPagamento();
}, true);

/* Boas-vindas em carrossel: troca sozinho a cada 5 s, ao deslizar ou ao tocar nos pontinhos. */
(function () {
  const tela = document.querySelector('.fx-bv');
  if (!tela) return;
  const lista = (sel) => [...tela.querySelectorAll(sel)];
  const total = lista('.fx-bv-slide').length;
  const calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let atual = 0, relogio = null, x0 = null, y0 = 0, deslizou = 0;
  const agendar = () => {
    clearInterval(relogio);
    if (!calmo) relogio = setInterval(() => { if (!document.hidden && x0 === null && tela.getClientRects().length) mostrar(atual + 1); }, 5000);
  };
  function mostrar(n) {
    atual = (n + total) % total;
    lista('.fx-bv-slide').forEach((el, i) => { el.classList.toggle('on', i === atual); el.setAttribute('aria-hidden', String(i !== atual)); });
    ['.fx-bv-cards', '.fx-bv-pts button'].forEach((sel) => lista(sel).forEach((el, i) => el.classList.toggle('on', i === atual)));
  }
  window.fxBvIr = (n) => { mostrar(n); agendar(); };
  tela.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; });
  window.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { deslizou = Date.now(); window.fxBvIr(atual + (dx < 0 ? 1 : -1)); }
  });
  // Deslizar começando em cima de um botão não conta como toque nele.
  tela.addEventListener('click', (e) => { if (Date.now() - deslizou < 300) { e.preventDefault(); e.stopPropagation(); } }, true);
  window.addEventListener('pointercancel', () => { x0 = null; });
  agendar();
})();
