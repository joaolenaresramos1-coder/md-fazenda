// anime.js: uma cena de anime feita só com código (canvas, sem imagens).
// Fim de tarde numa passagem de trem à beira-mar: nuvens enormes acesas pelo sol baixo, postes com fios,
// o sinal da passagem piscando, e a Aoi, de cabelo curto, olhando o sol com o vento no cabelo.
// Técnicas de anime usadas aqui:
//   - sombra "cel": duas ou três cores com borda dura, sem degradê, no corpo, no cabelo e nas nuvens;
//   - contorno com espessura variável;
//   - olho grande com íris em degradê e dois brilhos;
//   - a personagem anima "em três": 8 desenhos por segundo, enquanto câmera, mar e nuvens andam lisos.
// Camadas (de trás pra frente): 1 céu e sol  2 nuvens  3 mar e ilha  4 aterro, trilho, postes e fios
//   5 passagem (sinal, cancela) e capim do meio  6 a Aoi  7 capim da frente, desfocado. Por cima: raios, brilho, reflexo da lente, grão.
const Anime = (() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const PERM = new Uint8Array(512), VAL = new Float32Array(256);
  { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
    for (let i = 0; i < 256; i++) VAL[i] = r(); }
  function vn(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), X = xi & 255, Y = yi & 255;
    const a = VAL[PERM[PERM[X] + Y]], b = VAL[PERM[PERM[X + 1] + Y]], c = VAL[PERM[PERM[X] + Y + 1]], d = VAL[PERM[PERM[X + 1] + Y + 1]];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct = 4) { let s = 0, a = 0.5, n = 0;
    for (let i = 0; i < oct; i++) { s += a * vn(x, y); n += a; const nx = x * 1.6 - y * 1.2 + 17.3; y = x * 1.2 + y * 1.6 + 9.1; x = nx; a *= 0.5; }
    return s / n; }
  const off = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const CAMADAS = {};
  function camada(W, H, k) { const key = `${W}x${H}:${k}`; if (!CAMADAS[key]) CAMADAS[key] = off(W, H); const cv = CAMADAS[key], c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; return [cv, c]; }

  // ---------- paleta: azul-cobalto do céu e do mar + dourado do sol; acento vermelho (fita, luzes do sinal) ----------
  const COR = {
    ceuAlto: [26, 52, 124], ceuMeio: [74, 112, 186], ceuRosa: [226, 166, 176], horizonte: [255, 204, 138], sol: [255, 244, 214],
    nuvemSombra: [104, 102, 170], nuvemRosa: [232, 150, 162], nuvemLuz: [255, 226, 176], nuvemBorda: [255, 247, 226],
    mar: [34, 78, 138], marFundo: [22, 46, 96], brilho: [255, 236, 190], ilha: [70, 78, 130],
    terra: [52, 50, 84], capim: [62, 104, 104], capimSombra: [34, 58, 76], capimLuz: [236, 196, 120], linha: [34, 26, 44],
    pele: [255, 228, 212], peleSombra: [226, 160, 162], peleLuz: [255, 212, 150], cabelo: [42, 46, 86], cabeloSombra: [24, 24, 54],
    cabeloBrilho: [112, 124, 184], blusa: [246, 244, 240], blusaSombra: [176, 172, 214], saia: [44, 54, 104], saiaSombra: [28, 32, 70],
    vermelho: [222, 46, 52], vermelhoEscuro: [150, 24, 40], aro: [255, 196, 120],
  };
  const SOL = { x: 958, y: 372, r: 40 }, HOR = 412;

  // ---------- 1. céu e sol ----------
  function ceu(c, t) {
    const g = c.createLinearGradient(0, -60, 0, HOR);
    g.addColorStop(0, rgb(COR.ceuAlto)); g.addColorStop(0.42, rgb(COR.ceuMeio)); g.addColorStop(0.78, rgb(COR.ceuRosa)); g.addColorStop(1, rgb(COR.horizonte));
    c.fillStyle = g; c.fillRect(-400, -400, 2100, HOR + 400);
    const s = c.createRadialGradient(SOL.x, SOL.y, 0, SOL.x, SOL.y, 520);
    s.addColorStop(0, 'rgba(255,236,190,0.95)'); s.addColorStop(0.12, 'rgba(255,210,150,0.55)'); s.addColorStop(0.45, 'rgba(255,170,130,0.16)'); s.addColorStop(1, 'rgba(255,160,140,0)');
    c.fillStyle = s; c.fillRect(-400, -400, 2100, HOR + 400);
    // estrelas finas no alto (o céu ainda tem um pouco da noite que vem)
    for (let i = 0; i < 40; i++) { const x = hash(i, 1) * 1400 - 60, y = hash(i, 2) * 120 - 20, p = 0.5 + 0.5 * Math.sin(t * (1 + hash(i, 3)) + i);
      c.fillStyle = `rgba(255,255,255,${0.25 * p * (1 - y / 120)})`; c.fillRect(x, y, 1.6, 1.6); }
    // sol: disco com borda dura, como no desenho
    c.fillStyle = rgb(COR.sol); c.beginPath(); c.arc(SOL.x, SOL.y, SOL.r, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(SOL.x, SOL.y, SOL.r * 0.72, 0, TAU); c.fill();
  }

  // ---------- 2. nuvens em três tons (sombra, rosa, luz) com borda dura ----------
  // uma nuvem é um monte de círculos. Primeiro tudo na cor da sombra; depois cada círculo de novo, um pouco menor e
  // empurrado na direção do sol, em rosa e depois em luz, só onde já tem nuvem (source-atop). O lado longe do sol fica na sombra.
  function monte(seed, x, base, larg, alt, n) {
    const cs = [];
    for (let i = 0; i < n; i++) { const u = hash(seed, i), v = hash(seed, i + 50), sobe = Math.pow(v, 0.8);
      const px = x + (u - 0.5) * larg * (1 - sobe * 0.55), py = base - sobe * alt, r = (0.16 + 0.12 * hash(seed, i + 90)) * larg * (1 - sobe * 0.45);
      cs.push([px, py + r * 0.4, r]); }
    for (let i = 0, n0 = cs.length; i < n0; i++) { const [px, py, r] = cs[i];            // calombinhos na borda de cima de cada bola
      for (let k = 0; k < 2; k++) { const a = Math.PI * (1.1 + 0.8 * hash(seed + i, k + 400)); cs.push([px + Math.cos(a) * r * 0.86, py + Math.sin(a) * r * 0.86, r * (0.3 + 0.15 * hash(seed + i, k + 500))]); } }
    for (let i = 0; i < 9; i++) cs.push([x + (i / 8 - 0.5) * larg * 0.95, base + 6, larg * 0.11 + hash(seed, i + 200) * 14]);      // base achatada
    return cs.sort((a, b) => b[1] - a[1]);
  }
  const NUVENS = [
    { cs: monte(3, 270, 300, 420, 250, 46), v: 0.12 },         // a torre grande atrás da Aoi (v: px por segundo, bem devagar)
    { cs: monte(7, 640, 250, 220, 90, 22), v: 0.2 },
    { cs: monte(9, 1190, 300, 330, 150, 34), v: 0.15 },
    { cs: monte(13, 690, 352, 200, 34, 16), v: 0.1 },
  ];
  function nuvens(l, lc, t, dx) {
    for (const n of NUVENS) {
      const ox = dx + t * n.v;
      let mx = 0, my = 0; for (const [x, y] of n.cs) { mx += x; my += y; } mx = mx / n.cs.length + ox; my /= n.cs.length;
      const al = Math.hypot(SOL.x - mx, SOL.y - my) || 1, lx = (SOL.x - mx) / al, ly = (SOL.y - my) / al - 0.25;   // luz: do sol, um pouco de baixo
      const bolas = (q, d, k, sx = 0, sy = 0) => { for (const [x, y, r] of n.cs) { q.beginPath(); q.arc(x + ox + lx * r * d + sx, y + ly * r * d + sy, r * k, 0, TAU); q.fill(); } };
      const [mc, m] = camada(lc.width, lc.height, 'nuvem'); m.setTransform(l.getTransform());
      if (NUV === 0) { m.strokeStyle = 'rgba(255,255,255,0.9)'; m.lineWidth = 1.5; for (const [x, y, r] of n.cs) { m.beginPath(); m.arc(x + ox, y, r, 0, TAU); m.stroke(); }
        l.save(); l.setTransform(1, 0, 0, 1, 0, 0); l.drawImage(mc, 0, 0); l.restore(); continue; }       // etapa 0: só os círculos
      m.fillStyle = rgb(COR.nuvemSombra); bolas(m, 0, 1);
      m.globalCompositeOperation = 'source-atop';
      if (NUV >= 2) { m.fillStyle = rgb(COR.nuvemRosa); bolas(m, 0.34, 0.78); }
      if (NUV >= 3) { m.fillStyle = rgb(COR.nuvemLuz); bolas(m, 0.62, 0.5); }
      // a base se dissolve no ar quente perto do horizonte
      const b = m.createLinearGradient(0, 250, 0, 380); b.addColorStop(0, 'rgba(255,200,170,0)'); b.addColorStop(1, 'rgba(255,196,160,0.6)');
      if (NUV >= 3) { m.fillStyle = b; m.fillRect(-400, 200, 2100, 220); }
      // luz de borda: a forma inteira, menos ela mesma empurrada pro lado contrário do sol = só a beirada virada pro sol
      if (NUV >= 4) {
      const [rc, r] = camada(lc.width, lc.height, 'borda'); r.setTransform(l.getTransform());
      r.fillStyle = rgb(COR.nuvemBorda, 0.85); bolas(r, 0, 1); r.globalCompositeOperation = 'destination-out'; bolas(r, 0, 1, -lx * 2.6, -ly * 2.6);
      m.globalCompositeOperation = 'source-over'; m.setTransform(1, 0, 0, 1, 0, 0); m.drawImage(rc, 0, 0); }
      m.globalCompositeOperation = 'source-over';
      l.save(); l.setTransform(1, 0, 0, 1, 0, 0); l.drawImage(mc, 0, 0); l.restore();
    }
    // fiapos baixos, compridos, perto do horizonte
    for (let i = 0; i < 7; i++) { const y = 318 + i * 11 + hash(i, 4) * 6, x = ((hash(i, 5) * 1500 + t * (4 + i)) % 1700) - 300, w = 160 + hash(i, 6) * 260;
      l.fillStyle = rgb(mixc(COR.nuvemRosa, COR.nuvemLuz, hash(i, 7)), 0.75); l.beginPath(); l.ellipse(x, y, w, 2.5 + hash(i, 8) * 2.5, 0, 0, TAU); l.fill(); }
  }

  // ---------- 3. mar e ilha ----------
  function mar(c, t, dx) {
    const g = c.createLinearGradient(0, HOR, 0, 560); g.addColorStop(0, rgb(mixc(COR.mar, COR.horizonte, 0.35))); g.addColorStop(0.25, rgb(COR.mar)); g.addColorStop(1, rgb(COR.marFundo));
    c.fillStyle = g; c.fillRect(-400, HOR, 2100, 200);
    // ilha ao longe, com um farolzinho
    c.fillStyle = rgb(COR.ilha); c.beginPath(); c.moveTo(-60 + dx, HOR + 1);
    for (let x = -60; x <= 330; x += 6) c.lineTo(x + dx, HOR - Math.max(0, Math.sin((x + 60) / 390 * Math.PI)) * (26 + 8 * vn(x * 0.03, 1)) - 1);
    c.lineTo(330 + dx, HOR + 1); c.fill();
    c.fillStyle = rgb([236, 232, 240]); c.fillRect(208 + dx, HOR - 44, 4, 14); c.fillStyle = `rgba(255,236,190,${0.5 + 0.5 * Math.sin(t * 2.5)})`; c.fillRect(207 + dx, HOR - 47, 6, 3);
    // linhas de onda e o caminho de brilho do sol
    for (let i = 0; i < 60; i++) { const y = HOR + 4 + Math.pow(i / 60, 1.6) * 140, w = 30 + hash(i, 11) * 90 * (1 + i / 30), x = ((hash(i, 12) * 1600 + Math.sin(t * 0.3 + i) * 20) % 1500) - 100;
      c.strokeStyle = `rgba(160,190,230,${0.12 + 0.1 * hash(i, 13)})`; c.lineWidth = 1 + i / 40; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke(); }
    const q = Math.floor(t * 6);
    for (let i = 0; i < 140; i++) { const k = i / 140, y = HOR + 3 + Math.pow(k, 1.4) * 150, larg = 30 + k * 200;
      const x = SOL.x + dx * 0.4 + (hash(i, 21) - 0.5) * larg * (1 + 0.3 * Math.sin(t + i)), on = hash(i, q % 97 + 30) > 0.35;
      if (!on) continue; const w = (6 + hash(i, 22) * 26) * (1 - k * 0.3);
      c.fillStyle = rgb(COR.brilho, (0.95 - k * 0.5) * (0.6 + 0.4 * hash(i, q % 53))); c.fillRect(x - w / 2, y, w, 1.6 + k * 2); }
    c.fillStyle = 'rgba(255,240,210,0.9)'; c.fillRect(-400, HOR - 0.5, 2100, 1.4);
  }

  // ---------- 4. aterro, trilho, postes e fios ----------
  const TRILHO = 498;                                     // y do topo do trilho
  const POSTES = [-40, 520, 1100];
  function aterro(c, t, dx) {
    // o morrinho onde passa o trem (de lado, comprido), com capim curto
    c.fillStyle = rgb(COR.capimSombra); c.beginPath(); c.moveTo(-400, TRILHO + 8);
    for (let x = -400; x <= 1700; x += 10) c.lineTo(x + dx, TRILHO + 6 - 3 * vn(x * 0.02, 3)); c.lineTo(1700, 720); c.lineTo(-400, 720); c.fill();
    const g = c.createLinearGradient(0, TRILHO, 0, 720); g.addColorStop(0, 'rgba(255,200,140,0.35)'); g.addColorStop(0.25, 'rgba(60,100,100,0)'); g.addColorStop(1, 'rgba(16,14,40,0.5)');
    c.fillStyle = g; c.fillRect(-400, TRILHO, 2100, 240);
    // capim baixo do campo: milhares de risquinhos, mais escuros e maiores perto da câmera
    for (let i = 0; i < 1400; i++) { const k = hash(i, 41), y = TRILHO + 10 + k * k * 230, x = hash(i, 42) * 1900 - 300 + dx * (0.5 + k), h = 3 + k * 16;
      const sway = Math.sin(t * 1.6 + x * 0.02) * h * 0.25, luz = hash(i, 43) > 0.6;
      c.strokeStyle = luz ? rgb(mixc(COR.capim, COR.capimLuz, 0.5 - k * 0.4), 0.8) : rgb(mixc(COR.capim, COR.capimSombra, 0.3 + k * 0.5), 0.8);
      c.lineWidth = 1 + k * 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 2 - sway, y - h); c.stroke(); }
    // brita e trilhos
    c.fillStyle = rgb([84, 78, 104]); c.fillRect(-400, TRILHO - 2, 2100, 12);
    c.fillStyle = rgb([58, 50, 74]); for (let x = -400; x < 1700; x += 16) c.fillRect(x + (dx % 16), TRILHO + 3, 9, 5);
    c.fillStyle = rgb([200, 170, 150]); c.fillRect(-400, TRILHO - 4, 2100, 2.4);
    c.fillStyle = rgb([255, 214, 160]); c.fillRect(-400, TRILHO - 4.5, 2100, 1);
  }
  function postes(c, t, dx) {
    const topo = 170;
    const ponto = (i, k) => [POSTES[i] + dx + (k === 0 ? -34 : k === 1 ? 0 : 34), topo + 12 + (k === 1 ? -8 : 0)];
    // fios em catenária (curva de corrente pendurada), balançando pouquinho
    c.strokeStyle = 'rgba(30,24,50,0.85)'; c.lineWidth = 1.3;
    for (let i = -1; i < POSTES.length; i++) for (let k = 0; k < 3; k++) {
      const a = i < 0 ? [-500, topo + 40 + k * 6] : ponto(i, k), b = i + 1 < POSTES.length ? ponto(i + 1, k) : [1800, topo + 60 + k * 4];
      const fl = 26 + k * 4 + Math.sin(t * 0.8 + i + k) * 1.5;
      c.beginPath(); for (let u = 0; u <= 1.0001; u += 0.05) { const x = mix(a[0], b[0], u), y = mix(a[1], b[1], u) + fl * (1 - Math.pow(2 * u - 1, 2)); u ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    for (const px of POSTES) { const x = px + dx;
      c.fillStyle = rgb([44, 36, 60]); c.beginPath(); c.moveTo(x - 6, TRILHO + 4); c.lineTo(x - 4, topo); c.lineTo(x + 4, topo); c.lineTo(x + 6, TRILHO + 4); c.fill();
      c.fillStyle = rgb(COR.aro, 0.8); c.fillRect(x + 3, topo + 4, 1.6, TRILHO - topo - 10);             // luz do sol na borda direita
      c.fillStyle = rgb([44, 36, 60]); c.fillRect(x - 40, topo + 10, 80, 5); c.fillRect(x - 30, topo + 26, 60, 4);
      for (const k of [-34, -12, 12, 34]) { c.fillStyle = rgb([210, 206, 220]); c.fillRect(x + k - 2, topo + 4, 4, 7); } }
  }

  // ---------- trem que passa (de lado, comprido, janelas acesas) ----------
  function trem(c, t, p) {
    if (p == null) return;
    const comp = 1500, x0 = mix(1500, -comp - 300, p), alto = 92, base = TRILHO - 6;
    for (let v = 0; v < 4; v++) { const x = x0 + v * 380, w = 370;
      c.fillStyle = rgb([226, 226, 220]); c.beginPath(); c.roundRect(x, base - alto, w, alto, 10); c.fill();
      c.fillStyle = rgb([150, 160, 200]); c.fillRect(x, base - alto, w, 10);
      c.fillStyle = rgb([42, 112, 120]); c.fillRect(x, base - 30, w, 10);
      c.fillStyle = rgb([255, 214, 150]); c.fillRect(x, base - 21, w, 2);
      for (let j = 0; j < 7; j++) { const wx = x + 18 + j * 50; c.fillStyle = rgb([40, 56, 90]); c.fillRect(wx, base - 74, 38, 30);
        c.fillStyle = 'rgba(255,210,150,0.55)'; c.fillRect(wx + 2, base - 72, 34, 26); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(wx + 5, base - 72, 3, 26); }
      c.fillStyle = rgb([40, 36, 52]); c.fillRect(x + 4, base - 2, w - 8, 8); }
    // borrão de velocidade por cima
    c.fillStyle = 'rgba(255,240,220,0.18)'; for (let i = 0; i < 14; i++) { const y = base - alto + hash(i, 61) * alto; c.fillRect(x0 - 200, y, comp + 400, 1 + hash(i, 62) * 2); }
  }

  // ---------- 5. a passagem: estrada, sinal com cruz, luzes que piscam, cancela ----------
  function estrada(c, dx) {
    c.fillStyle = rgb([86, 80, 108]); c.beginPath(); c.moveTo(470 + dx, TRILHO + 8); c.lineTo(690 + dx, TRILHO + 8); c.lineTo(1120 + dx * 1.6, 760); c.lineTo(-120 + dx * 1.6, 760); c.fill();
    const g = c.createLinearGradient(0, TRILHO, 0, 720); g.addColorStop(0, 'rgba(255,200,150,0.25)'); g.addColorStop(1, 'rgba(20,16,40,0.35)'); c.fillStyle = g; c.fill();
    // faixa de parar, branca, e a placa do chão
    c.fillStyle = 'rgba(236,232,240,0.85)'; c.beginPath(); c.moveTo(452 + dx * 1.1, 560); c.lineTo(742 + dx * 1.1, 560); c.lineTo(752 + dx * 1.1, 568); c.lineTo(440 + dx * 1.1, 568); c.fill();
    c.fillStyle = rgb([200, 196, 210]); c.fillRect(-400, TRILHO + 6, 2100, 3);
  }
  function sinal(c, t, dx, aceso) {
    const x = 800 + dx, base = 600, topo = 330;
    c.fillStyle = rgb([30, 26, 40]); c.fillRect(x - 5, topo, 10, base - topo);
    for (let y = topo + 150; y < base; y += 22) { c.fillStyle = rgb([236, 204, 60]); c.fillRect(x - 5, y, 10, 11); }
    c.fillStyle = rgb(COR.aro, 0.9); c.fillRect(x + 3, topo, 2, base - topo);
    // cruz (X) amarela e preta
    c.save(); c.translate(x, topo + 10);
    for (const a of [0.62, -0.62]) { c.save(); c.rotate(a); c.fillStyle = rgb([30, 26, 40]); c.fillRect(-62, -9, 124, 18);
      c.fillStyle = rgb([240, 208, 70]); for (let k = -58; k < 58; k += 20) c.fillRect(k, -7, 10, 14); c.restore(); }
    c.restore();
    // as duas luzes: piscam alternadas, como na passagem de verdade
    const fase = Math.floor(t * 1.8) % 2;
    c.fillStyle = rgb([30, 26, 40]); c.fillRect(x - 58, topo + 96, 116, 10);
    [-1, 1].forEach((s, i) => { const lx = x + s * 44, ly = topo + 100;
      c.fillStyle = rgb([24, 20, 32]); c.beginPath(); c.arc(lx, ly, 20, 0, TAU); c.fill();
      const on = aceso && fase === i;
      c.fillStyle = on ? rgb([255, 90, 80]) : rgb([110, 30, 40]); c.beginPath(); c.arc(lx, ly, 14, 0, TAU); c.fill();
      if (on) { const g = c.createRadialGradient(lx, ly, 0, lx, ly, 110); g.addColorStop(0, 'rgba(255,80,70,0.55)'); g.addColorStop(1, 'rgba(255,80,70,0)'); c.fillStyle = g; c.fillRect(lx - 110, ly - 110, 220, 220);
        c.fillStyle = 'rgba(255,230,220,0.9)'; c.beginPath(); c.arc(lx - 4, ly - 4, 4, 0, TAU); c.fill(); }
      c.fillStyle = rgb([30, 26, 40]); c.beginPath(); c.arc(lx, ly - 4, 21, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(lx + 16, ly - 14); c.fill(); });
    // cancela baixada atravessando a estrada, listras pretas e amarelas
    c.save(); c.translate(x - 18, base - 70); c.rotate(aceso ? 0 : -1.35);
    c.fillStyle = rgb([30, 26, 40]); c.fillRect(-360, -6, 360, 12);
    for (let k = -356; k < 0; k += 36) { c.fillStyle = rgb([240, 208, 70]); c.fillRect(k, -4, 18, 8); }
    c.restore();
    c.fillStyle = rgb([30, 26, 40]); c.fillRect(x - 30, base - 84, 24, 30);
  }

  // ---------- capim (folhas uma a uma, sombra cel e ponta acesa) ----------
  function capim(c, t, x0, x1, base, alt, n, seed, lado = 1) {
    for (let i = 0; i < n; i++) {
      const x = mix(x0, x1, hash(seed, i)), h = alt * (0.45 + 0.55 * hash(seed, i + 300)), w = 3 + hash(seed, i + 600) * 4;
      const vento = Math.sin(t * 1.6 + x * 0.013 + hash(seed, i + 900) * 2) * 0.22 + 0.12, inc = -vento - 0.1 * lado;
      const tx = x + Math.sin(inc) * h, ty = base - Math.cos(inc) * h;
      const cx = x + Math.sin(inc * 0.5) * h * 0.55, cy = base - h * 0.6;
      const luz = hash(seed, i + 1200) > 0.45;
      c.fillStyle = rgb(luz ? COR.capim : COR.capimSombra);
      c.beginPath(); c.moveTo(x - w, base); c.quadraticCurveTo(cx - w * 0.4, cy, tx, ty); c.quadraticCurveTo(cx + w * 0.4, cy, x + w, base); c.fill();
      if (luz) { c.strokeStyle = rgb(COR.capimLuz, 0.9); c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx + w * 0.3, cy); c.quadraticCurveTo(cx + w * 0.2, mix(cy, ty, 0.5), tx, ty); c.stroke(); }
    }
  }
  function flores(c, t, x0, x1, base, n, seed) {
    for (let i = 0; i < n; i++) { const x = mix(x0, x1, hash(seed, i)), h = 30 + hash(seed, i + 40) * 60, y = base - h, b = Math.sin(t * 1.6 + i) * 4;
      c.strokeStyle = rgb(COR.capimSombra); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x + b * 0.4, y + h * 0.5, x + b, y); c.stroke();
      const cor = hash(seed, i + 80) > 0.5 ? [255, 246, 236] : [255, 214, 120];
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + i; c.fillStyle = rgb(cor); c.beginPath(); c.ellipse(x + b + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.6, 2.2, a, 0, TAU); c.fill(); }
      c.fillStyle = rgb([236, 150, 60]); c.beginPath(); c.arc(x + b, y, 2.2, 0, TAU); c.fill(); }
  }

  // ---------- 6. a Aoi ----------
  // origem nos pés; olha pra direita (pro sol). Desenhada como no anime: contorno, cor base, sombra dura, luz de borda.
  // tc: o tempo dela, em degraus de 1/8 s ("em três": um desenho a cada 3 quadros de 24)
  // CEL: liga e desliga as etapas do desenho, pra mostrar no vídeo (sombra dura, luz de borda, contorno)
  let OLHO = 9, NUV = 9, LUZ = {};
  let CEL = { sombra: true, luz: true, linha: true };
  function linha(c, w = 1.8) { c.strokeStyle = CEL.linha ? rgb(COR.linha) : 'rgba(0,0,0,0)'; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; }
  function forma(c, pts, fecha = true) {   // pts: lista de [x,y] ou ['q', cx, cy, x, y] ou ['c', c1x, c1y, c2x, c2y, x, y]
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) { const p = pts[i];
      if (p[0] === 'q') c.quadraticCurveTo(p[1], p[2], p[3], p[4]); else if (p[0] === 'c') c.bezierCurveTo(p[1], p[2], p[3], p[4], p[5], p[6]); else c.lineTo(p[0], p[1]); }
    if (fecha) c.closePath();
  }
  // pinta uma peça com base + sombra dura + luz de borda, tudo recortado na forma
  function peca(c, pts, base, sombra, fSombra, luz, fLuz, w = 1.8) {
    forma(c, pts); c.fillStyle = rgb(base); c.fill();
    c.save(); forma(c, pts); c.clip();
    if (sombra && CEL.sombra) { c.fillStyle = rgb(sombra); fSombra(c); }
    if (luz && CEL.luz) { c.fillStyle = rgb(luz); fLuz(c); }
    c.restore();
    linha(c, w); forma(c, pts); c.stroke();
  }
  // uma mecha de cabelo: da raiz até a ponta, afinando, curvada pelo vento
  function mecha(c, rx, ry, tx, ty, larg, curva, cor, contorno = true) {
    const mx = (rx + tx) / 2 + curva[0], my = (ry + ty) / 2 + curva[1], dx = tx - rx, dy = ty - ry, L = Math.hypot(dx, dy) || 1, nx = -dy / L * larg, ny = dx / L * larg;
    c.beginPath(); c.moveTo(rx + nx, ry + ny); c.quadraticCurveTo(mx + nx * 0.8, my + ny * 0.8, tx, ty); c.quadraticCurveTo(mx - nx * 0.8, my - ny * 0.8, rx - nx, ry - ny); c.closePath();
    c.fillStyle = rgb(cor); c.fill(); if (contorno) { linha(c, 1.5); c.stroke(); }
  }
  function aoi(c, x, y, s, t, o = {}) {
    const tc = o.lisa ? t : Math.floor(t * 8) / 8;          // em três
    const v = (k, f = 1) => Math.sin(tc * 3.1 * f + k);       // onda do vento
    const vento = o.vento ?? 1;
    c.save(); c.translate(x, y); c.scale(s, s);
    // sombra no chão
    c.fillStyle = 'rgba(20,14,40,0.35)'; c.beginPath(); c.ellipse(-30, 2, 70, 7, 0, 0, TAU); c.fill();

    // --- cabelo de trás (atrás de tudo), voando pra esquerda ---
    const HX = 6, HY = -392, HS = 0.66;          // centro do crânio e escala da cabeça (a cabeça é desenhada numa grade de 100)
    c.save(); c.translate(HX, HY); c.scale(HS, HS); cabeloTras(c, v, vento); c.restore();

    // --- pernas ---
    const perna = (px, dobra, cor) => {
      peca(c, [[px - 9, -170], [px + 8, -170], [px + 7, -118], ['q', px + 9, -60, px + 5, -18], [px - 5, -18], ['q', px - 9, -70, px - 9, -118]], cor, COR.peleSombra,
        (q) => q.fillRect(px - 12, -170, 8, 160), COR.peleLuz, (q) => q.fillRect(px + 5, -160, 4, 140), 1.6);
      // meia e sapato
      peca(c, [[px - 7, -60], [px + 7, -60], [px + 6, -14], [px - 5, -14]], [236, 236, 244], [190, 186, 214], (q) => q.fillRect(px - 8, -60, 6, 50), null, null, 1.4);
      peca(c, [[px - 7, -16], [px + 8, -18], ['q', px + 26 + dobra, -14, px + 26 + dobra, -4], [px + 26 + dobra, 0], [px - 8, 0]], [86, 52, 44], [56, 32, 32], (q) => q.fillRect(px - 9, -6, 40, 8), [200, 130, 90], (q) => q.fillRect(px + 4, -17, 14, 3), 1.5);
    };
    perna(-14, -2, mixc(COR.pele, COR.peleSombra, 0.25)); perna(8, 0, COR.pele);

    // --- saia pregueada; a barra voa pra trás com o vento ---
    const vs = v(1.7, 1.2) * 6 * vento;
    const saia = [[-24, -262], [22, -262], ['q', 34, -220, 46, -172], ['q', 30, -166 + vs * 0.2, 8, -164], ['q', -20, -160, -58 + vs, -170 + vs * 0.3], ['q', -40, -214, -24, -262]];
    peca(c, saia, COR.saia, COR.saiaSombra, (q) => { q.beginPath(); q.moveTo(-60, -260); q.lineTo(-6, -260); q.lineTo(-18, -150); q.lineTo(-70, -150); q.fill(); },
      [96, 106, 170], (q) => { q.beginPath(); q.moveTo(30, -250); q.lineTo(52, -160); q.lineTo(42, -160); q.lineTo(24, -240); q.fill(); });
    linha(c, 1.2); for (const [a, b] of [[-14, -44], [-2, -20], [10, 4], [20, 26]]) { c.beginPath(); c.moveTo(a * 0.5, -258); c.quadraticCurveTo(mix(a, b, 0.4), -215, b + vs * (b < 0 ? 0.5 : 0.1), -168); c.stroke(); }

    // --- braço de trás (esquerda): desce solto ao lado do corpo; a mão é só a ponta do braço ---
    peca(c, [[-30, -316], ['q', -42, -290, -40, -262], ['q', -40, -246, -36, -236], ['q', -30, -232, -28, -240], ['q', -30, -262, -26, -300]],
      mixc(COR.pele, COR.peleSombra, 0.35), COR.peleSombra, (q) => q.fillRect(-44, -320, 8, 90), null, null, 2);
    // --- tronco: blusa branca, ombros caídos e cintura fina ---
    const blusa = [[-14, -342], ['q', -28, -338, -32, -326], ['q', -34, -300, -26, -280], ['q', -24, -270, -24, -262], [24, -262], ['q', 24, -272, 26, -282], ['q', 32, -300, 30, -326], ['q', 26, -338, 14, -342]];
    peca(c, blusa, COR.blusa, COR.blusaSombra, (q) => { q.beginPath(); q.moveTo(-40, -344); q.lineTo(-10, -344); q.quadraticCurveTo(-18, -300, -4, -262); q.lineTo(-40, -262); q.fill(); },
      [255, 236, 206], (q) => { q.beginPath(); q.moveTo(24, -330); q.quadraticCurveTo(30, -300, 22, -262); q.lineTo(34, -262); q.lineTo(34, -330); q.fill(); }, 2);
    linha(c, 1.3); c.beginPath(); c.moveTo(-4, -306); c.quadraticCurveTo(2, -288, 0, -268); c.stroke(); c.beginPath(); c.moveTo(-16, -286); c.quadraticCurveTo(-12, -276, -14, -266); c.stroke();
    // manga bufante de trás
    peca(c, [[-22, -340], ['q', -40, -338, -42, -316], ['q', -40, -306, -30, -306], ['q', -26, -320, -22, -340]], COR.blusa, COR.blusaSombra, (q) => q.fillRect(-46, -324, 30, 20), null, null, 2);

    // --- pescoço (antes da gola) ---
    c.save(); c.translate(HX, HY); c.scale(HS, HS); pescoco(c); c.restore();

    // --- gola e fita vermelha (as pontas voam) ---
    peca(c, [[-20, -340], ['q', 0, -334, 20, -340], [8, -322], [0, -330], [-8, -322]], COR.blusa, COR.blusaSombra, (q) => q.fillRect(-22, -342, 18, 22), null, null, 1.4);
    const fv = v(0.4, 1.5) * vento;
    peca(c, [[0, -330], ['q', -30 - 6 * fv, -318 + 8 * fv, -56 - 10 * fv, -312 + 12 * fv], [-50 - 10 * fv, -302 + 10 * fv], ['q', -24, -312, 0, -322]], COR.vermelho, COR.vermelhoEscuro,
      (q) => { q.fillRect(-70, -312 + 10 * fv, 60, 14); }, null, null, 1.4);
    peca(c, [[0, -328], ['q', -20 - 6 * fv, -306 + 6 * fv, -40 - 8 * fv, -294 + 10 * fv], [-30 - 8 * fv, -288 + 8 * fv], ['q', -12, -304, 2, -320]], COR.vermelho, COR.vermelhoEscuro,
      (q) => { q.fillRect(-50, -300 + 8 * fv, 40, 14); }, null, null, 1.4);
    peca(c, [[-8, -334], ['q', 0, -340, 8, -334], ['q', 10, -326, 0, -324], ['q', -10, -326, -8, -334]], COR.vermelho, COR.vermelhoEscuro, (q) => q.fillRect(-10, -330, 20, 8), [255, 130, 110], (q) => q.fillRect(2, -338, 6, 4), 1.4);

    // --- braço da frente (direita, lado do sol): desce e segura o chapéu de palha pela aba ---
    peca(c, [[22, -316], ['q', 34, -300, 34, -276], ['q', 34, -258, 36, -246], [26, -242], ['q', 24, -258, 24, -276], ['q', 20, -296, 18, -310]], COR.pele, COR.peleSombra,
      (q) => { q.fillRect(14, -320, 12, 80); }, COR.peleLuz, (q) => q.fillRect(32, -310, 5, 66), 2);
    // manga bufante da frente
    peca(c, [[14, -340], ['q', 34, -342, 38, -318], ['q', 38, -306, 30, -304], ['q', 20, -306, 16, -312], ['q', 12, -328, 14, -340]], COR.blusa, COR.blusaSombra,
      (q) => q.fillRect(10, -330, 10, 30), [255, 236, 206], (q) => q.fillRect(33, -340, 8, 34), 2);
    linha(c, 1.2); c.beginPath(); c.moveTo(18, -308); c.quadraticCurveTo(26, -306, 34, -306); c.stroke();
    // chapéu (visto quase de frente), fita vermelha na copa
    c.save(); c.translate(44, -214); c.rotate(0.25 + v(2.2) * 0.03);
    peca(c, [[-44, 0], ['q', -44, -30, 0, -30], ['q', 44, -30, 44, 0], ['q', 44, 30, 0, 30], ['q', -44, 30, -44, 0]], [242, 210, 140], [206, 162, 100],
      (q) => { q.beginPath(); q.ellipse(-10, 6, 40, 26, 0, 0, TAU); q.fill(); }, [255, 236, 180], (q) => { q.beginPath(); q.ellipse(8, -6, 36, 22, 0, 0, TAU); q.fill(); }, 1.6);
    peca(c, [[-22, 0], ['q', -22, -18, 0, -18], ['q', 22, -18, 22, 0], ['q', 22, 16, 0, 16], ['q', -22, 16, -22, 0]], [230, 196, 124], [196, 150, 92], (q) => q.fillRect(-24, -2, 48, 20), null, null, 1.4);
    c.strokeStyle = rgb(COR.vermelho); c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, 21, 15, 0, 0.2, Math.PI - 0.2); c.stroke();
    linha(c, 0.8); for (let k = 0; k < 9; k++) { c.beginPath(); c.ellipse(0, 0, 26 + k * 2, 18 + k * 1.3, 0, Math.PI * 1.1, Math.PI * 1.35); c.stroke(); }
    c.restore();
    // a mão por cima da aba (dedos dobrados, sem detalhe)
    peca(c, [[24, -250], ['q', 40, -254, 41, -240], ['q', 42, -228, 32, -228], ['q', 22, -230, 24, -250]], COR.pele, COR.peleSombra, (q) => q.fillRect(22, -238, 22, 12), COR.peleLuz, (q) => q.fillRect(38, -250, 4, 14), 2);
    linha(c, 1.2); for (const yy of [-240, -235]) { c.beginPath(); c.moveTo(30, yy); c.lineTo(39, yy + 1); c.stroke(); }      // dedos dobrados por cima da aba

    // --- cabeça e cabelo da frente ---
    c.save(); c.translate(HX, HY); c.scale(HS, HS); cabeca(c, v, vento, t); c.restore();
    c.restore();
  }

  // ===== cabeça, numa grade própria: origem no meio do crânio, o rosto tem uns 90 de largura e o queixo fica em y 66 =====
  // pontas de cabelo: uma lista de [pontaX, pontaY, ...] alternando ponta e dente, ligadas por curvas
  function pontas(c, pts, bojo = 0.25) {
    for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i], [px, py] = i ? pts[i - 1] : pts[pts.length - 1];
      const mx = (x + px) / 2, my = (y + py) / 2, dx = x - px, dy = y - py;
      i ? c.quadraticCurveTo(mx - dy * bojo, my + dx * bojo, x, y) : c.moveTo(x, y); }
    c.closePath();
  }
  function cabeloTras(c, v, vento) {
    // massa de trás do corte chanel: as pontas vão pra esquerda com o vento, cada uma no seu ritmo
    const w = (i, a) => a * v(i * 1.7, 1.1) * vento;
    const P = [[34, -50], [0, -60], [-40, -50], [-60, -30], [-92 + w(1, 8), -22 + w(2, 4)], [-70, -14], [-100 + w(3, 9), 0 + w(4, 4)], [-74, 2],
      [-98 + w(5, 8), 22 + w(6, 5)], [-72, 22], [-84 + w(7, 7), 44 + w(8, 4)], [-56, 38], [-54 + w(9, 4), 60], [-30, 48], [-8, 30], [20, 0]];
    c.beginPath(); pontas(c, P, 0.18); c.fillStyle = rgb(CEL.sombra ? COR.cabeloSombra : COR.cabelo); c.fill(); linha(c, 2.6); c.stroke();
    // umas mechas mais claras dentro da massa, pra dar volume
    c.save(); c.beginPath(); pontas(c, P, 0.18); c.clip();
    c.fillStyle = rgb(COR.cabelo);
    c.beginPath(); pontas(c, [[-30, -50], [-58, -24], [-94 + w(1, 8), -18 + w(2, 4)], [-64, -8], [-100 + w(3, 9), 6 + w(4, 4)], [-60, 8], [-20, -10]], 0.15); c.fill();
    c.restore();
  }
  function pescoco(c) {
    const P = [[-16, 30], [14, 40], [14, 104], [-20, 104]];
    peca(c, P, COR.pele, COR.peleSombra, (q) => { q.beginPath(); q.moveTo(-30, 30); q.lineTo(30, 30); q.lineTo(30, 58); q.quadraticCurveTo(0, 74, -30, 62); q.fill(); q.fillRect(-30, 30, 16, 80); }, null, null, 2.6);
  }
  function cabeca(c, v, vento, t) {
    const w = (i, a) => a * v(i * 1.3, 1.4) * vento;
    // rosto em 3/4 olhando pra direita: a linha do perfil (testa, olho, bochecha, queixo) fica do lado direito
    const R = [[-38, -20], [-38, 18], ['q', -36, 40, -12, 54], ['q', 12, 68, 28, 67], ['q', 40, 58, 46, 40], ['q', 50, 28, 50, 20], ['q', 53, 10, 50, 2], [48, -24]];
    peca(c, R, COR.pele, COR.peleSombra,
      (q) => { // sombra dura do lado de longe do sol + sombra da franja
        q.beginPath(); q.moveTo(-50, -30); q.lineTo(-14, -30); q.quadraticCurveTo(-24, 20, -4, 70); q.lineTo(-50, 70); q.fill();
        q.beginPath(); q.moveTo(-50, -30); q.lineTo(60, -30); q.lineTo(60, 6); q.lineTo(44, 10); q.lineTo(36, 4); q.lineTo(26, 13); q.lineTo(16, 5); q.lineTo(4, 12); q.lineTo(-8, 6); q.lineTo(-50, 10); q.fill(); },
      COR.peleLuz, (q) => { q.beginPath(); q.moveTo(47, 6); q.quadraticCurveTo(52, 24, 44, 42); q.lineTo(56, 42); q.lineTo(56, 6); q.fill(); }, 2.6);
    // olhos (o de perto grande, o de longe comprimido pela perspectiva)
    const pisca = ((t + 0.7) % 4.3) < 0.13;
    olho(c, 10, 24, 1.9, 1, pisca, OLHO); olho(c, 39, 24, 1.9, 0.5, pisca, OLHO);
    // sobrancelhas finas, por cima da franja (como no anime)
    linha(c, 1.8); c.beginPath(); c.moveTo(-2, 2); c.quadraticCurveTo(10, -2, 22, 1); c.stroke(); c.beginPath(); c.moveTo(36, 1); c.quadraticCurveTo(42, -1, 47, 1); c.stroke();
    // nariz: só um risquinho e a sombra embaixo; boca pequena; bochecha corada
    linha(c, 2); c.beginPath(); c.moveTo(51, 32); c.lineTo(48, 38); c.stroke();
    c.fillStyle = rgb(COR.peleSombra); c.beginPath(); c.moveTo(48, 38); c.lineTo(43, 39); c.lineTo(47, 36); c.fill();
    linha(c, 2); c.beginPath(); c.moveTo(32, 50); c.quadraticCurveTo(37, 52.5, 41, 50); c.stroke();
    c.fillStyle = 'rgba(255,120,130,0.28)'; c.beginPath(); c.ellipse(16, 40, 13, 5, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(44, 40, 5, 4, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(230,100,110,0.6)'; c.lineWidth = 1.6; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(10 + k * 6, 37); c.lineTo(6 + k * 6, 43); c.stroke(); }
    // cabelo da frente: topo, franja com pontas e a mecha do lado na frente da orelha
    const F = [[-48, 14], [-50, -20], ['q', -46, -58, 0, -62], ['q', 44, -60, 56, -18], [54, 8], ['q', 52, -4, 48, -6]];
    const franja = [[54, 6 + w(1, 1)], [44, -8], [38, 6 + w(2, 1.5)], [30, -10], [22, 8 + w(3, 1.5)], [14, -10], [4, 6 + w(4, 1.5)], [-4, -12], [-14, 4 + w(5, 2)], [-20, -6],
      [-24 + w(6, 3), 58], [-34, 34], [-38 + w(7, 3), 50], [-46, 20]];
    const caminho = () => { c.beginPath(); c.moveTo(-46, 20); c.lineTo(-50, -20); c.quadraticCurveTo(-46, -62, 0, -64); c.quadraticCurveTo(48, -62, 58, -18); c.lineTo(54, 6);
      for (let i = 1; i < franja.length; i++) { const [x, y] = franja[i], [px, py] = franja[i - 1]; c.quadraticCurveTo((x + px) / 2 + (y - py) * 0.12, (y + py) / 2 - (x - px) * 0.12, x, y); } c.closePath(); };
    caminho(); c.fillStyle = rgb(COR.cabelo); c.fill();
    c.save(); caminho(); c.clip();
    c.fillStyle = rgb(COR.cabeloSombra);                           // sombra: lado esquerdo e embaixo do brilho
    if (CEL.sombra) {
    c.beginPath(); c.moveTo(-60, -70); c.lineTo(-22, -70); c.quadraticCurveTo(-30, -10, -18, 70); c.lineTo(-60, 70); c.fill();
    c.beginPath(); c.moveTo(-40, -18); c.quadraticCurveTo(0, -30, 52, -16); c.lineTo(60, 10); c.lineTo(-40, 10); c.fill(); }
    if (CEL.luz) {
    // faixa de brilho ("anel"), com a borda de baixo em zigue-zague
    c.fillStyle = rgb(COR.cabeloBrilho); c.beginPath(); c.moveTo(-20, -48); c.quadraticCurveTo(14, -60, 46, -40);
    for (let k = 0; k <= 8; k++) { const x = mix(46, -20, k / 8), y = mix(-40, -46, k / 8) + 8 + (k % 2 ? 6 : 0) + Math.sin(k * 1.3) * 2; c.lineTo(x, y); } c.fill();
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(16, -50, 9, 2.2, -0.15, 0, TAU); c.fill(); }
    // fios: riscos finos que seguem as mechas
    linha(c, 1.4); for (const [a, b, d, e] of [[-6, -50, 4, 4], [12, -50, 22, 6], [30, -46, 38, 4], [-24, -40, -34, 40], [40, -40, 48, -2]]) { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 + 3, (b + e) / 2, d, e); c.stroke(); }
    c.restore();
    linha(c, 2.6); caminho(); c.stroke();
    // luz de borda dourada (o sol está à direita)
    if (CEL.luz) {
    c.strokeStyle = rgb(COR.aro); c.lineWidth = 3.2; c.beginPath(); c.moveTo(20, -62); c.quadraticCurveTo(50, -56, 57, -20); c.stroke();
    c.strokeStyle = rgb(COR.aro, 0.8); c.lineWidth = 2.4; c.beginPath(); c.moveTo(51, 6); c.quadraticCurveTo(53, 24, 46, 41); c.stroke(); }
    // grampo vermelho (o acento quente)
    c.save(); c.translate(-14, -30); c.rotate(-0.6); c.fillStyle = rgb(COR.vermelho); c.fillRect(-12, -3, 24, 6); linha(c, 1.6); c.strokeRect(-12, -3, 24, 6); c.restore();
  }
  // olho de anime: branco, íris grande com degradê (escuro em cima, reflexo quente embaixo), pupila, dois brilhos, cílio grosso.
  // sz: tamanho; k: compressão na horizontal (o olho de longe, em 3/4, fica mais estreito)
  function olho(c, x, y, sz, k, pisca, etapa = 9) {      // etapa: 1 branco, 2 íris, 3 pupila, 4 sombra da pálpebra, 5 brilhos, 6 cílio
    c.save(); c.translate(x, y); c.scale(sz * k, sz);
    if (pisca) { c.fillStyle = rgb(COR.linha); c.beginPath(); c.moveTo(-9, 1); c.quadraticCurveTo(0, 6, 8, 1); c.lineTo(8, 2.6); c.quadraticCurveTo(0, 7.6, -9, 2.6); c.fill(); c.restore(); return; }
    const contorno = () => { c.beginPath(); c.moveTo(-8, -5); c.quadraticCurveTo(0, -10, 8, -7); c.lineTo(7.5, 5); c.quadraticCurveTo(0, 9.5, -7, 5); c.closePath(); };
    contorno(); c.fillStyle = '#fbf8ff'; c.fill();
    c.save(); contorno(); c.clip();
    const g = c.createLinearGradient(0, -9, 0, 9); g.addColorStop(0, '#141a44'); g.addColorStop(0.45, '#33509e'); g.addColorStop(0.8, '#6f8fd0'); g.addColorStop(1, '#f2b874');
    if (etapa >= 2) { c.fillStyle = g; c.beginPath(); c.ellipse(1.5, 0.5, 5.6, 8.2, 0, 0, TAU); c.fill();
    c.strokeStyle = '#141a44'; c.lineWidth = 0.7; c.stroke(); }
    if (etapa >= 3) { c.fillStyle = '#0c0e24'; c.beginPath(); c.ellipse(1.8, 0, 2.4, 3.8, 0, 0, TAU); c.fill(); }
    if (etapa >= 4) c.fillStyle = 'rgba(110,100,170,0.45)'; else c.fillStyle = 'rgba(0,0,0,0)'; c.beginPath(); c.ellipse(0, -9, 12, 5, 0, 0, TAU); c.fill();      // sombra da pálpebra no branco
    c.restore();
    if (etapa >= 5) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-0.8, -3.2, 2.3, 2.9, -0.3, 0, TAU); c.fill();
    c.beginPath(); c.arc(4, 4, 1.1, 0, TAU); c.fill(); }
    if (etapa < 6) { c.strokeStyle = 'rgba(60,50,80,0.5)'; c.lineWidth = 0.5; contorno(); c.stroke(); c.restore(); return; }
    // cílio de cima grosso, mais grosso no canto de fora (à esquerda), com a pontinha
    c.fillStyle = rgb(COR.linha); c.beginPath(); c.moveTo(-10.5, -2.5); c.quadraticCurveTo(-5, -12.5, 9, -8.2); c.lineTo(8.6, -5.8); c.quadraticCurveTo(-1, -9.6, -7.6, -3.6); c.lineTo(-9, -1); c.closePath(); c.fill();
    c.lineWidth = 0.8; c.strokeStyle = rgb(COR.linha); c.beginPath(); c.moveTo(-5, 6.4); c.quadraticCurveTo(0, 8.4, 5.6, 6); c.stroke();
    c.restore();
  }

  // ---------- partículas: sementes de dente-de-leão e pétalas no vento; pássaros ----------
  function particulas(c, t, n = 40) {
    for (let i = 0; i < n; i++) { const sp = 30 + hash(i, 71) * 50, x = ((hash(i, 72) * 1500 - t * sp) % 1500 + 1500) % 1500 - 100, y = 120 + hash(i, 73) * 520 + Math.sin(t * 1.3 + i) * 14;
      const a = 0.4 + 0.5 * hash(i, 74), r = 1.2 + hash(i, 75) * 2;
      c.fillStyle = `rgba(255,244,220,${a})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      if (hash(i, 76) > 0.6) { c.strokeStyle = `rgba(255,244,220,${a * 0.6})`; c.lineWidth = 0.8; for (let k = 0; k < 5; k++) { const q = k / 5 * TAU + t; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(q) * r * 3, y + Math.sin(q) * r * 3); c.stroke(); } } }
  }
  function passaros(c, t) {
    for (let i = 0; i < 5; i++) { const x = ((i * 70 + t * 22) % 1700) - 200 + hash(i, 81) * 40, y = 150 + i * 14 + Math.sin(t + i) * 6, b = Math.sin(t * 7 + i * 2) * 4, s = 5 + hash(i, 82) * 3;
      c.strokeStyle = 'rgba(40,30,60,0.8)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - s, y - b); c.quadraticCurveTo(x - s / 2, y - 2, x, y); c.quadraticCurveTo(x + s / 2, y - 2, x + s, y - b); c.stroke(); }
  }

  // ---------- luz: raios do sol, reflexo da lente, brilho, grão ----------
  function raios(c, t) {
    c.save(); c.globalCompositeOperation = 'screen';
    for (let k = 0; k < 7; k++) { const a = Math.PI * (1.04 + k * 0.12) + Math.sin(t * 0.2 + k) * 0.02, w = 0.03 + 0.03 * hash(k, 91), l = 900;
      const g = c.createLinearGradient(SOL.x, SOL.y, SOL.x + Math.cos(a) * l, SOL.y + Math.sin(a) * l);
      g.addColorStop(0, 'rgba(255,220,170,0.0)'); g.addColorStop(0.1, `rgba(255,220,170,${0.07 + 0.04 * Math.sin(t * 0.5 + k)})`); g.addColorStop(1, 'rgba(255,220,170,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(SOL.x, SOL.y); c.lineTo(SOL.x + Math.cos(a - w) * l, SOL.y + Math.sin(a - w) * l); c.lineTo(SOL.x + Math.cos(a + w) * l, SOL.y + Math.sin(a + w) * l); c.fill(); }
    c.restore();
  }
  function lente(c, t, dx) {     // reflexos em linha, do sol passando pelo centro da tela
    c.save(); c.globalCompositeOperation = 'screen';
    const sx = SOL.x + dx * 0.1, sy = SOL.y, cx = 640, cy = 360;
    [[0.35, 26, [120, 200, 255], 0.16], [0.6, 12, [255, 170, 120], 0.22], [0.9, 40, [160, 255, 200], 0.08], [1.3, 18, [255, 120, 200], 0.14], [1.6, 60, [140, 170, 255], 0.07]].forEach(([k, r, cor, a]) => {
      const x = mix(sx, cx + (cx - sx), k / 2), y = mix(sy, cy + (cy - sy), k / 2);
      c.fillStyle = rgb(cor, a); c.beginPath(); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + 0.3; i ? c.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r) : c.moveTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } c.fill(); });
    const g = c.createLinearGradient(SOL.x - 300, 0, SOL.x + 300, 0); g.addColorStop(0, 'rgba(255,220,180,0)'); g.addColorStop(0.5, 'rgba(255,230,200,0.35)'); g.addColorStop(1, 'rgba(255,220,180,0)');
    c.fillStyle = g; c.fillRect(SOL.x - 300, SOL.y - 1.2, 600, 2.4);
    c.restore();
  }
  let GRAO = null, TEX = null;
  function posProc(cv, c, W, H, t) {
    const b = off(W / 8, H / 8), bc = b.getContext('2d'); bc.filter = 'blur(3px) brightness(0.75) contrast(2.2)'; bc.drawImage(cv, 0, 0, b.width, b.height);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen'; c.globalAlpha = LUZ.brilho ? 0.26 : 0; c.drawImage(b, 0, 0, W, H); c.restore();
    // textura de pincel: ruído esticado na horizontal, como pinceladas, por cima de tudo (soft-light)
    if (LUZ.textura) {
    if (!TEX) { TEX = off(640, 360); const tc = TEX.getContext('2d'), im = tc.createImageData(640, 360);
      for (let y = 0; y < 360; y++) for (let x = 0; x < 640; x++) { const n = fbm(x * 0.012, y * 0.06, 4) * 0.7 + fbm(x * 0.05, y * 0.2, 2) * 0.3, i = (y * 640 + x) * 4, v = clamp(n * 255 * 1.4 - 50, 0, 255);
        im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } tc.putImageData(im, 0, 0); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.32; c.drawImage(TEX, 0, 0, W, H); c.restore(); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    const lk = c.createLinearGradient(W, 0, W * 0.6, 0); lk.addColorStop(0, 'rgba(255,170,110,0.22)'); lk.addColorStop(1, 'rgba(255,170,110,0)'); c.globalCompositeOperation = 'screen'; c.fillStyle = lk; if (LUZ.vazamento) c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    const v = c.createRadialGradient(W * 0.6, H * 0.5, H * 0.4, W * 0.5, H * 0.5, H * 1.05); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(14,10,40,0.5)');
    c.fillStyle = v; if (LUZ.vinheta) c.fillRect(0, 0, W, H);
    if (!GRAO) { GRAO = off(256, 256); const gc = GRAO.getContext('2d'), im = gc.createImageData(256, 256); let s = 5;
      for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const n = (s / 2147483647) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = n; im.data[i + 3] = 255; } gc.putImageData(im, 0, 0); }
    c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.05; const p = c.createPattern(GRAO, 'repeat');
    p.setTransform(new DOMMatrix().translate((Math.floor(t * 24) * 37) % 256, (Math.floor(t * 24) * 91) % 256)); c.fillStyle = p; if (LUZ.grao) c.fillRect(0, 0, W, H);
    c.restore();
  }

  // ---------- quadro inteiro ----------
  // o: { t, cam (deslocamento da câmera em px, com paralaxe), zoom, zx, zy (ponto que fica no centro), trem (0..1 ou null),
  //      aceso (sinal piscando), mostra (camadas), lisa (Aoi sem 'em três'), aoi (false esconde), pos (false: sem pós) }
  function draw(cv, o = {}) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, z = o.zoom ?? 1, S0 = W / 1280, S = S0 * z, t = o.t ?? 0, cam = o.cam ?? 0;
    const ox = W / 2 - (o.zx ?? 640) * S, oy = H / 2 - (o.zy ?? 360) * S;
    const M = (q) => q.setTransform(S, 0, 0, S, ox, oy);
    const so = (k) => !o.mostra || o.mostra.includes(k);
    const aceso = o.aceso ?? true;
    CEL = { sombra: true, luz: true, linha: true, ...(o.cel || {}) }; OLHO = o.olho ?? 9; NUV = o.nuvem ?? 9;
    const todas = { raios: true, lente: true, brilho: true, vazamento: true, vinheta: true, grao: true, textura: true };
    LUZ = o.luz === false ? Object.fromEntries(Object.keys(todas).map(k => [k, false])) : { ...todas, ...(o.luz || {}) };   // luz: false tira tudo; ou liga/desliga cada efeito
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none'; c.fillStyle = '#0c0a1c'; c.fillRect(0, 0, W, H);
    M(c);
    if (so('ceu')) ceu(c, t);
    if (so('nuvens')) { const [lc, l] = camada(W, H, 'n'); M(l); nuvens(l, lc, t, -cam * 0.1); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lc, 0, 0); M(c); }
    if (so('ceu')) { if (LUZ.raios) raios(c, t); passaros(c, t); }
    if (so('mar')) mar(c, t, -cam * 0.2);
    if (so('trilho')) { postes(c, t, -cam * 0.45); trem(c, t, o.trem); aterro(c, t, -cam * 0.5); }
    if (so('passagem')) { estrada(c, -cam * 0.6); capim(c, t, -300, 470, TRILHO + 34, 60, 140, 5); capim(c, t, 880, 1500, TRILHO + 34, 60, 120, 6); flores(c, t, 900, 1400, TRILHO + 40, 10, 7); sinal(c, t, -cam * 0.6, aceso); }
    if (so('aoi') && o.aoi !== false) aoi(c, 400 - cam * 0.8, 690, 1, t, o);
    if (so('frente')) { const [lc, l] = camada(W, H, 'f'); M(l); const fx = -cam * 1.3; capim(l, t, -260 + fx, 260 + fx, 760, 210, 90, 9, -1); capim(l, t, 1040 + fx, 1520 + fx, 760, 230, 90, 10, -1);
      c.setTransform(1, 0, 0, 1, 0, 0); c.filter = `blur(${2.2 * S}px)`; c.drawImage(lc, 0, 0); c.filter = 'none'; M(c); }
    if (so('ceu')) { particulas(c, t); if (LUZ.lente) lente(c, t, cam); }
    if (o.pos !== false) posProc(cv, c, W, H, t);
  }
  // onde fica um ponto da cabeça (na grade de 100 da cabeça) no mundo, com a Aoi em x 400, pés em y 690 (mesmos números de aoi() e draw())
  function cabecaMundo(ux, uy, cam = 0) { return [400 - cam * 0.8 + 6 + 0.66 * ux, 690 - 392 + 0.66 * uy]; }
  // as pontas do cabelo no tempo t: as mesmas contas de cabeca() e cabeloTras(), pra marcar no vídeo
  function pontasCabelo(t, vento = 1) {
    const tc = Math.floor(t * 8) / 8, v = (k, f = 1) => Math.sin(tc * 3.1 * f + k);
    const w = (i, a) => a * v(i * 1.3, 1.4) * vento, wb = (i, a) => a * v(i * 1.7, 1.1) * vento;
    return { franja: [[54, 6 + w(1, 1)], [38, 6 + w(2, 1.5)], [22, 8 + w(3, 1.5)], [4, 6 + w(4, 1.5)], [-14, 4 + w(5, 2)]],
      lado: [[-24 + w(6, 3), 58], [-38 + w(7, 3), 50]],
      tras: [[-92 + wb(1, 8), -22 + wb(2, 4)], [-100 + wb(3, 9), wb(4, 4)], [-98 + wb(5, 8), 22 + wb(6, 5)], [-84 + wb(7, 7), 44 + wb(8, 4)], [-54 + wb(9, 4), 60]] };
  }
  // pinta a forma de uma nuvem (todos os círculos) com o fillStyle atual: serve pro slide do truque da borda
  function nuvemForma(c, i, sx = 0, sy = 0) { for (const [x, y, r] of NUVENS[i].cs) { c.beginPath(); c.arc(x + sx, y + sy, r, 0, TAU); c.fill(); } }
  return { draw, aoi, olho, nuvemForma, cabecaMundo, pontasCabelo, NUVENS, COR, SOL };
})();
if (typeof module !== 'undefined') module.exports = Anime;
