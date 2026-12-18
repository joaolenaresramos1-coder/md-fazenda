// video.js — linha do tempo do vídeo "Como fazer anime só com código (Claude Code)".
// render(t) desenha o frame do segundo t. Cada shot começa e termina amarrado a uma fala do roteiro.
// Toda imagem da cena é o anime.js desenhando ao vivo (Anime.draw), com etapas ligadas e desligadas pelas opções.
// As imagens em erros/ são renders desta produção, salvos antes das correções.

const TL = window.TL;
const LINHA = Object.fromEntries(TL.lines.map(l => [l.id, l]));
const L = id => LINHA[id].start;
const E = id => LINHA[id].start + LINHA[id].dur;
const D = id => LINHA[id].dur;
// momento aproximado em que um trecho da fala é dito (proporcional à posição do trecho no texto)
const W = (id, trecho) => { const tx = LINHA[id].txt, i = tx.indexOf(trecho); if (i < 0) throw new Error(`"${trecho}" não está em ${id}`); return L(id) + D(id) * i / tx.length; };
const FIM = TL.total + 4.0;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => 1 - Math.pow(1 - clamp(x), 3);
const ap = (t, at, d = 0.5) => ease((t - at) / d);
const inOut = x => (x = clamp(x), x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const mix = (a, b, k) => a + (b - a) * k;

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
function img(pai, x, y, w, h, src, leg) {
  FOTOS.push(src);
  const card = el(`<div class="img" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background-image:url(${src})"></div>`, pai);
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
function svg(pai) { return el(`<svg class="sobre" viewBox="0 0 1280 720"></svg>`, pai); }
function lista(pai, x, y, itens, dy = 46) {     // lista de etapas: a atual fica âmbar, as passadas ficam claras
  const ns = itens.map((n, i) => el(`<div class="etapa" style="left:${x}px;top:${y + i * dy}px"><b>${i + 1}</b>${n}</div>`, pai));
  return (t, tempos) => ns.forEach((n, i) => { const a = ap(t, tempos[i], .35); fade(n, a); n.classList.toggle('on', t >= tempos[i] && (i === ns.length - 1 || t < tempos[i + 1])); });
}

// ================================================================ a cena
// cam: { zoom, zx, zy } (o draw deixa (zx, zy) no centro da tela)
const ABERTA = { zoom: 1.08, zx: 640, zy: 372 };
const MEDIA = { zoom: 1.6, zx: 620, zy: 398 };                 // o enquadramento da capa
const ROSTO = { zoom: 4.6, zx: 418, zy: 306 };
function A(cv, t, o = {}) { Anime.draw(cv, { t, ...o }); }
const entre = (a, b, k) => ({ zoom: Math.exp(mix(Math.log(a.zoom), Math.log(b.zoom), k)), zx: mix(a.zx, b.zx, k), zy: mix(a.zy, b.zy, k) });
// ponto do mundo → ponto da tela (1280×720) para um enquadramento
const naTela = (q, [x, y]) => [640 + (x - q.zx) * q.zoom, 360 + (y - q.zy) * q.zoom];

// ================================================================ GANCHO
shot(0, 'h5', (s) => {
  const cv = tela(s);
  const sombra = el(`<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,8,24,.82) 0%,rgba(8,8,24,.4) 34%,rgba(8,8,24,0) 56%)"></div>`, s);
  const r = ['Imagens', 'Desenho à mão'].map((n, i) => el(`<div class="riscado" style="left:64px;top:${200 + i * 60}px">${n}<b></b></div>`, s));
  const c1 = chip(s, 64, 340, '1 arquivo de JavaScript'), c2 = chip(s, 64, 384, 'desenhando num canvas', true);
  const q = el(`<div class="riscado" style="left:64px;top:200px;color:#f2ede3">cara de anime =</div>`, s), c3 = chip(s, 64, 262, 'umas poucas regras de desenho', true);
  const k = ['sombra de duas cores', 'olho em camadas', 'nuvens em três tons', 'animar em três', 'e os erros'].map((n, i) => chip(s, 64, 190 + i * 46, n, i === 4));
  return t => {
    const tr = (t - 0.4) / 6.5;              // o trem passa atrás dela enquanto a fala h1 cita o trem
    A(cv, t, { ...entre({ zoom: 1.22, zx: 600, zy: 372 }, { zoom: 1.08, zx: 660, zy: 372 }, inOut(t / E('h4'))), trem: tr > 0 && tr < 1 ? tr : null });
    sombra.style.opacity = ap(t, L('h2') - .2, .6);
    const a2 = ap(t, L('h2') - .1, .4) * (1 - ap(t, E('h2') + .2, .3));
    r.forEach((n, i) => { fade(n, a2 * ap(t, L('h2') + i * 1.2, .35)); n.querySelector('b').style.width = `${ap(t, L('h2') + .5 + i * 1.2, .3) * 112}%`; });
    fade(c1, a2 * ap(t, W('h2', 'Só um arquivo'), .4)); fade(c2, a2 * ap(t, W('h2', 'desenhando'), .4));
    const a3 = ap(t, L('h3'), .4) * (1 - ap(t, E('h3') + .1, .3));
    fade(q, a3); fade(c3, a3 * ap(t, W('h3', 'São umas'), .4));
    k.forEach((n, i) => fade(n, ap(t, L('h4') + D('h4') * (.3 + i * .13), .4)));
  };
});
shot('h5', 'p1', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(9px) brightness(.45)'; cv.style.transform = 'scale(1.08)';
  const q = el(`<div class="pergunta">Esse vídeo deu trabalho</div>`, s);
  const b1 = botao(s, 380, 300, 'like', 'Like'), b2 = botao(s, 620, 300, 'inscreva', 'Inscreva-se');
  const tx = el(`<div style="position:absolute;left:0;right:0;top:420px;text-align:center;font:500 italic 26px News;color:#e6eef0">ajuda o canal a continuar</div>`, s);
  let feito = false;
  return t => {
    if (!feito) { A(cv, L('h5'), MEDIA); feito = true; }
    fade(q, ap(t, L('h5'))); pop(b1, ap(t, W('h5', 'deixa o like'), .35)); pop(b2, ap(t, W('h5', 'se inscreve'), .35)); fade(tx, ap(t, W('h5', 'Isso ajuda')));
  };
});

// ================================================================ PARTE 1: a cena
parteCard('p1', 1, 'A cena');
shot('a1', 'a2', (s) => {
  const cab = cabecalho(s, 'Parte 1 · O pedido', 'Primeiro, <span class="hl">a cena</span>');
  const n = nota(s, 64, 200, '“faça um ensinando a fazer anime”', 'o pedido, do jeito que foi escrito', -2);
  const C = cena(s, 600, 170, 616, 'a cena que o Claude Code montou primeiro');
  return t => { cab(t, L('a1') - .2); fade(n, ap(t, L('a1') + .3)); mostra(C, ap(t, W('a1', 'Ele começou'))); if (t > W('a1', 'Ele começou') - .4) A(C.cv, t, ABERTA); };
});
shot('a2', 'a3', (s) => {
  const cv = tela(s);
  const k = [[64, 90, 'fim de tarde'], [820, 520, 'passagem de trem'], [64, 140, 'beira do mar'], [210, 600, 'a Aoi']].map(([x, y, n], i) => chip(s, x, y, n, i === 3));
  return t => {
    A(cv, t, entre(ABERTA, MEDIA, inOut((t - L('a2')) / D('a2'))));
    const ts = [W('a2', 'Um fim'), W('a2', 'passagem'), W('a2', 'beira'), W('a2', 'E a Aoi')];
    k.forEach((n, i) => fade(n, ap(t, ts[i], .4)));
  };
});
const CAMADAS = [['ceu', 'o céu com o sol', 'O céu'], ['nuvens', 'as nuvens', 'As nuvens'], ['mar', 'o mar com a ilha', 'O mar'], ['trilho', 'trilho, postes e fios', 'O trilho'],
  ['passagem', 'a passagem: sinal e cancela', 'A passagem'], ['aoi', 'a Aoi', 'A Aoi'], ['frente', 'o capim da frente, desfocado', 'E o capim']];
shot('a3', 'a5', (s) => {
  const cv = tela(s);
  const painel = el(`<div style="position:absolute;left:0;top:0;bottom:0;width:430px;background:linear-gradient(90deg,rgba(8,8,24,.86),rgba(8,8,24,.6) 70%,rgba(8,8,24,0))"></div>`, s);
  const cab = cabecalho(s, 'Parte 1 · Camadas', '<span class="hl">Sete</span> camadas');
  const lst = lista(s, 64, 150, CAMADAS.map(c => c[1]), 52);
  return t => {
    const ts = CAMADAS.map(c => W('a4', c[2]));
    const n = t < L('a4') ? 7 : CAMADAS.filter((c, i) => t >= ts[i] - .1).length;
    A(cv, t, { ...ABERTA, mostra: CAMADAS.slice(0, Math.max(1, n)).map(c => c[0]) });
    fade(painel, ap(t, L('a3'), .4), 0); cab(t, L('a3') - .1); lst(t, ts);
  };
});
shot('a5', 'a6', (s) => {
  const cv = tela(s);
  const cab = cabecalho(s, 'Parte 1 · Paralaxe', 'Cada camada numa <span class="hl">velocidade</span>');
  const v = [[300, 230, 'nuvens <b>10%</b>', 'nuvens'], [470, 380, 'Aoi <b>80%</b>', 'A Aoi'], [900, 640, 'capim da frente <b>130%</b>', 'O capim']].map(([x, y, h, w]) => [el(`<div class="vel" style="left:${x}px;top:${y}px">${h}</div>`, s), w]);
  return t => {
    const k = t - L('a5'), cam = 150 * Math.sin(k * 0.9) * ap(t, L('a5') + .3, 1.2);
    A(cv, t, { ...ABERTA, cam });
    cab(t, L('a5') - .2); v.forEach(([n, w]) => fade(n, ap(t, W('a5', w), .4)));
  };
});
shot('a6', 'p2', (s) => {
  const cab = cabecalho(s, 'Parte 1 · As cores', 'Duas cores e <span class="hl">um acento</span>');
  const C = cena(s, 696, 150, 520);
  const cor = (x, y, c, n) => { const b = el(`<div class="cor" style="left:${x}px;top:${y}px;background:${c}"></div>`, s), l = el(`<div class="rot" style="left:${x + 72}px;top:${y + 16}px">${n}</div>`, s); return [b, l]; };
  const az = [cor(64, 170, 'rgb(26,52,124)', ''), cor(134, 170, 'rgb(34,78,138)', 'azul: céu e mar')];
  const dr = [cor(64, 250, 'rgb(255,204,138)', ''), cor(134, 250, 'rgb(255,244,214)', 'dourado: o sol')];
  const vm = cor(64, 330, 'rgb(222,46,52)', 'o acento: vermelho');
  const LUG = [['a fita do uniforme', { zoom: 6, zx: 396, zy: 362 }, 'a fita do uniforme'], ['o grampo', { zoom: 8, zx: 397, zy: 279 }, 'o grampo'],
    ['a fita do chapéu', { zoom: 5, zx: 444, zy: 476 }, 'a fita do chapéu'], ['as luzes do sinal', { zoom: 4, zx: 800, zy: 432 }, 'as luzes do sinal']];
  const mini = LUG.map(([n], i) => cena(s, 64 + i * 292, 462, 276, n, 146));
  const feitos = [];
  return t => {
    cab(t, L('a6') - .2); mostra(C, ap(t, L('a6'))); A(C.cv, t, MEDIA);
    [...az].forEach(p => p.forEach(n => fade(n, ap(t, W('a6', 'o azul'), .4)))); dr.forEach(p => p.forEach(n => fade(n, ap(t, W('a6', 'o dourado'), .4)))); vm.forEach(n => fade(n, ap(t, L('a7'), .4)));
    mini.forEach((m, i) => { const a = ap(t, W('a7', LUG[i][2]), .4); mostra(m, a); if (a > 0 && !feitos[i]) { A(m.cv, L('a7'), LUG[i][1]); feitos[i] = true; } });
  };
});

// ================================================================ PARTE 2: a sombra
parteCard('p2', 2, 'A sombra');
function bola(cv, cel) {     // uma esfera: degradê ou sombra de anime (duas cores e borda dura)
  const c = cv.getContext('2d'), W2 = cv.width, H2 = cv.height, r = H2 * 0.34, x = W2 / 2, y = H2 / 2;
  c.fillStyle = '#16203a'; c.fillRect(0, 0, W2, H2);
  if (!cel) { const g = c.createRadialGradient(x + r * .35, y - r * .3, r * .1, x, y, r * 1.1); g.addColorStop(0, '#ffe8d8'); g.addColorStop(1, '#8a5a78'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); return; }
  c.fillStyle = '#ffe4d4'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = '#e2a0a2'; c.beginPath(); c.arc(x - r * .45, y + r * .1, r * 1.02, 0, 7); c.fill();
  c.fillStyle = '#ffd496'; c.beginPath(); c.arc(x + r * 1.55, y - r * .2, r * .75, 0, 7); c.fill(); c.restore();
  c.strokeStyle = '#221a2c'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
}
shot('b1', 'b2', (s) => {
  const cab = cabecalho(s, 'Parte 2 · A regra principal', 'Sombra: <span class="hl">segunda cor, borda dura</span>');
  const B1 = cena(s, 64, 190, 560, 'degradê', 315), B2 = cena(s, 656, 190, 560, 'anime: duas cores, borda dura', 315);
  let feito = false;
  return t => { cab(t, L('b1') - .2); if (!feito) { bola(B1.cv, false); bola(B2.cv, true); feito = true; } mostra(B1, ap(t, W('b1', 'não é um degradê'))); mostra(B2, ap(t, W('b1', 'É uma segunda'))); };
});
const CORPO = { zoom: 1.75, zx: 280, zy: 460 };
const TESTA = { zoom: 4.2, zx: 356, zy: 305 };
shot('b2', 'b7', (s) => {
  const cv = tela(s);
  const painel = el(`<div style="position:absolute;left:0;top:0;bottom:0;width:470px;background:linear-gradient(90deg,rgba(8,8,24,.88),rgba(8,8,24,.6) 72%,rgba(8,8,24,0))"></div>`, s);
  const cab = cabecalho(s, 'Parte 2 · Peça por peça', 'Cel <span class="hl">shading</span>');
  const lst = lista(s, 64, 170, ['só a cor de base', 'a sombra, recortada', 'a sombra da franja', 'a luz de borda', 'o contorno'], 56);
  return t => {
    const ts = [L('b2'), L('b3'), L('b4'), L('b5'), L('b6')];
    const cel = { sombra: t >= L('b3'), luz: t >= L('b5'), linha: t >= L('b6') };
    const ida = inOut((t - L('b4') + .2) / 1.2), volta = inOut((t - L('b5') + .1) / 1.2);
    A(cv, t, { ...entre(entre(CORPO, TESTA, ida), CORPO, volta), cel });
    cab(t, L('b2') - .1); lst(t, ts);
  };
});
shot('b7', 'p3', (s) => {
  const cab = cabecalho(s, 'Parte 2 · No código', 'Uma função: <span class="hl">peca</span>');
  const J = janela(s, 64, 150, 1152, 222, 'anime.js', 15);
  const cod = `<span class="k">function</span> peca(c, pts, base, sombra, fSombra, luz, fLuz, w = <span class="n">1.8</span>) {
  forma(c, pts); c.fillStyle = rgb(base); c.fill();                       <span class="k">// 1. a cor de base</span>
  c.save(); forma(c, pts); c.clip();                                       <span class="k">// recorta dentro da forma</span>
  <span class="k">if</span> (sombra &amp;&amp; CEL.sombra) { c.fillStyle = rgb(sombra); fSombra(c); }   <span class="k">// 2. a sombra</span>
  <span class="k">if</span> (luz &amp;&amp; CEL.luz) { c.fillStyle = rgb(luz); fLuz(c); }               <span class="k">// 3. a luz de borda</span>
  c.restore();
  linha(c, w); forma(c, pts); c.stroke();                                 <span class="k">// 4. o contorno por cima</span>
}`;
  const C = cena(s, 776, 392, 440, 'cada peça da Aoi passa por essa função');
  return t => {
    cab(t, L('b7') - .2); fade(J.j, ap(t, L('b7') + .2)); digita(J.pre, cod, (t - L('b7') - .3) / (D('b7') * .75));
    mostra(C, ap(t, L('b7') + D('b7') * .5)); A(C.cv, t, { zoom: 2.4, zx: 420, zy: 400 });
  };
});

// ================================================================ PARTE 3: o rosto
parteCard('p3', 3, 'O rosto');
function olhoGrande(cv, etapa) {
  const c = cv.getContext('2d'), W2 = cv.width, H2 = cv.height; c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = 'rgb(255,228,212)'; c.fillRect(0, 0, W2, H2);
  if (etapa > 0) Anime.olho(c, W2 / 2, H2 / 2 + 10, H2 / 26, 1, false, etapa);
}
shot('c1', 'c5', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O olho', 'Um olho em <span class="hl">camadas</span>');
  const C = cena(s, 64, 170, 400, 'o olho de perto da Aoi', 400);
  const O = cena(s, 496, 170, 720, '', 400);
  const nomes = ['o branco', 'a íris em degradê', 'a pupila', 'a sombra da pálpebra', 'dois brilhos', 'o cílio grosso'].map((n, i) => el(`<div class="rot ambar" style="left:${520}px;top:${190}px">${i + 1} · ${n}</div>`, s));
  const tons = ['#141a44', '#33509e', '#6f8fd0', '#f2b874'].map((c, i) => el(`<div class="cor" style="left:${1140}px;top:${200 + i * 66}px;background:${c};width:50px;height:50px"></div>`, s));
  let ult = -1;
  return t => {
    cab(t, L('c1') - .2); mostra(C, ap(t, L('c1'))); mostra(O, ap(t, L('c1') + .4));
    A(C.cv, t, { zoom: 9, zx: 413, zy: 312 });
    const ts = [W('c2', 'o branco'), W('c2', 'a íris'), W('c3', 'a pupila'), W('c3', 'Uma sombra'), W('c3', 'Dois brilhos'), W('c4', 'o cílio')];
    const etapa = t < L('c2') ? 9 : ts.filter(x => t >= x).length;
    if (etapa !== ult) { olhoGrande(O.cv, etapa); ult = etapa; }
    nomes.forEach((n, i) => n.style.opacity = (etapa === i + 1 || (i === 5 && etapa >= 6)) && t >= L('c2') ? 1 : 0);
    tons.forEach((n, i) => fade(n, ap(t, W('c2', ['Azul escuro', 'Azul escuro', 'azul claro', 'um laranja'][i]) + i * .05, .3) * (1 - ap(t, L('c3'), .3))));
  };
});
// close do rosto, com marcas em cima
shot('c5', 'c7', (s) => {
  const cv = tela(s), sv = svg(s);
  const cab = cabecalho(s, 'Parte 3 · Três quartos', 'O olho de longe: <span class="hl">metade da largura</span>');
  const k1 = chip(s, 0, 0, 'olho de perto: 100%'), k2 = chip(s, 0, 0, 'olho de longe: 50%', true);
  const kp = chip(s, 64, 600, 'pisca a cada 4,3 s · fica fechado 0,13 s', true);
  const barra = el(`<div style="position:absolute;left:64px;top:650px;width:420px;height:8px;border-radius:4px;background:rgba(255,255,255,.15)"><div style="height:100%;width:0;border-radius:4px;background:#e9a23b"></div></div>`, s), bi = barra.firstChild;
  sv.innerHTML = `<rect fill="none" stroke="#f2ede3" stroke-width="2.5" rx="6"/><rect fill="none" stroke="#e9a23b" stroke-width="2.5" rx="6"/>`;
  const [r1, r2] = sv.querySelectorAll('rect');
  return t => {
    A(cv, t, ROSTO); cab(t, L('c5') - .2);
    const caixa = (r, ux, larg, a) => { const [x, y] = naTela(ROSTO, Anime.cabecaMundo(ux, 24)), w = larg * 0.66 * ROSTO.zoom, h = 36 * 0.66 * ROSTO.zoom; r.setAttribute('x', x - w / 2); r.setAttribute('y', y - h / 2); r.setAttribute('width', w); r.setAttribute('height', h); r.style.opacity = a; return [x, y, w, h]; };
    const a1 = ap(t, W('c5', 'Então'), .4) * (1 - ap(t, L('c6'), .3)), a2 = ap(t, W('c5', 'espremido'), .4) * (1 - ap(t, L('c6'), .3));
    const [x1, y1, , h1] = caixa(r1, 10, 32, a1), [x2, y2, w2] = caixa(r2, 39, 16, a2);
    k1.style.left = `${x1 - 190}px`; k1.style.top = `${y1 + h1 / 2 + 14}px`; fade(k1, a1);
    k2.style.left = `${x2 + w2 / 2 + 16}px`; k2.style.top = `${y2 - 16}px`; fade(k2, a2);
    const ac = ap(t, L('c6'), .4); fade(kp, ac); fade(barra, ac);
    const f = ((t + 0.7) % 4.3) / 4.3; bi.style.width = `${f * 100}%`;          // a mesma conta do pisca no anime.js
  };
});
shot('c7', 'c9', (s) => {
  const cv = tela(s), sv = svg(s);
  const Q = { zoom: 3.4, zx: 392, zy: 300 };
  const cab = cabecalho(s, 'Parte 3 · O cabelo', 'Mechas, <span class="hl">não fios</span>');
  const grupos = ['franja', 'lado', 'tras'], cores = ['#e9a23b', '#f2ede3', '#e0604f'];
  sv.innerHTML = grupos.map((g, gi) => [0, 1, 2, 3, 4].slice(0, g === 'lado' ? 2 : 5).map(i => `<g data-g="${g}"><circle r="13" fill="${cores[gi]}" stroke="#1a1209" stroke-width="2"/><text text-anchor="middle" dy="5" font-family="Sans" font-weight="800" font-size="14" fill="#1a1209">${i + 1}</text></g>`).join('')).join('')
    + `<ellipse fill="none" stroke="#e9a23b" stroke-width="3" stroke-dasharray="8 6"/>`;
  const gs = [...sv.querySelectorAll('g')], elip = sv.querySelector('ellipse');
  const k = [chip(s, 64, 560, '5 pontas na franja', true), chip(s, 64, 604, '2 do lado'), chip(s, 64, 648, '5 atrás, voando pra esquerda')];
  const kb = chip(s, 760, 120, 'faixa de brilho com borda em zigue-zague', true);
  return t => {
    A(cv, t, Q); cab(t, L('c7') - .2);
    const P = Anime.pontasCabelo(t), ts = { franja: W('c7', 'Cinco pontas'), lado: W('c7', 'duas do lado'), tras: W('c7', 'e cinco atrás') };
    const sai = 1 - ap(t, L('c8'), .3);
    let j = 0; grupos.forEach(g => P[g].forEach(([ux, uy]) => { const [x, y] = naTela(Q, Anime.cabecaMundo(ux, uy)); gs[j].setAttribute('transform', `translate(${x},${y})`); gs[j].style.opacity = ap(t, ts[g], .3) * sai; j++; }));
    [ts.franja, ts.lado, ts.tras].forEach((x, i) => fade(k[i], ap(t, x, .4) * sai));
    const [ex, ey] = naTela(Q, Anime.cabecaMundo(14, -46)); elip.setAttribute('cx', ex); elip.setAttribute('cy', ey); elip.setAttribute('rx', 40 * 0.66 * Q.zoom); elip.setAttribute('ry', 13 * 0.66 * Q.zoom);
    const ab = ap(t, L('c8'), .4); elip.style.opacity = ab; fade(kb, ab);
  };
});
shot('c9', 'p4', (s) => {
  const cv = tela(s);
  const Q = { zoom: 3.2, zx: 404, zy: 462 };
  const cab = cabecalho(s, 'Parte 3 · As mãos', 'Mãos <span class="hl">simples</span>');
  const [x1, y1] = naTela(Q, [364, 456]), [x2, y2] = naTela(Q, [432, 452]);
  const k1 = chip(s, x1 - 250, y1 + 40, 'a de trás: só a ponta do braço'), k2 = chip(s, x2 + 70, y2 - 60, 'a da frente: dedos dobrados na aba', true);
  return t => { A(cv, t, Q); cab(t, L('c9') - .2); fade(k1, ap(t, W('c9', 'A de trás'), .4)); fade(k2, ap(t, W('c9', 'A da frente'), .4)); };
});

