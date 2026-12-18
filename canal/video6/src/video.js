// video.js — linha do tempo do vídeo "Um jogo de plataforma feito só com código (Claude Code)".
// render(t) desenha o frame do segundo t. Cada shot começa e termina amarrado a uma fala do roteiro.
// Toda partida que aparece é a simulação do jogo rodando com uma lista de teclas (Jogo.simula): nada é animado à mão.
// As imagens em erros/ são renders reais desta produção, salvos no histórico da sessão.

const TL = window.TL;
const LINHA = Object.fromEntries(TL.lines.map(l => [l.id, l]));
const L = id => LINHA[id].start;
const E = id => LINHA[id].start + LINHA[id].dur;
const D = id => LINHA[id].dur;
const FIM = TL.total + 4.0;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => 1 - Math.pow(1 - clamp(x), 3);
const ap = (t, at, d = 0.5) => ease((t - at) / d);
const inOut = x => (x = clamp(x), x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const mix = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

function el(html, pai) { const d = document.createElement('div'); d.innerHTML = html.trim(); const n = d.firstChild; if (pai) pai.appendChild(n); return n; }
function fade(n, a, dy = 8) { n.style.opacity = a; n.style.transform = (n.dataset.base || '') + ` translateY(${(1 - a) * dy}px)`; }
function hl(n, a) { n.querySelectorAll('.hl').forEach(h => h.style.backgroundSize = `${a * 100}% 100%`); }
function digita(pre, html, frac) {
  let out = '', vis = 0; const total = html.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, 'x').length, alvo = Math.floor(total * clamp(frac));
  for (let i = 0; i < html.length && vis < alvo; i++) {
    if (html[i] === '<') { const j = html.indexOf('>', i); out += html.slice(i, j + 1); i = j; continue; }
    if (html[i] === '&') { const j = html.indexOf(';', i); out += html.slice(i, j + 1); i = j; vis++; continue; }
    out += html[i]; vis++;
  }
  const abertos = (out.match(/<span/g) || []).length - (out.match(/<\/span>/g) || []).length;
  pre.innerHTML = out + '</span>'.repeat(Math.max(0, abertos)) + (frac < 1 ? '<span class="cursor"></span>' : '');
}
function cabecalho(pai, kicker, titulo) {
  const k = el(`<div class="kicker">${kicker}</div>`, pai), ti = el(`<div class="titulo">${titulo}</div>`, pai);
  return (t, t0) => { fade(k, ap(t, t0, .4)); fade(ti, ap(t, t0 + .05, .5)); hl(ti, ap(t, t0 + .6, .7)); };
}
function janela(pai, x, y, w, h, caminho, fonte) {
  const j = el(`<div class="janela" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="barra"><i style="background:#e5675b"></i><i style="background:#e3b341"></i><i style="background:#5fb96f"></i><span style="margin-left:8px">${caminho}</span></div><pre${fonte ? ` style="font-size:${fonte}px"` : ''}></pre></div>`, pai);
  return { j, pre: j.querySelector('pre') };
}
function carimbo(pai, x, y, txt, rot = -7) {
  const n = el(`<div class="carimbo" style="left:${x}px;top:${y}px">${txt}</div>`, pai);
  return (t, at) => { const a = ap(t, at, .25); n.style.opacity = a; n.style.transform = `rotate(${rot}deg) scale(${1.5 - .5 * a})`; };
}
function chip(pai, x, y, txt, ambar) { return el(`<div class="chip ${ambar ? 'ambar' : ''}" style="left:${x}px;top:${y}px">${txt}</div>`, pai); }
function legenda(pai, x, y, w, txt) { return el(`<div class="legenda" style="left:${x}px;top:${y}px;width:${w}px">${txt}</div>`, pai); }
function tela(pai) { return el(`<canvas class="full" width="1920" height="1080"></canvas>`, pai); }
function cena(pai, x, y, w, leg, h) {
  h = h || w * 9 / 16;
  const card = el(`<div class="card" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><canvas width="${Math.round(w * 1.5)}" height="${Math.round(h * 1.5)}"></canvas></div>`, pai);
  return { card, cv: card.querySelector('canvas'), leg: leg ? legenda(pai, x, y + h + 12, w, leg) : null, x, y, w, h };
}
const FOTOS = [];
function img(pai, x, y, w, h, src, leg, tam = 'cover') {
  FOTOS.push(src);
  const card = el(`<div class="img" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background-image:url(${src});background-size:${tam}"></div>`, pai);
  return { card, leg: leg ? legenda(pai, x, y + h + 12, w, leg) : null, x, y, w, h };
}
function mostra(card, a) { fade(card.card, a); if (card.leg) fade(card.leg, a); }
function nota(pai, x, y, txt, sub, rot = 2.5) { const n = el(`<div class="nota" style="left:${x}px;top:${y}px">${txt}${sub ? `<small>${sub}</small>` : ''}</div>`, pai); n.dataset.base = `rotate(${rot}deg)`; return n; }
function parteCard(id, num, nome) {
  shot(id, null, (s) => {
    const p = el(`<div class="parte"><div class="grande">${num}</div><div><div class="pk">PARTE ${num}</div><div class="pt">${nome}</div></div></div>`, s);
    return t => { const a = ap(t, L(id) - .3, .7); p.style.opacity = a; p.style.transform = `translateX(${(1 - a) * -18}px)`; };
  });
}
const SHOTS = [];
function shot(de, ate, build) { SHOTS.push({ de, ate, build }); }
const ICONE = {
  like: `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M2 10h4v12H2zM8 22h10.3c.9 0 1.6-.6 1.8-1.4l1.8-8c.3-1.3-.7-2.6-2-2.6H14l1-4.6c.2-1-.5-2-1.5-2.2-.6-.1-1.2.2-1.5.7L8 10v12z"/></svg>`,
  inscreva: `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M21.6 7.2c-.2-.9-.9-1.6-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4c-.9.2-1.6.9-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8c.2.9.9 1.6 1.8 1.8 1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z"/></svg>`,
  comente: `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 3h16c1.1 0 2 .9 2 2v11c0 1.1-.9 2-2 2H8l-5 4V5c0-1.1.9-2 2-2z"/></svg>`,
};
function botao(pai, x, y, tipo, txt) { return el(`<div class="botao ${tipo}" style="left:${x}px;top:${y}px">${ICONE[tipo]}${txt}</div>`, pai); }
function pop(n, a) { n.style.opacity = a; n.style.transform = `scale(${.7 + .3 * a})`; }

