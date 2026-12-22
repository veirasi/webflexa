/* ============ PUBLICIDADE + MOEDAS (cliente) e carrosséis para lojista/entregador ============ */
Object.assign(ICONS, {
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>',
  bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M13 6v2M13 11v2M13 16v2"/>',
  candle: '<path d="M9 10h6v11H9zM12 10V7"/><path d="M12 3c1.5 1.5 1.5 3 0 4-1.5-1-1.5-2.5 0-4z"/>',
  coffee: '<path d="M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 2v3M12 2v3"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 4 13c0-6 8-10 16-10 0 8-4 16-10 16zM4 21c3-5 6-8 11-11"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  cake: '<path d="M4 21h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2zM4 16c2 1 4 1 5.3 0 1.4-1 4-1 5.4 0 1.3 1 3.3 1 5.3 0M12 12V8M12 4.5c.8.8.8 1.7 0 2.3-.8-.6-.8-1.5 0-2.3z"/>',
  pill: '<path d="M10.5 20.5 3.5 13.5a5 5 0 0 1 7-7l7 7a5 5 0 0 1-7 7zM8.5 8.5l7 7"/>',
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>',
  shirt: '<path d="M20.4 6.6 16 4a4 4 0 0 1-8 0L3.6 6.6l1.6 4.2 2.8-1V20h8V9.8l2.8 1z"/>',
});
const coin = (s = 16) => `<svg class="coin-ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="cg${s}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset=".55" stop-color="#ffb020"/><stop offset="1" stop-color="#e08600"/></linearGradient></defs><circle cx="12" cy="12" r="11" fill="url(#cg${s})" stroke="#b86e00" stroke-width="1"/><circle cx="12" cy="12" r="8" fill="none" stroke="#fff5" stroke-width="1.3"/><path d="M8.6 8 14.6 15.4" stroke="#7a4500" stroke-width="2.2" stroke-linecap="round"/><path d="M12.4 15.8h2.6v-2.6" stroke="#7a4500" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const CR = [
  { brand: 'Casa Brava', ini: 'CB', h: 190, ar: '9/16', type: 'video', dur: '0:15', coins: 10, icon: 'candle', bg: 'linear-gradient(160deg,#ff9a5a,#ff3d77 70%,#b0124a)', t: 'Velas que perfumam a casa', s: 'Frete grátis hoje' },
  { brand: 'Empório Sol', ini: 'ES', h: 50, ar: '1/1', type: 'foto', coins: 3, icon: 'coffee', bg: 'linear-gradient(150deg,#e8c39e,#a0643a)', t: 'Cesta café da manhã', s: 'A partir de R$ 89' },
  { brand: 'Livraria Vão', ini: 'LV', h: 300, ar: '4/5', type: 'carrossel', n: 4, coins: 5, icon: 'book', bg: 'linear-gradient(160deg,#7cc0ff,#2f5cf6)', t: 'Leve 3, pague 2', s: '4 lançamentos da semana' },
  { brand: 'Mercado Flor', ini: 'MF', h: 110, ar: '9/16', type: 'video', dur: '0:20', coins: 10, icon: 'leaf', bg: 'linear-gradient(170deg,#a8f0a0,#1fa35a 60%,#0d5c34)', t: 'Hortifrúti em 30 min', s: 'Colhido hoje cedo' },
  { brand: 'Festival Verão', ini: 'FV', h: 290, ar: '4/5', type: 'foto', coins: 5, icon: 'music', bg: 'radial-gradient(90% 70% at 70% 20%,#ffb020,transparent 60%),linear-gradient(160deg,#7c3aed,#db2777)', t: 'Ingressos com moedas', s: '14 e 15 de jan' },
  { brand: 'Doce Lar', ini: 'DL', h: 20, ar: '1/1', type: 'carrossel', n: 3, coins: 5, icon: 'cake', bg: 'linear-gradient(150deg,#c98b6b,#5a2e1c)', t: 'Brownies do dia', s: '3 sabores novos' },
  { brand: 'Farmácia Viva', ini: 'FV', h: 170, ar: '4/5', type: 'foto', coins: 3, icon: 'pill', bg: 'linear-gradient(160deg,#9ff0e0,#0f9c8c)', t: 'Entrega em 20 min', s: 'Remédios e cuidados' },
  { brand: 'Pulse Academia', ini: 'PA', h: 350, ar: '9/16', type: 'video', dur: '0:12', coins: 10, icon: 'dumbbell', bg: 'linear-gradient(170deg,#ff6b6b,#5b0a1a)', t: '1ª semana grátis', s: 'Pinheiros · 24h' },
];
function crArt(c, size = 72) {
  return `<span class="shape" style="width:75%;aspect-ratio:1;border-radius:50%;right:-18%;top:-12%;background:#ffffff26"></span>
    <span class="shape" style="width:40%;aspect-ratio:1;border-radius:38%;left:-10%;bottom:22%;background:#ffffff14;rotate:20deg"></span>
    <span class="shape" style="left:50%;top:42%;translate:-50% -50%;color:#ffffffe6;filter:drop-shadow(0 12px 18px #0004)">${ic(c.icon, size)}</span>`;
}
const typeBadge = c => c.type === 'video' ? `<span class="pin-type">${ic('play', 11)} ${c.dur}</span>` : c.type === 'carrossel' ? `<span class="pin-type">${ic('layers', 12)} 1/${c.n}</span>` : `<span class="pin-type">${ic('image', 12)}</span>`;
function pin(c, i) {
  return `<div class="pin ${i === 1 ? 'seen' : ''}" data-go="${c.type === 'video' ? 'cli-anuncio' : 'cli-anuncio'}">
    <div class="pin-media" style="aspect-ratio:${c.ar};background:${c.bg}">${crArt(c, c.ar === '9/16' ? 76 : 60)}
      <span class="pin-coin">${coin(18)}${i === 1 ? '✓ ganho' : '+' + c.coins}</span>${typeBadge(c)}
      ${c.type === 'video' ? `<span class="pin-play">${ic('play', 20)}</span>` : ''}
      ${c.type === 'carrossel' ? `<span class="pin-dots">${'<i></i>'.repeat(c.n)}</span>` : ''}
      <div class="cr-ttl"><b>${c.t}</b><small>${c.s}</small></div></div>
    <div class="pin-meta">${av(c.ini, c.h, 22)}${c.brand}<small>Patrocinado</small></div></div>`;
}
/* Carrossel de publicidade reutilizável (cliente, lojista, entregador) */
function adCarousel(items, { coins = false, small = false } = {}) {
  return `<div class="ad-car">${items.map(([c, title, cta]) => `<div class="ad-card" data-go="cli-destino" style="background:${c.bg};${small ? 'height:100px;width:272px;border-radius:18px' : ''}">
      <span class="shape" style="width:150px;height:150px;border-radius:50%;right:-36px;top:-46px;background:#ffffff26"></span>
      <span class="shape" style="right:22px;top:50%;translate:0 -50%;color:#ffffffe6;filter:drop-shadow(0 10px 16px #0004)">${ic(c.icon, small ? 40 : 52)}</span>
      <span class="ad-tag" style="${small ? 'right:10px;left:auto' : 'right:auto;left:12px'}">PATROCINADO</span>
      ${coins ? `<span class="pin-coin" style="left:auto;right:10px">${coin(18)}+${c.coins}</span>` : ''}
      <div class="cr-ttl"><b style="${small ? 'font-size:14.5px' : ''}">${title}</b><span class="cta">${cta} ${ic('arrowR', 13)}</span></div></div>`).join('')}</div>
    <div class="ad-dots">${items.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`;
}

screen({
  id: 'cli-descobrir', group: 'cli', title: 'Descobrir · feed de publicidade',
  note: 'Tela só de publicidade, estilo Pinterest: fotos, carrosséis e vídeos em formato de celular em pé (9:16, 4:5 e 1:1). Cada card mostra quantas moedas vale. O que já foi visto fica com ✓.',
  html: () => P(`
    <div class="body pad-top">
      <div class="flex between" style="margin:8px 0 14px"><div><h1 class="h-lg">Descobrir</h1><p class="tiny muted" style="margin:2px 0 0">Veja ofertas e ganhe moedas</p></div><button class="coin-pill" data-go="cli-carteira">${coin(22)}2.480</button></div>
      <div class="chips"><button class="chip on">Para você</button><button class="chip">${ic('play', 13)} Vídeos</button><button class="chip">Comida</button><button class="chip">Casa</button><button class="chip">Eventos</button><button class="chip">Saúde</button></div>
      <div class="card-flat flex mt12" style="background:var(--amber-soft);padding:12px 14px">${coin(30)}<div class="grow"><b style="font-size:14px">Missão do dia: 2 de 3 vídeos</b><div class="prog mt8" style="max-width:150px"><i class="on" style="background:var(--amber)"></i><i class="on" style="background:var(--amber)"></i><i></i></div></div><b style="color:#8a5300;font-size:14px">+15</b></div>
      <div class="masonry mt16">${CR.map(pin).join('')}</div>
    </div>${tabCli('descobrir')}`),
});

screen({
  id: 'cli-anuncio', group: 'cli', title: 'Anúncio em tela cheia (vídeo / carrossel)',
  note: 'Ao tocar num card, abre em tela cheia, em pé. Barra de progresso no topo, contador de moedas embaixo (“assista 15 s”). Ao completar, aparece o aviso de moedas ganhas. O botão leva à página destino.',
  html: () => { const c = CR[0]; return P(`
    <div style="position:absolute;inset:0;background:${c.bg}">${crArt(c, 150)}<div style="position:absolute;inset:0;background:linear-gradient(#0007,transparent 22%,transparent 50%,#000c)"></div></div>
    <div class="reel-prog"><i class="now"></i></div>
    <div style="position:absolute;z-index:5;top:68px;left:14px;right:14px;color:#fff" class="flex">${av(c.ini, c.h, 36)}<div class="grow"><b style="font-size:14.5px">${c.brand}</b><div class="tiny" style="opacity:.8">Patrocinado · Pinheiros</div></div><button class="ab-btn" style="background:#ffffff1f;border:0;color:#fff;box-shadow:none" data-go="cli-descobrir">${ic('x', 20)}</button></div>
    <div class="toast-coin">${coin(28)} +10 moedas ganhas!</div>
    <div class="reel-side"><button>${'<span>' + ic('heart', 22) + '</span>'}1,2 mil</button><button><span>${ic('bookmark', 21)}</span>Salvar</button><button><span>${ic('share', 21)}</span>Enviar</button></div>
    <div style="position:absolute;z-index:5;left:16px;right:16px;bottom:40px;color:#fff">
      <h2 class="h-lg" style="color:#fff;max-width:80%">${c.t}</h2>
      <p style="margin:6px 0 14px;opacity:.85;font-size:14.5px;max-width:85%">Aromas de lavanda, baunilha e café. Feitas à mão em Pinheiros, com frete grátis pela Flech hoje.</p>
      <div class="earn">${ring(1, 44, 4, '#ffb020', coin(22))}<div class="grow"><b style="font-size:14px">Você ganhou 10 moedas</b><div class="tiny" style="opacity:.75">Vídeo completo · 15 s</div></div><span class="bd bd-glass">Saldo 2.490</span></div>
      <button class="btn btn-white mt12" data-go="cli-destino">Ver na loja ${ic('arrowR', 18)}</button>
    </div>`, { dark: true }); },
});

screen({
  id: 'cli-destino', group: 'cli', title: 'Página destino do anúncio',
  note: 'Para onde o clique leva: a página da loja anunciante (dentro do app ou no site dela). Cupom exclusivo de quem veio pela Flech.',
  html: () => { const c = CR[0]; return P(`${appBar('casabrava.com.br', { close: 'cli-anuncio', sub: 'Aberto pela Flech', right: iconBtn('share') })}
    <div class="body no-tab">
      <div style="border-radius:24px;height:200px;position:relative;overflow:hidden;background:${c.bg};color:#fff">${crArt(c, 90)}<div class="cr-ttl" style="padding:16px"><b style="font-size:22px">Coleção Inverno</b><small>12 aromas novos</small></div></div>
      <div class="card mt12 flex" style="border:1.5px dashed var(--amber);background:var(--amber-soft)">${tile('ticket', 'amber')}<div class="grow"><b>FLECH10</b><div class="tiny muted">10% off + frete grátis via Flech</div></div><button class="btn btn-sm btn-dark">${ic('copy', 15)} Copiar</button></div>
      <div class="sec"><h2>Mais vendidos</h2><a>Ver todos</a></div>
      <div class="g2">${[['Lavanda', 'R$ 49,90', '#c4b5fd,#7c3aed'], ['Baunilha', 'R$ 54,90', '#fde68a,#f59e0b'], ['Café', 'R$ 52,90', '#d6b39a,#7a4a2a'], ['Alecrim', 'R$ 49,90', '#bbf7d0,#16a34a']].map(p => `<div class="rw"><div class="rw-img" style="background:linear-gradient(150deg,${p[2]})">${ic('candle', 54)}</div><div class="rw-b"><b>Vela ${p[0]}</b><span class="rw-cost">${p[1]}</span></div></div>`).join('')}</div>
    </div>
    <div class="foot"><button class="btn btn-primary">Comprar com entrega Flech</button></div>`); },
});

screen({
  id: 'cli-carteira', group: 'cli', title: 'Carteira de moedas',
  note: 'A carteira de pontos do cliente: saldo (com valor aproximado em reais), nível, missões do dia e extrato do que ganhou e trocou. As moedas expiram em 12 meses.',
  html: () => P(`
    <div class="body pad-top">
      <div class="flex between" style="margin:8px 0 14px"><h1 class="h-lg">Moedas</h1><button class="ab-btn">${ic('help', 20)}</button></div>
      <div class="coin-hero">
        <span class="float-coin" style="right:-14px;top:-10px;rotate:18deg">${coin(110)}</span>
        <span class="float-coin" style="right:84px;top:70px;rotate:-12deg;opacity:.9">${coin(40)}</span>
        <small style="font-weight:600;opacity:.8">Seu saldo</small>
        <div class="big">2.480</div>
        <small style="font-weight:600;opacity:.8">≈ R$ 24,80 em recompensas</small>
        <div class="flex between mt16" style="font-size:12.5px;font-weight:700"><span>Nível Prata</span><span>520 para Ouro</span></div>
        <div class="lvl mt8"><i style="width:72%"></i></div>
        <button class="btn btn-md btn-dark mt16" data-go="cli-recompensas">${ic('gift', 18)} Trocar moedas</button>
      </div>
      <div class="sec"><h2>Missões de hoje</h2><span class="tiny muted">renovam à meia-noite</span></div>
      <div class="card" style="padding:4px 16px">
        <div class="mission">${tile('play', 'amber')}<div class="grow"><b style="font-size:14.5px">Assista 3 vídeos</b><div class="prog mt8"><i class="on"></i><i class="on"></i><i></i></div></div><b class="flex" style="gap:4px">${coin(16)}15</b></div>
        <div class="mission">${tile('layers', 'brand')}<div class="grow"><b style="font-size:14.5px">Abra 2 carrosséis</b><div class="prog mt8"><i class="on"></i><i class="on"></i></div></div><span class="bd bd-ok">Feito</span></div>
        <div class="mission">${tile('box', 'blue')}<div class="grow"><b style="font-size:14.5px">Receba um pedido Flech</b><div class="tiny muted">Ganha ao confirmar o código</div></div><b class="flex" style="gap:4px">${coin(16)}50</b></div>
      </div>
      <div class="sec"><h2>Extrato</h2><a>Ver tudo</a></div>
      <div class="list">
        ${row(tile('play', 'amber'), 'Vídeo · Casa Brava', 'Hoje, 15:48', '<span class="row-r num" style="color:var(--ok)">+ 10</span>')}
        ${row(tile('layers', 'brand'), 'Carrossel · Livraria Vão', 'Hoje, 15:44', '<span class="row-r num" style="color:var(--ok)">+ 5</span>')}
        ${row(tile('gift', 'danger'), 'Troca · Frete grátis', 'Ontem', '<span class="row-r num">− 300</span>')}
        ${row(tile('box', 'blue'), 'Pedido entregue #FL-4821', 'Ontem', '<span class="row-r num" style="color:var(--ok)">+ 50</span>')}
      </div>
      <p class="tiny muted center mt12">${ic('clock', 13)} 180 moedas vencem em 31/01</p>
    </div>${tabCli('moedas')}`),
});

const RW = [
  ['Pix de R$ 10', 1000, 'zap', '#34d399,#0f9c63', 'Pix'], ['Frete grátis', 300, 'truck', '#a98bff,#6a3df0', 'Frete'],
  ['Ingresso Festival Verão', 4500, 'ticket', '#ff8ab3,#db2777', 'Ingresso'], ['Pix de R$ 25', 2400, 'zap', '#34d399,#0f9c63', 'Pix'],
  ['Caneca Flech', 1800, 'coffee', '#ffd27a,#f59e0b', 'Brinde'], ['Camiseta Flech', 3200, 'shirt', '#7cc0ff,#2f5cf6', 'Brinde'],
];
const rwCard = ([t, cost, icn, g, lbl]) => { const ok = cost <= 2480; return `<div class="rw ${ok ? '' : 'lock'}" data-go="${ok ? 'm-resgatar' : 'cli-recompensas'}">
  <div class="rw-img" style="background:linear-gradient(150deg,${g})"><span class="bd bd-glass lbl">${lbl}</span><span class="shape" style="width:120px;height:120px;border-radius:50%;right:-30px;top:-30px;background:#ffffff26"></span>${ic(icn, 52)}</div>
  <div class="rw-b"><b>${t}</b>${ok ? '' : `<div class="prog"><i class="on" style="flex:${2480}"></i><i style="flex:${cost - 2480}"></i></div><small class="tiny muted">faltam ${(cost - 2480).toLocaleString('pt-BR')}</small>`}<span class="rw-cost">${coin(17)}${cost.toLocaleString('pt-BR')}</span></div></div>`; };

screen({
  id: 'cli-recompensas', group: 'cli', title: 'Trocar moedas · recompensas',
  note: 'Catálogo de troca: Pix, frete grátis, ingressos, brindes e cupons. O que ainda não dá para pegar mostra quanto falta.',
  html: () => P(`${appBar('Recompensas', { back: 'cli-carteira', right: `<span class="coin-pill">${coin(20)}2.480</span>` })}
    <div class="body no-tab">
      <div class="chips"><button class="chip on">Tudo</button><button class="chip">${ic('zap', 14)} Pix</button><button class="chip">Frete grátis</button><button class="chip">Ingressos</button><button class="chip">Brindes</button><button class="chip">Cupons</button></div>
      <div class="hero mt16 pressable" data-go="m-resgatar" style="display:flex;gap:14px;align-items:center;background:radial-gradient(120% 90% at 100% 0%,#34d399,transparent 55%),#0f2b20">
        <span class="tile" style="width:56px;height:56px;border-radius:18px;background:#34d399;color:#063">${ic('zap', 28)}</span>
        <div class="grow"><small>Mais trocado da semana</small><b style="display:block;font-size:20px;letter-spacing:-.02em">Pix de R$ 20</b><span class="flex" style="gap:5px;font-weight:700;margin-top:2px">${coin(16)}2.000 moedas</span></div>${ic('chevR', 20)}</div>
      <div class="sec"><h2>Para você</h2><span class="tiny muted">recomendados</span></div>
      <div class="g2">${RW.map(rwCard).join('')}</div>
    </div>`),
});

screen({
  id: 'm-resgatar', group: 'cli', title: 'Modal · confirmar troca', modal: true,
  note: 'Confirmação clara: o que vai receber, quanto custa em moedas, saldo depois e para onde vai o Pix.',
  html: () => P(overlay('cli-recompensas', `
    <div class="sheet-h"><h2 class="h-md">Confirmar troca</h2><button class="ab-btn" data-go="cli-recompensas">${ic('x', 18)}</button></div>
    <div class="flex" style="gap:14px"><span class="tile" style="width:64px;height:64px;border-radius:20px;background:linear-gradient(150deg,#34d399,#0f9c63);color:#fff">${ic('zap', 30)}</span><div><b style="font-size:20px;letter-spacing:-.02em">Pix de R$ 20</b><div class="flex tiny muted" style="gap:5px;margin-top:4px">${coin(15)} 2.000 moedas</div></div></div>
    <div class="card mt16">
      <div class="kv"><span>Seu saldo</span><b class="flex" style="gap:5px">${coin(15)}2.480</b></div>
      <div class="kv"><span>Custo</span><b class="flex" style="gap:5px">− ${coin(15)}2.000</b></div>
      <div class="kv total"><span>Fica com</span><b class="flex" style="gap:5px">${coin(17)}480</b></div>
    </div>
    <div class="opt on mt12">${tile('key', 'ok')}<div class="row-m"><b>Chave CPF</b><small>***.551.***-20 · cai em até 1 hora</small></div><a class="link tiny">Trocar</a></div>
    <button class="btn btn-primary mt20" data-go="cli-resgate-ok">Trocar 2.000 moedas</button>`)),
});

screen({
  id: 'cli-resgate-ok', group: 'cli', title: 'Troca concluída',
  note: 'Fim do fluxo de moedas: confirmação, comprovante e atalho de volta para ganhar mais.',
  html: () => P(`
    <div class="body pad-top no-tab" style="padding-top:110px;display:flex;flex-direction:column">
      <div class="center"><div style="display:inline-block;animation:pop .6s cubic-bezier(.2,.9,.3,1.4)">${coin(120)}</div>
        <h1 class="h-lg mt20">Troca feita!</h1><p class="lead">Seu Pix de <b style="color:var(--ink)">R$ 20,00</b> está a caminho.</p></div>
      <div class="card mt24">
        <div class="kv"><span>Recompensa</span><b>Pix de R$ 20</b></div><div class="kv"><span>Moedas usadas</span><b>2.000</b></div><div class="kv"><span>Chave</span><b>CPF ***.551.***-20</b></div><div class="kv"><span>Previsão</span><b>até 16:52</b></div>
        <div class="kv"><span>Comprovante</span><b class="mono">RG-88213</b></div>
      </div>
      <div class="note ok mt12"><span>${ic('check', 18)}</span><span>Você ainda tem <b>480 moedas</b>. Mais 3 vídeos hoje garantem +15.</span></div>
      <div style="margin-top:auto;padding-bottom:10px;display:flex;flex-direction:column;gap:10px"><button class="btn btn-primary" data-go="cli-descobrir">${ic('sparkle', 18)} Ganhar mais moedas</button><button class="btn btn-ghost" data-go="cli-carteira">Ver minha carteira</button></div>
    </div>`),
});
