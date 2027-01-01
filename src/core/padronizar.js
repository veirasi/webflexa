// ============================================================================
// core/padronizar.js: arruma o que a pessoa digita (dono, 2026-12-30).
// Números ganham separador enquanto digita; textos são arrumados ao sair do campo.
// Só mexe em campo que a pessoa editou. Chat, senha, busca e anúncio ficam de fora.
// ============================================================================
const so = (v) => String(v ?? '').replace(/\D/g, '');

/* ---------- números ---------- */
export const mascaraCep = (v) => so(v).slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2');
export function mascaraFone(v, colado = true) {
    let n = so(v).replace(/^0+/, '');
    if (colado && n.length > 11 && n.startsWith('55')) n = n.slice(2);
    n = n.slice(0, 11);
    if (n.length < 3) return n;
    const corte = n[2] === '9' || n.length > 10 ? 7 : 6;
    return `(${n.slice(0, 2)}) ${n.slice(2, corte)}${n.length > corte ? '-' + n.slice(corte) : ''}`;
}
export function mascaraDoc(v) {
    const n = so(v).slice(0, 14);
    return n.length <= 11
        ? n.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3}\.\d{3})(\d)/, '$1.$2').replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, '$1-$2')
        : n.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{0,2})$/, (m, a, b, c, d, e) => `${a}.${b}.${c}/${d}${e ? '-' + e : ''}`);
}
const mascaraCnh = (v) => so(v).slice(0, 11); // a CNH não tem pontuação
// Placa antiga leva traço (ABC-1234); a Mercosul não leva (ABC1D23).
export function placaTxt(v) {
    const p = String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
    return p.replace(/^([A-Z]{3})(\d{2,4})$/, '$1-$2');
}
// Nas posições que só aceitam número, I vira 1 e O vira 0.
export function mascaraPlaca(v) {
    const p = String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
    const num = (c) => ({ I: '1', L: '1', O: '0' }[c] || c);
    return placaTxt(/^[A-Z]{3}/.test(p) ? [...p].map((c, i) => (i === 3 || i > 4 ? num(c) : c)).join('') : p);
}
const mascaraUf = (v) => String(v ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
export function mascaraPix(tipo, v, colado = true) {
    if (tipo === 'cpf') return mascaraDoc(so(v).slice(0, 11));
    if (tipo === 'cnpj') return mascaraDoc(v);
    if (tipo === 'telefone') return mascaraFone(v, colado);
    return tipo === 'email' ? String(v ?? '').replace(/\s/g, '').toLowerCase() : String(v ?? '').trim();
}
/** A chave é guardada sem pontuação, do jeito que o banco aceita. */
export const pixLimpo = (tipo, v) => (['cpf', 'cnpj', 'telefone'].includes(tipo) ? so(mascaraPix(tipo, v)) : mascaraPix(tipo, v));

/* ---------- textos ---------- */
const espacos = (v) => String(v ?? '').replace(/\s+/g, ' ').replace(/ +([,;:!?])/g, '$1').replace(/([,;])(?=[^\s\d])/g, '$1 ').trim();
const LIGA = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);
const ROMANO = /^(ii|iii|iv|vi|vii|viii|ix|xi|xii|xiii|xiv|xv|xvi|xx|xxi|xxiii)$/i;
const SIGLA = new Set(['br', 'km', 'cep', 's/n']);
// Só palavra que sem acento está sempre errada. Nome de pessoa não ganha acento: vale o do documento.
const ACENTO = Object.fromEntries(('São João José Antônio Conceição Assunção Praça Condomínio Edifício Prédio Portão Próximo Próxima Farmácia Referência Até Não Você Água '
    + 'Número Após Atrás Galpão Térreo Comércio Escritório Ônibus Estação Pátio Sábado Frágil Cartão Família Goiânia Brasília Paraíba Ceará Maranhão Piauí Amapá Paraná '
    + 'Rondônia Vitória Florianópolis Cuiabá Belém Macapá Maceió Ribeirão Niterói Salão Colégio Hospício Policlínica Tênis Calça Relógio Eletrônico Eletrônicos Cosméticos Botão Portões').split(' ')
    .map((p) => [p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), p.toLowerCase()]).filter(([a, b]) => a !== b));
