// Animações dos momentos importantes: rota aceita, código certo, entregador encontrado, dinheiro na conta e moto no rastreio.
// Aqui só o desenho. Quem decide quando mostrar é a tela, sempre depois da resposta do servidor.
const parado = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" pathLength="1"/></svg>';

// ---- Rota aceita: o botão enche de verde. ----
export async function fxBotaoConquista(btn, texto = 'Rota sua!') {
    if (!btn?.isConnected) return;
    btn.disabled = true;
    btn.classList.add('fx-ac', 'ok');
    btn.innerHTML = `<span class="fx-ac-t">${CHECK}${texto}</span>`;
    navigator.vibrate?.([18, 50, 28]);
    await espera(1250);
}

// ---- Código certo: números verdes, ✓ se desenha e o ganho sobe. ----
export async function fxCodigoCerto(folha, ganho = '') {
    if (!folha?.isConnected) return;
    folha.querySelector('.fx-ent-otp')?.classList.add('certo');
    const el = document.createElement('div');
    el.className = 'fx-certo';
    el.setAttribute('role', 'status');
    el.innerHTML = `<div class="fx-certo-c">${CHECK}</div>${ganho ? `<b class="fx-certo-g">+ ${ganho}</b>` : '<b class="fx-certo-g so">Código certo</b>'}`;
    await espera(parado() ? 0 : 380);
    if (!folha.isConnected) return;
    folha.appendChild(el);
    navigator.vibrate?.([18, 50, 28]);
    await espera(1250);
}

// ---- Entregador encontrado: o radar fecha e vira a foto. ----
export function fxRadarViraFoto(svg, [x, y], { foto = '', iniciais = '', cor = 265 }) {
    if (!svg) return;
    svg.classList.add('fx-achou');
    const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const miolo = foto
        ? `<clipPath id="fxAchouC"><circle r="42"/></clipPath><image href="${esc(foto)}" x="-42" y="-42" width="84" height="84" preserveAspectRatio="xMidYMid slice" clip-path="url(#fxAchouC)"/>`
        : `<circle r="42" fill="hsl(${Number(cor) || 265} 62% 52%)"/><text y="11" text-anchor="middle" font-size="32" font-weight="750" fill="#fff">${esc(iniciais)}</text>`;
    svg.insertAdjacentHTML('beforeend', `<g transform="translate(${x} ${y})"><g class="fx-achou-f"><circle r="49" fill="#fff"/>${miolo}<circle r="49" class="fx-achou-a" pathLength="1" transform="rotate(-90)"/><g transform="translate(35 35)"><g class="fx-achou-k"><circle r="14" fill="#12b981" stroke="#fff" stroke-width="3.5"/><path d="m-5.5 0 4 4 7.5-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g></g></g></g>`);
    navigator.vibrate?.([18, 50, 28]);
}

// ---- Dinheiro na conta: o valor sobe contando, só quando a pessoa está vendo. ----
const saldos = new Map();
const vendo = (el) => {
    if (!el?.offsetParent || document.hidden) return false;
    const r = el.getBoundingClientRect();
    const p = document.elementFromPoint(r.left + Math.min(r.width, 60) / 2, r.top + r.height / 2);
    return !!p && (el === p || el.contains(p) || p.contains(el));
};
function brilhar(el) {
    const card = el.closest('.hero, .fx-ent-chip');
    if (!card) return;
    card.querySelector(':scope > .fx-brilho')?.remove();
    const b = document.createElement('i');
    b.className = 'fx-brilho';
    card.appendChild(b);
    setTimeout(() => b.remove(), 1600);
}
/** Primeira leitura: guarda o ponto de partida sem animar. */
export function fxSaldoPartida(chave, valor) {
    if (!saldos.has(chave)) saldos.set(chave, { v: Number(valor) || 0, alvo: Number(valor) || 0 });
}
/** Devolve o valor para escrever agora. Se entrou dinheiro, anima até o novo; se saiu, troca na hora. */
export function fxSaldoNum(chave, valor, achar, pintar) {
    valor = Number(valor) || 0;
    fxSaldoPartida(chave, valor);
    const s = saldos.get(chave);
    if (valor - s.v < 0.005 || parado()) { s.v = s.alvo = valor; return valor; }
    if (s.alvo !== valor) { s.alvo = valor; s.de = s.v; s.t0 = 0; }
    if (s.on) return s.v;
    s.on = true;
    const passo = () => {
        if (s.alvo - s.v < 0.005) { s.on = false; return; }
        const el = achar();
        if (!vendo(el)) { setTimeout(passo, 400); return; }
        if (!s.t0) { s.t0 = Date.now(); s.de = s.v; brilhar(el); }
        const p = Math.min(1, (Date.now() - s.t0) / 1100);
        s.v = p >= 1 ? s.alvo : s.de + (s.alvo - s.de) * (1 - (1 - p) ** 3);
        pintar(el, s.v);
        if (p >= 1) s.on = false; else requestAnimationFrame(passo);
    };
    setTimeout(passo, 250);
    return s.v;
}
/** Conta de zero até o valor uma vez (telas de comemoração). */
export function fxContar(el, valor, formato, atraso = 500) {
    if (!el) return;
    if (parado() || document.hidden) { el.textContent = formato(valor); return; }
    el.textContent = formato(0);
    // O fim não depende da animação: se a tela dormir no meio, o valor certo aparece do mesmo jeito.
    setTimeout(() => { el.textContent = formato(valor); }, atraso + 1000);
    setTimeout(() => {
        const t0 = Date.now();
        const passo = () => {
            const p = (Date.now() - t0) / 950;
            if (p >= 1 || !el.isConnected) return;
            el.textContent = formato(valor * (1 - (1 - p) ** 3));
            requestAnimationFrame(passo);
        };
        passo();
    }, atraso);
}