// ================================================================ o jogo
// uma simulação = estados a cada 1/120 s + câmera suavizada (segue a raposa sem tremer)
function Sim(teclas, ate, ini = { x: 200, y: 560 }) {
  const st = Jogo.simula(teclas, ate, ini), t0 = ini.t0 ?? 0, cam = new Float32Array(st.length);
  let c = Jogo.camera(st[0].x); const k = 1 - Math.exp(-4 / 120);
  st.forEach((s, i) => { c += (Jogo.camera(s.x) - c) * k; cam[i] = c; });
  const idx = tg => clamp(Math.round((tg - t0) * 120), 0, st.length - 1);
  return { st, cam, teclas, t0, at: tg => st[idx(tg)], camAt: tg => cam[idx(tg)] };
}
const PARTIDA = Sim(window.PARTIDA.teclas, 26);
const CHEGOU = PARTIDA.st[PARTIDA.st.length - 1].chegou;                 // 18,15 s
// dano de lado: só segurando pra direita desde o começo
const SIM_DANO = Sim([[0, 4, 'dir']], 4);
// a mesma partida sem o pulo dos 7,45 s: cai na água e volta pra pedra-lanterna
const SIM_AGUA = Sim(window.PARTIDA.teclas.filter(k => k[0] !== 7.45), 10);
// a sombra grande contra o pulo, a investida e o clarão (começando em 16 s, perto dela)
const G0 = { x: 4330, y: 560, t0: 16 };
const SIM_G_PULO = Sim([[16, 17, 'dir'], [16, 16.4, 'pulo']], 18, G0);
const SIM_G_DASH = Sim([[16, 16.35, 'dir'], [16.3, 16.35, 'dash']], 18, { ...G0, poderes: ['investida'] });
const SIM_G_LUZ = Sim([[16, 16.3, 'dir'], [16.4, 16.45, 'luz']], 18, { ...G0, poderes: ['clarao'] });

// zoom em volta de um ponto que fica parado na tela (o draw centraliza (zx, zy); aqui converte)
const fixo = (z, px, py) => ({ zoom: z, zx: (640 - px * (1 - z)) / z, zy: (360 - py * (1 - z)) / z });
function jogo(cv, sim, tg, extra = {}) {
  const s = sim.at(tg), arv = s.chegou !== null ? sm(s.chegou + 0.4, s.chegou + 3.2, tg) : 0;
  Jogo.draw(cv, { t: tg, camX: sim.camAt(tg), raposa: s, pegos: s.pegos, mortos: s.mortos, poderes: s.poderes, acesas: s.acesas, vidas: s.vidas, arvore: arv, placar: true, ...extra });
}
// teclado na tela: acende as teclas que a simulação está recebendo
function teclado(pai, x, y) {
  const nomes = [['esq', '←'], ['dir', '→'], ['pulo', 'pulo'], ['dash', 'investida'], ['luz', 'clarão']];
  const box = el(`<div class="teclas" style="left:${x}px;top:${y}px">${nomes.map(([k, n]) => `<div class="tecla" data-k="${k}">${n}</div>`).join('')}</div>`, pai);
  const ks = [...box.children];
  return (sim, tg) => ks.forEach(n => { const k = n.dataset.k; n.classList.toggle('on', sim.teclas.some(([a, b, kk]) => kk === k && tg >= a && tg < Math.max(b, a + 0.18))); });
}
// raposa grande num fundo de noite (para explicar o desenho dela)
function fundoNoite(c, W, H) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1d2a'); g.addColorStop(1, '#16323c'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(30,70,64,.9)'; c.fillRect(0, H * 0.8, W, H * 0.2); c.fillStyle = 'rgba(196,232,236,.25)'; c.fillRect(0, H * 0.8, W, 2);
}
function raposaGrande(cv, o, tA, s = 5, cx = 0.5, glow = 0) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height; c.setTransform(1, 0, 0, 1, 0, 0); fundoNoite(c, W, H);
  if (glow > 0) { const g = c.createRadialGradient(W * cx, H * 0.8 - 30 * s, 0, W * cx, H * 0.8 - 30 * s, 60 * s * (0.6 + glow)); g.addColorStop(0, `rgba(255,196,92,${0.08 + 0.25 * glow})`); g.addColorStop(1, 'rgba(255,196,92,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  Jogo.raposa(c, W * cx, H * 0.8, { s, ...o }, tA);
}
// sprites soltos (vagalume, sementes, inimigos) num canvas pequeno
function sprite(cv, fn) { const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); fn(c, cv.width, cv.height); }

// ================================================================ GANCHO
shot(0, 'h4', (s) => {
  const cv = tela(s);
  const sombra = el(`<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,10,16,.85) 0%,rgba(4,10,16,.45) 34%,rgba(4,10,16,0) 58%)"></div>`, s);
  const r = ['Imagens', 'Motor de jogo pronto'].map((n, i) => el(`<div class="riscado" style="left:64px;top:${200 + i * 60}px">${n}<b></b></div>`, s));
  const c1 = chip(s, 64, 340, '1 arquivo de JavaScript'), c2 = chip(s, 64, 384, 'desenhando num canvas', true);
  const tec = teclado(s, 440, 640), tbox = s.querySelector('.teclas');
  const c3 = chip(s, 64, 210, 'uma lista de teclas'), c4 = chip(s, 64, 254, 'a mesma lista = a mesma partida', true);
  return t => {
    const tg = Math.max(0, t - 0.4);
    jogo(cv, PARTIDA, tg);
    const a2 = ap(t, L('h2') - .1, .4) * (1 - ap(t, E('h2') + .2, .3));
    r.forEach((n, i) => { fade(n, a2 * ap(t, L('h2') + i * 1.1, .35)); n.querySelector('b').style.width = `${ap(t, L('h2') + .5 + i * 1.1, .3) * 112}%`; });
    fade(c1, a2 * ap(t, L('h2') + D('h2') * .55, .4)); fade(c2, a2 * ap(t, L('h2') + D('h2') * .7, .4));
    const a3 = ap(t, L('h3'), .4);
    fade(c3, a3 * (1 - ap(t, E('h3') + .2, .3))); fade(c4, ap(t, L('h3') + D('h3') * .6, .4) * (1 - ap(t, E('h3') + .2, .3)));
    tbox.style.opacity = a3; tec(PARTIDA, tg);
    sombra.style.opacity = Math.max(a2, a3 * (1 - ap(t, E('h3') + .2, .3)));
  };
});

shot('h4', 'h5', (s) => {
  const cab = cabecalho(s, 'Feito com Claude Code', 'Como foi feito, <span class="hl">e os erros</span>');
  const A = img(s, 64, 170, 560, 315, 'erros/arvores_manchas.jpg', 'a 1ª versão, exatamente como saiu');
  const B = cena(s, 656, 170, 560, 'a versão final');
  const st = carimbo(s, 420, 160, 'Erro');
  const k = ['a história', 'os poderes', 'a física'].map((n, i) => chip(s, 656 + i * 150, 540, n, i === 2));
  return t => {
    cab(t, L('h4') - .2); mostra(A, ap(t, L('h4') + .3)); mostra(B, ap(t, L('h4') + .8));
    jogo(B.cv, PARTIDA, 12.2 + (t - L('h4')), { placar: false });
    st(t, L('h4') + D('h4') * .8); k.forEach((c, i) => fade(c, ap(t, L('h4') + D('h4') * (.25 + i * .14))));
  };
});

shot('h5', 'p1', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(9px) brightness(.45)'; cv.style.transform = 'scale(1.08)';
  const q = el(`<div class="pergunta">Esse vídeo deu trabalho</div>`, s);
  const b1 = botao(s, 380, 300, 'like', 'Like'), b2 = botao(s, 620, 300, 'inscreva', 'Inscreva-se');
  const tx = el(`<div style="position:absolute;left:0;right:0;top:420px;text-align:center;font:500 italic 26px News;color:#e6eef0">ajuda o canal a continuar</div>`, s);
  let feito = false;
  return t => {
    if (!feito) { jogo(cv, PARTIDA, 21, { placar: false }); feito = true; }
    fade(q, ap(t, L('h5'))); pop(b1, ap(t, L('h5') + D('h5') * .35, .35)); pop(b2, ap(t, L('h5') + D('h5') * .5, .35)); fade(tx, ap(t, L('h5') + D('h5') * .7));
  };
});

