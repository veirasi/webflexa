/* ============ LOJISTA ============ */
const ORDERS = [
  ['MC', 330, 'Marina Costa', 'R. Harmonia, 412 · Vila Madalena', 'FL-4821', 'rota', 189.9],
  ['RA', 20, 'Rafael Alves', 'Av. Rebouças, 3970 · Pinheiros', 'FL-4820', 'novo', 74.5],
  ['JL', 160, 'Júlia Lopes', 'R. Cardeal Arcoverde, 88 · Pinheiros', 'FL-4819', 'ok', 239.0],
  ['BT', 200, 'Bruno Teixeira', 'R. Aspicuelta, 301 · Vila Madalena', 'FL-4818', 'pend', 59.9],
  ['AS', 45, 'Ana Souza', 'R. Wisard, 190 · Vila Madalena', 'FL-4817', 'novo', 132.0],
  ['PG', 290, 'Pedro Gomes', 'R. Teodoro Sampaio, 2100 · Pinheiros', 'FL-4816', 'cancel', 98.0],
  ['LF', 120, 'Luana Freitas', 'R. Girassol, 55 · Vila Madalena', 'FL-4815', 'ok', 310.0],
];
const orderRow = (o, go = 'loja-pedido-detalhe') => row(av(o[0], o[1], 44),
  o[2], `<span class="mono" style="font-size:12px">#${o[4]}</span> · ${o[3].split(' · ')[1]}`,
  `<div class="row-r"><span class="num">${brl(o[6])}</span>${st(o[5])}</div>`, go);

screen({
  id: 'loja-inicio', group: 'loja', title: 'Início',
  note: 'Painel do dia em formato “bento”: saldo em destaque, atalhos, números de hoje e a rota que está andando agora.',
  html: () => P(`
    <div class="body pad-top">
      <div class="flex between" style="margin:8px 0 18px">
        <div class="flex" style="gap:12px">${av('AL', 35, 46)}<div><small class="muted" style="font-size:13px">Boa tarde,</small><div style="font-weight:700;font-size:18px;letter-spacing:-.02em">Ateliê Lume</div></div></div>
        <button class="ab-btn dot-badge" data-go="notificacoes">${ic('bell', 20)}</button>
      </div>
      <div class="search" data-go="loja-pedidos">${ic('search', 18)}Buscar cliente, pedido ou código</div>
      <div class="hero mt16">
        <div class="flex between"><small>Saldo disponível</small><span class="bd bd-glass">${ic('zap', 12)} Pix na hora</span></div>
        <div class="big">R$ 1.248<span>,90</span></div>
        <div class="btns mt16"><button class="btn btn-sm btn-amber" data-go="m-adicionar-saldo">${ic('plus', 16)} Adicionar</button><button class="btn btn-sm btn-glass" data-go="loja-financeiro">${ic('receipt', 16)} Extrato</button></div>
      </div>
      <div class="g4 mt20">
        <button class="qa" data-go="loja-novo-pedido"><span>${ic('plus', 24)}</span>Novo pedido</button>
        <button class="qa" data-go="loja-rota-1"><span>${ic('route', 24)}</span>Criar rota</button>
        <button class="qa" data-go="cli-rastreio"><span>${ic('target', 24)}</span>Rastrear</button>
        <button class="qa" data-go="loja-chat"><span>${ic('chat', 24)}</span>Chat</button>
      </div>
      <div class="mt20">${adCarousel([[{ bg: 'linear-gradient(150deg,#ffd27a,#f08a00)', icon: 'box' }, 'Embalagens com sua marca −15%', 'Ver catálogo'], [{ bg: 'linear-gradient(150deg,#7cc0ff,#2f5cf6)', icon: 'wallet' }, 'Maquininha com taxa de 0,99%', 'Conhecer'], [{ bg: 'radial-gradient(90% 80% at 100% 0%,#7c4dff,transparent 60%),#16121f', icon: 'megaphone' }, 'Anuncie sua loja para clientes Flech', 'Criar anúncio']])}</div>
      <div class="sec"><h2>Hoje</h2><a data-go="loja-financeiro">Ver relatório</a></div>
      <div class="g2">
        <div class="kpi"><small>${ic('box', 15)} Pedidos</small><b>24</b>${spark([3, 5, 4, 8, 6, 9, 12], { w: 130, h: 26 })}</div>
        <div class="kpi"><small>${ic('check', 15)} Entregues</small><b>17</b><span class="delta">${ic('arrowUp', 13)} 12% vs ontem</span></div>
        <div class="kpi"><small>${ic('route', 15)} Em rota</small><b>6</b><div class="prog"><i class="on"></i><i class="on"></i><i class="now"></i><i></i><i></i></div></div>
        <div class="kpi"><small>${ic('clock', 15)} Tempo médio</small><b>38<span style="font-size:15px;color:var(--muted)"> min</span></b><span class="delta">${ic('arrowDown', 13)} 4 min</span></div>
      </div>
      <div class="sec"><h2>Rota ao vivo</h2><a data-go="loja-rotas">Todas</a></div>
      <div class="card pressable" data-go="loja-rota-andamento" style="padding:0;overflow:hidden">
        <div style="height:130px;position:relative">${mapSVG({ h: 130, route: 'M40 100 C 110 90, 150 60, 200 66', ahead: 'M200 66 C 250 72, 300 40, 350 30', pts: [{ x: 40, y: 100, t: 'done' }, { x: 350, y: 30, n: 4 }], rider: [200, 66], heading: 80, seed: 4 })}
          <span class="float-pill" style="left:12px;top:12px;height:32px;font-size:12.5px"><i class="live"></i>R-2041 · ao vivo</span></div>
        <div style="padding:14px 16px" class="flex">${av('DS', 260, 40)}<div class="grow"><b style="font-size:15px">Diego Santana</b><div class="tiny muted">Parada 3 de 5 · chega em 8 min</div></div>${ic('chevR', 20)}</div>
      </div>
      <div class="sec"><h2>Pedidos recentes</h2><a data-go="loja-pedidos">Ver todos</a></div>
      <div class="list">${ORDERS.slice(0, 3).map(o => orderRow(o)).join('')}</div>
    </div>${tabLoja('inicio')}`),
});

