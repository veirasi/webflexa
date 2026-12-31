// ============================================================================
// core/rotas-publicas.js: página #/rotas, aberta a quem não tem conta (dono, 31/12/2026).
// Mostra algumas rotas livres, sem loja nem endereço. Detalhes e a lista toda pedem para entrar.
// Fica por cima do app e não depende do login. Os dados vêm de /rotas-publicas, já filtrados.
// ============================================================================
import { FLEXA_PAYMENTS_PROXY_URL } from './config.js';

const CHAVE = 'fxRotaPub'; // rota escolhida antes de entrar
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const brl = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const plural = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;
const TRACOS = {
    pin: '<path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    doc: '<path d="M14 2H6v20h12V6z"/><path d="M14 2v4h4M9 13h6M9 17h4"/>',
    moto: '<circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M8.500 17h6l3-7h-4M6 12h5l3 5M15 6h2.500l1 4"/>'
};
const ic = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRACOS[n]}</svg>`;
const MARCA = '<svg width="38" height="38" viewBox="205 205 610 610" aria-hidden="true"><g transform="translate(136.5 144) scale(7.51)"><ellipse cx="70" cy="80" rx="20" ry="6.5" fill="none" stroke="#FFB020" stroke-width="4"/><path d="M22 20 71 81.200" stroke="#fff" stroke-width="7"/><ellipse cx="70" cy="80" rx="8.500" ry="3.600" fill="#fff"/><path d="M39.730 36.560 42.070 21.880 33.320 10.940 28.480 22.500ZM34.270 40.940 19.430 40 10.680 29.060 23.020 26.880Z" fill="#FFB020"/></g></svg>';
const SETA = '<svg width="20" height="18" viewBox="0 0 20 18" aria-hidden="true"><path d="M2 1 19 9 2 17 6 9Z" fill="currentColor"/></svg>';

let dados = null; // null: carregando; false: falhou
let relogio = 0;

const naPagina = () => /^#\/rotas\/?(\?.*)?$/i.test(location.hash);
const el = () => document.getElementById('fx-rotas-pub');

function coleta(ms) {
    const d = new Date(ms), hoje = new Date();
    const dia = d.toDateString() === hoje.toDateString() ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ';
    return `Coleta ${dia || 'às '}${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}
