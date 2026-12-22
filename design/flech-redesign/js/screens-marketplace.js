/* ============ ENTREGADOR · MARKETPLACE DE ROTAS ============ */
const mktTabs = a => `<div class="seg mkt-tabs" data-seg>${[['disp', 'Disponíveis', 'ent-mkt'], ['minhas', 'Minhas rotas', 'ent-minhas-rotas'], ['hist', 'Histórico', 'ent-historico']]
  .map(([k, l, g]) => `<button class="${k === a ? 'on' : ''}" data-go="${g}">${l}</button>`).join('')}</div>`;
const capBar = (n = 1, max = 3, go = 'ent-minhas-rotas') => `<div class="cap pressable" data-go="${go}"><span class="prog">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span><div class="grow"><b>${n} de ${max} rotas ativas</b><small>Você pode pegar mais ${max - n}</small></div>${ic('chevR', 18)}</div>`;
const mk = r => `<div class="mk ${r.off ? 'mk-off' : ''} ${r.best ? 'mk-best' : ''}" ${r.off ? '' : `data-go="${r.go || 'm-aceitar-mais'}"`}>
  <div class="flex between" style="align-items:flex-start"><div class="flex" style="gap:10px;min-width:0">${av(r.ini, r.h, 40)}<div style="min-width:0"><b style="font-size:15px">${r.loja}</b><div class="tiny muted"><span class="mono">${r.id}</span> · ${r.bairro}</div></div></div>
    <div style="text-align:right;flex:none"><b class="mk-v">${brl(r.v)}</b><div class="tiny muted">${r.rkm} por km</div></div></div>
  <div class="mk-m">${ic('pin', 14)} <span>coleta a <b style="color:var(--ink)">${r.dist}</b></span>${ic('box', 14)} <span>${r.p} paradas · ${r.km}</span>${ic('clock', 14)} <span>${r.t}</span></div>
  ${r.tag || ''}</div>`;
const tagOk = t => `<div class="mk-tag ok">${ic('zap', 14)} ${t}</div>`;
const tagOff = t => `<div class="mk-tag off">${ic('lock', 14)} ${t}</div>`;
const tagSch = t => `<div class="mk-tag sch">${ic('calendar', 14)} ${t}</div>`;

const R = {
  a: { id: 'R-2043', loja: 'Casa Brava', ini: 'CB', h: 190, bairro: 'Pinheiros', v: 31.5, rkm: 'R$ 4,26', dist: '0,6 km', p: 2, km: '7,4 km', t: '25 min', best: true, tag: tagOk('Combina com a R-2041 · coleta no seu caminho') },
  b: { id: 'R-2047', loja: 'Empório Sol', ini: 'ES', h: 50, bairro: 'Vila Madalena', v: 44.9, rkm: 'R$ 3,74', dist: '1,1 km', p: 3, km: '12 km', t: '40 min', tag: tagOk('Combina · entregas na mesma região') },
  c: { id: 'R-2051', loja: 'Mercado Flor', ini: 'MF', h: 110, bairro: 'Lapa', v: 96.0, rkm: 'R$ 3,20', dist: '3,4 km', p: 9, km: '30 km', t: '2h05' },
  d: { id: 'R-2049', loja: 'Livraria Vão', ini: 'LV', h: 300, bairro: 'Perdizes', v: 72.4, rkm: 'R$ 3,62', dist: '2,2 km', p: 6, km: '20 km', t: '1h20' },
  e: { id: 'R-2052', loja: 'Farmácia Viva', ini: 'FV', h: 150, bairro: 'Butantã', v: 64.0, rkm: 'R$ 3,05', dist: '4,8 km', p: 5, km: '21 km', t: '1h15', off: true, tag: tagOff('Coleta em 9 min · você não chega a tempo') },
  f: { id: 'R-2045', loja: 'Doce Lar', ini: 'DL', h: 340, bairro: 'Alto de Pinheiros', v: 38.0, rkm: 'R$ 3,45', dist: '1,9 km', p: 3, km: '11 km', t: '35 min' },
  g: { id: 'R-2060', loja: 'Ateliê Lume', ini: 'AL', h: 35, bairro: 'Pinheiros', v: 52.0, rkm: 'R$ 3,47', dist: '1,2 km', p: 4, km: '15 km', t: '55 min', tag: tagSch('Coleta agendada · hoje às 18:00') },
  h: { id: 'R-2063', loja: 'Casa Brava', ini: 'CB', h: 190, bairro: 'Pinheiros', v: 41.2, rkm: 'R$ 3,30', dist: '0,6 km', p: 3, km: '12,5 km', t: '45 min', tag: tagSch('Coleta agendada · amanhã às 09:00') },
};