// ================================================================ PARTE 1: a ideia
parteCard('p1', 1, 'A ideia');
shot('a1', 'a4', (s) => {
  const cab = cabecalho(s, 'Parte 1 · O pedido', 'Um jogo de <span class="hl">plataforma 2D</span>');
  const n = nota(s, 64, 190, '“Agora ensine a criar um jogo.”', 'o pedido · escolhi plataforma 2D', -2);
  const A = img(s, 420, 170, 600, 338, 'erros/arvores_manchas.jpg', '1ª versão: uma raposa pegando vagalumes');
  const zero = nota(s, 1000, 150, 'perigo: nenhum', '', 4);
  const k = ['inimigos', 'poderes', 'uma história'].map((x, i) => chip(s, 420 + i * 140, 560, x, true));
  return t => {
    cab(t, L('a1') - .2); fade(n, ap(t, L('a1') + .3));
    mostra(A, ap(t, L('a2') + .1)); fade(zero, ap(t, L('a3') + .1));
    k.forEach((c, i) => pop(c, ap(t, L('a3') + D('a3') * (.45 + i * .15), .35)));
  };
});
// a história: a Árvore-Mãe apagada, o Breu rondando
shot('a4', 'a6', (s) => {
  const cv = tela(s);
  const tit = el(`<div class="titulojogo" style="top:70px">LUME</div>`, s);
  const h1 = el(`<div class="historia" style="top:214px">O Breu apagou a Árvore-Mãe<br>e espalhou os vagalumes.</div>`, s);
  const h2 = el(`<div class="historia" style="top:214px">A Lume precisa juntar a luz de volta<br>e reacender a árvore.</div>`, s);
  return t => {
    const u = clamp((t - L('a4')) / (E('a5') - L('a4')));
    const tg = 15.2 + (t - L('a4')) * 0.6;
    if (t < L('a5')) Jogo.draw(cv, { t: tg, camX: 4380 - 60 * u, arvore: 0, tInim: tg, galhos: true });
    else { const v = clamp((t - L('a5')) / D('a5'));
      Jogo.draw(cv, { t: tg, camX: 4380, raposa: { x: 4700, y: 560, vx: 0, vy: 0, noChao: true, fase: 0, f: 1 }, pegos: [0, 1, 2, 3, 4, 5], arvore: 0, mortos: [[5, 0], [6, 0]], ...fixo(1 + 0.5 * inOut(v), 330, 520) }); }
    fade(tit, ap(t, L('a4') + .2, .8) * (1 - ap(t, E('a5') - .2, .3)));
    fade(h1, ap(t, L('a4') + .6) * (1 - ap(t, L('a5') - .3, .3))); fade(h2, ap(t, L('a5') + .2));
    h2.style.opacity *= 1 - ap(t, E('a5') - .2, .3);
  };
});
shot('a6', 'p2', (s) => {
  const cab = cabecalho(s, 'Parte 1 · O que tem no caminho', '18 vagalumes, 3 poderes, <span class="hl">o Breu</span>');
  const grupos = [['18 vagalumes', 64], ['3 poderes', 404], ['o Breu: sombras, mariposas e espinhos', 744]];
  const cards = grupos.map(([n, x], i) => { const c = cena(s, x, 190, i === 2 ? 472 : 300, n, 300); return c; });
  return t => {
    cab(t, L('a6') - .2);
    cards.forEach((c, i) => mostra(c, ap(t, L('a6') + D('a6') * [0.08, 0.25, 0.42][i])));
    const tA = t;
    sprite(cards[0].cv, (c, W, H) => { c.fillStyle = '#0b1d2a'; c.fillRect(0, 0, W, H); for (let k = 0; k < 18; k++) Jogo.vagalume(c, 60 + (k % 6) * 66, 90 + Math.floor(k / 6) * 110, tA, k); });
    sprite(cards[1].cv, (c, W, H) => { c.fillStyle = '#0b1d2a'; c.fillRect(0, 0, W, H); ['pulo2', 'investida', 'clarao'].forEach((p, k) => Jogo.semente(c, 90 + k * 135, 210, tA, p));
      c.font = '600 22px Sans'; c.fillStyle = '#e8e4da'; c.textAlign = 'center'; ['pulo duplo', 'investida', 'clarão'].forEach((n, k) => c.fillText(n, 90 + k * 135, 330)); });
    sprite(cards[2].cv, (c, W, H) => { c.fillStyle = '#0b1d2a'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(30,70,64,.9)'; c.fillRect(0, 330, W, 120); c.save(); c.scale(1.5, 1.5);
      Jogo.sombra(c, 90, 220, tA, 1, false, 0, 1); Jogo.mariposa(c, 235, 130, tA, -1, 0, 2); Jogo.espinhos(c, 320, 220, 110, tA, 3); c.restore(); });
  };
});

