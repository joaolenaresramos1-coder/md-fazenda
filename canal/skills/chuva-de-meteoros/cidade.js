// cidade.js: motor da cena "chuva de meteoros na cidade". Tudo é código: nenhuma imagem externa.
// O mundo tem 1920x1080 unidades; draw(canvas, o) escala para o tamanho do canvas.
// Determinístico: mesma seed + mesmo tempo = mesmo frame.
//
// Camadas, de trás para frente:
//  1 céu (degradê + Via Láctea + estrelas + lua)   2 meteoros         3 nuvens iluminadas pela lua
//  4 serras e cidade distante (3 fileiras, névoa)   5 baía com reflexo 6 ponte pênsil
//  7 prédios próximos (janelas, neon, caixa d'água) 8 terraço: pessoa, gato, telescópio, plantas, varal de lâmpadas
//  9 galho de ipê-rosa e pétalas
// Depois: bloom, cor, vinheta e grão.

function rng(seed) {
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const Cidade = (() => {
  const W = 1920, H = 1080, M = 140, SW = W + 2 * M, AGUA = 698;
  const TAU = Math.PI * 2;
  const MOON = { x: 1650, y: 128, r: 40 };
  const RAD = { x: 1900, y: -160 };                 // radiante: de onde os meteoros parecem sair
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const mixC = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const cor = (c, a) => a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  let Q = 1, X = {};
  const INFO = { pinceladas: 0, estrelas: 0, janelas: 0, flores: 0, folhas: 0 };

  // ---------- ruído (value noise + fbm) ----------
  const PERM = new Uint8Array(512), VAL = new Float32Array(256);
  { const r = rng(7), p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
    for (let i = 0; i < 256; i++) VAL[i] = r(); }
  function vn(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), X_ = xi & 255, Y_ = yi & 255;
    const a = VAL[PERM[PERM[X_] + Y_]], b = VAL[PERM[PERM[X_ + 1] + Y_]];
    const c = VAL[PERM[PERM[X_] + Y_ + 1]], d = VAL[PERM[PERM[X_ + 1] + Y_ + 1]];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct = 5) {
    let s = 0, a = 0.5, n = 0;
    for (let i = 0; i < oct; i++) { s += a * vn(x, y); n += a; const nx = x * 1.6 - y * 1.2 + 17.3; y = x * 1.2 + y * 1.6 + 9.1; x = nx; a *= 0.5; }
    return s / n;
  }
  function offscreen(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  // canvas em coordenadas do mundo: x0,y0 = canto; desenha-se em unidades do mundo
  function camada(x0, y0, w, h, q = Q) {
    const cv = offscreen(w * q, h * q), c = cv.getContext('2d');
    c.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
    return { cv, c, x0, y0, w, h, q };
  }
  // pixel a pixel: fn(x, y, out) recebe coordenadas do mundo e escreve rgba em out
  function pinta(L, fn) {
    const w = L.cv.width, h = L.cv.height, im = L.c.createImageData(w, h), d = im.data, out = [0, 0, 0, 255];
    let i = 0;
    for (let py = 0; py < h; py++) { const y = L.y0 + (py + 0.5) / L.q;
      for (let px = 0; px < w; px++, i += 4) { out[3] = 255; fn(L.x0 + (px + 0.5) / L.q, y, out);
        d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = out[3]; } }
    L.c.putImageData(im, 0, 0);
  }
  // pinceladas: cada uma pega a cor que já está ali e espalha um pouco (só onde já tem tinta)
  function pinceladas(L, n, seed, op) {
    const c = L.c, w = L.cv.width, h = L.cv.height, d = c.getImageData(0, 0, w, h).data, r = rng(seed);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
    const [ax, ay, bx, by] = op.area ? op.area.map((v, i) => (v - (i % 2 ? L.y0 : L.x0)) * L.q) : [0, 0, w, h];
    let k = 0;
    for (let i = 0; i < n; i++) {
      const px = ax + r() * (bx - ax), py = ay + r() * (by - ay);
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      const j = ((py | 0) * w + (px | 0)) * 4; if (d[j + 3] < (op.amin ?? 200)) continue;
      const wx = L.x0 + px / L.q, wy = L.y0 + py / L.q;
      if (op.sel && !op.sel(wx, wy)) continue;
      const jit = (r() - 0.5) * (op.jit ?? 10);
      c.fillStyle = `rgba(${clamp(d[j] + jit, 0, 255) | 0},${clamp(d[j + 1] + jit, 0, 255) | 0},${clamp(d[j + 2] + jit * 1.2, 0, 255) | 0},${op.alpha})`;
      const len = mix(op.len[0], op.len[1], r()) * L.q, wid = mix(op.wid[0], op.wid[1], r()) * L.q;
      const a = (op.ang ? op.ang(wx, wy) : 0) + (r() - 0.5) * (op.angJit ?? 0.3);
      c.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), px, py);
      c.beginPath(); c.ellipse(0, 0, len / 2, wid / 2, 0, 0, TAU); c.fill(); k++;
    }
    c.restore(); INFO.pinceladas += k; return k;
  }

  // ---------- 1. céu ----------
  const CEU = [[0, [4, 7, 28]], [0.3, [10, 22, 74]], [0.55, [26, 40, 120]], [0.74, [62, 52, 148]], [0.87, [128, 66, 160]], [0.95, [205, 100, 152]], [1, [250, 148, 132]]];
  function degrade(st, t) { for (let i = 1; i < st.length; i++) if (t <= st[i][0]) { const u = (t - st[i - 1][0]) / (st[i][0] - st[i - 1][0]); return mixC(st[i - 1][1], st[i][1], u); } return st[st.length - 1][1]; }
  const brilhoCidade = (x) => 0.3 + 0.9 * Math.exp(-(((x - 1100) / 620) ** 2));
  // Via Láctea: faixa diagonal (de baixo à esquerda para cima à direita)
  const VA = { x: 40, y: 760 }, VB = { x: 1480, y: -160 };
  const VD = (() => { const dx = VB.x - VA.x, dy = VB.y - VA.y, l = Math.hypot(dx, dy); return { x: dx / l, y: dy / l }; })();
  function via(x, y) {               // devolve [intensidade, aglomerado, perp]
    const px = x - VA.x, py = y - VA.y, al = px * VD.x + py * VD.y, pe = px * VD.y - py * VD.x;
    const faixa = Math.exp(-((pe / 150) ** 2)), larga = Math.exp(-((pe / 340) ** 2)) * 0.35;
    const agl = smooth(0.34, 0.86, fbm(al * 0.005, pe * 0.011, 5));
    const poeira = smooth(0.5, 0.7, fbm(al * 0.009 + 11, pe * 0.03 + 3, 5)) * Math.exp(-(((pe + 18) / 85) ** 2));
    return [(faixa * (0.3 + 0.95 * agl) + larga) * (1 - 0.88 * poeira), agl, pe];
  }
  function corCeu(x, y, out) {
    const t = clamp(y / AGUA, 0, 1); let c = degrade(CEU, t);
    const g = brilhoCidade(x) * smooth(0.5, 1, t);
    c = [c[0] + 70 * g, c[1] + 20 * g, c[2] + 30 * g];
    const dm = Math.hypot(x - MOON.x, y - MOON.y), hal = Math.exp(-dm / 150) * 0.55 + Math.exp(-dm / 480) * 0.28;
    c = [c[0] + 100 * hal, c[1] + 120 * hal, c[2] + 170 * hal];
    if (X.via) {
      const [I, agl] = via(x, y), f = (1 - smooth(0.58, 0.93, t)) * (1 - Math.exp(-dm / 260) * 0.7);
      const nucleo = smooth(0.55, 0.95, fbm(x * 0.02 + 3, y * 0.02, 3)) * agl;
      const vc = mixC([110, 135, 255], [240, 185, 245], agl * 0.85); const k = I * f;
      c = [255 - (255 - c[0]) * (1 - (vc[0] + 60 * nucleo) / 255 * k * 0.62), 255 - (255 - c[1]) * (1 - (vc[1] + 40 * nucleo) / 255 * k * 0.6), 255 - (255 - c[2]) * (1 - vc[2] / 255 * k * 0.6)];
    }
    const n = (vn(x * 0.9, y * 0.9) - 0.5) * 5;          // um pouco de grão pintado
    out[0] = clamp(c[0] + n, 0, 255); out[1] = clamp(c[1] + n, 0, 255); out[2] = clamp(c[2] + n, 0, 255);
  }
  // serras distantes
  const serra1 = (x) => 612 + (fbm(x * 0.0024, 1.3, 5) - 0.5) * 110 - 40 * Math.exp(-(((x - 250) / 260) ** 2)) + 30 * Math.exp(-(((x - 1300) / 300) ** 2));
  const serra2 = (x) => 650 + (fbm(x * 0.0042, 7.1, 5) - 0.5) * 70 - 22 * Math.exp(-(((x - 520) / 200) ** 2));

  // estrelas (fixas no cache) e as que cintilam (cada frame)
  const ESTRELAS = [], CINT = [];
  { const r = rng(21);
    const cores = [[255, 255, 255], [205, 222, 255], [255, 236, 212], [182, 202, 255], [255, 212, 232]];
    for (let i = 0; i < 14000; i++) {
      const x = -M + r() * SW, y = r() * 660, [I] = via(x, y);
      if (r() > 0.22 + 0.9 * I) continue;
      const big = r() < 0.06, s = big ? 1.1 + r() * 1.1 : 0.45 + r() * 0.6;
      const a = (0.35 + r() * 0.65) * (1 - smooth(0.62, 0.95, y / AGUA));
      const e = { x, y, s, a, c: cores[(r() * cores.length) | 0], f: 1 + r() * 4, ph: r() * TAU };
      ESTRELAS.push(e); if (big && r() < 0.6) CINT.push(e);
    }
    CINT.sort((a, b) => b.s - a.s); }

  // ---------- 2. nuvens: bolhas (cúmulos) + ruído; luz da lua por transmitância ----------
  function cumulo(cx, yb, span, pico, n, seed) {
    const r = rng(seed), bs = [];
    for (let i = 0; i < n; i++) {
      const u = r() - 0.5, x = cx + u * span, prof = Math.pow(Math.max(0, 1 - (2 * u) ** 2), 0.6);
      const hh = pico * prof * (0.2 + 0.8 * r()), rad = (20 + 44 * r()) * (0.5 + 0.65 * prof);
      bs.push([x, yb - hh + rad * 0.45, rad]);
    }
    return { bs, yb, x0: cx - span / 2 - 90, x1: cx + span / 2 + 90, y0: yb - pico - 90, y1: yb + 40 };
  }
  const NUV = [cumulo(300, 440, 780, 230, 52, 11), cumulo(1540, 420, 700, 175, 46, 12), cumulo(870, 262, 300, 80, 26, 13),
    cumulo(1235, 196, 260, 64, 22, 14), cumulo(600, 150, 200, 52, 16, 15)];
  function densN(nv, x, y) {
    let d = -1; for (const b of nv.bs) { const q = 1 - Math.hypot(x - b[0], y - b[1]) / b[2]; if (q > d) d = q; }
    if (d <= -0.3) return 0;
    const e = d + (fbm(x * 0.017, y * 0.017, 4) - 0.5) * 0.42 + (vn(x * 0.07, y * 0.07) - 0.5) * 0.08;
    return smooth(0.02, 0.32, e) * smooth(nv.yb + 16, nv.yb - 22, y);
  }
  function corNuvem(x, y, out) {
    out[3] = 0;
    let best = null, D = 0;
    for (const nv of NUV) if (x > nv.x0 && x < nv.x1 && y > nv.y0 && y < nv.y1) { const d = densN(nv, x, y); if (d > D) { D = d; best = nv; } }
    // estratos finos perto do horizonte
    const st = smooth(0.56, 0.78, fbm(x * 0.0022, y * 0.035, 5)) * smooth(520, 565, y) * smooth(640, 600, y) * 0.75;
    if (D < 0.004 && st < 0.004) return;
    let c, a;
    if (D >= st) {
      const dx = MOON.x - x, dy = MOON.y - y, l = Math.hypot(dx, dy), lx = dx / l, ly = dy / l;
      let s = 0; for (let k = 1; k <= 5; k++) s += densN(best, x + lx * k * 15, y + ly * k * 15);
      const T = Math.exp(-s * 0.6), perto = Math.exp(-l / 650);
      c = mixC([30, 36, 96], mixC([150, 162, 220], [214, 222, 250], perto), Math.pow(T, 0.8));
      const baixo = smooth(best.yb - 95, best.yb + 6, y) * brilhoCidade(x) * smooth(300, 430, best.yb);
      c = mixC(c, [222, 112, 150], baixo * 0.62);
      c = mixC(c, [255, 160, 120], baixo * smooth(0.6, 1.2, brilhoCidade(x)) * 0.35);
      const prata = smooth(0.45, 1, T) * (1 - smooth(0.25, 0.85, D)) * (0.6 + perto);
      c = [c[0] + 255 * prata * 0.55, c[1] + 250 * prata * 0.55, c[2] + 240 * prata * 0.5];
      a = D;
    } else { c = mixC([110, 80, 160], [235, 130, 150], smooth(580, 630, y) * brilhoCidade(x) * 0.8); a = st; }
    out[0] = clamp(c[0], 0, 255); out[1] = clamp(c[1], 0, 255); out[2] = clamp(c[2], 0, 255); out[3] = clamp(a * 255, 0, 255);
  }

  // ---------- 4. cidade distante ----------
  const prof = (x) => 26 + 270 * Math.exp(-(((x - 1180) / 210) ** 2)) + 120 * Math.exp(-(((x - 760) / 170) ** 2)) + 90 * Math.exp(-(((x - 1430) / 150) ** 2)) + 50 * Math.exp(-(((x - 300) / 220) ** 2));
  const FILAS = [
    { base: AGUA - 12, k: 0.66, cor: [70, 58, 128], nevoa: 0.5, wx: 4, wy: 6, p: 0.26, win: 1.6 },
    { base: AGUA - 6, k: 1.0, cor: [36, 32, 86], nevoa: 0.24, wx: 5, wy: 7, p: 0.34, win: 2.0 },
    { base: AGUA, k: 0.5, cor: [22, 20, 56], nevoa: 0.07, wx: 6, wy: 8, p: 0.4, win: 2.4 }];
  const PISCA = [], TROCA = [];          // luzes vermelhas que piscam; janelas que acendem e apagam
  const TORRE = { x: 905, base: AGUA - 6, topo: 432 };
  function desenhaCidade(L) {
    const c = L.c, r = rng(31);
    // serras
    for (const [f, col, ns] of [[serra1, [76, 62, 140], 0.0], [serra2, [48, 40, 110], 0.0]]) {
      c.beginPath(); c.moveTo(-M, AGUA); for (let x = -M; x <= W + M; x += 4) c.lineTo(x, f(x)); c.lineTo(W + M, AGUA); c.closePath();
      const g = c.createLinearGradient(0, 560, 0, AGUA); g.addColorStop(0, cor(col)); g.addColorStop(1, cor(mixC(col, [190, 96, 150], 0.55))); c.fillStyle = g; c.fill();
    }
    FILAS.forEach((F, fi) => {
      let x = -M - 20;
      while (x < W + M) {
        const w = (14 + r() * 42) * (fi === 2 ? 1.3 : 1), h = Math.max(10, prof(x + w / 2) * F.k * (0.4 + 0.8 * r()));
        predioLonge(c, x, w, h, F, fi, r);
        x += w + (r() < 0.3 ? r() * 6 : -r() * 5);
      }
      if (fi === 1) torre(c, r);
      // névoa entre as fileiras (perspectiva atmosférica)
      const g = c.createLinearGradient(0, F.base - 320, 0, F.base);
      g.addColorStop(0, cor([150, 86, 160], 0)); g.addColorStop(0.6, cor([160, 88, 160], F.nevoa * 0.45)); g.addColorStop(1, cor([200, 110, 160], F.nevoa));
      c.fillStyle = g; c.fillRect(-M, F.base - 320, SW, 330);
    });
    // orla: postes de luz e cais
    c.fillStyle = '#120f2c'; c.fillRect(-M, AGUA - 3, SW, 6);
    for (let x = -M; x < W + M; x += 17 + r() * 8) { if (r() < 0.15) continue; const g = c.createRadialGradient(x, AGUA - 3, 0, x, AGUA - 3, 6);
      g.addColorStop(0, 'rgba(255,215,150,.95)'); g.addColorStop(1, 'rgba(255,150,80,0)'); c.fillStyle = g; c.fillRect(x - 6, AGUA - 9, 12, 12); }
  }
  function predioLonge(c, x, w, h, F, fi, r) {
    const top = F.base - h, recuo = h > 90 && r() < 0.45, cor0 = mixC(F.cor, [F.cor[0] + 14, F.cor[1] + 12, F.cor[2] + 26], r());
    const g = c.createLinearGradient(0, top, 0, F.base); g.addColorStop(0, cor(mixC(cor0, [120, 110, 190], 0.18))); g.addColorStop(1, cor(cor0));
    c.fillStyle = g; c.fillRect(x, top, w, h + 2);
    let t2 = top;
    if (recuo) { const w2 = w * (0.45 + 0.3 * r()), h2 = h * (0.08 + 0.18 * r()); c.fillRect(x + (w - w2) / 2, top - h2, w2, h2 + 1); t2 = top - h2;
      if (r() < 0.5) { const w3 = w2 * 0.5, h3 = h2 * 0.6; c.fillRect(x + (w - w3) / 2, t2 - h3, w3, h3 + 1); t2 -= h3; } }
    // borda iluminada pela lua (à direita) e pela cidade (embaixo)
    c.fillStyle = cor([150, 150, 220], 0.25 + 0.2 * (2 - fi) / 2); c.fillRect(x + w - 1.2, top, 1.2, h);
    // janelas
    const wx = F.wx, wy = F.wy, ws = F.win;
    for (let yy = top + 4; yy < F.base - 4; yy += wy) for (let xx = x + 2.5; xx < x + w - 2.5; xx += wx) {
      const on = r() < F.p * (0.7 + 0.6 * vn(xx * 0.05, yy * 0.05));
      if (!on) continue; INFO.janelas++;
      const q = r(), col = q < 0.62 ? [255, 202, 128] : q < 0.84 ? [255, 236, 196] : q < 0.95 ? [176, 222, 255] : [255, 150, 92];
      c.fillStyle = cor(col, (0.55 + 0.45 * r()) * (1 - F.nevoa * 0.7)); c.fillRect(xx, yy, ws, ws * 1.3);
      if (r() < 0.012) TROCA.push({ x: xx, y: yy, w: ws, h: ws * 1.3, col, p: 3 + r() * 9, ph: r() * 20, fundo: cor0 });
    }
    // coroa iluminada e luzes no topo
    if (h > 150 && r() < 0.55) { const col = r() < 0.5 ? [150, 230, 255] : [255, 214, 160]; c.fillStyle = cor(col, 0.9); c.fillRect(x + 1, top + 3, w - 2, 1.6);
      c.fillStyle = cor(col, 0.35); c.fillRect(x + 1, top + 1, w - 2, 5); }
    if (h > 170 && r() < 0.45) { const hs = 20 + r() * 40; c.strokeStyle = cor(cor0); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + w / 2, t2); c.lineTo(x + w / 2, t2 - hs); c.stroke();
      PISCA.push({ x: x + w / 2, y: t2 - hs, p: 1.4 + r() * 1.2, ph: r() * 3, s: 2.2 }); }
    else if (h > 120 && r() < 0.35) PISCA.push({ x: x + w / 2, y: t2 - 1, p: 1.6 + r() * 1.2, ph: r() * 3, s: 1.8 });
  }
  function torre(c, r) {   // torre de TV: o marco da cidade
    const { x, base, topo } = TORRE, cc = '#262252';
    c.fillStyle = cc; c.beginPath(); c.moveTo(x - 9, base); c.lineTo(x - 3, 470); c.lineTo(x + 3, 470); c.lineTo(x + 9, base); c.fill();
    c.beginPath(); c.ellipse(x, 476, 26, 11, 0, 0, TAU); c.fill(); c.fillRect(x - 21, 476, 42, 10);
    c.beginPath(); c.ellipse(x, 486, 21, 7, 0, 0, TAU); c.fill();
    for (let i = -5; i <= 5; i++) { c.fillStyle = cor([255, 226, 170], 0.85); c.fillRect(x + i * 3.6 - 1, 479, 2, 3); }
    c.fillStyle = 'rgba(150,235,255,.9)'; c.fillRect(x - 22, 474, 44, 1.4);
    c.fillStyle = cc; c.fillRect(x - 5, 452, 10, 12); c.beginPath(); c.ellipse(x, 452, 8, 4, 0, 0, TAU); c.fill();
    c.strokeStyle = cc; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 450); c.lineTo(x, topo); c.stroke();
    c.fillStyle = 'rgba(170,180,240,.35)'; c.fillRect(x + 2, 480, 1.2, base - 480);
    PISCA.push({ x, y: topo, p: 1.8, ph: 0, s: 3 }, { x, y: 452, p: 1.8, ph: 0.9, s: 2 });
  }

  // ---------- 6. ponte pênsil (em diagonal: perto à esquerda, longe à direita) ----------
  const PONTE = { u1: 0.3, u2: 0.74 };
  const deck = (u) => ({ x: mix(-160, 1015, u), y: mix(800, AGUA + 9, u), s: mix(1, 0.42, u) });
  const nivelAgua = (x) => { const a = deck(0), b = deck(1), u = (x - a.x) / (b.x - a.x); return mix(a.y, b.y, u) + 16 * mix(1, 0.42, u); };
  function topoTorre(u) { const d = deck(u); return { x: d.x, y: d.y - 245 * d.s }; }
  function caboY(u) {
    const { u1, u2 } = PONTE, d = deck(u), t1 = topoTorre(u1), t2 = topoTorre(u2);
    if (u < u1) { const v = u / u1; return mix(deck(0).y - 6, t1.y, v * v); }
    if (u > u2) { const v = (u - u2) / (1 - u2); return mix(t2.y, deck(1).y - 3, Math.sqrt(v)); }
    const v = (u - u1) / (u2 - u1), lin = mix(t1.y, t2.y, v), baixo = d.y - 14 * d.s;
    return lin + (baixo - (mix(t1.y, t2.y, 0.5) + 0) ) * 4 * v * (1 - v) * 0.92;
  }
  function desenhaPonte(L) {
    // ponte pênsil: pilares na água, torres-pórtico iluminadas de baixo, viga treliçada, postes, dois cabos com luzes
    const c = L.c, cc = '#1d1a46', escuro = '#141236', luzes = [];
    const glow = (x, y, s, col, a = 0.8) => luzes.push([x, y, s, col, a]);
    const { u1, u2 } = PONTE;
    // cabo de trás (mais fino e apagado), deslocado para cima pela perspectiva
    c.strokeStyle = 'rgba(36,32,84,.9)'; c.lineWidth = 1.4; c.beginPath();
    for (let u = 0; u <= 1.0001; u += 0.004) { const d = deck(u), x = d.x + 5 * d.s, y = caboY(u) - 5 * d.s; u === 0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    // pendurais (bem mais densos), dos dois cabos
    for (let u = 0.012; u < 1; u += 0.0065) { const d = deck(u);
      c.strokeStyle = 'rgba(40,36,92,.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(d.x + 5 * d.s, caboY(u) - 5 * d.s); c.lineTo(d.x + 5 * d.s, d.y - 2 * d.s); c.stroke();
      c.strokeStyle = 'rgba(46,42,104,.9)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(d.x, caboY(u)); c.lineTo(d.x, d.y); c.stroke(); }
    // torres-pórtico
    for (const u of [u1, u2]) {
      const d = deck(u), t = topoTorre(u), s = d.s, base = nivelAgua(d.x), hw = 11 * s;
      // pilar de concreto na água
      { const g = c.createLinearGradient(0, d.y, 0, base + 4); g.addColorStop(0, '#2a2552'); g.addColorStop(1, '#3a2c5a'); c.fillStyle = g;
        c.beginPath(); c.moveTo(d.x - 18 * s, d.y + 10 * s); c.lineTo(d.x + 18 * s, d.y + 10 * s); c.lineTo(d.x + 22 * s, base + 4); c.lineTo(d.x - 22 * s, base + 4); c.fill();
        c.fillStyle = 'rgba(255,170,100,.35)'; c.fillRect(d.x - 22 * s, base - 1, 44 * s, 4); }
      // duas pernas afuniladas
      for (const sx of [-1, 1]) {
        const xb = d.x + sx * hw, wb = 7 * s + 2, wt = 4.5 * s + 1.5;
        const g = c.createLinearGradient(0, t.y, 0, d.y + 8 * s); g.addColorStop(0, cc); g.addColorStop(0.7, '#2a2358'); g.addColorStop(1, '#5a3a5e');
        c.fillStyle = g; c.beginPath(); c.moveTo(xb - wt / 2 - sx * 1.5 * s, t.y); c.lineTo(xb + wt / 2 - sx * 1.5 * s, t.y); c.lineTo(xb + wb / 2, d.y + 10 * s); c.lineTo(xb - wb / 2, d.y + 10 * s); c.fill();
        c.fillStyle = 'rgba(190,200,255,.4)'; c.fillRect(xb + wb / 2 - 1.2, t.y + 4, 1.2, d.y - t.y);                   // borda da lua
        const up = c.createLinearGradient(0, d.y + 8 * s, 0, t.y + (d.y - t.y) * 0.25); up.addColorStop(0, 'rgba(255,180,110,.55)'); up.addColorStop(1, 'rgba(255,180,110,0)');
        c.fillStyle = up; c.fillRect(xb - wb / 2, t.y, wb * 0.55, d.y - t.y + 10 * s);                                  // luz quente de baixo para cima
        glow(xb, d.y + 8 * s, 4 * s + 1, [255, 190, 120], 0.7);
      }
      // vigas do pórtico e o arco do topo
      c.fillStyle = cc;
      for (const f of [0.34, 0.66]) { const y = mix(t.y, d.y, f); c.fillRect(d.x - hw, y, 2 * hw, 3 * s + 1.2); c.fillStyle = 'rgba(190,200,255,.3)'; c.fillRect(d.x - hw, y, 2 * hw, 0.8); c.fillStyle = cc; }
      c.beginPath(); c.moveTo(d.x - hw - 3 * s, t.y + 2); c.lineTo(d.x + hw + 3 * s, t.y + 2); c.lineTo(d.x + hw, t.y + 14 * s); c.quadraticCurveTo(d.x, t.y + 6 * s, d.x - hw, t.y + 14 * s); c.closePath(); c.fill();
      c.fillStyle = 'rgba(190,200,255,.45)'; c.fillRect(d.x - hw - 3 * s, t.y + 1, 2 * hw + 6 * s, 1);
      for (const sx of [-1, 1]) PISCA.push({ x: d.x + sx * hw, y: t.y - 2, p: 2.1, ph: u * 3, s: 2.2, f: 0.45 });
    }
    // viga do tabuleiro (treliça) e o asfalto
    const N = 220, top = [], bot = [];
    for (let i = 0; i <= N; i++) { const d = deck(i / N); top.push([d.x, d.y - 3 * d.s]); bot.push([d.x, d.y + 17 * d.s]); }
    { const g = c.createLinearGradient(0, 700, 0, 820); g.addColorStop(0, '#221d4c'); g.addColorStop(1, '#181538'); c.fillStyle = g;
      c.beginPath(); top.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (let i = N; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.fill(); }
    c.strokeStyle = 'rgba(70,64,140,.7)'; c.lineWidth = 0.7; c.beginPath();
    for (let i = 0; i < N; i += 2) { const a = deck(i / N), b = deck((i + 2) / N); c.moveTo(a.x, a.y + 1 * a.s); c.lineTo(b.x, b.y + 15 * b.s); c.lineTo(b.x, b.y + 1 * b.s); } c.stroke();
    c.fillStyle = 'rgba(200,210,255,.35)'; c.beginPath(); top.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (let i = N; i >= 0; i--) c.lineTo(top[i][0], top[i][1] + 1); c.fill();
    // guarda-corpo
    c.strokeStyle = 'rgba(80,74,150,.8)'; c.lineWidth = 0.6; c.beginPath();
    top.forEach((p, i) => { const s = deck(i / N).s; i ? c.lineTo(p[0], p[1] - 4 * s) : c.moveTo(p[0], p[1] - 4 * s); }); c.stroke();
    for (let i = 0; i <= N; i += 2) { const p = top[i], s = deck(i / N).s; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - 4 * s); c.stroke(); }
    // postes de luz (sódio) sobre o tabuleiro e luzes frias por baixo da viga
    for (let u = 0.01; u <= 1; u += 0.028) { const d = deck(u), h = 14 * d.s;
      c.strokeStyle = '#18153a'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(d.x, d.y - 3 * d.s); c.lineTo(d.x, d.y - h); c.lineTo(d.x + 3 * d.s, d.y - h); c.stroke();
      glow(d.x + 3 * d.s, d.y - h, 1.3 + 2 * d.s, [255, 186, 104], 0.95);
      const cone = c.createLinearGradient(0, d.y - h, 0, d.y - 3 * d.s); cone.addColorStop(0, 'rgba(255,190,110,.35)'); cone.addColorStop(1, 'rgba(255,190,110,.05)');
      c.fillStyle = cone; c.beginPath(); c.moveTo(d.x + 3 * d.s, d.y - h); c.lineTo(d.x + 9 * d.s, d.y - 3 * d.s); c.lineTo(d.x - 3 * d.s, d.y - 3 * d.s); c.fill(); }
    for (let u = 0.02; u <= 1; u += 0.016) { const d = deck(u); glow(d.x, d.y + 16 * d.s, 0.8 + 0.9 * d.s, [150, 220, 255], 0.6); }
    // cabo da frente (mais grosso) com luzes ciano (brancas se misturavam com o varal)
    c.strokeStyle = cc; c.lineWidth = 2.6; c.beginPath();
    for (let u = 0; u <= 1.0001; u += 0.004) { const x = deck(u).x, y = caboY(u); u === 0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    c.strokeStyle = 'rgba(190,200,255,.45)'; c.lineWidth = 0.8; c.beginPath();
    for (let u = 0; u <= 1.0001; u += 0.004) { const x = deck(u).x + 0.6, y = caboY(u) - 1; u === 0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    for (let u = 0.01; u <= 0.99; u += 0.014) glow(deck(u).x, caboY(u), 1 + 1.1 * deck(u).s, [120, 230, 255], 0.85);
    for (const [x, y, s, col, a] of luzes) { const g = c.createRadialGradient(x, y, 0, x, y, s * 3.2); g.addColorStop(0, cor([255, 250, 235], 0.95 * a)); g.addColorStop(0.3, cor(col, 0.8 * a)); g.addColorStop(1, cor(col, 0));
      c.fillStyle = g; c.fillRect(x - s * 3.2, y - s * 3.2, s * 6.4, s * 6.4); }
  }
  const CARROS = (() => { const r = rng(55), a = []; for (let i = 0; i < 22; i++) a.push({ off: r(), v: 0.018 + r() * 0.02, ida: r() < 0.5 }); return a; })();

  // ---------- 7. prédios próximos (direita) ----------
  const PERTO = [
    { x0: 1400, x1: 1590, top: 612, lado: 26, andar: 40, cols: 4, tipo: 'caixa' },
    { x0: 1612, x1: 1810, top: 470, lado: 22, andar: 38, cols: 4, tipo: 'antena', sacada: true },
    { x0: 1832, x1: 2080, top: 548, lado: 0, andar: 42, cols: 5, tipo: 'neon' }];
  const TV = [], NEON = [];
  function desenhaPerto(L) {
    const c = L.c, r = rng(77);
    for (const B of PERTO) {
      const w = B.x1 - B.x0;
      // face lateral (para dar volume), iluminada pela lua
      if (B.lado) { c.fillStyle = '#3a3a78'; c.beginPath(); c.moveTo(B.x1, B.top); c.lineTo(B.x1 + B.lado, B.top - 10); c.lineTo(B.x1 + B.lado, H); c.lineTo(B.x1, H); c.fill();
        const g = c.createLinearGradient(B.x1, 0, B.x1 + B.lado, 0); g.addColorStop(0, 'rgba(150,160,230,.25)'); g.addColorStop(1, 'rgba(150,160,230,0)'); c.fillStyle = g; c.fill(); }
      // fachada
      const g = c.createLinearGradient(0, B.top, 0, H); g.addColorStop(0, '#302b5c'); g.addColorStop(0.6, '#211c42'); g.addColorStop(1, '#2e1a34');
      c.fillStyle = g; c.fillRect(B.x0, B.top, w, H - B.top);
      // platibanda e borda de cima iluminada
      c.fillStyle = '#463f7c'; c.fillRect(B.x0 - 4, B.top - 8, w + 8, 10); c.fillStyle = 'rgba(200,210,255,.55)'; c.fillRect(B.x0 - 4, B.top - 8, w + 8, 1.6);
      // janelas
      const mx = 16, gw = (w - 2 * mx) / B.cols;
      for (let fy = B.top + 22, andar = 0; fy < H - 10; fy += B.andar, andar++) {
        if (B.sacada) { c.fillStyle = '#4a4386'; c.fillRect(B.x0 - 6, fy + 30, w + 12, 5); c.fillStyle = 'rgba(190,200,255,.4)'; c.fillRect(B.x0 - 6, fy + 30, w + 12, 1.2);
          c.strokeStyle = 'rgba(25,20,55,.95)'; c.lineWidth = 1.1; for (let xx = B.x0 - 4; xx < B.x1 + 6; xx += 5) { c.beginPath(); c.moveTo(xx, fy + 30); c.lineTo(xx, fy + 16); c.stroke(); }
          c.beginPath(); c.moveTo(B.x0 - 6, fy + 16); c.lineTo(B.x1 + 6, fy + 16); c.stroke(); }
        for (let k = 0; k < B.cols; k++) {
          const x = B.x0 + mx + k * gw + gw * 0.18, ww = gw * 0.64, hh = B.andar * 0.6; janela(c, x, fy, ww, hh, r, B);
          if (!B.sacada && r() < 0.22) { c.fillStyle = '#5a5288'; c.fillRect(x + ww * 0.15, fy + hh + 4, ww * 0.7, 9); c.strokeStyle = 'rgba(20,18,50,.8)'; c.lineWidth = 0.8;
            for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x + ww * 0.15 + i * ww * 0.7 / 6, fy + hh + 5); c.lineTo(x + ww * 0.15 + i * ww * 0.7 / 6, fy + hh + 12); c.stroke(); }
            c.fillStyle = 'rgba(15,10,35,.35)'; c.fillRect(x + ww * 0.45, fy + hh + 13, 2, 30 + r() * 40); }
          if (B.sacada && r() < 0.35) vasoSacada(c, B.x0 + mx + k * gw + gw * (0.1 + r() * 0.7), fy + 30, r);
          if (B.sacada && k === 0 && r() < 0.3) roupas(c, B.x0 - 2, fy + 17, w * 0.45, r);
        }
      }
      c.fillStyle = 'rgba(10,8,26,.35)'; for (let fy = B.top + 22 + B.andar - 8; fy < H; fy += B.andar) c.fillRect(B.x0, fy, w, 3);
      // telhado
      if (B.tipo === 'caixa') { caixaDagua(c, B.x0 + 58, B.top - 8); parabolica(c, B.x0 + 150, B.top - 8, 1); }
      if (B.tipo === 'neon') { parabolica(c, B.x0 + 40, B.top - 8, 0.9); c.fillStyle = '#2a2558'; c.fillRect(B.x0 + 70, B.top - 24, 30, 16); c.fillStyle = 'rgba(190,200,255,.4)'; c.fillRect(B.x0 + 70, B.top - 24, 30, 1.2); }
      if (B.tipo === 'antena') { c.strokeStyle = '#2a2558'; c.lineWidth = 2; const ax = B.x0 + 140;
        c.beginPath(); c.moveTo(ax - 8, B.top - 8); c.lineTo(ax, B.top - 120); c.lineTo(ax + 8, B.top - 8); c.stroke();
        c.lineWidth = 0.8; for (let y = B.top - 16; y > B.top - 112; y -= 10) { const f = (B.top - 8 - y) / 112 * 8; c.beginPath(); c.moveTo(ax - 8 + f, y); c.lineTo(ax + 8 - f, y - 10); c.stroke(); }
        c.strokeStyle = 'rgba(190,200,255,.6)'; c.beginPath(); c.moveTo(ax, B.top - 120); c.lineTo(ax + 8, B.top - 8); c.stroke();
        PISCA.push({ x: ax, y: B.top - 122, p: 1.5, ph: 0.4, s: 3, f: 0.65 });
        c.fillStyle = '#2a2558'; c.fillRect(B.x0 + 30, B.top - 30, 50, 22); c.fillStyle = 'rgba(190,200,255,.4)'; c.fillRect(B.x0 + 30, B.top - 30, 50, 1.2); }
      
    }
    NEON.push({ txt: 'CAFÉ', x: 1642, y: 962, s: 46, col: [255, 92, 170], ph: 0.3 });
    c.fillStyle = '#1b1535'; c.fillRect(1630, 922, 176, 80); c.strokeStyle = '#4a4080'; c.lineWidth = 2; c.strokeRect(1630, 922, 176, 80);
    // letreiro vertical no primeiro prédio
    c.fillStyle = '#1b1535'; c.fillRect(1356, 650, 40, 230); c.strokeStyle = '#4a4080'; c.lineWidth = 2; c.strokeRect(1356, 650, 40, 230);
    c.fillStyle = '#2a2452'; c.fillRect(1394, 690, 8, 6); c.fillRect(1394, 830, 8, 6);
    NEON.push({ txt: 'HOTEL', x: 1376, y: 680, s: 38, col: [90, 250, 232], ph: 1.7, vert: true });
    // luz da rua subindo pelas fachadas
    const g = c.createLinearGradient(0, H, 0, 840); g.addColorStop(0, 'rgba(255,150,80,.45)'); g.addColorStop(1, 'rgba(255,150,80,0)');
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(1340, 840, 760, 240); c.restore();
  }
  function janela(c, x, y, w, h, r, B) {
    c.fillStyle = '#17132e'; c.fillRect(x - 2, y - 2, w + 4, h + 4);
    const on = r() < 0.2 + 0.5 * vn(x * 0.02, y * 0.03);
    if (on) {
      INFO.janelas++;
      const quente = r() < 0.8, g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, quente ? '#ffd79a' : '#cfe6ff'); g.addColorStop(1, quente ? '#e98a52' : '#7d9fe0'); c.fillStyle = g; c.fillRect(x, y, w, h);
      if (r() < 0.45) { c.fillStyle = quente ? 'rgba(150,60,50,.55)' : 'rgba(40,60,120,.55)'; const cw = w * (0.25 + 0.2 * r()); c.fillRect(r() < 0.5 ? x : x + w - cw, y, cw, h); }
      if (r() < 0.2) { c.fillStyle = 'rgba(30,40,30,.8)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(x + w * (0.2 + r() * 0.6), y + h - 3 - r() * 8, 3 + r() * 3, 2, r() * 3, 0, TAU); c.fill(); } }
      if (r() < 0.3) { const gl = c.createRadialGradient(x + w / 2, y + 4, 0, x + w / 2, y + 4, w * 0.6); gl.addColorStop(0, 'rgba(255,250,230,.8)'); gl.addColorStop(1, 'rgba(255,250,230,0)'); c.fillStyle = gl; c.fillRect(x, y, w, h); }
      if (!quente && r() < 0.5) TV.push({ x, y, w, h, ph: r() * 10 });
    } else {
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#4a5296'); g.addColorStop(1, '#1a1a40'); c.fillStyle = g; c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(200,210,255,.12)'; c.beginPath(); c.moveTo(x + w * 0.2, y); c.lineTo(x + w * 0.45, y); c.lineTo(x + w * 0.1, y + h); c.lineTo(x, y + h); c.lineTo(x, y + h * 0.6); c.fill();
    }
    if (on && r() < 0.25) { c.fillStyle = 'rgba(120,60,40,.35)'; for (let yy = y + 2; yy < y + h * (0.3 + r() * 0.6); yy += 3) c.fillRect(x, yy, w, 1.2); }
    c.fillStyle = '#17132e'; c.fillRect(x + w / 2 - 1, y, 2, h); c.fillRect(x, y + h * 0.45, w, 1.5);
    c.fillStyle = 'rgba(170,180,240,.35)'; c.fillRect(x - 2, y + h + 2, w + 4, 1.4);
  }
  function roupas(c, x, y, w, r) {
    c.strokeStyle = 'rgba(200,200,240,.5)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y + 3, x + w, y); c.stroke();
    const cores = ['#c0485a', '#e0c070', '#5a8ad0', '#e8e4f0', '#5aa070', '#d07ab0'];
    for (let xx = x + 4; xx < x + w - 8; xx += 9 + r() * 6) { const ww = 6 + r() * 6, hh = 8 + r() * 9; c.fillStyle = cores[(r() * cores.length) | 0];
      c.fillRect(xx, y + 1, ww, hh); c.fillStyle = 'rgba(10,8,30,.35)'; c.fillRect(xx + ww * 0.6, y + 1, ww * 0.4, hh); }
  }
  function vasoSacada(c, x, y, r) { c.fillStyle = '#6a3a3a'; c.fillRect(x - 5, y - 8, 10, 8); c.fillStyle = '#1d3a34';
    for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(x + (r() - 0.5) * 10, y - 12 - r() * 8, 4, 2, r() * 3, 0, TAU); c.fill(); } }
  function parabolica(c, x, base, e) {
    c.save(); c.translate(x, base); c.scale(e, e);
    c.strokeStyle = '#231f4c'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -16); c.stroke();
    c.fillStyle = '#4a4482'; c.beginPath(); c.ellipse(-2, -24, 8, 14, -0.5, 0, TAU); c.fill();
    c.fillStyle = 'rgba(200,210,255,.55)'; c.beginPath(); c.ellipse(-1, -25, 5.5, 11, -0.5, -1.2, 1.2); c.fill();
    c.strokeStyle = '#8f92c8'; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, -24); c.lineTo(10, -30); c.stroke();
    c.restore();
  }
  function caixaDagua(c, x, base) {
    c.strokeStyle = '#231f4c'; c.lineWidth = 3; for (const dx of [6, 30, 54]) { c.beginPath(); c.moveTo(x + dx, base); c.lineTo(x + dx, base - 26); c.stroke(); }
    c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 6, base - 4); c.lineTo(x + 54, base - 22); c.moveTo(x + 6, base - 22); c.lineTo(x + 54, base - 4); c.stroke();
    const g = c.createLinearGradient(x, 0, x + 60, 0); g.addColorStop(0, '#2e2a5c'); g.addColorStop(0.7, '#48427e'); g.addColorStop(1, '#8d90d0');
    c.fillStyle = g; c.fillRect(x, base - 72, 60, 46); c.beginPath(); c.moveTo(x - 3, base - 72); c.lineTo(x + 30, base - 92); c.lineTo(x + 63, base - 72); c.fill();
    c.strokeStyle = 'rgba(20,16,44,.7)'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x, base - 72 + i * 11.5); c.lineTo(x + 60, base - 72 + i * 11.5); c.stroke(); }
    c.strokeStyle = 'rgba(210,220,255,.6)'; c.beginPath(); c.moveTo(x + 30, base - 92); c.lineTo(x + 63, base - 72); c.stroke();
  }

  // ---------- 8. terraço (primeiro plano) ----------
  const PAR = 892, PISO = 958;                         // topo do parapeito, linha do piso
  const VARAL = { ax: 46, ay: 552, bx: 1402, by: 664, flecha: 118 };
  const varal = (u, t) => { const sw = Math.sin(t * 0.7) * 5; return { x: mix(VARAL.ax, VARAL.bx, u) + Math.sin(u * Math.PI) * sw * 0.4, y: mix(VARAL.ay, VARAL.by, u) + VARAL.flecha * 4 * u * (1 - u) + Math.sin(u * Math.PI) * sw }; };
  const LAMP = (() => { const r = rng(91), a = []; for (let u = 0.035; u < 0.99; u += 0.0385) a.push({ u, f: 0.8 + r() * 2, ph: r() * TAU, k: 0.85 + r() * 0.3, amb: r() < 0.25 }); return a; })();
  const HEROI = { x: 560 };
  const LANTERNA = { x: 410, y: 1002 };
  function silhueta(c, forma, base, borda, dx, dy, ctxW, ctxH, x0, y0, quente) {
    // desenha a forma na cor da borda e, por cima, a mesma forma deslocada na cor da base: sobra a borda iluminada
    const L = camada(x0, y0, ctxW, ctxH), k = L.c;
    k.fillStyle = k.strokeStyle = cor(borda); forma(k); k.globalCompositeOperation = 'source-atop';
    k.save(); k.translate(dx, dy); k.fillStyle = k.strokeStyle = cor(base); forma(k); k.restore();
    if (quente) {   // luz quente da lanterna/lâmpadas vindo de um lado
      const g = k.createRadialGradient(quente.x, quente.y, 0, quente.x, quente.y, quente.r);
      g.addColorStop(0, cor(quente.col, quente.a)); g.addColorStop(1, cor(quente.col, 0)); k.fillStyle = g; k.fillRect(x0, y0, ctxW, ctxH);
    }
    c.drawImage(L.cv, x0, y0, ctxW, ctxH);
  }
  // tubo afunilado por uma curva suave (Catmull-Rom): braços, pernas, rabo de cavalo
  function tubo(k, pts, ws, n = 28) {
    const P = [], Wd = [], m = pts.length - 1;
    for (let i = 0; i <= n; i++) { const s = i / n * m, j = Math.min(m - 1, Math.floor(s)), u = s - j;
      const p0 = pts[Math.max(0, j - 1)], p1 = pts[j], p2 = pts[j + 1], p3 = pts[Math.min(m, j + 2)];
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
      P.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]); Wd.push(mix(ws[j], ws[j + 1], u)); }
    const Lf = [], Rt = [];
    for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = Wd[i] / 2;
      Lf.push([P[i][0] - dy / l * w, P[i][1] + dx / l * w]); Rt.push([P[i][0] + dy / l * w, P[i][1] - dx / l * w]); }
    k.beginPath(); Lf.forEach((p, i) => i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])); for (let i = n; i >= 0; i--) k.lineTo(Rt[i][0], Rt[i][1]); k.closePath(); k.fill();
    k.beginPath(); k.arc(P[0][0], P[0][1], Wd[0] / 2, 0, TAU); k.fill(); k.beginPath(); k.arc(P[n][0], P[n][1], Wd[n] / 2, 0, TAU); k.fill();
    return P;
  }
  function desenhaFrente(L) {
    const c = L.c, r = rng(101);
    // poste do varal
    c.fillStyle = '#1c1730'; c.fillRect(VARAL.ax - 5, VARAL.ay - 8, 10, PISO + 40 - VARAL.ay); c.fillStyle = 'rgba(255,190,120,.4)'; c.fillRect(VARAL.ax + 3, VARAL.ay, 2, PISO - VARAL.ay);
    // piso em perspectiva
    const VP = { x: 700, y: 760 };
    c.save(); c.beginPath(); c.moveTo(-M, PISO); c.lineTo(1262, PISO); c.lineTo(1520, H); c.lineTo(-M, H); c.clip();
    { const g = c.createLinearGradient(0, PISO, 0, H); g.addColorStop(0, '#3a2c48'); g.addColorStop(1, '#22182c'); c.fillStyle = g; c.fillRect(-M, PISO, 1700, H - PISO); }
    c.strokeStyle = 'rgba(14,8,22,.55)'; c.lineWidth = 1.5;
    for (let i = 0, y = PISO + 9; y < H; i++, y += 9 * Math.pow(1.38, i)) { c.beginPath(); c.moveTo(-M, y); c.lineTo(1600, y); c.stroke(); }
    for (let xb = -900; xb < 2600; xb += 150) { c.beginPath(); c.moveTo(VP.x + (xb - VP.x) * ((PISO - VP.y) / (H - VP.y)), PISO); c.lineTo(xb, H); c.stroke(); }
    // poça (reflete as lâmpadas: cada frame) — aqui só o fundo escuro e liso
    c.fillStyle = '#141433'; c.beginPath(); c.ellipse(860, 1042, 170, 24, -0.02, 0, TAU); c.fill();
    c.restore();
    // luz da lanterna e das lâmpadas no chão
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [x, y, rx, ry, a] of [[LANTERNA.x, LANTERNA.y + 10, 260, 60, 0.42], [600, 975, 520, 70, 0.18], [1050, 990, 420, 60, 0.12]]) {
      c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(255,150,70,${a})`); g.addColorStop(1, 'rgba(255,150,70,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
    c.restore();
    // parapeito: face de dentro (de frente para nós) e o topo
    { const g = c.createLinearGradient(0, PAR, 0, PISO); g.addColorStop(0, '#4a3a5e'); g.addColorStop(1, '#2c2140'); c.fillStyle = g; c.fillRect(-M, PAR + 8, 1402, PISO - PAR - 8);
      c.fillStyle = '#5a4b74'; c.fillRect(-M, PAR, 1404, 10); c.fillStyle = 'rgba(200,210,255,.5)'; c.fillRect(-M, PAR, 1404, 1.6);
      c.fillStyle = 'rgba(20,12,30,.5)'; c.fillRect(-M, PAR + 10, 1404, 3); }
    c.fillStyle = 'rgba(15,8,25,.4)'; for (let x = -M + 60; x < 1262; x += 118) c.fillRect(x, PAR + 10, 2, PISO - PAR - 10);
    // parapeito lateral, vindo na nossa direção
    c.fillStyle = '#2e2342'; c.beginPath(); c.moveTo(1262, PAR + 10); c.lineTo(1262, PISO); c.lineTo(1470, H); c.lineTo(1470, H - 70); c.fill();
    c.fillStyle = '#5a4b74'; c.beginPath(); c.moveTo(1252, PAR); c.lineTo(1272, PAR); c.lineTo(1540, H - 68); c.lineTo(1468, H - 68); c.fill();
    c.fillStyle = 'rgba(200,210,255,.45)'; c.beginPath(); c.moveTo(1268, PAR); c.lineTo(1272, PAR); c.lineTo(1540, H - 68); c.lineTo(1532, H - 68); c.fill();
    // manchas e rachaduras no concreto
    for (let i = 0; i < 26; i++) { const x = -M + r() * 1400, w = 6 + r() * 20; const g = c.createLinearGradient(0, PAR + 12, 0, PAR + 12 + 20 + r() * 40); g.addColorStop(0, 'rgba(15,8,25,.35)'); g.addColorStop(1, 'rgba(15,8,25,0)'); c.fillStyle = g; c.fillRect(x, PAR + 12, w, 60); }
    c.strokeStyle = 'rgba(15,8,25,.5)'; c.lineWidth = 1;
    for (let i = 0; i < 7; i++) { let x = -M + r() * 1400, y = PAR + 14 + r() * 30; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.3) * 10; y += r() * 6; c.lineTo(x, y); } c.stroke(); }
    // lanterna no chão
    lanterna(c, LANTERNA.x, LANTERNA.y);
    // vasos
    vaso(c, 150, 1012, 150, 118, [150, 78, 60]); vaso(c, 318, 1046, 92, 68, [110, 70, 90]); vaso(c, 1192, 1034, 76, 58, [140, 84, 66]);
    mesinha(c, 905, 1000);
    // telescópio
    telescopio(c);
    // pétalas do ipê caídas: no topo do parapeito e espalhadas pelo chão (mais perto da árvore, mais pétalas)
    for (let i = 0; i < 230; i++) { const noPar = i < 70, x = noPar ? -M + Math.pow(r(), 1.6) * 1300 : -M + Math.pow(r(), 1.4) * 1500, y = noPar ? PAR + 1 + r() * 8 : PISO + 6 + r() * (H - PISO - 6);
      const velha = r() < 0.3, s = (noPar ? 2.2 : 2.6 + (y - PISO) * 0.025) * (0.7 + r() * 0.6);
      c.fillStyle = velha ? 'rgba(150,70,110,.8)' : (r() < 0.5 ? 'rgba(240,120,186,.9)' : 'rgba(255,170,215,.9)');
      c.beginPath(); c.ellipse(x, y, s, s * (noPar ? 0.4 : 0.55), r() * 3, 0, TAU); c.fill(); }
    // pessoa e gato
    pessoa(c); gatoCorpo(c);
  }
  function lanterna(c, x, y) {
    c.fillStyle = '#1c1426'; c.fillRect(x - 15, y - 4, 30, 8); c.fillRect(x - 13, y - 48, 26, 6); c.beginPath(); c.moveTo(x - 10, y - 48); c.lineTo(x, y - 60); c.lineTo(x + 10, y - 48); c.fill();
    c.strokeStyle = '#1c1426'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 62, 6, Math.PI, 0); c.stroke();
    const g = c.createRadialGradient(x, y - 22, 0, x, y - 22, 16); g.addColorStop(0, '#fff2c8'); g.addColorStop(0.4, '#ffb560'); g.addColorStop(1, '#a8502e'); c.fillStyle = g; c.fillRect(x - 11, y - 42, 22, 38);
    c.fillStyle = '#1c1426'; c.fillRect(x - 1, y - 42, 2, 38); c.fillRect(x - 11, y - 42, 1.5, 38); c.fillRect(x + 9.5, y - 42, 1.5, 38);
  }
  function vaso(c, x, y, w, h, col) {
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, cor(mixC(col, [30, 20, 40], 0.55))); g.addColorStop(0.55, cor(col)); g.addColorStop(1, cor(mixC(col, [255, 190, 130], 0.3)));
    c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, y - h); c.lineTo(x + w / 2, y - h); c.lineTo(x + w * 0.36, y); c.lineTo(x - w * 0.36, y); c.fill();
    c.fillStyle = cor(mixC(col, [255, 200, 150], 0.18)); c.fillRect(x - w / 2 - 5, y - h - 4, w + 10, 16);
    c.fillStyle = 'rgba(255,220,180,.35)'; c.fillRect(x - w / 2 - 5, y - h - 4, w + 10, 2);
    c.fillStyle = 'rgba(10,5,20,.45)'; c.beginPath(); c.ellipse(x, y + 2, w * 0.45, 7, 0, 0, TAU); c.fill();
  }
  function mesinha(c, x, y) {
    c.fillStyle = '#2a1c2e'; c.fillRect(x - 4, y - 40, 8, 44); c.fillRect(x - 26, y + 2, 52, 5);
    c.fillStyle = '#5a3a3a'; c.beginPath(); c.ellipse(x, y - 42, 46, 10, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,180,120,.35)'; c.beginPath(); c.ellipse(x, y - 44, 44, 7, 0, Math.PI, TAU); c.fill();
    c.fillStyle = '#3a5a8a'; c.fillRect(x - 36, y - 52, 30, 7); c.fillStyle = '#b84a3a'; c.fillRect(x - 33, y - 58, 26, 6); c.fillStyle = 'rgba(255,240,220,.6)'; c.fillRect(x - 33, y - 52, 26, 1);
    c.fillStyle = '#e8e0f0'; c.fillRect(x + 8, y - 64, 18, 20); c.beginPath(); c.ellipse(x + 17, y - 64, 9, 3, 0, 0, TAU); c.fill();
    c.fillStyle = '#5a3020'; c.beginPath(); c.ellipse(x + 17, y - 64, 7.5, 2.2, 0, 0, TAU); c.fill();
    c.strokeStyle = '#e8e0f0'; c.lineWidth = 2.5; c.beginPath(); c.arc(x + 28, y - 55, 5, -1.3, 1.3); c.stroke();
    c.fillStyle = 'rgba(80,60,140,.45)'; c.fillRect(x + 8, y - 64, 6, 20);
  }
  function vapor(c, t) {
    const x = 922, y = 936; c.save(); c.lineCap = 'round';
    for (let k = 0; k < 3; k++) { const s = ((t * 0.35 + k / 3) % 1); c.strokeStyle = `rgba(230,225,255,${0.22 * Math.sin(Math.PI * s)})`; c.lineWidth = 3 + s * 4; c.beginPath();
      for (let i = 0; i <= 10; i++) { const v = i / 10, yy = y - v * 50 - s * 20, xx = x + Math.sin(v * 5 + t * 1.6 + k * 2) * (3 + v * 7); i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); }
    c.restore();
  }
  function telescopio(c) {
    const hx = 1060, hy = 900;
    c.strokeStyle = '#191330'; c.lineWidth = 4; c.lineCap = 'round';
    for (const [fx, fy] of [[1012, 1046], [1078, 1058], [1112, 1028]]) { c.beginPath(); c.moveTo(hx, hy); c.lineTo(fx, fy); c.stroke(); }
    c.strokeStyle = 'rgba(200,210,255,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx + 1, hy); c.lineTo(1113, 1027); c.stroke();
    c.save(); c.translate(hx, hy - 8); c.rotate(-0.62);
    const g = c.createLinearGradient(0, -13, 0, 13); g.addColorStop(0, '#d9def5'); g.addColorStop(0.35, '#8b90c0'); g.addColorStop(1, '#2a2650');
    c.fillStyle = g; c.fillRect(-60, -12, 150, 24); c.fillStyle = '#1b1636'; c.fillRect(84, -14, 14, 28); c.fillRect(-66, -7, 10, 14);
    c.fillStyle = '#c94a3a'; c.fillRect(30, -12, 8, 24); c.fillStyle = '#6a6aa0'; c.fillRect(-10, -22, 40, 7);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-58, -10, 140, 2);
    c.restore(); c.lineCap = 'butt';
  }
  function pessoa(c) {
    // de perfil, sentada de lado no parapeito, olhando para cima e apontando para os meteoros.
    // coordenadas locais: (0,0) = onde ela senta; +x = para a frente (direita); -y = para cima. Escala E.
    const x0 = HEROI.x, y0 = PAR, E = 1.7;
    const T = (f) => (k) => { k.save(); k.translate(x0, y0); k.scale(E, E); k.lineCap = 'round'; k.lineJoin = 'round'; f(k); k.restore(); };
    const HC = { x: 4, y: -122, a: -0.5 };                    // centro da cabeça e inclinação (rosto virado para o céu)
    const Hf = (f) => T((k) => { k.translate(HC.x, HC.y); k.rotate(HC.a); f(k); });
    const hp = (px, py) => [HC.x + px * Math.cos(HC.a) - py * Math.sin(HC.a), HC.y + px * Math.sin(HC.a) + py * Math.cos(HC.a)];
    const bx = x0 - 150, by = y0 - 380, bw = 440, bh = 450;
    const lua = [196, 210, 255], quente = { x: LANTERNA.x - 10, y: LANTERNA.y - 30, r: 300, col: [255, 130, 60], a: 0.24 };
    const parte = (forma, base, borda = lua, q = quente, d = 3.2) => silhueta(c, forma, base, borda, -d, d, bw, bh, bx, by, q);
    const PELE = [96, 64, 80], PELE_B = [255, 214, 196];
    // 1 perna de trás, esticada sobre o parapeito, e o tênis em pé
    parte(T((k) => { tubo(k, [[2, -14], [30, -21], [56, -22], [80, -15], [101, -11]], [30, 24, 19, 15, 12]); }), [17, 17, 38]);
    parte(T((k) => { k.beginPath(); k.moveTo(95, -14); k.lineTo(96, -4); k.quadraticCurveTo(99, 1, 104, 0); k.lineTo(121, -20); k.quadraticCurveTo(124, -27, 118, -32);
      k.quadraticCurveTo(113, -33, 110, -27); k.lineTo(104, -19); k.closePath(); k.fill(); }), [96, 94, 136], [230, 232, 255]);
    // 2 braço de trás (abraça o joelho; quase todo escondido)
    parte(T((k) => { tubo(k, [[-4, -80], [4, -58], [16, -46], [24, -42]], [14, 12.5, 11, 10]); }), [24, 24, 62]);
    // 3 pescoço
    parte(T((k) => { tubo(k, [[1, -92], [4, -102], [7, -110]], [11, 10, 10]); }), mixC(PELE, [20, 14, 30], 0.3), PELE_B);
    // 4 tronco: moletom com o capuz caído nas costas
    parte(T((k) => { k.beginPath(); k.moveTo(-30, 0);
      k.bezierCurveTo(-38, -22, -37, -52, -31, -74); k.bezierCurveTo(-28, -86, -31, -96, -25, -103);
      k.bezierCurveTo(-18, -111, -6, -109, -2, -99); k.lineTo(5, -96);
      k.bezierCurveTo(15, -92, 19, -80, 18, -66); k.bezierCurveTo(16, -50, 14, -36, 19, -22);
      k.bezierCurveTo(21, -14, 19, -6, 12, -2); k.closePath(); k.fill(); }), [34, 34, 84]);
    // 5 perna da frente, joelho dobrado, e o tênis apoiado no parapeito
    parte(T((k) => { tubo(k, [[-6, -14], [18, -40], [41, -60], [50, -36], [54, -14]], [33, 27, 20, 16, 13]); }), [24, 24, 52]);
    parte(T((k) => { k.beginPath(); k.moveTo(47, -19); k.lineTo(45, -6); k.quadraticCurveTo(45, 0, 50, 0); k.lineTo(80, 0); k.quadraticCurveTo(85, -1, 83, -6);
      k.quadraticCurveTo(80, -10, 71, -12); k.lineTo(60, -18); k.quadraticCurveTo(56, -22, 51, -22); k.closePath(); k.fill(); }), [116, 112, 160], [235, 236, 255]);
    // 7 braço da frente, apontando para os meteoros
    parte(T((k) => { tubo(k, [[-9, -82], [7, -86], [24, -92], [40, -110], [53, -126]], [16, 14.5, 13, 11.5, 10.5]); }), [40, 40, 96]);
    parte(T((k) => { k.beginPath(); k.ellipse(57.5, -131, 4.6, 3.6, -0.9, 0, TAU); k.fill();            // mão pequena
      tubo(k, [[58.5, -134], [61, -138.5], [63, -142]], [3, 2.6, 2.2]);                                    // indicador, curto e fino
      tubo(k, [[55, -131], [58.5, -134.5]], [2.6, 2.2]);                                                   // polegar
      k.beginPath(); k.ellipse(60.5, -130.5, 3, 2.4, -0.8, 0, TAU); k.fill(); }), PELE, PELE_B, quente, 2); // dedos dobrados
    // 8 cabeça de perfil: testa, nariz, boca, queixo
    parte(Hf((k) => { k.beginPath(); k.moveTo(-12, 10);
      k.bezierCurveTo(-19, 2, -19, -12, -10, -18); k.bezierCurveTo(-3, -22, 7, -19, 11, -12);
      k.quadraticCurveTo(13.5, -8, 13, -5); k.quadraticCurveTo(12.2, -3, 13.4, -1.2); k.quadraticCurveTo(15.6, 2, 17.4, 3.6);
      k.quadraticCurveTo(18.4, 5.4, 15.2, 6.4); k.quadraticCurveTo(17.4, 8, 16.6, 9.8); k.lineTo(15, 10.6);
      k.quadraticCurveTo(17, 12, 15.6, 13.8); k.quadraticCurveTo(14, 14.8, 14.4, 16.2); k.quadraticCurveTo(14.6, 19, 10.5, 19.6);
      k.quadraticCurveTo(4, 19.6, -1, 15); k.lineTo(-4, 14); k.closePath(); k.fill(); }), PELE, PELE_B, quente, 2.4);
    // 9 cabelo e rabo de cavalo (cai com a gravidade, então é desenhado fora do giro da cabeça)
    const at = hp(-15, -11);
    parte((k) => { Hf((k) => { k.beginPath(); k.moveTo(10, -13.5); k.bezierCurveTo(6, -25, -11, -26, -18, -14); k.bezierCurveTo(-22, -6, -20, 4, -14, 9);
        k.quadraticCurveTo(-9, 6, -6, 0); k.quadraticCurveTo(-2, -6, 2, -9); k.quadraticCurveTo(6, -10, 10, -13.5); k.closePath(); k.fill(); })(k);
      T((k) => { tubo(k, [[at[0] + 2, at[1]], [at[0] - 10, at[1] + 1], [at[0] - 18, at[1] + 11], [at[0] - 19, at[1] + 26], [at[0] - 14, at[1] + 38], [at[0] - 17, at[1] + 47], [at[0] - 12, at[1] + 52]], [11, 14, 13, 10.5, 7, 3.5, 1.2]);
        tubo(k, [[at[0] - 6, at[1] + 2], [at[0] - 22, at[1] + 18], [at[0] - 24, at[1] + 32], [at[0] - 21, at[1] + 40]], [4, 4, 2.6, 1]); })(k);
      Hf((k) => { tubo(k, [[-12, 6], [-12, 13], [-9, 18]], [2.4, 1.8, 0.8]); tubo(k, [[8, -12], [9.5, -6], [8.6, -1]], [2.2, 1.6, 0.7]); })(k); },
      [18, 14, 32], [176, 186, 255], quente, 2.6);
    // 10 detalhes por cima: orelha, olho, sobrancelha, elástico, cordão, bolso, costuras, tênis, mechas
    Hf((k) => {
      k.fillStyle = cor(mixC(PELE, [30, 20, 40], 0.25)); k.beginPath(); k.ellipse(-3.5, 2, 3.3, 5, -0.25, 0, TAU); k.fill();
      k.strokeStyle = 'rgba(30,18,36,.7)'; k.lineWidth = 0.9; k.beginPath(); k.arc(-3.2, 2, 2.2, -1.2, 1.6); k.stroke();
      k.strokeStyle = 'rgba(255,220,205,.5)'; k.lineWidth = 0.7; k.beginPath(); k.arc(-3.5, 2, 3.2, -1.9, -0.6); k.stroke();
      k.fillStyle = '#140e1e'; k.beginPath(); k.ellipse(9.6, -3, 2.1, 1.05, 0.1, 0, TAU); k.fill();                         // olho
      k.strokeStyle = '#140e1e'; k.lineWidth = 0.8; k.beginPath(); k.moveTo(7.6, -3.9); k.quadraticCurveTo(10, -5, 12.2, -3.8); k.stroke();
      k.fillStyle = 'rgba(210,255,240,.95)'; k.beginPath(); k.arc(10.5, -3.3, 0.55, 0, TAU); k.fill();                    // brilho dos meteoros no olho
      k.strokeStyle = 'rgba(20,14,32,.9)'; k.lineWidth = 0.8; k.beginPath(); k.moveTo(7.2, -7.4); k.quadraticCurveTo(10, -9.2, 12.6, -7.8); k.stroke();   // sobrancelha fina
      k.lineWidth = 0.6; for (const [ax, ay] of [[11.2, -3.9], [12, -3.6], [12.6, -3.1]]) { k.beginPath(); k.moveTo(ax, ay); k.lineTo(ax + 1.2, ay - 1.1); k.stroke(); }   // cílios
      k.fillStyle = 'rgba(170,70,95,.3)'; k.beginPath(); k.ellipse(16, 8.8, 0.8, 0.7, 0.3, 0, TAU); k.fill(); k.beginPath(); k.ellipse(16, 12.3, 0.9, 0.8, 0.3, 0, TAU); k.fill();   // lábios
      k.fillStyle = '#ffd27a'; k.beginPath(); k.arc(-3.6, 8.2, 1.3, 0, TAU); k.fill();                                       // brinco
      k.fillStyle = 'rgba(255,240,200,.9)'; k.beginPath(); k.arc(-3.2, 7.8, 0.5, 0, TAU); k.fill();
      k.strokeStyle = 'rgba(60,30,50,.55)'; k.lineWidth = 0.8; k.beginPath(); k.moveTo(15.2, 10.8); k.lineTo(13.4, 11); k.stroke();                     // canto da boca
      k.fillStyle = 'rgba(200,90,110,.14)'; k.beginPath(); k.ellipse(7, 5, 3, 2, 0, 0, TAU); k.fill();                   // bochecha
      k.strokeStyle = 'rgba(150,160,230,.28)'; k.lineWidth = 0.7;
      for (let i = 0; i < 6; i++) { k.beginPath(); k.moveTo(9 - i * 1.2, -15 - i * 0.7); k.bezierCurveTo(2 - i, -22 + i * 0.3, -10 - i * 0.6, -21 + i * 0.6, -16 + i * 0.4, -10 + i); k.stroke(); }
      k.fillStyle = '#e0584a'; k.beginPath(); k.ellipse(-15.5, -10.5, 2.4, 3.6, 0.6, 0, TAU); k.fill();                    // elástico (acento quente)
      k.fillStyle = 'rgba(255,200,170,.7)'; k.beginPath(); k.ellipse(-14.8, -11.6, 0.9, 1.6, 0.6, 0, TAU); k.fill();
    })(c);
    T((k) => {
      k.strokeStyle = 'rgba(205,210,255,.75)'; k.lineWidth = 1.1;                       // cordão do capuz
      k.beginPath(); k.moveTo(5, -95); k.quadraticCurveTo(7, -88, 6.5, -80); k.moveTo(8, -94); k.quadraticCurveTo(11, -87, 11, -81); k.stroke();
      k.fillStyle = 'rgba(205,210,255,.8)'; k.fillRect(5.5, -80, 2, 3); k.fillRect(10, -81, 2, 3);
      k.strokeStyle = 'rgba(16,14,40,.6)'; k.lineWidth = 1.2;
      k.beginPath(); k.moveTo(1, -46); k.quadraticCurveTo(9, -42, 13, -28); k.stroke();              // bolso canguru
      for (const [a, b, d] of [[-24, -60, 18], [-14, -40, 16], [-20, -78, 12]]) { k.beginPath(); k.moveTo(a, b); k.quadraticCurveTo(a + 7, b + d / 2, a + 2, b + d); k.stroke(); }   // dobras
      k.beginPath(); k.moveTo(20, -88); k.quadraticCurveTo(25, -96, 30, -95); k.moveTo(28, -98); k.quadraticCurveTo(32, -104, 36, -103); k.stroke();   // dobras da manga
      k.strokeStyle = 'rgba(200,205,255,.55)'; k.lineWidth = 1.6; k.beginPath(); k.moveTo(49, -126); k.lineTo(57, -119); k.stroke();   // punho
      k.strokeStyle = 'rgba(14,14,36,.55)'; k.lineWidth = 1;
      k.strokeStyle = 'rgba(14,14,36,.3)'; k.beginPath(); k.moveTo(4, -30); k.quadraticCurveTo(22, -46, 34, -58); k.stroke();       // costura da calça
      k.strokeStyle = 'rgba(200,205,255,.45)'; k.lineWidth = 1.5; k.beginPath(); k.moveTo(47, -20); k.lineTo(58, -19); k.stroke();       // barra da calça
      k.fillStyle = 'rgba(245,245,255,.9)'; k.fillRect(45.5, -3.2, 36, 3.2);                         // sola branca
      k.fillStyle = '#e0584a'; k.beginPath(); k.moveTo(52, -10); k.quadraticCurveTo(62, -8, 72, -6); k.lineTo(70, -9); k.quadraticCurveTo(62, -11, 53, -13); k.fill();   // faixa do tênis
      k.strokeStyle = 'rgba(40,36,70,.8)'; k.lineWidth = 0.9; for (let i = 0; i < 4; i++) { k.beginPath(); k.moveTo(56 + i * 3.6, -19 + i * 1.8); k.lineTo(59 + i * 3.6, -15.5 + i * 1.8); k.stroke(); }
      k.fillStyle = 'rgba(245,245,255,.85)'; k.beginPath(); k.moveTo(98, 0); k.lineTo(104, 0.5); k.lineTo(122, -21); k.lineTo(119, -23); k.closePath(); k.fill();   // sola do tênis de trás
      k.fillStyle = 'rgba(14,12,30,.45)'; k.beginPath(); k.ellipse(18, 2, 52, 3.5, 0, 0, TAU); k.fill();           // sombra no parapeito
    })(c);
    // luz quente das lâmpadas no alto da cabeça e no ombro
    c.save(); c.globalCompositeOperation = 'lighter';
    T((k) => { k.strokeStyle = 'rgba(255,170,100,.35)'; k.lineWidth = 1.6; k.beginPath(); k.moveTo(-31, -80); k.quadraticCurveTo(-30, -96, -22, -104); k.stroke(); })(c);
    c.restore();
  }
  const GATO = { x: 830 };
  function gatoCorpo(c) {
    const x = GATO.x, y = PAR;
    const forma = (k) => {
      k.beginPath(); k.moveTo(x - 18, y + 1); k.bezierCurveTo(x - 24, y - 20, x - 18, y - 42, x - 6, y - 48); k.bezierCurveTo(x + 8, y - 50, x + 18, y - 30, x + 20, y + 1); k.fill();
      k.beginPath(); k.ellipse(x - 2, y - 56, 13, 12, 0, 0, TAU); k.fill();
      k.beginPath(); k.moveTo(x - 13, y - 60); k.lineTo(x - 12, y - 78); k.lineTo(x - 3, y - 66); k.fill();
      k.beginPath(); k.moveTo(x + 3, y - 66); k.lineTo(x + 10, y - 78); k.lineTo(x + 11, y - 59); k.fill();
    };
    const E = 1.4, f2 = (k) => { k.save(); k.translate(x, y); k.scale(E, E); k.translate(-x, -y); forma(k); k.restore(); };
    silhueta(c, f2, [20, 18, 46], [170, 186, 255], -2.6, 2.6, 120, 140, x - 60, y - 130);
  }
  // folhas (cada frame: balançam no vento)
  const FOLHAS = (() => { const r = rng(121), a = [];
    for (let i = 0; i < 11; i++) a.push({ x: 150 + (r() - 0.5) * 30, y: 900, ang: -Math.PI / 2 + (i / 10 - 0.5) * 2.3 + (r() - 0.5) * 0.2, len: 170 + r() * 150, wid: 44 + r() * 26, curv: (r() - 0.5) * 0.6, tipo: 'bananeira', ph: r() * TAU });
    for (let i = 0; i < 8; i++) a.push({ x: 318, y: 982, ang: -Math.PI / 2 + (i / 7 - 0.5) * 2.6, len: 90 + r() * 50, wid: 0, curv: (i / 7 - 0.5) * 1.2, tipo: 'samambaia', ph: r() * TAU });
    for (let i = 0; i < 6; i++) a.push({ x: 1192, y: 980, ang: -Math.PI / 2 + (i / 5 - 0.5) * 1.6, len: 46 + r() * 30, wid: 16, curv: (r() - 0.5) * 0.5, tipo: 'folhinha', ph: r() * TAU });
    a.sort((p, q) => p.len - q.len); return a; })();
  function desenhaFolhas(c, t) {
    for (const f of FOLHAS) {
      const sw = (X.vento ? 1 : 0) * (Math.sin(t * 1.3 + f.ph) * 0.035 + Math.sin(t * 0.47 + f.x * 0.01) * 0.03);
      const a = f.ang + sw, ca = Math.cos(a), sa = Math.sin(a);
      if (f.tipo === 'samambaia') {
        const pts = []; for (let i = 0; i <= 16; i++) { const s = i / 16, b = a + f.curv * s * s; pts.push([f.x + Math.cos(b) * f.len * s * (1 - s * 0.1), f.y + Math.sin(b) * f.len * s + s * s * f.len * 0.35]); }
        c.strokeStyle = '#1f3a2c'; c.lineWidth = 1.6; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
        for (let i = 1; i < 16; i++) { const p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, ll = 16 * (1 - i / 17) + 3;
          for (const sg of [-1, 1]) { c.fillStyle = i % 3 ? '#2c5a3c' : '#3a6e48'; c.beginPath(); c.ellipse(p[0] - dy / l * ll * 0.5 * sg, p[1] + dx / l * ll * 0.5 * sg, ll * 0.55, 2.3, Math.atan2(dx, -dy) * sg + (sg < 0 ? Math.PI : 0), 0, TAU); c.fill(); } }
        INFO.folhas++; continue;
      }
      // folha larga: contorno pela nervura, largura em seno
      const N = 18, esq = [], dir = [], mid = [];
      for (let i = 0; i <= N; i++) { const s = i / N, b = a + f.curv * s, px = f.x + Math.cos(a) * f.len * s * 0.15 + Math.cos(b) * f.len * s * 0.85, py = f.y + Math.sin(a) * f.len * s * 0.15 + Math.sin(b) * f.len * s * 0.85 + s * s * f.len * 0.25;
        const wv = Math.sin(Math.pow(s, 0.75) * Math.PI) * f.wid * 0.5, nx = -Math.sin(b), ny = Math.cos(b); mid.push([px, py]); esq.push([px + nx * wv, py + ny * wv]); dir.push([px - nx * wv, py - ny * wv]); }
      const g = c.createLinearGradient(f.x, f.y, mid[N][0], mid[N][1]); g.addColorStop(0, '#16302a'); g.addColorStop(1, f.tipo === 'folhinha' ? '#3d7a52' : '#2a5a48');
      c.fillStyle = g; c.beginPath(); esq.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (let i = N; i >= 0; i--) c.lineTo(dir[i][0], dir[i][1]); c.fill();
      c.fillStyle = 'rgba(120,190,140,.18)'; c.beginPath(); esq.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (let i = N; i >= 0; i--) c.lineTo(mid[i][0], mid[i][1]); c.fill();
      c.strokeStyle = 'rgba(160,210,170,.16)'; c.lineWidth = 0.8; for (let i = 2; i < N - 1; i++) { const p = mid[i], q = esq[i + 1]; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }
      // borda quente (luz das lâmpadas por cima) e borda fria (lua)
      c.strokeStyle = 'rgba(255,170,100,.55)'; c.lineWidth = 1.4; c.beginPath(); esq.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
      c.strokeStyle = 'rgba(160,180,255,.3)'; c.lineWidth = 1; c.beginPath(); dir.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
      c.strokeStyle = 'rgba(120,170,120,.5)'; c.lineWidth = 1.2; c.beginPath(); mid.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
      if (f.tipo === 'bananeira') { c.strokeStyle = 'rgba(8,16,14,.75)'; c.lineWidth = 1.3;
        for (let i = 3; i < N - 1; i += 2 + (i % 3)) { const p = mid[i], q = (i % 2 ? esq : dir)[i + 1]; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); } }
      INFO.folhas++;
    }
  }

  // ---------- 9. galho de ipê-rosa ----------
  function desenhaGalho(L) {
    // copa cheia: galhos que se dividem 4 vezes, cachos ao longo de cada ramo, uma copa de fundo mais escura (profundidade)
    // e, na borda dos cachos, flores em trombeta (a forma da flor do ipê)
    const c = L.c, r = rng(141), cachos = [], galhos = [];
    function ramo(x, y, a, len, w, d) {
      const n = 9, pts = [[x, y]]; let px = x, py = y, aa = a;
      for (let i = 1; i <= n; i++) { aa += (r() - 0.5) * 0.34 - 0.004; px += Math.cos(aa) * len / n; py += Math.sin(aa) * len / n; pts.push([px, py]); }
      galhos.push([pts, w]);
      if (d > 0) { const nk = 2 + (r() < 0.65 ? 1 : 0); for (let k = 0; k < nk; k++) { const i = 2 + ((r() * (n - 3)) | 0), lado = k % 2 ? 1 : -1;
        ramo(pts[i][0], pts[i][1], aa + lado * (0.35 + r() * 0.55), len * (0.42 + r() * 0.26), w * 0.56, d - 1); } }
      for (let i = 4; i < n; i += 2) cachos.push({ x: pts[i][0] + (r() - 0.5) * 18, y: pts[i][1] + (r() - 0.5) * 14, R: (14 + 10 * r()) * (0.75 + d * 0.08), z: r() });
      cachos.push({ x: px, y: py, R: 22 + 14 * r() + d * 3, z: 0.3 + r() * 0.7 });
    }
    ramo(-M - 10, 6, 0.06, 820, 28, 4);
    ramo(-M - 10, 236, -0.2, 470, 16, 3);
    ramo(-M + 240, -80, 0.42, 420, 13, 3);
    const ok = cachos.filter(q => q.x < 1010 && q.y < 420 && q.y > -70);
    INFO.cachos = ok.length;
    function trombeta(x, y, a, s, col) {
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = cor(mixC(col, [70, 20, 60], 0.5)); c.beginPath(); c.ellipse(-s * 0.85, 0, s * 0.95, s * 0.27, 0, 0, TAU); c.fill();
      c.fillStyle = cor(col);
      for (let p = 0; p < 5; p++) { const pa = (p - 2) * 0.58; c.beginPath(); c.ellipse(s * 0.2 + Math.cos(pa) * s * 0.36, Math.sin(pa) * s * 0.62, s * 0.44, s * 0.3, pa, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(255,226,140,.9)'; c.beginPath(); c.ellipse(s * 0.12, 0, s * 0.22, s * 0.13, 0, 0, TAU); c.fill();
      c.restore(); INFO.flores++;
    }
    function cacho(q, fundo) {
      const { x, y, R } = q, subs = [], ns = 4 + ((r() * 4) | 0), tom = (r() - 0.5) * 30, apaga = fundo ? 0.5 : 0;
      for (let k = 0; k < ns; k++) { const a = r() * TAU, d = r() * R * 0.8; subs.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, R * (0.38 + r() * 0.34)]); }
      for (const [sx, sy, sr] of subs) { const g = c.createRadialGradient(sx, sy + sr * 0.3, 0, sx, sy, sr * 1.25);
        g.addColorStop(0, fundo ? 'rgba(70,30,90,.9)' : 'rgba(100,28,86,.92)'); g.addColorStop(1, 'rgba(80,24,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(sx, sy, sr * 1.25, 0, TAU); c.fill(); }
      if (!fundo) for (let k = 0; k < 4; k++) { const a = r() * TAU, d = R * (0.85 + r() * 0.4), fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d * 0.8;
        c.fillStyle = r() < 0.5 ? '#24402e' : '#2f5236'; c.beginPath(); c.ellipse(fx, fy, 7 + r() * 5, 2.6, a, 0, TAU); c.fill(); }
      const fl = [];
      for (const [sx, sy, sr] of subs) { const n = (sr * sr * (fundo ? 0.35 : 0.55)) | 0; for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * sr; fl.push([sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.85, sx, sy, sr]); } }
      fl.sort((a, b) => b[1] - a[1]);
      for (const [fx, fy, sx, sy, sr] of fl) {
        const cima = clamp((sy - fy) / sr * 0.5 + 0.5, 0, 1), lua = clamp(((fx - sx) * 0.7 + (sy - fy)) / sr * 0.5 + 0.5, 0, 1);
        let col = mixC(mixC([120 + tom, 36, 108], [238 + tom * 0.3, 100, 178 - tom * 0.5], cima), [255, 212, 240], lua * lua * lua * 0.85);
        col = mixC(col, [86, 52, 128], apaga);
        const s = (fundo ? 1.8 : 2.2) + r() * 2.8, rot = r() * TAU; c.fillStyle = cor(col);
        for (let p = 0; p < 5; p++) { const pa = rot + p * TAU / 5; c.beginPath(); c.ellipse(fx + Math.cos(pa) * s * 0.55, fy + Math.sin(pa) * s * 0.55, s * 0.6, s * 0.38, pa, 0, TAU); c.fill(); }
        if (!fundo && r() < 0.25) { c.fillStyle = 'rgba(255,230,150,.9)'; c.fillRect(fx - 0.6, fy - 0.6, 1.2, 1.2); }
        INFO.flores++;
      }
      if (!fundo) { const nt = 7 + ((r() * 6) | 0);    // trombetas na borda, apontando para fora
        for (let k = 0; k < nt; k++) { const a = r() * TAU, d = R * (0.75 + r() * 0.35), tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d * 0.82;
          const luz = clamp((Math.cos(a) * 0.6 - Math.sin(a) * 0.8) * 0.5 + 0.5, 0, 1);
          trombeta(tx, ty, a + (r() - 0.5) * 0.5, 4.5 + r() * 3, mixC([206 + tom * 0.3, 74, 156], [255, 200, 232], luz * 0.7)); } }
    }
    // 1 copa de fundo (mais escura e azulada: fica atrás dos galhos)
    ok.filter(q => q.z < 0.35).sort((a, b) => a.y - b.y).forEach(q => cacho({ ...q, R: q.R * 1.15 }, true));
    // 2 galhos: casca escura, borda iluminada pela lua por cima, nós e textura
    for (let [pts, w] of galhos) {
      if (pts[0][1] > 400) continue;
      { const j = pts.findIndex(p => p[1] > 425); if (j > 0) pts = pts.slice(0, j); if (pts.length < 2) continue; }
      const n = pts.length - 1, ws = pts.map((_, i) => Math.max(1.2, w * (1 - i / n * 0.62)));
      c.fillStyle = '#25182f'; tubo(c, pts, ws, 30);
      c.strokeStyle = 'rgba(175,182,245,.38)'; c.lineWidth = Math.max(0.8, w * 0.13); c.lineCap = 'round';
      c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0] + ws[i] * 0.12, p[1] - ws[i] * 0.4) : c.moveTo(p[0] + ws[i] * 0.12, p[1] - ws[i] * 0.4)); c.stroke();
      if (w > 6) { c.strokeStyle = 'rgba(10,6,18,.5)'; c.lineWidth = 0.9;
        for (let i = 1; i < n; i++) { const p = pts[i]; c.beginPath(); c.moveTo(p[0] - ws[i] * 0.3, p[1] + ws[i] * 0.15); c.lineTo(p[0] + ws[i] * 0.4, p[1] + ws[i] * 0.05); c.stroke(); } }
      c.strokeStyle = 'rgba(255,150,90,.16)'; c.lineWidth = Math.max(0.6, w * 0.08);     // um pouco da luz quente da cidade por baixo
      c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1] + ws[i] * 0.42) : c.moveTo(p[0], p[1] + ws[i] * 0.42)); c.stroke();
    }
    // 3 cachos da frente
    ok.filter(q => q.z >= 0.35).sort((a, b) => a.y - b.y).forEach(q => cacho(q, false));
  }
  const PETALAS = (() => { const r = rng(151), a = []; for (let i = 0; i < 120; i++) a.push({ x: -100 + r() * 1000, y: -40 + r() * 340, vy: 22 + r() * 26, vx: 30 + r() * 50, s: 2.5 + r() * 2.5, w: 1 + r() * 2, ph: r() * TAU, d: 700 + r() * 500 }); return a; })();

  // ---------- 2. meteoros ----------
  const METEOROS = (() => { const r = rng(171), a = [];
    const cores = [[160, 255, 220], [205, 225, 255], [225, 175, 255], [255, 225, 160], [170, 240, 255]];
    for (let i = 0; i < 110; i++) {
      let x, y; do { x = 200 + r() * 1700; y = 10 + r() * 430; } while (Math.hypot(x - MOON.x, y - MOON.y) < 90);
      const dx = x - RAD.x, dy = y - RAD.y, l = Math.hypot(dx, dy);
      a.push({ x, y, dx: dx / l, dy: dy / l, P: 6 + r() * 12, ph: r() * 30, dur: 0.55 + r() * 0.8, viagem: 180 + r() * 400, cauda: 110 + r() * 280, b: 0.55 + 0.45 * r(), w: 1.4 + r() * 1.5, c: cores[(r() * cores.length) | 0] });
    }
    return a; })();
  const BOLA = { x: 1590, y: 52, P: 18, dur: 2.6, viagem: 1080, cauda: 620 };
  { const dx = BOLA.x - RAD.x, dy = BOLA.y - RAD.y, l = Math.hypot(dx, dy); BOLA.dx = dx / l; BOLA.dy = dy / l; }
  function risco(c, hx, hy, dx, dy, len, w, col, I) {
    const tx = hx - dx * len, ty = hy - dy * len;
    let g = c.createLinearGradient(hx, hy, tx, ty); g.addColorStop(0, cor(col, 0.32 * I)); g.addColorStop(1, cor(col, 0));
    c.strokeStyle = g; c.lineWidth = w * 4.5; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
    g = c.createLinearGradient(hx, hy, tx, ty); g.addColorStop(0, cor([255, 255, 255], I)); g.addColorStop(0.12, cor(col, 0.9 * I)); g.addColorStop(1, cor(col, 0));
    c.strokeStyle = g; c.lineWidth = w; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
    const h = c.createRadialGradient(hx, hy, 0, hx, hy, w * 7); h.addColorStop(0, cor([255, 255, 255], 0.9 * I)); h.addColorStop(0.3, cor(col, 0.45 * I)); h.addColorStop(1, cor(col, 0));
    c.fillStyle = h; c.fillRect(hx - w * 7, hy - w * 7, w * 14, w * 14);
  }
  function desenhaMeteoros(c, t, forca) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    const n = Math.round(METEOROS.length * clamp(forca, 0, 1));
    for (let i = 0; i < n; i++) { const m = METEOROS[i], s = ((t + m.ph) % m.P + m.P) % m.P; if (s > m.dur) continue;
      const u = s / m.dur, I = m.b * Math.pow(Math.sin(Math.PI * u), 0.7) * (u > 0.75 ? 1 + (u - 0.75) * 2 : 1);
      risco(c, m.x + m.dx * m.viagem * u, m.y + m.dy * m.viagem * u, m.dx, m.dy, m.cauda * Math.min(1, u * 2.5), m.w, m.c, I); }
    // bola de fogo, com fragmentos e um rastro que fica brilhando
    const s = ((t % BOLA.P) + BOLA.P) % BOLA.P;
    if (s < BOLA.dur) {
      const u = s / BOLA.dur, I = Math.pow(Math.sin(Math.PI * u), 0.5), hx = BOLA.x + BOLA.dx * BOLA.viagem * u, hy = BOLA.y + BOLA.dy * BOLA.viagem * u;
      const len = BOLA.cauda * Math.min(1, u * 2.2);
      risco(c, hx, hy, BOLA.dx, BOLA.dy, len * 1.05, 7, [255, 150, 80], I * 0.7);
      risco(c, hx, hy, BOLA.dx, BOLA.dy, len, 4.2, [140, 255, 200], I);
      const g = c.createRadialGradient(hx, hy, 0, hx, hy, 90); g.addColorStop(0, cor([230, 255, 240], 0.75 * I)); g.addColorStop(0.2, cor([120, 255, 190], 0.3 * I)); g.addColorStop(1, 'rgba(80,200,150,0)');
      c.fillStyle = g; c.fillRect(hx - 90, hy - 90, 180, 180);
      const r = rng(5); for (let k = 0; k < 14; k++) { const atr = 20 + r() * 160 * u, lx = hx - BOLA.dx * atr + (r() - 0.5) * 18 * u, ly = hy - BOLA.dy * atr + (r() - 0.5) * 18 * u;
        const q = c.createRadialGradient(lx, ly, 0, lx, ly, 6); q.addColorStop(0, cor([255, 240, 190], 0.9 * I * (1 - atr / 200))); q.addColorStop(1, 'rgba(255,180,90,0)'); c.fillStyle = q; c.fillRect(lx - 6, ly - 6, 12, 12); }
    }
    if (s > BOLA.dur * 0.3 && s < BOLA.dur + 7) {    // rastro persistente: brilha e se desfaz devagar
      const idade = Math.max(0, s - BOLA.dur * 0.6), a = 0.22 * (1 - smooth(0, 7, idade)) * smooth(0.3, 1, s / BOLA.dur);
      const ate = Math.min(1, s / BOLA.dur);
      c.strokeStyle = cor([120, 220, 190], a); c.lineWidth = 2.5 + idade * 1.2; c.beginPath();
      for (let k = 0; k <= 40; k++) { const v = k / 40 * ate * 0.85; const px = BOLA.x + BOLA.dx * BOLA.viagem * v, py = BOLA.y + BOLA.dy * BOLA.viagem * v;
        const ond = Math.sin(v * 22 + idade * 0.6) * idade * 2.2; k ? c.lineTo(px - BOLA.dy * ond, py + BOLA.dx * ond) : c.moveTo(px, py); }
      c.stroke();
    }
    c.restore();
  }
  function brilhoBola(t) { const s = ((t % BOLA.P) + BOLA.P) % BOLA.P; return s < BOLA.dur ? Math.pow(Math.sin(Math.PI * s / BOLA.dur), 0.5) : 0; }

  // ---------- cache das camadas estáticas ----------
  const CACHES = new Map();          // uma cópia das camadas fixas por combinação de opções (os slides alternam entre elas)
  function estatico() {
    const chave = JSON.stringify([Q, X.via, X.textura, X.luz]);
    if (CACHES.has(chave)) { const S = CACHES.get(chave); Object.assign(INFO, S.info); PISCA.length = TROCA.length = TV.length = NEON.length = 0;
      PISCA.push(...S.listas[0]); TROCA.push(...S.listas[1]); TV.push(...S.listas[2]); NEON.push(...S.listas[3]); return S; }
    for (const k in INFO) INFO[k] = 0; PISCA.length = 0; TROCA.length = 0; TV.length = 0; NEON.length = 0;
    const S = {};
    // céu
    S.ceu = camada(-M, 0, SW, AGUA + 4); pinta(S.ceu, corCeu);
    { const c = S.ceu.c; for (const e of ESTRELAS) { c.fillStyle = cor(e.c, e.a); if (e.s < 1) c.fillRect(e.x, e.y, e.s, e.s); else { c.beginPath(); c.arc(e.x, e.y, e.s * 0.6, 0, TAU); c.fill(); } } INFO.estrelas = ESTRELAS.length; }
    if (X.textura) pinceladas(S.ceu, 16000, 3, { len: [10, 34], wid: [2, 5], alpha: 0.16, jit: 6, amin: 0, ang: (x, y) => Math.atan2(VD.y, VD.x) * (1 - smooth(450, 650, y)), angJit: 0.25, area: [-M, 0, W + M, 640] });
    // lua (disco com crateras + sombra que faz o crescente)
    { const L = camada(MOON.x - 60, MOON.y - 60, 120, 120, Q * 2);
      pinta(L, (x, y, out) => { const d = Math.hypot(x - MOON.x, y - MOON.y) / MOON.r; if (d > 1) { out[3] = 0; return; }
        const sh = Math.hypot(x - (MOON.x - 17), y - (MOON.y - 10)) / (MOON.r * 0.98), luz = smooth(0.92, 1.08, sh);
        const cr = fbm(x * 0.12, y * 0.12, 4), bord = smooth(1, 0.9, d);
        const k = (0.82 + cr * 0.3) * (0.06 + 0.94 * luz);
        out[0] = 250 * k; out[1] = 238 * k; out[2] = 214 * k + 30 * (1 - luz); out[3] = 255 * bord; });
      S.lua = L; }
    // nuvens (meia resolução)
    S.nuv = camada(-M, 0, SW, 650, Q * 0.5); pinta(S.nuv, corNuvem);
    if (X.textura) pinceladas(S.nuv, 26000, 4, { len: [4, 11], wid: [1.5, 3.5], alpha: 0.5, jit: 10, amin: 40, ang: (x, y) => Math.atan2(MOON.y - y, MOON.x - x) + Math.PI / 2, angJit: 0.9 });
    // cidade distante + ponte
    S.longe = camada(-M, 330, SW, AGUA + 6 - 330); desenhaCidade(S.longe);
    if (X.textura) pinceladas(S.longe, 7000, 5, { len: [2, 6], wid: [1, 2], alpha: 0.35, jit: 8, amin: 200, ang: () => Math.PI / 2, angJit: 0.1 });
    S.ponte = camada(-M, 520, 1260, 300); desenhaPonte(S.ponte);
    // água: base + fonte do reflexo (cidade e ponte espelhadas)
    S.agua = camada(-M, AGUA, SW, 220);
    pinta(S.agua, (x, y, out) => { const k = (y - AGUA) / 220, gl = brilhoCidade(x);
      const c = mixC(mixC([72, 50, 118], [26, 26, 78], smooth(0, 0.3, k)), [8, 9, 30], smooth(0.25, 1, k));
      const st = smooth(0.48, 0.8, fbm(x * 0.006, y * 0.16, 4)) * 0.5;
      out[0] = c[0] + 40 * gl * (1 - k) + st * 30; out[1] = c[1] + 14 * gl * (1 - k) + st * 30; out[2] = c[2] + 20 * gl * (1 - k) + st * 50; });
    S.refl = camada(-M, AGUA, SW, 230);
    { const c = S.refl.c, q = Q;
      c.setTransform(q, 0, 0, -q, M * q, AGUA * q); c.drawImage(S.longe.cv, -M, 330, SW, AGUA + 6 - 330);
      const a = deck(0), b = deck(1), bb = (nivelAgua(b.x) - nivelAgua(a.x)) / (b.x - a.x), aa = nivelAgua(0) ;
      c.setTransform(q, 2 * bb * q, 0, -q, M * q, (2 * aa - AGUA) * q); c.drawImage(S.ponte.cv, -M, 520, 1260, 300);
      c.setTransform(1, 0, 0, 1, 0, 0); }
    S.refl2 = camada(-M, AGUA, SW, 230);
    { const c = S.refl2.c; c.setTransform(1, 0, 0, 1, 0, 0); c.filter = `blur(${1.2 * Q}px)`;
      for (let k = 0; k < 7; k++) { c.globalAlpha = k ? 0.22 : 0.7; c.drawImage(S.refl.cv, 0, k * 2.2 * Q); } c.globalAlpha = 1; c.filter = 'none'; }
    // prédios próximos
    S.perto = camada(1330, 330, 760, 750); desenhaPerto(S.perto);
    if (X.textura) pinceladas(S.perto, 9000, 6, { len: [3, 9], wid: [1.2, 2.6], alpha: 0.3, jit: 10, amin: 230, ang: () => 0, angJit: 0.2 });
    // terraço
    S.frente = camada(-M, 520, 1700, H - 520); desenhaFrente(S.frente);
    if (X.textura) pinceladas(S.frente, 12000, 7, { len: [4, 12], wid: [1.5, 3], alpha: 0.28, jit: 12, amin: 240, ang: () => 0, angJit: 0.25, area: [-M, PAR, 1560, H] });
    // galho
    S.galho = camada(-M - 20, -80, 1140, 580); desenhaGalho(S.galho);
    S.info = { ...INFO }; S.listas = [[...PISCA], [...TROCA], [...TV], [...NEON]];
    if (CACHES.size >= 3) CACHES.delete(CACHES.keys().next().value);
    CACHES.set(chave, S); return S;
  }

  // ---------- pós: bloom, cor, vinheta, grão ----------
  let bl1 = null, bl2 = null, bl3 = null, graos = null, grade = null; const GRADES = new Map();
  function bloom(c, canvas, forca) {
    if (!bl1) { bl1 = offscreen(480, 270); bl2 = offscreen(240, 135); bl3 = offscreen(480, 270); }
    const b1 = bl1.getContext('2d'), b2 = bl2.getContext('2d'), b3 = bl3.getContext('2d');
    b1.filter = 'brightness(0.7) contrast(4.4) saturate(1.3)'; b1.clearRect(0, 0, 480, 270); b1.drawImage(canvas, 0, 0, 480, 270); b1.filter = 'none';
    b2.filter = 'blur(6px)'; b2.clearRect(0, 0, 240, 135); b2.drawImage(bl1, 0, 0, 240, 135); b2.filter = 'none';
    b3.filter = 'blur(2.5px)'; b3.clearRect(0, 0, 480, 270); b3.drawImage(bl1, 0, 0); b3.filter = 'none';
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen';
    c.globalAlpha = 0.55 * forca; c.drawImage(bl3, 0, 0, canvas.width, canvas.height);
    c.globalAlpha = 0.8 * forca; c.drawImage(bl2, 0, 0, canvas.width, canvas.height);
    c.restore();
  }
  function fazGrao() {
    graos = [0, 1, 2, 3].map(k => { const g = offscreen(256, 256), x = g.getContext('2d'), im = x.createImageData(256, 256), r = rng(900 + k);
      for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      x.putImageData(im, 0, 0); return g; });
  }

  // ---------- frame ----------
  // o: { t, pan (-1..1), zoom, zx, zy, luz, textura, bloom, via, vento, meteoros (0..1), camadas }
  function draw(canvas, o) {
    const t = o.t || 0;
    X = { via: o.via !== false, textura: o.textura !== false, luz: o.luz !== false, vento: o.vento !== false };
    Q = o.q ?? (canvas.width > 2000 ? 2 : 1);
    const S = estatico(); if (!graos) fazGrao();
    const cam = o.camadas ?? 9, luz = X.luz;
    const c = canvas.getContext('2d'), esc = canvas.width / W, z = o.zoom ?? 1, pan = (o.pan ?? 0) * 40;
    const zx = o.zx ?? W / 2, zy = o.zy ?? H * 0.5;
    const base = (f) => c.setTransform(esc * z, 0, 0, esc * z, zx * esc * (1 - z) - pan * f * esc * z, zy * esc * (1 - z));
    const img = (L) => c.drawImage(L.cv, L.x0, L.y0, L.w, L.h);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#05061a'; c.fillRect(0, 0, canvas.width, canvas.height);
    // 1 céu
    base(0.08); img(S.ceu);
    { c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < CINT.length; i++) { const e = CINT[i], k = e.a * (0.55 + 0.45 * Math.sin(t * e.f + e.ph));
        const g = c.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.s * 3); g.addColorStop(0, cor(e.c, k)); g.addColorStop(1, cor(e.c, 0)); c.fillStyle = g; c.fillRect(e.x - e.s * 3, e.y - e.s * 3, e.s * 6, e.s * 6);
        if (i < 18) { c.strokeStyle = cor(e.c, k * 0.5); c.lineWidth = 0.7; const l = e.s * (6 + 3 * Math.sin(t * e.f * 0.7 + e.ph)); c.beginPath(); c.moveTo(e.x - l, e.y); c.lineTo(e.x + l, e.y); c.moveTo(e.x, e.y - l); c.lineTo(e.x, e.y + l); c.stroke(); } }
      c.restore(); }
    // avião bem alto, piscando
    { const u = ((t / 70) % 1 + 1) % 1, ax = mix(-100, 2000, u), ay = 300 - u * 120; c.save(); c.globalCompositeOperation = 'lighter';
      if (Math.sin(t * 5) > 0.7) { c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(ax - 1.5, ay - 1.5, 3, 3); }
      c.fillStyle = 'rgba(255,80,80,.8)'; c.fillRect(ax - 4, ay, 1.6, 1.6); c.fillStyle = 'rgba(90,255,120,.8)'; c.fillRect(ax + 3, ay, 1.6, 1.6); c.restore(); }
    // lua
    c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(S.lua.cv, S.lua.x0, S.lua.y0, S.lua.w, S.lua.h); c.restore();
    // 2 meteoros
    if (cam >= 2) desenhaMeteoros(c, t, o.meteoros ?? 1);
    // 3 nuvens (andam devagar)
    if (cam >= 3) { base(0.12); c.drawImage(S.nuv.cv, S.nuv.x0 + Math.sin(t * 0.05) * 6, S.nuv.y0, S.nuv.w, S.nuv.h); }
    // 4 cidade distante
    base(0.3);
    if (cam >= 4) {
      img(S.longe);
      for (const j of TROCA) { const on = Math.sin(t * TAU / j.p + j.ph) > -0.2; c.fillStyle = on ? cor(j.col, 0.85) : cor(j.fundo); c.fillRect(j.x, j.y, j.w, j.h); }
      rodaGigante(c, t);
    }
    // 5 água com reflexo ondulando
    base(0.4);
    if (cam >= 5) {
      img(S.agua);
      c.save(); c.globalCompositeOperation = 'screen';
      for (let y = AGUA; y < 912; y += 2) { const k = y - AGUA, dx = (vn(y * 0.42, t * 1.3) - 0.5) * (2.5 + k * 0.09) + Math.sin(y * 0.045 - t * 0.9) * (0.6 + k * 0.02);
        c.globalAlpha = 0.7 * (1 - k / 250); c.drawImage(S.refl2.cv, 0, k * Q, S.refl2.cv.width, 2 * Q, -M + dx, y, SW, 2); }
      c.restore();
      // brilhos na água
      c.save(); c.globalCompositeOperation = 'lighter'; const r = rng(Math.floor(t * 6));
      for (let i = 0; i < 70; i++) { const x = -M + r() * SW, y = AGUA + 4 + r() * 200, gl = brilhoCidade(x); const a = r() * 0.5 * gl * (1 - (y - AGUA) / 220);
        c.fillStyle = cor([255, 210, 170], a); c.fillRect(x, y, 3 + r() * 6, 1); }
      c.restore();
    }
    // balsa atravessando a baía e veleiro com lampião (com reflexo e esteira)
    if (cam >= 5) { base(0.42); balsa(c, t); veleiro(c, t); }
    // carros na avenida da orla
    if (cam >= 4) { base(0.3); c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) { const ida = i % 2, v = 40 + (i * 37 % 30), x = ((i * 173 + (ida ? 1 : -1) * t * v) % SW + SW) % SW - M;
        c.fillStyle = ida ? 'rgba(255,80,70,.85)' : 'rgba(255,245,220,.9)'; c.fillRect(x, AGUA - 5 + ida * 2, 4, 1.4); }
      c.restore(); }
    // 6 ponte e carros
    base(0.45);
    if (cam >= 6) {
      img(S.ponte);
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const car of CARROS) { const u = ((car.off + (car.ida ? 1 : -1) * t * car.v) % 1 + 1) % 1, d = deck(u), col = car.ida ? [255, 70, 60] : [255, 250, 230];
        const g = c.createRadialGradient(d.x, d.y - 5 * d.s, 0, d.x, d.y - 5 * d.s, 4 * d.s + 1); g.addColorStop(0, cor(col, 0.95)); g.addColorStop(1, cor(col, 0)); c.fillStyle = g; c.fillRect(d.x - 5, d.y - 10, 10, 10); }
      c.restore();
    }
    // luzes vermelhas piscando (cidade, torre, ponte)
    if (cam >= 4) { c.save();
      for (const p of PISCA) { base(p.f || 0.3); c.globalCompositeOperation = 'lighter'; const k = smooth(0.2, 0.9, Math.sin(t * TAU / p.p + p.ph * TAU)); if (k <= 0) continue;
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * 4); g.addColorStop(0, cor([255, 120, 100], k)); g.addColorStop(0.3, cor([255, 40, 40], 0.6 * k)); g.addColorStop(1, 'rgba(255,0,0,0)');
        c.fillStyle = g; c.fillRect(p.x - p.s * 4, p.y - p.s * 4, p.s * 8, p.s * 8); }
      c.restore(); }
    // 7 prédios próximos + neon + TV
    base(0.65);
    if (cam >= 7) {
      img(S.perto);
      for (const tv of TV) { const k = 0.25 + 0.25 * Math.sin(t * 7 + tv.ph) * Math.sin(t * 2.3 + tv.ph * 2); c.fillStyle = `rgba(110,150,255,${clamp(k, 0, 0.5)})`; c.fillRect(tv.x, tv.y, tv.w, tv.h); }
      for (const n of NEON) neon(c, n, t);
    }
    // 8 varal de lâmpadas, terraço, folhas
    base(1);
    if (cam >= 8) {
      lampadas(c, t, false);
      lampadasLuz(c, t);
      img(S.frente);
      poca(c, t);
      gatoRabo(c, t);
      vapor(c, t);
      desenhaFolhas(c, t);
      florzinhas(c, t);
    }
    // 9 galho de ipê e pétalas
    if (cam >= 9) {
      base(1.15);
      c.save(); c.translate(-M, 120); c.rotate(X.vento ? Math.sin(t * 0.8) * 0.006 : 0); c.translate(M, -120); img(S.galho); c.restore();
      petalas(c, t);
    }
    // luz da bola de fogo sobre tudo
    const fb = brilhoBola(t);
    if (fb > 0 && cam >= 2) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen'; c.fillStyle = cor([60, 110, 90], 0.12 * fb); c.fillRect(0, 0, canvas.width, canvas.height); c.globalCompositeOperation = 'source-over'; }
    // pós
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (o.bloom !== false && luz) bloom(c, canvas, o.bloomForca ?? 1);
    if (luz) { grade = GRADES.get(canvas.width) || GRADES.set(canvas.width, offscreen(canvas.width, canvas.height)).get(canvas.width); const gc = grade.getContext('2d'); gc.clearRect(0, 0, grade.width, grade.height); gc.drawImage(canvas, 0, 0);
      c.filter = 'contrast(1.08) saturate(1.15)'; c.drawImage(grade, 0, 0); c.filter = 'none'; }
    c.setTransform(esc, 0, 0, esc, 0, 0);
    const v = c.createRadialGradient(W * 0.55, H * 0.45, H * 0.35, W / 2, H / 2, H * 1.05);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,2,18,0.6)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    if (X.textura) { c.globalAlpha = 0.05; c.globalCompositeOperation = 'overlay'; c.fillStyle = c.createPattern(graos[Math.floor(t * 24) % 4], 'repeat'); c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
  // ---------- barcos e roda-gigante (a cada frame) ----------
  let BALSA = null;
  function balsa(c, t) {
    const u = ((t / 90 + 0.3) % 1 + 1) % 1, bx = mix(1440, 260, u), by = 792 + Math.sin(t * 0.9) * 0.5, k = 0.92;
    let ox = bx, oy = by; const P = (x, y) => [ox + x * k, oy + y * k];
    // esteira: espuma em V atrás da popa (o barco vai para a esquerda) e onda na proa
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < 34; i++) { const d = i * 7 + ((t * 18) % 7), a = 0.5 * (1 - d / 240);
      for (const sg of [-1, 1]) { const x = bx + 96 * k + d, y = by + 3 + sg * d * 0.05 + (sg > 0 ? d * 0.05 : 0);
        c.strokeStyle = cor([220, 230, 255], a * (0.5 + 0.5 * Math.sin(i * 1.7 + t * 3))); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5, y + sg * 0.3); c.stroke(); } }
    for (let i = 0; i < 5; i++) { const ph = (t * 1.3 + i * 0.2) % 1; c.strokeStyle = cor([235, 240, 255], 0.55 * (1 - ph)); c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(bx - 104 * k + i, by + 2); c.quadraticCurveTo(bx - 96 * k + ph * 6, by + 5 + ph * 3, bx - 80 * k + ph * 10, by + 4 + ph * 2); c.stroke(); }
    c.restore();
    const corpo = (c) => {
      // casco: proa alta à esquerda
      const g = c.createLinearGradient(0, oy - 18 * k, 0, oy + 3); g.addColorStop(0, '#2c2a62'); g.addColorStop(1, '#141234'); c.fillStyle = g;
      c.beginPath(); c.moveTo(...P(98, -17)); c.lineTo(...P(92, 2)); c.lineTo(...P(-78, 2)); c.quadraticCurveTo(...P(-98, 0), ...P(-108, -22)); c.lineTo(...P(98, -17)); c.fill();
      c.fillStyle = '#e8e4f4'; c.beginPath(); c.moveTo(...P(-106, -19)); c.lineTo(...P(97, -14.5)); c.lineTo(...P(96, -12)); c.lineTo(...P(-102, -16)); c.fill();   // faixa branca
      c.fillStyle = '#c23c3c'; c.fillRect(...P(-80, -1.5), 172 * k, 3);                                                            // faixa vermelha na linha d'água
      // convés principal e de cima (brancos, iluminados pela lua de um lado)
      for (const [x0, x1, y0, y1] of [[-74, 82, -36, -17], [-58, 58, -52, -36]]) {
        const gg = c.createLinearGradient(ox + x0 * k, 0, ox + x1 * k, 0); gg.addColorStop(0, '#6a6c9e'); gg.addColorStop(1, '#a4a8d4'); c.fillStyle = gg;
        c.fillRect(...P(x0, y0), (x1 - x0) * k, (y1 - y0) * k); c.fillStyle = 'rgba(235,240,255,.8)'; c.fillRect(...P(x0 - 2, y0 - 1.5), (x1 - x0 + 4) * k, 1.6); }
      // casa do leme e chaminé
      c.fillStyle = '#9a9ccc'; c.beginPath(); c.moveTo(...P(-70, -52)); c.lineTo(...P(-64, -64)); c.lineTo(...P(-34, -64)); c.lineTo(...P(-34, -52)); c.fill();
      c.fillStyle = '#7fc8ff'; c.beginPath(); c.moveTo(...P(-67, -54)); c.lineTo(...P(-63, -61)); c.lineTo(...P(-56, -61)); c.lineTo(...P(-56, -54)); c.fill();
      c.fillStyle = '#bf4040'; c.fillRect(...P(18, -76), 16 * k, 24 * k); c.fillStyle = '#16122e'; c.fillRect(...P(18, -79), 16 * k, 5 * k);
      c.fillStyle = 'rgba(255,220,200,.35)'; c.fillRect(...P(31, -74), 3 * k, 22 * k);
      // mastro
      c.strokeStyle = '#d8dcf4'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(...P(-48, -64)); c.lineTo(...P(-48, -98)); c.moveTo(...P(-54, -88)); c.lineTo(...P(-42, -88)); c.stroke();
      // guarda-corpos
      c.strokeStyle = 'rgba(230,234,255,.7)'; c.lineWidth = 0.6; c.beginPath();
      for (const [x0, x1, y] of [[-74, 82, -36], [-58, 58, -52]]) { c.moveTo(...P(x0, y - 4)); c.lineTo(...P(x1, y - 4)); for (let x = x0; x <= x1; x += 4) { c.moveTo(...P(x, y)); c.lineTo(...P(x, y - 4)); } } c.stroke();
    };
    const janelas = (c, on) => {
      const r = rng(7);
      for (let i = 0; i < 18; i++) { const x = -70 + i * 8.6, lit = r() < 0.82; if (on !== lit) continue;
        c.fillStyle = lit ? (r() < 0.75 ? '#ffd496' : '#fff0d0') : '#3a3a6a'; c.fillRect(...P(x, -32), 5 * k, 6 * k); }
      for (let i = 0; i < 12; i++) { const x = -52 + i * 9, lit = r() < 0.7; if (on !== lit) continue; c.fillStyle = lit ? '#ffe2b0' : '#3a3a6a'; c.fillRect(...P(x, -48), 5 * k, 5 * k); }
    };
    // o barco não muda de forma: é desenhado uma vez numa imagem guardada (e o reflexo desfocado, uma vez só)
    if (!BALSA || BALSA.q !== Q) {
      const q = Q, w = 260, h = 130, x0 = 140, y0 = 110, spr = offscreen(w * q, h * q), k2 = spr.getContext('2d');
      k2.setTransform(q, 0, 0, q, 0, 0); ox = x0; oy = y0; corpo(k2); janelas(k2, true); janelas(k2, false);
      const ref = offscreen(w * q, h * q), k3 = ref.getContext('2d'); k3.filter = `blur(${1.6 * q}px)`; k3.translate(0, h * q); k3.scale(1, -1); k3.drawImage(spr, 0, 0); k3.filter = 'none';
      BALSA = { q, spr, ref, w, h, x0, y0 }; ox = bx; oy = by;
    }
    // reflexo: a imagem espelhada na linha d'água (by + 2) e as luzes das janelas esticadas na água
    c.save(); c.globalAlpha = 0.16; c.drawImage(BALSA.ref, bx - BALSA.x0, 2 * (by + 2) - (by - BALSA.y0) - BALSA.h, BALSA.w, BALSA.h); c.restore();
    c.save(); c.globalCompositeOperation = 'lighter'; const r = rng(Math.floor(t * 8));
    for (let i = 0; i < 18; i++) { const x = bx + (-70 + i * 8.6 + 2.5) * k + (r() - 0.5) * 2; c.fillStyle = `rgba(255,200,130,${0.16 + r() * 0.12})`; c.fillRect(x - 1.5, by + 6 + r() * 4, 3, 10 + r() * 16); }
    c.restore();
    c.drawImage(BALSA.spr, bx - BALSA.x0, by - BALSA.y0, BALSA.w, BALSA.h);
    // boias salva-vidas
    for (const x of [-66, 74]) { c.strokeStyle = '#ff7a3a'; c.lineWidth = 1.8; c.beginPath(); c.arc(...P(x, -26), 2.8, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.8; c.beginPath(); c.arc(...P(x, -26), 2.8, -0.4, 0.4); c.stroke(); }
    // luzes: varal do mastro até a popa, topo do mastro, bordos, farol de proa
    c.save(); c.globalCompositeOperation = 'lighter';
    const varalB = []; for (let i = 0; i <= 14; i++) { const v = i / 14, p = P(mix(-48, 96, v), mix(-98, -20, v) + Math.sin(v * Math.PI) * 10); varalB.push(p); }
    c.strokeStyle = 'rgba(200,190,230,.35)'; c.lineWidth = 0.5; c.beginPath(); varalB.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke();
    const luz = (x, y, R, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, cor([255, 255, 245], a)); g.addColorStop(0.3, cor(col, a * 0.8)); g.addColorStop(1, cor(col, 0)); c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R); };
    varalB.forEach((p, i) => luz(p[0], p[1], 3.2, i % 3 === 0 ? [255, 120, 160] : i % 3 === 1 ? [255, 210, 120] : [140, 230, 255], 0.85));
    luz(...P(-48, -99), 7, [255, 255, 240], 0.95); luz(...P(-40, -60), 5, [90, 255, 130], 0.9); luz(...P(92, -20), 5, [255, 70, 70], 0.8);
    luz(...P(-106, -20), 12, [255, 250, 220], 0.9);
    const fe = c.createLinearGradient(...P(-106, -20), ...P(-180, -10)); fe.addColorStop(0, 'rgba(255,245,210,.25)'); fe.addColorStop(1, 'rgba(255,245,210,0)');
    c.fillStyle = fe; c.beginPath(); c.moveTo(...P(-106, -22)); c.lineTo(...P(-190, -30)); c.lineTo(...P(-190, -4)); c.closePath(); c.fill();
    c.restore();
  }
  function veleiro(c, t) {
    const x = 1226, y = 852 + Math.sin(t * 1.1) * 1.4, rot = Math.sin(t * 0.9) * 0.035;
    const forma = (c) => {
      c.fillStyle = '#1a1840'; c.beginPath(); c.moveTo(-26, -6); c.lineTo(28, -6); c.quadraticCurveTo(24, 2, 16, 3); c.lineTo(-20, 3); c.closePath(); c.fill();
      c.fillStyle = 'rgba(235,236,255,.85)'; c.fillRect(-25, -6.5, 52, 1.4);
      c.strokeStyle = '#d8dcf4'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(2, -6); c.lineTo(2, -74); c.stroke();
      let g = c.createLinearGradient(-22, 0, 2, 0); g.addColorStop(0, '#5a5c96'); g.addColorStop(1, '#c4c8f0');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -70); c.quadraticCurveTo(-12, -40, -22, -10); c.lineTo(0, -10); c.closePath(); c.fill();       // vela grande
      g = c.createLinearGradient(4, 0, 24, 0); g.addColorStop(0, '#8a8cc6'); g.addColorStop(1, '#e8eaff');
      c.fillStyle = g; c.beginPath(); c.moveTo(4, -66); c.quadraticCurveTo(14, -36, 24, -8); c.lineTo(4, -8); c.closePath(); c.fill();          // bujarrona
      c.fillStyle = '#2a2858'; c.fillRect(-10, -12, 10, 6);
    };
    c.save(); c.translate(x, y); c.rotate(rot);
    c.save(); c.scale(1, -1); c.translate(0, -6); c.globalAlpha = 0.13; forma(c); c.restore();
    forma(c);
    c.globalCompositeOperation = 'lighter'; const k = 0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 2.3);
    const g = c.createRadialGradient(-5, -14, 0, -5, -14, 26); g.addColorStop(0, `rgba(255,220,150,${0.95 * k})`); g.addColorStop(0.2, `rgba(255,160,80,${0.5 * k})`); g.addColorStop(1, 'rgba(255,140,60,0)');
    c.fillStyle = g; c.fillRect(-31, -40, 52, 52);
    c.fillStyle = `rgba(255,190,110,${0.3 * k})`; c.fillRect(-7, 6, 4, 22);                         // reflexo do lampião
    c.restore();
  }
  function rodaGigante(c, t) {
    const cx = 1262, cy = AGUA - 66, R = 52, ang = t * 0.06, n = 16;
    c.save();
    c.strokeStyle = '#2a2458'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - 30, AGUA - 2); c.lineTo(cx, cy); c.lineTo(cx + 30, AGUA - 2); c.stroke();
    c.lineWidth = 1; c.strokeStyle = 'rgba(60,54,120,.9)';
    for (let i = 0; i < n; i++) { const a = ang + i * TAU / n; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke(); }
    c.lineWidth = 1.6; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.lineWidth = 0.8; c.beginPath(); c.arc(cx, cy, R * 0.55, 0, TAU); c.stroke();
    for (let i = 0; i < n; i++) { const a = ang + i * TAU / n, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
      c.fillStyle = '#2e2860'; c.fillRect(px - 3, py + 1, 6, 5); c.fillStyle = 'rgba(255,214,150,.8)'; c.fillRect(px - 2, py + 2, 4, 2); }
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 48; i++) { const a = ang + i * TAU / 48, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
      const h = (i / 48 + t * 0.08) % 1, col = h < 0.33 ? [255, 90, 170] : h < 0.66 ? [90, 230, 255] : [255, 210, 110];
      const g = c.createRadialGradient(px, py, 0, px, py, 4); g.addColorStop(0, cor([255, 250, 240], 0.9)); g.addColorStop(0.35, cor(col, 0.75)); g.addColorStop(1, cor(col, 0)); c.fillStyle = g; c.fillRect(px - 4, py - 4, 8, 8); }
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, 10); g.addColorStop(0, 'rgba(255,240,220,.95)'); g.addColorStop(1, 'rgba(255,120,180,0)'); c.fillStyle = g; c.fillRect(cx - 10, cy - 10, 20, 20);
    // reflexo colorido na água
    for (let i = 0; i < 10; i++) { const h = (i / 10 + t * 0.08) % 1, col = h < 0.33 ? [255, 90, 170] : h < 0.66 ? [90, 230, 255] : [255, 210, 110];
      c.fillStyle = cor(col, 0.12); c.fillRect(cx - R + i * R * 0.2 + Math.sin(t * 2 + i) * 2, AGUA + 4 + (i % 3) * 7, 5, 26 + (i % 4) * 8); }
    c.restore();
  }
  function florzinhas(c, t) {   // flores laranja no vasinho da direita: o acento quente do primeiro plano
    const r = rng(333);
    for (let i = 0; i < 7; i++) { const bx = 1180 + r() * 26, h = 40 + r() * 36, sw = (X.vento ? 1 : 0) * Math.sin(t * 1.5 + i) * 3, fx = bx + (r() - 0.5) * 40 + sw, fy = 978 - h;
      c.strokeStyle = '#2a5a3c'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(bx, 980); c.quadraticCurveTo(bx, fy + h * 0.4, fx, fy); c.stroke();
      const s = 4.5 + r() * 2.5, rot = r() * TAU;
      for (let p = 0; p < 6; p++) { const a = rot + p * TAU / 6; c.fillStyle = p % 2 ? '#ff9a4a' : '#ffb86a'; c.beginPath(); c.ellipse(fx + Math.cos(a) * s * 0.6, fy + Math.sin(a) * s * 0.6, s * 0.6, s * 0.3, a, 0, TAU); c.fill(); }
      c.fillStyle = '#6a3018'; c.beginPath(); c.arc(fx, fy, s * 0.32, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,220,170,.5)'; c.lineWidth = 0.7; c.beginPath(); c.arc(fx, fy, s * 1.1, -2.4, -0.8); c.stroke(); }
  }
  function neon(c, n, t) {
    const pisca = Math.sin(t * 13 + n.ph) * Math.sin(t * 3.1 + n.ph) > 0.92 ? 0.35 : 1, k = (0.85 + 0.15 * Math.sin(t * 40 + n.ph)) * pisca;
    c.save(); c.font = `700 ${n.s}px "DejaVu Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const letras = n.vert ? [...n.txt].map((ch, i) => [n.x, n.y + i * n.s * 0.95, ch]) : [[n.x + 76, n.y, n.txt]];
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, s] of letras) { c.shadowColor = cor(n.col, 0.9 * k); c.shadowBlur = 22; c.fillStyle = cor(n.col, 0.55 * k); c.fillText(s, x, y); c.shadowBlur = 6; c.fillStyle = cor(mixC(n.col, [255, 255, 255], 0.6), k); c.fillText(s, x, y); }
    c.restore();
  }
  function lampadas(c, t) {   // fio
    c.strokeStyle = '#0f0b1c'; c.lineWidth = 1.6; c.beginPath();
    for (let u = 0; u <= 1.0001; u += 0.01) { const p = varal(u, t); u === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y); } c.stroke();
  }
  function lampadasLuz(c, t) {
    c.save();
    for (const L of LAMP) { const p = varal(L.u, t), k = L.k * (0.9 + 0.1 * Math.sin(t * L.f + L.ph)), col = L.amb ? [255, 160, 80] : [255, 200, 120];
      c.globalCompositeOperation = 'source-over'; c.fillStyle = '#1a1424'; c.fillRect(p.x - 2, p.y, 4, 5);
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(p.x, p.y + 10, 0, p.x, p.y + 10, 40); g.addColorStop(0, cor(col, 0.5 * k)); g.addColorStop(0.25, cor(col, 0.18 * k)); g.addColorStop(1, cor(col, 0)); c.fillStyle = g; c.fillRect(p.x - 40, p.y - 30, 80, 80);
      c.fillStyle = cor([255, 245, 220], k); c.beginPath(); c.ellipse(p.x, p.y + 10, 3.6, 5.2, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  function poca(c, t) {   // a poça reflete as lâmpadas e o céu
    c.save(); c.beginPath(); c.ellipse(860, 1042, 170, 24, -0.02, 0, TAU); c.clip();
    c.globalCompositeOperation = 'lighter';
    for (const L of LAMP) { const p = varal(L.u, t), rx = p.x + (p.x - 700) * 0.1, ry = 2 * 1036 - p.y - 260 + Math.sin(t * 2 + L.u * 30) * 1.5;
      if (rx < 680 || rx > 1040) continue; const g = c.createRadialGradient(rx, ry, 0, rx, ry, 16); g.addColorStop(0, 'rgba(255,200,130,.6)'); g.addColorStop(1, 'rgba(255,200,130,0)'); c.fillStyle = g; c.fillRect(rx - 16, ry - 16, 32, 32); }
    c.strokeStyle = 'rgba(180,190,255,.18)'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { const rr = ((t * 14 + i * 22) % 66); c.beginPath(); c.ellipse(820, 1042, rr * 1.6, rr * 0.22, 0, 0, TAU); c.stroke(); }
    c.restore();
  }
  function gatoRabo(c, t) {
    const x = GATO.x + 25, y = PAR - 5, w = Math.sin(t * 1.4) * 13;
    c.strokeStyle = '#141230'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 4, y); c.bezierCurveTo(x + 28, y + 5, x + 46 + w, y - 8, x + 41 + w, y - 36); c.stroke();
    c.strokeStyle = 'rgba(170,186,255,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 12, y - 1); c.bezierCurveTo(x + 34, y, x + 46 + w, y - 12, x + 42 + w, y - 36); c.stroke(); c.lineCap = 'butt';
  }
  function petalas(c, t) {
    c.save();
    for (const p of PETALAS) { const s = ((t * p.vy + p.ph * 100) % p.d + p.d) % p.d, x = p.x + s * p.vx / p.vy + Math.sin(t * 1.7 + p.ph) * 14, y = p.y + s;
      if (y > H + 10) continue; const a = t * p.w + p.ph;
      c.fillStyle = 'rgba(245,130,190,.85)'; c.beginPath(); c.ellipse(x, y, p.s, p.s * 0.45 * Math.abs(Math.cos(a)) + 0.6, a * 0.7, 0, TAU); c.fill(); }
    c.restore();
  }

  const quantos = (t) => METEOROS.filter(m => (((t + m.ph) % m.P + m.P) % m.P) < m.dur * 0.85 && (((t + m.ph) % m.P + m.P) % m.P) > m.dur * 0.15).length;
  const info = () => ({ ...INFO, estrelas: ESTRELAS.length, meteoros: METEOROS.length + 1, lampadas: LAMP.length, petalas: PETALAS.length, carros: CARROS.length, piscas: PISCA.length });
  // para os slides: onde estão as cabeças dos meteoros visíveis no instante t
  const cabecas = (t) => METEOROS.filter(m => { const s = ((t + m.ph) % m.P + m.P) % m.P; return s > m.dur * 0.15 && s < m.dur * 0.85; })
    .map(m => { const s = ((t + m.ph) % m.P + m.P) % m.P, u = s / m.dur; return [m.x + m.dx * m.viagem * u, m.y + m.dy * m.viagem * u]; });
  return { draw, info, quantos, cabecas, risco, prof, W, H, M, AGUA, MOON, BOLA, HEROI, GATO, RAD, PAR, VARAL, deck, caboY, PONTE };
})();
