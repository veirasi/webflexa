// ===== Efeito mola no fim da tela (2026-12-30) =====
// No fim da rolagem, a tela estica um pouco e volta. O iPhone já faz isso sozinho, então fica de fora.
// Só mexe em transform: não muda altura, rolagem nem toque. Tela que não rola fica como está.
const MAX = 110;
const calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)');
const iphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let alvo = null, puxado = 0, base = null, x0 = 0, tocando = false, voltando = 0;
let ultY = window.scrollY, ultT = 0, veloc = 0, rodaFim = 0;

const sobra = () => document.documentElement.scrollHeight - window.innerHeight;
const noFim = () => sobra() > 8 && window.scrollY >= sobra() - 2;
const desligado = () => calmo?.matches || document.body.matches('.lojista-desktop-mode,.admin-mode');

function acharAlvo(de) {
    const tela = document.getElementById('rastreio-pub-conteudo')?.getClientRects().length
        ? document.getElementById('rastreio-pub-conteudo') : document.querySelector('.view.active');
    if (!tela || (de && !tela.contains(de))) return null;
    // Mapa, régua e listas com rolagem própria continuam com o gesto delas.
    for (let e = de; e && e !== tela; e = e.parentElement) {
        if (e.matches('.gm-style,input,textarea,select')) return null;
        if (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return null;
    }
    // Janela aberta dentro da tela sairia do lugar com o transform.
    for (const e of tela.querySelectorAll('*')) if (e.getClientRects().length && getComputedStyle(e).position === 'fixed') return null;
    return tela;
}
function corDoFundo() {
    for (let e = document.elementFromPoint(4, window.innerHeight - 3); e; e = e.parentElement) {
        const c = getComputedStyle(e).backgroundColor;
        if (c && c !== 'transparent' && !/, 0\)$/.test(c)) return c;
    }
    return 'transparent';
}
function pegar(de) {
    if (alvo) { clearTimeout(voltando); alvo.style.transition = 'none'; return true; }
    alvo = acharAlvo(de);
    if (!alvo) return false;
    alvo.style.boxShadow = `0 ${MAX}px 0 0 ${corDoFundo()}`;
    alvo.style.transition = 'none';
    return true;
}
function esticar(d) {
    puxado = (d * 0.5 * MAX) / (MAX + d * 0.5);
    alvo.style.transform = `translateY(${-puxado}px)`;
}
function soltar() {
    if (!alvo) return;
    const el = alvo;
    puxado = 0;
    el.style.transition = 'transform .46s cubic-bezier(.22,1.35,.4,1)';
    el.style.transform = 'translateY(0)';
    clearTimeout(voltando);
    voltando = setTimeout(() => {
        el.style.transition = el.style.transform = el.style.boxShadow = '';
        if (alvo === el) alvo = null;
    }, 480);
}

function ligar() {
    addEventListener('touchstart', (e) => {
        tocando = true; base = null;
        x0 = e.touches[0].clientX;
        if (e.touches.length > 1) soltar();
    }, { passive: true });
    addEventListener('touchmove', (e) => {
        if (e.touches.length > 1 || desligado()) return;
        const t = e.touches[0];
        if (!noFim()) { if (puxado) soltar(); base = null; return; }
        if (base === null || (!puxado && t.clientY > base)) { base = t.clientY; x0 = t.clientX; return; }
        const d = base - t.clientY;
        if (!puxado && (d < 6 || Math.abs(t.clientX - x0) > d)) return;
        if (d <= 0) { if (puxado) soltar(); base = null; return; }
        if (pegar(e.target)) esticar(d);
    }, { passive: true });
    const fim = () => { tocando = false; base = null; if (puxado) soltar(); };
    addEventListener('touchend', fim, { passive: true });
    addEventListener('touchcancel', fim, { passive: true });

    addEventListener('scroll', () => {
        const t = performance.now(), y = window.scrollY;
        veloc = t - ultT < 80 ? (y - ultY) / Math.max(1, t - ultT) : 0;
        ultY = y; ultT = t;
        const fimAgora = noFim();
        document.documentElement.classList.toggle('fx-no-fim', fimAgora && y > 8);
        // Chegou embalado: bate no fim e volta.
        if (fimAgora && !tocando && !alvo && veloc > 0.6 && !desligado() && pegar(null)) {
            const el = alvo;
            el.style.transition = 'transform .13s ease-out';
            el.style.transform = `translateY(${-Math.min(30, 8 + veloc * 7)}px)`;
            voltando = setTimeout(soltar, 130);
        }
    }, { passive: true });

    let roda = 0;
    addEventListener('wheel', (e) => {
        if (e.deltaY <= 0 || e.ctrlKey || !noFim() || desligado()) { roda = 0; return; }
        if (!roda && performance.now() - ultT < 60) return;
        if (!pegar(e.target)) return;
        roda = Math.min(roda + e.deltaY, 160);
        alvo.style.transition = 'transform .12s ease-out';
        esticar(roda);
        clearTimeout(rodaFim);
        rodaFim = setTimeout(() => { roda = 0; soltar(); }, 110);
    }, { passive: true });
}
if (!iphone) ligar();