screen({
  id: 'ent-mkt', group: 'ent', after: 'm-oferta', title: 'Marketplace de rotas · lista',
  note: 'Aba “Rotas” do entregador. Raio ajustável, ordenação e filtros deixam 238 rotas em ~47 por perto. As que combinam com a rota ativa sobem; as impossíveis aparecem apagadas com o motivo.',
  html: () => P(`${appBar('Rotas', { right: iconBtn('bell') })}
    <div class="body">
      ${mktTabs('disp')}
      ${capBar()}
      <div class="mk-bar mt12">
        <button class="chip on" data-go="m-mkt-filtros">${ic('target', 15)} 5 km ${ic('chevD', 14)}</button>
        <button class="chip" data-go="m-mkt-filtros">${ic('sliders', 15)} Maior ganho</button>
        <div class="view-tg"><button class="on">${ic('menu', 17)}</button><button data-go="ent-mkt-mapa">${ic('pin', 17)}</button></div>
      </div>
      <div class="chips mt8"><button class="chip on">${ic('zap', 14)} Combina comigo <em>4</em></button><button class="chip">Coleta agora</button><button class="chip">${ic('moto', 15)} Moto</button><button class="chip">Até 5 paradas</button><button class="chip">Agendadas <em>9</em></button></div>
      <p class="tiny muted" style="margin:14px 2px 0"><b style="color:var(--ink)">47 rotas</b> em até 5 km · 238 na cidade</p>
      <div class="sec" style="margin-top:14px"><h2>Combinam com sua rota</h2><span class="bd bd-ok">4</span></div>
      ${mk(R.a)}${mk(R.b)}
      <div class="sec"><h2>Todas perto de você</h2><span class="tiny muted">maior ganho</span></div>
      ${mk(R.c)}${mk(R.d)}${mk(R.e)}${mk(R.f)}
      <div class="sec"><h2>Agendadas</h2><a>Ver 9</a></div>
      ${mk(R.g)}
      <div class="skel"></div><div class="skel"></div>
      <p class="center tiny muted mt12">Carregando mais rotas…</p>
    </div>${tabEnt('rotas')}`),
});

