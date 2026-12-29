// Avisos no celular com o app fechado (28/12/2026).
// Os aparelhos ficam em avisosAparelhos/{uid}/{chave} e avisosTokens/{chave}/{papel}.
// Sem regra no banco para esses caminhos: só o servidor lê e grava.
const crypto = require('crypto');

const VALIDADE_MS = 10 * 60 * 1000; // aviso antigo só aparece no sino
const MAX_POR_HORA = 60;
const MAX_APARELHOS = 5;
const ROTA_INTERVALO_MS = 2 * 60 * 1000;
const DOCS = ['comprovanteEndereco', 'cnh', 'docVeiculo'];

const limpo = (v, max) => String(typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim().slice(0, max);
const norm = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const reais = (v) => `R$ ${Number(v || 0).toFixed(2).replace('.', ',')}`;
const chaveDe = (token) => crypto.createHash('sha256').update(token).digest('hex').slice(0, 40);
function papelDe(tipo) {
  const t = norm(tipo);
  if (t === 'cliente') return 'cliente';
  if (t === 'entrega' || t === 'entregador') return 'entregador';
  if (t === 'master' || t === 'admin') return 'master';
  return 'loja';
}
// Uma sessão do app e uma de cliente podem viver no mesmo navegador.
const sessaoDe = (papel) => (papel === 'cliente' ? 'cliente' : 'app');

async function aparelho(req, res, requester, { db }) {
  const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  if (!/^[\w:.-]{20,1000}$/.test(token)) return res.status(400).json({ error: 'Aparelho inválido', motivo: 'invalido' });
  const uid = requester.uid;
  const chave = chaveDe(token);
  if (req.body.acao === 'tirar') {
    const donos = (await db.ref(`avisosTokens/${chave}`).once('value')).val() || {};
    const up = { [`avisosAparelhos/${uid}/${chave}`]: null };
    Object.keys(donos).forEach((s) => { if (donos[s] === uid) up[`avisosTokens/${chave}/${s}`] = null; });
    await db.ref().update(up);
    return res.status(200).json({ ok: true });
  }
  const tipo = (await db.ref(`usuarios/${uid}/tipo`).once('value')).val();
  if (!tipo) return res.status(403).json({ error: 'Conta incompleta', motivo: 'conta' });
  const papel = papelDe(tipo);
  const sessao = sessaoDe(papel);
  const [antesSnap, meusSnap] = await Promise.all([
    db.ref(`avisosTokens/${chave}/${sessao}`).once('value'),
    db.ref(`avisosAparelhos/${uid}`).once('value')
  ]);
  const up = {
    [`avisosAparelhos/${uid}/${chave}`]: { token, papel, em: Date.now() },
    [`avisosTokens/${chave}/${sessao}`]: uid
  };
  // Outra pessoa entrou neste aparelho: a conta anterior para de receber aqui.
  const antes = antesSnap.val();
  if (antes && antes !== uid) up[`avisosAparelhos/${antes}/${chave}`] = null;
  const outros = Object.entries(meusSnap.val() || {}).filter(([k]) => k !== chave).sort((a, b) => Number(b[1]?.em || 0) - Number(a[1]?.em || 0));
  outros.slice(MAX_APARELHOS - 1).forEach(([k]) => { up[`avisosAparelhos/${uid}/${k}`] = null; up[`avisosTokens/${k}/${sessao}`] = null; });
  await db.ref().update(up);
  return res.status(200).json({ ok: true });
}

async function dentroDoLimite(uid, db) {
  const hora = Math.floor(Date.now() / 3600000);
  const r = await db.ref(`avisosLimite/${uid}`).transaction((a) => (a?.hora === hora ? { hora, n: Number(a.n || 0) + 1 } : { hora, n: 1 }));
  return Number(r.snapshot.val()?.n || 0) <= MAX_POR_HORA;
}

async function enviar(uid, { titulo, corpo, tag, abrir }, { db, admin, logger }, aparelhos) {
  const lista = Object.entries(aparelhos || (await db.ref(`avisosAparelhos/${uid}`).once('value')).val() || {}).filter(([, a]) => a?.token);
  if (!lista.length || !(await dentroDoLimite(uid, db))) return 0;
  const papel = lista[0][1].papel;
  const url = `./?${abrir}${papel === 'cliente' ? '#/cliente' : ''}`;
  const r = await admin.messaging().sendEachForMulticast({
    tokens: lista.map(([, a]) => a.token),
    data: { titulo: limpo(titulo, 80) || 'Flech', corpo: limpo(corpo, 180), tag: String(tag || ''), url },
    webpush: { headers: { Urgency: 'high', TTL: '3600' } }
  });
  const up = {};
  r.responses.forEach((x, i) => {
    if (x.success) return;
    const cod = x.error?.code || '';
    if (/registration-token-not-registered|invalid-registration-token/.test(cod)) {
      up[`avisosAparelhos/${uid}/${lista[i][0]}`] = null;
      up[`avisosTokens/${lista[i][0]}/${sessaoDe(papel)}`] = null;
    } else logger.warn('aviso_nao_enviado', cod);
  });
  if (Object.keys(up).length) await db.ref().update(up);
  return r.successCount;
}

// A tela bloqueada aparece para qualquer um: código de entrega só dentro do app.
function textoNaTela(n) {
  const corpo = String(n.mensagem || '');
  if (n.tipo === 'codigo_novo') return 'Abra o app para ver o código.';
  return corpo.replace(/\s*C[óo]digo[^.]*?:\s*\w+[\s\S]*$/i, '').trim();
}

// Tudo que chega no sino.
async function sino(event, deps) {
  if (event.data.before.exists()) return;
  const n = event.data.after.val();
  if (!n || !n.titulo || n.lida) return;
  if (n.tipo === 'financeiro') return; // o dinheiro avisa direto do extrato (ver dinheiro)
  if (Date.now() - Number(n.criadoEm || 0) > VALIDADE_MS) return;
  const conversa = /^chat_/.test(n.tipo || '') ? `chat-${n.rotaId || ''}-${n.pacoteId || ''}` : `n-${event.params.id}`;
  await enviar(event.params.uid, { titulo: n.titulo, corpo: textoNaTela(n), tag: conversa, abrir: `aviso=${encodeURIComponent(event.params.id)}` }, deps);
}

// Dinheiro que entrou. Saída não avisa: foi a própria pessoa que fez.
async function dinheiro(event, deps) {
  if (event.data.before.exists()) return;
  const t = event.data.after.val();
  if (!t || String(t.tipo || '').toUpperCase() !== 'CREDITO' || !(Number(t.valor) > 0)) return;
  if (Date.now() - Number(t.criadoEm || 0) > VALIDADE_MS) return;
  await enviar(event.params.uid, { titulo: `Entrou ${reais(t.valor)} na carteira`, corpo: t.descricao || 'Crédito', tag: `tx-${event.params.id}`, abrir: 'abrir=extrato' }, deps);
}

// O entregador saiu para esta entrega: o cliente fica sabendo (sino e celular).
async function aCaminho(event, { db, avisarCliente }) {
  if (event.data.before.exists() || !event.data.after.exists()) return;
  const { uid, id } = event.params;
  const p = (await db.ref(`usuarios/${uid}/pacotes/${id}`).once('value')).val();
  if (!p || p.tipoFluxo === 'coleta_reversa' || p.devolucaoStatus || /ENTREGUE|CANCELAD/i.test(p.statusRaw || p.status || '')) return;
  // Trocar de parada e voltar não avisa de novo.
  const r = await db.ref(`avisosACaminho/${uid}/${id}`).transaction((a) => (Number(a) > Date.now() - 30 * 60 * 1000 ? undefined : Date.now()));
  if (!r.committed) return;
  await avisarCliente(p, { tipo: 'a_caminho', titulo: 'Seu pedido está a caminho', mensagem: 'O entregador saiu para a sua entrega.', rotaId: String(p.rotaId || ''), pacoteId: id });
}

const aberta = (r) => Boolean(r) && String(r.status || '').toUpperCase() === 'BUSCANDO' && !r.entregadorId;
function rotasNovas(antes, depois) {
  if (!antes || !depois) return [];
  return Object.keys(depois.rotas || {}).filter((id) => aberta(depois.rotas[id]) && !aberta(antes.rotas?.[id])).map((id) => ({ id, ...depois.rotas[id] }));
}
// Mesma regra da "Minha área" do app; sem área definida, vale a cidade do endereço.
function naArea(e, pontos) {
  const cidade = norm(e.area?.cidade || e.cidade);
  if (!cidade) return false;
  const daqui = pontos.filter((p) => norm(p.cidade) === cidade);
  const bairros = e.area?.cidade ? (e.area.bairros || []).map(norm) : [];
  return daqui.length > 0 && (!bairros.length || daqui.some((p) => bairros.includes(norm(p.bairro))));
}
async function rotaNova(event, deps) {
  const { db, logger } = deps;
  const depois = event.data.after.val();
  const novas = rotasNovas(event.data.before.val(), depois);
  if (!novas.length || ['entregador', 'cliente', 'master'].includes(papelDe(depois.tipo))) return;
  const todos = (await db.ref('avisosAparelhos').once('value')).val() || {};
  const ids = Object.keys(todos).filter((uid) => Object.values(todos[uid] || {}).some((a) => a?.papel === 'entregador'));
  if (!ids.length) return;
  const ler = async (p) => (await db.ref(p).once('value')).val();
  const rota = novas[0];
  const origem = { cidade: rota.coletaLocal?.cidade || depois.endereco?.cidade, bairro: rota.coletaLocal?.bairro || depois.endereco?.bairro };
  const pontos = [origem];
  (rota.pacoteIds || []).forEach((pid) => { const p = depois.pacotes?.[pid]; if (p) pontos.push({ cidade: p.cidadeDestino || p.cidade, bairro: p.bairroDestino }); });
  const qtd = Number(rota.quantidade) || (rota.pacoteIds || []).length || 1;
  const valor = Number(rota.totalRepasseEntregador) || 0;
  const aviso = {
    titulo: valor > 0 ? `Nova rota de ${reais(valor)}` : 'Nova rota',
    corpo: `${qtd} ${qtd === 1 ? 'entrega' : 'entregas'}${origem.bairro || origem.cidade ? `, coleta em ${[origem.bairro, origem.cidade].filter(Boolean).join(', ')}` : ''}`,
    tag: 'rota-nova', abrir: 'abrir=rotas'
  };
  await Promise.all(ids.map(async (uid) => {
    try {
      const [status, docs, area, cidade] = await Promise.all([ler(`usuarios/${uid}/status`), ler(`usuarios/${uid}/documentos`), ler(`usuarios/${uid}/areaAtuacao`), ler(`usuarios/${uid}/endereco/cidade`)]);
      if (/suspens|bloque/i.test(status || '') || !DOCS.every((d) => docs?.[d]?.status === 'aprovado') || !naArea({ area, cidade }, pontos)) return;
      const t = await db.ref(`avisosRotaEm/${uid}`).transaction((a) => (Number(a) > Date.now() - ROTA_INTERVALO_MS ? undefined : Date.now()));
      if (t.committed) await enviar(uid, aviso, deps, todos[uid]);
    } catch (e) { logger.warn('aviso_rota_nova', e?.message); }
  }));
}

module.exports = { aparelho, sino, dinheiro, aCaminho, rotaNova, textoNaTela, rotasNovas, naArea };
