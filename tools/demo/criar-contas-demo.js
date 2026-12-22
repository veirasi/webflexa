// Cria (uma vez) as 6 contas DEMO do Flech: 2 lojistas, 2 entregadores e 2 clientes.
// Uso (na pasta do projeto):  node tools/demo/criar-contas-demo.js
//
// - As senhas são aleatórias e ficam só em teste/demo-contas.js (pasta fora do Git e fora
//   do site publicado — ver .gitignore e firebase.json). Ninguém precisa digitá-las: os
//   botões "Entrar como demo" do app (só no PC/rede local) usam esse arquivo.
// - Roda de novo sem medo: conta que já existe no arquivo é só conferida, não recriada.
// - ATENÇÃO: grava no banco de produção (único banco do app). Todas as contas ficam com
//   "demo: true" e nome começando com "Demo" para achar e apagar depois.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RAIZ = path.resolve(__dirname, '..', '..');
const ARQ_SAIDA = path.join(RAIZ, 'teste', 'demo-contas.js');

// Lê apiKey e databaseURL do próprio app (src/core/firebase.js).
const cfgTxt = fs.readFileSync(path.join(RAIZ, 'src', 'core', 'firebase.js'), 'utf8');
const pegar = (k) => (cfgTxt.match(new RegExp(k + '\\s*:\\s*["\']([^"\']+)["\']')) || [])[1];
const API_KEY = pegar('apiKey');
// Sem databaseURL na config, o SDK usa o padrão <projectId>-default-rtdb (o mesmo que o app usa).
const DB_URL = (pegar('databaseURL') || (pegar('projectId') ? `https://${pegar('projectId')}-default-rtdb.firebaseio.com` : '')).replace(/\/$/, '');
if (!API_KEY || !DB_URL) { console.error('Não achei apiKey/databaseURL em src/core/firebase.js'); process.exit(1); }

const CONTAS = [
  { chave: 'loja1', tipo: 'loja', nome: 'Demo Loja Aurora', email: 'demo.loja1@flech-demo.com', whatsapp: '85900000101', cep: '61900150', num: '120' },
  { chave: 'loja2', tipo: 'loja', nome: 'Demo Loja Brisa', email: 'demo.loja2@flech-demo.com', whatsapp: '85900000102', cep: '61900150', num: '480' },
  { chave: 'ent1', tipo: 'entregador', nome: 'Demo Entregador Davi', email: 'demo.entregador1@flech-demo.com', whatsapp: '85900000201', cnh: '90000000201', veiculo: { veiculoTipo: 'Moto', veiculoMarca: 'Honda', veiculoModelo: 'CG 160', veiculoAno: '2022', veiculoCor: 'Preta', veiculoPlaca: 'DEM0A01' } },
  { chave: 'ent2', tipo: 'entregador', nome: 'Demo Entregadora Elisa', email: 'demo.entregador2@flech-demo.com', whatsapp: '85900000202', cnh: '90000000202', veiculo: { veiculoTipo: 'Carro', veiculoMarca: 'Fiat', veiculoModelo: 'Mobi', veiculoAno: '2021', veiculoCor: 'Branca', veiculoPlaca: 'DEM0B02' } },
  { chave: 'cli1', tipo: 'cliente', nome: 'Demo Cliente Fernanda', email: 'demo.cliente1@flech-demo.com', whatsapp: '85900000301' },
  { chave: 'cli2', tipo: 'cliente', nome: 'Demo Cliente Gabriel', email: 'demo.cliente2@flech-demo.com', whatsapp: '85900000302' },
];

async function chamar(url, corpo, metodo = 'POST') {
  const res = await fetch(url, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  const dados = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error((dados.error && (dados.error.message || dados.error)) || ('HTTP ' + res.status)); e.dados = dados; throw e; }
  return dados;
}
const authUrl = (acao) => `https://identitytoolkit.googleapis.com/v1/accounts:${acao}?key=${API_KEY}`;
const dbPut = (caminho, valor, token) => chamar(`${DB_URL}/${caminho}.json?auth=${token}`, valor, 'PUT');
const dbPatch = (caminho, valor, token) => chamar(`${DB_URL}/${caminho}.json?auth=${token}`, valor, 'PATCH');

