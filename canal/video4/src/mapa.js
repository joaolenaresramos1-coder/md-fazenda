// mapa.js: motor da cena "a viagem de Cabral, 1500". Tudo é código; o contorno da terra vem do Natural Earth (terra.js).
// O mundo tem 1920x1080 unidades; draw(canvas, o) escala para o tamanho do canvas. Determinístico.
//
// Camadas, de trás para frente:
//  1 mesa de madeira            2 folha de pergaminho (manchas, dobras, borda queimada)
//  3 mar: aguada, linhas d'água em volta da costa, linhas de rumo das rosas dos ventos
//  4 terra: aguada ocre, costa a nanquim, montanhas, nomes   5 moldura, escala, rosa dos ventos, cartela
//  6 a rota a tinta vermelha e a nau (a cada frame)          7 objetos na mesa: tinteiro e pena, compasso, vela
//  8 luz da vela que tremula, poeira no ar, fumaça
// Depois: bloom, vinheta e grão.

function rng(seed) {
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const Mapa = (() => {
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const mixC = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const cor = (c, a) => a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  let Q = 1, X = {};
  const INFO = { pinceladas: 0, pontosCosta: 0, montanhas: 0, rumos: 0 };

  // ---------- ruído ----------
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
  function camada(x0, y0, w, h, q = Q) {
    const cv = offscreen(w * q, h * q), c = cv.getContext('2d');
    c.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
    return { cv, c, x0, y0, w, h, q };
  }
  function pinta(L, fn) {
    const w = L.cv.width, h = L.cv.height, im = L.c.createImageData(w, h), d = im.data, out = [0, 0, 0, 255];
    let i = 0;
    for (let py = 0; py < h; py++) { const y = L.y0 + (py + 0.5) / L.q;
      for (let px = 0; px < w; px++, i += 4) { out[3] = 255; fn(L.x0 + (px + 0.5) / L.q, y, out);
        d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = out[3]; } }
    L.c.putImageData(im, 0, 0);
  }
  function pinceladas(L, n, seed, op) {
    const c = L.c, w = L.cv.width, h = L.cv.height, d = c.getImageData(0, 0, w, h).data, r = rng(seed);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
    let k = 0;
    for (let i = 0; i < n; i++) {
      const px = r() * w, py = r() * h, j = ((py | 0) * w + (px | 0)) * 4; if (d[j + 3] < 200) continue;
      const jit = (r() - 0.5) * (op.jit ?? 10);
      c.fillStyle = `rgba(${clamp(d[j] + jit, 0, 255) | 0},${clamp(d[j + 1] + jit, 0, 255) | 0},${clamp(d[j + 2] + jit, 0, 255) | 0},${op.alpha})`;
      const len = mix(op.len[0], op.len[1], r()) * L.q, wid = mix(op.wid[0], op.wid[1], r()) * L.q, a = (op.ang ?? 0) + (r() - 0.5) * (op.angJit ?? 0.6);
      c.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), px, py);
      c.beginPath(); c.ellipse(0, 0, len / 2, wid / 2, 0, 0, TAU); c.fill(); k++;
    }
    c.restore(); INFO.pinceladas += k;
  }

  // ---------- a folha e a projeção ----------
  // a folha é desenhada no seu próprio sistema (0..FW, 0..FH) e colocada girada sobre a mesa
  const LON0 = -73, LON1 = 32, LAT_TOPO = 46, LAT_BASE = -24;      // Mercator: do Caribe ao Mediterrâneo
  const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
  const BORDA = 46, FW = 1290, KP = (FW - 2 * BORDA) / ((LON1 - LON0) * Math.PI / 180);   // pixels por radiano
  const FH = Math.round((merc(LAT_TOPO) - merc(LAT_BASE)) * KP) + 2 * BORDA;
  const FOLHA = { x: (1920 - FW) / 2 - 10, y: (1080 - FH) / 2, w: FW, h: FH, rot: -0.016 };
  const MAPA = { x0: BORDA, y0: BORDA, x1: FW - BORDA, y1: FH - BORDA };
  const proj = (lon, lat) => [MAPA.x0 + (lon - LON0) * Math.PI / 180 * KP, MAPA.y0 + (merc(LAT_TOPO) - merc(lat)) * KP];
  const latDeY = (y) => (2 * Math.atan(Math.exp(merc(LAT_TOPO) - (y - MAPA.y0) / KP)) - Math.PI / 2) * 180 / Math.PI;
  // folha -> mundo
  const CX = FOLHA.x + FW / 2, CY = FOLHA.y + FH / 2, CR = Math.cos(FOLHA.rot), SR = Math.sin(FOLHA.rot);
  const folhaMundo = (x, y) => { const dx = x - FW / 2, dy = y - FH / 2; return [CX + dx * CR - dy * SR, CY + dx * SR + dy * CR]; };

  function caminhoTerra(c) {
    c.beginPath();
    for (const anel of TERRA) {
      let ant = null;
      for (let i = 0; i < anel.length; i++) {
        const [x, y] = proj(anel[i][0], anel[i][1]);
        if (!ant || Math.abs(anel[i][0] - ant) > 90) c.moveTo(x, y); else c.lineTo(x, y);
        ant = anel[i][0];
      }
      c.closePath();
    }
  }

  // ---------- a viagem (lugares com data: carta de Pero Vaz de Caminha) ----------
  const LUGARES = [
    { nome: 'Lisboa', lon: -9.14, lat: 38.71, dia: 0, data: '9 de março', dx: -16, dy: 0 },
    { nome: 'Canárias', lon: -16.4, lat: 28.1, dia: 5, data: '14 de março', dx: -18, dy: 0 },
    { nome: 'Cabo Verde', lon: -24.3, lat: 16.6, dia: 13, data: '22 de março', dx: -20, dy: -8 },
    { nome: 'Porto Seguro', lon: -39.05, lat: -16.45, dia: 44, data: '22 de abril', dx: 20, dy: 34 },
  ];
  // pontos da rota (lon, lat). No mar aberto o caminho exato não é conhecido: rota aproximada
  const ROTA_LL = [[-9.14, 38.71], [-10.3, 36.4], [-13.4, 31.2], [-16.4, 28.1], [-19.4, 23.2], [-24.3, 16.6], [-27.2, 8.5], [-29.6, 0.5], [-32.6, -7.5], [-35.9, -13.2], [-39.05, -16.45]];
  const ROTA = (() => {   // Catmull-Rom nos pontos projetados, depois amostrada por comprimento
    const P = ROTA_LL.map(([lo, la]) => proj(lo, la)), pts = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let k = 0; k < 24; k++) { const u = k / 24, u2 = u * u, u3 = u2 * u;
        pts.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3))); }
    }
    pts.push(P[P.length - 1]);
    const ac = [0]; for (let i = 1; i < pts.length; i++) ac.push(ac[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, ac, L: ac[ac.length - 1] };
  })();
  // fração da rota em cada lugar (para casar dia e posição)
  const fracLugar = LUGARES.map(l => { const [x, y] = proj(l.lon, l.lat); let best = 0, bd = 1e9;
    ROTA.pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } }); return ROTA.ac[best] / ROTA.L; });
  const diaDeFrac = (f) => { for (let i = 1; i < LUGARES.length; i++) if (f <= fracLugar[i]) return mix(LUGARES[i - 1].dia, LUGARES[i].dia, (f - fracLugar[i - 1]) / (fracLugar[i] - fracLugar[i - 1])); return 44; };
  function pontoRota(f) {
    const s = clamp(f, 0, 1) * ROTA.L; let i = 1; while (i < ROTA.ac.length - 1 && ROTA.ac[i] < s) i++;
    const a = ROTA.pts[i - 1], b = ROTA.pts[i], u = (s - ROTA.ac[i - 1]) / Math.max(1e-6, ROTA.ac[i] - ROTA.ac[i - 1]);
    return { x: mix(a[0], b[0], u), y: mix(a[1], b[1], u), ang: Math.atan2(b[1] - a[1], b[0] - a[0]), i };
  }
  const MESES = (d) => { const n = Math.floor(d); return n <= 22 ? `${9 + n} de março` : `${n - 22} de abril`; };

  // ---------- 1. mesa ----------
  function desenhaMesa(L) {
    pinta(L, (x, y, out) => {
      const g = fbm(x * 0.004, y * 0.06, 5), veio = Math.sin(x * 0.012 + g * 9 + Math.sin(y * 0.01) * 2) * 0.5 + 0.5;
      const tab = Math.floor((y + 40) / 270), jt = ((y + 40) % 270 < 3) ? 0.55 : 1;   // tábuas
      const k = (0.55 + 0.45 * veio) * (0.8 + 0.4 * vn(x * 0.002 + tab * 13, tab * 7)) * jt;
      const c = mixC([38, 20, 12], [104, 62, 34], k * (0.7 + 0.3 * g));
      out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
    });
    if (X.textura) pinceladas(L, 9000, 3, { len: [14, 46], wid: [1.2, 2.6], alpha: 0.25, jit: 12, ang: 0, angJit: 0.08 });
  }

  // ---------- 2-5. a folha ----------
  function bordaFolha(x, y) {   // distância até a borda irregular (negativa = fora)
    const d = Math.min(x, y, FW - x, FH - y);
    return d - 10 * fbm(x * 0.02 + 3, y * 0.02, 4) - 6 * vn(x * 0.11, y * 0.11);
  }
  function desenhaFolha(L) {
    const c = L.c;
    // papel pixel a pixel
    const manchas = (() => { const r = rng(31), a = []; for (let i = 0; i < 9; i++) a.push([r() * FW, r() * FH, 30 + r() * 90, 0.3 + r() * 0.7]); return a; })();
    pinta(L, (x, y, out) => {
      const b = bordaFolha(x, y);
      if (b < 0) { out[3] = 0; return; }
      const n = fbm(x * 0.006, y * 0.006, 5), f = vn(x * 0.35, y * 0.05) * 0.5 + vn(x * 0.05, y * 0.35) * 0.5;
      let k = 0.86 + 0.18 * n + 0.05 * f;
      const queima = 1 - smooth(0, 70, b);                    // borda tostada
      let c0 = mixC([238, 222, 182], [214, 188, 140], 1 - k + 0.35);
      c0 = mixC(c0, [120, 72, 34], queima * 0.75);
      c0 = mixC(c0, [70, 38, 16], (1 - smooth(0, 7, b)) * 0.9);
      for (const [mx, my, mr, ma] of manchas) {              // anéis de mancha (copo, água)
        const d = Math.hypot(x - mx, y - my) / mr; if (d < 1.15) { const anel = Math.exp(-(((d - 1) / 0.06) ** 2)) * 0.35 + (d < 1 ? 0.06 : 0); c0 = mixC(c0, [150, 110, 60], anel * ma); }
      }
      const dobraV = Math.exp(-(((x - FW / 2) / 3) ** 2)), dobraH = Math.exp(-(((y - FH / 2) / 3) ** 2));
      c0 = mixC(c0, [140, 110, 70], (dobraV + dobraH) * 0.35);
      out[0] = c0[0]; out[1] = c0[1]; out[2] = c0[2]; out[3] = 255 * smooth(0, 2, b);
    });
    if (X.textura) pinceladas(L, 14000, 5, { len: [5, 16], wid: [1, 2.2], alpha: 0.22, jit: 14, angJit: 3 });

    // dentro do quadro do mapa
    c.save(); c.beginPath(); c.rect(MAPA.x0, MAPA.y0, MAPA.x1 - MAPA.x0, MAPA.y1 - MAPA.y0); c.clip();
    // mar: aguada esverdeada
    { const g = c.createLinearGradient(0, MAPA.y0, 0, MAPA.y1); g.addColorStop(0, 'rgba(96,142,138,.30)'); g.addColorStop(1, 'rgba(70,128,132,.36)');
      c.fillStyle = g; c.fillRect(MAPA.x0, MAPA.y0, MAPA.x1 - MAPA.x0, MAPA.y1 - MAPA.y0); }
    // linhas de rumo (portulano): 32 direções a partir de cada rosa; principais em preto, meias em verde, quartas em vermelho
    c.lineWidth = 0.9;
    for (const R of ROSAS) {
      const [rx, ry] = proj(R.lon, R.lat);
      for (let i = 0; i < 32; i++) {
        const a = i / 32 * TAU - Math.PI / 2, col = i % 4 === 0 ? 'rgba(40,28,20,.45)' : i % 2 === 0 ? 'rgba(40,110,60,.42)' : 'rgba(170,40,30,.38)';
        c.strokeStyle = col; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + Math.cos(a) * 2400, ry + Math.sin(a) * 2400); c.stroke(); INFO.rumos++;
      }
    }
    // linhas d'água: anéis em volta da costa (traço largo, apaga o miolo, repete mais estreito)
    { const A = camada(0, 0, FW, FH), a = A.c; a.lineJoin = 'round';
      for (let k = 9; k >= 1; k--) {
        caminhoTerra(a); a.globalCompositeOperation = 'source-over'; a.strokeStyle = `rgba(36,70,72,${0.1 + 0.05 * (9 - k) / 8})`; a.lineWidth = k * 6.4; a.stroke();
        a.globalCompositeOperation = 'destination-out'; a.lineWidth = k * 6.4 - 1.6; a.strokeStyle = '#000'; a.stroke();
      }
      c.drawImage(A.cv, 0, 0, FW, FH); }
    // terra: aguada ocre com variação, depois nanquim na costa
    { const T = camada(0, 0, FW, FH), t = T.c;
      caminhoTerra(t); t.fillStyle = 'rgb(206,170,104)'; t.fill('evenodd');
      t.globalCompositeOperation = 'source-atop';
      const r = rng(41);
      for (let i = 0; i < 900; i++) { const x = r() * FW, y = r() * FH, rr = 20 + r() * 80, g = t.createRadialGradient(x, y, 0, x, y, rr);
        const cc = r() < 0.5 ? [150, 160, 90] : [190, 130, 70]; g.addColorStop(0, cor(cc, 0.16)); g.addColorStop(1, cor(cc, 0)); t.fillStyle = g; t.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
      // sombra por dentro da costa (dá volume)
      caminhoTerra(t); t.strokeStyle = 'rgba(120,80,36,.35)'; t.lineWidth = 9; t.stroke();
      caminhoTerra(t); t.strokeStyle = 'rgba(120,80,36,.25)'; t.lineWidth = 18; t.stroke();
      t.globalCompositeOperation = 'source-over';
      c.drawImage(T.cv, 0, 0, FW, FH); }
    caminhoTerra(c); c.strokeStyle = 'rgba(58,32,16,.92)'; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
    INFO.pontosCosta = TERRA.reduce((s, a) => s + a.length, 0);
    montanhas(c);
    // Equador e trópico de Câncer, tracejados
    c.setLineDash([10, 7]); c.lineWidth = 1.4;
    for (const [lat, nome] of [[0, 'Linha Equinocial'], [23.44, 'Trópico de Câncer']]) {
      const y = proj(0, lat)[1]; c.strokeStyle = 'rgba(150,40,26,.55)'; c.beginPath(); c.moveTo(MAPA.x0, y); c.lineTo(MAPA.x1, y); c.stroke();
      texto(c, nome, proj(lat ? -30 : -52, lat)[0], y - 8, 15, 'rgba(120,34,22,.85)', 0, 3);
    }
    c.setLineDash([]);
    nomes(c);
    baleia(c, ...proj(-14, -12), 1);
    for (const R of ROSAS) rosa(c, ...proj(R.lon, R.lat), R.r, R.flor);
    cartela(c);
    c.restore();
    moldura(c);
  }
  const ROSAS = [{ lon: -52, lat: 22, r: 104, flor: true }, { lon: -6, lat: 2.5, r: 58 }, { lon: -22, lat: -16, r: 0 }, { lon: -45, lat: 41, r: 0 }];

  function texto(c, s, x, y, tam, col, ang = 0, esp = 2, peso = 'italic 500', alinha = 'center') {
    c.save(); c.translate(x, y); c.rotate(ang); c.font = `${peso} ${tam}px News, serif`; c.textAlign = alinha; c.textBaseline = 'middle';
    c.letterSpacing = `${esp}px`; c.fillStyle = col; c.fillText(s, 0, 0); c.restore();
  }
  function nomes(c) {
    texto(c, 'MAR OCEANO', ...proj(-38, 34), 34, 'rgba(40,62,64,.75)', -0.05, 14);
    texto(c, 'TERRA DE VERA CRUZ', ...proj(-52, -7), 26, 'rgba(88,46,20,.8)', -0.12, 7);
    texto(c, 'ÁFRICA', ...proj(14, 14), 34, 'rgba(88,46,20,.7)', 0, 18);
    texto(c, 'ESPANHA', ...proj(-3.5, 39.5), 17, 'rgba(88,46,20,.75)', 0, 5);
    texto(c, 'PORTUGAL', ...proj(-7.9, 40.9), 12, 'rgba(88,46,20,.75)', -1.45, 2);
  }
  function montanhas(c) {   // pequenos montes desenhados à pena, só bem dentro da terra
    const M = offscreen(FW / 4, FH / 4), m = M.getContext('2d');
    m.setTransform(0.25, 0, 0, 0.25, 0, 0); caminhoTerra(m); m.fillStyle = '#fff'; m.fill('evenodd');
    const B = offscreen(FW / 4, FH / 4), b = B.getContext('2d'); b.filter = 'blur(7px)'; b.drawImage(M, 0, 0); b.filter = 'none';
    const d = b.getImageData(0, 0, B.width, B.height).data, r = rng(61);
    // serras conhecidas: Atlas, Serra do Mar/Espinhaço, Pirineus (posição aproximada)
    // serras (posição aproximada): Atlas, Pirineus, Sistema Central, Planalto brasileiro, Guiana, Camarões, Etiópia
    const serras = [[-5, 31.8, 6, 1.6, 26], [0.5, 42.7, 3.5, 0.6, 8], [-4.5, 40.3, 2.5, 0.6, 6], [-49, -10, 4, 4, 16], [-61, 5, 3, 1.5, 8], [11, 5.5, 2, 2, 7], [-12, 10.5, 2, 1.2, 6]];
    const longe = LUGARES.map(l => proj(l.lon, l.lat)), feitos = [];
    let n = 0;
    for (const [lo, la, slo, sla, qt] of serras) for (let i = 0; i < qt * 4 && feitos.length < 400; i++) {
      const [x, y] = proj(lo + (r() - 0.5) * 2 * slo, la + (r() - 0.5) * 2 * sla);
      const px = (x / 4) | 0, py = (y / 4) | 0; if (px < 0 || py < 0 || px >= B.width || py >= B.height) continue;
      if (d[(py * B.width + px) * 4] < 235) continue;
      if (longe.some(([lx, ly]) => Math.hypot(x - lx, y - ly) < 90) || feitos.some(([fx, fy]) => Math.hypot(x - fx, y - fy) < 15)) continue;
      if (feitos.filter(([fx, fy]) => Math.hypot(x - fx, y - fy) < 200).length >= qt) continue;
      feitos.push([x, y]);
      const s = 6 + r() * 7; c.lineWidth = 1.1; c.strokeStyle = 'rgba(70,40,18,.8)'; c.fillStyle = 'rgba(150,110,60,.5)';
      c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x - s * 0.3, y - s * 1.3, x, y - s * 1.2); c.quadraticCurveTo(x + s * 0.4, y - s * 1.1, x + s, y); c.stroke();
      c.beginPath(); c.moveTo(x, y - s * 1.2); c.quadraticCurveTo(x + s * 0.3, y - s * 0.5, x + s * 0.6, y - 1); c.lineTo(x + s, y); c.lineTo(x, y); c.closePath(); c.fill();
      n++;
    }
    INFO.montanhas = n;
  }
  function baleia(c, x, y, k) {   // enfeite de mapa antigo: uma baleia soltando água, desenhada à pena
    c.save(); c.translate(x, y); c.scale(k, k);
    c.fillStyle = 'rgba(70,96,100,.55)'; c.strokeStyle = 'rgba(40,40,40,.85)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-62, 4); c.bezierCurveTo(-50, -26, 10, -30, 40, -10); c.quadraticCurveTo(54, -2, 56, 8);
    c.quadraticCurveTo(30, 14, -10, 12); c.quadraticCurveTo(-40, 12, -62, 4); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-60, 3); c.quadraticCurveTo(-80, -6, -92, -22); c.quadraticCurveTo(-82, -4, -96, 6); c.quadraticCurveTo(-80, 6, -60, 6); c.fill(); c.stroke();   // cauda
    c.fillStyle = 'rgba(40,40,40,.85)'; c.beginPath(); c.arc(36, -6, 2, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(30, 4); c.quadraticCurveTo(42, 8, 54, 6); c.stroke();
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-30 + i * 9, -18 - Math.sin(i) * 2); c.quadraticCurveTo(-26 + i * 9, -10, -30 + i * 9, -2); c.strokeStyle = 'rgba(40,40,40,.35)'; c.stroke(); }
    c.strokeStyle = 'rgba(40,70,74,.8)'; c.lineWidth = 1.2;
    for (const a of [-0.6, -0.2, 0.2, 0.6]) { c.beginPath(); c.moveTo(20, -22); c.quadraticCurveTo(20 + a * 18, -48, 20 + a * 34, -38); c.stroke(); }
    c.strokeStyle = 'rgba(30,70,74,.6)';
    for (const [wx, wy] of [[-70, 14], [-30, 18], [10, 18], [50, 14]]) { c.beginPath(); c.moveTo(wx - 12, wy); c.quadraticCurveTo(wx - 6, wy - 5, wx, wy); c.quadraticCurveTo(wx + 6, wy - 5, wx + 12, wy); c.stroke(); }
    c.restore();
  }
  function rosa(c, x, y, R, flor) {
    if (R <= 0) { c.fillStyle = 'rgba(60,34,18,.7)'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); return; }
    c.save(); c.translate(x, y);
    c.strokeStyle = 'rgba(60,34,18,.85)'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(0, 0, R * 0.78, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, R * 0.72, 0, TAU); c.stroke();
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72); c.lineTo(Math.cos(a) * R * (i % 4 ? 0.75 : 0.78), Math.sin(a) * R * (i % 4 ? 0.75 : 0.78)); c.stroke(); }
    const ponta = (a, len, larg, c1, c2) => {   // ponta em losango, metade clara e metade escura (dá relevo)
      const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
      c.fillStyle = c1; c.beginPath(); c.moveTo(0, 0); c.lineTo(ca * len, sa * len); c.lineTo(ca * len * 0.28 + px * larg, sa * len * 0.28 + py * larg); c.closePath(); c.fill();
      c.fillStyle = c2; c.beginPath(); c.moveTo(0, 0); c.lineTo(ca * len, sa * len); c.lineTo(ca * len * 0.28 - px * larg, sa * len * 0.28 - py * larg); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(50,28,14,.9)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 0); c.lineTo(ca * len * 0.28 + px * larg, sa * len * 0.28 + py * larg); c.lineTo(ca * len, sa * len); c.lineTo(ca * len * 0.28 - px * larg, sa * len * 0.28 - py * larg); c.closePath(); c.stroke();
    };
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU - Math.PI / 2 + Math.PI / 16; if (i % 2 === 0) ponta(a, R * 0.62, R * 0.07, '#d9b56a', '#6e3a1e'); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2 + Math.PI / 8; ponta(a, R * 0.74, R * 0.1, '#e8d4a4', '#2f4f56'); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU - Math.PI / 2; ponta(a, R * (i === 0 ? 1.05 : 0.95), R * 0.14, '#f0e2bc', '#9a2a1e'); }
    c.fillStyle = '#9a2a1e'; c.beginPath(); c.arc(0, 0, R * 0.07, 0, TAU); c.fill(); c.strokeStyle = 'rgba(50,28,14,.9)'; c.stroke();
    if (flor) {   // flor-de-lis no norte
      c.translate(0, -R * 1.16); c.fillStyle = '#7a2418'; c.strokeStyle = 'rgba(50,20,10,.9)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(0, -R * 0.18); c.bezierCurveTo(R * 0.07, -R * 0.08, R * 0.06, R * 0.02, 0, R * 0.08); c.bezierCurveTo(-R * 0.06, R * 0.02, -R * 0.07, -R * 0.08, 0, -R * 0.18); c.fill(); c.stroke();
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * R * 0.02, R * 0.04); c.bezierCurveTo(s * R * 0.16, -R * 0.02, s * R * 0.16, -R * 0.12, s * R * 0.08, -R * 0.1); c.bezierCurveTo(s * R * 0.1, -R * 0.02, s * R * 0.06, R * 0.04, s * R * 0.02, R * 0.07); c.fill(); c.stroke(); }
      c.fillRect(-R * 0.08, R * 0.06, R * 0.16, R * 0.03);
    }
    c.restore();
  }
  function cartela(c) {   // título num pergaminho enrolado, no canto de cima à esquerda (sobre o continente)
    const x = 74, y = 62, w = 300, h = 150;
    c.save();
    c.shadowColor = 'rgba(60,30,10,.35)'; c.shadowBlur = 10; c.shadowOffsetX = 4; c.shadowOffsetY = 5;
    c.fillStyle = '#efe0b8'; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.shadowColor = 'transparent';
    for (const s of [0, 1]) { const ex = s ? x + w : x; c.fillStyle = '#d8c290'; c.beginPath(); c.ellipse(ex, y + h / 2, 14, h / 2 + 8, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(80,46,20,.8)'; c.lineWidth = 1.3; c.stroke(); c.beginPath(); c.ellipse(ex, y + h / 2, 6, h / 2, 0, 0, TAU); c.stroke(); }
    c.strokeStyle = 'rgba(80,46,20,.8)'; c.lineWidth = 1.2; c.strokeRect(x + 12, y + 10, w - 24, h - 20); c.strokeRect(x + 16, y + 14, w - 32, h - 28);
    texto(c, 'A viagem de Cabral', x + w / 2, y + 46, 30, '#5a2412', 0, 0.5, 'italic 500');
    texto(c, 'ANNO · M · D', x + w / 2, y + 82, 15, '#7a4a22', 0, 6, '600');
    c.restore();
  }
  function moldura(c) {
    const { x0, y0, x1, y1 } = MAPA;
    c.strokeStyle = 'rgba(50,28,14,.9)'; c.lineWidth = 2.2; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    c.lineWidth = 1; c.strokeRect(x0 - 14, y0 - 14, x1 - x0 + 28, y1 - y0 + 28);
    // escala alternada (preto e claro) a cada 5 graus de latitude e de longitude
    for (let lat = -20; lat <= 40; lat += 5) { const y = proj(0, lat)[1], y2 = proj(0, lat + 5)[1];
      for (const xa of [x0 - 14, x1]) { c.fillStyle = (lat / 5) % 2 ? 'rgba(50,28,14,.85)' : 'rgba(240,226,190,.6)'; c.fillRect(xa, Math.max(y0, y2), 14, Math.min(y1, y) - Math.max(y0, y2)); }
      if (y > y0 + 10 && y < y1 - 10) texto(c, `${Math.abs(lat)}`, x0 - 30, y, 12, 'rgba(60,34,18,.85)', 0, 0, '500'); }
    for (let lon = LON0; lon < LON1; lon += 5) { const x = proj(lon, 0)[0], x2 = proj(lon + 5, 0)[0];
      for (const ya of [y0 - 14, y1]) { c.fillStyle = ((lon - LON0) / 5) % 2 ? 'rgba(50,28,14,.85)' : 'rgba(240,226,190,.6)'; c.fillRect(x, ya, x2 - x, 14); } }
  }

  // ---------- 6. a rota e a nau ----------
  function nau(c, x, y, ang, t, k) {
    const dir = Math.cos(ang) >= 0 ? 1 : -1, bob = Math.sin(t * 2.1) * 0.05;
    c.save(); c.translate(x, y); c.rotate(bob); c.scale(dir * k, k);
    // sombra na água
    c.fillStyle = 'rgba(30,50,50,.25)'; c.beginPath(); c.ellipse(2, 4, 30, 5, 0, 0, TAU); c.fill();
    // casco
    c.fillStyle = '#5b321a'; c.strokeStyle = '#2a140a'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-30, -10); c.lineTo(-26, 2); c.quadraticCurveTo(0, 8, 26, 1); c.lineTo(32, -12); c.lineTo(20, -8); c.lineTo(-14, -8); c.lineTo(-22, -14); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#c99a54'; c.lineWidth = 1; c.beginPath(); c.moveTo(-27, -4); c.quadraticCurveTo(0, 1, 28, -5); c.stroke();
    // mastros
    c.strokeStyle = '#3a1e0e'; c.lineWidth = 1.6;
    for (const [mx, mh] of [[-12, 34], [4, 44], [18, 30]]) { c.beginPath(); c.moveTo(mx, -8); c.lineTo(mx, -8 - mh); c.stroke(); }
    // velas: brancas, com a cruz da Ordem de Cristo nas maiores
    const vela = (mx, top, w, h, cruz) => {
      const inf = Math.sin(t * 1.3 + mx) * 1.2;
      c.fillStyle = '#f4ecd8'; c.strokeStyle = 'rgba(60,40,24,.9)'; c.lineWidth = 0.9;
      c.beginPath(); c.moveTo(mx - w / 2, top); c.lineTo(mx + w / 2, top); c.quadraticCurveTo(mx + w / 2 + 4 + inf, top + h / 2, mx + w / 2, top + h); c.lineTo(mx - w / 2, top + h); c.quadraticCurveTo(mx - w / 2 + 4 + inf, top + h / 2, mx - w / 2, top); c.fill(); c.stroke();
      if (cruz) { c.fillStyle = '#b3261c'; const cx = mx + 2, cy = top + h / 2, s = Math.min(w, h) * 0.32;
        c.fillRect(cx - s * 0.18, cy - s, s * 0.36, s * 2); c.fillRect(cx - s, cy - s * 0.18, s * 2, s * 0.36); }
    };
    vela(4, -48, 24, 20, true); vela(4, -26, 28, 16, false); vela(-12, -40, 18, 16, true); vela(-12, -22, 20, 12, false);
    c.fillStyle = '#efe4c8'; c.beginPath(); c.moveTo(18, -36); c.lineTo(18, -12); c.lineTo(30, -14); c.closePath(); c.fill(); c.stroke();   // vela latina
    c.fillStyle = '#b3261c'; c.beginPath(); c.moveTo(4, -52); c.lineTo(14, -55); c.lineTo(4, -58); c.fill();                               // flâmula
    c.restore();
  }
  function desenhaRota(c, f, t) {
    if (f <= 0) return;
    const fim = pontoRota(f);
    // tinta vermelha tracejada, com pontinhos de tinta mais escura
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(ROTA.pts[0][0], ROTA.pts[0][1]);
    for (let i = 1; i < fim.i; i++) c.lineTo(ROTA.pts[i][0], ROTA.pts[i][1]);
    c.lineTo(fim.x, fim.y);
    c.strokeStyle = 'rgba(255,220,180,.35)'; c.lineWidth = 7; c.stroke();
    c.setLineDash([12, 8]); c.lineDashOffset = -t * 6; c.strokeStyle = 'rgba(160,26,18,.95)'; c.lineWidth = 3.2; c.stroke(); c.setLineDash([]);
    c.restore();
    // esteira: pequenos traços de onda atrás da nau
    for (let k = 1; k <= 7; k++) { const p = pontoRota(f - k * 0.004); const a = 0.5 * (1 - k / 8);
      c.strokeStyle = `rgba(250,250,240,${a})`; c.lineWidth = 1.2; const nx = -Math.sin(p.ang), ny = Math.cos(p.ang), sp = 4 + k * 2.2;
      c.beginPath(); c.moveTo(p.x + nx * sp, p.y + ny * sp); c.lineTo(p.x + nx * sp - Math.cos(p.ang) * 5, p.y + ny * sp - Math.sin(p.ang) * 5); c.stroke();
      c.beginPath(); c.moveTo(p.x - nx * sp, p.y - ny * sp); c.lineTo(p.x - nx * sp - Math.cos(p.ang) * 5, p.y - ny * sp - Math.sin(p.ang) * 5); c.stroke(); }
  }
  function lugares(c, f, t) {
    LUGARES.forEach((l, i) => {
      const [x, y] = proj(l.lon, l.lat), chegou = smooth(fracLugar[i] - 0.01, fracLugar[i] + 0.02, f);
      c.fillStyle = 'rgba(60,30,14,.9)'; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill();
      if (chegou > 0) { const p = 0.5 + 0.5 * Math.sin(t * 3 + i); c.strokeStyle = `rgba(160,26,18,${0.8 * chegou})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 9 + p * 3, 0, TAU); c.stroke(); }
      const al = l.dx > 0 ? 'left' : 'right';
      texto(c, l.nome, x + l.dx, y + l.dy - 9, 22, `rgba(70,32,14,${0.55 + 0.45 * chegou})`, 0, 0.5, 'italic 500', al);
      if (chegou > 0) texto(c, l.data, x + l.dx, y + l.dy + 13, 15, `rgba(150,28,18,${chegou})`, 0, 1, '600', al);
    });
  }
  function ondas(c, t) {   // traços de onda à pena que aparecem e somem pelo mar
    const r = rng(77);
    c.strokeStyle = 'rgba(30,70,74,.55)'; c.lineWidth = 1.1;
    for (let i = 0; i < 90; i++) {
      const lo = -60 + r() * 50, la = -18 + r() * 52, ph = r() * TAU, sp = 0.6 + r() * 0.8;
      const [x, y] = proj(lo, la), a = Math.max(0, Math.sin(t * sp + ph)); if (a < 0.05 || !SEA(x, y)) continue;
      c.globalAlpha = a; c.beginPath(); c.moveTo(x - 9, y); c.quadraticCurveTo(x - 4.5, y - 4, x, y); c.quadraticCurveTo(x + 4.5, y - 4, x + 9, y); c.stroke();
    }
    c.globalAlpha = 1;
  }
  let MAR = null;
  const SEA = (x, y) => { const px = (x / 4) | 0, py = (y / 4) | 0; return px >= 0 && py >= 0 && px < MAR.width && py < MAR.height && MAR.d[(py * MAR.width + px) * 4] < 20; };

  // ---------- 7. objetos na mesa ----------
  const VELA = { x: 1755, y: 880 };
  function desenhaObjetos(L) {
    const c = L.c;
    // sombras (a luz vem da vela, embaixo à direita: as sombras caem para cima e para a esquerda)
    c.save(); c.filter = 'blur(10px)'; c.fillStyle = 'rgba(20,10,4,.55)';
    c.beginPath(); c.ellipse(168, 830, 92, 60, 0, 0, TAU); c.fill();                                 // tinteiro
    c.beginPath(); c.moveTo(170, 800); c.lineTo(60, 480); c.lineTo(100, 470); c.lineTo(195, 790); c.fill(); // pena
    c.lineWidth = 9; c.strokeStyle = 'rgba(20,10,4,.45)'; c.beginPath(); c.moveTo(1690, 150); c.lineTo(1560, 400); c.moveTo(1690, 150); c.lineTo(1820, 420); c.stroke();
    c.restore();
    // pena
    c.save(); c.translate(190, 790); c.rotate(-1.92);
    c.strokeStyle = '#e9dfc8'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(330, 0); c.stroke();
    const r = rng(83);
    for (let i = 0; i < 150; i++) { const u = 60 + i * 1.8, wv = Math.sin((u - 60) / 270 * Math.PI) * 46 + 4, s = i % 2 ? 1 : -1, cur = 0.2 + r() * 0.15;
      c.strokeStyle = `rgba(${236 - r() * 30},${226 - r() * 34},${206 - r() * 40},.85)`; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(u, 0); c.quadraticCurveTo(u + wv * 0.3, s * wv * 0.5, u + wv * cur * 2, s * wv); c.stroke(); }
    c.fillStyle = '#1a1410'; c.beginPath(); c.moveTo(-4, -2); c.lineTo(-24, 0); c.lineTo(-4, 2); c.fill();
    c.restore();
    // tinteiro de vidro escuro
    c.save(); c.translate(160, 820);
    let g = c.createRadialGradient(-20, -18, 4, 0, 0, 70); g.addColorStop(0, '#3a4a5a'); g.addColorStop(0.5, '#141a22'); g.addColorStop(1, '#06080a');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 66, 56, 0, 0, TAU); c.fill();
    c.fillStyle = '#7a5a2a'; c.beginPath(); c.ellipse(0, -6, 30, 24, 0, 0, TAU); c.fill();
    c.fillStyle = '#0a0706'; c.beginPath(); c.ellipse(0, -6, 22, 17, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,200,130,.65)'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 64, 54, 0, -0.5, 1.2); c.stroke();   // brilho da vela
    c.restore();
    // compasso de pontas (latão), aberto sobre a folha
    c.save();
    const lat = (ax, ay, bx, by, w) => { const gl = c.createLinearGradient(ax, ay, bx, by); gl.addColorStop(0, '#f3d48a'); gl.addColorStop(0.5, '#b8872e'); gl.addColorStop(1, '#6e4a14');
      c.strokeStyle = gl; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); };
    const HX = 1680, HY = 136, A1 = [1556, 384], A2 = [1812, 404];
    lat(HX, HY, ...A1, 8); lat(HX, HY, ...A2, 8);
    c.strokeStyle = '#2a2a2a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(...A1); c.lineTo(A1[0] - 5, A1[1] + 15); c.moveTo(...A2); c.lineTo(A2[0] + 4, A2[1] + 15); c.stroke();
    g = c.createRadialGradient(HX - 4, HY - 4, 2, HX, HY, 16); g.addColorStop(0, '#fff0c0'); g.addColorStop(1, '#8a5e1c'); c.fillStyle = g; c.beginPath(); c.arc(HX, HY, 15, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,220,150,.8)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(HX + 4, HY + 8); c.lineTo(A2[0] + 2, A2[1] - 4); c.stroke();
    c.restore();
    // vela: prato de latão, cera e pingos
    c.save(); c.translate(VELA.x, VELA.y);
    g = c.createRadialGradient(-20, 60, 10, 0, 70, 120); g.addColorStop(0, '#f6d58a'); g.addColorStop(0.6, '#9a6a22'); g.addColorStop(1, '#3a2608');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 72, 110, 40, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(40,24,6,.8)'; c.lineWidth = 2; c.stroke();
    g = c.createLinearGradient(-34, 0, 34, 0); g.addColorStop(0, '#c9b48c'); g.addColorStop(0.35, '#fff6e0'); g.addColorStop(1, '#a8916a');
    c.fillStyle = g; c.beginPath(); c.moveTo(-34, 70); c.lineTo(-34, -60); c.quadraticCurveTo(0, -76, 34, -60); c.lineTo(34, 70); c.closePath(); c.fill();
    c.fillStyle = '#f8eccf'; for (const [px, ph] of [[-22, 46], [8, 30], [26, 58]]) { c.beginPath(); c.roundRect(px - 5, -64, 10, ph, 5); c.fill(); }
    c.fillStyle = '#eadbb8'; c.beginPath(); c.ellipse(0, -62, 34, 10, 0, 0, TAU); c.fill();
    c.strokeStyle = '#1a120a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -62); c.quadraticCurveTo(2, -72, 0, -80); c.stroke();
    c.restore();
  }
  function chama(c, t) {
    const fl = fbm(t * 3.1, 2.7, 3), sw = (vn(t * 2.3, 9) - 0.5) * 6;
    c.save(); c.translate(VELA.x, VELA.y - 82); c.globalCompositeOperation = 'lighter';
    let g = c.createRadialGradient(0, -20, 0, 0, -20, 170 + fl * 30); g.addColorStop(0, 'rgba(255,190,90,.55)'); g.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = g; c.fillRect(-220, -240, 440, 440);
    const h = 52 + fl * 12;
    g = c.createRadialGradient(0, -h * 0.3, 2, 0, -h * 0.35, h * 0.7); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.45, 'rgba(255,200,90,.95)'); g.addColorStop(1, 'rgba(255,110,30,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 6); c.bezierCurveTo(-15, -4, -12, -h * 0.55, sw, -h); c.bezierCurveTo(12, -h * 0.55, 15, -4, 0, 6); c.fill();
    c.fillStyle = 'rgba(120,160,255,.5)'; c.beginPath(); c.ellipse(0, 0, 5, 8, 0, 0, TAU); c.fill();
    c.restore();
    // fumaça fina subindo
    c.save(); c.strokeStyle = 'rgba(220,210,200,.10)'; c.lineWidth = 3;
    c.beginPath(); for (let k = 0; k <= 30; k++) { const y = VELA.y - 140 - k * 9, x = VELA.x + sw + Math.sin(k * 0.35 - t * 1.4) * k * 0.9; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.restore();
  }
  const POEIRA = (() => { const r = rng(97), a = []; for (let i = 0; i < 90; i++) a.push({ x: 1100 + r() * 820, y: 300 + r() * 780, s: 0.8 + r() * 1.8, v: 3 + r() * 8, ph: r() * TAU }); return a; })();
  function poeira(c, t) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const p of POEIRA) {
      const y = p.y - ((t * p.v) % 300), x = p.x + Math.sin(t * 0.4 + p.ph) * 14, d = Math.hypot(x - VELA.x, y - VELA.y), a = 0.5 * smooth(520, 120, d) * (0.6 + 0.4 * Math.sin(t * 2 + p.ph));
      if (a < 0.02) continue; c.fillStyle = `rgba(255,220,170,${a})`; c.beginPath(); c.arc(x, y, p.s, 0, TAU); c.fill();
    }
    c.restore();
  }

  // ---------- montagem ----------
  const CACHES = new Map();
  function estatico() {
    const chave = JSON.stringify([Q, X.textura]);
    if (CACHES.has(chave)) return CACHES.get(chave);
    for (const k in INFO) INFO[k] = 0;
    const S = {};
    S.mesa = camada(-40, -40, W + 80, H + 80); desenhaMesa(S.mesa);
    S.folha = camada(0, 0, FW, FH); desenhaFolha(S.folha);
    { const M = offscreen(FW / 4, FH / 4), m = M.getContext('2d'); m.setTransform(0.25, 0, 0, 0.25, 0, 0); caminhoTerra(m); m.fillStyle = '#fff'; m.fill('evenodd');
      MAR = { width: M.width, height: M.height, d: m.getImageData(0, 0, M.width, M.height).data }; }
    S.obj = camada(0, 0, W, H); desenhaObjetos(S.obj);
    S.mar = MAR;
    if (CACHES.size > 2) CACHES.delete(CACHES.keys().next().value);
    CACHES.set(chave, S); return S;
  }
  let bl1, bl2, bl3, graos;
  function bloom(c, canvas, forca) {
    if (!bl1) { bl1 = offscreen(480, 270); bl2 = offscreen(240, 135); bl3 = offscreen(480, 270); }
    const b1 = bl1.getContext('2d'), b2 = bl2.getContext('2d'), b3 = bl3.getContext('2d');
    b1.filter = 'brightness(0.62) contrast(4.6)'; b1.clearRect(0, 0, 480, 270); b1.drawImage(canvas, 0, 0, 480, 270); b1.filter = 'none';
    b2.filter = 'blur(6px)'; b2.clearRect(0, 0, 240, 135); b2.drawImage(bl1, 0, 0, 240, 135); b2.filter = 'none';
    b3.filter = 'blur(2.5px)'; b3.clearRect(0, 0, 480, 270); b3.drawImage(bl1, 0, 0); b3.filter = 'none';
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen';
    c.globalAlpha = 0.45 * forca; c.drawImage(bl3, 0, 0, canvas.width, canvas.height);
    c.globalAlpha = 0.6 * forca; c.drawImage(bl2, 0, 0, canvas.width, canvas.height);
    c.restore();
  }
  function fazGrao() {
    graos = [0, 1, 2, 3].map(k => { const g = offscreen(256, 256), x = g.getContext('2d'), im = x.createImageData(256, 256), r = rng(900 + k);
      for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      x.putImageData(im, 0, 0); return g; });
  }
  // a viagem em loop de 30 s: 2 s parado em Lisboa, 24 s navegando, 4 s em Porto Seguro
  const progDe = (t) => { const s = ((t % 30) + 30) % 30; return smooth(0, 1, (s - 2) / 24) * 0.15 + clamp((s - 2) / 24, 0, 1) * 0.85; };

  function draw(canvas, o) {
    const t = o.t || 0;
    X = { textura: o.textura !== false, luz: o.luz !== false };
    Q = o.q ?? (canvas.width > 2000 ? 2 : 1);
    const S = estatico(); MAR = S.mar; if (!graos) fazGrao();
    const c = canvas.getContext('2d'), esc = canvas.width / W, z = o.zoom ?? 1;
    const zx = o.zx ?? W / 2, zy = o.zy ?? H / 2;
    const base = () => c.setTransform(esc * z, 0, 0, esc * z, zx * esc * (1 - z), zy * esc * (1 - z));
    const naFolha = () => { base(); c.translate(CX, CY); c.rotate(FOLHA.rot); c.translate(-FW / 2, -FH / 2); };
    const f = o.prog ?? progDe(t);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#1a0e06'; c.fillRect(0, 0, canvas.width, canvas.height);
    base(); c.drawImage(S.mesa.cv, S.mesa.x0, S.mesa.y0, S.mesa.w, S.mesa.h);
    // sombra da folha na mesa
    naFolha(); c.save(); c.shadowColor = 'rgba(10,5,0,.6)'; c.shadowBlur = 30 * esc * z; c.shadowOffsetX = -14 * esc * z; c.shadowOffsetY = -10 * esc * z;
    c.drawImage(S.folha.cv, 0, 0, FW, FH); c.restore();
    // dinâmico sobre a folha
    c.save(); c.beginPath(); c.rect(MAPA.x0, MAPA.y0, MAPA.x1 - MAPA.x0, MAPA.y1 - MAPA.y0); c.clip();
    ondas(c, t); desenhaRota(c, f, t); lugares(c, f, t);
    const p = pontoRota(f); nau(c, p.x, p.y - 4, p.ang, t, o.nau ?? 0.95);
    c.restore();
    // data da viagem, embaixo da cartela
    { const d = diaDeFrac(f), s = f <= 0 ? '9 de março de 1500' : `${MESES(d)} de 1500`;
      texto(c, s, 74 + 150, 62 + 116, 19, 'rgba(130,30,18,.95)', 0, 0.5, 'italic 500'); }
    // objetos e vela
    base(); c.drawImage(S.obj.cv, 0, 0, W, H);
    if (X.luz) {
      // luz da vela: escurece o que está longe e aquece o que está perto; tremula
      const fl = 0.92 + 0.08 * fbm(t * 2.4, 5.5, 3);
      base(); let g = c.createRadialGradient(VELA.x, VELA.y - 80, 60, VELA.x - 200, VELA.y - 200, 1900);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, `rgba(20,8,0,${0.12 / fl})`); g.addColorStop(1, `rgba(12,4,0,${0.55 / fl})`);
      c.fillStyle = g; c.fillRect(-200, -200, W + 400, H + 400);
      c.save(); c.globalCompositeOperation = 'soft-light'; g = c.createRadialGradient(VELA.x, VELA.y - 80, 0, VELA.x, VELA.y - 80, 900);
      g.addColorStop(0, `rgba(255,170,80,${0.32 * fl})`); g.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = g; c.fillRect(-200, -200, W + 400, H + 400); c.restore();
      chama(c, t); poeira(c, t);
    }
    if (o.bloom !== false && X.luz) bloom(c, canvas, o.bloomForca ?? 1);
    c.setTransform(esc, 0, 0, esc, 0, 0);
    const v = c.createRadialGradient(W * 0.62, H * 0.6, H * 0.4, W / 2, H / 2, H * 1.1);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,3,0,0.55)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    if (X.textura) { c.globalAlpha = 0.06; c.globalCompositeOperation = 'overlay'; c.fillStyle = c.createPattern(graos[Math.floor(t * 24) % 4], 'repeat'); c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
  const info = () => ({ ...INFO, lugares: LUGARES.length, rota: Math.round(ROTA.L) });
  return { draw, info, proj, folhaMundo, pontoRota, LUGARES, fracLugar, W, H, FOLHA, VELA };
})();
if (typeof module !== 'undefined') module.exports = Mapa;
