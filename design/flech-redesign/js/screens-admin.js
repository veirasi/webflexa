/* ============ CONSOLE ADMIN (desktop) ============ */
const D = def => screen({ kind: 'desktop', group: 'adm', ...def });
const dateBtn = `<button class="btn btn-sm btn-line">${ic('calendar', 16)} Hoje, 2 dez</button>`;
const bellBtn = `<button class="ab-btn dot-badge" style="width:38px;height:38px;border-radius:12px">${ic('bell', 18)}</button>`;
const kpiCard = (label, val, delta, vals, color = 'var(--brand)', down = false) => `
  <div class="kpi"><small>${label}</small><div class="flex"><b>${val}</b>${spark(vals, { w: 80, h: 30, color })}</div><span class="delta ${down ? 'down' : ''}">${ic(down ? 'arrowDown' : 'arrowUp', 13)} ${delta}</span></div>`;
const USERS = [
  ['AL', 35, 'Ateliê Lume', 'Carolina Mendes', 'Lojista', 'brand', 'São Paulo', 'Ativo', 'ok', '12/03/2025', '4,9'],
  ['DS', 260, 'Diego Santana', 'Honda CG · FLX-2B41', 'Entregador', 'ok', 'São Paulo', 'Online', 'ok', '02/05/2025', '4,9'],
  ['CB', 190, 'Casa Brava', 'Rodrigo Lima', 'Lojista', 'brand', 'Osasco', 'Ativo', 'ok', '19/07/2025', '4,7'],
  ['KR', 140, 'Kelly Rocha', 'Bike · elétrica', 'Entregador', 'ok', 'São Paulo', 'Em análise', 'amber', '30/11/2026', '—'],
  ['MC', 330, 'Marina Costa', 'cliente@…', 'Cliente', 'blue', 'São Paulo', 'Ativo', 'ok', '28/11/2026', '—'],
  ['ES', 50, 'Empório Sol', 'Sueli Prado', 'Lojista', 'brand', 'Barueri', 'Inadimplente', 'danger', '04/02/2026', '4,5'],
  ['LM', 30, 'Lucas Martins', 'Honda Biz · GHT-9K22', 'Entregador', 'ok', 'São Paulo', 'Offline', 'brand', '15/09/2025', '4,8'],
  ['PG', 290, 'Pedro Gomes', 'cliente@…', 'Cliente', 'blue', 'Cotia', 'Bloqueado', 'danger', '10/10/2026', '—'],
];

D({
  id: 'adm-login', title: 'Console · login',
  note: 'Tela dividida: arte da marca à esquerda e login com verificação em duas etapas à direita.',
  html: () => `<div style="display:grid;grid-template-columns:1.1fr 1fr;height:100%">
    <div style="position:relative;overflow:hidden;background:radial-gradient(70% 60% at 30% 40%,#6a3df0,#24106b 55%,#0b0912);color:#fff;padding:48px;display:flex;flex-direction:column">
      <div style="position:absolute;inset:0;opacity:.5">${mapSVG({ w: 760, h: 860, dark: true, many: Array.from({ length: 40 }, (_, i) => [(i * 97) % 740 + 10, (i * 131) % 840 + 10, ['r', 'a', 'g'][i % 3]]), seed: 14 })}</div>
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,#0b091200,#0b0912ee)"></div>
      <div class="flex" style="position:relative;gap:12px">${logoMark(44)}<b style="font-size:26px;letter-spacing:-.04em">flech</b></div>
      <div style="position:relative;margin-top:auto">
        <h1 style="font-size:52px;line-height:1;letter-spacing:-.05em;margin:0;font-weight:760">Toda a operação<br>em <span style="color:var(--amber)">tempo real.</span></h1>
        <p style="color:#bdb6d6;font-size:17px;max-width:440px;line-height:1.5">312 lojas, 87 entregadores online e 2.418 pacotes andando agora.</p>
      </div>
    </div>
    <div style="display:grid;place-items:center;background:var(--bg)">
      <div style="width:380px">
        <h2 class="h-lg">Console Flech</h2><p class="lead">Acesso restrito à equipe.</p>
        <div class="mt24">${fld('E-mail', 'master@flech.app', { icon: 'user' })}${fld('Senha', '••••••••••••', { icon: 'lock', type: 'password' })}
        <span class="fld-l">Código do autenticador</span><div class="otp mt8" style="justify-content:flex-start"><span>3</span><span>1</span><span>9</span><span class="on"></span><span></span><span></span></div></div>
        <button class="btn btn-primary mt24" data-go="adm-visao">Entrar no console</button>
        <p class="tiny muted center mt16">${ic('shield', 13)} Acesso registrado com IP e horário</p>
      </div>
    </div></div>`,
});

