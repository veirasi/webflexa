// Caminho até o cliente: quanto falta, quando chega e para que lado seguir, a partir da rota do Google e do GPS.
// Só contas, sem tela e sem rede. Não dá instrução de curva: para isso o entregador usa o Waze ou o Google Maps.
const RAD = Math.PI / 180;

/** Metros entre dois pontos {lat, lng}. */
export function fxMetros(a, b) {
    const x = (b.lng - a.lng) * Math.cos(((a.lat + b.lat) / 2) * RAD), y = b.lat - a.lat;
    return Math.hypot(x, y) * RAD * 6371000;
}
/** Direção de a até b em graus a partir do norte, sentido horário. */
export function fxNorte(a, b) {
    return (Math.atan2((b.lng - a.lng) * Math.cos(a.lat * RAD), b.lat - a.lat) / RAD + 360) % 360;
}
/** Linha compactada do Google -> pontos. */
export function fxLinhaPontos(txt) {
    const pts = [];
    let i = 0, lat = 0, lng = 0;
    const ler = () => {
        let r = 0, s = 0, b;
        do { b = txt.charCodeAt(i++) - 63; r |= (b & 31) << s; s += 5; } while (b >= 32 && i < txt.length);
        return r & 1 ? ~(r >> 1) : r >> 1;
    };
    while (i < txt.length) { lat += ler(); lng += ler(); pts.push({ lat: lat / 1e5, lng: lng / 1e5 }); }
    return pts;
}
export function fxCaminhoNovo(pontos, metros, seg) {
    const ate = [0]; // metros da linha até cada ponto
    for (let i = 1; i < pontos.length; i++) ate.push(ate[i - 1] + fxMetros(pontos[i - 1], pontos[i]));
    const total = ate[ate.length - 1];
    return { pontos, ate, total, escala: total > 0 && metros > 0 ? metros / total : 1, metros: metros || total, seg };
}
const noPonto = (c, m) => {
    let i = c.ate.findIndex((x) => x >= m);
    if (i < 0) i = c.ate.length - 1;
    if (i === 0) return c.pontos[0];
    const f = (m - c.ate[i - 1]) / ((c.ate[i] - c.ate[i - 1]) || 1), a = c.pontos[i - 1], b = c.pontos[i];
    return { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f };
};
/** Onde o entregador está na linha. desvio = metros fora dela; rumo = para onde ela segue logo à frente. */
export function fxCaminhoOnde(c, pos, jaAndou = 0) {
    const kx = Math.cos(pos.lat * RAD);
    let melhor = { desvio: Infinity, m: 0, nota: Infinity };
    for (let i = 1; i < c.pontos.length; i++) {
        const a = c.pontos[i - 1], b = c.pontos[i];
        const dx = (b.lng - a.lng) * kx, dy = b.lat - a.lat, d2 = dx * dx + dy * dy;
        const f = d2 ? Math.min(1, Math.max(0, ((pos.lng - a.lng) * kx * dx + (pos.lat - a.lat) * dy) / d2)) : 0;
        const desvio = fxMetros(pos, { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f });
        const m = c.ate[i - 1] + (c.ate[i] - c.ate[i - 1]) * f;
        // Ida e volta pela mesma rua: na dúvida, fica no trecho que ainda falta.
        const nota = desvio + (m < jaAndou - 40 ? 60 : 0);
        if (nota < melhor.nota - 0.5) melhor = { desvio, m, nota };
    }
    const falta = Math.max(0, (c.total - melhor.m) * c.escala);
    const frente = noPonto(c, Math.min(c.total, melhor.m + 35));
    const base = melhor.desvio > 25 ? pos : noPonto(c, melhor.m);
    return { desvio: melhor.desvio, andou: melhor.m, falta, seg: c.metros > 0 ? (c.seg * falta) / c.metros : 0, rumo: fxMetros(base, frente) > 2 ? fxNorte(base, frente) : null };
}
export const fxFaltaTxt = (m) => (m < 40 ? 'Chegando' : m < 995 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
