// Veículos 3D nos mapas: vistos de cima, com a frente virada para onde estão indo.
// As imagens são img/veiculos/{nome}-topo.webp, desenhadas com a frente para a direita (0 grau).
const TAM = { bicicleta: 48, patinete: 48, scooter: 48, moto: 50, carro: 42, van: 48, caminhao: 56 };
const graus = (r) => (r * 180) / Math.PI;
const parado = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

export const fxVeicTopo = (tipo) => { const n = window.FX.veicNome(tipo); return { src: `img/veiculos/${n}-topo.webp`, tam: TAM[n] }; };

/** Direção na tela (graus, sentido horário, 0 = direita) de um ponto do mapa até outro. */
export function fxRumo(de, para) {
    const x = (para.lng - de.lng) * Math.cos((de.lat * Math.PI) / 180);
    return graus(Math.atan2(de.lat - para.lat, x));
}

const imagens = new Map();
function imagem(src) {
    if (!imagens.has(src)) {
        imagens.set(src, new Promise((ok) => {
            const i = new Image();
            i.onload = () => ok(i);
            i.onerror = () => { imagens.delete(src); ok(null); };
            i.src = src;
        }));
    }
    return imagens.get(src);
}

/** Põe o veículo em cima de um pino do Google e o faz virar sozinho quando o pino anda. */
export async function fxVeiculoNoPino(gm, pino, tipo, rumo = 0) {
    const { src, tam } = fxVeicTopo(tipo);
    const img = await imagem(src);
    if (!img || !pino.getMap()) return false;
    pino.fxSemVeiculo?.(); // o mesmo mapa pode passar a mostrar outro entregador
    const folha = document.createElement('canvas');
    folha.width = folha.height = tam * 3; // nítido em tela de celular
    const c = folha.getContext('2d');
    const veic = new gm.Marker({ map: pino.getMap(), position: pino.getPosition(), clickable: false, zIndex: (pino.getZIndex() || 0) + 1, optimized: false });
    let atual = null, relogio = 0;
    const desenhar = (g) => {
        atual = g;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, folha.width, folha.height);
        c.translate(folha.width / 2, folha.height / 2);
        c.rotate((g * Math.PI) / 180);
        c.drawImage(img, -folha.width / 2, -folha.height / 2, folha.width, folha.height);
        veic.setIcon({ url: folha.toDataURL('image/png'), scaledSize: new gm.Size(tam, tam), anchor: new gm.Point(tam / 2, tam / 2) });
    };
    desenhar(rumo);
    const ouvintes = [pino.addListener('position_changed', () => veic.setPosition(pino.getPosition())), pino.addListener('map_changed', () => { if (!pino.getMap()) pino.fxSemVeiculo(); })];
    pino.fxSemVeiculo = () => { clearInterval(relogio); ouvintes.forEach((o) => o.remove()); veic.setMap(null); pino.fxSemVeiculo = null; };
    pino.fxVirar = (g) => {
        clearInterval(relogio);
        const de = atual, falta = ((g - de + 540) % 360) - 180; // sempre pelo lado mais curto
        if (Math.abs(falta) < 4) return;
        if (parado() || document.hidden) { desenhar(g); return; }
        let n = 0;
        relogio = setInterval(() => {
            n += 1;
            desenhar(de + falta * (1 - (1 - n / 10) ** 2));
            if (n >= 10) clearInterval(relogio);
        }, 45);
    };
    return true;
}