D({
  id: 'adm-visao', title: 'Console · visão geral',
  note: 'Cinco números do dia com tendência, gráfico por hora comparando com ontem, status das rotas, mapa ao vivo e o que está acontecendo agora.',
  html: () => adm('adm-visao', 'Visão geral', 'Terça, 2 de dezembro · atualizado há 8 s', `${dateBtn}<button class="btn btn-sm btn-line">${ic('download', 16)} Exportar</button>${bellBtn}`, `
    <div class="adm-kpis">
      ${kpiCard('Lojistas ativos', '312', '8 novos', [12, 14, 13, 16, 18, 17, 21])}
      ${kpiCard('Entregadores online', '87', '12%', [40, 52, 61, 58, 70, 82, 87], '#12a36b')}
      ${kpiCard('Pacotes hoje', '2.418', '9,4%', [200, 340, 300, 420, 380, 460, 520], '#ffb020')}
      ${kpiCard('Rotas em andamento', '64', '3', [30, 44, 52, 48, 61, 58, 64], '#2f7cf6')}
      ${kpiCard('Receita hoje', 'R$ 18,4 mil', '6,1%', [8, 10, 9, 13, 15, 14, 18], '#6a3df0')}
    </div>
    <div class="adm-grid" style="grid-template-columns:2fr 1fr">
      <div class="card"><div class="card-h"><div><h3>Pacotes por hora</h3><small>Hoje comparado com ontem</small></div><div class="legend"><span><i style="background:#6a3df0"></i>Hoje</span><span><i style="background:#ffb020"></i>Ontem</span></div></div>
        ${area([[20, 35, 80, 140, 210, 260, 230, 280, 320, 290, 240, 180], [30, 40, 70, 120, 170, 230, 240, 250, 270, 260, 200, 150]], { h: 210, labels: ['07h', '09h', '11h', '13h', '15h', '17h', '19h'] })}</div>
      <div class="card"><div class="card-h"><h3>Status das rotas</h3><small>hoje</small></div>
        <div class="flex" style="gap:20px">${donut([{ v: 64, c: '#6a3df0' }, { v: 12, c: '#ffb020' }, { v: 188, c: '#12a36b' }, { v: 7, c: '#e5484d' }], 150, 20, '<div><b style="font-size:26px;letter-spacing:-.03em">271</b><div class="tiny muted">rotas</div></div>')}
          <div style="flex:1;display:flex;flex-direction:column;gap:10px;font-size:13.5px">${[['Em rota', 64, '#6a3df0'], ['Buscando', 12, '#ffb020'], ['Concluídas', 188, '#12a36b'], ['Canceladas', 7, '#e5484d']].map(s => `<div class="flex between"><span class="flex" style="gap:8px"><i style="width:10px;height:10px;border-radius:3px;background:${s[2]}"></i>${s[0]}</span><b class="num">${s[1]}</b></div>`).join('')}</div></div></div>
    </div>
    <div class="adm-grid" style="grid-template-columns:1.3fr 1fr 1fr">
      <div class="card" style="padding:0;overflow:hidden;position:relative;min-height:300px"><div style="position:absolute;inset:0">${mapSVG({ w: 520, h: 320, many: Array.from({ length: 34 }, (_, i) => [(i * 83) % 500 + 10, (i * 59) % 300 + 10, ['r', 'a', 'g'][i % 3]]), seed: 15 })}</div>
        <span class="float-pill" style="left:14px;top:14px"><i class="live"></i>64 rotas ao vivo</span><button class="btn btn-sm btn-dark" style="position:absolute;right:14px;bottom:14px" data-go="adm-rotas">Abrir mapa ${ic('arrowR', 15)}</button></div>
      <div class="card"><div class="card-h"><h3>Top lojistas</h3><small>pacotes hoje</small></div>
        ${[['AL', 35, 'Ateliê Lume', 84], ['CB', 190, 'Casa Brava', 71], ['ES', 50, 'Empório Sol', 52], ['LV', 300, 'Livraria Vão', 38], ['MF', 110, 'Mercado Flor', 31]].map((l, i) => `<div class="flex" style="padding:7px 0"><span class="mono tiny muted" style="width:14px">${i + 1}</span>${av(l[0], l[1], 30)}<span class="grow" style="font-size:13.5px;font-weight:550">${l[2]}</span><div style="width:70px;height:6px;border-radius:9px;background:var(--surface-2)"><div style="width:${l[3]}%;height:100%;border-radius:9px;background:var(--brand)"></div></div><b class="num" style="width:26px;text-align:right;font-size:13.5px">${l[3]}</b></div>`).join('')}</div>
      <div class="card"><div class="card-h"><h3>Agora</h3><span class="live"></span></div>
        <div class="feed-i">${tile('check', 'ok')}<div><b>R-2041</b> concluída por Diego S.<time>há 1 min</time></div></div>
        <div class="feed-i">${tile('shield', 'amber')}<div>Kelly Rocha enviou <b>CNH</b> para análise<time>há 4 min</time></div></div>
        <div class="feed-i">${tile('alert', 'danger')}<div>Chamado <b>#318</b>: pacote avariado<time>há 9 min</time></div></div>
        <div class="feed-i">${tile('store', 'brand')}<div><b>Mercado Flor</b> criou conta<time>há 12 min</time></div></div>
      </div>
    </div>`),
});

