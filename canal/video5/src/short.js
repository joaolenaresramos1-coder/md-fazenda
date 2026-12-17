// short.js: o Short inteiro (1080x1920). Cada fala do roteiro tem o seu plano; a câmera anda devagar,
// os cortes são secos (com 0,12 s de mistura) e a legenda acompanha cada palavra dita.
// Precisa de palito.js e legendas.js (window.SHORT: tempos de cada fala e de cada palavra).
const Short = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const P = Palito.POSES;
  // um plano por fala: devolve { cena, zoom: [inicio, fim], foco: [x, y] (0..1), ...opções }
  const PLANOS = {
    s1: (u) => ({ cena: 'retrato', bx: 820, by: 1950, lampX: 420, braco: [2.75, 0.25], zoom: [1.0, 1.09], foco: [0.35, 0.4] }),
    s2: (u) => ({ cena: 'lab', cam: [mix(1450, 470, ease(u * 1.25)), mix(60, 0, ease(u * 1.25)), mix(560, 1060, ease(u * 1.25))], mariposaLab: false }),
    s3: (u) => u < 0.62 ? { cena: 'lab', cam: [mix(470, 790, ease(u / 0.62)), mix(0, 380, ease(u / 0.62)), mix(1060, 440, ease(u / 0.62))], mariposaLab: false }
                       : { cena: 'painel', pinca: -1, ms: 0.001, zoom: [1.12, 1.0], foco: [0.5, 0.5] },
    s4: (u) => ({ cena: 'lab', problema: true, u, mariposaLab: false, cam: [520, 260, 960],
                  b1: { pose: P.coca, x: 800, y: 1290, f: 1, olhos: 'normal', boca: 'triste' },
                  b2: { pose: Palito.misturaPose(P.pe, P.susto, ease(u * 3)), x: 1230, y: 1310, f: -1, olhos: 'surpreso', boca: 'o' } }),
    s5: (u) => ({ cena: 'painel', pinca: -1, lupa: true, lupaX: mix(250, 540, ease(u * 1.6)), lupaY: mix(1500, 960, ease(u * 1.6)), zoom: [1.0, 1.06], foco: [0.5, 0.5] }),
    s6: (u) => u < 0.36 ? { cena: 'painel', pinca: ease(u / 0.2), my: 960 - 260 * ease((u - 0.2) / 0.16), zoom: [1.04, 1.0], foco: [0.5, 0.5] }
                       : { cena: 'caderno', fita: mix(0.4, 1.2, ease((u - 0.36) / 0.2)), escrita: ease((u - 0.6) / 0.36), zoom: [1.0, 1.08], foco: [0.5, 0.62] },
    s7: (u) => ({ cena: 'carta', circulo: ease((u - 0.05) / 0.3), zoom: [1.0, 1.1], foco: [0.45, 0.42] }),
    s8: (u) => ({ cena: 'retrato', bx: 820, by: 1950, lampX: 420, braco: [2.75, 0.25], boca: 'sorriso', olhos: 'normal', zoom: [1.1, 1.0], foco: [0.35, 0.4] }),
    s9: (u) => ({ cena: 'museu', zoom: [1.0, 1.12], foco: [0.5, 0.5] }),
    s10: (u) => ({ cena: 'final', u, zoom: [1.0, 1.1], foco: [0.62, 0.45] }),
  };
  const LIN = () => window.SHORT.linhas;
  function planoEm(t) {
    const L = LIN(); let i = 0; while (i < L.length - 1 && t >= L[i + 1].start - 0.05) i++;
    const ini = i === 0 ? 0 : L[i].start - 0.05, fim = i === L.length - 1 ? window.SHORT.total : L[i + 1].start - 0.05;
    const u = clamp((t - ini) / (fim - ini), 0, 1);
    return { id: L[i].id, i, u, ...PLANOS[L[i].id](u) };
  }
  const F = {}; const tela = (W, H, k) => { if (!F[k] || F[k].width !== W) { F[k] = document.createElement('canvas'); F[k].width = W; F[k].height = H; } return F[k]; };
  function pinta(c, W, H, t, pl, nome) {
    const cv = tela(W, H, nome); Palito.draw(cv, { ...pl, t });
    const z = pl.zoom ? mix(pl.zoom[0], pl.zoom[1], ease(pl.u)) : 1, fx = (pl.foco ?? [0.5, 0.5])[0] * W, fy = (pl.foco ?? [0.5, 0.5])[1] * H;
    c.save(); c.translate(fx, fy); c.scale(z, z); c.translate(-fx, -fy); c.drawImage(cv, 0, 0); c.restore();
  }
  // legenda: pedaços de até 3 palavras; a palavra dita cresce; as marcadas em MAIÚSCULAS no roteiro ficam laranja
  function legenda(c, W, H, t) {
    const L = LIN(); let ln = null;
    for (const l of L) if (t >= l.palavras[0][1] - 0.08 && t <= l.fim + 0.35) ln = l;
    if (!ln) return;
    const ws = ln.palavras, pedacos = []; let cur = [];
    for (const w of ws) { cur.push(w); const txt = cur.map(x => x[0]).join(' ');
      if (cur.length >= 3 || txt.length > 15 || /[.,:!?]$/.test(w[0])) { pedacos.push(cur); cur = []; } }
    if (cur.length) pedacos.push(cur);
    let p = pedacos[0]; for (const q of pedacos) if (t >= q[0][1] - 0.08) p = q;
    const fs = 92, y = H * 0.71;
    c.save(); c.font = `900 ${fs}px Sans`; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const pal = p.map(([w, tt]) => ({ txt: w.replace(/[.,:]$/, '').toUpperCase(), forte: w.replace(/[^A-Za-zÀ-ú]/g, '').length > 1 && w.replace(/[^A-Za-zÀ-ú0-9]/g, '') === w.replace(/[^A-Za-zÀ-ú0-9]/g, '').toUpperCase() && /[A-Z]/.test(w), tt }));
    const esp = fs * 0.3, larg = pal.reduce((s, w) => s + c.measureText(w.txt).width + esp, 0) - esp;
    let linhas = [pal]; if (larg > W * 0.88) { const m = Math.ceil(pal.length / 2); linhas = [pal.slice(0, m), pal.slice(m)]; }
    linhas.forEach((lp, li) => {
      // a palavra que está sendo dita cresce; a largura dela já entra crescida na conta, pra não cobrir a vizinha
      const escala = w => { const dita = t >= w.tt - 0.04, agora = dita && t < w.tt + 0.22; return agora ? 1 + 0.12 * Math.sin(clamp((t - w.tt + 0.04) / 0.26, 0, 1) * Math.PI) : 1; };
      const lw = lp.reduce((s, w) => s + c.measureText(w.txt).width * escala(w) + esp, 0) - esp; let x = (W - lw) / 2;
      const yy = y + (li - (linhas.length - 1) / 2) * fs * 1.1;
      for (const w of lp) { const sc = escala(w), ww = c.measureText(w.txt).width, dita = t >= w.tt - 0.04;
        c.save(); c.translate(x + ww * sc / 2, yy); c.scale(sc, sc);
        c.lineWidth = 18; c.strokeStyle = 'rgba(16,10,6,.95)'; c.strokeText(w.txt, -ww / 2, 0);
        c.fillStyle = !dita ? 'rgba(255,248,234,.55)' : w.forte ? '#f68c28' : '#fff8ea'; c.fillText(w.txt, -ww / 2, 0); c.restore();
        x += ww * sc + esp; } });
    c.restore();
  }
  function draw(cv, t) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height;
    const pl = planoEm(t);
    pinta(c, W, H, t, pl, 'a');
    // mistura curta no corte (0,12 s) com o plano anterior
    const L = LIN(), ini = pl.i === 0 ? 0 : L[pl.i].start - 0.05;
    if (pl.i > 0 && t - ini < 0.12) { const ant = { ...PLANOS[L[pl.i - 1].id](1), u: 1 }; c.save(); c.globalAlpha = 1 - (t - ini) / 0.12; pinta(c, W, H, t, ant, 'b'); c.restore(); }
    // dentro de s3 e s6 há um corte no meio do plano: também misturado
    for (const [id, uc] of [['s3', 0.62], ['s6', 0.36]]) if (pl.id === id && pl.u >= uc) { const L2 = L[pl.i], fim = pl.i === L.length - 1 ? window.SHORT.total : L[pl.i + 1].start - 0.05;
      const tc = ini + uc * (fim - ini); if (t - tc < 0.12) { const ant = { ...PLANOS[id](uc - 0.001), u: uc - 0.001 }; c.save(); c.globalAlpha = 1 - (t - tc) / 0.12; pinta(c, W, H, t, ant, 'b'); c.restore(); } }
    legenda(c, W, H, t);
    // fade de entrada
    if (t < 0.25) { c.fillStyle = `rgba(0,0,0,${1 - t / 0.25})`; c.fillRect(0, 0, W, H); }
  }
  return { draw, planoEm, PLANOS };
})();
