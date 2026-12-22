/* ============ ACESSO ============ */
screen({
  id: 'splash', group: 'acesso', title: 'Abertura',
  note: 'A flecha entra voando e crava no alvo: a marca vira movimento. Fundo em perspectiva lembra um mapa. Toque para continuar.',
  html: () => P(`<div class="splash" data-go="boas-vindas">
    <div style="position:relative;z-index:1;display:flex;flex-direction:column;align-items:center">
      <div class="splash-mark">${logoMark(132)}</div>
      <div class="splash-word">flech</div>
      <div class="splash-tag">Entregas que chegam no alvo.</div>
    </div>
    <div style="position:absolute;bottom:56px;left:0;right:0;display:flex;justify-content:center"><span class="tiny" style="color:#8f86b8">versão 3.0</span></div>
  </div>`, { dark: true }),
});

screen({
  id: 'boas-vindas', group: 'acesso', title: 'Boas-vindas',
  note: 'Primeira impressão: um mapa vivo com cartões flutuantes mostra o produto funcionando antes de qualquer cadastro.',
  html: () => P(`
    <div style="position:relative;height:500px;flex:none;overflow:hidden">
      ${mapSVG({ h: 500, dark: true, route: 'M70 400 C 120 330, 150 300, 200 270 S 290 170, 320 120', pts: [{ x: 70, y: 400, t: 'store' }, { x: 320, y: 120, t: 'dest' }], rider: [200, 270], heading: 50, seed: 3 })}
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,#121019 0%,transparent 26%,transparent 60%,#121019 100%)"></div>
      <div class="glass" style="position:absolute;left:20px;top:110px;padding:12px 14px;display:flex;gap:10px;align-items:center;animation:pop .6s .3s both">
        <span class="tile tile-ok" style="width:36px;height:36px;border-radius:12px">${ic('check', 18)}</span>
        <div><b style="font-size:14px">Pedido #FL-4821 entregue</b><div class="tiny" style="color:#bdb6d6">há 2 min · Vila Madalena</div></div></div>
      <div class="glass" style="position:absolute;right:18px;top:300px;padding:10px 12px;display:flex;gap:10px;align-items:center;animation:pop .6s .7s both">
        ${av('DS', 260, 34)}<div><b style="font-size:13.5px">Diego a 3 min</b><div class="tiny" style="color:#bdb6d6">Moto · 5 paradas</div></div></div>
    </div>
    <div style="padding:0 24px;margin-top:-24px;position:relative;flex:1;display:flex;flex-direction:column">
      <h1 class="h-xl" style="color:#fff">Sua loja entregando<br>em <span style="color:var(--amber)">minutos.</span></h1>
      <p class="lead" style="color:#a9a3c2">Crie pedidos, monte rotas e acompanhe cada pacote ao vivo, do balcão até a porta do cliente.</p>
      <div style="display:flex;gap:6px;margin:18px 0 auto"><i style="width:22px;height:6px;border-radius:9px;background:var(--amber)"></i><i style="width:6px;height:6px;border-radius:9px;background:#ffffff33"></i><i style="width:6px;height:6px;border-radius:9px;background:#ffffff33"></i></div>
      <div style="display:flex;flex-direction:column;gap:10px;padding-bottom:40px">
        <button class="btn btn-amber" data-go="cadastro-tipo">Criar conta grátis</button>
        <button class="btn btn-glass" data-go="login">Já tenho conta</button>
      </div>
    </div>`, { dark: true }),
});

