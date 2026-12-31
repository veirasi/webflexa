// ============================================================================
// core/local.js: que lugar é o endereço (dono, 2026-12-30).
// Casa, Apartamento ou Comercial, mais a chave "Tem portaria". O app sugere pelo
// complemento até a pessoa escolher. O estado mora no próprio elemento da tela.
// ============================================================================
export const LOCAIS = { casa: 'Casa', apartamento: 'Apartamento', comercial: 'Comercial' };
const COMERCIAL = /(^|[^a-z])(sala|sl|loja|lj|conjunto|cj|piso|shopping|patio|galeria|box|escritorio|consultorio)(?![a-z])/;
const APARTAMENTO = /(^|[^a-z])(ap|apt|apto|apartamento|bloco|bl|torre|andar)(?![a-z])/;

/** Quadra e lote não dizem nada: em condomínio de casas também existem. */
export function sugerirLocal(complemento) {
    const t = String(complemento ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return COMERCIAL.test(t) ? 'comercial' : APARTAMENTO.test(t) ? 'apartamento' : 'casa';
}
// Quatro textos fixos (dono, 30/12/2026): apartamento, sala, loja ou box. Vale o primeiro que combinar.
const tem = (p) => new RegExp(`(^|[^a-z])(${p})(?![a-z])`);
const LUGARES = [[tem('box'), 'no box'], [tem('sala|sl|conjunto|cj|escritorio|consultorio'), 'na sala'], [tem('loja|lj|shopping|patio|galeria|piso'), 'na loja'], [tem('torre|bloco|bl|andar'), 'na sala']];
/** "no apartamento", "na sala", "na loja", "no box". Vazio: a entrega comum já é na porta (casa, loja de rua). */
export function lugarEntrega(e) {
    const t = String(e?.comp ?? e?.complemento ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const tipo = LOCAIS[e?.tipoLocal] ? e.tipoLocal : sugerirLocal(t);
    if (tipo !== 'comercial') return tipo === 'apartamento' ? 'no apartamento' : '';
    return LUGARES.find(([re]) => re.test(t))?.[1] || (e?.portaria === true ? 'na sala' : '');
}
/** "Apartamento com portaria". Endereço antigo, sem essa informação, não mostra nada. */
export function textoLocal(e) {
    const tipo = LOCAIS[e?.tipoLocal];
    return tipo ? tipo + (e.portaria === true ? ' com portaria' : '') : e?.portaria === true ? 'Com portaria' : '';
}
export function localHtml(prefixo, e = {}) {
    const tipo = LOCAIS[e.tipoLocal] ? e.tipoLocal : sugerirLocal(e.comp);
    const on = e.portaria === true;
    return `<div class="fx-local" data-local="${prefixo}" data-tipo="${tipo}"${tipo !== sugerirLocal(e.comp) ? ' data-mao="1"' : ''}><div class="fx-local-ops" role="group" aria-label="Tipo de endereço">${Object.entries(LOCAIS)
        .map(([k, n]) => `<button type="button" class="chip${k === tipo ? ' on' : ''}" data-local-op="${k}" aria-pressed="${k === tipo}">${n}</button>`).join('')}</div>`
        + `<div class="fx-local-p"><b>Tem portaria</b><button type="button" class="fx-local-tg" data-local-porta role="switch" aria-checked="${on}" aria-label="Tem portaria"><span class="tg${on ? ' on' : ''}"><i></i></span></button></div></div>`;
}
const achar = (prefixo) => document.querySelector(`[data-local="${prefixo}"]`);
function marcar(el, tipo) {
    el.dataset.tipo = tipo;
    el.querySelectorAll('[data-local-op]').forEach((b) => {
        const on = b.dataset.localOp === tipo;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on);
    });
}
function ligar(el, on) {
    const b = el.querySelector('[data-local-porta]');
    b.setAttribute('aria-checked', on);
    b.firstElementChild.classList.toggle('on', on);
}
export function localPor(prefixo, e = {}) {
    const el = achar(prefixo);
    if (!el) return;
    const salvo = LOCAIS[e.tipoLocal] ? e.tipoLocal : '';
    // Só vale como escolha da pessoa quando é diferente da sugestão: trocar o complemento continua sugerindo.
    if (salvo && salvo !== sugerirLocal(e.comp)) el.dataset.mao = '1'; else delete el.dataset.mao;
    marcar(el, salvo || sugerirLocal(e.comp));
    ligar(el, e.portaria === true);
}
export function localLer(prefixo) {
    const el = achar(prefixo);
    if (!el) return {};
    return { tipoLocal: el.dataset.tipo || 'casa', portaria: el.querySelector('[data-local-porta]').getAttribute('aria-checked') === 'true' };
}
export function iniciarLocal() {
    document.addEventListener('input', (ev) => {
        const id = String(ev.target?.id || '');
        const el = id.endsWith('-comp') ? achar(id.slice(0, -5)) : null;
        if (el && !el.dataset.mao) marcar(el, sugerirLocal(ev.target.value));
    });
    document.addEventListener('click', (ev) => {
        const el = ev.target.closest?.('[data-local]');
        if (!el) return;
        const op = ev.target.closest('[data-local-op]');
        if (op) { el.dataset.mao = '1'; marcar(el, op.dataset.localOp); }
        const tg = ev.target.closest('[data-local-porta]');
        if (tg) ligar(el, tg.getAttribute('aria-checked') !== 'true');
    });
}
if (typeof document !== 'undefined') iniciarLocal();