// ================================================================ PARTE 2: a floresta
parteCard('p2', 2, 'A floresta');
const CAMADAS = [['ceu', 'céu e lua', 'fixo'], ['montes', 'montanhas', '× 0,08 e 0,16'], ['longe', 'pinheiros longe', '× 0,3'], ['meio', 'pinheiros perto', '× 0,55'], ['jogo', 'chão do jogo', '× 1'], ['frente', 'plantas da frente', '× 1,35']];
shot('b1', 'b3', (s) => {
  const cab = cabecalho(s, 'Parte 2 · Camadas', 'Uma camada <span class="hl">atrás da outra</span>');
  const C = cena(s, 420, 160, 800);
  const lista = CAMADAS.map(([k, n, v], i) => el(`<div class="mini" style="left:64px;top:${160 + i * 74}px;height:62px;width:320px"><div class="num">${i + 1}</div><div><div class="nome">${n}</div></div></div>`, s));
  return t => {
    cab(t, L('b1') - .2); mostra(C, ap(t, L('b1') + .2));
    const marcos = [L('b1') + .1, L('b2') + D('b2') * .02, L('b2') + D('b2') * .2, L('b2') + D('b2') * .4, L('b2') + D('b2') * .55, L('b2') + D('b2') * .8];
    let n = 0; marcos.forEach((m, i) => { if (t >= m) n = i + 1; fade(lista[i], ap(t, m, .35)); lista[i].classList.toggle('ativo', t >= m && (i === 5 || t < marcos[i + 1])); });
    const mostra_ = CAMADAS.slice(0, Math.max(1, n)).map(c => c[0]);
    Jogo.draw(C.cv, { t, camX: 400 + (t - L('b1')) * 20, mostra: mostra_, raposa: n >= 5 ? { x: 700, y: 560, vx: 0, vy: 0, noChao: true, fase: 0, f: 1 } : null, pos: true });
  };
});
shot('b3', 'b6', (s) => {
  const cv = tela(s);
  const tags = [['montanhas', '0,08', 60, 300], ['pinheiros longe', '0,3', 60, 420], ['pinheiros perto', '0,55', 880, 330], ['chão', '1', 880, 470], ['frente', '1,35', 600, 640]]
    .map(([n, v, x, y]) => el(`<div class="vel" style="left:${x}px;top:${y}px">${n} <b>× ${v}</b></div>`, s));
  const J = janela(s, 64, 40, 560, 128, 'jogo.js', 14);
  const cod = `montanha(c, <span class="n">cam * 0.08</span>, …)
pinheiros(l, <span class="n">cam * 0.3</span>, …)
arvores(l, <span class="n">cam * 0.55</span>, t)
frente(l, <span class="n">cam * 1.35</span>, t)`;
  const par = el(`<div class="titulojogo" style="top:250px;font-size:96px;letter-spacing:.04em">paralaxe</div>`, s);
  const k5a = chip(s, 64, 200, 'névoa entre as camadas'), k5b = chip(s, 64, 244, 'frente desfocada, como numa câmera', true);
  return t => {
    const u = clamp((t - L('b3')) / (E('b5') - L('b3')));
    const cam = 300 + 1500 * inOut(u);
    const z = t > L('b5') ? 1 + 0.35 * inOut((t - L('b5')) / D('b5')) : 1;
    Jogo.draw(cv, { t, camX: cam, ...fixo(z, 640, 560) });
    tags.forEach((n, i) => fade(n, ap(t, L('b3') + D('b3') * (.15 + i * .15)) * (1 - ap(t, E('b3') + .3))));
    fade(J.j, ap(t, L('b3') + .2) * (1 - ap(t, E('b3') + .3))); digita(J.pre, cod, (t - L('b3') - .3) / (D('b3') * .7));
    fade(par, ap(t, L('b4') + .3, .6) * (1 - ap(t, E('b4') + .1, .3)));
    fade(k5a, ap(t, L('b5') + .2)); fade(k5b, ap(t, L('b5') + D('b5') * .45));
  };
});
shot('b6', 'b7', (s) => {
  const cab = cabecalho(s, 'Parte 2 · Textura', 'Nada de <span class="hl">cor chapada</span>');
  const A = cena(s, 64, 170, 560, 'sem a textura'), B = cena(s, 656, 170, 560, 'com a textura de ruído');
  const o = { camX: 380, zoom: 2.4, zx: 330, zy: 560 };
  return t => {
    cab(t, L('b6') - .2); mostra(A, ap(t, L('b6') + .3)); mostra(B, ap(t, L('b6') + D('b6') * .45));
    Jogo.draw(A.cv, { t, ...o, textura: false }); Jogo.draw(B.cv, { t, ...o });
  };
});
shot('b7', 'p3', (s) => {
  const cv = tela(s);
  const k1 = chip(s, 64, 60, 'cada folha balança no seu tempo'), k2 = chip(s, 64, 60, 'raízes com gota de luz', true);
  return t => {
    const naRaiz = t >= L('b8');
    const u = naRaiz ? clamp((t - L('b8')) / D('b8')) : clamp((t - L('b7')) / D('b7'));
    const sem = { posInim: { 0: { x: -9999, y: 0, f: 1 } } };   // a sombra fica fora do close do capim
    Jogo.draw(cv, naRaiz ? { t, camX: 400, zoom: 3.0 + 0.3 * u, zx: 575, zy: 605, ...sem } : { t, camX: 400, zoom: 3.4 - 0.4 * u, zx: 560 - 40 * u, zy: 545, ...sem });
    fade(k1, ap(t, L('b7') + .3) * (1 - ap(t, L('b8') - .2, .2))); fade(k2, ap(t, L('b8') + .2));
  };
});

// ================================================================ PARTE 3: a raposa
parteCard('p3', 3, 'A raposa');
shot('c1', 'c2', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O desenho', 'Só <span class="hl">curvas</span>, nenhuma imagem');
  const C = cena(s, 420, 150, 800);
  const ks = ['bezierCurveTo', 'quadraticCurveTo', 'ellipse', 'arc'].map((n, i) => chip(s, 64, 200 + i * 52, n + '(…)', i === 0));
  return t => {
    cab(t, L('c1') - .2); mostra(C, ap(t, L('c1') + .2)); ks.forEach((k, i) => fade(k, ap(t, L('c1') + D('c1') * (.2 + i * .15))));
    raposaGrande(C.cv, { vx: 0, noChao: true, fase: 0, f: 1 }, t, 6.5, 0.52);
  };
});
shot('c2', 'c4', (s) => {
  const cab = cabecalho(s, 'Parte 3 · A corrida', 'Coxa, canela, e um <span class="hl">seno</span>');
  const C = cena(s, 64, 160, 640);
  const G = el(`<canvas class="grafico" width="780" height="540" style="left:736px;top:160px;width:480px;height:332px"></canvas>`, s);
  const leg = legenda(s, 736, 504, 480, 'ângulo da coxa ao longo da corrida');
  const kc = chip(s, 64, 540, 'pata = coxa + canela'), kt = chip(s, 330, 540, 'trás: meio ciclo depois', true);
  return t => {
    cab(t, L('c2') - .2); mostra(C, ap(t, L('c2') + .2)); fade(G, ap(t, L('c2') + D('c2') * .45)); fade(leg, ap(t, L('c2') + D('c2') * .45));
    fade(kc, ap(t, L('c2') + D('c2') * .2)); fade(kt, ap(t, L('c3') + .2));
    const fase = (t - L('c2')) * 1.6;
    raposaGrande(C.cv, { vx: 280, noChao: true, fase, f: 1 }, t, 5, 0.5);
    const c = G.getContext('2d'), W = G.width, H = G.height; c.clearRect(0, 0, W, H);
    const yy = (k, v) => H * (k === 0 ? 0.3 : 0.72) - v * 70, X = (u) => 50 + u * (W - 100);
    [['frente', 0, '#e9a23b'], ['trás', Math.PI, '#7fc8c0']].forEach(([n, off, cor], k) => {
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.beginPath(); c.moveTo(50, yy(k, 0)); c.lineTo(W - 50, yy(k, 0)); c.stroke();
      c.strokeStyle = cor; c.lineWidth = 5; c.beginPath();
      for (let i = 0; i <= 200; i++) { const u = i / 200, ph = (fase + (u - 1) * 2) * Math.PI * 2 + off; c.lineTo(X(u), yy(k, Math.sin(ph) * 0.9)); } c.stroke();
      c.fillStyle = cor; c.beginPath(); c.arc(X(1), yy(k, Math.sin(fase * Math.PI * 2 + off) * 0.9), 11, 0, Math.PI * 2); c.fill();
      c.font = '600 26px Sans'; c.fillText(n, 50, yy(k, 0) - 80);
    });
  };
});
shot('c4', 'c5', (s) => {
  const cab = cabecalho(s, 'Parte 3 · No ar', 'Patas encolhidas, <span class="hl">rabo solto</span>');
  const A = cena(s, 64, 170, 560, 'subindo'), B = cena(s, 656, 170, 560, 'caindo');
  return t => {
    cab(t, L('c4') - .2); mostra(A, ap(t, L('c4') + .2)); mostra(B, ap(t, L('c4') + D('c4') * .35));
    const b = Math.sin((t - L('c4')) * 3) * 0.5 + 0.5;
    raposaGrande(A.cv, { vx: 280, vy: -700 + 200 * b, noChao: false, fase: 0, f: 1 }, t, 4.2, 0.5);
    raposaGrande(B.cv, { vx: 280, vy: 500 + 300 * b, noChao: false, fase: 0, f: 1 }, t, 4.2, 0.5);
  };
});
shot('c5', 'p4', (s) => {
  const cab = cabecalho(s, 'Parte 3 · A lanterna', 'Mais vagalumes, <span class="hl">mais luz</span>');
  const cs = [0, 9, 18].map((n, i) => cena(s, 64 + i * 392, 190, 368, `${n} vagalumes`));
  const Z = cena(s, 64, 170, 1152, 'de vez em quando, ela pisca', 360);
  return t => {
    const piscaFase = t >= L('c6') - .1;
    cab(t, L('c5') - .2);
    cs.forEach((c, i) => { mostra(c, ap(t, L('c5') + D('c5') * (.15 + i * .2)) * (1 - ap(t, L('c6') - .3, .3)));
      if (!piscaFase) raposaGrande(c.cv, { vx: 0, noChao: true, fase: 0, f: 1, luz: i / 2 }, t, 3.4, 0.5, i / 2); });
    mostra(Z, ap(t, L('c6') - .1, .4));
    if (piscaFase) { const tA = 2.25 + (t - L('c6'));          // o olho fecha quando (t + 1,3) mod 4,1 < 0,12
      const c = Z.cv.getContext('2d'), W = Z.cv.width, H = Z.cv.height; c.setTransform(1, 0, 0, 1, 0, 0); fundoNoite(c, W, H);
      Jogo.raposa(c, W * 0.25, H * 1.42, { s: 11, vx: 0, noChao: true, fase: 0, f: 1, luz: 1 }, tA); }
  };
});

