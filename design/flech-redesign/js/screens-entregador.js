/* ============ ENTREGADOR ============ */
screen({
  id: 'ent-docs', group: 'ent', title: 'Cadastro · documentos',
  note: 'Checklist de documentos com status de cada um (aprovado, em análise, pendente). Upload com câmera direto.',
  html: () => P(`${appBar('Seus documentos', { back: 'login' })}
    <div class="body no-tab">
      <div class="card-flat flex" style="gap:16px">${ring(0.6, 64, 7, 'var(--ok)', '<b style="font-size:15px">3/5</b>')}<div><b style="font-size:16px">Quase lá, Diego!</b><div class="tiny muted" style="line-height:1.4;margin-top:3px">Envie os 2 itens que faltam. A análise leva até 24 h.</div></div></div>
      <div class="list mt16">
        ${row(tile('user', 'ok'), 'Dados pessoais', 'Nome, CPF, data de nascimento', badge('Aprovado', 'ok'))}
        ${row(tile('file', 'ok'), 'CNH', 'Categoria A · vence em 2029', badge('Aprovado', 'ok'))}
        ${row(tile('key', 'amber'), 'Chave Pix', 'CPF ***.482.***-10', badge('Em análise', 'amber'))}
        ${row(tile('moto', 'brand'), 'Documento do veículo', 'CRLV atualizado', badge('Enviar', 'brand'))}
        ${row(tile('camera', 'brand'), 'Selfie com documento', 'Rosto e CNH visíveis', badge('Enviar', 'brand'))}
      </div>
      <div class="sec"><h2>Documento do veículo</h2></div>
      <div class="dashed" style="flex-direction:column;padding:26px;text-align:center"><span class="tile tile-brand" style="width:54px;height:54px;border-radius:18px">${ic('camera', 24)}</span><b style="color:var(--ink)">Tirar foto do CRLV</b><span class="tiny">ou escolher da galeria · JPG, PNG ou PDF</span></div>
    </div>
    <div class="foot"><button class="btn btn-primary" data-go="ent-inicio">Enviar para análise</button></div>`),
});

const entMap = (h = 844) => mapSVG({ h, dark: true, rider: [195, 360], heading: 20, many: [[80, 240, 'a'], [310, 300, 'a'], [270, 470, 'a'], [140, 520, 'g'], [60, 400, 'g']], seed: 9 });

