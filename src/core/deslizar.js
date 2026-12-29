// Deslizar para a esquerda nas listas (Editar / Excluir) e aviso de rodapé com "Desfazer".
// O card segue o dedo; os botões entram um depois do outro. Arrastar até o fim já exclui.
const LARG = { 1: 80, 2: 140 };
const ABERTO = 'sw';
let g = null; // gesto em andamento

const cartao = (w) => w.querySelector(':scope > .fx-swipe-c');
const largura = (w) => LARG[w.querySelectorAll(':scope > .fx-sw-acts > button').length] || 0;
const entre = (v) => Math.max(0, Math.min(1, v));

function posicionar(w, x) {
    const L = largura(w);
    const c = cartao(w);
    if (c) c.style.transform = x ? `translateX(${-x}px)` : '';
    const bts = [...w.querySelectorAll(':scope > .fx-sw-acts > button')].reverse();
    bts.forEach((b, i) => b.style.setProperty('--p', entre((x - i * 46) / (L - i * 46) * 1.25).toFixed(3)));
}

export function fxSwFechar(menos = null) {
    document.querySelectorAll('.fx-swipe.sw').forEach((w) => {
        if (w === menos || w.classList.contains('sw-sai')) return;
        w.classList.remove('sw-aberto', 'sw-cheio', 'sw-arrasta');
        posicionar(w, 0);
        clearTimeout(w._sw);
        w._sw = setTimeout(() => { if (!w.classList.contains('sw-aberto') && !w.classList.contains('sw-arrasta')) w.classList.remove(ABERTO); }, 320);
    });
}

function abrir(w) {
    w.classList.add(ABERTO, 'sw-aberto');
    w.classList.remove('sw-cheio', 'sw-arrasta');
    posicionar(w, largura(w));
}

/** O card sai pela esquerda e a linha se fecha. */
export function fxSwSair(w) {
    if (!w) return Promise.resolve();
    clearTimeout(w._sw);
    w.style.height = `${w.offsetHeight}px`;
    w.classList.remove('sw-arrasta');
    w.classList.add(ABERTO, 'sw-cheio', 'sw-sai');
    const c = cartao(w);
    if (c) c.style.transform = 'translateX(-105%)';
    return new Promise((ok) => {
        setTimeout(() => { w.classList.add('sw-fecha'); w.style.height = '0px'; }, 230);
        setTimeout(ok, 500);
    });
}

/** Destaca a linha que voltou depois do "Desfazer". */
export function fxSwVoltou(id) {
    const w = document.getElementById(id);
    if (!w) return;
    w.classList.add('sw-voltou');
    setTimeout(() => w.classList.remove('sw-voltou'), 900);
}