screen({
  id: 'notificacoes', group: 'loja', title: 'Notificações',
  note: 'Central de avisos agrupada por dia, com ícone por tipo de evento.',
  html: () => P(`${appBar('Notificações', { back: 'loja-inicio', right: `<button class="ab-btn">${ic('check', 20)}</button>` })}
    <div class="body no-tab">
      ${seg(['Todas', 'Rotas', 'Pagamentos'], 0)}
      <div class="sec"><h2>Hoje</h2></div>
      <div class="list">
        ${row(tile('moto', 'brand'), 'Diego coletou 5 pacotes', 'Rota R-2041 saiu para entrega · 14:32', '<span class="live"></span>', 'loja-rota-andamento')}
        ${row(tile('check', 'ok'), 'Pedido #FL-4819 entregue', 'Júlia Lopes confirmou com o código · 13:58', '', 'loja-pedido-detalhe')}
        ${row(tile('zap', 'amber'), 'Pix de R$ 500,00 confirmado', 'Saldo atualizado · 12:10', '', 'loja-financeiro')}
        ${row(tile('clock', 'danger'), 'Taxa de espera iniciada', 'Cliente Bruno T. não atendeu · 11:47', '')}
      </div>
      <div class="sec"><h2>Ontem</h2></div>
      <div class="list">
        ${row(tile('star', 'amber'), 'Você recebeu uma avaliação 5★', '“Entregador super educado!”', '')}
        ${row(tile('megaphone', 'blue'), 'Novidade: rotas com até 3 cidades', 'Agora você junta mais pacotes em uma rota', '')}
      </div>
    </div>`),
});

screen({
  id: 'loja-pedidos', group: 'loja', title: 'Pedidos',
  note: 'Filtros por status em chips com contagem, lista agrupada por dia e um atalho que sugere criar rota com os pacotes prontos.',
  html: () => P(`${appBar('Pedidos', { right: iconBtn('filter') })}
    <div class="body">
      <div class="search">${ic('search', 18)}Buscar nome, código ou bairro</div>
      <div class="chips mt12"><button class="chip on">Todos <em>42</em></button><button class="chip">Novos <em>8</em></button><button class="chip">Pagamento <em>3</em></button><button class="chip">Em rota <em>6</em></button><button class="chip">Entregues <em>23</em></button><button class="chip">Cancelados <em>2</em></button></div>
      <div class="hero mt16 pressable" data-go="loja-rota-1" style="padding:16px;display:flex;gap:14px;align-items:center">
        <span class="tile" style="background:var(--amber);color:var(--amber-ink)">${ic('route', 22)}</span>
        <div class="grow"><b style="font-size:15px">8 pacotes prontos</b><div style="color:#cbc4e6;font-size:13px">Junte em uma rota e economize até 30%</div></div>${ic('arrowR', 20)}</div>
      <div class="sec"><h2>Hoje</h2><span class="tiny muted">5 pedidos</span></div>
      <div class="list">${ORDERS.slice(0, 5).map(o => orderRow(o)).join('')}</div>
      <div class="sec"><h2>Ontem</h2></div>
      <div class="list">${ORDERS.slice(5).map(o => orderRow(o)).join('')}</div>
    </div>${tabLoja('pedidos')}`),
});