const usersTable = () => `<div class="card" style="padding:6px 8px"><table class="tbl"><thead><tr><th style="width:36px"><span class="check"></span></th><th>Usuário</th><th>Tipo</th><th>Cidade</th><th>Status</th><th>Desde</th><th>Nota</th><th></th></tr></thead><tbody>
  ${USERS.map(u => `<tr data-go="adm-usuario"><td><span class="check"></span></td><td><div class="who">${av(u[0], u[1], 34)}<div><b>${u[2]}</b><small>${u[3]}</small></div></div></td><td>${badge(u[4], u[5])}</td><td>${u[6]}</td><td>${badge(u[7], u[8])}</td><td class="num muted">${u[9]}</td><td class="num">${u[10] !== '—' ? '★ ' + u[10] : '—'}</td><td style="color:var(--muted)">${ic('dots', 18)}</td></tr>`).join('')}
  </tbody></table></div>`;

D({
  id: 'adm-usuarios', title: 'Console · usuários',
  note: 'Tabela única com abas por tipo, busca, filtros e status coloridos. Clique numa linha para ver o detalhe.',
  html: () => adm('adm-usuarios', 'Usuários', '4.912 cadastros · 312 lojistas · 418 entregadores', `<div class="search">${ic('search', 16)}Buscar nome, CPF, WhatsApp</div><button class="btn btn-sm btn-line">${ic('filter', 16)} Filtros</button><button class="btn btn-sm btn-primary">${ic('plus', 16)} Convidar</button>`, `
    <div class="tabs"><button class="on">Todos <em>4.912</em></button><button>Lojistas <em>312</em></button><button>Entregadores <em>418</em></button><button>Clientes <em>4.182</em></button><button>Bloqueados <em>14</em></button></div>
    ${usersTable()}
    <div class="flex between mt16 tiny muted"><span>Mostrando 1–8 de 4.912</span><div class="flex" style="gap:6px"><button class="btn btn-sm btn-line">${ic('chevL', 16)}</button><button class="btn btn-sm btn-dark">1</button><button class="btn btn-sm btn-line">2</button><button class="btn btn-sm btn-line">3</button><button class="btn btn-sm btn-line">${ic('chevR', 16)}</button></div></div>`),
});

D({
  id: 'adm-usuario', title: 'Console · detalhe do usuário (gaveta)',
  note: 'Gaveta lateral: abre por cima da tabela sem perder a posição. Histórico, números e ações de bloqueio.',
  html: () => `${getScreen('adm-usuarios').html()}<div class="scrim" data-go="adm-usuarios"></div>
    <div class="drawer">
      <div class="flex between"><span class="bd bd-ok">Online agora</span><button class="ab-btn" data-go="adm-usuarios">${ic('x', 18)}</button></div>
      <div class="flex mt20" style="gap:16px">${av('DS', 260, 72)}<div><h2 class="h-md">Diego Santana</h2><div class="tiny muted">Entregador · desde mai/2025</div><div class="flex mt8" style="gap:6px">${badge('★ 4,9', 'amber')}${badge('Nível Ouro', 'brand')}</div></div></div>
      <div class="g3 mt20"><div class="kpi" style="padding:12px"><small>Entregas</small><b style="font-size:20px">1.284</b></div><div class="kpi" style="padding:12px"><small>Aceitação</small><b style="font-size:20px">96%</b></div><div class="kpi" style="padding:12px"><small>Ganho mês</small><b style="font-size:20px">R$ 4,2k</b></div></div>
      <div class="sec"><h2>Contato e veículo</h2></div>
      <div class="card"><div class="kv"><span>WhatsApp</span><b>(11) 9 8123-4410</b></div><div class="kv"><span>CPF</span><b>***.482.***-10</b></div><div class="kv"><span>Veículo</span><b>Honda CG 160 · FLX-2B41</b></div><div class="kv"><span>Chave Pix</span><b>CPF</b></div></div>
      <div class="sec"><h2>Últimas rotas</h2></div>
      <div class="list">${row(tile('route', 'brand'), 'R-2041 · Ateliê Lume', 'Hoje · 5/5 entregas', '<span class="row-r num">R$ 59,29</span>')}${row(tile('route', 'brand'), 'R-2037 · Casa Brava', 'Hoje · 3/3 entregas', '<span class="row-r num">R$ 34,30</span>')}</div>
      <div class="btns mt20"><button class="btn btn-md btn-line">${ic('chat', 18)} Mensagem</button><button class="btn btn-md btn-danger">${ic('lock', 18)} Bloquear</button></div>
    </div>`,
});