function rotaHtml(r, i, maior) {
    const n = Math.min(12, r.paradas);
    const selo = r.coletaEm > Date.now() ? coleta(r.coletaEm) : r.rapida ? 'Entrega rápida' : '';
    const nome = r.de && r.para && r.de !== r.para ? `${r.de} até ${r.para}` : r.para || r.de || 'Rota';
    return `<button type="button" class="rt" data-rota="${i}"><span class="n">${esc(nome)}</span><span class="v">${brl(r.valor)}</span>
      <span class="tr"><span style="width:${Math.max(24, Math.min(100, (r.km / maior) * 100)).toFixed(1)}%">${Array.from({ length: n }, (_, k) => `<i style="left:${(k / n) * 100}%"></i>`).join('')}${SETA}</span></span>
      <span class="k"><span>${esc(r.km.toLocaleString('pt-BR'))} km</span><span>${plural(r.paradas, 'parada', 'paradas')}</span>${r.min ? `<span>${r.min >= 60 ? `${Math.floor(r.min / 60)} h ${r.min % 60 ? `${r.min % 60} min` : ''}` : `${r.min} min`}</span>` : ''}${selo ? `<em>${esc(selo)}</em>` : ''}</span></button>`;
}
function listaHtml() {
    if (dados === null) return '<div class="vz" role="status"><h2>Buscando rotas…</h2></div>';
    if (dados === false) return '<div class="vz"><h2>Não foi possível carregar</h2><button type="button" class="bt p" data-ir="de-novo">Tentar de novo</button></div>';
    if (!dados.total) return '<div class="vz"><h2>Nenhuma rota agora</h2><button type="button" class="bt p" data-ir="criar">Criar conta</button></div>';
    const maior = Math.max(1, ...dados.rotas.map((r) => r.km));
    return `<div class="lst">${dados.rotas.map((r, i) => rotaHtml(r, i, maior)).join('')}</div>
      <div class="mais"><button type="button" class="bt p" data-ir="todas">${dados.total > dados.rotas.length ? 'Ver todas as rotas' : 'Ver detalhes'}</button><p>Já tem conta? <button type="button" class="lk" data-ir="entrar">Entrar</button></p></div>`;
}
function lugar() {
    const c = dados?.cidades || [];
    if (!dados?.total || !c.length) return '';
    return c.length === 1 ? c[0] : `${c[0]} e mais ${plural(c.length - 1, 'cidade', 'cidades')}`;
}
function pintar() {
    const e = el();
    if (!e) return;
    e.querySelector('h1').textContent = dados?.total ? `${plural(dados.total, 'rota', 'rotas')} para entregar agora` : 'Rotas para entregadores';
    const cid = e.querySelector('.cid');
    cid.hidden = !lugar();
    cid.lastElementChild.textContent = lugar();
    e.querySelector('#fx-rp-lista').innerHTML = listaHtml();
}
async function buscar() {
    try {
        const r = await fetch(`${FLEXA_PAYMENTS_PROXY_URL}/rotas-publicas`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        const j = await r.json();
        if (!r.ok || !Array.isArray(j.rotas)) throw new Error(String(r.status));
        dados = j;
    } catch (err) {
        console.warn('Rotas públicas:', err);
        if (!dados) dados = false; // já tinha lista: mantém a última
    }
    if (!document.querySelector('#fx-rotas-pub .fun')) pintar();
}
function abrir() {
    if (el()) return;
    const e = document.createElement('div');
    e.id = 'fx-rotas-pub';
    e.className = 'fx-rp';
    e.innerHTML = `<div class="pg"><header class="cab"><div class="m"><span class="mar">${MARCA}flech</span><button type="button" class="ent" data-ir="entrar">Entrar</button></div><h1></h1><span class="cid" hidden>${ic('pin', 18)}<span></span></span></header>
      <main><div id="fx-rp-lista"></div>
      <section class="cmo"><h2>Comece a entregar</h2><ol><li>${ic('user', 25)}Crie sua conta</li><li>${ic('doc', 25)}Envie seus documentos</li><li>${ic('moto', 25)}Aprovado, aceite rotas</li></ol><button type="button" class="bt e" data-ir="criar">Quero entregar</button></section>
      <footer class="pe"><button type="button" data-ir="termos">Termos de uso</button><button type="button" data-ir="privacidade">Privacidade</button></footer></main></div>`;
    e.addEventListener('click', tocar);
    document.body.appendChild(e);
    document.documentElement.classList.add('fx-rp-on');
    dados = null;
    pintar();
    buscar();
    clearInterval(relogio);
    relogio = setInterval(() => { if (!document.hidden) buscar(); }, 60000);
}
function fechar() {
    clearInterval(relogio);
    el()?.remove();
    document.documentElement.classList.remove('fx-rp-on');
}
function folha(r) {
    const e = el();
    e.querySelector('.fun')?.remove();
    e.insertAdjacentHTML('beforeend', `<div class="fun" data-fecha><div class="fol" role="dialog" aria-modal="true" aria-label="Entrar"><h2>${r ? 'Entre para ver a rota' : 'Entre para ver todas'}</h2>${r ? `<div class="r"><span>${esc([r.de, r.para].filter(Boolean).join(' até '))}</span><span>${brl(r.valor)}</span></div>` : ''}<button type="button" class="bt p" data-ir="entrar">Entrar</button><button type="button" class="bt c" data-ir="criar">Criar conta</button></div></div>`);
    e.querySelector('.fun .bt').focus();
}
function sair(modo) {
    location.hash = ''; // o hashchange fecha a página
    fechar();
    if (window.usuarioLogado) return;
    if (modo === 'criar') window.fxTipoCadastro = 'entrega';
    window.navegar?.('view-auth');
    window.alternarAuth?.(modo === 'criar' ? 'cadastrar' : 'entrar');
}
function tocar(ev) {
    if (ev.target.matches('[data-fecha]')) { ev.target.remove(); return; }
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.rota !== undefined) {
        const r = dados.rotas[Number(b.dataset.rota)];
        guardar(r.id);
        folha(r);
        return;
    }
    const ir = b.dataset.ir;
    if (ir === 'todas') { guardar(''); folha(); }
    else if (ir === 'entrar' || ir === 'criar') sair(ir);
    else if (ir === 'de-novo') { dados = null; pintar(); buscar(); }
    else window.fxLegalAbrir?.(ir);
}
function guardar(id) { try { sessionStorage.setItem(CHAVE, JSON.stringify({ id, em: Date.now() })); } catch (_) { /* sem armazenamento: entra no Início */ } }
/** A rota que a pessoa tocou antes de entrar: { id } uma vez só, ou null. */
export function fxRotaPubPegar() {
    try {
        const g = JSON.parse(sessionStorage.getItem(CHAVE) || 'null');
        sessionStorage.removeItem(CHAVE);
        return g && Date.now() - g.em < 60 * 60 * 1000 ? g : null;
    } catch (_) { return null; }
}
function conferir() { if (naPagina()) abrir(); else fechar(); }
window.addEventListener('hashchange', conferir);
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') document.querySelector('#fx-rotas-pub .fun')?.remove(); });
conferir();