// ================================================================ PARTE 4: as nuvens
parteCard('p4', 4, 'As nuvens');
const NUVEM = { zoom: 1.45, zx: 330, zy: 230 };
shot('d1', 'd6', (s) => {
  const cv = tela(s);
  const painel = el(`<div style="position:absolute;right:0;top:0;bottom:0;width:470px;background:linear-gradient(270deg,rgba(8,8,24,.86),rgba(8,8,24,.55) 72%,rgba(8,8,24,0))"></div>`, s);
  const k = el(`<div class="kicker" style="left:auto;right:64px;text-align:right">Parte 4 · Nuvem em três tons</div>`, s);
  const lst = lista(s, 850, 150, ['só círculos', 'tudo na cor da sombra', 'de novo, menores, em rosa', 'de novo, menores, em dourado', 'a borda acesa'], 56);
  const ka = chip(s, 850, 450, 'rosa e dourado só pintam onde já tem nuvem', true);
  return t => {
    const ts = [W('d1', 'só um monte'), L('d2'), L('d3'), L('d4'), L('d5')];
    const etapa = t < ts[0] ? 9 : ts.filter(x => t >= x).length - 1;
    A(cv, t, { ...NUVEM, mostra: ['ceu', 'nuvens'], nuvem: etapa });
    fade(painel, ap(t, L('d1'), .4), 0); fade(k, ap(t, L('d1'), .4)); lst(t, ts); fade(ka, ap(t, W('d4', 'Essas duas'), .4));
  };
});
shot('d6', 'p5', (s) => {
  const cab = cabecalho(s, 'Parte 4 · O truque da borda', 'Nuvem <span class="hl">menos ela mesma</span>');
  const P = [0, 1, 2].map(i => cena(s, 64 + i * 392, 200, 368, ['a nuvem inteira', 'a mesma, empurrada pra longe do sol', 'a primeira menos a segunda: só a beirada'][i], 230));
  const sinais = ['−', '='].map((x, i) => el(`<div style="position:absolute;left:${416 + i * 392}px;top:290px;font:500 44px News;color:#e9a23b;width:56px;text-align:center">${x}</div>`, s));
  const k = chip(s, 64, 520, 'aqui o empurrão está exagerado pra dar pra ver · no código são 2,6 pixels');
  // direção da luz da nuvem: a mesma conta do anime.js (do centro da nuvem pro sol, um pouco pra cima)
  const N = Anime.NUVENS[1]; let mx = 0, my = 0; N.cs.forEach(([x, y]) => { mx += x; my += y; }); mx /= N.cs.length; my /= N.cs.length;
  const al = Math.hypot(Anime.SOL.x - mx, Anime.SOL.y - my), lx = (Anime.SOL.x - mx) / al, ly = (Anime.SOL.y - my) / al - 0.25, EMP = 16;
  let feito = false;
  const pinta = (cv, modo) => {
    const c = cv.getContext('2d'), Wc = cv.width, Hc = cv.height, z = Wc / 320;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#1c2a5a'; c.fillRect(0, 0, Wc, Hc);
    const camada = document.createElement('canvas'); camada.width = Wc; camada.height = Hc; const q = camada.getContext('2d');
    q.setTransform(z, 0, 0, z, Wc / 2 - mx * z, Hc / 2 - (my - 20) * z);
    q.fillStyle = '#fff7e2';
    if (modo === 0) Anime.nuvemForma(q, 1);
    if (modo === 1) { q.globalAlpha = .25; Anime.nuvemForma(q, 1); q.globalAlpha = 1; Anime.nuvemForma(q, 1, -lx * EMP, -ly * EMP); }
    if (modo === 2) { Anime.nuvemForma(q, 1); q.globalCompositeOperation = 'destination-out'; Anime.nuvemForma(q, 1, -lx * EMP, -ly * EMP); }
    c.drawImage(camada, 0, 0);
    c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(Wc - 30, Hc - 30, 14, 0, 7); c.fill();       // o lado do sol
  };
  return t => {
    cab(t, L('d6') - .2);
    if (!feito) { P.forEach((p, i) => pinta(p.cv, i)); feito = true; }
    const ts = [W('d6', 'Pega a nuvem'), W('d6', 'e tira dela'), W('d6', 'Sobra só')];
    P.forEach((p, i) => mostra(p, ap(t, ts[i], .4))); sinais.forEach((n, i) => fade(n, ap(t, ts[i + 1], .4))); fade(k, ap(t, ts[1] + .6, .4));
  };
});

