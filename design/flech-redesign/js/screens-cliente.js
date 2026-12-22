/* ============ CLIENTE ============ */
const urlPill = u => `<div style="position:absolute;z-index:31;top:54px;left:50%;translate:-50% 0;height:30px;padding:0 14px;border-radius:99px;background:color-mix(in srgb,var(--surface) 90%,transparent);backdrop-filter:blur(10px);box-shadow:var(--shadow);display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--muted)">${ic('lock', 12)}${u}</div>`;

screen({
  id: 'cli-rastreio', group: 'cli', title: 'Rastreio público (link)',
  note: 'Página que o cliente abre pelo link do WhatsApp, sem login. Logo da loja, previsão grande, mapa ao vivo e o código só aparece quando o entregador chega.',
  html: () => P(`${urlPill('flech.app/r/FL4821')}
    <div class="map-full" style="height:420px">${mapSVG({ h: 420, route: 'M60 320 C 100 270, 150 250, 200 232', ahead: 'M200 232 C 250 215, 290 170, 310 130', pts: [{ x: 60, y: 320, t: 'store' }, { x: 310, y: 130, t: 'dest' }], rider: [200, 232], heading: 60, seed: 13 })}</div>
    <div class="sheet-in" style="top:360px;overflow:auto;scrollbar-width:none;padding-bottom:40px">
      <div class="grab"></div>
      <div class="flex">${av('AL', 35, 44)}<div class="grow"><small class="tiny muted">Pedido de Ateliê Lume</small><b style="display:block;font-size:15px">#FL-4821 · Vestido linho</b></div></div>
      <div class="card-flat mt16" style="background:linear-gradient(135deg,var(--brand-soft),var(--surface-2))"><small class="muted">Chega em</small><div style="font-size:40px;font-weight:760;letter-spacing:-.05em;line-height:1.05">12 min</div><small class="muted">Previsão 15:42 · 2 paradas antes da sua</small></div>
      <div class="card mt12 flex pressable" data-go="cli-codigo">${tile('lock', 'brand')}<div class="grow"><b style="font-size:14.5px">Seu código de entrega</b><div class="tiny muted">Aparece aqui quando o entregador chegar</div></div>${ic('chevR', 18)}</div>
      <div class="flex mt12 card">${av('DS', 260, 42)}<div class="grow"><b>Diego · Moto</b><div class="tiny muted">★ 4,9 · Honda CG <span class="mono">FLX-2B41</span></div></div><button class="ab-btn">${ic('chat', 18)}</button></div>
      <div class="tl mt20">
        <div class="tl-i done"><span class="tl-d">${ic('check', 13)}</span><div><b>Pedido confirmado</b><small>Ateliê Lume</small></div><time>13:10</time></div>
        <div class="tl-i done"><span class="tl-d">${ic('check', 13)}</span><div><b>Coletado</b><small>Saiu da loja</small></div><time>14:32</time></div>
        <div class="tl-i now"><span class="tl-d">${ic('moto', 13)}</span><div><b>A caminho</b><small>2 paradas antes da sua</small></div><time>agora</time></div>
        <div class="tl-i"><span class="tl-d">4</span><div><b>Entregue</b><small>R. Harmonia, 412</small></div><time>~15:42</time></div>
      </div>
    </div>`),
});

screen({
  id: 'cli-codigo', group: 'cli', title: 'Entregador chegou · código',
  note: 'Quando o entregador marca “cheguei”, o código aparece grande para ditar. Alerta claro para não passar antes.',
  html: () => P(`${urlPill('flech.app/r/FL4821')}
    <div class="body pad-top no-tab" style="display:flex;flex-direction:column;padding-top:100px">
      <div class="center"><span class="tile tile-ok" style="width:72px;height:72px;border-radius:24px;margin:0 auto">${ic('moto', 34)}</span>
        <h1 class="h-lg mt16">Diego chegou!</h1><p class="lead">Ele está no portão da R. Harmonia, 412.</p></div>
      <div class="card mt24 center" style="padding:24px">
        <small class="muted">Diga este código ao entregador</small>
        <div class="otp big mt16"><span>4</span><span>8</span><span>2</span><span>7</span></div>
        <div class="flex mt16" style="justify-content:center;gap:6px;color:var(--muted);font-size:13px">${ic('shield', 15)} Só passe o código com o pacote na mão</div>
      </div>
      <div class="flex mt16 card">${av('DS', 260, 42)}<div class="grow"><b>Diego Santana</b><div class="tiny muted">Honda CG preta · <span class="mono">FLX-2B41</span></div></div><button class="ab-btn">${ic('phone', 18)}</button></div>
      <div style="margin-top:auto;padding-bottom:10px"><button class="btn btn-primary" data-go="cli-entregue">Recebi meu pedido</button></div>
    </div>`),
});

