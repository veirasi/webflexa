/* Telas do APP REAL montadas com as mesmas peças do protótipo (design/flech-redesign/js/ui.js).
   Visual idêntico ao protótipo; campos, ids e onclick são os do app (Firebase etc.).
   Gerado em HTML estático por tools/fx-proto/build.js — telas com dados vivos usam js/fx-ui.js em runtime. */

const ab = (onclick, title = '', right = '') => `<div class="ab"><button type="button" class="ab-btn" onclick="${onclick}" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1>${title}</h1></div><div class="ab-r">${right || '<span class="ab-sp"></span>'}</div></div>`;
const afld = (label, { id = '', type = 'text', ph = '', icon = '', prefix = '', suffix = '', extra = '', lid = '', gid = '', gcls = '' } = {}) =>
  `<label class="fld ${gcls}"${gid ? ` id="${gid}"` : ''}><span class="fld-l"${lid ? ` id="${lid}"` : ''}>${label}</span><span class="inp">${icon ? ic(icon, 18) : ''}${prefix ? `<em class="pre">${prefix}</em>` : ''}<input type="${type}"${id ? ` id="${id}"` : ''} placeholder="${ph}" ${extra}>${suffix}</span></label>`;
const eye = id => `<span style="color:var(--muted);cursor:pointer" onclick="togglePass('${id}')">${ic('eye', 18)}</span>`;
const fxCheck = (id, on = false) => `<span class="check ${on ? 'on fx-on' : ''}" id="${id}" onclick="this.classList.toggle('on');this.classList.toggle('fx-on')">${ic('check', 14)}</span>`;

/* ---------- Cliente · entrar, criar conta e completar cadastro (link de rastreio / WhatsApp).
   Redesign 2026-12-13 (pedido do dono): visual do protótipo "login"; ids e funções são os de sempre
   (loginClienteRastreio, cadastrarClienteRastreio, completarCadastroClienteRastreio). ---------- */
/* ---------- Console · menu lateral e ações do topo (redesign 2026-12-14, igual ao casco adm() do protótipo).
   Mantém os ids/funções reais: .admin-nav-btn[data-tab] + switchAdminTab, #adm-global-search + filtrarAdminBuscaAtiva,
   #admin-nav-submenu-banners, #admin-topbar-nome/#admin-avatar/#admin-user-email (atualizarTopoAdmin), logoutReal,
   #admin-theme-btn (toggleAdminTheme), #admin-notif-* (notificações de saque). ---------- */
const admNav = (tab, icone, rotulo, badgeId = '') => `<button type="button" class="admin-nav-btn${tab === 'overview' ? ' active' : ''}" data-tab="${tab}" onclick="switchAdminTab('${tab}')">${ic(icone, 18)}<span class="admin-nav-copy">${rotulo}</span>${badgeId ? `<em id="${badgeId}" hidden></em>` : ''}</button>`;
screen({
  id: 'app-admin-side', group: 'app', title: 'Console · menu lateral',
  html: () => `<div class="adm-brand">${logoMark(30)}<b>flech</b><span>console</span></div>
    <label class="adm-search">${ic('search', 16)}<input type="search" id="adm-global-search" placeholder="Buscar" autocomplete="off" oninput="filtrarAdminBuscaAtiva(this.value)"><kbd>Ctrl K</kbd></label>
    <nav class="adm-nav">
      ${admNav('overview', 'grid', 'Visão geral')}
      ${admNav('users', 'users', 'Usuários')}
      ${admNav('routes', 'route', 'Rotas ao vivo')}
      ${admNav('packages', 'box', 'Pedidos')}
      ${admNav('ganhos', 'dollar', 'Financeiro')}
      ${admNav('documentos', 'shield', 'Documentos', 'fx-adm-badge-docs')}
      ${admNav('banners', 'megaphone', 'Publicidade')}
      <div class="admin-nav-submenu" id="admin-nav-submenu-banners">
        <button type="button" class="admin-nav-subitem" data-sub-tab="banners" onclick="switchAdminTab('banners')">Anúncios</button>
        <button type="button" class="admin-nav-subitem" data-sub-tab="metricas" onclick="switchAdminTab('metricas')">Métricas</button>
        <button type="button" class="admin-nav-subitem" data-sub-tab="moedas" onclick="switchAdminTab('moedas')">Moedas e brindes</button>
      </div>
      ${admNav('chamados', 'inbox', 'Chamados', 'fx-adm-badge-chamados')}
      <div class="adm-nav-fim">${admNav('settings', 'sliders', 'Configurações')}
        <div class="admin-nav-submenu" id="admin-nav-submenu-settings">
          <button type="button" class="admin-nav-subitem" data-sub-tab="settings" onclick="switchAdminTab('settings')">Taxas e regras</button>
          <button type="button" class="admin-nav-subitem" data-sub-tab="reports" onclick="switchAdminTab('reports')">Relatórios</button>
          <button type="button" class="admin-nav-subitem" data-sub-tab="database" onclick="switchAdminTab('database')">Banco de dados</button>
        </div></div>
    </nav>
    <div class="adm-me"><span class="adm-me-av" id="admin-avatar">M</span><div><b id="admin-topbar-nome">Master</b><small id="admin-user-email">Administrador</small></div><button type="button" onclick="logoutReal()" title="Sair" aria-label="Sair">${ic('logout', 16)}</button></div>`,
});
screen({
  id: 'app-admin-top', group: 'app', title: 'Console · ações do topo',
  html: () => `<button type="button" class="ab-btn admin-mobile-menu-btn" onclick="toggleAdminSidebarMobile()" aria-label="Abrir menu">${ic('menu', 18)}</button>
    <div class="adm-top-acts" id="fx-adm-top-acts">
      <button type="button" class="ab-btn" onclick="fxAdmAtualizar()" aria-label="Atualizar dados" title="Atualizar dados">${ic('refresh', 18)}</button>
      <button type="button" class="ab-btn" id="admin-theme-btn" onclick="toggleAdminTheme()" aria-label="Alternar tema" title="Alternar tema">${ic('moon', 18)}</button>
      <div class="admin-notif-wrap">
        <button type="button" class="ab-btn adm-sino" onclick="toggleAdminNotifPanel()" aria-label="Notificações">${ic('bell', 18)}<span class="admin-badge-count" id="admin-notif-count" style="display:none;">0</span></button>
        <div class="admin-notif-panel" id="admin-notif-panel"><strong>Notificações</strong><div id="admin-notif-list"><div class="pagamento-extrato-empty">Nada pendente.</div></div></div>
      </div>
    </div>`,
});

/* ---------- Console · login do administrador (redesign 2026-12-13, protótipo adm-login).
   Mesmos ids/funções de antes: #admin-email, #admin-pass, loginAdmin(). ---------- */
screen({
  id: 'app-admin-login', group: 'app', title: 'Console · login admin',
  html: () => `<div class="fx-adm-login">
    <div class="fx-adm-login-arte">
      <div class="fx-adm-login-mapa">${mapSVG({ w: 760, h: 860, dark: true, many: Array.from({ length: 40 }, (_, i) => [(i * 97) % 740 + 10, (i * 131) % 840 + 10, ['r', 'a', 'g'][i % 3]]), seed: 14 })}</div>
      <div class="fx-adm-login-veu"></div>
      <div class="fx-adm-login-marca">${logoMark(40)}<b>Flech</b><span>console</span></div>
      <div class="fx-adm-login-frase">
        <h1>Toda a operação<br>em <span>tempo real.</span></h1>
        <p>Lojas, entregadores, rotas e pagamentos num só lugar.</p>
      </div>
    </div>
    <div class="fx-adm-login-form">
      <form onsubmit="event.preventDefault(); loginAdmin();" style="width:100%;max-width:380px">
        <h2 class="h-lg">Console Flech</h2>
        <p class="lead">Acesso restrito à equipe.</p>
        <div class="mt24">
          ${afld('E-mail', { id: 'admin-email', type: 'email', icon: 'user', ph: 'voce@flech.app', extra: 'autocomplete="username"' })}
          ${afld('Senha', { id: 'admin-pass', type: 'password', icon: 'lock', ph: 'Sua senha', suffix: eye('admin-pass'), extra: 'autocomplete="current-password"' })}
          <label class="fld-l" for="admin-codigo">Código do autenticador</label>
          <div class="otp fx-otp-um mt8">${'<span></span>'.repeat(6)}<input id="admin-codigo" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" oninput="fxOtpPintar(this)" onfocus="fxOtpPintar(this)" onblur="fxOtpPintar(this)"></div>
          <p class="tiny muted" style="margin:8px 0 0">Ainda não ativou? Deixe em branco.</p>
        </div>
        <p class="tiny fx-seg-aviso" id="admin-login-status" role="alert"></p>
        <button type="submit" id="admin-login-btn" class="btn btn-primary">Entrar no console</button>
        <button type="button" class="btn btn-ghost mt8" onclick="window.location.href='/'">${ic('chevL', 18)} Voltar ao app</button>
        <p class="tiny muted mt16" style="display:flex;align-items:center;justify-content:center;gap:6px">${ic('shield', 13)} Acesso registrado com IP e horário</p>
      </form>
    </div>
  </div>`,
});

screen({
  id: 'app-cliente-auth', group: 'app', title: 'App · cliente entrar/cadastro',
  html: () => `<div class="scr">
    <div class="ab"><button type="button" class="ab-btn" onclick="fxCliAuthVoltar()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"></div><div class="ab-r"><span class="ab-sp"></span></div></div>
    <div class="body no-tab">
      <form id="form-cliente-entrar" onsubmit="return false">
        <div style="margin:6px 0 24px">${logoMark(56)}</div>
        <h1 class="h-lg">Acompanhe suas entregas</h1>
        <p class="lead">Entre com o WhatsApp que a loja usou no seu pedido.</p>
        <div class="mt24">
          ${afld('WhatsApp', { id: 'cliente-auth-login-whatsapp', type: 'tel', prefix: '+55', ph: '(85) 9 8765-4321', extra: 'inputmode="tel" autocomplete="tel"' })}
          ${afld('Senha', { id: 'cliente-auth-login-senha', type: 'password', icon: 'lock', ph: 'Sua senha', suffix: eye('cliente-auth-login-senha'), extra: 'autocomplete="current-password"' })}
          <button type="button" class="btn btn-primary mt8" onclick="loginClienteRastreio()">Entrar</button>
        </div>
        <div class="card-flat mt24 flex" style="gap:12px;align-items:center;padding:14px">${tile('box', 'blue')}<div class="grow"><b style="display:block;font-size:14.5px">Todas as lojas num lugar só</b><small class="tiny muted">Seus pedidos de qualquer loja Flech, com rastreio ao vivo.</small></div></div>
        <p class="center mt24" style="font-size:14.5px">Ainda não tem conta? <a class="link" onclick="alternarClienteAuthTab('cadastrar')">Criar conta</a></p>
      </form>

      <form id="form-cliente-cadastrar" class="hidden" onsubmit="return false">
        <span class="role-ic tile-blue" style="width:56px;height:56px;border-radius:18px;display:grid;place-items:center;margin:6px 0 20px">${ic('user', 26)}</span>
        <h1 class="h-lg">Criar sua conta</h1>
        <p class="lead">Leva menos de um minuto. Depois é só acompanhar suas encomendas.</p>
        <div class="mt24">
          ${afld('Nome completo', { id: 'cliente-auth-nome', icon: 'user', ph: 'Como você se chama', extra: 'autocomplete="name"' })}
          ${afld('WhatsApp', { id: 'cliente-auth-whatsapp', type: 'tel', prefix: '+55', ph: '(85) 9 8765-4321', extra: 'inputmode="tel" autocomplete="tel"' })}
          ${afld('E-mail', { id: 'cliente-auth-email', type: 'email', icon: 'inbox', ph: 'voce@email.com', extra: 'autocomplete="email"' })}
          ${afld('Senha', { id: 'cliente-auth-senha', type: 'password', icon: 'lock', ph: 'Letras e números, mín. 6', suffix: eye('cliente-auth-senha'), extra: 'autocomplete="new-password"' })}
          <button type="button" class="btn btn-primary mt8" onclick="cadastrarClienteRastreio()">Criar minha conta</button>
        </div>
        <p class="center mt24" style="font-size:14.5px">Já tem conta? <a class="link" onclick="alternarClienteAuthTab('entrar')">Entrar</a></p>
      </form>

      <!-- Depois do login quando a conta foi criada por CONVITE do lojista (link do WhatsApp, senha
           temporária) — o cliente confirma os dados e cria a senha dele (completarCadastroClienteRastreio). -->
      <form id="form-cliente-completar" class="hidden" onsubmit="return false">
        <span class="bd bd-brand">${ic('sparkle', 13)} Falta pouco</span>
        <h1 class="h-lg mt12">Complete seu cadastro</h1>
        <p class="lead">A loja já adiantou seus dados. Confira, ajuste se precisar e crie sua senha.</p>

        <div class="sec"><h2>Seus dados</h2></div>
        ${afld('Nome completo', { id: 'cliente-auth-completar-nome', icon: 'user', ph: 'Como você se chama', extra: 'autocomplete="name"' })}

        <div class="sec"><h2>Endereço de entrega</h2><span class="tiny muted">Veio do seu pedido</span></div>
        ${afld('CEP', { id: 'cliente-auth-completar-cep', icon: 'pin', ph: '00000-000', extra: 'inputmode="numeric" maxlength="9" autocomplete="postal-code"' })}
        ${afld('Rua', { id: 'cliente-auth-completar-rua', ph: 'Ex.: Av. Paulista', extra: 'autocomplete="address-line1"' })}
        <div class="g2" style="gap:10px">${afld('Número', { id: 'cliente-auth-completar-num', ph: '123 ou S/N' })}${afld('Complemento', { id: 'cliente-auth-completar-comp', ph: 'Apto, bloco…' })}</div>
        ${afld('Bairro', { id: 'cliente-auth-completar-bairro', ph: 'Bairro' })}
        <div style="display:grid;grid-template-columns:1fr 84px;gap:10px">${afld('Cidade', { id: 'cliente-auth-completar-cidade', ph: 'Cidade', extra: 'autocomplete="address-level2"' })}${afld('UF', { id: 'cliente-auth-completar-estado', ph: 'CE', extra: 'maxlength="2" autocomplete="address-level1"' })}</div>

        <div class="sec"><h2>Acesso</h2></div>
        ${afld('Nova senha', { id: 'cliente-auth-completar-senha', type: 'password', icon: 'lock', ph: 'Letras e números, mín. 6', suffix: eye('cliente-auth-completar-senha'), extra: 'autocomplete="new-password"' })}
        ${afld('E-mail (opcional)', { id: 'cliente-auth-completar-email', type: 'email', icon: 'inbox', ph: 'voce@email.com', extra: 'autocomplete="email"' })}
        <div class="note mt8" style="background:var(--surface-2)"><span>${ic('shield', 18)}</span><span>Sua senha é só sua. Com ela você entra de qualquer celular e vê todos os seus pedidos.</span></div>
        <button type="button" class="btn btn-primary mt16" onclick="completarCadastroClienteRastreio()">Confirmar e ativar conta</button>
      </form>
    </div>
  </div>`,
});

