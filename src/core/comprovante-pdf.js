// Comprovante de saque em PDF (2026-12-26). Gerado aqui mesmo, sem biblioteca: uma página A4,
// texto de verdade (dá para copiar o ID da transação) e fontes padrão do leitor de PDF.
const LARG = '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number);
const ESPECIAIS = { '—': '\x97', '–': '\x96', '•': '\x95', '“': '\x93', '”': '\x94', '‘': '\x91', '’': '\x92', '…': '\x85', '€': '\x80' };

function limpar(t) {
    return [...String(t ?? '').normalize('NFC').replace(/\s+/g, ' ')].map((c) => ESPECIAIS[c] || (c >= ' ' && c <= '~') || (c >= '\x80' && c <= '\xff') ? ESPECIAIS[c] || c : '').join('').trim();
}
export function larguraTexto(t, tam, negrito = false) {
    const base = String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let soma = 0;
    for (const c of base) soma += LARG[c.charCodeAt(0) - 32] ?? 556;
    return (soma * tam / 1000) * (negrito ? 1.07 : 1);
}
// Quebra em linhas; palavra maior que a linha (chave aleatória, ID) é cortada no meio.
export function quebrarTexto(t, tam, max, negrito = false) {
    const linhas = []; let atual = '';
    for (let p of limpar(t).split(' ')) {
        const junto = atual ? `${atual} ${p}` : p;
        if (larguraTexto(junto, tam, negrito) <= max) { atual = junto; continue; }
        if (atual) linhas.push(atual);
        while (larguraTexto(p, tam, negrito) > max) {
            let n = p.length;
            while (n > 1 && larguraTexto(p.slice(0, n), tam, negrito) > max) n -= 1;
            linhas.push(p.slice(0, n)); p = p.slice(n);
        }
        atual = p;
    }
    if (atual) linhas.push(atual);
    return linhas;
}

// Ícone oficial (img/flech-kit/icone/icone-flech.svg) em vetor: nítido em qualquer zoom.
// x e topo são o canto superior esquerdo em pontos do PDF (que conta de baixo para cima).
function iconeFlech(x, topo, tam) {
    const K = 0.5523; const n = (v) => +v.toFixed(3);
    const elipse = (cx, cy, rx, ry) => `${n(cx + rx)} ${cy} m ${[[rx, ry * K, rx * K, ry, 0, ry], [-rx * K, ry, -rx, ry * K, -rx, 0], [-rx, -ry * K, -rx * K, -ry, 0, -ry], [rx * K, -ry, rx, -ry * K, rx, 0]].map((c) => c.map((v, i) => n(v + (i % 2 ? cy : cx))).join(' ') + ' c').join(' ')} h`;
    const poli = (pts) => pts.map(([a, b], i) => `${a} ${b} ${i ? 'l' : 'm'}`).join(' ') + ' h';
    const T = 1024; const R = 230; const r = n(R * (1 - K));
    const e = tam / T;
    return [
        'q', `${e.toFixed(5)} 0 0 ${(-e).toFixed(5)} ${x} ${topo} cm`,
        `0.180 0.231 1 rg ${R} 0 m ${T - R} 0 l ${T - r} 0 ${T} ${r} ${T} ${R} c ${T} ${T - R} l ${T} ${T - r} ${T - r} ${T} ${T - R} ${T} c ${R} ${T} l ${r} ${T} 0 ${T - r} 0 ${T - R} c 0 ${R} l 0 ${r} ${r} 0 ${R} 0 c h f`,
        '7.51 0 0 7.51 136.5 144 cm 1 0.690 0.125 RG 1 0.690 0.125 rg',
        `4 w ${elipse(70, 80, 20, 6.5)} S`,
        '1 1 1 RG 7 w 22 20 m 71 81.2 l S',
        `1 1 1 rg ${elipse(70, 80, 8.5, 3.6)} f`,
        '1 0.690 0.125 RG 1 0.690 0.125 rg 2 w 1 j',
        `${poli([[39.73, 36.56], [42.07, 21.88], [33.32, 10.94], [28.48, 22.5]])} B`,
        `${poli([[34.27, 40.94], [19.43, 40], [10.68, 29.06], [23.02, 26.88]])} B`,
        'Q',
    ].join('\n');
}