// ================================================================ PARTE 4: o pulo
parteCard('p4', 4, 'O pulo');
// dois pulos de verdade, simulados: um segurando o botão, outro com toque curto
const PULO_ALTO = Jogo.simula([[0, 1.2, 'dir'], [0.1, 0.9, 'pulo']], 1.0, { x: 200, y: 560 });
const PULO_BAIXO = Jogo.simula([[0, 1.2, 'dir'], [0.1, 0.18, 'pulo']], 1.0, { x: 200, y: 560 });
function arco(c, st, cor, frac, X, Y, rotulo) {
  const n = Math.floor(st.length * clamp(frac));
  for (let i = 0; i < n; i++) { const s = st[i]; if (s.t < 0.1) continue; c.fillStyle = cor; c.beginPath(); c.arc(X(s.x), Y(s.y), 3.2, 0, Math.PI * 2); c.fill(); }
  if (n > 0 && rotulo) { let topo = st[0]; st.slice(0, n).forEach(s => { if (s.y < topo.y) topo = s; }); c.font = '600 24px Sans'; c.fillStyle = cor; c.fillText(rotulo, X(topo.x) - 50, Y(topo.y) - 22); }
}
shot('d1', 'd4', (s) => {
  const cab = cabecalho(s, 'Parte 4 · A física', '<span class="hl">120 passos</span> por segundo');
  const G = el(`<canvas class="grafico" width="1080" height="660" style="left:64px;top:160px;width:720px;height:440px"></canvas>`, s);
  const leg = legenda(s, 64, 612, 720, 'cada ponto é um passo da simulação: 1/120 de segundo');
  const J = janela(s, 816, 160, 400, 250, 'jogo.js · FIS', 16);
  const cod = `gravidade: <span class="n">2200</span>,
pulo:      <span class="n">760</span>,
corte:     <span class="n">0.45</span>,  <span class="k">// soltou o botão</span>
coyote:    <span class="n">0.1</span>,
buffer:    <span class="n">0.12</span>,`;
  const k1 = chip(s, 816, 440, 'toque curto: pulo baixo'), k2 = chip(s, 816, 484, 'segurou: pulo alto', true);
  return t => {
    cab(t, L('d1') - .2); fade(G, ap(t, L('d1') + .2)); fade(leg, ap(t, L('d1') + .4));
    fade(J.j, ap(t, L('d2') - .1)); digita(J.pre, cod, (t - L('d2')) / (D('d2') * .8));
    fade(k1, ap(t, L('d3') + D('d3') * .35)); fade(k2, ap(t, L('d3') + D('d3') * .7));
    const c = G.getContext('2d'), W = G.width, H = G.height; c.clearRect(0, 0, W, H);
    const X = x => 60 + (x - 200) * 2.9, Y = y => H - 90 - (560 - y) * 3.0;
    c.strokeStyle = 'rgba(196,232,236,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(30, Y(560) + 6); c.lineTo(W - 30, Y(560) + 6); c.stroke();
    arco(c, PULO_ALTO, '#e9a23b', (t - L('d1') - .3) / (D('d1') * .8), X, Y, t > L('d3') ? 'segurou' : '');
    if (t > L('d3')) arco(c, PULO_BAIXO, '#7fc8c0', (t - L('d3') - .2) / (D('d3') * .5), X, Y, 'toque curto');
  };
});
shot('d4', 'd7', (s) => {
  const cab = cabecalho(s, 'Parte 4 · Dois truques', 'O controle <span class="hl">justo</span>');
  const J = janela(s, 64, 160, 1152, 150, 'jogo.js · simula()', 16);
  const dois = [['1', 'o aperto fica guardado'], ['2', 'a borda dá uma folga']].map(([n, txt], i) =>
    el(`<div class="opcao" style="left:${100 + i * 560}px;top:300px"><div class="l">${n}</div><div class="t">${txt}</div></div>`, s));
  const cod = `<span class="k">// 1. guarda o aperto por 0,12 s</span>
if (apertou(i, <span class="s">'pulo'</span>) && tonto &lt;= <span class="n">0</span>) buf = FIS.buffer; else buf = Math.max(<span class="n">0</span>, buf - dt);
<span class="k">// 2. depois de sair da borda, ainda pode pular por 0,1 s</span>
coy = noChao ? FIS.coyote : Math.max(<span class="n">0</span>, coy - dt);`;
  const G = el(`<canvas class="grafico" width="1728" height="420" style="left:64px;top:340px;width:1152px;height:280px"></canvas>`, s);
  return t => {
    cab(t, L('d4') - .2); fade(J.j, ap(t, L('d5') - .2));
    dois.forEach((d, i) => fade(d, ap(t, L('d4') + .3 + i * .7) * (1 - ap(t, L('d5') - .35, .25)))); digita(J.pre, cod, (t - L('d5')) / (E('d6') - L('d5') - 1));
    fade(G, ap(t, L('d5') + .4));
    const c = G.getContext('2d'), W = G.width, H = G.height; c.clearRect(0, 0, W, H);
    c.font = '600 28px Sans';
    // esquerda: o buffer
    const u5 = clamp((t - L('d5') - .4) / (D('d5') * .8));
    c.fillStyle = 'rgba(30,70,64,.9)'; c.fillRect(60, 320, 720, 30);
    const fy = 120 + 200 * Math.min(1, u5 * 1.25);
    c.fillStyle = 'rgba(233,162,59,.25)'; c.fillRect(120, 230, 500, 90); c.fillStyle = '#e9a23b'; c.fillText('apertou aqui: o jogo guarda 0,12 s', 120, 395);
    Jogo.raposa(c, 360, Math.min(320, fy), { s: 2.2, vx: 0, vy: 400, noChao: fy >= 320, fase: 0, f: 1 }, t);
    // direita: o coyote time
    if (t >= L('d6') - .2) { const u6 = clamp((t - L('d6')) / (D('d6') * .9));
      c.fillStyle = 'rgba(30,70,64,.9)'; c.fillRect(960, 320, 300, 30); c.fillStyle = 'rgba(127,200,192,.22)'; c.fillRect(1260, 150, 160, 170);
      c.fillStyle = '#7fc8c0'; c.fillText('fora da borda: 0,1 s', 1180, 130);
      const x = 1050 + 420 * u6, y = x > 1290 ? 320 + Math.pow((x - 1290) / 60, 2) * 9 : 320;
      Jogo.raposa(c, x, Math.min(y, 410), { s: 2.2, vx: 280, vy: x > 1290 ? 300 : 0, noChao: x <= 1290, fase: u6 * 4, f: 1 }, t); }
  };
});
shot('d7', 'p5', (s) => {
  const cab = cabecalho(s, 'Parte 4 · Colisão', 'Primeiro <span class="hl">x</span>, depois <span class="hl">y</span>');
  const J = janela(s, 64, 160, 600, 300, 'jogo.js · simula()', 14);
  const cod = `<span class="k">// move em x e resolve colisão</span>
x += vx * dt;
for (const [rx, ry, rw, rh] of S) if (…)
  { x = vx &gt; <span class="n">0</span> ? rx - FIS.w / <span class="n">2</span> : …; vx = <span class="n">0</span>; }
<span class="k">// move em y</span>
const yAnt = y; y += vy * dt;
… if (vy &gt;= <span class="n">0</span> &amp;&amp; yAnt &lt;= ry + <span class="n">0.5</span> &amp;&amp; y &gt;= ry)
  { y = ry; vy = <span class="n">0</span>; noChao = true; }`;
  const C = cena(s, 696, 160, 520, 'pousando na pedra (a partida, em câmera lenta)');
  return t => {
    cab(t, L('d7') - .2); fade(J.j, ap(t, L('d7') + .1)); digita(J.pre, cod, (t - L('d7') - .2) / (D('d7') * .75)); mostra(C, ap(t, L('d7') + .4));
    const tg = 8.6 + ((t - L('d7')) * 0.35) % 0.8;
    jogo(C.cv, PARTIDA, tg, { placar: false, zoom: 1.6, zx: 560, zy: 460 });
  };
});