screen({
  id: 'app-login', group: 'app', title: 'App · login',
  html: () => P(`${ab("mostrarPassoAuth('boas-vindas')")}
    <div class="body no-tab">
      <div style="margin:6px 0 26px">${logoMark(56)}</div>
      <h1 class="h-lg">Bem-vindo de volta</h1>
      <p class="lead">Entre com seu WhatsApp ou e-mail.</p>
      <div class="mt24">
        ${afld('Usuário', { id: 'whatsapp-login', type: 'text', icon: 'user', ph: 'WhatsApp ou e-mail', extra: 'autocomplete="username" autocapitalize="off" spellcheck="false"' })}
        ${afld('Senha', { id: 'pass-login', type: 'password', icon: 'lock', ph: 'Sua senha', suffix: eye('pass-login'), extra: 'autocomplete="current-password"' })}
        <div class="flex between" style="margin:-2px 2px 22px"><label class="flex tiny" style="gap:8px;font-size:13.5px;cursor:pointer">${fxCheck('login-manter-conectado', true)}Manter conectado</label><a class="link" onclick="navegar('view-recuperar')">Esqueci a senha</a></div>
        <button type="button" class="btn btn-primary" onclick="loginReal()">Entrar</button>
        <div class="fx-ou"><span>ou</span></div>
        <button type="button" class="btn fx-btn-google" onclick="fxEntrarComGoogle()"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg> Continuar com Google</button>
      </div>
      <p class="center mt24" style="font-size:14.5px">Novo por aqui? <a class="link" onclick="alternarAuth('cadastrar')">Criar conta</a></p>
    </div>`),
});

screen({
  id: 'app-cadastro-tipo', group: 'app', title: 'App · cadastro 1 tipo',
  html: () => P(`${ab("mostrarPassoAuth('boas-vindas')", 'Criar conta')}
    <div class="body no-tab">
      ${steps(1, 3, '1 de 3')}
      <h1 class="h-lg">Como você vai usar a Flech?</h1>
      <p class="lead">Você pode mudar isso depois falando com o suporte.</p>
      <div class="mt20">
        <div class="role-card active" id="tipo-cad-loja" data-fx-tipo-card="loja" onclick="fxSelecionarTipo('loja')"><span class="role-ic tile-amber">${ic('store', 26)}</span><div><b>Sou lojista</b><small>Cadastre pedidos, monte rotas e acompanhe as entregas da sua loja.</small></div><span class="radio"></span></div>
        <div class="role-card" id="tipo-cad-entrega" data-fx-tipo-card="entrega" onclick="fxSelecionarTipo('entrega')"><span class="role-ic tile-ok">${ic('moto', 26)}</span><div><b>Sou entregador</b><small>Aceite rotas perto de você e receba por entrega, direto no Pix.</small></div><span class="radio"></span></div>
        <div class="role-card" id="tipo-cad-cliente" data-fx-tipo-card="cliente" onclick="fxSelecionarTipo('cliente')"><span class="role-ic tile-blue">${ic('box', 26)}</span><div><b>Sou cliente</b><small>Acompanhe suas encomendas de todas as lojas em um só lugar.</small></div><span class="radio"></span></div>
      </div>
    </div>
    <div class="foot"><button type="button" class="btn btn-primary" onclick="mostrarPassoAuth('cadastro-dados')">Continuar ${ic('arrowR', 18)}</button></div>`),
});

screen({
  id: 'app-cadastro-dados', group: 'app', title: 'App · cadastro 2 dados',
  html: () => P(`${ab("mostrarPassoAuth('cadastro-tipo')", 'Criar conta')}
    <div class="body no-tab">
      ${steps(2, 3, '2 de 3')}
      <h1 class="h-lg" id="fx-cad-titulo-dados">Conte sobre sua loja</h1>
      <div class="mt20">
        <label class="flex mb12" style="gap:14px;cursor:pointer" data-fx-so="loja"><span class="dashed" id="fx-logo-box" style="width:76px;height:76px;padding:0;justify-content:center;border-radius:24px">${ic('camera', 24)}</span><input type="file" accept="image/*" style="display:none" onchange="fxPreviewLogo(this)"><div><b style="font-size:15px">Logo da loja</b><div class="tiny muted">Aparece no rastreio do cliente</div></div></label>
        <label class="fld"><span class="fld-l" id="label-nome">Nome da loja</span><span class="inp"><span data-fx-so="loja" style="display:flex">${ic('store', 18)}</span><span data-fx-so="entrega cliente" class="hidden" style="display:flex">${ic('user', 18)}</span><input type="text" id="input-nome" placeholder="Ateliê Lume" autocomplete="organization"></span></label>
        <div data-fx-so="loja">${afld('Seu nome', { id: 'fx-cad-responsavel', icon: 'user', ph: 'Carolina Mendes', extra: 'autocomplete="name"' })}</div>
        ${afld('Número da CNH', { id: 'input-cnh', gid: 'group-cnh', gcls: 'hidden', icon: 'file', ph: 'Somente números', extra: 'inputmode="numeric" maxlength="11"' })}
        ${afld('WhatsApp', { id: 'input-whatsapp-cad', type: 'tel', prefix: '+55', ph: '(11) 98765-4321', extra: 'inputmode="tel" autocomplete="tel"' })}
        ${afld('E-mail', { id: 'fx-cad-email', type: 'email', ph: 'voce@loja.com.br', extra: 'autocomplete="email"' })}
        <div id="fx-cad-senha-bloco">${afld('Crie uma senha', { id: 'pass-cad', type: 'password', icon: 'lock', ph: 'Letras e números, mín. 6', suffix: eye('pass-cad'), extra: 'autocomplete="new-password" oninput="fxForcaSenha(this.value)"' })}
        <input type="hidden" id="pass-conf">
        <div class="prog" id="fx-forca-senha" style="margin:-6px 0 6px"><i></i><i></i><i></i><i></i></div>
        <span class="tiny" id="fx-forca-senha-txt" style="font-weight:600"></span></div>
        <div class="note hidden" id="fx-cad-google-aviso"><span><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg></span><span>Conta Google conectada: <b id="fx-cad-google-email"></b>. Você vai entrar sempre pelo botão do Google, sem senha.</span></div>
      </div>
    </div>
    <div class="foot"><button type="button" class="btn btn-primary" id="fx-cad-continuar" onclick="fxAvancarCadastro()">Continuar ${ic('arrowR', 18)}</button></div>`),
});

screen({
  id: 'app-cadastro-endereco', group: 'app', title: 'App · cadastro 3 endereço',
  html: () => P(`${ab("mostrarPassoAuth('cadastro-dados')", 'Criar conta')}
    <div class="body no-tab">
      ${steps(3, 3, '3 de 3')}
      <h1 class="h-lg" id="fx-cad-titulo-endereco">Onde os entregadores coletam?</h1>
      <div class="mt20">
        ${afld('CEP', { id: 'fx-cad-cep', icon: 'pin', ph: '00000-000', suffix: '<span id="fx-cep-badge" class="bd bd-ok hidden">Encontrado</span>', extra: 'inputmode="numeric" maxlength="9" autocomplete="postal-code" oninput="fxMascaraCep(this); fxBuscarCep(this.value)"' })}
        <div class="card hidden" id="fx-cep-card" style="padding:0;overflow:hidden">
          <div id="fx-cep-mapa" style="height:140px;position:relative">${mapSVG({ h: 140, pts: [{ x: 195, y: 70, t: 'store' }], seed: 2 })}</div>
          <div style="padding:14px 16px"><b id="fx-cep-rua">Endereço</b><div class="tiny muted" id="fx-cep-local" style="margin-top:3px"></div></div>
        </div>
        <div class="note amber hidden mt12" id="fx-cep-geral"><span>${ic('info', 18)}</span><span id="fx-cep-geral-txt">Esse é um CEP geral da cidade. Digite a rua e o bairro abaixo.</span></div>
        <div class="mt16">${afld('Rua', { id: 'fx-cad-rua', ph: 'Rua Fradique Coutinho', extra: 'autocomplete="address-line1"' })}</div>
        <div class="fld-2">${afld('Número', { id: 'fx-cad-num', ph: '1240', extra: 'inputmode="numeric"' })}${afld('Complemento', { id: 'fx-cad-comp', ph: 'Loja 2' })}</div>
        ${afld('Bairro', { id: 'fx-cad-bairro', ph: 'Pinheiros' })}
        <div class="fld-2">${afld('Cidade', { id: 'fx-cad-cidade', ph: 'Cidade' })}${afld('UF', { id: 'fx-cad-uf', ph: 'UF', extra: 'maxlength="2"' })}</div>
        ${afld('Ponto de referência <span class="muted" style="font-weight:400">(opcional)</span>', { id: 'fx-cad-ref', ph: 'Ao lado da padaria' })}
        <label class="flex" style="font-size:14px;gap:10px;align-items:flex-start">${fxCheck('cadastro-aceite-termos')}<span>Li e aceito os <a class="link" onclick="event.preventDefault();event.stopPropagation();fxEmBreve('Termos de uso')">Termos de uso</a> e a <a class="link" onclick="event.preventDefault();event.stopPropagation();abrirPrivacidadeLgpd()">Política de privacidade</a></span></label>
      </div>
    </div>
    <div class="foot"><button type="button" class="btn btn-primary" id="fx-cad-criar" onclick="fxFinalizarCadastro()">Criar minha conta</button></div>`),
});

screen({
  // FUTURO — fora do fluxo desde 22/12: código pelo WhatsApp precisa de serviço pago. Nada abre esta tela.
  id: 'app-verificar-codigo', group: 'app', title: 'App · confirmar WhatsApp',
  html: () => P(`${ab("mostrarPassoAuth('cadastro-endereco')")}
    <div class="body no-tab" style="display:flex;flex-direction:column">
      <span class="tile tile-ok" style="width:64px;height:64px;border-radius:22px;margin-top:10px">${ic('whats', 30)}</span>
      <h1 class="h-lg mt20">Digite o código</h1>
      <p class="lead">Enviamos um código de 6 dígitos para o WhatsApp <b style="color:var(--ink)" id="fx-otp-telefone">(11) 98765-4321</b>.</p>
      <div class="otp mt24">${Array.from({ length: 6 }, () => '<input type="text" inputmode="numeric" maxlength="1" oninput="fxOtpDigitar(this)">').join('')}</div>
      <p class="center muted mt20" style="font-size:14px">Reenviar em <b class="mono" style="color:var(--ink)">0:42</b></p>
      <div style="margin-top:auto;padding-bottom:10px">
        <button type="button" class="btn btn-primary" onclick="mostrarPassoAuth('login')">Confirmar</button>
        <button type="button" class="btn mt8" style="color:var(--brand)" onclick="mostrarPassoAuth('cadastro-dados')">Trocar número</button>
      </div>
    </div>`),
});

screen({
  id: 'app-recuperar', group: 'app', title: 'App · recuperar senha',
  html: () => P(`${ab("navegar('view-auth')")}
    <div class="body no-tab" style="display:flex;flex-direction:column">
      <span class="tile tile-brand" style="width:64px;height:64px;border-radius:22px;margin-top:10px">${ic('key', 28)}</span>
      <h1 class="h-lg mt20">Esqueceu a senha?</h1>
      <p class="lead">Sem problema. Mandamos um link no seu e-mail cadastrado para você criar uma nova.</p>
      <div class="mt24">${afld('E-mail', { id: 'input-email-recuperar', type: 'email', icon: 'user', ph: 'voce@exemplo.com', extra: 'autocomplete="email"' })}</div>
      <div class="note"><span>${ic('info', 18)}</span><span>Não lembra o e-mail? Fale com o suporte pelo WhatsApp da Flech.</span></div>
      <div style="margin-top:auto;padding-bottom:10px"><button type="button" class="btn btn-primary" onclick="recuperarSenhaReal()">Enviar link</button></div>
    </div>`),
});

/* ---------- Pedidos do lojista (topo fixo; a lista é montada em runtime por renderEnviosHome) ---------- */
const chipFiltro = (chave, rotulo, on = false) => `<button type="button" class="chip ${on ? 'active' : ''}" data-envio-filter="${chave}" onclick="selecionarFiltroEnvios('${chave}', this)">${rotulo} <em></em></button>`;
screen({
  id: 'app-pedidos-topo', group: 'app', title: 'App · pedidos topo',
  html: () => `<div class="ab"><span class="ab-sp"></span><div class="ab-t"><h1>Pedidos</h1></div><div class="ab-r"><button type="button" class="ab-btn" id="fx-btn-filtro-pedidos" onclick="fxAbrirFiltroPedidos()" aria-label="Filtrar">${ic('filter', 20)}</button></div></div>
        <label class="search">${ic('search', 18)}<input type="text" id="fx-busca-pedidos" placeholder="Buscar nome, código ou bairro" autocomplete="off" oninput="fxFiltrarPedidos(this.value)" style="flex:1;min-width:0;border:0;outline:0;background:none;font:inherit;font-size:15px;color:var(--ink)"></label>
        <div class="chips mt12" id="envio-filter-row">${chipFiltro('TODOS', 'Todos', true)}${chipFiltro('PACOTE_NOVO', 'Novos')}${chipFiltro('PAGAMENTO_PENDENTE', 'Pagamento')}${chipFiltro('EM_ROTA', 'Em rota')}${chipFiltro('CONCLUIDO', 'Entregues')}${chipFiltro('CANCELADO', 'Cancelados')}</div>`,
});


/* ---------- Novo pedido do lojista (modal de 4 etapas reais, visual do protótipo "loja-novo-pedido") ---------- */
const optRow = (id, icon, tone, label, sub, onclick, on = false, labelCls = 'radio-row-label') =>
  `<div class="opt radio-row ${on ? 'active' : ''}" id="${id}" onclick="${onclick}">${tile(icon, tone)}<div class="row-m"><b class="${labelCls}">${label}</b><small>${sub}</small></div><span class="radio"></span></div>`;
