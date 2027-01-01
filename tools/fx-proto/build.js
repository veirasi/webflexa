// Gera, a partir do protótipo aprovado (design/flech-redesign), o CSS e o HTML EXATOS para o app.
//   node tools/fx-proto/build.js            → fx-proto.css (CSS do protótipo isolado dentro de .fxs)
//   node tools/fx-proto/build.js boas-vindas login ...  → também tools/fx-proto/out/<tela>.html
// Assim o app usa as mesmas regras e o mesmo HTML do protótipo, sem reescrever à mão.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const PROTO = path.join(ROOT, 'design', 'flech-redesign');
const read = p => fs.readFileSync(path.join(PROTO, p), 'utf8');

/* ---------- CSS: prefixa tudo com .fxs ---------- */
const SHELL = /^\.(shell|topbar|tb-|nav(?!-banner)|stage|pn|device|browser|all|thumb)/; // .nav-banner é da tela de entrega (fica)
const KEYFRAMES = new Set();
function scopeSel(sel) {
  sel = sel.trim();
  if (!sel || /^(html|body)\b/.test(sel) || sel.startsWith('::view-transition')) return null;
  if (SHELL.test(sel)) return null;
  if (sel.startsWith(':root')) return '.fxs' + sel.slice(5);
  if (sel.startsWith('[data-theme="dark"]')) return sel.replace('[data-theme="dark"]', '[data-theme="dark"] .fxs');
  return '.fxs ' + sel;
}
function splitTop(css) { // separa em blocos de nível de topo: [prelude, body]
  const out = []; let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i); if (open < 0) break;
    let depth = 1, j = open + 1;
    while (j < css.length && depth) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++; }
    out.push([css.slice(i, open).trim(), css.slice(open + 1, j - 1)]); i = j;
  }
  return out;
}
function renameAnim(body) {
  return body.replace(/(animation(?:-name)?\s*:\s*)([^;]+)/g, (m, k, v) => k + v.replace(/[a-zA-Z][\w-]*/g, w => KEYFRAMES.has(w) ? 'fx-' + w : w));
}
function scopeCss(css) {
  return splitTop(css).map(([pre, body]) => {
    if (pre.startsWith('@keyframes')) return `@keyframes fx-${pre.split(/\s+/)[1]}{${body}}`;
    if (pre.startsWith('@media') || pre.startsWith('@supports')) { const inner = scopeCss(body); return inner.trim() ? `${pre}{${inner}}` : ''; }
    const sels = pre.split(',').map(scopeSel).filter(Boolean);
    return sels.length ? `${sels.join(',')}{${renameAnim(body)}}` : '';
  }).filter(Boolean).join('\n');
}
const rawCss = (read('styles.css') + '\n' + read('ads.css')).replace(/\/\*[\s\S]*?\*\//g, '');
for (const m of rawCss.matchAll(/@keyframes\s+([\w-]+)/g)) KEYFRAMES.add(m[1]);
const GLUE = `
/* Encaixe no app: telas cheias do protótipo ocupam a tela inteira (no máximo 430px de largura) */
.fx-auth-full{background:none!important;margin:0!important;padding:0!important;min-height:0!important}
.fxs .hidden{display:none!important}
.fxs .role-card.active{border-color:var(--brand);box-shadow:0 0 0 4px color-mix(in srgb,var(--brand) 14%,transparent)}
.fxs .role-card.active .radio{border-color:var(--brand)}
.fxs .role-card.active .radio::after{content:'';width:11px;height:11px;border-radius:99px;background:var(--brand)}
.fxs .check.fx-on{background:var(--brand);border-color:var(--brand);color:#fff}
.fxs a.link{cursor:pointer}
/* Barra inferior real do app (#main-nav) com o visual da barra do protótipo */
#main-nav #fx-barra-entrega{position:absolute;left:0;right:0;bottom:calc(100% + 10px);width:100%;height:52px;display:flex;flex-direction:row;align-items:center;gap:10px;padding:0 16px;border:0;border-radius:18px;background:#6a3df0;color:#fff;font:600 15px 'Geist',system-ui,sans-serif;box-shadow:0 14px 30px -12px #4a1fd0b3;cursor:pointer}
#main-nav #fx-barra-entrega>i{width:9px;height:9px;flex:none;border-radius:99px;background:#5ee0a0}
#main-nav #fx-barra-entrega>b{flex:1;text-align:left;font-weight:650}
#main-nav #fx-barra-entrega>span{display:flex;align-items:center;gap:4px;color:#fff;font-size:14px}
body #main-nav{position:fixed;left:0;right:0;margin:0 auto;width:calc(100% - 28px);max-width:402px;bottom:calc(22px + env(safe-area-inset-bottom,0px));height:70px;border-radius:26px;align-items:center;justify-content:space-around;padding:0 6px;background:color-mix(in srgb,#15121e 92%,transparent);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 18px 40px -14px #15121e99,inset 0 1px 0 #ffffff14;border:0;z-index:50;font-family:'Geist',system-ui,sans-serif}
body #main-nav #nav-active-indicator{display:none}
body #main-nav .nav-item{flex:1;height:56px;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;font-weight:600;color:#8d88a3;text-decoration:none;background:none;transition:color .2s}
body #main-nav .nav-item svg{width:22px;height:22px;stroke-width:1.9}
body #main-nav .nav-item.active{color:#fff;background:none}
body #main-nav .nav-item.active svg{color:#ffb020;fill:none}
body #main-nav .nav-center-plus{flex:none;width:54px;height:54px;border-radius:19px;display:grid;place-items:center;margin:0 4px;color:#fff;background:linear-gradient(160deg,#8b5cf6,#6a3df0);box-shadow:0 10px 24px -8px #6a3df0,inset 0 1px 0 #ffffff40;transform:none;position:static}
body #main-nav .nav-center-plus svg{width:26px;height:26px}
body #main-nav .nav-center-plus span{display:none}
.fxs .otp input{width:50px;height:62px;border-radius:16px;border:1.5px solid var(--line);background:var(--surface);text-align:center;font-family:var(--mono);font-size:26px;font-weight:700;color:var(--ink);outline:0;padding:0}
.fxs .otp input:focus{border-color:var(--brand);box-shadow:0 0 0 4px color-mix(in srgb,var(--brand) 16%,transparent)}
.fxs .role-card.active ~ .role-card.active{}
.fxs .fld-2{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.fxs .inp input{width:100%}
.fxs .chip.active{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.fxs .chip.active em{color:inherit;opacity:.7}
.fxs.fx-page .ab{padding:4px 0 12px;margin:0 -6px}
.fxs .fx-swipe{position:relative;overflow:hidden}
.fxs .list .fx-swipe+.fx-swipe .row{border-top:1px solid var(--line)}
.fxs .fx-swipe-c{position:relative;z-index:1;background:var(--surface);cursor:pointer}
/* Momentos: rota aceita, código certo, entregador encontrado, dinheiro e moto. */
.fxs .btn.fx-ac{position:relative;overflow:hidden;isolation:isolate}
.fxs .btn.btn-amber.fx-ac{background:#b77f1c;color:var(--amber-ink)}
.fxs .btn.btn-amber.fx-ac::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--amber);transform-origin:left;animation:fxAcTempo var(--seg,20s) linear forwards}
.fxs .btn.fx-ac.indo::before{animation-play-state:paused}
@keyframes fxAcTempo{to{transform:scaleX(0)}}
.fxs .btn.fx-ac::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#0c9d6c,#19c98b);transform:scaleX(0);transform-origin:left}
.fxs .btn.fx-ac.ok,.fxs .btn.fx-ac.ok:disabled{color:#fff;opacity:1!important;filter:none!important;box-shadow:0 12px 28px -12px #12b981}
.fxs .btn.fx-ac.ok::after{transform:none;transition:transform .42s cubic-bezier(.3,.9,.3,1);animation:fxAcEnche .42s cubic-bezier(.3,.9,.3,1)}
@keyframes fxAcEnche{from{transform:scaleX(0)}}
.fxs .fx-ac-t{display:flex;align-items:center;gap:8px;animation:fxMoPop .45s .12s cubic-bezier(.2,1.5,.4,1) both}
.fxs .fx-ac-t svg{width:22px;height:22px}
:is(.fx-ac-t,.fx-certo-c) svg{fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
:is(.fx-ac-t,.fx-certo-c) path{stroke-dasharray:1;animation:fxMoRisca .4s .22s ease-out both}
@keyframes fxMoRisca{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes fxMoPop{from{transform:scale(.6);opacity:0}}
.fxs .fx-ent-otp.cheio span{border-color:var(--brand)}
.fxs .fx-ent-otp.certo span{border-color:var(--ok);color:var(--ok-txt);background:var(--ok-soft);transition:background .2s,color .2s,border-color .2s;animation:fxCtPulo .42s cubic-bezier(.3,1.4,.5,1)}
.fxs .fx-ent-otp.certo span:nth-child(2){animation-delay:.07s;transition-delay:.07s}
.fxs .fx-ent-otp.certo span:nth-child(3){animation-delay:.14s;transition-delay:.14s}
.fxs .fx-ent-otp.certo span:nth-child(4){animation-delay:.21s;transition-delay:.21s}
@keyframes fxCtPulo{45%{transform:translateY(-9px)}}
.fxs .fx-ent-otp.treme{animation:fxCtTreme .42s linear}
.fxs .fx-ent-otp.treme span{background:var(--danger-soft)}
@keyframes fxCtTreme{15%,75%{transform:translateX(-9px)}30%,60%{transform:translateX(9px)}45%{transform:translateX(-6px)}90%{transform:translateX(4px)}}
.fxs .fx-certo{position:absolute;inset:0;z-index:9;border-radius:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:color-mix(in srgb,var(--surface) 97%,transparent);animation:fx-fade .18s}
.fxs .fx-certo-c{width:92px;height:92px;border-radius:32px;display:grid;place-items:center;color:#fff;background:linear-gradient(160deg,#34d399,#0f9c63);box-shadow:0 20px 40px -16px #12a36b;animation:fxMoPop .42s cubic-bezier(.2,1.5,.4,1) both}
.fxs .fx-certo-c svg{width:52px;height:52px}
.fxs .fx-certo-g{font-size:34px;font-weight:780;letter-spacing:-.04em;color:var(--ok-txt);font-variant-numeric:tabular-nums;animation:fxCtSobe .6s .3s cubic-bezier(.2,1.2,.4,1) both}
.fxs .fx-certo-g.so{font-size:20px;letter-spacing:-.02em}
@keyframes fxCtSobe{from{transform:translateY(34px);opacity:0}}
.fxs svg.fx-achou .radar{animation:fxAcRadar .45s ease-in forwards!important}
@keyframes fxAcRadar{from{transform:scale(4);opacity:.7}to{transform:scale(0);opacity:0}}
.fxs .fx-achou-f{animation:fxMoPop .55s .38s cubic-bezier(.2,1.5,.4,1) both;filter:drop-shadow(0 12px 18px #17132b55)}
.fxs .fx-achou-a{fill:none;stroke:#12b981;stroke-width:5;stroke-linecap:round;stroke-dasharray:1;animation:fxMoRisca .7s .6s ease-out both}
.fxs .fx-achou-k{animation:fxMoPop .4s 1.1s cubic-bezier(.2,1.6,.4,1) both}
.fxs .fx-achou-t{animation:fx-up .4s .45s both}
.fxs .fx-achou-t b{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:10px;font-size:18px}
.fxs .fx-achou-t small{display:block;margin-top:3px}
.fxs .fx-achou-n{display:inline-flex;align-items:center;gap:3px;font-size:15px;color:var(--amber-text,#a96800)}
.fxs .fx-brilho{position:absolute;inset:0;pointer-events:none;border-radius:inherit;overflow:hidden}
.fxs .fx-brilho::after{content:"";position:absolute;top:-20%;bottom:-20%;left:0;width:45%;background:linear-gradient(100deg,transparent,#ffffff4d,transparent);animation:fxMoBrilho 1.1s ease-out both}
@keyframes fxMoBrilho{from{transform:translateX(-120%)}to{transform:translateX(330%)}}
.fxs .fx-ent-chip{position:relative;overflow:hidden}
/* Leitura no claro e no escuro (revisão 2026-12-29) */
html{--ok-txt:#0a7a4e;--danger-txt:#c62f35}
html[data-theme="dark"],#view-admin-dashboard.admin-dark{--ok-txt:#34d399;--danger-txt:#ff6b70}
.fxs .bd.bd-ok,.fxs .status-chip.status-concluido{color:var(--ok-txt)}
.fxs .btn.btn-danger{color:var(--danger-txt)}
.fxs .av.av,.rastreio-pub-header-row .fx-cli-eu .av.av{background:linear-gradient(140deg,hsl(var(--h) 72% 57%),hsl(calc(var(--h) + 30) 70% 42%))}
[data-theme="dark"] .fxs .btn.btn-primary:not(#view-admin-dashboard *){background:linear-gradient(180deg,#8a63ff,#6f45f0)}
[data-theme="dark"] .fxs .seg button.on,[data-theme="dark"] .fxs .seg button.active{background:#ffffff1f;color:#fff}
@supports (field-sizing:content){.fxs .num.fx-valor-grande input{width:auto;min-width:2ch;max-width:250px}}
html{--amber-txt:#8a5300}html[data-theme="dark"]{--amber-txt:#ffc04d;--bt1:#8a63ff;--bt2:#6f45f0}
[data-theme="dark"] .fxs .fx-ent-tempo button.on{background:#0e8f63}
[data-theme="dark"] .fxs .otp span,[data-theme="dark"] .fxs .otp input:not(:focus){border-color:#ffffff2e}
[data-theme="dark"] .fxs .inp:not(:focus-within),[data-theme="dark"] .fxs .search:not(:focus-within){border-color:#ffffff1f}
html[data-theme="dark"] .rastreio-pub-header-row{--ink:#f3f1f9;--muted:#9893ad;--line:#ffffff1f}
html[data-theme="dark"] .rastreio-pub-header-row .rastreio-pub-auth-btn{background:#1c1928;color:#f3f1f9}
.fxs .fx-entrega-banner .turn svg{transform:rotate(-45deg);transition:transform .6s cubic-bezier(.3,.9,.4,1)}
.fxs .fx-entrega-banner .fx-cam-falta,.fxs .fx-entrega-banner .fx-cam-hora{font-variant-numeric:tabular-nums}
@media (prefers-reduced-motion:reduce){.fxs .fx-entrega-banner .turn svg{transition:none}}
#main-nav::before,#cliente-app-nav::before{border-radius:inherit}
html[data-theme="dark"] body.modo-rastreio-publico,html[data-theme="dark"] body.modo-rastreio-publico .container:has(#view-rastreio-publico.active){background:#0b0a10!important}
body.cliente-app-mode #view-rastreio-publico.active{min-height:0!important}
.fxs .fx-quem{padding:0!important;overflow:hidden;text-align:left}
.fxs .fx-quem-v{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px 12px;border-bottom:1px solid var(--line)}
.fxs .fx-quem-v.hidden{display:none}
.fxs .fx-quem-v>div{min-width:0}
.fxs .fx-placa{display:block!important;margin:0!important;white-space:nowrap;font-size:24px!important;line-height:1.1;font-weight:750;letter-spacing:.01em}
.fxs .fx-quem-v small{display:block;margin-top:4px;font-size:13.5px;color:var(--muted)}
.fxs .fx-quem-v .fx-v3d{margin:-12px -4px -12px 0!important}
.fxs .fx-quem-n{display:flex;align-items:center;gap:10px;padding:12px 16px}
.fxs .fx-quem-n .grow{min-width:0}
.fxs .fx-quem-n b{display:block;margin:0!important;font-size:15px!important}
.fxs .fx-quem-n small{display:block;margin-top:2px;font-size:13px;color:var(--muted)}
.fxs .fx-quem-n .av,.fxs .fx-quem-f{border-radius:50%}
.fxs .fx-quem-f{width:44px;height:44px;object-fit:cover;flex:none;background:var(--surface-2)}
.fxs .fx-quem-e{color:var(--amber);margin-right:3px}
.fxs .fx-quem-e svg{display:inline-block;fill:currentColor;vertical-align:-1.5px}
.fxs .fx-v3d{display:block;flex:none;object-fit:contain}
.fxs .fx-achou-t .fx-v3d,.fxs.fx-rastreio .center>.fx-v3d{margin:2px auto -4px}
.fxs .fx-veic-inp .fx-v3d{margin:-10px 0 -10px -8px}
.fxs .fx-veic-list .veiculo-item{padding:8px 14px 8px 8px!important}
.fxs .veiculo-item .fx-v3d{transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
.fxs .veiculo-item.active .fx-v3d{transform:scale(1.14)}
@keyframes fxMoMoto{from{transform:translateY(-1px) rotate(-3deg)}to{transform:translateY(1px) rotate(2deg)}}
@media (prefers-reduced-motion:reduce){.fxs :is(.fx-ac-t,.fx-ac-t path,.fx-certo,.fx-certo *,.fx-achou-f,.fx-achou-f *,.fx-achou-t,.fx-moto-i,.fx-ent-otp,.fx-ent-otp span){animation:none!important}}
/* Botão de deslizar (Iniciar corrida): a seta corre e o verde preenche. */
.fxs .fx-dsl{--x:0px;--f:0;position:relative;display:block;width:100%;height:58px;margin-top:8px;padding:0;border:0;border-radius:19px;overflow:hidden;isolation:isolate;color:#fff;background:linear-gradient(180deg,var(--bt1,var(--brand-2)),var(--bt2,var(--brand)));box-shadow:0 12px 28px -12px var(--brand),inset 0 1px 0 #ffffff33;cursor:grab;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.fxs .fx-dsl-f{position:absolute;left:0;top:0;bottom:0;z-index:-1;width:calc(var(--x) + 58px);opacity:clamp(0,calc(var(--f)*9),1);border-radius:19px;background:linear-gradient(90deg,#0c9d6c,#19c98b);transition:width .4s cubic-bezier(.3,.9,.3,1),opacity .25s}
.fxs .fx-dsl-t{position:absolute;inset:0 20px 0 60px;display:grid;place-items:center;font-weight:650;font-size:17px;letter-spacing:-.01em;opacity:calc(1 - var(--f)*2.8);background:linear-gradient(100deg,#fff 40%,#ffffff70 50%,#fff 60%) 0 0/260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:fxDslBrilho 2.6s linear infinite}
.fxs .fx-dsl-t.fim{inset:0 60px 0 20px;background:none;color:#fff;animation:none;opacity:0;transform:translateX(-14px);transition:opacity .22s .12s,transform .3s .12s cubic-bezier(.2,1.3,.4,1)}
@keyframes fxDslBrilho{from{background-position:130% 0}to{background-position:-30% 0}}
.fxs .fx-dsl-p{position:absolute;left:5px;top:5px;width:48px;height:48px;border-radius:15px;display:grid;place-items:center;background:#fff;color:var(--brand-solid,#6a3df0);box-shadow:0 6px 14px -6px #0006;transform:translateX(var(--x));transition:transform .4s cubic-bezier(.3,.9,.3,1),color .2s}
.fxs .fx-dsl-p svg{grid-area:1/1;width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}
.fxs .fx-dsl-p svg:first-child path{animation:fxDslSeta 1.3s ease-in-out infinite}
.fxs .fx-dsl-p svg:first-child path+path{animation-delay:.18s}
@keyframes fxDslSeta{0%,100%{opacity:.3;transform:translateX(-2px)}45%{opacity:1;transform:translateX(2px)}}
.fxs .fx-dsl-p .ck{opacity:0;transform:scale(.3) rotate(-30deg);transition:opacity .15s,transform .32s cubic-bezier(.2,1.7,.4,1)}
.fxs .fx-dsl.arrasta{cursor:grabbing}
.fxs .fx-dsl.arrasta :is(.fx-dsl-p,.fx-dsl-f){transition:none}
.fxs .fx-dsl.ok{pointer-events:none}
.fxs .fx-dsl.ok .fx-dsl-f{width:100%}
.fxs .fx-dsl.ok .fx-dsl-t:not(.fim){opacity:0}
.fxs .fx-dsl.ok .fim{opacity:1;transform:none}
.fxs .fx-dsl.ok .fx-dsl-p{color:#0c9d6c}
.fxs .fx-dsl.ok .fx-dsl-p svg:first-child{opacity:0}
.fxs .fx-dsl.ok .fx-dsl-p .ck{opacity:1;transform:none;transition-delay:.16s}
@media (prefers-reduced-motion:reduce){.fxs .fx-dsl *{animation:none!important;transition-duration:.01s!important}}
/* Deslizar: botões redondos atrás do card; arrastar até o fim pinta de vermelho e exclui. */
.fxs .fx-swipe{border-radius:0;margin-bottom:0}
.fxs .fx-swipe-c{touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.fxs .fx-swipe.sw>.fx-swipe-c{transition:transform .34s cubic-bezier(.22,1.2,.36,1);will-change:transform}
.fxs .fx-swipe.sw-arrasta>.fx-swipe-c{transition:none}
.fxs .fx-sw-acts{position:absolute;inset:0;display:flex;align-items:center;justify-content:flex-end;gap:8px;padding-right:12px;background:var(--surface-2);visibility:hidden;isolation:isolate}
.fxs .list:has(>.fx-swipe){overflow:hidden}
.fxs .list>.fx-swipe{margin:0 -16px}
.fxs .list>.fx-swipe>.fx-swipe-c{padding-left:16px;padding-right:16px}
.fxs .fx-swipe.sw>.fx-swipe-c{border-radius:0 18px 18px 0;box-shadow:8px 0 18px -12px #17132b40}
.fxs .rota-swipe-wrap.sw>.fx-swipe-c{border-radius:var(--r)}
.fxs .fx-swipe.sw>.fx-sw-acts{visibility:visible}
.fxs .fx-sw-acts::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#f0556a,#d92d49);clip-path:circle(0 at calc(100% - 42px) 50%);transition:clip-path .38s cubic-bezier(.3,.8,.3,1)}
.fxs .sw-cheio>.fx-sw-acts::before{clip-path:circle(150% at calc(100% - 42px) 50%)}
.fxs .fx-sw-acts button{--p:0;width:54px;padding:0;border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:4px;font-family:inherit;font-weight:600;font-size:11.5px;line-height:1;cursor:pointer;opacity:var(--p);transform:translateX(calc((1 - var(--p))*22px)) scale(calc(.45 + var(--p)*.55));transition:transform .34s cubic-bezier(.22,1.5,.36,1),opacity .2s}
.fxs .sw-arrasta>.fx-sw-acts button{transition:none}
.fxs .fx-sw-acts i{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:#fff;transition:transform .16s,background .2s,box-shadow .2s}
.fxs .fx-sw-acts button:active i{transform:scale(.88)}
.fxs .fx-sw-ed{color:var(--brand)}
.fxs .fx-sw-ed i{background:linear-gradient(160deg,#8b5cf6,#6a3df0);box-shadow:0 8px 16px -8px #6a3df0}
.fxs .fx-sw-del{color:var(--danger)}
.fxs .fx-sw-del i{background:linear-gradient(160deg,#fb7185,#e02f4b);box-shadow:0 8px 16px -8px #e02f4b}
.fxs .sw-cheio .fx-sw-ed{opacity:0;transition:opacity .15s}
.fxs .sw-cheio .fx-sw-del{color:#fff}
.fxs .sw-cheio .fx-sw-del i{background:#ffffff2e;box-shadow:none;animation:fxSwLixo .42s ease}
@keyframes fxSwLixo{25%{transform:rotate(-14deg) scale(1.12)}55%{transform:rotate(11deg) scale(1.16)}80%{transform:rotate(-5deg)}}
.fxs .fx-swipe.sw-sai{pointer-events:none;transition:height .26s cubic-bezier(.4,0,.2,1),opacity .26s,margin .26s}
.fxs .fx-swipe.sw-sai>.fx-swipe-c{transition:transform .24s cubic-bezier(.5,0,.8,.4)}
.fxs .fx-swipe.sw-fecha{opacity:0;margin-top:0}
.fxs .fx-swipe.sw-voltou>.fx-swipe-c{animation:fxSwVolta .85s cubic-bezier(.22,1.1,.36,1)}
@keyframes fxSwVolta{0%{transform:translateX(-60%);opacity:0}45%{transform:none;opacity:1;background:var(--brand-soft)}100%{background:var(--surface)}}
body.fx-sw-ativo{cursor:grabbing;-webkit-user-select:none;user-select:none}
.fx-desf{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));z-index:99990;width:min(calc(100% - 32px),390px);display:flex;align-items:center;gap:12px;padding:10px 10px 10px 12px;border-radius:20px;background:#17132b;color:#fff;box-shadow:0 18px 40px -14px #17132bcc,inset 0 0 0 1px #ffffff14;font-weight:600;font-size:15px;line-height:1.2;transform:translateX(-50%);animation:fxDesfEntra .42s cubic-bezier(.2,1.25,.36,1);transition:transform .25s,opacity .25s}
@keyframes fxDesfEntra{from{transform:translate(-50%,70px) scale(.92);opacity:0}}
.fx-desf.sai{transform:translate(-50%,40px) scale(.96);opacity:0}
.fx-desf-n{position:relative;flex:none;width:36px;height:36px;display:grid;place-items:center}
.fx-desf-n>svg:not(.c){position:absolute;inset:0;transform:rotate(-90deg)}
.fx-desf-n circle{fill:none;stroke:#ffffff24;stroke-width:3}
.fx-desf-n .v{stroke:#ffb020;stroke-linecap:round;stroke-dasharray:100;animation:fxDesfAnel var(--seg) linear forwards}
@keyframes fxDesfAnel{to{stroke-dashoffset:100}}
.fx-desf .fx-desf-n b{font-size:15px;font-weight:700;color:#fff;font-variant-numeric:tabular-nums}
.fx-desf-n .c{width:36px;height:36px;padding:8px;border-radius:50%;background:#12b981;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;animation:fxDesfEntraC .3s cubic-bezier(.2,1.6,.4,1)}
@keyframes fxDesfEntraC{from{transform:scale(.3)}}
.fx-desf .fx-desf-t{flex:1;min-width:0;font-size:15px;font-weight:600;color:#fff}
body:has(.fx-desf) .ui-snackbar-layer{bottom:calc(166px + env(safe-area-inset-bottom))}
.fx-desf button{flex:none;display:flex;align-items:center;gap:6px;height:40px;padding:0 14px;border:0;border-radius:13px;background:#ffb020;color:#2a1a00;font-family:inherit;font-weight:700;font-size:14px;line-height:1;cursor:pointer;transition:transform .12s}
.fx-desf button:active{transform:scale(.95)}
.fx-desf button svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
@media (prefers-reduced-motion:reduce){.fx-desf,.fxs .fx-swipe *,.fxs .fx-swipe{animation-duration:.01s!important;transition-duration:.01s!important}.fx-desf-n .v{animation-duration:var(--seg)!important}}
.fxs #perfil-entregador-insta-display.is-empty{display:none}
.fxs.fx-sheet-wrap{position:fixed;inset:0;z-index:80}
.fxs.fx-sheet-wrap .sheet{max-width:430px;margin:0 auto}
.fxs.fx-sheet-wrap .dialog{left:50%;right:auto;width:min(390px,calc(100% - 40px));translate:-50% -50%}
.fxs.fx-sheet-wrap.fx-dialogo-wrap,#fx-menu-detalhe{z-index:99000}
/* Console no computador: as folhas abrem no centro da tela. No celular continuam subindo de baixo. */
@media (min-width:761px){body.admin-mode .fxs.fx-sheet-wrap .sheet{left:50%;right:auto;top:50%;bottom:auto;translate:-50% -50%;width:min(430px,calc(100% - 40px));margin:0;max-height:min(92%,760px);padding-bottom:24px;border-radius:28px;box-shadow:var(--shadow-lg);animation:fx-pop .3s cubic-bezier(.2,.9,.25,1.15)}
body.admin-mode .fxs.fx-sheet-wrap .sheet>.grab{display:none}body.admin-mode .fxs.fx-sheet-wrap .sheet>.sheet-h{border-radius:28px 28px 0 0}}
/* Seta das listas suspensas com folga da borda, igual em todo o app. Dentro de .inp a folga já é do campo. */
select:not(.buscar-select,.fx-mkt-sel select){-webkit-appearance:none!important;appearance:none!important;padding-right:40px!important;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23817a90' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-size:16px 16px!important;background-position:right 15px center!important}
.inp select:not(.fx-mkt-sel select){padding-right:24px!important;background-position:right 1px center!important}
#view-admin-dashboard .fx-lst-pag select{background-position:right 9px center!important}
/* Endereço: sugestões do Google e ajuste do pino (pedido do dono 22/12, "como Uber/99") */
.fx-busca-end{position:relative;margin-bottom:6px}
.fx-busca-ou{text-align:center;margin:2px 0 10px}
.fx-sug{position:absolute;left:0;right:0;top:74px;z-index:30;background:var(--surface);border-radius:14px;box-shadow:0 12px 32px rgba(20,16,40,.18);overflow:hidden}
.fx-sug button{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;padding:11px 14px;border:0;background:none;font:inherit;font-size:14px;color:var(--ink);cursor:pointer}
.fx-sug button+button{border-top:1px solid var(--line)}
.fx-sug button:hover{background:var(--surface-2)}
.fx-sug small{display:block;color:var(--muted);font-size:12px;margin-top:1px}
.fx-pino-link{display:inline-flex;align-items:center;gap:6px;border:0;background:none;padding:2px 0 12px;font:inherit;font-size:13.5px;font-weight:600;color:var(--brand);cursor:pointer}
.fx-pino-link.ok{color:var(--ok,#16a34a)}
#fx-pino{position:fixed;inset:0;z-index:99500;display:flex;flex-direction:column;background:var(--bg)}
#fx-pino .fx-pino-mapa{position:relative;flex:1;min-height:0}
#fx-pino .fx-pino-mapa>div:first-child{position:absolute;inset:0}
#fx-pino .fx-pino-alvo{position:absolute;left:50%;top:50%;transform:translate(-50%,-100%);pointer-events:none;color:var(--brand);filter:drop-shadow(0 4px 6px rgba(0,0,0,.3));z-index:2}
#fx-pino .fx-pino-sombra{position:absolute;left:50%;top:50%;width:10px;height:4px;margin:-2px 0 0 -5px;border-radius:50%;background:rgba(0,0,0,.35);z-index:1;pointer-events:none}
#fx-pino .fx-pino-topo{position:absolute;top:14px;left:14px;right:14px;z-index:3;display:flex;gap:10px;align-items:center;background:var(--surface);border-radius:16px;padding:12px 14px;box-shadow:0 8px 24px rgba(20,16,40,.16)}
#fx-pino .fx-pino-topo b{display:block;font-size:15px}
#fx-pino .fx-pino-topo span{font-size:12.5px;color:var(--muted)}
#fx-pino .fx-pino-pe{background:var(--surface);padding:16px 16px calc(16px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;margin-top:-18px;position:relative;z-index:3;box-shadow:0 -6px 24px rgba(20,16,40,.10)}
#fx-pino .fx-pino-end{font-size:14px;font-weight:600;margin-bottom:4px}
#fx-pino .fx-pino-dica{font-size:12.5px;color:var(--muted);margin-bottom:14px}
#fx-pino .fx-pino-bts{display:flex;gap:10px}
#fx-pino .fx-pino-bts .btn{flex:1}

.fxs.fx-buscando-wrap{position:fixed;inset:0;z-index:98000;background:rgb(12 9 20 / .45)}
.fxs .radio.on{border-color:var(--brand)}
/* ET-1 (teste do dono 22/12): placeholder do código de entrega estourava a tela por causa do espaçamento entre letras. */
#ent-sheet-code-input::placeholder,#ent-sheet-coleta-code-input::placeholder,.ent-sheet-code-box input::placeholder,#ent-sheet-devolucao-code-input::placeholder{letter-spacing:normal;font-size:15px;font-family:inherit;font-weight:500}
#ent-sheet-code-input,#ent-sheet-coleta-code-input,.ent-sheet-code-box input{min-width:0;max-width:100%;text-overflow:ellipsis}
/* LJ-1: carrossel de banners igual ao protótipo (desliza para os lados + bolinhas) também no início do lojista. */
.fxs .fx-car:has(.rastreio-pub-banners.hidden){display:none}
.fxs .fx-car .rastreio-pub-banners{display:flex!important;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;aspect-ratio:auto!important;max-height:none!important;height:auto!important;border-radius:0!important;background:none!important;box-shadow:none!important;scrollbar-width:none;margin:0 -18px!important;padding:2px 18px 6px!important;scroll-padding:0 18px;width:auto!important;max-width:none!important;overflow-y:hidden}
.fxs .fx-car .rastreio-pub-banners.hidden{display:none!important}
.fxs .fx-car .rastreio-pub-banners::-webkit-scrollbar{display:none}
.fxs .fx-car .rastreio-pub-banners::after{display:none}
.fxs .fx-car .rastreio-pub-banner-item{position:relative!important;inset:auto!important;flex:0 0 86%;opacity:1!important;visibility:visible!important;transform:none!important;pointer-events:auto!important;scroll-snap-align:start;border-radius:20px;overflow:hidden;aspect-ratio:2.5/1;display:block;box-shadow:var(--shadow)}
.fxs .fx-car .rastreio-pub-banners .rastreio-pub-banner-item:only-child{flex-basis:100%}
.fxs .fx-car .rastreio-pub-banner-item img{width:100%;height:100%;object-fit:cover;display:block}
.fxs .fx-car .rastreio-pub-banner-item::after{content:"PATROCINADO";position:absolute;top:10px;right:10px;padding:3px 8px;border-radius:7px;background:#000000a6;color:#fff;font-size:10px;font-weight:700;letter-spacing:.06em}
.fxs .fx-car .fx-dots{margin-top:6px}
.fxs .fx-car .fx-dots i{background:var(--surface-3)}
.fxs .fx-car .fx-dots i.on{background:var(--brand)}
/* LJ-8: Meus clientes. */
.fxs.fx-mc-wrap{position:fixed;inset:0;z-index:9000;background:var(--bg);overflow:auto}
.fxs.fx-mc-wrap .scr{min-height:100%}
.fxs .fx-mc-row{width:100%;background:none;border:0;text-align:left;color:inherit;cursor:pointer;font:inherit}
.fxs .fx-mc-end{display:flex;gap:12px;padding:14px;border:1px solid var(--line);border-radius:18px;background:var(--surface);margin-bottom:10px}
.fxs .fx-mc-end.principal{border-color:color-mix(in srgb,var(--ok) 45%,var(--line));box-shadow:0 0 0 3px color-mix(in srgb,var(--ok) 10%,transparent)}
.fxs .fx-mc-end-ic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--surface-2);color:var(--muted)}
.fxs .fx-mc-end.principal .fx-mc-end-ic{background:color-mix(in srgb,var(--ok) 14%,var(--surface));color:var(--ok-txt)}
.fxs .fx-mc-end-l{font-size:14px;margin-top:4px}
.fxs .fx-mc-end small{display:block;font-size:12.5px;color:var(--muted);margin-top:2px}
.fxs .fx-mc-add{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;height:48px;border:1.5px dashed var(--line);border-radius:16px;background:none;color:var(--brand);font:600 14.5px inherit;cursor:pointer}
/* LJ-9: dados da conta e endereço em grupos. */
.fxs .fx-perfil-topo{display:flex;align-items:center;gap:14px;padding:14px;margin-bottom:12px;border-radius:20px;background:linear-gradient(135deg,color-mix(in srgb,var(--brand) 12%,var(--surface)),var(--surface))}
.fxs .fx-perfil-topo b{display:block;font-size:17px}
.fxs .fx-perfil-topo small{display:block;font-size:12.5px;color:var(--muted);margin-top:2px}
.fxs .fx-grupo{border:1px solid var(--line);border-radius:18px;padding:14px 14px 4px;margin-bottom:12px;background:var(--surface)}
.fxs .fx-grupo-t{font-size:11.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);margin:0 2px 10px}
.fxs #edit-email{color:var(--muted)}
/* LJ-6: detalhe do pedido dentro da rota, enxuto. */
.fxs :is(#fx-btn-filtro-pedidos,#fx-btn-filtro-rotas){position:relative}
.fxs :is(#fx-btn-filtro-pedidos,#fx-btn-filtro-rotas).fx-filtro-on{background:var(--brand-soft);color:var(--brand)}
.fxs :is(#fx-btn-filtro-pedidos,#fx-btn-filtro-rotas).fx-filtro-on::after{content:'';position:absolute;top:7px;right:7px;width:8px;height:8px;border-radius:50%;background:var(--brand);box-shadow:0 0 0 2px var(--surface)}
.fxs .fx-fp-aviso{display:flex;align-items:center;gap:8px;margin:4px 0 12px;padding:9px 12px;border-radius:14px;background:var(--brand-soft);color:var(--brand);font-size:13px;font-weight:600}
.fxs .fx-fp-aviso span{flex:1}
.fxs .fx-fp-aviso button{border:0;background:none;color:var(--brand);font:inherit;text-decoration:underline;cursor:pointer}
.fxs .fx-rd-det{margin-top:8px;padding:0;display:flex;flex-direction:column;gap:9px}
.fxs .fx-rd-cab{display:flex;align-items:center;gap:10px;min-width:0;cursor:pointer}
.fxs .fx-rd-cab>div:first-child{flex:1;min-width:0}
.fxs .fx-rd-bts{display:flex;flex-direction:column;gap:8px;margin-top:2px}
.fxs .fx-rd-bt{flex:none;width:100%;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:38px;padding:0 10px;border:0;border-radius:12px;background:var(--brand-soft);color:var(--brand);font-family:inherit;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer;transition:transform .12s}
.fxs .fx-rd-bt:active{transform:scale(.97)}
.fxs .fx-rd-bt.wa{background:#e3f7eb;color:#128c4a}
[data-theme="dark"] .fxs .fx-rd-bt.wa{background:#12341f;color:#4ade80}
.fxs .fx-rd-ics{display:flex;gap:6px;flex:none}
.fxs .fx-rd-ic{width:34px;height:34px;border-radius:12px;border:0;display:grid;place-items:center;background:var(--brand-soft);color:var(--brand);cursor:pointer;transition:transform .12s}
.fxs .fx-rd-ic:active{transform:scale(.92)}
.fxs .fx-rd-ic.wa{background:#e3f7eb;color:#128c4a}
[data-theme="dark"] .fxs .fx-rd-ic.wa{background:#12341f;color:#4ade80}
.fxs .fx-rd-chev{display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:10px;color:var(--muted);transition:transform .18s}
.fxs .fx-rd-tag{flex:none;display:inline-flex;margin-right:-4px}
.fxs .fx-rd-pe{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:2px}
.fxs .fx-rd-i.aberto .fx-rd-chev{transform:rotate(180deg)}
.fxs .fx-rd-linha{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fxs .fx-rd-l{display:flex;gap:8px;align-items:center;font-size:13.5px;line-height:1.4;color:var(--ink-2)}
.fxs .fx-rd-l>span{flex:1;min-width:0}
.fxs .tl .fx-rd-l b{display:inline;color:var(--ink);font-weight:600;font-size:inherit}
.fxs .fx-rd-l>svg{flex:none;align-self:flex-start;margin-top:2px;color:var(--muted)}
.fxs .fx-dev{padding:16px;border-radius:20px;background:var(--surface);border:1px solid var(--line);box-shadow:0 10px 26px -18px #0004}
.fxs .fx-dev-txt{margin:12px 0 14px;font-size:13.5px;line-height:1.45;color:var(--ink-2)}
.fxs .fx-dev-ou{display:flex;align-items:center;gap:10px;margin:16px 0 12px;color:var(--muted);font-size:12.5px}
.fxs .fx-dev-ou::before,.fxs .fx-dev-ou::after{content:"";flex:1;height:1px;background:var(--line)}
.fxs .fx-dev-qr{display:block;width:168px;height:168px;margin:0 auto 12px;border-radius:12px}
.fxs .fx-dev-pix{display:flex;align-items:center;gap:8px;padding:8px 8px 8px 12px;border-radius:14px;background:var(--surface-2)}
.fxs .fx-dev-pix .mono{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:var(--ink-2)}
.fxs .fx-dev-esp{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:12px;font-size:13px;color:var(--ink-2)}
.fxs .fx-dev-dot{width:8px;height:8px;border-radius:50%;background:var(--warn,#f59e0b);animation:fxDevPulse 1.2s infinite}
@keyframes fxDevPulse{50%{opacity:.25}}
.fxs .fx-dev-teste{display:block;width:100%;margin-top:12px;padding:8px;border:1px dashed var(--line);border-radius:12px;background:none;font:inherit;font-size:12.5px;color:var(--muted);cursor:pointer}
.fxs .fx-dev-cod{display:block;margin-top:8px;font-size:28px;letter-spacing:6px;color:var(--brand)}
.fxs .tile-danger{background:var(--danger-soft);color:var(--danger)}
.fxs .fx-rd-det .kv{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line);font-size:13.5px}
.fxs .fx-rd-det .kv span{color:var(--muted)}
.fxs .fx-rd-det .kv b{text-align:right;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fxs .fx-rd-obs{display:flex;gap:8px;align-items:flex-start;margin-top:10px;padding:10px 12px;border-radius:12px;background:var(--surface);font-size:13px;color:var(--ink)}
.fxs .fx-rd-obs svg{flex:none;margin-top:2px;color:var(--muted)}
.fxs .fx-rd-ver{display:inline-flex;align-items:center;gap:4px;align-self:flex-start;padding:2px 0;border:0;background:none;color:var(--brand);font-family:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
/* EN-2: erros do cadastro e botão apagado enquanto falta algo. */
.fxs .fld.fx-erro .inp,.fxs .inp.fx-erro{border-color:var(--danger)!important;box-shadow:0 0 0 3px color-mix(in srgb,var(--danger) 14%,transparent)}
.fxs .fx-erro .check,.fxs .check.fx-erro{border-color:var(--danger)}
.fxs .fx-erro-msg{color:var(--danger);font-size:12.5px;font-weight:600;margin:-8px 4px 12px}
#fx-logo-box{background-size:cover;background-position:center}#fx-logo-box.fx-tem{border-style:solid;border-color:var(--line)}#fx-logo-box.fx-tem svg{display:none}
.fxs #fx-cad-foto.fx-erro .dashed{border-color:var(--danger);color:var(--danger)}
.fxs .btn.fx-btn-off{opacity:.5}
/* LJ-2: prévia do anexo do chat compacta, logo acima do campo de mensagem. */
.fxs .fx-chat-prev{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:var(--shadow)}
.fxs .fx-chat-prev img{width:56px;height:56px;object-fit:cover;border-radius:12px;flex:none}
.fxs .fx-chat-prev span{flex:1;min-width:0;font-size:13px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fxs .fx-chat-prev b{display:block;color:var(--ink);font-size:14px}
.fxs .radio.on::after{content:'';width:11px;height:11px;border-radius:99px;background:var(--brand)}
.fxs .opt.active{border-color:var(--brand);background:color-mix(in srgb,var(--brand) 5%,var(--surface));box-shadow:0 0 0 4px color-mix(in srgb,var(--brand) 12%,transparent)}
.fxs .opt.active .radio{border-color:var(--brand)}
.fxs .opt.active .radio::after{content:'';width:11px;height:11px;border-radius:99px;background:var(--brand)}
.fxs .opt+.opt,.fxs .opt+.hidden+.opt{margin-top:10px}
.fxs .pkg-size button.active{border-color:var(--brand);background:var(--brand-soft);color:var(--brand)}
.fxs .seg button.on,.fxs .seg button.active{background:var(--surface);color:var(--ink);box-shadow:var(--shadow)}
.fxs .row:has(#cobranca-entrega-sim.active) .fx-tg-cobranca{background:var(--ok)}
.fxs .row:has(#cobranca-entrega-sim.active) .fx-tg-cobranca i{left:23px}
.fxs #envio-progress-dots i.active,.fxs #envio-progress-dots i:has(~ i.active){background:linear-gradient(90deg,var(--brand-2),var(--brand))}
.fxs .veiculo-item.disabled{opacity:.45;pointer-events:none}
.fxs .veiculo-item.skeleton .veiculo-preco{color:transparent;background:var(--surface-2);border-radius:6px}
.fxs .chip.checkbox-pill:not(.active) .ic{opacity:0}
.fxs button.fx-swipe-c{display:block;width:100%;text-align:left;padding:0;background:var(--surface)}
.fxs .list .selector-swipe-row+.selector-swipe-row .row{border-top:1px solid var(--line)}
.fxs .selector-empty{padding:22px 8px;text-align:center;color:var(--muted);font-size:14px}
.fxs .inp input[readonly]{color:var(--muted)}
.fxs #envio-detalhes-conteudo:not(.hidden){display:flex!important}
#modal-envio-detalhes .fxs .envio-sheet-content{padding:0 20px 40px!important;margin:0!important;max-height:none!important}
.fxs .fx-swipe.rota-swipe-wrap{border-radius:var(--r);margin-top:12px}
.fxs button.fx-swipe-c.card{display:block;padding:16px;border:1px solid var(--line);border-radius:var(--r);box-shadow:none}
.fxs button.fx-pend{display:flex;width:100%;text-align:left;cursor:pointer;background:none}
.fxs .list .fx-pend+.fx-pend{border-top:1px solid var(--line)}
.fxs .fx-pend.selected .check{background:var(--brand);border-color:var(--brand);color:#fff}
.fxs .rota-main-empty,.fxs .rota-flow-empty{padding:22px 8px;text-align:center;color:var(--muted);font-size:14px}
.fxs .rota-pix-status{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 12px;border-radius:9px;font-size:12.5px;font-weight:600;background:var(--amber-soft);color:#a86a00}
.fxs .rota-pix-status-approved{background:var(--ok-soft);color:var(--ok-txt)}
.fxs .rota-pix-status-warning{background:var(--danger-soft);color:var(--danger)}
.fxs .rota-pix-status-loading{background:var(--brand-soft);color:var(--brand)}
.fxs #rota-saldo-pagamento-card[style*="display: block"]{display:flex!important}
.fxs #rota-flow-action-btn{background:linear-gradient(180deg,var(--bt1,var(--brand-2)),var(--bt2,var(--brand)))!important;color:#fff!important;box-shadow:0 10px 28px -10px var(--brand),inset 0 1px 0 #ffffff33!important;border:0!important;height:54px!important;border-radius:17px!important;font-size:16px!important}
.fxs #rota-pagamento-preview{display:block!important}
.fxs #envio-detalhe-conteudo:not(.hidden){display:flex!important}
.fxs .fx-linha-tempo{position:relative;display:flex;justify-content:space-between}
.fxs .fx-lt-i{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;position:relative;z-index:1}
.fxs .fx-lt-i small{font-size:11px;font-weight:600;color:var(--muted)}
.fxs .fx-lt-i.done .tl-d{background:var(--ok);color:#fff;box-shadow:none}
.fxs .fx-lt-i.now .tl-d{background:var(--brand);color:#fff;box-shadow:0 0 0 5px color-mix(in srgb,var(--brand) 22%,transparent)}
.fxs .fx-lt-i.done small,.fxs .fx-lt-i.now small{color:var(--ink)}
.fxs .fx-lt-linha{position:absolute;left:10%;right:10%;top:13px;height:2px;background:var(--line)}
.fxs .fx-lt-linha i{display:block;height:100%;width:0;background:var(--ok);transition:width .4s}
.fxs .fx-linha-tempo.cancelado{opacity:.45}
.fxs .fx-note-danger{background:var(--danger-soft)}
.fxs #envio-detalhe-link-mapa[style*="none"]{display:none!important}
.fxs #track-loja-map-wrap[style*="display: block"],.fxs #track-loja-map-wrap[style*="display: flex"]{display:block!important}
.fxs #track-loja-stale-banner[style*="display: block"],.fxs #track-loja-stale-banner[style*="display: flex"]{display:flex!important}
.fxs #track-driver-row{display:flex!important}
.fxs .fx-legacy{margin-top:12px}
.fxs #chat-thread-conteudo:not(.hidden){display:flex!important}
.fxs .fx-chat-item{display:flex;width:100%;text-align:left;cursor:pointer;background:none}
.fxs .list .fx-chat-item+.fx-chat-item{border-top:1px solid var(--line)}
.fxs .fx-chat-item.nao-lida b{font-weight:750}
.fxs .fx-unread{width:10px;height:10px;border-radius:99px;background:var(--brand)}
.fxs #chat-messages{display:flex;flex-direction:column;gap:8px;padding-top:4px}
.fxs .composer .inp{height:46px}
.fxs .fx-acc{cursor:pointer}
.fxs .fx-acc-seta{transition:transform .2s;color:var(--muted)}
.fxs .fx-acc.accordion-aberto .fx-acc-seta{transform:rotate(90deg)}
.fxs .fx-acc-body{padding:4px 0 16px}
.fxs .list .row+.hidden+.row,.fxs .list .fx-acc-body+.row{border-top:1px solid var(--line)}
.fxs .tg.on{background:var(--ok)}
.fxs #pag-divida-section[style*="display: block"],.fxs #pag-divida-section[style*="display: flex"]{display:flex!important}
.fxs #fx-add-saldo:not(.hidden){position:absolute;inset:0;z-index:70}
.fxs .hero .big#pag-saldo{font-variant-numeric:tabular-nums}
.fxs .fx-col{flex-direction:column;align-items:stretch}
/* Banner publicitário real do app: card baixo e arredondado, um por vez (gira sozinho) */
.fxs .rastreio-pub-banners{position:relative;display:block;width:100%;aspect-ratio:3/1;max-height:132px;border-radius:20px;overflow:hidden;background:var(--surface-2);box-shadow:var(--shadow)}
.fxs .rastreio-pub-banners.hidden{display:none!important}
.fxs .rastreio-pub-banner-item{position:absolute;inset:0;display:block;opacity:0;pointer-events:none;transition:opacity .5s}
.fxs .rastreio-pub-banner-item.is-active,.fxs .rastreio-pub-banner-item:only-child{opacity:1;pointer-events:auto}
.fxs .rastreio-pub-banner-item img{display:block;width:100%;height:100%;object-fit:cover}
.fxs .rastreio-pub-banners::after{content:'PATROCINADO';position:absolute;top:8px;right:8px;font-size:9.5px;font-weight:700;letter-spacing:.08em;padding:3px 7px;border-radius:6px;background:#0008;color:#fff;pointer-events:none}
.fxs .fx-folha:not(.hidden){position:absolute;inset:0;z-index:72}
.fxs .fx-valor-grande{display:flex;align-items:baseline;justify-content:center;gap:6px;padding:6px 0}
.fxs .fx-valor-grande span{font-size:22px;color:var(--muted);font-weight:700}
.fxs .fx-valor-grande input{width:200px;field-sizing:content;border:0;outline:0;background:none;text-align:left;font:inherit;font-size:46px;font-weight:750;letter-spacing:-.05em;color:var(--ink);padding:0}
.fxs #pag-extrato-list:not(.fx-tudo) .row:nth-child(n+6){display:none}
/* Cabeçalho no app real: sem a barra de status falsa do protótipo, o topo usa só a área segura do aparelho */
.fxs .scr > .ab:not(.ab-float){padding-top:calc(env(safe-area-inset-top,0px) + 12px)}
.fxs .scr > .ab.ab-float{padding-top:calc(env(safe-area-inset-top,0px) + 12px)}
.fxs .scr .body.pad-top{padding-top:calc(env(safe-area-inset-top,0px) + 16px)}
.fxs .float-pill[style*="top:64px"],.fxs .float-pill[style*="top:62px"]{top:calc(env(safe-area-inset-top,0px) + 16px)!important}
/* Cabeçalho antigo (logo + sino) não aparece nas telas já redesenhadas */
.view:has(.fxs) > .global-header{display:none!important}
/* Barra inferior: colunas iguais, + centralizado, sem contorno de foco */
body #main-nav:not([style*="none"]){display:grid!important;grid-auto-flow:column;grid-auto-columns:1fr;align-items:center;justify-items:center;padding:0 8px;overflow:visible}
body #main-nav > *{min-width:0}
body #main-nav .nav-item{width:100%;max-width:72px;margin:0;transform:none!important}
body #main-nav .nav-center-plus{justify-self:center;margin:0}
body #main-nav .nav-item,body #main-nav .nav-center-plus{-webkit-tap-highlight-color:transparent;outline:none!important;border:0!important;box-shadow:none}
body #main-nav .nav-center-plus{box-shadow:0 10px 24px -8px #6a3df0,inset 0 1px 0 #ffffff40!important}
body #main-nav .nav-item:focus,body #main-nav .nav-item:focus-visible,body #main-nav .nav-item:active{outline:none!important;background:none!important}
body #main-nav .nav-item.active svg,body #main-nav .nav-item.active svg *{fill:none!important;stroke:#ffb020!important}
.fxs #rotas-hero-card:not([style*="none"]) ~ #rotas-main-list .rota-main-empty{display:none}
body.usuario-entregador #main-nav .fx-nav-pedidos{display:none!important}
body:not(.usuario-entregador) #main-nav #nav-chat{display:none!important}
#main-nav:has(#nav-chat.active) #nav-active-indicator{opacity:0}
body:not(.usuario-entregador) #main-nav [data-nav-target="view-dash-loja"]{order:1}
body:not(.usuario-entregador) #main-nav .fx-nav-pedidos{order:2}
body:not(.usuario-entregador) #main-nav .nav-center-plus{order:3}
body:not(.usuario-entregador) #main-nav [data-nav-target="view-rotas"]{order:4}
body:not(.usuario-entregador) #main-nav [data-nav-target="view-perfil"]{order:5}
.fxs .fx-notif{display:flex;width:100%;text-align:left;cursor:pointer;background:none}
.fxs .list .fx-notif+.fx-notif{border-top:1px solid var(--line)}
.fxs .fx-notif.nao-lida b{font-weight:750}
.fxs .fx-notif .row-m small{white-space:normal}
.fxs .fx-avisos{display:flex;align-items:center;gap:12px;width:100%;margin-top:12px;padding:12px 14px;text-align:left;font:inherit;color:var(--ink);cursor:pointer}
.fxs .fx-avisos .tg{flex:none}
#fx-avisos-cliente{background:none;margin-bottom:12px}
.fxs .fx-rastrear-card{display:block;width:100%;text-align:left;cursor:pointer;margin-top:12px;background:var(--surface)}
.fxs #rota-detalhe-conteudo:not(.hidden){display:flex!important}
.fxs #rota-detalhe-status{display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:8px;font-size:12px;font-weight:700;letter-spacing:.02em;background:var(--brand-soft);color:var(--brand)}
.fxs #rota-detalhe-status.status-em-rota{background:var(--blue-soft);color:var(--blue)}
.fxs #rota-detalhe-status.status-finalizada{background:var(--ok-soft);color:var(--ok-txt)}
.fxs #rota-detalhe-status.status-cancelado{background:var(--danger-soft);color:var(--danger)}
.fxs #rota-detalhe-coleta-aviso[style*="display: flex"]{display:flex!important}
.fxs .rota-detalhe-dot{width:7px;height:7px;border-radius:9px;background:var(--surface-3);display:block}
.fxs .rota-detalhe-dot.active{width:18px;background:var(--brand)}
/* Barrinha das folhas fixa no topo enquanto o conteúdo rola (pedido do dono 2026-12-13). */
.fxs .sheet>.grab,.fxs .sheet-in>.grab{position:sticky;top:8px;z-index:30;box-shadow:0 0 0 600px var(--fx-grab-bg,var(--surface));clip-path:inset(-16px -600px -12px -600px)}
.fxs .fx-sheet-foot{position:sticky;bottom:0;z-index:30;margin:16px -20px 0;padding:12px 20px calc(16px + env(safe-area-inset-bottom,0px));background:var(--surface);border-top:1px solid var(--line)}
.fxs .sheet.fx-oferta{--fx-grab-bg:#17141f}
.fxs .sheet.fx-oferta>.grab{clip-path:inset(-16px -600px -2px -600px)}
/* Chat fora da barra de abas (protótipo: entra pelo atalho do Início, Rota ao vivo, Coleta e Entrega). */
#main-nav #nav-chat{display:none!important}
.fxs .qa .fx-chat-atalho,.fxs .ab-r .fx-chat-atalho{position:relative}
.fxs .qa .fx-pend-atalho{position:relative}
.fxs .fx-pend-n{position:absolute;top:-4px;right:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--danger);color:#fff;font:700 11px/18px inherit;font-style:normal;text-align:center}
.fxs .fx-chat-atalho.has-unread::after{content:'';position:absolute;top:-2px;right:-2px;width:11px;height:11px;border-radius:99px;background:var(--amber);border:2px solid var(--surface);box-shadow:0 0 0 3px color-mix(in srgb,var(--amber) 28%,transparent)}
.fxs .qa .fx-chat-atalho.has-unread::after{top:4px;right:4px}
.fxs .fx-sino,.gh-bell{position:relative!important}
.fxs .fx-sino .fx-sino-n,.gh-bell .fx-sino-n,i.fx-sino-n{position:absolute!important;display:block!important;top:3px;right:3px;left:auto;bottom:auto;width:auto!important;min-width:18px;height:18px!important;padding:0 5px!important;margin:0!important;border-radius:99px!important;background:var(--danger,#e5484d)!important;color:#fff!important;font:700 11px/18px var(--font,system-ui,sans-serif)!important;font-style:normal!important;letter-spacing:0;text-align:center;box-shadow:0 0 0 2px var(--surface,#fff);pointer-events:none;box-sizing:border-box;z-index:2}
.fxs .fx-sino .fx-sino-n.hidden,.gh-bell .fx-sino-n.hidden,i.fx-sino-n.hidden{display:none!important}
.gh-bell .fx-sino-n{top:-5px!important;right:-5px!important}
.gh-bell.has-unread .dot{display:none!important}
.fx-chat-cont{position:relative!important}
.fx-chat-cont>.fx-sino-n{top:-6px!important;right:-8px!important}
.fxs .qa .fx-chat-cont>.fx-sino-n{top:0!important;right:0!important}
.loja-sidebar-link.fx-chat-cont>.fx-sino-n{top:50%!important;right:12px!important;transform:translateY(-50%)}
.fxs .fx-chat-n{display:inline-block;min-width:20px;height:20px;padding:0 6px;border-radius:99px;background:var(--brand);color:#fff;font:700 11px/20px var(--font,system-ui);font-style:normal;text-align:center;margin-top:4px;box-sizing:border-box}
.fxs .fx-chat-n.hidden{display:none}
.fxs .fx-entrega-chat{position:absolute!important;z-index:22;top:calc(env(safe-area-inset-top,0px) + 12px);right:14px}
/* Cabeçalho do cliente: marca à esquerda, ações à direita (redesign 2026-12-13). */
.rastreio-pub-header-row{grid-template-columns:auto 1fr!important;margin:6px 0 18px!important}
/* ===== Console admin — visual do protótipo (redesign 2026-12-13) =====
   Só estilo: o HTML, os ids e as funções do console continuam os mesmos. */
#view-admin-dashboard{--a-bg:#f5f4fa;--a-surface:#fff;--a-surface-2:#f0eef7;--a-ink:#15121e;--a-muted:#6d6882;--a-line:#e7e4f0;--a-brand:#6a3df0;--a-brand-soft:#efe9ff;--a-shadow:0 1px 2px #15121e0a,0 8px 24px -12px #15121e1f;font-family:"Geist",ui-sans-serif,system-ui,sans-serif;background:var(--a-bg);color:var(--a-ink)}
#view-admin-dashboard.admin-dark{--a-bg:#0b0a10;--a-surface:#15131d;--a-surface-2:#1d1a28;--a-ink:#f3f1f9;--a-muted:#9893ad;--a-line:#2723338c;--a-brand:#8f6bff;--a-brand-soft:#8f6bff26;--a-shadow:0 8px 24px -12px #0008}
#view-admin-dashboard .admin-layout{background:var(--a-bg)}
#view-admin-dashboard .admin-main{background:var(--a-bg)}
/* menu lateral escuro */
#view-admin-dashboard .admin-sidebar{background:#110f18;color:#d8d4e6;border-right:0;padding:18px 14px;gap:8px}
#view-admin-dashboard .admin-sidebar-logo{display:flex;align-items:center;gap:10px;padding:4px 8px 14px;color:#8d88a3}
#view-admin-dashboard .admin-sidebar-logo>.admin-nav-copy{font-size:11px;color:#8d88a3;border:1px solid #ffffff1a;padding:2px 7px;border-radius:6px;font-weight:600}
#view-admin-dashboard .admin-logo-badge{background:transparent!important;box-shadow:none!important}
#view-admin-dashboard .admin-nav-list{gap:2px}
#view-admin-dashboard .admin-nav-btn{display:flex;align-items:center;gap:11px;min-height:40px;padding:0 12px;border-radius:11px;font-size:14px;font-weight:500;color:#a7a2bb;background:transparent;box-shadow:none}
#view-admin-dashboard .admin-nav-btn:hover{background:#ffffff0d;color:#fff}
#view-admin-dashboard .admin-nav-btn.active{background:linear-gradient(90deg,#6a3df0,#6a3df0cc);color:#fff;box-shadow:0 8px 20px -10px #6a3df0}
#view-admin-dashboard .admin-nav-btn svg{opacity:.9}
#view-admin-dashboard .admin-nav-submenu{border-left:1px solid #ffffff14;margin:2px 0 6px 22px;padding-left:10px}
#view-admin-dashboard .admin-nav-subitem{color:#8d88a3;font-weight:500;font-size:13px;border-radius:9px}
#view-admin-dashboard .admin-nav-subitem:hover{background:#ffffff0d;color:#fff}
#view-admin-dashboard .admin-nav-subitem.active{background:#ffffff14;color:#fff}
#view-admin-dashboard .admin-sidebar-footer{background:#ffffff08;border-radius:14px;padding:10px 12px;border:0;color:#8d88a3;gap:8px}
#view-admin-dashboard .admin-sidebar-footer small{color:#8d88a3}
#view-admin-dashboard .admin-sidebar-footer .admin-chip{background:transparent;border-color:#ffffff1f;color:#ff8f92}
/* topo */
#view-admin-dashboard .admin-topbar{background:color-mix(in srgb,var(--a-bg) 88%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--a-line);padding:14px 32px}
#view-admin-dashboard .admin-topbar-greeting strong{color:var(--a-ink);font-weight:700}
#view-admin-dashboard .admin-topbar-greeting span{color:var(--a-muted)}
#view-admin-dashboard .admin-topbar-search input{background:var(--a-surface);border:1px solid var(--a-line);border-radius:12px;height:40px;color:var(--a-ink);box-shadow:none}
#view-admin-dashboard .admin-icon-btn{background:var(--a-surface);border:1px solid var(--a-line);border-radius:12px;color:var(--a-ink)}
#view-admin-dashboard .admin-avatar{background:linear-gradient(135deg,#8f6bff,#6a3df0);color:#fff;border-radius:12px}
/* conteúdo */
#view-admin-dashboard .admin-content-wrap{padding:24px 32px 60px}
/* Casco igual ao protótipo adm(): menu .adm-side e ações flutuantes no topo (2026-12-14) */
#view-admin-dashboard .admin-layout{grid-template-columns:248px 1fr}
#view-admin-dashboard .adm-side{display:flex;flex-direction:column;gap:8px;padding:18px 14px;background:#110f18;color:#d8d4e6;font-family:inherit}
#view-admin-dashboard .adm-side .adm-brand{display:flex;align-items:center;gap:10px;padding:4px 8px 12px}
#view-admin-dashboard .adm-side .adm-brand b{font-size:20px;font-weight:800;letter-spacing:-.04em;color:#fff}
#view-admin-dashboard .adm-side .adm-brand span{font-size:11px;color:#8d88a3;border:1px solid #ffffff1a;padding:2px 7px;border-radius:6px}
#view-admin-dashboard .adm-side .adm-search{display:flex;align-items:center;gap:8px;height:38px;padding:0 10px;border-radius:11px;background:#ffffff0a;color:#8d88a3;font-size:13px;margin-bottom:8px;cursor:text}
#view-admin-dashboard .adm-side .adm-search input{flex:1;min-width:0;height:100%!important;background:transparent!important;border:0!important;border-radius:0!important;outline:0;color:#fff!important;font:inherit;font-size:13px;padding:0!important;box-shadow:none!important}
#view-admin-dashboard .adm-side .adm-search input::placeholder{color:#8d88a3}
#view-admin-dashboard .adm-side .adm-search kbd{margin-left:auto;font-family:var(--mono,ui-monospace,monospace);font-size:11px;color:#8d88a3;border:1px solid #ffffff1f;border-bottom-width:2px;padding:1px 6px;border-radius:6px;white-space:nowrap}
#view-admin-dashboard .adm-side .adm-nav{display:flex;flex-direction:column;gap:2px;flex:1;overflow:auto;scrollbar-width:none}
#view-admin-dashboard .adm-side .admin-nav-btn{display:flex;align-items:center;gap:11px;height:40px;min-height:40px;padding:0 12px;border-radius:11px;font-size:14px;font-weight:500;color:#a7a2bb;text-align:left;background:transparent;border:0;width:100%;cursor:pointer;transition:.15s}
#view-admin-dashboard .adm-side .admin-nav-btn:hover{background:#ffffff08;color:#fff}
#view-admin-dashboard .adm-side .admin-nav-btn.active{background:linear-gradient(90deg,#6a3df0,#6a3df0cc);color:#fff;box-shadow:0 8px 20px -10px #6a3df0}
#view-admin-dashboard .adm-side .admin-nav-btn em{margin-left:auto;font-style:normal;font-size:11px;font-weight:700;background:#ffb020;color:#2a1d00;min-width:20px;height:20px;border-radius:7px;display:grid;place-items:center;padding:0 5px}
#view-admin-dashboard .adm-side .admin-nav-btn em[hidden]{display:none}
#view-admin-dashboard .adm-side .admin-nav-submenu{display:none;flex-direction:column;gap:2px;margin:2px 0 4px 22px;padding-left:12px;border-left:1px solid #ffffff14}
#view-admin-dashboard .adm-side .admin-nav-submenu.open{display:flex}
#view-admin-dashboard .adm-side .admin-nav-subitem{height:32px;padding:0 10px;border-radius:9px;font-size:13px;color:#8d88a3;background:transparent;border:0;text-align:left;cursor:pointer}
#view-admin-dashboard .adm-side .admin-nav-subitem:hover{color:#fff;background:#ffffff08}
#view-admin-dashboard .adm-side .admin-nav-subitem.active{color:#fff;background:#ffffff10;font-weight:600}
#view-admin-dashboard .adm-side .adm-me{display:flex;align-items:center;gap:10px;padding:10px;border-radius:14px;background:#ffffff08}
#view-admin-dashboard .adm-side .adm-me-av{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;flex:none;background:linear-gradient(135deg,#8f6bff,#6a3df0);color:#fff;font-weight:700;font-size:13px}
#view-admin-dashboard .adm-side .adm-me div{flex:1;min-width:0}
#view-admin-dashboard .adm-side .adm-me b{font-size:13.5px;color:#fff;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#view-admin-dashboard .adm-side .adm-me small{font-size:12px;color:#8d88a3}
#view-admin-dashboard .adm-side .adm-me button{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;color:#8d88a3;background:transparent;border:0;cursor:pointer}
#view-admin-dashboard .adm-side .adm-me button:hover{color:#ff8f92;background:#ffffff0a}
#view-admin-dashboard .admin-main{position:relative}
/* Casco do console colado nas bordas, medidas do protótipo (.adm / .adm-top / .adm-body) */
body.admin-mode #view-admin-dashboard.active{position:fixed;inset:0;margin:0;z-index:50;overflow:auto;border-radius:0}
#view-admin-dashboard .admin-layout{min-height:100vh;margin:0;border-radius:0}
@media (min-width:981px){#view-admin-dashboard .admin-sidebar{position:sticky;top:0;height:100vh;margin:0;border-radius:0}}
#view-admin-dashboard .fx-adm-fundo,#view-admin-dashboard .fx-adm-fecha{display:none}
@media (max-width:980px){#view-admin-dashboard .admin-sidebar:not(.mobile-open){visibility:hidden;transition:transform .25s ease,visibility 0s .25s}
#view-admin-dashboard .admin-sidebar.mobile-open+.fx-adm-fundo{display:block;position:fixed;inset:0;z-index:99;background:rgb(12 9 20 / .5)}
#view-admin-dashboard .adm-side .adm-brand .fx-adm-fecha{display:grid;place-items:center;width:40px;height:40px;margin:-6px -6px -6px auto;padding:0;border:0;border-radius:12px;background:#ffffff0f;color:#d8d4e6;cursor:pointer}}
#view-admin-dashboard .admin-main{padding:0!important}
#view-admin-dashboard .admin-content-wrap{padding:24px 32px 32px!important;max-width:none}
#view-admin-dashboard .fx-adm-fin-grid{grid-template-columns:1.4fr 1fr;align-items:stretch}
#view-admin-dashboard .fx-adm-fin-grid>.card,#view-admin-dashboard #fx-adm-fin .adm-kpis>.kpi{margin:0!important}
@media (max-width:1000px){#view-admin-dashboard .fx-adm-fin-grid{grid-template-columns:1fr}#view-admin-dashboard #fx-adm-fin .adm-kpis{grid-template-columns:1fr 1fr!important}}
/* Publicidade (adm-publicidade / adm-novo-banner) */
#view-admin-dashboard .fx-pub-grade{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:start}
#view-admin-dashboard .fx-pub-grade.pe{grid-template-columns:repeat(4,minmax(0,1fr))}
#view-admin-dashboard .fx-pub-grade>.card{margin:0!important}
#view-admin-dashboard .fx-pub-c{padding:12px}
#view-admin-dashboard .fx-pub-img{border-radius:18px;overflow:hidden;background:var(--surface-2);aspect-ratio:8/3}
#view-admin-dashboard .fx-pub-img.pe{aspect-ratio:auto;height:270px}
#view-admin-dashboard .fx-pub-img img{width:100%;height:100%;object-fit:cover;display:block}
#view-admin-dashboard .fx-pub-img.pe img{object-fit:contain}
#view-admin-dashboard .fx-pub-c.off .fx-pub-img img{opacity:.55;filter:saturate(.6)}
#view-admin-dashboard .fx-pub-acoes{margin-top:10px;padding-top:10px;border-top:1px solid var(--line)}
#view-admin-dashboard .fx-pub-acoes .btn{height:32px;width:auto;padding:0 12px;font-size:13px}
#view-admin-dashboard .fx-pub-acoes .ab-btn{width:32px;height:32px;border-radius:10px;color:var(--ink)}
#view-admin-dashboard .fx-pub-acoes .fx-pub-x{color:var(--danger)}
#view-admin-dashboard .fx-pub-quem{gap:10px}
#view-admin-dashboard .fx-pub-quem .grow{min-width:0}
#view-admin-dashboard .fx-pub-quem b,#view-admin-dashboard .fx-pub-quem small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#view-admin-dashboard .fx-pub-quem b{font-size:13.5px;color:var(--ink)}
#view-admin-dashboard .fx-pub-quem small{font-size:12px;color:var(--muted)}
#view-admin-dashboard .fx-adm-gaveta-wrap .fx-pub-dialog{position:fixed;z-index:3001;width:760px;max-width:calc(100vw - 24px);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box}
#view-admin-dashboard .fx-pub-dlg-corpo{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:24px;margin-top:20px}
#view-admin-dashboard .fx-pub-dialog h2{margin:0;color:var(--ink)}
#view-admin-dashboard .fx-pub-chips{gap:8px;margin-bottom:16px;flex-wrap:wrap}
#view-admin-dashboard .fx-pub-chips .chip{cursor:pointer}
#view-admin-dashboard .fx-pub-cor{width:30px;height:30px;border-radius:10px;border:0;padding:0;background:var(--c);cursor:pointer}
#view-admin-dashboard .fx-pub-cor[aria-pressed=true]{box-shadow:0 0 0 3px var(--surface),0 0 0 5px var(--c)}
#view-admin-dashboard .fx-pub-arte{position:relative;display:flex;align-items:center;gap:10px;height:54px;padding:0 16px;border-radius:16px;border:1.5px dashed var(--line);background:var(--surface-2);color:var(--ink);font-size:14px;font-weight:550;cursor:pointer;overflow:hidden}
#view-admin-dashboard .fx-pub-arte:focus-within{border-color:var(--brand)}
#view-admin-dashboard .fx-pub-arte span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#view-admin-dashboard .fx-pub-arte input{position:absolute;inset:0;opacity:0;cursor:pointer}
#view-admin-dashboard .fx-pub-previa{margin-top:8px;border-radius:24px;background:var(--bg);padding:14px;border:1px solid var(--line)}
#view-admin-dashboard .fx-pub-prev-pe{border-radius:18px;overflow:hidden;background:var(--surface-2);display:grid;place-items:center}
#view-admin-dashboard .fx-pub-prev-pe img{width:100%;height:100%;object-fit:cover;display:block;min-height:0}
#view-admin-dashboard .fx-pub-status{margin:14px 0 0;min-height:18px;font-size:13px;color:var(--danger)}
#view-admin-dashboard .fx-pub-rodape{justify-content:flex-end;gap:10px;margin-top:10px}
#view-admin-dashboard .fx-pub-rodape .btn{width:auto;padding:0 22px}
#view-admin-dashboard .fx-pub-rodape .btn[disabled]{opacity:.5;pointer-events:none}
#view-admin-dashboard .fx-pub-dialog .fx-pub-lojista-lista{min-width:0}
#view-admin-dashboard .fx-pub-dialog .inp input{border:0!important;background:none!important;box-shadow:none!important;padding:0!important;height:auto!important}
@media (max-width:1180px){#view-admin-dashboard .fx-pub-grade,#view-admin-dashboard .fx-pub-grade.pe{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:700px){#view-admin-dashboard .fx-pub-grade,#view-admin-dashboard .fx-pub-grade.pe,#view-admin-dashboard .fx-pub-dlg-corpo{grid-template-columns:minmax(0,1fr)}#view-admin-dashboard .fx-adm-gaveta-wrap .fx-pub-dialog{padding:18px}#view-admin-dashboard .fx-pub-rodape .btn{flex:1;padding:0 8px}}
@media (max-width:900px){#view-admin-dashboard .admin-main,#view-admin-dashboard .admin-content-wrap,#view-admin-dashboard .admin-tab{min-width:0;max-width:100vw;box-sizing:border-box}#view-admin-dashboard .fx-adm-visao-head{padding-top:44px!important}#view-admin-dashboard #fx-pub-abas{overflow-x:auto;overflow-y:hidden}#view-admin-dashboard #fx-pub-abas button{flex:none;padding:10px 10px}}
/* Anúncios por situação + Métricas (adm-anuncios) */
#view-admin-dashboard #fx-pub-abas button{white-space:nowrap}
#view-admin-dashboard .fx-pub-vazio{margin:0!important;padding:40px 18px!important}
#view-admin-dashboard .fx-pub-grupo{margin:20px 0 10px;font-size:14px;font-weight:700;color:var(--ink)}
#view-admin-dashboard .fx-pub-grupo:first-child{margin-top:0}
#view-admin-dashboard .fx-pub-tipo{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}
#view-admin-dashboard .fx-pub-tipo button{padding:10px 14px;border-radius:14px;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);text-align:left;cursor:pointer}
#view-admin-dashboard .fx-pub-tipo button[aria-pressed=true]{border-color:var(--brand);background:var(--brand-soft)}
#view-admin-dashboard .fx-pub-tipo b{display:block;font-size:14px}
#view-admin-dashboard .fx-pub-tipo small{display:block;font-size:12px;color:var(--muted)}
#view-admin-dashboard .fx-pub-dialog .fx-pub-dlg-corpo{margin-top:14px}
#view-admin-dashboard .fx-adm-gaveta-wrap .fx-pub-dialog{padding:22px 26px}
#view-admin-dashboard .fx-pub-dialog .inp,#view-admin-dashboard .fx-pub-dialog .fx-pub-arte{height:46px;border-radius:14px}
#view-admin-dashboard .fx-pub-dialog .fld{margin-bottom:11px}
#view-admin-dashboard .fx-pub-dialog .fx-pub-chips{margin-bottom:11px}
#view-admin-dashboard .fx-pub-dialog .fx-pub-status{margin-top:6px}
#view-admin-dashboard .fx-pub-dialog .fx-pub-rodape{margin-top:6px}
#view-admin-dashboard .fx-met .kpi,#view-admin-dashboard .fx-met .card{margin:0!important;min-width:0}
#view-admin-dashboard .fx-met-graficos{grid-template-columns:2fr 1fr 1fr}
#view-admin-dashboard .fx-met-formatos{width:100%;display:flex;flex-direction:column;gap:8px;font-size:13.5px;color:var(--ink)}
#view-admin-dashboard .fx-met-semdado{height:224px;border-radius:12px;display:grid;place-items:center;text-align:center;font-size:13.5px;color:var(--muted);background:repeating-linear-gradient(to bottom,transparent 0 55px,var(--line) 55px 56px)}
#view-admin-dashboard .fx-met-semdado span{background:var(--surface);padding:6px 12px}
#view-admin-dashboard .fx-met .fx-met-tab{margin-top:14px!important;padding:6px 8px}
#view-admin-dashboard .fx-met-tab .card-h{padding:12px 12px 0;flex-wrap:wrap}
#view-admin-dashboard .fx-met-rola{overflow-x:auto}
#view-admin-dashboard .fx-met-rola .tbl{width:100%;border-collapse:collapse;font-size:13.5px}
#view-admin-dashboard .fx-met-rola .r{text-align:right}
#view-admin-dashboard .fx-met-rola th,#view-admin-dashboard .fx-met-rola td{white-space:nowrap}
#view-admin-dashboard .fx-met-mini{width:54px;height:36px;border-radius:9px;object-fit:cover;background:var(--surface-2);flex:none}
@media (max-width:1180px){#view-admin-dashboard .fx-met-graficos{grid-template-columns:1fr 1fr}#view-admin-dashboard .fx-met-graficos>.card:first-child{grid-column:1/-1}}
@media (max-width:700px){#view-admin-dashboard .fx-met-graficos{grid-template-columns:minmax(0,1fr)}#view-admin-dashboard #fx-met-painel .adm-kpis{grid-template-columns:1fr 1fr!important}#view-admin-dashboard #fx-met-publico,#view-admin-dashboard #fx-pub-tipos{max-width:100%;overflow-x:auto}#view-admin-dashboard .fx-adm-visao-acoes{flex-wrap:wrap}}
/* Moedas e brindes (adm-recompensas) e quiz no Novo anúncio */
#view-admin-dashboard .fx-moe-grade{grid-template-columns:1.25fr 1fr;align-items:start}
#view-admin-dashboard .fx-moe-filtro{margin:0;border:0}
#view-admin-dashboard .fx-moe-filtro button{padding:6px 10px}
#view-admin-dashboard .fx-moe-tg{border:0;background:none;padding:0;cursor:pointer;display:inline-flex}
#view-admin-dashboard .fx-moe-tg .tg{pointer-events:none}
#view-admin-dashboard .fx-moe-x{width:32px;height:32px;border-radius:10px;color:var(--danger)}
#view-admin-dashboard .fx-adm-gaveta-wrap .fx-moe-dialog{width:500px}
#view-admin-dashboard .fx-quiz{border:1.5px solid var(--line);border-radius:16px;padding:12px 14px;color:var(--ink)}
#view-admin-dashboard .fx-quiz>.flex b{display:block;font-size:14px}
#view-admin-dashboard .fx-quiz>.flex small{display:block;font-size:12px;color:var(--muted)}
:is(#view-admin-dashboard,#fx-ads-loja) .fx-quiz-p{margin:12px 0;padding-top:12px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:8px}
:is(#view-admin-dashboard,#fx-ads-loja) .fx-quiz-o{display:flex;align-items:center;gap:10px}
:is(#view-admin-dashboard,#fx-ads-loja) .fx-quiz-o .inp{flex:1;height:40px!important}
:is(#view-admin-dashboard,#fx-ads-loja) .fx-quiz-o input[type=radio]{width:20px;height:20px;flex:none;accent-color:var(--ok);margin:0;cursor:pointer}
:is(#view-admin-dashboard,#fx-ads-loja) .fx-quiz-del{width:28px;height:28px;border-radius:9px;color:var(--danger)}
:is(#view-admin-dashboard,#fx-ads-loja) .fx-quiz-del[hidden]{display:none}
@media (max-width:1180px){#view-admin-dashboard .fx-moe-grade{grid-template-columns:minmax(0,1fr)}}
@media (max-width:700px){#view-admin-dashboard #fx-moe .adm-kpis{grid-template-columns:1fr 1fr!important}#view-admin-dashboard #fx-moe .card-h{flex-wrap:wrap}#view-admin-dashboard .fx-moe-filtro{max-width:100%;overflow-x:auto}}
/* Cliente · anúncio em tela cheia com quiz (cli-anuncio) */
#fx-cli-an{position:fixed;inset:0;z-index:100000;background:#0c0914;display:grid;place-items:center}
#fx-cli-an .fx-an-tela{position:relative;width:100%;height:100%;max-width:480px;overflow:hidden;background:#15121e;color:#fff}
#fx-cli-an .fx-an-img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
#fx-cli-an .fx-an-som{position:absolute;inset:0;background:linear-gradient(#0009,transparent 20%,transparent 48%,#000d);pointer-events:none}
#fx-cli-an .fx-an-topo{position:absolute;z-index:5;top:max(16px,env(safe-area-inset-top));left:14px;right:14px;display:flex;align-items:center;gap:10px}
#fx-cli-an .fx-an-topo b{display:block;font-size:14.5px}
#fx-cli-an .fx-an-topo small{font-size:12px;opacity:.8}
#fx-cli-an .fx-an-av{width:36px;height:36px;border-radius:11px;object-fit:cover}
#fx-cli-an .fx-an-x{width:44px;height:44px;border-radius:14px;border:0;background:#ffffff1f;color:#fff;display:grid;place-items:center;cursor:pointer}
#fx-cli-an .fx-an-lado{position:absolute;z-index:5;right:12px;top:42%;display:flex;flex-direction:column;gap:14px}
#fx-cli-an .fx-an-lado button{border:0;background:none;color:#fff;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11.5px;font-weight:600;cursor:pointer}
#fx-cli-an .fx-an-lado span{width:46px;height:46px;border-radius:99px;display:grid;place-items:center;background:#0006}
#fx-cli-an .fx-an-pe{position:absolute;z-index:5;left:16px;right:16px;bottom:max(20px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px}
#fx-cli-an .fx-an-pe h2{margin:0;font-size:24px;letter-spacing:-.03em;line-height:1.15;color:#fff;max-width:80%}
#fx-cli-an .btn-white{background:#fff;color:#15121e}
#fx-cli-an .fx-an-scrim{position:absolute;inset:0;z-index:10;background:#0c091480}
#fx-cli-an .fx-an-sheet{position:absolute;z-index:11;left:0;right:0;bottom:0;max-height:88%;overflow:auto;background:var(--surface);color:var(--ink);border-radius:28px 28px 0 0;padding:22px 18px max(18px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px}
#fx-cli-an .fx-an-sheet h2{margin:0;color:var(--ink)}
#fx-cli-an .fx-an-aviso{padding:12px 14px;border-radius:14px;background:var(--amber-soft);color:#8a5300;font-size:14px;font-weight:600}
#fx-cli-an .fx-an-perg{border:0;padding:0;margin:0;display:flex;flex-direction:column;gap:8px;min-width:0}
#fx-cli-an .fx-an-perg legend{font-size:16px;font-weight:650;padding:0 0 10px;color:var(--ink)}
#fx-cli-an .fx-an-op{display:flex;align-items:center;gap:12px;min-height:52px;padding:10px 14px;border-radius:16px;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);font-size:15px;text-align:left;cursor:pointer}
#fx-cli-an .fx-an-op i{width:20px;height:20px;border-radius:50%;border:2px solid var(--muted);flex:none}
#fx-cli-an .fx-an-op[aria-pressed=true]{border-color:var(--brand);background:var(--brand-soft)}
#fx-cli-an .fx-an-op[aria-pressed=true] i{border:6px solid var(--brand)}
#fx-cli-an .btn[disabled]{opacity:.5;pointer-events:none}
#fx-cli-an .toast-coin{top:84px;z-index:12}
/* Menu maior que a tela: rola com a roda do mouse, sem barra (pedido do dono); Configurações sempre à vista */
#view-admin-dashboard .adm-side .adm-nav{min-height:0;scrollbar-width:none}
#view-admin-dashboard .adm-side .adm-nav>*{flex:none}
#view-admin-dashboard .adm-side .adm-nav-fim{position:sticky;bottom:0;z-index:1;background:#110f18}
@media (max-height:800px){#view-admin-dashboard .adm-side .admin-nav-btn{height:34px;min-height:34px}#view-admin-dashboard .adm-side .admin-nav-subitem{height:28px}}
/* Código do autenticador: um campo só, por cima das 6 casas do protótipo */
.fxs .fx-otp-um{position:relative;justify-content:flex-start;width:max-content;max-width:100%}
.fxs .fx-otp-um span{color:var(--ink)}
.fxs .fx-otp-um input{position:absolute!important;inset:0;width:100%!important;height:100%!important;opacity:0;cursor:text;border:0;font-size:16px}
.fxs .fx-seg-aviso{color:var(--danger);min-height:18px;margin:12px 0 8px;font-weight:600}
@media (max-width:420px){.fxs .otp.fx-otp-um{gap:7px;width:100%}.fxs .otp.fx-otp-um span{flex:1;width:auto;min-width:0;height:56px}}
#view-admin-dashboard .fx-seg-grade{display:grid;grid-template-columns:1fr 1fr;gap:14px 40px}
#view-admin-dashboard .fx-seg-dialog{width:min(440px,calc(100vw - 32px))!important;max-width:none;max-height:calc(100vh - 32px);overflow:auto}
#view-admin-dashboard .fx-seg-dialog .fx-otp-um{margin-left:auto;margin-right:auto}
#view-admin-dashboard .fx-seg-dialog .btn-primary{width:100%}
#view-admin-dashboard .fx-seg-passos{margin:12px 0;padding-left:20px;list-style:decimal;font-size:14px;line-height:1.5;color:var(--ink)}
#view-admin-dashboard .fx-seg-qr{width:170px;margin:0 auto 10px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:6px}
#view-admin-dashboard .fx-seg-qr svg{display:block;width:100%;height:auto}
#view-admin-dashboard .fx-seg-chave{color:var(--ink);user-select:all;overflow-wrap:anywhere}
@media (max-width:900px){#view-admin-dashboard .fx-seg-grade{grid-template-columns:minmax(0,1fr)}}
/* Chamados (adm-chamados) e Configurações (adm-config) */
#view-admin-dashboard.admin-dark .fxs{--brand-soft:#8f6bff33}
#view-admin-dashboard.admin-dark .fxs .bd-brand{color:#c3b0ff}
#view-admin-dashboard .fx-adm-ch{display:grid;grid-template-columns:340px minmax(0,1fr) 300px;gap:14px;height:calc(100vh - 126px);min-height:480px}
#view-admin-dashboard .fx-adm-ch>.card,#view-admin-dashboard .fx-adm-cfg>.card{margin:0!important;min-width:0}
#view-admin-dashboard .fx-adm-ch-lista{padding:8px;overflow:auto}
#view-admin-dashboard .fx-adm-ch-i{display:block;width:100%;padding:12px;border:0;border-radius:14px;background:transparent;color:var(--ink);text-align:left;cursor:pointer}
#view-admin-dashboard .fx-adm-ch-i:hover{background:var(--surface-2)}
#view-admin-dashboard .fx-adm-ch-i.on{background:var(--brand-soft);box-shadow:inset 0 0 0 1.5px var(--brand)}
#view-admin-dashboard .fx-adm-ch-i .t{display:block;font-size:14px;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#view-admin-dashboard .fx-adm-ch-conv{display:flex;flex-direction:column;padding:0;overflow:hidden}
#view-admin-dashboard .fx-adm-ch-topo{padding:16px 18px;border-bottom:1px solid var(--line);gap:12px}
#view-admin-dashboard .fx-adm-ch-topo .grow{min-width:0}
#view-admin-dashboard .fx-adm-ch-topo b{display:block;font-size:15px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#view-admin-dashboard .fx-adm-ch-topo .btn{flex:none;width:auto}
#view-admin-dashboard .fx-adm-ch .msgs{flex:1;min-height:0;overflow:auto;padding:18px;display:flex;flex-direction:column;gap:8px}
#view-admin-dashboard .fx-adm-ch .msg{white-space:pre-line;overflow-wrap:anywhere;color:var(--ink);text-decoration:none}
#view-admin-dashboard .fx-adm-ch .msg.me{color:#fff}
#view-admin-dashboard .fx-adm-ch-foto{padding:6px!important}
#view-admin-dashboard .fx-adm-ch-foto img{display:block;width:200px;height:120px;object-fit:cover;border-radius:14px}
#view-admin-dashboard .fx-adm-ch-arq{display:flex;align-items:center;gap:8px;font-weight:600}
#view-admin-dashboard .fx-adm-ch .composer{padding:12px 14px;border-radius:0 0 18px 18px;margin:0}
#view-admin-dashboard .fx-adm-ch .composer .inp input{border:0!important;background:none!important;box-shadow:none!important;padding:0!important;height:auto!important;font-size:15px;color:var(--ink)}
#view-admin-dashboard .fx-adm-ch .composer .ab-btn{width:44px;height:44px;border-radius:14px;background:var(--brand);color:#fff;border:0}
#view-admin-dashboard .fx-adm-ch-fim{padding:14px 18px;border-top:1px solid var(--line);text-align:center}
#view-admin-dashboard .fx-adm-ch-ctx{overflow:auto}
#view-admin-dashboard .fx-adm-ch-ctx h3{margin:0 0 12px;font-size:14px;font-weight:700;color:var(--ink)}
#view-admin-dashboard .fx-adm-ch-acoes{display:flex;flex-direction:column;gap:8px}
#view-admin-dashboard .fx-adm-ch-acoes .btn{width:100%;text-decoration:none}
#view-admin-dashboard .fx-adm-ch-acoes .btn[disabled]{opacity:.5;pointer-events:none}
#view-admin-dashboard .fx-adm-cfg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
#view-admin-dashboard .fx-adm-cfg .fx-adm-cfg-rec{grid-column:1/-1}
#view-admin-dashboard .fx-adm-cfg-lista{display:grid;grid-template-columns:1fr 1fr;column-gap:40px}
#view-admin-dashboard .fx-adm-cfg-lista .row:nth-child(2){border-top:0}
#view-admin-dashboard .fx-adm-cfg .inp input{border:0!important;background:none!important;box-shadow:none!important;padding:0!important;height:auto!important;cursor:default;color:var(--ink)}
@media (max-width:1240px){#view-admin-dashboard .fx-adm-ch{grid-template-columns:300px minmax(0,1fr);height:auto}#view-admin-dashboard .fx-adm-ch-conv{height:520px}#view-admin-dashboard .fx-adm-ch-ctx{grid-column:1/-1}}
@media (max-width:900px){#view-admin-dashboard .fx-adm-ch,#view-admin-dashboard .fx-adm-cfg,#view-admin-dashboard .fx-adm-cfg-lista{grid-template-columns:minmax(0,1fr)}#view-admin-dashboard .fx-adm-ch-lista{max-height:300px}#view-admin-dashboard .fx-adm-cfg-lista .row:nth-child(2){border-top:1px solid var(--line)}}
.fxs #info-perfil-body .suporte-resposta,.suporte-resposta{white-space:pre-line}
/* Documentos (adm-documentos) */
#view-admin-dashboard .fx-adm-docs{display:block}
#view-admin-dashboard .fx-adm-docs>.card{margin:0!important;min-width:0}
#view-admin-dashboard .fx-adm-docs [hidden]{display:none!important}
#view-admin-dashboard .fx-adm-doc-pts{display:inline-flex;gap:5px;vertical-align:middle}
#view-admin-dashboard .fx-adm-doc-pts i{width:24px;height:24px;border-radius:8px;display:grid;place-items:center;background:var(--surface-3);color:var(--muted);opacity:.75}
#view-admin-dashboard .fx-adm-doc-pts .aprovado{background:var(--ok-soft);color:var(--ok);opacity:1}
#view-admin-dashboard .fx-adm-doc-pts .pendente{background:var(--amber-soft);color:#b77400;opacity:1}
#view-admin-dashboard .fx-adm-doc-pts .rejeitado{background:var(--danger-soft);color:var(--danger);opacity:1}
#view-admin-dashboard .fx-lst .c-docs{width:138px}
#view-admin-dashboard .fx-lst #fx-lst-doc-tabela .tbl td{height:44px}#view-admin-dashboard .fx-lst #fx-lst-doc-tabela .c-cid{width:150px}#view-admin-dashboard .fx-lst #fx-lst-doc-tabela .c-data{width:92px}
#view-admin-dashboard .fx-adm-doc-nav{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}
#view-admin-dashboard .fx-adm-doc-nav .ab-btn{width:36px;height:36px}#view-admin-dashboard .fx-adm-doc-nav .ab-btn:disabled{opacity:.35}
@media (max-width:760px){#view-admin-dashboard .fx-lst #fx-lst-doc-tabela .tbl td{height:auto}#view-admin-dashboard .fx-lst .tbl td.c-docs{order:5}#view-admin-dashboard .fx-adm-doc-dono{flex-wrap:wrap}}
#view-admin-dashboard .fx-adm-doc-dono{gap:13px;align-items:center;margin-bottom:16px}
#view-admin-dashboard .fx-adm-doc-dono h3{margin:0;font-size:20px;letter-spacing:-.02em;color:var(--ink)}
#view-admin-dashboard .fx-adm-doc-abas{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px;padding-bottom:18px;border-bottom:1px solid var(--line)}
#view-admin-dashboard .fx-adm-doc-abas .chip::before{content:'';width:9px;height:9px;border-radius:9px;background:var(--surface-3);flex:none}
#view-admin-dashboard .fx-adm-doc-abas .aprovado::before{background:var(--ok)}
#view-admin-dashboard .fx-adm-doc-abas .pendente::before{background:var(--amber)}
#view-admin-dashboard .fx-adm-doc-abas .rejeitado::before{background:var(--danger)}
#view-admin-dashboard .fx-adm-doc-abas .chip.sel{box-shadow:0 0 0 2px var(--brand)}
#view-admin-dashboard .fx-adm-doc-abas .chip:disabled{opacity:.5;cursor:default}
#view-admin-dashboard .fx-adm-docs-ver{padding:22px}
#view-admin-dashboard .fx-adm-doc-topo{gap:12px;flex-wrap:wrap}
#view-admin-dashboard .fx-adm-doc-topo h3{margin:0;font-size:17px;font-weight:700;letter-spacing:-.02em;color:var(--ink)}
#view-admin-dashboard .fx-adm-doc-topo a.btn{text-decoration:none}
#view-admin-dashboard .fx-adm-doc-corpo{display:grid;grid-template-columns:1.3fr 1fr;gap:20px;margin-top:18px}
#view-admin-dashboard .fx-adm-doc-visor{background:var(--surface-2);border-radius:18px;padding:20px;display:grid;place-items:center;height:460px;overflow:hidden;min-width:0}
#view-admin-dashboard .fx-adm-doc-visor img{max-width:100%;max-height:420px;object-fit:contain;border-radius:10px;transition:transform .2s}
#view-admin-dashboard .fx-adm-doc-visor iframe{width:100%;height:420px;border:0;border-radius:10px;background:#fff}
#view-admin-dashboard .fx-adm-doc-sub{margin:0 0 6px;font-size:14px;font-weight:700;color:var(--ink)}
#view-admin-dashboard .fx-adm-doc-chk{display:flex;align-items:center;gap:10px;width:100%;padding:8px 0;border:0;background:transparent;color:var(--ink);font-size:14px;text-align:left;cursor:pointer}
#view-admin-dashboard .fx-adm-doc-chk span{width:24px;height:24px;border-radius:8px;border:2px solid var(--line);display:grid;place-items:center;flex:none;color:transparent}
#view-admin-dashboard .fx-adm-doc-chk[aria-pressed=true] span{background:var(--ok);border-color:var(--ok);color:#fff}
#view-admin-dashboard .fx-adm-docs textarea{display:block;width:100%;box-sizing:border-box;min-height:70px;font:inherit;font-size:13.5px;color:var(--ink);background:var(--surface);resize:vertical}
#view-admin-dashboard .fx-adm-docs .btns{display:flex;gap:10px}
@media (max-width:1180px){#view-admin-dashboard .fx-adm-doc-corpo{grid-template-columns:1fr}}
@media (max-width:900px){#view-admin-dashboard .fx-adm-docs-ver{padding:16px}#view-admin-dashboard .fx-adm-doc-visor{height:320px}#view-admin-dashboard .fx-adm-doc-visor img,#view-admin-dashboard .fx-adm-doc-visor iframe{max-height:280px}}
/* Rotas ao vivo (adm-rotas) */
/* Listas do console (Pedidos e Rotas, 2026-12-26): linhas baixas, cabeçalho e paginação presos, a página rola */
#view-admin-dashboard .fx-lst [hidden]{display:none!important}
#view-admin-dashboard .fx-lst .tabs{margin-bottom:12px;overflow-x:auto;scrollbar-width:none}
#view-admin-dashboard .fx-lst .tabs button{flex:none;padding:8px 12px;font-size:13.5px;background:none;border-width:0 0 2px;cursor:pointer}
#view-admin-dashboard .fx-lst-filtros{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
#view-admin-dashboard .fx-lst-filtros .fx-adm-busca{flex:1 1 240px;width:auto;margin:0}
#view-admin-dashboard .fx-lst-filtros select,#view-admin-dashboard .fx-lst-datas input{flex:none;width:auto;max-width:212px;height:38px!important;border-radius:12px!important;border:1px solid var(--line)!important;background-color:var(--surface);color:var(--ink);font:inherit;font-size:13.5px;padding:0 10px!important;margin:0;cursor:pointer;text-overflow:ellipsis}
#view-admin-dashboard .fx-lst-filtros select{padding:0 38px 0 12px!important}#view-admin-dashboard .fx-lst-filtros select.usado{border-color:var(--brand)!important;background-color:var(--brand-soft);font-weight:600}
#view-admin-dashboard .fx-lst-datas{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--muted)}
#view-admin-dashboard .fx-lst-limpar{border:0;background:none;color:var(--brand);font-size:13.5px;font-weight:650;padding:8px 4px;cursor:pointer}
#view-admin-dashboard .fx-lst-card{padding:0;margin:0!important;overflow:clip}
#view-admin-dashboard .fx-lst .tbl{table-layout:fixed;width:100%;font-size:13px}
#view-admin-dashboard .fx-lst .tbl th{position:sticky;top:0;z-index:2;background:var(--surface);padding:9px 10px;font-size:11px;box-shadow:inset 0 -1px 0 var(--line);border:0}
#view-admin-dashboard .fx-lst .tbl th button{border:0;background:none;padding:0;font:inherit;letter-spacing:inherit;text-transform:inherit;color:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:3px}
#view-admin-dashboard .fx-lst .tbl th button:hover{color:var(--ink)}
#view-admin-dashboard .fx-lst-seta{display:grid;color:var(--brand)}#view-admin-dashboard .fx-lst-seta.asc{transform:rotate(180deg)}
#view-admin-dashboard .fx-lst .tbl td{height:36px;padding:0 10px;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}
#view-admin-dashboard .fx-lst .tbl :is(th,td):first-child{padding-left:16px}#view-admin-dashboard .fx-lst .tbl :is(th,td):last-child{padding-right:16px}
#view-admin-dashboard .fx-lst .tbl tbody tr{scroll-margin:44px 0 60px}#view-admin-dashboard .fx-lst .tbl tr.on{background:var(--brand-soft);box-shadow:inset 3px 0 0 var(--brand)}
#view-admin-dashboard .fx-lst .tbl tbody tr:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}
#view-admin-dashboard .fx-lst .c-id{width:178px}#view-admin-dashboard .fx-lst .c-rota{width:96px}#view-admin-dashboard .fx-lst .c-st{width:122px}#view-admin-dashboard .fx-lst .c-par{width:92px}#view-admin-dashboard .fx-lst .c-val{width:86px;text-align:right}#view-admin-dashboard .fx-lst .c-data{width:132px;text-align:right}
#view-admin-dashboard .fx-lst #fx-lst-rot-tabela .c-id{width:120px}#view-admin-dashboard .fx-lst #fx-lst-rot-tabela .c-st{width:136px}
#view-admin-dashboard .fx-lst td.c-id b{font-size:12.5px;font-weight:650}#view-admin-dashboard .fx-lst td.c-nome{font-weight:550}#view-admin-dashboard .fx-lst td:is(.c-cid,.c-rota,.c-data){color:var(--muted)}#view-admin-dashboard .fx-lst td.c-rota{font-size:12px}#view-admin-dashboard .fx-lst td:is(.c-val,.c-data,.c-par){font-variant-numeric:tabular-nums}#view-admin-dashboard .fx-lst td.c-val{font-weight:600}
#view-admin-dashboard .fx-lst .fx-prob-sinal{color:#d97706;display:inline-grid;vertical-align:middle;margin-left:6px}
#view-admin-dashboard .fx-lst-loja{display:flex;align-items:center;gap:8px;min-width:0}#view-admin-dashboard .fx-lst-loja>img{width:22px;height:22px;border-radius:30%;object-fit:cover;flex:none}#view-admin-dashboard .fx-lst-loja>span:last-child{overflow:hidden;text-overflow:ellipsis}
#view-admin-dashboard .fx-lst-par{display:flex;align-items:center;gap:8px}#view-admin-dashboard .fx-lst-par i{width:34px;height:4px;border-radius:9px;background:var(--line);overflow:hidden;flex:none}#view-admin-dashboard .fx-lst-par u{display:block;height:100%;background:var(--brand)}
#view-admin-dashboard .fx-lst-pag{position:sticky;bottom:0;z-index:2;display:flex;align-items:center;gap:18px;padding:8px 16px;background:var(--surface);border-top:1px solid var(--line);font-size:13px;color:var(--muted)}
#view-admin-dashboard .fx-lst-pag b{color:var(--ink)}#view-admin-dashboard .fx-lst-pag label{display:flex;align-items:center;gap:8px;margin:0;font-size:13px;color:var(--muted)}
#view-admin-dashboard .fx-lst-pag select{height:32px!important;width:auto;border-radius:10px!important;border:1px solid var(--line)!important;background-color:var(--surface);color:var(--ink);font:inherit;font-size:13px;padding:0 30px 0 10px!important;margin:0}
#view-admin-dashboard .fx-lst-pag>div{display:flex;align-items:center;gap:4px;margin-left:auto}#view-admin-dashboard .fx-lst-pag i{font-style:normal}
#view-admin-dashboard .fx-lst-pag .btn{height:32px;min-width:32px;padding:0 9px;border-radius:10px}#view-admin-dashboard .fx-lst-pag .btn[disabled],#view-admin-dashboard .fx-lst-gav-topo .ab-btn[disabled]{opacity:.35;pointer-events:none}
#view-admin-dashboard .fx-lst-vazio{display:flex;flex-direction:column;align-items:center;gap:12px;padding:56px 16px;font-size:14px;color:var(--muted)}#view-admin-dashboard .fx-lst-vazio b{color:var(--ink)}
/* Modo Mapa de Rotas (2026-12-26): coluna única à esquerda (cards ou detalhe) e mapa real à direita; a página rola */
#view-admin-dashboard .fx-lst .fx-lst-mapa{display:grid;grid-template-columns:340px minmax(0,1fr);gap:14px;align-items:start;margin:0!important;padding:0;background:none;border:0;box-shadow:none;border-radius:0;overflow:visible}
#view-admin-dashboard .fx-lst-mapa .fx-lst-mapa-col{margin:0!important;padding:6px 8px 0;overflow:clip}
#view-admin-dashboard .fx-lst-mapa .fx-lst-mapa-area{position:sticky;top:14px;margin:0!important;padding:0;overflow:hidden;height:max(400px,calc(100vh - 206px))}#view-admin-dashboard .fx-lst-mapa-area>div:first-child{position:absolute;inset:0;background:var(--surface-2)}
#view-admin-dashboard .fx-adm-mapa-info{position:absolute;top:14px;left:14px;z-index:2;width:310px;max-width:calc(100% - 28px);box-sizing:border-box;padding:12px 16px;border-radius:16px;background:var(--surface);color:var(--ink);box-shadow:0 10px 30px -12px #15121e59;font-size:14px}#view-admin-dashboard .fx-adm-mapa-info>b{display:block;font-weight:650}
#view-admin-dashboard .fx-adm-mapa-info .num{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 12px;white-space:nowrap;margin:4px 0 2px;font-size:21px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}#view-admin-dashboard .fx-adm-mapa-info .num small{font-size:13px;font-weight:600;letter-spacing:0;color:var(--ok-txt)}#view-admin-dashboard .fx-adm-mapa-info .alerta{color:#b45309}#view-admin-dashboard.admin-dark .fx-adm-mapa-info .alerta{color:#fbbf24}
#view-admin-dashboard .fx-lst-cartao .mt8{margin-top:6px}#view-admin-dashboard .fx-lst-cartao{padding:7px 12px 9px;border-radius:14px;margin:2px 0;cursor:pointer;transition:background .15s}#view-admin-dashboard .fx-lst-cartao:hover{background:var(--surface-2)}#view-admin-dashboard .fx-lst-cartao:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}
#view-admin-dashboard .fx-lst-mapa .fx-lst-pag{position:static;margin:0 -8px;padding:8px 12px}
#view-admin-dashboard .fx-lst-mapa-col .fx-lst-gav-topo{position:static;margin:-6px -8px 0;padding:10px 14px}#view-admin-dashboard .fx-lst-mapa-col .fx-lst-gav-topo .btn{height:34px;padding:0 12px 0 8px}#view-admin-dashboard .fx-lst-mapa-col .fx-lst-gav-corpo{padding:14px 10px 16px}
#view-admin-dashboard .fx-adm-prs{margin:8px -6px 0}#view-admin-dashboard .fx-adm-pr{display:flex;align-items:center;border-radius:12px;padding-right:4px}#view-admin-dashboard .fx-adm-pr:hover{background:var(--surface-2)}#view-admin-dashboard .fx-adm-pr.on{background:var(--brand-soft);box-shadow:inset 0 0 0 1.5px var(--brand)}
#view-admin-dashboard .fx-adm-pr>button:first-child{flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:8px;border:0;background:none;color:var(--ink);text-align:left;cursor:pointer}#view-admin-dashboard .fx-adm-pr i{width:24px;height:24px;border-radius:99px;display:grid;place-items:center;flex:none;font-style:normal;font-size:12px;font-weight:700;color:#fff;background:#15121e}#view-admin-dashboard .fx-adm-pr i.t-ok{background:#16a56b}#view-admin-dashboard .fx-adm-pr i.t-danger,#view-admin-dashboard .fx-adm-pr i.t-muted{background:#8b87a0}#view-admin-dashboard .fx-adm-pr i.t-amber{background:#f59e0b}
#view-admin-dashboard .fx-adm-pr span{min-width:0;flex:1}#view-admin-dashboard .fx-adm-pr b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#view-admin-dashboard .fx-adm-pr small{font-size:12px;color:var(--muted)}#view-admin-dashboard .fx-adm-pr .ab-btn{width:32px;height:32px;flex:none;border:0;background:none;box-shadow:none}
@media (max-width:1000px){#view-admin-dashboard .fx-lst .fx-lst-mapa{grid-template-columns:minmax(0,1fr)}#view-admin-dashboard .fx-lst-mapa .fx-lst-mapa-area{position:relative;top:auto;order:-1;height:320px}#view-admin-dashboard .fx-adm-mapa-info{top:10px;left:10px;padding:10px 14px}}
.fxs .fx-meta-l{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13.5px}.fxs .fx-meta-l>b{font-size:15px}.fxs .fx-meta-l .fx-meta-v{font-size:26px;letter-spacing:-.02em}
.fxs .fx-meta-bar{display:block;height:8px;border-radius:99px;background:var(--line);overflow:hidden}.fxs .fx-meta-bar i{display:block;height:100%;border-radius:99px;background:var(--ok);transition:width .4s}
.fxs .fx-meta-sit .fx-meta-bar{margin:8px 0 10px}.fxs .fx-meta-sit p{margin:0;color:var(--muted);font-size:14px;line-height:1.45}
.fxs .fx-meta-tit{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-top:20px;font-size:15px}.fxs .fx-meta-tit span{color:var(--muted);font-size:13px;white-space:nowrap}
.fxs .fx-meta-rotas{margin-top:8px}.fxs .fx-meta-rotas .row{width:100%;border-left:0;border-right:0;border-top:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.fxs .fx-aval-obrig{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;background:rgba(15,12,30,.62)}
.fxs .fx-aval-obrig>.card{width:100%;max-width:480px;margin:0!important;border-radius:28px 28px 0 0;padding:26px 20px 30px!important}
.fxs .fx-mes-topo{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin:0 0 16px}
.fxs .fx-mes-topo select{height:40px;padding:0 34px 0 14px;border:1px solid var(--line);border-radius:12px;background-color:var(--surface);color:var(--ink);font:600 14px var(--font);width:auto;margin:0}
.fxs .fx-mes-topo>div{display:flex;gap:8px;margin-left:auto}
.fxs .fx-mes-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin-top:14px}#view-admin-dashboard .fxs .fx-mes-g>.card{margin:0!important}
.fxs .fx-mes-rk{display:flex;align-items:center;gap:12px;padding:9px 0;font-size:14px;border-bottom:1px solid var(--line)}.fxs .fx-mes-rk:last-child{border-bottom:0}
.fxs .fx-mes-rk i{flex:none;width:24px;height:24px;border-radius:8px;display:grid;place-items:center;background:var(--brand-soft);color:var(--brand);font:700 12px var(--font)}
.fxs .fx-mes-rk b{flex:1;min-width:0;font-weight:600}.fxs .fx-mes-rk span{flex:none;color:var(--muted);font-size:13px}
@media(max-width:760px){.fxs .fx-mes-g{grid-template-columns:minmax(0,1fr)}.fxs .fx-mes-topo>div{margin-left:0}#view-admin-dashboard #fx-adm-mes .adm-kpis{grid-template-columns:1fr 1fr!important}}
#fx-saq-pagina .c-nome{width:auto}#fx-saq-pagina .c-loja{width:170px}#fx-saq-pagina .c-id{width:190px;font-size:12.5px}#fx-saq-pagina .c-st{width:158px}#fx-saq-pagina .c-val{width:120px}
.fxs .fx-saq-valor{display:flex;flex-wrap:wrap;align-items:center;gap:2px 12px;margin:16px 0 4px}.fxs .fx-saq-valor small{flex-basis:100%;color:var(--muted);font-size:12.5px}.fxs .fx-saq-valor b{font-size:30px;letter-spacing:-.03em}
.fxs .fx-recibo-ver{display:inline-flex;align-items:center;gap:2px;margin-top:4px;color:var(--brand);font-size:12.5px;font-weight:600}
.fxs .fx-recibo-id{margin-top:12px;padding:12px 14px;border:1px solid var(--line);border-radius:14px}
.fxs .fx-recibo-id small{display:block;color:var(--muted);font-size:12px;margin-bottom:3px}
.fxs .fx-recibo-id span{font-size:12px;overflow-wrap:anywhere}
.fxs .fx-recibo-bts{display:flex;gap:10px;margin-top:18px}
.fxs .fx-recibo-bts .btn{flex:1;min-width:0}
.fxs .ab-btn.fx-saq-copia{width:30px;height:30px;border-radius:9px;flex:none}
.fxs .fx-saq-anexo{display:flex;align-items:center;gap:10px;padding:14px;border:1.5px dashed var(--line);border-radius:14px;cursor:pointer;font-size:14px;font-weight:600;color:var(--brand)}.fxs .fx-saq-anexo input{position:absolute;opacity:0;width:1px;height:1px}.fxs .fx-saq-anexo:focus-within{outline:2px solid var(--brand)}
#view-admin-dashboard .fx-lst-gav .inp input,.fx-saq-emp .inp input{border:0!important;background:none!important;box-shadow:none!important;outline:0;padding:0!important;margin:0;height:auto!important;width:100%;min-width:0;font-size:14px}
.fxs .btn.fx-saq-zap{background:#128c4b;color:#fff}
.fxs.fx-saq-emp{position:fixed;inset:0;z-index:98000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(16,12,32,.55);overflow-y:auto}
.fxs .fx-saq-emp-cx{display:block;box-sizing:border-box;width:100%;max-width:480px;margin:auto;background:var(--surface);color:var(--ink);border-radius:22px;box-shadow:0 30px 80px -20px rgba(16,12,32,.5);overflow:hidden}
.fxs .fx-saq-emp-cx header{display:flex;align-items:flex-start;gap:14px;padding:22px 22px 0}
.fxs .fx-saq-emp-cx header>div{flex:1;min-width:0}
.fxs .fx-saq-emp-cx h2{margin:0;font-size:18px;font-weight:700;line-height:1.3}
.fxs .fx-saq-emp-cx header p{margin:3px 0 0;font-size:13px;line-height:1.45;color:var(--muted)}
.fxs .fx-saq-emp-cx main{display:grid;gap:16px;padding:22px}
.fxs .fx-saq-emp-dois{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.fxs .fx-saq-emp-cx .fld{margin:0;min-width:0}
.fxs .fx-saq-emp-cx footer{display:flex;justify-content:flex-end;gap:10px;padding:16px 22px;border-top:1px solid var(--line)}
.fxs .fx-saq-emp-cx footer .btn{width:auto;min-width:120px}
@media(max-width:520px){.fxs .fx-saq-emp-dois{grid-template-columns:1fr}.fxs .fx-saq-emp-cx footer .btn{flex:1}}
#view-admin-dashboard .fx-adm-gaveta-wrap .drawer.fx-lst-gav{width:400px;padding:0;border-left:1px solid var(--line);box-sizing:border-box}
#view-admin-dashboard .fx-lst-gav-topo{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:8px;padding:12px 16px 12px 22px;background:var(--surface);border-bottom:1px solid var(--line)}#view-admin-dashboard .fx-lst-gav-topo .tiny{flex:1}#view-admin-dashboard .fx-lst-gav-topo .ab-btn{width:34px;height:34px}
#view-admin-dashboard .fx-lst-gav-corpo{padding:18px 22px 24px}#view-admin-dashboard .fx-lst-gav-corpo .kv{gap:14px}#view-admin-dashboard .fx-lst-gav-corpo .kv>span{flex:none}#view-admin-dashboard .fx-lst-gav-corpo .kv>b{text-align:right;min-width:0;overflow-wrap:anywhere}
@media (max-width:1180px){#view-admin-dashboard .fx-lst #fx-lst-ped-tabela .c-rota,#view-admin-dashboard .fx-lst #fx-lst-rot-tabela .c-par{display:none}}
#view-admin-dashboard.admin-dark :is(.fx-lst-pag,.fx-adm-usu-pag) .btn-dark{background:var(--brand);color:#fff}#view-admin-dashboard.admin-dark .fx-prob{background:#3a2a0c;border-color:#6b4a10}
/* Celular: cada linha vira um bloco de duas linhas de texto */
@media (max-width:760px){#view-admin-dashboard .fx-lst-filtros .fx-adm-busca{flex-basis:100%}#view-admin-dashboard .fx-lst-filtros select{flex:1 1 40%;max-width:none;min-width:0}#view-admin-dashboard .fx-lst .tbl,#view-admin-dashboard .fx-lst .tbl tbody{display:block}#view-admin-dashboard .fx-lst .tbl thead{display:none}
#view-admin-dashboard .fx-lst .tbl tbody tr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center;padding:10px 14px;border-bottom:1px solid var(--line)}#view-admin-dashboard .fx-lst .tbl td{height:auto;padding:0!important;border:0;width:auto!important;text-align:left}
#view-admin-dashboard .fx-lst .tbl td.c-nome{order:1}#view-admin-dashboard .fx-lst .tbl td.c-st{order:2;text-align:right}#view-admin-dashboard .fx-lst .tbl td.c-loja{order:3}#view-admin-dashboard .fx-lst .tbl td.c-val{order:4;text-align:right}#view-admin-dashboard .fx-lst .tbl td.c-id{order:5}#view-admin-dashboard .fx-lst .tbl td.c-data{order:6;text-align:right;font-size:12px}#view-admin-dashboard .fx-lst .tbl td:is(.c-cid,.c-rota,.c-par){display:none!important}
#view-admin-dashboard .fx-lst-pag{flex-wrap:wrap;gap:8px 14px}#view-admin-dashboard .fx-lst-pag label{margin-left:auto}#view-admin-dashboard .fx-lst-pag>div{margin:0;width:100%;justify-content:center}#view-admin-dashboard .fx-adm-gaveta-wrap .drawer.fx-lst-gav{width:100%}}
#view-admin-dashboard .fx-adm-rp-tit{margin-top:14px;padding-top:12px;border-top:1px solid var(--line);font-size:13.5px;font-weight:650;display:flex;gap:6px;align-items:baseline}
#view-admin-dashboard .fx-adm-rp-lista{margin:8px -6px 0}
#view-admin-dashboard .fx-adm-rp{display:flex;align-items:center;gap:10px;width:100%;padding:7px 8px;border:0;border-radius:10px;background:transparent;color:var(--ink);text-align:left;cursor:pointer}
#view-admin-dashboard .fx-adm-rp:hover{background:var(--surface-2)}
#view-admin-dashboard .fx-adm-rp>i{width:8px;height:8px;border-radius:9px;flex:none;background:var(--muted)}
#view-admin-dashboard .fx-adm-rp>i.t-ok{background:var(--ok)}#view-admin-dashboard .fx-adm-rp>i.t-blue{background:#2f7cf6}#view-admin-dashboard .fx-adm-rp>i.t-violet,#view-admin-dashboard .fx-adm-rp>i.t-brand{background:var(--brand)}#view-admin-dashboard .fx-adm-rp>i.t-danger{background:var(--danger)}
#view-admin-dashboard .fx-adm-rp .grow{min-width:0;display:flex;flex-direction:column}
#view-admin-dashboard .fx-adm-rp b{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#view-admin-dashboard .fx-adm-rp small{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#view-admin-dashboard .fx-adm-rp em{font-style:normal;font-size:12px;color:var(--muted);flex:none}
/* O degradê da linha tem o mesmo id em todos os mapas e some quando o primeiro está numa aba oculta */
#view-admin-dashboard svg.map path[stroke="url(#rg)"]{stroke:#6a3df0}
#view-admin-dashboard .fx-adm-rp-tit{display:block}#view-admin-dashboard .fx-adm-rp-tit .tiny{display:block;margin-top:2px}
#view-admin-dashboard .fx-corta{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#view-admin-dashboard .fx-adm-elo{border:0;background:none;padding:0;color:var(--brand);font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:2px}
#view-admin-dashboard .fx-adm-rotas-leg{position:sticky;bottom:16px;align-self:end;justify-self:start;margin:16px;background:var(--surface);padding:10px 14px;border-radius:12px;box-shadow:var(--shadow);z-index:2}
#view-admin-dashboard .fx-adm-rotas-leg i{display:inline-block;width:9px;height:9px;margin-right:6px}
#view-admin-dashboard .fx-adm-rotas-acoes{display:flex;gap:8px;align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
#view-admin-dashboard .fx-adm-rotas-acoes select{flex:1;min-width:0;height:38px!important;border-radius:12px!important;padding:0 38px 0 12px!important;font-size:13.5px}
#view-admin-dashboard .fx-adm-rotas-acoes .btn-sm{flex:none}
#view-admin-dashboard .fx-adm-rota-excluir{color:var(--danger)!important;flex:none}
#view-admin-dashboard .fx-adm-visao-head .seg{display:inline-flex;background:var(--a-surface);border:1px solid var(--a-line);border-radius:12px;padding:3px;gap:2px;height:38px}
#view-admin-dashboard .fx-adm-visao-head .seg button{height:30px;padding:0 12px;border-radius:9px;font-size:13.5px;font-weight:550;color:var(--a-muted);background:transparent;border:0;cursor:pointer}
#view-admin-dashboard .fx-adm-visao-head .seg button.on{background:var(--a-ink);color:var(--a-surface)}
/* cabeçalho de tela igual ao .adm-top do protótipo */
#view-admin-dashboard .fx-adm-visao-head{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;margin:0 0 18px}
#view-admin-dashboard .fx-adm-visao-head h1{margin:0;font-size:26px;letter-spacing:-.035em;font-weight:720;line-height:1.15;color:var(--a-ink)}
#view-admin-dashboard .fx-adm-visao-head p{margin:4px 0 0;color:var(--a-muted);font-size:14px;font-weight:400}
#view-admin-dashboard .fx-adm-visao-acoes{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
#view-admin-dashboard .fx-adm-visao-acoes .btn-sm{height:38px}
#view-admin-dashboard .fxs .btn-primary{background:var(--a-brand);color:#fff;border:0;box-shadow:0 8px 18px -10px var(--a-brand)}
#view-admin-dashboard .fxs .ab-btn{width:38px;height:38px;border-radius:12px;background:var(--a-surface);border:1px solid var(--a-line);color:var(--a-ink);box-shadow:none;cursor:pointer}
#view-admin-dashboard .fx-adm-busca.search{display:flex;align-items:center;gap:8px;height:38px;border-radius:12px;border:1px solid var(--a-line);background:var(--a-surface);padding:0 12px;min-width:260px;color:var(--a-muted)}
#view-admin-dashboard .fx-adm-busca.search svg{position:static}
#view-admin-dashboard .fx-adm-busca.search input{flex:1;min-width:0;height:100%!important;border:0!important;background:transparent!important;padding:0!important;box-shadow:none!important;border-radius:0!important;font:inherit;font-size:14px;color:var(--a-ink)!important;outline:0}
#view-admin-dashboard .adm-top-acts{display:flex;gap:10px;align-items:center}
#view-admin-dashboard .adm-sino .admin-badge-count{position:absolute!important;top:9px!important;right:10px!important;width:8px!important;height:8px!important;min-width:0!important;padding:0!important;border-radius:9px!important;background:#e5484d!important;box-shadow:0 0 0 2px var(--a-surface);font-size:0!important;color:transparent!important}
#view-admin-dashboard .adm-mais-wrap{position:relative}
#view-admin-dashboard .adm-mais-menu{display:none;position:absolute;right:0;top:46px;z-index:45;min-width:200px;background:var(--a-surface);border:1px solid var(--a-line);border-radius:14px;box-shadow:0 18px 40px -12px #15121e40;padding:6px}
#view-admin-dashboard .adm-mais-menu.show{display:block}
#view-admin-dashboard .adm-mais-menu button{display:flex;align-items:center;gap:10px;width:100%;height:38px;padding:0 10px;border-radius:9px;font-size:13.5px;font-weight:550;color:var(--a-ink);background:transparent;border:0;cursor:pointer;text-align:left}
#view-admin-dashboard .adm-mais-menu button:hover{background:var(--a-surface-2)}
#view-admin-dashboard .adm-top-float.vazio .adm-top-acts{display:none}
#view-admin-dashboard .adm-top-float{position:absolute;top:24px;right:32px;z-index:40;display:flex;align-items:center;gap:10px;background:transparent;font-family:inherit}
#view-admin-dashboard .adm-top-float .adm-top-acts{display:flex;gap:10px;align-items:center}
#view-admin-dashboard .adm-top-float .adm-ic{position:relative;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--a-surface);border:1px solid var(--a-line);color:var(--a-ink);cursor:pointer;box-shadow:none}
#view-admin-dashboard .adm-top-float .admin-mobile-menu-btn{display:none}
#view-admin-dashboard .admin-notif-wrap{position:relative}
#view-admin-dashboard .admin-notif-panel{display:none;position:absolute;right:0;top:46px;width:300px;background:var(--a-surface);border:1px solid var(--a-line);border-radius:14px;box-shadow:0 18px 40px -12px #15121e40;padding:10px;z-index:40;color:var(--a-ink)}
#view-admin-dashboard .admin-notif-panel.show{display:block}
#view-admin-dashboard .admin-notif-panel strong{display:block;padding:6px 8px 10px;font-size:14px;font-weight:650}
#view-admin-dashboard .admin-notif-item{display:block;padding:10px 8px;border-radius:9px;font-size:13px;border-bottom:1px solid var(--a-line);cursor:pointer}
#view-admin-dashboard .admin-notif-item:hover{background:var(--a-surface-2)}
#view-admin-dashboard .admin-notif-panel .pagamento-extrato-empty{display:block;padding:10px 8px;font-size:13px;color:var(--a-muted)}
#view-admin-dashboard .adm-top-float .admin-badge-count-x{position:absolute;top:-5px;right:-5px;min-width:18px;height:18px;border-radius:7px;background:#ffb020;color:#2a1d00;font-size:10.5px;font-weight:700;place-items:center;padding:0 4px}
#view-admin-dashboard .admin-content-wrap{padding-top:24px}
#view-admin-dashboard .admin-tab>.admin-section-heading,#view-admin-dashboard .admin-publicidade-sub>.admin-section-heading{padding-right:110px}
@media (max-width:980px){
 #view-admin-dashboard .adm-top-float{left:16px;right:16px;top:14px;justify-content:space-between}
 #view-admin-dashboard .adm-top-float .admin-mobile-menu-btn{display:grid}
 #view-admin-dashboard .admin-content-wrap{padding-top:66px}
 #view-admin-dashboard .admin-tab>.admin-section-heading,#view-admin-dashboard .admin-publicidade-sub>.admin-section-heading{padding-right:0}
}
#view-admin-dashboard .admin-kicker{color:var(--a-brand);letter-spacing:.06em;font-weight:700}
#view-admin-dashboard .admin-section-heading h1{color:var(--a-ink);font-weight:720;letter-spacing:-.035em}
#view-admin-dashboard .admin-subtle{color:var(--a-muted)}
#view-admin-dashboard .admin-card,#view-admin-dashboard .admin-panel,#view-admin-dashboard .admin-chamado-card{background:var(--a-surface);border:1px solid var(--a-line);border-radius:18px;box-shadow:var(--a-shadow);color:var(--a-ink)}
#view-admin-dashboard .admin-kpi{padding:16px 18px}
#view-admin-dashboard .admin-kpi>span{color:var(--a-muted);font-size:12.5px;font-weight:500}
#view-admin-dashboard .admin-kpi>strong{font-size:26px;font-weight:720;letter-spacing:-.035em;color:var(--a-ink);font-variant-numeric:tabular-nums}
#view-admin-dashboard .admin-kpi>small{color:var(--a-muted)}
#view-admin-dashboard .admin-kpi-icon{border-radius:12px;width:38px;height:38px}
#view-admin-dashboard .admin-kpi-icon-orange{background:#fff3dc;color:#b86e00}
#view-admin-dashboard .admin-kpi-icon-blue{background:#e6efff;color:#2f5cf6}
#view-admin-dashboard .admin-kpi-icon-purple{background:#efe9ff;color:#6a3df0}
#view-admin-dashboard .admin-kpi-icon-green{background:#e3f7ee;color:#12a36b}
#view-admin-dashboard .admin-panel-head h2,#view-admin-dashboard .admin-panel-head h3,#view-admin-dashboard .admin-panel>h3{color:var(--a-ink);font-weight:700;letter-spacing:-.02em}
#view-admin-dashboard .admin-chip{background:var(--a-surface);border:1px solid var(--a-line);color:var(--a-ink);font-weight:600;height:36px;padding:0 14px}
#view-admin-dashboard .admin-chip:hover{border-color:var(--a-brand)}
#view-admin-dashboard .admin-chip.active{background:var(--a-ink);border-color:var(--a-ink);color:var(--a-bg)}
#view-admin-dashboard .admin-chip.danger{color:#e5484d}
#view-admin-dashboard .admin-btn,#view-admin-dashboard .btn-main{background:linear-gradient(180deg,#7a52f5,#6a3df0);color:#fff;border:0;border-radius:12px;font-weight:600;box-shadow:0 8px 20px -10px #6a3df0}
#view-admin-dashboard .admin-chart-tabs{background:var(--a-surface-2);border-radius:12px;padding:3px}
#view-admin-dashboard .admin-chart-tab{border-radius:9px;color:var(--a-muted);font-weight:600}
#view-admin-dashboard .admin-chart-tab.active{background:var(--a-surface);color:var(--a-ink);box-shadow:var(--a-shadow)}
#view-admin-dashboard .admin-tab[data-tab="overview"]>.admin-cards-grid{grid-template-columns:repeat(5,minmax(0,1fr));gap:14px}
@media (max-width:1100px){#view-admin-dashboard .admin-tab[data-tab="overview"]>.admin-cards-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:700px){#view-admin-dashboard .admin-tab[data-tab="overview"]>.admin-cards-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
#view-admin-dashboard .admin-kpi>span{text-transform:none;letter-spacing:0}
#view-admin-dashboard .admin-topbar-search{position:relative}
#view-admin-dashboard .admin-topbar-search>svg,#view-admin-dashboard .admin-topbar-search>i{position:absolute;left:13px;top:50%;transform:translateY(-50%);color:var(--a-muted);pointer-events:none;z-index:1}
#view-admin-dashboard .admin-topbar-search input{width:100%;padding-left:38px}
#view-admin-dashboard .banner-form-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:center}
#view-admin-dashboard .banner-form-row>*{min-width:0;width:100%;height:42px;padding:0 12px;font-size:14px}
#view-admin-dashboard .banner-form-row input[type="file"]{padding:9px 12px;border:1px dashed var(--a-line);border-radius:12px;background:var(--a-surface-2)}
#view-admin-dashboard .banner-form-row .btn-main{grid-column:1/-1;margin:4px 0 0;justify-self:start;width:auto;padding:0 18px;display:inline-flex;align-items:center;gap:8px;font-size:14px}
#view-admin-dashboard button.btn-main{background:linear-gradient(180deg,#7a52f5,#6a3df0)!important;color:#fff!important;border-radius:12px;box-shadow:0 8px 20px -10px #6a3df0}
#view-admin-dashboard .admin-pubflex-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin-top:12px}
#view-admin-dashboard .admin-pubflex-item{display:flex;gap:12px;padding:10px;border:1px solid var(--a-line);border-radius:16px;background:var(--a-surface)}
#view-admin-dashboard .admin-pubflex-img{width:84px;flex:none;border-radius:12px;overflow:hidden;background:var(--a-surface-2);align-self:flex-start}
#view-admin-dashboard .admin-pubflex-img img{width:100%;height:100%;object-fit:cover;display:block}
#view-admin-dashboard .admin-pubflex-info{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}
#view-admin-dashboard .admin-pubflex-info strong{font-size:14px;color:var(--a-ink)}
#view-admin-dashboard .admin-pubflex-info .admin-banner-link{font-size:12px;color:var(--a-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#view-admin-dashboard .admin-pubflex-acoes{display:flex;align-items:center;justify-content:space-between;margin-top:auto;padding-top:6px}
/* Visão geral igual ao protótipo (adm-visao) */
#view-admin-dashboard .fx-adm-visao{--surface:var(--a-surface);--surface-2:var(--a-surface-2);--line:var(--a-line);--ink:var(--a-ink);--muted:var(--a-muted);--shadow:var(--a-shadow);background:transparent;color:var(--a-ink)}
#view-admin-dashboard .fx-adm-visao .card{border-radius:18px}
#view-admin-dashboard .fx-adm-visao .kpi .delta.neutro{color:var(--a-muted)}
#view-admin-dashboard .fx-adm-visao .fx-adm-linha-1{grid-template-columns:2fr 1fr}
#view-admin-dashboard .fx-adm-visao .fx-adm-linha-2{grid-template-columns:1.3fr 1fr 1fr}
#view-admin-dashboard .fx-adm-visao .fx-adm-mapa{padding:0;overflow:hidden;position:relative;min-height:300px}
#view-admin-dashboard .fx-adm-visao .fx-adm-mapa-fundo{position:absolute;inset:0}
#view-admin-dashboard .fx-adm-visao .fx-adm-mapa{isolation:isolate}
#view-admin-dashboard .fx-adm-visao .fx-adm-mapa .float-pill{z-index:2}
#view-admin-dashboard .fx-adm-visao .fx-adm-mapa-fundo svg{width:100%;height:100%;display:block}
#view-admin-dashboard .fx-adm-visao .card svg:not(.spark):not([width="16"]):not([width="13"]):not([width="15"]){max-width:100%}
#view-admin-dashboard .fx-adm-visao .fx-adm-vazio{color:var(--a-muted);font-size:13.5px;padding:18px 0;text-align:center}
/* Usuários igual ao protótipo (adm-usuarios / adm-usuario) */
#view-admin-dashboard .fx-adm-busca{position:relative;display:flex;align-items:center;min-width:260px}
#view-admin-dashboard .fx-adm-busca svg,#view-admin-dashboard .fx-adm-busca i{position:absolute;left:12px;color:var(--a-muted);pointer-events:none}
#view-admin-dashboard .fx-adm-busca input{width:100%;height:38px;border-radius:12px;border:1px solid var(--a-line);background:var(--a-surface);color:var(--a-ink);padding:0 12px 0 36px;font:inherit;font-size:13.5px}
#view-admin-dashboard .admin-chip.fx-adm-chip-brand{background:var(--a-brand);border-color:var(--a-brand);color:#fff}
#view-admin-dashboard .fx-adm-usu .tbl{width:100%;border-collapse:collapse;font-size:13.5px}
#view-admin-dashboard .fx-adm-usu .tbl .check{width:20px;height:20px;border-radius:6px;cursor:pointer}
#view-admin-dashboard .fx-adm-usu .tbl .check svg{width:12px;height:12px}
#view-admin-dashboard .fx-usu-ck,#view-admin-dashboard .fx-usu-mais{display:grid;place-items:center;width:36px;height:36px;margin:0 -8px;padding:0;border:0;border-radius:10px;background:none;color:var(--muted);cursor:pointer}
#view-admin-dashboard .fx-usu-mais:hover{background:var(--surface-2);color:var(--ink)}
#view-admin-dashboard .fx-usu-ck .check:not(.on) svg{opacity:0}#view-admin-dashboard .fx-usu-ck .check.on{background:var(--brand);border-color:var(--brand);color:#fff}#view-admin-dashboard .fx-usu-ck .check i{width:10px;height:2px;border-radius:2px;background:#fff}
#view-admin-dashboard #fx-adm-usu-filtros.usado{border-color:var(--brand);background:var(--brand-soft);color:var(--brand)}
#view-admin-dashboard .fx-adm-usu .tbl tbody tr.on{background:var(--brand-soft)}
#view-admin-dashboard .fx-usu-barra{position:sticky;top:8px;z-index:5;display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:0 0 12px!important;padding:8px 12px!important;font-size:14px}
#view-admin-dashboard .fx-usu-barra[hidden]{display:none}#view-admin-dashboard .fx-usu-barra .ab-btn{width:34px;height:34px}#view-admin-dashboard .fx-usu-barra>div{display:flex;flex-wrap:wrap;gap:8px;margin-left:auto}
#view-admin-dashboard .fx-usu-menu{position:fixed;z-index:3000;min-width:210px;padding:6px;border-radius:16px;background:var(--surface);border:1px solid var(--line);box-shadow:0 18px 44px #15121e2e}
#view-admin-dashboard .fx-usu-menu>*{display:flex;align-items:center;gap:11px;width:100%;box-sizing:border-box;min-height:40px;padding:0 12px;border:0;border-radius:10px;background:none;color:var(--ink);font:inherit;font-size:14px;font-weight:550;text-align:left;text-decoration:none;cursor:pointer}
#view-admin-dashboard .fx-usu-menu>*:is(:hover,:focus-visible){background:var(--surface-2);outline:0}#view-admin-dashboard .fx-usu-menu .perigo{color:var(--danger)}
@media (max-width:760px){#view-admin-dashboard .fx-usu-barra>div{margin:0;width:100%}#view-admin-dashboard .fx-usu-barra>div .btn{flex:1}}
#view-admin-dashboard .fx-adm-usu-pag{display:flex;align-items:center;justify-content:space-between;margin-top:16px;font-size:12.5px;color:var(--a-muted)}
#view-admin-dashboard .fx-adm-usu-pag .btn[disabled]{opacity:.4;pointer-events:none}
#view-admin-dashboard .fx-adm-gaveta-wrap .scrim{position:fixed;z-index:3000}
#view-admin-dashboard .fx-adm-gaveta-wrap .drawer{position:fixed;z-index:3001;max-width:100vw}
/* PubFlech: busca do lojista anunciante */
#view-admin-dashboard .fx-pub-lojista{position:relative;min-width:0}
#view-admin-dashboard .fx-pub-lojista-busca{position:relative;display:flex;align-items:center}
#view-admin-dashboard .fx-pub-lojista-busca[hidden]{display:none}
#view-admin-dashboard .fx-pub-lojista-busca svg,#view-admin-dashboard .fx-pub-lojista-busca i{position:absolute;left:12px;color:var(--a-muted);pointer-events:none}
#view-admin-dashboard .fx-pub-lojista-busca input{width:100%;height:46px;border:1px solid var(--a-line);border-radius:12px;background:var(--a-surface);color:var(--a-ink);font:inherit;font-size:14px;padding:0 12px 0 38px!important;box-sizing:border-box}
#view-admin-dashboard .fx-pub-lojista-busca input:focus{outline:none;border-color:var(--a-brand);box-shadow:0 0 0 3px var(--a-brand-soft)}
#view-admin-dashboard .fx-pub-lojista-lista{position:absolute;z-index:50;left:0;right:0;min-width:380px;top:calc(100% + 6px);background:var(--a-surface);border:1px solid var(--a-line);border-radius:14px;box-shadow:0 16px 40px -16px #15121e40;padding:6px;max-height:340px;overflow:auto}
#view-admin-dashboard .fx-pub-lojista-item{display:flex;align-items:center;gap:10px;width:100%;padding:8px;border:0;background:none;border-radius:10px;text-align:left;cursor:pointer;color:var(--a-ink);font:inherit}
#view-admin-dashboard .fx-pub-lojista-item:hover{background:var(--a-surface-2)}
#view-admin-dashboard .fx-pub-lojista .fx-pub-txt{display:flex;flex-direction:column;min-width:0;flex:1}
#view-admin-dashboard .fx-pub-lojista .fx-pub-txt b{font-size:13.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#view-admin-dashboard .fx-pub-lojista .fx-pub-txt small{font-size:12px;color:var(--a-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#view-admin-dashboard .fx-pub-lojista-mais{margin:4px 8px;font-size:12px;color:var(--a-muted)}
#view-admin-dashboard .fx-pub-lojista-escolhido{display:flex;align-items:center;gap:10px;padding:6px 8px;border:1px solid var(--a-brand);background:var(--a-brand-soft);border-radius:12px;min-height:46px}
#view-admin-dashboard .fx-pub-lojista-escolhido[hidden]{display:none}
#view-admin-dashboard .fx-pub-lojista-lista[hidden]{display:none}
#view-admin-dashboard .fx-adm-atencao-titulo{font-size:15.5px;font-weight:650;letter-spacing:-.01em;margin:22px 0 10px;color:var(--a-ink)}
@media (max-width:1100px){#view-admin-dashboard .fx-adm-visao .adm-kpis{grid-template-columns:repeat(3,1fr)}#view-admin-dashboard .fx-adm-visao .fx-adm-linha-1,#view-admin-dashboard .fx-adm-visao .fx-adm-linha-2{grid-template-columns:1fr}}
@media (max-width:700px){#view-admin-dashboard .fx-adm-visao .adm-kpis{grid-template-columns:repeat(2,1fr)}}
/* tabelas */
#view-admin-dashboard .admin-data-table th{font-size:12px;font-weight:600;color:var(--a-muted);text-transform:uppercase;letter-spacing:.06em;border-bottom:1px solid var(--a-line);background:transparent;padding:10px 12px}
#view-admin-dashboard .admin-data-table td{border-bottom:1px solid var(--a-line);padding:12px;color:var(--a-ink)}
#view-admin-dashboard .admin-data-table tbody tr:hover{background:var(--a-surface-2)}
#view-admin-dashboard .admin-td-title{color:var(--a-ink);font-weight:600}
#view-admin-dashboard .admin-mini-sub{color:var(--a-muted)}
#view-admin-dashboard .admin-badge{border-radius:8px;font-weight:600}
/* campos */
#view-admin-dashboard input:not([type=checkbox]):not([type=radio]):not([type=file]),#view-admin-dashboard select,#view-admin-dashboard textarea{border:1px solid var(--a-line);border-radius:12px;background:var(--a-surface);color:var(--a-ink)}
#view-admin-dashboard input:focus,#view-admin-dashboard select:focus,#view-admin-dashboard textarea:focus{outline:none;border-color:var(--a-brand);box-shadow:0 0 0 4px var(--a-brand-soft)}
/* Login do console admin (redesign 2026-12-13) */
#view-admin-login.active{position:fixed;inset:0;z-index:12000;max-width:none;width:auto;margin:0;padding:0;background:var(--bg,#f5f4fa);overflow:auto}
#view-admin-login .fx-adm-login-wrap{min-height:100%;height:100%}
.fxs .fx-adm-login{display:grid;grid-template-columns:1.1fr 1fr;min-height:100vh;background:var(--bg)}
.fxs .fx-adm-login-arte{position:relative;overflow:hidden;background:radial-gradient(70% 60% at 30% 40%,#6a3df0,#24106b 55%,#0b0912);color:#fff;padding:44px;display:flex;flex-direction:column;min-height:260px}
.fxs .fx-adm-login-mapa{position:absolute;inset:0;opacity:.5}
.fxs .fx-adm-login-mapa svg{width:100%;height:100%;display:block}
.fxs .fx-adm-login-veu{position:absolute;inset:0;background:linear-gradient(180deg,#0b091200,#0b0912ee)}
.fxs .fx-adm-login-marca{position:relative;display:flex;align-items:center;gap:12px}
.fxs .fx-adm-login-marca b{font-size:26px;font-weight:800;letter-spacing:-.04em}
.fxs .fx-adm-login-marca span{font-size:11px;color:#c9c3e3;border:1px solid #ffffff26;padding:2px 8px;border-radius:6px;font-weight:600}
.fxs .fx-adm-login-frase{position:relative;margin-top:auto}
.fxs .fx-adm-login-frase h1{font-size:52px;line-height:1;letter-spacing:-.05em;margin:0;font-weight:760;color:#fff}
.fxs .fx-adm-login-frase h1 span{color:var(--amber,#ffb020)}
.fxs .fx-adm-login-frase p{color:#bdb6d6;font-size:17px;max-width:440px;line-height:1.5;margin:14px 0 0}
.fxs .fx-adm-login-form{display:grid;place-items:center;padding:40px 28px}
@media (max-width:820px){
  .fxs .fx-adm-login{grid-template-columns:1fr;grid-template-rows:auto 1fr}
  .fxs .fx-adm-login-arte{padding:28px 24px;min-height:250px}
  .fxs .fx-adm-login-frase h1{font-size:34px}
  .fxs .fx-adm-login-frase p{font-size:15px}
  .fxs .fx-adm-login-form{place-items:start center;padding:28px 22px 40px}
}
/* Detalhe do pedido do cliente (redesign 2026-12-13) */
.fxs .fx-cpd-linha{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid var(--line);font-size:14.5px}
.fxs .fx-cpd-linha:last-child{border-bottom:0}
.fxs .fx-cpd-linha>span{color:var(--muted)}.fxs .fx-cpd-linha .num{white-space:nowrap}
.fxs.fx-cli-notif{position:fixed;inset:0;z-index:10001;background:var(--bg);overflow-y:auto;color:var(--ink)}
.fxs.fx-cli-notif .ab{position:sticky;top:0;background:var(--bg);z-index:1;max-width:640px;margin:0 auto}
.fxs .fx-cli-notif-in{max-width:640px;margin:0 auto;padding:4px 20px calc(32px + env(safe-area-inset-bottom,0px))}
.fxs .fx-so-veiculo>.fx-perfil-topo,.fxs .fx-so-veiculo>.fx-grupo,.fxs .fx-so-veiculo #fx-grupo-cnh,.fxs .fx-so-veiculo .fx-grupo-t{display:none}
/* Página pública de rotas (core/rotas-publicas.js) e aviso de cookies: cores próprias, iguais nos dois temas */
html.fx-rp-on,html.fx-rp-on body{overflow:hidden!important}
.fx-rp,.fx-ck{color:#15121e;font:16px/1.45 Geist,system-ui,sans-serif}
.fx-rp{position:fixed;inset:0;z-index:99400;background:#fff;overflow-y:auto}
.fx-rp *,.fx-ck *{box-sizing:border-box}
.fx-rp span,.fx-rp h1,.fx-rp h2,.fx-rp p{color:inherit;font-size:inherit}
.fx-rp button,.fx-ck button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:inherit}
.fx-rp button:focus-visible,.fx-ck button:focus-visible{outline:3px solid #ffb020;outline-offset:2px}
.fx-rp h1,.fx-rp h2,.fx-rp p{margin:0}
.fx-rp h2{font-weight:750}.fx-rp svg{display:block;flex:none}.fx-rp [hidden]{display:none!important}
.fx-rp .cab{background:#6a3df0;color:#fff;padding:calc(18px + env(safe-area-inset-top,0px)) 20px 28px}
.fx-rp .m{display:flex;align-items:center;justify-content:space-between}
.fx-rp .mar{display:flex;align-items:center;gap:9px;font-weight:800;font-size:23px;letter-spacing:-.04em}
.fx-rp .ent{min-height:44px;padding:0 17px;border-radius:14px;background:#fff;color:#6a3df0;font-weight:650;font-size:15px}
.fx-rp .cab h1{font-size:39px;line-height:1.02;letter-spacing:-.045em;font-weight:750;margin-top:32px;max-width:9.5em;text-wrap:balance;color:#fff}
.fx-rp .cid{display:inline-flex;align-items:center;gap:7px;margin-top:16px;font-size:15.5px;font-weight:550}
.fx-rp .lst{padding:0 20px}
.fx-rp .rt{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 14px;width:100%;padding:19px 0 18px;border-bottom:1px solid #e7e4f0}
.fx-rp .n{font-size:17.5px;font-weight:650;letter-spacing:-.02em;line-height:1.25;overflow-wrap:anywhere}
.fx-rp .rt:hover .n{color:#6a3df0}
.fx-rp .v{font-size:20px;font-weight:750;letter-spacing:-.03em;font-variant-numeric:tabular-nums;white-space:nowrap}
.fx-rp .tr{grid-column:1/-1;margin:12px 0 9px;height:16px}
.fx-rp .tr>span{display:block;position:relative;height:16px}
.fx-rp .tr>span::before{content:'';position:absolute;left:0;right:8px;top:6px;height:4px;border-radius:9px;background:#6a3df0}
.fx-rp .tr i{position:absolute;top:3px;width:10px;height:10px;border-radius:99px;background:#fff;border:3px solid #6a3df0;transform:translateX(-50%)}
.fx-rp .tr i:first-child{transform:none;background:#6a3df0}
.fx-rp .tr svg{position:absolute;right:-3px;top:-1px;color:#ffb020}
.fx-rp .k{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;font-size:14px;color:#625d78}
.fx-rp .k em{font-style:normal;padding:4px 9px;border-radius:9px;font-size:13px;font-weight:600;background:#fff3d6;color:#8a5a00}
.fx-rp .bt{display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;padding:0 18px;border-radius:17px;font-weight:650;font-size:16px;text-align:center}
.fx-rp .bt.p{background:#6a3df0;color:#fff}.fx-rp .bt.c{background:#f0eef7}.fx-rp .bt.e{background:#2a1d00;color:#fff}
.fx-rp .mais{padding:24px 20px 26px}.fx-rp .mais p{font-size:15px;color:#625d78;text-align:center;margin-top:13px}
.fx-rp .lk{color:#6a3df0;font-weight:650}
.fx-rp .cmo{background:#ffb020;color:#2a1d00;padding:30px 20px 32px}
.fx-rp .cmo h2{font-size:27px;letter-spacing:-.035em;line-height:1.1;color:#2a1d00}
.fx-rp ol{list-style:none;padding:0;margin:20px 0 22px;display:grid;gap:15px}
.fx-rp li{display:flex;gap:13px;align-items:center;font-weight:600;font-size:16.5px}
.fx-rp .pe{padding:12px 20px calc(16px + env(safe-area-inset-bottom,0px));display:flex;gap:20px;font-size:14.5px;color:#625d78}
.fx-rp .pe button{min-height:44px}
.fx-rp .vz{padding:40px 20px 34px;text-align:center}.fx-rp .vz h2{font-size:23px;letter-spacing:-.03em;color:#15121e}.fx-rp .vz p{color:#625d78;margin-top:7px}.fx-rp .vz .bt{margin-top:20px}
.fx-rp .fun{position:fixed;inset:0;background:#0c0914a6;z-index:5;display:flex;align-items:flex-end;justify-content:center}
.fx-rp .fol{background:#fff;width:100%;max-width:520px;border-radius:28px 28px 0 0;padding:26px 20px calc(24px + env(safe-area-inset-bottom,0px));animation:fx-rp-sobe .3s cubic-bezier(.2,.9,.25,1)}
.fx-rp .fol h2{font-size:24px;letter-spacing:-.03em;line-height:1.12;margin-bottom:14px;color:#15121e}.fx-rp .fol .bt+.bt{margin-top:11px}
.fx-rp .fol .r{margin-bottom:14px;padding:13px 15px;border-radius:16px;background:#f0eef7;display:flex;justify-content:space-between;gap:10px;font-weight:600}
@keyframes fx-rp-sobe{from{transform:translateY(60%)}}
@media (min-width:860px){
.fx-rp .pg{display:grid;grid-template-columns:minmax(340px,42%) minmax(0,1fr);min-height:100%}
.fx-rp .cab{position:sticky;top:0;height:100vh;height:100dvh;padding:28px 40px;display:flex;flex-direction:column}
.fx-rp .cab h1{font-size:62px;margin-top:auto}.fx-rp .cid{margin-bottom:auto}.fx-rp .cab h1:has(+[hidden]){margin-bottom:auto}
.fx-rp .lst{padding:14px 44px 0}.fx-rp .mais{padding:26px 44px 34px}.fx-rp .cmo{padding:38px 44px}.fx-rp .pe{padding:16px 44px}.fx-rp .vz{padding:110px 44px 90px}
.fx-rp .fun{align-items:center}.fx-rp .fol{width:400px;border-radius:28px;padding:28px}}
.fx-ck{position:fixed;z-index:99600;top:calc(8px + env(safe-area-inset-top,0px));left:8px;right:8px;margin:0 auto;max-width:440px;display:flex;align-items:center;gap:2px;min-height:48px;padding:0 6px 0 16px;border-radius:16px;background:#15121e;color:#fff;font-size:15px;line-height:1.25;box-shadow:0 10px 30px #15121e59;animation:fx-ck-desce .35s cubic-bezier(.2,.9,.25,1)}
.fx-ck span{color:#fff;margin:8px auto 8px 0;font-size:14.5px;line-height:1.25;text-wrap:balance}
.fx-ck button{min-height:48px;padding:0 10px;color:#fff;font-weight:650}
@keyframes fx-ck-desce{from{transform:translateY(-130%)}}
body:not(:has(#view-auth.active,#view-rastreio-publico.active))>.fx-ck:not(.fixa),body.cliente-app-mode>.fx-ck:not(.fixa){display:none}
@media (prefers-reduced-motion:reduce){.fx-rp .fol,.fx-ck{animation:none}}
.fxs .fx-cpd-total>span{color:var(--ink);font-weight:700}
.fxs .fx-cpd-total>b{font-size:17px;color:var(--brand)}
.fxs .fx-cpd-tempo{display:grid;gap:0;padding-top:14px;border-top:1px solid var(--line)}
.fxs .fx-cpd-passo{position:relative;display:flex;gap:12px;padding:0 0 16px}
.fxs .fx-cpd-passo:last-child{padding-bottom:0}
.fxs .fx-cpd-passo>i{flex:none;width:22px;height:22px;border-radius:50%;border:2px solid var(--line);background:var(--surface);display:grid;place-items:center;color:#fff;z-index:1}
.fxs .fx-cpd-passo:not(:last-child)::before{content:"";position:absolute;left:10px;top:22px;bottom:0;width:2px;background:var(--line)}
.fxs .fx-cpd-passo.feito>i{background:var(--ok);border-color:var(--ok)}
.fxs .fx-cpd-passo.feito:not(:last-child)::before{background:var(--ok)}
.fxs .fx-cpd-passo.atual>i{background:var(--surface);border-color:var(--brand);box-shadow:0 0 0 4px var(--brand-soft)}
.fxs .fx-cpd-passo.atual>i::after{content:"";width:8px;height:8px;border-radius:50%;background:var(--brand)}
.fxs .fx-cpd-passo.atual:not(:last-child)::before{background:var(--line)}
.fxs .fx-cpd-passo b{display:block;font-size:14.5px}
.fxs .fx-cpd-passo:not(.feito) b{color:var(--muted)}
.fxs .fx-cpd-passo small{display:block;font-size:12.5px;color:var(--muted);margin-top:2px}
.fxs .coin-hero{position:relative;overflow:hidden}
.fxs .coin-hero>*:not(.float-coin){position:relative;z-index:1}
.fxs .coin-hero .float-coin{position:absolute;z-index:0;pointer-events:none;line-height:0}
.fxs .fx-rd-mapa-vazio,.fxs .fx-rd-cancelada .fx-rd-mapa,.fxs .fx-rd-cancelada .fx-rd-resumo-card,.fxs .fx-rd-cancelada #rota-detalhe-coleta-aviso{display:none!important}
.fxs .fx-rd-cancelada .fx-rd-mapa-vazio{display:block!important}
.fxs .fx-rd-canc-card{padding:4px 16px}
.fxs .fx-rd-canc>span{min-width:0}
.fxs .fx-rd-canc>span b{display:block;color:var(--ink);overflow-wrap:anywhere}
.fxs .fx-rd-canc>span small{display:block;margin-top:2px;color:var(--muted)}
.fxs .fx-rd-resumo-card{background:var(--surface);border:1px solid var(--line);border-radius:20px;box-shadow:var(--shadow);overflow:hidden}
.fxs .fx-rd-resumo-cab{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:12px;padding:14px 14px;cursor:pointer}
.fxs .fx-rd-resumo-tile{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;flex:none;color:#fff;background:linear-gradient(135deg,var(--brand),color-mix(in srgb,var(--brand) 60%,#ff7ab6))}
.fxs .fx-rd-resumo-chev{width:30px;height:30px;border-radius:99px;display:grid;place-items:center;flex:none;background:var(--surface-2);color:var(--muted);transition:transform .2s}
.fxs .fx-rd-resumo-card.aberto .fx-rd-resumo-chev{transform:rotate(180deg)}
.fxs .fx-rd-stats{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--line)}
.fxs .fx-rd-stat{padding:12px 12px 14px;min-width:0;display:flex;flex-direction:column;gap:2px}
.fxs .fx-rd-stat:not(:nth-child(3n)){border-right:1px solid var(--line)}
.fxs .fx-rd-stat:nth-child(-n+3){border-bottom:1px solid var(--line)}
.fxs .fx-rd-stat-ic{width:26px;height:26px;border-radius:9px;display:grid;place-items:center;background:color-mix(in srgb,var(--brand) 12%,transparent);color:var(--brand);margin-bottom:6px}
.fxs .fx-rd-stat small{font-size:11.5px;color:var(--muted)}
.fxs .fx-rd-stat b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fxs #rota-detalhe-prev[disabled],.fxs #rota-detalhe-next[disabled]{opacity:.35}
.fxs .fx-sheet-anim{transition:transform .3s cubic-bezier(.2,.9,.25,1),opacity .2s;animation:none}
.fxs .perfil-veiculo-group[style*="display: block"]{display:block!important}
/* Conteúdo de Ajuda/Suporte/LGPD/Sobre (HTML do app) com o visual do protótipo */
.fxs #info-perfil-body .info-card{display:block;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px;box-shadow:var(--shadow);margin-top:12px}
.fxs #info-perfil-body .info-card:first-child{margin-top:4px}
.fxs #info-perfil-body h4{display:block;font-size:16px;font-weight:650;margin:0 0 10px;letter-spacing:-.01em}
.fxs #info-perfil-body p{display:block;font-size:14px;line-height:1.5;color:var(--ink-2);margin:0 0 8px}
.fxs #info-perfil-body ul{display:block;margin:0;padding:0;list-style:none}
.fxs #info-perfil-body li{display:block;font-size:14px;line-height:1.5;color:var(--ink-2);padding:10px 0;border-top:1px solid var(--line)}
.fxs #info-perfil-body li:first-child{border-top:0;padding-top:0}
.fxs #info-perfil-body li strong{display:block;color:var(--ink);font-weight:650}
.fxs #info-perfil-body .admin-subtle{color:var(--muted);font-size:13.5px}
.fxs #info-perfil-body a{color:var(--brand);font-weight:600;text-decoration:none}
.fxs #info-perfil-body select,.fxs #info-perfil-body textarea{display:block;width:100%;border-radius:16px;border:1.5px solid var(--line);background:var(--surface);padding:14px 16px;font:inherit;font-size:15px;color:var(--ink);margin:0 0 10px;outline:0}
.fxs #info-perfil-body select{height:52px;padding:0 14px}
.fxs #info-perfil-body input[type=file]{display:block;width:100%;font-size:13px;color:var(--muted);margin:0 0 12px}
.fxs #info-perfil-body .btn-main{display:flex;align-items:center;justify-content:center;gap:8px;width:100%!important;height:48px;border-radius:15px;border:0;font:inherit;font-weight:650;font-size:15px;color:#fff;background:linear-gradient(180deg,var(--bt1,var(--brand-2)),var(--bt2,var(--brand)))!important;box-shadow:0 10px 28px -10px var(--brand)!important;cursor:pointer;margin-top:4px}
.fxs #info-perfil-body input[type=file]::file-selector-button{border:1.5px solid var(--line);background:var(--surface-2);color:var(--ink);border-radius:10px;padding:8px 12px;font:inherit;font-size:13px;font-weight:600;margin-right:10px;cursor:pointer}
.fxs #info-perfil-body .suporte-chamado-card{display:block;padding:12px 0;border-top:1px solid var(--line);font-size:14px}
.fxs #info-perfil-body .suporte-chamado-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
.fxs #info-perfil-body .status-chip{display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:8px;font-size:12px;font-weight:600;background:var(--brand-soft);color:var(--brand)}
.fxs #info-perfil-body .suporte-resposta{display:block;margin-top:8px;padding:10px 12px;border-radius:12px;background:var(--ok-soft);font-size:13.5px}
.fxs #info-perfil-body .suporte-status{color:var(--ok-txt);font-weight:600;font-size:13.5px}
.fxs .fx-btn-row{display:flex;width:100%;text-align:left;background:none;cursor:pointer}
.fxs .list .fx-btn-row+.fx-btn-row{border-top:1px solid var(--line)}
.fxs .center>.tile{margin-left:auto;margin-right:auto}
.fxs #info-perfil-body .btn-main[onclick*="Exclusao"]{background:var(--danger-soft,#fde8e8)!important;color:var(--danger)!important;box-shadow:none!important}
/* cabeçalho fixo nos painéis */
.fxs .sheet>.sheet-h{position:sticky;top:-8px;z-index:6;background:var(--surface);margin:-8px -22px 14px;padding:20px 22px 12px;border-radius:32px 32px 0 0}
.fxs .sheet>.sheet-h.fx-preso{box-shadow:0 1px 0 var(--line)}
/* Novo pedido: tipo de envio (seletor) e prazo (cartões) com formatos diferentes */
.fxs .fx-seg-fluxo button{display:flex;align-items:center;justify-content:center;gap:9px;height:56px;text-align:left;cursor:pointer;border:0;background:none;font:inherit;color:var(--muted)}
.fxs .fx-seg-fluxo button span{display:flex;flex-direction:column;line-height:1.15}
.fxs .fx-seg-fluxo button b{font-size:14.5px;font-weight:650}
.fxs .fx-seg-fluxo button small{font-size:11.5px;font-weight:500;color:var(--muted)}
.fxs .fx-seg-fluxo button.active{background:var(--surface);color:var(--brand);box-shadow:var(--shadow)}
.fxs .fx-seg-fluxo button.active b{color:var(--ink)}
.fxs .fx-prazo{position:relative;display:flex;flex-direction:column;gap:2px;padding:14px;border-radius:18px;border:1.5px solid var(--line);background:var(--surface);cursor:pointer;transition:.15s}
.fxs .fx-prazo.active{border-color:var(--brand);background:var(--brand-soft)}
.fxs .fx-prazo-ic{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;margin-bottom:8px}
.fxs .fx-prazo-t{font-size:18px;font-weight:750;letter-spacing:-.02em;color:var(--ink)}
.fxs .fx-prazo-n{font-size:13px;font-weight:600;color:var(--muted)}
.fxs .fx-prazo-ck{position:absolute;top:12px;right:12px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--brand);color:#fff;opacity:0;transition:.15s}
.fxs .fx-prazo.active .fx-prazo-ck{opacity:1}
/* Novo pedido · transporte, revisão e pedido solicitado */
.fxs .fx-tr-hero{display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:20px;background:linear-gradient(135deg,var(--brand-soft),var(--surface));border:1px solid var(--line)}
.fxs .fx-tr-hero-ic{display:grid;place-items:center;width:40px;height:40px;border-radius:13px;background:var(--brand);color:#fff;flex:none}
.fxs .fx-tr-hero .row-m small{display:block;font-size:12px;color:var(--muted)}
.fxs .fx-tr-hero .row-m b{display:block;font-size:16px;font-weight:700}
.fxs .fx-veic-list{display:flex;flex-direction:column;gap:10px}
.fxs .fx-veic-list .veiculo-item{border-radius:18px;padding:14px;border:1.5px solid var(--line);background:var(--surface);cursor:pointer;transition:.15s}
.fxs .fx-veic-list .veiculo-item.active{border-color:var(--brand);background:var(--brand-soft);box-shadow:0 10px 26px -16px var(--brand)}
.fxs .fx-veic-list .veiculo-item.disabled{opacity:.45;cursor:not-allowed;filter:grayscale(1)}
.fxs .fx-veic-list .veiculo-item.skeleton .veiculo-preco{color:transparent;background:var(--surface-2);border-radius:8px;min-width:64px}
.fxs .fx-rv-route{padding:16px}
.fxs .fx-rv-stop{display:flex;gap:12px;align-items:flex-start}
.fxs .fx-rv-stop small{display:block;font-size:12px;color:var(--muted)}
.fxs .fx-rv-stop b{display:block;font-size:14.5px;font-weight:650;line-height:1.35;white-space:normal;overflow:visible}
.fxs .fx-rv-stop small{white-space:normal}
.fxs .fx-rv-dot{display:grid;place-items:center;width:32px;height:32px;border-radius:11px;flex:none}
.fxs .fx-rv-dot-a{background:var(--surface-2);color:var(--ink)}
.fxs .fx-rv-dot-b{background:var(--brand);color:#fff}
.fxs .fx-rv-line{width:0;height:20px;margin:4px 0 4px 15px;border-left:2px dashed var(--line)}
.fxs .fx-rv-chips{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
.fxs .fx-rv-chip{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:16px;background:var(--surface-2);color:var(--brand)}
.fxs .fx-rv-chip small{display:block;font-size:11.5px;color:var(--muted)}
.fxs .fx-rv-chip b{display:block;font-size:15px;color:var(--ink)}
.fxs .fx-rv-total{display:flex;align-items:center;justify-content:space-between;margin-top:12px;padding:18px 20px;border-radius:22px;color:#fff;background:linear-gradient(135deg,var(--brand-2),var(--brand));box-shadow:0 16px 34px -18px var(--brand)}
.fxs .fx-rv-total small{display:block;font-size:13px;opacity:.85}
.fxs .fx-rv-total b{display:block;font-size:28px;font-weight:800;letter-spacing:-.03em}
.fxs .fx-rv-total-ic{display:grid;place-items:center;width:46px;height:46px;border-radius:15px;background:#ffffff26}
.fxs .fx-ok-hero{padding-top:18px}
.fxs .fx-ok-ring{width:104px;height:104px;margin:0 auto;border-radius:50%;display:grid;place-items:center;background:var(--ok-soft);animation:fxPop .5s cubic-bezier(.2,.9,.25,1.3)}
.fxs .fx-ok-ring span{display:grid;place-items:center;width:74px;height:74px;border-radius:50%;background:var(--ok);color:#fff;box-shadow:0 14px 30px -12px var(--ok)}
@keyframes fxPop{from{transform:scale(.6);opacity:0}}
.fxs .fx-code{display:flex;align-items:center;gap:12px;padding:14px 16px}
.fxs .fx-code .row-m{flex:1}
.fxs .fx-code small{display:block;font-size:12.5px;line-height:1.4;white-space:normal;overflow:visible}
.fxs .fx-code b.mono{display:block;font-size:26px;font-weight:750;letter-spacing:.14em;margin:2px 0}
.fxs .fx-code .ab-btn.fx-copiado{background:var(--ok);color:#fff;border-color:var(--ok)}
.fxs .fx-next{display:flex;gap:12px;align-items:flex-start;padding:11px 0;border-top:1px solid var(--line)}
.fxs .fx-next:first-child{border-top:0}
.fxs .fx-next>span{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;flex:none;font-size:12px;font-weight:700;background:var(--surface-2);color:var(--muted)}
.fxs .fx-next.done>span{background:var(--ok);color:#fff}
.fxs .fx-next b{display:block;font-size:14px;font-weight:650}
.fxs .fx-next small{display:block;font-size:12.5px;color:var(--muted)}
/* Login com Google */
.fxs .fx-ou{display:flex;align-items:center;gap:12px;margin:16px 0;color:var(--muted);font-size:13px}
.fxs .fx-ou::before,.fxs .fx-ou::after{content:"";flex:1;height:1px;background:var(--line)}
.fxs .fx-btn-google{display:flex;align-items:center;justify-content:center;gap:10px;background:var(--surface);color:var(--ink);border:1.5px solid var(--line);box-shadow:none;font-weight:600}
.fxs .fx-btn-google:active{background:var(--surface-2)}
/* Início do entregador (protótipo ent-inicio): topo escuro com mapa + painel escuro */
html{--eh-bg:#ece9f7;--eh-sheet:#f5f4fa;--eh-vidro:#ffffffd9;--eh-vidro-l:#1a153014;--eh-card:#fff;--eh-suave:#ebe8f5;--eh-link:#6a3df0;--eh-grab:#1a153022;--eh-ponto:#1a153033;--eh-txt:#1a1530;--eh-sub:#6f6a85;--eh-sombra:0 -16px 40px -24px #1a153055;--eh-esq:#1a15300a}
html[data-theme="dark"]{--eh-bg:#121019;--eh-sheet:#17141f;--eh-vidro:#ffffff14;--eh-vidro-l:#ffffff18;--eh-card:#ffffff0a;--eh-suave:#ffffff12;--eh-link:#b9a6ff;--eh-grab:#ffffff22;--eh-ponto:#ffffff33;--eh-txt:#fff;--eh-sub:#bdb6d6;--eh-sombra:0 -16px 40px -16px #0008;--eh-esq:#ffffff0d}
[data-theme="dark"] .fxs.fx-ent-home{--ink:#f3f1f9;--muted:#9a95b0;--line:#ffffff14;--surface:#221e2d;--surface-2:#ffffff0d;--surface-3:#ffffff1f}
html:not([data-theme="dark"]) .fxs .fx-so-escuro,html[data-theme="dark"] .fxs .fx-so-claro{display:none}
html:not([data-theme="dark"]) .fxs.fx-ent-home .btn-glass{background:var(--surface);color:var(--ink);border-color:var(--line)}
html:not([data-theme="dark"]) .fxs .fx-ent-oferta:not(.is-top){box-shadow:0 6px 18px -12px #1a153040}
.fxs.fx-ent-home{background:var(--eh-bg)!important;color:var(--ink);min-height:100vh;padding:0!important;margin:0 auto}
#view-dash-entregador:has(.fx-ent-home){padding:0!important;background:var(--eh-bg)}
.fxs .fx-ent-top{position:relative;height:250px;overflow:hidden}
.fxs .fx-ent-map{position:absolute;inset:0}
.fxs .fx-ent-map svg{width:100%;height:100%;display:block}
.fxs .fx-ent-top-fade{position:absolute;inset:0;background:linear-gradient(var(--eh-bg) 0%,transparent 45%,transparent 70%,var(--eh-bg) 100%);pointer-events:none}
.fxs .fx-ent-bar{position:absolute;z-index:2;left:16px;right:16px;top:calc(env(safe-area-inset-top,0px) + 14px);display:flex;align-items:center;justify-content:space-between}
.fxs .fx-ent-chip{display:flex;align-items:center;gap:10px;padding:5px 14px 5px 5px;border-radius:99px;border:1px solid var(--eh-vidro-l);background:var(--eh-vidro);backdrop-filter:blur(14px);color:var(--eh-txt);cursor:pointer;font:inherit}
.fxs .fx-ent-chip small{display:block;font-size:11.5px;color:var(--eh-sub);text-align:left}
.fxs .fx-ent-chip b{display:block;font-size:15px;text-align:left}
.fxs .fx-ent-bell{background:var(--eh-vidro)!important;border-color:var(--eh-vidro-l)!important;color:var(--eh-txt)!important}
.fxs .fx-ent-online{position:absolute;z-index:2;left:50%;top:calc(env(safe-area-inset-top,0px) + 74px);translate:-50% 0;display:flex;align-items:center;gap:10px;padding:9px 16px;border-radius:99px;background:var(--eh-vidro);border:1px solid var(--eh-vidro-l);backdrop-filter:blur(14px);font-weight:650;font-size:14px;color:var(--eh-txt);white-space:nowrap}
.fxs .fx-ent-sheet{position:relative;z-index:3;margin-top:-34px;padding:8px 18px 120px;border-radius:30px 30px 0 0;background:var(--eh-sheet);box-shadow:var(--eh-sombra)}
.fxs .fx-ent-sheet .grab{width:40px;height:5px;border-radius:9px;background:var(--eh-grab);margin:4px auto 16px}
.fxs .fx-ent-meta-head{display:flex;align-items:baseline;gap:8px}
.fxs .fx-ent-meta-head b{font-size:16px;font-weight:700}
.fxs .fx-ent-meta-head span{font-size:13px;color:var(--muted);flex:1}
.fxs .fx-ent-meta-head button,.fxs .fx-ent-link{border:0;background:none;color:var(--eh-link);font:inherit;font-size:13px;font-weight:650;cursor:pointer;padding:0}
.fxs .fx-ent-prog{height:5px;border-radius:9px;background:#ffffff14;overflow:hidden;margin-top:10px}
.fxs .fx-ent-prog i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#8b6bff,#6a3df0)}
.fxs .fx-ent-prog-lg{height:8px}
.fxs .fx-ent-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:14px}
.fxs .fx-ent-stats div{padding:10px 8px;border-radius:14px;background:var(--eh-card);text-align:center}
.fxs .fx-ent-stats small{display:block;font-size:11px;color:var(--muted)}
.fxs .fx-ent-stats b{display:block;font-size:14.5px;font-weight:700;margin-top:2px;white-space:nowrap}
.fxs.fx-ent-home .sec h2{color:var(--ink)}
.fxs .fx-ent-ativa{display:block;width:100%;text-align:left;border:0;border-radius:20px;padding:14px;margin-bottom:10px;color:#fff;font:inherit;cursor:pointer;background:linear-gradient(135deg,#6a3df0,#4a1fd0);box-shadow:0 14px 30px -14px #6a3df0}
.fxs .fx-ent-ativa-v{font-size:22px;letter-spacing:-.03em}
.fxs .fx-ent-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;margin-top:8px;font-size:12.5px;color:#ddd5ff}
.fxs .fx-ent-ativa .fx-ent-prog{background:#ffffff2e}
.fxs .fx-ent-ativa .fx-ent-prog i{background:#fff}
.fxs .fx-ent-od{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;font-size:12px;color:#ddd5ff}
.fxs .fx-ent-od span{display:flex;align-items:center;gap:5px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.fxs .fx-ent-list{display:flex;flex-direction:column;gap:8px}
.fxs .fx-ent-rec{display:flex;align-items:center;gap:12px;width:100%;border:0;border-radius:18px;padding:12px 14px;background:var(--eh-card);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.fxs .fx-ent-rec-ic{display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:var(--eh-suave);color:var(--eh-link);flex:none}
.fxs .fx-ent-rec .row-m small{display:block;font-size:12px;color:var(--muted)}
.fxs .fx-ent-rec-v{font-size:15px}
.fxs .fx-ent-vazio{padding:16px;border-radius:18px;border:1px dashed var(--eh-grab);text-align:center;font-size:13px;color:var(--muted)}
.fxs .fx-ent-cta{width:100%;background:#ffffff12!important;color:#fff!important;border:1px solid #ffffff18!important;box-shadow:none!important}
.fxs.fx-ent-home .taxas-receber-card{border-radius:18px;overflow:hidden}
.fxs button.fx-ent-online{cursor:pointer;font:inherit;font-weight:650;font-size:14px;padding:7px 8px 7px 16px}
.fxs .fx-ent-online .tg{margin-left:2px}
.fxs .fx-ent-online.is-off{color:var(--eh-sub)}
.fxs .fx-off-dot{width:8px;height:8px;border-radius:9px;background:#8a849e}
/* Início do entregador v2: 3 números, banners em carrossel, rotas perto */
.fxs .fx-ent-stats3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;border:0;background:none;padding:0;color:inherit;font:inherit;text-align:left;cursor:pointer}
.fxs .fx-ent-stats3 small{display:block;font-size:12.5px;color:var(--muted)}
.fxs .fx-ent-stats3 b{display:block;font-size:22px;font-weight:750;letter-spacing:-.02em;margin-top:2px}
.fxs .fx-ent-banners{margin-top:16px}
.fxs .fx-meta-top{position:relative}
.fxs .fx-meta-top.tem::before{content:"";position:absolute;inset:-2px;border-radius:inherit;padding:3px;background:conic-gradient(var(--ok) calc(var(--p)*1%),var(--line) 0);-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.fxs.fx-ent-home .rastreio-pub-banners{display:flex!important;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;aspect-ratio:auto!important;max-height:none!important;height:auto!important;border-radius:0!important;background:none!important;scrollbar-width:none;margin:0 -18px!important;padding:0 18px!important;scroll-padding:0 18px;width:auto!important;max-width:none!important}
.fxs.fx-ent-home .rastreio-pub-banners.hidden{display:none!important}
.fxs.fx-ent-home .rastreio-pub-banners::-webkit-scrollbar{display:none}
.fxs.fx-ent-home .rastreio-pub-banner-item{position:relative!important;inset:auto!important;flex:0 0 82%;opacity:1!important;visibility:visible!important;transform:none!important;scroll-snap-align:start;border-radius:20px;overflow:hidden;aspect-ratio:2.4/1;display:block;box-shadow:0 12px 26px -16px #000}
.fxs.fx-ent-home .rastreio-pub-banners .rastreio-pub-banner-item:only-child{flex-basis:100%}
.fxs.fx-ent-home .rastreio-pub-banner-item img{width:100%;height:100%;object-fit:cover;display:block}
.fxs.fx-ent-home .rastreio-pub-banner-item::after{content:"PATROCINADO";position:absolute;top:10px;right:10px;padding:3px 8px;border-radius:7px;background:#000000a6;color:#fff;font-size:10px;font-weight:700;letter-spacing:.04em}
.fxs .fx-dots{display:flex;justify-content:center;gap:5px;margin-top:10px;min-height:6px}
.fxs .fx-dots i{width:6px;height:6px;border-radius:9px;background:var(--eh-ponto);transition:.25s}
.fxs .fx-dots i.on{width:18px;background:#8b6bff}
.fxs .fx-bd-glass{display:inline-flex;align-items:center;gap:6px;background:var(--eh-suave);color:var(--eh-txt);border:1px solid var(--line)}
.fxs .fx-ent-oferta{display:block;width:100%;text-align:left;border:0;border-radius:20px;padding:14px;margin-bottom:10px;font:inherit;cursor:pointer;background:var(--eh-card);color:var(--ink)}
.fxs .fx-ent-oferta.is-top{color:#fff;background:linear-gradient(135deg,#6a3df0,#4a1fd0);box-shadow:0 14px 30px -14px #6a3df0}
.fxs .fx-ent-oferta-v{font-size:18px;letter-spacing:-.02em}
.fxs .fx-ent-oferta.is-top .fx-ent-oferta-v{font-size:22px;letter-spacing:-.03em}
.fxs .fx-ent-oferta:not(.is-top) .fx-ent-meta{color:var(--muted)}
.fxs .fx-ent-skel{height:74px;border-radius:20px;margin-bottom:10px;background:linear-gradient(90deg,var(--eh-esq),var(--eh-suave),var(--eh-esq));background-size:200% 100%;animation:fxSkel 1.2s infinite}
@keyframes fxSkel{to{background-position:-200% 0}}
.fxs .fx-bd-glass::before{display:none!important}
html:has(#view-dash-entregador.active .fx-ent-home),body:has(#view-dash-entregador.active .fx-ent-home){background:var(--eh-bg)!important}
.container:has(#view-dash-entregador.active .fx-ent-home){background:var(--eh-bg)!important}
.fxs.fx-ent-home .rastreio-pub-banners::after{display:none!important}
.fxs .fx-oferta .fx-bd-glass{background:#ffffff12;color:#fff;border-color:#ffffff14}
.fxs .fx-dlg-campo{display:block;width:100%;padding:13px 14px;border-radius:16px;border:1.5px solid var(--line);background:var(--surface-2);color:var(--ink);font:inherit;font-size:16px;outline:0;resize:none}
.fxs .fx-dlg-campo:focus{border-color:var(--brand)}
.fxs .fx-prob{margin-top:14px;padding:12px 14px;border-radius:16px;background:var(--amber-soft);color:var(--ink)}
.fxs .fx-prob-t{display:flex;align-items:center;gap:7px;font-size:14px}
.fx-prob-t svg,.fx-prob-sinal{color:#d97706}
.fx-prob-sinal{display:grid}
.fxs .fx-prob-i{margin-top:8px;font-size:13.5px;line-height:1.4;overflow-wrap:anywhere}
.fxs .fx-prob-i small{display:block;margin-top:2px;font-size:12px;color:var(--muted)}
.fxs .fx-coleta-campos{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
.fxs .fx-coleta-campos label{font-size:12.5px;color:var(--muted)}
.fxs .fx-coleta-campos .fx-dlg-campo{margin-top:5px;height:50px;background:var(--surface)}
.fxs .fx-mk-agenda{background:var(--brand-soft);color:var(--brand)}
.fxs .fx-oferta-bairros{line-height:1.5;overflow-wrap:anywhere}
.fxs .fx-oferta-bairros b{color:#c9c4dc;font-weight:650}
.fxs .fx-oferta-agenda{display:flex;align-items:center;gap:5px;margin-top:5px;font-size:13px;font-weight:650;color:#ffb020}
.fxs .fx-ent-volume{display:inline-flex;align-items:center;gap:5px;margin-top:6px;padding:4px 9px;border-radius:9px;background:var(--amber-soft);color:var(--amber-txt);font-size:12.5px;font-weight:650}
/* Folhas do Financeiro (saque, chave…): a barra de abas cobria o botão em tela baixa */
html body:has(.fx-folha:not(.hidden)) #main-nav#main-nav#main-nav{display:none!important}
/* Rotas disponíveis do entregador (protótipo ent-mkt) */
.fxs .fx-mkt-ordens{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.fxs .fx-mkt-ordens .opt{margin:0!important;padding:12px;gap:9px;font:inherit;font-size:13.5px;font-weight:600;color:var(--ink);text-align:left}
.fxs .fx-mkt-ordens .opt:last-child{grid-column:1/-1}
.fxs .fx-mkt-chave{border:0;background:none;padding:8px 0 8px 8px;cursor:pointer;flex:none;width:auto}
.fxs .fx-mkt-chave .tg{display:block}
#fx-mkt-filtros .sheet-h{min-height:76px}
#fx-mkt-filtros .fx-mkt-raio-in{-webkit-appearance:none;appearance:none;display:block;width:100%;height:34px;margin:6px 0 0;padding:0;border:0;background:none;cursor:pointer}
#fx-mkt-filtros .fx-mkt-raio-in::-webkit-slider-runnable-track{height:4px;border-radius:9px;background:linear-gradient(90deg,var(--brand) var(--p,100%),var(--surface-3) var(--p,100%))}
#fx-mkt-filtros .fx-mkt-raio-in::-moz-range-track{height:4px;border-radius:9px;background:linear-gradient(90deg,var(--brand) var(--p,100%),var(--surface-3) var(--p,100%))}
#fx-mkt-filtros .fx-mkt-raio-in::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-10px;border-radius:99px;background:#fff;border:3px solid var(--brand);box-shadow:var(--shadow)}
#fx-mkt-filtros .fx-mkt-raio-in::-moz-range-thumb{width:18px;height:18px;border-radius:99px;background:#fff;border:3px solid var(--brand)}
#fx-mkt-filtros .fx-mkt-raio-in:disabled{opacity:.45;cursor:default}
.fxs.fx-mkt .mk-bar .chip{min-width:0;padding-left:12px;padding-right:12px}
.fxs.fx-mkt .mk-bar .view-tg{flex:none}
.fxs .fx-mkt-gps{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border-radius:14px;background:color-mix(in srgb,var(--brand) 8%,var(--surface));font-size:13px;line-height:1.35}
.fxs [hidden]{display:none!important}
.fxs .fx-mkt-gps .link{border:0;background:none;padding:8px 0;font:inherit;font-weight:650;color:var(--brand);cursor:pointer;flex:none}
.fxs .stepper .fx-mkt-max{width:46px;font-size:14px}
.fxs .fx-mkt-ver{position:sticky;bottom:0;z-index:5}
.fxs #fx-mkt-total .link{border:0;background:none;padding:0 0 0 6px;font:inherit;font-weight:650;color:var(--brand);cursor:pointer}
.fxs #fx-mkt-filtros .link,#fx-mkt-filtros .link{border:0;background:none;font:inherit;font-weight:650;color:var(--brand);cursor:pointer;padding:8px}
#fx-mkt-filtros{z-index:20001!important}
.fxs.fx-mkt .chip em[hidden]{display:none}
.fxs.fx-mkt .chip.on em{background:#ffffff33;color:inherit}
.fxs .fx-mkt-cidades{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.fxs .fx-mkt-sel{position:relative;display:flex;align-items:center;gap:7px;height:42px;padding:0 12px;border-radius:14px;background:var(--surface);border:1.5px solid var(--line);color:var(--brand);min-width:0}
.fxs .fx-mkt-sel select{flex:1;min-width:0;border:0;outline:0;background:none;font:inherit;font-size:13.5px;font-weight:600;color:var(--ink);appearance:none;-webkit-appearance:none;cursor:pointer;text-overflow:ellipsis}
.fxs .fx-mkt-sel>.ic:last-child{color:var(--muted);pointer-events:none}
.fxs .fx-mkt .chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
.fxs .fx-mkt-cid-opcoes{display:flex;flex-wrap:wrap;gap:8px}
.fxs #fx-mkt-cid .sec h2{display:flex;align-items:center;gap:6px}
.fxs #fx-mkt-filtros-chip{flex:none}
.fxs #fx-mkt-cid-chip{flex:1 1 auto;justify-content:center}
.fxs.fx-mkt .mk-bar #fx-mkt-cid-chip,.fxs.fx-mkt .mk-bar #fx-mkt-filtros-chip{padding-left:10px;padding-right:10px;gap:5px}
@media (max-width:374px){.fxs.fx-mkt .mk-bar .chip{font-size:12.5px}.fxs.fx-mkt .mk-bar{gap:6px}}
.fxs #fx-mkt-cid-chip span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fxs .fx-mkt .chip{display:inline-flex;align-items:center;gap:6px;flex:none;cursor:pointer}
.fxs .fx-mkt-ordem{background:var(--ink)!important;color:var(--bg)!important;border-color:var(--ink)!important}
.fxs .fx-mk-logo{width:40px;height:40px;border-radius:13px;object-fit:cover;flex:none;background:var(--surface-2)}
.fxs .mk-tag.fx-mk-flash{background:var(--amber-soft);color:#b45309}
.fxs .mk-tag.fx-mk-coleta{background:var(--brand-soft);color:var(--brand)}
.fxs .fx-mkt-list .buscar-empty{padding:28px 16px;text-align:center;color:var(--muted);font-size:14px;border:1px dashed var(--line);border-radius:18px}
.fxs.fx-mkt{padding-bottom:110px}
.fxs .fx-mk-i{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.fxs .mk-m .fx-mk-i .ic{margin-right:0}
.fxs .fx-mkt-vazio{padding:16px;border-radius:18px;border:1px dashed var(--line);text-align:center;font-size:13px;color:var(--muted)}
.fxs .fx-mkt .cap{cursor:pointer;margin-top:2px}
.fxs .fx-mkt .chip em{font-style:normal;font-size:12px;font-weight:700;padding:1px 6px;border-radius:7px;background:var(--surface-2)}
/* Barra do entregador: Início · Rotas · Chat · Carteira · Perfil (Chat a pedido do dono; o protótipo tem 4 itens) */
body:not(.usuario-entregador) #main-nav .fx-nav-carteira{display:none!important}
body.usuario-entregador #main-nav [data-nav-target="view-rotas"]{display:none!important}
body.usuario-entregador #main-nav [data-nav-target="view-dash-loja"]{order:1}
body.usuario-entregador #main-nav [data-nav-target="view-buscar"]{order:2}
body.usuario-entregador #main-nav #nav-chat{order:3}
body.usuario-entregador #main-nav .fx-nav-carteira{order:4}
body.usuario-entregador #main-nav [data-nav-target="view-perfil"]{order:5}
body.usuario-entregador:has(#view-rotas.active) #main-nav [data-nav-target="view-buscar"],body.usuario-entregador:has(#view-chat.active) #main-nav [data-nav-target="view-dash-loja"]{color:#fff}
body.usuario-entregador:has(#view-rotas.active) #main-nav [data-nav-target="view-buscar"] svg,body.usuario-entregador:has(#view-rotas.active) #main-nav [data-nav-target="view-buscar"] svg *{stroke:#ffb020!important}
/* Rotas em mapa (protótipo ent-mkt-mapa) */
.fxs.fx-mkt-mapa{position:fixed;inset:0;z-index:40;background:#121019;display:flex;justify-content:center;--ink:#f3f1f9;--muted:#9a95b0;--line:#ffffff14;--surface:#221e2d;--surface-2:#ffffff0d}
.fxs .fx-mkt-mapa-in{position:relative;width:100%;max-width:430px;height:100%;overflow:hidden}
.fxs.fx-mkt-mapa .map-full svg{width:100%;height:100%;display:block}
.fxs .fx-mkt-raio{position:absolute;left:0;top:0;z-index:2;pointer-events:none}
.fxs.fx-mkt-mapa button.cluster{border:0;font-family:inherit;padding:0}
.fxs .fx-mkt-mapa-top{position:absolute;z-index:6;left:14px;right:14px;top:calc(env(safe-area-inset-top,0px) + 14px)}
.fxs .fx-seg-escuro{background:#17141fdd!important;backdrop-filter:blur(12px)}
.fxs .fx-seg-escuro button{color:#b8b3c9}
.fxs .fx-seg-escuro button.on{background:#fff!important;color:#15121e!important}
.fxs .fx-chip-escuro{background:#17141fdd!important;color:#fff!important;border-color:#ffffff1a!important;backdrop-filter:blur(12px);display:inline-flex;align-items:center;gap:6px}
.fxs .fx-tg-escuro{background:#17141fdd!important}
.fxs .fx-tg-escuro button{color:#b8b3c9!important;border:0;background:none;cursor:pointer}
.fxs .fx-tg-escuro button.on{background:#fff!important;color:#15121e!important}
.fxs .fx-mkt-mapa-baixo{position:absolute;z-index:6;left:0;right:0;bottom:calc(104px + env(safe-area-inset-bottom,0px));padding:0 20px}
.fxs .fx-mkt-mapa-tit{color:#fff;margin-bottom:10px}
.fxs .fx-mkt-mapa-tit b{font-size:16px}
.fxs .fx-mkt-mapa-tit span{color:#b8b3c9;font-size:12px;white-space:nowrap;display:flex;gap:4px;align-items:center}
.fxs.fx-mkt-mapa .hscroll .mk{flex:0 0 86%;scroll-snap-align:start;margin-top:0!important;background:#221e2d;border-color:#ffffff14;color:#f3f1f9}
.fxs .fx-mkt-mapa-vazio{padding:16px;border-radius:18px;background:#17141fdd;color:#b8b3c9;text-align:center;font-size:13.5px}
/* Detalhe da rota para aceitar (protótipo m-oferta) */
.fxs.fx-oferta-wrap{position:fixed;inset:0;z-index:12500;display:flex;justify-content:center}
.fxs.fx-oferta-wrap .scrim{position:fixed}
.fxs .fx-oferta{position:fixed;left:0;right:0;bottom:0;margin:0 auto;translate:none;width:100%;max-width:430px;max-height:94vh;padding-bottom:calc(26px + env(safe-area-inset-bottom,0px))}
.fxs .fx-oferta .grab{width:40px;height:5px;border-radius:9px;background:#ffffff22;margin:2px auto 14px}
.fxs .fx-oferta-v{font-size:52px;font-weight:780;letter-spacing:-.055em;line-height:1.1}
.fxs .fx-oferta-v span{font-size:26px;color:#9a95b0}
.fxs .fx-oferta .map-wrap{border-radius:20px;overflow:hidden;position:relative}
.fxs .fx-oferta .map-wrap svg{width:100%;height:100%;display:block}
.fxs .fx-oferta-box{gap:12px;padding:12px;border-radius:16px;background:#ffffff0a;align-items:center}
.fxs .fx-oferta-logo{position:relative;overflow:hidden}
.fxs .fx-oferta-logo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#fff}
.fxs .fx-oferta-chips{display:flex;flex-wrap:wrap;gap:6px}
.fxs .fx-oferta-chips span{display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:9px;background:#ffffff0d;color:#c9c4dc;font-size:12px;font-weight:600}
.fxs .fx-tag-oferta{display:inline-flex;align-items:center;height:24px;padding:0 8px;border-radius:8px;font-size:11.5px;font-weight:700}
.fxs .fx-tag-oferta.tag-flash{background:#ffb02026;color:#ffcf6b}
.fxs .fx-tag-oferta.tag-standard{background:#ffffff14;color:#d9d4ec}
.fxs .fx-tag-oferta.tag-coleta{background:#8b5cf633;color:#c9b6ff}
.fxs .fx-oferta .btns{display:flex;gap:10px}
/* Recusar / Aceitar sempre visíveis no rodapé da folha (pedido do dono 2026-12-10) */
.fxs .sheet.fx-oferta{padding-bottom:0!important}
.fxs .fx-oferta .btns{position:sticky;bottom:0;z-index:3;margin:20px -22px 0;padding:14px 22px calc(20px + env(safe-area-inset-bottom,0px));background:linear-gradient(to bottom,#17141f00,#17141f 14px)}
.fxs .fx-mais{position:fixed;left:0;right:0;bottom:0;margin:0 auto;translate:none;width:100%;max-width:430px;max-height:94vh;overflow-y:auto;padding-bottom:0!important}
.fxs .fx-mais .map-wrap{height:170px;border-radius:18px;overflow:hidden;margin-top:12px}
.fxs .fx-mais .sheet-h{position:static}
.fxs .note.red{background:#fdeaea}
.fxs .note.red .ic{color:#d93636}
.fxs .cap.fx-carga{flex-wrap:wrap;gap:10px 12px;cursor:pointer}
.fxs .cap.fx-carga .prog{order:3;width:100%;flex:none}
.fxs .cap.fx-carga .grow{min-width:0}
.fxs .cap.fx-carga b{font-size:14px;letter-spacing:-.01em}
.fxs .fx-mais-cmp{padding:4px 16px}
.fxs .fx-mais-cmp .cmp{grid-template-columns:auto 1fr auto;gap:10px;font-size:13.5px}
.fxs .fx-mais-cmp .cmp b{white-space:nowrap}
.fxs .fx-mais-cmp .cmp em{white-space:nowrap;min-width:62px}
.fxs .fx-mais-cmp .cmp em.neutro{color:var(--muted)}
.fxs .fx-mais-obs{margin:8px 4px 0}
.fxs .fx-mais-leg{display:flex;flex-wrap:wrap;gap:4px 12px;margin:-4px 0 12px;font-size:12px;color:var(--muted)}
.fxs .fx-mais-leg span{display:inline-flex;align-items:center;gap:5px}
.fxs .fx-mais .tl-i{padding-bottom:12px}
.fxs .fx-mais .btns{position:sticky;bottom:0;z-index:3;display:flex;gap:10px;margin:16px -22px 0;padding:14px 22px calc(20px + env(safe-area-inset-bottom,0px));background:var(--surface)}
.fxs .fx-oferta .donut{position:relative;color:#fff}
.fxs .fx-oferta .donut-c{position:absolute;inset:0;display:grid;place-items:center}
/* Perfil do entregador (protótipo ent-perfil) */
.fxs .fx-pe-hero{padding:24px!important;position:relative}
.fxs .fx-pe-cam{position:absolute;right:-4px;bottom:-4px;width:28px;height:28px;border-radius:10px;background:#fff;color:#15121e;display:grid;place-items:center;border:3px solid #6a3df0}
.fxs .fx-pe-insta{display:block;margin-top:2px;font-size:13px;color:#ddd5ff;text-decoration:none}
.fxs .fx-pe-insta:empty{display:none}
.fxs .fx-pe-veic{gap:12px;align-items:center}
.fxs.fx-pe .status-chip{display:inline-flex!important;align-items:center;height:24px;padding:0 9px!important;border-radius:8px!important;font-size:11.5px!important;font-weight:700;background:var(--surface-2)!important;color:var(--muted)!important;margin-right:4px;border:0!important}
.fxs.fx-pe .status-chip.status-concluido{background:var(--ok-soft)!important;color:var(--ok-txt)!important}
.fxs.fx-pe .status-chip.status-cancelado{background:var(--danger-soft)!important;color:var(--danger)!important}
.fxs.fx-pe .status-chip.status-buscando{background:var(--amber-soft)!important;color:#b45309!important}
.fxs.fx-pe{padding-bottom:120px}
.fxs .fx-pe-hero .bd::before{display:none!important}
/* Carteira do entregador: a barra continua visível por cima do financeiro, com Carteira acesa */
body.usuario-entregador:has(#modal-pagamento.is-open) #main-nav{display:grid!important;grid-auto-flow:column;grid-auto-columns:1fr;align-items:center;justify-items:center;padding:0 8px;z-index:20000!important}
body.usuario-entregador:has(#modal-pagamento.is-open) #main-nav .nav-item{color:#8d88a3!important}
body.usuario-entregador:has(#modal-pagamento.is-open) #main-nav .nav-item svg,body.usuario-entregador:has(#modal-pagamento.is-open) #main-nav .nav-item svg *{color:#8d88a3!important;stroke:#8d88a3!important}
body.usuario-entregador:has(#modal-pagamento.is-open) #main-nav .fx-nav-carteira{color:#fff!important}
body.usuario-entregador:has(#modal-pagamento.is-open) #main-nav .fx-nav-carteira svg,body.usuario-entregador:has(#modal-pagamento.is-open) #main-nav .fx-nav-carteira svg *{color:#ffb020!important;stroke:#ffb020!important}
body.usuario-entregador #modal-pagamento .body{padding-bottom:120px!important}
/* Minhas rotas e Histórico do entregador (protótipo ent-minhas-rotas / ent-historico) */
.fxs.fx-minhas{padding-bottom:120px}
.fxs .fx-tabs-rotas button.active{background:var(--surface);color:var(--ink);box-shadow:var(--shadow)}
.fxs .fx-rota-mini{display:block;width:100%;height:100%;text-align:left;padding:14px!important;margin:0!important;font:inherit;color:inherit;cursor:pointer;border-left:0;border-right:0;border-bottom:0}
.fxs .hscroll.fx-rotas-car{margin-top:12px;scroll-padding:0 20px;align-items:stretch;user-select:none}
.fxs .fx-rotas-car::-webkit-scrollbar{display:none}
.fxs .fx-rotas-car>.fx-rota-mini{flex:0 0 48%;width:48%;height:auto;display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch}.fxs .fx-rota-loja{display:flex;gap:4px;white-space:nowrap}.fxs .fx-rota-loja>span{flex:none}.fxs .fx-rota-loja>span:first-child{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.fxs.fx-ent-home .fx-ativas-car{margin:0 -18px -12px;padding:2px 18px 22px;scroll-padding:0 18px;user-select:none}
.fxs .fx-ativas-car::-webkit-scrollbar{display:none}
.fxs .fx-ativas-car>.fx-ent-ativa{flex:0 0 86%;width:86%;margin:0}
.fxs.fx-legal{position:fixed;inset:0;z-index:99500;background:var(--bg);overflow-y:auto;color:var(--ink)}
.fxs.fx-legal .ab{position:sticky;top:0;background:var(--bg);z-index:1;max-width:760px;margin:0 auto}
.fxs .fx-legal-in{max-width:760px;margin:0 auto;padding:4px 20px calc(40px + env(safe-area-inset-bottom,0px));user-select:text}
.fxs .fx-legal-in section{padding:14px 0;border-bottom:1px solid var(--line)}
.fxs .fx-legal-in h2{font-size:15.5px;margin:0 0 4px;letter-spacing:-.01em}
.fxs .fx-legal-in p{margin:0;font-size:14.5px;line-height:1.55;color:var(--ink-2,var(--muted))}
.fxs .fx-otim{flex:none}
.fxs .rdot{display:inline-block;width:10px;height:10px;border-radius:9px}
.fxs.fx-minhas .map-wrap{border-radius:20px;overflow:hidden;position:relative}
.fxs.fx-minhas .map-wrap svg{width:100%;height:100%;display:block}
.fxs .fx-tl-paradas .tl-i{grid-template-columns:28px minmax(0,1fr);align-items:start}
.fxs .fx-tl-paradas .tl-i::before{top:34px;bottom:4px}
.fxs .fx-tl-paradas .tl-d{position:relative;z-index:1;margin-top:3px}
.fxs .fx-parada-cab{display:flex;align-items:center;gap:8px;width:100%;min-height:36px;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.fxs .fx-parada-nome{flex:1;min-width:0}
.fxs .fx-parada-nome b,.fxs .fx-parada-nome small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fxs .fx-parada-seta{display:grid;color:var(--muted);transition:transform .2s}
.fxs .fx-tl-paradas .aberta .fx-parada-seta{transform:rotate(180deg)}
.fxs .fx-parada-mais{display:none;padding-top:8px}
.fxs .fx-tl-paradas .aberta .fx-parada-mais{display:block}
.fxs .fx-parada-acoes{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px}
.fxs .fx-parada-acoes .fx-ordem{flex-direction:row;gap:6px}
.fxs .fx-parada-acoes .fx-ordem button{width:40px;height:36px}
.fxs .fx-ordem{display:flex;flex-direction:column;gap:2px;flex:none}
.fxs .fx-ordem button{width:28px;height:22px;border-radius:7px;border:0;background:var(--surface-2);color:var(--muted);display:grid;place-items:center;cursor:pointer;padding:0}
.fxs .fx-ordem button:first-child svg{transform:rotate(180deg)}
.fxs .fx-ordem button:disabled{opacity:.35;cursor:default}
.fxs .fx-minhas .entregas-flash-timer,.fxs.fx-minhas .entregas-flash-timer{flex:none;font-size:12px;font-weight:700;padding:4px 8px;border-radius:8px;background:var(--amber-soft);color:#b45309;font-variant-numeric:tabular-nums}
.fxs .fx-hist-card{display:block;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer}
.fxs .fx-hora-parada{flex:none;font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums;margin-right:6px}
.fxs .fx-parada-dir{display:flex;align-items:center;gap:6px;justify-self:end}
.fxs .fx-parada-dir .fx-hora-parada{margin-right:0}
/* Coleta na loja (protótipo ent-coleta), tela cheia por cima da folha da rota */
/* Coleta/entrega do redesign ocupam a tela toda: o transform da folha antiga (deslizar)
   criava um "containing block" de altura 0 e a tela ficava invisível (só o fundo borrado). */
#rotas-entregador-sheet-overlay .sheet-buscar:has(> #rotas-entregador-sheet-content > .fx-coleta-tela, > #rotas-entregador-sheet-content > .fx-entrega-tela){transform:none!important;transition:none!important}
#rotas-entregador-sheet-overlay:has(.fx-coleta-tela, .fx-entrega-tela){backdrop-filter:none}
.fxs.fx-coleta-tela{position:fixed;inset:0;z-index:12600;display:flex;justify-content:center;background:rgb(12 9 20 / .5)}
.fxs .fx-coleta-in{position:relative!important;width:100%;max-width:430px;height:100%;background:var(--bg)}
.fxs .fx-coleta-in .ab-t small{display:block;font-size:12px;color:var(--muted);font-weight:500}
.fxs .fx-coleta-in .map-wrap{border-radius:20px;overflow:hidden;position:relative}
.fxs .fx-coleta-in .map-wrap svg{width:100%;height:100%;display:block}
.fxs .fx-btn-nav{background:var(--brand)!important;color:#fff!important;border:0!important}
.fxs .fx-coleta-item{cursor:pointer}
.fxs .fx-coleta-item.on .check{background:var(--ok);border-color:var(--ok);color:#fff}
.fxs .fx-scan{color:var(--brand);display:grid;place-items:center;padding:4px;cursor:pointer}
.fxs .fx-coleta-item.on .fx-scan{visibility:hidden}
#fx-cart-per .fx-mkt-ordens .opt:last-child{grid-column:auto}
#fx-cart-per .fld-2>*{min-width:0}
#fx-cart-per .inp{padding:0 10px}
#fx-cart-per .inp input{min-width:0;width:100%;font-size:14px}
.fxs .fx-ajuda details{border-top:1px solid var(--line)}
.fxs .fx-ajuda details:first-child{border-top:0}
.fxs .fx-ajuda summary{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:15px 16px;font-size:14.5px;font-weight:600;cursor:pointer;list-style:none}
.fxs .fx-ajuda summary::-webkit-details-marker{display:none}
.fxs .fx-ajuda summary svg{flex:none;color:var(--muted);transition:transform .2s}
.fxs .fx-ajuda details[open] summary svg{transform:rotate(180deg)}
.fxs #info-perfil-body .fx-ajuda p,.fxs .fx-ajuda p{margin:0;padding:0 16px 16px}
.fxs .fx-hist-filtro.on{color:#fff;background:var(--brand);border-color:var(--brand)}
@media (max-width:767px){body.usuario-entregador #modal-pagamento .ab>.ab-btn:first-child{visibility:hidden}}
/* Entrega em andamento (protótipo ent-navegacao), tela cheia por cima da folha da rota */
.fxs.fx-entrega-tela{position:fixed;inset:0;z-index:12600;display:flex;justify-content:center;background:#0c0914}
.fxs .fx-entrega-in{position:relative!important;width:100%;max-width:430px;height:100%;overflow:hidden}
.fxs .fx-entrega-in .map-full>svg{width:100%;height:100%;display:block}
.fxs .fx-ent-gmap{position:absolute!important;inset:0;background:var(--surface-2)}
.fxs .fx-entrega-voltar{position:absolute;z-index:22;top:calc(env(safe-area-inset-top,0px) + 12px);left:14px}
.fxs .fx-entrega-banner{top:calc(env(safe-area-inset-top,0px) + 62px)!important}
.fxs .fx-entrega-banner small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px}
.fxs .fx-entrega-waze{top:calc(env(safe-area-inset-top,0px) + 168px);right:14px;height:34px!important;font-size:12.5px;color:var(--ink);text-decoration:none;font-weight:650}
.fxs .fx-entrega-sheet{max-height:72%;overflow-y:auto;padding-bottom:calc(30px + env(safe-area-inset-bottom,0px))!important;scrollbar-width:none}
.fxs .fx-entrega-sheet .grab{width:40px;height:5px;border-radius:9px;background:var(--surface-3);margin:4px auto 14px}
.fxs .fx-entrega-sheet a.btn{text-decoration:none;color:inherit;display:grid;place-items:center}
.fxs .fx-entrega-foto{width:100%;text-align:left;font:inherit;cursor:pointer}
.fxs .fx-entrega-foto b{color:var(--ink);font-size:14.5px}
.fxs .fx-entrega-links{display:flex;justify-content:center;gap:18px;margin-top:14px;flex-wrap:wrap}
.fxs .fx-entrega-links button{border:0;background:none;color:var(--muted);font:inherit;font-size:13.5px;font-weight:600;display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.fxs .fx-entrega-links button:last-child{color:var(--danger)}
.fxs .fx-ent-codigo-wrap{position:absolute;inset:0;z-index:60}
.fxs .fx-ent-codigo-wrap .otp.fx-otp-um{margin-left:auto;margin-right:auto;justify-content:center}
.fxs .fx-ent-otp.erro span{border-color:var(--danger);color:var(--danger)}
.fxs .fx-ent-otp.fx-ent-otp-livre{width:100%!important}
.fxs .fx-ent-otp.fx-ent-otp-livre input{position:static!important;opacity:1;height:64px!important;border:1.5px solid var(--line);font-size:24px}
.fxs .fx-ent-codigo-msg{justify-content:center;gap:6px;font-weight:650;font-size:14px;min-height:22px}
.fxs #fx-ent-codigo-ok:disabled{opacity:.45;cursor:not-allowed}
.fxs .fx-ent-espera-tela{position:absolute;inset:0;z-index:60;display:flex;flex-direction:column;background:var(--bg)}
.fxs .fx-ent-espera-tela .ab{padding-top:calc(env(safe-area-inset-top,0px) + 12px)}
.fxs .fx-ent-espera-tela .foot{padding-bottom:calc(18px + env(safe-area-inset-bottom,0px))}
@media (max-width:420px){.fxs .otp.big.fx-ent-otp{gap:10px;width:auto;max-width:100%}.fxs .otp.big.fx-ent-otp span{flex:0 1 64px;width:64px;height:80px}}
.fxs .fx-entrega-dots{display:flex;justify-content:center;gap:6px;margin-top:14px}
.fxs .fx-entrega-dots .ent-sheet-dot{width:7px;height:7px;border-radius:9px;background:var(--surface-3);display:block}
.fxs .fx-entrega-dots .ent-sheet-dot.active{width:20px;background:var(--brand)}
/* Blocos montados pela regra do app (chegada, espera, código, cobrança, devolução) com o visual novo */
.fxs .fx-entrega-legado .flex-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:54px;border-radius:17px;border:0;font:inherit;font-weight:650;font-size:16px;cursor:pointer;margin-top:8px}
.fxs .fx-entrega-legado .flex-btn-primary{color:#fff;background:linear-gradient(180deg,var(--bt1,var(--brand-2)),var(--bt2,var(--brand)));box-shadow:0 10px 28px -10px var(--brand)}
.fxs .fx-entrega-legado .flex-btn-secondary{background:var(--brand-soft);color:var(--brand)}
.fxs .fx-entrega-legado .flex-btn-secondary.cinza{background:var(--surface-2);color:var(--muted)}
.fxs .fx-entrega-legado .flex-btn-row{display:flex;gap:8px}
.fxs .fx-entrega-legado .flex-btn-row .flex-btn{flex:1;height:46px;font-size:14px}
.fxs .fx-entrega-legado .ent-sheet-code-box{display:block}
.fxs .fx-entrega-legado .ent-sheet-code-box label{display:block;font-size:13.5px;font-weight:650;color:var(--ink);margin:12px 0 8px}
.fxs .fx-entrega-legado .ent-sheet-code-box input{display:block;width:100%;height:64px;border-radius:18px;border:2px solid var(--line);background:var(--surface-2);text-align:center;font:700 28px ui-monospace,monospace;letter-spacing:.35em;color:var(--ink);outline:0}
.fxs .fx-entrega-legado .ent-sheet-code-box input:focus{border-color:var(--brand)}
.fxs .fx-entrega-legado .ent-sheet-actions-stack{display:block}
.fxs .fx-entrega-legado .ent-sheet-cronometro{display:flex;align-items:center;gap:8px;padding:12px 14px;border-radius:16px;background:var(--amber-soft);color:#92400e;font-size:14px;font-weight:600}
.fxs .fx-entrega-legado .ent-sheet-subir-pedido{display:block;margin-top:10px;padding:12px 14px;border-radius:16px;background:var(--brand-soft);color:var(--ink);font-size:14px;font-weight:600}
.fxs .fx-entrega-legado .ent-sheet-checklist{display:block;margin-top:10px}
.fxs .fx-entrega-legado .ent-sheet-checklist-item{display:flex;align-items:center;gap:8px;padding:8px 0;font-size:13.5px;color:var(--muted)}
.fxs .fx-entrega-legado .ent-sheet-checklist-item.done{color:var(--ok-txt)}
.fxs .fx-entrega-legado .ent-sheet-checklist-item.neg{color:var(--danger)}
.fxs .fx-entrega-legado .ent-sheet-status-ok{display:flex;align-items:center;justify-content:center;gap:8px;padding:14px;border-radius:16px;background:var(--ok-soft);color:var(--ok-txt);font-weight:650}
.fxs .fx-entrega-legado .ent-sheet-status-aguardando{background:var(--amber-soft);color:#92400e}
.fxs .fx-entrega-legado .ent-sheet-code-pill{display:block;text-align:center;margin-top:8px;font:600 13px ui-monospace,monospace;color:var(--muted)}
.fxs .fx-entrega-legado .ent-sheet-cobranca-pendente-aviso{display:block;font-size:13px;color:#92400e;margin-top:8px}
.fxs .fx-entrega-legado .ent-sheet-cobranca-box{display:block;padding:14px;border-radius:18px;background:var(--surface-2);font-size:14px}
.fxs .fx-entrega-legado .ent-sheet-pix-status{display:block;margin-top:8px;font-size:13px;color:var(--muted)}
.fxs .fx-entrega-legado svg{flex:none}
.fxs .fx-espera-ring .donut{position:relative;margin:0 auto}
.fxs .fx-espera-ring .donut-c{position:absolute;inset:0;display:grid;place-items:center;text-align:center}
.fxs .fx-tentativa .btn{flex:none;width:auto}
.fxs .fx-ent-espera-tela .foot .btn:disabled{opacity:.45}
.fxs .fx-aus-aqui{background:var(--ok-soft,#e6f6ee);color:var(--ink)}
.fxs .fx-aus-reg{width:100%;margin-top:12px;padding:10px 12px;border-radius:14px;background:var(--surface-2);font-size:13px;color:var(--ink)}
.fxs .fx-aus-reg div{display:flex;justify-content:space-between;gap:12px;padding:3px 0}
.fxs .fx-aqui{display:flex;align-items:center;gap:12px;padding:14px;border-radius:18px;background:var(--ok-soft,#e6f6ee);color:var(--ink);font-size:14px;line-height:1.35}
.fxs .fx-aqui p{margin:0;flex:1;min-width:0}
.fxs .fx-ent-tempo{display:flex;align-items:center;gap:8px;margin:0 0 12px;padding:8px 8px 8px 12px;border-radius:14px;background:var(--surface-2);color:var(--ink);font-size:13.5px;font-weight:600;line-height:1.3}
.fxs .fx-ent-tempo span{flex:1;min-width:0}
.fxs .fx-ent-tempo svg{flex:none;color:var(--muted)}
.fxs .fx-ent-tempo.ok{background:var(--ok-soft,#e6f6ee)}
.fxs .fx-ent-tempo.ok svg{color:var(--ok-txt)}
.fxs .fx-ent-tempo button{flex:none;min-height:40px;padding:0 14px;border:0;border-radius:11px;background:none;color:var(--brand);font:inherit;font-weight:650;cursor:pointer}
.fxs .fx-ent-tempo button.on{background:#0b7d56;color:#fff}
.fxs .sheet .fx-ent-tempo{margin:12px 0 0}
.fxs .fx-aqui .btn{flex:none;width:auto;padding:0 20px}
.fxs .fx-tentativa a.btn{text-decoration:none}
.fxs .fx-aqui .link,.fxs .note .link{background:none;border:0;padding:6px 0;font:inherit;font-weight:600;cursor:pointer;color:var(--brand)}
.fxs .fx-naopedi{display:block;width:100%;margin-top:18px;padding:12px;background:none;border:0;font:inherit;font-size:13.5px;color:var(--muted);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.fxs .fx-areceber{display:flex;align-items:center;gap:12px;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer}
.fxs .fx-areceber.hidden{display:none}
.fxs .fx-areceber small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px}
.fxs .fx-cla-dica{margin-top:18px!important;font-size:14px;color:#6d6882}
.fxs .fx-tentativa.on .check{background:var(--ok);border-color:var(--ok);color:#fff}
.fxs .fx-entrega-legado button[onclick^="confirmarCheguei"],.fxs .fx-entrega-legado button[onclick^="iniciarCorridaPacoteAtual"],.fxs .fx-entrega-legado button[onclick^="iniciarRetiradaPacoteAtual"]{color:#fff!important;background:linear-gradient(180deg,var(--bt1,var(--brand-2)),var(--bt2,var(--brand)))!important;box-shadow:0 10px 28px -10px var(--brand)}
/* Seus documentos (protótipo ent-docs) */
.fxs .fx-doc-row{cursor:pointer}
.fxs .list:has(>.fx-doc-row){overflow:hidden;padding-top:0;padding-bottom:0}
.fxs .fx-doc-row .row-m b{white-space:normal}
.fxs .fx-doc-row{border:0;font:inherit;color:inherit;text-align:left}
.fxs .list>.fx-doc-row{margin:0 -16px;padding-left:16px;padding-right:16px}
.fxs .fx-doc-item{margin:0 -16px;border-top:1px solid var(--line)}
.fxs .fx-doc-item>.fx-doc-row{width:100%;padding-left:16px;padding-right:16px;background:none}
.fxs .fx-doc-item.aberto{background:var(--brand-soft)}.fxs .fx-doc-item.aberto>.fx-doc-row .tile{background:var(--surface)}
.fxs .fx-doc-corpo{padding:0 16px 16px;display:grid;gap:12px}
.fxs .fx-doc-upload{flex-direction:column;gap:8px;padding:20px!important;text-align:center;cursor:pointer;background:var(--surface)}
.fxs .fx-doc-upload b{color:var(--ink);font-size:14.5px}
.fxs .fx-doc-corpo>a{text-decoration:none;color:inherit}
/* Miniatura quadrada (dono, 01/01/2027) */
.fxs .fx-doc-linha{display:flex;gap:14px;align-items:center}
.fxs .fx-doc-linha>a{flex:none;text-decoration:none;color:inherit}
.fxs .fx-doc-mini{position:relative;display:grid;place-items:center;width:104px;height:104px;border-radius:18px;overflow:hidden;background:var(--surface);border:1px solid var(--line)}
.fxs .fx-doc-mini img{width:100%;height:100%;object-fit:cover;display:block}
.fxs .fx-doc-mini .pdf{display:grid;justify-items:center;gap:6px;color:var(--brand)}
.fxs .fx-doc-mini b{font-size:13px;color:var(--ink);text-align:center}
.fxs .fx-doc-origens{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:4px 0 8px}
.fxs .fx-doc-origens label{position:relative;display:grid;justify-items:center;gap:10px;padding:18px 6px;border-radius:20px;background:var(--surface-2);cursor:pointer;margin:0}
.fxs .fx-doc-origens b{font-size:14.5px;color:var(--ink)}
.fxs .fx-doc-origens input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:0}
.fxs .fx-doc-origens label:focus-within{outline:2px solid var(--brand);outline-offset:2px}
.fxs .fx-doc-prog{position:absolute;left:0;bottom:0;height:6px;background:var(--brand);transition:width .2s}
.fxs .fx-doc-prog[hidden]{display:none}
.fxs .fx-doc-acoes{flex:1;min-width:0;display:grid;gap:8px}
.fxs .fx-doc-acoes>*{width:100%;cursor:pointer;margin:0}
.fxs button.fx-doc-upload{width:100%;font:inherit}
#overlay-documentos-entregador .donut{position:relative;flex:none}
#overlay-documentos-entregador .donut-c{position:absolute;inset:0;display:grid;place-items:center}
/* Rota concluída (protótipo ent-concluida) */
.fxs.fx-concluida-tela{position:fixed;inset:0;z-index:12700;display:flex;justify-content:center;background:#0c0914}
.fxs .fx-concluida-in{position:relative!important;width:100%;max-width:430px;height:100%}
.fxs .fx-concluida-in .body{overflow-y:auto}
.fxs .fx-estrelas-vazias svg{color:#ffffff40}
/* Financeiro (lojista) x Carteira (entregador) na mesma tela */
body.usuario-entregador #modal-pagamento .fx-so-loja{display:none!important}
body:not(.usuario-entregador) #modal-pagamento .fx-so-ent{display:none!important}
#modal-pagamento .is-zerada svg rect{transform:scaleY(.03);transform-box:fill-box;transform-origin:bottom}
#modal-pagamento .fx-ent-semana svg{width:100%;height:auto;display:block;margin-top:8px}
/* Rastreio do cliente (protótipo cli-rastreio / cli-codigo / cli-entregue) */
.fxs.fx-rastreio{display:block;padding:0 0 30px;background:none}
.fxs .fx-rastreio-mapa{isolation:isolate;height:300px;border-radius:24px;overflow:hidden;position:relative;background:var(--surface-2)}
.fxs .fx-rastreio-mapa iframe{width:100%;height:100%;border:0;display:block}
.fxs iframe[src*="google.com/maps"]{background:var(--surface-2)}
.fxs .fx-mapa-aviso{position:absolute;z-index:5;left:50%;bottom:50px;transform:translateX(-50%);display:grid;grid-template-columns:8px auto;align-items:center;column-gap:9px;min-height:38px;padding:7px 16px;border-radius:20px;background:#15121e;color:#fff;font-size:14px;font-weight:700;white-space:nowrap;box-shadow:var(--shadow-lg)}
.fxs .fx-mapa-aviso b{font-weight:700}.fxs .fx-mapa-aviso small{grid-column:2;color:#b8b3c9;font-size:12.5px;font-weight:600}
/* o mapa termina na folha: a marca do Google não pode ficar coberta */
.fxs .fx-rastreio-mapa>.fx-gmap{bottom:32px!important}.fxs #track-loja-map-wrap>.fx-gmap{bottom:44px!important}
.fxs .fx-mapa-aviso::before{content:'';width:8px;height:8px;border-radius:50%;background:#8f6bff;flex:none;animation:fxAvisoPulso 1.6s ease-in-out infinite}
.fxs .fx-mapa-aviso[hidden]{display:none}.fxs #track-loja-geo-status{bottom:58px}
@keyframes fxAvisoPulso{50%{opacity:.35;transform:scale(.7)}}
@media (prefers-reduced-motion:reduce){.fxs .fx-mapa-aviso::before{animation:none}}
.fxs .fx-rastreio-mapa svg{width:100%;height:100%;display:block}
.fxs .fx-rastreio-folha{position:relative;z-index:1;margin-top:-34px;padding:8px 18px 22px;border-radius:30px;background:var(--surface);box-shadow:0 -16px 40px -16px rgb(20 16 40 / .3)}
.fxs .fx-rastreio-folha .grab{width:40px;height:5px;border-radius:9px;background:var(--surface-3);margin:4px auto 14px}
.fxs .fx-rastreio-eta{background:linear-gradient(135deg,var(--brand-soft),var(--surface-2))!important}
.fxs .fx-rastreio-grande{font-size:36px;font-weight:760;letter-spacing:-.05em;line-height:1.1}
.fxs.fx-rastreio-fim{padding:30px 0}
.fxs.fx-rastreio-chegou .fx-rastreio-folha{margin-top:0;padding:6px 0 22px;background:none;box-shadow:none}
.fxs .fx-cod-aviso{justify-content:center;align-items:center;gap:6px;color:var(--muted);font-size:13px}
#fx-cli-tela{position:fixed;inset:0;z-index:100001;margin:0 auto;max-width:480px;display:flex;flex-direction:column;background:var(--bg);color:var(--ink)}
#fx-cli-tela>.ab{padding-top:max(14px,env(safe-area-inset-top))}
#fx-cli-tela .btn[disabled],#fx-cli-folha .btn[disabled]{opacity:.55;pointer-events:none}
#fx-cli-folha{position:fixed;inset:0;z-index:100002;margin:0 auto;max-width:480px}
#fx-cli-folha .scrim{position:fixed}
.fxs .fx-dest-capa{position:relative;height:200px;border-radius:24px;overflow:hidden;background:var(--surface-2);color:#fff}
.fxs .fx-dest-capa img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.fxs .fx-dest-capa .cr-ttl b,.fxs .fx-dest-capa .cr-ttl small{display:block}
.fxs .fx-rec-ok{display:flex;flex-direction:column;padding-top:max(60px,env(safe-area-inset-top))!important}
.fxs .fx-rec-acoes{margin-top:auto;padding-top:24px;display:flex;flex-direction:column;gap:10px}
.fxs .fx-moeda-pop{display:inline-block;animation:fx-moeda .6s cubic-bezier(.2,.9,.3,1.4)}
@keyframes fx-moeda{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.fxs .fx-moeda-pop{animation:none}}
#fx-cli-an:has(.earn) .fx-an-lado{top:auto;bottom:max(270px,calc(58% - 190px))}
#view-admin-dashboard #fx-moe .tbl-tight :is(th,td){padding-left:6px;padding-right:6px}
#fx-cli-an .fx-an-prog{top:max(8px,env(safe-area-inset-top))}
#fx-cli-an .fx-an-prog i{position:relative;overflow:hidden}
#fx-cli-an .fx-an-prog i.fx-an-agora::after{content:"";position:absolute;inset:0;background:#fff;border-radius:inherit;transform-origin:left;animation:fx-an-tempo 8s linear both}
#fx-cli-an .fx-an-longo .fx-an-agora::after{animation-duration:14s!important}
#fx-cli-an.fx-an-pausa .fx-an-agora::after,#fx-cli-an .fx-an-carrega .fx-an-agora::after,#fx-cli-an:has(.fx-an-sheet) .fx-an-agora::after,body:has(#fx-cli-tela) #fx-cli-an .fx-an-agora::after,body:has(#fx-cli-folha) #fx-cli-an .fx-an-agora::after{animation-play-state:paused!important}
@keyframes fx-an-tempo{from{transform:scaleX(0)}to{transform:scaleX(1)}}
#fx-cli-an .fx-an-img,#fx-cli-an .fx-an-pe,#fx-cli-an .fx-an-topo{touch-action:none}
#fx-cli-an{user-select:none;-webkit-user-select:none}
#fx-cli-an .fx-an-sobe{animation:fx-an-sobe .28s cubic-bezier(.2,.8,.2,1)}
#fx-cli-an .fx-an-desce{animation:fx-an-desce .28s cubic-bezier(.2,.8,.2,1)}
@keyframes fx-an-sobe{from{transform:translateY(60%);opacity:.3}to{transform:none;opacity:1}}
@keyframes fx-an-desce{from{transform:translateY(-60%);opacity:.3}to{transform:none;opacity:1}}
#fx-cli-an .fx-an-setas{display:none}
@media (min-width:700px){#fx-cli-an .fx-an-setas{position:absolute;z-index:6;left:calc(50% + 264px);top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:12px}}
#fx-cli-an .fx-an-setas button{width:52px;height:52px;border:0;border-radius:99px;background:#ffffff26;color:#fff;display:grid;place-items:center;cursor:pointer}
#fx-cli-an .fx-an-setas button:hover{background:#ffffff40}
#fx-cli-an .fx-an-setas button:disabled{opacity:.3;cursor:default}
#fx-cli-an .fx-an-setas svg{transform:rotate(90deg)}
#fx-cli-an .fx-an-setas button:first-child svg{transform:rotate(-90deg)}
@media (prefers-reduced-motion:reduce){#fx-cli-an .fx-an-agora::after{animation:none!important}#fx-cli-an .fx-an-sobe,#fx-cli-an .fx-an-desce{animation:none}}
#fx-moe .card-h:has(.fx-moe-filtro){flex-wrap:wrap}
#fx-moe .tbl th,#fx-moe .tbl td{padding-left:6px!important;padding-right:6px!important;white-space:normal!important}
#fx-moe .tbl .num{white-space:nowrap!important}
#fx-moe .tbl .r{white-space:nowrap!important}
#fx-brd-loja .fx-fid-tg{background:none;border:0;padding:0;cursor:pointer;display:inline-flex;position:relative;flex:none;min-width:50px;min-height:30px;color:inherit}
#fx-brd-loja .fx-fid-tg>*{display:block;pointer-events:none}
#view-admin-dashboard #fx-pub-abas{flex-wrap:wrap;row-gap:4px}
#view-admin-dashboard #fx-pub-abas button{padding-left:10px;padding-right:10px}
#fx-ads-loja .scr{max-width:720px;margin:0 auto}
#fx-ads-loja .fx-ads-img{width:46px;height:58px;object-fit:cover;border-radius:10px;flex:none;background:var(--surface-2)}
#fx-ads-loja .fx-ads-img.g{width:92px;height:116px;border-radius:16px}
#fx-ads-loja .fx-ads-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#fx-ads-loja .fx-ads-kpis .card{margin:0!important}
#fx-ads-loja .fx-ads-kpis .card>span{display:flex;justify-content:center}
#fx-ads-loja .fx-ads-quiz .fx-quiz-p:first-child{border-top:0;margin-top:0;padding-top:0}
#fx-cli-an .fx-an-r span{transition:background .2s}
#fx-cli-an .fx-an-r:active span{transform:scale(.9)}
#fx-cli-an .fx-an-r.on svg{fill:currentColor}
#fx-cli-an .fx-an-r-curtidas.on span{color:#ff4d67;background:#fff}
#fx-cli-an .fx-an-r-salvos.on span{color:#6a3df0;background:#fff}
#fx-cli-an .fx-an-r span{position:relative}
#fx-cli-an .fx-an-pop svg{animation:fx-an-pop .45s cubic-bezier(.3,1.6,.5,1)}
#fx-cli-an .fx-an-pop span::after{content:"";position:absolute;inset:0;border-radius:inherit;border:2px solid #fff;animation:fx-an-onda .5s ease-out forwards}
#fx-cli-an .fx-an-r-curtidas.fx-an-pop span::after{border-color:#ff4d67}
@keyframes fx-an-pop{0%{transform:scale(.4)}60%{transform:scale(1.3)}100%{transform:none}}
@keyframes fx-an-onda{from{transform:scale(1);opacity:.9}to{transform:scale(1.7);opacity:0}}
@media (prefers-reduced-motion:reduce){#fx-cli-an .fx-an-pop svg,#fx-cli-an .fx-an-pop span::after{animation:none;opacity:1}#fx-cli-an .fx-an-pop span::after{display:none}}
.fxs .fx-pin-curt{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:#fff;position:absolute;right:10px;bottom:12px;z-index:3;text-shadow:0 1px 3px #0008}
.fxs .pin-media:has(.fx-pin-curt) .cr-ttl{padding-right:62px}
.fxs .fx-pin-curt.on svg{fill:#ff4d67;color:#ff4d67}
#fx-brd-loja .scr{max-width:720px;margin:0 auto}
#view-admin-dashboard .fx-moe-troca{display:flex;align-items:center;gap:8px;padding:12px 0;border-bottom:1px solid var(--line)}
#view-admin-dashboard .fx-moe-troca .grow{min-width:0}
#view-admin-dashboard .fx-moe-troca small{display:block;font-size:12px;color:var(--muted);overflow-wrap:anywhere}
.fxs .fx-estrelas{display:flex;justify-content:center;gap:6px;cursor:pointer}
.fxs .fx-estrelas svg{color:var(--surface-3)}
.fxs .fx-estrelas button{display:grid;place-items:center;padding:4px;border:0;background:none;cursor:pointer}
#fx-detalhe-avaliar-in .card{margin-top:0}
.fxs .fx-estrelas svg.on{color:var(--amber);fill:var(--amber)}
.fxs .fx-comentario{display:block;width:100%;min-height:70px;border-radius:16px;border:1.5px solid var(--line);background:var(--surface-2);padding:12px 14px;font:inherit;font-size:14px;color:var(--ink);resize:vertical}
/* blocos montados pela regra do app (espera, entrega na porta, pagamento, código) */
.fxs .fx-rastreio-legado .rastreio-pub-subir{display:block;padding:14px;border-radius:18px;background:var(--surface-2);font-size:14px;margin-top:10px;color:var(--ink)}
.fxs .fx-rastreio-legado .fx-porta{padding:16px;margin-top:10px}
.fxs .fx-rastreio-legado .fx-porta-l{display:flex;align-items:center;justify-content:space-between;gap:12px}
.fxs .fx-rastreio-legado .fx-porta-l b{font-size:15.5px}
.fxs .fx-rastreio-legado .fx-porta-tg{border:0;background:none;width:44px;height:44px;padding:11px 3px;margin:-7px -3px;flex:none;cursor:pointer}
.fxs .fx-rastreio-legado .fx-porta .tg{display:block;width:38px;height:22px}
.fxs .fx-rastreio-legado .fx-porta .tg i{width:18px;height:18px;top:2px;left:2px}
.fxs .fx-rastreio-legado .fx-porta .tg.on i{left:18px}
.fxs .fx-rastreio-legado .fx-porta-taxa{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;transition:grid-template-rows .24s,opacity .24s,visibility .24s}
.fxs .fx-rastreio-legado .fx-porta.on .fx-porta-taxa{grid-template-rows:1fr;opacity:1;visibility:visible}
.fxs .fx-rastreio-legado .fx-porta-taxa small{display:block;overflow:hidden;min-height:0;font-size:12px;color:var(--muted)}
.fxs .fx-rastreio-legado .fx-porta .btn{margin-top:12px}
.fxs .fx-rastreio-legado .fx-porta-l+.fx-porta-l,.fxs .fx-rastreio-legado .fx-porta-taxa+.fx-porta-l{margin-top:12px}
/* tipo de endereço e portaria (src/core/local.js) */
.fxs .fx-local{margin:2px 0 16px}
.fxs .fx-local-ops{display:flex;flex-wrap:wrap;gap:8px}
.fxs .fx-local-ops .chip{height:44px;cursor:pointer}
.fxs .fx-local-p{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px}
.fxs .fx-local-p b{font-size:15px}
.fxs .fx-local-tg{border:0;background:none;padding:7px 0;flex:none;cursor:pointer}
.fxs .fx-local-tg .tg{display:block}
.fxs .fx-dados-port .kv{padding:7px 0;font-size:14px}
.fxs .fx-dados-port .btn{margin-top:10px}
#fx-motivos{z-index:98000}
.fxs .fx-motivos{display:grid;gap:8px;margin-top:14px}
.fxs .fx-motivos .btn{justify-content:flex-start;text-align:left;padding:0 16px}
.fxs .fx-motivos .btn.on{background:var(--brand-soft);color:var(--brand);box-shadow:inset 0 0 0 1.5px var(--brand)}
.fxs .fx-port-card{display:flex;gap:12px;align-items:center}
.fxs .fx-port-card small{display:block;margin-top:2px;font-size:13px;color:var(--muted);overflow-wrap:anywhere}
.fxs .fx-rastreio-legado .rastreio-pub-subir p{margin:0 0 8px;display:flex;gap:8px;align-items:flex-start}
.fxs .fx-rastreio-legado .rastreio-pub-subir p svg{flex:none;margin-top:2px}
.fxs .fx-rastreio-legado .rastreio-pub-subir-ok{background:var(--ok-soft);color:var(--ok-txt);font-weight:650}
.fxs .fx-rastreio-legado .rastreio-pub-subir-neg{background:var(--danger-soft);color:var(--danger)}
.fxs .fx-rastreio-legado .rastreio-pub-subir-aguardando{background:var(--amber-soft);color:#92400e}
.fxs .fx-rastreio-legado .rastreio-pub-subir-ok,.fxs .fx-rastreio-legado .rastreio-pub-subir-aguardando:not(:has(p)),.fxs .fx-entrega-legado .ent-sheet-cobranca-ok{display:flex;align-items:center;gap:8px}
.fxs .fx-entrega-legado .ent-sheet-cobranca-ok{background:var(--ok-soft);color:var(--ok-txt);font-weight:650}
.fxs .fx-rastreio-legado .rastreio-pub-subir svg{flex:none}
.fxs .fx-entrega-legado .ent-sheet-checklist-item,.fxs .fx-entrega-legado .ent-sheet-checklist-item.done,.fxs .fx-entrega-legado .ent-sheet-checklist-item.neg{background:none}
.fxs .fx-rastreio-legado .rastreio-pub-cronometro{display:flex;align-items:center;gap:8px;padding:12px 14px;border-radius:16px;background:var(--amber-soft);color:#92400e;font-weight:600;font-size:14px;margin-top:10px}
.fxs .fx-rastreio-legado .rastreio-pub-codigo{display:flex;flex-direction:column;align-items:center;gap:8px;padding:22px;border-radius:22px;background:var(--surface);border:1px solid var(--line);box-shadow:var(--shadow);text-align:center;margin-top:12px}
.fxs .fx-rastreio-legado .rastreio-pub-codigo span{font-size:13px;color:var(--muted)}
.fxs .fx-rastreio-legado .rastreio-pub-codigo strong{font:700 40px ui-monospace,monospace;letter-spacing:.35em;color:var(--ink);padding-left:.35em}
.fxs .fx-rastreio-legado .rastreio-pub-codigo small{font-size:13px;color:var(--muted)}
.fxs .fx-rastreio-legado .rastreio-pub-codigo-bloqueado{color:var(--muted)}
.fxs .fx-rastreio-legado .rastreio-pub-taxa-linha{display:flex;justify-content:space-between;padding:6px 0;font-size:14px}
.fxs .fx-rastreio-legado .rastreio-pub-taxa-total{font-weight:700;border-top:1px solid var(--line);margin-top:4px;padding-top:10px}
.fxs .fx-rastreio-legado .rastreio-pub-forma-escolha{display:flex;gap:8px;margin:10px 0}
.fxs .fx-rastreio-legado .rastreio-pub-forma-opcao{flex:1;display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:14px;background:var(--surface);border:1.5px solid var(--line);cursor:pointer}
.fxs .fx-rastreio-legado .flex-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:50px;border-radius:16px;border:0;font:inherit;font-weight:650;font-size:15px;cursor:pointer;margin-top:8px}
.fxs .fx-rastreio-legado .flex-btn-primary{color:#fff;background:linear-gradient(180deg,var(--bt1,var(--brand-2)),var(--bt2,var(--brand)));box-shadow:0 10px 28px -10px var(--brand)}
.fxs .fx-rastreio-legado .flex-btn-secondary{background:var(--brand-soft);color:var(--brand)}
.fxs .fx-rastreio-legado .flex-btn-secondary.cinza{background:var(--surface);color:var(--muted);border:1.5px solid var(--line)}
.fxs .fx-rastreio-legado .flex-btn-row{display:flex;gap:8px}
.fxs .fx-rastreio-legado .flex-btn-row .flex-btn{flex:1}
.fxs .fx-rastreio-legado .ent-sheet-pix-qr-img{display:block;width:180px;height:180px;margin:8px auto}
.fxs .fx-rastreio-legado .ent-sheet-pix-copia{display:block;width:100%;min-height:64px;border-radius:12px;border:1px solid var(--line);font:12px ui-monospace,monospace;padding:8px}
.fxs .fx-rastreio-legado .ent-sheet-pix-status{display:block;margin-top:8px;font-size:13px;color:var(--muted)}
/* Abertura (dono, 28/12: opção B "noite que acende"): alvo, vento, a flecha crava, o roxo toma a tela e o app se abre a partir do alvo. */
@property --sp-r{syntax:'<length>';inherits:false;initial-value:0px}
#splash-screen{--sp-a:#0e0a1c;--sp-b:#6a3df0;display:block;overflow:hidden;background:var(--sp-a)!important;transition:none}
#splash-screen *{box-sizing:border-box}
#splash-screen .sp-cena{--w:clamp(94px,31vw,130px);position:absolute;left:50%;top:50%;width:var(--w);height:var(--w);margin:calc(var(--w)/-2) 0 0 calc(var(--w)/-2)}
#splash-screen .sp-cena svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#splash-screen .sp-cor{position:absolute;left:69.3%;top:81.2%;width:260vmax;height:260vmax;margin:-130vmax 0 0 -130vmax;border-radius:50%;background:var(--sp-b);transform:scale(0);animation:spCor .6s cubic-bezier(.2,.7,.2,1) .56s forwards}
#splash-screen .sp-vento{position:absolute;left:50%;top:50%;width:0;height:0;transform:rotate(51.3deg)}
#splash-screen .sp-vento i{position:absolute;left:0;top:var(--y);width:var(--l);height:var(--h,3px);border-radius:9px;background:linear-gradient(90deg,transparent,var(--c,#ffffff66));transform:translateX(-130vmax);animation:spVento .42s linear var(--d,0s) both}
#splash-screen .sp-alvo{transform-origin:69.3% 81.2%;animation:spAlvo .26s cubic-bezier(.2,.9,.3,1.5) both,spGolpe .34s ease-out .56s}
#splash-screen .sp-flecha{position:absolute;inset:0;transform-origin:70.3% 82.4%;animation:spVoo .4s cubic-bezier(.5,.1,.85,.75) .16s both,spTreme .55s ease-out .56s}
#splash-screen .sp-rastro{position:absolute;right:29.7%;top:82.4%;width:130vmax;height:1.5px;margin-top:-.75px;background:linear-gradient(90deg,transparent 45%,#ffffff80);transform-origin:100% 50%;transform:rotate(51.3deg);animation:spRastro .28s ease-out .56s forwards}
#splash-screen .sp-rastro::before,#splash-screen .sp-rastro::after{content:"";position:absolute;right:calc(var(--w)*.66);top:calc(var(--w)*-.075);width:34vmax;height:1px;background:linear-gradient(90deg,transparent,#ffffff59)}
#splash-screen .sp-rastro::after{top:calc(var(--w)*.075)}
#splash-screen .sp-onda{position:absolute;left:69.3%;top:81.2%;width:44%;height:15%;margin:-7.5% 0 0 -22%;border-radius:50%;border:3px solid var(--o,#ffb020);opacity:0;animation:spOnda .7s ease-out var(--d,.56s)}
#splash-screen .sp-onda.carrega{animation:spOnda 1.3s ease-out 1.35s infinite}
#splash-screen .sp-lasca{position:absolute;left:69.3%;top:81.2%;width:13%;height:2.6%;margin-top:-1.3%;border-radius:9px;background:var(--c,#ffb020);opacity:0;transform-origin:0 50%;animation:spLasca .42s ease-out .56s}
@keyframes spCor{to{transform:scale(1)}}
@keyframes spVento{from{transform:translateX(-130vmax)}to{transform:translateX(90vmax)}}
@keyframes spAlvo{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes spGolpe{0%{transform:scale(1)}25%{transform:scale(1.28,.72)}60%{transform:scale(.94,1.08)}100%{transform:scale(1)}}
@keyframes spVoo{from{transform:translate(-62.5vmax,-78.1vmax)}to{transform:translate(0,0)}}
@keyframes spTreme{0%{transform:translate(2.6%,3.2%) rotate(0)}14%{transform:rotate(-8deg)}30%{transform:rotate(6deg)}46%{transform:rotate(-4deg)}62%{transform:rotate(2.4deg)}80%{transform:rotate(-1deg)}100%{transform:none}}
@keyframes spRastro{to{transform:rotate(51.3deg) scaleX(0);opacity:.2}}
@keyframes spOnda{0%{opacity:.95;transform:scale(.8)}100%{opacity:0;transform:scale(4.6)}}
@keyframes spLasca{0%{opacity:1;transform:rotate(var(--a)) translateX(60%) scaleX(.3)}45%{opacity:1}100%{opacity:0;transform:rotate(var(--a)) translateX(430%) scaleX(1)}}
#splash-screen.abre{pointer-events:none;-webkit-mask:radial-gradient(circle at var(--cx,50%) var(--cy,50%),#0000 var(--sp-r),#000 calc(var(--sp-r) + 2px));mask:radial-gradient(circle at var(--cx,50%) var(--cy,50%),#0000 var(--sp-r),#000 calc(var(--sp-r) + 2px));animation:spAbre .42s cubic-bezier(.6,0,.4,1) forwards}
@keyframes spAbre{to{--sp-r:125vmax}}
@media (prefers-reduced-motion:reduce){#splash-screen *{animation:none!important}#splash-screen{background:var(--sp-b)!important}#splash-screen .sp-vento,#splash-screen .sp-rastro,#splash-screen.abre{display:none!important}}
/* Cliente · minhas encomendas (protótipo cli-pedidos) */
.fxs.fx-cli-pedidos{display:block;padding:calc(env(safe-area-inset-top,0px) + 8px) 0 120px;background:none}
.fxs .fx-cli-topo{margin:8px 0 18px;align-items:center}
.fxs .fx-cli-descobrir{background:linear-gradient(160deg,#8b5cf6,#6a3df0)!important;color:#fff!important;border:0!important}
.fxs .fx-cli-sino{position:relative}
.fxs .fx-cli-sino-dot{position:absolute;top:9px;right:10px;width:8px;height:8px;border-radius:9px;background:var(--danger);box-shadow:0 0 0 2px var(--surface)}
.fxs.fx-cli-pedidos .row.pressable{cursor:pointer}
.rastreio-pub-shell:has(.fx-cli-pedidos) .rastreio-pub-header-row{display:none!important}
/* Barra do cliente com o visual da barra do protótipo */
body #cliente-app-nav{position:fixed;left:0;right:0;margin:0 auto;width:calc(100% - 28px);max-width:402px;bottom:calc(22px + env(safe-area-inset-bottom,0px));height:70px;border-radius:26px;align-items:center;justify-content:space-around;padding:0 6px;gap:0;background:color-mix(in srgb,#15121e 92%,transparent);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 18px 40px -14px #15121e99,inset 0 1px 0 #ffffff14;border:0;z-index:50;transform:none!important;translate:none!important}
body #cliente-app-nav .cliente-app-nav-item{flex:1;height:56px;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font:600 11px "Geist",ui-sans-serif,system-ui,sans-serif;color:#8d88a3;background:none;border:0;cursor:pointer;transition:color .2s}
body #cliente-app-nav .cliente-app-nav-item svg{width:22px;height:22px;stroke-width:1.9}
body #cliente-app-nav .cliente-app-nav-item.active{color:#fff;background:none}
body #cliente-app-nav .cliente-app-nav-item.active svg{color:#ffb020!important;stroke:#ffb020!important;fill:none!important}
body #cliente-app-nav .cliente-app-nav-item svg *{fill:none!important}
body #cliente-app-nav .cliente-app-nav-item.active svg *{stroke:#ffb020!important}
/* Conversa cliente x entregador */
#fx-ce{position:fixed;inset:0;z-index:100000;margin:0 auto;max-width:480px;height:100dvh;display:flex;flex-direction:column;background:var(--bg);color:var(--ink)}
#fx-ce>.ab{padding-top:max(14px,env(safe-area-inset-top));flex:none}
#fx-ce .ab-t h1,#fx-ce .ab-t small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#fx-ce .msgs{flex:1;min-height:0;overflow:auto;padding:14px 18px 16px}
#fx-ce .msg{white-space:pre-line;overflow-wrap:anywhere}
#fx-ce .fx-ce-rapidas{display:flex;gap:8px;padding:0 14px 10px;overflow-x:auto;scrollbar-width:none}
#fx-ce .fx-ce-rapidas .chip{flex:none}
#fx-ce .composer{padding-bottom:max(14px,env(safe-area-inset-bottom))}
#fx-ce #fx-ce-erro{color:var(--danger);margin:0;padding:0 18px 8px}
#fx-ce #fx-ce-erro:empty{display:none}
.fxs.fx-sheet-wrap#fx-menu-detalhe{z-index:100002}
.fxs .fx-chat-cont{position:relative}
.fxs .g3.fx-ent-contato{grid-template-columns:repeat(4,1fr)}
.fxs .fx-ent-contato .btn{padding:0}
/* Mídia do anúncio: imagem, carrossel e vídeo */
.fxs .fx-mid{margin-bottom:12px}
#fx-ads-loja .fx-pub-chips{gap:8px;flex-wrap:wrap;margin-bottom:12px}
#fx-ads-loja .fx-pub-arte{position:relative;display:flex;align-items:center;gap:10px;height:54px;padding:0 16px;border-radius:16px;border:1.5px dashed var(--line);background:var(--surface);color:var(--ink);font-size:14.5px;font-weight:550;overflow:hidden;cursor:pointer}
#fx-ads-loja .fx-pub-arte span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#fx-ads-loja .fx-pub-arte input{position:absolute;inset:0;opacity:0;cursor:pointer}
#fx-ads-loja .fx-pub-arte:focus-within{border-color:var(--brand)}
.fxs .fx-mid .fld-h{display:block;margin-top:8px}
.fxs #fx-mid-erro{color:var(--danger);margin:6px 0 0}
.fxs #fx-mid-erro:empty{display:none}
.fxs .fx-mid-video{display:block;width:100%;max-height:340px;border-radius:16px;background:#000;margin-bottom:10px}
.fxs .fx-mid-fila{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}
.fxs .fx-mid-mini{position:relative;aspect-ratio:4/5;border-radius:14px;overflow:hidden;background:var(--surface-2)}
.fxs .fx-mid-mini img{width:100%;height:100%;object-fit:cover;display:block}
.fxs .fx-mid-mini b{position:absolute;left:6px;top:6px;min-width:22px;height:22px;border-radius:99px;background:#000a;color:#fff;font-size:12px;display:grid;place-items:center}
.fxs .fx-mid-mini button{position:absolute;right:5px;top:5px;width:30px;height:30px;border:0;border-radius:99px;background:#000a;color:#fff;display:grid;place-items:center;cursor:pointer}
.fxs .fx-mid-mini button.e{top:auto;bottom:5px;right:auto;left:5px}
.fxs .fx-ped-midias{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.fxs .fx-ped-midias a:only-child{grid-column:1/-1}
.fxs .fx-ped-midias img{width:100%;border-radius:14px;display:block}
.fxs .fx-pub-prev-pe{position:relative}
#fx-cli-an .fx-an-tela[data-midia] .fx-an-agora::after{animation-duration:var(--fx-an-t)!important}
.fxs .pin-meta .fx-pin-loja{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fxs .pin-meta small{flex:none}
#fx-cli-an .fx-an-fotos{display:flex;gap:5px;margin-bottom:12px}
#fx-cli-an .fx-an-fotos i{width:7px;height:7px;border-radius:99px;background:#fff7}
#fx-cli-an .fx-an-fotos i.on{width:18px;background:#fff}
body #cliente-app-nav .cliente-app-nav-item{opacity:1;transform:none}
body #cliente-app-nav .cliente-app-nav-item span{font:inherit}
/* Área do cliente: margem de 20px e fundo do protótipo; no rastreio o mapa vai de ponta a ponta. */
body.modo-rastreio-publico,body.modo-rastreio-publico .container:has(#view-rastreio-publico.active){background:#f5f4fa!important}
body.modo-rastreio-publico .container:has(#view-rastreio-publico.active){padding-left:20px!important;padding-right:20px!important}
#rastreio-pub-conteudo .fx-rastreio:not(.fx-rastreio-chegou) .fx-rastreio-mapa{margin:0 -20px;border-radius:0}
#rastreio-pub-conteudo .fx-rastreio:not(.fx-rastreio-chegou) .fx-rastreio-folha{margin:-34px -20px 0;padding:8px 20px 22px;border-radius:30px 30px 0 0}
.fxs .hero .bd-glass:has(.live)::before{display:none}
.fxs.fx-page{margin:-24px -10px 0;padding:calc(env(safe-area-inset-top,0px) + 12px) 20px 130px;background:var(--bg);min-height:100dvh}
/* Fim das telas com barra: uma medida só, 20px acima da barra (antes somava três reservas) */
body{--fx-fim:calc(112px + env(safe-area-inset-bottom,0px))}
body.fx-com-barra{--fx-fim:calc(174px + env(safe-area-inset-bottom,0px))}
html.fx-no-fim{overscroll-behavior-y:none}
body:not(.lojista-desktop-mode):not(.admin-mode) .container:has(>.view.active :is(.fx-page,.fx-mkt,.fx-minhas,.fx-ent-sheet)){padding-bottom:0}
body.cliente-app-mode .container:has(#view-rastreio-publico.active){padding-bottom:var(--fx-fim)}
body.cliente-app-mode .fxs.fx-cli-pedidos{padding-bottom:0!important}
body:not(.lojista-desktop-mode) :is(#view-perfil,#view-perfil-entregador,#view-dash-entregador,#view-dash-loja,#view-novo-envio,#view-rotas,#view-buscar).active{padding-bottom:0!important}
body:not(.lojista-desktop-mode) .fxs:is(.fx-page,.fx-mkt,.fx-pe,.fx-minhas),body:not(.lojista-desktop-mode) .fxs .fx-ent-sheet{padding-bottom:var(--fx-fim)}
.fxs>.fx-screen{position:fixed;top:0;bottom:0;left:50%;translate:-50% 0;width:min(100%,430px);z-index:60;overflow:hidden;background:var(--bg)}
/* Cliente: foto ou iniciais + saudação (2026-12-28) */
.rastreio-pub-header-row .rastreio-pub-header-right{grid-column:2}
.rastreio-pub-header-row .rastreio-pub-auth-btn{height:44px;padding:0 18px;border:1px solid var(--line,#e7e4f0);border-radius:15px;background:#fff;color:#17141f;box-shadow:none;font:650 15px "Geist",ui-sans-serif,system-ui,sans-serif}
.rastreio-pub-header-row .fx-cli-eu,.fxs .fx-cli-eu{display:inline-flex;align-items:center;gap:11px;justify-self:start;min-width:0;padding:0;border:0;background:none;text-align:left;cursor:pointer;color:var(--ink,#17141f);font-family:"Geist",ui-sans-serif,system-ui,sans-serif}
.fx-cli-eu>span:last-child{display:flex;flex-direction:column;min-width:0;line-height:1.2}
.fx-cli-eu small{font-size:13px!important;font-weight:500;color:var(--muted,#6d6882)}
.fx-cli-eu b{color:var(--ink,#17141f)!important;font-size:19px!important;font-weight:700;letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rastreio-pub-header-row .fx-cli-eu .av{width:var(--s,44px);height:var(--s,44px);border-radius:36%;display:grid;place-items:center;flex:none;color:#fff;font-weight:700;font-size:16px;background:linear-gradient(145deg,hsl(var(--h) 75% 66%),hsl(calc(var(--h) + 25) 65% 48%))}
.fx-cli-foto{border-radius:36%!important;object-fit:cover;flex:none;display:block}
/* Entregador: espaço de publicidade */
.fxs .fx-ent-banners.fx-car .rastreio-pub-banner-item.fx-casa{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:0 22px;border:0;text-align:left;cursor:pointer;aspect-ratio:auto;height:104px;background:linear-gradient(120deg,#17141f,#3d1f8f);color:#fff}
.fxs .fx-ent-banners.fx-car .fx-casa::after{display:none}
.fxs .fx-casa b{display:block;font-size:17px;letter-spacing:-.02em}
.fxs .fx-casa small{display:block;margin-top:4px;font-size:13px;line-height:1.35;color:#cfc8e6}
.fxs .fx-casa svg{flex:none;color:#ffb020}
/* Entrada do cliente (fxCla) */
#view-rastreio-publico:has(.fx-cla-pagina,.fx-cla-espera){animation:none!important;transform:none!important}
.fxs .fx-cla{height:100%;overflow-y:auto;display:flex;flex-direction:column;background:#ffb020}
.fxs .fx-cla-cena{position:relative;flex:1 0 210px;min-height:210px;max-height:46%;overflow:hidden}
.fxs .fx-cla-cena svg:first-child{position:absolute;inset:0;width:100%;height:100%}
.fxs .fx-cla-porta{transform-box:fill-box;transform-origin:left center;transition:transform .5s cubic-bezier(.3,.8,.3,1)}
.fxs .fx-cla:is([data-passo=senha],[data-passo=convite]) .fx-cla-porta{transform:scaleX(.36) skewY(5deg);animation:claAbre .55s cubic-bezier(.3,.8,.3,1)}
.fxs .fx-cla:is([data-passo=novo],[data-passo=fone-google]) .fx-cla-porta{transform:scaleX(.7) skewY(3deg);animation:claAbre .55s cubic-bezier(.3,.8,.3,1)}
@keyframes claAbre{from{transform:none}}
.fxs .fx-cla[data-passo=novo] .fx-cla-cena{flex-basis:130px;min-height:130px}
.fxs .fx-cla[data-passo=fone-google] .fx-cla-cena{flex-basis:160px;min-height:160px}
.fxs .fx-cla-volta{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);left:16px;width:44px;height:44px;border:0;border-radius:99px;background:#fff;color:#17141f;display:grid;place-items:center;cursor:pointer}
.fxs .fx-cla-folha{flex:1 0 auto;background:#fff;padding:28px 24px calc(env(safe-area-inset-bottom,0px) + 26px)}
.fxs .fx-cla h1{margin:0;font-size:29px;line-height:1.1;font-weight:700;letter-spacing:-.035em;color:#17141f;text-wrap:balance}
.fxs .fx-cla p{margin:10px 0 0;font-size:15.5px;line-height:1.45;color:#5f5a72}
.fxs .fx-cla-campo{display:block;margin-top:18px}
.fxs .fx-cla-campo>span{display:block;font-size:13.5px;font-weight:600;color:#17141f}
.fxs .fx-cla-campo>div{display:flex;align-items:center;border-bottom:2px solid #17141f}
.fxs .fx-cla-campo input,.fxs .fx-cla-campo input:focus{box-shadow:none!important;border:0!important;outline:0!important}
.fxs .fx-cla-campo input{flex:1;min-width:0;height:48px;padding:0;border:0;outline:0;background:none;font:600 20px var(--font);letter-spacing:-.01em;color:#17141f}
.fxs .fx-cla-campo input::placeholder{color:#a19cb3;font-weight:500}
.fxs .fx-cla-campo:focus-within>div{border-color:#6a3df0}
.fxs .fx-cla-campo.erro>div{border-color:#c8283c}
.fxs .fx-cla-olho{width:44px;height:44px;margin-right:-10px;border:0;background:none;color:#5f5a72;display:grid;place-items:center;cursor:pointer}
.fxs .fx-cla-olho.on{color:#6a3df0}
.fxs .fx-cla-ir{display:block;width:100%;height:56px;margin-top:24px;border:0;border-radius:99px;background:#17141f;color:#fff;font:650 16.5px var(--font);cursor:pointer}
.fxs .fx-cla-ir:disabled{opacity:.6}
.fxs .fx-cla :is(button,a):focus-visible{outline:3px solid #6a3df0;outline-offset:2px}
.fxs .fx-cla-num{display:flex;align-items:center;gap:10px;width:100%;margin-top:16px;padding:12px 16px;border:0;border-radius:16px;background:#fff4de;color:#17141f;font:500 15px var(--font);text-align:left}
.fxs button.fx-cla-num{cursor:pointer}
.fxs .fx-cla-num b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:650}
.fxs .fx-cla-num span{font-weight:600;text-decoration:underline;text-underline-offset:3px}
.fxs .fx-cla-link{display:block;margin:12px auto 0;height:44px;border:0;background:none;color:#17141f;font:600 15px var(--font);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.fxs .fx-cla-aceite{display:flex;gap:11px;margin-top:20px;font-size:14px;line-height:1.4;color:#5f5a72;cursor:pointer}
.fxs .fx-cla-aceite input{width:22px;height:22px;margin:0;flex:none;accent-color:#6a3df0}
.fxs .fx-cla-aceite a{color:#17141f;font-weight:600;text-decoration:underline;text-underline-offset:2px}
.fxs .fx-cla-erro{margin-top:14px;font-size:14.5px;line-height:1.4;font-weight:550;color:#b3172b}
.fxs .fx-cla-erro.ok{color:#0b6b43}
.fxs .fx-cla-erro:empty{display:none}
.fxs #fx-cla{height:100%}
.fxs #fx-cla.hidden,.fxs #fx-cla:empty,.fxs #fx-cla:not(:empty):not(.hidden)+.body{display:none}
@media (prefers-reduced-motion:reduce){.fxs .fx-cla-porta{animation:none!important;transition:none}}
.fxs>.fx-screen.fx-cla-espera{display:grid;place-content:center;justify-items:center;gap:22px;background:#f5f4fa}
.fxs .fx-cla-espera i{width:72px;height:4px;border-radius:9px;background:linear-gradient(90deg,#6a3df0 40%,#ddd6f6 0) 0/200% 100%;animation:claEspera 1.1s ease-in-out infinite alternate}
@keyframes claEspera{to{background-position:-100% 0}}
/* Convite da loja: mesmo visual da entrada do cliente */
.fxs .scr:has(>#fx-cla),.fxs .scr:has(>#fx-cla) .body{background:#fff}
/* Complete seu cadastro: o topo e o botão ficam parados, só o meio rola. */
.fxs #fx-cla+.body:has(>form:not(.hidden)){padding:0;overflow:hidden;height:100%}
.fxs #form-cliente-completar:not(.hidden){height:100%;display:flex;flex-direction:column;background:#fff;color:#17141f}
.fxs .fx-cad-topo{flex:none;display:flex;align-items:center;gap:14px;padding:calc(env(safe-area-inset-top,0px) + 14px) 20px 14px;background:#fff;border-bottom:1px solid #ece9f4}
.fxs .fx-cad-topo .fx-cla-volta{position:static;flex:none;background:#f3f1f8}
.fxs .fx-cad-topo h1{margin:0;font-size:21px;line-height:1.15;font-weight:700;letter-spacing:-.025em;color:#17141f}
.fxs .fx-cad-corpo{flex:1;min-height:0;overflow-y:auto;padding:4px 20px 24px;scrollbar-width:none}
.fxs .fx-cad-corpo>*{max-width:520px;margin-left:auto!important;margin-right:auto!important}
.fxs .fx-cad-corpo h2{margin:24px 0 12px;font-size:17px;font-weight:700;letter-spacing:-.02em;color:#17141f}
.fxs .fx-cad-corpo .fld{display:block;margin:0 0 12px;min-width:0}
.fxs .fx-cad-corpo .fld-l{display:block;margin:0 0 6px;font-size:13.5px;font-weight:600;color:#4a4560}
.fxs .fx-cad-corpo .inp{height:52px;padding:0 14px;border:1.5px solid transparent;border-radius:14px;background:#f3f1f8;box-shadow:none}
.fxs .fx-cad-corpo .inp:focus-within{border-color:#6a3df0;background:#fff}
.fxs .fx-cad-corpo .inp.erro{border-color:#c8283c;background:#fff}
.fxs .fx-cad-corpo .inp input{min-width:0;width:100%;font-size:16.5px;font-weight:550;color:#17141f}
.fxs .fx-cad-corpo .inp input::placeholder{color:#716b85;font-weight:450}
.fxs .fx-cad-l{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}
.fxs .fx-cad-uf{grid-template-columns:minmax(0,1fr) 76px}
.fxs .fx-cad-pe{flex:none;padding:12px 20px calc(env(safe-area-inset-bottom,0px) + 14px);background:#fff;border-top:1px solid #ece9f4}
.fxs .fx-cad-pe .fx-cla-ir{max-width:520px;margin:0 auto;background:#6a3df0}
.fxs .fx-cad-pe p{max-width:520px;margin:0 auto 10px;font-size:14px;line-height:1.35;font-weight:550;color:#b3172b}
.fxs .fx-cad-pe p:empty{display:none}
/* Foto da entrega */
.fxs .fx-entrega-foto{position:relative;box-sizing:border-box;padding:14px;min-height:72px}
.fxs .fx-entrega-foto .grow{min-width:0}
.fxs .fx-entrega-foto .grow>*{display:block}
.fxs .fx-entrega-foto img{width:48px;height:48px;border-radius:13px;object-fit:cover;flex:none}
.fxs .fx-entrega-foto input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:0}
.fxs .fx-entrega-foto:focus-within{border-color:var(--brand)}
.fxs .fx-fotos-ent{display:flex;flex-wrap:wrap;gap:12px}
.fxs .fx-fotos-ent a{width:104px;color:var(--ink);text-decoration:none;font-size:13.5px}
.fxs .fx-fotos-ent img{display:block;width:104px;height:104px;border-radius:16px;object-fit:cover;background:var(--surface-2);margin-bottom:6px}
.fxs .fx-fotos-ent :is(b,small){display:block}
.fxs .fx-fotos-ent small{color:var(--muted)}
/* Entrada da loja/entregador: caminho para quem recebe encomendas */
.fxs .fx-bv{overflow-y:auto;scrollbar-width:none}
.fxs .fx-bv::-webkit-scrollbar{display:none}
.fxs .fx-bv-mapa{position:relative;flex:1 1 500px;min-height:150px;overflow:hidden}
.fxs .fx-bv{touch-action:pan-y;user-select:none;-webkit-user-select:none}
.fxs .fx-bv-cards{display:none}
.fxs .fx-bv-cards.on{display:block}
.fxs .fx-bv-slides{display:grid}
.fxs .fx-bv-slide{grid-area:1/1;opacity:0;visibility:hidden;transform:translateX(18px);transition:opacity .12s,visibility .12s}
.fxs .fx-bv-slide.on{opacity:1;visibility:visible;transform:none;transition:opacity .3s .12s,transform .3s .12s,visibility 0s .12s}
.fxs .fx-bv-pts{display:flex;margin:6px 0 10px -3px}
.fxs .fx-bv-pts button{height:26px;padding:0 3px;border:0;background:none;display:flex;align-items:center;cursor:pointer}
.fxs .fx-bv-pts i{display:block;width:6px;height:6px;border-radius:9px;background:#ffffff33;transition:width .3s,background .3s}
.fxs .fx-bv-pts .on i{width:22px;background:var(--amber)}
@media (prefers-reduced-motion:reduce){.fxs .fx-bv-slide,.fxs .fx-bv-slide.on,.fxs .fx-bv-pts i{transition:none}}
.fxs .fx-bv-txt{flex:none;padding-bottom:env(safe-area-inset-bottom,0px)!important}
@media (max-height:700px){.fxs .fx-bv .h-xl{font-size:29px}.fxs .fx-bv .lead{font-size:14px;line-height:1.4}.fxs .fx-bv .btn{height:48px}}
@media (max-height:600px){.fxs .fx-bv-2{display:none!important}}
@media (max-width:340px){.fxs .fx-bv .h-xl{font-size:27px}.fxs .fx-bv .fx-sou-cliente{font-size:12.5px;white-space:nowrap}}
.fxs .fx-sou-cliente{height:44px;border:0;background:none;color:#cfc8e6;font:500 14.5px var(--font);cursor:pointer}
.fxs .fx-sou-cliente b{color:#fff;font-weight:650;text-decoration:underline;text-underline-offset:3px}
`;
const RESET = `/* Gerado por tools/fx-proto/build.js a partir de design/flech-redesign — não editar à mão. */${GLUE}
.fxs{font-family:var(--font);color:var(--ink);-webkit-font-smoothing:antialiased;font-feature-settings:"ss01","cv11";line-height:normal;text-align:left;letter-spacing:normal}
.fxs :is(div,span,p,h1,h2,h3,h4,b,strong,small,em,i,label,button,input,textarea,a,section,nav,aside,header,kbd,time,table,thead,tbody,tr,th,td,ul,li,img):not(:where(.fx-legacy,.fx-legacy *)){all:revert;box-sizing:border-box}
`;
fs.writeFileSync(path.join(ROOT, 'fx-proto.css'), RESET + scopeCss(rawCss) + '\n');
console.log('fx-proto.css gerado');

/* ---------- fx-ui.js: as peças do protótipo (ícones, mapa, gráficos, linhas…) para telas com dados reais ---------- */
const uiSrc = read('js/icons.js') + '\n' + read('js/ui.js') + '\n' + read('js/screens-ads.js').split('const CR = [')[0];
fs.writeFileSync(path.join(ROOT, 'fx-ui.js'), `/* Gerado por tools/fx-proto/build.js a partir de design/flech-redesign — não editar à mão. */
window.FX = (function () {
${uiSrc}
return { ic, logoMark, av, badge, st, STATUS, fld, seg, toggle, steps, sheet, row, tile, brl, mapSVG, spark, bars, area, donut, ring, tabBar, coin, ICONS };
})();
`);
fs.appendFileSync(path.join(ROOT, 'fx-ui.js'), '\n' + fs.readFileSync(path.join(__dirname, 'app-glue.js'), 'utf8'));
console.log('fx-ui.js gerado');

/* ---------- HTML: renderiza telas do protótipo ---------- */
// Para cada tela: destino do protótipo → função real do app
// Boas-vindas em carrossel (dono, 28/12): loja, entregador e cliente. A troca fica em app-glue.js.
function boasVindasCarrossel(html, ic) {
  const troca = (de, para) => { if (!de.test(html)) throw new Error('boas-vindas: trecho não encontrado ' + de); html = html.replace(de, para); };
  const card = (pos, extra, bola, t, sub, atraso) => `<div class="glass${extra}" style="position:absolute;${pos};padding:11px 13px;display:flex;gap:10px;align-items:center;animation:pop .6s ${atraso}s both">${bola}<div><b style="font-size:14px">${t}</b><div class="tiny" style="color:#bdb6d6">${sub}</div></div></div>`;
  const tile = (tom, icone) => `<span class="tile tile-${tom}" style="width:36px;height:36px;border-radius:12px">${ic(icone, 18)}</span>`;
  const par = (a, b) => card('left:20px;top:22%', '', ...a, .1) + card('right:18px;top:60%', ' fx-bv-2', ...b, .3);
  troca(/(<div class="glass" style="position:absolute;left:20px[\s\S]*?)(\n\s*<\/div>\n\s*<div class="fx-bv-txt")/, (m, cards, fim) => `<div class="fx-bv-cards on">${cards}</div>
      <div class="fx-bv-cards">${par([tile('amber', 'route'), 'Nova rota perto de você', '4 entregas · Pinheiros'], [tile('ok', 'wallet'), 'Saque enviado', 'Pix na sua conta'])}</div>
      <div class="fx-bv-cards">${par([tile('brand', 'pin'), 'Chega em 8 min', 'Acompanhe no mapa'], [tile('ok', 'lock'), 'Código de entrega', 'Só você recebe'])}</div>${fim}`);
  const slide = (l1, l2, dest, texto) => `<div class="fx-bv-slide" aria-hidden="true"><h1 class="h-xl" style="color:#fff">${l1}<br>${l2}<span style="color:var(--amber)">${dest}</span></h1><p class="lead" style="color:#a9a3c2">${texto}</p></div>`;
  troca(/(<h1 class="h-xl"[\s\S]*?<\/p>)\s*<div style="display:flex;gap:6px;margin:16px 0 20px">[\s\S]*?<\/div>/, (m, loja) => `<div class="fx-bv-slides"><div class="fx-bv-slide on">${loja}</div>
      ${slide('Rotas perto de você', 'no ', 'seu horário.', 'Escolha as entregas, conclua a rota e receba seus ganhos por Pix.')}
      ${slide('Sua encomenda', 'sempre ', 'à vista.', 'Acompanhe o entregador ao vivo, fale com ele e receba com código.')}</div>
      <div class="fx-bv-pts">${['Para lojas', 'Para entregadores', 'Para quem recebe'].map((r, k) => `<button type="button" class="${k ? '' : 'on'}" aria-label="${r}" onclick="fxBvIr(${k})"><i></i></button>`).join('')}</div>`);
  return html;
}
const ACTIONS = {
  'boas-vindas': { 'cadastro-tipo': "alternarAuth('cadastrar')", 'login': "alternarAuth('entrar')" },
};
let ids = process.argv.slice(2);
if (!ids.length) ids = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<!-- fx:([a-z0-9-]+) -->/g)].map(m => m[1]);
if (ids.length) {
  const index = read('index.html');
  const scripts = [...index.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]).filter(s => !s.endsWith('main.js'));
  const ctx = vm.createContext({ console, Math, Object, Array, String, Number, JSON });
  // O mesmo desenho do app: Casa, Apartamento, Comercial e a chave "Tem portaria".
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/core/local.js'), 'utf8').replace(/^export /gm, ''), ctx, { filename: 'local.js' });
  scripts.forEach(s => vm.runInContext(read(s), ctx, { filename: s }));
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'app-screens.js'), 'utf8'), ctx, { filename: 'app-screens.js' });
  vm.runInContext('statusBar = () => ""', ctx);
  fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
  let index_app = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ids.forEach(id => {
    let html = vm.runInContext(`renderScreen(${JSON.stringify(id)})`, ctx).replace(/<div class="home-ind[^"]*"><\/div>/g, '');
    // Botões do protótipo (data-go) viram as funções reais do app
    const map = ACTIONS[id] || {};
    html = html.replace(/data-go="([^"]+)"/g, (m, go) => map[go] ? `onclick="${map[go]}"` : m);
    // Quem recebe encomendas tem entrada própria, separada da loja e do entregador.
    if (id === 'boas-vindas') html = html.replace(/(Já tenho conta<\/button>)/, `$1\n        <button type="button" class="fx-sou-cliente" onclick="location.hash='#/cliente'">Está esperando uma encomenda? <b>Entre aqui</b></button>`).replace('padding-bottom:40px', 'padding-bottom:12px').replace('margin:18px 0 auto', 'margin:16px 0 20px')
      // O mapa encolhe conforme a altura da tela: os botões ficam sempre à vista.
      .replace('class="scr scr-dark ', 'class="scr scr-dark fx-bv ')
      .replace('<div style="position:relative;height:500px;flex:none;overflow:hidden">', '<div class="fx-bv-mapa">')
      .replace('class="glass" style="position:absolute;left:20px;top:110px;', 'class="glass" style="position:absolute;left:20px;top:22%;')
      .replace('class="glass" style="position:absolute;right:18px;top:300px;', 'class="glass fx-bv-2" style="position:absolute;right:18px;top:60%;')
      .replace('<div style="padding:0 24px;margin-top:-24px;position:relative;flex:1;', '<div class="fx-bv-txt" style="padding:0 24px;margin-top:-24px;position:relative;');
    if (id === 'boas-vindas') html = boasVindasCarrossel(html, (n, t) => vm.runInContext(`ic(${JSON.stringify(n)}, ${t})`, ctx));
    fs.writeFileSync(path.join(__dirname, 'out', id + '.html'), html);
    const re = new RegExp(`(<!-- fx:${id} -->)[\\s\\S]*?(<!-- /fx:${id} -->)`);
    if (re.test(index_app)) { index_app = index_app.replace(re, (m, a, b) => a + '\n' + html + '\n' + b); console.log('injetado em index.html:', id); }
    console.log('out/' + id + '.html', html.length + ' bytes');
  });
  // Versão nova nos arquivos a cada build: o navegador (PC ou celular) não usa cópia velha.
  const ver = Date.now().toString(36);
  index_app = index_app
    .replace(/src="fx-ui\.js(\?v=[^"]*)?"/, `src="fx-ui.js?v=${ver}"`)
    .replace(/src="app\.js(\?v=[^"]*)?"/, `src="app.js?v=${ver}"`)
    .replace(/href="fx-proto\.css(\?v=[^"]*)?"/, `href="fx-proto.css?v=${ver}"`);
  fs.writeFileSync(path.join(ROOT, 'index.html'), index_app);
}
