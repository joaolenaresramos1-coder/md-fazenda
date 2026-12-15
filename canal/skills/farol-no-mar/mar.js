// mar.js: motor da cena "pôr do sol no mar, com farol". Tudo é código: nenhuma imagem externa.
// O mundo tem 1920x1080 unidades; draw(canvas, o) escala para o tamanho do canvas.
// Determinístico: mesma seed + mesmo tempo = mesmo frame.
//
// Camadas, de trás para frente:
//  1 céu (gradiente + sol)        2 nuvens (iluminadas pelo sol)   3 morros distantes (névoa)
//  4 mar (reflexo calculado por pixel + brilho do sol)             5 rochedo no mar + veleiro
//  6 penhasco com farol e casa    7 primeiro plano (morro, pedras, capim, flores)
// Depois: raios de luz, gaivotas, partículas, bloom, cor, vinheta e grão.

function rng(seed) {
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const Mar = (() => {
  const W = 1920, H = 1080, HOR = 612, M = 140;     // M = margem lateral (para a câmera andar)
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;

  // ---------- ruído (value noise + fbm) ----------
  const PERM = new Uint8Array(512), VAL = new Float32Array(256);
  { const r = rng(7), p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
    for (let i = 0; i < 256; i++) VAL[i] = r(); }
  function vn(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), X = xi & 255, Y = yi & 255;
    const a = VAL[PERM[PERM[X] + Y]], b = VAL[PERM[PERM[X + 1] + Y]];
    const c = VAL[PERM[PERM[X] + Y + 1]], d = VAL[PERM[PERM[X + 1] + Y + 1]];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct = 5) {
    let s = 0, a = 0.5, n = 0;
    for (let i = 0; i < oct; i++) { s += a * vn(x, y); n += a; const nx = x * 1.6 - y * 1.2 + 17.3; y = x * 1.2 + y * 1.6 + 9.1; x = nx; a *= 0.5; }
    return s / n;
  }
  function offscreen(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------- paletas: pôr do sol e lua cheia (mesma cena, outra luz) ----------
  const PAL = {
    sol: {
      nome: 'sol', astro: { x: 1250, y: 552, r: 40 },
      stops: [[0, [20, 22, 62]], [0.28, [52, 44, 112]], [0.52, [140, 74, 128]], [0.72, [222, 108, 102]], [0.86, [250, 140, 96]], [0.95, [255, 176, 116]], [1.0, [255, 200, 140]]],
      frio: [64, 50, 118], glow: [[255, 140, 70, 0.3], [255, 210, 140, 0.22], [255, 245, 215, 0.22]], disco: [255, 246, 214],
      nSomb: [[56, 42, 98], [130, 68, 118]], nLuz: [[255, 132, 100], [255, 200, 140]], nBorda: [255, 215, 150], nPlano: [160, 104, 140],
      luz3: [1.75, 1.02, 0.62], ceu3: [0.3, 0.24, 0.48], mar3: [0.42, 0.24, 0.2], rim: [255, 172, 108], espec: [255, 220, 170], nev: [200, 118, 128],
      serras: ['rgb(214,132,128)', 'rgb(170,98,118)', 'rgba(255,190,130,.8)', 'rgb(98,58,104)', 'rgba(255,170,110,.95)', 'rgb(150,90,118)'],
      facho: [255, 214, 160], fachos: 16, coluna: [[255, 196, 120, 0.45], [255, 150, 90, 0.18]], cint: [255, 226, 170], traco: [255, 170, 170],
      vela: [[250, 176, 120], [176, 92, 96]], torre: ['#cdbcc6', '#5f4f74', '#ffd6a8'], faixa: ['#a8424c', '#4a2440', '#ff8a5c'], cupula: ['#8a2f3c', '#3a1c30', '#ff8a5c'],
      parede: '#4a3a5c', telhado: '#5a2232', petala: [[150, 116, 150], [255, 226, 214]], ouro: '#ffbf4a', espuma: [255, 214, 206], facho2: 1, gaivotas: true, estrelas: 0, poeira: [255, 214, 150],
    },
    lua: {
      nome: 'lua', astro: { x: 1250, y: 470, r: 34 },
      stops: [[0, [5, 8, 24]], [0.35, [10, 18, 44]], [0.65, [20, 36, 74]], [0.85, [32, 58, 100]], [0.95, [44, 76, 120]], [1.0, [56, 88, 130]]],
      frio: [6, 10, 30], glow: [[80, 110, 165, 0.45], [160, 190, 230, 0.32], [230, 240, 255, 0.4]], disco: [240, 244, 252],
      nSomb: [[12, 18, 40], [26, 36, 68]], nLuz: [[96, 118, 160], [196, 212, 238]], nBorda: [220, 232, 255], nPlano: [60, 74, 110],
      luz3: [0.62, 0.74, 0.98], ceu3: [0.16, 0.2, 0.34], mar3: [0.12, 0.16, 0.26], rim: [176, 204, 255], espec: [200, 222, 255], nev: [36, 56, 96],
      serras: ['rgb(40,60,100)', 'rgb(30,46,82)', 'rgba(170,200,240,.55)', 'rgb(16,24,50)', 'rgba(170,200,245,.8)', 'rgb(34,50,88)'],
      facho: [200, 220, 255], fachos: 0, coluna: [[200, 220, 255, 0.34], [140, 170, 230, 0.14]], cint: [220, 234, 255], traco: [150, 180, 230],
      vela: [[150, 166, 204], [62, 72, 112]], torre: ['#8c9abd', '#28314f', '#c4d2f0'], faixa: ['#6e2c40', '#2a1830', '#a6b2da'], cupula: ['#4a2236', '#1a1224', '#a6b2da'],
      parede: '#222a46', telhado: '#2c1a2c', petala: [[70, 82, 120], [196, 210, 236]], ouro: '#b8a46a', espuma: [196, 212, 240], facho2: 1.6, gaivotas: false, estrelas: 1, poeira: [255, 222, 130],
    },
  };
  let P = PAL.sol;
  const SUN = { ...P.astro };            // o "astro": sol ou lua (mesmo papel na cena)
  const cor = (c, a) => a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  // ---------- 1. céu ----------
  function corCeu(x, y) {
    const v = clamp(y / HOR, 0, 1);
    const ST = P.stops; let k = 0; while (k < ST.length - 2 && v > ST[k + 1][0]) k++;
    const [v0, c0] = ST[k], [v1, c1] = ST[k + 1], f = smooth(0, 1, (v - v0) / (v1 - v0));
    let r = mix(c0[0], c1[0], f), g = mix(c0[1], c1[1], f), b = mix(c0[2], c1[2], f);
    const frio = Math.min(1, Math.abs(x - SUN.x) / W) * 0.45 * (1 - v * 0.55);  // longe do sol: mais frio
    r = mix(r, P.frio[0], frio); g = mix(g, P.frio[1], frio); b = mix(b, P.frio[2], frio);
    if (!X.halo) return [r, g, b];                                 // só o degradê
    const d = Math.hypot(x - SUN.x, (y - SUN.y) * 1.3);
    const [G1, G2, G3] = P.glow, g1 = G1[3] * Math.exp(-d / 380), g2 = G2[3] * Math.exp(-d / 110), g3 = G3[3] * Math.exp(-d / 52);
    r += G1[0] * g1 + G2[0] * g2 + G3[0] * g3; g += G1[1] * g1 + G2[1] * g2 + G3[1] * g3; b += G1[2] * g1 + G2[2] * g2 + G3[2] * g3;
    const dd = Math.hypot(x - SUN.x, y - SUN.y), disco = smooth(SUN.r + 1, SUN.r - 1, dd);
    let mares = 1;                                                   // lua: manchas (mares) suaves
    if (P.estrelas && disco > 0) mares = 1 - 0.16 * smooth(0.45, 0.62, fbm((x - SUN.x) * 0.06 + 40, (y - SUN.y) * 0.06, 3)) - 0.06 * (dd / SUN.r);
    return [mix(r, P.disco[0] * mares, disco), mix(g, P.disco[1] * mares, disco), mix(b, P.disco[2] * mares, disco)];
  }

  // ---------- 2. nuvens: densidade ----------
  const CUM = [
    { base: 440, s: 0, b: [[1480, 330, 230, 110], [1650, 250, 190, 140], [1810, 320, 230, 120], [1370, 395, 150, 55], [1570, 160, 120, 90], [1980, 220, 200, 170], [1720, 420, 160, 40]] },
    { base: 400, s: 31, b: [[230, 215, 240, 140], [410, 125, 150, 110], [80, 320, 250, 90], [580, 300, 200, 75], [-60, 150, 210, 170], [300, 60, 130, 70]] },
  ];
  const STR = [
    { y: 520, h: 5, w: 4, x0: 900, x1: 2050, p: 1.0 }, { y: 566, h: 3.2, w: 2, x0: 1060, x1: 1640, p: 2.3 },
    { y: 474, h: 9, w: 7, x0: 260, x1: 1180, p: 4.0 }, { y: 592, h: 2.4, w: 2, x0: 1320, x1: 2060, p: 5.1 },
    { y: 432, h: 7, w: 9, x0: 700, x1: 1300, p: 6.6 },
  ];
  function dens(x, y, oct) {
    let best = -9;
    for (const g of CUM) {
      let e = -9;
      for (const b of g.b) { const dx = (x - b[0]) / b[2], dy = (y - b[1]) / b[3], v = 1 - dx * dx - dy * dy; if (v > e) e = v; }
      e -= smooth(g.base - 60, g.base + 10, y) * 1.8;                  // base achatada do cúmulo
      if (e > -0.7) {
        const n = fbm(x * 0.0062 + g.s, y * 0.0062, oct);
        const n2 = oct > 3 ? fbm(x * 0.024 + g.s, y * 0.024, 3) : 0.5;
        const d = e * 0.85 + (n - 0.5) * 2.0 + (n2 - 0.5) * 0.45 - 0.05;
        if (d > best) best = d;
      }
    }
    { // altocúmulos: "céu de escamas", em cima
      const env = Math.exp(-(((y - 150) / 75) ** 2)) * smooth(560, 860, x) * smooth(1640, 1380, x);
      if (env > 0.03) { const n = fbm(x * 0.017, y * 0.045, oct); const d = (n - 0.555) * 3.2 * env + (env - 1) * 0.3; if (d > best) best = d; }
    }
    for (const s of STR) { // estratos finos cruzando o sol
      const yy = y - s.y - Math.sin(x * 0.0035 + s.p) * s.w;
      const env = Math.exp(-((yy / s.h) ** 2)) * smooth(s.x0, s.x0 + 180, x) * smooth(s.x1, s.x1 - 180, x);
      if (env > 0.03) { const n = fbm(x * 0.005 + s.p, y * 0.06, oct); const d = env * (0.6 + (n - 0.5) * 2.4) - 0.2; if (d > best) best = d; }
    }
    return best;
  }

  // ---------- luz de pedra (penhasco, rochedos, pedras) ----------
  // n = normal (nx,ny,nz), L = direção da luz; devolve [r,g,b]
  function luzPedra(alb, nx, ny, nz, L, luz) {
    if (!luz) return P.estrelas ? [alb[0] * 0.3, alb[1] * 0.32, alb[2] * 0.45] : [alb[0] * 0.62, alb[1] * 0.55, alb[2] * 0.7];
    const lam = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    const ceu = 0.38 + 0.9 * Math.max(0, -ny), mar = 0.5 * Math.max(0, ny);   // céu de cima, mar de baixo
    const C = P.ceu3, Mm = P.mar3, Lz = P.luz3;
    const ar = C[0] * ceu + Mm[0] * mar, ag = C[1] * ceu + Mm[1] * mar, ab = C[2] * ceu + Mm[2] * mar;
    return [alb[0] * (ar + Lz[0] * lam), alb[1] * (ag + Lz[1] * lam), alb[2] * (ab + Lz[2] * lam)];
  }
  function norm3(x, y, z) { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }

  // ---------- penhasco (perfil) ----------
  const topo = (x) => 392 + x * 0.03 + Math.sin(x * 0.006 + 1) * 14 + (fbm(x * 0.006, 3.3, 4) - 0.5) * 36 + (x > 600 ? ((x - 600) / 100) ** 2 * 60 : 0);
  const borda = (y) => 690 + (y - 420) * 0.13 + (fbm(y * 0.012, 7.7, 4) - 0.5) * 80 + (fbm(y * 0.05, 1.1, 3) - 0.5) * 26;
  const pe = (x) => 792 + (fbm(x * 0.02, 9.9, 3) - 0.5) * 24;
  const FAROL = { x: 432, base: 0, alt: 232 };
  FAROL.base = topo(FAROL.x) + 4;
  const CASA = { x: 520, w: 86 };
  // ---------- primeiro plano ----------
  const morroF = (x) => 905 + Math.pow(Math.max(0, x + 40) / 1000, 1.7) * 230 + (fbm(x * 0.004, 4.4, 4) - 0.5) * 50;
  const BARCO = { x: 1178, y: 704 };
  const ROCHEDO = { cx: 862, cy: 690, rx: 40, ry: 124, base: 758 };

  // ---------- cache das camadas estáticas ----------
  const cache = {};
  let Q = 1;                                 // resolução das camadas: 1 = 1080p, 2 = 4K
  let X = { nuvens: true, halo: true, borda: true, pen: '' };   // visões didáticas (para os slides do vídeo)
  const INFO = { pinceladas: 0 };
  function estatico(luz, textura) {
    const k = P.nome + Q + (luz ? 'L' : 'l') + (textura ? 'T' : 't') + (X.nuvens ? 'N' : 'n') + (X.halo ? 'H' : 'h') + (X.borda ? 'B' : 'b') + X.pen;
    if (cache[k]) return cache[k];
    const R = rng(4242);
    const SW = W + 2 * M, SH = HOR + 24, CW = SW * Q, CH = SH * Q, Rd = rng(4243);
    // céu, pixel a pixel
    const ceu = offscreen(CW, CH), cc = ceu.getContext('2d'), im = cc.createImageData(CW, CH), d = im.data;
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
      const c = corCeu(i / Q - M, j / Q), p = (j * CW + i) * 4, z = (Rd() - 0.5) * 3;
      d[p] = c[0] + z; d[p + 1] = c[1] + z; d[p + 2] = c[2] + z; d[p + 3] = 255;
    }
    cc.putImageData(im, 0, 0);
    cc.setTransform(Q, 0, 0, Q, 0, 0);
    if (P.estrelas) {
      const Rs = rng(31337);
      for (let q = 0; q < 2600; q++) {
        const x = Rs() * SW, y = Math.pow(Rs(), 1.3) * (HOR - 20), longe = 1 - smooth(HOR * 0.5, HOR, y), perto = smooth(60, 200, Math.hypot(x - M - SUN.x, y - SUN.y));
        const a = (0.2 + 0.8 * Rs()) * longe * perto, r0 = Math.pow(Rs(), 6) * 1.8 + 0.5;
        cc.fillStyle = `rgba(${Rs() < 0.3 ? '255,236,210' : '214,226,255'},${a})`; cc.beginPath(); cc.arc(x, y, r0, 0, TAU); cc.fill();
      }
    }
    // nuvens, pixel a pixel, em meia resolução
    const NW = CW / 2, NH = Math.ceil(CH / 2);
    const alfaW = (x, y) => alfaN[((y * Q / 2) | 0) * NW + ((x * Q / 2) | 0)] || 0;   // x, y do mundo (+M)
    const nuv = offscreen(NW, NH), nc = nuv.getContext('2d'), ni = nc.createImageData(NW, NH), nd = ni.data;
    const alfaN = new Float32Array(NW * NH);
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) {
      const x = (i * 2 + 1) / Q - M, y = (j * 2 + 1) / Q;
      const dd = X.nuvens ? dens(x, y, 5) : -1;
      if (dd <= 0) continue;
      const a = smooth(0, 0.3, dd), p = (j * NW + i) * 4;
      alfaN[j * NW + i] = a;
      let r, g, b;
      if (luz) {
        const dxs = SUN.x - x, dys = SUN.y - y, Ld = Math.hypot(dxs, dys) || 1, ux = dxs / Ld, uy = dys / Ld;
        let acc = 0;
        for (let k2 = 1; k2 <= 6; k2++) { const s = k2 * 15; if (s > Ld) break; const q = dens(x + ux * s, y + uy * s, 3); if (q > 0) acc += q; }
        const T = Math.exp(-acc * 0.85), hy = clamp(y / HOR, 0, 1), prox = Math.exp(-Ld / 520);
        const [S0, S1] = P.nSomb, [L0, L1] = P.nLuz;
        r = mix(mix(S0[0], S1[0], hy), mix(L0[0], L1[0], prox), T * 0.92); g = mix(mix(S0[1], S1[1], hy), mix(L0[1], L1[1], prox), T * 0.92); b = mix(mix(S0[2], S1[2], hy), mix(L0[2], L1[2], prox), T * 0.92);
        const fino = 1 - smooth(0, 0.45, dd), fs = X.borda ? (Math.exp(-Ld / 300) * 1.5 + Math.exp(-Ld / 90)) * fino : 0;   // borda contra o sol
        r += P.nBorda[0] * fs; g += P.nBorda[1] * fs; b += P.nBorda[2] * fs;
      } else { [r, g, b] = P.nPlano; }
      nd[p] = r; nd[p + 1] = g; nd[p + 2] = b; nd[p + 3] = a * 255;
    }
    nc.putImageData(ni, 0, 0);
    cc.imageSmoothingQuality = 'high';
    cc.drawImage(nuv, 0, 0, SW, NH * 2 / Q);
    // pinceladas: amostram a própria cor e esticam na horizontal
    if (textura) {
      const px = cc.getImageData(0, 0, CW, CH).data;
      const pinc = (n, cond, rx0, rx1, ry0, ry1, al) => {
        for (let q = 0; q < n; q++) {
          const x = R() * SW, y = R() * SH;
          const a = alfaW(x, y); if (!cond(a)) continue;
          const sx = clamp(((x + (R() - 0.5) * 8) * Q) | 0, 0, CW - 1), sy = clamp(((y + (R() - 0.5) * 5) * Q) | 0, 0, CH - 1), p = (sy * CW + sx) * 4, z = (R() - 0.5) * 14;
          INFO.pinceladas++;
          cc.fillStyle = `rgba(${px[p] + z | 0},${px[p + 1] + z | 0},${px[p + 2] + z | 0},${al})`;
          cc.beginPath(); cc.ellipse(x, y, rx0 + R() * (rx1 - rx0), ry0 + R() * (ry1 - ry0), (R() - 0.5) * 0.5, 0, TAU); cc.fill();
        }
      };
      pinc(9000, a => a < 0.02, 18, 60, 2, 6, 0.16);        // céu: pinceladas largas e leves
      pinc(60000, a => a > 0.04, 2.5, 8, 1.2, 3.2, 0.55);  // nuvens: pinceladas curtas
    }
    // morros distantes (perspectiva atmosférica: quanto mais longe, mais cor de céu)
    const serra = (c, x0, x1, amp, seed, cor, rim) => {
      const caminho = (ox, oy) => {
        c.beginPath(); c.moveTo(x0 + ox, HOR + 3);
        for (let x = x0; x <= x1; x += 3) {
          const u = (x - x0) / (x1 - x0), env = Math.pow(Math.sin(Math.PI * u), 0.55);
          c.lineTo(x + ox, HOR - amp * env * (0.55 + 0.45 * fbm(x * 0.006 + seed, seed, 4)) + oy);
        }
        c.lineTo(x1 + ox, HOR + 3); c.closePath();
      };
      if (rim && luz) { caminho(-1.5, -1.5); c.fillStyle = rim; c.fill(); }
      caminho(0, 0); c.fillStyle = cor; c.fill();
    };
    const lon = offscreen(CW, CH), lc = lon.getContext('2d'); lc.setTransform(Q, 0, 0, Q, M * Q, 0);
    const Sr = P.serras;
    serra(lc, 1400, 2080, 40, 2, Sr[0], null);
    serra(lc, 1560, 2080, 22, 5, Sr[1], Sr[2]);
    serra(lc, 820, 1070, 30, 8, Sr[3], Sr[4]);
    serra(lc, 1000, 1110, 11, 11, Sr[5], null);
    // fonte do reflexo: céu + nuvens + morros
    const refl = offscreen(CW, CH), rc = refl.getContext('2d'); rc.drawImage(ceu, 0, 0); rc.drawImage(lon, 0, 0);
    const reflData = rc.getImageData(0, 0, CW, CH).data;
    // raios de luz: máscara do que brilha sem nuvem, borrada para fora a partir do sol
    const RS = 4, rw = SW / RS, rh = Math.ceil(SH / RS);
    const mk = offscreen(rw, rh), mc = mk.getContext('2d'), mi = mc.createImageData(rw, rh);
    for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) {
      const x = i * RS - M, y = j * RS, a = alfaW(i * RS, j * RS);
      const v = (1 - a) * Math.exp(-Math.hypot(x - SUN.x, y - SUN.y) / 110) * 255, p = (j * rw + i) * 4;
      mi.data[p] = v * P.facho[0] / 255; mi.data[p + 1] = v * P.facho[1] / 255 * 0.75; mi.data[p + 2] = v * P.facho[2] / 255 * 0.5; mi.data[p + 3] = 255;
    }
    mc.putImageData(mi, 0, 0);
    const raios = offscreen(rw, rh), rr = raios.getContext('2d');
    rr.globalCompositeOperation = 'lighter';
    const sx = (SUN.x + M) / RS, sy = SUN.y / RS;
    for (let k2 = 0; k2 < 40; k2++) {
      const s = 1 + k2 * 0.045; rr.globalAlpha = 0.055 * (1 - k2 / 44);
      rr.setTransform(s, 0, 0, s, sx * (1 - s), sy * (1 - s)); rr.drawImage(mk, 0, 0);
    }
    const fachos = offscreen(CW, CH), fx2 = fachos.getContext('2d'); fx2.setTransform(Q, 0, 0, Q, 0, 0);
    if (luz) {
      fx2.globalCompositeOperation = 'lighter';
      for (let k2 = 0; k2 < P.fachos; k2++) {
        const ang = -Math.PI * (0.06 + 0.88 * R()), larg = 0.012 + R() * 0.035, len = 700 + R() * 600, a = 0.05 + R() * 0.09;
        const g = fx2.createRadialGradient(SUN.x + M, SUN.y, 0, SUN.x + M, SUN.y, len);
        g.addColorStop(0, cor(P.facho, a)); g.addColorStop(0.35, cor(P.facho, a * 0.4)); g.addColorStop(1, cor(P.facho, 0));
        fx2.fillStyle = g; fx2.beginPath(); fx2.moveTo(SUN.x + M, SUN.y);
        fx2.arc(SUN.x + M, SUN.y, len, ang - larg, ang + larg); fx2.closePath(); fx2.fill();
      }
    }
    // penhasco, pixel a pixel
    const PX0 = -M, PY0 = 250, PW = 900 + M, PH = 830;
    const PWq = PW * Q, PHq = PH * Q;
    const pen = offscreen(PWq, PHq), pc = pen.getContext('2d'), pi = pc.createImageData(PWq, PHq), pd = pi.data;
    const Lp = norm3(1, 0.04, -0.62);
    const alt = (x, y) => fbm(x * 0.012, y * 0.03, 5) + 0.5 * fbm(x * 0.045 + 3, y * 0.02, 3) + 0.16 * Math.sin(y * 0.1 + fbm(x * 0.008, y * 0.01, 3) * 9);
    for (let j = 0; j < PHq; j++) {
      const y = PY0 + j / Q, bx = borda(y);
      for (let i = 0; i < PWq; i++) {
        const x = PX0 + i / Q, ty = topo(x);
        if (y < ty || x > bx || y > pe(x)) continue;
        const e = bx - x, prof = y - ty;
        const faceT = 1 - smooth(6, 22 + 110 * fbm(y * 0.01, 5.5, 3), e);
        const fx = x / 140 + fbm(x * 0.008, y * 0.003, 3) * 1.4, plano = textura ? 0.3 * Math.sin(fx * TAU) * (1 - faceT) * smooth(0, 640, x) : 0;
        const capim = prof < 14 + 18 * fbm(x * 0.03, 2.2, 3) + faceT * 6;
        let nx, ny, nz, alb;
        if (textura) {
          const h0 = alt(x, y), gx = (alt(x + 1.5, y) - h0) / 1.5, gy = (alt(x, y + 1.5) - h0) / 1.5;
          [nx, ny, nz] = norm3(faceT * 1.1 + plano - gx * 14, -gy * 34 - (capim ? 0.9 : 0.1), mix(1, 0.25, faceT));
          const est = fbm(x * 0.02, y * 0.07, 3), fenda = smooth(0.03, 0, Math.abs(fbm(x * 0.011, y * 0.0035, 3) - 0.5));
          const mancha = fbm(x * 0.06, y * 0.004, 3), musgo = false;
          alb = capim || musgo ? [70 + est * 44, 86 + est * 36, 52] : [104 + est * 46, 80 + est * 30, 104 + est * 26];
          const esc = capim ? 1 : (1 - 0.3 * fenda) * (0.88 + 0.24 * mancha) * (1.18 - 0.4 * clamp((y - 420) / 380, 0, 1)); alb = [alb[0] * esc, alb[1] * esc, alb[2] * esc];
        } else {
          [nx, ny, nz] = norm3(faceT * 0.95, capim ? -0.9 : -0.1, mix(1, 0.3, faceT));
          alb = capim ? [92, 100, 62] : [130, 96, 106];
        }
        let [r, g, b] = luzPedra(alb, nx, ny, nz, Lp, luz);
        if (luz) { const rim = (smooth(3.5, 0, e) + smooth(3, 0, prof) * smooth(200, 600, x) * 0.6) * 0.9; r += P.rim[0] * rim; g += P.rim[1] * rim; b += P.rim[2] * rim; }
        const nev = 0.13 + 0.07 * (1 - j / PHq);                 // névoa leve
        const p = (j * PWq + i) * 4;
        pd[p] = mix(r, P.nev[0], nev); pd[p + 1] = mix(g, P.nev[1], nev); pd[p + 2] = mix(b, P.nev[2], nev); pd[p + 3] = 255;
        if (X.pen === 'normal') { pd[p] = (nx * 0.5 + 0.5) * 255; pd[p + 1] = (0.5 - ny * 0.5) * 255; pd[p + 2] = (nz * 0.5 + 0.5) * 255; }   // relevo: direção de cada ponto
      }
    }
    pc.putImageData(pi, 0, 0);
    pc.setTransform(Q, 0, 0, Q, 0, 0);
    // pedras na base do penhasco e no primeiro plano (luz vinda do sol)
    const pedra = (cv, ox, oy, cx, cy, rx, ry, seed, alb0, wet) => {
      const c = cv.getContext('2d'), x0 = Math.floor(cx - rx * 1.3), y0 = Math.floor(cy - ry * 1.3), w = Math.ceil(rx * 2.6) * Q, h = Math.ceil(ry * 2.6) * Q;
      const t = offscreen(w, h), tc = t.getContext('2d'), ti = tc.createImageData(w, h), td = ti.data;
      const L = norm3(SUN.x - cx, (SUN.y - cy) * 0.6, -220);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = x0 + i / Q, y = y0 + j / Q, dx = (x - cx) / rx, dy = (y - cy) / ry;
        const per = (fbm(Math.atan2(dy, dx) * 1.5 + seed, seed, 3) - 0.5) * 0.45;
        const r2 = dx * dx + dy * dy + per;
        if (r2 >= 1 || dy > 0.55) continue;
        const nz0 = Math.sqrt(Math.max(0.02, 1 - r2));
        let gx = 0, gy = 0, est = 0.5;
        if (textura) { const f = (a, b2) => fbm(a * 0.05 + seed, b2 * 0.05, 4); const h0 = f(x, y); gx = (f(x + 1, y) - h0) * 9; gy = (f(x, y + 1) - h0) * 9; est = fbm(x * 0.03, y * 0.09 + seed, 3); }
        const [nx, ny, nz] = norm3(dx - gx, dy - gy, nz0);
        const alb = [alb0[0] * (0.75 + est * 0.5), alb0[1] * (0.75 + est * 0.5), alb0[2] * (0.75 + est * 0.5)];
        let [r, g, b] = luzPedra(alb, nx, ny, nz, L, luz);
        if (luz) {
          const borda2 = smooth(0.72, 0.98, r2 + 0.0) * Math.max(0, (nx * L[0] + ny * L[1]) * 1.3);
          r += P.rim[0] * borda2; g += P.rim[1] * borda2; b += P.rim[2] * borda2;
          if (wet) { const sp = Math.pow(Math.max(0, nx * L[0] + ny * L[1] + nz * 0.2), 12) * 0.5; r += P.espec[0] * sp; g += P.espec[1] * sp; b += P.espec[2] * sp; }
        }
        const p = (j * w + i) * 4; td[p] = r; td[p + 1] = g; td[p + 2] = b; td[p + 3] = 255 * smooth(1, 0.975, r2);
      }
      tc.putImageData(ti, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t, (x0 - ox) * Q, (y0 - oy) * Q); c.restore();
    };
    for (const [cx, rx, ry] of [[-60, 70, 34], [40, 56, 26], [150, 44, 20], [300, 38, 16], [612, 50, 22], [665, 30, 15]]) {
      const cy = topo(cx) + ry * 0.2;
      for (let q = 0; q < rx * ry * 0.9; q++) {         // folhas: pontinhos, de trás para frente
        const a = R() * TAU, rr = Math.sqrt(R()), x = cx + Math.cos(a) * rx * rr, y = cy - Math.abs(Math.sin(a)) * ry * rr * 1.1 + ry * 0.2;
        const ex = (x - cx) / rx, ey = (y - cy) / ry, lado = luz ? clamp(ex * 0.6 - ey * 0.2, 0, 1) : 0;
        const borda3 = luz ? smooth(0.75, 1, Math.hypot(ex, ey)) * clamp(ex + 0.1, 0, 1) * (P.estrelas ? 0.45 : 1) : 0, z = R() * 16;
        pc.fillStyle = `rgb(${mix(34 + z + lado * 40 * (P.estrelas ? 0 : 1), P.rim[0], borda3 * 0.85) | 0},${mix(36 + z + lado * 16, P.rim[1], borda3 * 0.85) | 0},${mix(48 + z, P.rim[2], borda3 * 0.85) | 0})`;
        pc.beginPath(); pc.ellipse(x - PX0, y - PY0, 2 + R() * 3, 1.5 + R() * 2, R() * TAU, 0, TAU); pc.fill();
      }
    }
    for (const [cx, cy, rx, ry, s] of [[700, 786, 40, 26, 1], [760, 796, 30, 20, 2], [640, 800, 46, 22, 3], [800, 804, 18, 12, 4]])
      pedra(pen, PX0, PY0, cx, cy, rx, ry, s, [96, 74, 84], true);
    if (textura && !X.pen) { // tufos de capim nas saliências da parede
      const ledges = []; for (let q = 0; q < 9; q++) ledges.push({ y: 470 + R() * 290, x: -100 + R() * 700, w: 60 + R() * 160 });
      for (let q = 0; q < 150; q++) {
        const L2 = ledges[q % 9], x = L2.x + R() * L2.w, y = L2.y + Math.sin(x * 0.02) * 6 + R() * 4; if (x > borda(y) - 8) continue;
        const n = 5 + (R() * 7 | 0), hh = 6 + R() * 10;
        for (let b2 = 0; b2 < n; b2++) {
          const bx = x + (R() - 0.5) * 12, ang = (R() - 0.5) * 1.3, tx = bx + Math.sin(ang) * hh, ty = y - Math.cos(ang) * hh;
          pc.strokeStyle = `rgb(${40 + R() * 16 | 0},${36 + R() * 14 | 0},${50 + R() * 10 | 0})`; pc.lineWidth = 1.6;
          pc.beginPath(); pc.moveTo(bx - PX0, y - PY0); pc.quadraticCurveTo(bx - PX0, y - PY0 - hh * 0.6, tx - PX0, ty - PY0); pc.stroke();
          if (luz && x > 150) { pc.strokeStyle = cor(P.rim, 0.25 + 0.4 * R()); pc.lineWidth = 0.9; pc.beginPath(); pc.moveTo(bx - PX0 + 1, y - PY0 - hh * 0.5); pc.lineTo(tx - PX0 + 1, ty - PY0); pc.stroke(); }
        }
      }
    }
    if (textura && !X.pen) { // pinceladas no penhasco: horizontais na pedra, verticais no capim
      const px = pc.getImageData(0, 0, PWq, PHq).data;
      for (let q = 0; q < 26000; q++) {
        const i = (R() * PW) | 0, j = (R() * PH) | 0, p = ((j * Q) * PWq + i * Q) * 4; if (px[p + 3] < 255) continue;
        const x = PX0 + i, y = PY0 + j, cap = y - topo(x) < 18, z = (R() - 0.5) * 12;
        INFO.pinceladas++; INFO.pincPen = (INFO.pincPen || 0) + 1;
        pc.fillStyle = `rgba(${px[p] + z | 0},${px[p + 1] + z | 0},${px[p + 2] + z | 0},.5)`;
        pc.beginPath(); pc.ellipse(i, j, cap ? 1.2 : 2 + R() * 5, cap ? 2 + R() * 3 : 1 + R() * 1.5, (R() - 0.5) * 0.4, 0, TAU); pc.fill();
      }
      pc.globalCompositeOperation = 'destination-in'; // pinceladas não saem do penhasco
      const msk = offscreen(PWq, PHq), mc2 = msk.getContext('2d'); mc2.putImageData(new ImageData(new Uint8ClampedArray(px), PWq, PHq), 0, 0);
      pc.setTransform(1, 0, 0, 1, 0, 0); pc.drawImage(msk, 0, 0); pc.globalCompositeOperation = 'source-over';
    }
    // rochedo no mar
    const roc = offscreen(200 * Q, 260 * Q);
    pedra(roc, ROCHEDO.cx - 100, ROCHEDO.cy - 140, ROCHEDO.cx, ROCHEDO.cy, ROCHEDO.rx, ROCHEDO.ry, 7, [104, 78, 90], true);
    pedra(roc, ROCHEDO.cx - 100, ROCHEDO.cy - 140, ROCHEDO.cx + 44, 738, 30, 36, 8, [100, 76, 88], true);
    pedra(roc, ROCHEDO.cx - 100, ROCHEDO.cy - 140, ROCHEDO.cx - 40, 744, 22, 24, 9, [100, 76, 88], true);
    // primeiro plano: morro + pedras
    const FX0 = -M, FY0 = 820, FW = 1220 + M, FH = H - FY0;
    const FWq = FW * Q, FHq = FH * Q;
    const fre = offscreen(FWq, FHq), fc = fre.getContext('2d'), fi = fc.createImageData(FWq, FHq), fd = fi.data;
    for (let j = 0; j < FHq; j++) for (let i = 0; i < FWq; i++) {
      const x = FX0 + i / Q, y = FY0 + j / Q, ty = morroF(x); if (y < ty) continue;
      const prof = y - ty, est = textura ? fbm(x * 0.05, y * 0.012, 4) : 0.5;
      let r = 34 + est * 22, g = 28 + est * 18, b = 44 + est * 16;
      if (luz) { const rim = smooth(7, 0, prof) * (0.35 + 0.65 * smooth(0, 1000, x)); r += P.rim[0] * rim; g += P.rim[1] * rim * 0.88; b += P.rim[2] * rim * 0.85; }
      const p = (j * FWq + i) * 4; fd[p] = r; fd[p + 1] = g; fd[p + 2] = b; fd[p + 3] = 255 * smooth(-1, 1, prof);
    }
    fc.putImageData(fi, 0, 0);
    pedra(fre, FX0, FY0, 300, 968, 118, 70, 11, [70, 58, 72], false);
    pedra(fre, FX0, FY0, 150, 1012, 86, 52, 12, [66, 54, 70], false);
    pedra(fre, FX0, FY0, 560, 1030, 60, 34, 13, [70, 58, 72], false);
    // pedra grande do canto direito, molhada, no mar
    const pdir = offscreen(520 * Q, 300 * Q);
    pedra(pdir, 1400, 820, 1800, 1006, 170, 108, 21, [62, 50, 66], true);
    pedra(pdir, 1400, 820, 1650, 1052, 92, 50, 22, [74, 60, 76], true);
    pedra(pdir, 1400, 820, 1560, 1068, 40, 22, 23, [74, 60, 76], true);

    return cache[k] = { fachos, ceu, lon, refl, reflData, SW, SH, CW, CH, raios, rw, rh, pen, PX0, PY0, PW, PH, roc, fre, FX0, FY0, FW, FH, pdir };
  }

  // ---------- 4. mar, pixel a pixel (cada frame) ----------
  let mar = null;
  function alturaOnda(u, v, t) {
    return vn(u * 0.8 + t * 0.05, v * 2.4 - t * 0.55) * 0.55
      + vn(u * 1.9 - v * 0.7 - t * 0.12, v * 4.1 + u * 0.3 - t * 0.9) * 0.3
      + vn(u * 4.6 + 3.1, v * 9.3 - t * 1.5) * 0.15;
  }
  function desenhaMar(c, o, S) {
    const sw = W * Q, sh = Math.ceil((H - HOR) * Q);
    if (!mar || mar.width !== sw) { mar = offscreen(sw, sh); mar.img = mar.getContext('2d').createImageData(sw, sh); }
    const d = mar.img.data, src = S.reflData, CW = S.CW, CH = S.CH, t = o.t, pan = o.pan || 0, mv = o.marVer || '';
    for (let j = 0; j < sh; j++) {
      const dy = (j + 0.5) / Q, z = 260 / dy, fade = smooth(0.5, 24, dy);
      const Rf = 0.28 + 0.72 * Math.exp(-dy / 150);
      const dr = mix(34, 10, dy / 470), dg = mix(30, 12, dy / 470), db = mix(70, 34, dy / 470);
      const ondula = mv === 'espelho' ? 0 : 1, KX = (14 + dy * 0.02) * fade * ondula, KZ = (18 + dy * 0.22) * fade * ondula, v = z * 4.0;
      for (let i = 0; i < sw; i++) {
        const x = (i + 0.5) / Q, u = (x - W / 2) * z * 0.022, e = 0.03;
        const h0 = alturaOnda(u, v, t), su = (alturaOnda(u + e, v, t) - h0) / e, sv = (alturaOnda(u, v + e, t) - h0) / e;
        const rx = clamp(((x + su * KX + M - pan * 0.15) * Q) | 0, 0, CW - 1), ry = clamp(((HOR - dy + sv * KZ) * Q) | 0, 0, CH - 1);
        const q = (ry * CW + rx) * 4, p = (j * sw + i) * 4;
        let r = src[q], g = src[q + 1], b = src[q + 2];
        const brilho = 1 + 0.75 * smooth(196, 250, g);
        const kf = 0.78 * brilho; d[p] = mix(dr, r * kf, Rf); d[p + 1] = mix(dg, g * kf * 0.95, Rf); d[p + 2] = mix(db, b * 0.8, Rf); d[p + 3] = 255;
        if (mv === 'ondas') { const k = clamp(0.5 + (su * 0.5 - sv * 0.35) * fade, 0, 1) * 255; d[p] = k * 0.55; d[p + 1] = k * 0.75; d[p + 2] = k; }
        else if (mv === 'fresnel') { const k = Rf * 255; d[p] = k; d[p + 1] = k * 0.9; d[p + 2] = k * 0.8; }
      }
    }
    mar.getContext('2d').putImageData(mar.img, 0, 0);
    c.imageSmoothingQuality = 'high';
    c.drawImage(mar, 0, HOR, W, sh / Q);
  }

  // traços de onda e cintilação do sol na água
  const TRACOS = [];
  { const r = rng(55); for (let i = 0; i < 2200; i++) TRACOS.push({ x: i < 900 ? SUN.x + (r() + r() - 1) * (60 + 260 * r()) : r() * (W + 200) - 100, p: r(), l: 0.6 + r() * 0.8, f: r() * TAU, v: 0.7 + r() * 1.6, claro: r() < 0.55 }); }
  function desenhaTracos(c, o) {
    const t = o.t;
    for (const s of TRACOS) {
      const pp = (s.p + t * 0.012) % 1, dy = 2 + pp * pp * 470, y = HOR + dy;
      const x = s.x + Math.sin(t * 0.3 + s.f) * dy * 0.02;
      const len = (4 + dy * 0.22) * s.l, th = 0.6 + dy * 0.009;
      const col = Math.abs(x - SUN.x) < 18 + dy * 0.55;          // dentro da coluna de brilho do sol
      if (col) {
        const tw = 0.3 + 0.7 * Math.pow(Math.max(0, Math.sin(t * s.v * 3 + s.f)), 4);
        const fall = Math.exp(-(((x - SUN.x) / (18 + dy * 0.45)) ** 2));
        const a = tw * fall * (0.4 + 0.6 * smooth(0, 120, dy) * 0.6 + 0.4);
        if (a < 0.02) continue;
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = cor(P.cint, a * 0.7);
        c.beginPath(); c.ellipse(x, y, len * 0.4, th * 0.45, 0, 0, TAU); c.fill();
        c.globalCompositeOperation = 'source-over';
      } else {
        c.fillStyle = s.claro ? cor(P.traco, 0.07 + 0.08 * (1 - pp)) : `rgba(8,10,30,${0.16 + 0.14 * pp})`;
        c.fillRect(x - len * 0.5, y - th * 0.5, len, th);
      }
    }
  }
  // brilhos em cruz (os mais fortes)
  const ESTRELAS = [];
  { const r = rng(77); for (let i = 0; i < 55; i++) { const dy = 6 + Math.pow(r(), 2.4) * 380; ESTRELAS.push({ dy, x: SUN.x + (r() + r() + r() - 1.5) * (14 + dy * 0.5), f: r() * TAU, v: 0.6 + r() * 1.4 }); } }
  function desenhaCintilacao(c, o) {
    c.globalCompositeOperation = 'lighter';
    for (const s of ESTRELAS) {
      const a = Math.pow(Math.max(0, Math.sin(o.t * s.v * 2.2 + s.f)), 14); if (a < 0.03) continue;
      const y = HOR + s.dy, k = 0.7 + s.dy * 0.004;
      const g = c.createRadialGradient(s.x, y, 0, s.x, y, 9 * k);
      g.addColorStop(0, cor(P.cint, a)); g.addColorStop(1, cor(P.cint, 0));
      c.fillStyle = g; c.fillRect(s.x - 9 * k, y - 9 * k, 18 * k, 18 * k);
      c.fillStyle = `rgba(255,250,240,${a * 0.8})`;
      c.fillRect(s.x - 14 * k, y - 0.6, 28 * k, 1.2); c.fillRect(s.x - 0.6, y - 6 * k, 1.2, 12 * k);
    }
    c.globalCompositeOperation = 'source-over';
  }

  // ---------- veleiro ----------
  function veleiro(c, t, luz) {
    c.save();
    c.translate(BARCO.x + Math.sin(t * 0.15) * 4, BARCO.y + Math.sin(t * 1.1) * 1.3); c.rotate(Math.sin(t * 0.9) * 0.025);
    const vela = (pts, a) => {
      c.beginPath(); c.moveTo(...pts[0]); c.quadraticCurveTo(...pts[1]); c.lineTo(...pts[2]); c.closePath();
      if (luz) { const g = c.createLinearGradient(-30, -90, 30, 0); g.addColorStop(0, cor(P.vela[0], a)); g.addColorStop(1, cor(P.vela[1], a)); c.fillStyle = g; }
      else c.fillStyle = '#c98f8a';
      c.fill();
    };
    vela([[0, -96], [-14, -50, -36, -7], [-1, -7]], 0.96);
    vela([[3, -88], [16, -46, 30, -7], [3, -7]], 0.9);
    c.strokeStyle = '#2a1c2e'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -100); c.lineTo(0, -2); c.stroke();
    c.beginPath(); c.moveTo(-38, -7); c.lineTo(2, -7); c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#24182a';
    c.beginPath(); c.moveTo(-44, -6); c.lineTo(46, -6); c.quadraticCurveTo(40, 6, 28, 8); c.lineTo(-30, 8); c.quadraticCurveTo(-40, 4, -44, -6); c.fill();
    if (luz) { c.strokeStyle = cor(P.rim, 0.85); c.lineWidth = 1.1; c.beginPath(); c.moveTo(-44, -6); c.lineTo(46, -6); c.stroke(); }
    c.restore();
  }

  // ---------- farol, casa e luz ----------
  function farol(c, o, luz) {
    const { x, base, alt } = FAROL, top = base - alt, wb = 34, wt = 23;
    const torre = () => { c.beginPath(); c.moveTo(x - wb, base); c.lineTo(x - wt, top); c.lineTo(x + wt, top); c.lineTo(x + wb, base); c.closePath(); };
    const sombreado = (claro, escuro, quente) => {
      const g = c.createLinearGradient(x - wb, 0, x + wb, 0);
      if (!luz) { g.addColorStop(0, claro); g.addColorStop(1, claro); return g; }
      g.addColorStop(0, escuro); g.addColorStop(0.55, escuro); g.addColorStop(0.72, claro); g.addColorStop(0.93, quente); g.addColorStop(1, cor(P.rim));
      return g;
    };
    c.save(); torre(); c.clip();
    c.fillStyle = sombreado(...P.torre); c.fillRect(x - wb, top, wb * 2, alt);
    for (let k = 0; k < 3; k++) { const y0 = top + 30 + k * 66; c.fillStyle = sombreado(...P.faixa); c.fillRect(x - wb, y0, wb * 2, 30); }
    c.fillStyle = 'rgba(30,20,40,.85)'; for (const yy of [top + 75, top + 140]) c.fillRect(x - 3, yy, 6, 11);
    c.fillRect(x - 8, base - 26, 16, 26);
    c.restore();
    // galeria e lanterna
    c.fillStyle = '#2b2036'; c.fillRect(x - wt - 9, top - 5, (wt + 9) * 2, 7);
    c.strokeStyle = '#2b2036'; c.lineWidth = 1.4;
    c.beginPath(); for (let k = -4; k <= 4; k++) { c.moveTo(x + k * 7.2, top - 5); c.lineTo(x + k * 7.2, top - 19); } c.moveTo(x - wt - 9, top - 19); c.lineTo(x + wt + 9, top - 19); c.stroke();
    const pulso = 0.85 + 0.15 * Math.sin(o.t * 2.3);
    const gl = c.createLinearGradient(x - 15, 0, x + 15, 0); gl.addColorStop(0, '#ffcf73'); gl.addColorStop(0.5, '#fff6d8'); gl.addColorStop(1, '#ffc46a');
    c.fillStyle = gl; c.fillRect(x - 15, top - 40, 30, 35);
    c.strokeStyle = '#2b2036'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 5, top - 40); c.lineTo(x - 5, top - 5); c.moveTo(x + 5, top - 40); c.lineTo(x + 5, top - 5); c.stroke();
    c.fillStyle = sombreado(...P.cupula);
    c.beginPath(); c.moveTo(x - 20, top - 40); c.quadraticCurveTo(x, top - 66, x + 20, top - 40); c.closePath(); c.fill();
    c.fillStyle = '#2b2036'; c.fillRect(x - 1.5, top - 76, 3, 14);
    if (luz) { // contraluz na borda da torre
      c.strokeStyle = cor(P.rim, 0.9); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + wb - 0.5, base); c.lineTo(x + wt - 0.5, top); c.stroke();
    }
    // casa do faroleiro
    const cx = CASA.x, cb = topo(cx + CASA.w / 2) + 5, ch = 46, cw = CASA.w;
    c.fillStyle = luz ? P.parede : '#8d7f94'; c.fillRect(cx, cb - ch, cw, ch);
    if (luz) { const g = c.createLinearGradient(cx + cw - 16, 0, cx + cw, 0); g.addColorStop(0, cor(P.rim, 0)); g.addColorStop(1, cor(P.rim, 0.9)); c.fillStyle = g; c.fillRect(cx + cw - 16, cb - ch, 16, ch); }
    c.fillStyle = luz ? P.telhado : '#7a4a55'; c.beginPath(); c.moveTo(cx - 8, cb - ch); c.lineTo(cx + cw / 2, cb - ch - 30); c.lineTo(cx + cw + 8, cb - ch); c.closePath(); c.fill();
    if (luz) { c.strokeStyle = cor(P.rim, 0.9); c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx + cw / 2, cb - ch - 30); c.lineTo(cx + cw + 8, cb - ch); c.stroke(); }
    c.fillStyle = '#3a2a44'; c.fillRect(cx + 62, cb - ch - 38, 9, 16);
    const jan = 0.85 + 0.1 * Math.sin(o.t * 7.3) * Math.sin(o.t * 3.1);
    c.fillStyle = `rgba(255,196,110,${jan})`; c.fillRect(cx + 16, cb - 32, 14, 16); c.fillRect(cx + 46, cb - 32, 14, 16);
    c.fillStyle = '#2b2036'; c.fillRect(cx + 22, cb - 32, 2, 16); c.fillRect(cx + 52, cb - 32, 2, 16);
    // brilhos (aditivo)
    c.globalCompositeOperation = 'lighter';
    const halo = (hx, hy, r, a, cor) => { const g = c.createRadialGradient(hx, hy, 0, hx, hy, r); g.addColorStop(0, `rgba(${cor},${a})`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.fillRect(hx - r, hy - r, r * 2, r * 2); };
    halo(cx + 38, cb - 24, 40 * P.facho2, 0.35 * jan, '255,170,90');
    const lx = x, ly = top - 22;
    halo(lx, ly, 70 * P.facho2, 0.55 * pulso, '255,210,140');
    // facho girando: dois feixes opostos
    for (const off of [0, Math.PI]) {
      const th = o.t * 0.8 + off, dx = Math.cos(th), para = Math.max(0, Math.sin(th));
      const len = 820 * Math.sqrt(Math.abs(dx)) * (P.facho2 > 1 ? 1.4 : 1), a = (0.10 + 0.2 * para) * P.facho2;
      if (Math.abs(dx) > 0.05) {
        const g = c.createLinearGradient(lx, ly, lx + dx * len, ly + 10); g.addColorStop(0, `rgba(255,226,170,${a * 0.4})`); g.addColorStop(0.5, `rgba(255,214,160,${a * 0.15})`); g.addColorStop(1, 'rgba(255,200,140,0)');
        c.fillStyle = g;
        for (const k of [1, 0.62, 0.34]) {   // três cunhas sobrepostas: borda suave
          c.beginPath(); c.moveTo(lx, ly - 3); c.lineTo(lx + dx * len, ly + len * (0.015 - 0.085 * k)); c.lineTo(lx + dx * len, ly + len * (0.015 + 0.085 * k)); c.lineTo(lx, ly + 3); c.closePath(); c.fill();
        }
      }
      const flash = Math.pow(para, 30); if (flash > 0.01) { halo(lx, ly, 95, 0.55 * flash, '255,236,200'); halo(lx, ly, 26, 0.6 * flash, '255,250,235'); }
    }
    c.globalCompositeOperation = 'source-over';
  }

  // ---------- capim e flores (vento) ----------
  const LAM = [], FLOR = [], CAPT = [];
  { const r = rng(909);
    for (let i = 0; i < 2200; i++) { const x = -M + r() * (1150 + M); const y = morroF(x) + 2 + Math.pow(r(), 1.3) * 170; if (y > H + 30) continue; const k = 0.55 + 0.9 * clamp((y - 880) / 200, 0, 1);
      LAM.push({ x, y, h: (30 + r() * 80) * k * (r() < 0.08 ? 1.6 : 1), w: (2.2 + r() * 3.2) * k, lean: (r() - 0.3) * 0.6, f: r() * TAU, tom: r() }); }
    for (let i = 0; i < 95; i++) { const x = -80 + r() * 1000; const y = morroF(x) + 6 + Math.pow(r(), 1.2) * 150; if (y > H + 10) continue; const k = 0.6 + 0.9 * clamp((y - 880) / 200, 0, 1);
      FLOR.push({ x, y, h: (40 + r() * 60) * k, lean: (r() - 0.4) * 0.4, f: r() * TAU, s: (5 + r() * 4) * k, tipo: r() < 0.7 ? 0 : 1, rot: r() * TAU }); }
    for (let i = 0; i < 520; i++) { const x = -M + r() * (650 + M); CAPT.push({ x, y: topo(x) + 3 + r() * 6, h: 6 + r() * 14, f: r() * TAU, tom: r() }); }
    LAM.forEach(b => b.k = 0); FLOR.forEach(f => f.k = 1); }
  const ITENS = [...LAM, ...FLOR].sort((a, b) => a.y - b.y);
  const vento = (x, t, f) => Math.sin(t * 1.5 + x * 0.008 + f * 0.25) * 0.5 + Math.sin(t * 0.63 + x * 0.003) * 0.6 + (vn(x * 0.004 - t * 0.5, 3.3) - 0.5) * 1.6;
  function lamina(c, x, y, h, w, dx, cor, rim) {
    const tx = x + dx, ty = y - h * (1 - Math.abs(dx) / h * 0.3);
    c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x - w * 0.3 + dx * 0.2, y - h * 0.55, tx, ty);
    c.quadraticCurveTo(x + w * 0.3 + dx * 0.25, y - h * 0.5, x + w / 2, y); c.closePath(); c.fillStyle = cor; c.fill();
    if (rim) { c.strokeStyle = rim; c.lineWidth = Math.max(0.7, w * 0.22); c.beginPath(); c.moveTo(x + w * 0.3 + dx * 0.15, y - h * 0.45); c.quadraticCurveTo(x + w * 0.25 + dx * 0.3, y - h * 0.65, tx, ty); c.stroke(); }
  }
  function desenhaCapimTopo(c, o, luz) {
    for (const b of CAPT) {
      const dx = (b.h * 0.25) * (0.4 + vento(b.x, o.t, b.f) * 0.4);
      lamina(c, b.x, b.y, b.h, 1.6, dx, b.tom < 0.5 ? '#3a3440' : '#4a4040', luz && b.x > 120 ? cor(P.rim, 0.35 + 0.4 * b.tom) : null);
    }
  }
  function desenhaFrente(c, o, luz) {
    const amp = o.vento ?? 1;
    for (const b of ITENS) {
      if (b.k === 1) { flor(c, b, o, luz, amp); continue; }
      const dx = b.h * (b.lean + vento(b.x, o.t, b.f) * 0.18 * amp);
      const cor = `rgb(${26 + b.tom * 18 | 0},${22 + b.tom * 14 | 0},${36 + b.tom * 12 | 0})`;
      lamina(c, b.x, b.y, b.h, b.w, dx, cor, luz && b.tom > 0.35 ? `rgba(${P.rim[0]},${P.rim[1] - 20 + b.tom * 40 | 0},${P.rim[2] - 10},${(0.15 + 0.45 * b.tom) * smooth(-200, 900, b.x)})` : null);
    }
  }
  function flor(c, f, o, luz, amp) {
    {
      const dx = f.h * (f.lean + vento(f.x, o.t, f.f) * 0.2 * amp), tx = f.x + dx, ty = f.y - f.h + Math.abs(dx) * 0.2;
      c.strokeStyle = '#2a2434'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(f.x, f.y); c.quadraticCurveTo(f.x + dx * 0.2, f.y - f.h * 0.5, tx, ty); c.stroke();
      const s = f.s, rot = f.rot + dx * 0.01;
      if (f.tipo === 0) { // margarida
        for (let k = 0; k < 9; k++) {
          const a = rot + k * TAU / 9, px = tx + Math.cos(a) * s * 0.75, py = ty + Math.sin(a) * s * 0.45;
          const lado = luz ? 0.55 + 0.45 * Math.cos(a - 0.2) : 0.7;
          const [Q0, Q1] = P.petala; c.fillStyle = `rgb(${mix(Q0[0], Q1[0], lado) | 0},${mix(Q0[1], Q1[1], lado) | 0},${mix(Q0[2], Q1[2], lado) | 0})`;
          c.beginPath(); c.ellipse(px, py, s * 0.62, s * 0.22, a, 0, TAU); c.fill();
        }
        c.fillStyle = '#e8a23a'; c.beginPath(); c.arc(tx, ty, s * 0.3, 0, TAU); c.fill();
      } else { // botão-de-ouro
        c.fillStyle = luz ? P.ouro : '#d9a84a'; c.beginPath(); c.arc(tx, ty, s * 0.55, 0, TAU); c.fill();
        if (luz) { c.fillStyle = 'rgba(255,240,190,.9)'; c.beginPath(); c.arc(tx + s * 0.18, ty - s * 0.15, s * 0.2, 0, TAU); c.fill(); }
      }
    }
  }

  // ---------- espuma ----------
  const ESP = [];
  { const r = rng(313); for (let i = 0; i < 260; i++) ESP.push({ x: 540 + r() * 300, f: r() * TAU, s: 1.5 + r() * 4, v: 0.5 + r() }); }
  function espuma(c, o) {
    const t = o.t;
    for (const s of ESP) {   // na base do penhasco
      const y = pe(s.x) - 2 + Math.sin(t * s.v + s.f) * 3, a = 0.35 + 0.35 * Math.sin(t * 1.3 + s.f);
      c.fillStyle = cor(P.espuma, Math.max(0, a) * 0.6); c.beginPath(); c.ellipse(s.x, y, s.s * 1.6, s.s * 0.35, 0, 0, TAU); c.fill();
    }
    // rochedo
    for (let k = 0; k < 18; k++) { const x = ROCHEDO.cx - 52 + k * 6, y = ROCHEDO.base + Math.sin(t * 1.7 + k) * 2; c.fillStyle = cor(P.espuma, 0.3 + 0.25 * Math.sin(t * 2 + k * 1.3)); c.beginPath(); c.ellipse(x, y, 7, 1.8, 0, 0, TAU); c.fill(); }
    // pedra do canto: arrebentação periódica
    const ciclo = (t % 5.2) / 5.2, sobe = Math.sin(Math.min(1, ciclo / 0.55) * Math.PI);
    const r = rng(17);
    for (let k = 0; k < 260; k++) {
      const bx = 1660 + r() * 260, by = 925 + r() * 30, vy = 40 + r() * 150, vx = (r() - 0.6) * 90, s = 0.8 + r() * 2.2, atraso = r() * 0.25;
      const q = clamp((ciclo - atraso) / 0.6, 0, 1); if (q <= 0 || q >= 1) continue;
      const y = by - vy * Math.sin(q * Math.PI) * 0.9, x = bx + vx * q, a = Math.sin(q * Math.PI) * (1 - q) * 0.9;
      c.fillStyle = cor(P.espuma, a); c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill();
    }
    if (sobe > 0.02) { // véu de névoa da onda
      const g = c.createRadialGradient(1780, 930, 0, 1780, 930, 150); g.addColorStop(0, cor(P.espuma, 0.28 * sobe)); g.addColorStop(1, cor(P.espuma, 0));
      c.fillStyle = g; c.fillRect(1630, 780, 300, 300);
    }
    for (let k = 0; k < 40; k++) { const x = 1590 + k * 9, y = 1048 + Math.sin(t * 1.4 + k * 0.7) * 4 - sobe * 6; c.fillStyle = cor(P.espuma, 0.25 + 0.3 * sobe); c.beginPath(); c.ellipse(x, y, 12, 2.5, 0, 0, TAU); c.fill(); }
  }

  // ---------- gaivotas e partículas ----------
  const GAIV = [{ x: 760, y: 240, s: 15, v: 18, f: 0 }, { x: 830, y: 205, s: 11, v: 22, f: 1.7 }, { x: 980, y: 300, s: 9, v: 15, f: 3.1 }, { x: 1040, y: 180, s: 7, v: 20, f: 4.2 }, { x: 640, y: 330, s: 12, v: 17, f: 5.5 }];
  function gaivotas(c, o) {
    c.strokeStyle = '#2a1e34'; c.lineCap = 'round';
    for (const g of GAIV) {
      const x = g.x + o.t * g.v, y = g.y + Math.sin(o.t * 0.7 + g.f) * 10, bat = Math.sin(o.t * 5 + g.f), s = g.s;
      c.lineWidth = s * 0.17; c.beginPath();
      c.moveTo(x - s, y - bat * s * 0.35); c.quadraticCurveTo(x - s * 0.45, y - s * 0.38 - bat * s * 0.1, x, y);
      c.quadraticCurveTo(x + s * 0.45, y - s * 0.38 - bat * s * 0.1, x + s, y - bat * s * 0.35); c.stroke();
    }
  }
  const POEIRA = [];
  { const r = rng(5150); for (let i = 0; i < 90; i++) POEIRA.push({ x: r() * W, y: 520 + r() * 520, s: 0.8 + r() * 2.4, v: 6 + r() * 18, f: r() * TAU }); }
  function poeira(c, o) {
    c.globalCompositeOperation = 'lighter';
    for (const p of POEIRA) {
      const x = (p.x + o.t * p.v) % (W + 40) - 20, y = p.y + Math.sin(o.t * 0.6 + p.f) * 14, a = 0.25 + 0.35 * Math.sin(o.t * 1.4 + p.f);
      if (a <= 0) continue;
      const g = c.createRadialGradient(x, y, 0, x, y, p.s * 4); g.addColorStop(0, cor(P.poeira, a)); g.addColorStop(1, cor(P.poeira, 0));
      c.fillStyle = g; c.fillRect(x - p.s * 4, y - p.s * 4, p.s * 8, p.s * 8);
    }
    c.globalCompositeOperation = 'source-over';
  }

  // ---------- pós: bloom, cor, vinheta, grão ----------
  let bl1 = null, bl2 = null, graos = null, grade = null;
  function bloom(c, canvas, forca) {
    if (!bl1) { bl1 = offscreen(480, 270); bl2 = offscreen(240, 135); }
    const b1 = bl1.getContext('2d'), b2 = bl2.getContext('2d');
    b1.setTransform(1, 0, 0, 1, 0, 0); b1.filter = 'brightness(0.72) contrast(4.2) saturate(1.25)'; b1.clearRect(0, 0, 480, 270); b1.drawImage(canvas, 0, 0, 480, 270); b1.filter = 'none';
    b2.filter = 'blur(6px)'; b2.clearRect(0, 0, 240, 135); b2.drawImage(bl1, 0, 0, 240, 135); b2.filter = 'none';
    const tmp = offscreen(480, 270), tc = tmp.getContext('2d'); tc.filter = 'blur(3px)'; tc.drawImage(bl1, 0, 0);
    c.save(); c.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0); c.globalCompositeOperation = 'screen';
    c.globalAlpha = 0.5 * forca; c.drawImage(tmp, 0, 0, W, H);
    c.globalAlpha = 0.75 * forca; c.drawImage(bl2, 0, 0, W, H);
    c.restore();
  }
  function fazGrao() {
    graos = [0, 1, 2, 3].map(k => { const g = offscreen(256, 256), x = g.getContext('2d'), im = x.createImageData(256, 256), r = rng(900 + k);
      for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      x.putImageData(im, 0, 0); return g; });
  }

  // ---------- frame ----------
  // o: { t, pan (-1..1), zoom (1..), luz, textura, bloom, raios, vento, barco, camadas }
  function draw(canvas, o) {
    P = PAL[o.modo || 'sol']; Object.assign(SUN, P.astro); X = { nuvens: o.nuvens !== false, halo: o.halo !== false, borda: o.borda !== false, pen: o.penVer || '' }; Q = o.q ?? (canvas.width > 2000 ? 2 : 1);
    const luz = o.luz !== false, textura = o.textura !== false, cam = o.camadas ?? 9;
    const S = estatico(luz, textura); if (!graos) fazGrao();
    const c = canvas.getContext('2d'), esc = canvas.width / W, z = o.zoom ?? 1, pan = (o.pan ?? 0) * 40;
    const zx = o.zx ?? W / 2, zy = o.zy ?? H * 0.55;
    const base = (f) => { c.setTransform(esc * z, 0, 0, esc * z, zx * esc * (1 - z) - pan * f * esc, zy * esc * (1 - z)); };
    const oo = { ...o, pan: pan };
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#100c20'; c.fillRect(0, 0, canvas.width, canvas.height);
    base(0.15);
    c.drawImage(cam >= 2 ? S.refl : S.ceu, -M, 0, S.SW, S.SH);                 // céu + nuvens + morros
    if (cam < 2) { c.save(); c.globalAlpha = 1; c.restore(); }
    if (o.raios !== false && luz && cam >= 2) { c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.5 + 0.12 * Math.sin(o.t * 0.4); c.drawImage(S.raios, -M, 0, S.rw * 4, S.rh * 4); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    if (o.raios !== false && luz && cam >= 2) { c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.8 + 0.2 * Math.sin(o.t * 0.5);
      c.translate(SUN.x, SUN.y); c.rotate(Math.sin(o.t * 0.1) * 0.012); c.translate(-SUN.x, -SUN.y); c.drawImage(S.fachos, -M, 0, S.SW, S.SH); c.restore(); }
    if (cam >= 3 && P.gaivotas) gaivotas(c, o);
    base(0.15);
    if (cam >= 4) {
      desenhaMar(c, oo, S);
      if (luz && !o.marVer) { c.save(); c.globalCompositeOperation = 'lighter';
        const g = c.createRadialGradient(SUN.x, HOR, 0, SUN.x, HOR, 1); g.addColorStop(0, cor(P.coluna[0], P.coluna[0][3])); g.addColorStop(0.45, cor(P.coluna[1], P.coluna[1][3])); g.addColorStop(1, cor(P.coluna[1], 0));
        c.translate(SUN.x, HOR); c.scale(120, 470); c.translate(-SUN.x, -HOR); c.fillStyle = g; c.beginPath(); c.arc(SUN.x, HOR, 1, 0, Math.PI); c.fill(); c.restore(); }
      if (textura && o.tracos !== false && !o.marVer) desenhaTracos(c, o);
      if (o.tracos !== false && !o.marVer) desenhaCintilacao(c, o);
    } else { c.fillStyle = '#1a1838'; c.fillRect(-M, HOR, W + 2 * M, H - HOR); }
    // rochedo + reflexo, veleiro + reflexo
    base(0.35);
    if (cam >= 5) {
      c.save(); c.globalAlpha = 0.3; c.translate(0, ROCHEDO.base * 1.6 + 2); c.scale(1, -0.6); c.drawImage(S.roc, ROCHEDO.cx - 100, ROCHEDO.cy - 140, 200, 260); c.restore();
      c.drawImage(S.roc, ROCHEDO.cx - 100, ROCHEDO.cy - 140, 200, 260);
      if (o.barco !== false) {
        c.save(); c.globalAlpha = 0.45; c.translate(0, (BARCO.y + 8) * 2.1); c.scale(1, -1.1); veleiro(c, o.t, luz); c.restore();
        veleiro(c, o.t, luz);
      }
    }
    // penhasco + farol + capim do topo
    base(0.55);
    if (cam >= 6) {
      { const g = c.createLinearGradient(0, 780, 0, 900); g.addColorStop(0, 'rgba(22,12,36,.8)'); g.addColorStop(1, 'rgba(22,12,36,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-M, 780); c.lineTo(790, 780); c.lineTo(900, 900); c.lineTo(-M, 900); c.fill(); }
      c.drawImage(S.pen, S.PX0, S.PY0, S.PW, S.PH);
      farol(c, o, luz);
      desenhaCapimTopo(c, o, luz);
      base(0.35); espuma(c, o);
    }
    base(1);
    if (cam >= 7) {
      c.drawImage(S.pdir, 1400, 820, 520, 300);
      c.drawImage(S.fre, S.FX0, S.FY0, S.FW, S.FH);
      desenhaFrente(c, o, luz);
      poeira(c, o);
    }
    // pós
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (o.bloom !== false && luz) bloom(c, canvas, o.bloomForca ?? 1);
    if (luz) { if (!grade || grade.width !== canvas.width) grade = offscreen(canvas.width, canvas.height); const gc = grade.getContext('2d'); gc.drawImage(canvas, 0, 0);
      c.filter = 'contrast(1.1) saturate(1.12)'; c.drawImage(grade, 0, 0); c.filter = 'none'; }
    c.setTransform(esc, 0, 0, esc, 0, 0);
    const v = c.createRadialGradient(W * 0.6, H * 0.5, H * 0.3, W / 2, H / 2, H * 1.05);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,4,20,0.55)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    if (textura) {
      c.globalAlpha = 0.05; c.globalCompositeOperation = 'overlay';
      c.fillStyle = c.createPattern(graos[Math.floor(o.t * 24) % 4], 'repeat'); c.fillRect(0, 0, W, H);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  }

  const info = () => ({ ...INFO, capim: LAM.length, flores: FLOR.length, capimTopo: CAPT.length, tracos: TRACOS.length, brilhos: ESTRELAS.length, poeira: POEIRA.length });
  return { draw, info, W, H, HOR, M, SUN, PAL, CUM, BARCO, FAROL, ROCHEDO };
})();
