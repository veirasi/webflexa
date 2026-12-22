/* ============ CONSOLE · métricas de anúncios e moedas/brindes ============ */
const crThumb = c => `<span class="thumb-cr" style="background:${c.bg};color:#fff;display:grid;place-items:center">${ic(c.icon, 20)}</span>`;

screen({
  kind: 'desktop', group: 'adm', after: 'adm-publicidade', id: 'adm-anuncios', title: 'Console · anúncios e métricas',
  note: 'Desempenho de cada anúncio: impressões, visualizações completas, cliques, CTR, moedas distribuídas e gasto. Funil do anúncio até a visita na página destino, por formato e por público (cliente, lojista, entregador).',
  html: () => adm('adm-anuncios', 'Anúncios · métricas', 'Últimos 30 dias · 48 anúncios ativos de 21 anunciantes', `${seg(['Todos', 'Clientes', 'Lojistas', 'Entregadores'], 0)}${dateBtn}<button class="btn btn-sm btn-line">${ic('download', 16)} CSV</button>`, `
    <div class="adm-kpis" style="grid-template-columns:repeat(3,1fr)">
      ${kpiCard('Impressões', '1,24 mi', '18%', [40, 52, 48, 61, 70, 66, 82])}
      ${kpiCard('Visualizações completas', '412 mil', '22%', [12, 18, 16, 22, 25, 24, 30], '#2f7cf6')}
      ${kpiCard('Cliques', '38,4 mil', '9%', [10, 12, 11, 14, 13, 15, 17], '#12a36b')}
      ${kpiCard('CTR médio', '3,1%', '0,4 p.p.', [2.6, 2.8, 2.7, 3, 2.9, 3.1, 3.1], '#ffb020')}
      ${kpiCard('Moedas distribuídas', '1,9 mi', '≈ R$ 19 mil', [20, 24, 26, 30, 28, 33, 36], '#f08a00')}
      ${kpiCard('Receita de anúncios', 'R$ 62,8 mil', '27%', [20, 26, 30, 34, 38, 44, 50], '#6a3df0')}
    </div>
    <div class="adm-grid" style="grid-template-columns:2fr 1fr 1fr">
      <div class="card"><div class="card-h"><div><h3>Impressões e cliques por dia</h3><small>cliques em escala ×20</small></div><div class="legend"><span><i style="background:#6a3df0"></i>Impressões</span><span><i style="background:#ffb020"></i>Cliques</span></div></div>
        ${area([[28, 32, 30, 36, 41, 38, 44, 47, 43, 50, 54, 52, 58, 61], [20, 22, 25, 24, 28, 30, 27, 33, 35, 32, 38, 40, 37, 44]], { h: 200, labels: ['3/11', '10/11', '17/11', '24/11', '2/12'] })}</div>
      <div class="card"><div class="card-h"><h3>Por formato</h3><small>cliques</small></div>
        <div class="flex" style="flex-direction:column;gap:14px">${donut([{ v: 54, c: '#6a3df0' }, { v: 28, c: '#ffb020' }, { v: 18, c: '#12a36b' }], 140, 18, '<div><b style="font-size:22px">38,4 mil</b><div class="tiny muted">cliques</div></div>')}
          <div style="width:100%;display:flex;flex-direction:column;gap:8px;font-size:13.5px">${[['Vídeo', '54%', '#6a3df0', 'CTR 4,2%'], ['Carrossel', '28%', '#ffb020', 'CTR 3,0%'], ['Foto', '18%', '#12a36b', 'CTR 1,9%']].map(r => `<div class="flex between"><span class="flex" style="gap:8px"><i style="width:10px;height:10px;border-radius:3px;background:${r[2]}"></i>${r[0]}</span><span class="muted tiny">${r[3]}</span><b>${r[1]}</b></div>`).join('')}</div></div></div>
      <div class="card"><div class="card-h"><h3>Funil</h3><small>30 dias</small></div>
        <div class="funnel">
          <div style="background:#6a3df0;width:100%">Impressões <b>1,24 mi</b></div>
          <div style="background:#7c5cf2;width:90%">Assistiu inteiro <b>412 mil</b></div>
          <div style="background:#2f7cf6;width:80%">Clicou <b>38,4 mil</b></div>
          <div style="background:#12a36b;width:70%">Visitou destino <b>31,2 mil</b></div>
          <div style="background:#f08a00;width:60%">Usou cupom <b>4,1 mil</b></div>
        </div>
        <div class="tiny muted mt12">Por público: Clientes 81% · Lojistas 12% · Entregadores 7%</div></div>
    </div>
    <div class="card mt16" style="padding:6px 8px;overflow-x:auto"><div class="card-h" style="padding:12px 12px 0"><h3>Anúncios</h3><div class="flex" style="gap:8px"><div class="search">${ic('search', 16)}Buscar anúncio ou anunciante</div><button class="btn btn-sm btn-primary" data-go="adm-novo-banner">${ic('plus', 16)} Novo anúncio</button></div></div>
      <table class="tbl tbl-tight"><thead><tr><th>Anúncio</th><th>Formato</th><th>Público</th><th style="text-align:right">Impressões</th><th style="text-align:right">Completas</th><th style="text-align:right">Cliques</th><th style="text-align:right">CTR</th><th style="text-align:right">Moedas / view</th><th style="text-align:right">Gasto</th><th>Status</th></tr></thead><tbody>
      ${[[CR[0], 'Vídeo 9:16 · 15 s', 'Clientes', '248.120', '96.400', '10.420', '4,2%', 10, 'R$ 12.480', 'Ativo', 'ok'],
         [CR[3], 'Vídeo 9:16 · 20 s', 'Clientes', '196.300', '71.900', '8.010', '4,1%', 10, 'R$ 9.840', 'Ativo', 'ok'],
         [CR[2], 'Carrossel 4:5 · 4', 'Clientes', '172.800', '58.200', '5.190', '3,0%', 5, 'R$ 6.120', 'Ativo', 'ok'],
         [CR[4], 'Foto 4:5', 'Clientes', '140.500', '—', '3.920', '2,8%', 5, 'R$ 4.900', 'Ativo', 'ok'],
         [{ bg: 'linear-gradient(150deg,#ffd27a,#f08a00)', icon: 'box', brand: 'EmbalaJá', t: 'Embalagens −15%' }, 'Carrossel 16:9', 'Lojistas', '42.600', '—', '1.880', '4,4%', 0, 'R$ 2.130', 'Ativo', 'ok'],
         [{ bg: 'linear-gradient(150deg,#ff8a8a,#c81e3a)', icon: 'moto', brand: 'MotoCenter', t: 'Revisão −20%' }, 'Carrossel 16:9', 'Entregadores', '18.900', '—', '1.210', '6,4%', 0, 'R$ 980', 'Ativo', 'ok'],
         [CR[1], 'Foto 1:1', 'Clientes', '88.200', '—', '1.320', '1,5%', 3, 'R$ 1.760', 'Pausado', 'danger']].map(r =>
        `<tr><td><div class="who">${crThumb(r[0])}<div><b>${r[0].t}</b><small>${r[0].brand}</small></div></div></td><td>${r[1]}</td><td>${badge(r[2], r[2] === 'Clientes' ? 'blue' : r[2] === 'Lojistas' ? 'amber' : 'ok')}</td><td class="num" style="text-align:right">${r[3]}</td><td class="num muted" style="text-align:right">${r[4]}</td><td class="num" style="text-align:right">${r[5]}</td><td class="num" style="text-align:right;font-weight:700">${r[6]}</td><td class="num" style="text-align:right">${r[7] ? `<span class="flex" style="justify-content:flex-end;gap:4px">${coin(15)}${r[7]}</span>` : '—'}</td><td class="num" style="text-align:right">${r[8]}</td><td>${badge(r[9], r[10])}</td></tr>`).join('')}
      </tbody></table></div>`),
});

