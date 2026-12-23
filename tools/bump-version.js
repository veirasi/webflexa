// Troca o ?v= de app.js, fx-ui.js e fx-proto.css no index.html a cada build,
// para o navegador nunca usar uma versão antiga guardada (teste do dono 23/12:
// correções no app.js não apareciam porque o ?v= só mudava no build do visual).
const fs = require('fs');
const path = require('path');
const arq = path.join(__dirname, '..', 'index.html');
const ver = Date.now().toString(36);
const html = fs.readFileSync(arq, 'utf8')
  .replace(/src="fx-ui\.js(\?v=[^"]*)?"/, `src="fx-ui.js?v=${ver}"`)
  .replace(/src="app\.js(\?v=[^"]*)?"/, `src="app.js?v=${ver}"`)
  .replace(/href="fx-proto\.css(\?v=[^"]*)?"/, `href="fx-proto.css?v=${ver}"`);
fs.writeFileSync(arq, html);
console.log('versão dos arquivos:', ver);
