// ===== [MÍDIA DOS ANÚNCIOS: CONVERSÃO DE VÍDEO E LIMPEZA] (2026-12-28) =====
// O vídeo original sobe para originais/{uid}/ e sai daqui como MP4 leve (720p) e uma capa em
// anuncios/{uid}/pronto/, onde só o servidor grava. O original é apagado no fim, dando certo ou não.
const { execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const VIDEO_MAX_SEG = 31;
const VIDEO_MAX_BYTES = 100 * 1024 * 1024;
const VIDEOS_POR_DIA = 20;
const DIA = 864e5;

class ErroMidia extends Error { constructor(motivo) { super(motivo); this.motivo = motivo; } }

function ffmpeg(args, tempo) {
  return new Promise((ok) => {
    // env vazio: o conversor lê arquivo de terceiros e não precisa conhecer nada do servidor.
    execFile(require('ffmpeg-static'), ['-hide_banner', '-nostdin', '-protocol_whitelist', 'file', ...args], { timeout: tempo, killSignal: 'SIGKILL', maxBuffer: 8 * 1024 * 1024, env: {}, windowsHide: true },
      (erro, _saida, texto) => ok({ erro, texto: String(texto || '') }));
  });
}
function lerDuracao(texto) {
  const m = texto.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
}
// O formato vem do conteúdo, não do nome: só MP4/MOV e WebM. Evita listas e formatos que
// fariam o conversor abrir outros arquivos.
function formatoDoArquivo(arquivo) {
  const b = Buffer.alloc(12);
  const fd = fs.openSync(arquivo, 'r');
  try { fs.readSync(fd, b, 0, 12, 0); } finally { fs.closeSync(fd); }
  if (['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'].includes(b.toString('latin1', 4, 8))) return 'mov';
  if (b.readUInt32BE(0) === 0x1a45dfa3) return 'matroska';
  return '';
}

async function converterVideo(entrada, pasta) {
  const formato = formatoDoArquivo(entrada);
  if (!formato) throw new ErroMidia('formato');
  const origem = ['-f', formato, '-i', entrada];
  const info = (await ffmpeg(origem, 20000)).texto;
  const linha = (info.match(/Stream #.*Video:.*/) || [''])[0];
  if (!linha) throw new ErroMidia('formato');
  if (lerDuracao(info) > VIDEO_MAX_SEG) throw new ErroMidia('longo');

  const video = path.join(pasta, 'video.mp4');
  const capa = path.join(pasta, 'capa.jpg');
  // Lado menor até 720, sem aumentar vídeo pequeno e sempre com medida par.
  const tamanho = "scale=w='if(gt(iw,ih),-2,trunc(min(720,iw)/2)*2)':h='if(gt(iw,ih),trunc(min(720,ih)/2)*2,-2)'";
  // iPhone grava em HDR: sem este ajuste as cores ficam lavadas.
  const hdr = 'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv';
  const converter = (filtro) => ffmpeg([...origem, '-y', '-t', String(VIDEO_MAX_SEG + 1), '-map', '0:v:0', '-map', '0:a:0?', '-map_metadata', '-1', '-map_chapters', '-1', '-sn', '-dn',
    '-vf', filtro, '-fpsmax', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-profile:v', 'main', '-crf', '26', '-maxrate', '1300k', '-bufsize', '2600k', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '96k', '-ac', '2', '-movflags', '+faststart', video], 200000);
  let r = await converter(/smpte2084|arib-std-b67/.test(linha) ? `${tamanho},${hdr},format=yuv420p` : `${tamanho},format=yuv420p`);
  if (r.erro && /smpte2084|arib-std-b67/.test(linha)) r = await converter(`${tamanho},format=yuv420p`);
  if (r.erro) throw new ErroMidia(r.erro.killed ? 'demorou' : 'formato');

  const duracao = lerDuracao((await ffmpeg(['-i', video], 20000)).texto);
  if (duracao > VIDEO_MAX_SEG) throw new ErroMidia('longo');
  if (!(duracao > 0.9)) throw new ErroMidia('curto');
  const c = await ffmpeg(['-y', '-ss', String(Math.min(0.6, duracao / 2)), '-i', video, '-frames:v', '1', '-q:v', '4', capa], 30000);
  if (c.erro || !fs.existsSync(capa)) throw new ErroMidia('formato');
  return { video, capa, duracao: Math.max(1, Math.round(duracao)) };
}

async function guardar(bucket, origem, destino, contentType) {
  const token = crypto.randomUUID();
  await bucket.upload(origem, { destination: destino, resumable: false, metadata: { contentType, cacheControl: 'public, max-age=2592000', metadata: { firebaseStorageDownloadTokens: token } } });
  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(destino)}?alt=media&token=${token}`;
}

async function prepararVideo({ db, bucket, uid, arquivo }) {
  if (!['loja', 'master'].includes((await db.ref(`usuarios/${uid}/tipo`).once('value')).val())) throw new ErroMidia('sem_permissao');
  // Só um arquivo da própria pasta, sem subpastas.
  const inicio = `originais/${uid}/`;
  if (typeof arquivo !== 'string' || !arquivo.startsWith(inicio) || !/^[\w-]{5,80}\.(mp4|mov|webm)$/.test(arquivo.slice(inicio.length))) throw new ErroMidia('invalido');
  const original = bucket.file(arquivo);
  let pasta = '';
  try {
    const [meta] = await original.getMetadata().catch(() => { throw new ErroMidia('invalido'); });
    if (Number(meta.size) > VIDEO_MAX_BYTES) throw new ErroMidia('grande');
    const hoje = new Date().toISOString().slice(0, 10);
    const uso = await db.ref(`midiaUso/${uid}`).transaction((x) => (x?.dia !== hoje ? { dia: hoje, n: 1 } : x.n >= VIDEOS_POR_DIA ? undefined : { dia: hoje, n: x.n + 1 }));
    if (!uso.committed) throw new ErroMidia('limite');
    pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'video-'));
    const entrada = path.join(pasta, 'original');
    await original.download({ destination: entrada });
    const r = await converterVideo(entrada, pasta);
    const base = `anuncios/${uid}/pronto/${crypto.randomUUID()}`;
    const imagemUrl = await guardar(bucket, r.capa, `${base}.jpg`, 'image/jpeg');
    const videoUrl = await guardar(bucket, r.video, `${base}.mp4`, 'video/mp4');
    return { videoUrl, imagemUrl, duracao: r.duracao };
  } finally {
    if (pasta) fs.rmSync(pasta, { recursive: true, force: true });
    await original.delete({ ignoreNotFound: true }).catch(() => {});
  }
}

function caminhoDaUrl(url, nomeBucket) {
  const m = String(url || '').match(/^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/([^/]+)\/o\/([^?#]+)/);
  if (!m || m[1] !== nomeBucket) return '';
  try { return decodeURIComponent(m[2]); } catch (e) { return ''; }
}
// Roda todo dia. Fica o que está em anúncio cadastrado, em análise, ou a capa de um negado recente.
// O resto com mais de 24 h sai: negados, cancelados, excluídos e envios abandonados.
// Qualquer falha de leitura interrompe tudo antes de apagar.
async function limparMidia({ db, bucket, agora = Date.now() }) {
  const [banners, pedidos] = await Promise.all(['banners', 'anunciosPedidos'].map(async (n) => (await db.ref(n).once('value')).val() || {}));
  const usados = new Set();
  const marcar = (...urls) => urls.forEach((u) => { const c = caminhoDaUrl(u, bucket.name); if (c) usados.add(c); });
  const tudo = (x) => marcar(x?.imagemUrl, x?.videoUrl, ...Object.values(x?.imagens || {}));
  Object.values(banners).forEach(tudo);
  const velhos = {};
  Object.entries(pedidos).forEach(([id, x]) => {
    if (x?.status === 'analise') tudo(x);
    else if (agora - Number(x?.criadoEm || 0) > 30 * DIA) velhos[id] = null;
    else if (x.status === 'negado') marcar(x.imagemUrl);
  });
  let apagados = 0;
  for (const prefix of ['anuncios/', 'originais/']) {
    const [arquivos] = await bucket.getFiles({ prefix });
    for (const f of arquivos) {
      const criado = Date.parse(f.metadata?.timeCreated || '');
      if (usados.has(f.name) || !(agora - criado > DIA)) continue;
      await f.delete({ ignoreNotFound: true });
      apagados += 1;
    }
  }
  if (Object.keys(velhos).length) await db.ref('anunciosPedidos').update(velhos);
  return { apagados, pedidosAntigos: Object.keys(velhos).length };
}

module.exports = { prepararVideo, limparMidia, converterVideo, ErroMidia };