const sizeBtn = (id, k, label, sub, w, h2, on = false) =>
  `<button type="button" class="mini-radio-row ${on ? 'active' : ''}" id="${id}" onclick="selecionarTamanho('${k}')"><i class="sq" style="width:${w}px;height:${h2}px"></i><b class="mini-radio-label">${label}</b><small>${sub}</small></button>`;
const veic = (id, nome, desc, preco, icon, on = false) =>
  `<div class="opt veiculo-item ${on ? 'active' : ''}" id="${id}" onclick="selecionarVeiculo('${nome}', '${preco}')">${tile(icon, 'brand')}<div class="row-m"><b>${nome}</b><small>${desc}</small></div><b class="veiculo-preco num" style="font-size:15px">${preco}</b></div>`;

screen({
  id: 'app-envio-modal', group: 'app', title: 'App · novo pedido (modal)',
  html: () => `
  <div id="envio-detalhes-vazio" class="hidden">Selecione um cliente pra começar um novo pedido.</div>
  <div id="envio-detalhes-conteudo" class="scr hidden">
    <div class="ab"><button type="button" class="ab-btn" onclick="handleEnvioBack()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1 id="envio-sheet-title">Detalhes do pedido</h1></div><div class="ab-r"><button type="button" class="ab-btn" onclick="fecharModalEnvioDetalhes()" aria-label="Fechar">${ic('x', 20)}</button></div></div>
    <div class="steps" style="padding:0 20px;margin:0 0 6px"><div class="steps-bar" id="envio-progress-dots"><i class="dot active" data-step="1"></i><i class="dot" data-step="2"></i><i class="dot" data-step="3"></i><i class="dot" data-step="4"></i></div></div>
    <div class="body no-tab envio-sheet-content">
      <div id="modal-envio-step-1">
        <div class="sec" style="margin-top:6px"><h2>Cliente</h2><a onclick="fecharModalEnvioDetalhes();abrirModalNovoCliente()">+ Novo cliente</a></div>
        <div class="opt active" style="cursor:pointer" onclick="fecharModalEnvioDetalhes();abrirSeletorCliente()" title="Trocar cliente"><span id="fx-card-av">${tile('user', 'brand')}</span><div class="row-m"><b id="card-nome">---</b><small><span id="card-whatsapp">---</span> · <span id="card-endereco">---</span></small></div><span style="color:var(--muted)">${ic('chevD', 18)}</span></div>
        <span id="destino-personalizado-badge" class="bd bd-amber hidden mt8">Endereço alterado pra este envio</span>
        <a class="link" style="display:inline-block;margin:10px 2px 0" onclick="abrirEdicaoDestinoEnvio()">Entregar em outro endereço</a>
        <div id="edicao-destino-envio" class="card hidden mt12">
          <p class="tiny muted" style="margin:0 0 12px">O endereço do cadastro do cliente não muda — vale só pra este envio.</p>
          <div class="fld-2">${afld('Rua', { id: 'dest-edit-rua', ph: 'Rua' })}${afld('Número', { id: 'dest-edit-num', ph: 'Nº' })}</div>
          ${afld('Bairro', { id: 'dest-edit-bairro', ph: 'Bairro' })}
          ${afld('Complemento <span class="muted" style="font-weight:400">(opcional)</span>', { id: 'dest-edit-comp', ph: 'Apto, bloco, referência' })}
          <div class="fld-2">${afld('Cidade', { id: 'dest-edit-cidade', ph: 'Cidade' })}${afld('UF', { id: 'dest-edit-uf', ph: 'UF', extra: 'maxlength="2"' })}</div>
          ${afld('CEP', { id: 'dest-edit-cep', ph: '00000-000', extra: 'inputmode="numeric" maxlength="9"' })}
          <div class="btns"><button type="button" class="btn btn-md btn-ghost" onclick="cancelarEdicaoDestinoEnvio()">Cancelar</button><button type="button" class="btn btn-md btn-primary" id="dest-edit-salvar-btn" onclick="salvarEdicaoDestinoEnvio()">Salvar</button></div>
        </div>
        <div class="sec"><h2>Pacote</h2></div>
        <div class="pkg-size" id="grupo-tamanho-volume">
          ${sizeBtn('sz-pp', 'pp', 'PP/P', 'até 2 kg', 14, 14, true)}${sizeBtn('sz-m', 'm', 'M', 'até 5 kg', 20, 18)}${sizeBtn('sz-g', 'g', 'G', 'até 10 kg', 26, 22)}${sizeBtn('sz-gg', 'gg', 'GG', 'acima de 10 kg', 32, 26)}
        </div>
        <div class="mt16">${afld('O que vai no pacote', { id: 'input-desc', icon: 'box', ph: 'Ex: 2 camisas e 1 calça' })}</div>
        <div class="flex between card" style="padding:12px 16px"><span style="font-weight:600">Quantidade de volumes</span><div class="stepper" data-fx-stepper><button type="button" onclick="fxStepper(this,-1)">${ic('minus', 16)}</button><b>1</b><button type="button" onclick="fxStepper(this,1)">${ic('plus', 16)}</button></div></div>
        <div class="sec"><h2>Embalagem</h2></div>
        <div class="chips" id="grupo-tipo-embalagem" style="margin:0;padding:2px 0;flex-wrap:wrap">
          <button type="button" class="chip radio-pill" id="emb-envelope" onclick="selecionarEmbalagem('envelope', this)">Envelope</button><button type="button" class="chip radio-pill" id="emb-rolo" onclick="selecionarEmbalagem('rolo', this)">Rolo</button><button type="button" class="chip radio-pill" id="emb-sacola" onclick="selecionarEmbalagem('sacola', this)">Sacola</button><button type="button" class="chip radio-pill" id="emb-pacote" onclick="selecionarEmbalagem('pacote', this)">Pacote</button><button type="button" class="chip radio-pill active" id="emb-caixa" onclick="selecionarEmbalagem('caixa', this)">Caixa</button>
        </div>
        <div class="sec"><h2>Cobrança</h2></div>
        <label class="fld"><span class="fld-l">Valor do produto</span><span class="inp"><em class="pre">R$</em><input type="number" id="input-valor" placeholder="150,00" inputmode="decimal" step="0.01"></span></label>
        <div class="card" style="padding:4px 16px" id="grupo-cobranca-entrega">
          <div class="row"><div class="row-m"><b>Cobrar na entrega</b><small>Entregador recebe do cliente e repassa pra você</small></div><span class="tg fx-tg-cobranca" onclick="definirCobrancaEntregaAtiva(!document.getElementById('cobranca-entrega-sim').classList.contains('active'))"><i></i></span><i id="cobranca-entrega-nao" class="active" hidden></i><i id="cobranca-entrega-sim" hidden></i></div>
          <div id="grupo-cobranca-entrega-formas" style="display:none;gap:8px;padding:0 0 14px"><button type="button" class="chip checkbox-pill active" id="cobranca-forma-dinheiro" onclick="alternarFormaCobrancaEntrega('dinheiro', this)">${ic('check', 14)} Dinheiro</button><button type="button" class="chip checkbox-pill active" id="cobranca-forma-pix" onclick="alternarFormaCobrancaEntrega('pix', this)">${ic('check', 14)} Pix</button></div>
          <!-- OCULTO a pedido do dono (2026-12-26): "Quem paga o frete" não será usado. Não grava nem calcula nada. -->
          <div data-oculto="quem-paga-frete" style="display:none" aria-hidden="true" inert>
          <div class="row"><div class="row-m"><b>Quem paga o frete</b></div></div>
          <div style="padding-bottom:14px">${seg(['Loja', 'Cliente', 'Dividir'], 0)}</div>
          </div>
        </div>
        <!-- Tipo (para onde vai) e prazo (quanto tempo) com formatos diferentes para não confundir. -->
        <div class="sec"><h2>Tipo de envio</h2></div>
        <div class="seg fx-seg-fluxo">
          <button type="button" id="fluxo-entrega" class="active" onclick="selecionarTipoFluxoEnvio('entrega')">${ic('box', 17)}<span><b>Entrega</b><small>Loja → Cliente</small></span></button>
          <button type="button" id="fluxo-coleta" onclick="selecionarTipoFluxoEnvio('coleta_reversa')">${ic('refresh', 17)}<span><b>Coleta</b><small>Cliente → Loja</small></span></button>
        </div>
        <p class="tiny muted" id="hint-tipo-fluxo" style="display:none;margin:8px 2px 0">Troca ou devolução: o entregador busca o pacote com o cliente e traz de volta pra loja.</p>
        <div class="sec"><h2>Prazo de entrega</h2></div>
        <div id="grupo-tipo-servico" class="g2">
          <div class="fx-prazo active" id="srv-std" onclick="selecionarServico('Standard')"><span class="fx-prazo-ck">${ic('check', 13)}</span><span class="fx-prazo-ic" style="background:var(--blue-soft,#e6efff);color:var(--blue,#2f6bff)">${ic('truck', 18)}</span><b class="fx-prazo-t">até 24 h</b><span class="fx-prazo-n">Start</span></div>
          <div class="fx-prazo" id="srv-flash" onclick="selecionarServico('Flash')"><span class="fx-prazo-ck">${ic('check', 13)}</span><span class="fx-prazo-ic" style="background:var(--amber-soft,#fff3dc);color:var(--amber,#d98a00)">${ic('zap', 18)}</span><b class="fx-prazo-t">até 2 h</b><span class="fx-prazo-n">Flash</span></div>
        </div>
        <div class="mt16"><span class="fld-l" style="display:block;margin-bottom:7px">Observações para o entregador</span><label class="inp" style="height:auto;min-height:84px;align-items:flex-start;padding:14px 16px"><textarea id="input-obs-envio" rows="3" maxlength="300" placeholder="Portão azul, interfone 32. Deixar com o porteiro se não atender." style="flex:1;width:100%;border:0;outline:0;background:none;resize:vertical;font:inherit;font-size:15px;color:var(--ink);min-height:56px"></textarea></label></div>
      </div>

      <!-- Passo 2 · Escolha o transporte (mesmos ids/classes que o app usa para preço, bloqueio e seleção) -->
      <div id="modal-envio-step-2" class="hidden">
        <div class="fx-tr-hero">
          <span class="fx-tr-hero-ic">${ic('route', 20)}</span>
          <div class="row-m"><small>Entrega para</small><b id="fx-tr-nome">Cliente</b></div>
          <span class="bd bd-brand" id="fx-tr-servico">Start</span>
        </div>
        <p class="tiny muted" style="margin:10px 2px 14px">O preço já inclui a distância até o cliente. Veículos pequenos só aparecem para trajetos curtos.</p>
        <div class="fx-veic-list">
          ${veic('v-patinete', 'Patinete', 'Até 1 kg · 20×20×10 cm', 'R$ 6,50', 'zap')}
          ${veic('v-bike', 'Bicicleta', 'Até 3 kg · 30×30×20 cm', 'R$ 8,90', 'bike')}
          ${veic('v-moto', 'Moto', 'Até 10 kg · 40×40×40 cm', 'R$ 12,50', 'moto', true)}
          ${veic('v-carro', 'Carro', 'Até 50 kg · porta-malas', 'R$ 18,00', 'car')}
          ${veic('v-van', 'Van', 'Até 200 kg · grandes volumes', 'R$ 45,00', 'truck')}
        </div>
        <div class="fx-step-foot">
          <div class="fx-step-foot-sum"><small id="fx-tr-veic">Moto</small><b id="fx-tr-preco">R$ 12,50</b></div>
          <button type="button" class="btn btn-primary" onclick="irParaRevisao()">Revisar pedido ${ic('arrowR', 18)}</button>
        </div>
      </div>

      <!-- Passo 3 · Revisar pedido -->
      <div id="modal-envio-step-3" class="hidden">
        <div class="fx-rv-route card">
          <div class="fx-rv-stop"><span class="fx-rv-dot fx-rv-dot-a">${ic('store', 15)}</span><div class="row-m"><small id="rev-origem-label">Origem</small><b id="rev-origem">—</b></div></div>
          <div class="fx-rv-line"></div>
          <div class="fx-rv-stop"><span class="fx-rv-dot fx-rv-dot-b">${ic('pin', 15)}</span><div class="row-m"><small id="rev-end-label">Destino</small><b id="rev-nome">—</b><small id="rev-end">—</small></div></div>
        </div>
        <div class="fx-rv-chips">
          <div class="fx-rv-chip">${ic('route', 16)}<span><small>Distância</small><b id="rev-distancia">—</b></span></div>
          <div class="fx-rv-chip">${ic('clock', 16)}<span><small>Tempo estimado</small><b id="rev-tempo">—</b></span></div>
        </div>
        <div class="card mt12" style="padding:4px 16px">
          <div class="kv"><span>Prazo</span><b id="rev-servico">Start</b></div>
          <div class="kv"><span>Pacote e veículo</span><b id="rev-tamanho">—</b></div>
        </div>
        <div class="fx-rv-total">
          <div><small>Total do frete</small><b id="rev-total">—</b></div>
          <span class="fx-rv-total-ic">${ic('receipt', 22)}</span>
        </div>
        <div class="card mt12 hidden" id="rev-frete-livre" style="padding:12px 16px">
          <div class="kv" style="align-items:center;border:0;padding:0"><span>Valor do frete</span><span class="inp" style="height:40px;width:130px;padding:0 10px"><em class="pre" style="padding-right:6px">R$</em><input type="text" id="rev-frete-livre-input" inputmode="decimal" placeholder="0,00" aria-label="Valor do frete" oninput="fxFreteLivreRevisao(this.value)"></span></div>
          <p class="tiny muted" style="margin:6px 0 0">Preço livre: o entregador recebe o valor inteiro.</p>
        </div>
        <button type="button" class="btn btn-primary mt20" onclick="confirmarEnvioFinal()">${ic('check', 18)} Solicitar pedido</button>
        <button type="button" class="btn mt8" style="color:var(--brand)" onclick="voltarParaDetalhes()">Ajustar detalhes</button>
      </div>

      <!-- Passo 4 · Pedido solicitado -->
      <div id="modal-envio-step-4" class="hidden">
        <div class="center fx-ok-hero">
          <div class="fx-ok-ring"><span>${ic('check', 44)}</span></div>
          <h1 class="h-lg mt20">Pedido solicitado!</h1>
          <p class="lead" style="margin-top:6px">Ele já está na sua lista de Pedidos. Para chamar um entregador, coloque-o numa rota.</p>
        </div>
        <div id="codigo-retirada-card" class="fx-code card mt20 hidden">
          <div class="row-m"><small class="muted">Código de retirada</small><b class="mono" id="codigo-retirada-solicitado">#----</b><small class="muted">Repasse ao cliente. Ele informa ao entregador na retirada.</small></div>
          <button type="button" class="ab-btn" onclick="fxCopiarCodigo('codigo-retirada-solicitado', this)" aria-label="Copiar código">${ic('copy', 18)}</button>
        </div>
        <div class="fx-code card mt12">
          <div class="row-m"><small class="muted" id="codigo-pedido-label">Código de confirmação de entrega</small><b class="mono" id="codigo-pedido-solicitado">#----</b><small class="muted" id="codigo-pedido-hint">Repasse ao destinatário. Ele será exigido do entregador para confirmar.</small></div>
          <button type="button" class="ab-btn" onclick="fxCopiarCodigo('codigo-pedido-solicitado', this)" aria-label="Copiar código">${ic('copy', 18)}</button>
        </div>
        <div class="sec"><h2>Próximos passos</h2></div>
        <div class="card" style="padding:6px 16px">
          <div class="fx-next done"><span>${ic('check', 13)}</span><div><b>Pedido criado</b><small>Aparece em Pedidos como novo</small></div></div>
          <div class="fx-next"><span>2</span><div><b>Monte uma rota e pague</b><small>Junte este e outros pedidos numa rota</small></div></div>
          <div class="fx-next"><span>3</span><div><b>Entregador coleta na loja</b><small>Você acompanha ao vivo</small></div></div>
          <div class="fx-next"><span>4</span><div><b>Entrega com código</b><small>O cliente informa o código ao receber</small></div></div>
        </div>
        <button type="button" class="btn btn-primary mt20" onclick="fecharModalEnvioDetalhes()">Voltar para o Início</button>
        <button type="button" class="btn mt8" style="color:var(--brand)" onclick="fecharModalEnvioDetalhes(); abrirSeletorCliente()">${ic('plus', 18)} Criar outro pedido</button>
      </div>
    </div>
    <div class="foot foot-card" id="modal-envio-footer-step-1"><div class="foot-sum"><span class="muted">Frete</span><b style="font-size:15px;color:var(--muted)">calculado na próxima etapa</b></div><button type="button" class="btn btn-primary" onclick="irParaVeiculos()">Escolher transporte ${ic('arrowR', 18)}</button></div>
  </div>`,
});

