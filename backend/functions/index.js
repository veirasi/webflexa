const { onRequest } = require('firebase-functions/v2/https');
const { onValueWritten } = require('firebase-functions/v2/database');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { defineSecret } = require('firebase-functions/params');
const logger = require('firebase-functions/logger');
const admin = require('firebase-admin');
const crypto = require('crypto');

// databaseURL explícito (pedido investigado 2026-10-09: deploy falhando com
// "Cannot determine backend specification. Timeout after 10000") — sem isso,
// admin.database() precisa AUTO-DESCOBRIR a URL (variável de ambiente
// FIREBASE_CONFIG ou servidor de metadados do GCP) toda vez que o arquivo é
// carregado, inclusive durante a fase de "análise" que o `firebase deploy`
// roda localmente pra descobrir quais functions existem — nessa fase não
// tem acesso ao metadados do GCP (não está rodando dentro da nuvem ainda),
// então a autodescoberta fica tentando e trava até estourar o timeout.
// Declarar aqui elimina essa dependência de rede no load do módulo.
admin.initializeApp({ databaseURL: 'https://flexa-app-41205-default-rtdb.firebaseio.com' });

const db = admin.database();

const ROUTING_REGION = process.env.ROUTING_REGION || 'southamerica-east1';
const PAYMENTS_REGION = process.env.PAYMENTS_REGION || 'southamerica-east1';
const REQUIRE_AUTH = String(process.env.REQUIRE_AUTH || 'true').toLowerCase() === 'true';
// Lista de origens permitidas pra CORS, separadas por vírgula (ex:
// "https://app.seudominio.com,http://localhost:5501"). Sem isso configurado,
// NENHUMA origem é liberada (fail-closed) — antes disso o padrão era '*'
// (qualquer site podia chamar a função), que precisa ser travado no domínio
// real de produção antes do lançamento comercial.
const CORS_ALLOWED_ORIGINS = String(process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// Segredos: NUNCA hardcoded. Definidos via:
//   firebase functions:secrets:set MP_ACCESS_TOKEN
//   firebase functions:secrets:set GOOGLE_MAPS_SERVER_KEY
// (o valor é digitado direto no terminal do dono da conta, nunca passa pelo código-fonte)
const MP_ACCESS_TOKEN = defineSecret('MP_ACCESS_TOKEN');
const GOOGLE_MAPS_SERVER_KEY = defineSecret('GOOGLE_MAPS_SERVER_KEY');

function setCors(req, res) {
  const origin = req.get('Origin');
  if (origin && CORS_ALLOWED_ORIGINS.includes(origin)) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Vary', 'Origin');
  }
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Firebase-AppCheck');
}

function formatAddress(endereco) {
  if (!endereco) return '';
  const ruaNum = [endereco.rua, endereco.num].filter(Boolean).join(', ');
  const bairro = endereco.bairro ? ` - ${endereco.bairro}` : '';
  const cidadeUf = [endereco.cidade, endereco.uf].filter(Boolean).join('/');
  const base = `${ruaNum}${bairro}${cidadeUf ? ` - ${cidadeUf}` : ''}`.trim();
  const cep = String(endereco.cep || '').trim();
  if (base && cep) return `${base} - CEP ${cep}`;
  return base;
}

function normalizeGeo(geo) {
  if (!geo) return null;
  const lat = Number(geo.lat);
  const lon = Number(geo.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return { lat, lon };
}

function parseBearerToken(req) {
  const authHeader = req.get('Authorization') || '';
  const [type, token] = authHeader.split(' ');
  if (type !== 'Bearer' || !token) return null;
  return token;
}

// ===== [LIMITE DE REQUISIÇÕES] (2026-12-30) =====
// Freio contra enxurrada: por minuto, quantas vezes cada conta (ou aparelho sem login) pode chamar o servidor.
// Folgado de propósito: uma rota de 30 pedidos ou uma tarde de entregas não chega nem perto. A contagem fica na
// memória de cada cópia do servidor (não gasta banco); maxInstances limita as cópias e, com elas, a conta do Google.
const LIMITE_CONTA_MIN = 180;
const LIMITE_IP_MIN = 600; // alto: no 4G muita gente sai pelo mesmo endereço
const usoPorMinuto = new Map();
let usoMinuto = 0;
function passouDoLimite(chave, limite, agora = Date.now()) {
  const minuto = Math.floor(agora / 60000);
  if (minuto !== usoMinuto) { usoPorMinuto.clear(); usoMinuto = minuto; }
  const usos = (usoPorMinuto.get(chave) || 0) + 1;
  usoPorMinuto.set(chave, usos);
  if (usos === limite + 1) logger.warn('limite_requisicoes', { chave });
  return usos > limite;
}
// O último endereço da lista é o que o Google Cloud viu; os anteriores podem ser inventados.
const ipDe = (req) => String(req.get?.('X-Forwarded-For') || req.ip || '').split(',').pop().trim().slice(0, 60);
function muitasRequisicoes(res) {
  res.set?.('Retry-After', '60');
  return res.status(429).json({ error: 'Muitas tentativas. Aguarde 1 minuto.', motivo: 'muitas_requisicoes' });
}

async function resolveRequester(req) {
  const token = parseBearerToken(req);
  if (!token) return null;
  const decoded = await admin.auth().verifyIdToken(token);
  return decoded;
}

async function geocodeGoogle(address, apiKey) {
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&components=country:BR&key=${apiKey}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Google Geocoding HTTP ${response.status}`);
  const json = await response.json();
  const loc = json?.results?.[0]?.geometry?.location;
  if (json?.status !== 'OK' || !loc) return null;
  return { lat: Number(loc.lat), lon: Number(loc.lng) };
}

async function routeGoogleDistanceMatrix(origin, destination, apiKey) {
  const origins = `${origin.lat},${origin.lon}`;
  const destinations = `${destination.lat},${destination.lon}`;
  const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(origins)}&destinations=${encodeURIComponent(destinations)}&mode=driving&region=br&language=pt-BR&key=${apiKey}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Google Distance Matrix HTTP ${response.status}`);
  const json = await response.json();
  const el = json?.rows?.[0]?.elements?.[0];
  if (json?.status !== 'OK' || el?.status !== 'OK') return null;
  return {
    distanciaKm: Number((Number(el.distance.value) / 1000).toFixed(2)),
    duracaoMin: Math.max(1, Math.round(Number(el.duration.value) / 60))
  };
}

// Taxa de espera/subida (mesmas constantes do frontend, src/legacy-monolith.js
// TAXA_ESPERA_GRACE_MIN/TAXA_ESPERA_POR_MIN/TAXA_SUBIR_FIXA) — precisam ficar
// iguais nos dois lados, senão o valor mostrado antes de confirmar diverge do
// valor que o servidor de fato grava.
let TAXA_ESPERA_GRACE_MIN = 5;
let TAXA_ESPERA_POR_MIN = 1;
// Tempo de espera que conta para a taxa (dono, 28/12): começa no "Cheguei", 5 minutos grátis e depois corre
// direto. Só "Cliente chegou" para, até o entregador desfazer. A MESMA conta existe no app e no servidor.
function esperaContadaMs(espera, agora) {
  const n = (v) => Number(v) || 0;
  const e = espera || {};
  const inicio = n(e.chegouEm);
  if (!inicio) return 0;
  const fim = n(e.paradaEm) ? Math.min(n(e.paradaEm), agora) : agora;
  const faixas = Object.entries(e.paradas || {}).map(([k, ate]) => [n(k.slice(1)), n(ate)])
    .sort((a, b) => a[0] - b[0]);
  let pausado = 0;
  let ate = inicio;
  faixas.forEach(([de, fimFaixa]) => {
    const a = Math.max(de, ate);
    const b = Math.min(fimFaixa, fim);
    if (b > a) { pausado += b - a; ate = b; }
  });
  return Math.max(0, fim - inicio - pausado);
}
// Com portaria o tempo grátis é maior (dono, 30/12/2026): esperaEntrega/graceMin, gravado na chegada.
const PORTARIA_LIVRE_MIN = 10;
const esperaLivreMin = (espera) => Math.max(TAXA_ESPERA_GRACE_MIN, Number(espera?.graceMin) || 0);
function esperaMinutosTaxa(espera, agora) {
  // Cada minuto depois do tempo grátis conta quando começa: não existe intervalo sem taxa.
  const extra = esperaContadaMs(espera, agora) - esperaLivreMin(espera) * 60000;
  return extra < 0 ? 0 : Math.floor(extra / 60000) + 1;
}
let TAXA_SUBIR_FIXA = 6;

// Este app grava envio em DOIS modelos de dados dependendo de qual fluxo criou
// ele: usuarios/{uid}/pacotes/{id} (modelo novo) ou usuarios/{uid}/clientes/{c}/historico[]
// (modelo antigo, usado pelo fluxo padrão "Novo Envio" do lojista). Resolve o
// envio em qualquer um dos dois e devolve o path certo pra gravar depois — sem
// isso, um envio do modelo antigo nunca é encontrado por estas rotas de
// pagamento. Ver project-flexa-cobranca-entrega-dinheiro (mesmo bug já existia
// no frontend em persistirEntregaPacoteAtual).
// Códigos e link de rastreio (segurança 2, 29/12/2026): o entregador lê o pedido, então eles ficam em
// usuarios/{loja}/codigos/{pedido}, que só a loja lê. O cliente recebe os dele em
// rastreioToken/{token do link}/privado, junto com o nome e o endereço, que não vão no rastreio da rota inteira.
const CAMPOS_CODIGO = ['codigoConfirmacaoEntrega', 'codigoConfirmacaoRetirada', 'codigoConfirmacaoDevolucao', 'tokenRastreio', 'codigoNovo'];
const codigosPath = (tenantId, envioId) => `usuarios/${tenantId}/codigos/${envioId}`;
async function resolverEnvioLojista(tenantId, envioId) {
  const [pacoteSnap, codigosSnap] = await Promise.all([
    db.ref(`usuarios/${tenantId}/pacotes/${envioId}`).once('value'),
    db.ref(codigosPath(tenantId, envioId)).once('value')
  ]);
  if (pacoteSnap.exists()) {
    return { dados: { ...pacoteSnap.val(), ...(codigosSnap.val() || {}) }, path: `usuarios/${tenantId}/pacotes/${envioId}` };
  }

  const clientesSnap = await db.ref(`usuarios/${tenantId}/clientes`).once('value');
  const clientesNo = clientesSnap.val() || {};
  for (const clienteId of Object.keys(clientesNo)) {
    const historico = Array.isArray(clientesNo[clienteId]?.historico) ? clientesNo[clienteId].historico : [];
    for (let idx = 0; idx < historico.length; idx += 1) {
      const h = historico[idx];
      const idAtual = String(h?.id || `envio-${clienteId}-${idx}`);
      if (idAtual === envioId) {
        return { dados: h, path: `usuarios/${tenantId}/clientes/${clienteId}/historico/${idx}` };
      }
    }
  }

  return { dados: null, path: null };
}

// Mesmo padrão de sincronizarCamposEnvioLojista no frontend: grava sempre no
// modelo novo (pacotes/{envioId}) e, se achar o mesmo id no modelo antigo
// (clientes/*/historico), grava lá também — mantém os dois em sincronia
// igual o app já faz hoje, sem mudar qual modelo cada tela lê.
async function syncEnvioFields(tenantId, envioId, campos) {
  const updates = {};
  Object.keys(campos).forEach((chave) => {
    const base = CAMPOS_CODIGO.includes(chave) ? codigosPath(tenantId, envioId) : `usuarios/${tenantId}/pacotes/${envioId}`;
    updates[`${base}/${chave}`] = campos[chave];
  });

  const clientesSnap = await db.ref(`usuarios/${tenantId}/clientes`).once('value');
  const clientesNo = clientesSnap.val() || {};
  Object.keys(clientesNo).forEach((clienteId) => {
    const historico = Array.isArray(clientesNo[clienteId]?.historico) ? clientesNo[clienteId].historico : [];
    historico.forEach((h, idx) => {
      const idAtual = String(h?.id || `envio-${clienteId}-${idx}`);
      if (idAtual !== envioId) return;
      Object.keys(campos).forEach((chave) => {
        updates[`usuarios/${tenantId}/clientes/${clienteId}/historico/${idx}/${chave}`] = campos[chave];
      });
    });
  });

  await db.ref().update(updates);
}

// Mesmo padrão de criarDividaLojistaEntregador no frontend: grava a dívida
// nos dois espelhos (lojista deve, entregador tem a receber).
async function criarDividaLojistaEntregador({ lojistaUid, uidEntregador, entregadorNome, rotaId, envioId, valor, motivo }) {
  const finSnap = await db.ref(`usuarios/${uidEntregador}/financeiro`).once('value');
  const fin = finSnap.val() || {};
  const id = db.ref().push().key;
  const registro = {
    id,
    lojistaUid,
    entregadorUid: uidEntregador,
    entregadorNome: entregadorNome || 'Entregador',
    valor: Number(valor),
    motivo: motivo || 'Taxa de espera/subida',
    rotaId: String(rotaId || ''),
    envioId: String(envioId || ''),
    criadoEm: Date.now(),
    pixTipo: fin?.pix?.tipo || '',
    pixChave: fin?.pix?.chave || '',
    status: 'pendente'
  };

  const updates = {};
  updates[`usuarios/${lojistaUid}/dividasEntregador/${id}`] = registro;
  updates[`usuarios/${uidEntregador}/taxasAReceber/${id}`] = registro;
  await db.ref().update(updates);
  return registro;
}

// Transação: dois acertos ao mesmo tempo não se perdem.
async function ajustarDividaUsuarioServer(uid, delta) {
  let dividaAntes = 0;
  const r = await db.ref(`usuarios/${uid}/financeiro/divida`).transaction((v) => {
    dividaAntes = Number(v) || 0;
    return Math.max(0, reais(dividaAntes + delta));
  });
  const dividaDepois = Number(r.snapshot.val()) || 0;
  const dividaDesdeRef = db.ref(`usuarios/${uid}/financeiro/dividaDesde`);
  if (dividaAntes <= 0 && dividaDepois > 0) {
    await dividaDesdeRef.set(Date.now());
  } else if (dividaDepois <= 0) {
    await dividaDesdeRef.remove();
  }
  return { dividaAntes, dividaDepois };
}

async function ajustarSaldoUsuarioServer(uid, delta) {
  const r = await db.ref(`usuarios/${uid}/financeiro/saldo`).transaction((v) => reais((Number(v) || 0) + delta));
  return { saldoDepois: Number(r.snapshot.val()) || 0 };
}

// ===== [DINHEIRO RECEBIDO NA ENTREGA] (regra do dono, 28/12/2026) =====
// O entregador fica com as notas. O que o saldo dele cobre cai na hora para a loja; o resto
// vira dívida dele e "a receber" da loja, liberado do mais antigo para o mais novo conforme
// a dívida é paga (rota concluída, Pix ou saldo). Só o servidor grava nestes dois nós:
//   repassesLoja/{loja}/{pedido}              o que a loja vê
//   repassesEntregador/{entregador}/{loja_pedido}   o que ele ainda deve
const reais = (v) => Number((Number(v) || 0).toFixed(2));
async function saquesPendentesServer(uid) {
  const no = (await db.ref(`usuarios/${uid}/saques`).once('value')).val() || {};
  return reais(Object.values(no).reduce((t, x) => t + ((x?.status || 'solicitado') === 'solicitado' ? Number(x?.valor) || 0 : 0), 0));
}
// Tira até `valor` do saldo livre (sem mexer no que já foi pedido para saque). Devolve quanto saiu.
async function debitarSaldoLivreServer(uid, valor, tudoOuNada = false) {
  const presos = await saquesPendentesServer(uid);
  let saiu = 0;
  await db.ref(`usuarios/${uid}/financeiro/saldo`).transaction((v) => {
    saiu = 0;
    if (v === null) return null;
    const livre = Math.max(0, reais(Number(v) - presos));
    if (tudoOuNada && livre < valor) return undefined;
    saiu = reais(Math.min(livre, valor));
    return reais(Number(v) - saiu);
  });
  return saiu;
}
async function extratoServer(uid, dados) {
  const ref = db.ref(`usuarios/${uid}/financeiro/transacoes`).push();
  await ref.set({ id: ref.key, protocolo: gerarProtocoloTransacaoServer(), metodo: 'interno', criadoEm: Date.now(), ...dados });
}
async function creditarLojaDinheiroServer(lojistaUid, valor, item) {
  await db.ref(`usuarios/${lojistaUid}/financeiro/saldo`).transaction((v) => reais((Number(v) || 0) + valor));
  await extratoServer(lojistaUid, {
    tipo: 'CREDITO', valor,
    descricao: `Dinheiro recebido na entrega (pedido #${item.envioId})`,
    remetente: item.entregadorNome || 'Entregador', destinatario: 'Carteira da loja'
  });
}
async function repassarDinheiroServer({ entregadorUid, lojistaUid, rotaId, envioId, destinatario, valor }) {
  const total = reais(valor);
  const entregadorNome = String((await db.ref(`usuarios/${entregadorUid}/nome`).once('value')).val() || 'Entregador').slice(0, 80);
  const item = { envioId, rotaId, entregadorUid, entregadorNome, destinatario: String(destinatario || 'Cliente').slice(0, 80), valor: total, pago: 0, falta: total, criadoEm: Date.now() };
  // Toque duplo: só o primeiro abre o repasse.
  const lojaRef = db.ref(`repassesLoja/${lojistaUid}/${envioId}`);
  const trava = await lojaRef.transaction((v) => (v ? undefined : item));
  if (!trava.committed) return null;

  const coberto = await debitarSaldoLivreServer(entregadorUid, total);
  const falta = reais(total - coberto);
  if (coberto > 0) {
    await extratoServer(entregadorUid, { tipo: 'DEBITO', valor: coberto, descricao: `Dinheiro do cliente que ficou com você (pedido #${envioId})` });
    await creditarLojaDinheiroServer(lojistaUid, coberto, item);
  }
  if (falta > 0) {
    await db.ref(`repassesEntregador/${entregadorUid}/${lojistaUid}_${envioId}`).set({ lojistaUid, envioId, falta, criadoEm: item.criadoEm });
    await ajustarDividaUsuarioServer(entregadorUid, falta);
  }
  await lojaRef.update({ pago: coberto, falta, ...(falta > 0 ? {} : { quitadoEm: Date.now() }) });
  await db.ref(`usuarios/${lojistaUid}/notificacoes`).push({
    tipo: 'dinheiro_entrega',
    titulo: 'Cliente pagou em dinheiro',
    mensagem: `Pedido de ${item.destinatario}: ${moedaServer(total)}. ` + (falta <= 0 ? 'O valor já está no seu saldo.'
      : coberto > 0 ? `${moedaServer(coberto)} já está no seu saldo e ${moedaServer(falta)} fica a receber.` : 'O valor fica a receber do entregador.'),
    rotaId: String(rotaId), lida: false, criadoEm: Date.now()
  }).catch(() => {});
  return { coberto, falta };
}
const moedaServer = (v) => `R$ ${reais(v).toFixed(2).replace('.', ',')}`;
// Único caminho que baixa a dívida: libera para as lojas o que foi pago.
async function abaterDividaServer(entregadorUid, valor) {
  const { dividaAntes } = await ajustarDividaUsuarioServer(entregadorUid, -valor);
  const no = (await db.ref(`repassesEntregador/${entregadorUid}`).once('value')).val() || {};
  const itens = Object.entries(no).sort((a, b) => Number(a[1].criadoEm) - Number(b[1].criadoEm));
  // Dívida de antes desta regra não tem loja ligada a ela: é a mais antiga e sai primeiro.
  const semLoja = Math.max(0, reais(dividaAntes - itens.reduce((t, [, x]) => t + (Number(x.falta) || 0), 0)));
  let resto = Math.max(0, reais(Math.min(valor, dividaAntes) - semLoja));
  for (const [chave, x] of itens) {
    if (resto <= 0) break;
    let parte = 0;
    await db.ref(`repassesEntregador/${entregadorUid}/${chave}/falta`).transaction((v) => {
      parte = 0;
      if (v === null) return null;
      parte = reais(Math.min(Number(v), resto));
      return reais(Number(v) - parte);
    });
    if (parte <= 0) continue;
    resto = reais(resto - parte);
    const falta = reais(Number(x.falta) - parte);
    if (falta <= 0) await db.ref(`repassesEntregador/${entregadorUid}/${chave}`).remove();
    const lojaRef = db.ref(`repassesLoja/${x.lojistaUid}/${x.envioId}`);
    const item = (await lojaRef.once('value')).val() || { envioId: x.envioId };
    await lojaRef.update({ falta, pago: reais(Number(item.pago || 0) + parte), ...(falta <= 0 ? { quitadoEm: Date.now() } : {}) });
    await creditarLojaDinheiroServer(x.lojistaUid, parte, item);
  }
}

// Comissão da plataforma por faixa do frete (mesma tabela do app, ver componentesFreteServer).
const TAXA_PLATAFORMA_FAIXAS = [5, 15, 25, Infinity];
// ===== [REGRAS EDITÁVEIS NO CONSOLE] (28/12/2026) =====
// regrasPublicas/ guarda só o que foi mudado; o resto vale o padrão. O app lê as mesmas chaves (fxRegrasAplicar).
//   chave: [padrão, mínimo, máximo, inteiro]
const REGRAS_DEF = {
  comissao0: [1, 0, 50], comissao1: [1.5, 0, 50], comissao2: [2, 0, 50], comissao3: [2.5, 0, 50],
  taxaEntregador: [2, 0, 30], esperaPorMin: [1, 0, 10], esperaGratis: [5, 0, 60, true], kmStandard: [1, 0.1, 20], kmFlash: [1.99, 0.1, 30], minStandard: [5, 1, 100], minFlash: [9, 1, 100],
  porta: [6, 0, 50], prazoColeta: [20, 5, 180, true], ofertaSeg: [20, 10, 120, true], cidadesMax: [3, 1, 10, true], pacotesMax: [30, 1, 60, true]
};
const REGRAS_PRECO = ['comissao0', 'comissao1', 'comissao2', 'comissao3', 'taxaEntregador', 'kmStandard', 'kmFlash', 'minStandard', 'minFlash'];
const regraNumero = (v, [padrao, min, max, inteiro]) => (typeof v === 'number' && v >= min && v <= max && (!inteiro || Number.isInteger(v)) ? v : padrao);
const completarRegras = (r) => Object.fromEntries(Object.entries(REGRAS_DEF).map(([k, def]) => [k, regraNumero(r?.[k], def)]));
let REGRAS = completarRegras(null);
let REGRAS_ANTIGAS = [];
let CIDADES_ATENDIDAS = [];
let regrasEm = 0;
const normCidade = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split('/')[0].replace(/\s+/g, ' ').trim();
async function carregarRegras(agora = false) {
  if (!agora && Date.now() - regrasEm < 30000) return;
  const [atual, hist] = await Promise.all([db.ref('regrasPublicas').once('value'), db.ref('regrasHistorico').orderByChild('em').startAt(Date.now() - 30 * 86400000).once('value')]);
  const v = atual.val() || {};
  REGRAS = completarRegras(v);
  // Pedido criado antes da mudança continua valendo pelo preço que a loja viu, por 30 dias.
  REGRAS_ANTIGAS = Object.values(hist.val() || {}).filter((h) => h?.antes && Number(h.em) > Date.now() - 30 * 86400000 && REGRAS_PRECO.includes(h.chave)).map((h) => completarRegras(h.antes));
  CIDADES_ATENDIDAS = Object.values(v.cidades || {}).map(normCidade).filter(Boolean);
  TAXA_ESPERA_POR_MIN = REGRAS.esperaPorMin; TAXA_ESPERA_GRACE_MIN = REGRAS.esperaGratis; TAXA_SUBIR_FIXA = REGRAS.porta;
  PRAZO_COLETA_MS = REGRAS.prazoColeta * 60000; CARGA_MAX_PEDIDOS = REGRAS.pacotesMax;
  regrasEm = Date.now();
}
async function salvarRegraServer(requester, body) {
  const chave = String(body.chave || '');
  let valor = body.valor;
  if (chave === 'cidades') {
    if (!Array.isArray(valor) || valor.length > 200) throw erroDinheiro('invalido');
    const vistas = new Set();
    valor = valor.map((c) => textoLimpo(c, 60)).filter((c) => { const n = normCidade(c); return n && !vistas.has(n) && vistas.add(n); });
  } else {
    const def = Object.hasOwn(REGRAS_DEF, chave) ? REGRAS_DEF[chave] : null;
    if (!def || typeof valor !== 'number' || !(valor >= def[1] && valor <= def[2]) || (def[3] && !Number.isInteger(valor))) throw erroDinheiro('valor', def ? { min: def[1], max: def[2] } : {});
    valor = reais(valor);
  }
  await carregarRegras(true);
  const antes = { ...REGRAS };
  const de = chave === 'cidades' ? ((await db.ref('regrasPublicas/cidades').once('value')).val() || []) : antes[chave];
  await db.ref('regrasHistorico').push({ chave, de, para: valor, antes, em: Date.now(), adminUid: requester.uid });
  await db.ref(`regrasPublicas/${chave}`).set(valor);
  await carregarRegras(true);
  return { ok: true, valor };
}
function calcularTaxaPlataformaAlvo(valorFrete, r = REGRAS) {
  const v = Number(valorFrete || 0);
  const i = TAXA_PLATAFORMA_FAIXAS.findIndex((ate) => v <= ate);
  return r[`comissao${i}`];
}

// ===================== [ÍNDICE PÚBLICO DO MARKETPLACE] (plano de segurança
// 2026-09-27, Fase 3) =====================
// carregarMarketplaceRotasEntregador (frontend) lê a coleção `usuarios`
// INTEIRA em tempo real pra montar a lista de fretes do entregador — o que
// exige `usuarios/.read: auth != null` na raiz, vazando financeiro/dívida/
// saques/clientes de TODO MUNDO pra qualquer autenticado (não é fraude —
// nenhuma dessas escritas confia no cliente desde a Fase 2 — mas é
// privacidade real). Em vez disso, este índice espelha SÓ os campos que o
// marketplace realmente usa (perfil público, rotas em aberto/andamento,
// pacotes associados com endereço de entrega e detalhes de frete — o MESMO
// nível de detalhe que o marketplace já expõe hoje antes de aceitar, nunca
// mais) pra `marketplacePublico/{lojistaUid}`, mantido em sincronia por
// estes dois triggers (dispara em `usuarios/{uid}` E em `pacotes/{uid}`,
// porque o app grava pacote em dois modelos — ver resolverEnvioLojista).
// Isso permite fechar `usuarios/.read` pra master/dono apenas.
const ALLOWLIST_HISTORICO_ITEM = ['id', 'destino', 'destinoEndereco', 'cidadeDestino', 'bairroDestino', 'cidade', 'servico', 'status', 'statusRaw', 'distanciaKm', 'duracaoMin', 'valorFrete', 'valor', 'tamanho', 'embalagem', 'volumes', 'veiculo', 'tipoFluxo', 'rotaId'];
const ALLOWLIST_CLIENTE_ENDERECO = ['cidade', 'estado', 'uf', 'endereco', 'cep', 'rua', 'num', 'bairro', 'comp'];
// aceitoEm/coletaConfirmada (2026-10-09): precisam estar no espelho público
// pra liberarRotasAtrasadasServer decidir, só lendo marketplacePublico (sem
// precisar abrir usuarios/{lojistaUid} inteiro), se uma rota "aceita" já
// passou do prazo de 20 min pra coleta sem confirmação — nenhum dos dois é
// dado sensível (é só timing/status operacional, mesma classe de status já
// exposta aqui).
// distanciaTotal/duracaoTotal/totalRepasseEntregador (2026-10-09): pra
// mostrar no marketplace a distância real da rota (soma dos trechos
// consecutivos, não de cada pacote partindo sempre da loja — ver
// calcularDistanciaTotalRotaOrdenada) e quanto o entregador vai receber no
// modelo aditivo novo (totalRepasseEntregador é o valor cheio, sem desconto
// — comissaoPlataforma NÃO entra aqui de propósito, é informação só da
// plataforma/lojista).
const ALLOWLIST_ROTA_MARKETPLACE = ['status', 'pagamentoStatus', 'totalFrete', 'totalRepasseEntregador', 'distanciaTotal', 'duracaoTotal', 'pacoteIds', 'pacotes', 'quantidade', 'entregadorId', 'aceitoPor', 'criadoEm', 'aceitoEm', 'coletaConfirmada', 'coletaEm', 'coletaLocal'];

// Prazo pra confirmar a coleta na loja depois de aceitar a rota (pedido do
// dono 2026-10-09, prevenção contra entregador "travar" uma rota sem nunca
// aparecer): passou disso sem confirmar, a rota volta a ficar disponível
// pra qualquer outro entregador — ver o uso dentro de /aceitar-rota-marketplace
// (aceite atrasado) e liberarRotasAtrasadasServer (limpeza proativa).
let PRAZO_COLETA_MS = 20 * 60 * 1000;

// Coleta marcada pela loja (rota.coletaEm, 2026-12-23): o prazo conta do
// horário marcado ou do aceite, o que vier depois. Quem grava coletaEm é o
// app, então horário além do limite da tela (7 dias) é ignorado.
const COLETA_MAX_FUTURO_MS = 8 * 24 * 60 * 60 * 1000;
function inicioColetaMs(rota) {
  const aceitoEm = Number(rota?.aceitoEm || 0);
  if (!aceitoEm) return 0;
  const coletaEm = Number(rota?.coletaEm || 0);
  return coletaEm > aceitoEm && coletaEm - aceitoEm <= COLETA_MAX_FUTURO_MS ? coletaEm : aceitoEm;
}

function filtrarCampos(obj, campos) {
  const out = {};
  campos.forEach((c) => {
    if (obj && obj[c] !== undefined && obj[c] !== null) out[c] = obj[c];
  });
  return out;
}

// Localização no espelho (2026-12-26): serve só para medir distância e desvio
// na lista do entregador. Vai arredondada (3 casas, ~110 m) porque qualquer
// conta logada lê o espelho; o ponto exato continua fora dele.
const MARKETPLACE_ESPELHO_VERSAO = 2;
function geoAproximada(geo) {
  if (!geo || geo.lat == null) return null;
  const g = normalizeGeo({ lat: geo.lat, lon: geo.lon ?? geo.lng });
  if (!g || (!g.lat && !g.lon)) return null;
  return { lat: Number(g.lat.toFixed(3)), lon: Number(g.lon.toFixed(3)) };
}
function itemMarketplace(item, geoCliente) {
  const out = filtrarCampos(item, ALLOWLIST_HISTORICO_ITEM);
  const destino = geoAproximada(item?.destinoGeo) || geoAproximada(geoCliente);
  if (destino) out.destinoGeo = destino;
  const origem = item?.tipoFluxo === 'coleta_reversa' ? geoAproximada(item?.origemGeo) : null;
  if (origem) out.origemGeo = origem;
  // O entregador precisa saber antes de aceitar que vai cobrar do cliente.
  const cob = item?.cobrancaEntrega;
  if (cob?.ativa && cob.status !== 'pago' && Number(cob.valor) > 0) out.cobrancaNaEntrega = Number(cob.valor);
  return out;
}

async function montarMarketplacePublicoDoLojista(uid) {
  const marketplaceRef = db.ref(`marketplacePublico/${uid}`);
  const [userSnap, pacotesRaizSnap] = await Promise.all([
    db.ref(`usuarios/${uid}`).once('value'),
    db.ref(`pacotes/${uid}`).once('value')
  ]);
  const usuario = userSnap.val();
  if (!usuario) {
    await marketplaceRef.remove();
    return;
  }

  const tipoRaw = String(usuario.tipo || '').toLowerCase();
  if (['entrega', 'entregador', 'master', 'admin'].includes(tipoRaw)) {
    await marketplaceRef.remove();
    return;
  }

  const rotasNo = usuario.rotas || {};
  const livros = (await db.ref(`rotasPagas/${uid}`).once('value')).val() || {};
  // Rota sem pagamento registrado pelo servidor não aparece para os entregadores.
  const rotaIds = Object.keys(rotasNo).filter((rid) => livros[rid]?.pago === true || normalizarStatusRotaServer(rotasNo[rid]?.status || rotasNo[rid]?.pagamentoStatus) !== 'BUSCANDO');
  if (!rotaIds.length) {
    await marketplaceRef.remove();
    return;
  }

  const rotasFiltradas = {};
  rotaIds.forEach((rid) => {
    rotasFiltradas[rid] = filtrarCampos(rotasNo[rid], ALLOWLIST_ROTA_MARKETPLACE);
    if (livros[rid]?.pago === true) {
      const { totalFrete, totalRepasseEntregador } = totaisLivro(livros[rid]);
      Object.assign(rotasFiltradas[rid], { totalFrete, totalRepasseEntregador });
    }
  });

  const clientesNo = usuario.clientes || {};
  const clientesFiltrados = {};
  Object.keys(clientesNo).forEach((cid) => {
    const cliente = clientesNo[cid] || {};
    const historico = Array.isArray(cliente.historico) ? cliente.historico : [];
    clientesFiltrados[cid] = {
      ...filtrarCampos(cliente, ALLOWLIST_CLIENTE_ENDERECO),
      historico: historico.map((h) => itemMarketplace(h, cliente.geo))
    };
  });

  const pacotesRaizNo = pacotesRaizSnap.val() || {};
  const pacotesRaizFiltrados = {};
  Object.keys(pacotesRaizNo).forEach((pid) => {
    pacotesRaizFiltrados[pid] = itemMarketplace(pacotesRaizNo[pid]);
  });

  // BUG CORRIGIDO 2026-09-28: faltava espelhar usuarios/{uid}/pacotes (o
  // modelo "novo" de verdade, o mesmo que resolverEnvioLojista checa
  // primeiro) — só clientes/historico (antigo) e pacotes/{uid} raiz (bem
  // legado) estavam sendo espelhados, então uma rota cujos pacotes vivem só
  // no modelo novo aparecia no marketplace sem nenhum detalhe de destino/
  // tamanho/valor (achado testando o dropdown de origem/destino).
  const pacotesNovoNo = usuario.pacotes || {};
  const pacotesNovoFiltrados = {};
  Object.keys(pacotesNovoNo).forEach((pid) => {
    pacotesNovoFiltrados[pid] = itemMarketplace(pacotesNovoNo[pid]);
  });

  await marketplaceRef.set({
    perfil: {
      nome: usuario.nome || '',
      loja: usuario.loja || '',
      foto: usuario.foto || '',
      logo: usuario.logo || '',
      endereco: {
        cidade: usuario.endereco?.cidade || '',
        uf: usuario.endereco?.uf || '',
        estado: usuario.endereco?.estado || '',
        bairro: usuario.endereco?.bairro || ''
      },
      geo: geoAproximada(usuario.endereco?.geo)
    },
    versao: MARKETPLACE_ESPELHO_VERSAO,
    rotas: rotasFiltradas,
    clientes: clientesFiltrados,
    pacotesRaiz: pacotesRaizFiltrados,
    pacotesNovo: pacotesNovoFiltrados,
    atualizadoEm: Date.now()
  });
}

// Triggers de Realtime Database (Eventarc) não têm suporte em
// southamerica-east1 ainda — us-central1 é a região universalmente
// suportada hoje para este tipo de gatilho.
const MARKETPLACE_TRIGGER_REGION = process.env.MARKETPLACE_TRIGGER_REGION || 'us-central1';

exports.marketplacePublicoUsuarios = onValueWritten({ ref: '/usuarios/{uid}', region: MARKETPLACE_TRIGGER_REGION }, async (event) => {
  try {
    await montarMarketplacePublicoDoLojista(event.params.uid);
  } catch (err) {
    logger.error('marketplace_publico_usuarios_error', err);
  }
  try {
    await require('./avisos').rotaNova(event, { db, admin, logger });
  } catch (err) {
    logger.error('aviso_rota_nova_error', err);
  }
});

// Avisos no celular com o app fechado (ver avisos.js).
const gatilhoAviso = (ref, nome) => onValueWritten({ ref, region: MARKETPLACE_TRIGGER_REGION }, async (event) => {
  try {
    await require('./avisos')[nome](event, { db, admin, logger, avisarCliente: avisarClienteServer });
  } catch (err) {
    logger.error(`aviso_${nome}_error`, err);
  }
});
exports.avisoSino = gatilhoAviso('/usuarios/{uid}/notificacoes/{id}', 'sino');
exports.avisoDinheiro = gatilhoAviso('/usuarios/{uid}/financeiro/transacoes/{id}', 'dinheiro');
exports.avisoACaminho = gatilhoAviso('/usuarios/{uid}/pacotes/{id}/corridaIniciadaEm', 'aCaminho');

exports.marketplacePublicoPacotesRaiz = onValueWritten({ ref: '/pacotes/{uid}', region: MARKETPLACE_TRIGGER_REGION }, async (event) => {
  try {
    await montarMarketplacePublicoDoLojista(event.params.uid);
  } catch (err) {
    logger.error('marketplace_publico_pacotes_error', err);
  }
});

// Painel master (plano de segurança 2026-09-27): atualizarStatusRotaMaster/
// adminExcluirRota no frontend só conferiam usuarioEhMaster() no JAVASCRIPT
// do próprio navegador — a regra do banco pra "rotas" é `auth != null` (não
// exige master), então qualquer autenticado podia reescrever/apagar a rota
// de qualquer lojista direto do console. Esta checagem lê o "tipo" real do
// chamador no banco (campo write-once, nunca vira master por escrita comum
// — ver database.rules.json), a única fonte confiável.
async function requesterEhMasterOuAdmin(requester) {
  if (!requester) return false;
  // Autenticador ativado: só vale a sessão que passou pelo código (ver codigoAdmin).
  if (requester.mfa !== true && (await db.ref(`adminMfa/${requester.uid}/ativo`).once('value')).val() === true) return false;
  if (requester.admin === true || requester.role === 'admin') return true;
  const snap = await db.ref(`usuarios/${requester.uid}/tipo`).once('value');
  const tipo = snap.val();
  return tipo === 'master' || tipo === 'admin';
}

// ===================== [CÓDIGO DO AUTENTICADOR DO ADMINISTRADOR] (2026-12-19) =====================
// Segunda etapa do login do console (TOTP, o padrão do Google Authenticator).
// - adminMfaSegredo/{uid}: a chave. Sem regra no banco, então só o servidor lê e grava.
// - adminMfa/{uid}/ativo: se a pessoa ativou. Com isso ligado, as regras do banco e as rotas de
//   administrador só aceitam sessões com a marca "mfa", que só este servidor dá (customToken).
//   Só a senha, portanto, não basta nem indo direto no banco.
// - adminAcessos/{uid}: registro de acesso com IP e horário.
// Perdeu o celular? Apague adminMfa/{uid} e adminMfaSegredo/{uid} no console do Firebase.
const MFA_PASSO_SEG = 30;
const MFA_MAX_ERROS = 5;
const MFA_BLOQUEIO_MS = 15 * 60 * 1000;
const MFA_BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function mfaNovaChave() {
  // 32 sorteios de 5 bits = 160 bits, já em base32.
  return Array.from(crypto.randomBytes(32), (b) => MFA_BASE32[b & 31]).join('');
}

function mfaCodigo(chave, passo) {
  let bits = '';
  for (const c of chave) bits += MFA_BASE32.indexOf(c).toString(2).padStart(5, '0');
  const bytes = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(passo));
  const h = crypto.createHmac('sha1', bytes).update(contador).digest();
  const o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, '0');
}

// Confere na transação: conta os erros, bloqueia depois de 5 e não aceita o mesmo código duas vezes.
async function mfaConferir(uid, campo, codigo) {
  let saida = 'sem_chave';
  await db.ref(`adminMfaSegredo/${uid}`).transaction((atual) => {
    saida = 'sem_chave';
    if (!atual) return atual;
    const agora = Date.now();
    if (Number(atual.bloqueadoAte || 0) > agora) { saida = 'bloqueado'; return undefined; }
    const chave = atual[campo];
    if (!chave) return undefined;
    const passoAgora = Math.floor(agora / 1000 / MFA_PASSO_SEG);
    const passo = [passoAgora, passoAgora - 1, passoAgora + 1].find((p) => p > Number(atual.ultimoPasso || 0)
      && crypto.timingSafeEqual(Buffer.from(mfaCodigo(chave, p)), Buffer.from(codigo)));
    if (!passo) {
      const erros = Number(atual.erros || 0) + 1;
      saida = erros >= MFA_MAX_ERROS ? 'bloqueado' : 'codigo_errado';
      return { ...atual, erros: erros >= MFA_MAX_ERROS ? 0 : erros, bloqueadoAte: erros >= MFA_MAX_ERROS ? agora + MFA_BLOQUEIO_MS : 0 };
    }
    saida = 'ok';
    return { ...atual, erros: 0, bloqueadoAte: 0, ultimoPasso: passo };
  });
  return saida;
}

async function mfaRegistrarAcesso(req, uid, tipo) {
  const ip = ipDe(req);
  await db.ref(`adminAcessos/${uid}`).push().set({ em: Date.now(), ip, tipo, aparelho: String(req.get('User-Agent') || '').slice(0, 200) });
}

async function codigoAdmin(req, res, requester) {
  const uid = requester.uid;
  const { acao } = req.body || {};
  const tipo = (await db.ref(`usuarios/${uid}/tipo`).once('value')).val();
  if (tipo !== 'master') return res.status(403).json({ error: 'Só administradores', motivo: 'so_admin' });
  const ativo = (await db.ref(`adminMfa/${uid}/ativo`).once('value')).val() === true;
  const confirmado = requester.mfa === true;

  if (acao === 'acesso') {
    if (ativo && !confirmado) return res.status(403).json({ error: 'Falta o código', motivo: 'precisa_codigo' });
    await mfaRegistrarAcesso(req, uid, 'senha');
    return res.status(200).json({ ok: true });
  }
  if (acao === 'iniciar') {
    if (ativo) return res.status(409).json({ error: 'O autenticador já está ativado', motivo: 'ja_ativo' });
    const chave = mfaNovaChave();
    await db.ref(`adminMfaSegredo/${uid}/pendente`).set(chave);
    const conta = encodeURIComponent(`Flech:${requester.email || 'administrador'}`);
    return res.status(200).json({ chave, endereco: `otpauth://totp/${conta}?secret=${chave}&issuer=Flech` });
  }

  const codigo = String(req.body?.codigo || '').replace(/\D/g, '');
  if (!['ativar', 'verificar', 'desativar'].includes(acao) || codigo.length !== 6) {
    return res.status(400).json({ error: 'Código inválido', motivo: 'codigo_errado' });
  }
  if (acao === 'ativar' && ativo) return res.status(409).json({ error: 'O autenticador já está ativado', motivo: 'ja_ativo' });
  if (acao !== 'ativar' && !ativo) return res.status(409).json({ error: 'O autenticador não está ativado', motivo: 'nao_ativo' });

  const resultado = await mfaConferir(uid, acao === 'ativar' ? 'pendente' : 'chave', codigo);
  if (resultado !== 'ok') return res.status(resultado === 'bloqueado' ? 429 : 400).json({ error: 'Código não aceito', motivo: resultado });

  if (acao === 'desativar') {
    await db.ref(`adminMfa/${uid}`).remove();
    await db.ref(`adminMfaSegredo/${uid}`).remove();
    return res.status(200).json({ ok: true });
  }
  // O token vem antes de ligar a exigência: se ele falhar, ninguém fica trancado para fora.
  const customToken = await admin.auth().createCustomToken(uid, { mfa: true });
  if (acao === 'ativar') {
    const chave = (await db.ref(`adminMfaSegredo/${uid}/pendente`).once('value')).val();
    await db.ref(`adminMfaSegredo/${uid}`).update({ chave, pendente: null });
    await db.ref(`adminMfa/${uid}`).set({ ativo: true, desde: Date.now() });
  } else {
    await mfaRegistrarAcesso(req, uid, 'senha e código').catch((e) => logger.warn('admin_acesso_error', e));
  }
  return res.status(200).json({ ok: true, customToken });
}

// ===================== [LOGIN AUTOMÁTICO DO CLIENTE VIA LINK] (plano
// 2026-09-28) =====================
// Antes, dar acesso ao cliente final exigia uma ação manual separada do
// lojista (convidarClienteParaApp) que mandava uma SEGUNDA mensagem de
// WhatsApp com usuário+senha temporária em TEXTO PURO — exposto em preview
// de notificação, tela bloqueada, ou pra qualquer um com acesso ao celular
// do cliente. Agora o link de rastreio (que já é mandado pra TODO pedido)
// carrega um token de login de uso único — o cliente nunca vê senha
// nenhuma, só clica e já está autenticado.
// 7 dias, um uso só, e só para a primeira entrada (regra do dono, 28/12/2026).
const LOGIN_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function normalizarWhatsappServer(valor) {
  return String(valor || '').replace(/\D/g, '');
}

// Acha (ou cria) a conta do cliente pra este WhatsApp e devolve um
// loginToken de uso único — chamado pelo LOJISTA (autenticado) no momento
// de montar a mensagem de rastreio, nunca pelo cliente.
//
// Regras (28/12/2026): só loja e master criam conta de cliente, sempre a mesma por WhatsApp. O link
// que entra sozinho existe apenas enquanto a pessoa não criou a senha: depois disso, nem a loja
// consegue abrir a conta. Número de loja, entregador ou master nunca recebe link.
async function gerarLoginCliente(req, res, requester) {
  let whatsapp = normalizarWhatsappServer((req.body || {}).whatsapp);
  if (/^55\d{10,11}$/.test(whatsapp)) whatsapp = whatsapp.slice(2);
  if (!/^[1-9]\d{9,10}$/.test(whatsapp)) {
    return res.status(400).json({ error: 'WhatsApp inválido', motivo: 'whatsapp' });
  }
  const quem = (await db.ref(`usuarios/${requester.uid}`).once('value')).val() || {};
  if (quem.tipo !== 'loja' && quem.tipo !== 'master') {
    return res.status(403).json({ error: 'Só a loja pode abrir conta de cliente', motivo: 'so_loja' });
  }
  const nome = String((req.body || {}).nome || '').trim().slice(0, 120);

  let uid;
  const email = (await db.ref(`telefoneParaEmail/${whatsapp}`).once('value')).val();
  if (email) {
    uid = (await admin.auth().getUserByEmail(email)).uid;
    const conta = (await db.ref(`usuarios/${uid}`).once('value')).val() || {};
    if (conta.tipo !== 'cliente') return res.status(200).json({ situacao: 'outro_perfil' });
    if (conta.cadastroCompleto !== false) return res.status(200).json({ situacao: 'ativa', uid });
    // Enquanto a pessoa não confirma os dados, vale o nome que a loja digitou por último.
    if (nome && nome !== conta.nome) {
      await db.ref(`usuarios/${uid}/nome`).set(nome);
      await db.ref(`clientesGlobais/${whatsapp}/nome`).set(nome);
    }
  } else {
    // A senha aleatória só satisfaz o Firebase: ninguém a vê. A pessoa cria a dela ao completar o cadastro.
    const emailConvite = `cliente.${whatsapp}@flex.local`;
    try {
      uid = (await admin.auth().createUser({ email: emailConvite, password: crypto.randomBytes(24).toString('hex') })).uid;
    } catch (err) {
      // Duas lojas ao mesmo tempo (ou tentativa anterior pela metade): usa a conta que já nasceu.
      if (err?.code !== 'auth/email-already-exists') throw err;
      uid = (await admin.auth().getUserByEmail(emailConvite)).uid;
    }
    await db.ref(`usuarios/${uid}`).set({
      nome, email: emailConvite, whatsapp, tipo: 'cliente', criadoEm: Date.now(),
      convidadoPorUid: requester.uid, convidadoPorLoja: String(quem.loja || quem.nome || '').slice(0, 80), cadastroCompleto: false
    });
    await db.ref(`telefoneParaEmail/${whatsapp}`).set(emailConvite);
    await db.ref(`clientesGlobais/${whatsapp}`).set({ nome, whatsapp, uid, cadastroCompleto: false });
  }
  // A loja só cadastrou o cliente: a conta nasce, o link vem quando ela enviar.
  if ((req.body || {}).soConta === true) return res.status(200).json({ situacao: 'convite', uid });

  const loginToken = crypto.randomBytes(24).toString('hex');
  const agora = Date.now();
  await db.ref(`loginTokens/${loginToken}`).set({ uid, whatsapp, criadoEm: agora, expiraEm: agora + LOGIN_TOKEN_TTL_MS, usado: false });
  return res.status(200).json({ situacao: 'convite', uid, loginToken });
}

// O cliente confirma os dados e cria a senha. O e-mail dele passa a ser o do acesso, para
// "Esqueci minha senha" funcionar (o provisório @flex.local não recebe nada).
async function completarCadastroCliente(req, res, requester) {
  const b = req.body || {};
  const nome = textoLimpo(b.nome, 120);
  const email = String(b.email || '').trim().toLowerCase();
  const senha = String(b.senha || '');
  const falha = (codigo, motivo, error) => res.status(codigo).json({ error, motivo });
  if (nome.length < 2) return falha(400, 'nome', 'Digite seu nome.');
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || /@flex\.local$/.test(email)) return falha(400, 'email', 'Digite um e-mail válido.');
  if (senha.length < 6 || senha.length > 128 || !/[a-z]/i.test(senha) || !/\d/.test(senha)) return falha(400, 'senha', 'A senha precisa de 6 ou mais caracteres, com letras e números.');
  const conta = (await db.ref(`usuarios/${requester.uid}`).once('value')).val();
  if (conta?.tipo !== 'cliente') return falha(403, 'so_cliente', 'Esta conta não é de cliente.');
  if (conta.cadastroCompleto !== false) return falha(409, 'ja_completo', 'Este cadastro já foi concluído. Entre com a sua senha.');
  const whatsapp = normalizarWhatsappServer(conta.whatsapp);
  try {
    await admin.auth().updateUser(requester.uid, { email, password: senha, emailVerified: false });
  } catch (err) {
    if (err?.code === 'auth/email-already-exists') return falha(409, 'email_usado', 'Esse e-mail já está em outra conta. Use outro.');
    throw err;
  }
  await db.ref().update({
    [`usuarios/${requester.uid}/nome`]: nome,
    [`usuarios/${requester.uid}/email`]: email,
    [`usuarios/${requester.uid}/cadastroCompleto`]: true,
    [`usuarios/${requester.uid}/cadastroCompletoEm`]: Date.now(),
    [`telefoneParaEmail/${whatsapp}`]: email,
    [`clientesGlobais/${whatsapp}/nome`]: nome,
    [`clientesGlobais/${whatsapp}/whatsapp`]: whatsapp,
    [`clientesGlobais/${whatsapp}/uid`]: requester.uid,
    [`clientesGlobais/${whatsapp}/cadastroCompleto`]: true
  });
  // Trocar e-mail e senha encerra a sessão antiga: devolve uma nova.
  return res.status(200).json({ ok: true, customToken: await admin.auth().createCustomToken(requester.uid) });
}

// Chamado pelo CLIENTE (sem nenhum token de auth ainda — é o próprio
// loginToken que prova a identidade aqui). Uso único: marca como usado
// antes mesmo de gerar o custom token, pra uma corrida de dois cliques
// simultâneos nunca gerar dois logins válidos do mesmo token.
async function consumirLoginCliente(req, res) {
  const loginToken = String((req.body || {}).loginToken || '').trim();
  if (!loginToken) {
    return res.status(400).json({ error: 'Missing required fields', required: ['loginToken'] });
  }

  if (!/^[0-9a-f]{20,80}$/i.test(loginToken)) return res.status(404).json({ error: 'Link inválido', motivo: 'invalido' });
  const tokenRef = db.ref(`loginTokens/${loginToken}`);
  const registro = (await tokenRef.once('value')).val();
  if (!registro) return res.status(404).json({ error: 'Link inválido', motivo: 'invalido' });
  const usuario = (await db.ref(`usuarios/${registro.uid}`).once('value')).val() || {};
  // Senha criada: nenhum link antigo abre mais a conta.
  if (usuario.tipo !== 'cliente' || usuario.cadastroCompleto !== false) return res.status(409).json({ error: 'Esta conta já tem senha', motivo: 'ativa' });
  if (registro.usado) return res.status(409).json({ error: 'Este link já foi usado', motivo: 'usado' });
  if (Number(registro.expiraEm || 0) < Date.now()) return res.status(410).json({ error: 'Este link venceu', motivo: 'vencido' });
  const uso = await tokenRef.child('usado').transaction((v) => (v === true ? undefined : true));
  if (!uso.committed) return res.status(409).json({ error: 'Este link já foi usado', motivo: 'usado' });
  await tokenRef.child('usadoEm').set(Date.now());

  const customToken = await admin.auth().createCustomToken(registro.uid);

  return res.status(200).json({
    customToken,
    cadastroCompleto: usuario.cadastroCompleto === true,
    nome: usuario.nome || '',
    loja: usuario.convidadoPorLoja || ''
  });
}

// ===================== [PIX DA TAXA DE ENTREGA NA PORTA] =====================
// Pedido do dono (2026-10-03): a cobrança em dinheiro/dívida da subida dependia
// do cliente "confessar" ter recebido o valor (ou virava dívida do lojista pro
// entregador) — o cliente podia simplesmente se negar a pagar e o prejuízo
// ficava com o entregador, e em dinheiro não tinha nem como comprovar. Agora,
// depois que o ENTREGADOR aceita subir (já autenticado, ver
// responderSolicitacaoSubida/subirStatus:'aceito' em /resolver-taxa-espera
// acima), o CLIENTE gera um Pix e paga direto pra plataforma, que credita o
// entregador assim que aprovado — o cliente nesta tela não está logado em
// nada (mesma situação de /consumir-login-cliente), então a identidade aqui
// é provada pelo mesmo rastreioToken que já governa o link de rastreio
// (ver prepararPedidosDaRota: rastreioToken/{token} ->
// {rotaId, pacoteId, lojistaUid}), nunca pelo Bearer normal.
async function resolverRastreioTokenServer(token) {
  const tokenStr = String(token || '').trim();
  if (!tokenStr) return null;
  const snap = await db.ref(`rastreioToken/${tokenStr}`).once('value');
  const dados = snap.val();
  if (!dados?.rotaId || !dados?.pacoteId || !dados?.lojistaUid) return null;
  return { rotaId: String(dados.rotaId), pacoteId: String(dados.pacoteId), lojistaUid: String(dados.lojistaUid) };
}

// ===== [PENDÊNCIAS DA ENTREGA — PAGAMENTO ÚNICO DO CLIENTE] (2026-10-08) =====
// Substituiu os dois fluxos separados (taxas / cobrança na entrega): o
// pedido do dono foi juntar TUDO que o cliente deve pagar nesta entrega —
// taxa de espera + taxa de entrega na porta + cobrança do PEDIDO (valor do
// produto, quando a loja escolhe que o entregador cobra na hora) — num card
// só, com uma escolha de forma de pagamento só (nunca duas cobranças em
// telas/momentos diferentes). Gerado pelo CLIENTE, na própria tela de
// rastreio — identidade provada pelo rastreioToken (nunca Bearer), mesmo
// esquema das outras rotas públicas acima.
//
// "Dinheiro" só é oferecido quando a cobrança do PEDIDO já aceita dinheiro
// (formasAceitas) — as taxas sozinhas continuam exigindo Pix (forçar Pix só
// nelas é o que evita o entregador ter que negociar trocado por uma taxa de
// R$3); quando a loja já confia em cobrar o produto em espécie, estender
// essa mesma confiança pro total combinado (produto + taxas, tudo na mesma
// entrega em mãos) é razoável.
// Depois do tempo grátis o código antigo não vale mais: pagar a taxa de espera gera outro (dono, 28/12).
// A transação guarda um só código por pagamento, mesmo com duas conferências do Pix ao mesmo tempo.
async function novoCodigoEntregaServer(lojistaUid, pacoteId, pacote) {
  if (!lojistaUid || !pacote?.codigoConfirmacaoEntrega || pacote.tipoFluxo === 'coleta_reversa') return '';
  let novo = '';
  do { novo = String(crypto.randomInt(1000, 10000)); } while (novo === String(pacote.codigoConfirmacaoEntrega));
  const r = await db.ref(`${codigosPath(lojistaUid, pacoteId)}/codigoNovo`).transaction((v) => v || novo);
  return String(r.snapshot.val() || novo);
}
// O código novo vai para a loja e para o cliente ao mesmo tempo.
async function avisarCodigoNovoServer(lojistaUid, rotaId, pacoteId, pacote, codigo) {
  if (!codigo || (await db.ref('recursosConfig/codigoEntrega').once('value')).val() === false) return;
  const nome = textoLimpo(pacote.destinatario || 'Cliente', 60);
  await db.ref(`usuarios/${lojistaUid}/notificacoes`).push({
    tipo: 'codigo_novo', titulo: 'Código novo de entrega',
    mensagem: `${nome} pagou a taxa de espera. O código do pedido agora é ${codigo}. O anterior não vale mais.`,
    rotaId, pacoteId, lida: false, criadoEm: Date.now()
  }).catch(() => {});
  await avisarClienteServer(pacote, {
    tipo: 'codigo_novo', titulo: 'Seu código mudou',
    mensagem: `Diga ${codigo} ao entregador para receber o pedido. O código anterior não vale mais.`, rotaId, pacoteId
  });
}
async function avisarClienteServer(pacote, aviso) {
  let fone = normalizarWhatsappServer(pacote.whatsapp || pacote.destinatarioWhatsapp);
  if (/^55\d{10,11}$/.test(fone)) fone = fone.slice(2);
  const uid = fone ? String((await db.ref(`clientesGlobais/${fone}/uid`).once('value')).val() || '') : '';
  if (uid) await db.ref(`usuarios/${uid}/notificacoes`).push({ ...aviso, lida: false, criadoEm: Date.now() }).catch(() => {});
}
async function calcularPendenciasCliente(lojistaUid, pacoteId) {
  const { dados: pacote, path: pacotePath } = await resolverEnvioLojista(lojistaUid, pacoteId);
  if (!pacote) return null;

  const espera = pacote.esperaEntrega || {};
  const cobranca = pacote.cobrancaEntrega;
  const cobrancaPendente = Boolean(cobranca?.ativa) && cobranca.status !== 'pago';
  const formasAceitasCobranca = Array.isArray(cobranca?.formasAceitas) ? cobranca.formasAceitas : [];

  // BUG CORRIGIDO 2026-10-08 (achado pelo dono em teste ao vivo, 2 rodadas):
  // a taxa de espera cresce minuto a minuto. 1ª rodada: só congelava quando
  // o cliente escolhia DINHEIRO — mas o mesmo problema acontecia com Pix: o
  // cliente gerava o Pix dentro da carência, só que o tempo virava (carência
  // estourava) ENQUANTO ele ainda estava pagando, e o valor pendente
  // calculado "ao vivo" criava uma SOBRA nova (ex: R$1 de espera) que nunca
  // tinha entrado em nenhum pagamento — nem no Pix já gerado (que já tinha
  // valor fixo), nem em lugar nenhum. 2ª rodada (pedido do dono: "o
  // cronômetro deve parar quando o cliente informar o tipo de pagamento"):
  // agora o congelamento acontece assim que o cliente clica em Pagar, pra
  // QUALQUER forma (dinheiro ou Pix) — o relógio da espera para de contar
  // pro cliente a partir do instante em que ele inicia o pagamento, e o
  // entregador recebe exatamente o que foi combinado, nem mais nem menos.
  const pendenciaCongelada = Boolean(espera?.escolhaClienteCongeladoEm);
  let valorEspera;
  let valorSubida;
  let valorCobranca;
  if (pendenciaCongelada) {
    valorEspera = espera.esperaStatus === 'pago' ? 0 : Number(espera.valorEsperaCongelado || 0);
    valorSubida = espera.subirStatus === 'pago' ? 0 : Number(espera.valorSubidaCongelado || 0);
    valorCobranca = cobrancaPendente ? Number(cobranca.valorCongelado || 0) : 0;
  } else {
    const minutosEspera = esperaMinutosTaxa(espera, Date.now());
    // Um pagamento já fechou a conta (ex.: dinheiro recebido na porta): a espera não volta a correr.
    const quitada = espera.esperaStatus === 'pago' || espera.subirStatus === 'pago' || (Boolean(cobranca?.ativa) && cobranca.status === 'pago');
    valorEspera = quitada ? 0 : Number((minutosEspera * TAXA_ESPERA_POR_MIN).toFixed(2));
    valorSubida = espera.subirStatus === 'aceito' ? TAXA_SUBIR_FIXA : 0;
    valorCobranca = cobrancaPendente ? (Number(cobranca.valor) || 0) : 0;
  }

  // Pedido voltando para a loja: não há mais o que cobrar do cliente.
  const voltando = ['DEVOLUCAO_SOLICITADA', 'DEVOLUCAO_CONFIRMADA', 'DEVOLUCAO_PIX_PAGO', 'DEVOLVIDO'].includes(String(pacote.devolucaoStatus || ''));
  if (voltando) valorEspera = valorSubida = valorCobranca = 0;
  const valorTotal = Number((valorEspera + valorSubida + valorCobranca).toFixed(2));

  return {
    pacote,
    pacotePath,
    valorEspera,
    valorSubida,
    cobrancaPendente,
    valorCobranca,
    valorTotal,
    aceitaDinheiro: cobrancaPendente && formasAceitasCobranca.includes('dinheiro'),
    jaCongelada: pendenciaCongelada
  };
}

async function criarPagamentoPendenciasCliente(req, res) {
  const body = req.body || {};
  const resolvido = await resolverRastreioTokenServer(body.rastreioToken);
  const forma = String(body.forma || '').trim();
  if (!resolvido) {
    return res.status(404).json({ error: 'Link de rastreio inválido' });
  }
  if (forma !== 'dinheiro' && forma !== 'pix') {
    return res.status(400).json({ error: 'Forma de pagamento inválida' });
  }
  const { rotaId, pacoteId, lojistaUid } = resolvido;

  const pend = await calcularPendenciasCliente(lojistaUid, pacoteId);
  if (!pend) {
    return res.status(404).json({ error: 'Envio não encontrado' });
  }
  if (pend.valorTotal <= 0) {
    return res.status(422).json({ error: 'Nenhuma pendência para pagar' });
  }
  if (forma === 'dinheiro' && !pend.aceitaDinheiro) {
    return res.status(422).json({ error: 'Pagamento em dinheiro não disponível para este pedido' });
  }

  const rotaSnap = await db.ref(`usuarios/${lojistaUid}/rotas/${rotaId}`).once('value');
  const rota = rotaSnap.val();
  const entregadorId = String(rota?.entregadorId || rota?.aceitoPor || '');
  if (!rota || !entregadorId) {
    return res.status(404).json({ error: 'Rota não encontrada' });
  }

  // Congela o valor pendente assim que o cliente clica em Pagar — pra
  // QUALQUER forma, dinheiro ou Pix (pedido do dono 2026-10-08: "o
  // cronômetro deve parar quando o cliente informar o tipo de pagamento").
  // Só congela na PRIMEIRA chamada (duplo clique, aba reaberta, ou o
  // cliente cancela e escolhe nessa mesma pendência de novo não re-congela
  // com um valor mais novo — ver cancelarEscolhaPagamentoCliente, que limpa
  // esse congelamento pra permitir recomeçar do zero).
  if (!pend.jaCongelada) {
    await syncEnvioFields(lojistaUid, pacoteId, {
      'esperaEntrega/escolhaClienteCongeladoEm': Date.now(),
      'esperaEntrega/valorEsperaCongelado': pend.valorEspera,
      'esperaEntrega/valorSubidaCongelado': pend.valorSubida,
      'cobrancaEntrega/valorCongelado': pend.valorCobranca
    });
  }

  if (forma === 'dinheiro') {
    // Dinheiro é só a DECLARAÇÃO do cliente — não finaliza nada sozinho.
    // Quem confirma de verdade é o ENTREGADOR, ao físicamente receber o
    // valor e clicar "Recebi em dinheiro" do lado dele (ver
    // confirmarRecebimentoPendenciasEntregador) — senão o cliente sozinho
    // poderia "declarar" que pagou sem nunca ter entregado nada, criando uma
    // dívida real pro entregador por algo que não aconteceu.
    await syncEnvioFields(lojistaUid, pacoteId, {
      'cobrancaEntrega/escolhaCliente': 'dinheiro',
      'cobrancaEntrega/escolhaClienteEm': Date.now()
    });
    // Espelha a escolha E o valor TOTAL já congelado pra tela do cliente —
    // sem isso ela recalcularia "ao vivo" de novo a partir de chegouEm (só
    // tem o espelho público, não os campos congelados acima) e mostraria um
    // valor crescendo, diferente do que foi realmente combinado/travado.
    await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).update({ cobrancaEscolha: 'dinheiro', valorTotalCongelado: pend.valorTotal }).catch(() => {});
    return res.status(200).json({ forma: 'dinheiro', valor: pend.valorTotal });
  }

  // forma === 'pix': espelha a escolha também (pedido do dono: o entregador
  // nunca deve poder gerar um Pix/confirmar dinheiro em paralelo enquanto o
  // cliente já escolheu Pix — ver renderBlocoCobrancaEntrega no frontend,
  // que só mostra "Recebi em dinheiro" quando escolhaCliente === 'dinheiro',
  // nunca quando já é 'pix'). Diferente de dinheiro, aqui não é uma
  // declaração que precisa de confirmação manual depois — o próprio Pix
  // aprovado já finaliza tudo sozinho (ver checarPagamentoPendenciasCliente).
  await syncEnvioFields(lojistaUid, pacoteId, {
    'cobrancaEntrega/escolhaCliente': 'pix',
    'cobrancaEntrega/escolhaClienteEm': Date.now()
  });
  await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).update({ cobrancaEscolha: 'pix', valorTotalCongelado: pend.valorTotal }).catch(() => {});

  // forma === 'pix' — um Pix só pro total combinado.
  const token = MP_ACCESS_TOKEN.value();
  if (!token) {
    return res.status(500).json({ error: 'MP_ACCESS_TOKEN não configurado no servidor' });
  }
  const ambiente = ambienteDoTokenMp(token);

  const nomeCliente = String(pend.pacote?.destinatario || 'Cliente Flech').trim() || 'Cliente Flech';
  const [firstNameCliente, ...restoNomeCliente] = nomeCliente.split(' ');
  const lastNameCliente = restoNomeCliente.join(' ') || 'Flech';
  const partesDesc = [];
  if (pend.valorEspera > 0) partesDesc.push('espera');
  if (pend.valorSubida > 0) partesDesc.push('entrega na porta');
  if (pend.cobrancaPendente) partesDesc.push('pedido');

  const mpData = await criarPagamentoPixMp(token, {
    valor: pend.valorTotal,
    descricao: `Flech - pagamento da entrega (${partesDesc.join(' + ')}) (pedido ${pacoteId})`,
    payerEmail: `cliente-${pacoteId}@flex.app`,
    payerFirstName: firstNameCliente || 'Cliente',
    payerLastName: lastNameCliente,
    externalReference: `pendencias:${rotaId}:${pacoteId}`,
    idempotencyKey: `${lojistaUid}-${rotaId}-${pacoteId}-pendencias-${Date.now()}`
  });

  const tx = mpData?.point_of_interaction?.transaction_data || {};
  const pixCode = tx.qr_code || '';
  if (!pixCode) {
    return res.status(502).json({ error: 'Mercado Pago não retornou código Pix Copia e Cola' });
  }

  const paymentId = String(mpData?.id || '');
  await db.ref(`mp_payments/${paymentId}`).set({
    tenantId: lojistaUid,
    rotaId,
    envioId: pacoteId,
    entregadorId,
    tipo: 'pendencias_entrega_cliente',
    total: pend.valorTotal,
    valorEspera: pend.valorEspera,
    valorSubida: pend.valorSubida,
    valorCobranca: pend.valorCobranca,
    ambiente,
    criadoEm: Date.now()
  });
  await db.ref(`${pend.pacotePath}/esperaEntrega/taxasPixPaymentId`).set(paymentId).catch(() => {});

  return res.status(200).json({
    forma: 'pix',
    paymentId,
    status: mpData?.status || 'pending',
    statusDetail: mpData?.status_detail || '',
    pixCode,
    ticketUrl: tx.ticket_url || '',
    qrCodeBase64: tx.qr_code_base64 || '',
    valor: pend.valorTotal,
    valorEspera: pend.valorEspera,
    valorSubida: pend.valorSubida,
    valorCobranca: pend.valorCobranca,
    ambiente
  });
}

// ===== [CONFIRMAÇÃO DO PIX] (28/12/2026) =====
// Três caminhos chegam aqui: a tela aberta, o aviso do Mercado Pago (/aviso-pix) e a conferência de 10 em 10
// minutos (conferirPix). Cada tipo tem sua trava em mp_payments, então o mesmo Pix credita uma vez só.
async function confirmarPendenciasPix(paymentId, registro) {
  const lojistaUid = String(registro.tenantId);
  const rotaId = String(registro.rotaId);
  const pacoteId = String(registro.envioId);
  const { path: envioPath, dados: pacote } = await resolverEnvioLojista(lojistaUid, pacoteId);
  if (envioPath && pacote) {
    // Taxas (espera + entrega na porta): ficam retidas no livro da rota até a entrega ser confirmada.
    // Os marcadores ficam em mp_payments, que o app não alcança: cada Pix credita uma vez só.
    const primeiraVez = async (campo) => (await db.ref(`mp_payments/${paymentId}/${campo}`).transaction((v) => (v ? undefined : Date.now()))).committed;
    if ((Number(registro.valorEspera) > 0 || Number(registro.valorSubida) > 0) && await primeiraVez('taxasEm')) {
      await guardarTaxasServer(lojistaUid, rotaId, pacoteId, { espera: Number(registro.valorEspera) || 0, porta: Number(registro.valorSubida) || 0 });
      const updatesTaxas = {};
      const codigoNovo = Number(registro.valorEspera) > 0 && !pacote.esperaEntrega?.finalizada ? await novoCodigoEntregaServer(lojistaUid, pacoteId, pacote) : '';
      if (codigoNovo) updatesTaxas.codigoConfirmacaoEntrega = codigoNovo;
      if (Number(registro.valorSubida) > 0) {
        updatesTaxas['esperaEntrega/subirStatus'] = 'pago';
        updatesTaxas['esperaEntrega/valorSubidaPago'] = Number(registro.valorSubida);
        updatesTaxas['esperaEntrega/subidaPagoEm'] = Date.now();
      }
      if (Number(registro.valorEspera) > 0) {
        updatesTaxas['esperaEntrega/esperaStatus'] = 'pago';
        updatesTaxas['esperaEntrega/valorEsperaPago'] = registro.valorEspera;
        updatesTaxas['esperaEntrega/esperaPagoEm'] = Date.now();
      }
      await syncEnvioFields(lojistaUid, pacoteId, updatesTaxas);

      const mirrorTaxas = codigoNovo ? { codigoTrocadoEm: Date.now() } : {};
      if (codigoNovo && pacote.tokenRastreio) await db.ref(`rastreioToken/${pacote.tokenRastreio}/privado/codigoConfirmacaoEntrega`).set(codigoNovo);
      if (Number(registro.valorSubida) > 0) mirrorTaxas.subirStatus = 'pago';
      if (Number(registro.valorEspera) > 0) mirrorTaxas.esperaStatus = 'pago';
      await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).update(mirrorTaxas).catch(() => {});
      await avisarCodigoNovoServer(lojistaUid, rotaId, pacoteId, pacote, codigoNovo);

      // Caso raro: o Pix aprova depois que a entrega já foi confirmada. Libera na hora.
      const livro = await lerLivro(lojistaUid, rotaId);
      if (livro?.pacotes?.[pacoteId]?.estado === 'entregue' && livro.entregadorId) await liberarTaxasServer(lojistaUid, rotaId, pacoteId, livro.entregadorId);
    }

    // Cobrança do pedido (produto): vira saldo da LOJA, nunca passa pelo entregador nem gera dívida.
    if (Number(registro.valorCobranca) > 0 && await primeiraVez('cobrancaEm')) {
      await ajustarSaldoUsuarioServer(lojistaUid, Number(registro.valorCobranca));
      await db.ref(`usuarios/${lojistaUid}/financeiro/transacoes`).push({
        protocolo: gerarProtocoloTransacaoServer(),
        tipo: 'CREDITO',
        metodo: 'pix',
        valor: registro.valorCobranca,
        descricao: `Cobrança na entrega recebida via Pix (pedido #${pacoteId})`,
        remetente: 'Cliente (Pix)',
        destinatario: 'Carteira da loja',
        paymentIdMp: String(paymentId),
        criadoEm: Date.now()
      });
      await syncEnvioFields(lojistaUid, pacoteId, { 'cobrancaEntrega/status': 'pago', 'cobrancaEntrega/pagoEm': Date.now(), 'cobrancaEntrega/creditoEfetuadoEm': Date.now() });
      await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).update({ cobrancaStatus: 'pago' }).catch(() => {});
    }
  }
}
async function confirmarVoltaPix(paymentId, registro, simulado = false) {
  const lojaUid = String(registro.tenantId);
  // O Pix pago credita o entregador e libera o código que a loja passa quando ele voltar.
  const envioId = String(registro.envioId);
  const trava = await db.ref(`mp_payments/${paymentId}/creditoEfetuadoEm`).transaction((v) => (v ? undefined : Date.now()));
  const volta = await pagarVoltaServer(lojaUid, String(registro.rotaId), envioId, reais(registro.total), !simulado, String(paymentId));
  const codigo = volta?.codigo || '';
  // Pago duas vezes (dois Pix, ou Pix e saldo): o segundo volta para o saldo da loja.
  if (trava.committed && !volta?.novo && !simulado) {
    await ajustarSaldoUsuarioServer(lojaUid, reais(registro.total));
    await extratoServer(lojaUid, { tipo: 'CREDITO', metodo: 'pix', valor: reais(registro.total), descricao: `Frete de volta pago em dobro (pedido #${envioId})` });
  }
  return codigo;
}
async function confirmarQuitacaoPix(paymentId, registro) {
  const trava = await db.ref(`mp_payments/${paymentId}/creditoEfetuadoEm`).transaction((v) => (v ? undefined : Date.now()));
  if (trava.committed) {
    const dividaAtual = Number((await db.ref(`usuarios/${registro.entregadorId}/financeiro/divida`).once('value')).val() || 0);
    await abaterDividaServer(registro.entregadorId, reais(registro.total));
    // Uma rota pode ter abatido parte da dívida enquanto o Pix era pago: a sobra é dele.
    const sobra = reais(registro.total - dividaAtual);
    if (sobra > 0) {
      await ajustarSaldoUsuarioServer(registro.entregadorId, sobra);
      await extratoServer(registro.entregadorId, { tipo: 'CREDITO', valor: sobra, descricao: 'Sobra do Pix de quitação' });
    }
    await db.ref(`usuarios/${registro.entregadorId}/financeiro/transacoes`).push({
      protocolo: gerarProtocoloTransacaoServer(),
      tipo: 'DEBITO_DIVIDA',
      metodo: 'pix',
      valor: registro.total,
      descricao: 'Dívida quitada via Pix',
      remetente: 'Você (Pix)',
      destinatario: 'Flech (quitação de dívida)',
      paymentIdMp: String(paymentId),
      criadoEm: Date.now()
    });
  }
}
async function confirmarPixServer(paymentId, registro) {
  if (registro.tipo === 'pendencias_entrega_cliente') return confirmarPendenciasPix(paymentId, registro);
  if (registro.tipo === 'devolucao_frete') return confirmarVoltaPix(paymentId, registro);
  if (registro.tipo === 'quitacao_divida') return confirmarQuitacaoPix(paymentId, registro);
  return registro.tipo ? null : publicarRotaPixServer(paymentId, registro);
}
// Nunca acredita no aviso: pergunta ao Mercado Pago se aquele Pix, criado aqui, foi mesmo pago.
async function conferirPixServer(token, paymentId) {
  const registro = (await db.ref(`mp_payments/${paymentId}`).once('value')).val();
  if (!registro || registro.fimEm) return 'nada';
  const status = (await consultarPagamentoPixMp(token, paymentId))?.status || 'pending';
  if (status === 'approved') await confirmarPixServer(paymentId, registro);
  if (['approved', 'cancelled', 'rejected', 'refunded', 'charged_back'].includes(status)) await db.ref(`mp_payments/${paymentId}/fimEm`).set(Date.now());
  return status;
}
async function avisoPix(req, res) {
  const tipo = String(req.query?.type || req.query?.topic || req.body?.type || '');
  const paymentId = String(req.query?.['data.id'] || req.query?.id || req.body?.data?.id || '');
  if (tipo !== 'payment' || !/^\d{1,20}$/.test(paymentId)) return res.status(200).json({ ok: true });
  await conferirPixServer(MP_ACCESS_TOKEN.value(), paymentId);
  return res.status(200).json({ ok: true });
}

async function checarPagamentoPendenciasCliente(req, res) {
  const body = req.body || {};
  const resolvido = await resolverRastreioTokenServer(body.rastreioToken);
  const paymentId = String(body.paymentId || '').trim();
  if (!resolvido || !paymentId) {
    return res.status(404).json({ error: 'Link de rastreio ou pagamento inválido' });
  }
  const { rotaId, pacoteId, lojistaUid } = resolvido;

  const token = MP_ACCESS_TOKEN.value();
  if (!token) {
    return res.status(500).json({ error: 'MP_ACCESS_TOKEN não configurado no servidor' });
  }

  const registroSnap = await db.ref(`mp_payments/${paymentId}`).once('value');
  const registro = registroSnap.val();
  if (!registro || registro.tipo !== 'pendencias_entrega_cliente' || String(registro.tenantId) !== lojistaUid || String(registro.envioId) !== pacoteId || String(registro.rotaId) !== rotaId) {
    return res.status(404).json({ error: 'Pagamento não encontrado para este link de rastreio' });
  }

  const data = await consultarPagamentoPixMp(token, paymentId);
  const statusPagamento = data?.status || 'pending';

  if (statusPagamento === 'approved') await confirmarPendenciasPix(paymentId, registro);

  return res.status(200).json({
    paymentId,
    status: statusPagamento,
    statusDetail: data?.status_detail || '',
    ambiente: ambienteDoTokenMp(token)
  });
}

// Pedido do dono (2026-10-08): "deve ter um botão cancelar no meio de
// pagamento (às vezes clicou sem querer ou mudou de ideia) e escolher
// novamente o meio de pagamento". A escolha (dinheiro/pix) e o congelamento
// do valor (ver criarPagamentoPendenciasCliente) são escritos como
// write-once no espelho público (rastreioPublico) bem de propósito — o
// CLIENTE não consegue desfazer sozinho pelo navegador (nem com
// FLEXA_PAYMENTS_PROXY_URL fora do ar). Precisa do Admin SDK aqui, que
// ignora essa trava. Só permite cancelar enquanto nada foi CONFIRMADO de
// verdade ainda (nenhum status 'pago') — depois disso não tem mais o que
// desfazer, só o que já está resolvido.
async function cancelarEscolhaPagamentoCliente(req, res) {
  const body = req.body || {};
  const resolvido = await resolverRastreioTokenServer(body.rastreioToken);
  if (!resolvido) {
    return res.status(404).json({ error: 'Link de rastreio inválido' });
  }
  const { rotaId, pacoteId, lojistaUid } = resolvido;

  const { dados: pacote } = await resolverEnvioLojista(lojistaUid, pacoteId);
  if (!pacote) {
    return res.status(404).json({ error: 'Envio não encontrado' });
  }
  const espera = pacote.esperaEntrega || {};
  const cobranca = pacote.cobrancaEntrega || {};
  if (espera.esperaStatus === 'pago' || espera.subirStatus === 'pago' || cobranca.status === 'pago') {
    return res.status(422).json({ error: 'Pagamento já confirmado, não é possível cancelar' });
  }

  // O Pix gerado continua valendo no banco: cancela também lá, senão o cliente podia pagar em
  // dinheiro e depois pagar o código antigo, em dobro.
  const pixAntigo = cobranca.escolhaCliente === 'pix' || espera.escolhaClienteCongeladoEm ? String(espera.taxasPixPaymentId || '') : '';
  const tokenMp = MP_ACCESS_TOKEN.value();
  if (pixAntigo && tokenMp) {
    try {
      const atual = await consultarPagamentoPixMp(tokenMp, pixAntigo);
      if (atual?.status === 'approved') {
        return res.status(422).json({ error: 'Seu Pix já foi pago. Aguarde alguns segundos para a tela atualizar.' });
      }
      if (['pending', 'in_process', 'authorized'].includes(atual?.status)) await cancelarPagamentoPixMp(tokenMp, pixAntigo);
    } catch (err) {
      console.warn('Falha ao cancelar o Pix antigo:', err?.message || err);
      return res.status(502).json({ error: 'Não foi possível cancelar o Pix agora. Tente de novo.' });
    }
  }

  // Zera a escolha e o congelamento — a próxima chamada de
  // criarPagamentoPendenciasCliente recalcula tudo AO VIVO de novo (o
  // relógio da espera volta a contar a partir de agora, não do zero: o
  // tempo real de espera não para só porque o cliente mudou de ideia sobre
  // a forma de pagamento).
  await syncEnvioFields(lojistaUid, pacoteId, {
    'cobrancaEntrega/escolhaCliente': null,
    'cobrancaEntrega/escolhaClienteEm': null,
    'cobrancaEntrega/valorCongelado': null,
    'esperaEntrega/escolhaClienteCongeladoEm': null,
    'esperaEntrega/valorEsperaCongelado': null,
    'esperaEntrega/valorSubidaCongelado': null
  });
  await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).update({ cobrancaEscolha: null, valorTotalCongelado: null }).catch(() => {});

  return res.status(200).json({ ok: true });
}

// Mesma normalização de normalizarStatusRotaFiltro no frontend (sem a parte
// de remover acentos — os valores reais gravados no banco pra status de
// rota são sempre ASCII puro).
// BUG CORRIGIDO 2026-09-28: card "Em rota"/"Rotas Recentes" da home do
// entregador mostrava "Origem: --" / "Destino: --" sempre. Causa raiz: esses
// campos (origemLabel/origemCidade/destinos/destinoPrincipal) nunca foram de
// fato gravados na rota do LOJISTA — eram só computados na hora, client-side,
// só pra montar a lista do marketplace (carregarMarketplaceRotasEntregador).
// Então quando o entregador aceitava, `rotaAtualizada` (o nó real da rota)
// nunca tinha esses campos, e o espelho gravado em
// usuarios/{uidEntregador}/rotas/{rotaId} caía sempre no fallback vazio.
// Resolve calculando de verdade a partir do endereço da loja + pacotes da
// rota (mesma fonte que o índice do marketplace usa) no momento do aceite.
function resolverCidadeDestinoServer(pacote = {}) {
  const cidadeDireta = (pacote?.cidadeDestino || pacote?.cidade || '').toString().trim();
  if (cidadeDireta) return cidadeDireta;
  const destino = (pacote?.destino || pacote?.destinoEndereco || '').toString().trim();
  if (!destino) return '';
  const antesUf = destino.includes('/') ? destino.split('/')[0] : destino;
  const partes = antesUf.split(',').map((p) => p.trim()).filter(Boolean);
  return partes.length ? partes[partes.length - 1].replace(/\)$/g, '').trim() : '';
}

async function calcularResumoRotaParaEntregador(lojistaUid, pacoteIds) {
  const [enderecoSnap, clientesSnap, pacotesSnap] = await Promise.all([
    db.ref(`usuarios/${lojistaUid}/endereco`).once('value'),
    db.ref(`usuarios/${lojistaUid}/clientes`).once('value'),
    db.ref(`usuarios/${lojistaUid}/pacotes`).once('value')
  ]);
  const endereco = enderecoSnap.val() || {};
  const origemCidade = (endereco.cidade || '').toString().trim();
  const origemUf = (endereco.uf || endereco.estado || '').toString().trim().toUpperCase();
  const origemLabel = origemCidade ? (origemUf ? `${origemCidade}, ${origemUf}` : origemCidade) : '';
  const origemBairro = (endereco.bairro || '').toString().trim();

  const mapaPacotes = new Map();
  const clientesNo = clientesSnap.val() || {};
  Object.values(clientesNo).forEach((cliente) => {
    const historico = Array.isArray(cliente?.historico) ? cliente.historico : [];
    historico.forEach((h) => {
      if (!h?.id) return;
      mapaPacotes.set(String(h.id), {
        cidade: resolverCidadeDestinoServer(h),
        bairro: (h?.bairroDestino || '').toString().trim(),
        distanciaKm: Number(h?.distanciaKm || 0),
        duracaoMin: Number(h?.duracaoMin || 0),
        valorFrete: Number(h?.valorFrete || 0)
      });
    });
  });
  const pacotesNo = pacotesSnap.val() || {};
  Object.keys(pacotesNo).forEach((pid) => {
    const p = pacotesNo[pid];
    mapaPacotes.set(String(pid), {
      cidade: resolverCidadeDestinoServer(p),
      bairro: (p?.bairroDestino || '').toString().trim(),
      distanciaKm: Number(p?.distanciaKm || 0),
      duracaoMin: Number(p?.duracaoMin || 0),
      valorFrete: Number(p?.valorFrete || 0)
    });
  });

  const pacotesResumo = pacoteIds.map((id) => mapaPacotes.get(String(id))).filter(Boolean);
  const destinos = [...new Set(pacotesResumo.map((p) => p.cidade).filter(Boolean))];
  const bairrosDestino = [...new Set(pacotesResumo.map((p) => p.bairro).filter(Boolean))];

  return {
    origemLabel,
    origemCidade,
    origemBairro,
    destinos,
    destinoPrincipal: destinos.length > 1 ? 'Multi-cidades' : (destinos[0] || ''),
    bairrosDestino,
    distanciaTotal: pacotesResumo.reduce((acc, p) => acc + p.distanciaKm, 0),
    duracaoTotal: pacotesResumo.reduce((acc, p) => acc + p.duracaoMin, 0),
    totalFrete: pacotesResumo.reduce((acc, p) => acc + p.valorFrete, 0)
  };
}

// ===== [ENTREGA FLASH/EXPRESSO — PRAZO DE 2H] (pedido do dono 2026-09-29) =====
// A promessa de flash/expresso (entregar em até 2h) nunca foi de fato
// aplicada em código — só existia um campo informativo (temFlash) pra
// mostrar a tag "⚡ Flash" no marketplace, sem nenhuma trava real. Regra
// nova: enquanto o entregador tiver QUALQUER pacote flash/expresso ainda
// não entregue (não checa se o prazo já estourou — se já estourou, ele
// precisa resolver antes de piorar pegando mais trabalho), ele não pode
// aceitar rota nova. O prazo em si (aceitoEm + 2h) é calculado no cliente
// a partir de rota.aceitoEm, que já é gravado de verdade por este mesmo
// endpoint — não precisa de campo novo no banco.
const FLASH_PRAZO_MS = 2 * 60 * 60 * 1000;

function pacoteEhFlashServer(pacote) {
  const servico = String(pacote?.servico || '').toLowerCase();
  return servico.includes('flash') || servico.includes('expresso');
}

// Limite de trabalho por entregador (pedido do dono 2026-12-26): até 30 pedidos
// pendentes OU 8 h estimadas, o que chegar primeiro. O tempo é o trajeto que
// falta mais 5 min por parada (endereços iguais contam uma vez). Só entra o que
// ainda não foi entregue. Os mesmos números estão no app (FX_CARGA).
let CARGA_MAX_PEDIDOS = 30;
const CARGA_MAX_MIN = 8 * 60;
const CARGA_MIN_PARADA = 5;
const CARGA_MIN_TRAJETO_PADRAO = 10; // por pedido, quando a rota não tem duração gravada

function pacotePendenteServer(pacote) {
  const s = String(pacote?.status || '').trim().toUpperCase();
  return !['ENTREGUE', 'CONCLUIDO', 'CONCLUIDA', 'FINALIZADO', 'FINALIZADA', 'CANCELADO', 'CANCELADA'].includes(s);
}

function minutosDaRotaServer(rota, totalPedidos, pendentes) {
  if (!pendentes.length) return 0;
  const duracao = Number(rota?.duracaoTotal || 0);
  const trajeto = duracao > 0 ? duracao * (pendentes.length / Math.max(1, totalPedidos)) : CARGA_MIN_TRAJETO_PADRAO * pendentes.length;
  const enderecos = new Set(pendentes.map((p, i) => String(p?.destinoEndereco || p?.destino || '').trim().toLowerCase() || `sem-${i}`));
  return trajeto + enderecos.size * CARGA_MIN_PARADA;
}

function excedeCargaServer(atual, nova) {
  // Sem nada pendente, uma rota grande sozinha continua liberada (senão ninguém poderia aceitar).
  if (!atual.pedidos) return '';
  if (atual.pedidos + nova.pedidos > CARGA_MAX_PEDIDOS) return 'pedidos';
  if (Math.round(atual.minutos + nova.minutos) > CARGA_MAX_MIN) return 'tempo';
  return '';
}

// Lê as rotas em andamento do entregador uma vez só: entrega Flash pendente e carga de trabalho.
async function cargaDoEntregadorServer(uidEntregador) {
  const carga = { flash: null, pedidos: 0, minutos: 0 };
  const rotasSnap = await db.ref(`usuarios/${uidEntregador}/rotas`).once('value');
  const rotasNo = rotasSnap.val() || {};
  const rotasEmRota = Object.entries(rotasNo)
    .filter(([, r]) => normalizarStatusRotaServer(r?.status || r?.pagamentoStatus || 'CRIADA') === 'EM_ROTA');
  const mapas = new Map(); // um mapa de pacotes por loja

  for (const [rotaId, rota] of rotasEmRota) {
    const lojistaUid = rota?.origemLojistaUid || rota?.lojistaId || rota?.lojistaUid;
    const pacoteIds = Array.isArray(rota?.pacoteIds) ? rota.pacoteIds : (Array.isArray(rota?.pacotes) ? rota.pacotes : []);
    if (!lojistaUid || !pacoteIds.length) continue;

    if (!mapas.has(lojistaUid)) {
      const [clientesSnap, pacotesSnap] = await Promise.all([
        db.ref(`usuarios/${lojistaUid}/clientes`).once('value'),
        db.ref(`usuarios/${lojistaUid}/pacotes`).once('value')
      ]);
      const mapa = new Map();
      Object.values(clientesSnap.val() || {}).forEach((cliente) => {
        const historico = Array.isArray(cliente?.historico) ? cliente.historico : [];
        historico.forEach((h) => { if (h?.id) mapa.set(String(h.id), h); });
      });
      const pacotesNo = pacotesSnap.val() || {};
      Object.keys(pacotesNo).forEach((pid) => mapa.set(String(pid), pacotesNo[pid]));
      mapas.set(lojistaUid, mapa);
    }
    const pendentes = pacoteIds.map((pid) => mapas.get(lojistaUid).get(String(pid))).filter((p) => p && pacotePendenteServer(p));
    carga.pedidos += pendentes.length;
    carga.minutos += minutosDaRotaServer(rota, pacoteIds.length, pendentes);
    if (!carga.flash && pendentes.some(pacoteEhFlashServer)) {
      carga.flash = { rotaId, prazoFlashAte: (inicioColetaMs(rota) || Number(rota?.criadoEm || Date.now())) + FLASH_PRAZO_MS };
    }
  }
  return carga;
}

function normalizarStatusRotaServer(status) {
  const s = String(status || '').trim().toUpperCase().replace(/\s+/g, '_');
  if (!s) return 'BUSCANDO';
  if (s === 'EM_ROTA') return 'EM_ROTA';
  if (['CONCLUIDO', 'CONCLUIDA', 'FINALIZADA', 'FINALIZADO', 'ENTREGUE'].includes(s)) return 'CONCLUIDO';
  if (s === 'CANCELADO' || s === 'CANCELADA') return 'CANCELADO';
  return 'BUSCANDO';
}

// Pedido do dono (2026-10-09): limpeza PROATIVA das rotas "aceitas" cujo
// prazo de 20 min pra coleta já estourou — devolve status:'BUSCANDO' e tira
// o entregador, pra elas aparecerem de novo na LISTAGEM do marketplace (não
// só ficarem aceitáveis nos bastidores, ver o aceite atrasado dentro de
// /aceitar-rota-marketplace, que cobre a aceitação em si mas não corrige o
// que a listagem mostra até alguém escrever algo). Lê marketplacePublico
// (o mesmo espelho que o app já lê pra montar a lista) em vez de usuarios/*
// inteiro — mais barato e já filtrado só pra lojistas.
async function liberarRotasAtrasadasServer() {
  const snap = await db.ref('marketplacePublico').once('value');
  const usuariosNo = snap.val() || {};
  const agora = Date.now();
  const liberadas = [];

  // Espelho montado por uma versão antiga do servidor (sem localização):
  // remonta uma vez, para as rotas já publicadas ganharem os campos novos.
  await Promise.all(Object.keys(usuariosNo)
    .filter((uid) => Number(usuariosNo[uid]?.versao || 0) < MARKETPLACE_ESPELHO_VERSAO)
    .map((uid) => montarMarketplacePublicoDoLojista(uid).catch((err) => logger.error('marketplace_publico_remontar_error', err))));

  for (const lojistaUid of Object.keys(usuariosNo)) {
    const rotasNo = usuariosNo[lojistaUid]?.rotas || {};
    for (const rotaId of Object.keys(rotasNo)) {
      const rotaEspelho = rotasNo[rotaId] || {};
      const entregadorIdEspelho = String(rotaEspelho.entregadorId || rotaEspelho.aceitoPor || '');
      if (!entregadorIdEspelho) continue;
      if (normalizarStatusRotaServer(rotaEspelho.status || rotaEspelho.pagamentoStatus) !== 'EM_ROTA') continue;
      if (rotaEspelho.coletaConfirmada === true) continue;
      const aceitoEmEspelho = inicioColetaMs(rotaEspelho);
      if (!aceitoEmEspelho || (agora - aceitoEmEspelho) < PRAZO_COLETA_MS) continue;

      // Confere e reverte de verdade via transação na origem (nunca confia
      // só no espelho, que pode estar um instante desatualizado).
      let entregadorRevertidoId = '';
      const rotaRef = db.ref(`usuarios/${lojistaUid}/rotas/${rotaId}`);
      const tx = await rotaRef.transaction((atual) => {
        if (!atual) return atual;
        if (normalizarStatusRotaServer(atual?.status || atual?.pagamentoStatus) !== 'EM_ROTA') return;
        if (atual?.coletaConfirmada === true) return;
        const aceitoEmAtual = inicioColetaMs(atual);
        if (!aceitoEmAtual || (agora - aceitoEmAtual) < PRAZO_COLETA_MS) return;
        entregadorRevertidoId = String(atual?.entregadorId || atual?.aceitoPor || '');
        return {
          ...atual,
          status: 'BUSCANDO',
          entregadorId: null,
          aceitoPor: null,
          aceitoEm: null,
          entregadorNome: null,
          entregadorFoto: null,
          entregadorVeiculoModelo: null,
          entregadorVeiculoPlaca: null,
          entregadorVeiculoTipo: null,
          entregadorVeiculoMarca: null,
          entregadorVeiculoCor: null,
          codigoConfirmacaoColeta: null,
          atualizadoEm: agora
        };
      }).catch(() => ({ committed: false }));

      if (!tx.committed || !entregadorRevertidoId) continue;

      liberadas.push({ lojistaUid, rotaId, entregadorId: entregadorRevertidoId });
      await livroRef(lojistaUid, rotaId, 'entregadorId').remove();
      await db.ref(`usuarios/${entregadorRevertidoId}/rotas/${rotaId}`).remove().catch(() => {});
      // Entra na taxa de conclusão do entregador (ver fxTaxaConclusao no app) e nas pausas.
      const faltaPrazo = await registrarFaltaServer(entregadorRevertidoId, lojistaUid, rotaId, 'prazo');
      await db.ref(`rastreioPublico/${rotaId}`).update({ statusRota: 'BUSCANDO' }).catch(() => {});
      await db.ref(`usuarios/${entregadorRevertidoId}/notificacoes`).push({
        tipo: 'rota_liberada_atraso',
        titulo: 'Rota liberada por atraso',
        mensagem: `Prazo da coleta perdido. ${faltaPrazo.texto}`.trim(),
        rotaId: String(rotaId),
        lida: false,
        criadoEm: agora
      }).catch(() => {});

      // Mesmo dual-write de /aceitar-rota-marketplace, na direção contrária:
      // sem isso, a tela de Pedidos do lojista (que confia em
      // pacotes/{id}/status, não no status da rota) continuava mostrando
      // "Em rota" pros pacotes mesmo depois da rota voltar a "Buscando".
      const rotaRevertidaVal = tx.snapshot.val() || {};
      const pacoteIdsRevertidos = Array.isArray(rotaRevertidaVal.pacoteIds) ? rotaRevertidaVal.pacoteIds : (Array.isArray(rotaRevertidaVal.pacotes) ? rotaRevertidaVal.pacotes : []);
      if (pacoteIdsRevertidos.length) {
        const clientesSnap = await db.ref(`usuarios/${lojistaUid}/clientes`).once('value');
        const clientesNo = clientesSnap.val() || {};
        const idsSet = new Set(pacoteIdsRevertidos.map((id) => String(id)));
        const updatesStatus = {};
        Object.keys(clientesNo).forEach((clienteId) => {
          const historico = Array.isArray(clientesNo[clienteId]?.historico) ? clientesNo[clienteId].historico : [];
          historico.forEach((h, idx) => {
            const idAtual = String(h?.id || `envio-${clienteId}-${idx}`);
            if (!idsSet.has(idAtual)) return;
            updatesStatus[`usuarios/${lojistaUid}/clientes/${clienteId}/historico/${idx}/status`] = 'BUSCANDO';
            updatesStatus[`usuarios/${lojistaUid}/clientes/${clienteId}/historico/${idx}/atualizadoEm`] = agora;
          });
        });
        pacoteIdsRevertidos.forEach((pid) => {
          updatesStatus[`usuarios/${lojistaUid}/pacotes/${pid}/status`] = 'BUSCANDO';
          updatesStatus[`usuarios/${lojistaUid}/pacotes/${pid}/statusRaw`] = 'BUSCANDO';
          updatesStatus[`usuarios/${lojistaUid}/pacotes/${pid}/atualizadoEm`] = agora;
        });
        if (Object.keys(updatesStatus).length) {
          await db.ref().update(updatesStatus).catch(() => {});
        }
      }
    }
  }

  return liberadas;
}

function gerarCodigoConfirmacaoEntregaServer() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

// Protocolo de pagamento (pedido do dono 2026-09-30): toda transação em
// financeiro/transacoes ganha um identificador curto e legível pra facilitar
// achar o comprovante depois — as que envolvem Pix de verdade (cobrança,
// quitação de dívida) também guardam o paymentId real da Mercado Pago, que é
// a chave que realmente resolve o comprovante no painel deles.
function gerarProtocoloTransacaoServer() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `TX-${ts}-${rand}`;
}

// ===== [LIVRO-CAIXA DAS ROTAS] (segurança 1, 28/12/2026) =====
// Todo pagamento, estorno e repasse de rota sai daqui, nunca do que o app grava em "rotas" ou "pacotes".
//   rotasPagas/{loja}/{rota}      o que foi pago, quem está com a rota e o desfecho de cada pedido
//   pedidosPagos/{loja}/{pedido}  a rota paga em que o pedido está, até ele ter desfecho
// Os dois ficam sem regra no banco: só o servidor lê e grava.
const TAXA_CANCELAMENTO_ENVIO = 5;
const idValido = (v) => typeof v === 'string' && v.length > 0 && v.length <= 128 && !/[.#$/[\]\u0000-\u001f\u007f]/.test(v);
const livroRef = (lojaUid, rotaId, resto = '') => db.ref(`rotasPagas/${lojaUid}/${rotaId}${resto ? `/${resto}` : ''}`);
async function lerLivro(lojaUid, rotaId) {
  if (!idValido(String(lojaUid || '')) || !idValido(String(rotaId || ''))) return null;
  const livro = (await livroRef(lojaUid, rotaId).once('value')).val();
  return livro?.pago === true ? livro : null;
}
function erroDinheiro(motivo, extra = {}) {
  return Object.assign(new Error(motivo), { motivo, extra });
}

// Mesma tabela de preço do app (calcularComponentesFrete): se mudar lá, muda aqui.
const FRETE_KM_MINIMO = 4;
const FRETE_VEICULO = {
  Standard: { Patinete: -0.8, Bicicleta: -0.6, Moto: 0, Carro: 5, Van: 8 },
  Flash: { Patinete: 0, Bicicleta: 0, Moto: 0, Carro: 8, Van: 12 }
};
function componentesFreteServer(servicoRaw, veiculo, km, r = REGRAS) {
  const servico = servicoRaw === 'Flash' ? 'Flash' : 'Standard';
  const minimo = r[`min${servico}`];
  const base = km <= FRETE_KM_MINIMO ? minimo : reais(km * r[`km${servico}`]);
  const bruto = reais(Math.max(minimo, base + (FRETE_VEICULO[servico][veiculo] || 0)));
  const taxaEntregador = reais(bruto * r.taxaEntregador / 100);
  const comissao = reais(calcularTaxaPlataformaAlvo(bruto, r));
  const subtotal = reais(bruto + comissao);
  return { frete: reais(subtotal + reais(subtotal * 0.0099)), repasse: reais(bruto - taxaEntregador), comissao, taxaEntregador };
}
// O preço gravado no pedido vem do app da loja: aqui ele é conferido antes de receber o pagamento.
function conferirPrecoServer(pacote, precoLivre) {
  const frete = reais(pacote.valorFrete);
  if (!(frete > 0) || frete > 9999) return null;
  const repasse = pacote.repasseEntregador === undefined || pacote.repasseEntregador === null ? null : reais(pacote.repasseEntregador);
  if (precoLivre && (repasse === null || repasse === frete)) return { frete, repasse: frete, comissao: 0, taxaEntregador: 0 };
  const km = Math.max(0, Number(pacote.distanciaKm) || 0);
  // A distância é gravada com duas casas: testa as pontas do arredondamento.
  for (const r of [REGRAS, ...REGRAS_ANTIGAS]) {
    for (const d of [km, km - 0.005, km + 0.005]) {
      const c = componentesFreteServer(pacote.servico, pacote.veiculo, Math.max(0, d), r);
      if (Math.abs(c.frete - frete) <= 0.05 && (repasse === null || Math.abs(c.repasse - repasse) <= 0.05)) return { ...c, frete };
    }
  }
  return null;
}

// A rua nunca é mais curta que a linha reta entre os dois pontos do pedido (com folga para arredondamento).
function distanciaImpossivel(p) {
  const [a, b] = [p.origemGeo, p.destinoGeo].map((g) => normalizeGeo(g && { lat: g.lat, lon: g.lon ?? g.lng }));
  if (!a || !b || (!a.lat && !a.lon) || (!b.lat && !b.lon)) return false;
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  const reta = 12742 * Math.asin(Math.sqrt(h));
  const km = Number(p.distanciaKm) || 0;
  return reta - km > 0.5 && km < reta * 0.8;
}
// Confere os pedidos e monta o que a loja vai pagar. Nada do valor vem do app.
async function prepararRotaServer(lojaUid, body) {
  const rotaId = String(body?.rotaId || '');
  const ids = Array.isArray(body?.envioIds) ? body.envioIds.map(String) : [];
  if (!idValido(rotaId) || !ids.length || ids.some((v) => !idValido(v)) || new Set(ids).size !== ids.length) throw erroDinheiro('invalido');
  const [status, livre, existe] = await Promise.all([`usuarios/${lojaUid}/status`, `lojasPrecoLivre/${lojaUid}`, `usuarios/${lojaUid}/rotas/${rotaId}`]
    .map(async (c) => (await db.ref(c).once('value')).val()));
  if (status === 'suspenso') throw erroDinheiro('suspensa');
  if (existe) throw erroDinheiro('ja_paga');
  // O rastreio é por número de rota: ninguém publica por cima da rota de outra loja.
  if ((await db.ref(`rastreioPublico/${rotaId}/statusRota`).once('value')).exists()) throw erroDinheiro('ja_paga');
  const itens = {};
  const locais = {};
  await carregarRegras(true);
  if (ids.length > CARGA_MAX_PEDIDOS) throw erroDinheiro('limite');
  await Promise.all(ids.map(async (id) => {
    const [pacote, ponteiro] = await Promise.all([db.ref(`usuarios/${lojaUid}/pacotes/${id}`).once('value'), db.ref(`pedidosPagos/${lojaUid}/${id}`).once('value')]);
    const p = pacote.val();
    if (!p) throw erroDinheiro('pedido', { envioId: id });
    // Rota paga que não chegou a ser publicada (o servidor caiu no meio): publica agora.
    if (ponteiro.exists()) await publicarRotaServer(lojaUid, String(ponteiro.val()));
    if (ponteiro.exists() || ['ENTREGUE', 'CONCLUIDO', 'CANCELADO', 'EM_ROTA'].includes(String(p.statusRaw || p.status || '').toUpperCase())) throw erroDinheiro('ja_em_rota', { envioId: id });
    if (CIDADES_ATENDIDAS.length && !CIDADES_ATENDIDAS.includes(normCidade(p.cidadeDestino || p.cidade))) throw erroDinheiro('cidade', { envioId: id });
    // Coleta em outro endereço: vale para a rota inteira, com a localização aproximada para os entregadores.
    locais[id] = p.coletaOutro ? JSON.stringify({ bairro: textoLimpo(p.coletaOutro.bairro, 80), cidade: textoLimpo(p.coletaOutro.cidade, 80), geo: geoAproximada(p.origemGeo) }) : '';
    if (distanciaImpossivel(p)) throw erroDinheiro('distancia', { envioId: id });
    const preco = conferirPrecoServer(p, livre === true);
    if (!preco) throw erroDinheiro('preco', { envioId: id });
    itens[id] = preco;
  }));
  if (new Set(Object.values(locais)).size > 1) throw erroDinheiro('coleta');
  const num = (v, max) => Math.min(max, Math.max(0, Number(v) || 0));
  const coletaEm = Number(body?.coletaEm) || 0;
  return {
    rotaId, ids, itens,
    total: reais(ids.reduce((t, id) => t + itens[id].frete, 0)),
    distanciaTotal: num(body?.distanciaTotal, 5000), duracaoTotal: num(body?.duracaoTotal, 10000),
    coletaEm: coletaEm > Date.now() && coletaEm - Date.now() <= COLETA_MAX_FUTURO_MS ? coletaEm : null,
    coletaLocal: locais[ids[0]] ? JSON.parse(locais[ids[0]]) : null
  };
}
function totaisLivro(livro) {
  const vivos = Object.values(livro.pacotes || {}).filter((p) => p.estado !== 'cancelado');
  const soma = (campo) => reais(vivos.reduce((t, p) => t + (Number(p[campo]) || 0), 0));
  return { totalFrete: soma('frete'), totalRepasseEntregador: soma('repasse'), comissaoPlataforma: soma('comissao'), taxaPlataformaEntregador: soma('taxaEntregador') };
}
async function soltarPedidos(lojaUid, rotaId, ids) {
  await Promise.all(ids.map((id) => db.ref(`pedidosPagos/${lojaUid}/${id}`).transaction((v) => (v === null || v === rotaId ? null : undefined))));
}
// Um pedido só entra em uma rota paga por vez, mesmo com dois pagamentos ao mesmo tempo.
async function reservarPedidos(lojaUid, rotaId, ids) {
  const r = await Promise.all(ids.map((id) => db.ref(`pedidosPagos/${lojaUid}/${id}`).transaction((v) => (v === null || v === rotaId ? rotaId : undefined))));
  if (r.every((x) => x.committed)) return true;
  await soltarPedidos(lojaUid, rotaId, ids.filter((_, i) => r[i].committed));
  return false;
}
function novoLivro(prep, forma, paymentId, pago) {
  return {
    pago, forma, paymentId, total: prep.total, criadoEm: Date.now(), ids: prep.ids,
    pacotes: Object.fromEntries(prep.ids.map((id) => [id, prep.itens[id]])),
    distanciaTotal: prep.distanciaTotal, duracaoTotal: prep.duracaoTotal, coletaEm: prep.coletaEm || null, coletaLocal: prep.coletaLocal || null
  };
}
// Campos da viagem anterior que não podem seguir para a rota nova (mesma lista do app: FX_CAMPOS_DEVOLUCAO).
const TIPOS_LOCAL = ['casa', 'apartamento', 'comercial'];
const CAMPOS_DEVOLUCAO = ['devolucaoStatus', 'motivoDevolucao', 'motivoDevolucaoDetalhe', 'registroAusencia', 'devolucaoSolicitadaEm', 'devolucaoConfirmadaEm', 'codigoConfirmacaoDevolucao', 'devolucaoFretePagoEm', 'devolucaoPixPaymentId', 'devolucaoCreditoEfetuadoEm', 'devolvidoEm', 'corridaIniciadaEm', 'portariaAviso', 'portariaOk', 'recebidoPor'];
// Link de rastreio de cada pedido e limpeza da viagem anterior. Fica aqui, e não no app, porque o Pix pode cair
// com o app da loja fechado: sem isto o cliente ficaria sem link.
async function prepararPedidosDaRota(lojaUid, rotaId, livro, agora) {
  const [perfil, tokensR] = await Promise.all([
    Promise.all(['loja', 'nome'].map(async (c) => (await db.ref(`usuarios/${lojaUid}/${c}`).once('value')).val())),
    // Duas confirmações ao mesmo tempo usam os mesmos links.
    livroRef(lojaUid, rotaId, 'tokens').transaction((v) => v || Object.fromEntries(livro.ids.map((id) => [id, crypto.randomUUID().replace(/-/g, '')])))
  ]);
  const tokens = tokensR.snapshot.val() || {};
  const lojaNome = String(perfil[0] || perfil[1] || 'Loja');
  const updates = {};
  const pacotes = {};
  let tipoFluxo = 'entrega';
  await Promise.all(livro.ids.map(async (id, idx) => {
    const base = `usuarios/${lojaUid}/pacotes/${id}`;
    const cod = codigosPath(lojaUid, id);
    const [p, guardados] = (await Promise.all([db.ref(base).once('value'), db.ref(cod).once('value')])).map((x) => x.val() || {});
    const reversa = p.tipoFluxo === 'coleta_reversa';
    if (reversa) tipoFluxo = 'coleta_reversa';
    Object.assign(updates, { [`${base}/status`]: 'BUSCANDO', [`${base}/statusRaw`]: 'BUSCANDO', [`${base}/rotaId`]: rotaId, [`${base}/atualizadoEm`]: agora });
    const codigos = {
      codigoConfirmacaoEntrega: String(guardados.codigoConfirmacaoEntrega || p.codigoConfirmacaoEntrega || gerarCodigoConfirmacaoEntregaServer()),
      codigoConfirmacaoRetirada: reversa ? String(guardados.codigoConfirmacaoRetirada || p.codigoConfirmacaoRetirada || gerarCodigoConfirmacaoEntregaServer()) : null
    };
    updates[cod] = { ...codigos, tokenRastreio: tokens[id] };

    [...CAMPOS_DEVOLUCAO, ...CAMPOS_CODIGO].forEach((k) => { updates[`${base}/${k}`] = null; });
    if (p.devolucaoStatus) {
      updates[`${base}/ultimaDevolucao`] = { status: p.devolucaoStatus, motivo: p.motivoDevolucao || null, rotaId: p.rotaId || null };
      updates[`${base}/naoReconhecidoEm`] = null;
      if (p.cobrancaEntrega && p.cobrancaEntrega.status !== 'pago') ['escolhaCliente', 'valorCongelado'].forEach((k) => { updates[`${base}/cobrancaEntrega/${k}`] = null; });
    }
    if (p.esperaEntrega && p.esperaEntrega.esperaStatus !== 'pago' && p.esperaEntrega.subirStatus !== 'pago') updates[`${base}/esperaEntrega`] = null;

    let enderecoDestino = null;
    if (!reversa && idValido(String(p.clienteId || ''))) {
      const c = (await db.ref(`usuarios/${lojaUid}/clientes/${p.clienteId}`).once('value')).val() || {};
      enderecoDestino = {
        cep: c.cep || p.cepDestino || '', rua: c.rua || '', num: c.num || p.numero || '', bairro: c.bairro || p.bairroDestino || '',
        cidade: c.cidade || p.cidadeDestino || '', uf: c.uf || '', comp: c.comp || p.complemento || ''
      };
    }
    // Pedidos para o mesmo endereço contam como uma parada só. Na coleta reversa o que varia é a origem.
    const endereco = String((reversa ? p.origemCompleta || p.origemEndereco : p.destinoCompleto || p.destinoEndereco) || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const cobranca = p.cobrancaEntrega;
    pacotes[id] = {
      destinoChave: crypto.createHash('sha256').update(`${rotaId}|${endereco || id}`).digest('hex').slice(0, 16), status: 'BUSCANDO', ordem: idx + 1, criadoEm: agora,
      ...(TIPOS_LOCAL.includes(p.tipoLocal) ? { tipoLocal: p.tipoLocal } : {}), ...(p.portaria === true ? { portaria: true } : {}),
      ...(cobranca?.ativa ? { cobrancaAtiva: true, cobrancaValor: Number(cobranca.valor) || 0, cobrancaFormas: Array.isArray(cobranca.formasAceitas) ? cobranca.formasAceitas : [] } : {})
    };
    updates[`rastreioToken/${tokens[id]}`] = {
      rotaId, pacoteId: id, lojistaUid: lojaUid,
      privado: { ...codigos, chatChave: chaveConversa(tokens[id]), destinatario: String(p.destinatario || 'Cliente'), complemento: String(p.complemento || '').slice(0, 80), enderecoDestino, geo: (reversa ? p.origemGeo : p.destinoGeo) || null }
    };
    const whatsapp = normalizarWhatsappServer(p.whatsapp);
    updates[`${base}/whatsappChave`] = whatsapp || null; // é por ele que as regras deixam o cliente ler o próprio pedido
    if (whatsapp) updates[`pedidosPorCliente/${whatsapp}/${tokens[id]}`] = { lojistaNome: lojaNome, criadoEm: agora, lojistaUid: lojaUid, rotaId, pacoteId: id };
  }));
  updates[`rastreioPublico/${rotaId}`] = {
    lojaNome, statusRota: 'BUSCANDO', tipoFluxo, coletaConfirmada: false, entregadorNome: null, entregadorGeo: null,
    distanciaKm: Number(livro.distanciaTotal) || null, duracaoMin: Number(livro.duracaoTotal) || null, totalParadas: livro.ids.length, atualizadoEm: agora, pacotes
  };
  return { tokens, updates };
}
async function publicarRotaServer(lojaUid, rotaId) {
  const livro = await lerLivro(lojaUid, rotaId);
  const rotaRef = db.ref(`usuarios/${lojaUid}/rotas/${rotaId}`);
  if (!livro || livro.publicadaEm || (await rotaRef.once('value')).exists()) return;
  const agora = Date.now();
  const saldo = livro.forma === 'saldo';
  const pedidos = await prepararPedidosDaRota(lojaUid, rotaId, livro, agora);
  const updates = {
    ...pedidos.updates,
    [`usuarios/${lojaUid}/rotas/${rotaId}`]: {
      id: rotaId, pacoteIds: livro.ids, quantidade: livro.ids.length, ...totaisLivro(livro),
      distanciaTotal: livro.distanciaTotal || 0, duracaoTotal: livro.duracaoTotal || 0,
      pagamento: 'APROVADO', status: 'BUSCANDO', criadoEm: livro.criadoEm, coletaEm: livro.coletaEm || null, coletaLocal: livro.coletaLocal || null, atualizadoEm: agora,
      pagamentoProvider: saldo ? 'saldo-interno' : 'mercadopago', pagamentoId: livro.paymentId, pagamentoStatus: 'approved',
      creditoCarteiraAplicado: saldo ? livro.total : 0, valorPixPago: saldo ? 0 : livro.total,
      tokensRastreio: pedidos.tokens
    }
  };
  await db.ref().update(updates);
  await livroRef(lojaUid, rotaId, 'publicadaEm').set(agora);
}
async function pagarRotaSaldoServer(lojaUid, body) {
  const prep = await prepararRotaServer(lojaUid, body);
  if (!(await reservarPedidos(lojaUid, prep.rotaId, prep.ids))) throw erroDinheiro('ja_em_rota');
  // "pago" só vira true depois do débito: até lá o livro não vale para aceite nem para estorno.
  const trava = await livroRef(lojaUid, prep.rotaId).transaction((v) => (v ? undefined : novoLivro(prep, 'saldo', `saldo_${Date.now()}`, false)));
  if (!trava.committed) throw erroDinheiro('ja_paga');
  const saiu = await debitarSaldoLivreServer(lojaUid, prep.total, true);
  if (saiu < prep.total) {
    await livroRef(lojaUid, prep.rotaId).remove();
    await soltarPedidos(lojaUid, prep.rotaId, prep.ids);
    const saldo = Number((await db.ref(`usuarios/${lojaUid}/financeiro/saldo`).once('value')).val() || 0);
    throw erroDinheiro('saldo', { livre: Math.max(0, reais(saldo - await saquesPendentesServer(lojaUid))), valor: prep.total });
  }
  await livroRef(lojaUid, prep.rotaId, 'pago').set(true);
  await extratoServer(lojaUid, { tipo: 'DEBITO', valor: prep.total, descricao: `Pagamento da rota ${prep.rotaId} com saldo` });
  await publicarRotaServer(lojaUid, prep.rotaId);
  return { ok: true, total: prep.total };
}
// Pix aprovado: publica a rota uma vez só. Se um pedido já saiu por outro pagamento, o valor vira saldo da loja.
async function publicarRotaPixServer(paymentId, registro) {
  const lojaUid = String(registro.tenantId);
  const rotaId = String(registro.rotaId);
  const virarSaldo = async () => {
    const trava = await db.ref(`mp_payments/${paymentId}/viraSaldoEm`).transaction((v) => (v ? undefined : Date.now()));
    if (trava.committed) {
      await ajustarSaldoUsuarioServer(lojaUid, reais(registro.total));
      await extratoServer(lojaUid, { tipo: 'CREDITO', metodo: 'pix', valor: reais(registro.total), descricao: `Pix da rota ${rotaId} devolvido ao saldo`, paymentIdMp: String(paymentId) });
    }
    return { publicada: false, viraSaldo: true };
  };
  if (registro.viraSaldoEm) return { publicada: false, viraSaldo: true };
  let livro = await lerLivro(lojaUid, rotaId);
  if (livro && livro.paymentId !== String(paymentId)) return virarSaldo();
  if (!livro) {
    let prep = registro.prep;
    if (!prep) {
      try { prep = await prepararRotaServer(lojaUid, registro); } catch (err) { if (err.motivo) return virarSaldo(); throw err; }
    }
    const vivos = await Promise.all(prep.ids.map(async (id) => (await db.ref(`usuarios/${lojaUid}/pacotes/${id}/valorFrete`).once('value')).exists()));
    if (vivos.includes(false) || !(await reservarPedidos(lojaUid, rotaId, prep.ids))) return virarSaldo();
    const trava = await livroRef(lojaUid, rotaId).transaction((v) => (v ? undefined : { ...novoLivro(prep, 'pix', String(paymentId), true), ...(registro.simulado ? { simulado: true } : {}) }));
    if (!trava.committed) {
      livro = (await livroRef(lojaUid, rotaId).once('value')).val();
      if (livro?.paymentId !== String(paymentId)) return virarSaldo();
    }
  }
  await publicarRotaServer(lojaUid, rotaId);
  return { publicada: true };
}

// Registra o desfecho uma vez só. Devolve true para quem registrou.
async function fecharPedidoLivro(lojaUid, rotaId, envioId, estado) {
  const r = await livroRef(lojaUid, rotaId, `pacotes/${envioId}`).transaction((p) => {
    if (p === null) return null;
    return p.estado ? undefined : { ...p, estado, estadoEm: Date.now() };
  });
  if (!r.committed || !r.snapshot.exists()) return false;
  await soltarPedidos(lojaUid, rotaId, [envioId]);
  return true;
}
async function estornarPedidoServer(lojaUid, rotaId, envioId, taxa) {
  const livro = await lerLivro(lojaUid, rotaId);
  const item = livro?.pacotes?.[envioId];
  if (!item || !(await fecharPedidoLivro(lojaUid, rotaId, envioId, 'cancelado'))) return null;
  await ajustarSaldoUsuarioServer(lojaUid, reais(item.frete - taxa));
  await extratoServer(lojaUid, { tipo: 'CREDITO', valor: item.frete, descricao: `Estorno do pedido #${envioId} cancelado (rota #${rotaId})` });
  if (taxa > 0) await extratoServer(lojaUid, { tipo: 'DEBITO', valor: taxa, descricao: `Taxa de cancelamento: pedido #${envioId} (rota #${rotaId})` });
  return { estorno: item.frete, taxa };
}
async function cancelarPedidoServer(lojaUid, envioId, motivo = '', semTaxa = false) {
  const rotaId = String((await db.ref(`pedidosPagos/${lojaUid}/${envioId}`).once('value')).val() || '');
  if (!rotaId) return { estorno: 0, taxa: 0 };
  const { dados: pacote } = await resolverEnvioLojista(lojaUid, envioId);
  // O pacote está com o entregador e a ida já foi feita: a devolução termina primeiro.
  if (['DEVOLUCAO_SOLICITADA', 'DEVOLUCAO_CONFIRMADA', 'DEVOLUCAO_PIX_PAGO'].includes(String(pacote?.devolucaoStatus || ''))) throw erroDinheiro('devolucao');
  const r = await estornarPedidoServer(lojaUid, rotaId, envioId, !semTaxa && Number(pacote?.corridaIniciadaEm) > 0 ? TAXA_CANCELAMENTO_ENVIO : 0);
  if (!r) return { estorno: 0, taxa: 0 };

  const livro = await lerLivro(lojaUid, rotaId);
  const agora = Date.now();
  const restantes = livro.ids.filter((id) => livro.pacotes[id]?.estado !== 'cancelado');
  const entregadorId = String(livro.entregadorId || '');
  const updates = {
    [`usuarios/${lojaUid}/pacotes/${envioId}`]: null,
    [codigosPath(lojaUid, envioId)]: null,
    // O pedido some: isto é o que a rota cancelada e o console mostram depois.
    [`usuarios/${lojaUid}/cancelamentos/${envioId}`]: {
      motivo: motivo || 'Outro motivo', destinatario: textoLimpo(pacote?.destinatario, 120), bairro: textoLimpo(pacote?.bairroDestino || pacote?.cidadeDestino, 80),
      rotaId, entregadorId, valorFrete: r.estorno, estorno: r.estorno, taxa: r.taxa, em: agora
    }
  };
  // O cliente vê "cancelado" no link, em vez de esperar um entregador que não vem.
  if ((await db.ref(`rastreioPublico/${rotaId}/pacotes/${envioId}`).once('value')).exists()) {
    Object.assign(updates, { [`rastreioPublico/${rotaId}/pacotes/${envioId}/status`]: 'DEVOLVIDO', [`rastreioPublico/${rotaId}/pacotes/${envioId}/canceladoEm`]: agora, [`rastreioPublico/${rotaId}/pacotes/${envioId}/aCaminhoEm`]: null });
    if (!restantes.length) updates[`rastreioPublico/${rotaId}/statusRota`] = 'CANCELADA';
    if (idValido(String(pacote?.tokenRastreio || ''))) updates[linkVeiculo(pacote.tokenRastreio)] = null;
  }
  const rotaLoja = `usuarios/${lojaUid}/rotas/${rotaId}`;
  if ((await db.ref(rotaLoja).once('value')).exists()) {
    const campos = { ...totaisLivro(livro), pacoteIds: restantes, quantidade: restantes.length, atualizadoEm: agora, ...(restantes.length ? {} : { status: 'CANCELADA', pagamentoStatus: 'CANCELADA' }) };
    const copias = [rotaLoja];
    if (entregadorId && (await db.ref(`usuarios/${entregadorId}/rotas/${rotaId}`).once('value')).exists()) copias.push(`usuarios/${entregadorId}/rotas/${rotaId}`);
    copias.forEach((base) => Object.keys(campos).forEach((k) => { updates[`${base}/${k}`] = campos[k]; }));
  }
  await db.ref().update(updates);
  if (entregadorId) {
    await avisarServer(entregadorId, { tipo: 'envio_removido', titulo: 'Pacote removido da rota', mensagem: `Pedido de ${textoLimpo(pacote?.destinatario || 'Cliente', 60)}, rota #${rotaId}. Motivo: ${motivo || 'Outro motivo'}.`, rotaId });
    // Era o último pedido em aberto e os outros já foram entregues: a rota fecha e o entregador recebe.
    if (restantes.length) await finalizarRotaServer(lojaUid, rotaId);
  }
  return r;
}
async function creditarRotaServer(lojaUid, rotaId, entregadorId) {
  const livro = await lerLivro(lojaUid, rotaId);
  const saldoAgora = async () => Number((await db.ref(`usuarios/${entregadorId}/financeiro/saldo`).once('value')).val() || 0);
  if (!livro || String(livro.entregadorId || '') !== entregadorId) return { creditado: false, motivo: 'sem_pagamento', saldoAtualizado: await saldoAgora(), valorCreditado: 0 };
  if (livro.creditadoEm) return { creditado: false, jaCreditado: true, saldoAtualizado: await saldoAgora() };
  // Devolução conta como viagem feita (regra do dono, 23/12). Só paga com a rota inteira resolvida.
  let valor = 0;
  for (const id of livro.ids) {
    const p = livro.pacotes[id] || {};
    if (!p.estado && (await resolverEnvioLojista(lojaUid, id)).dados) return { creditado: false, saldoAtualizado: await saldoAgora(), valorCreditado: 0 };
    if (['entregue', 'devolvido'].includes(p.estado)) valor = reais(valor + Number(p.repasse));
  }
  if (valor <= 0) return { creditado: false, saldoAtualizado: await saldoAgora(), valorCreditado: 0 };
  const trava = await livroRef(lojaUid, rotaId, 'creditadoEm').transaction((v) => (v ? undefined : Date.now()));
  if (!trava.committed) return { creditado: false, jaCreditado: true, saldoAtualizado: await saldoAgora() };

  await entregasServer(entregadorId, livro.ids.filter((id) => ['entregue', 'devolvido'].includes(livro.pacotes[id]?.estado)).length, rotaId).catch(() => {});

  // Primeiro abate a dívida em dinheiro; só o que sobra vira saldo livre.
  const divida = Number((await db.ref(`usuarios/${entregadorId}/financeiro/divida`).once('value')).val() || 0);
  const abatimentoDivida = reais(Math.min(valor, Math.max(0, divida)));
  if (abatimentoDivida > 0) await abaterDividaServer(entregadorId, abatimentoDivida);
  const livre = reais(valor - abatimentoDivida);
  if (livre > 0) await ajustarSaldoUsuarioServer(entregadorId, livre);

  const agora = Date.now();
  const updates = { [`usuarios/${entregadorId}/financeiro/atualizadoEm`]: agora };
  for (const base of [`usuarios/${entregadorId}/rotas/${rotaId}`, `usuarios/${lojaUid}/rotas/${rotaId}`]) {
    if (!(await db.ref(base).once('value')).exists()) continue;
    Object.assign(updates, { [`${base}/creditoEntregadorValor`]: valor, [`${base}/creditoEntregadorEfetuadoEm`]: agora, [`${base}/atualizadoEm`]: agora });
    if (base.startsWith(`usuarios/${entregadorId}/`)) updates[`${base}/creditoEntregadorAbatimentoDivida`] = abatimentoDivida;
  }
  await db.ref().update(updates);
  await extratoServer(entregadorId, { tipo: 'CREDITO', valor, descricao: `Rota ${rotaId} finalizada`, criadoEm: agora });
  // O desconto da dívida também entra no extrato, senão a soma não bate com o saldo.
  if (abatimentoDivida > 0) await extratoServer(entregadorId, { tipo: 'DEBITO', valor: abatimentoDivida, descricao: `Desconto do dinheiro recebido em entregas (rota ${rotaId})`, criadoEm: agora + 1 });
  return { creditado: true, saldoAtualizado: await saldoAgora(), valorCreditado: valor, abatimentoDivida };
}
// Taxa paga por Pix fica guardada no livro até a entrega ser confirmada com o código.
async function guardarTaxasServer(lojaUid, rotaId, envioId, taxas) {
  await livroRef(lojaUid, rotaId, `pacotes/${envioId}`).transaction((p) => (p === null ? null
    : { ...p, taxaEspera: reais((Number(p.taxaEspera) || 0) + taxas.espera), taxaPorta: reais((Number(p.taxaPorta) || 0) + taxas.porta) }));
}
async function liberarTaxasServer(lojaUid, rotaId, envioId, entregadorId) {
  for (const [campo, flag, texto] of [['taxaPorta', 'subidaCreditoLiberadoEm', 'Taxa de entrega na porta liberada'], ['taxaEspera', 'esperaCreditoLiberadoEm', 'Taxa de espera liberada']]) {
    let valor = 0;
    const r = await livroRef(lojaUid, rotaId, `pacotes/${envioId}/${campo}`).transaction((v) => { valor = reais(v); return v === null ? null : 0; });
    if (!r.committed || valor <= 0) continue;
    await ajustarSaldoUsuarioServer(entregadorId, valor);
    await extratoServer(entregadorId, { tipo: 'CREDITO', metodo: 'pix', valor, descricao: `${texto} (pedido #${envioId})`, remetente: 'Cliente (Pix)', destinatario: 'Você (entregador)' });
    await syncEnvioFields(lojaUid, envioId, { [`esperaEntrega/${flag}`]: Date.now() });
  }
}
// Frete de volta pago: credita o entregador e libera o código, uma vez só.
async function pagarVoltaServer(lojaUid, rotaId, envioId, valor, creditar, paymentId = '') {
  const livro = await lerLivro(lojaUid, rotaId);
  if (!livro?.entregadorId || !livro.pacotes?.[envioId]) return null;
  const codigo = String(crypto.randomInt(1000, 10000));
  const r = await livroRef(lojaUid, rotaId, `pacotes/${envioId}/volta`).transaction((v) => (v ? undefined : { codigo, em: Date.now(), valor, paymentId }));
  // O aviso do Mercado Pago e a tela podem chegar juntos: o mesmo Pix não conta como pago em dobro.
  if (!r.committed) return { codigo: String(r.snapshot.val()?.codigo || ''), novo: Boolean(paymentId) && r.snapshot.val()?.paymentId === paymentId };
  if (creditar) {
    await ajustarSaldoUsuarioServer(livro.entregadorId, valor);
    await extratoServer(livro.entregadorId, { tipo: 'CREDITO', valor, descricao: `Frete de volta da devolução (pedido #${envioId})` });
  }
  await syncEnvioFields(lojaUid, envioId, { devolucaoStatus: 'DEVOLUCAO_PIX_PAGO', codigoConfirmacaoDevolucao: codigo, devolucaoFretePagoEm: Date.now() });
  return { codigo, novo: true };
}

// ===== [SAQUES E CRÉDITO MANUAL] =====
async function solicitarSaqueServer(uid, valorBruto) {
  const valor = reais(valorBruto);
  if (!(valor > 0) || valor > 100000) throw erroDinheiro('valor');
  const u = (await db.ref(`usuarios/${uid}`).once('value')).val() || {};
  if (u.status === 'suspenso') throw erroDinheiro('suspensa');
  const fin = u.financeiro || {};
  const pix = fin.pix || {};
  if (!pix.tipo || !pix.chave || !pix.titular || !pix.instituicao || !pix.cidade) throw erroDinheiro('pix');
  if (Number(fin.divida) > 0) throw erroDinheiro('divida', { divida: reais(fin.divida) });
  if (Object.values(u.rotas || {}).some((r) => Number(r?.valorCobrancaDinheiro) > 0 && normalizarStatusRotaServer(r.status || r.pagamentoStatus) === 'EM_ROTA')) throw erroDinheiro('rota_dinheiro');
  const txt = (v) => String(v || '').slice(0, 140);
  const id = db.ref(`usuarios/${uid}/saques`).push().key;
  const saldo = Number(fin.saldo) || 0;
  let livre = 0;
  // Dentro da transação: dois pedidos ao mesmo tempo não passam do saldo.
  const r = await db.ref(`usuarios/${uid}/saques`).transaction((no) => {
    const presos = Object.values(no || {}).reduce((t, s) => t + ((s?.status || 'solicitado') === 'solicitado' ? Number(s?.valor) || 0 : 0), 0);
    livre = Math.max(0, reais(saldo - presos));
    if (no !== null && valor > livre) return undefined;
    if (no === null && valor > saldo) return null;
    return { ...(no || {}), [id]: { id, valor, pixTipo: txt(pix.tipo), pixChave: txt(pix.chave), pixTitular: txt(pix.titular), pixInstituicao: txt(pix.instituicao), pixCidade: txt(pix.cidade), status: 'solicitado', solicitadoEm: Date.now() } };
  });
  if (!r.committed || !r.snapshot.val()?.[id]) throw erroDinheiro('saldo', { livre });
  return { ok: true, id };
}
function horaDoIdPix(id) {
  const m = /^E\d{8}(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})[A-Za-z0-9]{11}$/.exec(id || '');
  if (!m) return 0;
  const [a, mes, d, h, min] = m.slice(1).map(Number);
  const ts = Date.UTC(a, mes - 1, d, h, min);
  const c = new Date(ts);
  return c.getUTCMonth() === mes - 1 && c.getUTCDate() === d && h < 24 && min < 60 ? ts : 0;
}
function pixMascaraServer(tipo, chave) {
  const c = String(chave || '');
  const n = c.replace(/\D/g, '');
  return tipo === 'cpf' && n.length === 11 ? `***.${n.slice(3, 6)}.${n.slice(6, 9)}-**` : c;
}
// Registra o Pix que o administrador já fez no banco: debita a carteira e trava o comprovante.
async function pagarSaqueServer(requester, body) {
  const [uid, saqueId, e2e] = [body.uid, body.saqueId, body.e2e].map((v) => String(v || ''));
  if (!idValido(uid) || !idValido(saqueId)) throw erroDinheiro('invalido');
  const pagoEm = horaDoIdPix(e2e);
  if (!pagoEm || pagoEm > Date.now() + 10 * 60000) throw erroDinheiro('e2e');
  const anexo = body.anexo || {};
  if (!String(anexo.url || '').startsWith('https://firebasestorage.googleapis.com/') || !String(anexo.url).includes('comprovantesSaque') || !/^[0-9a-f]{64}$/.test(String(anexo.sha256 || ''))) throw erroDinheiro('anexo');
  const [u, controle, empresa] = await Promise.all([`usuarios/${uid}`, 'saquesControle', 'saquesEmpresa'].map(async (c) => (await db.ref(c).once('value')).val()));
  const s = u?.saques?.[saqueId];
  if (!s || controle?.[uid]?.[saqueId]) throw erroDinheiro('mudou');
  if (!empresa?.nome || !empresa?.documento || !empresa?.banco) throw erroDinheiro('empresa');
  const jaPago = (s.status || 'solicitado') === 'pago';
  const valor = reais(s.valor);
  if (reais(body.valor) !== valor || String(body.pixChave || '') !== String(s.pixChave || '')) throw erroDinheiro('dados');
  if (s.solicitadoEm && pagoEm < s.solicitadoEm - 10 * 60000) throw erroDinheiro('e2e');
  if (Object.values(controle || {}).some((l) => Object.values(l || {}).some((c) => c?.e2e === e2e))) throw erroDinheiro('repetido');
  // Pedido feito com o Pix incompleto: completa com o cadastro, só se a chave ainda for a mesma.
  const igual = (c) => String(c || '').toLowerCase().replace(/[^0-9a-z@]/g, '');
  const cad = s.pixChave && igual(u.financeiro?.pix?.chave) === igual(s.pixChave) ? u.financeiro.pix : {};
  const nome = String((/^entrega/i.test(u.tipo || '') ? u.nome : u.loja || u.nome) || 'Usuário');
  const base = {
    e2e, valor, pagoEm, nome, titular: s.pixTitular || cad.titular || '', banco: s.pixInstituicao || cad.instituicao || '', cidade: s.pixCidade || cad.cidade || '',
    pixTipo: s.pixTipo || '', pixChave: s.pixChave || '', solicitadoEm: Number(s.solicitadoEm) || 0,
    protocolo: (jaPago && s.protocolo) || (Number(s.solicitadoEm) > 0
      ? `TX-${Number(s.solicitadoEm).toString(36).toUpperCase()}-${saqueId.replace(/[^0-9a-z]/gi, '').slice(-4).toUpperCase().padStart(4, '0')}` : gerarProtocoloTransacaoServer())
  };
  if (!jaPago && (!base.titular || !base.banco || !base.cidade)) throw erroDinheiro('incompleto');
  base.titular = base.titular || nome;
  const agora = Date.now();
  const registro = {
    ...base, registradoEm: agora, registradoUid: requester.uid, registradoPor: String((await db.ref(`usuarios/${requester.uid}/nome`).once('value')).val() || 'Administrador'),
    empresa, anexo: { url: String(anexo.url), nome: String(anexo.nome || '').slice(0, 200), sha256: String(anexo.sha256) }
  };
  const ctlRef = db.ref(`saquesControle/${uid}/${saqueId}`);
  if (!(await ctlRef.transaction((v) => (v ? undefined : registro))).committed) throw erroDinheiro('mudou');
  if (!jaPago) {
    let saiu = false;
    await db.ref(`usuarios/${uid}/financeiro/saldo`).transaction((v) => {
      saiu = false;
      if (v === null) return null;
      if (Number(v) < valor) return undefined;
      saiu = true;
      return reais(Number(v) - valor);
    });
    if (!saiu) { await ctlRef.remove(); throw erroDinheiro('saldo'); }
  }
  const conta = `usuarios/${uid}`;
  const doc = String(empresa.documento);
  const updates = {
    [`saquesRecibos/${uid}/${saqueId}`]: { ...base, empresa: { ...empresa, documento: doc.length === 14 && !doc.includes('*') ? pixMascaraServer('cpf', doc) : doc } },
    [`${conta}/saques/${saqueId}/protocolo`]: base.protocolo,
    [`${conta}/saques/${saqueId}/idPix`]: e2e
  };
  if (!jaPago) Object.assign(updates, { [`${conta}/saques/${saqueId}/status`]: 'pago', [`${conta}/saques/${saqueId}/pagoEm`]: pagoEm });
  await db.ref().update(updates);
  if (!jaPago) {
    await extratoServer(uid, {
      protocolo: base.protocolo, tipo: 'DEBITO', metodo: 'pix', valor, descricao: `Saque pago via Pix (${base.pixTipo.toUpperCase()}: ${base.pixChave || '--'})`,
      remetente: 'Flech (saque)', destinatario: base.titular, pixChave: base.pixChave || '--', pixTipo: base.pixTipo.toUpperCase(), idPix: e2e, criadoEm: agora
    });
  }
  return { ok: true, protocolo: base.protocolo, controle: registro };
}
async function adicionarCreditoServer(requester, body) {
  const uid = String(body.uid || '');
  const chave = String(body.chave || '');
  const valor = reais(body.valor);
  if (!idValido(uid) || !/^[\w-]{8,64}$/.test(chave)) throw erroDinheiro('invalido');
  if (!(valor > 0) || valor > 10000) throw erroDinheiro('valor');
  if (!(await db.ref(`usuarios/${uid}/tipo`).once('value')).exists()) throw erroDinheiro('invalido');
  const descricao = textoLimpo(body.descricao, 120) || 'Crédito adicionado pela Flech';
  // A chave vem da tela: o mesmo pedido enviado duas vezes credita uma só.
  const trava = await db.ref(`creditosAdmin/${chave}`).transaction((v) => (v ? undefined : { uid, valor, descricao, adminUid: requester.uid, em: Date.now() }));
  if (trava.committed) {
    await ajustarSaldoUsuarioServer(uid, valor);
    await extratoServer(uid, { tipo: 'CREDITO', valor, descricao, origem: 'admin', adminUid: requester.uid });
  }
  return { ok: true, saldo: Number((await db.ref(`usuarios/${uid}/financeiro/saldo`).once('value')).val() || 0) };
}

// Reembolso pelo chamado: a Flech devolve o frete ao saldo da loja, uma vez por rota e nunca acima do que ela pagou.
async function reembolsarFreteServer(requester, body) {
  const lojaUid = String(body.lojaUid || '');
  const rotaId = String(body.rotaId || '');
  const valor = reais(body.valor);
  if (!idValido(lojaUid) || !idValido(rotaId)) throw erroDinheiro('invalido');
  const livro = await lerLivro(lojaUid, rotaId);
  if (!livro) throw erroDinheiro('sem_pagamento');
  // Pedido cancelado já foi estornado: sai da conta.
  const max = totaisLivro(livro).totalFrete;
  if (!(valor > 0) || valor > max) throw erroDinheiro('valor', { max });
  const registro = { lojaUid, rotaId, valor, chamadoId: idValido(String(body.chamadoId || '')) ? String(body.chamadoId) : null, adminUid: requester.uid, em: Date.now() };
  const trava = await db.ref(`reembolsos/${lojaUid}/${rotaId}`).transaction((v) => (v ? undefined : registro));
  if (!trava.committed) throw erroDinheiro('ja_reembolsada', { valor: Number(trava.snapshot.val()?.valor) || 0 });
  await ajustarSaldoUsuarioServer(lojaUid, valor);
  await extratoServer(lojaUid, { tipo: 'CREDITO', valor, descricao: `Reembolso do frete da rota ${rotaId}`, origem: 'reembolso', adminUid: requester.uid });
  await db.ref(`usuarios/${lojaUid}/notificacoes`).push({ tipo: 'financeiro', titulo: 'Reembolso recebido', mensagem: `R$ ${valor.toFixed(2).replace('.', ',')} da rota ${rotaId} no seu saldo.`, rotaId, lida: false, criadoEm: Date.now() }).catch(() => {});
  return { ok: true, valor };
}

async function canAccessTenant(requester, tenantId) {
  if (!requester) return false;

  if (requester.uid === tenantId) return true;

  if (requester.admin === true || requester.role === 'admin') return true;

  // fallback: check user type in database
  const snap = await db.ref(`usuarios/${requester.uid}/tipo`).once('value');
  return snap.val() === 'admin';
}

exports.routing = onRequest({ region: ROUTING_REGION, timeoutSeconds: 20, maxInstances: 5, secrets: [GOOGLE_MAPS_SERVER_KEY], invoker: 'public' }, async (req, res) => {
  setCors(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(204).send('');
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const path = (req.path || '/').replace(/\/+$/, '') || '/';
  if (path !== '/' && path !== '/estimate-route') {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    if (passouDoLimite(`ip:${ipDe(req)}`, LIMITE_IP_MIN)) return muitasRequisicoes(res);
    const requester = await resolveRequester(req);
    if (REQUIRE_AUTH && !requester) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (requester?.uid && passouDoLimite(requester.uid, LIMITE_CONTA_MIN)) return muitasRequisicoes(res);

    const { tenantId, tenantType, origemEndereco, destinoEndereco, origemGeo, destinoGeo } = req.body || {};

    if (!tenantId || !tenantType || !destinoEndereco) {
      return res.status(400).json({ error: 'Missing required fields', required: ['tenantId', 'tenantType', 'destinoEndereco'] });
    }

    if (tenantType !== 'lojista') {
      return res.status(400).json({ error: 'Unsupported tenantType' });
    }

    if (REQUIRE_AUTH) {
      const allowed = await canAccessTenant(requester, tenantId);
      if (!allowed) {
        return res.status(403).json({ error: 'Forbidden tenant access' });
      }
    }

    const enderecoLojistaSnap = await db.ref(`usuarios/${tenantId}/endereco`).once('value');
    const enderecoLojistaObj = enderecoLojistaSnap.val() || {};
    const origemResolvida = formatAddress(enderecoLojistaObj) || origemEndereco || '';

    if (!origemResolvida) {
      return res.status(400).json({ error: 'Origem não definida para o lojista' });
    }

    const geoOrigemPreferida = normalizeGeo(origemGeo) || normalizeGeo(enderecoLojistaObj.geo);
    const geoDestinoPreferida = normalizeGeo(destinoGeo);
    const mapsKey = GOOGLE_MAPS_SERVER_KEY.value();

    const [originGeo, destinationGeo] = await Promise.all([
      geoOrigemPreferida ? Promise.resolve(geoOrigemPreferida) : geocodeGoogle(origemResolvida, mapsKey),
      geoDestinoPreferida ? Promise.resolve(geoDestinoPreferida) : geocodeGoogle(destinoEndereco, mapsKey)
    ]);

    if (!originGeo || !destinationGeo) {
      return res.status(422).json({ error: 'Não foi possível geocodificar origem/destino' });
    }

    const route = await routeGoogleDistanceMatrix(originGeo, destinationGeo, mapsKey);
    if (!route) {
      return res.status(422).json({ error: 'Não foi possível calcular rota' });
    }

    return res.status(200).json({
      tenantId,
      tenantType,
      origemEndereco: origemResolvida,
      destinoEndereco,
      distanciaKm: route.distanciaKm,
      duracaoMin: route.duracaoMin
    });
  } catch (error) {
    logger.error('routing_error', error);
    return res.status(500).json({ error: 'Internal error', message: error.message });
  }
});

function ambienteDoTokenMp(token) {
  return String(token || '').startsWith('TEST-') ? 'teste' : 'producao';
}

// Cada Pix já nasce com o endereço do aviso: não precisa configurar nada no painel do Mercado Pago.
const AVISO_PIX_URL = 'https://payments-at6nyggd4q-rj.a.run.app/aviso-pix';
async function criarPagamentoPixMp(token, dados) {
  const response = await fetch('https://api.mercadopago.com/v1/payments', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': dados.idempotencyKey
    },
    body: JSON.stringify({
      transaction_amount: Number(dados.valor.toFixed(2)),
      description: dados.descricao,
      payment_method_id: 'pix',
      payer: {
        email: dados.payerEmail,
        first_name: dados.payerFirstName,
        last_name: dados.payerLastName
      },
      date_of_expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      external_reference: dados.externalReference,
      notification_url: AVISO_PIX_URL
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detalhe = data?.message || data?.error || data?.cause?.[0]?.description || `HTTP ${response.status}`;
    throw new Error(`Mercado Pago: ${detalhe}`);
  }
  return data;
}

async function consultarPagamentoPixMp(token, paymentId) {
  const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detalhe = data?.message || data?.error || `HTTP ${response.status}`;
    throw new Error(`Mercado Pago: ${detalhe}`);
  }
  return data;
}

// Cancela no Mercado Pago um Pix ainda não pago, para o código antigo não poder mais ser usado.
async function cancelarPagamentoPixMp(token, paymentId) {
  const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'cancelled' })
  });
  if (!response.ok) throw new Error(`Mercado Pago: cancelamento HTTP ${response.status}`);
}

// ===== [MOEDAS FLECH — QUIZ DO ANÚNCIO] (2026-12-19) =====
// O cliente responde o quiz de um anúncio PubFlech e ganha moedas se acertar tudo.
// A resposta certa fica em bannersQuiz/{id} (só o master lê) e nunca vai para o app; o crédito
// só acontece aqui, porque moedas/{uid} não aceita gravação do cliente (ver database.rules.json).
// Regras: só conta de cliente, uma recompensa por anúncio, 2 tentativas, limite de moedas por
// dia e quantidade de recompensas comprada para o anúncio.
const QUIZ_MAX_TENTATIVAS = 2;
const MOEDAS_LIMITE_DIARIO_PADRAO = 100;
async function responderQuizAnuncio(req, res, requester) {
  const { anuncioId, respostas } = req.body || {};
  if (typeof anuncioId !== 'string' || !/^[\w-]{5,60}$/.test(anuncioId) || !Array.isArray(respostas) || !respostas.length || respostas.length > 3) {
    return res.status(400).json({ error: 'Missing/invalid fields', required: ['anuncioId', 'respostas'] });
  }
  const uid = requester.uid;
  const ler = async (caminho) => (await db.ref(caminho).once('value')).val();
  const [anuncio, quiz, tipo, limiteCfg] = await Promise.all([
    ler(`banners/${anuncioId}`), ler(`bannersQuiz/${anuncioId}`), ler(`usuarios/${uid}/tipo`), ler('moedasConfig/limiteDiario')
  ]);
  if (tipo !== 'cliente') {
    return res.status(403).json({ error: 'Só clientes ganham moedas', motivo: 'so_cliente' });
  }
  const agora = Date.now();
  const noAr = anuncio && anuncio.ativo === true && anuncio.publico === 'pubflex' &&
    (!anuncio.inicio || agora >= Number(anuncio.inicio)) && (!anuncio.fim || agora <= Number(anuncio.fim));
  const gabarito = Object.values(quiz?.gabarito || {}).map(Number);
  const moedas = Math.floor(Number(quiz?.moedas || 0));
  const limite = Math.floor(Number(quiz?.limite || 0));
  if (!noAr || !gabarito.length || !(moedas > 0) || !(limite > 0)) {
    return res.status(409).json({ error: 'Quiz indisponível', motivo: 'indisponivel' });
  }
  if (respostas.length !== gabarito.length) {
    return res.status(400).json({ error: 'Responda todas as perguntas', motivo: 'incompleto' });
  }
  const acertou = gabarito.every((certa, i) => Number.isInteger(respostas[i]) && respostas[i] === certa);
  const limiteDiario = Number(limiteCfg) > 0 ? Number(limiteCfg) : MOEDAS_LIMITE_DIARIO_PADRAO;
  const hoje = new Date(agora).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

  // Reserva a recompensa antes de creditar, para nunca pagar além do comprado.
  const refPagos = db.ref(`bannersQuiz/${anuncioId}/pagos`);
  let reservou = false;
  let ultima = false;
  if (acertou) {
    const reserva = await refPagos.transaction((atual) => (Number(atual || 0) >= limite ? undefined : Number(atual || 0) + 1));
    if (!reserva.committed) {
      await db.ref(`banners/${anuncioId}/quiz/esgotado`).set(true);
      return res.status(409).json({ error: 'As moedas deste anúncio acabaram', motivo: 'esgotado' });
    }
    reservou = true;
    ultima = Number(reserva.snapshot.val()) >= limite;
  }

  // Tentativas, limite do dia, saldo e extrato numa transação só (duas respostas ao mesmo tempo não pagam duas vezes).
  const chaveExtrato = db.ref(`moedas/${uid}/extrato`).push().key;
  let motivo = '';
  let creditou = false;
  try {
    const t = await db.ref(`moedas/${uid}`).transaction((atual) => {
      motivo = '';
      const c = atual || {};
      const q = c.quiz?.[anuncioId] || {};
      const tentativas = Number(q.tentativas || 0);
      const ganhoHoje = c.dia?.data === hoje ? Number(c.dia.total || 0) : 0;
      if (q.ganhou) motivo = 'ja_ganhou';
      else if (tentativas >= QUIZ_MAX_TENTATIVAS) motivo = 'sem_tentativas';
      else if (acertou && ganhoHoje + moedas > limiteDiario) motivo = 'limite_diario';
      if (motivo) return undefined;
      c.quiz = { ...(c.quiz || {}), [anuncioId]: { tentativas: tentativas + 1, ganhou: acertou, em: agora } };
      if (acertou) {
        c.saldo = Number(c.saldo || 0) + moedas;
        c.dia = { data: hoje, total: ganhoHoje + moedas };
        c.extrato = { ...(c.extrato || {}), [chaveExtrato]: { tipo: 'quiz', valor: moedas, titulo: String(anuncio.titulo || anuncio.loja || 'Anúncio').slice(0, 60), anuncioId, em: agora } };
      }
      return c;
    });
    creditou = t.committed && acertou;
    if (!t.committed) {
      return res.status(409).json({ error: 'Quiz já encerrado para você', motivo: motivo || 'indisponivel' });
    }
    if (ultima) await db.ref(`banners/${anuncioId}/quiz/esgotado`).set(true);
    const conta = t.snapshot.val() || {};
    const usadas = Number(conta.quiz?.[anuncioId]?.tentativas || 0);
    return res.status(200).json({ acertou, ganhou: acertou ? moedas : 0, saldo: Number(conta.saldo || 0), tentativasRestantes: acertou ? 0 : Math.max(0, QUIZ_MAX_TENTATIVAS - usadas) });
  } finally {
    if (reservou && !creditou) await refPagos.transaction((atual) => Math.max(0, Number(atual || 0) - 1));
  }
}

// ===== [MOEDAS FLECH — TROCA POR RECOMPENSA] (2026-12-26) =====
// O cliente pede, as moedas saem na hora e o pedido entra em trocas/ para o master concluir ou
// recusar (recusa devolve as moedas). Preço e saldo são conferidos aqui; o app só mostra.
// O número do pedido vem do app e se repete nas novas tentativas, então nunca debita duas vezes.
async function trocarMoedas(req, res, requester) {
  const body = req.body || {};
  const uid = requester.uid;
  const ID = /^[\w-]{5,80}$/;
  const ler = async (caminho) => (await db.ref(caminho).once('value')).val();
  const falha = (codigo, motivo, error) => res.status(codigo).json({ error, motivo });
  const estoque = (id, n) => db.ref(`recompensas/${id}/estoque`).transaction((a) => (a === null ? a : Number(a) + n < 0 ? undefined : Number(a) + n));
  const contar = (id, n) => db.ref(`recompensas/${id}`).transaction((x) => (x === null ? x : { ...x, trocas: Math.max(0, Number(x.trocas || 0) + n) }));
  const agora = Date.now();
  const tipo = await ler(`usuarios/${uid}/tipo`);

  if (body.acao === 'resolver') {
    if (tipo !== 'master' && tipo !== 'loja') return falha(403, 'so_admin', 'Só administradores');
    if (tipo === 'master' && requester.mfa !== true && (await ler(`adminMfa/${uid}/ativo`)) === true) return falha(403, 'precisa_codigo', 'Falta o código');
    if (typeof body.trocaId !== 'string' || !ID.test(body.trocaId) || typeof body.aprovar !== 'boolean') return falha(400, 'invalido', 'Missing/invalid fields');
    const troca = await ler(`trocas/${body.trocaId}`);
    // A loja só mexe nas trocas dela; as dos outros respondem como se não existissem.
    if (!troca || (tipo === 'loja' && troca.lojistaUid !== uid)) return falha(404, 'invalido', 'Troca não encontrada');
    // Para entregar, a loja digita o código que está com o cliente (ela não o recebe na lista).
    if (tipo === 'loja' && body.aprovar) {
      const codigo = String(body.codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^RG/, '');
      if (`RG-${codigo}` !== troca.protocolo) return falha(400, 'codigo', 'Código não confere');
    }
    const novo = body.aprovar ? 'aprovada' : 'recusada';
    const t = await db.ref(`trocas/${body.trocaId}/status`).transaction((a) => (a === null ? a : a === 'pendente' ? novo : undefined));
    // Repetir a mesma recusa refaz a devolução que tenha falhado no meio; o extrato impede devolver duas vezes.
    if (!t.committed && !(novo === 'recusada' && t.snapshot.val() === 'recusada')) return falha(409, 'ja_resolvida', 'Troca já resolvida');
    let devolveu = false;
    await db.ref(`moedas/${troca.uid}`).transaction((c) => {
      devolveu = false;
      if (c === null) return c;
      const ext = { ...(c.extrato || {}) };
      if (ext[body.trocaId]) ext[body.trocaId] = { ...ext[body.trocaId], status: novo };
      if (novo === 'recusada' && !ext[`${body.trocaId}-volta`]) {
        devolveu = true;
        c.saldo = Number(c.saldo || 0) + Number(troca.custo);
        ext[`${body.trocaId}-volta`] = { tipo: 'estorno', valor: Number(troca.custo), titulo: troca.nome, em: agora };
      }
      return { ...c, extrato: ext };
    });
    if (devolveu) { await estoque(troca.recompensaId, 1); await contar(troca.recompensaId, -1); }
    await db.ref(`trocas/${body.trocaId}`).update({ resolvidoEm: agora, resolvidoPor: uid });
    const notif = db.ref(`usuarios/${troca.uid}/notificacoes`).push();
    await notif.set({ id: notif.key, tipo: 'moedas', titulo: body.aprovar ? 'Troca concluída' : 'Troca recusada', mensagem: body.aprovar ? `${troca.nome} foi concluída.` : `${troca.nome} não pôde ser entregue. Suas moedas voltaram.`, lida: false, criadoEm: agora }).catch(() => {});
    return res.status(200).json({ ok: true });
  }

  if (tipo !== 'cliente') return falha(403, 'so_cliente', 'Só clientes trocam moedas');
  if (typeof body.recompensaId !== 'string' || !ID.test(body.recompensaId) || typeof body.pedido !== 'string' || !/^[a-f0-9]{16}$/.test(body.pedido)) {
    return falha(400, 'invalido', 'Missing/invalid fields');
  }
  const trocaId = `${uid}-${body.pedido}`;
  const mascara = (c) => (c ? `${c.slice(0, 3)}***${c.slice(-2)}` : '');
  const responder = async (t) => res.status(200).json({ protocolo: t.protocolo, custo: t.custo, chave: mascara(t.chavePix), loja: t.loja || '', saldo: Number(await ler(`moedas/${uid}/saldo`) || 0) });
  const existente = await ler(`trocas/${trocaId}`);
  if (existente) return responder(existente);

  const item = await ler(`recompensas/${body.recompensaId}`);
  // Se uma tentativa anterior debitou e caiu antes de gravar o pedido, só falta gravar: não reserva
  // estoque de novo nem recusa por preço, estoque ou recompensa pausada depois do débito.
  const jaDebitado = await ler(`moedas/${uid}/extrato/${trocaId}`);
  const custo = jaDebitado ? Math.abs(Number(jaDebitado.valor)) : Number(item?.custo);
  if (!jaDebitado && (!item || item.ativo !== true || !Number.isInteger(custo) || custo < 1)) return falha(409, 'indisponivel', 'Recompensa indisponível');
  if (!jaDebitado && Number(body.custo) !== custo) return falha(409, 'mudou', 'O valor mudou');
  const chavePix = String(body.chavePix || '').trim();
  if (item?.tipo === 'Pix' && (chavePix.length < 8 || chavePix.length > 77 || /[<>\s]/.test(chavePix))) return falha(400, 'chave', 'Chave Pix inválida');

  const nome = String(jaDebitado?.titulo || item?.nome || 'Recompensa').slice(0, 40);
  const protocolo = `RG-${body.pedido.slice(0, 6).toUpperCase()}`;
  // Recompensa oferecida por uma loja: a troca fica ligada a ela, que entrega e dá baixa.
  const lojistaUid = String(jaDebitado ? jaDebitado.lojistaUid || '' : item?.lojistaUid || '');
  const loja = String(jaDebitado ? jaDebitado.loja || '' : item?.loja || '').slice(0, 40);
  const daLoja = lojistaUid ? { lojistaUid, loja } : {};
  let debitou = false;
  if (!jaDebitado) {
    const reserva = await estoque(body.recompensaId, -1);
    if (!reserva.committed) return falha(409, 'esgotado', 'Esgotado');
    let motivo = '';
    let debito;
    try {
      debito = await db.ref(`moedas/${uid}`).transaction((c) => {
        motivo = '';
        if (c === null) return c;
        if (c.extrato?.[trocaId]) motivo = 'ja_feita';
        else if (Number(c.saldo || 0) < custo) motivo = 'saldo';
        if (motivo) return undefined;
        return { ...c, saldo: Number(c.saldo) - custo, extrato: { ...(c.extrato || {}), [trocaId]: { tipo: 'troca', valor: -custo, titulo: nome, status: 'pendente', protocolo, ...daLoja, em: agora } } };
      });
    } catch (err) { await estoque(body.recompensaId, 1); throw err; }
    debitou = debito.committed && debito.snapshot.exists();
    if (!debitou) await estoque(body.recompensaId, 1);
    if (!debitou && motivo !== 'ja_feita') return falha(409, 'saldo', 'Saldo insuficiente');
  }

  const [clienteNome, whatsapp] = await Promise.all([ler(`usuarios/${uid}/nome`), ler(`usuarios/${uid}/whatsapp`)]);
  const troca = { uid, recompensaId: body.recompensaId, nome, tipo: item?.tipo || 'Brinde', custo, status: 'pendente', protocolo, ...daLoja, clienteNome: String(clienteNome || 'Cliente').slice(0, 80), whatsapp: String(whatsapp || ''), em: agora };
  if (item?.tipo === 'Pix') troca.chavePix = chavePix;
  const gravou = await db.ref(`trocas/${trocaId}`).transaction((a) => (a === null ? troca : undefined));
  if (gravou.committed && lojistaUid) await avisarRecompensa(lojistaUid, 'Troca para entregar', `${troca.clienteNome} trocou moedas por ${nome}.`);
  if (debitou) await contar(body.recompensaId, 1).catch(() => {});
  return responder(troca);
}

// ===== [RECOMPENSAS DA LOJA] (2026-12-26) =====
// A loja oferece brinde, cupom ou ingresso; o master aprova; só então o cliente vê. Frete grátis da loja
// é pago por ela: não cobra o frete do cliente e dá baixa com o código. Pix é só da Flech (master). A loja nunca grava em recompensas/ nem lê trocas/ direto: passa por aqui.
const TIPOS_RECOMPENSA_LOJA = ['Brinde', 'Cupom', 'Ingresso', 'Frete'];
const MAX_RECOMPENSAS_LOJA = 20;
async function avisarRecompensa(uid, titulo, mensagem) {
  const n = db.ref(`usuarios/${uid}/notificacoes`).push();
  await n.set({ id: n.key, tipo: 'recompensa', titulo, mensagem, lida: false, criadoEm: Date.now() }).catch(() => {});
}
async function recompensasLoja(req, res, requester) {
  const body = req.body || {};
  const uid = requester.uid;
  const ler = async (caminho) => (await db.ref(caminho).once('value')).val();
  const falha = (codigo, motivo, error) => res.status(codigo).json({ error, motivo });
  const tipo = await ler(`usuarios/${uid}/tipo`);
  const inteiro = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const limpo = (v, max) => String(v || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
  const idOk = typeof body.id === 'string' && /^[\w-]{5,80}$/.test(body.id);

  if (body.acao === 'analisar') {
    if (tipo !== 'master') return falha(403, 'so_admin', 'Só administradores');
    if (requester.mfa !== true && (await ler(`adminMfa/${uid}/ativo`)) === true) return falha(403, 'precisa_codigo', 'Falta o código');
    if (!idOk || typeof body.aprovar !== 'boolean') return falha(400, 'invalido', 'Missing/invalid fields');
    const motivo = limpo(body.motivo, 140);
    if (!body.aprovar && !motivo) return falha(400, 'motivo', 'Escreva o motivo');
    const t = await db.ref(`recompensas/${body.id}`).transaction((x) => {
      if (x === null) return x;
      if (!x.lojistaUid || x.situacao !== 'analise') return undefined;
      return { ...x, situacao: body.aprovar ? 'aprovada' : 'recusada', ativo: body.aprovar, motivo: body.aprovar ? null : motivo, analisadaEm: Date.now(), analisadaPor: uid };
    });
    const x = t.snapshot.val();
    if (!t.committed || !x) return falha(409, 'ja_analisada', 'Recompensa já analisada ou excluída');
    await avisarRecompensa(x.lojistaUid, body.aprovar ? 'Recompensa aprovada' : 'Recompensa recusada', body.aprovar ? `${x.nome} já aparece para os clientes.` : `${x.nome}: ${motivo}`);
    return res.status(200).json({ ok: true });
  }

  if (tipo !== 'loja') return falha(403, 'so_loja', 'Só lojas');
  const minhas = async (no) => (await db.ref(no).orderByChild('lojistaUid').equalTo(uid).once('value')).val() || {};

  if (body.acao === 'listar') {
    const [itens, trocas] = await Promise.all([minhas('recompensas'), minhas('trocas')]);
    const ordem = (l) => l.sort((a, b) => b.em - a.em);
    const lista = Object.entries(trocas).map(([id, t]) => ({ id, nome: t.nome, custo: t.custo, status: t.status, em: Number(t.em || 0), resolvidoEm: Number(t.resolvidoEm || 0), clienteNome: t.clienteNome || 'Cliente', whatsapp: t.status === 'pendente' ? t.whatsapp || '' : '' }));
    return res.status(200).json({
      itens: ordem(Object.entries(itens).map(([id, x]) => ({ id, nome: x.nome, tipo: x.tipo, detalhe: x.detalhe || '', custo: x.custo, estoque: Number(x.estoque || 0), trocas: Number(x.trocas || 0), ativo: x.ativo === true, situacao: x.situacao, motivo: x.motivo || '', bloqueada: x.bloqueada === true, em: Number(x.criadoEm || 0) }))),
      pendentes: ordem(lista.filter((t) => t.status === 'pendente')).reverse(),
      resolvidas: ordem(lista.filter((t) => t.status !== 'pendente')).slice(0, 30)
    });
  }

  if (body.acao === 'criar') {
    const nome = limpo(body.nome, 40);
    if (nome.length < 3 || !TIPOS_RECOMPENSA_LOJA.includes(body.tipo) || !inteiro(body.custo, 1, 1000000) || !inteiro(body.estoque, 1, 10000)) return falha(400, 'invalido', 'Missing/invalid fields');
    const atuais = Object.values(await minhas('recompensas'));
    if (atuais.filter((x) => x.situacao !== 'recusada').length >= MAX_RECOMPENSAS_LOJA) return falha(409, 'limite', 'Limite de recompensas');
    const [loja, nomeConta] = await Promise.all([ler(`usuarios/${uid}/loja`), ler(`usuarios/${uid}/nome`)]);
    const novo = db.ref('recompensas').push();
    await novo.set({ nome, tipo: body.tipo, detalhe: limpo(body.detalhe, 140) || null, custo: body.custo, estoque: body.estoque, ativo: false, situacao: 'analise', lojistaUid: uid, loja: limpo(loja || nomeConta || 'Loja', 40), criadoEm: Date.now() });
    return res.status(200).json({ ok: true, id: novo.key });
  }

  if (!idOk) return falha(400, 'invalido', 'Missing/invalid fields');
  if (body.acao === 'atualizar') {
    if ((body.ativo !== undefined && typeof body.ativo !== 'boolean') || (body.estoque !== undefined && !inteiro(body.estoque, 0, 10000))) return falha(400, 'invalido', 'Missing/invalid fields');
    let motivo = '';
    const t = await db.ref(`recompensas/${body.id}`).transaction((x) => {
      motivo = '';
      if (x === null) return x;
      if (x.lojistaUid !== uid) motivo = 'nao_encontrada';
      else if (body.ativo === true && (x.situacao !== 'aprovada' || x.bloqueada === true)) motivo = 'nao_liberada';
      if (motivo) return undefined;
      return { ...x, ...(body.ativo === undefined ? {} : { ativo: body.ativo }), ...(body.estoque === undefined ? {} : { estoque: body.estoque }) };
    });
    if (!t.committed || !t.snapshot.exists()) return motivo === 'nao_liberada' ? falha(409, motivo, 'Recompensa não liberada') : falha(404, 'nao_encontrada', 'Recompensa não encontrada');
    return res.status(200).json({ ok: true });
  }
  if (body.acao === 'excluir') {
    const t = await db.ref(`recompensas/${body.id}`).transaction((x) => (x === null ? x : x.lojistaUid === uid ? null : undefined));
    if (!t.committed) return falha(404, 'nao_encontrada', 'Recompensa não encontrada');
    return res.status(200).json({ ok: true });
  }
  return falha(400, 'invalido', 'Missing/invalid fields');
}

// ===== [FIDELIDADE DA LOJA] (2026-12-26) =====
// "A cada N compras, 1 frete grátis": a loja decide se oferece e o N, e paga esse frete.
// fidelidadeLojas/{loja} = { ativo, compras, desde }; fidelidadeUsos/{loja}/{whatsapp} = compras já
// trocadas por frete. Só o servidor lê e grava. Conta entrega concluída desde que a loja ligou.
const FIDELIDADE_MAX_COMPRAS = 50;
async function comprasFidelidade(lojaUid, desde) {
  const pacotes = (await db.ref(`usuarios/${lojaUid}/pacotes`).once('value')).val() || {};
  const mapa = {};
  Object.values(pacotes).forEach((p) => {
    const status = String(p?.statusRaw || p?.status || '').toUpperCase();
    const fone = normalizarWhatsappServer(p?.whatsapp);
    const em = Number(p?.entregueEm || p?.atualizadoEm || p?.criadoEm || 0);
    if (!fone || p.tipoFluxo === 'coleta_reversa' || !['ENTREGUE', 'CONCLUIDO', 'CONCLUIDA'].includes(status) || em < desde) return;
    const c = mapa[fone] || (mapa[fone] = { total: 0, em: 0, nome: '' });
    c.total += 1;
    if (em >= c.em) { c.em = em; c.nome = String(p.destinatario || '').slice(0, 60); }
  });
  return mapa;
}
function progressoFidelidade(total, trocadas, n) {
  const saldo = Math.max(0, total - trocadas);
  return { premios: Math.floor(saldo / n), compras: saldo % n };
}
async function fidelidade(req, res, requester) {
  const body = req.body || {};
  const uid = requester.uid;
  const falha = (codigo, motivo) => res.status(codigo).json({ error: motivo, motivo });
  const ler = async (caminho) => (await db.ref(caminho).once('value')).val();
  const tipo = await ler(`usuarios/${uid}/tipo`);

  if (body.acao === 'meu') {
    if (tipo !== 'cliente') return falha(403, 'so_cliente');
    const fone = normalizarWhatsappServer(await ler(`usuarios/${uid}/whatsapp`));
    // O telefone precisa ser mesmo desta conta.
    if (!fone || (await ler(`clientesGlobais/${fone}/uid`)) !== uid) return res.status(200).json({ lojas: [] });
    const uids = [...new Set(Object.values((await ler(`pedidosPorCliente/${fone}`)) || {}).map((x) => String(x?.lojistaUid || '')))].filter((x) => /^[\w-]{1,128}$/.test(x)).slice(0, 50);
    const lojas = (await Promise.all(uids.map(async (loja) => {
      const cfg = await ler(`fidelidadeLojas/${loja}`);
      if (cfg?.ativo !== true) return null;
      const [compras, trocadas, nomeLoja, nome] = await Promise.all([comprasFidelidade(loja, Number(cfg.desde || 0)), ler(`fidelidadeUsos/${loja}/${fone}`), ler(`usuarios/${loja}/loja`), ler(`usuarios/${loja}/nome`)]);
      return { loja: String(nomeLoja || nome || 'Loja').slice(0, 60), meta: cfg.compras, ...progressoFidelidade(compras[fone]?.total || 0, Number(trocadas || 0), cfg.compras) };
    }))).filter(Boolean);
    return res.status(200).json({ lojas: lojas.sort((a, b) => b.premios - a.premios || b.compras / b.meta - a.compras / a.meta) });
  }

  if (tipo !== 'loja') return falha(403, 'so_loja');
  if (body.acao === 'configurar') {
    if (typeof body.ativo !== 'boolean' || !Number.isInteger(body.compras) || body.compras < 2 || body.compras > FIDELIDADE_MAX_COMPRAS) return falha(400, 'invalido');
    // Pausar e voltar não zera a contagem: "desde" é sempre a primeira vez que a loja ligou.
    await db.ref(`fidelidadeLojas/${uid}`).transaction((x) => ({ ativo: body.ativo, compras: body.compras, desde: Number(x?.desde) || (body.ativo ? Date.now() : null) }));
    return res.status(200).json({ ok: true });
  }
  const cfg = await ler(`fidelidadeLojas/${uid}`);
  if (body.acao === 'listar') {
    if (!cfg?.desde) return res.status(200).json({ ativo: false, compras: Number(cfg?.compras || 10), clientes: [] });
    const [mapa, usos] = await Promise.all([comprasFidelidade(uid, Number(cfg.desde)), ler(`fidelidadeUsos/${uid}`)]);
    const clientes = Object.entries(mapa).map(([whatsapp, c]) => ({ whatsapp, nome: c.nome || 'Cliente', em: c.em, trocadas: Number(usos?.[whatsapp] || 0), ...progressoFidelidade(c.total, Number(usos?.[whatsapp] || 0), cfg.compras) }));
    return res.status(200).json({ ativo: cfg.ativo === true, compras: cfg.compras, clientes: clientes.sort((a, b) => b.premios - a.premios || b.compras - a.compras || b.em - a.em).slice(0, 200) });
  }
  if (body.acao === 'usar') {
    const fone = normalizarWhatsappServer(body.whatsapp);
    if (!fone || !Number.isInteger(body.trocadas)) return falha(400, 'invalido');
    if (cfg?.ativo !== true) return falha(409, 'desligada');
    const total = (await comprasFidelidade(uid, Number(cfg.desde || 0)))[fone]?.total || 0;
    let motivo = '';
    // "trocadas" é o que a tela mostrava: dois toques seguidos não gastam dois prêmios.
    const t = await db.ref(`fidelidadeUsos/${uid}/${fone}`).transaction((x) => {
      motivo = '';
      const atual = Number(x || 0);
      if (atual !== body.trocadas) motivo = 'ja_usado';
      else if (total - atual < cfg.compras) motivo = 'sem_premio';
      return motivo ? undefined : atual + cfg.compras;
    });
    if (!t.committed) return falha(409, motivo || 'ja_usado');
    return res.status(200).json({ ok: true });
  }
  return falha(400, 'invalido');
}

// ===== [CURTIR E SALVAR ANÚNCIO] (2026-12-26) =====
// anunciosReacoes/{uid} guarda o que cada cliente curtiu e salvou; o total fica no próprio anúncio
// (curtidas, salvos). Só o servidor grava, então cada conta conta uma vez.
// Visualizações e cliques dos anúncios, somados por dia (Brasil, UTC-3). Sem login, porque o cliente do
// link de rastreio também vê anúncio: serve de termômetro, não de base para cobrança.
async function contarAnuncio(req, res) {
  const eventos = Array.isArray(req.body?.eventos) ? req.body.eventos.slice(0, 40) : [];
  const vistos = new Set();
  const bons = eventos.filter((e) => {
    const k = `${e?.id}|${e?.t}`;
    if (typeof e?.id !== 'string' || !/^[\w-]{5,60}$/.test(e.id) || !['v', 'i', 'c', 'd', 'u'].includes(e.t) || vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
  const ids = [...new Set(bons.map((e) => e.id))];
  const existe = new Set((await Promise.all(ids.map(async (id) => ((await db.ref(`banners/${id}/publico`).once('value')).exists() ? id : '')))).filter(Boolean));
  const dia = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10).replace(/-/g, '');
  const up = {};
  bons.filter((e) => existe.has(e.id)).forEach((e) => { up[`bannersMetricas/${e.id}/${dia}/${e.t}`] = admin.database.ServerValue.increment(1); });
  if (Object.keys(up).length) await db.ref().update(up);
  return res.status(200).json({ ok: true });
}

async function reagirAnuncio(req, res, requester) {
  const { anuncioId, tipo, ligado } = req.body || {};
  const uid = requester.uid;
  const falha = (codigo, motivo) => res.status(codigo).json({ error: motivo, motivo });
  if (typeof anuncioId !== 'string' || !/^[\w-]{5,60}$/.test(anuncioId) || !['curtidas', 'salvos'].includes(tipo) || typeof ligado !== 'boolean') return falha(400, 'invalido');
  const ler = async (caminho) => (await db.ref(caminho).once('value')).val();
  const [conta, publico] = await Promise.all([ler(`usuarios/${uid}/tipo`), ler(`banners/${anuncioId}/publico`)]);
  if (conta !== 'cliente') return falha(403, 'so_cliente');
  if (publico !== 'pubflex' && publico !== 'descobrir') return falha(404, 'indisponivel');
  const refMinha = db.ref(`anunciosReacoes/${uid}/${tipo}/${anuncioId}`);
  let mudou = false;
  await refMinha.transaction((x) => {
    mudou = Boolean(x) !== ligado;
    return mudou ? (ligado ? Date.now() : null) : x;
  });
  let total;
  if (mudou) {
    const t = await db.ref(`banners/${anuncioId}`).transaction((b) => (b === null ? b : { ...b, [tipo]: Math.max(0, Number(b[tipo] || 0) + (ligado ? 1 : -1)) }));
    total = Number(t.snapshot.val()?.[tipo] || 0);
  } else total = Number(await ler(`banners/${anuncioId}/${tipo}`) || 0);
  return res.status(200).json({ ligado, total });
}

// ===== [ANÚNCIOS DA LOJA E QUIZ] (2026-12-26) =====
// O master cadastra o anúncio com as moedas e o limite; a loja escreve as perguntas e o anúncio
// entra no ar sozinho. Depois de enviado o quiz não muda (quem já respondeu não pode ser prejudicado).
async function anunciosLoja(req, res, requester) {
  const body = req.body || {};
  const uid = requester.uid;
  const falha = (codigo, motivo) => res.status(codigo).json({ error: motivo, motivo });
  const ler = async (caminho) => (await db.ref(caminho).once('value')).val();
  if ((await ler(`usuarios/${uid}/tipo`)) !== 'loja') return falha(403, 'so_loja');

  if (body.acao === 'enviar') return enviarPedidoAnuncio(uid, body, res, falha);
  if (body.acao === 'cancelar') {
    if (typeof body.pedidoId !== 'string' || !/^[\w-]{5,60}$/.test(body.pedidoId)) return falha(400, 'invalido');
    const t = await db.ref(`anunciosPedidos/${body.pedidoId}`).transaction((x) => (x === null ? x : x.lojistaUid === uid && x.status === 'analise' ? { ...x, status: 'cancelado' } : undefined));
    return t.committed && t.snapshot.val() ? res.status(200).json({ ok: true }) : falha(409, 'ja_analisado');
  }

  if (body.acao === 'listar') {
    const pedidos = Object.entries((await db.ref('anunciosPedidos').orderByChild('lojistaUid').equalTo(uid).once('value')).val() || {})
      .filter(([, x]) => x.status === 'analise' || x.status === 'negado')
      .map(([id, x]) => ({ id, titulo: x.titulo || '', imagemUrl: x.imagemUrl || '', midia: x.midia || '', status: x.status, motivo: x.motivo || '', criadoEm: Number(x.criadoEm || 0) }))
      .sort((a, b) => b.criadoEm - a.criadoEm);
    const meus = Object.entries((await db.ref('banners').orderByChild('lojistaUid').equalTo(uid).once('value')).val() || {})
      .filter(([, b]) => b.publico === 'pubflex' && !b.rascunho);
    const anuncios = await Promise.all(meus.map(async ([id, b]) => {
      const q = (await ler(`bannersQuiz/${id}`)) || {};
      return {
        id, titulo: b.titulo || '', imagemUrl: b.imagemUrl || '', midia: b.midia || '', formato: b.formato || '4/5', ativo: b.ativo === true, aguardandoQuiz: b.aguardandoQuiz === true,
        inicio: Number(b.inicio || 0), fim: Number(b.fim || 0), criadoEm: Number(b.criadoEm || 0), curtidas: Number(b.curtidas || 0), salvos: Number(b.salvos || 0),
        moedas: Number(q.moedas || b.quiz?.moedas || 0), limite: Number(q.limite || 0), ganharam: Number(q.pagos || 0),
        perguntas: Object.values(b.quiz?.perguntas || {}).map((p) => ({ p: String(p.p || ''), o: Object.values(p.o || {}).map(String) })), gabarito: Object.values(q.gabarito || {}).map(Number)
      };
    }));
    return res.status(200).json({ pedidos, anuncios: anuncios.sort((a, b) => b.criadoEm - a.criadoEm) });
  }

  if (body.acao === 'quiz') {
    if (typeof body.anuncioId !== 'string' || !/^[\w-]{5,60}$/.test(body.anuncioId)) return falha(400, 'invalido');
    const lido = lerQuizLoja(body.perguntas);
    if (!lido) return falha(400, 'invalido');
    const { perguntas, gabarito } = lido;
    const anuncio = await ler(`banners/${body.anuncioId}`);
    if (!anuncio || anuncio.lojistaUid !== uid || anuncio.publico !== 'pubflex') return falha(404, 'indisponivel');
    const cfg = (await ler(`bannersQuiz/${body.anuncioId}`)) || {};
    if (anuncio.aguardandoQuiz !== true || !(Number(cfg.moedas) > 0) || !(Number(cfg.limite) > 0)) return falha(409, 'ja_enviado');
    // O gabarito entra só uma vez, mesmo com dois toques ao mesmo tempo.
    const g = await db.ref(`bannersQuiz/${body.anuncioId}/gabarito`).transaction((x) => (x === null ? gabarito : undefined));
    if (!g.committed) return falha(409, 'ja_enviado');
    await db.ref(`banners/${body.anuncioId}`).update({ quiz: { moedas: Number(cfg.moedas), perguntas }, aguardandoQuiz: null, ativo: true });
    return res.status(200).json({ ok: true });
  }
  return falha(400, 'invalido');
}

function textoLimpo(v, max) {
  return String(typeof v === 'string' ? v : '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
// Confere as perguntas da loja. Devolve null se algo estiver errado.
function lerQuizLoja(recebidas) {
  if (!Array.isArray(recebidas) || !recebidas.length || recebidas.length > 3) return null;
  const perguntas = [];
  const gabarito = [];
  for (const x of recebidas) {
    const p = textoLimpo(x?.p, 120);
    const o = Array.isArray(x?.o) ? x.o.map((v) => textoLimpo(v, 60)) : [];
    if (p.length < 3 || o.length < 2 || o.length > 3 || o.some((v) => !v) || new Set(o.map((v) => v.toLowerCase())).size !== o.length) return null;
    if (!Number.isInteger(x.certa) || x.certa < 0 || x.certa >= o.length) return null;
    perguntas.push({ p, o });
    gabarito.push(x.certa);
  }
  return { perguntas, gabarito };
}
// A loja manda o anúncio pronto (imagem, carrossel ou vídeo, com quiz). Fica em anunciosPedidos até
// o master aprovar no console, onde ele define as moedas. Só valem arquivos da pasta da própria loja.
async function enviarPedidoAnuncio(uid, body, res, falha) {
  const pasta = `https://firebasestorage.googleapis.com/v0/b/flexa-app-41205.firebasestorage.app/o/anuncios%2F${encodeURIComponent(uid)}%2F`;
  const arquivo = (u) => typeof u === 'string' && u.length < 700 && u.startsWith(pasta) && !/[\s"'<>\\]/.test(u);
  const midia = body.midia || '';
  if (!['', 'carrossel', 'video'].includes(midia) || !arquivo(body.imagemUrl)) return falha(400, 'invalido');
  const dados = { lojistaUid: uid, status: 'analise', criadoEm: Date.now(), imagemUrl: body.imagemUrl, titulo: textoLimpo(body.titulo, 60) };
  if (midia) dados.midia = midia;
  if (midia === 'carrossel') {
    if (!Array.isArray(body.imagens) || body.imagens.length < 2 || body.imagens.length > 6 || !body.imagens.every(arquivo)) return falha(400, 'invalido');
    dados.imagens = body.imagens;
  }
  if (midia === 'video') {
    const seg = Number(body.duracao);
    // O vídeo tem que ter passado pela conversão: só o servidor grava em pronto/.
    if (!arquivo(body.videoUrl) || !body.videoUrl.startsWith(`${pasta}pronto%2F`) || !body.imagemUrl.startsWith(`${pasta}pronto%2F`) || !(seg > 0 && seg <= 31)) return falha(400, 'invalido');
    dados.videoUrl = body.videoUrl;
    dados.duracao = Math.round(seg);
  }
  if (!dados.titulo) return falha(400, 'invalido');
  dados.formato = ['9/16', '4/5', '1/1'].includes(body.formato) ? body.formato : '4/5';
  if (['Comida', 'Casa', 'Eventos', 'Saúde'].includes(body.categoria)) dados.categoria = body.categoria;
  const link = String(body.linkUrl || '').trim();
  if (link) {
    if (link.length > 500 || !/^https?:\/\/[^\s"'<>\\]+$/i.test(link)) return falha(400, 'link');
    dados.linkUrl = link;
  }
  const cupom = textoLimpo(body.cupom?.codigo, 20).toUpperCase();
  if (cupom) dados.cupom = { codigo: cupom, texto: textoLimpo(body.cupom?.texto, 60) };
  const quiz = lerQuizLoja(body.perguntas);
  if (!quiz) return falha(400, 'quiz');
  Object.assign(dados, quiz);
  const meus = Object.values((await db.ref('anunciosPedidos').orderByChild('lojistaUid').equalTo(uid).once('value')).val() || {});
  if (meus.filter((x) => x.status === 'analise').length >= 5) return falha(409, 'muitos');
  const [loja, nome] = await Promise.all(['loja', 'nome'].map(async (c) => (await db.ref(`usuarios/${uid}/${c}`).once('value')).val()));
  dados.loja = textoLimpo(loja || nome || 'Loja', 40);
  const ref = db.ref('anunciosPedidos').push();
  await ref.set(dados);
  return res.status(200).json({ ok: true, id: ref.key });
}

// ===== [CHAT E LIGAÇÃO: CLIENTE x ENTREGADOR] (2026-12-28) =====
// A conversa fica em chatEntrega/{token do rastreio}: quem tem o link lê, só o servidor grava.
// O cliente prova quem é pelo token; o entregador, pelo login e por ser o dono da rota.
// O telefone do entregador só sai daqui enquanto a entrega está acontecendo.
const CHAT_FIM_ROTA = ['CONCLUIDO', 'CONCLUIDA', 'FINALIZADO', 'FINALIZADA', 'ENTREGUE', 'CANCELADO', 'CANCELADA'];
const CHAT_FIM_PACOTE = ['ENTREGUE', 'CONCLUIDO', 'CONCLUIDA', 'FINALIZADO', 'FINALIZADA', 'CANCELADO', 'CANCELADA', 'DEVOLVIDO'];
const chaveConversa = (token) => crypto.createHash('sha256').update(`conversa:${token}`).digest('hex').slice(0, 40);
async function chatEntrega(req, res, requester) {
  const body = req.body || {};
  const falha = (codigo, motivo) => res.status(codigo).json({ error: motivo, motivo });
  const ler = async (caminho) => (await db.ref(caminho).once('value')).val();
  const autor = requester ? 'entregador' : 'cliente';
  let lojistaUid;
  let rotaId;
  let pacoteId;
  let token;
  if (requester) {
    [lojistaUid, rotaId, pacoteId] = [body.lojistaUid, body.rotaId, body.pacoteId].map((v) => String(v || ''));
    if ([lojistaUid, rotaId, pacoteId].some((v) => !v || v.length > 128 || /[.#$/[\]]/.test(v))) return falha(400, 'invalido');
  } else {
    token = String(body.rastreioToken || '');
    if (!/^[\w-]{10,64}$/.test(token)) return falha(400, 'invalido');
    const achado = await resolverRastreioTokenServer(token);
    if (!achado) return falha(404, 'indisponivel');
    ({ lojistaUid, rotaId, pacoteId } = achado);
  }
  const rota = await ler(`usuarios/${lojistaUid}/rotas/${rotaId}`);
  const entregadorUid = String(rota?.entregadorId || rota?.aceitoPor || '');
  if (!entregadorUid) return falha(409, 'sem_entregador');
  if (requester) {
    if (entregadorUid !== requester.uid) return falha(403, 'nao_e_sua');
    token = String(rota.tokensRastreio?.[pacoteId] || '');
    if (!/^[\w-]{10,64}$/.test(token)) return falha(404, 'indisponivel');
  }
  const { dados: pacote } = await resolverEnvioLojista(lojistaUid, pacoteId);
  const situacao = (x) => String(x?.statusRaw || x?.status || '').toUpperCase();
  const vivo = !!pacote && !pacote.devolucaoStatus && !CHAT_FIM_ROTA.includes(situacao(rota)) && !CHAT_FIM_PACOTE.includes(situacao(pacote));
  // Só conversa e liga enquanto o entregador vai até este cliente (dono, 28/12).
  const reversa = pacote?.tipoFluxo === 'coleta_reversa';
  const naVez = vivo && (Number(pacote.esperaEntrega?.chegouEm) > 0 || (!reversa && Number(pacote.corridaIniciadaEm) > 0)
    || Number(await ler(`rastreioPublico/${rotaId}/pacotes/${pacoteId}/aCaminhoEm`)) > 0);
  const aberto = vivo && naVez;
  const fora = !vivo ? 'encerrado' : naVez ? '' : 'fora_da_vez';

  // Se a rota trocou de entregador, a conversa do anterior não aparece para o novo.
  // A chave é derivada do link: o entregador lê a conversa sem conhecer o link do cliente.
  const chave = chaveConversa(token);
  const base = `chatEntrega/${chave}`;
  const antes = await ler(`${base}/meta/entregadorUid`);
  if (antes !== entregadorUid) await db.ref(base).set({ meta: { entregadorUid } });

  if (body.acao === 'abrir') return res.status(200).json({ token: chave, aberto, ...(fora ? { motivo: fora } : {}) });
  if (!aberto) return falha(409, fora);

  if (body.acao === 'telefone' && !requester) {
    const telefone = String((await ler(`usuarios/${entregadorUid}/whatsapp`)) || '').replace(/\D/g, '');
    return telefone ? res.status(200).json({ telefone }) : falha(404, 'sem_telefone');
  }
  if (body.acao !== 'enviar') return falha(400, 'invalido');
  // eslint-disable-next-line no-control-regex
  const texto = String(typeof body.texto === 'string' ? body.texto : '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 500);
  if (!texto) return falha(400, 'invalido');
  const em = Date.now();
  let motivo = '';
  // Freio contra enxurrada: 1 mensagem por segundo e 200 por lado em cada entrega.
  const freio = await db.ref(`${base}/meta/${autor}`).transaction((x) => {
    motivo = em - Number(x?.em || 0) < 1000 ? 'devagar' : Number(x?.n || 0) >= 200 ? 'limite' : '';
    return motivo ? undefined : { em, n: Number(x?.n || 0) + 1 };
  });
  if (!freio.committed) return falha(429, motivo || 'devagar');
  const msg = db.ref(`${base}/mensagens`).push();
  await msg.set({ autor, texto, em });
  // Com o entregador na porta, a conversa conta para a regra de ausência.
  if (Number(pacote.esperaEntrega?.chegouEm) > 0) await marcarPresencaServer(lojistaUid, rotaId, pacoteId, autor === 'cliente' ? 'clienteFalouEm' : 'chatEm', em).catch(() => {});

  if (autor === 'cliente') {
    const nome = textoLimpo(pacote.destinatario || 'Cliente', 60);
    await db.ref(`usuarios/${entregadorUid}/chatsClientes/${chave}`).set({ nome, lojistaUid, rotaId, pacoteId, texto: texto.slice(0, 80), em }).catch(() => {});
    const notif = db.ref(`usuarios/${entregadorUid}/notificacoes`).push();
    await notif.set({ id: notif.key, tipo: 'chat_cliente', titulo: `Mensagem de ${nome}`, mensagem: texto.slice(0, 120), rotaId, pacoteId, chatToken: chave, lida: false, criadoEm: em }).catch(() => {});
  } else {
    await db.ref(`usuarios/${entregadorUid}/chatsClientes/${chave}`).set({ nome: textoLimpo(pacote.destinatario || 'Cliente', 60), lojistaUid, rotaId, pacoteId, texto: `Você: ${texto.slice(0, 74)}`, em }).catch(() => {});
  }
  return res.status(200).json({ ok: true });
}

// ===== [AVALIAÇÃO DO ENTREGADOR] (2026-12-26) =====
// Uma nota do cliente e uma da loja por pedido entregue. O cliente prova quem é
// pelo rastreioToken (link sem login); a loja, pelo próprio login. O entregador
// é descoberto aqui pela rota, nunca vem do navegador.
const ELOGIOS_ENTREGADOR = ['Rápido', 'Educado', 'Cuidadoso', 'Pontual'];
async function avaliarEntregador(req, res, requester) {
  const body = req.body || {};
  const nota = Number(body.nota);
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
    return res.status(400).json({ error: 'Escolha de 1 a 5 estrelas' });
  }
  const elogios = (Array.isArray(body.elogios) ? body.elogios : []).filter((e, i, l) => ELOGIOS_ENTREGADOR.includes(e) && l.indexOf(e) === i);
  const comentario = String(body.comentario || '').trim().slice(0, 300);

  const autor = requester ? 'loja' : 'cliente';
  let lojistaUid = '';
  let pacoteId = '';
  let rotaId = '';
  if (requester) {
    lojistaUid = requester.uid;
    pacoteId = String(body.pacoteId || '');
  } else {
    const resolvido = await resolverRastreioTokenServer(body.rastreioToken);
    if (!resolvido) return res.status(404).json({ error: 'Link de rastreio inválido' });
    ({ lojistaUid, pacoteId, rotaId } = resolvido);
  }
  if (!pacoteId || /[.#$/[\]]/.test(pacoteId)) return res.status(400).json({ error: 'Pedido inválido' });

  const { dados: pacote } = await resolverEnvioLojista(lojistaUid, pacoteId);
  if (!pacote) return res.status(404).json({ error: 'Pedido não encontrado' });
  if (!rotaId) rotaId = String(pacote.rotaId || '');
  let rota = rotaId ? (await db.ref(`usuarios/${lojistaUid}/rotas/${rotaId}`).once('value')).val() : null;
  if (!rota) {
    const rotas = (await db.ref(`usuarios/${lojistaUid}/rotas`).once('value')).val() || {};
    rotaId = Object.keys(rotas).find((id) => Object.values(rotas[id]?.pacoteIds || rotas[id]?.pacotes || {}).map(String).includes(pacoteId)) || '';
    rota = rotas[rotaId] || null;
  }
  const entregadorUid = String(rota?.entregadorId || rota?.aceitoPor || '');
  if (!entregadorUid || entregadorUid === requester?.uid) {
    return res.status(404).json({ error: 'Não achamos o entregador deste pedido' });
  }

  const status = String(pacote.statusRaw || pacote.status || '').toUpperCase();
  let entregue = ['ENTREGUE', 'CONCLUIDO', 'CONCLUIDA', 'FINALIZADO', 'FINALIZADA'].includes(status);
  if (!entregue) {
    const publico = (await db.ref(`rastreioPublico/${rotaId}`).once('value')).val() || {};
    entregue = publico.tipoFluxo === 'coleta_reversa' && publico.pacotes?.[pacoteId]?.retiradaConfirmada === true;
  }
  if (!entregue) return res.status(422).json({ error: 'Você pode avaliar depois da entrega' });

  const em = Date.now();
  const tx = await db.ref(`avaliacoes/${entregadorUid}/${pacoteId}_${autor}`).transaction((atual) => (
    atual ? undefined : { nota, elogios, comentario, autor, lojistaUid, pacoteId, rotaId, em }
  ));
  if (!tx.committed) return res.status(409).json({ error: 'Este pedido já foi avaliado', motivo: 'ja_avaliado' });

  await db.ref(`avaliacoesResumo/${entregadorUid}`).transaction((atual) => {
    const soma = Number(atual?.soma || 0) + nota;
    const qtd = Number(atual?.qtd || 0) + 1;
    return { ...atual, soma, qtd, media: Math.round((soma / qtd) * 100) / 100 };
  });
  const marca = autor === 'loja' ? `usuarios/${lojistaUid}/avaliacoesFeitas/${pacoteId}` : `rastreioPublico/${rotaId}/pacotes/${pacoteId}/avaliacaoNota`;
  await db.ref(marca).set(nota).catch(() => {});
  // Nota da loja na rota do entregador (tela de rota concluída e histórico dele).
  const rotaEntPath = `usuarios/${entregadorUid}/rotas/${rotaId}`;
  if (autor === 'loja' && (await db.ref(`${rotaEntPath}/id`).once('value')).exists()) {
    await db.ref(`${rotaEntPath}/avaliacaoLoja`).transaction((a) => ({ soma: Number(a?.soma || 0) + nota, qtd: Number(a?.qtd || 0) + 1 })).catch(() => {});
  }

  // Só nota boa vira aviso: o entregador sabe onde o cliente mora, então nota
  // baixa entra na média e no console, sem dizer a ele de qual entrega veio.
  if (nota >= 4) {
    const notif = db.ref(`usuarios/${entregadorUid}/notificacoes`).push();
    await notif.set({
      id: notif.key,
      tipo: 'avaliacao',
      titulo: `Você recebeu ${nota} estrelas`,
      mensagem: [autor === 'loja' ? 'Avaliação de uma loja.' : 'Avaliação de um cliente.', elogios.join(', '), comentario && `“${comentario}”`].filter(Boolean).join(' '),
      rotaId: '',
      lida: false,
      criadoEm: em
    }).catch(() => {});
  }
  return res.status(200).json({ ok: true, nota });
}

// Endpoints: POST /create-pix, POST /check-pix
// O access token do Mercado Pago nunca sai do servidor. O valor cobrado é
// sempre recalculado aqui a partir dos envios persistidos (nunca confia em
// total enviado pelo cliente).
// ===== [CLIENTE AUSENTE E "ESTOU AQUI"] (regra do dono, 28/12/2026) =====
// O entregador só registra ausência depois de: chegar, avisar, esperar 10 minutos e tentar o chat e a
// ligação. "Estou aqui" (ou o cliente responder/começar a pagar) segura o registro por 5 minutos de
// cada vez, no máximo até 20 minutos da chegada: quem toca sem estar lá só paga mais taxa de espera.
const AUSENCIA_ESPERA_MS = 10 * 60 * 1000;
const PRESENCA_PAUSA_MS = 5 * 60 * 1000;
const PRESENCA_TETO_MS = 20 * 60 * 1000;
async function marcarPresencaServer(lojistaUid, rotaId, pacoteId, campo, em) {
  await syncEnvioFields(lojistaUid, pacoteId, { [`esperaEntrega/${campo}`]: em });
  await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).update({ [campo]: em });
}
async function marcarEsperaServer(lojistaUid, rotaId, pacoteId, campos) {
  await syncEnvioFields(lojistaUid, pacoteId, Object.fromEntries(Object.entries(campos).map(([k, v]) => [`esperaEntrega/${k}`, v])));
  await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).update(campos);
}
// ===== [DEIXAR NA PORTARIA] (regra do dono, 30/12/2026) =====
// Só o cliente ou a loja autoriza; o entregador nunca decide sozinho. Autorizou, o tempo para. O código chega ao
// entregador depois do nome de quem recebeu e da foto. Devolve o motivo da recusa, ou '' quando deu certo.
async function autorizarPortariaServer({ lojaUid, rotaId, pacoteId, pacote, por, agora }) {
  const espera = pacote.esperaEntrega || {};
  if (pacote.portaria !== true || pacote.tipoFluxo === 'coleta_reversa') return 'sem_portaria';
  if (pacote.devolucaoStatus) return 'ja_registrado';
  if (!Number(espera.chegouEm)) return 'nao_chegou';
  if (pacote.portariaOk) return '';
  // Pedido a receber precisa do cliente: ninguém paga pela portaria.
  if (pacote.cobrancaEntrega?.ativa && pacote.cobrancaEntrega.status !== 'pago') return 'cobranca';
  let motivo = '';
  const r = await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).transaction((x) => {
    if (!x) return x;
    motivo = ['pendente', 'aceito'].includes(x.subirStatus) ? 'porta' : '';
    return motivo ? undefined : { ...x, portariaOk: por, subirStatus: x.subirStatus || 'dispensado' };
  });
  if (!r.committed || !r.snapshot.exists()) return motivo || 'indisponivel';
  await syncEnvioFields(lojaUid, pacoteId, { portariaOk: { por, em: agora } });
  if (!Number(espera.paradaEm)) await marcarEsperaServer(lojaUid, rotaId, pacoteId, { paradaEm: agora });
  return '';
}
// Nome, placa e CNH para liberar a entrada: só para o dono do pedido, logado, da coleta até a entrega.
async function dadosPortariaServer(requester, body) {
  const token = String(body.rastreioToken || '');
  const achado = /^[\w-]{10,64}$/.test(token) ? await resolverRastreioTokenServer(token) : null;
  if (!achado) throw erroDinheiro('nao_e_sua');
  const { lojistaUid, rotaId, pacoteId } = achado;
  const { dados: pacote } = await resolverEnvioLojista(lojistaUid, pacoteId);
  let fone = normalizarWhatsappServer(pacote?.whatsapp || pacote?.destinatarioWhatsapp);
  if (/^55\d{10,11}$/.test(fone)) fone = fone.slice(2);
  const dono = fone ? String((await db.ref(`clientesGlobais/${fone}/uid`).once('value')).val() || '') : '';
  if (!dono || dono !== requester.uid) throw erroDinheiro('nao_e_sua');
  const [livro, rota] = [await lerLivro(lojistaUid, rotaId), (await db.ref(`usuarios/${lojistaUid}/rotas/${rotaId}`).once('value')).val()];
  if (pacote.portaria !== true || !livro?.entregadorId || livro.pacotes?.[pacoteId]?.estado || pacote.devolucaoStatus || rota?.coletaConfirmada !== true) throw erroDinheiro('situacao');
  return { ok: true, cnh: String((await db.ref(`usuarios/${livro.entregadorId}/cnh`).once('value')).val() || '').replace(/\D/g, '').slice(0, 11) };
}
async function presencaEntrega(req, res, requester) {
  const body = req.body || {};
  const falha = (codigo, motivo, extra = {}) => res.status(codigo).json({ error: motivo, motivo, ...extra });
  const ler = async (caminho) => (await db.ref(caminho).once('value')).val();
  let lojistaUid;
  let rotaId;
  let pacoteId;
  if (requester) {
    [lojistaUid, rotaId, pacoteId] = [body.lojistaUid, body.rotaId, body.pacoteId].map((v) => String(v || ''));
    if ([lojistaUid, rotaId, pacoteId].some((v) => !v || v.length > 128 || /[.#$/[\]]/.test(v))) return falha(400, 'invalido');
  } else {
    const token = String(body.rastreioToken || '');
    if (!/^[\w-]{10,64}$/.test(token)) return falha(400, 'invalido');
    const achado = await resolverRastreioTokenServer(token);
    if (!achado) return falha(404, 'indisponivel');
    ({ lojistaUid, rotaId, pacoteId } = achado);
  }
  const rota = await ler(`usuarios/${lojistaUid}/rotas/${rotaId}`);
  const entregadorUid = String(rota?.entregadorId || rota?.aceitoPor || '');
  if (requester && entregadorUid !== requester.uid) return falha(403, 'nao_e_sua');
  const ids = Object.values(rota?.pacoteIds || rota?.pacotes || {}).map(String);
  if (!ids.includes(pacoteId)) return falha(404, 'indisponivel');
  const { dados: pacote } = await resolverEnvioLojista(lojistaUid, pacoteId);
  const situacao = (x) => String(x?.statusRaw || x?.status || '').toUpperCase();
  if (!pacote || CHAT_FIM_ROTA.includes(situacao(rota)) || CHAT_FIM_PACOTE.includes(situacao(pacote))) return falha(409, 'encerrado');
  const agora = Date.now();
  const espera = pacote.esperaEntrega || {};
  const chegouEm = Number(espera.chegouEm) || 0;
  const nome = textoLimpo(pacote.destinatario || 'Cliente', 60);

  // O cliente diz que não pediu nada nesta loja . A loja decide o que fazer.
  if (!requester && body.acao === 'nao-reconheco') {
    if (!pacote.naoReconhecidoEm) {
      await syncEnvioFields(lojistaUid, pacoteId, { naoReconhecidoEm: agora });
      await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).update({ naoReconhecidoEm: agora });
      await db.ref(`usuarios/${lojistaUid}/notificacoes`).push({
        tipo: 'pedido_nao_reconhecido',
        titulo: 'Cliente não reconhece o pedido',
        mensagem: `Quem abriu o link de ${nome} disse que não fez este pedido. Confira o WhatsApp e o endereço antes da entrega.`,
        rotaId, pacoteId, lida: false, criadoEm: agora
      });
    }
    return res.status(200).json({ ok: true, naoReconhecido: true });
  }

  // A chegada é marcada com a hora do servidor: relógio errado no celular não muda a taxa.
  if (requester && body.acao === 'chegou') {
    if (pacote.devolucaoStatus) return falha(409, 'encerrado');
    if (pacote.tipoFluxo !== 'coleta_reversa' && rota.coletaConfirmada !== true) return falha(409, 'sem_coleta');
    const em = chegouEm || agora;
    const graceMin = !chegouEm && pacote.portaria === true ? PORTARIA_LIVRE_MIN : Number(espera.graceMin) || 0;
    if (!chegouEm && graceMin) await marcarEsperaServer(lojistaUid, rotaId, pacoteId, { graceMin });
    await marcarPresencaServer(lojistaUid, rotaId, pacoteId, 'chegouEm', em);
    await syncEnvioFields(lojistaUid, pacoteId, { 'provaGps/chegada': provaGps(rota) });
    await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).update({ entregadorChegou: true });
    return res.status(200).json({ ok: true, em, agora, ...(graceMin ? { graceMin } : {}) });
  }

  if (!chegouEm) return falha(409, 'nao_chegou');
  const paradaEm = Number(espera.paradaEm) || 0;
  if (!requester) {
    if (body.acao === 'aqui') {
      await marcarEsperaServer(lojistaUid, rotaId, pacoteId, { aquiEm: agora });
      return res.status(200).json({ ok: true, em: agora });
    }
    // Ver o código no tempo grátis, sem nada pendente.
    if (body.acao === 'codigo') {
      const pend = await calcularPendenciasCliente(lojistaUid, pacoteId);
      if (!pend || pend.valorTotal > 0) return falha(409, 'taxa');
      const porta = await ler(`rastreioPublico/${rotaId}/pacotes/${pacoteId}/subirStatus`);
      if (['pendente', 'aceito'].includes(porta)) return falha(409, 'porta');
      await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).update({ codigoLiberado: true });
      return res.status(200).json({ ok: true, em: agora });
    }
    if (body.acao === 'portaria-sim') {
      const motivo = await autorizarPortariaServer({ lojaUid: lojistaUid, rotaId, pacoteId, pacote, por: 'cliente', agora });
      if (motivo) return falha(409, motivo);
      await avisarServer(entregadorUid, { tipo: 'portaria_autorizada', titulo: 'Deixar na portaria', mensagem: `${nome} autorizou.`, rotaId });
      return res.status(200).json({ ok: true, em: agora });
    }
    // Entrega na porta: antes o app gravava direto, sem conferir quem pedia.
    if (body.acao === 'porta-sim' || body.acao === 'porta-nao') {
      let motivo = '';
      if (body.acao === 'porta-sim' && (pacote.tipoLocal === 'casa' || pacote.portariaOk)) return falha(409, 'indisponivel');
      const r = await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).transaction((x) => {
        if (!x) return x;
        motivo = x.codigoLiberado === true ? 'codigo_liberado' : x.subirStatus ? 'respondido' : '';
        return motivo ? undefined : { ...x, subirStatus: body.acao === 'porta-sim' ? 'pendente' : 'dispensado', subirSolicitadoEm: agora };
      });
      return r.committed ? res.status(200).json({ ok: true, em: agora }) : falha(409, motivo || 'indisponivel');
    }
    return falha(400, 'invalido');
  }

  if (body.acao === 'cliente-chegou') {
    const em = paradaEm || agora;
    if (!paradaEm) await marcarEsperaServer(lojistaUid, rotaId, pacoteId, { paradaEm: em });
    return res.status(200).json({ ok: true, em, agora });
  }
  // Tocou sem querer: volta a contar, e o tempo que ficou parado não entra na taxa.
  if (body.acao === 'voltar-contar') {
    if (pacote.portariaOk) return falha(409, 'portaria');
    if (paradaEm) await marcarEsperaServer(lojistaUid, rotaId, pacoteId, { [`paradas/p${paradaEm}`]: agora, paradaEm: null });
    return res.status(200).json({ ok: true, em: agora, de: paradaEm });
  }

  if (body.acao === 'avisar') {
    if (Number(espera.avisoEm)) return res.status(200).json({ ok: true, em: Number(espera.avisoEm) });
    await marcarPresencaServer(lojistaUid, rotaId, pacoteId, 'avisoEm', agora);
    await avisarClienteServer(pacote, {
      tipo: 'entregador_na_porta', titulo: 'O entregador chegou',
      mensagem: 'Abra o pedido para ver o código e receber.', rotaId, pacoteId
    });
    return res.status(200).json({ ok: true, em: agora });
  }
  if (body.acao === 'ligar') {
    await marcarPresencaServer(lojistaUid, rotaId, pacoteId, 'ligouEm', agora);
    return res.status(200).json({ ok: true, em: agora });
  }
  if (body.acao !== 'ausente') return falha(400, 'invalido');

  if (pacote.devolucaoStatus) return falha(409, 'ja_registrado');
  if (pacote.portariaOk) return falha(409, 'portaria');
  if (paradaEm) return falha(409, 'cliente_chegou');
  const avisoEm = Number(espera.avisoEm) || 0;
  if (!avisoEm) return falha(409, 'sem_aviso');
  const inicio = Math.max(chegouEm, avisoEm);
  if (agora - inicio < AUSENCIA_ESPERA_MS) return falha(409, 'cedo', { faltaMs: AUSENCIA_ESPERA_MS - (agora - inicio) });
  if (!Number(espera.chatEm)) return falha(409, 'sem_chat');
  if (!Number(espera.ligouEm)) return falha(409, 'sem_ligacao');
  const sinal = Math.max(Number(espera.aquiEm) || 0, Number(espera.clienteFalouEm) || 0, Number(espera.escolhaClienteCongeladoEm) || 0);
  const ate = sinal ? Math.min(sinal + PRESENCA_PAUSA_MS, inicio + PRESENCA_TETO_MS) : 0;
  if (agora < ate) return falha(409, 'cliente_presente', { faltaMs: ate - agora });

  const registroAusencia = { em: agora, chegouEm, avisoEm, chatEm: Number(espera.chatEm), ligouEm: Number(espera.ligouEm), aquiEm: Number(espera.aquiEm) || null, clienteFalouEm: Number(espera.clienteFalouEm) || null };
  await syncEnvioFields(lojistaUid, pacoteId, {
    devolucaoStatus: 'DEVOLUCAO_SOLICITADA', motivoDevolucao: 'cliente_ausente', motivoDevolucaoDetalhe: '', devolucaoSolicitadaEm: agora, registroAusencia
  });
  // Na tela do cliente a espera termina aqui.
  await db.ref(`rastreioPublico/${rotaId}/pacotes/${pacoteId}`).update({ naoEntregueEm: agora, entregadorChegou: false });
  await db.ref(`usuarios/${lojistaUid}/notificacoes`).push({
    tipo: 'devolucao_solicitada', titulo: 'Entrega não realizada',
    mensagem: `${textoLimpo(rota.entregadorNome || 'O entregador', 60)} esperou ${Math.floor((agora - chegouEm) / 60000)} minutos e ${nome} não apareceu. Veja os horários e confirme a devolução no app.`,
    rotaId, pacoteId, lida: false, criadoEm: agora
  }).catch(() => {});
  return res.status(200).json({ ok: true, registroAusencia });
}

// ===== [AÇÕES DA ROTA] (segurança 2, 29/12/2026) =====
// Tudo o que o entregador e a loja mudam em uma rota paga passa por aqui. As regras do banco não deixam
// o app gravar em "rotas", nem em pedido de rota paga.
const PARADO_SE_SUSPENSO = new Set(['/aceitar-rota-marketplace', '/pagar-rota-saldo', '/create-pix', '/solicitar-saque', '/anuncios-loja', '/recompensas-loja', '/trocar-moedas', '/responder-quiz-anuncio']);
const CODIGO_MAX_ERROS = 5;
const CODIGO_TRAVA_MS = 5 * 60 * 1000;
const ROTA_PARADA_MS = 2 * 60 * 60 * 1000;
const DEVOLUCAO_ABERTA = ['DEVOLUCAO_SOLICITADA', 'DEVOLUCAO_CONFIRMADA', 'DEVOLUCAO_PIX_PAGO'];
const MOTIVOS_NAO_ENTREGUE = ['cliente_nao_pagou', 'endereco_nao_encontrado', 'cliente_recusou', 'pacote_danificado', 'outro'];
const FOTOS_ENTREGA = { coleta: 'fotoColeta', retirada: 'fotoRetirada', entrega: 'fotoEntrega', devolucao: 'fotoDevolucao' };

async function avisarServer(uid, { tipo, titulo, mensagem, rotaId = '' }) {
  if (!uid) return;
  const ref = db.ref(`usuarios/${uid}/notificacoes`).push();
  await ref.set({ id: ref.key, tipo, titulo, mensagem, rotaId: String(rotaId), lida: false, criadoEm: Date.now() }).catch((e) => logger.warn('aviso_error', e.message));
}
// Onde o celular do entregador estava na chegada e na entrega. É registro, não bloqueia.
function provaGps(rota) {
  const g = rota?.entregadorGeo;
  if (!g || !Number.isFinite(Number(g.lat)) || !Number.isFinite(Number(g.lng))) return null;
  return { lat: Number(g.lat), lng: Number(g.lng), precisaoM: Number(g.precisaoM) || 0, medidoEm: Number(g.atualizadoEm) || 0, em: Date.now() };
}
// São 4 números: sem limite de tentativas daria para descobrir testando.
async function conferirCodigoServer(rotaId, chave, digitado, esperado) {
  const limpo = (v) => String(v || '').trim().replace(/^#/, '').replace(/\s+/g, '').toLowerCase();
  const ref = db.ref(`tentativasCodigo/${rotaId}/${chave}`);
  const agora = Date.now();
  // A tentativa conta antes de comparar: várias chamadas ao mesmo tempo não escapam do limite.
  let ate = 0;
  const r = await ref.transaction((x) => {
    ate = Number(x?.ate) || 0;
    if (ate > agora) return undefined;
    const n = (Number(x?.n) || 0) + 1;
    return n >= CODIGO_MAX_ERROS ? { n: 0, ate: agora + CODIGO_TRAVA_MS } : { n };
  });
  if (!r.committed) throw erroDinheiro('tentativas', { faltaMs: Math.max(1000, ate - agora) });
  if (esperado && limpo(digitado) === limpo(esperado)) { await ref.remove(); return; }
  throw erroDinheiro('codigo');
}

// Todos os pedidos com desfecho: fecha a rota nas duas cópias e paga o entregador.
async function finalizarRotaServer(lojaUid, rotaId) {
  const aberta = { concluida: false, statusRota: 'EM_ROTA', creditado: false, valorCreditado: 0 };
  const livro = await lerLivro(lojaUid, rotaId);
  const entregadorId = String(livro?.entregadorId || '');
  if (!entregadorId) return aberta;
  const estados = livro.ids.map((id) => livro.pacotes[id]?.estado || '');
  if (estados.some((e) => !e)) return aberta;
  const statusRota = estados.some((e) => e === 'entregue' || e === 'devolvido') ? 'CONCLUIDO' : 'CANCELADA';
  const rotaLoja = `usuarios/${lojaUid}/rotas/${rotaId}`;
  const rota = (await db.ref(rotaLoja).once('value')).val();
  const agora = Date.now();
  if (rota && !rota.concluidaEm) {
    const updates = { ...veiculoNosLinks(rota, null), [`rastreioPublico/${rotaId}/statusRota`]: statusRota, [`rastreioPublico/${rotaId}/entregadorGeo`]: null, [`rastreioPublico/${rotaId}/atualizadoEm`]: agora };
    for (const base of [rotaLoja, `usuarios/${entregadorId}/rotas/${rotaId}`]) {
      if (base !== rotaLoja && !(await db.ref(base).once('value')).exists()) continue;
      Object.assign(updates, { [`${base}/status`]: statusRota, [`${base}/pagamentoStatus`]: statusRota, [`${base}/atualizadoEm`]: agora, [`${base}/concluidaEm`]: agora });
    }
    await db.ref().update(updates);
  }
  const credito = statusRota === 'CONCLUIDO' ? await creditarRotaServer(lojaUid, rotaId, entregadorId) : {};
  return { concluida: true, statusRota, ...credito, creditado: Boolean(credito.creditado || credito.jaCreditado), valorCreditado: Number(credito.valorCreditado) || Number(rota?.creditoEntregadorValor) || 0 };
}

// ----- Pausas do entregador (regra do dono, 26/12): desistência e prazo de coleta perdido somam juntos.
// Na semana: 1ª e 2ª só aviso, 3ª para 2 h, 4ª para 6 h, da 5ª em diante 24 h. Recusar rota não conta.
const SEMANA_MS = 7 * 24 * 60 * 60 * 1000;
const horasDePausa = (n) => (n >= 5 ? 24 : n === 4 ? 6 : n === 3 ? 2 : 0);
async function registrarFaltaServer(uid, lojaUid, rotaId, motivo) {
  const agora = Date.now();
  await db.ref(`usuarios/${uid}/rotasNaoConcluidas/${rotaId}`).set({ motivo, em: agora });
  await db.ref(`usuarios/${uid}/faltas`).push({ motivo, rotaId: String(rotaId), lojaUid: String(lojaUid), em: agora });
  const faltas = Object.values((await db.ref(`usuarios/${uid}/faltas`).once('value')).val() || {});
  const n = faltas.filter((f) => !f.retiradaEm && agora - Number(f.em) < SEMANA_MS).length;
  const horas = horasDePausa(n);
  let ate = 0;
  if (horas) {
    const r = await db.ref(`usuarios/${uid}/pausa`).transaction((x) => ({ ate: Math.max(Number(x?.ate) || 0, agora + horas * 3600000), em: agora, faltas: n }));
    ate = Number(r.snapshot.val()?.ate) || 0;
  }
  const texto = horas ? `${n}ª falta da semana. Novas rotas pausadas por ${horas} h.` : n === 2 ? '2ª falta da semana. Na próxima, pausa de 2 h.' : '1ª falta da semana.';
  return { n, horas, ate, texto };
}
// Falta justificada (pneu, acidente, loja fechada): o administrador retira e a pausa é refeita.
async function retirarFaltaServer(requester, body) {
  const [uid, faltaId] = [body.uid, body.faltaId].map((v) => String(v || ''));
  if (!idValido(uid) || !idValido(faltaId)) throw erroDinheiro('invalido');
  const ref = db.ref(`usuarios/${uid}/faltas/${faltaId}`);
  const falta = (await ref.once('value')).val();
  if (!falta) throw erroDinheiro('nao_existe');
  const agora = Date.now();
  if (!falta.retiradaEm) {
    await ref.update({ retiradaEm: agora, retiradaPor: requester.uid });
    if (idValido(String(falta.rotaId || ''))) await db.ref(`usuarios/${uid}/rotasNaoConcluidas/${falta.rotaId}`).remove();
  }
  const vivas = Object.values((await db.ref(`usuarios/${uid}/faltas`).once('value')).val() || {}).filter((f) => !f.retiradaEm).sort((a, b) => Number(a.em) - Number(b.em));
  let ate = 0;
  vivas.forEach((f, i) => {
    const horas = horasDePausa(vivas.slice(0, i + 1).filter((x) => Number(f.em) - Number(x.em) < SEMANA_MS).length);
    if (horas) ate = Math.max(ate, Number(f.em) + horas * 3600000);
  });
  await db.ref(`usuarios/${uid}/pausa`).set(ate > agora ? { ate, em: agora, faltas: vivas.length } : null);
  if (!falta.retiradaEm) await avisarServer(uid, { tipo: 'falta_retirada', titulo: 'Falta retirada', mensagem: ate > agora ? 'Justificativa aceita.' : 'Justificativa aceita. Você já pode aceitar rotas.', rotaId: falta.rotaId });
  return { ok: true, ate: ate > agora ? ate : 0 };
}

// Modelo, cor e placa vão só no link de cada cliente (privado), da coleta até a entrega: é para conferir quem está na porta.
const linkVeiculo = (token) => `rastreioToken/${token}/privado/entregadorVeiculo`;
async function lerVeiculoServer(uid) {
  const [tipo, marca, modelo, cor, placa] = (await Promise.all(['Tipo', 'Marca', 'Modelo', 'Cor', 'Placa'].map((k) => db.ref(`usuarios/${uid}/veiculo${k}`).once('value')))).map((s) => textoLimpo(s.val(), 40));
  return { tipo, marca, modelo, cor, placa: ['Bicicleta', 'Patinete'].includes(tipo) ? '' : placa.toUpperCase().slice(0, 12) };
}
// O que vai no link: veículo e foto. Foto só se for imagem de verdade e leve.
async function lerQuemEntregaServer(uid) {
  const foto = String((await db.ref(`usuarios/${uid}/foto`).once('value')).val() || '');
  const boa = foto.length < 150000 && /^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+|https:\/\/[^\s"'<>]+)$/.test(foto);
  return { ...(await lerVeiculoServer(uid)), ...(boa ? { foto } : {}) };
}
// Entregas feitas (devolução conta como viagem). Fica junto da nota, que a loja já lê; só o servidor grava.
async function entregasServer(uid, somar = 0, rotaAtual = '') {
  const ref = db.ref(`avaliacoesResumo/${uid}/entregas`);
  let base = Number((await ref.once('value')).val());
  if (!base && !somar) base = 0;
  let antigas = 0;
  if (!base) { // primeira vez: soma o histórico
    const rotas = (await db.ref(`usuarios/${uid}/rotas`).once('value')).val() || {};
    antigas = Object.entries(rotas).filter(([id, r]) => id !== rotaAtual && normalizarStatusRotaServer(r?.status || '') === 'CONCLUIDO').reduce((t, [, r]) => t + (Number(r?.quantidade) || 0), 0);
  }
  if (!somar && !antigas) return base;
  const tx = await ref.transaction((v) => (Number(v) || antigas) + somar);
  return Number(tx.snapshot.val()) || 0;
}
// Mesma regra de fxVeiculoFalta no app. Bicicleta e patinete só pedem o tipo.
const veiculoIncompleto = (v, ano) => !v.tipo || (!['Bicicleta', 'Patinete'].includes(v.tipo) && !(v.marca && v.modelo && ano && v.cor && v.placa));
const veiculoNosLinks = (rota, veiculo) => Object.fromEntries(Object.values(rota?.tokensRastreio || {}).map(String).filter(idValido).map((t) => [linkVeiculo(t), veiculo]));

// Tira o entregador da rota e devolve para a lista. O que já foi entregue continua entregue.
async function soltarRotaServer(lojaUid, rotaId, livro) {
  const agora = Date.now();
  const entregadorId = String(livro.entregadorId);
  const updates = {
    ...veiculoNosLinks({ tokensRastreio: (await db.ref(`usuarios/${lojaUid}/rotas/${rotaId}/tokensRastreio`).once('value')).val() }, null),
    [`usuarios/${entregadorId}/rotas/${rotaId}`]: null,
    [`rastreioPublico/${rotaId}/statusRota`]: 'BUSCANDO', [`rastreioPublico/${rotaId}/entregadorNome`]: null, [`rastreioPublico/${rotaId}/veiculoTipo`]: null, [`rastreioPublico/${rotaId}/entregadorGeo`]: null,
    [`rastreioPublico/${rotaId}/coletaConfirmada`]: false, [`rastreioPublico/${rotaId}/atualizadoEm`]: agora
  };
  const rotaLoja = `usuarios/${lojaUid}/rotas/${rotaId}`;
  ['entregadorId', 'aceitoPor', 'aceitoEm', 'entregadorNome', 'entregadorFoto', 'entregadorVeiculoModelo', 'entregadorVeiculoPlaca', 'entregadorVeiculoTipo', 'entregadorVeiculoMarca', 'entregadorVeiculoCor', 'codigoConfirmacaoColeta', 'coletaConfirmada', 'coletaConfirmadaEm', 'fotoColeta', 'entregadorGeo']
    .forEach((k) => { updates[`${rotaLoja}/${k}`] = null; });
  Object.assign(updates, { [`${rotaLoja}/status`]: 'BUSCANDO', [`${rotaLoja}/pagamentoStatus`]: 'BUSCANDO', [`${rotaLoja}/atualizadoEm`]: agora });
  const abertos = livro.ids.filter((id) => !livro.pacotes[id]?.estado);
  const pedidos = Object.fromEntries(await Promise.all(abertos.map(async (id) => [id, (await resolverEnvioLojista(lojaUid, id)).dados || {}])));
  // Taxa que o cliente já pagou continua paga com o próximo entregador.
  const pagou = (id) => ['esperaStatus', 'subirStatus'].some((k) => pedidos[id].esperaEntrega?.[k] === 'pago');
  abertos.forEach((id) => {
    const r = `rastreioPublico/${rotaId}/pacotes/${id}`;
    ['entregadorChegou', 'chegouEm', 'avisoEm', 'chatEm', 'ligouEm', 'aquiEm', 'clienteFalouEm', 'paradaEm', 'paradas', 'aCaminhoEm', 'ordem', 'retiradaConfirmada', 'graceMin', 'portariaAvisoEm', 'portariaOk', ...(pagou(id) ? [] : ['subirStatus', 'subirSolicitadoEm', 'codigoLiberado'])].forEach((k) => { updates[`${r}/${k}`] = null; });
  });
  await db.ref().update(updates);
  await livroRef(lojaUid, rotaId, 'entregadorId').remove();
  // O pedido continua nesta rota: o vínculo fica, para o próximo entregador poder ler.
  await Promise.all(abertos.map((id) => syncEnvioFields(lojaUid, id, { status: 'BUSCANDO', statusRaw: 'BUSCANDO', corridaIniciadaEm: null, ...(pagou(id) ? { 'esperaEntrega/chegouEm': null, 'esperaEntrega/paradaEm': null } : { esperaEntrega: null }), retiradaConfirmada: null, retiradaConfirmadaEm: null, portariaAviso: null, portariaOk: null, recebidoPor: null, atualizadoEm: agora })));
}

async function acaoRotaServer(requester, body) {
  const eu = requester.uid;
  const [lojaUid, rotaId, pacoteId, acao] = [body.lojistaUid, body.rotaId, body.pacoteId, body.acao].map((v) => String(v || ''));
  if (!idValido(lojaUid) || !idValido(rotaId) || (pacoteId && !idValido(pacoteId))) throw erroDinheiro('invalido');
  const livro = await lerLivro(lojaUid, rotaId);
  const daLoja = ['liberar', 'confirmar-devolucao', 'tem-portaria', 'portaria-ok'].includes(acao);
  if (!livro?.entregadorId || eu !== (daLoja ? lojaUid : livro.entregadorId)) throw erroDinheiro('nao_e_sua');
  const rotaLoja = `usuarios/${lojaUid}/rotas/${rotaId}`;
  const rotaEnt = `usuarios/${livro.entregadorId}/rotas/${rotaId}`;
  const publico = `rastreioPublico/${rotaId}`;
  const rota = (await db.ref(rotaLoja).once('value')).val();
  if (!rota) throw erroDinheiro('encerrada');
  const agora = Date.now();
  const nomeEnt = textoLimpo(rota.entregadorNome || 'O entregador', 60);

  // A foto pode chegar depois do código: vale também com a rota já terminada.
  if (acao === 'foto') {
    const campo = Object.hasOwn(FOTOS_ENTREGA, String(body.tipo)) ? FOTOS_ENTREGA[body.tipo] : '';
    const url = String(body.url || '');
    if (!campo || url.length > 1000 || !url.startsWith('https://firebasestorage.googleapis.com/') || !url.includes(`/o/fotosEntrega%2F${encodeURIComponent(eu)}%2F`)) throw erroDinheiro('invalido');
    const foto = { url, em: agora };
    if (campo === 'fotoColeta') await db.ref(`${rotaLoja}/${campo}`).set(foto);
    else {
      if (!livro.pacotes[pacoteId] || livro.pacotes[pacoteId].estado === 'cancelado') throw erroDinheiro('nao_e_sua');
      await syncEnvioFields(lojaUid, pacoteId, { [campo]: foto });
    }
    return { ok: true, foto };
  }
  if (livro.creditadoEm || normalizarStatusRotaServer(rota.status || rota.pagamentoStatus) !== 'EM_ROTA') throw erroDinheiro('encerrada');

  if (acao === 'coleta') {
    if (rota.coletaConfirmada === true) return { ok: true, em: Number(rota.coletaConfirmadaEm) || agora };
    await conferirCodigoServer(rotaId, 'coleta', body.codigo, rota.codigoConfirmacaoColeta);
    // O prazo pode ter vencido neste instante: quem gravou primeiro vale.
    const r = await db.ref(rotaLoja).transaction((x) => {
      if (!x) return x;
      return String(x.entregadorId || '') === eu ? { ...x, coletaConfirmada: true, coletaConfirmadaEm: agora, atualizadoEm: agora } : undefined;
    });
    if (!r.committed || !r.snapshot.exists()) throw erroDinheiro('nao_e_sua');
    const veiculo = await lerQuemEntregaServer(eu);
    await db.ref().update({ ...veiculoNosLinks(rota, veiculo), [`${rotaEnt}/coletaConfirmada`]: true, [`${rotaEnt}/coletaConfirmadaEm`]: agora, [`${publico}/coletaConfirmada`]: true, [`${publico}/coletaConfirmadaEm`]: agora });
    await avisarServer(lojaUid, { tipo: 'coleta_confirmada', titulo: 'Pacotes retirados', mensagem: `${nomeEnt} retirou os pacotes da rota #${rotaId}.`, rotaId });
    return { ok: true, em: agora };
  }
  if (acao === 'problema') {
    const descricao = textoLimpo(body.texto, 500);
    if (!descricao) throw erroDinheiro('invalido');
    if (Object.keys(rota.problemasReportados || {}).length >= 20) throw erroDinheiro('limite');
    const ref = db.ref(`${rotaLoja}/problemasReportados`).push();
    await ref.set({ id: ref.key, descricao, entregadorId: eu, entregadorNome: nomeEnt, criadoEm: agora });
    await avisarServer(lojaUid, { tipo: 'problema_relatado', titulo: 'Problema na rota', mensagem: `${nomeEnt}: ${descricao}`, rotaId });
    return { ok: true };
  }
  if (acao === 'ordem') {
    const ids = Array.isArray(body.ids) ? body.ids.map(String).filter((id) => livro.pacotes[id] && !livro.pacotes[id].estado) : [];
    if (ids.length) await db.ref().update(Object.fromEntries([...new Set(ids)].map((id, i) => [`${publico}/pacotes/${id}/ordem`, 100 + i])));
    return { ok: true };
  }
  if (acao === 'desistir' || acao === 'liberar') {
    const pedidos = await Promise.all(livro.ids.map(async (id) => ({ estado: livro.pacotes[id]?.estado, dados: (await resolverEnvioLojista(lojaUid, id)).dados || {} })));
    if (pedidos.some((p) => !p.estado && DEVOLUCAO_ABERTA.includes(p.dados.devolucaoStatus))) throw erroDinheiro('devolucao');
    if (acao === 'liberar') {
      // Só a rota parada: 2 h depois do aceite, sem nenhuma corrida. Senão a loja tiraria quem já está entregando.
      if (agora - inicioColetaMs(rota) < ROTA_PARADA_MS || pedidos.some((p) => p.estado === 'entregue' || p.estado === 'devolvido' || p.dados.corridaIniciadaEm)) throw erroDinheiro('em_andamento');
      const quem = livro.entregadorId;
      await soltarRotaServer(lojaUid, rotaId, livro);
      await avisarServer(quem, { tipo: 'rota_liberada', titulo: 'Rota removida', mensagem: `A loja liberou a rota #${rotaId} por falta de andamento.`, rotaId });
      return { ok: true };
    }
    // Com pacote na mão a rota não volta para a lista: só dá para desistir antes de coletar.
    if (rota.coletaConfirmada === true || pedidos.some((p) => ['entregue', 'devolvido'].includes(p.estado) || p.dados.retiradaConfirmada === true)) throw erroDinheiro('coletado');
    await soltarRotaServer(lojaUid, rotaId, livro);
    const falta = await registrarFaltaServer(eu, lojaUid, rotaId, 'desistiu');
    await avisarServer(lojaUid, { tipo: 'rota_desistencia', titulo: 'Entregador desistiu', mensagem: `Rota #${rotaId} voltou para a lista.`, rotaId });
    return { ok: true, falta: falta.n, pausadoAte: falta.ate, texto: falta.texto };
  }

  // Daqui para baixo a ação é de um pedido da rota.
  const item = livro.pacotes[pacoteId];
  if (!item) throw erroDinheiro('nao_e_sua');
  if (item.estado) throw erroDinheiro(item.estado);
  const { dados: pacote } = await resolverEnvioLojista(lojaUid, pacoteId);
  if (!pacote) throw erroDinheiro('nao_e_sua');
  const nome = textoLimpo(pacote.destinatario || 'Cliente', 60);
  const reversa = pacote.tipoFluxo === 'coleta_reversa';
  const espera = pacote.esperaEntrega || {};
  const noPublico = db.ref(`${publico}/pacotes/${pacoteId}`);

  // A loja confirma que o pacote volta; o próximo passo é pagar o frete de volta.
  if (acao === 'confirmar-devolucao') {
    if (pacote.devolucaoStatus === 'DEVOLUCAO_CONFIRMADA' || pacote.devolucaoStatus === 'DEVOLUCAO_PIX_PAGO') return { ok: true };
    if (pacote.devolucaoStatus !== 'DEVOLUCAO_SOLICITADA') throw erroDinheiro('situacao');
    await syncEnvioFields(lojaUid, pacoteId, { devolucaoStatus: 'DEVOLUCAO_CONFIRMADA', devolucaoConfirmadaEm: agora });
    return { ok: true, em: agora };
  }
  if (!reversa && rota.coletaConfirmada !== true) throw erroDinheiro('sem_coleta');

  if (acao === 'corrida') {
    if (pacote.devolucaoStatus) throw erroDinheiro('devolucao');
    // Uma corrida por vez: as outras que ainda não chegaram ao cliente voltam a esperar.
    await Promise.all(livro.ids.filter((id) => id !== pacoteId && !livro.pacotes[id]?.estado).map(async (id) => {
      const outro = (await resolverEnvioLojista(lojaUid, id)).dados;
      if (!outro || outro.esperaEntrega?.chegouEm || outro.devolucaoStatus) return;
      if (outro.corridaIniciadaEm) await syncEnvioFields(lojaUid, id, { corridaIniciadaEm: null });
      await db.ref(`${publico}/pacotes/${id}/aCaminhoEm`).remove();
    }));
    if (reversa && !pacote.retiradaConfirmada) {
      await noPublico.update({ aCaminhoEm: agora });
      if (idValido(String(pacote.tokenRastreio || ''))) await db.ref(linkVeiculo(pacote.tokenRastreio)).set(await lerQuemEntregaServer(eu));
      return { ok: true, em: agora }; }
    if (pacote.corridaIniciadaEm) return { ok: true, em: Number(pacote.corridaIniciadaEm) };
    await syncEnvioFields(lojaUid, pacoteId, { corridaIniciadaEm: agora });
    if (!reversa) await noPublico.update({ aCaminhoEm: agora });
    const semCodigo = !reversa && (await db.ref('recursosConfig/codigoEntrega').once('value')).val() === false;
    const codigo = semCodigo ? '' : String(pacote.codigoConfirmacaoEntrega || '');
    await avisarServer(lojaUid, reversa
      ? { tipo: 'corrida_iniciada', titulo: 'Devolução a caminho', mensagem: `Pacote de ${nome}. Código: ${codigo}. Passe ao receber.`, rotaId }
      : { tipo: 'corrida_iniciada', titulo: 'Entrega iniciada', mensagem: `Pedido de ${nome} a caminho.${codigo ? ` Código do cliente: ${codigo}.` : ''}`, rotaId });
    return { ok: true, em: agora };
  }
  if (acao === 'cancelar-corrida') {
    if (espera.chegouEm) throw erroDinheiro('chegou');
    if (espera.esperaStatus === 'pago' || espera.subirStatus === 'pago' || pacote.cobrancaEntrega?.status === 'pago') throw erroDinheiro('ja_pago');
    await syncEnvioFields(lojaUid, pacoteId, { corridaIniciadaEm: null });
    await noPublico.update({ aCaminhoEm: null, entregadorChegou: false, subirStatus: null, codigoLiberado: null });
    return { ok: true };
  }
  if (acao === 'retirada') {
    if (!reversa) throw erroDinheiro('situacao');
    if (pacote.retiradaConfirmada) return { ok: true, em: Number(pacote.retiradaConfirmadaEm) || agora };
    await conferirCodigoServer(rotaId, `r-${pacoteId}`, body.codigo, pacote.codigoConfirmacaoRetirada);
    await syncEnvioFields(lojaUid, pacoteId, { retiradaConfirmada: true, retiradaConfirmadaEm: agora, 'provaGps/retirada': provaGps(rota) });
    await noPublico.update({ retiradaConfirmada: true, aCaminhoEm: null });
    await avisarServer(lojaUid, { tipo: 'retirada_confirmada', titulo: 'Pacote retirado', mensagem: `${nomeEnt} retirou o pacote de ${nome}.`, rotaId });
    return { ok: true, em: agora };
  }
  if (acao === 'porta') {
    const novo = body.aceitar === true ? 'aceito' : 'recusado';
    let antes = '';
    const r = await noPublico.transaction((x) => { if (!x) return x; antes = String(x.subirStatus || ''); return antes === 'pendente' ? { ...x, subirStatus: novo } : undefined; });
    if (!r.committed) throw erroDinheiro('respondido', { subirStatus: antes });
    await syncEnvioFields(lojaUid, pacoteId, { 'esperaEntrega/subirStatus': novo, 'esperaEntrega/subirRespondidoEm': agora });
    return { ok: true, subirStatus: novo };
  }
  // Portaria: o entregador avisa, a loja corrige o endereço e autoriza. O pedido continua na rota.
  if (acao === 'portaria') {
    if (reversa) throw erroDinheiro('situacao');
    if (pacote.devolucaoStatus) throw erroDinheiro('ja_registrado');
    if (!espera.chegouEm) throw erroDinheiro('nao_chegou');
    const antes = pacote.portariaAviso;
    const obs = textoLimpo(body.obs, 120);
    const aviso = { em: agora, obs };
    await syncEnvioFields(lojaUid, pacoteId, { portariaAviso: aviso });
    await noPublico.update({ portariaAvisoEm: agora });
    if (!antes || antes.obs !== obs || agora - Number(antes.em || 0) > 120000) await avisarServer(lojaUid, { tipo: 'portaria_aviso', titulo: 'Entregador na portaria', mensagem: `Pedido de ${nome}.${obs ? ` ${obs}` : ''}`, rotaId });
    return { ok: true, aviso };
  }
  if (acao === 'tem-portaria') {
    if (reversa) throw erroDinheiro('situacao');
    if (pacote.portaria !== true) {
      await syncEnvioFields(lojaUid, pacoteId, { portaria: true });
      // O cliente que já tinha respondido escolhe de novo, agora com a portaria.
      await noPublico.transaction((x) => (x ? { ...x, portaria: true, ...(x.subirStatus === 'dispensado' && !x.portariaOk ? { subirStatus: null, codigoLiberado: null } : {}) } : x));
      // Fica certo para o próximo pedido, se o cadastro ainda é o mesmo endereço.
      const cli = idValido(String(pacote.clienteId || '')) ? db.ref(`usuarios/${lojaUid}/clientes/${pacote.clienteId}`) : null;
      if (cli && (await cli.once('value')).exists()) await cli.update({ portaria: true });
      // Corrigiu antes de a taxa começar: o tempo grátis passa a ser o da portaria. Depois, a taxa que já corre fica.
      if (espera.chegouEm && !esperaMinutosTaxa(espera, agora)) await marcarEsperaServer(lojaUid, rotaId, pacoteId, { graceMin: PORTARIA_LIVRE_MIN });
      await avisarServer(livro.entregadorId, { tipo: 'portaria_corrigida', titulo: 'Tem portaria', mensagem: `A loja corrigiu o endereço de ${nome}.`, rotaId });
    }
    return { ok: true };
  }
  if (acao === 'portaria-ok') {
    const motivo = await autorizarPortariaServer({ lojaUid, rotaId, pacoteId, pacote, por: 'loja', agora });
    if (motivo) throw erroDinheiro(motivo);
    await avisarServer(livro.entregadorId, { tipo: 'portaria_autorizada', titulo: 'Deixar na portaria', mensagem: `A loja autorizou. Pedido de ${nome}.`, rotaId });
    return { ok: true, portariaOk: { por: 'loja', em: agora } };
  }
  if (acao === 'portaria-recebido') {
    if (!pacote.portariaOk) throw erroDinheiro('sem_autorizacao');
    if (pacote.devolucaoStatus) throw erroDinheiro('ja_registrado');
    const quem = textoLimpo(body.nome, 60);
    if (quem.length < 2) throw erroDinheiro('nome');
    if (!pacote.fotoEntrega?.url || Number(pacote.fotoEntrega.em) < Number(espera.chegouEm)) throw erroDinheiro('foto');
    const pend = await calcularPendenciasCliente(lojaUid, pacoteId);
    if (!pend || pend.valorTotal > 0) throw erroDinheiro('taxa', { valor: pend?.valorTotal || 0 });
    const recebidoPor = { nome: quem, em: agora, por: pacote.portariaOk.por };
    await syncEnvioFields(lojaUid, pacoteId, { recebidoPor });
    if (idValido(String(pacote.tokenRastreio || ''))) await db.ref(`rastreioToken/${pacote.tokenRastreio}/privado/recebidoPor`).set(recebidoPor);
    return { ok: true, codigo: String(pacote.codigoConfirmacaoEntrega || ''), recebidoPor };
  }
  // Ausência tem regra própria (tempo de espera, aviso, chat e ligação): ver presencaEntrega.
  if (acao === 'nao-entregue') {
    const motivo = String(body.motivo || '');
    if (!MOTIVOS_NAO_ENTREGUE.includes(motivo)) throw erroDinheiro('invalido');
    const detalhe = textoLimpo(body.detalhe, 300);
    if (motivo === 'outro' && !detalhe) throw erroDinheiro('invalido');
    if (pacote.devolucaoStatus) throw erroDinheiro('ja_registrado');
    if (espera.esperaStatus === 'pago' || espera.subirStatus === 'pago' || pacote.cobrancaEntrega?.status === 'pago') throw erroDinheiro('ja_pago');
    await syncEnvioFields(lojaUid, pacoteId, { devolucaoStatus: 'DEVOLUCAO_SOLICITADA', motivoDevolucao: motivo, motivoDevolucaoDetalhe: detalhe, devolucaoSolicitadaEm: agora, 'provaGps/naoEntregue': provaGps(rota) });
    await noPublico.update({ naoEntregueEm: agora, entregadorChegou: false, aCaminhoEm: null });
    await avisarServer(lojaUid, { tipo: 'devolucao_solicitada', titulo: 'Entrega não realizada', mensagem: `Pedido de ${nome}. Confirme a devolução.`, rotaId });
    return { ok: true, em: agora };
  }
  throw erroDinheiro('invalido');
}

// Conversa da loja com o entregador da rota. Cada um tem a própria cópia e só o servidor grava nas duas.
async function chatRotaServer(requester, body) {
  const eu = requester.uid;
  const [lojaUid, rotaId] = [body.lojistaUid, body.rotaId].map((v) => String(v || ''));
  if (!idValido(lojaUid) || !idValido(rotaId)) throw erroDinheiro('invalido');
  const livro = await lerLivro(lojaUid, rotaId);
  const entregadorId = String(livro?.entregadorId || '');
  if (!entregadorId || (eu !== lojaUid && eu !== entregadorId)) throw erroDinheiro('nao_e_sua');
  if (livro.creditadoEm || livro.ids.every((id) => livro.pacotes[id]?.estado)) throw erroDinheiro('encerrada');
  const texto = String(typeof body.texto === 'string' ? body.texto : '').trim().slice(0, 1000);
  const imagem = String(typeof body.imagem === 'string' ? body.imagem : '');
  if (!texto && !imagem) throw erroDinheiro('invalido');
  if (imagem && (imagem.length > 1500000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(imagem))) throw erroDinheiro('imagem');
  const em = Date.now();
  const freio = await db.ref(`chatRotaFreio/${rotaId}/${eu}`).transaction((x) => (em - Number(x?.em || 0) < 700 || Number(x?.n || 0) >= 500 ? undefined : { em, n: Number(x?.n || 0) + 1 }));
  if (!freio.committed) throw erroDinheiro('devagar');
  const ler = async (uid, c) => String((await db.ref(`usuarios/${uid}/${c}`).once('value')).val() || '');
  const [entNome, entFoto, lojaNome, lojaDono, lojaFoto] = await Promise.all([ler(entregadorId, 'nome'), ler(entregadorId, 'foto'), ler(lojaUid, 'loja'), ler(lojaUid, 'nome'), ler(lojaUid, 'foto')]);
  const chatId = `rota_${rotaId.replace(/[.#$/[\]]/g, '_')}`;
  const msgId = db.ref('chatRotaFreio').push().key;
  const sou = eu === entregadorId ? 'ENTREGADOR' : 'LOJISTA';
  const msg = { id: msgId, texto, imagemDataUrl: imagem, remetenteTipo: sou, remetenteId: eu, criadoEm: em };
  const meta = { rotaId, entregadorId, entregadorNome: entNome || 'Entregador', entregadorFoto: entFoto, lojistaId: lojaUid, lojistaNome: lojaNome || lojaDono || 'Lojista', lojistaFoto: lojaFoto, ultimaMensagemTexto: texto || '[imagem]', ultimaMensagemEm: em, atualizadoEm: em };
  const updates = {};
  for (const uid of [lojaUid, entregadorId]) {
    const base = `usuarios/${uid}/chats/${chatId}`;
    updates[`${base}/mensagens/${msgId}`] = msg;
    Object.entries({ ...meta, lidoEm: uid === eu ? em : 0 }).forEach(([k, v]) => { updates[`${base}/meta/${k}`] = v; });
  }
  await db.ref().update(updates);
  await avisarServer(eu === lojaUid ? entregadorId : lojaUid, { tipo: 'chat_mensagem', titulo: `Mensagem de ${eu === lojaUid ? meta.lojistaNome : meta.entregadorNome}`, mensagem: texto.slice(0, 200) || 'Enviou uma imagem.', rotaId });
  return { ok: true, id: msgId, em };
}

// ===== [PÁGINA PÚBLICA DE ROTAS] (dono, 31/12/2026) =====
// Aberta a quem não tem conta: total de rotas livres e algumas delas, só com bairros, distância e valor.
// Nunca devolve loja, endereço, cliente nem localização. Uma leitura por minuto atende todas as visitas.
const ROTAS_PUBLICAS_QTD = 6;
const rotasPublicasMemo = { em: 0, dados: null, lendo: null };
function rotaPublica(rotaId, rota, entrada) {
  const lista = (x) => (Array.isArray(x) ? x : Object.values(x || {}));
  const ids = lista(rota.pacoteIds || rota.pacotes).map((p) => String(p?.id || p || '')).filter(Boolean);
  const soltos = { ...(entrada.pacotesRaiz || {}), ...(entrada.pacotesNovo || {}) };
  const historico = {};
  Object.values(entrada.clientes || {}).forEach((c) => lista(c?.historico).forEach((h) => { if (h?.id) historico[h.id] = { ...h, bairroDestino: h.bairroDestino || c.bairro }; }));
  const pacotes = ids.map((id) => soltos[id] || historico[id]).filter(Boolean);
  const texto = (v) => textoLimpo(v, 40);
  const loja = rota.coletaLocal || entrada.perfil?.endereco || {};
  const cidade = texto(loja.cidade || entrada.perfil?.endereco?.cidade);
  const daLoja = texto(loja.bairro) || cidade;
  const ultimo = pacotes[pacotes.length - 1] || {};
  const doCliente = texto(ultimo.bairroDestino) || texto(ultimo.cidadeDestino || ultimo.cidade);
  const reversa = pacotes.some((p) => p.tipoFluxo === 'coleta_reversa');
  const soma = (c) => pacotes.reduce((n, p) => n + (Number(p[c]) || 0), 0);
  const enderecos = new Set(pacotes.map((p) => String(p.destinoEndereco || p.destino || '').trim()).filter(Boolean));
  return {
    id: String(rotaId),
    de: reversa ? doCliente : daLoja,
    para: reversa ? daLoja : doCliente,
    cidade,
    km: Math.round((Number(rota.distanciaTotal) || soma('distanciaKm')) * 10) / 10,
    min: Math.round(Number(rota.duracaoTotal) || soma('duracaoMin')),
    paradas: enderecos.size || pacotes.length || 1,
    valor: reais(rota.totalRepasseEntregador),
    rapida: pacotes.some((p) => /flash|expresso/i.test(String(p.servico || ''))),
    coletaEm: Number(rota.coletaEm || 0)
  };
}
async function rotasPublicasServer() {
  const memo = rotasPublicasMemo;
  if (memo.dados && Date.now() - memo.em < 60000) return memo.dados;
  if (!memo.lendo) {
    memo.lendo = (async () => {
      const no = (await db.ref('marketplacePublico').once('value')).val() || {};
      const livres = [];
      Object.values(no).forEach((entrada) => Object.entries(entrada?.rotas || {}).forEach(([id, rota]) => {
        if (rota?.status !== 'BUSCANDO' || rota.entregadorId || rota.aceitoPor) return;
        livres.push({ em: Number(rota.criadoEm || 0), r: rotaPublica(id, rota, entrada) });
      }));
      const porCidade = {};
      livres.forEach(({ r }) => { if (r.cidade) porCidade[r.cidade] = (porCidade[r.cidade] || 0) + 1; });
      memo.dados = {
        total: livres.length,
        cidades: Object.keys(porCidade).sort((x, y) => porCidade[y] - porCidade[x]),
        rotas: livres.sort((x, y) => y.em - x.em).slice(0, ROTAS_PUBLICAS_QTD).map((x) => x.r)
      };
      memo.em = Date.now();
      return memo.dados;
    })().finally(() => { memo.lendo = null; });
  }
  return memo.lendo;
}

exports.payments = onRequest({ region: PAYMENTS_REGION, timeoutSeconds: 20, maxInstances: 20, secrets: [MP_ACCESS_TOKEN], invoker: 'public' }, async (req, res) => {
  setCors(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(204).send('');
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const path = (req.path || '/').replace(/\/+$/, '') || '/';
  const rotasValidas = ['/rotas-publicas', '/avisos-aparelho', '/dados-portaria', '/contar-anuncio', '/aviso-pix', '/salvar-regras', '/reembolsar-frete', '/chat-entrega', '/fidelidade', '/reagir-anuncio', '/anuncios-loja', '/recompensas-loja', '/create-pix', '/check-pix', '/criar-pagamento-pendencias-cliente', '/checar-pagamento-pendencias-cliente', '/cancelar-escolha-pagamento-cliente', '/create-pix-devolucao', '/check-pix-devolucao', '/create-pix-quitacao-divida', '/check-pix-quitacao-divida', '/resolver-taxa-espera', '/confirmar-taxa-espera-recebida', '/confirmar-cobranca-dinheiro', '/creditar-rota-finalizada', '/admin-atualizar-status-rota', '/admin-excluir-rota', '/aceitar-rota-marketplace', '/liberar-rotas-atrasadas', '/gerar-login-cliente', '/consumir-login-cliente', '/responder-quiz-anuncio', '/codigo-admin', '/avaliar-entregador', '/trocar-moedas', '/presenca-entrega', '/completar-cadastro-cliente', '/pagar-divida-saldo', '/pagar-devolucao-saldo', '/pagar-rota-saldo', '/cancelar-pedido', '/confirmar-devolucao', '/liberar-rota', '/acao-rota', '/chat-rota', '/retirar-falta', '/solicitar-saque', '/pagar-saque', '/admin-adicionar-credito'];
  if (!rotasValidas.includes(path)) {
    return res.status(404).json({ error: 'Not found' });
  }
  // O aviso do Mercado Pago nunca é barrado: é ele que confirma o Pix.
  if (path !== '/aviso-pix' && passouDoLimite(`ip:${ipDe(req)}`, LIMITE_IP_MIN)) return muitasRequisicoes(res);
  try { await carregarRegras(); } catch (error) { logger.error('carregar_regras_error', error); if (!regrasEm) return res.status(503).json({ error: 'Tente de novo em instantes' }); }

  // Login automático do cliente final via link de rastreio (plano 2026-09-28):
  // o cliente clica no link SEM estar logado em nada ainda, então esta rota
  // não pode exigir o Bearer token que todas as outras exigem abaixo — a
  // prova de identidade aqui é o próprio loginToken (aleatório, uso único,
  // expira rápido — ver gerarLoginClienteToken). Tratada antes do bloco de
  // autenticação de propósito.
  if (path === '/consumir-login-cliente') {
    try {
      return await consumirLoginCliente(req, res);
    } catch (error) {
      logger.error('consumir_login_cliente_error', error);
      return res.status(500).json({ error: 'Internal error', message: error.message });
    }
  }

  // Mesmo motivo do bloco acima: o cliente nesta tela (link de rastreio
  // público) não está logado em nada, então estas rotas também precisam
  // rodar antes do Bearer obrigatório — a prova de identidade é o
  // rastreioToken (ver resolverRastreioTokenServer).
  if (path === '/criar-pagamento-pendencias-cliente') {
    try {
      return await criarPagamentoPendenciasCliente(req, res);
    } catch (error) {
      logger.error('criar_pagamento_pendencias_cliente_error', error);
      return res.status(500).json({ error: 'Internal error', message: error.message });
    }
  }
  if (path === '/checar-pagamento-pendencias-cliente') {
    try {
      return await checarPagamentoPendenciasCliente(req, res);
    } catch (error) {
      logger.error('checar_pagamento_pendencias_cliente_error', error);
      return res.status(500).json({ error: 'Internal error', message: error.message });
    }
  }
  if (path === '/cancelar-escolha-pagamento-cliente') {
    try {
      return await cancelarEscolhaPagamentoCliente(req, res);
    } catch (error) {
      logger.error('cancelar_escolha_pagamento_cliente_error', error);
      return res.status(500).json({ error: 'Internal error', message: error.message });
    }
  }

  if (path === '/aviso-pix') {
    try {
      return await avisoPix(req, res);
    } catch (error) {
      // Erro 500 faz o Mercado Pago avisar de novo mais tarde.
      logger.error('aviso_pix_error', error);
      return res.status(500).json({ error: 'Internal error' });
    }
  }
  if (path === '/rotas-publicas') {
    try {
      return res.status(200).json(await rotasPublicasServer());
    } catch (error) {
      logger.error('rotas_publicas_error', error);
      return res.status(500).json({ error: 'Internal error' });
    }
  }
  if (path === '/contar-anuncio') {
    try {
      return await contarAnuncio(req, res);
    } catch (error) {
      logger.error('contar_anuncio_error', error);
      return res.status(500).json({ error: 'Internal error' });
    }
  }
  if (path === '/chat-entrega' && req.body?.rastreioToken) {
    try {
      return await chatEntrega(req, res, null);
    } catch (error) {
      logger.error('chat_entrega_error', error);
      return res.status(500).json({ error: 'Internal error' });
    }
  }
  if (path === '/presenca-entrega' && req.body?.rastreioToken) {
    try {
      return await presencaEntrega(req, res, null);
    } catch (error) {
      logger.error('presenca_entrega_error', error);
      return res.status(500).json({ error: 'Internal error' });
    }
  }
  if (path === '/avaliar-entregador' && req.body?.rastreioToken) {
    try {
      return await avaliarEntregador(req, res, null);
    } catch (error) {
      logger.error('avaliar_entregador_error', error);
      return res.status(500).json({ error: 'Internal error', message: error.message });
    }
  }

  let ambiente = null;
  try {
    const requester = await resolveRequester(req);
    if (!requester) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (passouDoLimite(requester.uid, LIMITE_CONTA_MIN)) return muitasRequisicoes(res);

    // Conta suspensa termina o que já começou, mas não começa nada novo nem saca.
    if (PARADO_SE_SUSPENSO.has(path) && (await db.ref(`usuarios/${requester.uid}/status`).once('value')).val() === 'suspenso') {
      return res.status(403).json({ error: 'Conta suspensa', motivo: 'suspensa' });
    }

    if (path === '/gerar-login-cliente') {
      return await gerarLoginCliente(req, res, requester);
    }
    if (path === '/avisos-aparelho') {
      return await require('./avisos').aparelho(req, res, requester, { db });
    }
    // ===== Dinheiro (segurança 1): ver [LIVRO-CAIXA DAS ROTAS] =====
    if (path === '/pagar-rota-saldo') {
      return res.status(200).json(await pagarRotaSaldoServer(requester.uid, req.body || {}));
    }
    if (path === '/cancelar-pedido') {
      const envioId = String(req.body?.envioId || '');
      if (!idValido(envioId)) throw erroDinheiro('invalido');
      // O console exclui em nome da loja: o frete volta inteiro, sem taxa.
      const dono = String(req.body?.lojistaUid || requester.uid);
      if (dono !== requester.uid && (!idValido(dono) || !(await requesterEhMasterOuAdmin(requester)))) return res.status(403).json({ error: 'Só o administrador', motivo: 'permissao' });
      return res.status(200).json({ ok: true, ...(await cancelarPedidoServer(dono, envioId, textoLimpo(req.body?.motivo, 60), dono !== requester.uid)) });
    }
    if (path === '/solicitar-saque') {
      return res.status(200).json(await solicitarSaqueServer(requester.uid, req.body?.valor));
    }
    if (path === '/pagar-saque' || path === '/admin-adicionar-credito' || path === '/salvar-regras' || path === '/reembolsar-frete') {
      if (!(await requesterEhMasterOuAdmin(requester))) return res.status(403).json({ error: 'Só o administrador', motivo: 'permissao' });
      return res.status(200).json(await ({ '/pagar-saque': pagarSaqueServer, '/admin-adicionar-credito': adicionarCreditoServer, '/salvar-regras': salvarRegraServer, '/reembolsar-frete': reembolsarFreteServer }[path])(requester, req.body || {}));
    }
    // Coleta, corrida, foto, problema, desistência...: ver [AÇÕES DA ROTA].
    if (path === '/dados-portaria') {
      return res.status(200).json(await dadosPortariaServer(requester, req.body || {}));
    }
    if (path === '/acao-rota') {
      return res.status(200).json(await acaoRotaServer(requester, req.body || {}));
    }
    // A loja libera a rota parada, ou o próprio entregador desiste: outro pode aceitar.
    if (path === '/liberar-rota') {
      const lojaUid = String(req.body?.lojistaUid || '');
      return res.status(200).json(await acaoRotaServer(requester, { ...req.body, acao: requester.uid === lojaUid ? 'liberar' : 'desistir' }));
    }
    if (path === '/chat-rota') {
      return res.status(200).json(await chatRotaServer(requester, req.body || {}));
    }
    if (path === '/retirar-falta') {
      if (!(await requesterEhMasterOuAdmin(requester))) return res.status(403).json({ error: 'Só o administrador', motivo: 'permissao' });
      return res.status(200).json(await retirarFaltaServer(requester, req.body || {}));
    }
    // O pacote voltou para a loja: só com o frete de volta pago e o código que a loja recebeu.
    if (path === '/confirmar-devolucao') {
      const [lojaUid, rotaId, envioId] = [req.body?.tenantId, req.body?.rotaId, req.body?.envioId].map((v) => String(v || ''));
      const livro = await lerLivro(lojaUid, rotaId);
      const item = idValido(envioId) ? livro?.pacotes?.[envioId] : null;
      if (!item || livro.entregadorId !== requester.uid) return res.status(403).json({ error: 'Esta rota não é sua', motivo: 'permissao' });
      if (!item.volta) throw erroDinheiro('situacao');
      if (item.estado !== 'devolvido') await conferirCodigoServer(rotaId, `d-${envioId}`, req.body?.codigo, item.volta.codigo);
      if (item.estado && item.estado !== 'devolvido') throw erroDinheiro('situacao');
      const agora = Date.now();
      // Só quem fecha o pedido limpa os campos: repetir a chamada não mexe em um pedido que já saiu em outra rota.
      if (await fecharPedidoLivro(lojaUid, rotaId, envioId, 'devolvido')) {
        await syncEnvioFields(lojaUid, envioId, { devolucaoStatus: 'DEVOLVIDO', devolvidoEm: agora, status: 'PACOTE_NOVO', statusRaw: 'PACOTE_NOVO', rotaId: null });
        await db.ref(`rastreioPublico/${rotaId}/pacotes/${envioId}`).update({ status: 'DEVOLVIDO', devolvidoEm: agora }).catch(() => {});
      }
      return res.status(200).json({ ok: true, devolvidoEm: agora, ...(await finalizarRotaServer(lojaUid, rotaId)) });
    }
    if (path === '/presenca-entrega') {
      return await presencaEntrega(req, res, requester);
    }
    if (path === '/completar-cadastro-cliente') {
      return await completarCadastroCliente(req, res, requester);
    }
    if (path === '/avaliar-entregador') {
      return await avaliarEntregador(req, res, requester);
    }
    if (path === '/chat-entrega') {
      return await chatEntrega(req, res, requester);
    }
    if (path === '/codigo-admin') {
      return await codigoAdmin(req, res, requester);
    }
    if (path === '/trocar-moedas') {
      return await trocarMoedas(req, res, requester);
    }
    if (path === '/fidelidade') {
      return await fidelidade(req, res, requester);
    }
    if (path === '/reagir-anuncio') {
      return await reagirAnuncio(req, res, requester);
    }
    if (path === '/anuncios-loja') {
      return await anunciosLoja(req, res, requester);
    }
    if (path === '/recompensas-loja') {
      return await recompensasLoja(req, res, requester);
    }
    if (path === '/responder-quiz-anuncio') {
      return await responderQuizAnuncio(req, res, requester);
    }

    const token = MP_ACCESS_TOKEN.value();
    if (!token) {
      return res.status(500).json({ error: 'MP_ACCESS_TOKEN não configurado no servidor' });
    }
    ambiente = ambienteDoTokenMp(token);

    if (path === '/create-pix') {
      const { tenantId, rotaId, envioIds } = req.body || {};
      if (!tenantId || !rotaId || !Array.isArray(envioIds) || !envioIds.length) {
        return res.status(400).json({ error: 'Missing required fields', required: ['tenantId', 'rotaId', 'envioIds[]'] });
      }

      const allowed = await canAccessTenant(requester, tenantId);
      if (!allowed) {
        return res.status(403).json({ error: 'Forbidden tenant access' });
      }

      // Valor conferido no servidor e congelado aqui: mudar o pedido depois não muda o que foi pago.
      const prep = await prepararRotaServer(String(tenantId), req.body);
      const total = prep.total;

      const usuarioSnap = await db.ref(`usuarios/${tenantId}`).once('value');
      const usuario = usuarioSnap.val() || {};
      const nomeCompleto = String(usuario?.nome || 'Lojista Flech').trim() || 'Lojista Flech';
      const [firstName, ...restoNome] = nomeCompleto.split(' ');
      const lastName = restoNome.join(' ') || 'Flech';
      const payerEmail = String(usuario?.email || requester.email || 'pagador@flex.app');

      const mpData = await criarPagamentoPixMp(token, {
        valor: total,
        descricao: `Flech Rota ${rotaId} (${envioIds.length} pacote(s))`,
        payerEmail,
        payerFirstName: firstName || 'Lojista',
        payerLastName: lastName,
        externalReference: rotaId,
        idempotencyKey: `${tenantId}-${rotaId}-${Date.now()}`
      });

      const tx = mpData?.point_of_interaction?.transaction_data || {};
      const pixCode = tx.qr_code || '';
      if (!pixCode) {
        return res.status(502).json({ error: 'Mercado Pago não retornou código Pix Copia e Cola' });
      }

      const paymentId = String(mpData?.id || '');
      await db.ref(`mp_payments/${paymentId}`).set({
        tenantId,
        rotaId,
        envioIds,
        prep,
        total,
        ambiente,
        criadoEm: Date.now()
      });

      return res.status(200).json({
        paymentId,
        status: mpData?.status || 'pending',
        statusDetail: mpData?.status_detail || '',
        pixCode,
        ticketUrl: tx.ticket_url || '',
        qrCodeBase64: tx.qr_code_base64 || '',
        totalFrete: total,
        ambiente
      });
    }

    // Devolucao: entrega falhou (cliente nao pagou, ausente, endereco errado,
    // recusou, etc), entregador leva o pacote de volta pra loja. O entregador
    // recebe o frete normal da rota de qualquer forma (ver creditarCarteiraEntregadorRotaFinalizada
    // no frontend); esta cobranca aqui e um EXTRA que o LOJISTA paga pelo frete
    // da viagem de volta, cobrado na hora via Pix (payer = lojista, igual o
    // pagamento de rota), creditado direto no saldo do entregador quando aprovado.
    // Ver project-flexa-cobranca-entrega-dinheiro.
    if (path === '/create-pix-devolucao') {
      const { tenantId, rotaId, envioId } = req.body || {};
      if (!tenantId || !rotaId || !envioId) {
        return res.status(400).json({ error: 'Missing required fields', required: ['tenantId', 'rotaId', 'envioId'] });
      }

      const rotaSnap = await db.ref(`usuarios/${tenantId}/rotas/${rotaId}`).once('value');
      const rota = rotaSnap.val();
      if (!rota) {
        return res.status(404).json({ error: 'Rota não encontrada' });
      }
      const livro = await lerLivro(tenantId, rotaId);
      const itemLivro = idValido(String(envioId)) ? livro?.pacotes?.[envioId] : null;
      const entregadorId = String(livro?.entregadorId || '');
      if (!itemLivro || !entregadorId) return res.status(422).json({ error: 'Esta rota não tem pagamento registrado', motivo: 'sem_pagamento' });
      if (itemLivro.volta) return res.status(409).json({ error: 'Este frete já foi pago', motivo: 'situacao' });
      const isEntregadorDaRota = Boolean(entregadorId) && requester.uid === entregadorId;
      const allowed = isEntregadorDaRota || await canAccessTenant(requester, tenantId);
      if (!allowed) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const { dados: pacote, path: pacotePath } = await resolverEnvioLojista(tenantId, envioId);
      if (!pacote || pacote.devolucaoStatus !== 'DEVOLUCAO_CONFIRMADA') {
        return res.status(422).json({ error: 'Envio sem devolução confirmada pelo lojista' });
      }

      const valorFreteVolta = Number(itemLivro.frete);
      if (!Number.isFinite(valorFreteVolta) || valorFreteVolta <= 0) {
        return res.status(422).json({ error: 'Frete do envio inválido para cobrança de devolução' });
      }

      const usuarioSnap = await db.ref(`usuarios/${tenantId}`).once('value');
      const usuario = usuarioSnap.val() || {};
      const nomeLojista = String(usuario?.nome || 'Lojista Flech').trim() || 'Lojista Flech';
      const [firstNameLojista, ...restoNomeLojista] = nomeLojista.split(' ');
      const lastNameLojista = restoNomeLojista.join(' ') || 'Flech';
      const payerEmailLojista = String(usuario?.email || requester.email || 'pagador@flex.app');

      const mpData = await criarPagamentoPixMp(token, {
        valor: valorFreteVolta,
        descricao: `Flech - frete de devolução (pedido ${envioId})`,
        payerEmail: payerEmailLojista,
        payerFirstName: firstNameLojista || 'Lojista',
        payerLastName: lastNameLojista,
        externalReference: `devolucao:${rotaId}:${envioId}`,
        idempotencyKey: `${tenantId}-${rotaId}-${envioId}-devolucao-${Date.now()}`
      });

      const tx = mpData?.point_of_interaction?.transaction_data || {};
      const pixCode = tx.qr_code || '';
      if (!pixCode) {
        return res.status(502).json({ error: 'Mercado Pago não retornou código Pix Copia e Cola' });
      }

      const paymentId = String(mpData?.id || '');
      await db.ref(`mp_payments/${paymentId}`).set({
        tenantId,
        rotaId,
        envioId,
        entregadorId,
        tipo: 'devolucao_frete',
        total: valorFreteVolta,
        ambiente,
        criadoEm: Date.now()
      });
      await db.ref(`${pacotePath}/devolucaoPixPaymentId`).set(paymentId);

      return res.status(200).json({
        paymentId,
        status: mpData?.status || 'pending',
        statusDetail: mpData?.status_detail || '',
        pixCode,
        ticketUrl: tx.ticket_url || '',
        qrCodeBase64: tx.qr_code_base64 || '',
        valor: valorFreteVolta,
        ambiente
      });
    }

    if (path === '/check-pix-devolucao') {
      const { tenantId, paymentId } = req.body || {};
      if (!tenantId || !paymentId) {
        return res.status(400).json({ error: 'Missing required fields', required: ['tenantId', 'paymentId'] });
      }

      const registroSnap = await db.ref(`mp_payments/${paymentId}`).once('value');
      const registro = registroSnap.val();
      if (!registro || String(registro.tenantId) !== String(tenantId) || registro.tipo !== 'devolucao_frete') {
        return res.status(404).json({ error: 'Pagamento não encontrado para este tenant' });
      }

      const isEntregadorDoPagamento = Boolean(registro.entregadorId) && requester.uid === registro.entregadorId;
      const allowed = isEntregadorDoPagamento || await canAccessTenant(requester, tenantId);
      if (!allowed) {
        return res.status(403).json({ error: 'Forbidden tenant access' });
      }

      const simulado = ambiente === 'teste' && req.body?.simular === true;
      const data = simulado ? { status: 'approved' } : await consultarPagamentoPixMp(token, paymentId);
      const statusPagamento = data?.status || 'pending';
      let codigo = '';

      if (statusPagamento === 'approved') {
        codigo = await confirmarVoltaPix(paymentId, registro, simulado);
      }

      return res.status(200).json({
        paymentId,
        status: statusPagamento,
        statusDetail: data?.status_detail || '',
        ...(codigo && requester.uid === tenantId ? { codigo } : {}),
        ambiente
      });
    }

    // Quitação da dívida em dinheiro do entregador (ver financeiro/divida no
    // frontend, ajustarDividaUsuario) — o entregador paga a própria dívida via
    // Pix pra sair do bloqueio de 5 dias (entregadorBloqueadoPorDividaAtrasada).
    // Sem isso não existia NENHUM jeito de sair do bloqueio, já que ele impede
    // aceitar rota nova — inclusive as que poderiam gerar frete suficiente pra
    // liquidar automaticamente. Pedido do dono, 2026-09-18.
    if (path === '/create-pix-quitacao-divida') {
      const uidEntregador = requester.uid;

      // valor sempre recalculado a partir da dívida persistida, nunca do que o app mandar
      const dividaSnap = await db.ref(`usuarios/${uidEntregador}/financeiro/divida`).once('value');
      const divida = Number(dividaSnap.val() || 0);
      if (!Number.isFinite(divida) || divida <= 0) {
        return res.status(422).json({ error: 'Nenhuma dívida pendente para quitar' });
      }

      const usuarioSnap = await db.ref(`usuarios/${uidEntregador}`).once('value');
      const usuario = usuarioSnap.val() || {};
      const nomeCompleto = String(usuario?.nome || 'Entregador Flech').trim() || 'Entregador Flech';
      const [firstName, ...restoNome] = nomeCompleto.split(' ');
      const lastName = restoNome.join(' ') || 'Flech';
      const payerEmail = String(usuario?.email || requester.email || 'pagador@flex.app');

      const mpData = await criarPagamentoPixMp(token, {
        valor: divida,
        descricao: 'Flech - quitação de dívida em dinheiro',
        payerEmail,
        payerFirstName: firstName || 'Entregador',
        payerLastName: lastName,
        externalReference: `quitacao:${uidEntregador}`,
        idempotencyKey: `${uidEntregador}-quitacao-${Date.now()}`
      });

      const tx = mpData?.point_of_interaction?.transaction_data || {};
      const pixCode = tx.qr_code || '';
      if (!pixCode) {
        return res.status(502).json({ error: 'Mercado Pago não retornou código Pix Copia e Cola' });
      }

      const paymentId = String(mpData?.id || '');
      await db.ref(`mp_payments/${paymentId}`).set({
        entregadorId: uidEntregador,
        tipo: 'quitacao_divida',
        total: divida,
        ambiente,
        criadoEm: Date.now()
      });

      return res.status(200).json({
        paymentId,
        status: mpData?.status || 'pending',
        statusDetail: mpData?.status_detail || '',
        pixCode,
        ticketUrl: tx.ticket_url || '',
        qrCodeBase64: tx.qr_code_base64 || '',
        valor: divida,
        ambiente
      });
    }

    if (path === '/check-pix-quitacao-divida') {
      const { paymentId } = req.body || {};
      if (!paymentId) {
        return res.status(400).json({ error: 'Missing required fields', required: ['paymentId'] });
      }

      const registroSnap = await db.ref(`mp_payments/${paymentId}`).once('value');
      const registro = registroSnap.val();
      if (!registro || registro.tipo !== 'quitacao_divida' || registro.entregadorId !== requester.uid) {
        return res.status(404).json({ error: 'Pagamento não encontrado' });
      }

      const data = ambiente === 'teste' && req.body?.simular === true ? { status: 'approved' } : await consultarPagamentoPixMp(token, paymentId);
      const statusPagamento = data?.status || 'pending';

      if (statusPagamento === 'approved') await confirmarQuitacaoPix(paymentId, registro);

      return res.status(200).json({
        paymentId,
        status: statusPagamento,
        statusDetail: data?.status_detail || '',
        ambiente
      });
    }

    // A loja paga o frete de volta com o saldo dela: sai da loja, entra no entregador e libera o
    // código, tudo aqui. No navegador o entregador não recebia (a loja não grava o saldo dele).
    if (path === '/pagar-devolucao-saldo') {
      const lojistaUid = requester.uid;
      const rotaId = String(req.body?.rotaId || '');
      const envioId = String(req.body?.envioId || '');
      if ([rotaId, envioId].some((v) => !v || v.length > 128 || /[.#$/[\]]/.test(v))) return res.status(400).json({ error: 'Pedido inválido', motivo: 'invalido' });
      const livro = await lerLivro(lojistaUid, rotaId);
      const item = livro?.pacotes?.[envioId];
      const { dados: pacote } = await resolverEnvioLojista(lojistaUid, envioId);
      if (!item || !livro.entregadorId || !pacote) return res.status(404).json({ error: 'Pedido não encontrado nesta rota', motivo: 'indisponivel' });
      if (item.volta || pacote.devolucaoStatus !== 'DEVOLUCAO_CONFIRMADA') return res.status(409).json({ error: 'Esta devolução já foi paga ou ainda não foi confirmada', motivo: 'situacao' });
      const valor = reais(item.frete);
      const saiu = await debitarSaldoLivreServer(lojistaUid, valor, true);
      if (saiu < valor) return res.status(422).json({ error: 'Saldo insuficiente', motivo: 'saldo', valor });
      // Toque duplo, ou Pix aprovado ao mesmo tempo: só o primeiro vale, o outro devolve o débito.
      const volta = await pagarVoltaServer(lojistaUid, rotaId, envioId, valor, true);
      if (!volta?.novo) {
        await ajustarSaldoUsuarioServer(lojistaUid, valor);
        return res.status(409).json({ error: 'Este frete já foi pago', motivo: 'situacao' });
      }
      await extratoServer(lojistaUid, { tipo: 'DEBITO', valor, descricao: `Frete de devolução pago com saldo (pedido #${envioId})` });
      return res.status(200).json({ ok: true, valor, codigo: volta.codigo });
    }

    // Paga a dívida com o saldo da carteira. Era feito no navegador; no servidor a loja recebe junto.
    if (path === '/pagar-divida-saldo') {
      const uid = requester.uid;
      const divida = reais((await db.ref(`usuarios/${uid}/financeiro/divida`).once('value')).val());
      if (divida <= 0) return res.status(422).json({ error: 'Nenhuma dívida pendente para quitar', motivo: 'sem_divida' });
      const saiu = await debitarSaldoLivreServer(uid, divida, true);
      if (saiu < divida) return res.status(422).json({ error: 'Saldo insuficiente', motivo: 'saldo' });
      await abaterDividaServer(uid, divida);
      await extratoServer(uid, { tipo: 'DEBITO_DIVIDA', valor: divida, descricao: 'Dívida quitada com saldo da carteira' });
      return res.status(200).json({ ok: true, valor: divida });
    }

    // Taxa de espera/entrega na porta (pedido do dono, 2026-10-04; revisto
    // 2026-10-08): o entregador nunca negocia dinheiro pra essas duas
    // sozinho — só existem via Pix (gerado pela tela do cliente, sozinhas
    // ou junto da cobrança do pedido, ver /criar-pagamento-pendencias-cliente),
    // ficam RETIDAS até aprovar e só viram saldo gastável do entregador aqui,
    // no momento em que confirmarEntregaPacoteAtual já validou o código de
    // confirmação (prova que a entrega aconteceu de verdade). A ÚNICA
    // exceção é dinheiro vindo junto de uma cobrança-na-entrega que já aceita
    // espécie — nesse caso o pagamento combinado (ver
    // criarPagamentoPendenciasCliente) já marca as duas como pagas na hora,
    // sem passar por aqui. Se nunca foi paga (nem Pix nem dinheiro), o
    // entregador simplesmente não recebe por ela — sem dívida, sem pergunta.
    if (path === '/resolver-taxa-espera') {
      const { tenantId, rotaId, envioId, codigo } = req.body || {};
      if (!tenantId || !rotaId || !envioId) {
        return res.status(400).json({ error: 'Missing required fields', required: ['tenantId', 'rotaId', 'envioId'] });
      }

      const rotaSnap = await db.ref(`usuarios/${tenantId}/rotas/${rotaId}`).once('value');
      const rota = rotaSnap.val();
      if (!rota) {
        return res.status(404).json({ error: 'Rota não encontrada' });
      }
      // Quem está com a rota é quem o servidor registrou no aceite, não o que está gravado em "rotas".
      const livro = await lerLivro(tenantId, rotaId);
      const entregadorId = String(livro ? livro.entregadorId || '' : rota.entregadorId || rota.aceitoPor || '');
      if (!entregadorId || requester.uid !== entregadorId) {
        return res.status(403).json({ error: 'Só o entregador desta rota pode resolver a taxa' });
      }
      const estadoLivro = idValido(String(envioId)) ? livro?.pacotes?.[envioId]?.estado : '';
      if (livro && !livro.pacotes?.[envioId]) return res.status(404).json({ error: 'Envio não encontrado nesta rota' });
      if (estadoLivro === 'cancelado' || estadoLivro === 'devolvido') return res.status(409).json({ error: estadoLivro, motivo: estadoLivro });

      const { dados: pacote } = await resolverEnvioLojista(tenantId, envioId);
      if (!pacote) {
        return res.status(404).json({ error: 'Envio não encontrado' });
      }

      // Sem o código da loja na coleta não há entrega.
      if (pacote.tipoFluxo !== 'coleta_reversa' && rota.coletaConfirmada !== true) return res.status(409).json({ error: 'sem_coleta', motivo: 'sem_coleta' });

      // Sem a taxa paga não há entrega, e o código que vale é o do servidor (dono, 28/12).
      if (estadoLivro !== 'entregue') {
        const reversa = pacote.tipoFluxo === 'coleta_reversa';
        const pend = reversa ? null : await calcularPendenciasCliente(tenantId, envioId);
        if (pend?.valorTotal > 0) return res.status(409).json({ error: 'taxa', motivo: 'taxa', valor: pend.valorTotal });
        const semCodigo = !reversa && (await db.ref('recursosConfig/codigoEntrega').once('value')).val() === false;
        if (!semCodigo) {
          if (!pacote.codigoConfirmacaoEntrega) return res.status(409).json({ error: 'codigo', motivo: 'codigo' });
          await conferirCodigoServer(rotaId, `e-${envioId}`, codigo, pacote.codigoConfirmacaoEntrega);
        }
      }

      if (livro) {
        // Cancelado pela loja neste mesmo instante: quem chegou primeiro vale.
        if (estadoLivro !== 'entregue' && !(await fecharPedidoLivro(tenantId, rotaId, envioId, 'entregue'))) return res.status(409).json({ error: 'cancelado', motivo: 'cancelado' });
        await liberarTaxasServer(tenantId, rotaId, envioId, entregadorId);
      }

      const espera = pacote.esperaEntrega || {};
      if (!espera.finalizada) {
        await syncEnvioFields(tenantId, envioId, { 'esperaEntrega/finalizada': true });
      }
      if (!livro) return res.status(200).json({ ok: true });
      const entregueEm = Number(pacote.entregueEm) || Date.now();
      if (estadoLivro !== 'entregue' || !pacote.entregueEm) {
        await syncEnvioFields(tenantId, envioId, { status: 'ENTREGUE', statusRaw: 'ENTREGUE', rotaId: String(rotaId), entregueEm, atualizadoEm: Date.now(), 'provaGps/entrega': provaGps(rota) });
        await db.ref(`rastreioPublico/${rotaId}/pacotes/${envioId}`).update({ status: 'ENTREGUE', entregueEm, aCaminhoEm: null });
        if (idValido(String(pacote.tokenRastreio || ''))) await db.ref(linkVeiculo(pacote.tokenRastreio)).remove();
      }
      const fim = await finalizarRotaServer(tenantId, rotaId);
      if (estadoLivro !== 'entregue') {
        await avisarServer(tenantId, fim.concluida
          ? { tipo: 'rota_concluida', titulo: 'Rota concluída', mensagem: `A rota #${rotaId} terminou.`, rotaId }
          : { tipo: 'pacote_entregue', titulo: 'Pacote entregue', mensagem: `O pedido de ${textoLimpo(pacote.destinatario || 'Cliente', 60)} foi entregue.`, rotaId });
      }
      return res.status(200).json({ ok: true, entregueEm, ...fim });
    }

    // Confirmação de recebimento da taxa de espera/subida (plano de
    // segurança 2026-09-27): antes o entregador confirmava direto no banco,
    // lendo só a PRÓPRIA cópia (taxasAReceber) — bastava fabricar um registro
    // com o mesmo id de uma dívida real de outro lojista pra "confirmar"
    // (limpar) uma dívida que nunca foi paga. Agora confere pela cópia
    // CANÔNICA (do lado do lojista) que quem chama é de fato o entregador
    // daquela dívida específica.
    if (path === '/confirmar-taxa-espera-recebida') {
      const { tenantId, dividaId } = req.body || {};
      if (!tenantId || !dividaId) {
        return res.status(400).json({ error: 'Missing required fields', required: ['tenantId', 'dividaId'] });
      }

      const dividaSnap = await db.ref(`usuarios/${tenantId}/dividasEntregador/${dividaId}`).once('value');
      const registro = dividaSnap.val();
      if (!registro) {
        return res.status(404).json({ error: 'Dívida não encontrada' });
      }
      if (String(registro.entregadorUid || '') !== requester.uid) {
        return res.status(403).json({ error: 'Só o entregador desta dívida pode confirmar o recebimento' });
      }
      if (registro.status === 'confirmado') {
        return res.status(200).json({ jaResolvido: true });
      }

      const agora = Date.now();
      const updates = {};
      updates[`usuarios/${tenantId}/dividasEntregador/${dividaId}/status`] = 'confirmado';
      updates[`usuarios/${tenantId}/dividasEntregador/${dividaId}/confirmadoEm`] = agora;
      updates[`usuarios/${requester.uid}/taxasAReceber/${dividaId}/status`] = 'confirmado';
      updates[`usuarios/${requester.uid}/taxasAReceber/${dividaId}/confirmadoEm`] = agora;
      await db.ref().update(updates);

      return res.status(200).json({ confirmado: true });
    }

    // Cobrança na entrega paga EM DINHEIRO (plano de segurança 2026-09-27):
    // antes o entregador reportava o valor recebido direto do navegador —
    // um cliente adulterado podia mandar qualquer valor pra marcar o pacote
    // de qualquer lojista como "pago". Agora o teto vem sempre do que está
    // persistido no servidor (calcularPendenciasCliente), nunca do que o
    // app manda.
    if (path === '/confirmar-cobranca-dinheiro') {
      const { tenantId, rotaId, envioId } = req.body || {};
      if (!tenantId || !rotaId || !envioId) {
        return res.status(400).json({ error: 'Missing required fields', required: ['tenantId', 'rotaId', 'envioId'] });
      }

      const rotaSnap = await db.ref(`usuarios/${tenantId}/rotas/${rotaId}`).once('value');
      const rota = rotaSnap.val();
      if (!rota) {
        return res.status(404).json({ error: 'Rota não encontrada' });
      }
      const livro = await lerLivro(tenantId, rotaId);
      const entregadorId = String(livro ? livro.entregadorId || '' : rota.entregadorId || rota.aceitoPor || '');
      if (!entregadorId || requester.uid !== entregadorId) {
        return res.status(403).json({ error: 'Só o entregador desta rota pode confirmar a cobrança' });
      }

      // Pedido do dono (2026-10-08): o entregador confirma o recebimento em
      // dinheiro de TUDO que estiver pendente nesta entrega (taxa de espera
      // + entrega na porta, se houver, mais a cobrança do pedido) — não só
      // da cobrança sozinha — porque o cliente já pode ter entregado um
      // valor combinado único (ver /criar-pagamento-pendencias-cliente, que
      // só REGISTRA a intenção de pagar em dinheiro, nunca finaliza sozinho:
      // só o entregador, recebendo de verdade e confirmando aqui, é que
      // libera o valor — senão o cliente sozinho criaria uma dívida real
      // pro entregador sem nunca ter entregado nada).
      const pend = await calcularPendenciasCliente(tenantId, envioId);
      if (!pend || pend.valorTotal <= 0) {
        return res.status(422).json({ error: 'Nenhuma pendência para confirmar neste envio' });
      }
      // Com o Pix já escolhido, confirmar dinheiro cobraria duas vezes: o cliente precisa cancelar o Pix antes.
      if (pend.pacote.cobrancaEntrega?.escolhaCliente === 'pix') {
        return res.status(409).json({ error: 'O cliente escolheu pagar por Pix. Peça para ele cancelar o Pix antes de receber em dinheiro.' });
      }

      const updates = {};
      if (pend.valorEspera > 0) {
        updates['esperaEntrega/esperaStatus'] = 'pago';
        updates['esperaEntrega/valorEsperaPago'] = pend.valorEspera;
        updates['esperaEntrega/esperaPagoEm'] = Date.now();
        // O entregador já está com esse dinheiro na mão: marca como liberado para não cair também na carteira.
        updates['esperaEntrega/esperaCreditoLiberadoEm'] = Date.now();
      }
      if (pend.valorSubida > 0) {
        updates['esperaEntrega/subirStatus'] = 'pago';
        updates['esperaEntrega/subidaPagoEm'] = Date.now();
        updates['esperaEntrega/subidaCreditoLiberadoEm'] = Date.now();
      }
      let repasse = null;
      if (pend.cobrancaPendente) {
        repasse = await repassarDinheiroServer({ entregadorUid: entregadorId, lojistaUid: tenantId, rotaId, envioId, destinatario: pend.pacote.destinatario, valor: pend.valorCobranca });
        if (repasse) {
          // Esse dinheiro já foi acertado: deixa de contar no que ainda falta cobrar nesta rota.
          await db.ref(`usuarios/${entregadorId}/rotas/${rotaId}/valorCobrancaDinheiro`).transaction((v) => (v === null ? null : Math.max(0, reais(Number(v) - Number(pend.pacote.cobrancaEntrega?.valor || 0))))).catch(() => {});
        }
        updates['cobrancaEntrega/status'] = 'pago';
        updates['cobrancaEntrega/valorDinheiro'] = pend.valorCobranca;
        updates['cobrancaEntrega/valorPix'] = 0;
        updates['cobrancaEntrega/pagoEm'] = Date.now();
      }
      const codigoNovo = pend.valorEspera > 0 ? await novoCodigoEntregaServer(tenantId, envioId, pend.pacote) : '';
      if (codigoNovo) updates.codigoConfirmacaoEntrega = codigoNovo;
      await syncEnvioFields(tenantId, envioId, updates);

      // Espelha o desfecho pra tela do cliente — o entregador pode ter
      // resolvido direto com ele (cliente nunca abriu o link, ou abriu mas
      // não escolheu nada), mas a tela de rastreio, se o cliente olhar
      // depois, precisa saber que já foi pago.
      const mirror = codigoNovo ? { codigoTrocadoEm: Date.now() } : {};
      if (codigoNovo && pend.pacote.tokenRastreio) await db.ref(`rastreioToken/${pend.pacote.tokenRastreio}/privado/codigoConfirmacaoEntrega`).set(codigoNovo);
      if (pend.valorEspera > 0) mirror.esperaStatus = 'pago';
      if (pend.valorSubida > 0) mirror.subirStatus = 'pago';
      if (pend.cobrancaPendente) mirror.cobrancaStatus = 'pago';
      if (Object.keys(mirror).length) {
        await db.ref(`rastreioPublico/${rotaId}/pacotes/${envioId}`).update(mirror).catch(() => {});
      }
      await avisarCodigoNovoServer(tenantId, rotaId, envioId, pend.pacote, codigoNovo);

      return res.status(200).json({ valor: pend.valorTotal, coberto: repasse?.coberto || 0, falta: repasse?.falta || 0 });
    }

    // Crédito da rota finalizada pro entregador (plano de segurança
    // 2026-09-27): antes o valor vinha calculado no navegador do PRÓPRIO
    // entregador a partir do espelho local dele (rotaObj/pacotes) — bastava
    // chamar creditarCarteiraEntregadorRotaFinalizada direto do console com
    // um valor inflado pra se creditar o quanto quisesse. Agora o servidor
    // recalcula tudo a partir da rota+pacotes CANÔNICOS do lado do lojista
    // (resolverEnvioLojista, dual-model-aware) e decide sozinho se houve
    // entrega de verdade — nunca confia em nenhum valor vindo do cliente.
    if (path === '/creditar-rota-finalizada') {
      const { tenantId, rotaId } = req.body || {};
      if (!tenantId || !rotaId) {
        return res.status(400).json({ error: 'Missing required fields', required: ['tenantId', 'rotaId'] });
      }

      return res.status(200).json(await creditarRotaServer(String(tenantId), String(rotaId), requester.uid));
    }

    // Painel master: alterar status de rota de qualquer lojista (plano de
    // segurança 2026-09-27 — ver requesterEhMasterOuAdmin acima). Mesma
    // lógica de atualizarStatusRotaMaster no frontend: grava nas DUAS cópias
    // (lojista+entregador), e volta a ficar "BUSCANDO" limpa o vínculo com o
    // entregador que tinha aceito antes.
    if (path === '/admin-atualizar-status-rota') {
      const statusValidos = ['BUSCANDO', 'EM_ROTA', 'CONCLUIDO', 'CANCELADO'];
      const { lojistaUid, rotaId, status } = req.body || {};
      if (!lojistaUid || !rotaId || !statusValidos.includes(status)) {
        return res.status(400).json({ error: 'Missing/invalid fields', required: ['lojistaUid', 'rotaId', 'status'], statusValidos });
      }

      const ehMaster = await requesterEhMasterOuAdmin(requester);
      if (!ehMaster) {
        return res.status(403).json({ error: 'Só um master pode alterar rotas de outros usuários' });
      }

      const snapAtual = await db.ref(`usuarios/${lojistaUid}/rotas/${rotaId}`).once('value');
      const rotaAtual = snapAtual.val();
      if (!rotaAtual) {
        return res.status(404).json({ error: 'Rota não encontrada' });
      }
      const entregadorId = rotaAtual?.entregadorId || rotaAtual?.aceitoPor || null;
      const agora = Date.now();

      const updates = {};
      updates[`usuarios/${lojistaUid}/rotas/${rotaId}/status`] = status;
      updates[`usuarios/${lojistaUid}/rotas/${rotaId}/pagamentoStatus`] = status;
      updates[`usuarios/${lojistaUid}/rotas/${rotaId}/atualizadoEm`] = agora;

      if (status === 'BUSCANDO') {
        updates[`usuarios/${lojistaUid}/rotas/${rotaId}/entregadorId`] = null;
        updates[`usuarios/${lojistaUid}/rotas/${rotaId}/aceitoPor`] = null;
        updates[`usuarios/${lojistaUid}/rotas/${rotaId}/aceitoEm`] = null;
        if (entregadorId) updates[`usuarios/${entregadorId}/rotas/${rotaId}`] = null;
        if (await lerLivro(lojistaUid, rotaId)) await livroRef(lojistaUid, rotaId, 'entregadorId').remove();
      } else if (entregadorId) {
        updates[`usuarios/${entregadorId}/rotas/${rotaId}/status`] = status;
        updates[`usuarios/${entregadorId}/rotas/${rotaId}/pagamentoStatus`] = status;
        updates[`usuarios/${entregadorId}/rotas/${rotaId}/atualizadoEm`] = agora;
      }

      await db.ref().update(updates);
      return res.status(200).json({ atualizado: true, status });
    }

    // Painel master: excluir rota de qualquer lojista (plano de segurança
    // 2026-09-27). Mesma lógica de adminExcluirRota no frontend: apaga a
    // cópia do lojista e, se tinha entregador vinculado, a cópia dele também.
    if (path === '/admin-excluir-rota') {
      const { lojistaUid, rotaId } = req.body || {};
      if (!lojistaUid || !rotaId) {
        return res.status(400).json({ error: 'Missing required fields', required: ['lojistaUid', 'rotaId'] });
      }

      const ehMaster = await requesterEhMasterOuAdmin(requester);
      if (!ehMaster) {
        return res.status(403).json({ error: 'Só um master pode excluir rotas de outros usuários' });
      }

      const snapAtual = await db.ref(`usuarios/${lojistaUid}/rotas/${rotaId}`).once('value');
      const rotaAtual = snapAtual.val();
      if (!rotaAtual) {
        return res.status(404).json({ error: 'Rota não encontrada' });
      }
      const entregadorId = rotaAtual?.entregadorId || rotaAtual?.aceitoPor || null;

      const updates = { [`usuarios/${lojistaUid}/rotas/${rotaId}`]: null };
      if (entregadorId) updates[`usuarios/${entregadorId}/rotas/${rotaId}`] = null;
      await db.ref().update(updates);
      // Pedido sem desfecho em uma rota que não existe mais: o frete volta para o saldo da loja.
      let devolvido = 0;
      const livro = await lerLivro(lojistaUid, rotaId);
      for (const id of livro?.ids || []) {
        const r = await estornarPedidoServer(lojistaUid, rotaId, id, 0);
        if (!r) continue;
        devolvido = reais(devolvido + r.estorno);
        // Livre para outra rota: sem isto ele ficaria "em rota" para sempre.
        const base = `usuarios/${lojistaUid}/pacotes/${id}`;
        if ((await db.ref(base).once('value')).exists()) await db.ref(base).update({ status: 'PACOTE_NOVO', statusRaw: 'PACOTE_NOVO', rotaId: null, atualizadoEm: Date.now() });
      }
      // O que o entregador já entregou nesta rota é dele.
      if (livro?.entregadorId) await creditarRotaServer(lojistaUid, rotaId, String(livro.entregadorId));

      return res.status(200).json({ excluido: true, devolvido });
    }

    // Limpeza oportunista das rotas atrasadas (pedido do dono 2026-10-09):
    // chamada pelo app sempre que um entregador abre/atualiza o marketplace
    // (ver carregarMarketplaceRotasEntregador) e pela própria tela de
    // confirmar coleta (ver renderSheetColetaPacotes), pra devolver
    // 'BUSCANDO' as rotas cujo prazo de 20 min estourou ANTES de montar a
    // lista/decidir se fecha a tela — qualquer autenticado pode chamar
    // (é uma limpeza idempotente, sem nenhum dado sensível envolvido).
    if (path === '/liberar-rotas-atrasadas') {
      const liberadas = await liberarRotasAtrasadasServer();
      return res.status(200).json({ liberadas });
    }

    // Aceitar rota no marketplace (plano de segurança 2026-09-27, item 6/6):
    // a regra do banco pra "rotas" é auth != null (não valida vínculo real
    // com a rota) — um entregador mal-intencionado podia pular as checagens
    // de bloqueio por dívida/capacidade de cobrança chamando um update()
    // direto no console, ou até "roubar" uma rota já aceita por outro
    // entregador sobrescrevendo entregadorId fora da transação condicional
    // que o app usa. Agora a aceitação inteira (checagens + transação
    // condicional + espelhos nos dois modelos) roda no servidor.
    if (path === '/aceitar-rota-marketplace') {
      const { lojistaUid, rotaId } = req.body || {};
      if (!lojistaUid || !rotaId) {
        return res.status(400).json({ error: 'Missing required fields', required: ['lojistaUid', 'rotaId'] });
      }

      const uidEntregador = requester.uid;
      const tipoSnap = await db.ref(`usuarios/${uidEntregador}/tipo`).once('value');
      const tipoRaw = String(tipoSnap.val() || '').toLowerCase();
      if (tipoRaw !== 'entrega' && tipoRaw !== 'entregador') {
        return res.status(403).json({ error: 'Somente entregador pode aceitar rota' });
      }

      // Documentos de verificação (2026-10-08, pedido do dono: limitar
      // quantidade de entregadores ativos a quem já teve endereço/CNH/
      // documento do veículo aprovados pelo master — ver Perfil >
      // Documentos no app e a aba Documentos no painel master). Checado
      // aqui (não só escondido na tela) porque é o ÚNICO jeito de garantir
      // de verdade — a tela pode ser contornada, o servidor não.
      const docsSnap = await db.ref(`usuarios/${uidEntregador}/documentos`).once('value');
      const docs = docsSnap.val() || {};
      const tiposDocsObrigatorios = ['comprovanteEndereco', 'cnh', 'docVeiculo'];
      const documentosAprovados = tiposDocsObrigatorios.every((t) => docs[t]?.status === 'aprovado');
      if (!documentosAprovados) {
        return res.status(403).json({
          error: 'Seus documentos ainda não foram aprovados — envie e aguarde a aprovação em Perfil > Documentos',
          motivo: 'documentos_pendentes'
        });
      }

      // Sem os dados do veículo a loja e o cliente não sabem quem está chegando (dono, 31/12/2026).
      const anoVeiculo = (await db.ref(`usuarios/${uidEntregador}/veiculoAno`).once('value')).val();
      if (veiculoIncompleto(await lerVeiculoServer(uidEntregador), anoVeiculo)) {
        return res.status(403).json({ error: 'Complete os dados do veículo', motivo: 'veiculo_incompleto' });
      }

      const pausadoAte = Number((await db.ref(`usuarios/${uidEntregador}/pausa/ate`).once('value')).val() || 0);
      if (pausadoAte > Date.now()) return res.status(403).json({ error: 'Novas rotas pausadas', motivo: 'pausado', ate: pausadoAte });

      const cargaAtual = await cargaDoEntregadorServer(uidEntregador);
      if (cargaAtual.flash) {
        return res.status(403).json({
          error: 'Você tem uma entrega Flash pendente — finalize-a antes de aceitar outra rota',
          motivo: 'flash_pendente',
          rotaId: cargaAtual.flash.rotaId,
          prazoFlashAte: cargaAtual.flash.prazoFlashAte
        });
      }

      // Bloqueio de 5 dias por dívida atrasada (mesma regra de
      // entregadorBloqueadoPorDividaAtrasada no frontend).
      const [dividaSnap, desdeSnap] = await Promise.all([
        db.ref(`usuarios/${uidEntregador}/financeiro/divida`).once('value'),
        db.ref(`usuarios/${uidEntregador}/financeiro/dividaDesde`).once('value')
      ]);
      const divida = Number(dividaSnap.val() || 0);
      const desde = Number(desdeSnap.val() || 0);
      const CINCO_DIAS_MS = 5 * 24 * 60 * 60 * 1000;
      if (divida > 0 && desde > 0 && (Date.now() - desde) > CINCO_DIAS_MS) {
        return res.status(403).json({ error: 'Conta bloqueada por dívida em aberto há mais de 5 dias', motivo: 'bloqueado_divida' });
      }

      const rotaSnapPre = await db.ref(`usuarios/${lojistaUid}/rotas/${rotaId}`).once('value');
      const rotaPre = rotaSnapPre.val();
      if (!rotaPre) {
        return res.status(404).json({ error: 'Rota não encontrada' });
      }
      const livro = await lerLivro(lojistaUid, rotaId);
      if (!livro || livro.creditadoEm) return res.status(409).json({ error: 'Esta rota não está mais disponível', motivo: 'sem_pagamento' });
      // Rota com dono só troca de mão pelo servidor (desistência, liberação da loja ou prazo).
      if (livro.entregadorId && livro.entregadorId !== uidEntregador && normalizarStatusRotaServer(rotaPre.status || rotaPre.pagamentoStatus) === 'BUSCANDO') {
        return res.status(409).json({ error: 'Essa rota já foi aceita por outro entregador', motivo: 'ja_aceita' });
      }
      const pacoteIdsPre = Array.isArray(rotaPre.pacoteIds) ? rotaPre.pacoteIds : (Array.isArray(rotaPre.pacotes) ? rotaPre.pacotes : []);

      // Valor de cobrança em dinheiro dessa rota (mesma regra de
      // calcularValorCobrancaDinheiroRota) — decide se precisa checar capacidade.
      let valorCobrancaDinheiro = 0;
      if (pacoteIdsPre.length) {
        const pacotesSnap = await db.ref(`usuarios/${lojistaUid}/pacotes`).once('value');
        const pacotesNo = pacotesSnap.val() || {};
        const novos = pacoteIdsPre.map((id) => pacotesNo[id] || {}).filter(pacotePendenteServer);
        const cargaNova = { pedidos: novos.length, minutos: minutosDaRotaServer(rotaPre, pacoteIdsPre.length, novos) };
        const limite = excedeCargaServer(cargaAtual, cargaNova);
        if (limite) {
          return res.status(403).json({
            error: 'Limite de pedidos pendentes atingido',
            motivo: 'limite_carga',
            limite,
            pedidosAtuais: cargaAtual.pedidos,
            pedidosDepois: cargaAtual.pedidos + cargaNova.pedidos,
            minutosDepois: Math.round(cargaAtual.minutos + cargaNova.minutos),
            maxPedidos: CARGA_MAX_PEDIDOS,
            maxMinutos: CARGA_MAX_MIN
          });
        }
        pacoteIdsPre.forEach((id) => {
          const cobranca = pacotesNo[id]?.cobrancaEntrega;
          if (!cobranca?.ativa || !Array.isArray(cobranca.formasAceitas) || !cobranca.formasAceitas.includes('dinheiro')) return;
          const v = Number(cobranca.valor);
          if (Number.isFinite(v) && v > 0) valorCobrancaDinheiro += v;
        });
        valorCobrancaDinheiro = Number(valorCobrancaDinheiro.toFixed(2));
      }

      if (valorCobrancaDinheiro > 0) {
        const [saldoSnap, dividaSnap2, rotasSnap] = await Promise.all([
          db.ref(`usuarios/${uidEntregador}/financeiro/saldo`).once('value'),
          db.ref(`usuarios/${uidEntregador}/financeiro/divida`).once('value'),
          db.ref(`usuarios/${uidEntregador}/rotas`).once('value')
        ]);
        const saldo = Number(saldoSnap.val() || 0);
        const dividaAtual = Number(dividaSnap2.val() || 0);
        const rotasNo = rotasSnap.val() || {};
        let aReceberPendente = 0;
        let dinheiroOutrasRotas = 0;
        Object.values(rotasNo).forEach((r) => {
          if (normalizarStatusRotaServer(r?.status || r?.pagamentoStatus || 'CRIADA') !== 'EM_ROTA') return;
          const frete = Number(r?.totalFrete ?? r?.valorTotal ?? 0);
          if (Number.isFinite(frete) && frete > 0) aReceberPendente += frete;
          dinheiroOutrasRotas += Number(r?.valorCobrancaDinheiro) || 0;
        });
        // O saque já pedido vai sair, e o dinheiro das outras rotas aceitas também terá de ser coberto.
        const capacidade = reais(saldo - await saquesPendentesServer(uidEntregador) + aReceberPendente - dividaAtual - dinheiroOutrasRotas);
        if (capacidade < valorCobrancaDinheiro) {
          // Pedido do dono (2026-10-09): mensagens de sistema devem mostrar
          // os valores reais (saldo/capacidade), não só "está baixo" — manda
          // os números pro frontend montar a mensagem certa.
          return res.status(403).json({
            error: 'Capacidade de cobrança insuficiente',
            motivo: 'capacidade_insuficiente',
            capacidade,
            valorNecessario: valorCobrancaDinheiro
          });
        }
      }

      const [nomeSnap, fotoSnap, lojistaNomeSnap, lojistaLojaSnap, lojistaFotoSnap, lojistaLogoSnap, veicModeloSnap, veicPlacaSnap, veicTipoSnap, veicMarcaSnap, veicCorSnap] = await Promise.all([
        db.ref(`usuarios/${uidEntregador}/nome`).once('value'),
        db.ref(`usuarios/${uidEntregador}/foto`).once('value'),
        db.ref(`usuarios/${lojistaUid}/nome`).once('value'),
        db.ref(`usuarios/${lojistaUid}/loja`).once('value'),
        db.ref(`usuarios/${lojistaUid}/foto`).once('value'),
        db.ref(`usuarios/${lojistaUid}/logo`).once('value'),
        // Redesign Flech (2026-12-13, pedido do dono): modelo e placa do veículo
        // vão junto na rota pro lojista ver na "Rota ao vivo" ("CG 160 · placa").
        // Gravado na rota (e não liberado nas regras do banco) pra só o lojista
        // DAQUELA rota ver a placa — e fica o veículo que fez aquela entrega.
        db.ref(`usuarios/${uidEntregador}/veiculoModelo`).once('value'),
        db.ref(`usuarios/${uidEntregador}/veiculoPlaca`).once('value'),
        db.ref(`usuarios/${uidEntregador}/veiculoTipo`).once('value'),
        db.ref(`usuarios/${uidEntregador}/veiculoMarca`).once('value'),
        db.ref(`usuarios/${uidEntregador}/veiculoCor`).once('value')
      ]);
      const entregadorVeiculoModelo = String(veicModeloSnap.val() || '').trim().slice(0, 60);
      const entregadorVeiculoPlaca = String(veicPlacaSnap.val() || '').trim().toUpperCase().slice(0, 12);
      const entregadorVeiculoTipo = String(veicTipoSnap.val() || '').trim().slice(0, 20); // desenho do veículo no mapa
      const entregadorNome = String(nomeSnap.val() || 'Entregador');
      const entregadorFoto = String(fotoSnap.val() || '');
      // BUG CORRIGIDO 2026-09-29: mesma causa-raiz do fix de origem/destino
      // acima — lojistaNome/lojistaFoto nunca eram gravados de verdade na
      // rota, então o espelho do entregador sempre caía no fallback
      // genérico "Lojista" (card "Em rota"/histórico mostrava só isso em
      // vez do nome real da loja).
      const lojistaNomeReal = String(lojistaLojaSnap.val() || lojistaNomeSnap.val() || 'Lojista');
      const lojistaFotoReal = String(lojistaLogoSnap.val() || lojistaFotoSnap.val() || '');
      const agora = Date.now();
      const codigoConfirmacaoColeta = gerarCodigoConfirmacaoEntregaServer();

      const metaEntregador = {
        entregadorId: uidEntregador,
        entregadorNome,
        entregadorFoto,
        entregadorVeiculoModelo,
        entregadorVeiculoPlaca,
        entregadorVeiculoTipo,
        entregadorVeiculoMarca: textoLimpo(veicMarcaSnap.val(), 40),
        entregadorVeiculoCor: textoLimpo(veicCorSnap.val(), 40),
        aceitoPor: uidEntregador,
        aceitoEm: agora,
        status: 'EM_ROTA',
        atualizadoEm: agora,
        coletaConfirmada: false,
        codigoConfirmacaoColeta,
        valorCobrancaDinheiro,
        // O entregador vê o que foi pago de verdade, não o que está gravado na rota.
        ...totaisLivro(livro)
      };

      // Capturado de DENTRO da transação (closure) — fica com o uid do
      // entregador que estava na rota ANTES dela ser tomada por aceite
      // atrasado (ver abaixo). A própria API de transaction() não expõe o
      // valor "antes" separado do commit, então guardar aqui é o jeito de
      // saber de quem limpar o espelho depois.
      let entregadorSubstituidoId = '';
      const rotaRef = db.ref(`usuarios/${lojistaUid}/rotas/${rotaId}`);
      const tx = await rotaRef.transaction((atual) => {
        if (!atual) return atual;
        const statusAtual = normalizarStatusRotaServer(atual?.status || atual?.pagamentoStatus || 'CRIADA');
        const jaTemEntregador = Boolean(atual?.entregadorId || atual?.aceitoPor);
        if (statusAtual === 'BUSCANDO' && !jaTemEntregador) {
          entregadorSubstituidoId = '';
          return { ...atual, ...metaEntregador };
        }
        // Pedido do dono (2026-10-09): entregador tem 20 min pra confirmar a
        // coleta na loja depois de aceitar — se passar desse prazo sem
        // confirmar, a rota volta a valer "disponível" na prática, mesmo que
        // nenhuma limpeza em segundo plano tenha rodado ainda (ver
        // liberarRotasAtrasadasServer, chamada de forma oportunista sempre
        // que um entregador abre o marketplace). Checar isso AQUI, dentro da
        // própria transação de aceite, garante que o primeiro a tentar
        // aceitar depois do prazo leva, sem depender de mais nada já ter
        // rodado antes — sem essa checagem, um entregador atrasado podia
        // travar a rota pra sempre só não aparecendo na loja.
        if (statusAtual === 'EM_ROTA' && jaTemEntregador && atual?.coletaConfirmada !== true) {
          const aceitoEmAnterior = inicioColetaMs(atual);
          if (aceitoEmAnterior && (agora - aceitoEmAnterior) >= PRAZO_COLETA_MS) {
            entregadorSubstituidoId = String(atual?.entregadorId || atual?.aceitoPor || '');
            return { ...atual, ...metaEntregador };
          }
        }
        return;
      });

      if (!tx.committed || !tx.snapshot.exists()) {
        return res.status(409).json({ error: 'Essa rota já foi aceita por outro entregador', motivo: 'ja_aceita' });
      }

      await livroRef(lojistaUid, rotaId, 'entregadorId').set(uidEntregador);

      // Rota tomada de um entregador atrasado (ver acima) — limpa o espelho
      // dele e avisa, senão o app dele continuava mostrando essa rota como
      // sendo dele mesmo depois de ter sido aceita por outra pessoa.
      if (entregadorSubstituidoId && entregadorSubstituidoId !== uidEntregador) {
        await db.ref(`usuarios/${entregadorSubstituidoId}/rotas/${rotaId}`).remove().catch(() => {});
        const faltaPrazo = await registrarFaltaServer(entregadorSubstituidoId, lojistaUid, rotaId, 'prazo');
        await db.ref(`usuarios/${entregadorSubstituidoId}/notificacoes`).push({
          tipo: 'rota_liberada_atraso',
          titulo: 'Rota liberada por atraso',
          mensagem: `Prazo da coleta perdido na rota #${rotaId}. ${faltaPrazo.texto}`.trim(),
          rotaId: String(rotaId),
          lida: false,
          criadoEm: agora
        }).catch(() => {});
      }

      const rotaAtualizada = tx.snapshot.val() || {};
      const pacoteIds = Array.isArray(rotaAtualizada?.pacoteIds) ? rotaAtualizada.pacoteIds : (Array.isArray(rotaAtualizada?.pacotes) ? rotaAtualizada.pacotes : []);

      if (pacoteIds.length) {
        const clientesSnap = await db.ref(`usuarios/${lojistaUid}/clientes`).once('value');
        const clientesNo = clientesSnap.val() || {};
        const idsSet = new Set(pacoteIds.map((id) => String(id)));
        const updatesHistorico = {};
        Object.keys(clientesNo).forEach((clienteId) => {
          const historico = Array.isArray(clientesNo[clienteId]?.historico) ? clientesNo[clienteId].historico : [];
          historico.forEach((h, idx) => {
            const idAtual = String(h?.id || `envio-${clienteId}-${idx}`);
            if (!idsSet.has(idAtual)) return;
            updatesHistorico[`usuarios/${lojistaUid}/clientes/${clienteId}/historico/${idx}/id`] = idAtual;
            updatesHistorico[`usuarios/${lojistaUid}/clientes/${clienteId}/historico/${idx}/status`] = 'EM_ROTA';
            updatesHistorico[`usuarios/${lojistaUid}/clientes/${clienteId}/historico/${idx}/rotaId`] = String(rotaId);
            updatesHistorico[`usuarios/${lojistaUid}/clientes/${clienteId}/historico/${idx}/atualizadoEm`] = agora;
          });
        });
        // BUG CORRIGIDO 2026-10-02: só atualizava o modelo antigo (historico) —
        // usuarios/{uid}/pacotes/{id}/status nunca virava EM_ROTA aqui, então
        // a tela de Pedidos (que faz merge historico+pacotes, com pacotes
        // tendo prioridade) continuava mostrando o status de ANTES de aceitar
        // a rota até a entrega ser confirmada (quando persistirEntregaPacoteAtual
        // finalmente sincronizava os dois modelos de novo).
        pacoteIds.forEach((pid) => {
          updatesHistorico[`usuarios/${lojistaUid}/pacotes/${pid}/status`] = 'EM_ROTA';
          updatesHistorico[`usuarios/${lojistaUid}/pacotes/${pid}/statusRaw`] = 'EM_ROTA';
          updatesHistorico[`usuarios/${lojistaUid}/pacotes/${pid}/rotaId`] = String(rotaId);
          updatesHistorico[`usuarios/${lojistaUid}/pacotes/${pid}/atualizadoEm`] = agora;
        });
        if (Object.keys(updatesHistorico).length) {
          await db.ref().update(updatesHistorico);
        }
      }

      await db.ref(`rastreioPublico/${rotaId}`).update({
        entregadorNome,
        veiculoTipo: entregadorVeiculoTipo || null,
        entregadorEntregas: (await entregasServer(uidEntregador).catch(() => 0)) || null,
        entregadorNota: (await db.ref(`avaliacoesResumo/${uidEntregador}/media`).once('value').catch(() => null))?.val() || null,
        statusRota: 'EM_ROTA',
        atualizadoEm: agora
      }).catch(() => {});

      const resumoCalculado = pacoteIds.length
        ? await calcularResumoRotaParaEntregador(lojistaUid, pacoteIds).catch(() => null)
        : null;

      const rotaNoEntregador = {
        id: String(rotaId),
        ...rotaAtualizada,
        // O entregador pede o código à loja e nunca recebe o link do cliente.
        codigoConfirmacaoColeta: null, tokensRastreio: null, problemasReportados: null, fotoColeta: null,
        origemLojistaUid: String(lojistaUid),
        lojistaId: String(lojistaUid),
        lojistaNome: String(rotaAtualizada?.lojistaNome || lojistaNomeReal),
        lojistaFoto: String(rotaAtualizada?.lojistaFoto || lojistaFotoReal),
        // montarCardHistoricoRotaEntregador (front) lê lojistaLogo, não
        // lojistaFoto — grava os dois pra não depender de qual nome de
        // campo cada tela escolheu ler.
        lojistaLogo: String(rotaAtualizada?.lojistaLogo || lojistaFotoReal),
        sincronizadaDoLojista: true,
        atualizadoEm: agora,
        origemLabel: rotaAtualizada?.origemLabel || resumoCalculado?.origemLabel || '',
        origemCidade: rotaAtualizada?.origemCidade || resumoCalculado?.origemCidade || '',
        origemBairro: rotaAtualizada?.origemBairro || resumoCalculado?.origemBairro || '',
        destinoPrincipal: rotaAtualizada?.destinoPrincipal || resumoCalculado?.destinoPrincipal || '',
        destinos: (Array.isArray(rotaAtualizada?.destinos) && rotaAtualizada.destinos.length) ? rotaAtualizada.destinos : (resumoCalculado?.destinos || []),
        bairrosDestino: resumoCalculado?.bairrosDestino || [],
        distanciaTotal: rotaAtualizada?.distanciaTotal || resumoCalculado?.distanciaTotal || 0,
        duracaoTotal: rotaAtualizada?.duracaoTotal || resumoCalculado?.duracaoTotal || 0,
        totalPacotes: rotaAtualizada?.totalPacotes || pacoteIds.length || 0,
        totalFrete: rotaAtualizada?.totalFrete || resumoCalculado?.totalFrete || 0
      };
      await db.ref(`usuarios/${uidEntregador}/rotas/${rotaId}`).set(rotaNoEntregador);

      const notifRef = db.ref(`usuarios/${lojistaUid}/notificacoes`).push();
      await notifRef.set({
        id: notifRef.key,
        tipo: 'rota_aceita',
        titulo: 'Rota aceita',
        mensagem: codigoConfirmacaoColeta
          ? `${entregadorNome} aceitou a rota #${rotaId}. Código de coleta: ${codigoConfirmacaoColeta} — informe ao entregador quando ele for retirar os pacotes.`
          : `${entregadorNome} aceitou a rota #${rotaId}.`,
        rotaId: String(rotaId),
        lida: false,
        criadoEm: agora
      });

      return res.status(200).json({ aceito: true, rota: rotaNoEntregador });
    }

    // path === '/check-pix'
    const { tenantId, paymentId } = req.body || {};
    if (!tenantId || !paymentId) {
      return res.status(400).json({ error: 'Missing required fields', required: ['tenantId', 'paymentId'] });
    }

    const allowed = await canAccessTenant(requester, tenantId);
    if (!allowed) {
      return res.status(403).json({ error: 'Forbidden tenant access' });
    }

    const registroSnap = await db.ref(`mp_payments/${paymentId}`).once('value');
    const registro = registroSnap.val();
    if (!registro || String(registro.tenantId) !== String(tenantId)) {
      return res.status(404).json({ error: 'Pagamento não encontrado para este tenant' });
    }

    if (registro.tipo) return res.status(404).json({ error: 'Pagamento não encontrado para este tenant' });
    // Só com o token de TESTE do Mercado Pago dá para simular; com o de produção não existe atalho.
    const simulado = ambiente === 'teste' && req.body?.simular === true;
    const data = simulado ? { status: 'approved' } : await consultarPagamentoPixMp(token, paymentId);
    const publicacao = data?.status === 'approved' ? await publicarRotaPixServer(String(paymentId), { ...registro, ...(simulado ? { simulado: true } : {}) }) : {};
    return res.status(200).json({
      paymentId,
      status: data?.status || 'pending',
      statusDetail: data?.status_detail || '',
      ...publicacao,
      ambiente
    });
  } catch (error) {
    if (error.motivo) return res.status(error.motivo === 'saldo' ? 422 : 409).json({ error: error.motivo, motivo: error.motivo, ...error.extra });
    logger.error('payments_error', error);
    return res.status(500).json({ error: 'Internal error', message: error.message, ambiente });
  }
});

// ===== [MÍDIA DOS ANÚNCIOS] (2026-12-28) — ver midia.js =====
// Função separada da de pagamentos: converter vídeo usa mais memória e tempo.
const BUCKET_MIDIA = 'flexa-app-41205.firebasestorage.app';
exports.midia = onRequest({ region: PAYMENTS_REGION, timeoutSeconds: 300, memory: '2GiB', cpu: 2, concurrency: 1, maxInstances: 3, invoker: 'public' }, async (req, res) => {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).send('');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  let requester;
  try { requester = await resolveRequester(req); } catch (error) { return res.status(401).json({ error: 'Unauthorized' }); }
  if (!requester?.uid) return res.status(401).json({ error: 'Unauthorized' });
  if (passouDoLimite(`midia:${requester.uid}`, 10)) return muitasRequisicoes(res);
  const { prepararVideo, ErroMidia } = require('./midia');
  try {
    return res.status(200).json(await prepararVideo({ db, bucket: admin.storage().bucket(BUCKET_MIDIA), uid: requester.uid, arquivo: req.body?.arquivo }));
  } catch (error) {
    if (error instanceof ErroMidia) return res.status(400).json({ error: error.motivo, motivo: error.motivo });
    logger.error('midia_error', error);
    return res.status(500).json({ error: 'Internal error' });
  }
});

// Rede de segurança do Pix: se o aviso do Mercado Pago não chegar, confere os Pix das últimas 3 horas.
exports.conferirPix = onSchedule({ schedule: 'every 10 minutes', timeZone: 'America/Sao_Paulo', region: PAYMENTS_REGION, timeoutSeconds: 120, secrets: [MP_ACCESS_TOKEN] }, async () => {
  const agora = Date.now();
  const pix = (await db.ref('mp_payments').orderByChild('criadoEm').startAt(agora - 3 * 3600000).once('value')).val() || {};
  const abertos = Object.keys(pix).filter((id) => !pix[id].fimEm && agora - Number(pix[id].criadoEm) > 60000);
  for (const id of abertos) await conferirPixServer(MP_ACCESS_TOKEN.value(), id).catch((error) => logger.error('conferir_pix_error', { id, message: error.message }));
});
exports.limparMidiaAnuncios = onSchedule({ schedule: 'every day 04:00', timeZone: 'America/Sao_Paulo', region: PAYMENTS_REGION, timeoutSeconds: 540 }, async () => {
  logger.info('limpar_midia', await require('./midia').limparMidia({ db, bucket: admin.storage().bucket(BUCKET_MIDIA) }));
});