// ================================================================ PARTE 5: o Breu e os poderes
parteCard('p5', 5, 'O Breu e os poderes');
shot('e1', 'e2', (s) => {
  const cab = cabecalho(s, 'Parte 5 · As sombras', 'A posição é uma <span class="hl">conta com o tempo</span>');
  const C = cena(s, 64, 170, 600, 'a sombra, indo e voltando');
  const J = janela(s, 696, 170, 520, 130, 'jogo.js · posInimigo()', 15);
  const cod = `const a = t * e.v + e.x0 * <span class="n">0.01</span>,
      u = <span class="n">0.5</span> - <span class="n">0.5</span> * Math.cos(a);
return { x: e.x0 + (e.x1 - e.x0) * u, … };`;
  const G = el(`<canvas class="grafico" width="780" height="330" style="left:696px;top:330px;width:520px;height:220px"></canvas>`, s);
  return t => {
    cab(t, L('e1') - .2); mostra(C, ap(t, L('e1') + .2)); fade(J.j, ap(t, L('e1') + D('e1') * .25)); digita(J.pre, cod, (t - L('e1') - D('e1') * .25) / (D('e1') * .4));
    fade(G, ap(t, L('e1') + D('e1') * .5));
    const tg = 3 + (t - L('e1'));
    Jogo.draw(C.cv, { t: tg, camX: 560, tInim: tg, galhos: false });
    const c = G.getContext('2d'), W = G.width, H = G.height; c.clearRect(0, 0, W, H);
    const e = Jogo.INIMIGOS[0], X = u => 40 + u * (W - 80), Y = x => H - 40 - (x - e.x0) / (e.x1 - e.x0) * (H - 80);
    c.strokeStyle = '#e9a23b'; c.lineWidth = 4; c.beginPath();
    for (let i = 0; i <= 200; i++) { const u = i / 200, tt = tg - 6 + u * 6; c.lineTo(X(u), Y(Jogo.posInimigo(e, tt).x)); } c.stroke();
    c.fillStyle = '#ffe2b0'; c.beginPath(); c.arc(X(1), Y(Jogo.posInimigo(e, tg).x), 9, 0, Math.PI * 2); c.fill();
    c.font = '600 22px Sans'; c.fillStyle = '#8a92a6'; c.fillText('x da sombra', 40, 30); c.fillText('tempo →', W - 130, H - 10);
  };
});
shot('e2', 'e3', (s) => {
  const cab = cabecalho(s, 'Parte 5 · Encostar ou pisar', 'De lado <span class="hl">machuca</span>, por cima desfaz');
  const A = cena(s, 64, 170, 560, 'de lado: perde um coração, é jogada pra trás e pisca'), B = cena(s, 656, 170, 560, 'por cima: a sombra se desfaz e solta a luz');
  return t => {
    cab(t, L('e2') - .2); mostra(A, ap(t, L('e2') + .2)); mostra(B, ap(t, L('e2') + D('e2') * .5));
    const u = (t - L('e2')) % 3.2;
    jogo(A.cv, SIM_DANO, 1.4 + u * 0.6, { zoom: 1.4, zx: 520, zy: 455 });
    jogo(B.cv, PARTIDA, 1.6 + ((t - L('e2') - D('e2') * .5) % 2.6) * 0.5, { zoom: 1.4, zx: 520, zy: 450 });
  };
});
function clipePoder(id, kicker, titulo, de, dur, vel, zoom, zx, zy, ks) {
  shot(id, null, (s) => {
    const cv = tela(s);
    const cab = cabecalho(s, kicker, titulo); s.querySelector('.titulo').style.textShadow = '0 2px 18px rgba(0,0,0,.7)';
    const chips = ks.map((k, i) => chip(s, 64, 210 + i * 46, k, i === ks.length - 1));
    return t => {
      cab(t, L(id) - .2);
      const tg = de + (Math.max(0, t - L(id)) * vel) % dur;
      jogo(cv, PARTIDA, tg, { zoom, zx, zy, placarY: 108 });
      chips.forEach((c, i) => fade(c, ap(t, L(id) + D(id) * (.3 + i * .18))));
    };
  });
}
clipePoder('e3', 'Parte 5 · Poder 1', 'Pulo <span class="hl">duplo</span>', 7.2, 1.6, 0.6, 1.5, 560, 420, ['um segundo pulo, no ar', 'anel de luz embaixo das patas']);
clipePoder('e4', 'Parte 5 · Poder 2', 'A <span class="hl">investida</span>', 10.3, 1.4, 0.4, 1.5, 560, 470, ['0,17 s a 760 px/s', 'sem gravidade', 'atravessa as sombras']);
clipePoder('e5', 'Parte 5 · Poder 3', 'O <span class="hl">clarão</span>', 13.05, 1.3, 0.5, 1.3, 560, 400, ['desfaz tudo a até 220 px', 'espera de 2,5 s']);
shot('e6', 'e7', (s) => {
  const cab = cabecalho(s, 'Parte 5 · A sombra grande', 'Só o <span class="hl">clarão</span>');
  const cs = [['pulo: ela quica em cima', SIM_G_PULO], ['investida: bate e volta', SIM_G_DASH], ['clarão: desfeita', SIM_G_LUZ]].map(([n, sim], i) => [cena(s, 64 + i * 392, 190, 368, n), sim]);
  const x = cs.map(([c], i) => carimbo(s, 64 + i * 392 + 250, 176, i < 2 ? 'não' : 'sim', i < 2 ? -6 : 6));
  return t => {
    cab(t, L('e6') - .2);
    cs.forEach(([c, sim], i) => { const at = L('e6') + D('e6') * [0.15, 0.35, 0.6][i]; mostra(c, ap(t, at)); x[i](t, at + 1.2);
      const tg = 16 + Math.min(1.2, Math.max(0, t - at) * 0.6); jogo(c.cv, sim, tg, { zoom: 1.6, zx: 330, zy: 450, placar: false }); });
  };
});
shot('e7', 'p6', (s) => {
  const cv = tela(s);
  const cab = cabecalho(s, 'Parte 5 · A água', 'Caiu, <span class="hl">volta pra lanterna</span>'); s.querySelector('.titulo').style.textShadow = '0 2px 18px rgba(0,0,0,.7)';
  return t => { cab(t, L('e7') - .2); const tg = 7.3 + Math.min(1.35, (t - L('e7')) * 0.45); jogo(cv, SIM_AGUA, tg, { placarY: 108 }); };
});