screen({
  id: 'app-novo-cliente', group: 'app', title: 'App · novo cliente (sheet)',
  html: () => `<div class="scrim" onclick="fecharModalNovoCliente()"></div>
  <div class="sheet">
    <div class="sheet-h"><h2 class="h-md" id="novo-cliente-title">Novo cliente</h2><button type="button" class="ab-btn" onclick="fecharModalNovoCliente()" aria-label="Fechar">${ic('x', 18)}</button></div>
    ${afld('Nome completo', { id: 'new-cli-nome', icon: 'user', ph: 'Rafael Alves' })}
    ${afld('WhatsApp', { id: 'new-cli-tel', type: 'tel', prefix: '+55', ph: '(11) 97654-1122', extra: 'maxlength="15" inputmode="tel"' })}
    <div class="fx-busca-end hidden" id="fx-cli-busca-g">${afld('Buscar endereço', { id: 'new-cli-busca', icon: 'search', ph: 'Digite rua e número', extra: 'autocomplete="off" oninput="fxBuscaEnderecoDigitado(this.value)"' })}<div class="fx-sug hidden" id="fx-cli-sug"></div><div class="tiny muted fx-busca-ou">ou preencha pelo CEP</div></div>
    ${afld('CEP', { id: 'new-cli-cep', icon: 'pin', ph: '05402-600', extra: 'maxlength="9" inputmode="numeric" oninput="fxCepClienteDigitado(this.value)" onchange="fxCepClienteDigitado(this.value)" onblur="fxCepClienteDigitado(this.value)"', suffix: '<span id="fx-cli-cep-badge" class="bd bd-ok hidden">OK</span>' })}
    <div class="card hidden" id="fx-cli-cep-card" style="margin:-4px 0 14px;padding:12px 14px;background:var(--surface-2);box-shadow:none;border:0"><b id="fx-cli-cep-rua" style="display:block;font-size:14px">Endereço</b><div class="tiny muted" id="fx-cli-cep-local" style="margin-top:2px"></div></div>
    ${afld('Rua', { id: 'new-cli-rua', ph: 'Av. Rebouças' })}
    <div class="fld-2">${afld('Número', { id: 'new-cli-num', ph: '3970' })}${afld('Complemento', { id: 'new-cli-comp', ph: 'Ap 81' })}</div>
    ${afld('Bairro', { id: 'new-cli-bairro', ph: 'Pinheiros' })}
    <div class="fld-2">${afld('Cidade', { id: 'new-cli-cidade', ph: 'Cidade', extra: 'readonly' })}${afld('UF', { id: 'new-cli-estado', ph: 'UF', extra: 'readonly' })}</div>
    <button type="button" class="fx-pino-link" id="fx-cli-pino-btn" onclick="fxAjustarPinoCliente()">${ic('pin', 16)}<span id="fx-cli-pino-txt">Ajustar local no mapa</span></button>
    ${afld('Observação <span class="muted" style="font-weight:400">(opcional)</span>', { id: 'new-cli-obs', ph: 'Próximo ao mercado' })}
    <button type="button" class="btn btn-primary mt8" id="btn-salvar-cliente" onclick="salvarNovoCliente()">Salvar e usar no pedido</button>
  </div>`,
});

screen({
  id: 'app-seletor-cliente', group: 'app', title: 'App · escolher cliente (sheet)',
  html: () => `<div class="scrim" onclick="fecharSeletorCliente()"></div>
  <div class="sheet" onclick="event.stopPropagation()" style="max-height:88%">
    <div class="sheet-h"><h2 class="h-md">Novo pedido</h2><button type="button" class="ab-btn" onclick="fecharSeletorCliente()" aria-label="Fechar">${ic('x', 18)}</button></div>
    <label class="search" style="box-shadow:none">${ic('search', 18)}<input type="text" id="buscar-cliente" placeholder="Buscar cliente por nome ou WhatsApp" oninput="renderClientesSelector(this.value)" style="flex:1;min-width:0;border:0;outline:0;background:none;font:inherit;font-size:15px;color:var(--ink)"></label>
    <div class="sec"><h2>Seus clientes</h2><span class="tiny muted">deslize para editar</span></div>
    <div class="list" id="clientes-sheet-list"></div>
    <button type="button" class="btn btn-primary mt16" onclick="abrirNovoClientePeloSeletor()">${ic('plus', 18)} Novo cliente</button>
  </div>`,
});


/* ---------- Rotas do lojista (topo; a lista é montada em runtime por renderRotasTelaPrincipal) ---------- */
const chipRota = (k, l, on = false) => `<button type="button" class="chip ${on ? 'active' : ''}" data-rota-filter="${k}" onclick="selecionarFiltroRotas('${k}', this)">${l}</button>`;
screen({
  id: 'app-rotas-topo', group: 'app', title: 'App · rotas topo',
  html: () => `<div class="ab"><span class="ab-sp"></span><div class="ab-t"><h1>Rotas</h1></div><div class="ab-r"><button type="button" class="ab-btn" onclick="openModal()" aria-label="Nova rota" style="background:var(--brand);color:#fff;border:0">${ic('plus', 20)}</button></div></div><div style="display:none"><span id="local-coleta-cidade-uf">--</span></div>
    <div class="seg" id="rotas-filter-row">${[['ATIVAS', 'Ativas'], ['BUSCANDO', 'Buscando'], ['CONCLUIDO', 'Concluídas'], ['CANCELADO', 'Canceladas']].map(([k, l], i) => `<button type="button" class="${i ? '' : 'active'}" data-rota-filter="${k}" onclick="selecionarFiltroRotas('${k}', this)">${l}</button>`).join('')}</div>
    <div id="rotas-hero-card" class="card center mt16" role="button" tabindex="0" onclick="openModal()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openModal()}" aria-label="Criar rota" style="padding:28px 18px;cursor:pointer">
      <span style="width:56px;height:56px;border-radius:18px;margin:0 auto;display:grid;place-items:center;background:var(--brand);color:#fff;box-shadow:0 10px 24px -8px var(--brand)">${ic('plus', 26)}</span>
      <b style="display:block;font-size:17px;margin-top:14px">Crie sua primeira rota</b>
      <small class="muted">Junte os pedidos pendentes e libere para os entregadores.</small>
    </div>
    <a id="rotas-ver-todas" href="#" onclick="return verTodasAsRotas(event)" class="link" style="display:none">Ver todas</a>`,
});

/* ---------- Criar rota (3 passos do protótipo: pacotes, coleta e ordem, pagamento) ---------- */
screen({
  id: 'app-criar-rota', group: 'app', title: 'App · criar rota',
  html: () => `<div class="scr">
    <div class="ab"><button type="button" class="ab-btn" id="rota-flow-back" onclick="fxVoltarRota(event)" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1 id="rota-flow-title">Criar rota</h1><small id="rota-flow-step-label">Passo 1 de 3</small></div><div class="ab-r"><span class="ab-sp"></span></div></div>
    <div class="body no-tab">
      <section id="rota-flow-step-1">
        <div class="map-wrap" style="height:170px">${mapSVG({ h: 170, pts: [{ x: 70, y: 130, t: 'store' }, { x: 140, y: 60, n: 1 }, { x: 220, y: 100, n: 2 }, { x: 300, y: 55, n: 3 }, { x: 330, y: 130, n: 4 }], seed: 6 })}
          <span class="float-pill" style="left:10px;bottom:10px;height:32px;font-size:12.5px">${ic('globe', 15)} <span id="rota-selected-cities">0/3 cidades</span></span></div>
        <p class="tiny muted" style="margin:12px 2px 0;line-height:1.45">Uma rota tem um tipo só de serviço (tudo Flash ou tudo Start), até 3 cidades e até 30 pedidos.</p>
        <div class="flex between" style="margin:14px 2px 10px"><b id="rota-selected-total">0 pacotes pendentes</b><a class="link" id="fx-rota-sel-todos" onclick="fxSelecionarTodosRota()">Selecionar todos</a></div>
        <div class="list" id="rota-pending-list"></div>
      </section>

      <section id="fx-rota-step-coleta" class="hidden">
        <div class="card flex">${tile('store', 'amber')}<div class="grow"><small class="muted tiny">Local de coleta</small><b style="display:block;font-size:15px" id="fx-rota-coleta-local">Endereço da sua loja</b></div><a class="link" onclick="fxTrocarColetaRota()">Trocar</a></div>
        <div class="sec"><h2>Quando coletar</h2></div>
        <!-- Real desde 23/12: grava rota.coletaEm; a rota aparece na hora para os entregadores, com o horário marcado. -->
        <div class="seg" id="fx-coleta-seg"><button type="button" class="on" data-m="agora" onclick="fxColetaModo('agora')">Agora</button><button type="button" data-m="30" onclick="fxColetaModo('30')">Em 30 min</button><button type="button" data-m="agenda" onclick="fxColetaModo('agenda')">Agendar</button></div>
        <div id="fx-coleta-agenda" class="hidden"><div class="fx-coleta-campos mt12"><label>Dia<select id="fx-coleta-dia" class="fx-dlg-campo" onchange="fxColetaPintar()"></select></label><label>Horário<input type="time" id="fx-coleta-hora" class="fx-dlg-campo" step="300" onchange="fxColetaPintar()" oninput="fxColetaPintar()"></label></div></div>
        <p class="tiny muted" id="fx-coleta-dica" style="margin:10px 2px 0;line-height:1.45"></p>
        <div class="sec"><h2>Veículo</h2></div>
        <!-- Veículo real: vem dos pedidos selecionados (escolhido em "Escolha o transporte"); preenchido por fxMontarOrdemRota -->
        <div class="card flex" id="fx-rota-veiculo-card"><span id="fx-rota-veiculo-ic">${tile('moto', 'brand')}</span><div class="grow"><b style="display:block;font-size:15px" id="fx-rota-veiculo">—</b><small class="muted tiny" id="fx-rota-veiculo-sub"></small></div></div>
        <!-- ESTÁTICO — backend pendente: etiqueta "Otimizada". A ordem é a da seleção; o app ainda não otimiza (dono pediu manter, fluxo depois). -->
        <div class="sec"><h2>Ordem das paradas</h2><span class="bd bd-ok">${ic('zap', 12)} Otimizada</span></div>
        <div class="card"><div class="tl" id="fx-rota-ordem"></div></div>
        <div class="g3 mt12"><div class="kpi" style="padding:12px"><small>Distância</small><b style="font-size:19px" id="fx-rota-dist">—</b></div><div class="kpi" style="padding:12px"><small>Tempo</small><b style="font-size:19px" id="fx-rota-tempo">—</b></div><div class="kpi" style="padding:12px"><small>Cidades</small><b style="font-size:19px" id="fx-rota-cidades">0/3</b></div></div>
        <span style="display:none"><span id="fx-rota-paradas">0</span><span id="fx-rota-frete"></span></span>
      </section>

      <section id="rota-flow-step-2" class="hidden">
        <div class="card" id="rota-pagamento-preview">
          <span id="rota-preview-qtd" style="display:none">0</span>
          <div class="kv"><span id="fx-rota-pg-linha">Pacotes</span><b id="fx-rota-pg-frete">—</b></div>
          <div class="kv" id="fx-rota-pg-taxa-row"><span>Taxa da plataforma</span><b id="fx-rota-pg-taxa">—</b></div>
          <div class="kv total"><span>Total</span><b id="rota-preview-total">R$ 0,00</b></div>
        </div>
        <div id="rota-pagamento-detalhes">
          <div class="sec"><h2>Como pagar</h2></div>
          <div class="opt" id="rota-saldo-pagamento-card" style="display:none">${tile('wallet', 'brand')}<div class="row-m"><b>Saldo Flech</b><small>Disponível <span id="rota-saldo-disponivel-valor">R$ 0,00</span> · libera na hora</small><small id="rota-saldo-aplicado-info" style="display:none"></small></div><button type="button" id="rota-saldo-pagar-btn" class="btn btn-sm btn-primary" onclick="pagarRotaComSaldo()">Pagar</button></div>
          <div id="fx-rota-resumo-saldo" class="hidden"></div>
          <div class="opt active" id="fx-rota-pix-opt">${tile('qr', 'ok')}<div class="row-m"><b>Pix</b><small>Aprovação em segundos</small></div><span class="radio"></span></div>
          <div class="card mt16 center" id="fx-rota-pix-box" style="padding:20px">
            <div style="width:176px;height:176px;margin:0 auto;border-radius:18px;padding:12px;background:#fff;border:1px solid var(--line);display:grid;place-items:center"><img id="rota-pix-qr-img" alt="QR Code Pix" style="width:152px;height:152px;visibility:hidden"></div>
            <div class="flex" id="fx-rota-pix-expira" style="justify-content:center;margin-top:14px;gap:6px;display:none"><span class="tiny muted">Expira em</span><b class="mono" id="fx-rota-pix-expira-t" style="color:var(--brand)">30:00</b></div>
            <div id="rota-pix-status" class="rota-pix-status rota-pix-status-pending" style="margin-top:8px">Aguardando geração do código...</div>
            <div class="inp mt12" style="height:48px"><span class="mono" id="rota-pix-code" style="font-size:12.5px;color:var(--ink);flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:left">--</span><button type="button" id="rota-pix-copy-btn" onclick="copiarCodigoPixRota()" style="color:var(--brand)" aria-label="Copiar código Pix">${ic('copy', 18)}</button></div>
            <span id="rota-pix-copy-feedback" class="tiny" style="color:var(--ok);font-weight:600"></span>
            <div id="rota-pix-ambiente" class="tiny muted"></div>
            <div class="flex between mt12 tiny muted"><span>Pacotes: <b id="rota-pix-qtd" style="color:var(--ink)">0</b></span><span>Total: <b id="rota-pix-total" style="color:var(--ink)">R$ 0,00</b></span></div>
          </div>
        </div>
      </section>

      <section id="rota-flow-step-3" class="hidden center" style="padding-top:12px">
        <div class="map-wrap" style="height:190px">${mapSVG({ h: 190, pts: [{ x: 195, y: 95, t: 'store' }], radar: [195, 95], many: [[90, 60, 'r'], [300, 70, 'r'], [250, 160, 'r'], [110, 150, 'g']], seed: 7 })}</div>
        <h1 class="h-lg mt20">Rota publicada!</h1>
        <p class="lead">Os entregadores perto da sua loja já estão vendo a rota.</p>
        <div class="card mt16"><small class="muted">ID da rota</small><div class="mono" id="rota-created-id" style="font-size:24px;font-weight:700;letter-spacing:.06em">R00000000</div></div>
      </section>
    </div>
    <div class="foot" id="fx-rota-foot"><div class="foot-sum" id="fx-rota-foot-sum"><span class="muted" id="fx-rota-foot-qtd">0 pacotes selecionados</span><b id="fx-rota-foot-total">R$ 0,00</b></div><button type="button" id="rota-flow-action-btn" class="btn btn-primary" onclick="fxAcaoRota()">Continuar</button></div>
  </div>`,
});