async function enderecoPorCep(cep, num) {
  try {
    const d = await (await fetch(`https://viacep.com.br/ws/${cep}/json/`)).json();
    if (d && !d.erro) return { cep: d.cep, rua: d.logradouro || '', num, bairro: d.bairro || '', cidade: d.localidade || '', uf: d.uf || '', estado: d.uf || '', comp: '' };
  } catch (_) {}
  return null;
}

function senhaAleatoria() {
  // letras + números (o app exige os dois), 20 caracteres
  return 'Dm' + crypto.randomBytes(12).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 14) + '7x';
}

(async () => {
  let salvas = {};
  if (fs.existsSync(ARQ_SAIDA)) {
    const m = fs.readFileSync(ARQ_SAIDA, 'utf8').match(/window\.FX_DEMO_CONTAS\s*=\s*(\[[\s\S]*\]);/);
    if (m) JSON.parse(m[1]).forEach((c) => { salvas[c.chave] = c; });
  }

  const resultado = [];
  for (const c of CONTAS) {
    process.stdout.write(`- ${c.nome}: `);
    let senha = salvas[c.chave] && salvas[c.chave].senha;
    let sessao;
    try {
      if (senha) {
        sessao = await chamar(authUrl('signInWithPassword'), { email: c.email, password: senha, returnSecureToken: true });
        console.log('já existe (conferida)');
      } else {
        senha = senhaAleatoria();
        sessao = await chamar(authUrl('signUp'), { email: c.email, password: senha, returnSecureToken: true });
        const uid = sessao.localId, token = sessao.idToken;
        const perfil = { nome: c.nome, email: c.email, whatsapp: c.whatsapp, tipo: c.tipo, demo: true, criadoEm: Date.now() };
        if (c.tipo === 'cliente') perfil.cadastroCompleto = true;
        else perfil.financeiro = { saldo: 0 };
        if (c.tipo === 'entregador') Object.assign(perfil, { cnh: c.cnh }, c.veiculo);
        if (c.tipo === 'loja') {
          perfil.responsavel = 'Demo Responsável';
          const end = await enderecoPorCep(c.cep, c.num);
          if (end) perfil.endereco = end;
        }
        await dbPut(`usuarios/${uid}`, perfil, token);
        await dbPut(`telefoneParaEmail/${c.whatsapp}`, c.email, token);
        if (c.tipo === 'cliente') await dbPatch(`clientesGlobais/${c.whatsapp}`, { nome: c.nome, whatsapp: c.whatsapp, uid, cadastroCompleto: true }, token);
        console.log('criada');
      }
      resultado.push({ chave: c.chave, tipo: c.tipo, nome: c.nome, whatsapp: c.whatsapp, email: c.email, senha });
    } catch (e) {
      console.log('ERRO: ' + e.message);
      if (String(e.message).includes('EMAIL_EXISTS')) console.log('  (esse e-mail já existe no Firebase, mas a senha não está em teste/demo-contas.js — apague a conta no console do Firebase e rode de novo)');
    }
  }

  fs.mkdirSync(path.dirname(ARQ_SAIDA), { recursive: true });
  fs.writeFileSync(ARQ_SAIDA,
    '// Gerado por tools/demo/criar-contas-demo.js — contas DEMO, só para teste local.\n' +
    '// NÃO publicar nem compartilhar. Pasta teste/ fica fora do Git e do site publicado.\n' +
    'window.FX_DEMO_CONTAS = ' + JSON.stringify(resultado, null, 2) + ';\n');
  console.log(`\n${resultado.length} de ${CONTAS.length} contas prontas. Arquivo: teste/demo-contas.js`);
  console.log('Entregadores demo precisam ter os documentos aprovados no painel master para aceitar rotas.');
})();