D({
  id: 'adm-rotas', title: 'Console · rotas ao vivo',
  note: 'Mapa da operação inteira com lista lateral filtrável. Selecionar uma rota destaca o trajeto.',
  html: () => adm('adm-rotas', 'Rotas ao vivo', '64 em rota · 12 buscando entregador', `${seg(['Todas', 'Em rota', 'Buscando', 'Atrasadas'], 0)}${bellBtn}`, `
    <div style="display:grid;grid-template-columns:360px 1fr;gap:14px;height:100%">
      <div class="card" style="overflow:auto;padding:8px 14px">
        ${[['R-2041', 'Ateliê Lume', 'Diego S.', 'rota', 3, 5, 'DS', 260], ['R-2042', 'Ateliê Lume', 'Buscando · 0:47', 'busca', 0, 4, '', 0], ['R-2039', 'Casa Brava', 'Kelly R.', 'coleta', 0, 3, 'KR', 140], ['R-2035', 'Empório Sol', 'Lucas M. · atrasada 9 min', 'pend', 2, 6, 'LM', 30], ['R-2033', 'Mercado Flor', 'Ana P.', 'rota', 4, 5, 'AP', 200], ['R-2030', 'Livraria Vão', 'João V.', 'rota', 1, 2, 'JV', 80]].map((r, i) => `
          <div style="padding:12px;border-radius:14px;margin:4px 0;${i === 0 ? 'background:var(--brand-soft);box-shadow:inset 0 0 0 1.5px var(--brand)' : ''}">
            <div class="flex between"><b class="mono">${r[0]}</b>${st(r[3])}</div>
            <div class="flex mt8">${r[6] ? av(r[6], r[7], 28) : `<span class="tile tile-amber" style="width:28px;height:28px;border-radius:9px">${ic('search', 14)}</span>`}<div class="grow"><div style="font-size:13.5px;font-weight:550">${r[1]}</div><div class="tiny muted">${r[2]}</div></div><span class="tiny muted num">${r[4]}/${r[5]}</span></div>
            <div class="prog mt8">${Array.from({ length: r[5] }, (_, k) => `<i class="${k < r[4] ? 'on' : ''}"></i>`).join('')}</div>
          </div>`).join('')}
      </div>
      <div class="card" style="padding:0;overflow:hidden;position:relative;min-height:640px">
        <div style="position:absolute;inset:0">${mapSVG({ w: 900, h: 700, route: 'M120 600 C 200 520, 260 500, 330 430 S 470 330, 520 300', ahead: 'M520 300 C 600 260, 650 200, 720 160', pts: [{ x: 120, y: 600, t: 'store' }, { x: 230, y: 515, t: 'done' }, { x: 330, y: 430, t: 'done' }, { x: 620, y: 230, n: 4 }, { x: 720, y: 160, n: 5 }], rider: [520, 300], heading: 50, many: Array.from({ length: 40 }, (_, i) => [(i * 113) % 880 + 10, (i * 71) % 680 + 10, ['r', 'a', 'g'][i % 3]]), seed: 16 })}</div>
        <div class="card" style="position:absolute;right:16px;top:16px;width:280px">
          <div class="flex">${av('DS', 260, 40)}<div class="grow"><b>Diego Santana</b><div class="tiny muted">R-2041 · parada 3 de 5</div></div></div>
          <div class="kv mt8"><span>Velocidade</span><b>28 km/h</b></div><div class="kv"><span>Próxima parada</span><b>~8 min</b></div><div class="kv"><span>Valor da rota</span><b>R$ 58,00</b></div>
        </div>
        <div class="legend" style="position:absolute;left:16px;bottom:16px;background:var(--surface);padding:10px 14px;border-radius:12px;box-shadow:var(--shadow)"><span><i style="background:#6a3df0;border-radius:9px"></i>Entregador</span><span><i style="background:#ffb020;border-radius:9px"></i>Loja</span><span><i style="background:#22c38e;border-radius:9px"></i>Entregue</span></div>
      </div>
    </div>`),
});