screen({
  id: 'loja-novo-pedido', group: 'loja', title: 'Novo pedido',
  note: 'Um formulário só, em blocos: cliente, pacote e cobrança. O frete estimado aparece fixo no rodapé enquanto você preenche.',
  html: () => P(`${appBar('Novo pedido', { close: 'loja-pedidos' })}
    <div class="body no-tab">
      <div class="sec" style="margin-top:6px"><h2>Cliente</h2><a data-go="m-novo-cliente">+ Novo cliente</a></div>
      <div class="opt on">${av('MC', 330, 44)}<div class="row-m"><b>Marina Costa</b><small>(11) 99812-3344 · R. Harmonia, 412 — Vila Madalena</small></div><span style="color:var(--muted)">${ic('chevD', 18)}</span></div>
      <div class="sec"><h2>Pacote</h2></div>
      <div class="pkg-size">
        <button><i class="sq" style="width:14px;height:14px"></i><b>P</b><small>até 2 kg</small></button>
        <button class="on"><i class="sq" style="width:20px;height:18px"></i><b>M</b><small>até 5 kg</small></button>
        <button><i class="sq" style="width:26px;height:22px"></i><b>G</b><small>até 10 kg</small></button>
        <button><i class="sq" style="width:32px;height:26px"></i><b>XG</b><small>até 20 kg</small></button>
      </div>
      <div class="mt16">${fld('O que vai no pacote', 'Vestido linho + cinto', { icon: 'box' })}</div>
      <div class="flex between card" style="padding:12px 16px"><span style="font-weight:600">Quantidade de volumes</span><div class="stepper"><button>${ic('minus', 16)}</button><b>1</b><button>${ic('plus', 16)}</button></div></div>
      <div class="sec"><h2>Cobrança</h2></div>
      ${fld('Valor do produto', '189,90', { prefix: 'R$' })}
      <div class="card" style="padding:4px 16px">
        <div class="row"><div class="row-m"><b>Cobrar na entrega</b><small>Entregador recebe via Pix do cliente</small></div>${toggle(false)}</div>
        <div class="row"><div class="row-m"><b>Quem paga o frete</b></div></div>
        <div style="padding-bottom:14px">${seg(['Loja', 'Cliente', 'Dividir'], 0)}</div>
      </div>
      <div class="mt16"><span class="fld-l" style="display:block;margin-bottom:7px">Observações para o entregador</span><div class="textarea">Portão azul, interfone 32. Deixar com o porteiro se não atender.</div></div>
    </div>
    <div class="foot foot-card"><div class="foot-sum"><span class="muted">Frete estimado · 4,2 km</span><b>R$ 12,40</b></div><button class="btn btn-primary" data-go="loja-pedidos">Salvar pedido</button></div>`),
});

screen({
  id: 'm-novo-cliente', group: 'loja', title: 'Modal · novo cliente', modal: true,
  note: 'Bottom sheet por cima do pedido: cadastra o cliente sem perder o que já foi digitado.',
  html: () => P(overlay('loja-novo-pedido', `
    <div class="sheet-h"><h2 class="h-md">Novo cliente</h2><button class="ab-btn" data-go="loja-novo-pedido">${ic('x', 18)}</button></div>
    ${fld('Nome completo', 'Rafael Alves', { icon: 'user' })}
    ${fld('WhatsApp', '(11) 97654-1122', { prefix: '+55' })}
    ${fld('CEP', '05402-600', { icon: 'pin', suffix: '<span class="bd bd-ok">OK</span>' })}
    <div class="card-flat" style="padding:12px 14px;margin:-4px 0 14px"><b style="font-size:14px">Av. Rebouças</b><div class="tiny muted">Pinheiros · São Paulo/SP</div></div>
    <div class="fld-2">${fld('Número', '3970')}${fld('Complemento', 'Ap 81')}</div>
    <button class="btn btn-primary" data-go="loja-novo-pedido">Salvar e usar no pedido</button>`)),
});