// ================================================================ PARTE 6: a partida do vídeo
parteCard('p6', 6, 'A partida do vídeo');
const TECLAS_HTML = window.PARTIDA.teclas.slice(0, 9).map(([a, b, k]) => `  [<span class="n">${a}</span>, <span class="n">${b}</span>, <span class="s">'${k}'</span>],`).join('\n');
shot('g1', 'g2', (s) => {
  const cab = cabecalho(s, 'Parte 6 · Ninguém jogou', 'Uma <span class="hl">lista de teclas</span>');
  const J = janela(s, 64, 160, 470, 430, 'partida.json', 15);
  const C = cena(s, 566, 160, 650, 'a simulação recebendo as teclas');
  const tec = teclado(s, 640, 560);
  return t => {
    cab(t, L('g1') - .2); fade(J.j, ap(t, L('g1') + .2)); digita(J.pre, `{ <span class="s">"teclas"</span>: [\n${TECLAS_HTML}\n  …\n] }`, (t - L('g1') - .3) / (D('g1') * .8));
    mostra(C, ap(t, L('g1') + .5)); const tg = (t - L('g1')) % 8; jogo(C.cv, PARTIDA, tg); tec(PARTIDA, tg);
    s.querySelector('.teclas').style.opacity = ap(t, L('g1') + .6);
  };
});
const BUSCA = window.BUSCA_SAIDA || '';
shot('g2', 'g3', (s) => {
  const cab = cabecalho(s, 'Parte 6 · O programinha', 'Testa vários momentos, <span class="hl">fica com o melhor</span>');
  const J = janela(s, 64, 160, 1152, 360, 'node busca.js pulo 13.9 14.6 0.02 0.2,0.4,0.6 15.3', 15);
  const k = chip(s, 64, 548, 'nota = vagalumes, inimigos e poderes, menos dano e queda', true);
  return t => { cab(t, L('g2') - .2); fade(J.j, ap(t, L('g2') + .2)); digita(J.pre, BUSCA, (t - L('g2') - .3) / (D('g2') * .7)); fade(k, ap(t, L('g2') + D('g2') * .6)); };
});
shot('g3', 'p7', (s) => {
  const cv = tela(s);
  const cont = [['18/18', 'vagalumes'], ['6', 'inimigos desfeitos'], ['0', 'dano'], ['18,15 s', 'até a toca']].map(([n, l], i) => el(`<div class="contador" style="left:${64 + i * 292}px;top:520px">${n}<small>${l}</small></div>`, s));
  return t => {
    const tg = 15.6 + (t - L('g3')) * 0.55; jogo(cv, PARTIDA, tg);
    cont.forEach((c, i) => fade(c, ap(t, L('g3') + D('g3') * (.35 + i * .13))));
  };
});

// ================================================================ PARTE 7: os erros
parteCard('p7', 7, 'Os erros');
shot('r1', 'r3', (s) => {
  const cab = cabecalho(s, 'Erro 1 · O cenário', 'Árvores que viraram <span class="hl">manchas</span>');
  const A = img(s, 64, 170, 560, 315, 'erros/arvores_manchas.jpg', 'a 1ª versão: manchas, e uma escondeu a lua');
  const B = cena(s, 656, 170, 560, 'pinheiros finos, com fio de luz');
  const st = carimbo(s, 440, 150, 'Erro');
  const C = img(s, 656, 170, 560, 315, 'erros/copa_na_lua.jpg', 'depois: a copa da árvore grande também tapou a lua');
  const D2 = cena(s, 656, 170, 560, 'a copa inclinada pro outro lado');
  return t => {
    cab(t, L('r1') - .2); mostra(A, ap(t, L('r1') + .2)); st(t, L('r1') + D('r1') * .55);
    const meio = L('r2') + D('r2') * .45;
    mostra(B, ap(t, L('r2')) * (1 - ap(t, meio - .2, .3))); mostra(C, ap(t, meio) * (1 - ap(t, meio + D('r2') * .3, .3))); mostra(D2, ap(t, meio + D('r2') * .3));
    if (t < meio) Jogo.draw(B.cv, { t, camX: 450, raposa: { x: 1012, y: 462, vx: 280, vy: -120, noChao: false, fase: 0, f: 1 }, pegos: [0, 1] });
    else Jogo.draw(D2.cv, { t, camX: 4330, raposa: { x: 4780, y: 560, vx: 280, vy: 0, noChao: true, fase: t * 1.6, f: 1 }, pegos: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] });
  };
});
shot('r3', 'r5', (s) => {
  const cab = cabecalho(s, 'Erro 2 · A raposa nova', 'Rabo de <span class="hl">serrote</span>');
  const A = img(s, 64, 160, 380, 450, 'erros/raposa_rabo_serrote.jpg', 'como saiu', 'cover');
  const st = carimbo(s, 250, 150, 'Erro');
  const B = img(s, 476, 160, 380, 450, 'erros/raposa_rabo_corrigido.jpg', 'primeiro conserto', 'cover');
  const n1 = nota(s, 900, 200, 'rabo maior<br>que o corpo', '', 3), n2 = nota(s, 910, 330, 'peito de<br>camisa com crachá', '', -3);
  return t => {
    cab(t, L('r3') - .2); mostra(A, ap(t, L('r3') + .2)); st(t, L('r3') + D('r3') * .3);
    fade(n1, ap(t, L('r3') + D('r3') * .4)); fade(n2, ap(t, L('r3') + D('r3') * .75)); mostra(B, ap(t, L('r4')));
  };
});
shot('r5', 'r6', (s) => {
  const cab = cabecalho(s, 'Erro 3 · O pulo que sumiu', 'Pulou aos <span class="hl">14,30 s</span>?');
  const J = janela(s, 64, 160, 1152, 330, 'node plano.js  (a saída daquele momento)', 16);
  const cod = `<span class="k"> tempo        x      y</span>
 14.25 x  3870 y  520 chão
 14.38 x  3905 y  520 chão      <span class="erro-msg">← o pulo de 14.30 não aconteceu</span>
 14.75 x  4010 y  520 chão
 14.88 x  4040 y  524
 15.00 x  4057 y  559
 15.13 x  4092 y  627
 15.15 x  3260 y  520      <span class="erro-msg">DANO (vidas 2), CAIU NA ÁGUA</span>`;
  return t => { cab(t, L('r5') - .2); fade(J.j, ap(t, L('r5') + .3)); digita(J.pre, cod, (t - L('r5') - .4) / (D('r5') * .75)); };
});
shot('r6', 'r8', (s) => {
  const cab = cabecalho(s, 'Erro 3 · Ponto flutuante', 'A tecla caiu <span class="hl">entre dois passos</span>');
  const J = janela(s, 64, 160, 1152, 112, 'jogo.js · antes', 17);
  const antes = `const apertou = (t, k) =&gt; teclas.some(([a, , kk]) =&gt;
  kk === k &amp;&amp; t &gt;= a &amp;&amp; t &lt; a + dt);   <span class="k">// janela de 1/120 s</span>`;
  const K = janela(s, 64, 300, 1152, 220, 'node', 17);
  const contas = `<span class="k">// a janela: 14.3 até 14.308333333333334 (o fim fica de fora)</span>
1716 * (1/120) = <span class="n">14.299999999999999</span>   <span class="erro-msg">antes da janela</span>
1717 * (1/120) = <span class="n">14.308333333333334</span>   <span class="erro-msg">bem no fim: fora</span>
(14.3).toPrecision(20) = <span class="n">14.300000000000000711</span>`;
  return t => {
    cab(t, L('r6') - .2); fade(J.j, ap(t, L('r6') + .2)); digita(J.pre, antes, (t - L('r6') - .3) / (D('r6') * .7));
    fade(K.j, ap(t, L('r7') - .1)); digita(K.pre, contas, (t - L('r7')) / (D('r7') * .85));
  };
});
shot('r8', 'f1', (s) => {
  const cab = cabecalho(s, 'Erro 3 · A correção', 'Comparar o <span class="hl">número do passo</span>');
  const J = janela(s, 64, 160, 1152, 112, 'jogo.js · depois', 17);
  const depois = `const t0 = ini.t0 ?? <span class="n">0</span>, apertou = (i, k) =&gt; teclas.some(([a, , kk]) =&gt;
  kk === k &amp;&amp; Math.round((a - t0) / dt) === i);`;
  const k = chip(s, 64, 300, 'a partida inteira foi montada de novo', true);
  const C = cena(s, 656, 330, 560 * 0.8);
  return t => {
    cab(t, L('r8') - .2); fade(J.j, ap(t, L('r8') + .2)); digita(J.pre, depois, (t - L('r8') - .3) / (D('r8') * .5));
    fade(k, ap(t, L('r8') + D('r8') * .55)); mostra(C, ap(t, L('r8') + D('r8') * .6)); jogo(C.cv, PARTIDA, 13.9 + (t - L('r8')) * 0.5, { placar: false });
  };
});

