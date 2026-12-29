// Botão "deslizar para confirmar": arrastar a seta até o fim ou só tocar (a seta corre sozinha).
// A função em data-acao é chamada quando o preenchimento termina, recebendo o próprio botão.
let g = null;
const PUXADOR = 48;
const FOLGA = 5;
const curso = (b) => Math.max(1, b.offsetWidth - PUXADOR - FOLGA * 2);

function por(b, x) {
    b.style.setProperty('--x', `${x}px`);
    b.style.setProperty('--f', (x / curso(b)).toFixed(3));
}
function voltar(b) {
    b.classList.remove('arrasta', 'ok');
    por(b, 0);
}
function concluir(b) {
    if (b.classList.contains('ok')) return;
    b.classList.remove('arrasta');
    b.classList.add('ok');
    por(b, curso(b));
    navigator.vibrate?.(18);
    // Menos de 1 s no total: depois disso o celular bloqueia a abertura do mapa.
    setTimeout(() => {
        if (!b.isConnected) return;
        window[b.dataset.acao]?.(b);
        setTimeout(() => { if (b.isConnected) voltar(b); }, 1200);
    }, 430);
}

export function fxBotaoDeslizarIniciar() {
    document.addEventListener('pointerdown', (e) => {
        const b = !e.button && e.target.closest?.('.fx-dsl');
        if (!b || b.classList.contains('ok')) return;
        g = { b, x0: e.clientX, id: e.pointerId, x: 0, andou: false };
        try { b.setPointerCapture(e.pointerId); } catch (_) { /* segue sem captura */ }
    });
    document.addEventListener('pointermove', (e) => {
        if (!g || e.pointerId !== g.id) return;
        if (!g.b.isConnected) { g = null; return; }
        const dx = e.clientX - g.x0;
        if (!g.andou && Math.abs(dx) < 6) return;
        g.andou = true;
        g.b.classList.add('arrasta');
        g.x = Math.max(0, Math.min(curso(g.b), dx));
        por(g.b, g.x);
    });
    const soltar = (e) => {
        if (!g || e.pointerId !== g.id) return;
        const { b, x, andou } = g;
        g = null;
        if (!andou) return;
        b._naoClica = Date.now();
        if (e.type === 'pointerup' && x > curso(b) * 0.75) concluir(b); else voltar(b);
    };
    document.addEventListener('pointerup', soltar);
    document.addEventListener('pointercancel', soltar);
    // Na captura: a folha da entrega segura o clique antes de ele chegar ao documento.
    document.addEventListener('click', (e) => {
        const b = e.target.closest?.('.fx-dsl');
        if (b && Date.now() - (b._naoClica || 0) > 350) concluir(b);
    }, true);
}

export function fxBotaoDeslizar({ texto, pronto, acao }) {
    const seta = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 7 7-7 7"/><path d="m12 5 7 7-7 7"/></svg><svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
    // O toque não sobe: na folha, arrastar para o lado troca de pedido.
    return `<button type="button" class="fx-dsl" data-acao="${acao}" aria-label="${texto}" ontouchstart="event.stopPropagation()" ontouchend="event.stopPropagation()"><i class="fx-dsl-f"></i><span class="fx-dsl-t">${texto}</span><span class="fx-dsl-t fim" aria-hidden="true">${pronto}</span><i class="fx-dsl-p">${seta}</i></button>`;
}