// ================================================================ PARTE 5: em três
parteCard('p5', 5, 'Em três');
shot('e1', 'e3', (s) => {
  const cab = cabecalho(s, 'Parte 5 · Animar em três', 'Um desenho a cada <span class="hl">três quadros</span>');
  const C = cena(s, 656, 160, 560, 'a Aoi', 315);
  const qs = [...Array(24)].map((_, i) => el(`<div style="position:absolute;left:${64 + i * 47.5}px;top:540px;width:40px;height:56px;border-radius:6px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.05);font:600 15px Sans;color:#1c1407;display:flex;align-items:center;justify-content:center"></div>`, s));
  const k1 = chip(s, 64, 490, '24 quadros = 1 segundo de cinema'), k2 = chip(s, 64, 616, '8 desenhos por segundo', true);
  return t => {
    cab(t, L('e1') - .2); mostra(C, ap(t, L('e1'))); A(C.cv, t, { zoom: 3, zx: 392, zy: 320 });
    const a = ap(t, W('e2', 'vinte e quatro'), .4), b = t >= W('e2', 'a cada três');
    qs.forEach((q, i) => { fade(q, a * ap(t, W('e2', 'vinte e quatro') + i * .03, .3)); const on = b && i % 3 === 0 && t >= W('e2', 'a cada três') + (i / 3) * .12;
      q.style.background = on ? '#e9a23b' : 'rgba(255,255,255,.05)'; q.textContent = on ? i / 3 + 1 : ''; });
    fade(k1, a); fade(k2, ap(t, W('e2', 'Oito desenhos'), .4));
  };
});
shot('e3', 'e5', (s) => {
  const cv = tela(s);
  const sombra = el(`<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,8,24,.8) 0%,rgba(8,8,24,.5) 32%,rgba(8,8,24,0) 52%)"></div>`, s);
  const J = janela(s, 64, 60, 1152, 80, 'anime.js · dentro de aoi()', 18);
  const cod = `<span class="k">const</span> tc = o.lisa ? t : Math.floor(t * <span class="n">8</span>) / <span class="n">8</span>;          <span class="k">// em três</span>`;
  const g = el(`<canvas style="position:absolute;left:856px;top:170px;width:360px;height:150px;border-radius:10px;background:rgba(6,10,24,.85)" width="720" height="300"></canvas>`, s);
  const kg = chip(s, 856, 330, 'linha: tempo da cena · degraus: tempo da Aoi');
  const k = ['as nuvens', 'o mar', 'o capim', 'o brilho na água'].map((n, i) => chip(s, 540, 170 + i * 46, n + ' · liso', i === 0));
  return t => {
    A(cv, t, MEDIA);
    fade(J.j, ap(t, L('e3'), .4)); digita(J.pre, cod, (t - L('e3') - .2) / (D('e3') * .4)); fade(sombra, ap(t, L('e3'), .4), 0);
    const ag = ap(t, W('e3', 'em degraus'), .4) * (1 - ap(t, L('e4'), .3)); g.style.opacity = ag; fade(kg, ag);
    if (ag > 0) { const c = g.getContext('2d'); c.clearRect(0, 0, 720, 300); const t0 = t - 1.5;
      c.lineWidth = 3; c.strokeStyle = 'rgba(242,237,227,.5)'; c.beginPath(); c.moveTo(0, 260); c.lineTo(720, 40); c.stroke();
      c.strokeStyle = '#e9a23b'; c.lineWidth = 5; c.beginPath(); for (let x = 0; x <= 720; x += 2) { const tt = t0 + x / 720 * 1.5, tc = Math.floor(tt * 8) / 8, y = 260 - (tc - t0) / 1.5 * 220; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      c.fillStyle = '#f2ede3'; c.beginPath(); c.arc(720, 40, 7, 0, 7); c.fill(); }
    k.forEach((n, i) => fade(n, ap(t, W('e4', ['As nuvens', 'o mar', 'o capim', 'o brilho'][i]), .4)));
  };
});
shot('e5', 'p6', (s) => {
  const Q = { zoom: 3.4, zx: 384, zy: 318 };
  const C1 = cena(s, 64, 170, 566, 'lisa: muda a cada quadro', 318), C2 = cena(s, 650, 170, 566, 'em três: muda 8 vezes por segundo', 318);
  const cab = cabecalho(s, 'Parte 5 · Lado a lado', 'Lisa × <span class="hl">em três</span>');
  const k = chip(s, 64, 560, 'fundo liso + personagem em degraus', true);
  return t => {
    cab(t, L('e5') - .2); mostra(C1, ap(t, W('e5', 'À esquerda'), .4)); mostra(C2, ap(t, W('e5', 'À direita'), .4));
    A(C1.cv, t, { ...Q, lisa: true }); A(C2.cv, t, Q); fade(k, ap(t, L('e6'), .4));
  };
});

// ================================================================ PARTE 6: a luz
parteCard('p6', 6, 'A luz');
const EFEITOS = [['raios', 'raios do sol', 'g2', 'Raios'], ['lente', 'reflexo da lente', 'g2', 'reflexo'], ['brilho', 'brilho nas partes claras', 'g3', 'Um brilho'],
  ['vazamento', 'vazamento de luz quente', 'g3', 'vazamento'], ['vinheta', 'borda escurecida', 'g3', 'A borda'], ['grao', 'grão', 'g3', 'um grão'], ['textura', 'textura de pincel', 'g4', 'textura']];
shot('g1', 'g5', (s) => {
  const cv = tela(s);
  const k = EFEITOS.map(([, n], i) => chip(s, 64 + (i % 4) * 0, 0, n));
  const kt = chip(s, 64, 40, 'Parte 6 · por cima de tudo');
  const base = el(`<div style="position:absolute;left:0;right:0;bottom:0;height:150px;background:linear-gradient(0deg,rgba(8,8,24,.75),rgba(8,8,24,0))"></div>`, s);
  return t => {
    const ts = EFEITOS.map(e => W(e[2], e[3]));
    const luz = Object.fromEntries(EFEITOS.map((e, i) => [e[0], t >= ts[i]]));
    A(cv, t, { ...ABERTA, luz });
    fade(kt, ap(t, L('g1'), .4));
    let x = 64; k.forEach((n, i) => { n.style.top = '660px'; n.style.left = x + 'px'; x += n.offsetWidth + 8; fade(n, ap(t, ts[i], .35)); n.className = 'chip' + (i === ts.filter(q => t >= q).length - 1 ? ' ambar' : ''); });
  };
});
shot('g5', 'p7', (s) => {
  const c1 = tela(s), c2 = tela(s);
  const linhaV = el(`<div style="position:absolute;top:0;bottom:0;width:3px;background:#f2ede3;box-shadow:0 0 12px rgba(0,0,0,.6)"></div>`, s);
  const k1 = chip(s, 64, 64, 'sem a luz'), k2 = chip(s, 1100, 64, 'com a luz', true);
  return t => {
    A(c1, t, { ...ABERTA, luz: false }); A(c2, t, ABERTA);
    const x = 1280 * (1 - 0.5 * inOut((t - W('g5', 'e com a luz') + .3) / 1.2)) ;
    c2.style.clipPath = `inset(0 0 0 ${x}px)`; linhaV.style.left = `${x - 1}px`; linhaV.style.opacity = x < 1279 ? 1 : 0;
    fade(k1, ap(t, W('g5', 'Sem a luz'), .4)); fade(k2, ap(t, W('g5', 'e com a luz'), .4));
  };
});

// ================================================================ PARTE 7: os erros
parteCard('p7', 7, 'Os erros');
function erro(de, ate, falaErro, falaFix, kicker, titulo, foto, leg, depois, legDepois, palavra) {
  shot(de, ate, (s) => {
    const cab = cabecalho(s, kicker, titulo);
    const A1 = img(s, 64, 170, 560, 315, foto, leg);
    const B = cena(s, 656, 170, 560, legDepois, 315);
    const st = carimbo(s, 420, 150, 'Erro');
    return t => {
      cab(t, L(de) - .2); mostra(A1, ap(t, L(falaErro) + .2)); st(t, W(falaErro, palavra));
      const a = ap(t, L(falaFix), .4); mostra(B, a); if (a > 0) A(B.cv, t, depois);
    };
  });
}
erro('r1', 'r4', 'r2', 'r3', 'Erro 1 · O primeiro rosto', 'Pescoço comprido, <span class="hl">cabeça pequena</span>', 'erros/rosto_1.jpg', 'a 1ª versão, exatamente como saiu',
  { zoom: 5, zx: 410, zy: 300 }, 'redesenhada do zero, numa grade própria, e maior', 'O pescoço');
erro('r4', 'r6', 'r4', 'r5', 'Erro 2 · As nuvens', 'A luz cobria <span class="hl">quase tudo</span>', 'erros/nuvens_1.jpg', 'a 1ª versão: luz bola por bola, borda rabiscada',
  { zoom: 1, zx: 640, zy: 360 }, 'uma direção de luz por nuvem, e a borda pelo truque', 'A luz cobria');
erro('r6', 'f1', 'r6', 'r7', 'Erro 3 · O corpo', 'Uma caixa com <span class="hl">duas varetas</span>', 'erros/corpo_1.jpg', 'ombros retos, braços de vareta',
  { zoom: 3, zx: 420, zy: 360 }, 'ombro caído, cintura fina, manga bufante', 'o corpo era');

// ================================================================ FIM
shot('f1', 'f3', (s) => {
  const cv = tela(s);
  const sombra = el(`<div style="position:absolute;left:0;right:0;bottom:0;height:200px;background:linear-gradient(0deg,rgba(8,8,24,.8),rgba(8,8,24,0))"></div>`, s);
  const itens = [['sete camadas', 'Sete camadas'], ['sombra de duas cores', 'a sombra'], ['olho em camadas', 'o olho'], ['mechas', 'as mechas'], ['nuvens em três tons', 'as nuvens'], ['personagem em três', 'e a personagem']];
  const k = itens.map(([n], i) => chip(s, 0, 600, n, i === 5));
  const kf = chip(s, 64, 646, '1 arquivo · nenhuma imagem', true);
  return t => {
    A(cv, t, entre(ABERTA, MEDIA, inOut((t - L('f1')) / (E('f2') - L('f1')))));
    fade(sombra, ap(t, L('f1'), .5), 0);
    let x = 64; k.forEach((n, i) => { n.style.left = x + 'px'; x += n.offsetWidth + 8; fade(n, ap(t, W('f1', itens[i][1]), .35)); }); fade(kf, ap(t, L('f2'), .4));
  };
});
shot('f3', 'fim', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(10px) brightness(.45)'; cv.style.transform = 'scale(1.08)';
  const b1 = botao(s, 380, 120, 'inscreva', 'Inscreva-se');
  const t1 = el(`<div style="position:absolute;left:630px;top:134px;font:500 italic 26px News;color:#e6eef0">pra ver a próxima cena</div>`, s);
  const o = el(`<div class="opcao" style="left:380px;top:290px"><div class="l">?</div><div class="t">Que cena você quer ver<br>feita só com código?</div></div>`, s);
  const b2 = botao(s, 380, 450, 'comente', 'Comente');
  let feito = false;
  return t => {
    if (!feito) { A(cv, L('f3'), MEDIA); feito = true; }
    pop(b1, ap(t, W('f3', 'se inscreve'), .35)); fade(t1, ap(t, W('f3', 'se inscreve') + .4));
    fade(o, ap(t, W('f3', 'que cena'))); pop(b2, ap(t, W('f3', 'E comenta'), .35));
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
  for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(220,210,250,${.04 + r() * .12})`; const z = r() < .9 ? 1.5 : 2.5; c.fillRect(r() * 1920, r() * 1080, z, z); } })();

window.PRONTO = Promise.all([...new Set(FOTOS)].map(src => new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => ok(); i.src = src; }))
  .concat(['900 20px Sans', '800 20px Sans', '600 20px Sans', '500 20px News', '600 20px News', '400 20px Mono'].map(f => document.fonts.load(f))));

const prog = document.getElementById('progresso');
const PARTES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'], NOMES = ['A cena', 'A sombra', 'O rosto', 'As nuvens', 'Em três', 'A luz', 'Erros'];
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
  const cheias = [['b2', 'b7'], ['a2', 'a3'], ['a5', 'a6'], ['c5', 'c9'], ['c9', 'p4'], ['d1', 'd6'], ['e3', 'e5'], ['g1', 'p7']];
  const dentro = t >= L('a1') - .15 && t < L('f1') - .15 && !PARTES.some(p => t >= L(p) - .15 && t < L(p) + D(p) + 1.2) && !cheias.some(([a, b]) => t >= L(a) - .15 && t < L(b) - .15);
  prog.style.opacity = dentro ? 1 : 0;
  let atual = -1; PARTES.forEach((p, i) => { if (t >= L(p) - .15) atual = i; });
  pills.forEach((p, i) => { p.className = i === atual ? 'on' : i < atual ? 'ok' : ''; p.textContent = (i < atual ? '✓ ' : '') + `${i + 1} · ${NOMES[i]}`; });
}
window.render = render;
window.DURACAO = FIM;