D({
  id: 'adm-financeiro', title: 'Console · financeiro',
  note: 'Receita, comissões, saques para aprovar em lote e movimentações recentes.',
  html: () => adm('adm-financeiro', 'Financeiro', 'Dezembro de 2026', `${seg(['7d', '30d', '90d', 'Ano'], 1)}<button class="btn btn-sm btn-line">${ic('download', 16)} CSV</button>`, `
    <div class="adm-kpis" style="grid-template-columns:repeat(4,1fr)">
      ${kpiCard('Volume transacionado', 'R$ 412 mil', '14%', [20, 28, 26, 34, 40, 38, 46])}
      ${kpiCard('Receita Flech', 'R$ 38,7 mil', '11%', [10, 12, 14, 13, 16, 18, 19], '#12a36b')}
      ${kpiCard('Saques pendentes', 'R$ 9.840', '23 pedidos', [5, 8, 6, 9, 7, 10, 12], '#ffb020')}
      ${kpiCard('Reembolsos', 'R$ 1.120', '2%', [6, 5, 7, 4, 5, 3, 4], '#e5484d', true)}
    </div>
    <div class="adm-grid" style="grid-template-columns:1.4fr 1fr">
      <div class="card"><div class="card-h"><div><h3>Receita por dia</h3><small>comissão + taxas</small></div></div>${bars([820, 940, 1100, 980, 1240, 1520, 1380, 1180, 1290, 1410, 1600, 1720, 1490, 1350, 1580, 1690, 1820, 1760, 1940, 2010, 1880, 2120, 2200, 1980, 2250, 2310, 2180, 2400, 2290, 2460], { w: 700, h: 200, hi: 29 })}</div>
      <div class="card"><div class="card-h"><h3>Saques para aprovar</h3><button class="btn btn-sm btn-primary">Aprovar todos</button></div>
        ${[['DS', 260, 'Diego Santana', 742.3], ['LM', 30, 'Lucas Martins', 380], ['AP', 200, 'Ana Paula', 512.9], ['JV', 80, 'João Vitor', 214.6], ['KR', 140, 'Kelly Rocha', 96]].map(s => `<div class="flex" style="padding:9px 0;border-bottom:1px solid var(--line)">${av(s[0], s[1], 32)}<div class="grow"><b style="font-size:13.5px">${s[2]}</b><div class="tiny muted">Pix CPF · há 12 min</div></div><b class="num" style="font-size:14px">${brl(s[3])}</b><button class="ab-btn" style="width:32px;height:32px;border-radius:10px;color:var(--ok)">${ic('check', 16)}</button></div>`).join('')}</div>
    </div>
    <div class="card mt16" style="padding:6px 8px"><table class="tbl"><thead><tr><th>Data</th><th>Descrição</th><th>Usuário</th><th>Tipo</th><th style="text-align:right">Valor</th></tr></thead><tbody>
      ${[['02/12 15:41', 'Rota R-2041 concluída', 'Ateliê Lume', 'Comissão', 'ok', '+ R$ 3,20'], ['02/12 15:12', 'Recarga Pix', 'Casa Brava', 'Entrada', 'blue', '+ R$ 800,00'], ['02/12 14:58', 'Saque', 'Lucas Martins', 'Saída', 'amber', '− R$ 380,00'], ['02/12 14:20', 'Reembolso #FL-4816', 'Ateliê Lume', 'Reembolso', 'danger', '− R$ 12,40']].map(t => `<tr><td class="num muted">${t[0]}</td><td><b style="font-weight:600">${t[1]}</b></td><td>${t[2]}</td><td>${badge(t[3], t[4])}</td><td class="num" style="text-align:right;font-weight:600">${t[5]}</td></tr>`).join('')}
    </tbody></table></div>`),
});