/* ---------- Detalhe do pedido (visual do protótipo "loja-pedido-detalhe"; dados preenchidos pelo app) ---------- */
const kvRow = (label, id, extra = '') => `<div class="kv"${extra}><span>${label}</span><b id="${id}">--</b></div>`;
screen({
  id: 'app-detalhe-envio', group: 'app', title: 'App · detalhe do pedido',
  html: () => `
  <div id="envio-detalhe-vazio" class="hidden">Selecione um pedido pra ver os detalhes.</div>
  <div id="envio-detalhe-conteudo" class="scr hidden">
    <div class="ab"><button type="button" class="ab-btn" onclick="fecharModalDetalheEnvio()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1 id="envio-detalhe-pedido">#----</h1><small id="envio-detalhe-criado-em">--</small></div><div class="ab-r"><button type="button" class="ab-btn" onclick="fxMenuDetalheEnvio()" aria-label="Mais opções">${ic('dots', 20)}</button></div></div>
    <div class="body no-tab" id="envio-detalhe-body">
      <div class="card">
        <div class="flex between"><span id="envio-detalhe-status" class="bd bd-brand">Pendente</span><span class="tiny muted" id="fx-detalhe-previsao"><span id="envio-detalhe-distancia">--</span> · <span id="envio-detalhe-duracao">--</span></span></div>
        <div class="fx-linha-tempo mt16" id="fx-linha-tempo">
          ${['Criado', 'Pago', 'Coletado', 'Em rota', 'Entregue'].map((l, i) => `<div class="fx-lt-i" data-i="${i}"><span class="tl-d">${i + 1}</span><small>${l}</small></div>`).join('')}
          <div class="fx-lt-linha"><i></i></div>
        </div>
      </div>
      <div id="envio-detalhe-devolucao-aviso" class="note fx-note-danger mt12" style="display:none;flex-direction:column;align-items:flex-start;gap:8px">
        <b>O entregador não conseguiu entregar este pedido:</b>
        <span id="envio-detalhe-devolucao-motivo">--</span>
        <button type="button" class="btn btn-sm btn-primary" onclick="confirmarDevolucaoComoLojista(envioDetalheAtualId)">Confirmar devolução</button>
      </div>
      <div id="envio-detalhe-devolucao-codigo" class="note amber mt12" style="display:none;align-items:center;justify-content:space-between;gap:10px">
        <span>Informe este código ao entregador quando ele voltar à loja:</span>
        <b class="mono" id="envio-detalhe-codigo-devolucao" style="font-size:20px;letter-spacing:.1em">----</b>
      </div>
      <div class="map-wrap mt12" style="height:160px;background:var(--surface-2)"><iframe id="envio-detalhe-map" title="Mapa do envio" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="about:blank" style="width:100%;height:100%;border:0;display:block"></iframe></div>
      <div class="sec"><h2>Cliente</h2></div>
      <div class="card flex"><span id="fx-detalhe-cli-av">${tile('user', 'brand')}</span><div class="grow" style="min-width:0"><b id="envio-detalhe-cliente" style="display:block">--</b><div class="tiny muted" id="fx-detalhe-cli-end" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">--</div><span id="envio-detalhe-whatsapp" style="display:none">--</span></div><button type="button" class="ab-btn" onclick="fxWhatsDetalhe()" aria-label="WhatsApp do cliente">${ic('whats', 19)}</button><button type="button" class="ab-btn" onclick="fxLigarDetalhe()" aria-label="Ligar para o cliente">${ic('phone', 18)}</button></div>
      <!-- ESTÁTICO — backend pendente: avaliação da entrega pelo lojista (nota não é salva). Só aparece em pedido entregue/concluído (fxAtualizarDetalheEnvio). -->
      <div id="fx-detalhe-avaliar" style="display:none">
        <div class="sec"><h2>Avalie a entrega</h2></div>
        <div class="card center" style="padding:18px 16px">
          <small class="muted">Como foi a entrega deste pedido?</small>
          <div class="stars mt12 fx-estrelas" onclick="fxAvaliarEstrela(event)">${ic('star', 32).repeat(5)}</div>
          <button type="button" class="btn btn-md btn-line mt12" onclick="fxEmBreve('Avaliação da entrega')">Enviar avaliação</button>
        </div>
      </div>
      <div class="sec"><h2>Pacote e valores</h2></div>
      <div class="card">
        <div class="kv"><span>Pacote</span><b style="text-align:right"><span id="envio-detalhe-tamanho">--</span><span id="fx-detalhe-desc-curta"></span></b></div>
        <div class="kv"><span>Serviço</span><b><span id="envio-detalhe-servico">--</span> · <span id="envio-detalhe-veiculo">--</span></b></div>
        ${kvRow('Valor do produto', 'envio-detalhe-valor-conteudo')}
        <div class="kv" id="envio-detalhe-cobranca-row" style="display:none"><span>Cobrança na entrega</span><b id="envio-detalhe-cobranca">--</b></div>
        <div class="kv" id="envio-detalhe-frete-row"><span>Frete (loja paga)</span><span class="flex" style="gap:8px"><b id="envio-detalhe-valor-frete">--</b><button type="button" id="envio-detalhe-frete-editar-btn" class="bd bd-brand hidden" style="cursor:pointer;border:0" onclick="iniciarEdicaoFreteEnvio()">editar</button></span></div>
        <div class="kv hidden" id="envio-detalhe-frete-edicao-row" style="align-items:center"><span>Novo frete</span><span class="flex" style="gap:6px"><span class="inp" style="height:40px;width:120px;padding:0 10px"><em class="pre" style="padding-right:6px">R$</em><input type="text" id="envio-detalhe-frete-input" inputmode="decimal" placeholder="0,00"></span><button type="button" class="ab-btn" style="width:36px;height:36px;color:var(--ok)" onclick="salvarFreteEditadoEnvio()" title="Salvar">${ic('check', 16)}</button><button type="button" class="ab-btn" style="width:36px;height:36px;color:var(--danger)" onclick="cancelarEdicaoFreteEnvio()" title="Cancelar">${ic('x', 16)}</button></span></div>
        <div class="kv" id="fx-detalhe-rota-row" style="display:none"><span>Rota</span><b class="link" id="fx-detalhe-rota" style="cursor:pointer;color:var(--brand)" onclick="fxAbrirRotaDoDetalhe()">--</b></div>
      </div>
      <!-- Observações e endereços completos (o protótipo não tem; mantidos porque o entregador e a loja precisam deles). Só aparecem quando há conteúdo. -->
      <div id="fx-detalhe-obs-card" class="card mt12" style="display:none">
        <small class="muted">Observações para o entregador</small><p id="envio-detalhe-observacoes" style="margin:4px 0 0;font-size:14.5px">--</p>
      </div>
      <div style="display:none"><span id="envio-detalhe-descricao"></span><span id="envio-detalhe-origem"></span><span id="envio-detalhe-destino"></span><a id="envio-detalhe-link-mapa"></a></div>
      <div class="note mt12"><span>${ic('lock', 18)}</span><span>O cliente recebe o <b>código de entrega</b> pelo WhatsApp só quando o entregador chega. Ninguém mais vê esse código.</span></div>
    </div>
    <div class="foot"><div class="btns"><button type="button" id="fx-detalhe-cancelar" class="btn btn-md btn-danger" onclick="excluirEnvioAtualNoModal()">Cancelar</button><button type="button" id="fx-detalhe-avisar" class="btn btn-md btn-primary" style="flex:2" onclick="fxEnviarRastreioDetalhe()">${ic('share', 17)} Enviar rastreio</button></div></div>
  </div>`,
});


/* ---------- Rota ao vivo do lojista (visual do protótipo "loja-rota-andamento"; dados preenchidos pelo app) ---------- */
screen({
  id: 'app-tracking-loja', group: 'app', title: 'App · rota ao vivo',
  html: () => `<div class="scr">
    <div class="map-full" style="height:56%">
      ${mapSVG({ h: 440, route: 'M50 380 C 80 330, 110 310, 150 290 S 210 250, 220 230', ahead: 'M220 230 C 250 200, 280 190, 300 175 S 330 140, 320 125', pts: [{ x: 50, y: 380, t: 'store' }, { x: 100, y: 318, t: 'done' }, { x: 300, y: 175, n: '•' }], rider: [220, 230], heading: 35, seed: 8 })}
      <div id="track-loja-map-wrap" style="display:none;position:absolute;inset:0;z-index:2;background:var(--surface-2)">
        <iframe id="track-loja-map-frame" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Localização do entregador" style="width:100%;height:100%;border:0;display:block"></iframe>
        <small id="track-loja-geo-status" class="float-pill" style="left:12px;bottom:56px;height:30px;font-size:12px">--</small>
      </div>
      <small id="track-loja-sem-gps" class="float-pill" style="left:12px;bottom:56px;height:30px;font-size:12px;z-index:3">${ic('info', 14)} Mapa ilustrativo · aguardando o GPS do entregador</small>
    </div>
    <div class="ab ab-float"><button type="button" class="ab-btn" onclick="fecharModalTrackingLoja()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"></div><div class="ab-r"><!-- Compartilhar a rota foi removido (pedido do dono 22/12): cada pedido já tem o próprio link de rastreio. --><span class="ab-sp"></span></div></div>
    <span class="float-pill" style="top:64px;left:50%;translate:-50% 0;z-index:21"><i class="live"></i><span class="mono">#<span id="track-loja-id">--</span></span> · ao vivo</span>
    <div class="sheet-in" style="top:49%;overflow:auto;padding-bottom:40px;scrollbar-width:none">
      <div class="grab"></div>
      <div class="flex" id="track-driver-row">
        <img id="track-driver-foto" src="img/avatar.png" alt="Entregador" style="width:52px;height:52px;border-radius:30%;object-fit:cover;flex:none;background:var(--surface-2)">
        <div class="grow" style="min-width:0"><b id="track-driver-nome" style="display:block;font-size:17px">--</b><small class="tiny muted" id="track-driver-rol">Entregador</small></div>
        <button type="button" class="ab-btn" id="track-driver-chat" title="Mensagem">${ic('chat', 19)}</button>
        <button type="button" class="ab-btn" id="track-driver-call" title="Ligar ou abrir o WhatsApp">${ic('phone', 18)}</button>
      </div>
      <!-- Números da rota: o protótipo não mostra; ficam ocultos (o app ainda preenche). --><div class="g3 mt16" style="display:none">
        <div class="card-flat" style="padding:12px"><small class="tiny muted">Pacotes</small><b style="display:block" id="track-loja-pacotes">--</b></div>
        <div class="card-flat" style="padding:12px"><small class="tiny muted">Distância</small><b style="display:block"><span id="track-loja-distancia">--</span></b><small class="tiny muted" id="track-loja-duracao">--</small></div>
        <div class="card-flat" style="padding:12px"><small class="tiny muted">Valor</small><b style="display:block" id="track-loja-valor">--</b></div>
      </div>
      <div id="track-loja-timeline"></div>
      <div id="track-loja-parada-info" class="hidden"></div>
      <div id="track-loja-devolucoes" class="fx-legacy"></div>
      <div class="note amber fx-col mt16" id="track-loja-stale-banner" style="display:none;gap:10px">
        <span>O entregador aceitou a rota mas ainda não iniciou nenhuma entrega há bastante tempo.</span>
        <button type="button" class="btn btn-sm btn-dark" onclick="liberarRotaParadaLojista()">Liberar para outro entregador</button>
      </div>
    </div>
  </div>`,
});


