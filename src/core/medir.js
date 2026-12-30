// ============================================================================
// core/medir.js — Google Analytics: conta só quais telas são abertas
// ============================================================================
// O endereço real do app NUNCA vai para o Google: ele traz o código do rastreio e o do login automático.
// Vai um endereço inventado (/loja/rotas) e o nome da tela. Sem nome, e-mail, endereço, pedido ou anúncios.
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

const deTeste = !/^https:$/.test(location.protocol) || /^(localhost|127\.|\[)/.test(location.hostname);
if (!deTeste && !navigator.globalPrivacyControl) {
    // Espera saber se a pessoa já está na conta: senão contaria "Entrar" toda vez que o app abre.
    const parar = auth.onAuthStateChanged(() => { parar(); setTimeout(ligar, 2500); });
}