screen({
  id: 'login', group: 'acesso', title: 'Entrar',
  note: 'Login por WhatsApp + senha (como hoje), com campos maiores, máscara de telefone e acesso rápido por perfil só no protótipo.',
  html: () => P(`${appBar('', { back: 'boas-vindas' })}
    <div class="body no-tab">
      <div style="margin:6px 0 26px">${logoMark(56)}</div>
      <h1 class="h-lg">Bem-vindo de volta</h1>
      <p class="lead">Entre com o WhatsApp cadastrado.</p>
      <div class="mt24">
        ${fld('WhatsApp', '(11) 98765-4321', { prefix: '+55', type: 'tel' })}
        ${fld('Senha', '••••••••••', { icon: 'lock', type: 'password', suffix: `<span style="color:var(--muted)">${ic('eye', 18)}</span>` })}
        <div class="flex between" style="margin:-2px 2px 22px"><label class="flex tiny" style="gap:8px;font-size:13.5px"><span class="check on">${ic('check', 14)}</span>Manter conectado</label><a class="link" data-go="recuperar">Esqueci a senha</a></div>
        <button class="btn btn-primary" data-go="loja-inicio">Entrar</button>
      </div>
      <div class="divider">protótipo · entrar como</div>
      <div class="g3">
        <button class="chip" style="justify-content:center" data-go="loja-inicio">${ic('store', 16)}Lojista</button>
        <button class="chip" style="justify-content:center" data-go="ent-docs">${ic('moto', 16)}Entregador</button>
        <button class="chip" style="justify-content:center" data-go="cli-pedidos">${ic('box', 16)}Cliente</button>
      </div>
      <p class="center mt24" style="font-size:14.5px">Novo por aqui? <a class="link" data-go="cadastro-tipo">Criar conta</a></p>
    </div>`),
});

screen({
  id: 'cadastro-tipo', group: 'acesso', title: 'Cadastro · tipo de conta',
  note: 'Passo 1 de 3. Cartões grandes com ícone e descrição deixam claro o que cada perfil faz.',
  html: () => P(`${appBar('Criar conta', { back: 'boas-vindas' })}
    <div class="body no-tab">
      ${steps(1, 3, '1 de 3')}
      <h1 class="h-lg">Como você vai usar a Flech?</h1>
      <p class="lead">Você pode mudar isso depois falando com o suporte.</p>
      <div class="mt20">
        <div class="role-card on"><span class="role-ic tile-amber">${ic('store', 26)}</span><div><b>Sou lojista</b><small>Cadastre pedidos, monte rotas e acompanhe as entregas da sua loja.</small></div><span class="radio on"></span></div>
        <div class="role-card"><span class="role-ic tile-ok">${ic('moto', 26)}</span><div><b>Sou entregador</b><small>Aceite rotas perto de você e receba por entrega, direto no Pix.</small></div><span class="radio"></span></div>
        <div class="role-card"><span class="role-ic tile-blue">${ic('box', 26)}</span><div><b>Sou cliente</b><small>Acompanhe suas encomendas de todas as lojas em um só lugar.</small></div><span class="radio"></span></div>
      </div>
    </div>
    <div class="foot"><button class="btn btn-primary" data-go="cadastro-dados">Continuar ${ic('arrowR', 18)}</button></div>`),
});

screen({
  id: 'cadastro-dados', group: 'acesso', title: 'Cadastro · seus dados',
  note: 'Passo 2 de 3. Medidor de força da senha e campos opcionais marcados, para ninguém travar no formulário.',
  html: () => P(`${appBar('Criar conta', { back: 'cadastro-tipo' })}
    <div class="body no-tab">
      ${steps(2, 3, '2 de 3')}
      <h1 class="h-lg">Conte sobre sua loja</h1>
      <div class="mt20">
        <div class="flex mb12" style="gap:14px"><span class="dashed" style="width:76px;height:76px;padding:0;justify-content:center;border-radius:24px">${ic('camera', 24)}</span><div><b style="font-size:15px">Logo da loja</b><div class="tiny muted">Aparece no rastreio do cliente</div></div></div>
        ${fld('Nome da loja', 'Ateliê Lume', { icon: 'store' })}
        ${fld('Seu nome', 'Carolina Mendes', { icon: 'user' })}
        ${fld('WhatsApp', '(11) 98765-4321', { prefix: '+55', type: 'tel' })}
        ${fld('E-mail <span class="muted" style="font-weight:400">(opcional)</span>', '', { ph: 'voce@loja.com.br' })}
        ${fld('Crie uma senha', '••••••••••', { icon: 'lock', type: 'password' })}
        <div class="prog" style="margin:-6px 0 6px"><i class="on"></i><i class="on"></i><i class="on"></i><i></i></div>
        <span class="tiny" style="color:var(--ok);font-weight:600">Senha forte</span>
      </div>
    </div>
    <div class="foot"><button class="btn btn-primary" data-go="cadastro-endereco">Continuar ${ic('arrowR', 18)}</button></div>`),
});

