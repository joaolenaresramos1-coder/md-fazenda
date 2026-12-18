// jogo.js: "Vagalumes", um jogo de plataforma 2D feito só com código (canvas, sem imagens).
// Uma raposa atravessa uma floresta à noite, sob a lua, pegando vagalumes até chegar na toca.
// Tudo é desenhado por código e é determinístico: o mesmo (tempo, estado) dá sempre o mesmo quadro.
// Camadas (de trás pra frente, com a velocidade da câmera em cada uma):
//   1 céu, estrelas e lua (fixos)   2 montanhas (0,08 e 0,16)   3 pinheiros longe (0,3)
//   4 árvores do meio (0,55)        5 o chão do jogo (1)          6 mato de primeiro plano, desfocado (1,35)
//   entre elas: névoa; por cima: raios da lua, brilho (bloom), grão e vinheta.
// Uso: Jogo.draw(canvas, { t, camX, raposa: {x, y, vx, vy, noChao, fase}, pegos: Set, ... })
const Jogo = (() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

  // ---------- ruído ----------
  const PERM = new Uint8Array(512), VAL = new Float32Array(256);
  { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
    for (let i = 0; i < 256; i++) VAL[i] = r(); }
  function vn(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), X = xi & 255, Y = yi & 255;
    const a = VAL[PERM[PERM[X] + Y]], b = VAL[PERM[PERM[X + 1] + Y]], c = VAL[PERM[PERM[X] + Y + 1]], d = VAL[PERM[PERM[X + 1] + Y + 1]];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct = 5) { let s = 0, a = 0.5, n = 0;
    for (let i = 0; i < oct; i++) { s += a * vn(x, y); n += a; const nx = x * 1.6 - y * 1.2 + 17.3; y = x * 1.2 + y * 1.6 + 9.1; x = nx; a *= 0.5; }
    return s / n; }
  const off = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  // ---------- paleta: azul-petróleo da noite + laranja quente (raposa e vagalumes) ----------
  const COR = {
    ceuAlto: [7, 16, 30], ceuMeio: [16, 42, 58], horizonte: [44, 86, 96], lua: [246, 238, 212],
    monte1: [38, 74, 88], monte2: [28, 58, 72], pinho: [20, 46, 58], arvore: [12, 30, 40],
    terra: [16, 26, 30], capim: [38, 84, 74], pontaCapim: [128, 186, 168], frente: [5, 12, 16],
    nevoa: [96, 150, 160], luzLua: [196, 232, 236], vagalume: [255, 196, 92], raposa: [226, 112, 38],
  };
  const LUA = { x: 905, y: 150, r: 52 };      // na tela de 1280×720

  // ---------- o nível (coordenadas do mundo, 720 de altura) ----------
  // chão: [x, y do topo, largura]   pedras: plataformas soltas [x, y, largura]   água nos buracos
  const CHAO = [[-400, 560, 1380], [1180, 560, 720], [1900, 500, 400], [2480, 560, 720], [3200, 520, 800], [4300, 560, 1300]];
  const PEDRAS = [[1050, 474, 120], [2350, 420, 110], [2640, 446, 140], [2860, 340, 130], [4070, 456, 110], [4200, 396, 96]];
  const VAGALUMES = [[620, 500], [760, 470], [960, 405], [1110, 410], [1260, 470], [1520, 500], [1980, 440], [2200, 430],
    [2405, 360], [2700, 385], [2925, 280], [3100, 470], [3420, 455], [3700, 440], [4120, 395], [4245, 335], [4500, 490], [4700, 470]];
  const TOCA = { x: 5000, y: 560 };
  const COGUMELOS = [[340, 560], [880, 560], [1330, 560], [1980, 500], [2560, 560], [3300, 520], [3880, 520], [4420, 560]];
  const LARGURA = 5600;

  // ---------- física (unidades: px do mundo e segundos) ----------
  const FIS = { gravidade: 2200, quedaMax: 900, corrida: 280, acel: 2000, atrito: 2400, pulo: 760, corte: 0.45, coyote: 0.1, buffer: 0.12, w: 54, h: 34 };
  const solidos = () => [...CHAO.map(([x, y, w]) => [x, y, w, 720 - y]), ...PEDRAS.map(([x, y, w]) => [x, y, w, 26])];
  const aguaY = 612;

  // simula a raposa com uma lista de teclas no tempo: [[t0, t1, 'dir'|'esq'|'pulo'], ...]; passo fixo de 1/120 s
  function simula(teclas, ate, ini = { x: 200, y: 560 }) {
    const dt = 1 / 120, S = solidos(), n = Math.ceil(ate / dt), out = new Array(n + 1);
    let x = ini.x, y = ini.y, vx = 0, vy = 0, noChao = true, coy = 0, buf = 0, pulando = false, fase = 0, pegos = [], morreu = 0;
    const segura = (t, k) => teclas.some(([a, b, kk]) => kk === k && t >= a && t < b);
    const apertou = (t, k) => teclas.some(([a, , kk]) => kk === k && t >= a && t < a + dt);
    for (let i = 0; i <= n; i++) {
      const t = i * dt;
      const dir = (segura(t, 'dir') ? 1 : 0) - (segura(t, 'esq') ? 1 : 0);
      if (dir) vx = clamp(vx + dir * FIS.acel * dt, -FIS.corrida, FIS.corrida);
      else vx = Math.sign(vx) * Math.max(0, Math.abs(vx) - FIS.atrito * dt);
      if (apertou(t, 'pulo')) buf = FIS.buffer; else buf = Math.max(0, buf - dt);
      coy = noChao ? FIS.coyote : Math.max(0, coy - dt);
      if (buf > 0 && coy > 0) { vy = -FIS.pulo; buf = 0; coy = 0; noChao = false; pulando = true; }
      if (pulando && vy < 0 && !segura(t, 'pulo')) { vy *= FIS.corte; pulando = false; }
      vy = Math.min(FIS.quedaMax, vy + FIS.gravidade * dt);
      // move em x e resolve colisão
      x += vx * dt;
      for (const [rx, ry, rw, rh] of S) if (x + FIS.w / 2 > rx && x - FIS.w / 2 < rx + rw && y > ry + 1 && y - FIS.h < ry + rh) { x = vx > 0 ? rx - FIS.w / 2 : rx + rw + FIS.w / 2; vx = 0; }
      // move em y
      const yAnt = y; y += vy * dt; noChao = false;
      for (const [rx, ry, rw, rh] of S) if (x + FIS.w / 2 > rx && x - FIS.w / 2 < rx + rw) {
        if (vy >= 0 && yAnt <= ry + 0.5 && y >= ry) { y = ry; vy = 0; noChao = true; pulando = false; }
        else if (vy < 0 && yAnt - FIS.h >= ry + rh && y - FIS.h < ry + rh) { y = ry + rh + FIS.h; vy = 0; }
      }
      if (y > aguaY + 30) { x = ini.x; y = ini.y; vx = vy = 0; morreu++; }       // caiu na água: volta pro começo
      if (noChao) fase += Math.abs(vx) * dt / 70;
      VAGALUMES.forEach(([fx, fy], k) => { if (!pegos.includes(k) && Math.hypot(fx - x, fy - (y - 20)) < 46) pegos = [...pegos, k]; });
      out[i] = { t, x, y, vx, vy, noChao, fase, pegos, morreu };
    }
    return out;
  }

  // ---------- céu ----------
  function ceu(c, t) {
    const g = c.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, rgb(COR.ceuAlto)); g.addColorStop(0.45, rgb(COR.ceuMeio)); g.addColorStop(0.8, rgb(COR.horizonte)); g.addColorStop(1, rgb(COR.horizonte));
    c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
    // estrelas: cada uma pisca no seu ritmo
    for (let i = 0; i < 260; i++) {
      const x = hash(i, 1) * 1280, y = Math.pow(hash(i, 2), 1.6) * 430, b = hash(i, 3);
      const pis = 0.55 + 0.45 * Math.sin(t * (0.8 + b * 2.4) + i);
      const dl = Math.hypot(x - LUA.x, y - LUA.y); if (dl < 90) continue;
      c.fillStyle = rgb([220, 236, 245], (0.25 + 0.6 * b) * pis * smooth(60, 200, dl));
      const r = b > 0.93 ? 1.6 : 0.8 + b * 0.5; c.fillRect(x - r / 2, y - r / 2, r, r);
      if (b > 0.97) { c.fillStyle = rgb([220, 236, 245], 0.18 * pis); c.fillRect(x - 5, y - 0.4, 10, 0.8); c.fillRect(x - 0.4, y - 5, 0.8, 10); }
    }
    // nuvens finas, andando devagar
    c.save(); c.globalAlpha = 0.5;
    for (let k = 0; k < 4; k++) {
      const y = 90 + k * 55, dx = (t * (4 + k * 2) + k * 300) % 1700 - 200;
      for (let j = 0; j < 9; j++) { const x = dx + j * 38 + hash(k, j) * 20, r = 30 + hash(j, k) * 40;
        const gg = c.createRadialGradient(x, y + hash(j, k + 5) * 10, 0, x, y, r * 1.6); gg.addColorStop(0, rgb([90, 130, 150], 0.10)); gg.addColorStop(1, rgb([90, 130, 150], 0));
        c.fillStyle = gg; c.fillRect(x - r * 2, y - r, r * 4, r * 2); }
    }
    c.restore();
    // halo e lua
    let h = c.createRadialGradient(LUA.x, LUA.y, 0, LUA.x, LUA.y, 420);
    h.addColorStop(0, rgb([200, 230, 235], 0.30)); h.addColorStop(0.25, rgb([140, 190, 200], 0.12)); h.addColorStop(1, rgb([60, 110, 130], 0));
    c.fillStyle = h; c.fillRect(0, 0, 1280, 720);
    h = c.createRadialGradient(LUA.x, LUA.y, LUA.r * 0.9, LUA.x, LUA.y, LUA.r * 2.2);
    h.addColorStop(0, rgb([235, 245, 240], 0.45)); h.addColorStop(1, rgb([235, 245, 240], 0));
    c.fillStyle = h; c.beginPath(); c.arc(LUA.x, LUA.y, LUA.r * 2.2, 0, TAU); c.fill();
    c.fillStyle = rgb(COR.lua); c.beginPath(); c.arc(LUA.x, LUA.y, LUA.r, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(LUA.x, LUA.y, LUA.r, 0, TAU); c.clip();
    for (let i = 0; i < 14; i++) { const a = hash(i, 9) * TAU, d = Math.sqrt(hash(i, 8)) * LUA.r * 0.85, r = 3 + hash(i, 7) * 11;
      c.fillStyle = rgb([190, 182, 160], 0.22 + hash(i, 6) * 0.2); c.beginPath(); c.arc(LUA.x + Math.cos(a) * d, LUA.y + Math.sin(a) * d, r, 0, TAU); c.fill(); }
    const s = c.createRadialGradient(LUA.x - 16, LUA.y - 18, 4, LUA.x, LUA.y, LUA.r); s.addColorStop(0, 'rgba(255,255,250,0.2)'); s.addColorStop(1, 'rgba(120,120,110,0.18)');
    c.fillStyle = s; c.fillRect(LUA.x - LUA.r, LUA.y - LUA.r, LUA.r * 2, LUA.r * 2);
    c.restore();
  }

  // ---------- montanhas: perfil por ruído, cor puxada pro céu (perspectiva atmosférica) ----------
  function montanha(c, cam, base, alt, esc, cor, seed, aresta) {
    c.beginPath(); c.moveTo(-10, 720);
    const pts = [];
    for (let sx = -10; sx <= 1290; sx += 6) { const wx = sx + cam; const y = base - alt * Math.pow(fbm(wx * esc + seed, seed, 5), 1.6) * 1.9; pts.push([sx, y]); c.lineTo(sx, y); }
    c.lineTo(1290, 720); c.closePath();
    const g = c.createLinearGradient(0, base - alt, 0, 720); g.addColorStop(0, rgb(cor)); g.addColorStop(1, rgb(mixc(cor, COR.horizonte, 0.55)));
    c.fillStyle = g; c.fill();
    if (aresta) { c.strokeStyle = rgb(COR.luzLua, aresta); c.lineWidth = 1.2; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
  }
  function nevoa(c, y, alt, a, t, vel, seed) {
    const g = c.createLinearGradient(0, y - alt, 0, y + alt);
    g.addColorStop(0, rgb(COR.nevoa, 0)); g.addColorStop(0.5, rgb(COR.nevoa, a)); g.addColorStop(1, rgb(COR.nevoa, 0));
    c.fillStyle = g; c.fillRect(0, y - alt, 1280, alt * 2);
    c.save(); c.globalAlpha = a * 0.9;
    for (let i = 0; i < 14; i++) { const x = ((i * 110 + t * vel + seed * 50) % 1500) - 110, yy = y + (hash(i, seed) - 0.5) * alt, r = 60 + hash(i, seed + 1) * 90;
      const gg = c.createRadialGradient(x, yy, 0, x, yy, r); gg.addColorStop(0, rgb(COR.nevoa, 0.35)); gg.addColorStop(1, rgb(COR.nevoa, 0));
      c.fillStyle = gg; c.fillRect(x - r, yy - r, r * 2, r * 2); }
    c.restore();
  }

  // ---------- pinheiros ----------
  function pinheiro(c, x, base, alt, larg, cor, seed, aresta) {
    const camadas = 6 + ((hash(seed, 1) * 3) | 0);
    c.fillStyle = rgb(cor); c.fillRect(x - larg * 0.04, base - alt * 0.15, larg * 0.08, alt * 0.2);
    for (let k = 0; k < camadas; k++) {
      const f = k / camadas, y0 = base - alt * 0.12 - f * alt * 0.8, w = larg * (1 - f * 0.85) * (0.9 + hash(seed, k) * 0.2), h = alt * 0.26;
      c.beginPath(); c.moveTo(x - w / 2, y0); c.quadraticCurveTo(x - w * 0.2, y0 - h * 0.45, x + (hash(seed, k + 9) - 0.5) * 3, y0 - h);
      c.quadraticCurveTo(x + w * 0.2, y0 - h * 0.45, x + w / 2, y0);
      // franja de baixo serrilhada
      for (let j = 6; j >= 0; j--) c.lineTo(x - w / 2 + w * j / 6, y0 + (j % 2 ? 4 : 0) * (alt / 200));
      c.closePath(); c.fill();
      if (aresta) { c.strokeStyle = rgb(COR.luzLua, aresta); c.lineWidth = 1; c.beginPath(); c.moveTo(x + (hash(seed, k + 9) - 0.5) * 3, y0 - h); c.quadraticCurveTo(x + w * 0.2, y0 - h * 0.45, x + w / 2, y0); c.stroke(); c.fillStyle = rgb(cor); }
    }
  }
  function pinheiros(c, cam, base, esp, altMin, altMax, cor, seed, aresta) {
    const i0 = Math.floor((cam - 200) / esp), i1 = Math.ceil((cam + 1480) / esp);
    for (let i = i0; i <= i1; i++) { const x = i * esp + hash(i, seed) * esp * 0.8 - cam, alt = mix(altMin, altMax, hash(i, seed + 1));
      pinheiro(c, x, base + hash(i, seed + 2) * 30, alt, alt * 0.42, cor, i * 13 + seed, aresta); }
  }

  // ---------- árvores do meio: tronco + copa em tufos, com fio de luz da lua na borda ----------
  function arvore(c, x, base, alt, seed, t) {
    const cor = COR.arvore, luz = rgb(COR.luzLua, 0.28);
    const tw = 16 + hash(seed, 1) * 14;
    c.fillStyle = rgb(cor); c.beginPath(); c.moveTo(x - tw, base); c.quadraticCurveTo(x - tw * 0.4, base - alt * 0.5, x - tw * 0.3, base - alt * 0.85);
    c.lineTo(x + tw * 0.3, base - alt * 0.85); c.quadraticCurveTo(x + tw * 0.4, base - alt * 0.5, x + tw, base); c.fill();
    c.strokeStyle = luz; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + tw * 0.92, base - 4); c.quadraticCurveTo(x + tw * 0.42, base - alt * 0.5, x + tw * 0.3, base - alt * 0.8); c.stroke();
    // galhos
    for (let k = 0; k < 3; k++) { const yy = base - alt * (0.45 + k * 0.13), s = hash(seed, k + 3) > 0.5 ? 1 : -1;
      c.strokeStyle = rgb(cor); c.lineWidth = 5 - k; c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + s * 30, yy - 10, x + s * (55 + k * 10), yy - 30); c.stroke(); }
    // copa: tufos; cada tufo ganha borda clara do lado da lua (cima e direita)
    const sway = Math.sin(t * 0.9 + seed) * 2.5;
    const tufos = [];
    for (let k = 0; k < 11; k++) { const a = hash(seed, k + 10) * TAU, d = Math.sqrt(hash(seed, k + 20)) * alt * 0.22;
      tufos.push([x + Math.cos(a) * d * 1.3 + sway, base - alt * 0.86 + Math.sin(a) * d * 0.8, alt * (0.11 + hash(seed, k + 30) * 0.07)]); }
    c.fillStyle = luz; for (const [tx, ty, r] of tufos) { c.beginPath(); c.arc(tx + 2, ty - 2, r, 0, TAU); c.fill(); }
    c.fillStyle = rgb(cor); for (const [tx, ty, r] of tufos) { c.beginPath(); c.arc(tx - 1, ty + 1, r, 0, TAU); c.fill(); }
    // folhas soltas na borda (textura de copa)
    for (let k = 0; k < 40; k++) { const [tx, ty, r] = tufos[k % tufos.length], a = hash(seed, k + 50) * TAU;
      c.beginPath(); c.ellipse(tx + Math.cos(a) * r, ty + Math.sin(a) * r, 5, 2.4, a, 0, TAU); c.fill(); }
  }
  function arvores(c, cam, t) {
    const esp = 210, i0 = Math.floor((cam - 300) / esp), i1 = Math.ceil((cam + 1580) / esp);
    for (let i = i0; i <= i1; i++) { if (hash(i, 77) < 0.3) continue;
      const x = i * esp + hash(i, 5) * 120 - cam, alt = 300 + hash(i, 7) * 220;
      c.save(); c.translate(x, 0); c.rotate(Math.sin(t * 0.6 + i) * 0.004); c.translate(-x, 0);
      pinheiro(c, x, 640 + hash(i, 6) * 20, alt, alt * 0.36, COR.arvore, i * 7 + 3, 0.32); c.restore(); }
  }

  // ---------- chão do jogo ----------
  function chao(c, cam, t) {
    for (const [x, y, w] of CHAO) desenhaBloco(c, x - cam, y, w, 720 - y + 40, true, x, t);
    for (const [x, y, w] of PEDRAS) desenhaBloco(c, x - cam, y, w, 26, false, x, t);
  }
  function desenhaBloco(c, x, y, w, h, terra, seed, t) {
    if (x > 1300 || x + w < -20) return;
    c.save();
    // corpo: terra escura com pedras; laje: pedra com musgo, fundo arredondado
    c.beginPath();
    if (terra) { c.moveTo(x, y + 4); c.lineTo(x + w, y + 4); c.lineTo(x + w + 6, y + h); c.lineTo(x - 6, y + h); }
    else { c.moveTo(x + 4, y); c.lineTo(x + w - 4, y); c.quadraticCurveTo(x + w + 6, y + h * 0.5, x + w - 14, y + h + 10); c.quadraticCurveTo(x + w * 0.5, y + h + 22, x + 14, y + h + 10); c.quadraticCurveTo(x - 6, y + h * 0.5, x + 4, y); }
    c.closePath();
    const g = c.createLinearGradient(0, y, 0, y + Math.min(h, 160));
    g.addColorStop(0, rgb(terra ? [30, 44, 44] : [52, 62, 66])); g.addColorStop(1, rgb(terra ? COR.terra : [22, 30, 34]));
    c.fillStyle = g; c.fill(); c.clip();
    // pedras na terra
    for (let k = 0; k < 5; k++) { const yy = y + 34 + k * 26 + hash(seed, k + 70) * 8; c.strokeStyle = rgb([8, 14, 16], 0.45); c.lineWidth = 2 + hash(seed, k) * 2;
      c.beginPath(); c.moveTo(x - 6, yy); for (let xx = x; xx <= x + w + 6; xx += 24) c.lineTo(xx, yy + (vn(xx * 0.02 + k * 9, seed * 0.01) - 0.5) * 10); c.stroke(); }
    const n = Math.floor(w / 70);
    for (let i = 0; i < n; i++) { const px = x + hash(seed + i, 1) * w, py = y + 30 + hash(seed + i, 2) * Math.min(h - 30, 120), r = 6 + hash(seed + i, 3) * 10;
      c.fillStyle = rgb([34, 46, 48], 0.85); c.beginPath(); c.ellipse(px, py, r * 1.8, r * 0.8, (hash(seed + i, 4) - 0.5) * 0.4, 0, TAU); c.fill();
      c.fillStyle = rgb(COR.luzLua, 0.07); c.beginPath(); c.ellipse(px + r * 0.4, py - r * 0.35, r * 1.0, r * 0.25, 0, 0, TAU); c.fill(); }
    // raízes
    c.strokeStyle = rgb([10, 18, 20], 0.8); c.lineWidth = 2;
    for (let i = 0; i < w / 120; i++) { const rx = x + hash(seed + i, 11) * w; c.beginPath(); c.moveTo(rx, y + 6); c.bezierCurveTo(rx + 10, y + 30, rx - 14, y + 50, rx + 6, y + 80); c.stroke(); }
    // musgo no topo
    const gm = c.createLinearGradient(0, y, 0, y + 16); gm.addColorStop(0, rgb([46, 96, 82])); gm.addColorStop(1, rgb([46, 96, 82], 0));
    c.fillStyle = gm; c.fillRect(x - 10, y, w + 20, 16);
    c.fillStyle = rgb(COR.luzLua, 0.18); c.fillRect(x - 10, y + 2, w + 20, 2);
    c.restore();
    // capim: folhas uma a uma, balançando com o vento (cada uma no seu tempo)
    const vento = (px) => Math.sin(t * 1.6 + px * 0.012) * 3 + Math.sin(t * 0.7 + px * 0.004) * 4;
    for (let i = 0; i < w / 3.2; i++) {
      const px = x + i * 3.2 + (hash(seed + i, 21) - 0.5) * 3, hh = 8 + hash(seed + i, 22) * 16 * (terra ? 1 : 0.7), vv = vento(px + seed) * (hh / 20);
      const cl = hash(seed + i, 23);
      c.strokeStyle = rgb(mixc(COR.capim, COR.pontaCapim, cl * 0.5)); c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(px, y + 3); c.quadraticCurveTo(px + vv * 0.3, y - hh * 0.5, px + vv + (cl - 0.5) * 6, y - hh); c.stroke();
      if (cl > 0.6) { c.strokeStyle = rgb(COR.pontaCapim, 0.5); c.lineWidth = 1; c.beginPath(); c.moveTo(px + vv * 0.6, y - hh * 0.6); c.lineTo(px + vv + (cl - 0.5) * 6, y - hh); c.stroke(); }
    }
    // florzinhas: haste + 5 pétalas claras, algumas com miolo quente
    for (let i = 0; i < w / 46; i++) { if (hash(seed + i, 31) < 0.35) continue;
      const px = x + 10 + hash(seed + i, 32) * (w - 20), hh = 14 + hash(seed + i, 33) * 14, vv = vento(px + seed) * 0.8, fx = px + vv, fy = y - hh, r = 2.6 + hash(seed + i, 34) * 1.6;
      c.strokeStyle = rgb([40, 80, 70]); c.lineWidth = 1.3; c.beginPath(); c.moveTo(px, y + 3); c.quadraticCurveTo(px + vv * 0.3, y - hh * 0.5, fx, fy); c.stroke();
      const quente = hash(seed + i, 35) < 0.3;
      c.fillStyle = rgb(quente ? [255, 200, 120] : [214, 232, 240], 0.92);
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + i; c.beginPath(); c.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r * 0.8, r * 0.75, 0, TAU); c.fill(); }
      c.fillStyle = rgb(quente ? [200, 90, 40] : [255, 210, 120]); c.beginPath(); c.arc(fx, fy, r * 0.55, 0, TAU); c.fill(); }
  }
  function agua(c, cam, t) {
    // água nos buracos entre os blocos de chão
    for (let k = 0; k < CHAO.length - 1; k++) {
      const a = CHAO[k][0] + CHAO[k][2], b = CHAO[k + 1][0]; if (b - a < 10) continue;
      const x0 = a - cam - 8, x1 = b - cam + 8; if (x0 > 1300 || x1 < -20) continue;
      const g = c.createLinearGradient(0, aguaY, 0, 720); g.addColorStop(0, rgb([24, 52, 62])); g.addColorStop(1, rgb([6, 14, 20]));
      c.fillStyle = g; c.fillRect(x0, aguaY, x1 - x0, 720 - aguaY);
      c.save(); c.beginPath(); c.rect(x0, aguaY, x1 - x0, 720 - aguaY); c.clip();
      // reflexo da lua: traços que tremem
      for (let i = 0; i < 26; i++) { const yy = aguaY + 6 + i * 4.5, larg = (30 - i) * 2.2 * (0.6 + 0.4 * Math.sin(t * 3 + i * 1.7)), cx = (x0 + x1) / 2 + Math.sin(t * 1.3 + i) * 6;
        c.fillStyle = rgb(COR.luzLua, 0.35 * (1 - i / 26)); c.fillRect(cx - larg / 2, yy, larg, 1.6); }
      for (let i = 0; i < 6; i++) { c.strokeStyle = rgb(COR.luzLua, 0.12); c.lineWidth = 1; const yy = aguaY + 3 + i * 9, sx = x0 + ((t * 20 + i * 40) % (x1 - x0));
        c.beginPath(); c.moveTo(sx, yy); c.lineTo(sx + 26, yy); c.stroke(); }
      c.restore();
      c.strokeStyle = rgb(COR.luzLua, 0.35); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, aguaY); c.lineTo(x1, aguaY); c.stroke();
    }
  }
  function cogumelo(c, x, y, t, s, seed) {
    const p = 0.75 + 0.25 * Math.sin(t * 1.8 + seed);
    const g = c.createRadialGradient(x, y - 14 * s, 0, x, y - 14 * s, 60 * s); g.addColorStop(0, rgb([120, 240, 220], 0.28 * p)); g.addColorStop(1, rgb([120, 240, 220], 0));
    c.fillStyle = g; c.fillRect(x - 60 * s, y - 74 * s, 120 * s, 120 * s);
    for (let k = 0; k < 3; k++) { const dx = (k - 1) * 9 * s, hh = (12 + k * 5 - (k === 2 ? 8 : 0)) * s, r = (7 - Math.abs(k - 1) * 2) * s;
      c.fillStyle = rgb([200, 230, 220]); c.fillRect(x + dx - 1.2 * s, y - hh, 2.4 * s, hh);
      c.fillStyle = rgb([110, 225, 205]); c.beginPath(); c.ellipse(x + dx, y - hh, r, r * 0.6, 0, Math.PI, TAU); c.fill();
      c.fillStyle = rgb([230, 255, 250], 0.8 * p); c.beginPath(); c.arc(x + dx - r * 0.3, y - hh - r * 0.3, 1.3 * s, 0, TAU); c.fill(); }
  }
  function vagalume(c, x, y, t, k, a = 1) {
    const by = y + Math.sin(t * 2.2 + k * 1.7) * 6, bx = x + Math.sin(t * 1.3 + k) * 4, p = 0.7 + 0.3 * Math.sin(t * 7 + k * 3);
    const g = c.createRadialGradient(bx, by, 0, bx, by, 46); g.addColorStop(0, rgb(COR.vagalume, 0.7 * p * a)); g.addColorStop(0.25, rgb(COR.vagalume, 0.25 * p * a)); g.addColorStop(1, rgb(COR.vagalume, 0));
    c.fillStyle = g; c.fillRect(bx - 46, by - 46, 92, 92);
    c.fillStyle = rgb([255, 246, 210], a); c.beginPath(); c.arc(bx, by, 4, 0, TAU); c.fill();
    const asa = Math.sin(t * 40 + k) * 0.5 + 0.5;
    c.fillStyle = rgb([220, 235, 240], 0.45 * a); c.beginPath(); c.ellipse(bx - 3, by - 3, 4, 1.6 + asa * 1.5, -0.6, 0, TAU); c.fill(); c.beginPath(); c.ellipse(bx + 3, by - 3, 4, 1.6 + asa * 1.5, 0.6, 0, TAU); c.fill();
  }
  function toca(c, cam, t) {
    const x = TOCA.x - cam, y = TOCA.y; if (x < -400 || x > 1700) return;
    // árvore grande, com a toca entre as raízes; luz quente lá dentro
    // galhos grossos saindo do tronco
    c.strokeStyle = rgb([10, 22, 26]); c.lineCap = 'round';
    for (const [ax, ay, bx, by, cx2, cy2, lw] of [[-40, -380, -200, -470, -400, -520, 26], [50, -400, 120, -470, 190, -480, 20], [0, -420, -60, -560, -120, -680, 34], [-50, -300, -220, -330, -340, -420, 16], [60, -330, 130, -380, 160, -440, 12]]) {
      c.lineWidth = lw; c.beginPath(); c.moveTo(x + ax, y + ay); c.quadraticCurveTo(x + bx, y + by, x + cx2, y + cy2); c.stroke(); }
    // copa: tufos escuros com borda iluminada pela lua (do lado direito, de cima)
    const tufos = [[-420, -520, 110], [-300, -600, 140], [-150, -660, 150], [10, -640, 120], [130, -560, 90], [-360, -430, 80], [190, -470, 60], [-60, -530, 110], [-220, -500, 110]];
    for (const [tx, ty, r] of tufos) { const cx2 = x + tx, cy2 = y + ty + Math.sin(t * 0.7 + tx) * 2;
      c.fillStyle = rgb([12, 26, 30]); c.beginPath();
      for (let a = 0; a <= 24; a++) { const an = a / 24 * TAU, rr = r * (0.82 + 0.18 * vn(Math.cos(an) * 2 + tx, Math.sin(an) * 2 + ty)) * (an > 0 && an < Math.PI ? 0.75 : 1);
        c.lineTo(cx2 + Math.cos(an) * rr * 1.15, cy2 + Math.sin(an) * rr); }
      c.fill();
      c.strokeStyle = rgb(COR.luzLua, 0.22); c.lineWidth = 2.2; c.beginPath(); c.arc(cx2, cy2, r * 0.9, -1.9, -0.5); c.stroke(); }
    // tronco com raízes abertas
    c.fillStyle = rgb([14, 26, 30]);
    c.beginPath(); c.moveTo(x - 230, y + 4); c.bezierCurveTo(x - 150, y - 10, x - 90, y - 60, x - 76, y - 160); c.bezierCurveTo(x - 66, y - 260, x - 70, y - 360, x - 56, y - 460);
    c.lineTo(x + 66, y - 460); c.bezierCurveTo(x + 76, y - 360, x + 80, y - 260, x + 88, y - 160); c.bezierCurveTo(x + 100, y - 60, x + 160, y - 10, x + 240, y + 4); c.fill();
    // casca: veios verticais
    c.save(); c.clip();
    for (let i = 0; i < 16; i++) { const bx = x - 90 + i * 12 + hash(i, 61) * 6; c.strokeStyle = rgb(i % 3 ? [6, 14, 16] : [40, 58, 60], i % 3 ? 0.6 : 0.35); c.lineWidth = 1.5 + hash(i, 62) * 2;
      c.beginPath(); c.moveTo(bx, y - 470); for (let yy = y - 470; yy < y; yy += 30) c.lineTo(bx + (vn(i * 3, yy * 0.01) - 0.5) * 10 + (bx - x) * Math.max(0, (yy - y + 140) / 140) * 0.8, yy); c.stroke(); }
    c.restore();
    c.strokeStyle = rgb(COR.luzLua, 0.35); c.lineWidth = 2.4; c.beginPath(); c.moveTo(x + 236, y); c.bezierCurveTo(x + 158, y - 12, x + 100, y - 60, x + 88, y - 160); c.bezierCurveTo(x + 80, y - 260, x + 76, y - 360, x + 66, y - 460); c.stroke();
    // musgo e uma lanterninha de cogumelos nas raízes
    cogumelo(c, x - 150, y, t, 0.9, 5); cogumelo(c, x + 150, y, t, 0.7, 8);
    const p = 0.85 + 0.15 * Math.sin(t * 5) * Math.sin(t * 3.3);
    const g = c.createRadialGradient(x, y - 30, 0, x, y - 30, 160); g.addColorStop(0, rgb([255, 170, 80], 0.55 * p)); g.addColorStop(1, rgb([255, 170, 80], 0));
    c.fillStyle = g; c.fillRect(x - 160, y - 190, 320, 220);
    const gc = c.createRadialGradient(x, y + 6, 0, x, y + 6, 260); gc.addColorStop(0, rgb([255, 170, 80], 0.22 * p)); gc.addColorStop(1, rgb([255, 170, 80], 0));
    c.fillStyle = gc; c.fillRect(x - 260, y - 20, 520, 120);
    c.fillStyle = rgb([255, 186, 96], 0.95); c.beginPath(); c.moveTo(x - 38, y + 2); c.quadraticCurveTo(x - 40, y - 62, x, y - 64); c.quadraticCurveTo(x + 40, y - 62, x + 38, y + 2); c.fill();
    c.fillStyle = rgb([255, 226, 160], 0.8); c.beginPath(); c.moveTo(x - 20, y + 2); c.quadraticCurveTo(x - 22, y - 40, x, y - 42); c.quadraticCurveTo(x + 22, y - 40, x + 20, y + 2); c.fill();
  }

  // ---------- a raposa ----------
  // origem: entre as patas, no chão. f = 1 olhando pra direita. fase: ciclo da corrida.
  function raposa(c, x, y, o, t) {
    const s = o.s ?? 1.25, f = o.f ?? 1, vy = o.vy ?? 0, noChao = o.noChao ?? true, corre = Math.min(1, Math.abs(o.vx ?? 0) / 200);
    const ph = (o.fase ?? 0) * TAU, resp = Math.sin(t * 2.4) * 0.6;
    c.save(); c.translate(x, y); c.scale(f * s, s);
    // sombra
    if (noChao) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0, 1, 30, 4, 0, 0, TAU); c.fill(); }
    const incl = noChao ? -0.04 * corre * Math.sin(ph * 2) : clamp(vy / 1400, -0.35, 0.35);
    const sobe = noChao ? Math.abs(Math.sin(ph)) * 3 * corre + resp * (1 - corre) : 0;
    c.translate(0, -sobe); c.rotate(incl);
    const laranja = COR.raposa, escuro = [42, 24, 18], creme = [246, 232, 210];
    const pata = (px, py, a1, a2, l1, l2, frente) => {
      const kx = px + Math.sin(a1) * l1, ky = py + Math.cos(a1) * l1, ex = kx + Math.sin(a1 + a2) * l2, ey = ky + Math.cos(a1 + a2) * l2;
      c.strokeStyle = rgb(frente ? mixc(laranja, [0, 0, 0], 0.15) : mixc(laranja, [0, 0, 0], 0.45)); c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(px, py); c.lineTo(kx, ky); c.stroke();
      c.strokeStyle = rgb(escuro); c.lineWidth = 4.2; c.beginPath(); c.moveTo(kx, ky); c.lineTo(ex, ey); c.stroke();
    };
    // ângulos das patas: galope na corrida; encolhidas no pulo
    let A;
    if (!noChao) { const up = vy < 0; A = up ? [[1.1, -1.6], [0.9, -1.4], [-0.9, 1.5], [-1.1, 1.6]] : [[0.7, -0.4], [0.5, -0.3], [-0.5, 0.6], [-0.3, 0.5]]; }
    else { const k = corre; A = [[Math.sin(ph) * 0.9 * k, -Math.max(0, Math.sin(ph + 1.2)) * 1.2 * k], [Math.sin(ph + 0.6) * 0.9 * k, -Math.max(0, Math.sin(ph + 1.8)) * 1.2 * k],
      [Math.sin(ph + Math.PI) * 0.8 * k, Math.max(0, Math.sin(ph + Math.PI + 1.2)) * 1.1 * k], [Math.sin(ph + Math.PI + 0.6) * 0.8 * k, Math.max(0, Math.sin(ph + Math.PI + 1.8)) * 1.1 * k]]; }
    // patas de trás (lado de lá)
    pata(14, -16, A[1][0], A[1][1], 10, 9, false); pata(-15, -17, A[3][0], A[3][1], 10, 10, false);
    // rabo: grande, balança com a corrida; ponta branca
    const rb = Math.sin(ph * 2) * 0.15 * corre + Math.sin(t * 1.7) * 0.08 + (noChao ? 0 : clamp(-vy / 2000, -0.3, 0.3));
    c.save(); c.translate(-24, -24); c.rotate(-0.25 + rb);
    const cauda = new Path2D(); cauda.moveTo(0, -5); cauda.bezierCurveTo(-14, -16, -38, -16, -52, -8); cauda.bezierCurveTo(-60, -3, -58, 6, -48, 8); cauda.bezierCurveTo(-34, 10, -14, 8, 0, 6); cauda.closePath();
    let g = c.createLinearGradient(0, -16, 0, 10); g.addColorStop(0, rgb([244, 146, 64])); g.addColorStop(1, rgb(mixc(laranja, [0, 0, 0], 0.25)));
    c.fillStyle = g; c.fill(cauda);
    c.save(); c.clip(cauda); c.fillStyle = rgb(creme); c.beginPath(); c.ellipse(-54, -1, 13, 14, 0, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = rgb(COR.luzLua, 0.75); c.lineWidth = 1.3; c.beginPath(); c.moveTo(-2, -5); c.bezierCurveTo(-14, -16, -38, -16, -52, -8); c.stroke();
    c.restore();
    // corpo
    const corpo = new Path2D(); corpo.moveTo(-26, -22); corpo.bezierCurveTo(-24, -36, 14, -38, 24, -30); corpo.bezierCurveTo(30, -24, 26, -14, 18, -13); corpo.bezierCurveTo(4, -11, -14, -11, -22, -14); corpo.closePath();
    g = c.createLinearGradient(0, -38, 0, -11); g.addColorStop(0, rgb([246, 150, 66])); g.addColorStop(1, rgb(mixc(laranja, [0, 0, 0], 0.2)));
    c.fillStyle = g; c.fill(corpo);
    c.save(); c.clip(corpo); c.fillStyle = rgb(creme, 0.95); c.beginPath(); c.ellipse(20, -16, 10, 7, 0.3, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = rgb(COR.luzLua, 0.8); c.lineWidth = 1.4; c.beginPath(); c.moveTo(-24, -30); c.bezierCurveTo(-18, -37, 14, -38, 23, -31); c.stroke();
    // patas da frente (lado de cá)
    pata(16, -16, A[0][0], A[0][1], 10, 9, true); pata(-14, -17, A[2][0], A[2][1], 10, 10, true);
    // cabeça
    c.save(); c.translate(26, -32); c.rotate(noChao ? Math.sin(ph * 2) * 0.05 * corre : -incl * 0.5);
    // orelhas
    const orelha = (ox, cor1) => { c.fillStyle = rgb(cor1); c.beginPath(); c.moveTo(ox - 5, -6); c.lineTo(ox + 1, -21); c.lineTo(ox + 6, -5); c.fill(); c.fillStyle = rgb(escuro); c.beginPath(); c.moveTo(ox - 1, -14); c.lineTo(ox + 1, -21); c.lineTo(ox + 3, -14); c.fill(); };
    orelha(-5, mixc(laranja, [0, 0, 0], 0.35)); orelha(2, [240, 140, 60]);
    const cab = new Path2D(); cab.moveTo(-9, -6); cab.bezierCurveTo(-8, -12, 6, -13, 10, -6); cab.lineTo(21, 1); cab.bezierCurveTo(22, 3, 20, 5, 17, 5); cab.bezierCurveTo(8, 8, -4, 8, -9, 3); cab.closePath();
    g = c.createLinearGradient(0, -13, 0, 8); g.addColorStop(0, rgb([248, 154, 70])); g.addColorStop(1, rgb(mixc(laranja, [0, 0, 0], 0.15)));
    c.fillStyle = g; c.fill(cab);
    c.save(); c.clip(cab); c.fillStyle = rgb(creme); c.beginPath(); c.moveTo(-2, 8); c.quadraticCurveTo(8, 0, 22, 3); c.lineTo(22, 10); c.lineTo(-4, 10); c.fill(); c.restore();
    c.fillStyle = rgb(escuro); c.beginPath(); c.arc(20.5, 1.6, 1.9, 0, TAU); c.fill();
    // olho (pisca de vez em quando)
    const pisca = ((t + 1.3) % 4.1) < 0.12;
    if (pisca) { c.strokeStyle = rgb(escuro); c.lineWidth = 1.3; c.beginPath(); c.moveTo(4, -4); c.lineTo(9, -4); c.stroke(); }
    else { c.fillStyle = rgb(escuro); c.beginPath(); c.ellipse(6.5, -4, 2.3, 1.9, 0.2, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(7.3, -4.6, 0.7, 0, TAU); c.fill(); }
    c.strokeStyle = rgb(COR.luzLua, 0.8); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8, -9); c.bezierCurveTo(-4, -13, 6, -12, 10, -6); c.lineTo(20, 0); c.stroke();
    c.restore();
    c.restore();
  }

  // ---------- primeiro plano: mato e samambaias escuros, desfocados ----------
  function frente(c, cam, t) {
    const esp = 260, i0 = Math.floor((cam - 300) / esp), i1 = Math.ceil((cam + 1580) / esp);
    for (let i = i0; i <= i1; i++) { if (hash(i, 31) < 0.35) continue;
      const x = i * esp + hash(i, 32) * 140 - cam, base = 730, alt = 70 + hash(i, 33) * 110;
      c.fillStyle = rgb(COR.frente);
      for (let k = 0; k < 18; k++) { const a = -Math.PI / 2 + (hash(i, k + 40) - 0.5) * 1.6 + Math.sin(t * 1.1 + i + k * 0.3) * 0.05, l = alt * (0.5 + hash(i, k + 60) * 0.6);
        const ex = x + Math.cos(a) * l, ey = base + Math.sin(a) * l;
        c.beginPath(); c.moveTo(x - 4, base); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 - 5, base + Math.sin(a) * l * 0.6, ex, ey); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 5, base + Math.sin(a) * l * 0.6, x + 4, base); c.fill();
        if (hash(i, k + 80) > 0.6) { c.strokeStyle = rgb(COR.luzLua, 0.22); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + Math.cos(a) * l * 0.6, base + Math.sin(a) * l * 0.6); c.lineTo(ex, ey); c.stroke(); } }
    }
  }

  // ---------- luz: raios da lua, brilho, grão, vinheta ----------
  function raios(c, t) {
    c.save(); c.globalCompositeOperation = 'screen';
    for (let k = 0; k < 5; k++) { const a = 1.9 + k * 0.13 + Math.sin(t * 0.15 + k) * 0.02, l = 1100, w = 0.05 + hash(k, 4) * 0.05;
      const p = 0.5 + 0.5 * Math.sin(t * 0.4 + k * 1.9);
      const g = c.createLinearGradient(LUA.x, LUA.y, LUA.x + Math.cos(a) * l, LUA.y + Math.sin(a) * l);
      g.addColorStop(0, rgb(COR.luzLua, 0)); g.addColorStop(0.15, rgb(COR.luzLua, 0.06 * p)); g.addColorStop(1, rgb(COR.luzLua, 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(LUA.x, LUA.y); c.lineTo(LUA.x + Math.cos(a - w) * l, LUA.y + Math.sin(a - w) * l); c.lineTo(LUA.x + Math.cos(a + w) * l, LUA.y + Math.sin(a + w) * l); c.fill(); }
    c.restore();
  }
  let GRAO = null;
  function posProc(cv, c, W, H, t) {
    const b = off(W / 8, H / 8), bc = b.getContext('2d'); bc.filter = 'blur(3px) brightness(0.8) contrast(2.4)'; bc.drawImage(cv, 0, 0, b.width, b.height);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.32; c.imageSmoothingQuality = 'high'; c.drawImage(b, 0, 0, W, H); c.restore();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    const v = c.createRadialGradient(W * 0.55, H * 0.45, H * 0.35, W * 0.5, H * 0.5, H * 1.05); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,6,12,0.6)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    if (!GRAO) { GRAO = off(256, 256); const gc = GRAO.getContext('2d'), im = gc.createImageData(256, 256); let s = 3;
      for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const n = (s / 2147483647) * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = n; im.data[i + 3] = 255; } gc.putImageData(im, 0, 0); }
    c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.06; const p = c.createPattern(GRAO, 'repeat');
    p.setTransform(new DOMMatrix().translate((Math.floor(t * 24) * 37) % 256, (Math.floor(t * 24) * 91) % 256)); c.fillStyle = p; c.fillRect(0, 0, W, H);
    c.restore();
  }
  // textura pintada: ruído aplicado só onde a camada tem tinta
  const TEX = {};
  function textura(S) { if (TEX[S]) return TEX[S]; const n = Math.round(320 * S), cv = off(n, n), c = cv.getContext('2d'), im = c.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * 8, v = y / n * 8;
      const f = fbm(u * 2.2 + Math.sin(v * 0.5) * 0.6, v * 0.6, 4), st = vn(u * 9, v * 2.2); const val = (f * 0.7 + st * 0.3); const i = (y * n + x) * 4;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = val * 255; im.data[i + 3] = 255; }
    c.putImageData(im, 0, 0); return (TEX[S] = cv); }
  function pinta(c, cv, S, camL, a) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = a;
    const p = c.createPattern(textura(S), 'repeat'); p.setTransform(new DOMMatrix().translate(-camL * S % (320 * S), 0)); c.fillStyle = p; c.fillRect(0, 0, cv.width, cv.height);
    c.restore(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = a * 0.5; c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.restore();
  }
  const CAMADAS = {};
  function camada(W, H, k) { const key = `${W}x${H}:${k}`; if (!CAMADAS[key]) CAMADAS[key] = off(W, H); const cv = CAMADAS[key], c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); return [cv, c]; }

  // ---------- quadro inteiro ----------
  function draw(cv, o = {}) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, S = W / 1280, t = o.t ?? 0;
    const cam = o.camX ?? 0, oy = (H / S - 720) / 2;         // em tela mais alta (ex.: vertical), centraliza
    c.setTransform(S, 0, 0, S, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none';
    c.save(); c.translate(0, oy);
    ceu(c, t);
    montanha(c, cam * 0.08, 520, 230, 0.0016, COR.monte1, 3.1, 0.18);
    nevoa(c, 470, 70, 0.22, t, 6, 1);
    montanha(c, cam * 0.16, 560, 170, 0.0028, COR.monte2, 8.7, 0.14);
    nevoa(c, 520, 60, 0.2, t, 9, 2);
    // pinheiros longe e árvores do meio: camadas pintadas (textura só onde tem tinta)
    let [lc, l] = camada(W, H, 'p'); l.setTransform(S, 0, 0, S, 0, oy * S);
    pinheiros(l, cam * 0.3, 600, 70, 120, 230, COR.pinho, 11, 0.16); pinta(l, lc, S, cam * 0.3, 0.16);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lc, 0, 0); c.setTransform(S, 0, 0, S, 0, oy * S);
    nevoa(c, 590, 70, 0.26, t, 12, 3);
    [lc, l] = camada(W, H, 'a'); l.setTransform(S, 0, 0, S, 0, oy * S);
    arvores(l, cam * 0.55, t); pinta(l, lc, S, cam * 0.55, 0.14);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lc, 0, 0); c.setTransform(S, 0, 0, S, 0, oy * S);
    nevoa(c, 640, 60, 0.24, t, 16, 4);
    raios(c, t);
    // camada do jogo
    agua(c, cam, t);
    [lc, l] = camada(W, H, 'j'); l.setTransform(S, 0, 0, S, 0, oy * S);
    toca(l, cam, t); chao(l, cam, t); pinta(l, lc, S, cam, 0.12);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lc, 0, 0); c.setTransform(S, 0, 0, S, 0, oy * S);
    COGUMELOS.forEach(([x, y], k) => { if (x - cam > -80 && x - cam < 1360) cogumelo(c, x - cam, y, t, 1, k); });
    const pegos = new Set(o.pegos ?? []);
    VAGALUMES.forEach(([x, y], k) => { if (!pegos.has(k) && x - cam > -60 && x - cam < 1340) vagalume(c, x - cam, y, t, k); });
    // vagalumes já pegos seguem a raposa, em fila
    const R = o.raposa;
    if (R) {
      [...pegos].forEach((k, j) => { const atraso = 0.12 + j * 0.07, a = t * 1.7 + j * 2.1;
        const px = R.x - cam - (R.f ?? 1) * (30 + j * 9) + Math.cos(a) * 12, py = R.y - 52 - Math.sin(a * 1.3) * 10 - (j % 3) * 8;
        vagalume(c, px, py, t, k + 100, 0.9); });
      // luz quente da raposa (os vagalumes dela iluminam em volta)
      const n = pegos.size;
      if (n) { const g = c.createRadialGradient(R.x - cam, R.y - 30, 0, R.x - cam, R.y - 30, 120 + n * 6); g.addColorStop(0, rgb(COR.vagalume, Math.min(0.28, 0.06 + n * 0.015))); g.addColorStop(1, rgb(COR.vagalume, 0));
        c.fillStyle = g; c.fillRect(R.x - cam - 260, R.y - 290, 520, 520); }
      raposa(c, R.x - cam, R.y, R, t);
    }
    // poeira/pólen no ar
    for (let i = 0; i < 70; i++) { const x = (hash(i, 51) * 1400 - cam * 0.9 + t * (8 + hash(i, 52) * 10)) % 1400, xx = x < 0 ? x + 1400 : x, y = 200 + hash(i, 53) * 480 + Math.sin(t * 0.8 + i) * 10;
      c.fillStyle = rgb(COR.luzLua, 0.25 * hash(i, 54)); c.fillRect(xx - 60, y, 1.6, 1.6); }
    // primeiro plano desfocado
    [lc, l] = camada(W, H, 'f'); l.setTransform(S, 0, 0, S, 0, oy * S); frente(l, cam * 1.35, t);
    c.setTransform(1, 0, 0, 1, 0, 0); c.filter = `blur(${2.5 * S}px)`; c.drawImage(lc, 0, 0); c.filter = 'none';
    c.restore();
    if (o.pos !== false) posProc(cv, c, W, H, t);
  }

  return { draw, simula, FIS, CHAO, PEDRAS, VAGALUMES, TOCA, LARGURA, raposa, vagalume, cogumelo, COR };
})();
if (typeof module !== 'undefined') module.exports = Jogo;
