/* Navegação do protótipo: lista de telas, modo "todas as telas", tela cheia, teclado, tema. */
const store = { get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { } } };
Object.assign(ICONS, {
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  shrink: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
});
/* Tela cheia: só o app, sem moldura. Automático no celular, por ?solo, ou pelo botão "Tela cheia" no computador. */
function startSolo({ canExit = false } = {}) {
  window.__solo = true;
  document.documentElement.dataset.theme = store.get('flech-theme') || document.documentElement.dataset.theme || 'light';
  let listOpen = false;
  const wide = () => innerWidth > 600;
  const list = () => `<div style="position:fixed;inset:0;z-index:200;background:#0b0a10;color:#ece9f6;overflow:auto;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px 40px">
      <div style="max-width:520px;margin:0 auto">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><b style="font-size:20px;letter-spacing:-.03em">Telas do Flech</b><button data-close style="width:40px;height:40px;border-radius:12px;background:#ffffff12;display:grid;place-items:center">${ic('x', 20)}</button></div>
      ${GROUPS.map(g => `<div style="margin:16px 0 6px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#8d88a3;display:flex;gap:8px;align-items:center"><i style="width:8px;height:8px;border-radius:3px;background:${g.color}"></i>${g.name}</div>` +
        SCREENS.filter(s => s.group === g.id).map(s => `<button data-pick="${s.id}" style="display:flex;width:100%;text-align:left;gap:10px;padding:11px 10px;border-radius:12px;font-size:15px;${location.hash.slice(1) === s.id ? 'background:#6a3df033;color:#fff' : 'color:#d5d1e3'}"><em style="font-style:normal;font-family:var(--mono);font-size:12px;color:#8d88a3;width:22px">${String(SCREENS.indexOf(s) + 1).padStart(2, '0')}</em>${s.title}</button>`).join('')).join('')}
    </div></div>`;
  const fab = (attr, icon, title, pos) => `<button ${attr} title="${title}" style="position:fixed;z-index:150;${pos};width:42px;height:42px;border-radius:14px;background:#15121ecc;color:#fff;backdrop-filter:blur(10px);display:grid;place-items:center;box-shadow:0 8px 20px -8px #0008">${ic(icon, 20)}</button>`;
  const draw = () => {
    const id = location.hash.slice(1) || 'splash', s = getScreen(id) || getScreen('splash');
    let r = document.getElementById('solo-root');
    if (!r) { const sh = document.getElementById('shell'); if (sh) sh.style.display = 'none'; r = document.createElement('div'); r.id = 'solo-root'; document.body.appendChild(r); }
    const w = wide();
    r.innerHTML = (s.kind === 'desktop'
      ? `<div style="position:fixed;inset:0;background:var(--bg);color:var(--ink);overflow:auto"><div style="width:1440px;height:900px;position:relative;zoom:${Math.min(1, innerWidth / 1440)}">${s.html()}</div></div>`
      : `${w ? '<div style="position:fixed;inset:0;background:radial-gradient(700px 500px at 50% 0%,#5b2be055,transparent 60%),#0b0a10"></div>' : ''}<div class="screen-in" style="position:fixed;top:0;bottom:0;left:50%;translate:-50% 0;width:${w ? 'min(100%,430px)' : '100%'};height:100%;border-radius:0;${w ? 'box-shadow:0 0 0 1px #ffffff1a,0 30px 80px -20px #000' : ''}">${s.html()}</div>`)
      + fab('data-open', 'menu', 'Lista de telas', w ? 'left:16px;top:16px' : 'right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 104px)')
      + (canExit ? fab('data-exit', 'shrink', 'Sair da tela cheia', 'left:16px;top:68px') : '')
      + (listOpen ? list() : '');
  };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-open]')) { listOpen = true; return draw(); }
    if (e.target.closest('[data-close]')) { listOpen = false; return draw(); }
    if (e.target.closest('[data-exit]')) { try { document.fullscreenElement && document.exitFullscreen(); } catch (x) { } location.reload(); return; }
    const p = e.target.closest('[data-pick]'); if (p) { listOpen = false; if (location.hash.slice(1) === p.dataset.pick) draw(); else location.hash = p.dataset.pick; return; }
    const th = e.target.closest('[data-theme-toggle]');
    if (th) { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; store.set('flech-theme', t); return draw(); }
    const tg = e.target.closest('[data-toggle]'); if (tg) return tg.classList.toggle('on');
    const g = e.target.closest('[data-go]'); if (g) location.hash = g.dataset.go;
  });
  window.addEventListener('hashchange', draw);
  window.addEventListener('resize', draw);
  draw();
}
if (new URLSearchParams(location.search).has('solo') || matchMedia('(max-width: 600px)').matches) startSolo();
else (() => {
  const $ = s => document.querySelector(s);
  const shell = $('#shell'), nav = $('#nav'), body = $('#stageBody'), head = $('#stageHead');
  let mode = 'one';
  let current = (location.hash || '').slice(1);
  if (!getScreen(current)) current = 'splash';

  $('#tbLogo').innerHTML = logoMark(30);
  $('#menuBtn').innerHTML = ic('menu', 20);
  $('#prevBtn').innerHTML = ic('chevL', 20);
  $('#nextBtn').innerHTML = ic('chevR', 20);
  const group = id => GROUPS.find(g => g.id === id);

  // lista lateral
  nav.innerHTML = GROUPS.map(g => {
    const items = SCREENS.filter(s => s.group === g.id);
    return `<div class="nav-g" style="--c:${g.color}"><h3><i></i>${g.name}<span>${items.length}</span></h3>${items.map(s =>
      `<button class="nav-it" data-nav="${s.id}"><em>${String(SCREENS.indexOf(s) + 1).padStart(2, '0')}</em>${(t => t[0].toUpperCase() + t.slice(1))(s.title.replace(/^(Console · |Modal · )/, ''))}${s.modal || /modal|gaveta/i.test(s.title) ? '<small>modal</small>' : ''}</button>`).join('')}</div>`;
  }).join('');
  $('#flows').innerHTML = GROUPS.map(g => `<button data-flow="${g.id}" style="--c:${g.color}"><i></i>${g.name}</button>`).join('');

  function frame(s) {
    return s.kind === 'desktop'
      ? `<div class="browser"><div class="browser-bar"><div class="dots"><i></i><i></i><i></i></div><div class="url">${ic('lock', 12)} console.flech.app</div><span style="width:52px"></span></div><div class="browser-in">${s.html()}</div></div>`
      : `<div class="device"><div class="screen-in">${s.html()}</div></div>`;
  }
  function fit() {
    const el = body.firstElementChild;
    if (!el || mode !== 'one') return;
    const s = getScreen(current);
    const [w, h] = s.kind === 'desktop' ? [1440, 900] : [410, 864];
    const r = body.getBoundingClientRect();
    const z = Math.min(1, (r.width - 24) / w, (r.height - 16) / h);
    el.style.zoom = z;
  }
  function renderOne() {
    const s = getScreen(current), g = group(s.group), i = SCREENS.indexOf(s);
    head.innerHTML = `<div><span class="eyebrow" style="--c:${g.color}"><i></i>${g.name} · ${String(i + 1).padStart(2, '0')}</span><h2>${s.title}</h2><p>${s.note || ''}</p></div>
      <span class="hint"><kbd>←</kbd><kbd>→</kbd> navegar · toque nos botões da tela</span>`;
    body.innerHTML = frame(s);
    $('#count').textContent = `${i + 1} / ${SCREENS.length}`;
    document.querySelectorAll('.nav-it').forEach(b => b.classList.toggle('on', b.dataset.nav === current));
    document.querySelectorAll('[data-flow]').forEach(b => b.classList.toggle('on', b.dataset.flow === s.group));
    syncThemeToggles();
    fit();
    const on = nav.querySelector('.nav-it.on');
    if (on) on.scrollIntoView({ block: 'nearest' });
  }
  function renderAll() {
    head.innerHTML = `<div><span class="eyebrow" style="--c:#8b5cf6"><i></i>Visão geral</span><h2>Todas as telas · ${SCREENS.length}</h2><p>Do primeiro acesso ao último passo de cada perfil. Clique em qualquer tela para abrir.</p></div>`;
    body.innerHTML = `<div class="all">${GROUPS.map(g => {
      const items = SCREENS.filter(s => s.group === g.id);
      return `<section class="all-g" style="--c:${g.color}"><h3><i></i>${g.name} <span>${items.length} telas</span></h3><div class="all-grid">${items.map(s => {
        const i = SCREENS.indexOf(s) + 1;
        return s.kind === 'desktop'
          ? `<div role="button" tabindex="0" class="thumb wide" data-nav="${s.id}"><div class="tw" style="width:360px;height:225px;--z:.25"><div style="width:1440px;height:900px;position:relative;background:var(--bg);color:var(--ink)">${s.html()}</div></div><b><em>${String(i).padStart(2, '0')}</em>${s.title.replace('Console · ', '')}</b></div>`
          : `<div role="button" tabindex="0" class="thumb" data-nav="${s.id}"><div class="tw" style="width:164px;height:355px;--z:.42"><div class="screen-in" style="border-radius:0">${s.html()}</div></div><b><em>${String(i).padStart(2, '0')}</em>${s.title}</b></div>`;
      }).join('')}</div></section>`;
    }).join('')}</div>`;
    $('#count').textContent = `${SCREENS.length} telas`;
    document.querySelectorAll('.nav-it').forEach(b => b.classList.remove('on'));
  }
  function render() { mode === 'one' ? renderOne() : renderAll(); }
  function go(id) {
    if (!getScreen(id)) return;
    current = id; mode = 'one';
    document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === 'one'));
    history.replaceState(null, '', '#' + id);
    shell.classList.remove('nav-open');
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(render);
    else render();
  }
  const step = d => { const i = SCREENS.findIndex(s => s.id === current); go(SCREENS[(i + d + SCREENS.length) % SCREENS.length].id); };

  // tema
  const setTheme = t => { document.documentElement.dataset.theme = t; store.set('flech-theme', t); $('#themeBtn').innerHTML = ic(t === 'dark' ? 'sun' : 'moon', 18); syncThemeToggles(); };
  function syncThemeToggles() { document.querySelectorAll('[data-theme-toggle]').forEach(t => t.classList.toggle('on', document.documentElement.dataset.theme === 'dark')); }
  setTheme(store.get('flech-theme') || 'light');

  document.addEventListener('click', e => {
    if (window.__solo) return;
    const t = e.target;
    const th = t.closest('[data-theme-toggle]');
    if (th) { setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); return; }
    const tg = t.closest('[data-toggle]'); if (tg) { tg.classList.toggle('on'); return; }
    const sb = t.closest('[data-seg] > button'); if (sb && !sb.dataset.go) { [...sb.parentElement.children].forEach(c => c.classList.toggle('on', c === sb)); return; }
    const n = t.closest('[data-nav]'); if (n) return go(n.dataset.nav);
    const f = t.closest('[data-flow]'); if (f) return go(SCREENS.find(s => s.group === f.dataset.flow).id);
    const m = t.closest('[data-mode]');
    if (m) { mode = m.dataset.mode; document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b === m)); return render(); }
    const g = t.closest('[data-go]'); if (g) { e.preventDefault(); return go(g.dataset.go); }
    const chip = t.closest('.chips .chip, .role-card, .opt, .pkg-size button');
    if (chip) { [...chip.parentElement.children].forEach(c => c.classList.toggle('on', c === chip)); chip.querySelectorAll('.radio').forEach(r => r.classList.add('on')); [...chip.parentElement.children].filter(c => c !== chip).forEach(c => c.querySelectorAll('.radio').forEach(r => r.classList.remove('on'))); }
  });
  $('#fsBtn').innerHTML = ic('expand', 17) + '<span>Tela cheia</span>';
  $('#fsBtn').onclick = () => { try { const el = document.documentElement; if (el.requestFullscreen) el.requestFullscreen().catch(() => { }); } catch (x) { } history.replaceState(null, '', '#' + current); startSolo({ canExit: true }); };
  $('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  $('#prevBtn').onclick = () => step(-1);
  $('#nextBtn').onclick = () => step(1);
  $('#menuBtn').onclick = () => shell.classList.toggle('nav-open');
  document.addEventListener('keydown', e => {
    if (window.__solo) return;
    if (e.target.matches('input, textarea')) return;
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  window.addEventListener('hashchange', () => { if (window.__solo) return; const id = location.hash.slice(1); if (id !== current && getScreen(id)) go(id); });
  new ResizeObserver(fit).observe(body);
  render();
})();
