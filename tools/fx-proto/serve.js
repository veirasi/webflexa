// Servidor local para testar o app (redesign) no computador e no celular na mesma rede Wi-Fi.
// Uso: node tools/fx-proto/serve.js [porta]   (padrão 5500)
// O endereço do celular muda quando o PC troca de Wi-Fi. Para consultar a qualquer hora:
//   - abra http://localhost:5500/celular no PC, ou
//   - olhe este terminal (ele avisa sozinho quando o endereço muda).
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.resolve(__dirname, '..', '..');
const port = Number(process.argv[2] || process.env.PORT || 5500);
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

// IPs da rede local (ignora VPN/WARP e adaptadores virtuais, que o celular não alcança).
function enderecosCelular() {
  return Object.entries(os.networkInterfaces())
    .filter(([nome]) => !/warp|vethernet|virtual|vmware|vbox|loopback|tailscale|zerotier/i.test(nome))
    .flatMap(([, lista]) => lista || [])
    .filter((i) => i && i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.'))
    .map((i) => 'http://' + i.address + ':' + port);
}

function paginaCelular() {
  const urls = enderecosCelular();
  const itens = urls.length
    ? urls.map((u) => `<a href="${u}">${u}</a>`).join('')
    : '<p>Nenhuma rede Wi-Fi encontrada. Conecte o PC ao Wi-Fi.</p>';
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Flech · abrir no celular</title>
<style>body{font-family:system-ui,sans-serif;background:#f4f4f8;color:#14141f;display:grid;place-items:center;min-height:100vh;margin:0}
main{background:#fff;border-radius:24px;padding:28px;max-width:440px;box-shadow:0 10px 40px -20px #0003}
h1{font-size:20px;margin:0 0 6px}p{color:#555;font-size:15px;line-height:1.5;margin:0 0 16px}
a{display:block;font:600 20px ui-monospace,monospace;color:#6d3df5;background:#f1ecff;border-radius:14px;padding:14px 16px;margin-bottom:10px;text-decoration:none;word-break:break-all}
small{color:#888}</style></head><body><main><h1>Abrir o Flech no celular</h1>
<p>Com o celular no <b>mesmo Wi-Fi</b> do computador, digite no navegador do celular:</p>${itens}
<small>Se trocar de Wi-Fi, recarregue esta página para ver o endereço novo.</small></main></body></html>`;
}

http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/celular' || p === '/celular/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(paginaCelular());
  }
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, path.normalize(p));
  if (!f.startsWith(root) || f.includes(`${path.sep}.git${path.sep}`)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': (types[path.extname(f).toLowerCase()] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, '0.0.0.0', () => {
  console.log('Flech (redesign) rodando:');
  console.log('  No computador: http://localhost:' + port);
  console.log('  Endereço do celular a qualquer hora: http://localhost:' + port + '/celular');
  let ultimo = '';
  const mostrar = () => {
    const urls = enderecosCelular();
    const chave = urls.join(' ');
    if (chave === ultimo) return;
    ultimo = chave;
    if (!urls.length) console.log('  [' + new Date().toLocaleTimeString('pt-BR') + '] Sem Wi-Fi no momento.');
    urls.forEach((u) => console.log('  [' + new Date().toLocaleTimeString('pt-BR') + '] No celular (mesmo Wi-Fi): ' + u));
  };
  mostrar();
  setInterval(mostrar, 5000); // avisa quando o PC muda de rede
  console.log('Deixe esta janela aberta enquanto testa.');
});