const acentuar = (t) => t.replace(/[A-Za-zÀ-ÿ]+/g, (p) => {
    const c = ACENTO[p.toLowerCase()];
    if (!c || ACENTO[p.toLowerCase()] === p.toLowerCase()) return p;
    return p === p.toLowerCase() ? c : p === p.toUpperCase() ? c.toUpperCase() : c[0].toUpperCase() + c.slice(1);
});
const maiuscula = (p) => p.replace(/(^|['’-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const gritado = (t) => /\p{Lu}/u.test(t) && t === t.toUpperCase();

/** Maiúscula em cada palavra. `loja` preserva sigla curta (LC Styles) e o jeito próprio de escrever (iPlace). */
function titulo(v, loja = false) {
    return espacos(v).split(' ').map((p, i) => {
        const min = p.toLowerCase();
        if (i && LIGA.has(min)) return min;
        if (ROMANO.test(p) || SIGLA.has(min.replace(/-\d+$/, ''))) return p.toUpperCase();
        if (p !== min && !gritado(p)) return p;             // já veio com maiúsculas e minúsculas
        if (loja && gritado(p) && p.replace(/[^\p{L}]/gu, '').length <= 3) return p;
        return maiuscula(min);
    }).join(' ');
}
export const textoNome = (v) => titulo(v);
export const textoLoja = (v) => titulo(v, true);
export const textoLugar = (v) => titulo(acentuar(espacos(v)));
const VIA = { r: 'Rua', av: 'Avenida', aven: 'Avenida', al: 'Alameda', tv: 'Travessa', trav: 'Travessa', pc: 'Praça', pça: 'Praça', rod: 'Rodovia', estr: 'Estrada', est: 'Estrada' };
export const textoRua = (v) => textoLugar(espacos(v).replace(/^([a-zç]+)(\.\s*|\s+)(?=\S)/i, (m, a) => (VIA[a.toLowerCase()] ? VIA[a.toLowerCase()] + ' ' : m)));
export function textoNumero(v) {
    const t = espacos(v).toUpperCase();
    return /^(S\/?N\.?º?|S\/Nº|SEM N[UÚ]MERO)$/.test(t) ? 'S/N' : t;
}
const PARTE = { ap: 'Apto', apt: 'Apto', apto: 'Apto', apart: 'Apto', apartamento: 'Apto', bl: 'Bloco', bloco: 'Bloco', qd: 'Quadra', quadra: 'Quadra', lt: 'Lote', lote: 'Lote', sl: 'Sala', sala: 'Sala', cs: 'Casa', casa: 'Casa', lj: 'Loja', loja: 'Loja', torre: 'Torre' };
/** "ap 302 bl b" vira "Apto 302, Bloco B". */
export function textoComplemento(v) {
    const t = espacos(v).replace(/(^|[\s,;/-])(ap|apt|apto|apart|apartamento|bl|bloco|qd|quadra|lt|lote|sl|sala|cs|casa|lj|loja|torre)(?:\.\s*|\s+|(?=\d))(\d+(?:(?:[a-z]|\s[b-df-np-z])(?![\p{L}\d]))?|[b-df-np-z]|[aeo](?=\s*(?:$|[,;/-])|\s+(?:ap|apt|apto|apartamento|bl|bloco|sala|casa|torre)(?![\p{L}])))(?![\p{L}\d])/giu, (m, antes, p, id, pos, tudo) => {
        const inicio = tudo.slice(0, pos).trimEnd();
        const solto = /^\s$/.test(antes) && inicio && !/[,;/-]$/.test(inicio) && !/(^|\s)(de|da|do|das|dos|na|no|em|a|ao|à|e)$/i.test(inicio.replace(/(bl|bloco|torre)\.?\s+[aeo]$/i, '$1'));
        return `${solto ? ', ' : antes}${PARTE[p.toLowerCase()]} ${id.replace(/\s/g, '').toUpperCase()}`;
    }).replace(/(\d+)\s?[oaºª°]?\s+(andar|piso)\b/gi, (m, n, p) => `${n}º ${p.toLowerCase()}`);
    return textoFrase(t);
}
/** Frase comum: primeira letra maiúscula e nada de texto gritado. */
export function textoFrase(v) {
    let t = espacos(v);
    if (gritado(t) && t.replace(/[^\p{L}]/gu, '').length > 4) t = t.toLowerCase();
    return acentuar(t).replace(/(^|[.!?]\s+)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
}
const textoFraseLinhas = (v) => String(v ?? '').split('\n').map(textoFrase).join('\n').trim();
const textoEmail = (v) => String(v ?? '').replace(/\s/g, '').toLowerCase();
const textoUsuario = (v) => (/[@a-z]/i.test(v) ? textoEmail(v) : mascaraFone(v));

/* ---------- que campo é o quê ---------- */
const visivel = (id) => !!document.getElementById(id)?.offsetParent;
const nomeConta = (v) => (/entrega/.test(String(window.usuarioLogado?.tipo || '')) ? textoNome(v) : textoLoja(v));
const AO_DIGITAR = [
    [/^(end|pf-end|dest-edit|new-cli|cliente-auth-completar|cliente-perfil|fx-cad|fx-col|fx-mc-f)-cep$/, mascaraCep],
    [/^(input-whatsapp-cad|edit-whatsapp|pf-whatsapp|new-cli-tel|fx-cla-fone)$/, mascaraFone],
    [/^(input|edit)-cnh$/, mascaraCnh],
    [/^edit-veiculo-placa$/, mascaraPlaca],
    [/^edit-veiculo-ano$/, (v) => so(v).slice(0, 4)],
    [/^(end|pf-end|dest-edit|cliente-perfil|fx-cad|fx-col|fx-mc-f)-uf$|^(new-cli|cliente-auth-completar)-estado$/, mascaraUf],
    [/^pag-pix-chave$/, (v, colado) => { const t = document.getElementById('pag-pix-tipo')?.value; return ['cpf', 'cnpj', 'telefone'].includes(t) ? mascaraPix(t, v, colado) : v; }]
];
const AO_SAIR = [
    [/^(end|pf-end|dest-edit|new-cli|cliente-auth-completar|cliente-perfil|fx-cad|fx-col|fx-mc-f)-rua$/, textoRua],
    [/^(end|pf-end|dest-edit|new-cli|cliente-auth-completar|cliente-perfil|fx-cad|fx-col|fx-mc-f)-(bairro|cidade)$|^pag-pix-cidade$/, textoLugar],
    [/^(end|pf-end|dest-edit|new-cli|cliente-auth-completar|cliente-perfil|fx-cad|fx-col|fx-mc-f)-num$/, textoNumero],
    [/^(end|pf-end|dest-edit|new-cli|cliente-auth-completar|cliente-perfil|fx-cad|fx-col|fx-mc-f)-comp$/, textoComplemento],
    [/^(fx-cad-responsavel|new-cli-nome|cliente-auth-completar-nome|cliente-perfil-nome|pag-pix-titular|pag-bank-titular)$/, textoNome],
    [/^input-nome$/, (v) => (visivel('fx-cad-responsavel') ? textoLoja(v) : textoNome(v))],
    [/^(edit|pf)-nome$/, nomeConta],
    [/^(edit-veiculo-(marca|modelo)|pag-pix-inst|pag-bank-name)$/, textoLoja],
    [/^(edit-veiculo-cor|fx-cad-ref|new-cli-obs|input-desc|input-obs-envio|fx-mc-f-apelido)$/, textoFraseLinhas],
    [/^(fx-cad-email|edit-email|pf-email|cliente-auth-completar-email|cliente-perfil-email|input-email-recuperar)$/, textoEmail],
    [/^whatsapp-login$/, textoUsuario],
    [/^pag-pix-chave$/, (v) => mascaraPix(document.getElementById('pag-pix-tipo')?.value, v)]
];
const regra = (lista, el) => (el?.id && 'value' in el && !el.readOnly ? lista.find(([r]) => r.test(el.id))?.[1] : null);

function trocar(el, novo) {
    if (novo === el.value) return;
    const pos = document.activeElement === el && el.type !== 'email' ? el.selectionStart : null;
    // Mantém o cursor depois do mesmo caractere quando corrige no meio.
    const antes = pos === null || pos === el.value.length ? null : el.value.slice(0, pos).replace(/[^\p{L}\d]/gu, '').length;
    el.value = novo;
    if (antes === null) return;
    let i = 0;
    for (let n = 0; i < novo.length && n < antes; i++) if (/[\p{L}\d]/u.test(novo[i])) n++;
    el.setSelectionRange(i, i);
}
export function iniciarPadronizacao() {
    const editados = new Set();
    const arrumar = (menos) => editados.forEach((el) => {
        if (el === menos) return;
        editados.delete(el);
        const f = regra(AO_SAIR, el);
        if (f && el.isConnected) trocar(el, f(el.value));
    });
    // Captura: roda antes das ações do próprio campo, que já recebem o valor arrumado.
    document.addEventListener('input', (ev) => {
        const el = ev.target;
        const f = regra(AO_DIGITAR, el);
        if (f && !ev.isComposing) trocar(el, f(el.value, ev.inputType !== 'insertText'));
        if (regra(AO_SAIR, el)) editados.add(el);
    }, true);
    document.addEventListener('focusout', () => arrumar(), true);
    document.addEventListener('click', (ev) => arrumar(ev.target), true);       // preenchimento automático não dá foco
    document.addEventListener('submit', () => arrumar(), true);
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.tagName !== 'TEXTAREA') arrumar(); }, true);
    document.addEventListener('change', (ev) => {
        if (ev.target.id !== 'pag-pix-tipo') return;
        const c = document.getElementById('pag-pix-chave');
        if (c?.value) trocar(c, mascaraPix(ev.target.value, c.value));
    }, true);
}
if (typeof document !== 'undefined') iniciarPadronizacao();