screen({
  kind: 'desktop', group: 'adm', after: 'adm-publicidade', id: 'adm-recompensas', title: 'Console · moedas e brindes',
  note: 'Controle da economia de moedas: quanto foi emitido, trocado e expirou, catálogo de recompensas com estoque, e trocas por Pix esperando aprovação.',
  html: () => adm('adm-recompensas', 'Moedas e brindes', '1 moeda = R$ 0,01 · moedas expiram em 12 meses', `<button class="btn btn-sm btn-line">${ic('sliders', 16)} Regras de moedas</button><button class="btn btn-sm btn-primary">${ic('plus', 16)} Nova recompensa</button>`, `
    <div class="adm-kpis" style="grid-template-columns:repeat(4,1fr)">
      ${kpiCard('Moedas em circulação', '8,6 mi', '≈ R$ 86 mil', [50, 56, 60, 66, 70, 78, 86], '#f08a00')}
      ${kpiCard('Trocadas no mês', '1,1 mi', '≈ R$ 11 mil', [6, 8, 7, 9, 10, 10, 11], '#6a3df0')}
      ${kpiCard('Clientes com moedas', '3.904', '93% dos clientes', [20, 24, 28, 31, 34, 37, 39], '#2f7cf6')}
      ${kpiCard('Expiradas no mês', '96 mil', '4%', [12, 10, 11, 9, 8, 9, 7], '#e5484d', true)}
    </div>
    <div class="adm-grid" style="grid-template-columns:1.25fr 1fr">
      <div class="card"><div class="card-h"><h3>Catálogo de recompensas</h3><div class="tabs" style="margin:0;border:0">${['Tudo', 'Pix', 'Frete', 'Ingressos', 'Brindes'].map((t, i) => `<button class="${i ? '' : 'on'}" style="padding:6px 10px">${t}</button>`).join('')}</div></div>
        <table class="tbl tbl-tight"><thead><tr><th>Recompensa</th><th style="text-align:right">Custo</th><th style="text-align:right">Estoque</th><th style="text-align:right">Trocas</th><th>Ativo</th></tr></thead><tbody>
        ${[['Pix de R$ 10', 'zap', '#34d399,#0f9c63', '1.000', 'ilimitado', '612', 1], ['Pix de R$ 20', 'zap', '#34d399,#0f9c63', '2.000', 'ilimitado', '418', 1], ['Frete grátis', 'truck', '#a98bff,#6a3df0', '300', 'ilimitado', '1.904', 1], ['Ingresso Festival Verão', 'ticket', '#ff8ab3,#db2777', '4.500', '38 de 200', '162', 1], ['Caneca Flech', 'coffee', '#ffd27a,#f59e0b', '1.800', '12 de 150', '138', 1], ['Camiseta Flech', 'shirt', '#7cc0ff,#2f5cf6', '3.200', 'esgotado', '150', 0]].map(r =>
          `<tr><td><div class="who"><span class="tile" style="width:36px;height:36px;border-radius:11px;background:linear-gradient(150deg,${r[2]});color:#fff">${ic(r[1], 18)}</span><b>${r[0]}</b></div></td><td class="num" style="text-align:right"><span class="flex" style="justify-content:flex-end;gap:4px">${coin(15)}${r[3]}</span></td><td style="text-align:right" class="${r[4] === 'esgotado' ? '' : 'muted'}">${r[4] === 'esgotado' ? badge('Esgotado', 'danger') : r[4]}</td><td class="num" style="text-align:right">${r[5]}</td><td>${toggle(!!r[6])}</td></tr>`).join('')}
        </tbody></table></div>
      <div class="card"><div class="card-h"><h3>Trocas para aprovar</h3><button class="btn btn-sm btn-primary">Aprovar 12</button></div>
        ${[['MC', 330, 'Marina Costa', 'Pix de R$ 20', '2.000'], ['RA', 20, 'Rafael Alves', 'Ingresso Festival', '4.500'], ['JL', 160, 'Júlia Lopes', 'Pix de R$ 10', '1.000'], ['AS', 45, 'Ana Souza', 'Caneca Flech', '1.800'], ['BT', 200, 'Bruno Teixeira', 'Pix de R$ 10', '1.000'], ['LF', 120, 'Luana Freitas', 'Pix de R$ 20', '2.000']].map(t =>
          `<div class="flex" style="padding:9px 0;border-bottom:1px solid var(--line)">${av(t[0], t[1], 32)}<div class="grow"><b style="font-size:13.5px">${t[2]}</b><div class="tiny muted">${t[3]} · há ${Math.floor(Math.random() * 50 + 2)} min</div></div><span class="flex tiny" style="gap:4px;font-weight:700">${coin(14)}${t[4]}</span><button class="ab-btn" style="width:32px;height:32px;border-radius:10px;color:var(--danger)">${ic('x', 15)}</button><button class="ab-btn" style="width:32px;height:32px;border-radius:10px;color:var(--ok)">${ic('check', 15)}</button></div>`).join('')}
        <div class="card-h mt16"><h3>Emitidas × trocadas</h3><div class="legend"><span><i style="background:#f08a00"></i>Emitidas</span><span><i style="background:#6a3df0"></i>Trocadas</span></div></div>
        ${area([[30, 34, 38, 36, 42, 46, 50, 48, 55, 58], [10, 12, 13, 15, 14, 17, 19, 20, 22, 24]], { h: 110, w: 500, colors: ['#f08a00', '#6a3df0'], labels: ['set', 'out', 'nov', 'dez'] })}
      </div>
    </div>`),
});
