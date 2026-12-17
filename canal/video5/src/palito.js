// palito.js: motor do Short "O primeiro bug era um inseto de verdade" (bonequinho de palito).
// Tudo desenhado em canvas, sem imagens. Determinístico: o mesmo (cena, t) dá sempre o mesmo quadro.
//  camadas do laboratório: 1 parede de papel   2 gabinetes do fundo (névoa)   3 Mark II   4 chão e sombras
//                          5 bonecos            6 cabos e relés de primeiro plano, desfocados   7 luz da lâmpada, poeira
// Uso: Palito.draw(canvas, { cena: 'lab', t: 3.2, ... })
const Palito = (() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rng = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const INK = '#1c1915', PAPEL = [239, 229, 207], LARANJA = [246, 140, 40], AZUL = [104, 128, 142];
  const cor = (c, a) => a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const INFO = { reles: 0, luzes: 0, tracos: 0 };

  // ---------- ruído ----------
  const PERM = new Uint8Array(512), VAL = new Float32Array(256);
  { const r = rng(11), p = [...Array(256).keys()];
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
  function fbm(x, y, oct = 5) { let s = 0, a = 0.5, n = 0;
    for (let i = 0; i < oct; i++) { s += a * vn(x, y); n += a; const nx = x * 1.6 - y * 1.2 + 17.3; y = x * 1.2 + y * 1.6 + 9.1; x = nx; a *= 0.5; }
    return s / n; }
  const off = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  // ---------- traço de nanquim que "ferve" (muda 8 vezes por segundo, como desenho à mão) ----------
  let BT = 0, J = 1.3;
  const jit = (seed, i, k) => (vn(seed * 3.71 + i * 1.37 + k * 0.5, BT * 2.3 + k * 7.1) - 0.5) * 2;
  function traco(c, pts, w, seed, estilo = INK) {
    const p = pts.map(([x, y], i) => [x + jit(seed, i, 0) * J, y + jit(seed, i, 1) * J]);
    c.strokeStyle = estilo; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = w;
    c.beginPath(); c.moveTo(p[0][0], p[0][1]);
    if (p.length === 2) c.lineTo(p[1][0], p[1][1]);
    else { for (let i = 1; i < p.length - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; c.quadraticCurveTo(p[i][0], p[i][1], mx, my); }
      c.lineTo(p[p.length - 1][0], p[p.length - 1][1]); }
    c.stroke(); INFO.tracos++;
  }
  // linha reta, mas com 4 pontos para a fervura entortar de leve
  const linha = (c, a, b, w, seed, e) => traco(c, [a, [mix(a[0], b[0], 0.33), mix(a[1], b[1], 0.33)], [mix(a[0], b[0], 0.66), mix(a[1], b[1], 0.66)], b], w, seed, e);
  function retangulo(c, x, y, w, h, lw, seed, e) { linha(c, [x, y], [x + w, y], lw, seed, e); linha(c, [x + w, y], [x + w, y + h], lw, seed + 1, e); linha(c, [x + w, y + h], [x, y + h], lw, seed + 2, e); linha(c, [x, y + h], [x, y], lw, seed + 3, e); }
  function hachura(c, x, y, w, h, passo, ang, alpha, seed) {   // hachura a nanquim (sombra)
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = `rgba(28,25,21,${alpha})`; c.lineWidth = 1.3;
    const r = rng(seed), d = Math.hypot(w, h);
    for (let k = -d; k < d; k += passo) { const j = (r() - 0.5) * 2; c.beginPath(); c.moveTo(x + w / 2 + k + j - Math.cos(ang) * d, y + h / 2 - Math.sin(ang) * d); c.lineTo(x + w / 2 + k + Math.cos(ang) * d, y + h / 2 + Math.sin(ang) * d + j); c.stroke(); }
    c.restore();
  }

  // ---------- papel (cache por tamanho) ----------
  const CACHE = {};
  function papel(W, H, tom = PAPEL, seed = 1) {
    const k = `${W}x${H}:${tom}:${seed}`; if (CACHE[k]) return CACHE[k];
    const cv = off(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const n = fbm(x / 340 + seed, y / 340, 4), f = fbm(x / 9 + 50, y / 90, 2), g = vn(x / 1.6, y / 1.6);
      const v = (n - 0.5) * 26 + (f - 0.5) * 9 + (g - 0.5) * 7;
      d[i] = clamp(tom[0] + v, 0, 255); d[i + 1] = clamp(tom[1] + v * 0.95, 0, 255); d[i + 2] = clamp(tom[2] + v * 0.85, 0, 255); d[i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    const r = rng(seed * 7 + 3); c.globalAlpha = 0.05; c.fillStyle = '#6b5434';   // manchas de pincel, bem leves
    for (let i = 0; i < W * H / 2600; i++) { c.save(); c.translate(r() * W, r() * H); c.rotate(r() * TAU); c.beginPath(); c.ellipse(0, 0, 20 + r() * 60, 3 + r() * 6, 0, 0, TAU); c.fill(); c.restore(); }
    c.globalAlpha = 1;
    return (CACHE[k] = cv);
  }
  function grao(W, H) {
    if (CACHE.grao) return CACHE.grao;
    const cv = off(512, 512), c = cv.getContext('2d'), im = c.createImageData(512, 512), r = rng(5);
    for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (r() - 0.5) * 70; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    c.putImageData(im, 0, 0); return (CACHE.grao = cv);
  }

  // ---------- bonequinho de palito ----------
  // pose: x,y = quadril; s = escala; f = 1 olha pra direita, -1 pra esquerda; lean = inclinação do tronco;
  // braços/pernas: [ângulo do ombro (0 = pra baixo, positivo = pra frente), dobra do cotovelo]
  const POSES = {
    pe:       { aT: [0.18, -0.15], aF: [-0.12, 0.2], pT: [0.1, 0], pF: [-0.1, 0], lean: 0 },
    aponta:   { aT: [-0.2, -0.2], aF: [2.05, 0.05], pT: [0.12, 0], pF: [-0.14, 0], lean: 0.05 },
    coca:     { aT: [-0.15, 0.1], aF: [2.5, 2.35], pT: [0.1, 0], pF: [-0.1, 0], lean: -0.04 },
    susto:    { aT: [2.6, 0.35], aF: [2.7, 0.3], pT: [0.3, -0.1], pF: [-0.3, 0.1], lean: -0.12 },
    pinca:    { aT: [1.15, 0.65], aF: [1.55, -0.35], pT: [0.12, 0], pF: [-0.12, 0.05], lean: 0.12 },
    ergue:    { aT: [0.3, 0.4], aF: [2.35, 0.25], pT: [0.12, 0], pF: [-0.12, 0], lean: -0.05 },
    caderno:  { aT: [0.95, 1.05], aF: [0.95, 1.1], pT: [0.08, 0], pF: [-0.08, 0], lean: 0.08 },
    maos_cin: { aT: [0.55, -1.6], aF: [0.5, -1.65], pT: [0.12, 0], pF: [-0.12, 0], lean: 0 },
  };
  const misturaPose = (a, b, k) => { const o = {}; for (const key in a) o[key] = Array.isArray(a[key]) ? a[key].map((v, i) => mix(v, b[key][i], k)) : mix(a[key], b[key], k); return o; };
  function membro(o, a1, a2, L1, L2, f) {
    const p1 = [o[0] + f * Math.sin(a1) * L1, o[1] + Math.cos(a1) * L1];
    const p2 = [p1[0] + f * Math.sin(a1 + a2) * L2, p1[1] + Math.cos(a1 + a2) * L2];
    return [o, p1, p2];
  }
  function boneco(c, P) {
    const s = P.s, U = 110 * s, f = P.f ?? 1, w = (P.w ?? 9) * s, seed = P.seed ?? 1;
    const po = P.pose, lean = (po.lean ?? 0) * f + (P.resp ? Math.sin(P.t * 2.2 + seed) * 0.015 : 0);
    const hip = [P.x, P.y - (P.pulo ?? 0)];
    const neck = [hip[0] + Math.sin(lean) * U, hip[1] - Math.cos(lean) * U];
    const sh = [mix(hip[0], neck[0], 0.84), mix(hip[1], neck[1], 0.84)];
    const R = 0.31 * U, hc = [neck[0] + Math.sin(lean + (P.tilt ?? 0) * f) * R * 1.12, neck[1] - Math.cos(lean + (P.tilt ?? 0) * f) * R * 1.12];
    const pT = membro(hip, po.pT[0], po.pT[1], 0.62 * U, 0.6 * U, f), pF = membro(hip, po.pF[0], po.pF[1], 0.62 * U, 0.6 * U, f);
    const aT = membro(sh, po.aT[0], po.aT[1], 0.5 * U, 0.48 * U, f), aF = membro(sh, po.aF[0], po.aF[1], 0.5 * U, 0.48 * U, f);
    // sombra no chão
    if (P.chao !== undefined) { c.save(); c.filter = `blur(${6 * s}px)`; c.fillStyle = 'rgba(40,28,16,.32)'; c.beginPath(); c.ellipse(P.x + 10 * s, P.chao, 70 * s, 11 * s, 0, 0, TAU); c.fill(); c.restore(); }
    const tinta = P.tinta ?? INK, sd = seed * 10;
    traco(c, pT, w, sd + 1, tinta); traco(c, aT, w, sd + 2, tinta);
    traco(c, [hip, [mix(hip[0], neck[0], 0.5) + jit(sd, 9, 2) * 1.5, mix(hip[1], neck[1], 0.5)], neck], w, sd + 3, tinta);
    traco(c, pF, w, sd + 4, tinta); traco(c, aF, w, sd + 5, tinta);
    // pés: um tracinho
    for (const p of [pT, pF]) traco(c, [p[2], [p[2][0] + f * 0.16 * U, p[2][1] + 2]], w, sd + 6, tinta);
    // contraluz nos membros (antes da cabeça, para ela ficar por cima)
    if (P.luz) { const [lx, ly] = P.luz, k = P.luzK ?? 0.9;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const seg of [pT, aT, pF, aF, [hip, neck]]) for (let i = 0; i < seg.length - 1; i++) {
        const a = seg[i], b = seg[i + 1], nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1, mxp = (a[0] + b[0]) / 2, myp = (a[1] + b[1]) / 2;
        const sg = Math.sign(nx * (lx - mxp) + ny * (ly - myp)) || 1, ox = nx / nl * sg * w * 0.45, oy = ny / nl * sg * w * 0.45;
        c.strokeStyle = cor([255, 190, 110], 0.8 * k); c.lineWidth = w * 0.16; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0] + ox, a[1] + oy); c.lineTo(b[0] + ox, b[1] + oy); c.stroke(); }
      c.restore(); }
    // cabeça: papel por dentro, contorno de nanquim
    c.save(); c.fillStyle = P.corCabeca ?? cor(PAPEL); c.beginPath(); c.arc(hc[0], hc[1], R, 0, TAU); c.fill(); c.restore();
    const circ = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; circ.push([hc[0] + Math.cos(a) * R, hc[1] + Math.sin(a) * R]); }
    traco(c, circ, w * 0.9, sd + 7, tinta);
    // rosto
    const ol = P.olhar ?? 0, ex = hc[0] + f * R * 0.32 + Math.cos(ol) * R * 0.08 * f, ey = hc[1] - R * 0.08 + Math.sin(ol) * R * 0.1;
    const pisca = P.t !== undefined && ((P.t * 1.0 + seed * 0.37) % 3.7) < 0.12;
    c.fillStyle = tinta;
    const olho = (x) => { if (pisca || P.olhos === 'fechado') { traco(c, [[x - R * 0.09, ey], [x + R * 0.09, ey]], w * 0.45, sd + 8, tinta); return; }
      const r0 = P.olhos === 'surpreso' ? R * 0.12 : R * 0.085; c.beginPath(); c.ellipse(x, ey, r0 * 0.8, r0 * 1.15, 0, 0, TAU); c.fill(); };
    olho(ex - R * 0.2); olho(ex + R * 0.2);
    if (P.olhos === 'surpreso') { traco(c, [[ex - R * 0.32, ey - R * 0.3], [ex - R * 0.1, ey - R * 0.36]], w * 0.4, sd + 9, tinta); traco(c, [[ex + R * 0.1, ey - R * 0.36], [ex + R * 0.32, ey - R * 0.3]], w * 0.4, sd + 10, tinta); }
    const mx = ex, my = hc[1] + R * 0.38;
    if (P.boca === 'o') { c.lineWidth = w * 0.4; c.strokeStyle = tinta; c.beginPath(); c.ellipse(mx, my, R * 0.09, R * 0.13, 0, 0, TAU); c.stroke(); }
    else if (P.boca === 'sorriso') traco(c, [[mx - R * 0.22, my - R * 0.06], [mx, my + R * 0.08], [mx + R * 0.22, my - R * 0.06]], w * 0.42, sd + 11, tinta);
    else if (P.boca === 'triste') traco(c, [[mx - R * 0.18, my + R * 0.06], [mx, my - R * 0.04], [mx + R * 0.18, my + R * 0.06]], w * 0.42, sd + 11, tinta);
    else traco(c, [[mx - R * 0.14, my], [mx + R * 0.14, my]], w * 0.42, sd + 11, tinta);
    if (P.oculos) { c.lineWidth = w * 0.32; c.strokeStyle = tinta; for (const dx of [-R * 0.2, R * 0.2]) { c.beginPath(); c.arc(ex + dx, ey, R * 0.15, 0, TAU); c.stroke(); } }
    if (P.bigode) traco(c, [[mx - R * 0.26, my - R * 0.1], [mx, my - R * 0.16], [mx + R * 0.26, my - R * 0.1]], w * 0.7, sd + 12, tinta);
    if (P.cabelo) { const r = rng(seed); for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 - f * 0.9 + i * 0.2 * f; traco(c, [[hc[0] + Math.cos(a) * R, hc[1] + Math.sin(a) * R], [hc[0] + Math.cos(a) * R * 1.22 + (r() - 0.5) * 4, hc[1] + Math.sin(a) * R * 1.22]], w * 0.45, sd + 20 + i, tinta); } }
    if (P.luz) { const [lx, ly] = P.luz, k = P.luzK ?? 0.9; c.save(); c.globalCompositeOperation = 'lighter';
      const al = Math.atan2(ly - hc[1], lx - hc[0]); c.strokeStyle = cor([255, 200, 120], 0.85 * k); c.lineWidth = w * 0.22; c.beginPath(); c.arc(hc[0], hc[1], R + w * 0.5, al - 1.0, al + 1.0); c.stroke();
      c.restore(); }
    return { mT: aT[2], mF: aF[2], cabeca: hc, R, ombro: sh };
  }

  // ---------- mariposa (o objeto-herói) ----------
  function asa(c, s, frente, k) {
    c.beginPath();
    if (frente) { c.moveTo(0, 0); c.bezierCurveTo(18 * s, -30 * s, 70 * s, -52 * s, 96 * s, -40 * s); c.bezierCurveTo(104 * s, -20 * s, 86 * s, 4 * s, 58 * s, 12 * s); c.bezierCurveTo(36 * s, 16 * s, 14 * s, 10 * s, 0, 4 * s); }
    else { c.moveTo(0, 4 * s); c.bezierCurveTo(26 * s, 8 * s, 62 * s, 14 * s, 64 * s, 38 * s); c.bezierCurveTo(60 * s, 58 * s, 30 * s, 56 * s, 12 * s, 36 * s); c.bezierCurveTo(4 * s, 26 * s, 0, 14 * s, 0, 4 * s); }
    c.closePath();
  }
  function mariposa(c, x, y, s, t, o = {}) {
    const bat = o.aberta ?? (0.5 + 0.5 * Math.cos(t * 26 + (o.fase ?? 0))), ang = o.ang ?? 0;
    c.save(); c.translate(x, y); c.rotate(ang);
    if (o.sombra) { c.save(); c.filter = `blur(${5 * s}px)`; c.fillStyle = 'rgba(30,20,10,.35)'; c.translate(14 * s, 22 * s); for (const lado of [1, -1]) { c.save(); c.scale(lado * mix(0.25, 1, bat), 1); asa(c, s, true); c.fill(); asa(c, s, false); c.fill(); c.restore(); } c.restore(); }
    for (const lado of [1, -1]) {
      c.save(); c.scale(lado * mix(0.18, 1, bat), 1);
      for (const frente of [false, true]) {
        asa(c, s, frente);
        const g = c.createLinearGradient(0, 0, 90 * s, 0); g.addColorStop(0, frente ? '#8a6a46' : '#a4845c'); g.addColorStop(1, frente ? '#c9a878' : '#d9bf93');
        c.fillStyle = g; c.fill();
        c.save(); asa(c, s, frente); c.clip();
        c.strokeStyle = 'rgba(70,46,24,.55)'; c.lineWidth = 2.2 * s;            // faixas
        for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(i * 20 * s, -60 * s); c.quadraticCurveTo(i * 20 * s - 12 * s, 0, i * 20 * s + 6 * s, 60 * s); c.stroke(); }
        if (frente) { c.fillStyle = 'rgba(52,32,16,.85)'; c.beginPath(); c.arc(62 * s, -18 * s, 8 * s, 0, TAU); c.fill(); c.fillStyle = 'rgba(240,200,140,.9)'; c.beginPath(); c.arc(62 * s, -18 * s, 3.4 * s, 0, TAU); c.fill(); }
        c.fillStyle = 'rgba(255,240,210,.18)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(((i * 37) % 90) * s, (((i * 53) % 90) - 45) * s, 2.5 * s, 0, TAU); c.fill(); }
        c.restore();
        asa(c, s, frente); c.strokeStyle = INK; c.lineWidth = 2.4 * s; c.stroke();
      }
      c.restore();
    }
    // corpo peludo e antenas em pente
    c.fillStyle = '#4a3420'; c.beginPath(); c.ellipse(0, 14 * s, 9 * s, 34 * s, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(30,20,12,.8)'; c.lineWidth = 1.2 * s; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-9 * s, (i * 10 - 8) * s); c.quadraticCurveTo(0, (i * 10 - 4) * s, 9 * s, (i * 10 - 8) * s); c.stroke(); }
    c.fillStyle = '#3a2816'; c.beginPath(); c.arc(0, -22 * s, 9 * s, 0, TAU); c.fill();
    for (const lado of [1, -1]) { c.strokeStyle = INK; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(lado * 3 * s, -28 * s); c.quadraticCurveTo(lado * 16 * s, -58 * s, lado * 34 * s, -66 * s); c.stroke();
      c.lineWidth = 1 * s; for (let i = 1; i < 9; i++) { const u = i / 9, px = mix(3, 34, u) * lado * s, py = mix(-28, -66, u) * s - Math.sin(u * 3) * 6 * s; c.beginPath(); c.moveTo(px, py); c.lineTo(px + lado * 6 * s, py + 3 * s); c.stroke(); } }
    c.restore();
  }

  // ---------- o Mark II (gabinetes cheios de relés) ----------
  const LUZES = [];   // luzes acesas deste quadro (para o brilho)
  function gabinete(c, x, y, w, h, t, seed, nivel, foco) {
    const r = rng(seed), lw = mix(2, 3.4, nivel), a = mix(0.45, 1, nivel), e = `rgba(28,25,21,${a})`;
    c.save(); c.fillStyle = cor([mix(222, 214, nivel), mix(210, 198, nivel), mix(186, 168, nivel)]); c.fillRect(x, y, w, h);
    // lateral em perspectiva (volume) com hachura
    const dw = w * 0.07; c.fillStyle = cor([196, 180, 150], 0.9 * a); c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w + dw, y - dw * 0.6); c.lineTo(x + w + dw, y + h - dw * 0.6); c.lineTo(x + w, y + h); c.fill();
    hachura(c, x + w, y - dw, dw, h, 7, 1.0, 0.35 * a, seed + 9);
    c.restore();
    retangulo(c, x, y, w, h, lw, seed, e); linha(c, [x + w, y], [x + w + dw, y - dw * 0.6], lw, seed + 5, e); linha(c, [x + w + dw, y - dw * 0.6], [x + w + dw, y + h - dw * 0.6], lw, seed + 6, e);
    linha(c, [x, y + h * 0.08], [x + w, y + h * 0.08], lw * 0.7, seed + 7, e);                 // cornija
    // placa
    c.fillStyle = `rgba(28,25,21,${0.75 * a})`; c.font = `600 ${Math.round(w * 0.075)}px Mono`; c.textAlign = 'center'; c.fillText(o_rot(seed), x + w / 2, y + h * 0.06);
    // grade de relés
    const px0 = x + w * 0.08, py0 = y + h * 0.13, pw = w * 0.84, ph = h * 0.8, cols = Math.max(3, Math.round(pw / 30)), rows = Math.max(4, Math.round(ph / 32));
    const cw = pw / cols, rh = ph / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const rx = px0 + i * cw, ry = py0 + j * rh, ph_ = r() * TAU, per = 0.6 + r() * 2.4, lit = Math.sin(t * TAU / per + ph_) > 0.55;
      c.strokeStyle = `rgba(28,25,21,${0.5 * a})`; c.lineWidth = 1.1; c.strokeRect(rx + cw * 0.12, ry + rh * 0.12, cw * 0.76, rh * 0.6);
      c.fillStyle = `rgba(28,25,21,${0.32 * a})`; c.beginPath(); c.arc(rx + cw * 0.36, ry + rh * 0.42, Math.min(cw, rh) * 0.16, 0, TAU); c.fill();
      // contatos do relé: abrem e fecham
      const ab = Math.sin(t * TAU / per * 2 + ph_) > 0; c.strokeStyle = `rgba(28,25,21,${0.6 * a})`; c.beginPath(); c.moveTo(rx + cw * 0.55, ry + rh * 0.3); c.lineTo(rx + cw * 0.8, ry + rh * (ab ? 0.3 : 0.4)); c.stroke();
      INFO.reles++;
      if (r() < 0.12) { const lx = rx + cw * 0.5, ly = ry + rh * 0.86;
        c.fillStyle = lit ? cor(LARANJA) : `rgba(120,80,40,${0.5 * a})`; c.beginPath(); c.arc(lx, ly, Math.min(cw, rh) * 0.11, 0, TAU); c.fill();
        if (lit) { LUZES.push([lx, ly, Math.min(cw, rh) * 0.9 * (foco ?? 1), a]); INFO.luzes++; } }
    }
  }
  const ROT = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const o_rot = (seed) => 'MARK II · ' + ROT[seed % 10];

  // ---------- lâmpada, luz e pós ----------
  function lampada(c, x, y, s, teto) {
    traco(c, [[x, teto], [x + 2, (teto + y) / 2], [x, y - 40 * s]], 3 * s, 77);
    c.save(); c.fillStyle = '#2a2520'; c.beginPath(); c.moveTo(x - 16 * s, y - 40 * s); c.lineTo(x + 16 * s, y - 40 * s); c.lineTo(x + 70 * s, y + 6 * s); c.lineTo(x - 70 * s, y + 6 * s); c.closePath(); c.fill(); c.restore();
    traco(c, [[x - 70 * s, y + 6 * s], [x - 16 * s, y - 40 * s], [x + 16 * s, y - 40 * s], [x + 70 * s, y + 6 * s]], 3 * s, 78);
    c.fillStyle = '#fff6dc'; c.beginPath(); c.ellipse(x, y + 10 * s, 26 * s, 14 * s, 0, 0, TAU); c.fill();
  }
  function luz(c, W, H, L, t, o = {}) {   // L = { x, y, s, alcance }: a única fonte de luz
    const fl = 0.96 + 0.04 * fbm(t * 1.7, 3.3, 3);
    // 1) o que está longe da lâmpada escurece (multiplica por um marrom quente)
    c.save(); c.globalCompositeOperation = 'multiply';
    const g = c.createRadialGradient(L.x, L.y + L.alcance * 0.35, L.alcance * 0.12, L.x, L.y + L.alcance * 0.35, L.alcance * 1.25);
    g.addColorStop(0, 'rgb(255,250,238)'); g.addColorStop(0.38, 'rgb(232,206,168)'); g.addColorStop(1, `rgb(${o.escuro ?? '120,92,70'})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
    // 2) cone de luz e raios
    c.save(); c.globalCompositeOperation = 'screen';
    const cone = (abre, a) => { const gg = c.createLinearGradient(0, L.y, 0, L.y + L.alcance * 1.5); gg.addColorStop(0, `rgba(255,190,110,${a * fl})`); gg.addColorStop(1, 'rgba(255,190,110,0)');
      c.fillStyle = gg; c.beginPath(); c.moveTo(L.x - 60 * L.s, L.y + 8 * L.s); c.lineTo(L.x + 60 * L.s, L.y + 8 * L.s); c.lineTo(L.x + abre, L.y + L.alcance * 1.5); c.lineTo(L.x - abre, L.y + L.alcance * 1.5); c.closePath(); c.fill(); };
    cone(L.alcance * 0.62, 0.16); cone(L.alcance * 0.42, 0.12);
    for (let i = 0; i < 7; i++) { const k = (i - 3) / 3, aa = 0.05 + 0.05 * vn(i * 3.1, t * 0.35); const x1 = L.x + k * L.alcance * 0.55;
      const gg = c.createLinearGradient(0, L.y, 0, L.y + L.alcance * 1.3); gg.addColorStop(0, `rgba(255,210,150,${aa})`); gg.addColorStop(1, 'rgba(255,210,150,0)');
      c.fillStyle = gg; c.beginPath(); c.moveTo(L.x + k * 30 * L.s, L.y + 10 * L.s); c.lineTo(x1 - 14 * L.s, L.y + L.alcance * 1.3); c.lineTo(x1 + 14 * L.s, L.y + L.alcance * 1.3); c.closePath(); c.fill(); }
    const b = c.createRadialGradient(L.x, L.y + 10 * L.s, 0, L.x, L.y + 10 * L.s, 220 * L.s); b.addColorStop(0, `rgba(255,214,150,${0.75 * fl})`); b.addColorStop(1, 'rgba(255,214,150,0)');
    c.fillStyle = b; c.fillRect(L.x - 240 * L.s, L.y - 220 * L.s, 480 * L.s, 480 * L.s);
    c.restore();
    // 3) poeira no cone (cada grão no seu ritmo)
    c.save(); c.globalCompositeOperation = 'lighter'; const r = rng(91);
    for (let i = 0; i < 140; i++) { const bx = r(), by = r(), sp = 4 + r() * 10, ph = r() * TAU, sz = (0.8 + r() * 2.2) * L.s;
      const yy = L.y + 20 * L.s + ((by * L.alcance * 1.4 + t * sp) % (L.alcance * 1.4)), larg = mix(60 * L.s, L.alcance * 0.62, (yy - L.y) / (L.alcance * 1.5));
      const xx = L.x + (bx - 0.5) * 2 * larg + Math.sin(t * 0.7 + ph) * 12 * L.s, al = (0.25 + 0.35 * Math.sin(t * 1.3 + ph * 2)) * smooth(0, 0.2, 1 - Math.abs(bx - 0.5) * 2);
      if (al <= 0) continue; c.fillStyle = `rgba(255,220,170,${al})`; c.beginPath(); c.arc(xx, yy, sz, 0, TAU); c.fill(); }
    c.restore();
  }
  function brilhoLuzes(c) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [x, y, r, a] of LUZES) { const g = c.createRadialGradient(x, y, 0, x, y, r * 1.3); g.addColorStop(0, `rgba(255,160,60,${0.38 * a})`); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6); }
    c.restore();
  }
  function posProc(cv, c, W, H, t, o = {}) {
    // bloom: cópia pequena desfocada somada por cima
    const k = 8, B = CACHE.bloom && CACHE.bloom.width === Math.round(W / k) ? CACHE.bloom : (CACHE.bloom = off(W / k, H / k)), b = B.getContext('2d');
    b.clearRect(0, 0, B.width, B.height); b.filter = 'blur(3px) brightness(0.75) contrast(2.2)'; b.drawImage(cv, 0, 0, B.width, B.height); b.filter = 'none';
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = o.bloom ?? 0.16; c.imageSmoothingQuality = 'high'; c.drawImage(B, 0, 0, W, H); c.restore();
    // vinheta
    const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(20,10,4,${o.vinheta ?? 0.5})`); c.fillStyle = v; c.fillRect(0, 0, W, H);
    // grão animado
    const G = grao(); c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.16; const r = rng(Math.floor(t * 24) + 3), ox = -r() * 512, oy = -r() * 512;
    for (let y = oy; y < H; y += 512) for (let x = ox; x < W; x += 512) c.drawImage(G, x, y); c.restore();
  }

  // ---------- caderno de registro ----------
  function caderno(c, x, y, w, h, t, o = {}) {
    c.save(); c.translate(x, y); c.rotate(o.rot ?? -0.03);
    c.save(); c.filter = 'blur(18px)'; c.fillStyle = 'rgba(30,18,8,.45)'; c.fillRect(14, 22, w, h); c.restore();
    c.drawImage(papel(Math.round(w), Math.round(h), [244, 238, 220], 4), 0, 0);
    c.strokeStyle = 'rgba(90,130,170,.45)'; c.lineWidth = 1.4; for (let yy = h * 0.1; yy < h; yy += h * 0.045) { c.beginPath(); c.moveTo(0, yy); c.lineTo(w, yy); c.stroke(); }
    c.strokeStyle = 'rgba(200,70,60,.55)'; c.beginPath(); c.moveTo(w * 0.13, 0); c.lineTo(w * 0.13, h); c.stroke();
    retangulo(c, 0, 0, w, h, 3, 300);
    // anotações ilegíveis (rabiscos) + a frase verdadeira do caderno
    const r = rng(8), lh = h * 0.045;
    const rabisco = (yy, larg) => { const pts = []; for (let xx = 0; xx < larg; xx += 9) pts.push([w * 0.17 + xx, yy - (r() * 7) - Math.sin(xx * 0.4) * 3]); traco(c, pts, 1.6, 400 + yy, 'rgba(40,34,60,.75)'); };
    const linhas = o.linhas ?? 7;
    for (let i = 0; i < linhas; i++) { const yy = h * 0.1 + lh * (i + 1) - 6; c.textAlign = 'left'; rabisco(yy, w * (0.35 + r() * 0.4)); }
    const yq = h * 0.1 + lh * (linhas + 8.5);
    const frase = 'First actual case of bug being found.', mostra = Math.floor(frase.length * clamp(o.escrita ?? 1, 0, 1));
    c.fillStyle = 'rgba(40,34,60,.92)'; c.font = `700 ${Math.round(lh * 0.95)}px Mao`; c.fillText(frase.slice(0, mostra), w * 0.17, yq + lh * 1.2);
    // a mariposa colada com fita
    const mx = w * 0.5, my = yq - lh * 3.2;
    if (o.mariposa !== false) {
      mariposa(c, mx, my, w * 0.0033 * (o.escalaMariposa ?? 1), 0, { aberta: 1, ang: 0.08, sombra: true });
      const fita = (fx, fy, fw, fa) => { c.save(); c.translate(fx, fy); c.rotate(fa); c.fillStyle = 'rgba(250,244,220,.55)'; c.beginPath(); c.moveTo(-fw / 2, -14); for (let i = 0; i <= 8; i++) c.lineTo(-fw / 2 + i * fw / 8, -14 + ((i % 2) ? 3 : 0)); c.lineTo(fw / 2, 14); for (let i = 8; i >= 0; i--) c.lineTo(-fw / 2 + i * fw / 8, 14 - ((i % 2) ? 3 : 0)); c.closePath(); c.fill(); c.strokeStyle = 'rgba(120,110,80,.35)'; c.lineWidth = 1; c.stroke(); c.restore(); };
      if ((o.fita ?? 1) > 0.5) fita(mx - w * 0.17, my + 4, w * 0.2, -0.12);
      if ((o.fita ?? 1) > 0.9) fita(mx + w * 0.17, my - 2, w * 0.2, 0.1);
    }
    c.restore();
  }

  // ---------- legenda de Short (palavra por palavra) ----------
  function legenda(c, W, H, txt, k, o = {}) {
    const ws = txt.split(' '), y = o.y ?? H * 0.2, fs = o.fs ?? Math.round(W * 0.085), mostrar = Math.ceil(ws.length * clamp(k, 0, 1));
    c.save(); c.font = `900 ${fs}px Sans`; c.textAlign = 'left'; c.textBaseline = 'middle';
    const linhas = [[]]; let lw = 0; const max = W * 0.84;
    for (const wd of ws) { const ww = c.measureText(wd + ' ').width; if (lw + ww > max && linhas[linhas.length - 1].length) { linhas.push([]); lw = 0; } linhas[linhas.length - 1].push(wd); lw += ww; }
    let n = 0;
    linhas.forEach((ln, li) => { const tw = c.measureText(ln.join(' ')).width; let x = (W - tw) / 2; const yy = y + li * fs * 1.12;
      for (const wd of ln) { n++; const destaque = (o.destaque || []).includes(wd.replace(/[.,!?…]/g, '')); const vis = n <= mostrar, pop = vis && n === mostrar ? 1.08 : 1;
        if (vis) { c.save(); c.translate(x, yy); c.scale(pop, pop);
          c.lineWidth = fs * 0.2; c.strokeStyle = 'rgba(20,14,8,.95)'; c.lineJoin = 'round'; c.strokeText(wd, 0, 0);
          c.fillStyle = destaque ? cor(LARANJA) : '#fff8ea'; c.fillText(wd, 0, 0); c.restore(); }
        x += c.measureText(wd + ' ').width; } });
    c.restore();
  }

  // ================= cenas =================
  // laboratório (mundo 2000 x 1900): câmera escolhe o recorte
  function lab(c, W, H, t, o) {
    const hz = W >= H, cam = o.cam ?? (hz ? [0, 160, 2000] : [470, 0, 1060]);   // [x0, y0, largura do recorte]
    const k = W / cam[2]; c.save(); c.setTransform(k, 0, 0, k, -cam[0] * k, -cam[1] * k);
    // 1 parede
    c.drawImage(papel(1000, 950, [226, 214, 190], 2), 0, 0, 2000, 1900);
    c.strokeStyle = 'rgba(90,70,50,.15)'; c.lineWidth = 2; for (let x = 0; x < 2000; x += 120) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1150); c.stroke(); }
    // relógio de parede e calendário (setembro de 1947)
    { const cx = 330, cy = 250, rr = 74; c.fillStyle = '#efe6d0'; c.beginPath(); c.arc(cx, cy, rr, 0, TAU); c.fill();
      const pts = []; for (let i = 0; i <= 16; i++) pts.push([cx + Math.cos(i / 16 * TAU) * rr, cy + Math.sin(i / 16 * TAU) * rr]); traco(c, pts, 6, 801);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; linha(c, [cx + Math.cos(a) * rr * 0.8, cy + Math.sin(a) * rr * 0.8], [cx + Math.cos(a) * rr * 0.92, cy + Math.sin(a) * rr * 0.92], 3, 810 + i); }
      const am = (t / 60) * TAU - Math.PI / 2 + 1.2, ah = -Math.PI / 2 + 3.9; linha(c, [cx, cy], [cx + Math.cos(ah) * rr * 0.45, cy + Math.sin(ah) * rr * 0.45], 6, 830); linha(c, [cx, cy], [cx + Math.cos(am) * rr * 0.7, cy + Math.sin(am) * rr * 0.7], 4, 831);
      const st = t * TAU / 4; c.strokeStyle = '#b3261c'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(st) * rr * 0.78, cy + Math.sin(st) * rr * 0.78); c.stroke(); }
    { const x = 1600, y = 168, w = 220, h = 186; c.fillStyle = '#f1e9d6'; c.fillRect(x, y, w, h); retangulo(c, x, y, w, h, 4, 840); c.fillStyle = '#b3261c'; c.fillRect(x, y, w, 52);
      c.fillStyle = '#fff5e0'; c.font = '600 30px Mono'; c.textAlign = 'center'; c.fillText('SET 1947', x + w / 2, y + 37);
      c.fillStyle = 'rgba(28,25,21,.6)'; c.font = '600 15px Mono'; for (let d = 1; d <= 30; d++) { const col = d % 7, row = Math.floor(d / 7); c.fillText(String(d), x + 22 + col * 29.5, y + 76 + row * 24); }
      c.strokeStyle = '#b3261c'; c.lineWidth = 3; c.beginPath(); c.ellipse(x + 22 + 2 * 29.5, y + 76 + 1 * 24 - 5, 14, 11, 0, 0, TAU); c.stroke(); }
    // 2 gabinetes do fundo (claros, pouco contraste: névoa)
    for (let i = 0; i < 7; i++) gabinete(c, 40 + i * 280, 420, 240, 640, t, 20 + i, 0.15, 0.6);
    c.fillStyle = 'rgba(226,214,190,.55)'; c.fillRect(0, 380, 2000, 720);                        // névoa entre as camadas
    // 3 o Mark II
    for (let i = 0; i < 5; i++) gabinete(c, 150 + i * 350, 360, 320, 790, t, 3 + i, 1, 1);
    // cabos entre os gabinetes
    for (let i = 0; i < 4; i++) { const x0 = 150 + i * 350 + 320, x1 = x0 + 30; traco(c, [[x0 - 40, 400], [x0 + 15, 520 + 30 * Math.sin(i)], [x1 + 40, 400]], 6, 500 + i); }
    // 4 chão
    c.fillStyle = 'rgba(120,96,70,.28)'; c.fillRect(0, 1150, 2000, 750); hachura(c, 0, 1150, 2000, 750, 22, 0.25, 0.08, 61);
    linha(c, [0, 1150], [2000, 1150], 3, 62);
    for (let i = 0; i < 9; i++) linha(c, [1000 + (i - 4) * 120, 1150], [1000 + (i - 4) * 520, 1900], 1.5, 70 + i, 'rgba(28,25,21,.18)');
    // mesa com o caderno e a caneca de café
    { const x = 120, y = 1240, w = 470; c.fillStyle = '#6b4a2e'; c.fillRect(x, y, w, 26); retangulo(c, x, y, w, 26, 4, 850);
      for (const lx of [x + 20, x + w - 30]) { c.fillStyle = '#5a3d25'; c.fillRect(lx, y + 26, 14, 250); linha(c, [lx, y + 26], [lx, y + 276], 3, 851 + lx); linha(c, [lx + 14, y + 26], [lx + 14, y + 276], 3, 853 + lx); }
      c.save(); c.translate(x + 150, y - 8); c.rotate(-0.06); c.fillStyle = '#f4eedc'; c.fillRect(-110, -16, 220, 16); retangulo(c, -110, -16, 220, 16, 3, 856); linha(c, [0, -16], [0, 0], 2, 857); c.restore();
      const mx = x + 370, my = y - 6; c.fillStyle = '#e9e1cf'; c.fillRect(mx - 26, my - 56, 52, 56); retangulo(c, mx - 26, my - 56, 52, 56, 4, 858);
      traco(c, [[mx + 26, my - 46], [mx + 46, my - 36], [mx + 44, my - 16], [mx + 26, my - 12]], 4, 859);
      c.save(); c.globalAlpha = 0.5; for (let i = 0; i < 3; i++) { const pts = []; for (let k = 0; k < 7; k++) pts.push([mx - 12 + i * 12 + Math.sin(t * 2 + k * 0.9 + i) * 6, my - 64 - k * 16]); traco(c, pts, 3, 860 + i, 'rgba(240,230,210,.8)'); } c.restore(); }
    // 5 bonecos
    const L = { x: o.lampX ?? 1000, y: hz ? 300 : 240, s: 1.3, alcance: 760 };
    const b1 = o.b1 ?? { pose: POSES.coca, x: 800, y: hz ? 1050 : 1290, f: 1, olhos: 'normal', boca: 'reta' };
    const b2 = o.b2 ?? { pose: POSES.aponta, x: 1230, y: hz ? 1060 : 1310, f: -1, olhos: 'surpreso', boca: 'o' };
    const bs = hz ? 1.3 : 1.75, m1 = boneco(c, { ...b1, s: bs, t, chao: b1.y + 268 * bs / 1.75, seed: 3, luz: [L.x, L.y], resp: true, oculos: true });
    const m2 = boneco(c, { ...b2, s: bs, t, chao: b2.y + 268 * bs / 1.75, seed: 5, luz: [L.x, L.y], resp: true, cabelo: true });
    if (o.mariposaLab !== false) { const mt = o.mariposaLab ?? {}; const ang = t * 1.4; mariposa(c, (mt.x ?? 1010) + Math.cos(ang) * 70, (mt.y ?? 520) + Math.sin(ang * 1.7) * 40, mt.s ?? 1.1, t, { ang: Math.cos(ang) * 0.4 }); }
    if (o.problema) { const pk = 0.5 + 0.5 * Math.sin(t * 9); const rx = 1000, ry = 700;
      c.fillStyle = `rgba(230,40,30,${0.6 + 0.4 * pk})`; c.beginPath(); c.arc(rx, ry, 18, 0, TAU); c.fill(); LUZES.push([rx, ry, 120 * (0.6 + 0.4 * pk), 1]);
      const q = (hx, hy, sc, sd) => { c.save(); c.translate(hx, hy); c.scale(sc, sc); c.font = '900 120px Sans'; c.textAlign = 'center'; c.lineWidth = 14; c.strokeStyle = INK; c.strokeText('?', 0, 0); c.fillStyle = cor(LARANJA); c.fillText('?', 0, 0); c.restore(); };
      q(m1.cabeca[0] + 20, m1.cabeca[1] - m1.R - 40 + Math.sin(t * 4) * 6, 0.8 + 0.1 * smooth(0, 0.3, o.u ?? 1), 1); }
    lampada(c, L.x, L.y, L.s, 0);
    // 6 primeiro plano: cabos e relés fora de foco
    c.save(); c.filter = 'blur(9px)'; for (let i = 0; i < 3; i++) traco(c, [[-40, 1700 + i * 40], [500, 1580 + i * 50], [900, 1900]], 26, 600 + i, '#2a2018'); traco(c, [[2040, 1620], [1600, 1720], [1300, 1920]], 30, 610, '#2a2018'); c.restore();
    // 7 luz
    if (!o.semLuz) { luz(c, 2000, 1900, L, t, { escuro: '52,38,30' }); brilhoLuzes(c); }
    c.restore();
    return { m1, m2 };
  }
  // close no painel: fundo de relés desfocado, relés grandes na frente, fios, a mariposa presa e a pinça
  function rele(c, x, y, w, h, t, sd, k, r) {
    c.fillStyle = 'rgb(196,178,146)'; c.fillRect(x, y, w, h); hachura(c, x + w * 0.8, y, w * 0.2, h, 8 * k, 1, 0.32, sd);
    retangulo(c, x, y, w, h, 3 * k, sd);
    const bx = x + w * 0.3, by = y + h * 0.56, brx = w * 0.17, bry = h * 0.3;                       // bobina de cobre
    const g = c.createLinearGradient(bx - brx, 0, bx + brx, 0); g.addColorStop(0, '#6b3a18'); g.addColorStop(0.45, '#d98a3c'); g.addColorStop(1, '#5a2e12');
    c.fillStyle = g; c.fillRect(bx - brx, by - bry, brx * 2, bry * 2);
    c.strokeStyle = 'rgba(60,28,10,.55)'; c.lineWidth = 1.4 * k; for (let q = 1; q < 14; q++) { const yy = by - bry + q * bry * 2 / 14; c.beginPath(); c.moveTo(bx - brx, yy); c.lineTo(bx + brx, yy); c.stroke(); }
    retangulo(c, bx - brx, by - bry, brx * 2, bry * 2, 2.6 * k, sd + 5);
    const ab = Math.sin(t * 6 + r * 6) > 0;                                                            // contatos (molas de latão)
    c.save(); c.globalAlpha = 1; traco(c, [[x + w * 0.52, y + h * 0.28], [x + w * 0.92, y + h * (ab ? 0.28 : 0.4)]], 5 * k, sd + 3, '#8a6a2a'); traco(c, [[x + w * 0.52, y + h * 0.46], [x + w * 0.92, y + h * 0.46]], 5 * k, sd + 4, '#8a6a2a'); c.restore();
    c.fillStyle = '#e8d9a8'; for (const yy of [0.28, 0.46]) { c.beginPath(); c.arc(x + w * 0.92, y + h * yy, 5 * k, 0, TAU); c.fill(); }
    for (const yy of [0.12, 0.88]) { c.fillStyle = '#4a4038'; c.beginPath(); c.arc(x + w * 0.1, y + h * yy, 6 * k, 0, TAU); c.fill(); c.beginPath(); c.arc(x + w * 0.9, y + h * yy, 6 * k, 0, TAU); c.fill(); }   // parafusos
    INFO.reles++;
  }
  function painel(c, W, H, t, o) {
    const k = Math.max(W, H) / 1920, r = rng(41);
    c.fillStyle = '#2c241c'; c.fillRect(0, 0, W, H);
    // camada de trás: relés menores, fora de foco
    const tras = off(W, H), ct = tras.getContext('2d'); ct.drawImage(papel(W, H, [160, 140, 112], 6), 0, 0);
    { const cols = W > H ? 10 : 6, rows = W > H ? 6 : 10, cw = W / cols, rh = H / rows;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) rele(ct, i * cw + cw * 0.1, j * rh + rh * 0.12, cw * 0.8, rh * 0.74, t, 1200 + j * 30 + i, k * 0.7, r()); }
    c.save(); c.filter = `blur(${7 * k}px)`; c.globalAlpha = 0.85; c.drawImage(tras, 0, 0); c.restore();
    c.fillStyle = 'rgba(40,28,18,.35)'; c.fillRect(0, 0, W, H);
    // fios encapados (pano), passando por trás dos relés da frente
    const cores = ['#7a2b20', '#2a2420', '#8a6a3a', '#3d4a3a'];
    for (let i = 0; i < 9; i++) { const y0 = H * (0.08 + i * 0.11); traco(c, [[-30, y0], [W * 0.3, y0 + 40 * k * Math.sin(i)], [W * 0.7, y0 - 30 * k], [W + 30, y0 + 20 * k]], 16 * k, 1300 + i, cores[i % 4]);
      traco(c, [[-30, y0 - 5 * k], [W * 0.3, y0 - 5 * k + 40 * k * Math.sin(i)], [W * 0.7, y0 - 35 * k], [W + 30, y0 + 15 * k]], 3 * k, 1320 + i, 'rgba(255,230,190,.25)'); }
    // camada da frente: relés grandes
    const cols = W > H ? 5 : 3, rows = W > H ? 3 : 5, cw = W / cols, rh = H / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = i * cw + cw * 0.1, y = j * rh + rh * 0.1, w = cw * 0.8, h = rh * 0.78, sd = 900 + j * 20 + i;
      c.save(); c.filter = `blur(${10 * k}px)`; c.fillStyle = 'rgba(10,6,2,.55)'; c.fillRect(x + 14 * k, y + 18 * k, w, h); c.restore();
      rele(c, x, y, w, h, t, sd, k, r());
      if (r() < 0.45) { const lx = x + w * 0.72, ly = y + h * 0.82, on = Math.sin(t * 3 + i * 1.3 + j) > 0.1; c.fillStyle = on ? cor(LARANJA) : '#6b4a2a'; c.beginPath(); c.arc(lx, ly, 10 * k, 0, TAU); c.fill(); if (on) LUZES.push([lx, ly, 34 * k, 1]); }
    }
    // a mariposa presa entre os contatos
    const mx = o.mx ?? W * 0.5, my = o.my ?? H * 0.5;
    mariposa(c, mx, my, (o.ms ?? 1.8) * k, t, { aberta: 0.8 + 0.06 * Math.sin(t * 2.3), ang: -0.3, sombra: true });
    // pinça vindo de cima, segurada por uma mão de palito
    const pz = o.pinca ?? 1, ang = -2.2, px = mix(W * 1.2, mx + 30 * k, pz), py = mix(-H * 0.2, my - 50 * k, pz);
    c.save(); c.translate(px, py); c.rotate(ang + Math.PI);
    const gp = c.createLinearGradient(0, -30 * k, 0, 30 * k); gp.addColorStop(0, '#e9e6dc'); gp.addColorStop(1, '#8c8a82');
    c.fillStyle = gp; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, s * 3 * k); c.lineTo(560 * k, s * 30 * k); c.lineTo(560 * k, s * 12 * k); c.lineTo(0, 0); c.fill(); }
    c.strokeStyle = INK; c.lineWidth = 3 * k; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, s * 3 * k); c.lineTo(560 * k, s * 30 * k); c.stroke(); }
    c.restore();
    const hx = px - Math.cos(ang) * 480 * k, hy = py - Math.sin(ang) * 480 * k;
    traco(c, [[hx, hy], [hx + 160 * k, hy - 260 * k], [W + 80 * k, hy - 600 * k]], 30 * k, 950);
    c.fillStyle = INK; c.beginPath(); c.arc(hx, hy, 24 * k, 0, TAU); c.fill();
    const L = { x: o.lampX ?? W * 0.6, y: -H * 0.12, s: 2 * k, alcance: Math.max(W, H) * 0.62 };
    luz(c, W, H, L, t, { escuro: '60,42,30' }); brilhoLuzes(c);
    if (o.lupa) { const lx = o.lupaX ?? mx, ly = o.lupaY ?? my, lr = 330 * k; c.save(); c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.clip(); c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(255,240,210,.1)'; c.fill(); c.restore();
      c.strokeStyle = '#1a1410'; c.lineWidth = 20 * k; c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,236,200,.5)'; c.lineWidth = 6 * k; c.beginPath(); c.arc(lx, ly, lr - 22 * k, 3.6, 4.5); c.stroke(); }
  }
  // o caderno visto de cima, na mesa, com a mão de palito e o lápis
  function mesaCaderno(c, W, H, t, o) {
    c.drawImage(papel(W, H, [120, 84, 52], 9), 0, 0);   // mesa de madeira
    c.save(); c.globalAlpha = 0.25; c.strokeStyle = '#3a2412'; c.lineWidth = 2; for (let i = 0; i < 40; i++) { const y = (i / 40) * H; traco(c, [[0, y], [W * 0.5, y + Math.sin(i) * 12], [W, y + 4]], 2, 700 + i, 'rgba(50,30,14,.5)'); } c.restore();
    const vertical = H > W, cw = vertical ? W * 0.82 : H * 0.95 * 0.78, ch = cw / 0.78;
    caderno(c, (W - cw) / 2, vertical ? H * 0.3 : (H - ch * 0.62) / 2 - ch * 0.25, cw, ch, t, o);
    // lápis + mão de palito
    const lx = W * (vertical ? 0.78 : 0.7) + Math.sin(t * 9) * 6, ly = H * (vertical ? 0.74 : 0.72);
    c.save(); c.translate(lx, ly); c.rotate(-0.7); c.fillStyle = '#e8a83a'; c.fillRect(0, -10, 230, 20); c.fillStyle = '#d9c3a0'; c.beginPath(); c.moveTo(0, -10); c.lineTo(-40, 0); c.lineTo(0, 10); c.fill(); c.fillStyle = INK; c.beginPath(); c.moveTo(-28, -3); c.lineTo(-40, 0); c.lineTo(-28, 3); c.fill(); retangulo(c, 0, -10, 230, 20, 3, 960); c.restore();
    traco(c, [[lx + 150, ly - 110], [W + 60, H * 0.5]], 22, 961);
    const L = { x: W * 0.45, y: -H * 0.2, s: 2, alcance: Math.max(W, H) * 0.8 }; luz(c, W, H, L, t, { escuro: '70,48,30' });
  }

  function retrato(c, W, H, t, o) {
    const k = H / 1080;
    // fundo: o painel inteiro, bem desfocado e escuro
    const F = off(W, H); painel(F.getContext('2d'), W, H, t, { pinca: -1, ms: 0.001, lampX: W * 0.3 });
    c.save(); c.filter = `blur(${12 * k}px) brightness(0.55)`; c.drawImage(F, 0, 0); c.restore(); LUZES.length = 0;
    const L = { x: o.lampX ?? W * 0.36, y: H * 0.05, s: 1.6 * k, alcance: H * 1.05 };
    lampada(c, L.x, L.y, L.s, -100);
    const bx = o.bx ?? W * 0.68, by = o.by ?? H * 1.02;
    const pose = { ...POSES.ergue, aF: o.braco ?? [2.25, 0.5], aT: [0.12, 0.15] };
    const m = boneco(c, { pose, x: bx, y: by, s: 4.3 * k, f: -1, t, seed: 7, olhos: o.olhos ?? 'surpreso', boca: o.boca ?? 'o', olhar: -0.6, luz: [L.x, L.y], luzK: 1.2, cabelo: true, tilt: 0.12 });
    // pinça na mão, apontando para a luz; a mariposa na ponta
    const ang = Math.atan2(L.y + H * 0.35 - m.mF[1], L.x - m.mF[0]), len = 300 * k, ex = m.mF[0] + Math.cos(ang) * len, ey = m.mF[1] + Math.sin(ang) * len;
    c.save(); c.translate(m.mF[0], m.mF[1]); c.rotate(ang); const gp = c.createLinearGradient(0, -20 * k, 0, 20 * k); gp.addColorStop(0, '#f1eee4'); gp.addColorStop(1, '#8c8a82');
    c.fillStyle = gp; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, s * 16 * k); c.lineTo(len, s * 3 * k); c.lineTo(len, 0); c.lineTo(0, s * 6 * k); c.fill(); c.strokeStyle = INK; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(0, s * 16 * k); c.lineTo(len, s * 3 * k); c.stroke(); } c.restore();
    c.fillStyle = INK; c.beginPath(); c.arc(m.mF[0], m.mF[1], 20 * k, 0, TAU); c.fill();
    // brilho atrás da mariposa
    c.save(); c.globalCompositeOperation = 'screen'; const g = c.createRadialGradient(ex, ey, 0, ex, ey, 260 * k); g.addColorStop(0, 'rgba(255,190,100,.55)'); g.addColorStop(1, 'rgba(255,190,100,0)'); c.fillStyle = g; c.fillRect(ex - 300 * k, ey - 300 * k, 600 * k, 600 * k); c.restore();
    mariposa(c, ex - 10 * k, ey - 40 * k, (o.ms ?? 2.0) * k, t, { aberta: 0.85 + 0.05 * Math.sin(t * 3), ang: ang + Math.PI / 2 + 0.3, sombra: false });
    luz(c, W, H, L, t, { escuro: '40,28,20' });
    // primeiro plano: relé fora de foco no canto
    c.save(); c.filter = `blur(${16 * k}px)`; rele(c, -60 * k, H * 0.62, 330 * k, 420 * k, t, 2000, k * 1.4, 0.3); c.restore();
  }
  // a carta de 1878: papel velho, rabiscos, a palavra "bug" circulada
  function carta(c, W, H, t, o) {
    c.drawImage(papel(W, H, [96, 64, 40], 12), 0, 0);
    c.save(); c.globalAlpha = 0.25; for (let i = 0; i < 40; i++) { const y = (i / 40) * H; traco(c, [[0, y], [W * 0.5, y + Math.sin(i * 1.3) * 12], [W, y + 4]], 2, 1700 + i, 'rgba(40,24,10,.5)'); } c.restore();
    const vert = H > W, cw = vert ? W * 0.84 : H * 0.8, ch = cw * 1.25, x = (W - cw) / 2, y = vert ? H * 0.2 : (H - ch) / 2 + ch * 0.18;
    c.save(); c.translate(x + cw / 2, y + ch / 2); c.rotate(0.035); c.translate(-cw / 2, -ch / 2);
    c.save(); c.filter = 'blur(18px)'; c.fillStyle = 'rgba(20,10,4,.5)'; c.fillRect(16, 24, cw, ch); c.restore();
    c.drawImage(papel(Math.round(cw), Math.round(ch), [232, 214, 176], 13), 0, 0);
    const g = c.createRadialGradient(cw / 2, ch / 2, cw * 0.3, cw / 2, ch / 2, cw * 0.9); g.addColorStop(0, 'rgba(120,80,30,0)'); g.addColorStop(1, 'rgba(120,80,30,.35)'); c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    retangulo(c, 0, 0, cw, ch, 3, 1750, 'rgba(60,40,20,.7)');
    const r = rng(17), lh = ch * 0.055, tinta = 'rgba(52,34,22,.85)';
    c.fillStyle = tinta; c.font = `700 ${Math.round(lh * 1.0)}px Mao`; c.textAlign = 'right'; c.fillText('1878', cw * 0.9, ch * 0.1);
    let alvo = null;
    for (let i = 0; i < 12; i++) { const yy = ch * 0.2 + i * lh * 1.15, larg = cw * (i === 11 ? 0.4 : 0.62 + r() * 0.16), x0 = cw * 0.1;
      if (i === 5) { const pts = []; for (let xx = 0; xx < cw * 0.28; xx += 9) pts.push([x0 + xx, yy - r() * 6 - Math.sin(xx * 0.37) * 3]); traco(c, pts, 2, 1760 + i, tinta);
        c.fillStyle = tinta; c.font = `700 ${Math.round(lh * 1.35)}px Mao`; c.textAlign = 'left'; const bx = x0 + cw * 0.31; c.fillText('bug', bx, yy + lh * 0.1);
        const bw = c.measureText('bug').width; alvo = [bx + bw / 2, yy - lh * 0.3, bw * 0.85, lh * 0.95];
        const pts2 = []; for (let xx = bx + bw + 16; xx < x0 + larg; xx += 9) pts2.push([xx, yy - r() * 6 - Math.sin(xx * 0.37) * 3]); traco(c, pts2, 2, 1790 + i, tinta); continue; }
      const pts = []; for (let xx = 0; xx < larg; xx += 9) pts.push([x0 + xx, yy - r() * 6 - Math.sin(xx * 0.37) * 3]); traco(c, pts, 2, 1760 + i, tinta); }
    if (alvo) { const k = clamp(o.circulo ?? 1, 0, 1), pts = []; for (let i = 0; i <= 40 * k; i++) { const a = -2.2 + i / 40 * TAU * 1.08; pts.push([alvo[0] + Math.cos(a) * alvo[2], alvo[1] + Math.sin(a) * alvo[3]]); }
      if (pts.length > 1) traco(c, pts, 6, 1800, 'rgba(200,40,30,.9)'); }
    c.restore();
    // pena na mão de palito
    const px = W * (vert ? 0.8 : 0.72) + Math.sin(t * 7) * 5, py = H * (vert ? 0.7 : 0.75);
    c.save(); c.translate(px, py); c.rotate(-0.9); c.fillStyle = '#efe6d2'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(120, -40, 300, -10); c.quadraticCurveTo(130, 30, 0, 0); c.fill(); traco(c, [[0, 0], [300, -10]], 3, 1810); c.restore();
    traco(c, [[px + 120, py - 140], [W + 60, py - 380]], 22, 1811);
    const L = { x: W * 0.3, y: -H * 0.15, s: 2, alcance: Math.max(W, H) * 0.75 }; luz(c, W, H, L, t, { escuro: '50,32,18' });
  }
  // o museu: o caderno numa vitrine, um visitante de palito
  function museu(c, W, H, t, o) {
    const k = Math.min(W, H) / 1080;
    c.drawImage(papel(W, H, [70, 58, 50], 14), 0, 0);
    const chao = H * 0.72; c.fillStyle = 'rgba(30,22,16,.6)'; c.fillRect(0, chao, W, H - chao); linha(c, [0, chao], [W, chao], 3 * k, 1900, 'rgba(240,220,190,.2)');
    // pedestal e vitrine
    const vx = W * 0.5, vw = Math.min(W * 0.62, 640 * k), vh = vw * 0.55, py = chao - 40 * k, ph = 260 * k;
    c.fillStyle = '#2a211b'; c.fillRect(vx - vw * 0.55, py - ph * 0.1, vw * 1.1, ph); retangulo(c, vx - vw * 0.55, py - ph * 0.1, vw * 1.1, ph, 3 * k, 1901, 'rgba(240,220,190,.4)');
    const gy = py - ph * 0.1 - vh;
    { const cw = vw * 0.84, ch = cw * 1.28; c.save(); c.beginPath(); c.rect(vx - vw / 2, gy - 10 * k, vw, vh + 10 * k); c.clip();
      caderno(c, vx - cw / 2, gy + vh * 0.55 - 0.56 * ch, cw, ch, t, { linhas: 5, rot: -0.02 }); c.restore(); }   // o caderno aberto na página da mariposa
    c.fillStyle = '#2a211b'; c.fillRect(vx - vw * 0.6, gy + vh, vw * 1.2, H); // o pedestal esconde o resto
    c.fillRect(vx - vw * 0.55, py - ph * 0.1, vw * 1.1, ph);
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(180,210,230,.07)'; c.fillRect(vx - vw / 2, gy - 10 * k, vw, vh + 10 * k); c.restore();
    retangulo(c, vx - vw / 2, gy - 10 * k, vw, vh + 10 * k, 3 * k, 1902, 'rgba(230,240,250,.55)');
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5 * k; c.beginPath(); c.moveTo(vx - vw * 0.4, gy + vh * 0.9); c.lineTo(vx - vw * 0.1, gy + 10 * k); c.stroke(); c.lineWidth = 2 * k; c.beginPath(); c.moveTo(vx - vw * 0.3, gy + vh * 0.95); c.lineTo(vx, gy + 30 * k); c.stroke();
    // placa
    c.fillStyle = '#d8c9a8'; const pw = vw * 0.7; c.fillRect(vx - pw / 2, py + ph * 0.15, pw, 70 * k); c.fillStyle = '#2a211b'; c.font = `600 ${Math.round(24 * k)}px Sans`; c.textAlign = 'center';
    c.fillText('Log Book With Computer Bug', vx, py + ph * 0.15 + 32 * k); c.font = `600 ${Math.round(17 * k)}px Mono`; c.fillText('HARVARD · 1947', vx, py + ph * 0.15 + 58 * k);
    // visitante
    const L = { x: vx, y: -H * 0.05, s: 2 * k, alcance: H * 0.85 };
    boneco(c, { pose: POSES.maos_cin, x: W * (W > H ? 0.22 : 0.14), y: chao + 40 * k - 110 * 1.9 * k * 1.22, s: 1.9 * k, f: 1, t, seed: 9, olhos: 'normal', boca: 'sorriso', chao: chao + 40 * k, luz: [L.x, L.y], resp: true, oculos: true });
    // cordão de isolamento (primeiro plano, desfocado)
    c.save(); c.filter = `blur(${8 * k}px)`; c.fillStyle = '#b08a3a'; for (const x of [W * 0.06, W * 0.94]) c.fillRect(x - 10 * k, H * 0.78, 20 * k, H * 0.3);
    c.strokeStyle = '#7a1e1a'; c.lineWidth = 16 * k; c.beginPath(); c.moveTo(W * 0.06, H * 0.8); c.quadraticCurveTo(W * 0.5, H * 0.9, W * 0.94, H * 0.8); c.stroke(); c.restore();
    luz(c, W, H, L, t, { escuro: '30,22,18' });
  }
  // hoje: o boneco no notebook com erro, e a mariposa pousando na tela
  function final(c, W, H, t, o) {
    const k = Math.min(W, H) / 1080, u = o.u ?? 1;
    c.drawImage(papel(W, H, [58, 62, 74], 15), 0, 0);
    const mesa = H * 0.66; c.fillStyle = '#3a2a1e'; c.fillRect(0, mesa, W, H - mesa); linha(c, [0, mesa], [W, mesa], 4 * k, 2000);
    // notebook
    const nx = W * (W > H ? 0.56 : 0.62), nw = Math.min(W * 0.6, 760 * k), nh = nw * 0.62, ny = mesa - nh - 10 * k;
    c.fillStyle = '#20242c'; c.fillRect(nx - nw / 2, ny, nw, nh); retangulo(c, nx - nw / 2, ny, nw, nh, 4 * k, 2001);
    const sx = nx - nw / 2 + 18 * k, sy = ny + 18 * k, sw = nw - 36 * k, sh = nh - 36 * k;
    c.fillStyle = '#0f1420'; c.fillRect(sx, sy, sw, sh);
    c.font = `500 ${Math.round(19 * k)}px Mono`; c.textAlign = 'left';
    const cod = ['function calcula(x) {', '  let total = 0;', '  for (const v of x)', '    total += v.preco;', '  return total;', '}'];
    cod.forEach((ln, i) => { c.fillStyle = i === 3 ? '#ffb4a8' : '#9fb4d0'; c.fillText(ln, sx + 18 * k, sy + 36 * k + i * 28 * k); });
    const pk = 0.6 + 0.4 * Math.sin(t * 6); c.fillStyle = `rgba(210,50,40,${0.85 * pk + 0.15})`; c.fillRect(sx, sy + sh - 64 * k, sw, 64 * k);
    c.fillStyle = '#fff'; c.font = `600 ${Math.round(22 * k)}px Mono`; c.fillText('✕ Erro na linha 4', sx + 22 * k, sy + sh - 22 * k);
    c.fillStyle = '#2a2f3a'; c.beginPath(); c.moveTo(nx - nw * 0.6, mesa); c.lineTo(nx + nw * 0.6, mesa); c.lineTo(nx + nw * 0.52, mesa - 14 * k); c.lineTo(nx - nw * 0.52, mesa - 14 * k); c.fill();
    // caneca
    c.fillStyle = '#c94f2a'; c.fillRect(nx + nw * 0.56, mesa - 90 * k, 70 * k, 90 * k); retangulo(c, nx + nw * 0.56, mesa - 90 * k, 70 * k, 90 * k, 4 * k, 2003);
    // o boneco, inclinado pra tela
    const se = u > 0.72;
    boneco(c, { pose: se ? POSES.susto : { ...POSES.coca, lean: 0.18 }, x: Math.max(W * 0.15, nx - nw * 0.78), y: mesa + 40 * k, s: 1.9 * k, f: 1, t, seed: 4, olhos: se ? 'surpreso' : 'normal', boca: se ? 'o' : 'reta', cabelo: true, luz: [sx + sw / 2, sy + sh / 2], luzK: 1.1 });
    // a mariposa chega voando e pousa na tela
    const pouso = [sx + sw * 0.62, sy + sh * 0.42], ch = smooth(0.25, 0.7, u);
    const mx = mix(W * 1.1, pouso[0], ch) + (1 - ch) * Math.sin(t * 5) * 40 * k, my = mix(H * 0.1, pouso[1], ch) + (1 - ch) * Math.cos(t * 4) * 40 * k;
    mariposa(c, mx, my, 0.9 * k, t, ch > 0.99 ? { aberta: 0.75 + 0.25 * Math.sin(t * 2), ang: 0.1, sombra: true } : { ang: -0.5 });
    // a luz da tela (fria) é a única luz
    c.save(); c.globalCompositeOperation = 'multiply'; const g = c.createRadialGradient(nx, ny + nh / 2, nw * 0.2, nx, ny + nh / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgb(255,255,255)'); g.addColorStop(1, 'rgb(40,40,56)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
    c.save(); c.globalCompositeOperation = 'screen'; const g2 = c.createRadialGradient(nx, ny + nh / 2, 0, nx, ny + nh / 2, nw * 0.9); g2.addColorStop(0, 'rgba(120,160,230,.28)'); g2.addColorStop(1, 'rgba(120,160,230,0)'); c.fillStyle = g2; c.fillRect(0, 0, W, H);
    const g3 = c.createRadialGradient(sx, sy + sh, 0, sx, sy + sh, nw * 0.6); g3.addColorStop(0, `rgba(230,70,50,${0.25 * pk})`); g3.addColorStop(1, 'rgba(230,70,50,0)'); c.fillStyle = g3; c.fillRect(0, 0, W, H); c.restore();
  }
  function draw(cv, o = {}) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, t = o.t ?? 0;
    BT = Math.floor(t * 8); LUZES.length = 0; INFO.reles = INFO.luzes = INFO.tracos = 0;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none';
    const cena = o.cena ?? 'lab';
    if (cena === 'lab') lab(c, W, H, t, o); else if (cena === 'painel') painel(c, W, H, t, o); else if (cena === 'caderno') mesaCaderno(c, W, H, t, o); else if (cena === 'retrato') retrato(c, W, H, t, o); else if (cena === 'carta') carta(c, W, H, t, o); else if (cena === 'museu') museu(c, W, H, t, o); else if (cena === 'final') final(c, W, H, t, o);
    if (o.pos !== false) posProc(cv, c, W, H, t, o);
    if (o.legenda) legenda(c, W, H, o.legenda, o.legK ?? 1, { destaque: o.destaque, y: o.legY, fs: o.legFs });
  }
  const tempo = t => { BT = Math.floor(t * 8); };   // para desenhar um boneco solto com a fervura no tempo certo
  return { draw, tempo, info: () => ({ ...INFO }), POSES, misturaPose, boneco, mariposa, caderno, legenda, papel, traco };
})();
if (typeof module !== 'undefined') module.exports = Palito;