// ---- Moto andando na linha do rastreio (mapa desenhado, sem GPS). ----
const motos = new Map(); // onde a moto estava, para não voltar ao começo a cada atualização
export function fxMotoNaLinha(caixa, chave, alvo, { src, tam }, indoBuscar = false) {
    const svg = caixa?.querySelector('svg');
    const trilho = svg?.querySelector('path[stroke-dasharray="1 9"]');
    if (!trilho?.getTotalLength) return;
    const d = trilho.getAttribute('d');
    const total = trilho.getTotalLength();
    trilho.insertAdjacentHTML('afterend', `<path d="${d}" stroke="#fff" stroke-width="11" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#6a3df0" stroke-width="5.5" fill="none" stroke-linecap="round"/>`);
    const casca = trilho.nextElementSibling, feito = casca.nextElementSibling;
    svg.insertAdjacentHTML('beforeend', `<g><circle r="24" fill="#6a3df0" opacity=".16" class="pulse"/><image href="${src}" x="${-tam / 2}" y="${-tam / 2}" width="${tam}" height="${tam}"/></g>`);
    const moto = svg.lastElementChild;
    const por = (f) => {
        const p = trilho.getPointAtLength(total * f);
        const a = trilho.getPointAtLength(total * f - 7), z = trilho.getPointAtLength(total * f + 7);
        moto.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${((Math.atan2(z.y - a.y, z.x - a.x) * 180) / Math.PI + (indoBuscar ? 180 : 0)).toFixed(1)})`);
        [casca, feito].forEach((l) => l.setAttribute('stroke-dasharray', `${(total * (indoBuscar ? 0 : f)).toFixed(1)} ${total + 20}`));
        motos.set(chave, f);
    };
    if (parado()) { por(alvo); return; }
    if (indoBuscar) { // chega perto da loja e espera ali
        const ini = motos.get(chave) ?? 0.34, t1 = Date.now();
        por(ini);
        const vai = () => {
            if (!svg.isConnected) return;
            const p = Math.min(1, (Date.now() - t1) / 6000);
            por(ini + (alvo - ini) * p * (2 - p));
            if (p < 1) requestAnimationFrame(vai);
        };
        requestAnimationFrame(vai);
        return;
    }
    const de = Math.min(motos.get(chave) ?? 0.03, alvo + 0.1);
    const t0 = Date.now();
    por(de);
    // Vai até o trecho atual e segue bem devagar, sem chegar ao fim antes da hora.
    const passo = () => {
        if (!svg.isConnected) return;
        const t = (Date.now() - t0) / 1000;
        const p = Math.min(1, t / 2.2);
        const e = p < 0.5 ? 2 * p * p : 1 - ((-2 * p + 2) ** 2) / 2;
        const f = de >= alvo ? de + (alvo + 0.1 - de) * Math.min(1, t / 45) : p < 1 ? de + (alvo - de) * e : alvo + 0.1 * Math.min(1, (t - 2.2) / 45);
        por(f);
        if (t < 48) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
}