// ================================================================ FIM
shot('f1', 'f3', (s) => {
  const cv = tela(s);
  const k = chip(s, 64, 96, 'sem imagem · sem motor de jogo · só código', true);
  return t => {
    const tg = 17.0 + (t - L('f1')) * 0.85; jogo(cv, PARTIDA, Math.min(tg, 26));
    fade(k, ap(t, L('f2') + .2));
  };
});
shot('f3', 'fim', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(10px) brightness(.45)'; cv.style.transform = 'scale(1.08)';
  const b1 = botao(s, 380, 120, 'inscreva', 'Inscreva-se');
  const t1 = el(`<div style="position:absolute;left:630px;top:134px;font:500 italic 26px News;color:#e6eef0">pra ver a próxima cena</div>`, s);
  const o = el(`<div class="opcao" style="left:380px;top:290px"><div class="l">?</div><div class="t">Que cena ou que jogo você<br>quer ver feito só com código?</div></div>`, s);
  const b2 = botao(s, 380, 450, 'comente', 'Comente');
  let feito = false;
  return t => {
    if (!feito) { jogo(cv, PARTIDA, 24, { placar: false }); feito = true; }
    pop(b1, ap(t, L('f3') + .1, .35)); fade(t1, ap(t, L('f3') + .5));
    fade(o, ap(t, L('f3') + D('f3') * .4)); pop(b2, ap(t, L('f3') + D('f3') * .55, .35));
  };
});
shot('fim', FIM, (s) => {
  const lg = el(`<div class="logo"><svg width="74" height="74" viewBox="0 0 74 74"><rect x="2" y="2" width="70" height="70" rx="18" fill="#10222c" stroke="rgba(255,255,255,.15)"/>
      <text x="13" y="48" font-family="Mono" font-size="30" fill="#f2ede3">{</text><text x="47" y="48" font-family="Mono" font-size="30" fill="#f2ede3">}</text>
      <path d="M37 22 L40 34 L52 37 L40 40 L37 52 L34 40 L22 37 L34 34 Z" fill="#e9a23b"/></svg>
    <div class="nome">Descodificando</div><div class="tag2">Animação de cinema, feita com Claude Code</div></div>`, s);
  return t => fade(lg, ap(t, TL.total + .2, .8));
});

// ================================================================ montagem
const raiz = document.getElementById('shots');
const tempo = x => x === 'fim' ? TL.total : (typeof x === 'number' ? x : L(x) - 0.15);
SHOTS.forEach((sh, i) => { sh.t0 = i === 0 ? 0 : tempo(sh.de); sh.el = el(`<div class="shot"></div>`, raiz); sh.up = sh.build(sh.el); });
SHOTS.forEach((sh, i) => { sh.t1 = sh.ate === null ? SHOTS[i + 1].t0 : tempo(sh.ate); });

(function () { const c = document.getElementById('fundo').getContext('2d'); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(200,230,240,${.04 + r() * .12})`; const z = r() < .9 ? 1.5 : 2.5; c.fillRect(r() * 1920, r() * 1080, z, z); } })();

window.PRONTO = Promise.all([...new Set(FOTOS)].map(src => new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => ok(); i.src = src; }))
  .concat(['900 20px Sans', '600 20px Sans', '500 20px News', '400 20px Mono'].map(f => document.fonts.load(f))));

const prog = document.getElementById('progresso');
const PARTES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'], NOMES = ['A ideia', 'A floresta', 'A raposa', 'O pulo', 'O Breu', 'A partida', 'Erros'];
prog.innerHTML = NOMES.map((n, i) => `<span>${i + 1} · ${n}</span>`).join('');
const pills = [...prog.children];
const FX = 0.35;
function render(t) {
  for (const sh of SHOTS) {
    const a = Math.min(clamp((t - sh.t0) / FX + (sh.t0 === 0 ? 1 : 0)), clamp((sh.t1 - t) / 0.2));
    if (a <= 0) { sh.el.style.display = 'none'; continue; }
    sh.el.style.display = 'block'; sh.el.style.opacity = a; sh.up(t);
  }
  // pílulas só nos slides com título (não nos cartões de parte nem nas telas cheias)
  const cheias = [['a4', 'a6'], ['b3', 'b6'], ['b7', 'p3'], ['e3', 'e6'], ['e7', 'p6'], ['g3', 'p7']];
  const dentro = t >= L('a1') - .15 && t < L('f1') - .15 && !PARTES.some(p => t >= L(p) - .15 && t < L(p) + D(p) + 1.2) && !cheias.some(([a, b]) => t >= L(a) - .15 && t < L(b) - .15);
  prog.style.opacity = dentro ? 1 : 0;
  let atual = -1; PARTES.forEach((p, i) => { if (t >= L(p) - .15) atual = i; });
  pills.forEach((p, i) => { p.className = i === atual ? 'on' : i < atual ? 'ok' : ''; p.textContent = (i < atual ? '✓ ' : '') + `${i + 1} · ${NOMES[i]}`; });
}
window.render = render;
window.DURACAO = FIM;