screen({
  id: 'cadastro-endereco', group: 'acesso', title: 'Cadastro · endereço de coleta',
  note: 'Passo 3 de 3. O CEP preenche a rua e mostra um mini mapa para confirmar antes de criar a conta.',
  html: () => P(`${appBar('Criar conta', { back: 'cadastro-dados' })}
    <div class="body no-tab">
      ${steps(3, 3, '3 de 3')}
      <h1 class="h-lg">Onde os entregadores coletam?</h1>
      <div class="mt20">
        ${fld('CEP', '05415-030', { icon: 'pin', suffix: `<span class="bd bd-ok">Encontrado</span>`, cls: '' })}
        <div class="card" style="padding:0;overflow:hidden">
          <div style="height:120px">${mapSVG({ h: 120, pts: [{ x: 195, y: 70, t: 'store' }], seed: 2 })}</div>
          <div style="padding:14px 16px"><b>Rua Fradique Coutinho</b><div class="tiny muted mt8" style="margin-top:3px">Pinheiros · São Paulo/SP</div></div>
        </div>
        <div class="mt16">${fld('Rua', 'Rua Fradique Coutinho')}</div>
        <div class="fld-2">${fld('Número', '1240')}${fld('Complemento', '', { ph: 'Loja 2' })}</div>
        ${fld('Bairro', 'Pinheiros')}
        ${fld('Ponto de referência <span class="muted" style="font-weight:400">(opcional)</span>', '', { ph: 'Ao lado da padaria' })}
        <label class="flex" style="font-size:14px;gap:10px;align-items:flex-start"><span class="check on">${ic('check', 14)}</span><span>Li e aceito os <a class="link">Termos de uso</a> e a <a class="link">Política de privacidade</a></span></label>
      </div>
    </div>
    <div class="foot"><button class="btn btn-primary" data-go="verificar-codigo">Criar minha conta</button></div>`),
});

screen({
  id: 'verificar-codigo', group: 'acesso', title: 'Confirmar WhatsApp',
  note: 'Código de 6 dígitos com cursor piscando e contador para reenviar.',
  html: () => P(`${appBar('', { back: 'cadastro-endereco' })}
    <div class="body no-tab" style="display:flex;flex-direction:column">
      <span class="tile tile-ok" style="width:64px;height:64px;border-radius:22px;margin-top:10px">${ic('whats', 30)}</span>
      <h1 class="h-lg mt20">Digite o código</h1>
      <p class="lead">Enviamos um código de 6 dígitos para o WhatsApp <b style="color:var(--ink)">(11) 98765-4321</b>.</p>
      <div class="otp mt24"><span>4</span><span>8</span><span>2</span><span>7</span><span class="on"></span><span></span></div>
      <p class="center muted mt20" style="font-size:14px">Reenviar em <b class="mono" style="color:var(--ink)">0:42</b></p>
      <div style="margin-top:auto;padding-bottom:10px">
        <button class="btn btn-primary" data-go="loja-inicio">Confirmar</button>
        <button class="btn mt8" style="color:var(--brand)" data-go="cadastro-dados">Trocar número</button>
      </div>
    </div>`),
});

screen({
  id: 'recuperar', group: 'acesso', title: 'Recuperar senha',
  note: 'Fluxo curto: WhatsApp, código, nova senha.',
  html: () => P(`${appBar('', { back: 'login' })}
    <div class="body no-tab" style="display:flex;flex-direction:column">
      <span class="tile tile-brand" style="width:64px;height:64px;border-radius:22px;margin-top:10px">${ic('key', 28)}</span>
      <h1 class="h-lg mt20">Esqueceu a senha?</h1>
      <p class="lead">Sem problema. Mandamos um código no seu WhatsApp para criar uma nova.</p>
      <div class="mt24">${fld('WhatsApp', '(11) 98765-4321', { prefix: '+55', type: 'tel' })}</div>
      <div class="note"><span>${ic('info', 18)}</span><span>Não tem mais acesso a esse número? Fale com o suporte pelo e-mail cadastrado.</span></div>
      <div style="margin-top:auto;padding-bottom:10px"><button class="btn btn-primary" data-go="verificar-codigo">Enviar código</button></div>
    </div>`),
});