screen({
  id: 'ent-inicio', group: 'ent', title: 'Início · online',
  note: 'Mapa escuro (melhor na rua e gasta menos bateria). Botão grande de online/offline, ganhos do dia e rotas perto.',
  html: () => P(`
    <div class="map-full">${entMap()}</div>
    <div style="position:absolute;left:0;right:0;top:0;height:200px;background:linear-gradient(#121019,transparent);z-index:1"></div>
    <div style="position:absolute;z-index:5;top:58px;left:16px;right:16px" class="flex between">
      <div class="flex glass" style="padding:6px 14px 6px 6px;border-radius:99px;gap:10px">${av('DS', 260, 36)}<div><div class="tiny" style="color:#bdb6d6">Hoje</div><b class="num" style="font-size:15px">R$ 186,40</b></div></div>
      <button class="ab-btn dot-badge" style="background:#ffffff14;border-color:#ffffff18;color:#fff">${ic('bell', 20)}</button>
    </div>
    <div style="position:absolute;z-index:5;top:122px;left:50%;translate:-50% 0" class="flex glass" >
      <span style="display:flex;align-items:center;gap:10px;padding:10px 10px 10px 16px;font-weight:650;white-space:nowrap"><i class="live"></i>Você está online ${toggle(true)}</span></div>
    <div class="sheet-in sheet-dark" style="bottom:0;padding-bottom:104px;background:#17141f;color:#fff;--ink:#fff;--muted:#9a95b0;--line:#ffffff14;--surface:#221e2d;--surface-3:#ffffff22">
      <div class="grab"></div>
      <div class="g3">
        <div><small class="tiny" style="color:#9a95b0">Rotas</small><b style="display:block;font-size:20px">4</b></div>
        <div><small class="tiny" style="color:#9a95b0">Km hoje</small><b style="display:block;font-size:20px">52</b></div>
        <div><small class="tiny" style="color:#9a95b0">Aceitação</small><b style="display:block;font-size:20px">96%</b></div>
      </div>
      <div class="mt16">${adCarousel([[{ bg: 'linear-gradient(150deg,#ff8a8a,#c81e3a)', icon: 'moto' }, 'Revisão da moto −20% para Flech', 'Agendar'], [{ bg: 'linear-gradient(150deg,#5eead4,#0f766e)', icon: 'shield' }, 'Seguro entregador R$ 39/mês', 'Simular'], [{ bg: 'linear-gradient(150deg,#ffd27a,#f08a00)', icon: 'zap' }, '5% de volta no combustível', 'Ativar']], { small: true })}</div>
      <div class="sec" style="margin-top:14px"><h2>Rotas perto de você</h2><span class="bd bd-glass">2 novas</span></div>
      <div class="pressable" data-go="m-oferta" style="border-radius:20px;padding:14px;background:linear-gradient(135deg,#6a3df0,#4a1fd0);box-shadow:0 14px 30px -14px #6a3df0">
        <div class="flex between"><b class="mono">R-2041</b><b style="font-size:22px;letter-spacing:-.03em">R$ 58,00</b></div>
        <div class="flex tiny mt8" style="color:#ddd5ff;gap:14px">${ic('box', 14)} 5 entregas ${ic('route', 14)} 18,6 km ${ic('pin', 14)} coleta a 1,2 km</div>
      </div>
      <div style="border-radius:20px;padding:14px;background:#ffffff0a;margin-top:10px">
        <div class="flex between"><b class="mono">R-2043</b><b style="font-size:18px">R$ 31,50</b></div>
        <div class="flex tiny mt8" style="color:#9a95b0;gap:14px">${ic('box', 14)} 2 entregas ${ic('route', 14)} 7,4 km ${ic('pin', 14)} coleta a 2,8 km</div>
      </div>
      <button class="btn btn-md btn-glass mt12" data-go="ent-mkt">Ver todas as 238 rotas ${ic('arrowR', 17)}</button>
    </div>
    ${tabEnt('inicio')}`, { dark: true }),
});

screen({
  id: 'm-oferta', group: 'ent', title: 'Modal · nova rota (aceitar)',
  note: 'Oferta com contador circular de 20 s. Ganho gigante, mini mapa e os números que importam para decidir rápido.',
  html: () => P(overlay('ent-inicio', `
    <div class="flex between"><span class="bd bd-glass">${ic('zap', 12)} Nova rota</span>${ring(0.7, 54, 5, '#ffb020', '<b class="mono" style="font-size:14px">14</b>')}</div>
    <div class="center mt8"><small style="color:#9a95b0">Você ganha</small><div style="font-size:52px;font-weight:780;letter-spacing:-.055em" class="num">R$ 58<span style="font-size:26px;color:#9a95b0">,00</span></div><span class="tiny" style="color:#9a95b0">+ taxa de espera, se houver</span></div>
    <div class="map-wrap mt16" style="height:150px">${mapSVG({ h: 150, dark: true, route: 'M40 120 C 100 100, 140 70, 200 72 S 300 40, 350 30', pts: [{ x: 40, y: 120, t: 'store' }, { x: 140, y: 82, n: 1 }, { x: 220, y: 70, n: 2 }, { x: 290, y: 46, n: 3 }, { x: 350, y: 30, n: 5 }], seed: 10 })}</div>
    <div class="g3 mt16 center"><div><b style="font-size:18px">5</b><div class="tiny" style="color:#9a95b0">entregas</div></div><div><b style="font-size:18px">18,6 km</b><div class="tiny" style="color:#9a95b0">no total</div></div><div><b style="font-size:18px">~1h10</b><div class="tiny" style="color:#9a95b0">estimado</div></div></div>
    <div class="flex mt16" style="padding:12px;border-radius:16px;background:#ffffff0a">${tile('store', 'amber')}<div class="grow"><b style="font-size:14.5px">Coleta · Ateliê Lume</b><div class="tiny" style="color:#9a95b0">R. Fradique Coutinho, 1240 · 1,2 km</div></div></div>
    <div class="btns mt20"><button class="btn btn-glass" data-go="ent-inicio">Recusar</button><button class="btn btn-amber" style="flex:2" data-go="ent-coleta">Aceitar rota</button></div>`, { dark: true })),
});