screen({
  id: 'cli-entregue', group: 'cli', title: 'Entregue · avaliar',
  note: 'Fim do fluxo do cliente: confirmação, avaliação com estrelas e elogios rápidos, e convite para criar conta.',
  html: () => P(`
    <div class="body pad-top no-tab" style="padding-top:90px">
      <div class="big-check">${ic('check', 60)}</div>
      <h1 class="h-lg center mt20">Pedido entregue!</h1>
      <p class="lead center">Recebido às 15:41 · R. Harmonia, 412</p>
      <div class="card mt24 center" style="padding:20px">
        <div class="flex" style="justify-content:center">${av('DS', 260, 52)}</div>
        <b style="display:block;margin-top:10px">Como foi a entrega do Diego?</b>
        <div class="stars mt12">${ic('star', 34).repeat(5)}</div>
        <div class="flex mt16" style="flex-wrap:wrap;justify-content:center;gap:8px"><button class="chip on">Rápido</button><button class="chip on">Educado</button><button class="chip">Cuidadoso</button><button class="chip">Pontual</button></div>
        <div class="textarea mt16" style="text-align:left;min-height:70px">Deixe um comentário (opcional)</div>
      </div>
      <button class="btn btn-primary mt16" data-go="cli-pedidos">Enviar avaliação</button>
      <div class="card-flat mt16 flex">${logoMark(40)}<div class="grow"><b style="font-size:14.5px">Acompanhe tudo num lugar só</b><div class="tiny muted">Crie sua conta com este WhatsApp</div></div><a class="link" data-go="cli-pedidos">Criar</a></div>
    </div>`),
});

screen({
  id: 'cli-pedidos', group: 'cli', title: 'Cliente · minhas encomendas',
  note: 'Para quem criou conta: todas as encomendas de várias lojas, com a que está chegando em destaque.',
  html: () => P(`
    <div class="body pad-top">
      <div class="flex between" style="margin:8px 0 18px"><div><small class="muted">Olá,</small><h1 class="h-md">Marina</h1></div><div class="flex" style="gap:8px"><button class="coin-pill" data-go="cli-carteira">${coin(20)}2.480</button><button class="ab-btn" data-go="cli-descobrir" style="background:linear-gradient(160deg,#8b5cf6,#6a3df0);color:#fff;border:0" title="Descobrir">${ic('sparkle', 20)}</button></div></div>
      <div class="hero pressable" data-go="cli-rastreio">
        <div class="flex between"><span class="bd bd-glass"><i class="live" style="margin-right:2px"></i> Chegando</span><span style="color:#cbc4e6;font-size:13px">#FL-4821</span></div>
        <div class="big" style="font-size:30px">12 min</div>
        <small>Ateliê Lume · Diego está a 2 paradas</small>
        <div class="prog mt16"><i class="on"></i><i class="on"></i><i class="on"></i><i></i></div>
      </div>
      <div class="sec"><h2>Encomendas</h2><a>Filtrar</a></div>
      <div class="list">
        ${row(av('AL', 35, 44), 'Ateliê Lume', 'Vestido linho · a caminho', st('rota'), 'cli-rastreio')}
        ${row(av('CB', 190, 44), 'Casa Brava', 'Kit velas · ontem', st('ok'))}
        ${row(av('ES', 50, 44), 'Empório Sol', 'Cesta café · 28/11', st('ok'))}
        ${row(av('LV', 300, 44), 'Livraria Vão', '2 livros · 21/11', st('ok'))}
      </div>
      
    </div>${tabCli('pedidos')}`),
});