/* ---------- Chat (visual do protótipo "loja-chat"; lista e mensagens montadas pelo app) ---------- */
screen({
  id: 'app-chat-lista', group: 'app', title: 'App · chat lista',
  html: () => `<div class="ab"><button type="button" class="ab-btn" onclick="fxChatVoltar()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1>Chat</h1><small id="chat-active-count">0 ativos</small></div><div class="ab-r"><span class="ab-sp"></span></div></div>
    <p class="tiny muted" style="margin:0 2px 12px">Conversas das suas rotas em andamento.</p>
    <div class="list" id="chat-list"></div>`,
});
screen({
  id: 'app-chat-thread', group: 'app', title: 'App · chat conversa',
  html: () => `<div id="chat-thread-vazio" class="hidden">Selecione uma conversa pra ver as mensagens.</div>
  <div id="chat-thread-conteudo" class="scr hidden">
    <div class="ab"><button type="button" class="ab-btn" onclick="voltarListaChats()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1 id="chat-thread-title">Conversa</h1><small id="chat-thread-subtitle">--</small></div><div class="ab-r"><button type="button" class="ab-btn" onclick="fxLigarChat()" aria-label="Ligar">${ic('phone', 18)}</button></div></div>
    <div class="body no-tab msgs" id="chat-messages" style="padding-bottom:16px"></div>
    <div id="chat-image-preview" style="display:none;padding:0 14px 10px;flex:none"></div>
    <div style="display:flex;gap:8px;padding:0 14px 10px;overflow-x:auto;scrollbar-width:none;flex:none">${['Pode deixar na portaria', 'Ligue para o cliente', 'Volte para a loja', 'Já estou indo'].map((t) => `<button type="button" class="chip" onclick="fxRespostaRapida(this)">${t}</button>`).join('')}</div>
    <div class="composer">
      <input id="chat-input-image" type="file" accept="image/*" style="display:none" onchange="selecionarImagemChat(event)">
      <input id="chat-input-camera" type="file" accept="image/*" capture="environment" style="display:none" onchange="selecionarImagemChat(event)">
      <button type="button" class="ab-btn" style="box-shadow:none" onclick="abrirCameraChat()" aria-label="Tirar foto">${ic('camera', 18)}</button>
      <button type="button" class="ab-btn" style="box-shadow:none" onclick="abrirSeletorImagemChat()" aria-label="Anexar foto da galeria">${ic('paperclip', 18)}</button>
      <label class="inp"><input id="chat-input-text" type="text" placeholder="Mensagem" onkeydown="if(event.key==='Enter'){enviarMensagemChat();}"></label>
      <button type="button" class="ab-btn" style="background:var(--brand);color:#fff;border:0" onclick="enviarMensagemChat()" aria-label="Enviar">${ic('send', 18)}</button>
    </div>
  </div>`,
});


/* ---------- Perfil da loja (visual do protótipo "loja-perfil"; dados e ações reais) ---------- */
const accRow = (id, onclick, icon, tone, titulo, sub) => `<div class="row fx-acc" id="${id}" onclick="${onclick}">${tile(icon, tone)}<div class="row-m"><b>${titulo}</b><small>${sub}</small></div><span class="fx-acc-seta">${ic('chevR', 18)}</span></div>`;
screen({
  id: 'app-perfil-loja', group: 'app', title: 'App · perfil da loja',
  html: () => `
    <div class="center" style="padding:14px 0 10px">
      <div style="display:inline-block;position:relative;cursor:pointer" onclick="selecionarFotoPerfilDesktop()">
        <img src="img/avatar.png" id="perfil-foto-display" alt="Foto da loja" style="width:88px;height:88px;border-radius:30%;object-fit:cover;background:var(--surface-2)">
        <span style="position:absolute;right:-4px;bottom:-4px;width:30px;height:30px;border-radius:10px;background:var(--ink);color:var(--bg);display:grid;place-items:center;border:3px solid var(--bg)">${ic('camera', 14)}</span>
        <input type="file" id="pf-foto-input" accept="image/*" style="display:none" onchange="onFotoPerfilDesktopSelecionada(this)">
      </div>
      <h1 class="h-md mt12" id="perfil-nome-display">Nome da loja</h1>
      <p class="tiny muted" style="margin:4px 0 0"><a class="link" id="perfil-insta-display" href="#" target="_blank" rel="noopener noreferrer">@instagram</a><span id="fx-perfil-desde"></span></p>
      <!-- "★ —": ESTÁTICO — backend pendente: avaliação da loja pelos entregadores (ainda não existe nota). -->
      <div class="flex" style="justify-content:center;gap:8px;margin-top:12px;flex-wrap:wrap"><span class="bd bd-ok" id="fx-perfil-selo">Conta ativa</span><span class="bd bd-amber" title="Avaliações em breve">★ —</span></div>
      <div style="display:none"><span id="perfil-whatsapp-display">--</span><span id="perfil-email-display">--</span></div>
    </div>
    <div class="list mt16">
      ${accRow('acc-dados-conta-header', 'alternarAccordionDadosConta()', 'store', 'brand', 'Dados da loja', 'Nome, Instagram e WhatsApp')}
      <div class="hidden fx-acc-body" id="acc-dados-conta-body">
        ${afld('Nome', { id: 'pf-nome', icon: 'user', ph: 'Nome da loja' })}
        ${afld('Instagram', { id: 'pf-instagram', prefix: '@', ph: 'sualoja' })}
        ${afld('WhatsApp', { id: 'pf-whatsapp', type: 'tel', prefix: '+55', ph: '(11) 98765-4321' })}
        ${afld('E-mail', { id: 'pf-email', type: 'email', ph: 'voce@loja.com.br', extra: 'readonly' })}
        <button type="button" class="btn btn-md btn-primary" onclick="salvarDadosContaDesktop()">Salvar alterações</button>
      </div>
      ${accRow('acc-endereco-header', 'alternarAccordionEndereco()', 'pin', 'amber', 'Endereço de coleta', 'Onde os entregadores retiram')}
      <div class="hidden fx-acc-body" id="acc-endereco-body">
        ${afld('CEP', { id: 'pf-end-cep', type: 'tel', icon: 'pin', ph: '00000-000', extra: 'maxlength="9" oninput="fxMascaraCep(this); agendarBuscaCepLojaDesktop(this.value)"' })}
        ${afld('Rua', { id: 'pf-end-rua', ph: 'Nome da rua' })}
        <div class="fld-2">${afld('Número', { id: 'pf-end-num', ph: '123' })}${afld('Bairro', { id: 'pf-end-bairro', ph: 'Bairro' })}</div>
        <div class="fld-2">${afld('Cidade', { id: 'pf-end-cidade', extra: 'readonly' })}${afld('UF', { id: 'pf-end-uf', extra: 'readonly' })}</div>
        ${afld('Complemento', { id: 'pf-end-comp', ph: 'Loja 2' })}
        <button type="button" class="btn btn-md btn-primary" onclick="salvarEnderecoDesktop()">Salvar endereço</button>
      </div>
      <div class="row fx-acc" onclick="fxAbrirMeusClientes()">${tile('users', 'blue')}<div class="row-m"><b>Meus clientes</b><small id="fx-perfil-clientes">Ver e editar</small></div>${ic('chevR', 18)}</div>
      <div class="row fx-acc" onclick="abrirPagamento()">${tile('receipt', 'ok')}<div class="row-m"><b>Financeiro</b><small>Saldo, extrato e Pix</small></div>${ic('chevR', 18)}</div>
    </div>
    <div class="list mt12">
      <div class="row fx-acc" onclick="abrirPainelNotificacoes()">${tile('bell', 'brand')}<div class="row-m"><b>Notificações</b><small>Rotas, pagamentos e avisos</small></div>${ic('chevR', 18)}</div>
      <div class="row">${tile('moon', 'ink')}<div class="row-m"><b>Tema escuro</b><small>Telas novas no modo noturno</small></div><span class="tg" id="fx-tema-toggle" onclick="fxAlternarTema()"><i></i></span></div>
      <div class="row fx-acc" onclick="fxAlternarAjudaLoja()">${tile('help', 'blue')}<div class="row-m"><b>Ajuda e suporte</b><small>Respondemos em minutos</small></div><span class="fx-acc-seta" id="fx-ajuda-seta">${ic('chevR', 18)}</span></div>
      <div id="fx-ajuda-grupo" class="hidden" style="padding-left:12px">
      ${accRow('acc-ajuda-header', 'alternarAccordionAjuda()', 'help', 'blue', 'Central de ajuda', 'Dúvidas frequentes')}
      <div class="hidden fx-acc-body fx-legacy" id="acc-ajuda-body"><div id="acc-ajuda-conteudo"></div></div>
      ${accRow('acc-suporte-header', 'alternarAccordionSuporteChamados()', 'chat', 'brand', 'Fale conosco', 'Abra um chamado')}
      <div class="hidden fx-acc-body fx-legacy" id="acc-suporte-body"><div id="acc-suporte-conteudo"></div></div>
      ${accRow('acc-lgpd-header', 'alternarAccordionLgpd()', 'shield', 'ok', 'Privacidade e LGPD', 'Seus dados')}
      <div class="hidden fx-acc-body fx-legacy" id="acc-lgpd-body"><div id="acc-lgpd-conteudo"></div></div>
      ${accRow('acc-sobre-header', 'alternarAccordionSobre()', 'info', 'amber', 'Sobre a Flech', 'Versão e termos')}
      <div class="hidden fx-acc-body fx-legacy" id="acc-sobre-body"><div id="acc-sobre-conteudo"></div></div>
      </div>
    </div>
    <button type="button" class="btn btn-danger mt16" onclick="logoutReal()">${ic('logout', 18)} Sair da conta</button>`,
});


