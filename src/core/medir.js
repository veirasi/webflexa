// ============================================================================
// core/medir.js — Google Analytics: conta só quais telas são abertas
// ============================================================================
// O endereço real do app NUNCA vai para o Google: ele traz o código do rastreio e o do login automático.
// Vai um endereço inventado (/loja/rotas) e o nome da tela. Sem nome, e-mail, endereço, pedido ou anúncios.
// Só começa depois que a pessoa aceita o aviso de cookies (dono, 31/12/2026). Recusou: nada é carregado.
// Não mede no computador de testes, no painel do administrador nem de quem pede privacidade ao navegador.
// Na conta do Analytics a "Medição otimizada" fica DESLIGADA: ela mandaria os links tocados (WhatsApp, Maps).
// ============================================================================

import { auth } from './firebase.js';

const ID = 'G-ECQFDYHQWL';
const TELAS = {
    'view-auth': 'Entrar', 'view-recuperar': 'Nova senha', 'view-dash-loja': 'Início', 'view-dash-entregador': 'Início',
    'view-novo-envio': 'Envios', 'view-perfil': 'Perfil', 'view-perfil-entregador': 'Perfil', 'view-rotas': 'Rotas',
    'view-chat': 'Chat', 'view-buscar': 'Buscar rotas'
};
const ABAS = { pedidos: 'Pedidos', descobrir: 'Descobrir', moedas: 'Moedas', perfil: 'Perfil' };
const PESSOAS = { loja: 'Loja', entregador: 'Entregador', cliente: 'Cliente', visitante: 'Visitante' };

const endereco = (txt) => txt.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** A tela aberta agora: { quem, tela } — ou null quando não é para contar. */
export function fxTelaAberta() {
    if (document.getElementById('fx-rotas-pub')) return { quem: 'visitante', tela: 'Rotas disponíveis' };
    const id = document.querySelector('.view.active')?.id;
    if (id === 'view-rastreio-publico') {
        if (/rastreio\//i.test(location.hash)) return { quem: 'cliente', tela: 'Rastreio' };
        const nav = document.getElementById('cliente-app-nav');
        const aba = nav?.getClientRects().length && nav.querySelector('.cliente-app-nav-item.active')?.dataset.clienteTab;
        return { quem: 'cliente', tela: ABAS[aba] || 'Entrar' };
    }
    if (!TELAS[id]) return null;
    if (id === 'view-auth' || id === 'view-recuperar') return { quem: 'visitante', tela: TELAS[id] };
    const tipo = String(window.usuarioLogado?.tipo || 'loja').toLowerCase();
    if (tipo === 'master' || tipo === 'admin') return null;
    return { quem: tipo.startsWith('entrega') ? 'entregador' : 'loja', tela: TELAS[id] };
}

function ligar() {
    const dl = window.dataLayer = window.dataLayer || [];
    function gtag() { dl.push(arguments); } // o Google só entende `arguments`, não uma lista comum
    let ultima = '', espera = 0, pronto = false;

    const contar = () => {
        const t = fxTelaAberta();
        if (!t) return;
        const caminho = `/${t.quem}/${endereco(t.tela)}`;
        if (caminho === ultima) return;
        ultima = caminho;
        const pagina = { page_location: location.origin + caminho, page_title: `${PESSOAS[t.quem]} · ${t.tela}`, page_referrer: document.referrer.split(/[?#]/)[0] };
        if (!pronto) gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
        gtag('set', pagina);
        gtag('set', 'user_properties', { perfil: t.quem });
        if (!pronto) {
            pronto = true;
            gtag('js', new Date());
            gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
            const s = document.createElement('script');
            s.async = true;
            s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
            document.head.appendChild(s);
            return; // a primeira tela já vai junto com o config; mandar de novo contaria em dobro
        }
        gtag('event', 'page_view', pagina);
    };
    const mudou = () => { clearTimeout(espera); espera = setTimeout(contar, 400); };

    const olho = new MutationObserver(mudou);
    document.querySelectorAll('.view, #cliente-app-nav, .cliente-app-nav-item').forEach((el) => olho.observe(el, { attributes: true, attributeFilter: ['class', 'style'] }));
    window.addEventListener('hashchange', mudou);
    mudou();
}

const COOKIES = 'fxCookies'; // 'sim' ou 'nao'
const escolha = () => { try { return localStorage.getItem(COOKIES) || ''; } catch (_) { return 'nao'; } };
let ligado = false;
const podeMedir = () => /^https:$/.test(location.protocol) && !/^(localhost|127\.|\[)/.test(location.hostname) && !navigator.globalPrivacyControl;
function comecar() { if (!ligado && podeMedir() && escolha() === 'sim') { ligado = true; ligar(); } }
function responder(sim) {
    try { localStorage.setItem(COOKIES, sim ? 'sim' : 'nao'); } catch (_) { /* sem armazenamento: pergunta de novo depois */ }
    document.getElementById('fx-ck')?.remove();
    if (sim) { comecar(); return; }
    // Recusou depois de ter aceitado: apaga os cookies do Google e para de contar.
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga/.test(n)).forEach((n) => {
        ['', `;domain=${location.hostname}`, `;domain=.${location.hostname}`].forEach((dom) => { document.cookie = `${n}=;path=/;max-age=0${dom}`; });
    });
    if (ligado) location.reload();
}
// Desce do topo por cima da tela, como uma notificação, e some em 10 s. Sem resposta não conta nada e pergunta na próxima visita.
// Aberta pela Privacidade (porCima), espera a resposta.
export function fxCookiesPerguntar(porCima) {
    document.getElementById('fx-ck')?.remove();
    const el = document.createElement('div');
    el.id = 'fx-ck';
    el.className = porCima ? 'fx-ck fixa' : 'fx-ck';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Cookies');
    el.innerHTML = '<span>Cookies para contar visitas?</span><button type="button">Recusar</button><button type="button">Aceitar</button>';
    const [nao, sim] = el.querySelectorAll('button');
    nao.onclick = () => responder(false);
    sim.onclick = () => responder(true);
    document.body.appendChild(el);
    if (porCima) return;
    const sumir = () => { if (el.matches(':hover,:focus-within')) { setTimeout(sumir, 3000); return; } el.classList.add('sai'); setTimeout(() => el.remove(), 300); };
    setTimeout(sumir, 10000);
}
window.fxCookiesPerguntar = fxCookiesPerguntar;

if (podeMedir()) {
    // Espera saber se a pessoa já está na conta: senão contaria "Entrar" toda vez que o app abre.
    const parar = auth.onAuthStateChanged(() => {
        parar();
        setTimeout(() => { if (escolha()) comecar(); else if (!document.body.classList.contains('admin-mode')) fxCookiesPerguntar(); }, 2500);
    });
}