// d: { titulo, rotuloValor, valor, selo, protocolo, secoes: [[título, [[rótulo, valor], ...]], ...], rodape, emitido }
export function gerarComprovantePdf(d) {
    const L = 595; const A = 842; const M = 56; let ops = []; const paginas = [ops];
    const cor = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
    const ret = (x, y, w, h, c) => ops.push(`${cor(c)} rg ${x} ${(A - y - h).toFixed(1)} ${w} ${h} re f`);
    const txt = (t, x, y, tam, c, neg) => ops.push(`BT /${neg ? 'F2' : 'F1'} ${tam} Tf ${cor(c)} rg ${x.toFixed(1)} ${(A - y).toFixed(1)} Td (${limpar(t).replace(/[\\()]/g, '\\$&')}) Tj ET`);
    const dir = (t, y, tam, c, neg) => txt(t, L - M - larguraTexto(limpar(t), tam, neg), y, tam, c, neg);

    ret(0, 0, L, 104, '#17122b'); ret(0, 104, L, 4, '#7c3aed');
    ops.push(iconeFlech(M, A - 30, 44));
    txt('flech', M + 56, 61, 28, '#ffffff', true);
    dir(d.titulo || 'Comprovante de saque', 56, 14, '#ffffff', true);
    dir(d.protocolo || '', 74, 10, '#c9c1e8');

    txt(d.rotuloValor || 'Valor pago', M, 150, 11, '#6b6580');
    txt(d.valor, M, 184, 32, '#17122b', true);
    if (d.selo) dir(d.selo, 180, 12, '#0f8a5a', true);

    let y = 222;
    const novaPagina = () => { ops = []; paginas.push(ops); y = 72; };
    (d.secoes || []).forEach(([titulo, itens]) => {
        const visiveis = itens.filter(([, v]) => limpar(v));
        if (!visiveis.length) return;
        if (y > 660) novaPagina();
        txt(titulo, M, y, 13, '#7c3aed', true);
        ret(M, y + 9, L - 2 * M, 0.8, '#e4e0f0');
        y += 30;
        visiveis.forEach(([rot, val]) => {
            if (y > 730) novaPagina();
            txt(rot, M, y, 10.5, '#6b6580');
            const linhas = quebrarTexto(val, 11, L - M - 210, true);
            linhas.forEach((l, i) => txt(l, 210, y + i * 14, 11, '#17122b', true));
            y += Math.max(1, linhas.length) * 14 + 8;
        });
        y += 16;
    });
    ret(M, 752, L - 2 * M, 0.8, '#e4e0f0');
    quebrarTexto(d.rodape || '', 9.5, L - 2 * M).forEach((l, i) => txt(l, M, 770 + i * 13, 9.5, '#6b6580'));
    if (d.emitido) txt(d.emitido, M, 814, 9, '#8f89a3');

    // 1 catálogo, 2 páginas, 3 e 4 fontes, 5 informações; depois um par (página, conteúdo) por folha.
    const objs = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        `<< /Type /Pages /Kids [${paginas.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] /Count ${paginas.length} >>`,
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
        `<< /Title (${limpar(d.titulo || 'Comprovante de saque').replace(/[\\()]/g, '\\$&')}) /Producer (Flech) >>`,
    ];
    paginas.forEach((pg, i) => {
        const conteudo = pg.join('\n');
        objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${L} ${A}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`);
        objs.push(`<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`);
    });
    let pdf = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const pos = [];
    objs.forEach((o, i) => { pos.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = pdf.length;
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${pos.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return Uint8Array.from(pdf, (c) => c.charCodeAt(0));
}