/* ---------- Financeiro do lojista (visual do protótipo "loja-financeiro"; dados e ações reais) ---------- */
screen({
  id: 'app-financeiro', group: 'app', title: 'App · financeiro',
  html: () => `<div class="scr">
    <div class="ab"><button type="button" class="ab-btn" onclick="fecharModalPagamento()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1><span class="fx-so-loja">Financeiro</span><span class="fx-so-ent">Carteira</span></h1></div><div class="ab-r"><button type="button" class="ab-btn fx-so-ent" onclick="fxEmBreve('Escolher período da carteira')" aria-label="Período">${ic('calendar', 20)}</button><button type="button" class="ab-btn fx-so-ent" onclick="carregarExtratoPagamento()" aria-label="Atualizar">${ic('refresh', 18)}</button><button type="button" class="ab-btn fx-so-loja" onclick="fxBaixarExtrato()" aria-label="Baixar extrato">${ic('download', 19)}</button></div></div>
    <div class="body no-tab">
      <div class="hero">
        <div class="flex between"><small><span class="fx-so-loja">Saldo disponível</span><span class="fx-so-ent">Disponível para saque</span></small><span class="bd bd-glass">${ic('zap', 12)} <span class="fx-so-loja">Pix na hora</span><span class="fx-so-ent">Saque via Pix</span></span></div>
        <div class="big" id="pag-saldo">R$ 0,00</div>
        <div class="mt12 fx-so-loja" style="color:#cbc4e6;font-size:13px">Gasto com entregas neste mês</div>
        <div class="flex between fx-so-loja" style="align-items:flex-end"><b style="font-size:20px" id="fx-fin-gasto">R$ 0,00</b><span id="fx-fin-spark"></span></div>
        <div class="btns mt16"><button type="button" class="btn btn-sm btn-amber fx-so-loja" onclick="fxAbrirAddSaldo(true)">${ic('plus', 16)} Adicionar saldo</button><button type="button" class="btn btn-sm btn-amber fx-so-ent" onclick="fxFinFolha('saque')">${ic('arrowUp', 16)} Sacar agora</button><button type="button" class="btn btn-sm btn-glass fx-so-loja" onclick="fxFinFolha('saque')">${ic('arrowUp', 16)} Sacar</button></div>
      </div>
      <div id="pag-divida-section" class="note fx-note-danger fx-col mt16" style="display:none;gap:10px">
        <b>Dívida em aberto: <span id="pag-divida-valor">R$ 0,00</span></b>
        <span class="tiny">Valor recebido em dinheiro na entrega que ainda não foi repassado. Pague para quitar e liberar novas rotas.</span>
        <button type="button" id="pag-divida-saldo-btn" class="btn btn-md btn-dark" onclick="pagarDividaComSaldo()">Pagar com saldo</button>
        <div id="pag-divida-pix-wrap"><div id="pag-divida-pix-area" class="fx-legacy"><button type="button" id="pag-divida-gerar-btn" class="btn btn-md btn-danger" onclick="gerarPixQuitacaoDivida()">Pagar via Pix</button></div></div>
      </div>
      <!-- Carteira do entregador: ganhos da semana (rotas concluídas de usuarios/{uid}/rotas), preenchido por fxPreencherCarteiraEntregador -->
      <div class="card mt16 fx-so-ent fx-ent-semana">
        <div class="card-h"><div><small class="muted tiny">Esta semana</small><div style="font-size:24px;font-weight:720;letter-spacing:-.03em" id="fx-ent-semana-total">R$ 0,00</div></div><span class="delta" id="fx-ent-semana-delta" style="font-weight:600;font-size:13px"></span></div>
        <div id="fx-ent-semana-barras"></div>
      </div>
      <div class="note mt16 fx-pend-aviso hidden" id="fx-pend-aviso" onclick="fxAbrirPendencias()" style="cursor:pointer"><span>${ic('alert', 18)}</span><span id="fx-pend-aviso-txt">Você tem pendências.</span></div>
      <div class="g4 mt20">
        <button type="button" class="qa" onclick="fxAbrirPendencias()"><span class="fx-pend-atalho">${ic('alert', 24)}<i class="fx-pend-n hidden" id="fx-pend-n"></i></span>Pendências</button>
        <button type="button" class="qa" onclick="fxFinFolha('pix')"><span>${ic('key', 24)}</span>Chave Pix</button>
        <button type="button" class="qa" onclick="fxFinFolha('banco')"><span>${ic('store', 24)}</span>Banco</button>
        <button type="button" class="qa" onclick="fxFinFolha('historico')"><span>${ic('clock', 24)}</span>Saques</button>
      </div>
      <div class="note mt16 fx-fin-aviso-pix hidden" onclick="fxFinFolha('pix')" style="cursor:pointer"><span>${ic('info', 18)}</span><span>Cadastre sua <b>chave Pix</b> para poder sacar. <a class="link">Cadastrar</a></span></div>
      <div class="seg mt16" id="fx-extrato-periodo">${['7 dias', '30 dias', '90 dias'].map((t, i) => `<button type="button" class="${i === 1 ? 'on' : ''}" onclick="fxExtratoPeriodo(${[7, 30, 90][i]}, this)">${t}</button>`).join('')}</div>
      <div class="sec"><h2><span class="fx-so-loja">Extrato</span><span class="fx-so-ent">Ganhos por rota</span></h2><a class="fx-so-loja flex" style="gap:5px" id="fx-extrato-filtro" onclick="fxExtratoFiltro()" aria-label="Filtrar extrato">${ic('filter', 15)}<span id="fx-extrato-filtro-txt" style="font-size:13px">Tudo</span></a><a class="fx-so-ent" onclick="carregarExtratoPagamento()">Atualizar</a></div>
      <div class="list" id="pag-extrato-list"></div>
      <p class="tiny muted center hidden" id="fx-extrato-vazio-filtro" style="padding:18px 0">Nenhuma movimentação nesse período.</p>
      <button type="button" class="btn btn-md btn-line mt12 hidden" id="fx-extrato-mais" onclick="fxExtratoCompleto()">Ver extrato completo</button>
      <div style="display:none"><span id="fx-fin-pix-resumo"></span><span id="fx-fin-banco-resumo"></span></div>
    </div>

    <div id="fx-fin-folha-saque" class="fx-folha hidden">
      <div class="scrim" onclick="fxFinFolha(null)"></div>
      <div class="sheet">
        <div class="sheet-h"><h2 class="h-md">Sacar via Pix</h2><button type="button" class="ab-btn" onclick="fxFinFolha(null)" aria-label="Fechar">${ic('x', 18)}</button></div>
        <div class="center"><div class="num fx-valor-grande"><span>R$</span><input type="text" id="pag-saque-valor" inputmode="decimal" placeholder="0,00" oninput="fxSaqueResumo()"></div><a class="link tiny" onclick="fxSacarTudo()">Sacar tudo</a></div>
        <div class="opt active mt20">${tile('key', 'ok')}<div class="row-m"><b id="fx-saque-chave-tipo">Chave Pix</b><small id="fx-saque-chave">Cadastre sua chave antes de sacar</small></div><a class="link tiny" onclick="fxFinFolha('pix')">Trocar</a></div>
        <div class="card mt12">
          <div class="kv"><span>Valor</span><b id="fx-saque-valor-a">R$ 0,00</b></div>
          <div class="kv"><span>Taxa de saque</span><b style="color:var(--ok)">Grátis</b></div>
          <div class="kv total"><span>Cai na sua conta</span><b id="fx-saque-valor-b">R$ 0,00</b></div>
        </div>
        <p class="tiny muted" style="margin:10px 2px 0;line-height:1.45">A Flech paga na sua chave Pix em até alguns dias úteis. O valor sai da carteira quando o pagamento for confirmado.</p>
        <button type="button" id="pag-saque-btn" class="btn btn-primary mt16" onclick="solicitarSaque()">Confirmar saque</button>
      </div>
    </div>

    <div id="fx-fin-folha-pix" class="fx-folha hidden">
      <div class="scrim" onclick="fxFinFolha(null)"></div>
      <div class="sheet">
        <div class="sheet-h"><h2 class="h-md">Chave Pix</h2><button type="button" class="ab-btn" onclick="fxFinFolha(null)" aria-label="Fechar">${ic('x', 18)}</button></div>
        <p class="lead" style="margin:-6px 0 16px;font-size:14px">É nela que você recebe os saques.</p>
        <label class="fld"><span class="fld-l">Tipo de chave</span><span class="inp">${ic('key', 18)}<select id="pag-pix-tipo" style="flex:1;border:0;outline:0;background:none;font:inherit;font-size:16px;color:var(--ink)"><option value="">Selecione</option><option value="cpf">CPF</option><option value="cnpj">CNPJ</option><option value="email">E-mail</option><option value="telefone">Telefone</option><option value="aleatoria">Aleatória</option></select></span></label>
        ${afld('Chave Pix', { id: 'pag-pix-chave', ph: 'Digite sua chave' })}
        <button type="button" class="btn btn-primary mt8" onclick="fxSalvarFin()">Salvar chave Pix</button>
      </div>
    </div>

    <div id="fx-fin-folha-banco" class="fx-folha hidden">
      <div class="scrim" onclick="fxFinFolha(null)"></div>
      <div class="sheet">
        <div class="sheet-h"><h2 class="h-md">Dados bancários</h2><button type="button" class="ab-btn" onclick="fxFinFolha(null)" aria-label="Fechar">${ic('x', 18)}</button></div>
        ${afld('Banco', { id: 'pag-bank-name', icon: 'store', ph: 'Ex: Banco do Brasil' })}
        <div class="fld-2">${afld('Agência', { id: 'pag-bank-agencia', ph: '0001' })}${afld('Conta', { id: 'pag-bank-conta', ph: '12345-6' })}</div>
        ${afld('Titular', { id: 'pag-bank-titular', icon: 'user', ph: 'Nome do titular' })}
        <button type="button" class="btn btn-primary mt8" onclick="fxSalvarFin()">Salvar dados bancários</button>
      </div>
    </div>

    <div id="fx-fin-folha-pendencias" class="fx-folha hidden">
      <div class="scrim" onclick="fxFinFolha(null)"></div>
      <div class="sheet" style="max-height:86%;overflow:auto">
        <div class="sheet-h"><h2 class="h-md">Pendências</h2><button type="button" class="ab-btn" onclick="fxFinFolha(null)" aria-label="Fechar">${ic('x', 18)}</button></div>
        <div class="list" id="fx-pend-lista"></div>
      </div>
    </div>

    <div id="fx-fin-folha-historico" class="fx-folha hidden">
      <div class="scrim" onclick="fxFinFolha(null)"></div>
      <div class="sheet">
        <div class="sheet-h"><h2 class="h-md">Histórico de saques</h2><button type="button" class="ab-btn" onclick="fxFinFolha(null)" aria-label="Fechar">${ic('x', 18)}</button></div>
        <div class="list" id="pag-saque-historico"></div>
      </div>
    </div>

    <div id="fx-fin-folha-transacao" class="fx-folha hidden">
      <div class="scrim" onclick="fxFinFolha(null)"></div>
      <div class="sheet">
        <div class="sheet-h"><h2 class="h-md">Detalhe da transação</h2><button type="button" class="ab-btn" onclick="fxFinFolha(null)" aria-label="Fechar">${ic('x', 18)}</button></div>
        <div id="fx-fin-transacao-conteudo"></div>
      </div>
    </div>
    <div id="fx-add-saldo" class="hidden">
      <div class="scrim" onclick="fxAbrirAddSaldo(false)"></div>
      <div class="sheet">
        <div class="sheet-h"><h2 class="h-md">Adicionar saldo</h2><button type="button" class="ab-btn" onclick="fxAbrirAddSaldo(false)" aria-label="Fechar">${ic('x', 18)}</button></div>
        <div class="center" style="padding:10px 0 6px"><small class="muted">Quanto você quer adicionar?</small><div style="font-size:46px;font-weight:750;letter-spacing:-.05em;margin-top:6px" class="num"><span style="font-size:22px;color:var(--muted);vertical-align:14px">R$ </span><span id="fx-add-valor">300,00</span></div></div>
        <div class="g4 mt12">${['100', '200', '300', '500'].map((v, i) => `<button type="button" class="chip ${i === 2 ? 'active' : ''}" style="justify-content:center" onclick="fxValorSaldo(this, '${v}')">R$ ${v}</button>`).join('')}</div>
        <div class="opt active mt20">${tile('qr', 'ok')}<div class="row-m"><b>Pix</b><small>Saldo liberado em segundos</small></div><span class="radio"></span></div>
        <button type="button" class="btn btn-primary mt20" id="fx-add-gerar" onclick="fxGerarPixSaldo()">Gerar Pix de R$ 300,00</button>
      </div>
    </div>
    <div id="fx-add-pix" class="scr hidden" style="z-index:75">
      <div class="ab"><button type="button" class="ab-btn" onclick="fxFecharPixSaldo(true)" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1>Pagamento</h1><small>Recarga de saldo</small></div><div class="ab-r"><button type="button" class="ab-btn" onclick="fxFecharPixSaldo(false)" aria-label="Fechar">${ic('x', 20)}</button></div></div>
      <div class="body no-tab">
        <div class="note amber"><span>${ic('info', 18)}</span><span><b>Demonstração:</b> a recarga por Pix ainda não está ligada. Nenhuma cobrança foi gerada — não pague este código.</span></div>
        <div class="card mt12">
          <div class="kv"><span>Recarga de saldo</span><b id="fx-pix-valor-a">R$ 300,00</b></div>
          <div class="kv"><span>Taxa</span><b style="color:var(--ok)">Grátis</b></div>
          <div class="kv total"><span>Total</span><b id="fx-pix-valor-b">R$ 300,00</b></div>
        </div>
        <div class="sec"><h2>Como pagar</h2></div>
        <div class="opt active">${tile('qr', 'ok')}<div class="row-m"><b>Pix</b><small>Aprovação em segundos</small></div><span class="radio"></span></div>
        <div class="card mt16 center" style="padding:20px">
          <div style="position:relative;width:176px;height:176px;margin:0 auto;border-radius:18px;padding:12px;background:#fff;border:1px solid var(--line)">
            <svg viewBox="0 0 29 29" width="152" height="152" shape-rendering="crispEdges" style="opacity:.25">${(() => { let s = ''; for (let y = 0; y < 29; y++) for (let x = 0; x < 29; x++) { const f = (x < 8 && y < 8) || (x > 20 && y < 8) || (x < 8 && y > 20); const ring = f && ((x % 21 === 0 || x % 21 === 6 || y % 21 === 0 || y % 21 === 6) || ((x % 21) > 1 && (x % 21) < 5 && (y % 21) > 1 && (y % 21) < 5)); const r = !f && ((x * 7 + y * 13 + x * y) % 5 < 2); if (ring || r) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="#15121e"/>`; } return s; })()}</svg>
            <span class="bd bd-amber" style="position:absolute;left:50%;top:50%;translate:-50% -50%">Demonstração</span>
          </div>
          <div class="flex" style="justify-content:center;margin-top:14px;gap:6px"><span class="tiny muted">Expira em</span><b class="mono" style="color:var(--brand)">14:59</b></div>
          <div class="inp mt12" style="height:48px;opacity:.6"><span class="mono" style="font-size:12.5px;color:var(--muted);flex:1;text-align:left">Código Pix indisponível na demonstração</span>${ic('copy', 18)}</div>
        </div>
      </div>
      <div class="foot"><button type="button" class="btn btn-primary" onclick="fxFecharPixSaldo(false)">Voltar ao financeiro</button></div>
    </div>
  </div>`,
});

/* ---------- Notificações (visual do protótipo "notificacoes") ---------- */
screen({
  id: 'app-notificacoes', group: 'app', title: 'App · notificações',
  html: () => `<div class="scr">
    <div class="ab"><button type="button" class="ab-btn" onclick="fecharPainelNotificacoes()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1>Notificações</h1></div><div class="ab-r"><button type="button" class="ab-btn" onclick="marcarTodasNotificacoesLidas()" aria-label="Marcar todas como lidas">${ic('check', 20)}</button></div></div>
    <div class="body no-tab">
      <div class="seg" id="fx-notif-filtro">${[['todas', 'Todas'], ['rota', 'Rotas'], ['pag', 'Pagamentos']].map(([k, l], i) => `<button type="button" class="${i ? '' : 'active'}" onclick="fxFiltroNotif(this, '${k}')">${l}</button>`).join('')}</div>
      <div id="notificacoes-lista"></div>
    </div>
  </div>`,
});

/* ---------- Rastrear rotas (lista de rotas no estilo do protótipo; toque abre a rota ao vivo) ---------- */
screen({
  id: 'app-rastrear', group: 'app', title: 'App · rastrear rotas',
  html: () => `<div class="scr">
    <div class="ab"><button type="button" class="ab-btn" onclick="fecharModalRastrearRotas()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1>Rastrear</h1><small>Toque numa rota para acompanhar</small></div><div class="ab-r"><span class="ab-sp"></span></div></div>
    <div class="body no-tab"><div id="rastrear-rota-list"></div></div>
  </div>`,
});

/* ---------- Detalhe da rota (visual do protótipo; dados e ações reais) ---------- */
const kpiMini = (rot, id) => `<div class="card-flat" style="padding:12px"><small class="tiny muted">${rot}</small><b style="display:block;font-size:15px" id="${id}">--</b></div>`;
screen({
  id: 'app-rota-detalhe', group: 'app', title: 'App · detalhe da rota',
  html: () => `<div id="rota-detalhe-vazio" class="hidden">Sem detalhes</div>
  <div id="rota-detalhe-conteudo" class="scr">
    <!-- Visual do protótipo "Rota ao vivo" (loja-rota-andamento): mapa de fundo em meia tela + folha por cima.
         ESTÁTICO — backend pendente: o mapa é ilustrativo; o mapa real com o entregador fica na Rota ao vivo (botão "Ao vivo").
         Entregador, progresso, paradas, link de rastreio, WhatsApp e resumo são reais. -->
    <div class="map-full" style="height:52%">
      ${mapSVG({ h: 440, route: 'M50 380 C 80 330, 110 310, 150 290 S 210 250, 220 230', ahead: 'M220 230 C 250 200, 280 190, 300 175 S 330 140, 320 125', pts: [{ x: 50, y: 380, t: 'store' }, { x: 165, y: 280, n: 1 }, { x: 300, y: 175, n: 2 }, { x: 320, y: 125, n: 3 }], seed: 8 })}
    </div>
    <div class="ab ab-float"><button type="button" class="ab-btn" onclick="fecharModalDetalheRota()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"></div><div class="ab-r"><span class="ab-sp"></span></div></div>
    <span class="float-pill" style="top:64px;left:50%;translate:-50% 0;z-index:21;height:36px;font-size:13px;white-space:nowrap"><span class="mono">#<span id="rota-detalhe-id">--</span></span><span id="rota-detalhe-status" class="rota-main-status status-buscando">BUSCANDO</span></span>
    <div class="sheet-in" style="top:45%;overflow:auto;padding-bottom:34px;scrollbar-width:none">
      <div class="grab"></div>
      <div id="fx-rd-entregador"></div>
      <div id="rota-detalhe-coleta-aviso" class="note amber mt12" style="display:none;align-items:center;justify-content:space-between;gap:10px"><span>Informe este código ao entregador para liberar a retirada:</span><b class="mono" id="rota-detalhe-codigo-coleta" style="font-size:22px;letter-spacing:.12em">----</b></div>
      <div id="fx-rd-problemas"></div>
      <div id="fx-rd-prog"></div>
      <div class="sec"><h2>Paradas</h2><span class="tiny muted" id="rota-detalhe-page-info">0</span></div>
      <div id="rota-detalhe-page-wrap"></div>
      <div style="display:none"><span id="rota-detalhe-dots"></span><button type="button" id="rota-detalhe-prev"></button><button type="button" id="rota-detalhe-next"></button></div>
      <!-- Resumo da rota (redesign 2026-12-12): um card só; o cabeçalho mostra o total e abre os números. Dados reais. -->
      <div class="fx-rd-resumo-card mt16">
        <button type="button" class="fx-rd-resumo-cab" id="fx-rd-resumo-btn" onclick="fxRdResumo()" aria-expanded="false">
          <span class="fx-rd-resumo-tile">${ic('route', 20)}</span>
          <span class="grow" style="min-width:0;text-align:left"><b style="display:block;font-size:15px">Resumo da rota</b><small class="tiny muted" id="fx-rd-resumo-sub">--</small></span>
          <span style="text-align:right"><small class="tiny muted" style="display:block">Total</small><b id="fx-rd-resumo-total" style="font-size:17px;color:var(--brand)">--</b></span>
          <span class="fx-rd-resumo-chev">${ic('chevD', 18)}</span>
        </button>
        <div id="fx-rd-resumo" class="hidden"><div class="fx-rd-stats">${[['route','Distância','rota-detalhe-distancia'],['clock','Duração','rota-detalhe-duracao'],['pin','Paradas','rota-detalhe-paradas'],['wallet','Valor total','rota-detalhe-valor-total'],['box','Peso total','rota-detalhe-peso-total'],['box','Tamanho','rota-detalhe-tamanho-total']].map(([a,b,c]) => ((icone, rot, id) => `<div class="fx-rd-stat"><span class="fx-rd-stat-ic">${ic(icone, 16)}</span><small>${rot}</small><b id="${id}">--</b></div>`)(a,b,c)).join('')}</div></div>
      </div>
      <button type="button" id="rota-detalhe-delete-btn" class="btn btn-md btn-danger mt12" onclick="excluirRotaAtualComConfirmacao()">${ic('trash', 17)} Excluir rota</button>
    </div>
  </div>`,
});

/* ---------- Editar dados da conta e endereço (folhas no estilo do protótipo; mesmos ids e funções) ---------- */
const grpVeic = (html) => `<div class="perfil-veiculo-group" style="display:none">${html}</div>`;
screen({
  id: 'app-editar-perfil', group: 'app', title: 'App · editar dados da conta',
  html: () => `<div class="scrim" onclick="fecharModalPerfil()"></div>
  <div class="sheet fx-sheet-anim" id="sheet-perfil" style="max-height:92%">
    <div class="sheet-h"><h2 class="h-md">Dados da conta</h2><button type="button" class="ab-btn" onclick="fecharModalPerfil()" aria-label="Fechar">${ic('x', 18)}</button></div>
    <!-- LJ-9 (teste do dono 22/12): novo visual — cartão do perfil e campos em grupos. -->
    <div class="fx-perfil-topo">
      <div style="position:relative;cursor:pointer;flex:none" onclick="document.getElementById('input-foto').click()">
        <img id="edit-preview-img" src="img/avatar.png" alt="Foto" style="width:72px;height:72px;border-radius:30%;object-fit:cover;background:var(--surface-2)">
        <span style="position:absolute;right:-4px;bottom:-4px;width:28px;height:28px;border-radius:10px;background:var(--ink);color:var(--bg);display:grid;place-items:center;border:3px solid var(--surface)">${ic('camera', 13)}</span>
        <input type="file" id="input-foto" accept="image/*" style="display:none" onchange="previewImagem(this)">
      </div>
      <div style="min-width:0"><b id="fx-perfil-topo-nome">Sua conta</b><small id="fx-perfil-topo-tipo">Toque na foto para alterar</small></div>
    </div>
    <div class="fx-grupo"><div class="fx-grupo-t">Perfil</div>
    ${afld('Nome', { id: 'edit-nome', icon: 'user', ph: 'Seu nome' })}
    ${afld('Instagram', { id: 'edit-instagram', prefix: '@', ph: 'sualoja' })}
    </div>
    <div class="fx-grupo"><div class="fx-grupo-t">Contato</div>
    ${afld('WhatsApp', { id: 'edit-whatsapp', type: 'tel', prefix: '+55', ph: '(11) 98765-4321' })}
    ${afld('E-mail', { id: 'edit-email', type: 'email', icon: 'lock', ph: '—', extra: 'readonly tabindex="-1"' })}
    <p class="tiny muted" style="margin:-6px 2px 12px">O e-mail é usado para entrar e recuperar a senha. Para trocar, fale com o suporte.</p>
    </div>
    ${grpVeic(`<div class="fx-grupo"><div class="fx-grupo-t">Veículo e CNH</div>
    ${afld('CNH', { id: 'edit-cnh', icon: 'file', ph: 'Número da CNH' })}
    ${`<label class="fld"><span class="fld-l">Tipo de veículo</span><span class="inp">${ic('moto', 18)}<select id="edit-veiculo-tipo" style="flex:1;border:0;outline:0;background:none;font:inherit;font-size:16px;color:var(--ink)"><option value="" disabled selected>Selecione o tipo</option><option value="Bicicleta">Bicicleta</option><option value="Patinete">Patinete</option><option value="Scooter">Scooter</option><option value="Moto">Moto</option><option value="Carro">Carro</option><option value="Van">Van</option><option value="Caminhão">Caminhão</option></select></span></label>`}
    ${`<div class="fld-2">${afld('Marca', { id: 'edit-veiculo-marca', ph: 'Honda' })}${afld('Modelo', { id: 'edit-veiculo-modelo', ph: 'CG 160' })}</div>`}
    ${`<div class="fld-2">${afld('Ano', { id: 'edit-veiculo-ano', ph: '2024', extra: 'inputmode="numeric" maxlength="4"' })}${afld('Cor', { id: 'edit-veiculo-cor', ph: 'Preta' })}</div>`}
    ${afld('Placa', { id: 'edit-veiculo-placa', ph: 'AAA0A00' })}
    </div>`)}
    <button type="button" class="btn btn-primary mt8" onclick="salvarPerfil()">Salvar alterações</button>
  </div>`,
});
screen({
  id: 'app-editar-endereco', group: 'app', title: 'App · editar endereço',
  html: () => `<div class="scrim" onclick="fecharModalEndereco()"></div>
  <div class="sheet" style="max-height:92%">
    <div class="sheet-h"><h2 class="h-md">Meu endereço</h2><button type="button" class="ab-btn" onclick="fecharModalEndereco()" aria-label="Fechar">${ic('x', 18)}</button></div>
    <!-- LJ-9: mapa do endereço salvo + campos em grupos. -->
    <div class="card" style="padding:0;overflow:hidden;margin-bottom:12px">
      <div id="fx-end-mapa" style="height:130px;position:relative">${mapSVG({ h: 130, pts: [{ x: 195, y: 64, t: 'store' }], seed: 5 })}</div>
      <div style="padding:12px 14px"><b id="fx-end-resumo">Endereço</b><div class="tiny muted" id="fx-end-resumo-sub" style="margin-top:2px">Confira se o pino está no lugar certo</div></div>
    </div>
    <div class="fx-grupo"><div class="fx-grupo-t">Endereço</div>
    ${afld('CEP', { id: 'end-cep', type: 'tel', icon: 'pin', ph: '00000-000', extra: 'maxlength="9" oninput="fxMascaraCep(this)" onblur="buscarCEP(this.value)"' })}
    ${afld('Rua', { id: 'end-rua', ph: 'Nome da rua' })}
    <div class="fld-2">${afld('Número', { id: 'end-num', ph: '123' })}${afld('Complemento', { id: 'end-comp', ph: 'Apto, bloco, loja' })}</div>
    ${afld('Bairro', { id: 'end-bairro', ph: 'Bairro' })}
    <div class="fld-2">${afld('Cidade', { id: 'end-cidade', ph: 'Cidade', extra: 'readonly' })}${afld('UF', { id: 'end-uf', ph: 'UF', extra: 'readonly' })}</div>
    </div>
    <button type="button" class="btn btn-primary mt8" onclick="salvarEndereco()">Salvar endereço</button>
  </div>`,
});

/* ---------- Ajuda, Suporte, LGPD e Sobre (tela cheia no estilo do protótipo; conteúdo vem do app) ---------- */
screen({
  id: 'app-info-perfil', group: 'app', title: 'App · ajuda / suporte / LGPD / sobre',
  html: () => `<div class="scr">
    <div class="ab"><button type="button" class="ab-btn" onclick="fecharModalInfoPerfil()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1 id="info-perfil-title">Informações</h1></div><div class="ab-r"><span class="ab-sp"></span></div></div>
    <div class="body no-tab" id="info-perfil-body"></div>
  </div>`,
});

/* ---------- Ações do cliente (folha) e histórico do cliente (tela) ---------- */
screen({
  id: 'app-acoes-cliente', group: 'app', title: 'App · ações do cliente',
  html: () => `<div class="scrim" onclick="fecharModalAcoesCliente()"></div>
  <div class="sheet">
    <div class="sheet-h"><h2 class="h-md" id="cliente-actions-name">Cliente</h2><button type="button" class="ab-btn" onclick="fecharModalAcoesCliente()" aria-label="Fechar">${ic('x', 18)}</button></div>
    <div class="list">
      <button type="button" class="row fx-acc fx-btn-row" onclick="abrirHistoricoDoClienteAtual()">${tile('clock', 'brand')}<div class="row-m"><b>Ver histórico</b><small>Todos os pedidos deste cliente</small></div>${ic('chevR', 18)}</button>
      <button type="button" class="row fx-acc fx-btn-row" id="cliente-actions-convidar" onclick="convidarClienteAtualParaApp()">${tile('whats', 'ok')}<div class="row-m"><b>Convidar pro app</b><small>Ele acompanha as entregas pelo celular</small></div>${ic('chevR', 18)}</button>
      <button type="button" class="row fx-acc fx-btn-row" onclick="excluirClienteAtualComConfirmacao()">${tile('trash', 'danger')}<div class="row-m"><b style="color:var(--danger)">Excluir cliente</b><small>Remove o cadastro da sua lista</small></div></button>
    </div>
  </div>`,
});
screen({
  id: 'app-historico-cliente', group: 'app', title: 'App · histórico do cliente',
  html: () => `<div class="scr">
    <div class="ab"><button type="button" class="ab-btn" onclick="fecharModalHistorico()" aria-label="Voltar">${ic('chevL', 22)}</button><div class="ab-t"><h1 id="historico-title">Histórico</h1></div><div class="ab-r"><span class="ab-sp"></span></div></div>
    <div class="body no-tab"><div id="historico-list"></div></div>
  </div>`,
});

/* ---------- Perfil do entregador (protótipo "ent-perfil"; mesmos ids/funções do app) ---------- */
const rowEnt = (icon, tone, titulo, sub, onclick, direita = ic('chevR', 18), subId = '') =>
  `<div class="row fx-acc" onclick="${onclick}">${tile(icon, tone)}<div class="row-m"><b>${titulo}</b><small${subId ? ` id="${subId}"` : ''}>${sub}</small></div>${direita}</div>`;
screen({
  id: 'app-perfil-entregador', group: 'app', title: 'App · perfil do entregador',
  html: () => `
    <div class="hero mt12 center fx-pe-hero">
      <div style="display:inline-block;position:relative;cursor:pointer" onclick="abrirModalPerfil()">
        <img src="img/avatar.png" id="perfil-entregador-foto-display" alt="Foto" style="width:80px;height:80px;border-radius:30%;object-fit:cover;background:#ffffff14">
        <span class="fx-pe-cam">${ic('camera', 13)}</span>
      </div>
      <h1 class="h-md mt12" id="perfil-entregador-nome-display" style="color:#fff">Entregador</h1>
      <a class="fx-pe-insta" id="perfil-entregador-insta-display" href="#" target="_blank" rel="noopener noreferrer"></a>
      <div class="flex" style="justify-content:center;gap:8px;margin-top:8px;flex-wrap:wrap">
        <!-- ESTÁTICO — backend pendente: avaliação média do entregador (notas dos clientes). -->
        <span class="bd bd-glass" id="fx-pe-avaliacao">★ —</span>
        <span class="bd bd-glass" id="fx-pe-entregas">0 entregas</span>
        <!-- ESTÁTICO — backend pendente: nível do entregador (regra de níveis/recompensas). -->
        <span class="bd bd-glass" id="fx-pe-nivel">Nível —</span>
      </div>
    </div>
    <div class="card mt16 flex fx-pe-veic">${tile('moto', 'brand')}<div class="grow"><b id="fx-pe-veiculo">Cadastre seu veículo</b><div class="tiny muted" id="fx-pe-veiculo-sub">Marca, modelo, cor e placa</div></div><a class="link" onclick="abrirModalPerfil()">Editar</a></div>
    <div class="list mt12">
      ${rowEnt('shield', 'ok', 'Documentos', 'CNH, endereço e veículo', 'abrirModalDocumentosEntregador()', `<span class="status-chip" id="perfil-documentos-badge" style="display:none"></span>${ic('chevR', 18)}`, 'fx-pe-docs-sub')}
      ${rowEnt('key', 'amber', 'Chave Pix', 'Para receber seus saques', 'abrirPagamento()')}
      <!-- ESTÁTICO — backend pendente: área de atuação (região e raio onde o entregador quer rotas). -->
      ${rowEnt('pin', 'blue', 'Área de atuação', 'Defina sua região e raio', "fxEmBreve('Área de atuação')")}
      <div class="row">${tile('moon', 'ink')}<div class="row-m"><b>Tema escuro</b><small>Mapa noturno e telas escuras</small></div><span class="tg" data-fx-tema onclick="fxAlternarTema()"><i></i></span></div>
      ${rowEnt('help', 'brand', 'Central de ajuda', 'Perguntas frequentes', 'abrirAjuda()')}
    </div>
    <div class="sec"><h2>Conta e suporte</h2></div>
    <div class="list">
      ${rowEnt('user', 'brand', 'Dados da conta', 'Nome, foto, WhatsApp e veículo', 'abrirModalPerfil()')}
      ${rowEnt('pin', 'blue', 'Endereço', 'Onde você mora', 'abrirModalEndereco()')}
      ${rowEnt('chat', 'ok', 'Fale conosco', 'Abrir um chamado', 'abrirFaleConosco()')}
      ${rowEnt('shield', 'ink', 'Privacidade e LGPD', 'Seus dados', 'abrirPrivacidadeLgpd()')}
      ${rowEnt('info', 'brand', 'Sobre a Flech', 'Versão do app', 'abrirSobre()')}
    </div>
    <button type="button" class="btn btn-danger mt16" onclick="logoutReal()">${ic('logout', 18)} Sair</button>`,
});