D({
  id: 'adm-documentos', title: 'Console · análise de documentos',
  note: 'Fila de documentos à esquerda e visualizador à direita, com checklist do que conferir e aprovar/reprovar com motivo.',
  html: () => adm('adm-documentos', 'Documentos', '7 aguardando análise · tempo médio 2 h', `${seg(['Pendentes', 'Aprovados', 'Reprovados'], 0)}`, `
    <div style="display:grid;grid-template-columns:340px 1fr;gap:14px">
      <div class="card" style="padding:8px">
        ${[['KR', 140, 'Kelly Rocha', 'CNH', 'há 4 min', 1], ['JV', 80, 'João Vitor', 'CRLV', 'há 22 min'], ['RS', 10, 'Renato Silva', 'Selfie', 'há 1 h'], ['TF', 170, 'Tainá Freitas', 'CNH', 'há 2 h'], ['GB', 230, 'Gustavo B.', 'Chave Pix', 'há 3 h']].map(d => `<div class="flex" style="padding:12px;border-radius:14px;${d[5] ? 'background:var(--brand-soft);box-shadow:inset 0 0 0 1.5px var(--brand)' : ''}">${av(d[0], d[1], 38)}<div class="grow"><b style="font-size:14px">${d[2]}</b><div class="tiny muted">${d[3]} · ${d[4]}</div></div>${ic('chevR', 16)}</div>`).join('')}
      </div>
      <div class="card" style="padding:22px">
        <div class="flex between"><div class="flex">${av('KR', 140, 44)}<div><h3 class="h-md" style="font-size:17px">Kelly Rocha · CNH</h3><div class="tiny muted">Enviado hoje 15:37 · entregador de bike elétrica</div></div></div><div class="flex" style="gap:8px"><button class="btn btn-sm btn-line">${ic('refresh', 15)} Girar</button><button class="btn btn-sm btn-line">${ic('search', 15)} Zoom</button></div></div>
        <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:20px;margin-top:18px">
          <div style="background:var(--surface-2);border-radius:18px;padding:28px;display:grid;place-items:center">
            <div class="doc-mock" style="width:100%;max-width:440px"><div class="tt">REPÚBLICA FEDERATIVA DO BRASIL · CARTEIRA NACIONAL DE HABILITAÇÃO</div><div class="ph"></div>${[34, 46, 58, 70, 82].map((t, i) => `<div class="ln" style="top:${t}%;width:${[52, 40, 46, 30, 50][i]}%"></div>`).join('')}</div>
          </div>
          <div>
            <h3 style="margin:0 0 10px;font-size:14px">Conferir</h3>
            ${['Foto nítida e sem reflexo', 'Nome igual ao cadastro', 'CPF igual ao cadastro', 'Validade em dia (2031)', 'Categoria compatível'].map((c, i) => `<div class="flex" style="padding:8px 0;font-size:14px"><span class="check ${i < 4 ? 'on' : ''}" style="${i < 4 ? 'background:var(--ok);border-color:var(--ok)' : ''}">${ic('check', 14)}</span>${c}</div>`).join('')}
            <div class="kv mt12"><span>Nome no cadastro</span><b>Kelly Rocha</b></div><div class="kv"><span>CPF</span><b>***.119.***-40</b></div>
            <div class="textarea mt12" style="min-height:70px;font-size:13.5px">Motivo da reprovação (se houver)</div>
            <div class="btns mt16"><button class="btn btn-md btn-danger">${ic('x', 18)} Reprovar</button><button class="btn btn-md btn-ok">${ic('check', 18)} Aprovar</button></div>
          </div>
        </div>
      </div>
    </div>`),
});

D({
  id: 'adm-publicidade', title: 'Console · publicidade e banners',
  note: 'Banners com prévia real, onde aparecem, período e desempenho (cliques). Botão para criar abre o modal.',
  html: () => adm('adm-publicidade', 'Publicidade', 'Banners exibidos no app do cliente e no rastreio', `<button class="btn btn-sm btn-primary" data-go="adm-novo-banner">${ic('plus', 16)} Novo banner</button>`, `
    <div class="tabs"><button class="on">Banners <em>6</em></button><button>PubFlech <em>3</em></button><button>Encerrados</button></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">
      ${[['Frete grátis na Casa Brava<br>até domingo', 'Use o cupom FLECH10', 'linear-gradient(135deg,#ff7a45,#ff3d77)', 'Ativo', 'ok', '12.480', '3,8%'], ['Black Week do<br>Empório Sol', 'Até 40% off em cestas', 'linear-gradient(135deg,#16121f,#6a3df0)', 'Ativo', 'ok', '9.102', '2,9%'], ['Seja entregador<br>Flech', 'Ganhe por rota, receba no Pix', 'linear-gradient(135deg,#0f9c63,#34d399)', 'Agendado', 'amber', '—', '—'], ['Livraria Vão:<br>leve 3 pague 2', 'Só esta semana', 'linear-gradient(135deg,#2f7cf6,#7cc0ff)', 'Ativo', 'ok', '4.330', '2,1%'], ['Natal com entrega<br>no mesmo dia', 'Campanha institucional', 'linear-gradient(135deg,#b4232a,#ff6b70)', 'Rascunho', 'brand', '—', '—'], ['Mercado Flor<br>chegou na Flech', 'Hortifrúti em 30 min', 'linear-gradient(135deg,#ffb020,#ff8a00)', 'Pausado', 'danger', '1.920', '1,4%']].map(b => `
        <div class="card" style="padding:12px"><div class="banner-ad" style="background:${b[2]}"><span class="blob"></span><b>${b[0]}</b><small>${b[1]}</small></div>
          <div class="flex between mt12">${badge(b[3], b[4])}<span class="tiny muted">Rastreio · App</span></div>
          <div class="flex between mt8" style="font-size:13px"><span class="muted">${ic('eye', 14)}</span><b class="num grow" style="margin-left:6px">${b[5]}</b><span class="muted">CTR</span><b class="num" style="margin-left:6px">${b[6]}</b></div></div>`).join('')}
    </div>`),
});

