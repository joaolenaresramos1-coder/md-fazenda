// jogo.js: "Lume", um jogo de plataforma 2D feito só com código (canvas, sem imagens).
// História: o Breu apagou a Árvore-Mãe da floresta e espalhou os vagalumes. Lume, uma raposinha com
// uma lanterna no pescoço, junta os vagalumes de volta, ganha três poderes pelo caminho e reacende a árvore.
// Inimigos: sombras (andam no chão), mariposas do Breu (voam) e espinhos. Uma sombra grande só cai com o clarão.
// Poderes (sementes de luz): pulo duplo, investida (dash) e clarão (onda de luz que desfaz as sombras).
// Tudo é desenhado por código e é determinístico: o mesmo (tempo, estado) dá sempre o mesmo quadro.
// Camadas (de trás pra frente, com a velocidade da câmera em cada uma):
//   1 céu, estrelas e lua (fixos)   2 montanhas (0,08 e 0,16)   3 pinheiros longe (0,3)
//   4 pinheiros do meio (0,55)      5 o chão do jogo (1)          6 samambaias e galhos de primeiro plano, desfocados (1,35)
//   entre elas: névoa; por cima: raios da lua, brilho (bloom), grão e vinheta.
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

  // ---------- paleta: azul-petróleo da noite + laranja quente (raposa, vagalumes) + violeta escuro (o Breu) ----------
  const COR = {
    ceuAlto: [7, 16, 30], ceuMeio: [16, 42, 58], horizonte: [44, 86, 96], lua: [246, 238, 212],
    monte1: [38, 74, 88], monte2: [28, 58, 72], pinho: [20, 46, 58], arvore: [12, 30, 40],
    terra: [16, 26, 30], capim: [38, 84, 74], pontaCapim: [128, 186, 168], frente: [5, 12, 16],
    nevoa: [96, 150, 160], luzLua: [196, 232, 236], vagalume: [255, 196, 92], raposa: [226, 112, 38],
    breu: [16, 9, 28], olhoBreu: [196, 236, 255], musgo: [44, 96, 80],
  };
  const LUA = { x: 905, y: 150, r: 52 };      // na tela de 1280×720

  // ---------- o nível (coordenadas do mundo, 720 de altura) ----------
  // chão: [x, y do topo, largura]   pedras: plataformas soltas [x, y, largura]   água nos buracos
  const CHAO = [[-400, 560, 1380], [1180, 560, 720], [1900, 500, 400], [2480, 560, 720], [3200, 520, 800], [4300, 560, 1300]];
  const PEDRAS = [[1050, 474, 120], [2350, 420, 110], [2640, 446, 140], [2860, 340, 130], [4070, 456, 110], [4200, 396, 96]];
  const VAGALUMES = [[620, 500], [760, 470], [960, 405], [1110, 410], [1260, 470], [1520, 470], [1980, 440], [2200, 430],
    [2405, 360], [2700, 385], [2925, 280], [3100, 470], [3420, 440], [3700, 440], [4120, 395], [4245, 335], [4500, 490], [4700, 470]];
  const TOCA = { x: 5000, y: 560 };
  const COGUMELOS = [[340, 560], [880, 560], [1330, 560], [1980, 500], [2560, 560], [3300, 520], [3880, 520], [4420, 560]];
  // inimigos: sombras vão e voltam entre x0 e x1; mariposas fazem um oito no ar
  const INIMIGOS = [
    { tipo: 'sombra', x0: 640, x1: 900, y: 560, v: 0.9 },
    { tipo: 'sombra', x0: 1960, x1: 2250, y: 500, v: 1.1 },
    { tipo: 'mariposa', x: 2600, y: 330, ax: 70, ay: 30, v: 1.3 },
    { tipo: 'sombra', x0: 2900, x1: 3150, y: 560, v: 1.0 },
    { tipo: 'mariposa', x: 3700, y: 380, ax: 90, ay: 40, v: 1.2 },
    { tipo: 'sombra', x0: 4420, x1: 4760, y: 560, v: 0.7, grande: true },
    { tipo: 'mariposa', x: 4560, y: 380, ax: 80, ay: 40, v: 1.5 },
  ];
  const ESPINHOS = [[1460, 560, 110], [3380, 520, 90]];                  // [x, y do chão, largura]
  const SEMENTES = [{ x: 470, y: 470, poder: 'pulo2' }, { x: 2150, y: 410, poder: 'investida' }, { x: 3560, y: 420, poder: 'clarao' }];
  const LANTERNAS = [[1720, 560], [3260, 520], [4360, 560]];            // pontos de volta (checkpoints)
  const LARGURA = 5600;

  function posInimigo(e, t) {
    if (e.tipo === 'sombra') { const a = t * e.v + e.x0 * 0.01, u = 0.5 - 0.5 * Math.cos(a);
      return { x: e.x0 + (e.x1 - e.x0) * u, y: e.y, f: Math.sin(a) >= 0 ? 1 : -1 }; }
    const a = t * e.v + e.x * 0.01;
    return { x: e.x + Math.sin(a) * e.ax, y: e.y + Math.sin(a * 2.1) * e.ay, f: Math.cos(a) >= 0 ? 1 : -1 };
  }
  // caixa de colisão do inimigo: [esquerda, topo, direita, baixo]
  function caixaInimigo(e, p) {
    if (e.tipo === 'sombra') { const s = e.grande ? 1.6 : 1, w = 46 * s, h = 40 * s; return [p.x - w / 2, p.y - h, p.x + w / 2, p.y]; }
    return [p.x - 22, p.y - 16, p.x + 22, p.y + 16];
  }

  // ---------- física (unidades: px do mundo e segundos) ----------
  const FIS = { gravidade: 2200, quedaMax: 900, corrida: 280, acel: 2000, atrito: 2400, pulo: 760, pulo2: 680, corte: 0.45, coyote: 0.1, buffer: 0.12,
    dash: 760, dashT: 0.17, dashEspera: 0.55, quique: 560, raioLuz: 220, claraoEspera: 2.5, invencivel: 1.3, tonto: 0.3, w: 60, h: 42 };
  const solidos = () => [...CHAO.map(([x, y, w]) => [x, y, w, 720 - y]), ...PEDRAS.map(([x, y, w]) => [x, y, w, 26])];
  const aguaY = 612;

  // simula a raposa com uma lista de teclas no tempo: [[t0, t1, 'dir'|'esq'|'pulo'|'dash'|'luz'], ...]; passo fixo de 1/120 s
  // motor: a física passo a passo. Cada passo recebe o que está apertado agora (para jogar ao vivo)
  // e devolve o estado. simula() usa o mesmo motor com uma lista de teclas.
  function motor(ini = { x: 200, y: 560 }) {
    const dt = 1 / 120, S = solidos();
    let x = ini.x, y = ini.y, vx = 0, vy = 0, noChao = true, coy = 0, buf = 0, pulando = false, fase = 0, f = 1, saltos = 0;
    let pegos = [], mortos = [], poderes = [...(ini.poderes ?? [])], acesas = [], vidas = 3, invul = 0, tonto = 0, quedas = 0, danos = 0;
    let dash = 0, dashDir = 1, dashCd = 0, dashUsado = false, dashT0 = null, claraoCd = 0, clarao = null, pulo2 = null, dano = null, chegou = null, ganhou = null;
    let ckp = [ini.x, ini.y], batidaGrande = null;
    const t0 = ini.t0 ?? 0; let i = 0;
    const tem = (p) => poderes.includes(p);
    const vivo = (k) => !mortos.some(([kk]) => kk === k);
    const volta = () => { x = ckp[0]; y = ckp[1]; vx = vy = 0; dash = 0; invul = FIS.invencivel; };
    const ferir = (t, deX) => { if (invul > 0 || dash > 0) return false; vidas--; danos++; dano = t; invul = FIS.invencivel; tonto = FIS.tonto;
      vx = (x >= deX ? 1 : -1) * 320; vy = -420; noChao = false; if (vidas <= 0) { vidas = 3; volta(); } return true; };
    // e: { dir, esq, pulo (segurando), puloAp, dashAp, luzAp (apertou neste passo) }
    function passo(e) {
      const t = t0 + i * dt; i++;
      const livre = tonto <= 0 && dash <= 0;
      const dir = livre ? (e.dir ? 1 : 0) - (e.esq ? 1 : 0) : 0;
      if (dir) f = dir;
      // investida: pouco tempo, velocidade alta, sem gravidade; uma vez por pulo
      if (e.dashAp && tem('investida') && dashCd <= 0 && !dashUsado && tonto <= 0) { dash = FIS.dashT; dashDir = f; dashCd = FIS.dashEspera; dashT0 = t; if (!noChao) dashUsado = true; }
      // clarão: onda de luz que desfaz todo inimigo perto
      if (e.luzAp && tem('clarao') && claraoCd <= 0) { clarao = [t, x, y - 26]; claraoCd = FIS.claraoEspera;
        INIMIGOS.forEach((en, k) => { if (!vivo(k)) return; const p = posInimigo(en, t); if (Math.hypot(p.x - x, p.y - (en.tipo === 'sombra' ? 20 : 0) - (y - 26)) < FIS.raioLuz) mortos = [...mortos, [k, t]]; }); }
      if (dash > 0) { dash -= dt; vx = dashDir * FIS.dash; vy = 0; if (dash <= 0) vx = dashDir * FIS.corrida; }
      else {
        if (dir) vx += clamp(dir * FIS.corrida - vx, -FIS.acel * dt, FIS.acel * dt);      // acelera até a velocidade de corrida
        else vx = Math.sign(vx) * Math.max(0, Math.abs(vx) - FIS.atrito * dt * (tonto > 0 ? 0.3 : 1));
        if (e.puloAp && tonto <= 0) buf = FIS.buffer; else buf = Math.max(0, buf - dt);
        coy = noChao ? FIS.coyote : Math.max(0, coy - dt);
        if (buf > 0 && coy > 0) { vy = -FIS.pulo; buf = 0; coy = 0; noChao = false; pulando = true; saltos = 1; }
        else if (buf > 0 && coy <= 0 && !noChao && tem('pulo2') && saltos < 2) { vy = -FIS.pulo2; buf = 0; pulando = true; saltos = 2; pulo2 = [t, x, y]; }
        if (pulando && vy < 0 && !e.pulo) { vy *= FIS.corte; pulando = false; }
        vy = Math.min(FIS.quedaMax, vy + FIS.gravidade * dt);
      }
      // move em x e resolve colisão
      x += vx * dt;
      for (const [rx, ry, rw, rh] of S) if (x + FIS.w / 2 > rx && x - FIS.w / 2 < rx + rw && y > ry + 1 && y - FIS.h < ry + rh) { x = vx > 0 ? rx - FIS.w / 2 : rx + rw + FIS.w / 2; vx = 0; }
      // move em y
      const yAnt = y; y += vy * dt; noChao = false;
      for (const [rx, ry, rw, rh] of S) if (x + FIS.w / 2 > rx && x - FIS.w / 2 < rx + rw) {
        if (vy >= 0 && yAnt <= ry + 0.5 && y >= ry) { y = ry; vy = 0; noChao = true; pulando = false; }
        else if (vy < 0 && yAnt - FIS.h >= ry + rh && y - FIS.h < ry + rh) { y = ry + rh + FIS.h; vy = 0; }
      }
      if (noChao) { saltos = 0; dashUsado = false; }
      if (y > aguaY + 30) { quedas++; danos++; vidas--; dano = t; if (vidas <= 0) vidas = 3; volta(); }   // caiu na água: perde uma vida e volta pra última lanterna
      // inimigos: pisar em cima desfaz a sombra; encostar de lado machuca; a investida atravessa
      INIMIGOS.forEach((en, k) => {
        if (!vivo(k)) return;
        const p = posInimigo(en, t), [l, tp, r, b] = caixaInimigo(en, p);
        if (!(x + FIS.w / 2 > l && x - FIS.w / 2 < r && y > tp && y - FIS.h < b)) return;
        const deCima = vy > 0 && yAnt <= tp + 12;
        if (en.grande) {                       // a sombra grande não cai com pulo nem investida: só com o clarão
          if (deCima) { vy = -FIS.quique; y = tp; pulando = false; saltos = 1; batidaGrande = t; }
          else if (dash > 0) { dash = 0; vx = -dashDir * 300; vy = -300; batidaGrande = t; }
          else ferir(t, p.x);
          return;
        }
        if (dash > 0) mortos = [...mortos, [k, t]];
        else if (deCima) { mortos = [...mortos, [k, t]]; vy = -FIS.quique; y = tp; pulando = false; saltos = 1; }
        else ferir(t, p.x);
      });
      // espinhos
      for (const [ex, ey, ew] of ESPINHOS) if (x + FIS.w / 2 > ex + 6 && x - FIS.w / 2 < ex + ew - 6 && y > ey - 18) { if (ferir(t, ex + ew / 2)) vy = -620; }
      if (noChao) fase += Math.abs(vx) * dt / 70;
      VAGALUMES.forEach(([fx, fy], k) => { if (!pegos.includes(k) && Math.hypot(fx - x, fy - (y - 22)) < 50) pegos = [...pegos, k]; });
      SEMENTES.forEach((s, k) => { if (!poderes.includes(s.poder) && Math.hypot(s.x - x, s.y - (y - 22)) < 50) { poderes = [...poderes, s.poder]; ganhou = [t, s.poder]; } });
      LANTERNAS.forEach(([lx, ly], k) => { if (!acesas.some(([kk]) => kk === k) && x > lx - 20 && Math.abs(y - ly) < 60) { acesas = [...acesas, [k, t]]; ckp = [lx, ly]; } });
      if (chegou === null && x > TOCA.x - 40) chegou = t;
      invul = Math.max(0, invul - dt); tonto = Math.max(0, tonto - dt); dashCd = Math.max(0, dashCd - dt); claraoCd = Math.max(0, claraoCd - dt);
      return { t, x, y, vx, vy, noChao, fase, f, pegos, mortos, poderes, acesas, vidas, invul, tonto, dash, dashDir, dashT0, clarao, pulo2, dano, chegou, ganhou, quedas, danos, batidaGrande };
    }
    return { passo };
  }
  function simula(teclas, ate, ini = { x: 200, y: 560 }) {
    const dt = 1 / 120, t0 = ini.t0 ?? 0, n = Math.ceil((ate - t0) / dt), out = new Array(n + 1), m = motor(ini);
    const segura = (t, k) => teclas.some(([a, b, kk]) => kk === k && t >= a && t < b);
    // 'apertou' compara o número do passo, não o tempo em segundos: 14,30 / (1/120) não dá um número exato no computador
    const apertou = (i, k) => teclas.some(([a, , kk]) => kk === k && Math.round((a - t0) / dt) === i);
    for (let i = 0; i <= n; i++) { const t = t0 + i * dt;
      out[i] = m.passo({ dir: segura(t, 'dir'), esq: segura(t, 'esq'), pulo: segura(t, 'pulo'), puloAp: apertou(i, 'pulo'), dashAp: apertou(i, 'dash'), luzAp: apertou(i, 'luz') }); }
    return out;
  }
  // câmera que segue a raposa, um pouco à frente dela
  const camera = (x) => clamp(x - 470, -200, LARGURA - 1280);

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


  // ---------- samambaia: talo curvo e folhinhas dos dois lados, menores na ponta ----------
  function samambaia(c, x, y, alt, inc, t, cor, rim, seed) {
    const bal = Math.sin(t * 1.3 + seed) * 0.05;
    const a = -Math.PI / 2 + inc + bal, cx = x + Math.cos(a) * alt * 0.55, cy = y + Math.sin(a) * alt * 0.55, ex = x + Math.cos(a + inc * 0.9) * alt, ey = y + Math.sin(a + inc * 0.9) * alt + alt * 0.15;
    const P = (u) => [(1 - u) * (1 - u) * x + 2 * (1 - u) * u * cx + u * u * ex, (1 - u) * (1 - u) * y + 2 * (1 - u) * u * cy + u * u * ey];
    c.strokeStyle = rgb(cor); c.lineWidth = Math.max(1, alt / 40); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(cx, cy, ex, ey); c.stroke();
    c.fillStyle = rgb(cor);
    for (let i = 1; i < 14; i++) { const u = i / 14, [px, py] = P(u), [qx, qy] = P(Math.min(1, u + 0.02)), ang = Math.atan2(qy - py, qx - px), L = alt * 0.22 * (1 - u * 0.8);
      for (const s of [-1, 1]) { const la = ang + s * 1.15; c.beginPath(); c.ellipse(px + Math.cos(la) * L * 0.5, py + Math.sin(la) * L * 0.5, L * 0.55, L * 0.16, la, 0, TAU); c.fill(); }
      if (rim && i % 2) { c.strokeStyle = rgb(COR.luzLua, rim); c.lineWidth = 0.9; const la = ang - 1.15; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(la) * L, py + Math.sin(la) * L); c.stroke(); } }
  }
  // raízes penduradas: balançam devagar; algumas têm uma gota de luz na ponta
  function raizes(c, x, y, n, comp, t, seed, gota) {
    for (let i = 0; i < n; i++) { const rx = x + (hash(seed + i, 41) - 0.5) * 30, L = comp * (0.4 + hash(seed + i, 42) * 0.7), b = Math.sin(t * 0.9 + i + seed) * 4;
      c.strokeStyle = rgb([12, 22, 22], 0.95); c.lineWidth = 2.2 - i * 0.2; c.beginPath(); c.moveTo(rx, y); c.bezierCurveTo(rx + 6, y + L * 0.3, rx - 6 + b * 0.5, y + L * 0.7, rx + b, y + L); c.stroke();
      c.strokeStyle = rgb(COR.luzLua, 0.12); c.lineWidth = 0.8; c.beginPath(); c.moveTo(rx + 1, y); c.bezierCurveTo(rx + 7, y + L * 0.3, rx - 5 + b * 0.5, y + L * 0.7, rx + b + 1, y + L); c.stroke();
      if (gota && hash(seed + i, 43) > 0.5) { const p = 0.6 + 0.4 * Math.sin(t * 2 + i * 2.3), gy = y + L + 4;
        const g = c.createRadialGradient(rx + b, gy, 0, rx + b, gy, 14); g.addColorStop(0, rgb([120, 240, 220], 0.45 * p)); g.addColorStop(1, rgb([120, 240, 220], 0));
        c.fillStyle = g; c.fillRect(rx + b - 14, gy - 14, 28, 28); c.fillStyle = rgb([200, 255, 245], 0.9); c.beginPath(); c.arc(rx + b, gy, 1.8, 0, TAU); c.fill(); } }
  }

  // ---------- chão do jogo ----------
  function chao(c, cam, t) {
    for (const [x, y, w] of CHAO) desenhaBloco(c, x - cam, y, w, 720 - y + 40, true, x, t);
    for (const [x, y, w] of PEDRAS) desenhaBloco(c, x - cam, y, w, 26, false, x, t);
  }
  function desenhaBloco(c, x, y, w, h, terra, seed, t) {
    if (x > 1360 || x + w < -80) return;
    // raízes penduradas nas pontas do bloco (por cima da água) e embaixo das lajes
    if (terra) { raizes(c, x + 8, y + 18, 5, 90, t, seed, true); raizes(c, x + w - 8, y + 18, 5, 90, t, seed + 50, true); }
    else raizes(c, x + w / 2, y + 26, 6, 60, t, seed, true);
    c.save();
    // corpo: terra escura com camadas de rocha; laje: pedra com musgo, fundo arredondado
    c.beginPath();
    if (terra) { c.moveTo(x, y + 4); c.lineTo(x + w, y + 4); c.lineTo(x + w + 6, y + h); c.lineTo(x - 6, y + h); }
    else { c.moveTo(x + 4, y); c.lineTo(x + w - 4, y); c.quadraticCurveTo(x + w + 6, y + h * 0.5, x + w - 14, y + h + 10); c.quadraticCurveTo(x + w * 0.5, y + h + 22, x + 14, y + h + 10); c.quadraticCurveTo(x - 6, y + h * 0.5, x + 4, y); }
    c.closePath();
    const g = c.createLinearGradient(0, y, 0, y + Math.min(h, 160));
    g.addColorStop(0, rgb(terra ? [34, 50, 50] : [56, 68, 72])); g.addColorStop(1, rgb(terra ? COR.terra : [22, 30, 34]));
    c.fillStyle = g; c.fill(); c.clip();
    // camadas de rocha: faixas com o fio de cima iluminado
    for (let k = 0; k < 5; k++) { const yy = y + 34 + k * 26 + hash(seed, k + 70) * 8, pts = [];
      for (let xx = x - 6; xx <= x + w + 30; xx += 24) pts.push([xx, yy + (vn(xx * 0.02 + k * 9, seed * 0.01) - 0.5) * 10]);
      c.strokeStyle = rgb([8, 14, 16], 0.5); c.lineWidth = 2 + hash(seed, k) * 2; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
      c.strokeStyle = rgb(COR.luzLua, 0.06); c.lineWidth = 1; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b + 3) : c.moveTo(a, b + 3)); c.stroke(); }
    const n = Math.floor(w / 60);
    for (let i = 0; i < n; i++) { const px = x + hash(seed + i, 1) * w, py = y + 30 + hash(seed + i, 2) * Math.min(h - 30, 120), r = 6 + hash(seed + i, 3) * 10;
      c.fillStyle = rgb([36, 50, 52], 0.9); c.beginPath(); c.ellipse(px, py, r * 1.8, r * 0.8, (hash(seed + i, 4) - 0.5) * 0.4, 0, TAU); c.fill();
      c.fillStyle = rgb(COR.luzLua, 0.09); c.beginPath(); c.ellipse(px + r * 0.4, py - r * 0.35, r * 1.0, r * 0.25, 0, 0, TAU); c.fill(); }
    // musgo escorrendo do topo
    for (let i = 0; i < w / 22; i++) { const mx = x + i * 22 + hash(seed + i, 12) * 12, mh = 6 + Math.pow(hash(seed + i, 13), 2) * 30, mw = 8 + hash(seed + i, 14) * 14;
      c.fillStyle = rgb(mixc(COR.musgo, [20, 40, 36], hash(seed + i, 15) * 0.6), 0.9);
      c.beginPath(); c.moveTo(mx - mw / 2, y); c.quadraticCurveTo(mx - mw / 2, y + mh, mx, y + mh + 3); c.quadraticCurveTo(mx + mw / 2, y + mh, mx + mw / 2, y); c.fill(); }
    const gm = c.createLinearGradient(0, y, 0, y + 14); gm.addColorStop(0, rgb([60, 120, 100])); gm.addColorStop(1, rgb(COR.musgo, 0));
    c.fillStyle = gm; c.fillRect(x - 10, y, w + 20, 14);
    c.fillStyle = rgb(COR.luzLua, 0.22); c.fillRect(x - 10, y + 2, w + 20, 2);
    c.restore();
    // samambaias atrás do capim
    if (terra) for (let i = 0; i < w / 150; i++) { if (hash(seed + i, 36) < 0.4) continue; const sx = x + 30 + hash(seed + i, 37) * (w - 60), alt = 34 + hash(seed + i, 38) * 34;
      for (let k = -1; k <= 1; k++) samambaia(c, sx + k * 6, y + 4, alt * (1 - Math.abs(k) * 0.2), k * 0.55 + 0.1, t, [30, 70, 62], 0.25, seed + i * 3 + k); }
    // pedrinhas por cima
    for (let i = 0; i < w / 90; i++) { if (hash(seed + i, 26) < 0.5) continue; const px = x + 12 + hash(seed + i, 27) * (w - 24), r = 4 + hash(seed + i, 28) * 7;
      c.fillStyle = rgb([58, 72, 76]); c.beginPath(); c.ellipse(px, y + 2, r * 1.4, r, 0, Math.PI, TAU); c.fill();
      c.strokeStyle = rgb(COR.luzLua, 0.35); c.lineWidth = 1; c.beginPath(); c.ellipse(px, y + 2, r * 1.4, r, 0, Math.PI * 1.3, Math.PI * 1.75); c.stroke(); }
    // capim: folhas uma a uma, balançando com o vento (cada uma no seu tempo); nas pontas do bloco, o capim tomba pra fora
    const vento = (px) => Math.sin(t * 1.6 + px * 0.012) * 3 + Math.sin(t * 0.7 + px * 0.004) * 4;
    for (let i = 0; i < w / 3.2; i++) {
      const px = x + i * 3.2 + (hash(seed + i, 21) - 0.5) * 3, hh = 8 + hash(seed + i, 22) * 16 * (terra ? 1 : 0.7);
      const borda = (px - x < 14 ? -(14 - (px - x)) : 0) + (x + w - px < 14 ? 14 - (x + w - px) : 0);
      const vv = vento(px + seed) * (hh / 20) + borda * 0.9;
      const cl = hash(seed + i, 23);
      c.strokeStyle = rgb(mixc(COR.capim, COR.pontaCapim, cl * 0.5)); c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(px, y + 3); c.quadraticCurveTo(px + vv * 0.3, y - hh * 0.5 + Math.abs(borda) * 0.3, px + vv + (cl - 0.5) * 6, y - hh + Math.abs(borda) * 0.7); c.stroke();
      if (cl > 0.6) { c.strokeStyle = rgb(COR.pontaCapim, 0.5); c.lineWidth = 1; c.beginPath(); c.moveTo(px + vv * 0.6, y - hh * 0.6); c.lineTo(px + vv + (cl - 0.5) * 6, y - hh + Math.abs(borda) * 0.7); c.stroke(); }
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

  // ---------- a Árvore-Mãe, com a toca entre as raízes. acesa: 0 (apagada pelo Breu) a 1 (reacesa) ----------
  function toca(c, cam, t, acesa) {
    const x = TOCA.x - cam, y = TOCA.y; if (x < -500 || x > 1800) return;
    // galhos grossos saindo do tronco
    c.strokeStyle = rgb([10, 22, 26]); c.lineCap = 'round';
    const GALHOS = [[-40, -380, -200, -470, -400, -520, 26], [50, -400, 100, -460, 140, -470, 18], [0, -420, -60, -560, -120, -680, 34], [-50, -300, -220, -330, -340, -420, 16], [60, -330, 130, -380, 160, -440, 12]];
    for (const [ax, ay, bx, by, cx2, cy2, lw] of GALHOS) { c.lineWidth = lw; c.beginPath(); c.moveTo(x + ax, y + ay); c.quadraticCurveTo(x + bx, y + by, x + cx2, y + cy2); c.stroke(); }
    // copa: tufos escuros com borda iluminada pela lua (do lado direito, de cima)
    const tufos = [[-420, -520, 110], [-300, -600, 140], [-150, -660, 150], [10, -640, 120], [130, -560, 90], [-360, -430, 80], [190, -470, 60], [-60, -530, 110], [-220, -500, 110]];
    for (const [tx, ty, r] of tufos) { const cx2 = x + tx, cy2 = y + ty + Math.sin(t * 0.7 + tx) * 2;
      c.fillStyle = rgb([12, 26, 30]); c.beginPath();
      for (let a = 0; a <= 24; a++) { const an = a / 24 * TAU, rr = r * (0.82 + 0.18 * vn(Math.cos(an) * 2 + tx, Math.sin(an) * 2 + ty)) * (an > 0 && an < Math.PI ? 0.75 : 1);
        c.lineTo(cx2 + Math.cos(an) * rr * 1.15, cy2 + Math.sin(an) * rr); }
      c.fill();
      c.strokeStyle = rgb(COR.luzLua, 0.22); c.lineWidth = 2.2; c.beginPath(); c.arc(cx2, cy2, r * 0.9, -1.9, -0.5); c.stroke(); }
    // tronco com raízes abertas
    const tronco = new Path2D();
    tronco.moveTo(x - 230, y + 4); tronco.bezierCurveTo(x - 150, y - 10, x - 90, y - 60, x - 76, y - 160); tronco.bezierCurveTo(x - 66, y - 260, x - 70, y - 360, x - 56, y - 460);
    tronco.lineTo(x + 66, y - 460); tronco.bezierCurveTo(x + 76, y - 360, x + 80, y - 260, x + 88, y - 160); tronco.bezierCurveTo(x + 100, y - 60, x + 160, y - 10, x + 240, y + 4); tronco.closePath();
    c.fillStyle = rgb([14, 26, 30]); c.fill(tronco);
    // casca: veios verticais; quando a árvore reacende, os veios ganham luz quente subindo do chão
    c.save(); c.clip(tronco);
    for (let i = 0; i < 16; i++) { const bx = x - 90 + i * 12 + hash(i, 61) * 6, pts = [];
      for (let yy = y - 470; yy < y + 10; yy += 30) pts.push([bx + (vn(i * 3, yy * 0.01) - 0.5) * 10 + (bx - x) * Math.max(0, (yy - y + 140) / 140) * 0.8, yy]);
      c.strokeStyle = rgb(i % 3 ? [6, 14, 16] : [40, 58, 60], i % 3 ? 0.6 : 0.35); c.lineWidth = 1.5 + hash(i, 62) * 2; c.beginPath(); pts.forEach(([a, b], j) => j ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
      if (acesa > 0 && i % 3 === 0) { const sobe = smooth(0, 0.7, acesa), ytop = y - 470 * sobe;
        c.save(); c.beginPath(); c.rect(x - 300, ytop, 600, y - ytop + 20); c.clip();
        c.strokeStyle = rgb([255, 190, 100], 0.75 * acesa); c.lineWidth = 2; c.beginPath(); pts.forEach(([a, b], j) => j ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke(); c.restore(); } }
    c.restore();
    c.strokeStyle = rgb(COR.luzLua, 0.35); c.lineWidth = 2.4; c.beginPath(); c.moveTo(x + 236, y); c.bezierCurveTo(x + 158, y - 12, x + 100, y - 60, x + 88, y - 160); c.bezierCurveTo(x + 80, y - 260, x + 76, y - 360, x + 66, y - 460); c.stroke();
    cogumelo(c, x - 150, y, t, 0.9, 5); cogumelo(c, x + 150, y, t, 0.7, 8);
    // luz da toca: brasa fraca enquanto apagada, forte quando reacende
    const forca = 0.35 + 0.65 * acesa, p = (0.85 + 0.15 * Math.sin(t * 5) * Math.sin(t * 3.3)) * forca;
    const g = c.createRadialGradient(x, y - 30, 0, x, y - 30, 160 + 120 * acesa); g.addColorStop(0, rgb([255, 170, 80], 0.55 * p)); g.addColorStop(1, rgb([255, 170, 80], 0));
    c.fillStyle = g; c.fillRect(x - 300, y - 330, 600, 360);
    const gc = c.createRadialGradient(x, y + 6, 0, x, y + 6, 260); gc.addColorStop(0, rgb([255, 170, 80], 0.22 * p)); gc.addColorStop(1, rgb([255, 170, 80], 0));
    c.fillStyle = gc; c.fillRect(x - 260, y - 20, 520, 120);
    c.fillStyle = rgb(mixc([120, 70, 40], [255, 186, 96], forca), 0.95); c.beginPath(); c.moveTo(x - 38, y + 2); c.quadraticCurveTo(x - 40, y - 62, x, y - 64); c.quadraticCurveTo(x + 40, y - 62, x + 38, y + 2); c.fill();
    c.fillStyle = rgb([255, 226, 160], 0.8 * forca); c.beginPath(); c.moveTo(x - 20, y + 2); c.quadraticCurveTo(x - 22, y - 40, x, y - 42); c.quadraticCurveTo(x + 22, y - 40, x + 20, y + 2); c.fill();
    // copa acesa: vagalumes pousados na árvore inteira
    if (acesa > 0) for (let i = 0; i < 46; i++) { const [tx, ty, r] = tufos[i % tufos.length], a = hash(i, 71) * TAU, d = Math.sqrt(hash(i, 72)) * r * 0.9;
      if (hash(i, 73) > acesa) continue; vagalume(c, x + tx + Math.cos(a) * d * 1.1, y + ty + Math.sin(a) * d * 0.8, t, i + 300, 0.85); }
  }

  // ---------- o Breu: sombras, mariposas e espinhos ----------
  // m: 0 vivo; de 0 a 1 enquanto se desfaz (a sombra vira fumaça e solta vagalumes pequenos)
  function sombra(c, x, y, t, f, grande, m, k) {
    const s = grande ? 1.6 : 1, a = 1 - smooth(0, 0.7, m), cy = y - 20 * s, bal = Math.sin(t * 4 + k) * 2 * s;
    c.save(); c.globalAlpha = a;
    // fumaça em volta
    const g = c.createRadialGradient(x, cy, 0, x, cy, 48 * s * (1 + m)); g.addColorStop(0, rgb([40, 20, 60], 0.5)); g.addColorStop(1, rgb([40, 20, 60], 0));
    c.fillStyle = g; c.fillRect(x - 60 * s * (1 + m), cy - 60 * s * (1 + m), 120 * s * (1 + m), 120 * s * (1 + m));
    // fiapos de baixo
    c.strokeStyle = rgb(COR.breu); c.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const bx = x + (i - 2.5) * 7 * s, w = Math.sin(t * 6 + i * 1.3 + k) * 4 * s;
      c.lineWidth = (6 - Math.abs(i - 2.5)) * s; c.beginPath(); c.moveTo(bx, cy + 6 * s); c.quadraticCurveTo(bx + w - f * 4 * s, cy + 16 * s, bx - f * 8 * s + w, y - 2 + m * 10); c.stroke(); }
    // corpo: bolhas de breu que se mexem
    c.fillStyle = rgb(COR.breu);
    for (let i = 0; i < 9; i++) { const an = i / 9 * TAU + t * 0.8, r = (10 + 5 * Math.sin(t * 3 + i * 2 + k)) * s * (1 + m * 0.6), d = 10 * s * (1 + m);
      c.beginPath(); c.arc(x + Math.cos(an) * d, cy + Math.sin(an) * d * 0.8 + bal * 0.5, r, 0, TAU); c.fill(); }
    // pontas no topo (a grande tem uma coroa de chamas escuras)
    const np = grande ? 5 : 3;
    for (let i = 0; i < np; i++) { const px = x + (i - (np - 1) / 2) * 9 * s, h = (12 + 6 * Math.sin(t * 5 + i + k)) * s;
      c.beginPath(); c.moveTo(px - 6 * s, cy - 10 * s); c.quadraticCurveTo(px + f * 2 * s, cy - 14 * s - h * 0.6, px + f * 6 * s, cy - 14 * s - h); c.quadraticCurveTo(px + 4 * s, cy - 14 * s, px + 6 * s, cy - 8 * s); c.fill(); }
    // fio de luz da lua na borda
    c.strokeStyle = rgb(COR.luzLua, 0.3); c.lineWidth = 1.4; c.beginPath(); c.arc(x, cy + bal * 0.5, 19 * s, -1.6, -0.3); c.stroke();
    // olhos: frios, bravos, piscam
    if (m < 0.4) { const pisca = ((t + k * 0.9) % 3.7) < 0.1, ox = f * 5 * s, oy = cy - 2 * s;
      for (const dx of [-8, 8]) { const ex = x + ox + dx * s * 0.9;
        const go = c.createRadialGradient(ex, oy, 0, ex, oy, 12 * s); go.addColorStop(0, rgb(COR.olhoBreu, 0.6)); go.addColorStop(1, rgb(COR.olhoBreu, 0));
        c.fillStyle = go; c.fillRect(ex - 12 * s, oy - 12 * s, 24 * s, 24 * s);
        c.fillStyle = rgb(COR.olhoBreu); c.beginPath(); c.ellipse(ex, oy, 4.2 * s, pisca ? 0.6 : 3.4 * s, 0, 0, TAU); c.fill();
        c.fillStyle = rgb(COR.breu); c.beginPath(); c.moveTo(ex - 6 * s, oy - 6 * s); c.lineTo(ex + 6 * s, oy - 6 * s); c.lineTo(ex + 6 * s * Math.sign(-dx), oy - 1.5 * s); c.closePath(); c.fill(); } }
    c.restore();
    if (m > 0) soltaLuz(c, x, cy, m, k);
  }
  // quando o Breu se desfaz, a luz que ele tinha preso sobe em pontinhos quentes
  function soltaLuz(c, x, y, m, k) {
    for (let i = 0; i < 10; i++) { const a = hash(k, i) * TAU, d = 10 + m * (30 + hash(i, k + 3) * 40), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.6 - m * 60 * (0.5 + hash(i, k));
      const al = Math.sin(Math.PI * clamp(m, 0, 1)) * 0.9;
      const g = c.createRadialGradient(px, py, 0, px, py, 12); g.addColorStop(0, rgb(COR.vagalume, al)); g.addColorStop(1, rgb(COR.vagalume, 0));
      c.fillStyle = g; c.fillRect(px - 12, py - 12, 24, 24); }
  }
  function mariposa(c, x, y, t, f, m, k) {
    const a = 1 - smooth(0, 0.6, m), bate = Math.sin(t * 16 + k * 2);
    c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(f, 1);
    const asa = (ang, L, W, cima) => { c.save(); c.rotate(ang); c.scale(1, 0.35 + 0.65 * Math.abs(bate));
      c.fillStyle = rgb([30, 18, 46]); c.beginPath(); c.ellipse(-L * 0.5, 0, L * 0.6, W, 0, 0, TAU); c.fill();
      c.fillStyle = rgb([150, 140, 205], 0.55); c.beginPath(); c.arc(-L * 0.62, 0, W * 0.42, 0, TAU); c.fill();
      c.fillStyle = rgb(COR.breu); c.beginPath(); c.arc(-L * 0.62, 0, W * 0.22, 0, TAU); c.fill();
      if (cima) { c.strokeStyle = rgb(COR.luzLua, 0.35); c.lineWidth = 1.2; c.beginPath(); c.ellipse(-L * 0.5, 0, L * 0.6, W, 0, Math.PI * 1.1, Math.PI * 1.7); c.stroke(); }
      c.restore(); };
    asa(-2.3, 30, 13, true); asa(2.5, 22, 9, false); asa(-0.85, 30, 13, true); asa(0.65, 22, 9, false);
    c.fillStyle = rgb(COR.breu); c.beginPath(); c.ellipse(0, 0, 5, 12, 0.2, 0, TAU); c.fill();
    c.strokeStyle = rgb(COR.breu); c.lineWidth = 1.3; c.beginPath(); c.moveTo(2, -10); c.quadraticCurveTo(6, -20, 12, -22); c.moveTo(-1, -10); c.quadraticCurveTo(0, -21, 5, -25); c.stroke();
    c.fillStyle = rgb(COR.olhoBreu); c.beginPath(); c.arc(3, -8, 1.8, 0, TAU); c.fill();
    c.restore();
    // pó escuro caindo das asas
    for (let i = 0; i < 6; i++) { const u = (t * 0.8 + i / 6) % 1; c.fillStyle = rgb([150, 140, 205], 0.35 * (1 - u) * a); c.fillRect(x + Math.sin(i * 3 + t) * 10 - f * u * 20, y + 8 + u * 40, 1.6, 1.6); }
    if (m > 0) soltaLuz(c, x, y, m, k);
  }
  function espinhos(c, x, y, w, t, seed) {
    c.save(); c.lineCap = 'round';
    for (let v = 0; v < 4; v++) { const pts = [], amp = 10 + v * 4, base = y - 6 - v * 5;
      for (let i = 0; i <= 24; i++) { const u = i / 24, px = x + u * w, py = base - Math.sin(u * Math.PI) * amp * (0.6 + 0.4 * Math.sin(u * 9 + v * 2 + seed)) + Math.sin(t * 0.8 + u * 5 + v) * 1.2; pts.push([px, py]); }
      c.strokeStyle = rgb([24, 14, 34]); c.lineWidth = 4 - v * 0.5; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
      c.fillStyle = rgb([24, 14, 34]);
      for (let i = 1; i < 24; i += 2) { const [px, py] = pts[i], [qx, qy] = pts[i + 1], an = Math.atan2(qy - py, qx - px) + ((i + v) % 4 < 2 ? -1.3 : 1.3);
        c.beginPath(); c.moveTo(px + Math.cos(an + 1.5) * 2.2, py + Math.sin(an + 1.5) * 2.2); c.lineTo(px + Math.cos(an) * 9, py + Math.sin(an) * 9); c.lineTo(px + Math.cos(an - 1.5) * 2.2, py + Math.sin(an - 1.5) * 2.2); c.fill(); }
      c.strokeStyle = rgb([150, 120, 190], 0.25); c.lineWidth = 1; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b - 1.5) : c.moveTo(a, b - 1.5)); c.stroke(); }
    c.restore();
  }

  // ---------- semente de luz (dá um poder) ----------
  function semente(c, x, y, t, poder) {
    const by = y + Math.sin(t * 2) * 5, p = 0.8 + 0.2 * Math.sin(t * 4);
    const g = c.createRadialGradient(x, by, 0, x, by, 60); g.addColorStop(0, rgb([255, 214, 140], 0.6 * p)); g.addColorStop(0.3, rgb(COR.vagalume, 0.22)); g.addColorStop(1, rgb(COR.vagalume, 0));
    c.fillStyle = g; c.fillRect(x - 60, by - 60, 120, 120);
    for (let i = 0; i < 8; i++) { const a = t * 1.5 + i / 8 * TAU, r = 22 + Math.sin(t * 3 + i) * 2; c.fillStyle = rgb([255, 236, 190], 0.8); c.beginPath(); c.arc(x + Math.cos(a) * r, by + Math.sin(a) * r * 0.5, 1.6, 0, TAU); c.fill(); }
    c.fillStyle = rgb([255, 240, 200]); c.beginPath(); c.ellipse(x, by, 11, 14, 0, 0, TAU); c.fill();
    icone(c, x, by, poder, [170, 90, 30], 0.75);
  }
  // ícones dos poderes (na semente e no placar)
  function icone(c, x, y, poder, cor, s = 1) {
    c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = rgb(cor); c.fillStyle = rgb(cor); c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round';
    if (poder === 'pulo2') { for (const dy of [-4, 4]) { c.beginPath(); c.moveTo(-6, dy + 3); c.lineTo(0, dy - 3); c.lineTo(6, dy + 3); c.stroke(); } }
    else if (poder === 'investida') { c.beginPath(); c.moveTo(-8, 0); c.lineTo(7, 0); c.moveTo(2, -5); c.lineTo(7, 0); c.lineTo(2, 5); c.stroke(); c.lineWidth = 1.6; c.beginPath(); c.moveTo(-9, -5); c.lineTo(-3, -5); c.moveTo(-9, 5); c.lineTo(-3, 5); c.stroke(); }
    else { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); c.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); c.stroke(); } c.beginPath(); c.arc(0, 0, 2.6, 0, TAU); c.fill(); }
    c.restore();
  }

  // ---------- pedra-lanterna (ponto de volta): pilha de pedras com um nicho que acende ----------
  function pedraLuz(c, x, y, t, acesa) {
    const pedra = (cx, cy, rx, ry, cor) => { c.fillStyle = rgb(cor); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill();
      c.strokeStyle = rgb(COR.luzLua, 0.3); c.lineWidth = 1.2; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); };
    pedra(x, y - 9, 26, 11, [40, 52, 56]); pedra(x - 2, y - 27, 20, 10, [46, 58, 62]);
    c.fillStyle = rgb([44, 56, 60]); c.beginPath(); c.moveTo(x - 16, y - 34); c.lineTo(x - 13, y - 66); c.quadraticCurveTo(x, y - 78, x + 13, y - 66); c.lineTo(x + 16, y - 34); c.closePath(); c.fill();
    pedra(x, y - 70, 15, 6, [52, 64, 68]);
    c.fillStyle = rgb([12, 18, 22]); c.beginPath(); c.moveTo(x - 7, y - 38); c.lineTo(x - 7, y - 54); c.quadraticCurveTo(x, y - 62, x + 7, y - 54); c.lineTo(x + 7, y - 38); c.fill();
    c.fillStyle = rgb(COR.musgo, 0.9); c.beginPath(); c.ellipse(x - 8, y - 34, 10, 3, 0.2, 0, TAU); c.fill();
    const a = acesa, p = 0.85 + 0.15 * Math.sin(t * 6) * Math.sin(t * 2.7);
    if (a > 0) { const g = c.createRadialGradient(x, y - 46, 0, x, y - 46, 110 * a); g.addColorStop(0, rgb([255, 180, 90], 0.5 * p * a)); g.addColorStop(1, rgb([255, 180, 90], 0));
      c.fillStyle = g; c.fillRect(x - 120, y - 160, 240, 200);
      c.fillStyle = rgb([255, 200, 110], a); c.beginPath(); c.moveTo(x, y - 40); c.quadraticCurveTo(x - 5 - Math.sin(t * 9) * 1, y - 46, x + Math.sin(t * 7) * 1.5, y - 55); c.quadraticCurveTo(x + 5, y - 46, x, y - 40); c.fill(); }
    else { c.fillStyle = rgb([120, 240, 220], 0.35 + 0.15 * Math.sin(t * 2)); c.beginPath(); c.arc(x, y - 42, 2, 0, TAU); c.fill(); }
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

  // ---------- Lume, a raposa ----------
  // origem: entre as patas, no chão. f = 1 olhando pra direita. fase: ciclo da corrida. luz: 0 a 1 (quanto a lanterna brilha)
  function raposa(c, x, y, o, t) {
    const s = o.s ?? 1.4, f = o.f ?? 1, vy = o.vy ?? 0, noChao = o.noChao ?? true, corre = Math.min(1, Math.abs(o.vx ?? 0) / 200), luz = o.luz ?? 0;
    const ph = (o.fase ?? 0) * TAU, resp = Math.sin(t * 2.4) * 0.6, ferida = (o.tonto ?? 0) > 0;
    c.save(); c.translate(x, y);
    if (noChao) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0, 1, 34 * s / 1.25, 4.5, 0, 0, TAU); c.fill(); }
    c.scale(f * s, s);
    const incl = noChao ? -0.04 * corre * Math.sin(ph * 2) : clamp(vy / 1400, -0.35, 0.35);
    const sobe = noChao ? Math.abs(Math.sin(ph)) * 3 * corre + resp * (1 - corre) : 0;
    c.translate(0, -sobe); c.rotate(incl);
    const laranja = COR.raposa, claro = [250, 160, 74], escuro = [36, 20, 16], creme = [248, 236, 216], fundo = mixc(laranja, [30, 8, 20], 0.5);
    const pata = (px, py, a1, a2, l1, l2, frente) => {
      const kx = px + Math.sin(a1) * l1, ky = py + Math.cos(a1) * l1, ex = kx + Math.sin(a1 + a2) * l2, ey = ky + Math.cos(a1 + a2) * l2;
      c.lineCap = 'round';
      c.strokeStyle = rgb(frente ? mixc(laranja, [0, 0, 0], 0.12) : fundo); c.lineWidth = 7; c.beginPath(); c.moveTo(px, py); c.lineTo(kx, ky); c.stroke();
      c.strokeStyle = rgb(frente ? escuro : mixc(escuro, [0, 0, 0], 0.4)); c.lineWidth = 4.6; c.beginPath(); c.moveTo(kx, ky); c.lineTo(ex, ey); c.stroke();
      c.fillStyle = rgb(frente ? escuro : mixc(escuro, [0, 0, 0], 0.4)); c.beginPath(); c.ellipse(ex + 1.6, ey, 3.4, 2.2, 0, 0, TAU); c.fill();
    };
    // ângulos das patas: galope na corrida; encolhidas no pulo; abertas quando leva dano
    let A;
    if (ferida) A = [[-0.6, 0.3], [-0.4, 0.2], [0.7, -0.2], [0.5, -0.1]];
    else if (!noChao) { const up = vy < 0; A = up ? [[1.1, -1.6], [0.9, -1.4], [-0.9, 1.5], [-1.1, 1.6]] : [[0.7, -0.4], [0.5, -0.3], [-0.5, 0.6], [-0.3, 0.5]]; }
    else { const k = corre; A = [[Math.sin(ph) * 0.9 * k, -Math.max(0, Math.sin(ph + 1.2)) * 1.2 * k], [Math.sin(ph + 0.6) * 0.9 * k, -Math.max(0, Math.sin(ph + 1.8)) * 1.2 * k],
      [Math.sin(ph + Math.PI) * 0.8 * k, Math.max(0, Math.sin(ph + Math.PI + 1.2)) * 1.1 * k], [Math.sin(ph + Math.PI + 0.6) * 0.8 * k, Math.max(0, Math.sin(ph + Math.PI + 1.8)) * 1.1 * k]]; }
    pata(14, -16, A[1][0], A[1][1], 10, 9, false); pata(-15, -17, A[3][0], A[3][1], 10, 10, false);
    // rabo: contorno com tufos de pelo, ponta creme, balança com a corrida
    const rb = Math.sin(ph * 2) * 0.15 * corre + Math.sin(t * 1.7) * 0.08 + (noChao ? 0 : clamp(-vy / 2000, -0.3, 0.3));
    c.save(); c.translate(-24, -25); c.rotate(-0.58 + rb);
    const B = (u) => { const v = 1 - u; return [3 * v * v * u * -16 + 3 * v * u * u * -36 + u * u * u * -50, 3 * v * v * u * -8 + 3 * v * u * u * -10 + u * u * u * -2]; };
    const larg = (u) => (4 + 8.5 * Math.sin(Math.PI * Math.min(1, u * 0.62 + 0.04) ) ) * (u > 0.85 ? Math.sqrt(Math.max(0, (1 - u) / 0.15)) * 0.9 + 0.1 : 1);
    const cauda = new Path2D(), N = 26;
    for (let i = 0; i <= N; i++) { const u = i / N, [px, py] = B(u), [qx, qy] = B(Math.min(1, u + 0.01)), an = Math.atan2(qy - py, qx - px) - Math.PI / 2, w = larg(u) + (i % 2 && u > 0.25 ? 0.8 : 0);
      i ? cauda.lineTo(px + Math.cos(an) * w, py + Math.sin(an) * w) : cauda.moveTo(px + Math.cos(an) * w, py + Math.sin(an) * w); }
    for (let i = N; i >= 0; i--) { const u = i / N, [px, py] = B(u), [qx, qy] = B(Math.min(1, u + 0.01)), an = Math.atan2(qy - py, qx - px) + Math.PI / 2, w = larg(u) * 0.85;
      cauda.lineTo(px + Math.cos(an) * w, py + Math.sin(an) * w); }
    cauda.closePath();
    let g = c.createLinearGradient(0, -18, 0, 12); g.addColorStop(0, rgb(claro)); g.addColorStop(1, rgb(mixc(laranja, [0, 0, 0], 0.3)));
    c.fillStyle = g; c.fill(cauda);
    c.save(); c.clip(cauda);
    const [tx, ty] = B(0.97); c.fillStyle = rgb(creme); c.beginPath();
    for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, r = 9 + (i % 2 ? 1.8 : 0); c.lineTo(tx + 2 + Math.cos(a) * r, ty + Math.sin(a) * r); } c.fill();
    c.strokeStyle = rgb(mixc(laranja, [0, 0, 0], 0.35), 0.5); c.lineWidth = 1;
    for (let i = 0; i < 6; i++) { const [px, py] = B(0.15 + i * 0.11); c.beginPath(); c.moveTo(px + 2, py - 3); c.quadraticCurveTo(px - 2, py - 1, px - 5, py + 1.5); c.stroke(); }
    c.restore();
    c.strokeStyle = rgb(COR.luzLua, 0.75); c.lineWidth = 1.3; c.beginPath();
    for (let i = 2; i <= N - 2; i++) { const u = i / N, [px, py] = B(u), [qx, qy] = B(Math.min(1, u + 0.01)), an = Math.atan2(qy - py, qx - px) - Math.PI / 2, w = larg(u) + (i % 2 && u > 0.25 ? 0.8 : 0);
      i > 2 ? c.lineTo(px + Math.cos(an) * w, py + Math.sin(an) * w) : c.moveTo(px + Math.cos(an) * w, py + Math.sin(an) * w); }
    c.stroke();
    c.restore();
    // corpo
    const corpo = new Path2D(); corpo.moveTo(-27, -22); corpo.bezierCurveTo(-26, -37, 14, -39, 25, -31); corpo.bezierCurveTo(31, -25, 27, -14, 18, -12); corpo.bezierCurveTo(4, -10, -15, -10, -23, -14); corpo.closePath();
    g = c.createLinearGradient(0, -39, 0, -10); g.addColorStop(0, rgb(claro)); g.addColorStop(0.6, rgb(laranja)); g.addColorStop(1, rgb(mixc(laranja, [0, 0, 0], 0.3)));
    c.fillStyle = g; c.fill(corpo);
    c.save(); c.clip(corpo);
    c.fillStyle = rgb(creme, 0.9); c.beginPath(); c.ellipse(-2, -9, 22, 5, 0, 0, TAU); c.fill();                                    // barriga
    c.strokeStyle = rgb(mixc(laranja, [0, 0, 0], 0.35), 0.22); c.lineWidth = 1;                                                       // pelo
    for (let i = 0; i < 11; i++) { const px = -22 + i * 4.3, py = -31 + Math.abs(i - 5) * 0.5; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px - 3, py + 3, px - 5, py + 6); c.stroke(); }
    c.strokeStyle = rgb(claro, 0.35); for (let i = 0; i < 6; i++) { const px = -16 + i * 6, py = -22; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px - 3, py + 2, px - 5, py + 4); c.stroke(); }
    c.restore();
    // peito: tufo creme serrilhado
    c.fillStyle = rgb(creme); c.beginPath(); c.moveTo(19, -30); c.quadraticCurveTo(29, -29, 29, -22);
    c.lineTo(26, -20); c.lineTo(27, -17.5); c.lineTo(23, -17); c.lineTo(23.5, -14.5); c.quadraticCurveTo(17, -18, 19, -30); c.fill();
    c.strokeStyle = rgb(COR.luzLua, 0.8); c.lineWidth = 1.4; c.beginPath(); c.moveTo(-25, -30); c.bezierCurveTo(-19, -38, 14, -39, 24, -32); c.stroke();
    pata(16, -16, A[0][0], A[0][1], 10, 9, true); pata(-14, -17, A[2][0], A[2][1], 10, 10, true);
    // lanterna no pescoço: cordão, tampa de latão, vidro que brilha com os vagalumes guardados
    const sw = Math.sin(t * 3) * 0.08 + corre * Math.sin(ph * 2) * 0.25 + (noChao ? 0 : clamp(vy / 2500, -0.35, 0.35)) - incl;
    c.save(); c.translate(24, -25); c.rotate(sw); c.scale(1.25, 1.25);
    c.strokeStyle = rgb([70, 40, 24]); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3, -1); c.lineTo(0, 9); c.lineTo(3, -1); c.stroke();
    const gl = c.createRadialGradient(0, 15, 0, 0, 15, 14 + 40 * luz); gl.addColorStop(0, rgb([255, 200, 110], 0.25 + 0.55 * luz)); gl.addColorStop(1, rgb([255, 200, 110], 0));
    c.fillStyle = gl; c.fillRect(-60, -40, 120, 110);
    c.fillStyle = rgb([196, 146, 70]); c.fillRect(-4, 8, 8, 2.6); c.fillRect(-1.2, 6, 2.4, 2);
    c.fillStyle = rgb(mixc([90, 70, 50], [255, 214, 140], 0.3 + 0.7 * luz)); c.beginPath(); c.roundRect(-3.6, 10.6, 7.2, 9, 2); c.fill();
    c.fillStyle = rgb([255, 246, 220], 0.4 + 0.6 * luz); c.beginPath(); c.arc(0, 15, 1.4 + luz * 1.2, 0, TAU); c.fill();
    c.fillStyle = rgb([150, 104, 50]); c.fillRect(-4, 19.6, 8, 2);
    c.restore();
    // cabeça
    c.save(); c.translate(26, -32); c.rotate(ferida ? -0.25 : noChao ? Math.sin(ph * 2) * 0.05 * corre : -incl * 0.5);
    const orelha = (ox, cor1, frente) => { c.fillStyle = rgb(cor1); c.beginPath(); c.moveTo(ox - 6, -6); c.quadraticCurveTo(ox - 3, -16, ox + 1, -23); c.quadraticCurveTo(ox + 5, -14, ox + 7, -5); c.fill();
      if (frente) { c.fillStyle = rgb([250, 214, 190]); c.beginPath(); c.moveTo(ox - 2.5, -8); c.quadraticCurveTo(ox - 1, -14, ox + 1, -18); c.quadraticCurveTo(ox + 3, -13, ox + 4, -7); c.fill(); }
      c.fillStyle = rgb(escuro); c.beginPath(); c.moveTo(ox - 2.4, -16); c.quadraticCurveTo(ox - 1, -20, ox + 1, -23); c.quadraticCurveTo(ox + 3, -19, ox + 4.2, -15.5); c.closePath(); c.fill(); };
    orelha(-5, mixc(laranja, [0, 0, 0], 0.4), false); orelha(2, claro, true);
    // bochecha com tufo creme pra trás
    c.fillStyle = rgb(creme); c.beginPath(); c.moveTo(-6, -1); c.lineTo(-14, 1); c.lineTo(-9, 3); c.lineTo(-14, 6); c.lineTo(-7, 6.5); c.lineTo(-10, 10); c.lineTo(0, 8); c.closePath(); c.fill();
    const cab = new Path2D(); cab.moveTo(-9, -6); cab.bezierCurveTo(-8, -13, 6, -14, 10, -7); cab.lineTo(21, 0); cab.bezierCurveTo(23, 2, 21, 5, 17, 5); cab.bezierCurveTo(8, 8, -4, 8, -9, 3); cab.closePath();
    g = c.createLinearGradient(0, -14, 0, 8); g.addColorStop(0, rgb(claro)); g.addColorStop(1, rgb(mixc(laranja, [0, 0, 0], 0.15)));
    c.fillStyle = g; c.fill(cab);
    c.save(); c.clip(cab); c.fillStyle = rgb(creme); c.beginPath(); c.moveTo(-3, 9); c.quadraticCurveTo(6, 0, 23, 2.5); c.lineTo(23, 10); c.lineTo(-4, 10); c.fill(); c.restore();
    // nariz com brilho
    c.fillStyle = rgb(escuro); c.beginPath(); c.ellipse(20.8, 1.4, 2.3, 1.8, 0.3, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(20.6, 0.6, 0.6, 0, TAU); c.fill();
    // olho: íris âmbar, pupila, brilho; pisca de vez em quando; fecha apertado quando leva dano
    const pisca = ((t + 1.3) % 4.1) < 0.12;
    if (pisca || ferida) { c.strokeStyle = rgb(escuro); c.lineWidth = 1.4; c.beginPath(); if (ferida) { c.moveTo(4, -6.5); c.lineTo(8.5, -4.5); c.lineTo(4, -2.5); } else { c.moveTo(3.8, -4); c.quadraticCurveTo(6.5, -2.6, 9.2, -4); } c.stroke(); }
    else { c.fillStyle = rgb(escuro); c.beginPath(); c.ellipse(6.6, -4.2, 3, 2.5, 0.2, 0, TAU); c.fill();
      c.fillStyle = rgb([230, 150, 40]); c.beginPath(); c.ellipse(7.1, -4.2, 2.1, 1.9, 0.2, 0, TAU); c.fill();
      c.fillStyle = rgb([20, 10, 8]); c.beginPath(); c.ellipse(7.5, -4.2, 0.9, 1.6, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.arc(8, -5.2, 0.75, 0, TAU); c.fill(); }
    c.strokeStyle = rgb(escuro, 0.7); c.lineWidth = 1; c.beginPath(); c.moveTo(3.2, -7.4); c.quadraticCurveTo(6.5, -8.6, 9.6, -7); c.stroke();     // sobrancelha
    c.strokeStyle = rgb(creme, 0.55); c.lineWidth = 0.6;                                                                                      // bigodes
    for (const [dy, ex] of [[-0.5, 30], [1.5, 31], [3.2, 29]]) { c.beginPath(); c.moveTo(17, 2 + dy * 0.3); c.quadraticCurveTo(23, dy, ex, dy - 1 + Math.sin(t * 2 + dy) * 0.5); c.stroke(); }
    c.strokeStyle = rgb(COR.luzLua, 0.8); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8, -9); c.bezierCurveTo(-4, -14, 6, -13, 10, -7); c.lineTo(20.5, -0.5); c.stroke();
    c.restore();
    c.restore();
  }

  // ---------- efeitos dos poderes ----------
  function efeitoPulo2(c, x, y, u) {           // anel de luz embaixo das patas
    const r = 14 + 60 * Math.sqrt(u), a = (1 - u) * 0.9;
    c.save(); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgb([255, 210, 130], a); c.lineWidth = 3 * (1 - u) + 1; c.beginPath(); c.ellipse(x, y, r, r * 0.3, 0, 0, TAU); c.stroke();
    for (let i = 0; i < 10; i++) { const an = i / 10 * TAU, d = r * 1.1; c.fillStyle = rgb([255, 230, 170], a); c.fillRect(x + Math.cos(an) * d, y + Math.sin(an) * d * 0.3 + u * 20, 2, 2); }
    c.restore();
  }
  function efeitoClarao(c, x, y, u) {           // onda de luz quente que cresce até o raio do poder
    const r = FIS.raioLuz * (1 - Math.pow(1 - Math.min(1, u * 1.4), 3)), a = 1 - u;
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 0, x, y, r + 1); g.addColorStop(0, rgb([255, 220, 150], 0.5 * a)); g.addColorStop(0.7, rgb([255, 180, 90], 0.25 * a)); g.addColorStop(1, rgb([255, 180, 90], 0));
    c.fillStyle = g; c.fillRect(x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4);
    c.strokeStyle = rgb([255, 236, 190], 0.9 * a); c.lineWidth = 4 * a + 1; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    for (let i = 0; i < 16; i++) { const an = i / 16 * TAU + 0.2, r0 = r * 0.5, r1 = r * (0.95 + hash(i, 5) * 0.3);
      c.strokeStyle = rgb([255, 226, 160], 0.5 * a); c.lineWidth = 2; c.beginPath(); c.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c.stroke(); }
    c.restore();
  }
  function rastroInvestida(c, R, cam, t, u) {   // cópias da raposa ficando pra trás + riscos de luz
    for (let k = 4; k >= 1; k--) { c.save(); c.globalAlpha = 0.18 * (1 - u) * (1 - k / 5);
      raposa(c, R.x - cam - R.dashDir * k * 30, R.y, { ...R, f: R.dashDir, vx: 280, noChao: false, vy: 0 }, t); c.restore(); }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const yy = R.y - 12 - i * 6 - hash(i, 3) * 4, L = 80 + hash(i, 4) * 90, x0 = R.x - cam - R.dashDir * 20;
      const g = c.createLinearGradient(x0, 0, x0 - R.dashDir * L, 0); g.addColorStop(0, rgb([255, 214, 140], 0.7 * (1 - u))); g.addColorStop(1, rgb([255, 214, 140], 0));
      c.strokeStyle = g; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 - R.dashDir * L, yy); c.stroke(); }
    c.restore();
  }

  // ---------- primeiro plano: samambaias grandes e galhos pendurados, escuros e desfocados ----------
  function frente(c, cam, t, galhos) {
    const esp = 260, i0 = Math.floor((cam - 300) / esp), i1 = Math.ceil((cam + 1580) / esp);
    for (let i = i0; i <= i1; i++) { if (hash(i, 31) < 0.35) continue;
      const x = i * esp + hash(i, 32) * 140 - cam, alt = 90 + hash(i, 33) * 120;
      for (let k = 0; k < 5; k++) samambaia(c, x + (k - 2) * 10, 740, alt * (0.7 + hash(i, k + 40) * 0.4), (k - 2) * 0.42 + (hash(i, k) - 0.5) * 0.2, t, COR.frente, 0.16, i * 5 + k); }
    if (!galhos) return;
    const eg = 1100, j0 = Math.floor((cam - 600) / eg), j1 = Math.ceil((cam + 1880) / eg);
    for (let j = j0; j <= j1; j++) { const x = j * eg + hash(j, 91) * 300 - cam, d = hash(j, 92) > 0.5 ? 1 : -1, b = Math.sin(t * 0.7 + j) * 3;
      c.strokeStyle = rgb(COR.frente); c.lineWidth = 14; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - d * 40, -20); c.quadraticCurveTo(x + d * 120, 50 + b, x + d * 320, 40 + b); c.stroke();
      c.fillStyle = rgb(COR.frente);
      for (let k = 0; k < 26; k++) { const u = k / 26, px = mix(x, x + d * 320, u) + (hash(j, k) - 0.5) * 30, py = 30 + Math.sin(u * Math.PI) * 30 + b + hash(j, k + 30) * 40, L = 22 + hash(j, k + 60) * 20, an = Math.PI / 2 + (hash(j, k + 90) - 0.5) * 1.2 + Math.sin(t * 1.2 + k) * 0.05;
        c.beginPath(); c.ellipse(px + Math.cos(an) * L * 0.5, py + Math.sin(an) * L * 0.5, L * 0.5, L * 0.18, an, 0, TAU); c.fill(); } }
  }

  // ---------- placar: vidas, vagalumes e poderes ----------
  function placar(c, o) {
    const vidas = o.vidas ?? 3, pegos = (o.pegos ?? []).length, poderes = o.poderes ?? [];
    c.save(); c.translate(34, 30);
    c.fillStyle = 'rgba(4,12,18,0.55)'; c.beginPath(); c.roundRect(0, 0, 300, 58, 16); c.fill();
    c.strokeStyle = rgb(COR.luzLua, 0.18); c.lineWidth = 1.2; c.stroke();
    for (let i = 0; i < 3; i++) { const hx = 26 + i * 30, hy = 29, cheio = i < vidas;
      c.beginPath(); c.moveTo(hx, hy + 9); c.bezierCurveTo(hx - 14, hy, hx - 10, hy - 11, hx, hy - 5); c.bezierCurveTo(hx + 10, hy - 11, hx + 14, hy, hx, hy + 9);
      c.fillStyle = cheio ? rgb([255, 140, 60]) : 'rgba(255,255,255,0.12)'; c.fill(); if (cheio) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.arc(hx - 4, hy - 3, 2, 0, TAU); c.fill(); } }
    vagalume(c, 128, 29, o.t ?? 0, 999);
    c.fillStyle = rgb([255, 236, 200]); c.font = '900 22px Sans'; c.textBaseline = 'middle'; c.fillText(`${pegos}/${VAGALUMES.length}`, 144, 30);
    ['pulo2', 'investida', 'clarao'].forEach((p, i) => { const cx = 222 + i * 28, tem = poderes.includes(p);
      c.fillStyle = tem ? rgb([255, 214, 140], 0.95) : 'rgba(255,255,255,0.08)'; c.beginPath(); c.arc(cx, 29, 12, 0, TAU); c.fill();
      icone(c, cx, 29, p, tem ? [120, 60, 20] : [120, 150, 160], 0.75); });
    c.restore();
  }

  // ---------- quadro inteiro ----------
  // o: { t, camX, raposa (estado da simulação ou {x,y,vx,vy,noChao,fase,f}), pegos, mortos, poderes, acesas, vidas,
  //      efeitos via estado (pulo2, clarao, dashT0), arvore (0..1), placar, galhos, tInim (tempo dos inimigos) }
  function draw(cv, o = {}) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, z = o.zoom ?? 1, S0 = W / 1280, S = S0 * z, t = o.t ?? 0, tI = o.tInim ?? t;
    const R = o.raposa, cam = o.camX ?? (R ? camera(R.x) : 0), oy = (H / S0 - 720) / 2;
    // zoom de câmera: amplia em volta do ponto (zx, zy) da tela de 1280×720
    const ox = z === 1 ? 0 : W / 2 - (o.zx ?? 640) * S, oyy = (z === 1 ? 0 : H / 2 - ((o.zy ?? 360) + oy) * S) + oy * S;
    const M = (q) => q.setTransform(S, 0, 0, S, ox, oyy);
    const so = (k) => !o.mostra || o.mostra.includes(k);       // mostra só algumas camadas (para explicar)
    const tex = o.textura !== false;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.setTransform(S, 0, 0, S, ox, oyy - oy * S); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none';
    c.save(); c.translate(0, oy);
    if (so('ceu')) ceu(c, t);
    if (so('montes')) {
    montanha(c, cam * 0.08, 520, 230, 0.0016, COR.monte1, 3.1, 0.18);
    nevoa(c, 470, 70, 0.22, t, 6, 1);
    montanha(c, cam * 0.16, 560, 170, 0.0028, COR.monte2, 8.7, 0.14);
    nevoa(c, 520, 60, 0.2, t, 9, 2); }
    let [lc, l] = camada(W, H, 'p'); M(l);
    if (so('longe')) pinheiros(l, cam * 0.3, 600, 70, 120, 230, COR.pinho, 11, 0.16); if (tex) pinta(l, lc, S, cam * 0.3, 0.16);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lc, 0, 0); M(c);
    if (so('longe')) nevoa(c, 590, 70, 0.26, t, 12, 3);
    // vagalumes pequenos e longe (os que ainda estão soltos pela floresta)
    if (so('longe')) for (let i = 0; i < 26; i++) { const x = ((hash(i, 81) * 1600 - cam * 0.4 + Math.sin(t * 0.5 + i) * 20) % 1600 + 1600) % 1600 - 160, y = 380 + hash(i, 82) * 200 + Math.sin(t * 0.9 + i * 2) * 8, p = 0.5 + 0.5 * Math.sin(t * 3 + i * 5);
      const g = c.createRadialGradient(x, y, 0, x, y, 8); g.addColorStop(0, rgb(COR.vagalume, 0.5 * p)); g.addColorStop(1, rgb(COR.vagalume, 0)); c.fillStyle = g; c.fillRect(x - 8, y - 8, 16, 16); }
    [lc, l] = camada(W, H, 'a'); M(l);
    if (so('meio')) arvores(l, cam * 0.55, t); if (tex) pinta(l, lc, S, cam * 0.55, 0.14);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lc, 0, 0); M(c);
    if (so('meio')) nevoa(c, 640, 60, 0.24, t, 16, 4);
    if (so('ceu')) raios(c, t);
    // camada do jogo
    if (so('jogo')) agua(c, cam, t);
    [lc, l] = camada(W, H, 'j'); M(l);
    if (so('jogo')) { toca(l, cam, t, o.arvore ?? 0); chao(l, cam, t); } if (tex) pinta(l, lc, S, cam, 0.12);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lc, 0, 0); M(c);
    if (so('jogo')) {
    COGUMELOS.forEach(([x, y], k) => { if (x - cam > -80 && x - cam < 1360) cogumelo(c, x - cam, y, t, 1, k); });
    for (const [x, y, w] of ESPINHOS) if (x - cam > -150 && x - cam < 1400) espinhos(c, x - cam, y, w, t, x);
    const acesas = new Map((o.acesas ?? []).map(([k, ta]) => [k, ta]));
    LANTERNAS.forEach(([x, y], k) => { if (x - cam > -150 && x - cam < 1430) pedraLuz(c, x - cam, y, t, acesas.has(k) ? smooth(0, 0.6, t - acesas.get(k)) : 0); });
    const poderes = o.poderes ?? [];
    SEMENTES.forEach((s) => { if (!poderes.includes(s.poder) && s.x - cam > -80 && s.x - cam < 1360) semente(c, s.x - cam, s.y, t, s.poder); });
    // inimigos (os desfeitos somem em 0,9 s)
    const mortos = new Map((o.mortos ?? []).map(([k, tm]) => [k, tm]));
    INIMIGOS.forEach((e, k) => { let m = 0; if (mortos.has(k)) { m = (t - mortos.get(k)) / 0.9; if (m >= 1) return; }
      const p = (o.posInim && o.posInim[k]) || posInimigo(e, mortos.has(k) ? mortos.get(k) : tI); if (p.x - cam < -120 || p.x - cam > 1400) return;
      if (e.tipo === 'sombra') sombra(c, p.x - cam, p.y, t, p.f, e.grande, Math.max(0, m), k); else mariposa(c, p.x - cam, p.y, t, p.f, Math.max(0, m), k); });
    const pegos = new Set(o.pegos ?? []);
    VAGALUMES.forEach(([x, y], k) => { if (!pegos.has(k) && x - cam > -60 && x - cam < 1340) vagalume(c, x - cam, y, t, k); });
    if (R) {
      // vagalumes pegos: os primeiros voam em volta da raposa, o resto vai pra lanterna (que brilha mais)
      const lista = [...pegos], f = R.f ?? 1;
      lista.slice(-6).forEach((k, j) => { const a = t * 1.7 + j * 2.1;
        const px = R.x - cam - f * (34 + j * 10) + Math.cos(a) * 12, py = R.y - 58 - Math.sin(a * 1.3) * 10 - (j % 3) * 8;
        vagalume(c, px, py, t, k + 100, 0.9); });
      const n = pegos.size, luz = n / VAGALUMES.length;
      if (n) { const g = c.createRadialGradient(R.x - cam, R.y - 30, 0, R.x - cam, R.y - 30, 130 + n * 7); g.addColorStop(0, rgb(COR.vagalume, Math.min(0.3, 0.07 + n * 0.015))); g.addColorStop(1, rgb(COR.vagalume, 0));
        c.fillStyle = g; c.fillRect(R.x - cam - 300, R.y - 330, 600, 600); }
      if (R.pulo2 && t >= R.pulo2[0] && t - R.pulo2[0] < 0.5) efeitoPulo2(c, R.pulo2[1] - cam, R.pulo2[2], (t - R.pulo2[0]) / 0.5);
      if (R.dashT0 != null && t >= R.dashT0 && t - R.dashT0 < FIS.dashT + 0.15) rastroInvestida(c, R, cam, t, clamp((t - R.dashT0) / (FIS.dashT + 0.15), 0, 1));
      c.save(); if ((R.invul ?? 0) > 0 && Math.floor(t * 16) % 2) c.globalAlpha = 0.35;
      raposa(c, R.x - cam, R.y, { ...R, luz }, t); c.restore();
      if (R.clarao && t >= R.clarao[0] && t - R.clarao[0] < 0.8) efeitoClarao(c, R.clarao[1] - cam, R.clarao[2], (t - R.clarao[0]) / 0.8);
    }
    // poeira/pólen no ar
    for (let i = 0; i < 70; i++) { const x = (hash(i, 51) * 1400 - cam * 0.9 + t * (8 + hash(i, 52) * 10)) % 1400, xx = x < 0 ? x + 1400 : x, y = 200 + hash(i, 53) * 480 + Math.sin(t * 0.8 + i) * 10;
      c.fillStyle = rgb(COR.luzLua, 0.25 * hash(i, 54)); c.fillRect(xx - 60, y, 1.6, 1.6); }
    }
    // primeiro plano desfocado
    [lc, l] = camada(W, H, 'f'); M(l); if (so('frente')) frente(l, cam * 1.35, t, o.galhos !== false);
    c.setTransform(1, 0, 0, 1, 0, 0); c.filter = `blur(${2.5 * S}px)`; c.drawImage(lc, 0, 0); c.filter = 'none';
    M(c);
    c.restore();
    if (o.pos !== false) posProc(cv, c, W, H, t);
    if (o.placar) { c.setTransform(S0, 0, 0, S0, 0, (oy + (o.placarY ?? 0)) * S0); placar(c, { ...o, t }); }
  }

  return { draw, simula, motor, camera, posInimigo, FIS, CHAO, PEDRAS, VAGALUMES, TOCA, LARGURA, INIMIGOS, ESPINHOS, SEMENTES, LANTERNAS,
    raposa, vagalume, cogumelo, sombra, mariposa, semente, icone, espinhos, pedraLuz, COR };
})();
if (typeof module !== 'undefined') module.exports = Jogo;