screen({
  id: 'ent-mkt-mapa', group: 'ent', after: 'm-oferta', title: 'Marketplace de rotas · mapa',
  note: 'Modo mapa: as rotas viram bolhas por bairro com a quantidade. O círculo tracejado é o raio escolhido. Tocar numa bolha mostra as rotas dela embaixo, em carrossel.',
  html: () => P(`
    <div class="map-full">${mapSVG({ h: 844, dark: true, rider: [190, 320], heading: 10, seed: 17 })}</div>
    <svg style="position:absolute;inset:0;z-index:2;pointer-events:none" width="390" height="844"><circle cx="190" cy="320" r="135" fill="#6a3df014" stroke="#8b5cf6" stroke-width="2" stroke-dasharray="6 6"/></svg>
    ${[[120, 285, 12, 'Pinheiros', 58, 1], [262, 255, 8, 'V. Madalena', 50], [262, 392, 6, 'Perdizes', 44], [112, 392, 9, 'Alto Pinheiros', 48], [196, 205, 5, 'Sumaré', 40], [36, 470, 23, 'Butantã', 50, 0, 1], [360, 330, 41, 'Lapa', 56, 0, 1], [340, 175, 17, 'Pompeia', 46, 0, 1]].map(([x, y, n, l, s, on, far]) =>
      `<div class="cluster ${on ? 'on' : ''}" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;${far ? 'opacity:.45;filter:saturate(.4)' : ''}">${n}<small>${l}</small></div>`).join('')}
    <div style="position:absolute;z-index:6;top:54px;left:14px;right:14px">
      <div class="seg mkt-tabs" style="background:#17141fdd;backdrop-filter:blur(12px)">${[['Disponíveis', 'ent-mkt', 1], ['Minhas rotas', 'ent-minhas-rotas'], ['Histórico', 'ent-historico']].map(([l, g, on]) => `<button class="${on ? 'on' : ''}" style="color:${on ? '#15121e' : '#b8b3c9'};${on ? 'background:#fff' : ''}" data-go="${g}">${l}</button>`).join('')}</div>
      <div class="flex">
        <button class="chip" style="background:#17141fdd;color:#fff;border-color:#ffffff1a;backdrop-filter:blur(12px)" data-go="m-mkt-filtros">${ic('target', 15)} 5 km · 47 rotas</button>
        <div class="view-tg" style="background:#17141fdd"><button data-go="ent-mkt" style="color:#b8b3c9">${ic('menu', 17)}</button><button class="on" style="background:#fff;color:#15121e">${ic('pin', 17)}</button></div>
      </div>
    </div>
    <div style="position:absolute;z-index:6;left:0;right:0;bottom:104px;padding:0 20px">
      <div class="flex between" style="color:#fff;margin-bottom:10px"><b style="font-size:16px">Pinheiros · 12 rotas</b><span class="tiny" style="color:#b8b3c9;white-space:nowrap;display:flex;gap:4px;align-items:center">deslize ${ic('arrowR', 13)}</span></div>
      <div class="hscroll">${mk(R.a)}${mk(R.g)}${mk(R.h)}</div>
    </div>
    ${tabEnt('rotas')}`, { dark: true }),
});

screen({
  id: 'm-mkt-filtros', group: 'ent', after: 'm-oferta', title: 'Modal · filtros do marketplace', modal: true,
  note: 'Raio, ordenação e filtros num só lugar. O botão final já diz quantas rotas vão aparecer.',
  html: () => P(overlay('ent-mkt', `
    <div class="sheet-h"><h2 class="h-md">Filtrar rotas</h2><a class="link">Limpar</a></div>
    <div class="flex between"><b style="font-size:15px">Raio a partir de você</b><b style="color:var(--brand)">5 km</b></div>
    <div class="range"><i style="width:28%"></i><b style="left:28%"></b></div>
    <div class="range-l"><span>1 km</span><span>5</span><span>10</span><span>20</span><span>Cidade</span></div>
    <div class="sec" style="margin-top:20px"><h2>Ordenar por</h2></div>
    <div class="g2">${['Maior ganho', 'Melhor R$/km', 'Coleta mais perto', 'Coleta mais cedo'].map((o, i) => `<button class="opt ${i === 0 ? 'on' : ''}" style="margin:0;padding:12px 14px;font-size:14px;font-weight:600"><span class="radio ${i === 0 ? 'on' : ''}"></span>${o}</button>`).join('')}</div>
    <div class="sec"><h2>Mostrar</h2></div>
    <div class="card" style="padding:2px 16px">
      ${row('', 'Só as que combinam comigo', 'Coleta no caminho das rotas ativas', toggle(false))}
      ${row('', 'Incluir agendadas', 'Coletas para mais tarde ou amanhã', toggle(true))}
      ${row('', 'Máximo de paradas', '', `<div class="stepper"><button>${ic('minus', 16)}</button><b>6</b><button>${ic('plus', 16)}</button></div>`)}
    </div>
    <div class="sec"><h2>Tamanho dos pacotes</h2></div>
    <div class="flex" style="gap:8px">${['P', 'M', 'G', 'XG'].map((t, i) => `<button class="chip ${i < 3 ? 'on' : ''}" style="flex:1;justify-content:center" data-toggle>${t}</button>`).join('')}</div>
    <button class="btn btn-primary mt20" data-go="ent-mkt">Ver 47 rotas</button>`)),
});

screen({
  id: 'm-aceitar-mais', group: 'ent', after: 'm-oferta', title: 'Modal · aceitar mais uma rota',
  note: 'Antes de aceitar a 2ª rota, o entregador vê o impacto: quanto ganha a mais, quanto tempo a mais, e a nova ordem das paradas com as duas rotas juntas (cada uma com sua cor).',
  html: () => P(overlay('ent-mkt', `
    <div class="sheet-h"><div><span class="bd bd-ok">${ic('zap', 12)} Combina com sua rota</span><h2 class="h-md mt8">Adicionar a R-2043?</h2></div><button class="ab-btn" data-go="ent-mkt">${ic('x', 18)}</button></div>
    <div class="map-wrap" style="height:150px">${mapSVG({ h: 150, route: 'M30 130 C 90 110, 140 90, 200 80 S 300 50, 360 30', route2: 'M120 96 C 150 120, 200 130, 250 120 S 320 110, 350 120', pts: [{ x: 30, y: 130, t: 'done' }, { x: 120, y: 96, t: 'store' }, { x: 250, y: 120, n: 'B' }, { x: 350, y: 120, n: 'B' }, { x: 360, y: 30, n: 5 }], rider: [80, 112], heading: 70, seed: 18 })}</div>
    <div class="card mt12" style="padding:4px 16px">
      <div class="cmp"><span>Ganho total</span><b>R$ 58,00 → R$ 89,50</b><em>+ R$ 31,50</em></div>
      <div class="cmp"><span>Tempo restante</span><b>48 min → 1h13</b><em style="color:var(--muted)">+ 25 min</em></div>
      <div class="cmp"><span>Distância</span><b>11,2 → 16,0 km</b><em style="color:var(--muted)">+ 4,8 km</em></div>
    </div>
    <div class="sec" style="margin-top:18px"><h2>Nova ordem das paradas</h2><span class="flex tiny muted" style="gap:10px"><span class="flex" style="gap:5px"><i class="rdot" style="background:#6a3df0"></i>R-2041</span><span class="flex" style="gap:5px"><i class="rdot" style="background:#ffb020"></i>R-2043</span></span></div>
    <div class="tl">
      ${[['#6a3df0', 'Bruno Teixeira', 'R. Aspicuelta, 301', 'agora'], ['#ffb020', 'Coleta · Casa Brava', 'R. Fradique Coutinho, 980 · no caminho', '+4 min'], ['#6a3df0', 'Rafael Alves', 'Av. Rebouças, 3970', ''], ['#ffb020', 'Paula Reis', 'R. Cunha Gago, 55', 'nova'], ['#6a3df0', 'Júlia Lopes', 'R. Cardeal Arcoverde, 88', ''], ['#ffb020', 'Tiago Melo', 'R. Butantã, 400', 'nova']].map((s, i) =>
        `<div class="tl-i" style="padding-bottom:12px"><span class="tl-d" style="background:${s[0]};color:${s[0] === '#ffb020' ? '#2a1d00' : '#fff'};box-shadow:none">${i + 1}</span><div><b>${s[1]}</b><small>${s[2]}</small></div><time>${s[3]}</time></div>`).join('')}
    </div>
    <div class="note amber mt12"><span>${ic('info', 18)}</span><span>Você vai ficar com <b>2 de 3 rotas</b> ativas. Ainda cabe mais uma.</span></div>
    <div class="btns mt16"><button class="btn btn-ghost" data-go="ent-mkt">Agora não</button><button class="btn btn-primary" style="flex:2" data-go="ent-minhas-rotas">Aceitar R-2043</button></div>`)),
});

screen({
  id: 'ent-minhas-rotas', group: 'ent', after: 'm-oferta', title: 'Minhas rotas (várias ao mesmo tempo)',
  note: 'Rotas aceitas lado a lado, cada uma com sua cor, e uma sequência única de paradas que mistura as duas na melhor ordem.',
  html: () => P(`${appBar('Rotas', { right: iconBtn('bell') })}
    <div class="body">
      ${mktTabs('minhas')}
      ${capBar(2, 3, 'ent-mkt')}
      <div class="mt12"></div>
      <div class="map-wrap" style="height:180px">${mapSVG({ h: 180, route: 'M30 150 C 90 130, 140 110, 200 96 S 300 60, 360 40', route2: 'M120 116 C 150 140, 200 150, 250 140 S 320 130, 350 140', pts: [{ x: 30, y: 150, t: 'done' }, { x: 120, y: 116, t: 'store' }, { x: 250, y: 140, n: 'B' }, { x: 350, y: 140, n: 'B' }, { x: 360, y: 40, n: 5 }], rider: [80, 132], heading: 70, seed: 18 })}</div>
      <div class="g2 mt12">
        <div class="card" style="padding:14px;border-top:4px solid #6a3df0"><div class="flex between"><b class="mono">R-2041</b><span class="rdot" style="background:#6a3df0"></span></div><div class="tiny muted mt8">Ateliê Lume · 3 de 5</div><div class="prog mt8"><i class="on"></i><i class="on"></i><i class="now"></i><i></i><i></i></div><b class="num" style="display:block;margin-top:10px">R$ 58,00</b></div>
        <div class="card" style="padding:14px;margin:0;border-top:4px solid #ffb020"><div class="flex between"><b class="mono">R-2043</b><span class="rdot" style="background:#ffb020"></span></div><div class="tiny muted mt8">Casa Brava · coletar</div><div class="prog mt8"><i></i><i></i><i></i></div><b class="num" style="display:block;margin-top:10px">R$ 31,50</b></div>
      </div>
      <div class="card-flat flex between mt12"><div><small class="tiny muted">Total em andamento</small><b style="display:block;font-size:20px;letter-spacing:-.02em" class="num">R$ 89,50</b></div><div style="text-align:right"><small class="tiny muted">Termina às</small><b style="display:block;font-size:20px" class="num">16:28</b></div></div>
      <div class="sec"><h2>Próximas paradas</h2><span class="tiny muted">6 restantes</span></div>
      <div class="card">
        <div class="tl">
          ${[['#6a3df0', 'Bruno Teixeira', 'Entrega · R-2041', '15:15', 1], ['#ffb020', 'Coleta · Casa Brava', '2 pacotes · R-2043', '15:21'], ['#6a3df0', 'Rafael Alves', 'Entrega · R-2041', '15:31'], ['#ffb020', 'Paula Reis', 'Entrega · R-2043', '15:40'], ['#6a3df0', 'Júlia Lopes', 'Entrega · R-2041', '15:52'], ['#ffb020', 'Tiago Melo', 'Entrega · R-2043', '16:28']].map((s, i) =>
            `<div class="tl-i ${s[4] ? 'now' : ''}"><span class="tl-d" style="background:${s[0]};color:${s[0] === '#ffb020' ? '#2a1d00' : '#fff'};${s[4] ? `box-shadow:0 0 0 5px ${s[0]}33` : 'box-shadow:none'}">${i + 1}</span><div><b>${s[1]}</b><small>${s[2]}</small></div><time>${s[3]}</time></div>`).join('')}
        </div>
      </div>
      <button class="btn btn-primary mt16" data-go="ent-navegacao">${ic('nav', 18)} Continuar navegação</button>
      <button class="btn btn-md btn-line mt8" data-go="ent-mkt">${ic('plus', 18)} Procurar mais rotas · 1 vaga</button>
    </div>${tabEnt('rotas')}`),
});