D({
  id: 'adm-novo-banner', title: 'Console · modal novo banner',
  note: 'Modal com formulário e prévia ao vivo do banner como o cliente vai ver.',
  html: () => `${getScreen('adm-publicidade').html()}<div class="scrim" data-go="adm-publicidade"></div>
    <div class="adm-dialog" style="width:760px">
      <div class="flex between"><h2 class="h-md">Novo banner</h2><button class="ab-btn" data-go="adm-publicidade">${ic('x', 18)}</button></div>
      <div style="display:grid;grid-template-columns:1fr 280px;gap:24px;margin-top:20px">
        <div>${fld('Título', 'Natal com entrega no mesmo dia')}${fld('Subtítulo', 'Peça até 16h e receba hoje')}
          <div class="fld-2">${fld('Início', '15/12/2026', { icon: 'calendar' })}${fld('Fim', '24/12/2026', { icon: 'calendar' })}</div>
          <span class="fld-l">Onde exibir</span><div class="flex mt8" style="gap:8px"><button class="chip on">App do cliente</button><button class="chip on">Rastreio</button><button class="chip">App do lojista</button></div>
          <span class="fld-l" style="display:block;margin-top:16px">Cor</span><div class="flex mt8">${['#b4232a', '#6a3df0', '#0f9c63', '#2f7cf6', '#ffb020'].map((c, i) => `<span style="width:30px;height:30px;border-radius:10px;background:${c};${i === 0 ? 'box-shadow:0 0 0 3px var(--surface),0 0 0 5px ' + c : ''}"></span>`).join('')}</div>
        </div>
        <div><span class="fld-l">Prévia</span><div style="margin-top:8px;border-radius:24px;background:var(--bg);padding:14px;border:1px solid var(--line)"><div class="banner-ad" style="background:linear-gradient(135deg,#b4232a,#ff6b70)"><span class="blob"></span><small style="opacity:1;font-weight:700;font-size:10px;letter-spacing:.1em">PUBLICIDADE</small><b>Natal com entrega<br>no mesmo dia</b><small>Peça até 16h e receba hoje</small></div><div class="list mt12" style="padding:2px 12px">${row(av('AL', 35, 34), 'Ateliê Lume', 'a caminho', '')}</div></div></div>
      </div>
      <div class="flex mt24" style="justify-content:flex-end;gap:10px"><button class="btn btn-md btn-line" style="width:auto;padding:0 20px" data-go="adm-publicidade">Salvar rascunho</button><button class="btn btn-md btn-primary" style="width:auto;padding:0 24px" data-go="adm-publicidade">Publicar banner</button></div>
    </div>`,
});

D({
  id: 'adm-chamados', title: 'Console · chamados (suporte)',
  note: 'Caixa de entrada de suporte: lista, conversa com contexto da rota e respostas prontas.',
  html: () => adm('adm-chamados', 'Chamados', '3 abertos · tempo de resposta 6 min', `${seg(['Abertos', 'Meus', 'Resolvidos'], 0)}`, `
    <div style="display:grid;grid-template-columns:340px 1fr 300px;gap:14px;height:100%">
      <div class="card" style="padding:8px">
        ${[['#318', 'Pacote avariado', 'Casa Brava', 'há 9 min', 'danger', 'Urgente', 1], ['#317', 'Cliente não recebeu código', 'Marina C.', 'há 22 min', 'amber', 'Médio'], ['#316', 'Dúvida sobre taxa de espera', 'Diego S.', 'há 1 h', 'brand', 'Baixo'], ['#315', 'Trocar chave Pix', 'Lucas M.', 'ontem', 'ok', 'Resolvido']].map(t => `<div style="padding:12px;border-radius:14px;${t[6] ? 'background:var(--brand-soft);box-shadow:inset 0 0 0 1.5px var(--brand)' : ''}"><div class="flex between"><b class="mono tiny">${t[0]}</b>${badge(t[5], t[4])}</div><b style="display:block;font-size:14px;margin-top:6px">${t[1]}</b><div class="tiny muted">${t[2]} · ${t[3]}</div></div>`).join('')}
      </div>
      <div class="card" style="display:flex;flex-direction:column;padding:0">
        <div class="flex between" style="padding:16px 18px;border-bottom:1px solid var(--line)"><div><b>#318 · Pacote avariado</b><div class="tiny muted">Casa Brava · rota R-2039</div></div><button class="btn btn-sm btn-ok">${ic('check', 15)} Resolver</button></div>
        <div class="msgs" style="padding:18px;flex:1">
          <span class="msg-day">Hoje, 15:32</span>
          <div class="msg">O cliente disse que a caixa chegou amassada e a vela quebrou. Tenho a foto.<time>15:32</time></div>
          <div class="msg" style="padding:6px"><div style="width:200px;height:120px;border-radius:14px;background:linear-gradient(135deg,#d9c6a5,#9c7b52)"></div></div>
          <div class="msg me">Oi Rodrigo! Já vi a foto. Vou abrir o reembolso do frete e falar com a entregadora.<time>15:35</time></div>
        </div>
        <div class="composer" style="padding:12px 14px;border-radius:0 0 18px 18px"><span class="inp"><input placeholder="Responder…"></span><button class="ab-btn" style="background:var(--brand);color:#fff;border:0">${ic('send', 18)}</button></div>
      </div>
      <div class="card"><h3 style="margin:0 0 12px;font-size:14px">Contexto</h3>
        <div class="flex">${av('CB', 190, 38)}<div><b style="font-size:14px">Casa Brava</b><div class="tiny muted">Lojista · 4,7★</div></div></div>
        <div class="kv mt12"><span>Rota</span><b class="mono">R-2039</b></div><div class="kv"><span>Entregadora</span><b>Kelly R.</b></div><div class="kv"><span>Pacote</span><b>#FL-4790</b></div><div class="kv"><span>Valor</span><b>R$ 89,00</b></div>
        <h3 style="margin:16px 0 10px;font-size:14px">Ações rápidas</h3>
        <div style="display:flex;flex-direction:column;gap:8px"><button class="btn btn-sm btn-line" style="width:100%">${ic('refresh', 15)} Reembolsar frete</button><button class="btn btn-sm btn-line" style="width:100%">${ic('chat', 15)} Falar com entregadora</button><button class="btn btn-sm btn-line" style="width:100%">${ic('route', 15)} Ver rota</button></div>
      </div>
    </div>`),
});