screen({
  id: 'ent-coleta', group: 'ent', title: 'Coleta na loja',
  note: 'Prazo de 20 min para coletar com contador, checklist dos pacotes (escanear ou tocar) e o código da coleta.',
  html: () => P(`${appBar('Coleta', { back: 'ent-inicio', sub: 'Rota R-2041' })}
    <div class="body no-tab">
      <div class="map-wrap" style="height:150px">${mapSVG({ h: 150, route: 'M60 120 C 120 120, 160 90, 210 80 S 300 50, 320 40', pts: [{ x: 320, y: 40, t: 'store' }], rider: [60, 120], heading: 70, seed: 11 })}</div>
      <div class="card mt12 flex">${tile('store', 'amber')}<div class="grow"><b>Ateliê Lume</b><div class="tiny muted">R. Fradique Coutinho, 1240 · 1,2 km</div></div><button class="ab-btn" style="background:var(--brand);color:#fff;border:0">${ic('nav', 18)}</button></div>
      <div class="note amber mt12"><span>${ic('clock', 18)}</span><span>Chegue até <b>14:52</b>. Faltam <b class="mono">16:08</b> para a coleta.</span></div>
      <div class="sec"><h2>Confira os pacotes</h2><span class="tiny muted"><b style="color:var(--ink)">3</b> de 5</span></div>
      <div class="list">
        ${[['Ana Souza', 'FL-4817', 1], ['Marina Costa', 'FL-4821', 1], ['Bruno Teixeira', 'FL-4818', 1], ['Rafael Alves', 'FL-4820', 0], ['Júlia Lopes', 'FL-4819', 0]].map((p, i) =>
          row(`<span class="check ${p[2] ? 'on' : ''}" style="${p[2] ? 'background:var(--ok);border-color:var(--ok)' : ''}">${ic('check', 14)}</span>`, `${i + 1}. ${p[0]}`, `<span class="mono">#${p[1]}</span> · pacote M`, p[2] ? '' : `<span style="color:var(--brand)">${ic('scan', 20)}</span>`)).join('')}
      </div>
      <div class="card mt12 flex between"><div><small class="tiny muted">Código da coleta (diga ao lojista)</small><div class="mono" style="font-size:26px;font-weight:700;letter-spacing:.2em">7391</div></div>${ic('shield', 26, '')}</div>
    </div>
    <div class="foot"><button class="btn btn-primary" data-go="ent-navegacao">Confirmar coleta · iniciar rota</button></div>`),
});

screen({
  id: 'ent-navegacao', group: 'ent', title: 'Entrega em andamento',
  note: 'Instrução de curva grande no topo, mapa e a próxima parada com observações do cliente e atalhos de contato.',
  html: () => P(`
    <div class="map-full">${mapSVG({ h: 844, route: 'M120 560 C 140 500, 160 460, 190 420', ahead: 'M190 420 C 220 370, 280 330, 270 260', pts: [{ x: 270, y: 262, t: 'dest' }], rider: [190, 420], heading: 30, seed: 12 })}</div>
    <div class="nav-banner"><span class="turn">${ic('turnR', 30)}</span><div class="grow"><b>300 m</b><small>Vire à direita na R. Aspicuelta</small></div><div class="center"><b class="mono" style="font-size:16px">15:15</b><small style="font-size:11px">chegada</small></div></div>
    <span class="float-pill" style="top:170px;right:14px;height:34px;font-size:12.5px">${ic('layers', 15)} Waze</span>
    <div class="sheet-in" style="padding-bottom:40px">
      <div class="grab"></div>
      <div class="flex between"><span class="bd bd-brand">Parada 3 de 5</span><span class="tiny muted">1,4 km · 6 min</span></div>
      <div class="flex mt12">${av('BT', 200, 48)}<div class="grow"><b style="font-size:17px">Bruno Teixeira</b><div class="tiny muted">R. Aspicuelta, 301 · ap 54</div></div></div>
      <div class="note mt12" style="background:var(--surface-2)"><span>${ic('info', 18)}</span><span>“Portão azul, interfone 32. Deixar com o porteiro se não atender.”</span></div>
      <div class="g3 mt12"><button class="btn btn-md btn-ghost">${ic('phone', 18)}</button><button class="btn btn-md btn-ghost">${ic('whats', 18)}</button><button class="btn btn-md btn-ghost" data-go="ent-taxa-espera">${ic('clock', 18)}</button></div>
      <button class="btn btn-primary mt12" data-go="m-codigo-entrega">Cheguei no local</button>
    </div>`),
});

screen({
  id: 'ent-taxa-espera', group: 'ent', title: 'Cliente não atende · espera',
  note: 'Cronômetro com 5 min de carência; depois começa a contar a taxa de espera. Checklist prova que o entregador tentou contato.',
  html: () => P(`${appBar('Aguardando cliente', { back: 'ent-navegacao', sub: 'Parada 3 · Bruno Teixeira' })}
    <div class="body no-tab">
      <div class="center mt8" style="color:var(--amber)">${ring(0.72, 220, 14, 'var(--amber)', `<div><small class="muted" style="font-size:13px">Carência</small><div class="mono" style="font-size:46px;font-weight:700;color:var(--ink);letter-spacing:-.02em">03:36</div><small class="muted tiny">de 05:00</small></div>`)}</div>
      <div class="note amber mt20"><span>${ic('dollar', 18)}</span><span>Depois de 5 min você ganha <b>R$ 0,50 por minuto</b> de espera, pago pela loja.</span></div>
      <div class="sec"><h2>Tentativas de contato</h2></div>
      <div class="list">
        ${row(`<span class="check on" style="background:var(--ok);border-color:var(--ok)">${ic('check', 14)}</span>`, 'Liguei para o cliente', '15:16 · não atendeu', '')}
        ${row(`<span class="check on" style="background:var(--ok);border-color:var(--ok)">${ic('check', 14)}</span>`, 'Mandei WhatsApp', '15:17 · não lida', '')}
        ${row(`<span class="check">${ic('check', 14)}</span>`, 'Toquei o interfone', 'Toque para marcar', '')}
      </div>
    </div>
    <div class="foot"><button class="btn btn-ok" data-go="m-codigo-entrega">Cliente chegou</button><button class="btn btn-md mt8" style="color:var(--danger)">Registrar ausência</button></div>`),
});

screen({
  id: 'm-codigo-entrega', group: 'ent', title: 'Modal · código de entrega',
  note: 'O cliente diz o código de 4 dígitos. Ao acertar, os campos ficam verdes. Foto da entrega opcional como prova.',
  html: () => P(overlay('ent-navegacao', `
    <div class="sheet-h"><h2 class="h-md">Peça o código ao cliente</h2><button class="ab-btn" data-go="ent-navegacao">${ic('x', 18)}</button></div>
    <p class="lead" style="margin-top:-8px;font-size:14px">Bruno recebeu o código pelo WhatsApp agora.</p>
    <div class="otp big ok mt20"><span>4</span><span>8</span><span>2</span><span>7</span></div>
    <div class="flex mt12" style="justify-content:center;color:var(--ok);font-weight:650;font-size:14px">${ic('check', 18)} Código correto</div>
    <div class="dashed mt20" style="padding:14px">${tile('camera', 'brand')}<div class="grow"><b style="color:var(--ink);font-size:14.5px">Foto da entrega</b><div class="tiny">Opcional · protege você e a loja</div></div>${ic('plus', 20)}</div>
    <button class="btn btn-ok mt20" data-go="ent-concluida">Confirmar entrega</button>`)),
});

screen({
  id: 'ent-concluida', group: 'ent', title: 'Rota concluída',
  note: 'Momento de comemoração: confete, ganho total com detalhamento e avaliação recebida da loja.',
  html: () => P(`
    <div class="confetti" style="position:absolute;inset:0;overflow:hidden;pointer-events:none">${Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#ffb020', '#8b5cf6', '#34d399', '#ff6b8b', '#5c9dff'][i % 5]};animation-delay:${(i * 0.23) % 3}s;animation-duration:${2.4 + (i % 4) * 0.5}s"></i>`).join('')}</div>
    <div class="body pad-top no-tab" style="display:flex;flex-direction:column;position:relative">
      <div class="big-check mt24">${ic('check', 60)}</div>
      <h1 class="h-xl center mt24" style="color:#fff">Rota concluída!</h1>
      <p class="lead center" style="color:#a9a3c2">5 de 5 entregas · 1h06 · 18,9 km</p>
      <div class="glass mt24" style="padding:18px">
        <div class="kv" style="color:#fff"><span style="color:#a9a3c2">Valor da rota</span><b>R$ 58,00</b></div>
        <div class="kv" style="color:#fff"><span style="color:#a9a3c2">Taxa de espera</span><b>R$ 2,50</b></div>
        <div class="kv" style="color:#fff"><span style="color:#a9a3c2">Taxa Flech (2%)</span><b>− R$ 1,21</b></div>
        <div class="kv total" style="color:#fff;border-color:#ffffff22"><span style="color:#fff">Você recebe</span><b style="color:var(--amber);font-size:24px">R$ 59,29</b></div>
      </div>
      <div class="glass mt12 flex" style="padding:14px">${av('AL', 35, 40)}<div class="grow"><b style="font-size:14px">Ateliê Lume avaliou</b><div class="stars sm" style="justify-content:flex-start;margin-top:2px">${ic('star', 15).repeat(5)}</div></div></div>
      <div style="margin-top:auto;padding-bottom:10px;display:flex;flex-direction:column;gap:10px">
        <button class="btn btn-amber" data-go="ent-inicio">Procurar próxima rota</button>
        <button class="btn btn-glass" data-go="ent-carteira">Ver carteira</button>
      </div>
    </div>`, { dark: true }),
});

screen({
  id: 'ent-carteira', group: 'ent', title: 'Carteira',
  note: 'Ganhos da semana em barras, saldo para saque via Pix e histórico por rota.',
  html: () => P(`${appBar('Carteira', { right: iconBtn('calendar') })}
    <div class="body">
      <div class="hero">
        <div class="flex between"><small>Disponível para saque</small><span class="bd bd-glass">Pix em até 1 h</span></div>
        <div class="big">R$ 742<span>,30</span></div>
        <button class="btn btn-sm btn-amber mt16" data-go="m-saque">${ic('arrowUp', 16)} Sacar agora</button>
      </div>
      <div class="card mt16">
        <div class="card-h"><div><small class="muted tiny">Esta semana</small><div style="font-size:24px;font-weight:720;letter-spacing:-.03em">R$ 1.084,60</div></div><span class="delta" style="color:var(--ok);font-weight:600;font-size:13px">↑ 18%</span></div>
        ${bars([120, 180, 140, 210, 168, 186, 80], { w: 320, h: 110, hi: 5, labels: ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] })}
      </div>
      <div class="sec"><h2>Ganhos por rota</h2></div>
      <div class="list">
        ${row(tile('route', 'brand'), 'R-2041 · Ateliê Lume', 'Hoje · 5 entregas', '<span class="row-r num" style="color:var(--ok)">+ R$ 59,29</span>')}
        ${row(tile('route', 'brand'), 'R-2037 · Casa Brava', 'Hoje · 3 entregas', '<span class="row-r num" style="color:var(--ok)">+ R$ 34,30</span>')}
        ${row(tile('arrowUp', 'ink'), 'Saque Pix', 'Ontem · chave CPF', '<span class="row-r num">− R$ 400,00</span>')}
        ${row(tile('route', 'brand'), 'R-2029 · Ateliê Lume', 'Ontem · 6 entregas', '<span class="row-r num" style="color:var(--ok)">+ R$ 68,60</span>')}
      </div>
    </div>${tabEnt('carteira')}`),
});

screen({
  id: 'm-saque', group: 'ent', title: 'Modal · saque Pix',
  note: 'Saque com valor, chave mascarada e taxa explícita antes de confirmar.',
  html: () => P(overlay('ent-carteira', `
    <div class="sheet-h"><h2 class="h-md">Sacar via Pix</h2><button class="ab-btn" data-go="ent-carteira">${ic('x', 18)}</button></div>
    <div class="center"><div style="font-size:46px;font-weight:750;letter-spacing:-.05em" class="num"><span style="font-size:22px;color:var(--muted);vertical-align:14px">R$ </span>742,30</div><a class="link tiny">Sacar tudo</a></div>
    <div class="opt mt20 on">${tile('key', 'ok')}<div class="row-m"><b>Chave CPF</b><small>***.482.***-10 · Banco Inter</small></div><a class="link tiny">Trocar</a></div>
    <div class="card mt12">
      <div class="kv"><span>Valor</span><b>R$ 742,30</b></div>
      <div class="kv"><span>Taxa de saque</span><b style="color:var(--ok)">Grátis</b></div>
      <div class="kv total"><span>Cai na sua conta</span><b>R$ 742,30</b></div>
    </div>
    <button class="btn btn-primary mt20" data-go="ent-carteira">Confirmar saque</button>`)),
});

screen({
  id: 'ent-historico', group: 'ent', title: 'Histórico de rotas',
  note: 'Rotas feitas com filtros por período, total ganho e status.',
  html: () => P(`${appBar('Rotas', { right: iconBtn('filter') })}
    <div class="body">
      ${mktTabs('hist')}
      ${seg(['Hoje', 'Semana', 'Mês'], 1)}
      <div class="g3 mt16"><div class="kpi" style="padding:12px"><small>Rotas</small><b style="font-size:20px">21</b></div><div class="kpi" style="padding:12px"><small>Entregas</small><b style="font-size:20px">88</b></div><div class="kpi" style="padding:12px"><small>Km</small><b style="font-size:20px">312</b></div></div>
      ${[['R-2041', 'Ateliê Lume', 'Hoje 14:32', 5, 59.29], ['R-2037', 'Casa Brava', 'Hoje 11:05', 3, 34.3], ['R-2029', 'Ateliê Lume', 'Ontem 16:20', 6, 68.6], ['R-2022', 'Empório Sol', 'Ontem 10:12', 4, 41.9]].map(r => `
        <div class="card mt12"><div class="flex between"><b class="mono">${r[0]}</b><b class="num" style="color:var(--ok)">+ ${brl(r[4])}</b></div>
        <div class="flex mt8 tiny muted" style="gap:12px">${ic('store', 14)} ${r[1]} ${ic('clock', 14)} ${r[2]} ${ic('box', 14)} ${r[3]}</div>
        <div class="prog mt12">${'<i class="on"></i>'.repeat(r[3])}</div></div>`).join('')}
    </div>${tabEnt('rotas')}`),
});

screen({
  id: 'ent-perfil', group: 'ent', title: 'Perfil do entregador',
  note: 'Reputação em destaque, veículo e documentos sempre à mão.',
  html: () => P(`
    <div class="body pad-top">
      <div class="hero mt12 center" style="padding:24px">
        <div style="display:inline-block">${av('DS', 260, 80)}</div>
        <h1 class="h-md mt12" style="color:#fff">Diego Santana</h1>
        <div class="flex" style="justify-content:center;gap:8px;margin-top:8px"><span class="bd bd-glass">★ 4,9</span><span class="bd bd-glass">1.284 entregas</span><span class="bd bd-glass">Nível Ouro</span></div>
      </div>
      <div class="card mt16 flex">${tile('moto', 'brand')}<div class="grow"><b>Honda CG 160 Fan</b><div class="tiny muted">Preta · <span class="mono">FLX-2B41</span></div></div><a class="link">Editar</a></div>
      <div class="list mt12">
        ${row(tile('shield', 'ok'), 'Documentos', 'Todos aprovados', ic('chevR', 18), 'ent-docs')}
        ${row(tile('key', 'amber'), 'Chave Pix', 'CPF ***.482.***-10', ic('chevR', 18))}
        ${row(tile('pin', 'blue'), 'Área de atuação', 'Zona Oeste · até 8 km', ic('chevR', 18))}
        ${row(tile('moon', 'ink'), 'Tema escuro', 'Mapa noturno', `<span class="tg" data-theme-toggle><i></i></span>`)}
        ${row(tile('help', 'brand'), 'Central de ajuda', '', ic('chevR', 18))}
      </div>
      <button class="btn btn-danger mt16" data-go="login">${ic('logout', 18)} Sair</button>
    </div>${tabEnt('perfil')}`),
});
