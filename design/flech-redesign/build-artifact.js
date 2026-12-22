// Gera um único HTML (CSS e JS embutidos) para publicar o protótipo num link permanente.
// Uso: node build-artifact.js  →  dist/flech-prototipo.html
const fs = require('fs'), path = require('path');
const root = __dirname, read = p => fs.readFileSync(path.join(root, p), 'utf8');
const index = read('index.html');
const css = (index.match(/href="([^"]+\.css)"/g) || []).map(m => m.slice(6, -1)).map(read).join('\n');
const scripts = (index.match(/<script src="([^"]+)"><\/script>/g) || []).map(m => m.match(/src="([^"]+)"/)[1]);
const js = scripts.map(p => `/* ${p} */\n` + read(p)).join('\n;\n');
if (/<\/script/i.test(js)) throw new Error('JS contém </script>');
const shell = index.slice(index.indexOf('<body>') + 6, index.indexOf('<script'));
const out = `<title>Flech Redesign</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700;800&family=Geist+Mono:wght@500;600;700&display=swap" rel="stylesheet">
<style>
${css}
</style>
${shell}
<script>
${js}
</script>
`;
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'flech-prototipo.html'), out);
console.log('dist/flech-prototipo.html', (out.length / 1024).toFixed(0) + ' KB', scripts.length + ' scripts');