export function fxSwIniciar() {
    document.addEventListener('pointerdown', (e) => {
        if (e.button) return;
        const w = e.target.closest?.('.fx-swipe');
        fxSwFechar(w);
        const c = w && e.target.closest('.fx-swipe-c');
        if (!c || !largura(w) || w.classList.contains('sw-sai')) return;
        g = { w, x0: e.clientX, y0: e.clientY, base: w.classList.contains('sw-aberto') ? largura(w) : 0, id: e.pointerId, x: 0, andou: false, eraAberto: w.classList.contains('sw-aberto') };
    });
    document.addEventListener('pointermove', (e) => {
        if (!g || e.pointerId !== g.id) return;
        const dx = g.x0 - e.clientX;
        if (!g.andou) {
            if (Math.abs(dx) < 8) { if (Math.abs(e.clientY - g.y0) > 12) g = null; return; }
            if (Math.abs(dx) < Math.abs(e.clientY - g.y0)) { g = null; return; }
            g.andou = true;
            clearTimeout(g.w._sw);
            g.w.classList.add(ABERTO, 'sw-arrasta');
            document.body.classList.add('fx-sw-ativo');
        }
        const L = largura(g.w);
        const temExcluir = !!g.w.querySelector('.fx-sw-del');
        let x = Math.max(0, g.base + dx);
        if (!temExcluir && x > L) x = L + (x - L) * 0.25;
        g.x = x;
        const cheio = temExcluir && x > Math.max(L + 50, g.w.offsetWidth * 0.62);
        if (cheio !== g.w.classList.contains('sw-cheio')) { g.w.classList.toggle('sw-cheio', cheio); if (cheio) navigator.vibrate?.(12); }
        posicionar(g.w, x);
    });
    const soltar = (e) => {
        if (!g || e.pointerId !== g.id) return;
        const { w, x, andou, base } = g;
        g = null;
        if (!andou) return;
        document.body.classList.remove('fx-sw-ativo');
        w._naoClica = Date.now();
        w.classList.remove('sw-arrasta');
        if (e.type === 'pointerup' && w.classList.contains('sw-cheio')) {
            abrir(w);
            w.querySelector('.fx-sw-del')?.click();
        } else if (base ? x > largura(w) * 0.7 : x > largura(w) * 0.35) abrir(w);
        else fxSwFechar();
    };
    document.addEventListener('pointerup', soltar);
    document.addEventListener('pointercancel', soltar);
    // Depois de arrastar, ou com os botões à mostra, o toque no card só fecha.
    document.addEventListener('click', (e) => {
        const c = e.target.closest?.('.fx-swipe-c');
        const w = c?.closest('.fx-swipe');
        if (!w) return;
        if (Date.now() - (w._naoClica || 0) < 350) { e.preventDefault(); e.stopPropagation(); return; }
        if (w.classList.contains('sw-aberto')) { e.preventDefault(); e.stopPropagation(); fxSwFechar(); }
    }, true);
}

/** Botões que ficam atrás do card. `editar` e `excluir` são o código do onclick. */
export function fxSwBotoes({ editar = '', excluir = '' }) {
    const ic = window.FX.ic;
    return `<div class="fx-sw-acts">${editar ? `<button type="button" class="fx-sw-ed" onclick="event.stopPropagation(); fxSwFechar(); ${editar}"><i>${ic('edit', 19)}</i>Editar</button>` : ''}${excluir ? `<button type="button" class="fx-sw-del" onclick="event.stopPropagation(); ${excluir}"><i>${ic('trash', 19)}</i>Excluir</button>` : ''}</div>`;
}

// ---- Aviso de rodapé: contador + Desfazer. Um por vez; um novo conclui o anterior. ----
let aviso = null;
export function fxDesfazer({ texto, segundos = 6, aoDesfazer, aoFim }) {
    aviso?.concluir();
    document.querySelectorAll('.fx-desf').forEach((x) => x.remove());
    const el = document.createElement('div');
    el.className = 'fx-desf';
    el.setAttribute('role', 'status');
    el.style.setProperty('--seg', `${segundos}s`);
    el.innerHTML = '<span class="fx-desf-n"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5"/><circle class="v" cx="18" cy="18" r="15.5" pathLength="100"/></svg><b></b></span><span class="fx-desf-t"></span><button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>Desfazer</button>';
    el.querySelector('.fx-desf-t').textContent = texto;
    const num = el.querySelector('b');
    num.textContent = segundos;
    document.body.appendChild(el);
    const fim = Date.now() + segundos * 1000;
    const sumir = () => { el.classList.add('sai'); setTimeout(() => el.remove(), 260); };
    const eu = { concluir() { if (aviso !== eu) return; aviso = null; clearInterval(t); sumir(); aoFim?.(); } };
    const t = setInterval(() => {
        const s = Math.ceil((fim - Date.now()) / 1000);
        if (s <= 0) return eu.concluir();
        if (String(s) !== num.textContent) { num.textContent = s; num.animate?.([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' }); }
    }, 120);
    aviso = eu;
    el.querySelector('button').onclick = () => {
        if (aviso !== eu) return;
        aviso = null;
        clearInterval(t);
        el.classList.add('ok');
        el.querySelector('.fx-desf-n').innerHTML = '<svg viewBox="0 0 24 24" class="c" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
        el.querySelector('.fx-desf-t').textContent = 'Pronto, voltou!';
        el.querySelector('button').remove();
        setTimeout(sumir, 1300);
        aoDesfazer?.();
    };
}