screen({
  id: 'loja-pedido-detalhe', group: 'loja', title: 'Detalhe do pedido',
  note: 'Linha do tempo do pacote, mapa, contato do cliente e valores. O código de entrega nunca aparece para a loja antes da hora.',
  html: () => P(`${appBar('#FL-4821', { back: 'loja-pedidos', sub: 'Criado hoje às 13:10', right: iconBtn('dots') })}
    <div class="body no-tab">
      <div class="card">
        <div class="flex between"><span class="bd bd-blue">Em rota</span><span class="tiny muted">Chega ~15:42</span></div>
        <div class="flex mt16" style="gap:0;justify-content:space-between;position:relative">
          ${['Criado', 'Pago', 'Coletado', 'Em rota', 'Entregue'].map((l, i) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;position:relative;z-index:1"><span class="tl-d" style="${i < 3 ? 'background:var(--ok);color:#fff;box-shadow:none' : i === 3 ? 'background:var(--brand);color:#fff;box-shadow:0 0 0 5px color-mix(in srgb,var(--brand) 22%,transparent)' : ''}">${i < 3 ? ic('check', 13) : i + 1}</span><small style="font-size:11px;font-weight:600;color:${i <= 3 ? 'var(--ink)' : 'var(--muted)'}">${l}</small></div>`).join('')}
          <div style="position:absolute;left:10%;right:10%;top:13px;height:2px;background:linear-gradient(90deg,var(--ok) 60%,var(--brand) 60% 80%,var(--line) 80%)"></div>
        </div>
      </div>
      <div class="map-wrap mt12" style="height:160px">${mapSVG({ h: 160, route: 'M50 120 C 120 110, 160 80, 220 80', ahead: 'M220 80 C 270 80, 300 60, 330 40', pts: [{ x: 50, y: 120, t: 'store' }, { x: 330, y: 40, t: 'dest' }], rider: [220, 80], heading: 70, seed: 5 })}</div>
      <div class="sec"><h2>Cliente</h2></div>
      <div class="card flex">${av('MC', 330, 46)}<div class="grow"><b>Marina Costa</b><div class="tiny muted">R. Harmonia, 412 · Vila Madalena</div></div><button class="ab-btn">${ic('whats', 19)}</button><button class="ab-btn">${ic('phone', 18)}</button></div>
      <div class="sec"><h2>Pacote e valores</h2></div>
      <div class="card">
        <div class="kv"><span>Pacote</span><b>M · Vestido linho + cinto</b></div>
        <div class="kv"><span>Valor do produto</span><b>R$ 189,90</b></div>
        <div class="kv"><span>Frete (loja paga)</span><b>R$ 12,40</b></div>
        <div class="kv"><span>Rota</span><b class="link" data-go="loja-rota-andamento">R-2041 · parada 4</b></div>
      </div>
      <div class="note mt12"><span>${ic('lock', 18)}</span><span>O cliente recebe o <b>código de entrega</b> pelo WhatsApp só quando o entregador chega. Ninguém mais vê esse código.</span></div>
      <div class="btns mt20"><button class="btn btn-md btn-danger" data-go="m-cancelar-pedido">Cancelar</button><button class="btn btn-md btn-primary" style="flex:2">${ic('share', 18)} Enviar rastreio</button></div>
    </div>`),
});

screen({
  id: 'm-cancelar-pedido', group: 'loja', title: 'Modal · cancelar pedido', modal: true,
  note: 'Diálogo central para ação destrutiva, com motivo obrigatório e botão seguro em destaque.',
  html: () => P(overlay('loja-pedido-detalhe', `
    <span class="tile tile-danger" style="width:56px;height:56px;border-radius:18px">${ic('alert', 26)}</span>
    <h2 class="h-md mt16">Cancelar o pedido #FL-4821?</h2>
    <p class="lead" style="font-size:14px">O pacote já está em rota. O entregador será avisado para devolver na loja.</p>
    <div class="mt16">
      ${['Cliente desistiu', 'Endereço errado', 'Produto com defeito', 'Outro motivo'].map((m, i) => `<div class="flex" style="padding:10px 0;font-size:15px"><span class="radio ${i === 0 ? 'on' : ''}"></span>${m}</div>`).join('')}
    </div>
    <div class="btns mt16"><button class="btn btn-md btn-ghost" data-go="loja-pedido-detalhe">Manter</button><button class="btn btn-md" style="background:var(--danger);color:#fff" data-go="loja-pedidos">Cancelar pedido</button></div>`, { kind: 'dialog' })),
});

screen({
  id: 'loja-rotas', group: 'loja', title: 'Rotas',
  note: 'Todas as rotas da loja por status. Cada cartão mostra o progresso das paradas numa barra segmentada.',
  html: () => P(`${appBar('Rotas', { right: `<button class="ab-btn" data-go="loja-rota-1" style="background:var(--brand);color:#fff;border:0">${ic('plus', 20)}</button>` })}
    <div class="body">
      ${seg(['Ativas', 'Buscando', 'Concluídas', 'Canceladas'], 0)}
      ${[['R-2041', 'Diego Santana', 260, 'DS', 2, 5, 'Parada 3 de 5 · 8 min', 'rota'], ['R-2039', 'Kelly Rocha', 140, 'KR', 0, 3, 'Indo coletar · 6 min', 'coleta'], ['R-2042', '—', 0, '', 0, 4, '3 entregadores avisados', 'busca']].map(r => `
      <div class="card mt12 pressable" data-go="${r[7] === 'busca' ? 'loja-buscando' : 'loja-rota-andamento'}">
        <div class="flex between"><b class="mono" style="font-size:15px">${r[0]}</b>${st(r[7])}</div>
        <div class="prog mt12">${Array.from({ length: r[5] }, (_, i) => `<i class="${i < r[4] ? 'on' : i === r[4] && r[7] === 'rota' ? 'now' : ''}"></i>`).join('')}</div>
        <div class="flex mt12">${r[3] ? av(r[3], r[2], 34) : `<span class="tile tile-brand" style="width:34px;height:34px;border-radius:11px">${ic('search', 16)}</span>`}<div class="grow"><b style="font-size:14px">${r[1]}</b><div class="tiny muted">${r[6]}</div></div><span class="tiny muted">${r[5]} pacotes</span></div>
      </div>`).join('')}
      <div class="sec"><h2>Concluídas hoje</h2></div>
      <div class="list">
        ${row(tile('check', 'ok'), 'R-2038 · 4 pacotes', 'Lucas M. · 11:20 → 12:31', '<span class="row-r num">R$ 48,20</span>')}
        ${row(tile('check', 'ok'), 'R-2036 · 6 pacotes', 'Diego S. · 09:05 → 10:40', '<span class="row-r num">R$ 71,90</span>')}
      </div>
    </div>${tabLoja('rotas')}`),
});

screen({
  id: 'loja-rota-1', group: 'loja', title: 'Criar rota · 1 pacotes',
  note: 'Passo 1 de 3. Mapa com os pacotes numerados e seleção em lista. Limite de 3 cidades sempre visível.',
  html: () => P(`${appBar('Criar rota', { close: 'loja-rotas', sub: 'Passo 1 de 3 · Pacotes' })}
    <div class="body no-tab">
      <div class="map-wrap" style="height:190px">${mapSVG({ h: 190, pts: [{ x: 70, y: 150, t: 'store' }, { x: 140, y: 70, n: 1 }, { x: 220, y: 110, n: 2 }, { x: 300, y: 60, n: 3 }, { x: 260, y: 160, n: 4 }, { x: 340, y: 130, n: 5 }], seed: 6 })}
        <span class="float-pill" style="left:10px;bottom:10px;height:32px;font-size:12.5px">${ic('globe', 15)} 1 de 3 cidades</span></div>
      <div class="flex between" style="margin:18px 2px 10px"><b>8 pacotes pendentes</b><a class="link">Selecionar todos</a></div>
      <div class="list">
        ${ORDERS.slice(0, 5).concat([['GN', 90, 'Gabriel Nunes', 'R. Mourato Coelho, 77 · Pinheiros', 'FL-4814', 'novo', 45], ['CF', 10, 'Camila Faria', 'R. Inácio Pereira, 12 · Butantã', 'FL-4813', 'novo', 88]]).map((o, i) =>
          row(`<span class="check ${i < 5 ? 'on' : ''}">${ic('check', 14)}</span>`, o[2], `${o[3].split(' · ')[1]} · <span class="mono" style="font-size:12px">#${o[4]}</span>`, `<span class="bd bd-${i < 5 ? 'brand' : 'amber'}" style="height:22px">${i < 5 ? i + 1 : 'M'}</span>`)).join('')}
      </div>
    </div>
    <div class="foot foot-card"><div class="foot-sum"><span class="muted">5 pacotes selecionados</span><b>R$ 64,50</b></div><button class="btn btn-primary" data-go="loja-rota-2">Continuar ${ic('arrowR', 18)}</button></div>`),
});

screen({
  id: 'loja-rota-2', group: 'loja', title: 'Criar rota · 2 coleta e ordem',
  note: 'Passo 2 de 3. A Flech sugere a melhor ordem das paradas (arrastar para trocar), a hora da coleta e o veículo.',
  html: () => P(`${appBar('Criar rota', { back: 'loja-rota-1', sub: 'Passo 2 de 3 · Coleta e ordem' })}
    <div class="body no-tab">
      <div class="card flex">${tile('store', 'amber')}<div class="grow"><small class="muted tiny">Local de coleta</small><b style="display:block;font-size:15px">R. Fradique Coutinho, 1240</b></div><a class="link">Trocar</a></div>
      <div class="sec"><h2>Quando coletar</h2></div>
      ${seg(['Agora', 'Em 30 min', 'Agendar'], 0)}
      <div class="sec"><h2>Veículo</h2></div>
      <div class="g3">
        <button class="opt on" style="flex-direction:column;gap:6px;padding:14px 6px">${ic('moto', 26)}<b style="font-size:14px">Moto</b></button>
        <button class="opt" style="flex-direction:column;gap:6px;padding:14px 6px;margin:0">${ic('bike', 26)}<b style="font-size:14px">Bike</b></button>
        <button class="opt" style="flex-direction:column;gap:6px;padding:14px 6px;margin:0">${ic('car', 26)}<b style="font-size:14px">Carro</b></button>
      </div>
      <div class="sec"><h2>Ordem das paradas</h2><span class="bd bd-ok">${ic('zap', 12)} Otimizada</span></div>
      <div class="card">
        <div class="tl">
          ${[['Ana Souza', 'R. Wisard, 190', '~14:52'], ['Marina Costa', 'R. Harmonia, 412', '~15:04'], ['Bruno Teixeira', 'R. Aspicuelta, 301', '~15:15'], ['Rafael Alves', 'Av. Rebouças, 3970', '~15:31'], ['Júlia Lopes', 'R. Cardeal Arcoverde, 88', '~15:44']].map((s, i) =>
            `<div class="tl-i"><span class="tl-d">${i + 1}</span><div><b>${s[0]}</b><small>${s[1]}</small></div><div class="flex" style="gap:6px;align-items:flex-start"><time>${s[2]}</time><span style="color:var(--muted)">${ic('grip', 16)}</span></div></div>`).join('')}
        </div>
      </div>
      <div class="g3 mt12"><div class="kpi" style="padding:12px"><small>Distância</small><b style="font-size:19px">18,6 km</b></div><div class="kpi" style="padding:12px"><small>Tempo</small><b style="font-size:19px">~1h10</b></div><div class="kpi" style="padding:12px"><small>Cidades</small><b style="font-size:19px">1/3</b></div></div>
    </div>
    <div class="foot"><button class="btn btn-primary" data-go="loja-pagamento">Ir para pagamento</button></div>`),
});

screen({
  id: 'loja-pagamento', group: 'loja', title: 'Criar rota · 3 pagamento',
  note: 'Passo 3 de 3. Resumo claro, escolha entre saldo e Pix, QR Code com contador e botão de copiar.',
  html: () => P(`${appBar('Pagamento', { back: 'loja-rota-2', sub: 'Passo 3 de 3' })}
    <div class="body no-tab">
      <div class="card">
        <div class="kv"><span>5 pacotes · 18,6 km</span><b>R$ 64,50</b></div>
        <div class="kv"><span>Taxa da plataforma</span><b>R$ 3,20</b></div>
        <div class="kv total"><span>Total</span><b>R$ 67,70</b></div>
      </div>
      <div class="sec"><h2>Como pagar</h2></div>
      <div class="opt">${tile('wallet', 'brand')}<div class="row-m"><b>Saldo Flech</b><small>Disponível R$ 1.248,90 · libera na hora</small></div><span class="radio"></span></div>
      <div class="opt on">${tile('qr', 'ok')}<div class="row-m"><b>Pix</b><small>Aprovação em segundos</small></div><span class="radio on"></span></div>
      <div class="card mt16 center" style="padding:20px">
        <div style="width:176px;height:176px;margin:0 auto;border-radius:18px;padding:12px;background:#fff;border:1px solid var(--line)">
          <svg viewBox="0 0 29 29" width="152" height="152" shape-rendering="crispEdges">${(() => { let s = ''; for (let y = 0; y < 29; y++) for (let x = 0; x < 29; x++) { const f = (x < 8 && y < 8) || (x > 20 && y < 8) || (x < 8 && y > 20); const ring = f && ((x % 21 === 0 || x % 21 === 6 || y % 21 === 0 || y % 21 === 6) || ((x % 21) > 1 && (x % 21) < 5 && (y % 21) > 1 && (y % 21) < 5)); const r = !f && ((x * 7 + y * 13 + x * y) % 5 < 2); if (ring || r) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="#15121e"/>`; } return s; })()}</svg>
        </div>
        <div class="flex" style="justify-content:center;margin-top:14px;gap:6px"><span class="tiny muted">Expira em</span><b class="mono" style="color:var(--brand)">14:32</b></div>
        <div class="inp mt12" style="height:48px"><span class="mono" style="font-size:12.5px;color:var(--ink);flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">00020126580014BR.GOV.BCB.PIX0136a1f2</span><span style="color:var(--brand)">${ic('copy', 18)}</span></div>
      </div>
    </div>
    <div class="foot"><button class="btn btn-primary" data-go="loja-buscando">Já paguei · publicar rota</button></div>`),
});

screen({
  id: 'loja-buscando', group: 'loja', title: 'Buscando entregador',
  note: 'Radar animado saindo da loja enquanto a rota é oferecida aos entregadores próximos. Toque no cartão para simular “encontrado”.',
  html: () => P(`
    <div class="map-full">${mapSVG({ h: 844, pts: [{ x: 195, y: 330, t: 'store' }], radar: [195, 330], many: [[90, 220, 'r'], [300, 260, 'r'], [250, 470, 'r'], [120, 420, 'g']], seed: 7 })}</div>
    ${appBar('', { back: 'loja-rotas', float: true })}
    <span class="float-pill" style="top:62px;left:50%;translate:-50% 0"><i class="live"></i>Rota R-2042 publicada</span>
    <div class="sheet-in pressable" data-go="loja-rota-andamento">
      <div class="grab"></div>
      <div class="flex between"><h2 class="h-md">Procurando entregador</h2><span class="mono muted">00:47</span></div>
      <p class="lead" style="font-size:14px;margin-top:4px">3 entregadores perto da loja estão vendo sua rota.</p>
      <div class="flex mt16" style="gap:0">${['DS', 'KR', 'LM'].map((t, i) => `<span style="margin-left:${i ? -10 : 0}px;border:3px solid var(--surface);border-radius:14px;display:block">${av(t, [260, 140, 30][i], 40)}</span>`).join('')}<span class="tiny muted" style="margin-left:12px">a 0,8 – 2,1 km</span></div>
      <div class="g3 mt16"><div class="card-flat" style="padding:12px"><small class="tiny muted">Pacotes</small><b style="display:block">5</b></div><div class="card-flat" style="padding:12px"><small class="tiny muted">Distância</small><b style="display:block">18,6 km</b></div><div class="card-flat" style="padding:12px"><small class="tiny muted">Pago</small><b style="display:block">R$ 67,70</b></div></div>
      <button class="btn btn-md btn-ghost mt16" data-go="loja-rotas">Cancelar busca</button>
    </div>`, { light: false }),
});

screen({
  id: 'loja-rota-andamento', group: 'loja', title: 'Rota ao vivo',
  note: 'Mapa em tela cheia com o entregador andando. A folha de baixo mostra quem é, o veículo e cada parada.',
  html: () => P(`
    <div class="map-full" style="height:470px">${mapSVG({ h: 470, route: 'M50 380 C 80 330, 110 310, 150 290 S 210 250, 220 230', ahead: 'M220 230 C 250 200, 280 190, 300 175 S 330 140, 320 125', pts: [{ x: 50, y: 380, t: 'store' }, { x: 100, y: 318, t: 'done' }, { x: 165, y: 280, t: 'done' }, { x: 300, y: 175, n: 4 }, { x: 320, y: 125, n: 5 }], rider: [220, 230], heading: 35, seed: 8 })}</div>
    ${appBar('', { back: 'loja-rotas', float: true, right: `<button class="ab-btn">${ic('share', 18)}</button>` })}
    <span class="float-pill" style="top:64px;left:50%;translate:-50% 0"><i class="live"></i>R-2041 · ao vivo</span>
    <div class="sheet-in" style="top:410px;overflow:auto;padding-bottom:40px;scrollbar-width:none">
      <div class="grab"></div>
      <div class="flex">${av('DS', 260, 52)}<div class="grow"><b style="font-size:17px">Diego Santana</b><div class="tiny muted" style="white-space:nowrap"><span style="color:var(--amber)">★</span> 4,9 · CG 160 · <span class="mono">FLX-2B41</span></div></div>
        <button class="ab-btn" data-go="loja-chat">${ic('chat', 19)}</button><button class="ab-btn">${ic('phone', 18)}</button></div>
      <div class="card-flat mt16" style="padding:14px"><div class="flex between"><b>Parada 3 de 5</b><span class="tiny muted">Chega em <b style="color:var(--ink)">8 min</b></span></div><div class="prog mt12"><i class="on"></i><i class="on"></i><i class="now"></i><i></i><i></i></div></div>
      <div class="tl mt20">
        <div class="tl-i done"><span class="tl-d">${ic('check', 13)}</span><div><b>Coleta · Ateliê Lume</b><small>5 pacotes conferidos</small></div><time>14:32</time></div>
        <div class="tl-i done"><span class="tl-d">${ic('check', 13)}</span><div><b>Ana Souza</b><small>Entregue · código confirmado</small></div><time>14:51</time></div>
        <div class="tl-i done"><span class="tl-d">${ic('check', 13)}</span><div><b>Marina Costa</b><small>Entregue · foto na porta</small></div><time>15:03</time></div>
        <div class="tl-i now"><span class="tl-d">3</span><div><b>Bruno Teixeira</b><small>R. Aspicuelta, 301</small></div><time>~15:15</time></div>
        <div class="tl-i"><span class="tl-d">4</span><div><b>Rafael Alves</b><small>Av. Rebouças, 3970</small></div><time>~15:31</time></div>
      </div>
    </div>`),
});

screen({
  id: 'loja-chat', group: 'loja', title: 'Chat com entregador',
  note: 'Conversa ligada à rota, com respostas rápidas para as situações mais comuns.',
  html: () => P(`${appBar('Diego Santana', { back: 'loja-rota-andamento', sub: '● online · Rota R-2041', right: iconBtn('phone') })}
    <div class="body no-tab" style="padding-bottom:16px">
      <div class="msgs">
        <span class="msg-day">Hoje</span>
        <div class="msg">Oi! Cheguei na loja pra coleta 👋<time>14:28</time></div>
        <div class="msg me">Oi Diego! Já separei os 5, estão no balcão.<time>14:29</time></div>
        <div class="msg">Conferi tudo, saindo agora.<time>14:32</time></div>
        <div class="msg">A cliente da R. Aspicuelta não atende. Posso deixar na portaria?<time>15:12</time></div>
        <div class="msg me">Pode sim, ela avisou o porteiro 🙏<time>15:13</time></div>
      </div>
    </div>
    <div style="display:flex;gap:8px;padding:0 14px 10px;overflow-x:auto;scrollbar-width:none;flex:none">${['Pode deixar na portaria', 'Ligue para o cliente', 'Volte para a loja'].map(t => `<button class="chip">${t}</button>`).join('')}</div>
    <div class="composer"><button class="ab-btn" style="box-shadow:none">${ic('paperclip', 18)}</button><span class="inp"><input placeholder="Mensagem"></span><button class="ab-btn" style="background:var(--brand);color:#fff;border:0">${ic('send', 18)}</button></div>`),
});

screen({
  id: 'loja-financeiro', group: 'loja', title: 'Financeiro',
  note: 'Saldo, gráfico de gastos com entregas e extrato com entradas e saídas bem separadas.',
  html: () => P(`${appBar('Financeiro', { back: 'loja-inicio', right: iconBtn('download') })}
    <div class="body no-tab">
      <div class="hero">
        <small>Saldo disponível</small><div class="big">R$ 1.248<span>,90</span></div>
        <div class="mt12" style="color:#cbc4e6;font-size:13px">Gasto com entregas em dezembro</div>
        <div class="flex between" style="align-items:flex-end"><b style="font-size:20px">R$ 842,30</b>${spark([20, 32, 28, 44, 38, 52, 48, 61], { w: 150, h: 40, color: '#ffb020' })}</div>
        <div class="btns mt16"><button class="btn btn-sm btn-amber" data-go="m-adicionar-saldo">${ic('plus', 16)} Adicionar saldo</button><button class="btn btn-sm btn-glass">${ic('arrowUp', 16)} Sacar</button></div>
      </div>
      <div class="mt16">${seg(['7 dias', '30 dias', '90 dias'], 1)}</div>
      <div class="sec"><h2>Extrato</h2><a>${ic('filter', 15)}</a></div>
      <div class="list">
        ${row(tile('route', 'brand'), 'Rota R-2041', 'Hoje, 14:20 · 5 pacotes', '<span class="row-r num">− R$ 67,70</span>')}
        ${row(tile('zap', 'ok'), 'Recarga via Pix', 'Hoje, 12:10', '<span class="row-r num" style="color:var(--ok)">+ R$ 500,00</span>')}
        ${row(tile('clock', 'amber'), 'Taxa de espera', 'Ontem · R-2038', '<span class="row-r num">− R$ 2,50</span>')}
        ${row(tile('refresh', 'blue'), 'Reembolso #FL-4816', 'Ontem · pedido cancelado', '<span class="row-r num" style="color:var(--ok)">+ R$ 12,40</span>')}
        ${row(tile('route', 'brand'), 'Rota R-2036', '30/11 · 6 pacotes', '<span class="row-r num">− R$ 71,90</span>')}
      </div>
    </div>`),
});

screen({
  id: 'm-adicionar-saldo', group: 'loja', title: 'Modal · adicionar saldo', modal: true,
  note: 'Valor grande e editável, atalhos de valores comuns e Pix como forma principal.',
  html: () => P(overlay('loja-financeiro', `
    <div class="sheet-h"><h2 class="h-md">Adicionar saldo</h2><button class="ab-btn" data-go="loja-financeiro">${ic('x', 18)}</button></div>
    <div class="center" style="padding:10px 0 6px"><small class="muted">Quanto você quer adicionar?</small>
      <div style="font-size:46px;font-weight:750;letter-spacing:-.05em;margin-top:6px" class="num"><span style="font-size:22px;color:var(--muted);vertical-align:14px">R$ </span>300,00</div></div>
    <div class="g4 mt12">${['100', '200', '300', '500'].map((v, i) => `<button class="chip ${i === 2 ? 'on' : ''}" style="justify-content:center">R$ ${v}</button>`).join('')}</div>
    <div class="opt on mt20">${tile('qr', 'ok')}<div class="row-m"><b>Pix</b><small>Saldo liberado em segundos</small></div><span class="radio on"></span></div>
    <button class="btn btn-primary mt20" data-go="loja-pagamento">Gerar Pix de R$ 300,00</button>`)),
});

screen({
  id: 'loja-perfil', group: 'loja', title: 'Perfil da loja',
  note: 'Perfil com cartão da loja, menus agrupados e o tema escuro (funciona aqui no protótipo).',
  html: () => P(`
    <div class="body pad-top">
      <div class="center" style="padding:20px 0 10px">
        <div style="display:inline-block;position:relative">${av('AL', 35, 88)}<span style="position:absolute;right:-4px;bottom:-4px;width:30px;height:30px;border-radius:10px;background:var(--ink);color:var(--bg);display:grid;place-items:center;border:3px solid var(--bg)">${ic('camera', 14)}</span></div>
        <h1 class="h-md mt12">Ateliê Lume</h1><p class="tiny muted" style="margin:4px 0 0">Carolina Mendes · lojista desde mar/2025</p>
        <div class="flex" style="justify-content:center;gap:8px;margin-top:12px"><span class="bd bd-ok">Conta verificada</span><span class="bd bd-amber">★ 4,9</span></div>
      </div>
      <div class="list mt16">
        ${row(tile('store', 'brand'), 'Dados da loja', 'Nome, logo, Instagram', ic('chevR', 18))}
        ${row(tile('pin', 'amber'), 'Endereço de coleta', 'R. Fradique Coutinho, 1240', ic('chevR', 18))}
        ${row(tile('users', 'blue'), 'Meus clientes', '128 cadastrados', ic('chevR', 18))}
        ${row(tile('receipt', 'ok'), 'Financeiro', 'Saldo, extrato e notas', ic('chevR', 18), 'loja-financeiro')}
      </div>
      <div class="list mt12">
        ${row(tile('bell', 'brand'), 'Notificações', 'WhatsApp e no app', ic('chevR', 18), 'notificacoes')}
        ${row(tile('moon', 'ink'), 'Tema escuro', 'Segue o celular', `<span class="tg" data-theme-toggle><i></i></span>`)}
        ${row(tile('help', 'blue'), 'Ajuda e suporte', 'Respondemos em minutos', ic('chevR', 18))}
      </div>
      <button class="btn btn-danger mt16" data-go="login">${ic('logout', 18)} Sair da conta</button>
    </div>${tabLoja('perfil')}`),
});
