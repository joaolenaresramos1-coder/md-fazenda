// noite.js — motor do "céu noturno de anime". Tudo é código: nenhuma imagem externa.
// Desenha em qualquer canvas; o mundo tem 1920x1080 unidades e é escalado para o tamanho do canvas.
// Tudo é determinístico: mesma seed + mesmo tempo = mesmo frame.

function rng(seed) {
  return function () {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const Noite = (() => {
  const W = 1920, H = 1080;
  const HOR = 0.62 * H;           // linha do horizonte / margem do lago
  const R = rng(20261215);
  const TAU = Math.PI * 2;

  // ---------- estrelas: uma linha de números cada ----------
  const CORES = ['255,255,255', '206,222,255', '255,236,205', '188,208,255', '255,248,236'];
  const estrelas = [];
  for (let i = 0; i < 3000; i++) {
    const y = -0.45 * H + R() * (HOR + 0.45 * H);
    const perto = Math.max(0, (y - HOR * 0.55) / (HOR * 0.45)); // perto do horizonte = mais fraca
    estrelas.push({
      x: R() * W, y,
      r: Math.pow(R(), 7) * 2.4 + 0.45,
      a: (0.22 + R() * 0.78) * (1 - 0.75 * perto),
      cor: CORES[(R() * CORES.length) | 0],
      fase: R() * TAU,
      vel: 0.5 + R() * 2.6,
      pisca: R() < 0.1,                   // só 1 em cada 10 pisca de verdade
    });
  }
  // algumas estrelas "heroínas", com brilho em cruz (o brilho de anime)
  const herois = [];
  for (let i = 0; i < 14; i++) herois.push({ x: 80 + R() * (W - 160), y: -0.3 * H + R() * HOR * 0.95, r: 2 + R() * 2.2, fase: R() * TAU, vel: 0.4 + R() * 0.8 });

  // ---------- via láctea (pré-desenhada uma vez) ----------
  let via = null;
  function fazVia() {
    via = document.createElement('canvas'); via.width = W; via.height = Math.round(H * 1.6);
    const c = via.getContext('2d'), r = rng(99);
    const oy = 0.45 * H;
    const P = (u) => ({ x: W * (0.05 + 0.95 * u), y: oy + H * (-0.35 + 0.9 * u) - Math.sin(u * 3) * 60 });
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 520; i++) {
      const u = r(), p = P(u), s = 40 + r() * 140, j = (r() - 0.5) * 220;
      const g = c.createRadialGradient(p.x + j * 0.6, p.y + j, 0, p.x + j * 0.6, p.y + j, s);
      const tom = r() < 0.5 ? '110,120,210' : (r() < 0.6 ? '90,140,230' : '230,170,190');
      g.addColorStop(0, `rgba(${tom},${0.045 + r() * 0.04})`); g.addColorStop(1, `rgba(${tom},0)`);
      c.fillStyle = g; c.fillRect(p.x + j * 0.6 - s, p.y + j - s, s * 2, s * 2);
    }
    for (let i = 0; i < 4200; i++) {
      const u = r(), p = P(u), j = (r() + r() + r() - 1.5) * 170;
      c.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.5})`;
      const s = r() < 0.92 ? 0.8 : 1.4; c.fillRect(p.x + j * 0.5, p.y + j, s, s);
    }
    c.globalCompositeOperation = 'destination-out';     // faixa de poeira escura no meio
    for (let i = 0; i < 160; i++) {
      const u = r(), p = P(u), s = 30 + r() * 60, j = (r() - 0.5) * 50;
      const g = c.createRadialGradient(p.x, p.y + j, 0, p.x, p.y + j, s);
      g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(p.x - s, p.y + j - s, s * 2, s * 2);
    }
  }

  // ---------- montanhas e pinheiros ----------
  function cordilheira(seed, base, amp, pico) {
    const r = rng(seed), ondas = [];
    for (let i = 0; i < 6; i++) ondas.push({ k: (0.0015 + r() * 0.006) * (i + 1) * 0.7, f: r() * TAU, a: amp / (i + 1.3) });
    const pts = [];
    for (let x = -40; x <= W + 40; x += 8) {
      let y = base;
      for (const o of ondas) y -= Math.sin(x * o.k + o.f) * o.a;
      y -= Math.max(0, Math.sin(x * 0.0021 + seed)) * pico;
      pts.push([x, y]);
    }
    return pts;
  }
  const serras = [
    { pts: cordilheira(3, HOR - 140, 60, 120), cor: '#232a5e', borda: 0.55, par: 0.55 },
    { pts: cordilheira(8, HOR - 70, 45, 70), cor: '#161b46', borda: 0.35, par: 0.75 },
    { pts: cordilheira(13, HOR - 22, 18, 14), cor: '#11133a', borda: 0.2, par: 0.9 },
  ];
  const pinheiros = [];
  { const r = rng(42); let x = -20;
    while (x < W + 30) {
      const longe = x > 1250 && x < 1520;       // clareira da cabana
      if (!longe) pinheiros.push({ x, h: 40 + r() * 85 + (x < 300 || x > 1650 ? 40 : 0), w: 0.32 + r() * 0.12 });
      x += 14 + r() * 26;
    } }
  const CABANA = { x: 1385, y: HOR - 2, w: 120, h: 62 };

  // ---------- aurora ----------
  let faixa = null, faixaV1 = null;
  function fazFaixaV1() {            // cores da 1ª versão (roxa demais)
    faixaV1 = document.createElement('canvas'); faixaV1.width = 4; faixaV1.height = 256;
    const c = faixaV1.getContext('2d'), g = c.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0, 'rgba(140,255,190,0)'); g.addColorStop(0.06, 'rgba(150,255,195,1)');
    g.addColorStop(0.3, 'rgba(70,230,170,0.75)'); g.addColorStop(0.62, 'rgba(120,150,230,0.35)');
    g.addColorStop(0.85, 'rgba(210,100,210,0.22)'); g.addColorStop(1, 'rgba(210,100,210,0)');
    c.fillStyle = g; c.fillRect(0, 0, 4, 256);
  }
  function fazFaixa() {
    faixa = document.createElement('canvas'); faixa.width = 4; faixa.height = 256;
    const c = faixa.getContext('2d'), g = c.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0, 'rgba(140,255,190,0)');
    g.addColorStop(0.05, 'rgba(170,255,200,1)');
    g.addColorStop(0.28, 'rgba(60,240,150,0.85)');
    g.addColorStop(0.55, 'rgba(50,200,160,0.4)');
    g.addColorStop(0.78, 'rgba(200,90,200,0.28)');
    g.addColorStop(1, 'rgba(210,100,210,0)');
    c.fillStyle = g; c.fillRect(0, 0, 4, 256);
  }
  const cortinas = [
    { y0: 0.30 * H, h: 300, k1: 0.0021, k2: 0.0057, a: 70, v1: 0.22, v2: 0.31, f: 0.4, i: 1.0 },
    { y0: 0.22 * H, h: 260, k1: 0.0016, k2: 0.0049, a: 55, v1: -0.15, v2: 0.42, f: 2.1, i: 0.75 },
    { y0: 0.38 * H, h: 180, k1: 0.0029, k2: 0.0071, a: 40, v1: 0.33, v2: -0.27, f: 4.0, i: 0.55 },
  ];

  // ---------- vaga-lumes ----------
  const lumes = [];
  { const r = rng(5);
    for (let i = 0; i < 46; i++) lumes.push({ x: r() * W, y: HOR + 30 + Math.pow(r(), 0.8) * (H - HOR - 40), f1: 0.15 + r() * 0.3, f2: 0.4 + r() * 0.5, p1: r() * TAU, p2: r() * TAU, fb: 0.35 + r() * 0.7, pb: r() * TAU, s: 0.7 + r() * 0.8 }); }

  // ---------- grão de filme ----------
  const graos = [];
  function fazGrao() {
    const r = rng(1);
    for (let k = 0; k < 4; k++) {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const x = c.getContext('2d'), d = x.createImageData(256, 256);
      for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      x.putImageData(d, 0, 0); graos.push(c);
    }
  }

  const cache = new Map();
  function offscreen(w, h) {
    const k = w + 'x' + h;
    if (!cache.has(k)) { const c = document.createElement('canvas'); c.width = w; c.height = h; cache.set(k, c); }
    return cache.get(k);
  }

  // ================= desenho =================
  function ceu(c, o, dy) {
    const g = c.createLinearGradient(0, -0.5 * H + dy * 0.3, 0, HOR + dy);
    if (o.sky === 'flat') {
      g.addColorStop(0, '#000000'); g.addColorStop(1, '#1b3a8f');
    } else {
      g.addColorStop(0, '#02041a'); g.addColorStop(0.45, '#081040'); g.addColorStop(0.75, '#1c2464');
      g.addColorStop(0.9, '#3d3577'); g.addColorStop(1, '#78507e');
    }
    c.fillStyle = g; c.fillRect(0, -10, W, H + 20);
    const chao = c.createLinearGradient(0, HOR + dy, 0, H);       // abaixo do horizonte: escuro
    chao.addColorStop(0, '#191a45'); chao.addColorStop(1, '#05061a');
    c.fillStyle = chao; c.fillRect(0, HOR + dy, W, H);
    if (o.sky !== 'flat') {   // brilho quente no horizonte
      const q = c.createLinearGradient(0, HOR + dy - 170, 0, HOR + dy);
      q.addColorStop(0, 'rgba(240,150,110,0)'); q.addColorStop(1, `rgba(240,150,110,${0.32 * (o.warm ?? 1)})`);
      c.fillStyle = q; c.fillRect(0, HOR + dy - 170, W, 170);
    }
  }

  function desenhaEstrelas(c, o, dy) {
    const t = o.t, n = Math.floor(estrelas.length * (o.stars ?? 1));
    for (let i = 0; i < n; i++) {
      const s = estrelas[i];
      let a = s.a;
      if (o.sync) a *= 0.5 + 0.5 * Math.sin(t * 5.2);                 // o bug: todas juntas
      else if (s.pisca) a *= 0.55 + 0.45 * Math.sin(t * s.vel + s.fase); // a correção: ritmo próprio
      else a *= 0.9 + 0.1 * Math.sin(t * s.vel * 0.5 + s.fase);
      const y = s.y + dy * 0.3;
      if (y < -4 || y > HOR + dy) continue;
      c.fillStyle = `rgba(${s.cor},${a})`;
      c.fillRect(s.x - s.r / 2, y - s.r / 2, s.r, s.r);
    }
    if ((o.stars ?? 1) < 0.99) return;
    for (const s of herois) {
      const y = s.y + dy * 0.3; if (y > HOR + dy - 40) continue;
      let a = o.sync ? 0.5 + 0.5 * Math.sin(t * 5.2) : 0.75 + 0.25 * Math.sin(t * s.vel + s.fase);
      const L = s.r * (7 + 3 * a);
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(s.x, y, 0, s.x, y, s.r * 5);
      g.addColorStop(0, `rgba(220,230,255,${0.55 * a})`); g.addColorStop(1, 'rgba(220,230,255,0)');
      c.fillStyle = g; c.fillRect(s.x - s.r * 5, y - s.r * 5, s.r * 10, s.r * 10);
      c.fillStyle = `rgba(235,240,255,${0.7 * a})`;
      c.beginPath(); c.moveTo(s.x - L, y); c.lineTo(s.x, y - 0.8); c.lineTo(s.x + L, y); c.lineTo(s.x, y + 0.8); c.fill();
      c.beginPath(); c.moveTo(s.x, y - L); c.lineTo(s.x + 0.8, y); c.lineTo(s.x, y + L); c.lineTo(s.x - 0.8, y); c.fill();
      c.globalCompositeOperation = 'source-over';
    }
  }

  function desenhaAurora(c, o, dy) {
    const t = o.t, forca = o.aurora ?? 1;
    if (forca <= 0) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    if (o.auroraMode === 'flat') {          // o "antes": uma faixa sólida, parada
      const g = c.createLinearGradient(0, 0.18 * H + dy * 0.5, 0, 0.42 * H + dy * 0.5);
      g.addColorStop(0, 'rgba(210,100,210,0.55)'); g.addColorStop(1, 'rgba(80,240,170,0.6)');
      c.fillStyle = g; c.fillRect(0, 0.18 * H + dy * 0.5, W, 0.24 * H);
      c.restore(); return;
    }
    if (o.auroraV1) {                 // 1ª versão real: colunas sobrepostas, raios regulares, sem desfoque
      for (const k of cortinas) for (let x = -20; x < W + 20; x += 5) {
        const base = k.y0 + dy * 0.5 + Math.sin(x * k.k1 + t * k.v1 + k.f) * k.a + Math.sin(x * k.k2 - t * k.v2) * k.a * 0.45;
        const i1 = 0.5 + 0.5 * Math.sin(x * 0.0043 + t * 0.21 + k.f * 2), i2 = 0.5 + 0.5 * Math.sin(x * 0.0111 - t * 0.37 + k.f);
        const I = Math.pow(i1 * (0.4 + 0.6 * i2), 1.6) * Math.max(0, Math.min(1, x / 300, (W - x) / 300)) * k.i;
        const h = k.h * (0.75 + 0.25 * Math.sin(x * 0.09 + t * 1.3 + k.f) * Math.sin(x * 0.023 - t * 0.5));
        c.globalAlpha = Math.min(1, I * 0.42 * forca); c.drawImage(faixaV1, x, base - h, 6.5, h + 18);
      }
      c.restore(); return;
    }
    const A = offscreen(Math.round(W / 4), Math.round(H / 4) + 1), a = A.getContext('2d');
    a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, A.width, A.height);
    a.setTransform(0.25, 0, 0, 0.25, 0, 0); a.globalCompositeOperation = 'lighter';
    const passo = 4;
    for (const k of cortinas) {
      for (let x = -20; x < W + 20; x += passo) {
        const base = k.y0 + dy * 0.5 + Math.sin(x * k.k1 + t * k.v1 + k.f) * k.a + Math.sin(x * k.k2 - t * k.v2) * k.a * 0.45;
        let i1 = 0.5 + 0.5 * Math.sin(x * 0.0043 + t * 0.21 + k.f * 2);
        let i2 = 0.5 + 0.5 * Math.sin(x * 0.0111 - t * 0.37 + k.f);
        const borda = Math.min(1, x / 300, (W - x) / 300);
        let I = Math.pow(i1 * (0.4 + 0.6 * i2), 1.6) * Math.max(0, borda) * k.i;
        const raio = 0.82 + 0.1 * Math.sin(x * 0.031 + t * 0.9 + k.f) + 0.08 * Math.sin(x * 0.0137 - t * 0.5 + k.f * 3);
        const h = k.h * raio;
        a.globalAlpha = Math.min(1, I * 0.55 * forca);
        a.drawImage(faixa, x, base - h, passo + 0.4, h + 18);
      }
    }
    c.filter = 'blur(2.5px)'; c.drawImage(A, 0, 0, W, A.height * 4); c.filter = 'none';
    c.globalAlpha = 0.55; c.drawImage(A, 0, 0, W, A.height * 4); c.globalAlpha = 1;
    c.restore();
  }

  function desenhaCadente(c, o, dy) {
    for (const t0 of (o.shooting || [])) {
      const u = (o.t - t0) / 0.9; if (u < 0 || u > 1) continue;
      const x0 = 420, y0 = 90 + dy * 0.3, dx = 520, dyy = 230;
      const hx = x0 + dx * u, hy = y0 + dyy * u, a = Math.sin(u * Math.PI);
      const g = c.createLinearGradient(hx, hy, hx - dx * 0.35, hy - dyy * 0.35);
      g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.strokeStyle = g; c.lineWidth = 2.2; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - dx * 0.35, hy - dyy * 0.35); c.stroke();
    }
  }

  function desenhaTerra(c, o, dy) {
    const t = o.t, au = (o.aurora ?? 1) * (o.auroraMode === 'flat' ? 0 : 1);
    for (const s of serras) {
      const yy = dy * s.par + dy * (1 - s.par);  // montanhas acompanham a câmera
      c.fillStyle = s.cor; c.beginPath(); c.moveTo(-40, HOR + dy + 4);
      for (const [x, y] of s.pts) c.lineTo(x, y + yy);
      c.lineTo(W + 40, HOR + dy + 4); c.fill();
      if (au > 0) {   // a aurora acende a borda das montanhas
        c.strokeStyle = `rgba(120,255,190,${0.18 * s.borda * au * (0.8 + 0.2 * Math.sin(t * 0.4))})`;
        c.lineWidth = 2; c.beginPath();
        s.pts.forEach(([x, y], i) => i ? c.lineTo(x, y + yy) : c.moveTo(x, y + yy)); c.stroke();
      }
      // névoa entre as camadas
      const n = c.createLinearGradient(0, HOR + dy - 120, 0, HOR + dy);
      n.addColorStop(0, 'rgba(90,80,150,0)'); n.addColorStop(1, `rgba(110,90,160,${0.16 * s.borda + 0.05})`);
      c.fillStyle = n; c.fillRect(0, HOR + dy - 120, W, 122);
    }
    // pinheiros da margem
    c.fillStyle = '#070920';
    for (const p of pinheiros) {
      const bx = p.x, by = HOR + dy + 2, w = p.h * p.w;
      c.beginPath(); c.moveTo(bx, by - p.h);
      for (let k = 1; k <= 4; k++) { const yk = by - p.h + p.h * k / 4.2; c.lineTo(bx + w * k / 4, yk); c.lineTo(bx + w * k / 9, yk - 3); }
      for (let k = 4; k >= 1; k--) { const yk = by - p.h + p.h * k / 4.2; c.lineTo(bx - w * k / 9, yk - 3); c.lineTo(bx - w * k / 4, yk); }
      c.closePath(); c.fill(); c.fillRect(bx - 2, by - 8, 4, 10);
    }
    c.fillRect(0, HOR + dy - 6, W, 8);
    // cabana com janela acesa
    const C = CABANA, cy = C.y + dy;
    c.fillStyle = '#080a22';
    c.beginPath(); c.moveTo(C.x - 8, cy - C.h * 0.55); c.lineTo(C.x + C.w / 2, cy - C.h); c.lineTo(C.x + C.w + 8, cy - C.h * 0.55); c.fill();
    c.fillRect(C.x, cy - C.h * 0.56, C.w, C.h * 0.56);
    c.fillRect(C.x + C.w * 0.72, cy - C.h * 1.02, 10, 22);
    const luz = 0.85 + 0.15 * Math.sin(t * 3.1) * Math.sin(t * 1.7);
    c.fillStyle = `rgba(255,196,110,${luz})`;
    c.fillRect(C.x + 22, cy - C.h * 0.4, 20, 16); c.fillRect(C.x + 70, cy - C.h * 0.4, 20, 16);
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(C.x + 56, cy - 18, 0, C.x + 56, cy - 18, 110);
    g.addColorStop(0, `rgba(255,170,90,${0.28 * luz})`); g.addColorStop(1, 'rgba(255,170,90,0)');
    c.fillStyle = g; c.fillRect(C.x - 60, cy - 130, 240, 240);
    c.globalCompositeOperation = 'source-over';
  }

  function desenhaLago(c, up, o, dy, esc) {
    const t = o.t, hor = HOR + dy, modo = o.lake;
    const escuro = o.lakeDark ?? (modo === 'ripple' ? 1 : 0);
    for (let y = hor; y < H + 2; y += 2) {
      const d = y - hor;
      const sy = 2 * hor - y;                 // linha espelhada
      let off = 0;
      if (modo === 'ripple') {
        const amp = (1.2 + d * 0.045) * (o.ripple ?? 1);
        off = (Math.sin(y * 0.55 + t * 1.9) + 0.6 * Math.sin(y * 0.21 - t * 1.3) + 0.35 * Math.sin(y * 1.7 + t * 3.1)) * amp;
      }
      if (sy < 0) continue;
      c.drawImage(up, 0, Math.max(0, sy * esc), up.width, 2 * esc, off, y, W, 2.2);
    }
    if (escuro > 0) {
      const g = c.createLinearGradient(0, hor, 0, H);
      g.addColorStop(0, `rgba(4,6,24,${0.18 * escuro})`); g.addColorStop(1, `rgba(2,3,14,${0.55 * escuro})`);
      c.fillStyle = g; c.fillRect(0, hor, W, H - hor);
    }
    if (modo === 'ripple') {   // brilhos finos na superfície
      const r = rng(Math.floor(t * 6));
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 70; i++) {
        const y = hor + 6 + Math.pow(r(), 1.4) * (H - hor), x = r() * W, l = 10 + r() * 60;
        c.fillStyle = `rgba(170,200,255,${0.05 + r() * 0.07})`; c.fillRect(x, y, l, 1.2);
      }
      c.globalCompositeOperation = 'source-over';
    }
    c.fillStyle = 'rgba(160,180,255,0.10)'; c.fillRect(0, hor, W, 1.5);
  }

  function desenhaFrente(c, o, dy) {
    const t = o.t;
    // capim escuro nos cantos, balançando
    c.fillStyle = '#04051a';
    const lados = [[0, 360, 1], [W, 300, -1]];
    for (const [x0, larg, dir] of lados) {
      const r = rng(x0 + 3);
      for (let i = 0; i < 90; i++) {
        const bx = x0 + dir * r() * larg, alt = 40 + r() * 170 * (1 - Math.abs(bx - x0) / larg * 0.7);
        const sw = Math.sin(t * 0.9 + bx * 0.01) * 10 + Math.sin(t * 2.3 + i) * 3;
        c.beginPath(); c.moveTo(bx - 3, H + 2); c.quadraticCurveTo(bx + sw * 0.4, H - alt * 0.5, bx + sw, H - alt); c.quadraticCurveTo(bx + sw * 0.4 + 2, H - alt * 0.5, bx + 3, H + 2); c.fill();
      }
    }
  }

  function desenhaLumes(c, o, dy) {
    const t = o.t, f = o.fireflies ?? 1; if (f <= 0) return;
    c.globalCompositeOperation = 'lighter';
    for (const l of lumes) {
      if (o.fireflyMode === 'dust') {
        const x = l.x + Math.sin(t * 3 + l.p1) * 3, y = l.y + dy + Math.cos(t * 2.6 + l.p2) * 3;
        c.fillStyle = `rgba(255,240,170,${0.55 * f})`; c.fillRect(x, y, 3, 3); continue;
      }
      const x = l.x + Math.sin(t * l.f1 + l.p1) * 60 + Math.sin(t * l.f2 + l.p2) * 18;
      const y = l.y + dy + Math.sin(t * l.f1 * 0.8 + l.p2) * 26 + Math.cos(t * l.f2 * 1.3 + l.p1) * 9;
      const b = Math.pow(0.5 + 0.5 * Math.sin(t * l.fb + l.pb), 2.4) * f;   // acende devagar, como respiração
      if (b < 0.02) continue;
      const R2 = (o.lumeV1 ? 26 : 17) * l.s;
      const g = c.createRadialGradient(x, y, 0, x, y, R2);
      if (o.lumeV1) { g.addColorStop(0, `rgba(235,255,160,${0.9 * b})`); g.addColorStop(0.18, `rgba(210,255,120,${0.35 * b})`); }
      else { g.addColorStop(0, `rgba(250,255,190,${b})`); g.addColorStop(0.12, `rgba(225,255,130,${0.75 * b})`); g.addColorStop(0.35, `rgba(200,255,110,${0.18 * b})`); } g.addColorStop(1, 'rgba(200,255,120,0)');
      c.fillStyle = g; c.fillRect(x - R2, y - R2, R2 * 2, R2 * 2);
    }
    c.globalCompositeOperation = 'source-over';
  }

  function draw(canvas, o) {
    if (!via) { fazVia(); fazFaixa(); fazFaixaV1(); fazGrao(); }
    const c = canvas.getContext('2d'), esc = canvas.width / W;
    const dy = (o.cam ?? 0) * 260;            // câmera subindo: o chão desce
    // 1) parte de cima num canvas separado (é ele que o lago reflete)
    const up = offscreen(canvas.width, canvas.height), u = up.getContext('2d');
    u.setTransform(esc, 0, 0, esc, 0, 0);
    ceu(u, o, dy);
    if ((o.milky ?? 1) > 0) { u.globalAlpha = (o.milky ?? 1) * 0.6; u.drawImage(via, 0, -0.45 * H + dy * 0.3); u.globalAlpha = 1; }
    if ((o.stars ?? 1) > 0) desenhaEstrelas(u, o, dy);
    desenhaAurora(u, o, dy);
    desenhaCadente(u, o, dy);
    if (o.ground !== false) desenhaTerra(u, o, dy);
    // 2) compõe
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(up, 0, 0);
    c.setTransform(esc, 0, 0, esc, 0, 0);
    if (o.lake && o.lake !== 'none') desenhaLago(c, up, o, dy, esc);
    if (o.front !== false && o.lake && o.lake !== 'none') desenhaFrente(c, o, dy);
    desenhaLumes(c, o, dy);
    // 3) vinheta + grão
    const v = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,0.5)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    if (o.grain !== false) {
      c.globalAlpha = 0.045; c.globalCompositeOperation = 'overlay';
      const gp = c.createPattern(graos[Math.floor(o.t * 24) % 4], 'repeat'); c.fillStyle = gp; c.fillRect(0, 0, W, H);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  }

  return { draw, W, H, HOR };
})();