D({
  id: 'adm-config', title: 'Console · configurações e taxas',
  note: 'Regras do negócio em um só lugar: comissões, taxa de espera, carência, trava de coleta, cidades e recursos ligados.',
  html: () => adm('adm-config', 'Configurações', 'Regras da plataforma · mudanças valem para novas rotas', `<button class="btn btn-sm btn-line">Descartar</button><button class="btn btn-sm btn-primary">Salvar alterações</button>`, `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
      <div class="card"><div class="card-h"><h3>Taxas e comissões</h3>${tile('dollar', 'brand')}</div>
        <div class="fld-2">${fld('Comissão sobre a rota', '5', { suffix: '<b>%</b>' })}${fld('Taxa do entregador', '2', { suffix: '<b>%</b>' })}</div>
        <div class="fld-2">${fld('Taxa de espera', '0,50', { prefix: 'R$', suffix: '<span class="tiny">/min</span>' })}${fld('Carência da espera', '5', { suffix: '<span class="tiny">min</span>' })}</div>
        <div class="fld-2">${fld('Preço base por km', '1,80', { prefix: 'R$' })}${fld('Entrega na porta', '3,00', { prefix: 'R$' })}</div>
      </div>
      <div class="card"><div class="card-h"><h3>Regras de rota</h3>${tile('route', 'amber')}</div>
        <div class="fld-2">${fld('Prazo para coletar', '20', { suffix: '<span class="tiny">min</span>' })}${fld('Tempo para aceitar', '20', { suffix: '<span class="tiny">seg</span>' })}</div>
        <div class="fld-2">${fld('Máx. cidades por rota', '3')}${fld('Máx. pacotes por rota', '12')}</div>
        <span class="fld-l">Cidades atendidas</span><div class="flex mt8" style="flex-wrap:wrap;gap:8px">${['São Paulo', 'Osasco', 'Barueri', 'Cotia', 'Taboão da Serra'].map(c => `<span class="chip">${c} ${ic('x', 13)}</span>`).join('')}<span class="chip" style="color:var(--brand)">${ic('plus', 14)} Adicionar</span></div>
      </div>
      <div class="card" style="grid-column:1/-1"><div class="card-h"><h3>Recursos</h3></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;column-gap:40px">
          ${[['Código de entrega por WhatsApp', 'Cliente recebe o código só quando o entregador chega', 1], ['Pagamento combinado na entrega', 'Cliente paga o produto via Pix na porta', 1], ['Rotas com várias cidades', 'Permite até 3 cidades por rota', 1], ['Avaliação obrigatória', 'Pede avaliação ao fim de cada entrega', 0], ['Banners no rastreio', 'Mostra publicidade na página pública', 1], ['Modo manutenção', 'Bloqueia novos pedidos temporariamente', 0]].map(f => row('', f[0], f[1], toggle(!!f[2]))).join('')}
        </div>
      </div>
    </div>`),
});
