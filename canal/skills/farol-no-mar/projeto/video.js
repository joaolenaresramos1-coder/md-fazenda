// video.js — linha do tempo do vídeo "Pôr do sol no mar com Claude Code".
// render(t) desenha o frame do segundo t. Cada shot começa e termina amarrado a uma fala do roteiro.
// As imagens em erros/ foram renderizadas pelas versões antigas do motor (../historico/), não são imitações.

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
const fmt = n => Math.round(n).toLocaleString('pt-BR');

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
function janela(pai, x, y, w, h, caminho) {
  const j = el(`<div class="janela" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="barra"><i style="background:#e5675b"></i><i style="background:#e3b341"></i><i style="background:#5fb96f"></i><span style="margin-left:8px">${caminho}</span></div><pre></pre></div>`, pai);
  return { j, pre: j.querySelector('pre') };
}
function carimbo(pai, x, y, txt, rot = -7) {
  const n = el(`<div class="carimbo" style="left:${x}px;top:${y}px">${txt}</div>`, pai);
  return (t, at) => { const a = ap(t, at, .25); n.style.opacity = a; n.style.transform = `rotate(${rot}deg) scale(${1.5 - .5 * a})`; };
}
function chip(pai, x, y, txt, ambar) { return el(`<div class="chip ${ambar ? 'ambar' : ''}" style="left:${x}px;top:${y}px">${txt}</div>`, pai); }
function rot(pai, x, y, txt, ambar) { return el(`<div class="rot ${ambar ? 'ambar' : ''}" style="left:${x}px;top:${y}px">${txt}</div>`, pai); }
function legenda(pai, x, y, w, txt) { return el(`<div class="legenda" style="left:${x}px;top:${y}px;width:${w}px">${txt}</div>`, pai); }
function minis(pai, x, y, itens) {
  return itens.map(([nome, sub, cor], i) => el(`<div class="mini" style="left:${x}px;top:${y + i * 94}px"><div class="num">${i + 1}</div><div><div class="nome">${nome}</div><div class="sub">${sub}</div></div>${cor ? `<div class="bola" style="background:${cor}"></div>` : ''}</div>`, pai));
}
// tela cheia: canvas 1920x1080
function tela(pai) { return el(`<canvas class="full" width="1920" height="1080"></canvas>`, pai); }
// cartão 16:9 com a cena ao vivo
function cena(pai, x, y, w, leg) {
  const h = w * 9 / 16;
  const card = el(`<div class="card" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><canvas width="${Math.round(w * 1.5)}" height="${Math.round(h * 1.5)}"></canvas></div>`, pai);
  return { card, cv: card.querySelector('canvas'), leg: leg ? legenda(pai, x, y + h + 12, w, leg) : null, x, y, w, h };
}
// cartão 16:9 com um recorte de uma imagem 1920x1080 (versões antigas do motor)
const FOTOS = [];
function foto(pai, x, y, w, src, crop, leg) {
  const h = w * 9 / 16, k = w / crop[2];
  FOTOS.push(src);
  const card = el(`<div class="foto" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background-image:url(${src});background-size:${1920 * k}px ${1080 * k}px;background-position:${-crop[0] * k}px ${-crop[1] * k}px"></div>`, pai);
  return { card, leg: leg ? legenda(pai, x, y + h + 12, w, leg) : null, x, y, w, h };
}
// recorte 16:9 do mundo (x, y, largura) -> zoom da câmera
const Z = (cx, cy, cw) => { const z = 1920 / cw, f = 1 - 1 / z; return z === 1 ? {} : { zoom: z, zx: cx / f, zy: cy / f }; };
// posição de um ponto do mundo dentro de um cartão com recorte
const noCartao = (c, crop, x, y) => [c.x + (x - crop[0]) * c.w / crop[2], c.y + (y - crop[1]) * c.w / crop[2]];
function svg(pai) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'sobre'); s.setAttribute('viewBox', '0 0 1280 720'); pai.appendChild(s); return s; }
function sv(s, tag, at) { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) n.setAttribute(k, at[k]); s.appendChild(n); return n; }
function mostra(card, a) { fade(card.card, a); if (card.leg) fade(card.leg, a); }

const SUN = Mar.SUN;
const CEU = [440, 120, 1100], PERTO_SOL = [1050, 440, 400], MARV = [420, 470, 1080], BARCOC = [1080, 610, 220];
const PEN = [0, 330, 820], FAROLC = [200, 110, 600], FRENTE = [0, 698, 680], NUV = [1330, 120, 640];

const SHOTS = [];
function shot(de, ate, build) { SHOTS.push({ de, ate, build }); }
function parteCard(id, num, nome) {
  shot(id, null, (s) => {
    const p = el(`<div class="parte"><div class="grande">${num}</div><div><div class="pk">PARTE ${num}</div><div class="pt">${nome}</div></div></div>`, s);
    return t => { const a = ap(t, L(id) - .3, .7); p.style.opacity = a; p.style.transform = `translateX(${(1 - a) * -18}px)`; };
  });
}

// ================================================================ GANCHO
shot(0, 'h4', (s) => {
  const cv = tela(s);
  const sombra = el(`<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,6,22,.78) 0%,rgba(10,6,22,.4) 34%,rgba(10,6,22,0) 56%)"></div>`, s);
  const r = ['Desenho', 'Vídeo de IA', 'Banco de imagens'].map((n, i) => el(`<div class="riscado" style="left:64px;top:${200 + i * 60}px">${n}<b></b></div>`, s));
  const itens = ['7 camadas', 'mar que reflete o céu', 'farol', 'veleiro', '1.889 folhas de capim'];
  const cs = itens.map((n, i) => chip(s, 64, 200 + i * 50, n, i === 4));
  return t => {
    const u = t / L('h4');
    Mar.draw(cv, { t, pan: -0.7 + 1.4 * inOut(u), zoom: 1.0 + 0.05 * u });
    const a2 = ap(t, L('h2') - .1, .4) * (1 - ap(t, E('h2') + .2, .3));
    r.forEach((n, i) => { fade(n, a2 * ap(t, L('h2') + i * .9, .35)); n.querySelector('b').style.width = `${ap(t, L('h2') + .5 + i * .9, .3) * 112}%`; });
    cs.forEach((c, i) => fade(c, ap(t, L('h3') + D('h3') * (i * .18), .4) * (1 - ap(t, E('h3') + .2, .3))));
    sombra.style.opacity = Math.max(a2, ap(t, L('h3'), .4) * (1 - ap(t, E('h3') + .2, .3)));
  };
});

shot('h4', 'h5', (s) => {
  const cab = cabecalho(s, 'Feito com Claude Code', 'E os erros <span class="hl">de verdade</span>');
  const A = foto(s, 64, 170, 560, 'erros/v0.jpg', [0, 0, 1920], 'a 1ª versão, exatamente como saiu');
  const B = cena(s, 656, 170, 560, 'a versão final');
  const st = carimbo(s, 400, 160, 'Erro real');
  return t => {
    cab(t, L('h4') - .2); mostra(A, ap(t, L('h4') + .3)); mostra(B, ap(t, L('h4') + .8));
    Mar.draw(B.cv, { t });
    st(t, L('h4') + D('h4') * .62);
  };
});

shot('h5', 'h6', (s) => {
  const A = tela(s), B = tela(s);
  const linha = el(`<div style="position:absolute;top:0;bottom:0;width:4px;background:#f6f0e4;box-shadow:0 0 24px rgba(0,0,0,.6)"></div>`, s);
  const tx = el(`<div style="position:absolute;left:0;right:0;top:40px;text-align:center;font:600 40px News;text-shadow:0 4px 24px rgba(0,0,0,.7)">Mesmo código. <span style="color:#ffc46b">Outra luz.</span></div>`, s);
  return t => {
    const u = inOut((t - L('h5') - .4) / (D('h5') * .8));
    Mar.draw(A, { t, pan: 0.2 }); Mar.draw(B, { t, pan: 0.2, modo: 'lua' });
    const x = 100 * (1 - u); B.style.clipPath = `inset(0 0 0 ${x}%)`; linha.style.left = `${x * 12.8 - 2}px`; linha.style.opacity = u > 0.01 && u < 0.99 ? 1 : 0;
    fade(tx, ap(t, L('h5') + .2));
  };
});

shot('h6', 'h7', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(10px) brightness(.5)'; cv.style.transform = 'scale(1.08)';
  const q = el(`<div class="pergunta">No último vídeo eu perguntei:</div>`, s);
  const o1 = el(`<div class="opcao" style="left:100px;top:280px"><div class="l">A</div><div class="t">Lua cheia<br>sobre o mar</div></div>`, s);
  const o2 = el(`<div class="opcao" style="left:660px;top:280px"><div class="l">B</div><div class="t">Chuva de meteoros<br>na cidade</div></div>`, s);
  const ok = chip(s, 470, 262, 'este vídeo', true);
  let feito = false;
  return t => {
    if (!feito) { Mar.draw(cv, { t: 3, modo: 'lua' }); feito = true; }
    fade(q, ap(t, L('h6') - .1)); fade(o1, ap(t, L('h6') + D('h6') * .2)); fade(o2, ap(t, L('h6') + D('h6') * .35));
    const a = ap(t, L('h6') + D('h6') * .72, .4); fade(ok, a); o2.style.opacity = Math.min(o2.style.opacity, 1 - .55 * a);
  };
});

shot('h7', 'p1', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(8px) brightness(.42)'; cv.style.transform = 'scale(1.08)';
  const p = el(`<div class="pasta" style="left:545px;top:170px"><div class="aba"></div><div class="corpo">farol-no-mar/</div><div class="tag">GRÁTIS</div></div>`, s);
  const tx = el(`<div style="position:absolute;left:0;right:0;top:350px;text-align:center;font:600 34px News">Tudo de graça, na descrição</div>`, s);
  const cs = ['motor da cena', 'scripts', 'skill do Claude Code'].map((n, i) => chip(s, [438, 600, 694][i], 420, n, i === 2));
  let feito = false;
  return t => {
    if (!feito) { Mar.draw(cv, { t: 3 }); feito = true; }
    const a = ap(t, L('h7') - .1, .5); p.style.opacity = a; p.style.transform = `scale(${.85 + .15 * a})`;
    fade(tx, ap(t, L('h7') + .3));
    cs.forEach((c, i) => fade(c, ap(t, L('h7') + D('h7') * (.4 + i * .16))));
  };
});

// ================================================================ PARTE 1 — A REGRA DA CAPA
parteCard('p1', 1, 'A regra da capa');

shot('a1', 'a3', (s) => {
  const cab = cabecalho(s, 'Parte 1 · A regra da capa', 'Bonita o bastante <span class="hl">pra virar capa</span>');
  const A = cena(s, 64, 170, 680, 'tamanho cheio');
  const mini = el(`<div class="card" style="left:800px;top:250px;width:213.33px;height:120px"><canvas width="320" height="180"></canvas></div>`, s);
  const mcv = mini.querySelector('canvas');
  const yt = el(`<div style="position:absolute;left:800px;top:382px;width:300px">
     <div style="height:14px;width:280px;border-radius:4px;background:rgba(255,255,255,.75)"></div>
     <div style="height:14px;width:180px;border-radius:4px;background:rgba(255,255,255,.75);margin-top:8px"></div>
     <div style="height:10px;width:130px;border-radius:4px;background:rgba(255,255,255,.3);margin-top:12px"></div></div>`, s);
  const lg = legenda(s, 800, 470, 214, '320 × 180, tamanho de miniatura');
  return t => {
    cab(t, L('a1') - .2); mostra(A, ap(t, L('a1') + .4));
    Mar.draw(A.cv, { t, zoom: 1.04 });
    const a = ap(t, L('a2') + D('a2') * .45); fade(mini, a); fade(yt, a); fade(lg, a);
    if (a > 0) mcv.getContext('2d').drawImage(A.cv, 0, 0, 320, 180);
  };
});

shot('a3', 'a4', (s) => {
  const cab = cabecalho(s, 'Parte 1 · A regra da capa', 'A regra virou <span class="hl">uma lista</span>');
  const A = cena(s, 64, 170, 640);
  const ms = minis(s, 750, 150, [['Primeiro plano', 'capim, flores, pedras'], ['5 a 7 camadas', 'névoa entre elas'], ['Luz principal clara', 'sol e contraluz'], ['Textura pintada', 'ruído e pinceladas']]);
  return t => {
    cab(t, L('a3') - .2); mostra(A, ap(t, L('a3')));
    Mar.draw(A.cv, { t, pan: 0.3 });
    let at = -1; ms.forEach((m, i) => { const ti = L('a3') + D('a3') * [.28, .45, .63, .8][i]; fade(m, ap(t, ti, .35)); if (t >= ti) at = i; });
    ms.forEach((m, i) => m.classList.toggle('ativo', i === at));
  };
});

shot('a4', 'a6', (s) => {
  const cab = cabecalho(s, 'Parte 1 · A regra da capa', 'Do código ao vídeo: <span class="hl">o mesmo caminho</span>');
  const nomes = [['página web', 'canvas + render(t)'], ['navegador sem tela', 'Chromium + Playwright'], ['1 print por frame', '30 por segundo'], ['ffmpeg', 'frames + áudio → .mp4']];
  const bx = nomes.map(([a, b], i) => el(`<div style="position:absolute;left:${64 + i * 292}px;top:220px;width:262px;height:120px;border-radius:14px;background:${i === 3 ? 'var(--ambar)' : 'rgba(255,255,255,.05)'};border:1px solid rgba(255,255,255,.1);padding:24px 22px;color:${i === 3 ? '#1c1407' : 'inherit'}">
      <div style="font:600 26px News">${a}</div><div style="font:400 12px Mono;letter-spacing:.06em;margin-top:10px;opacity:.75">${b}</div></div>`, s));
  const se = [0, 1, 2].map(i => el(`<div style="position:absolute;left:${64 + i * 292 + 266}px;top:262px;font:500 26px Sans;color:var(--ambar)">→</div>`, s));
  const fr = [...Array(6)].map((_, i) => { const c = cena(s, 64 + i * 192, 420, 176); return c; });
  return t => {
    cab(t, L('a4') - .2);
    const ts = [.08, .3, .5, .72].map(f => L('a4') + D('a4') * f);
    bx.forEach((b, i) => fade(b, ap(t, ts[i], .4))); se.forEach((a, i) => fade(a, ap(t, ts[i + 1] - .2, .3)));
    fr.forEach((c, i) => { const a = ap(t, ts[2] + .2 + i * .18, .3); fade(c.card, a); if (a > 0 && !c.feito) { Mar.draw(c.cv, { t: 2 + i / 30 }); c.feito = true; } });
  };
});

shot('a6', 'p2', (s) => {
  const cab = cabecalho(s, 'Parte 1 · A regra da capa', 'Boa parte, <span class="hl">pixel por pixel</span>');
  const A = cena(s, 64, 160, 820);
  const k = 820 / 1920;
  const box = (x, y, w, h, cor) => el(`<div style="position:absolute;left:${64 + x * k}px;top:${160 + y * k}px;width:${w * k}px;height:${h * k}px;border:2px dashed ${cor};border-radius:6px"></div>`, s);
  const bs = [box(20, 20, 1880, 560, '#c9cdd6'), box(20, 330, 780, 450, '#c9cdd6'), box(810, 616, 1090, 450, '#e9a23b')];
  const ls = [rot(s, 64 + 1400 * k, 160 + 40 * k, 'céu e nuvens · 1 vez'), rot(s, 64 + 40 * k, 160 + 700 * k, 'penhasco · 1 vez'), rot(s, 64 + 1280 * k, 160 + 1000 * k, 'mar · todo frame', true)];
  const lado = el(`<div style="position:absolute;left:916px;top:210px;width:300px;font:600 30px/1.25 News">Calculado pixel por pixel:<br><span style="color:#c9cdd6;font-size:24px">o céu, as nuvens e o penhasco, uma vez só.</span><br><span style="color:var(--ambar);font-size:24px">O mar, a cada frame.</span></div>`, s);
  return t => {
    cab(t, L('a6') - .2); mostra(A, ap(t, L('a6')));
    Mar.draw(A.cv, { t });
    const ti = L('a6') + D('a6') * .4;
    bs.forEach((b, i) => fade(b, ap(t, ti + i * .35, .3))); ls.forEach((b, i) => fade(b, ap(t, ti + i * .35 + .1, .3)));
    fade(lado, ap(t, ti + .2));
  };
});

// ================================================================ PARTE 2 — CÉU E NUVENS
parteCard('p2', 2, 'Céu e nuvens');

shot('c1', 'c3', (s) => {
  const cab = cabecalho(s, 'Parte 2 · Céu e nuvens', 'Um degradê <span class="hl">de sete cores</span>');
  const A = cena(s, 64, 156, 780);
  const ST = Mar.PAL.sol.stops;
  const cores = ST.map((st, i) => el(`<div class="cor" style="left:900px;top:${150 + i * 56}px;width:46px;height:46px;background:rgb(${st[1].join(',')})"></div>`, s));
  const nomes = ['índigo', '', 'roxo', 'rosa', '', 'laranja', 'horizonte'];
  const ns = nomes.map((n, i) => el(`<div style="position:absolute;left:962px;top:${162 + i * 56}px;font:400 13px Mono;color:#c9cdd6;letter-spacing:.08em">${n}</div>`, s));
  const sg = svg(s); const ck = (x, y) => noCartao(A, CEU, x, y), [sx, sy] = ck(SUN.x, SUN.y), kk = A.w / CEU[2];
  const circ = [380, 110, 52].map((r, i) => sv(sg, 'circle', { cx: sx, cy: sy, r: r * kk * (i === 0 ? .55 : 1), fill: 'none', stroke: '#f6f0e4', 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }));
  const lb = ['brilho 1', 'brilho 2', 'brilho 3'].map((n, i) => rot(s, sx + [-40, 40, 20][i] - 30, sy - [380 * kk * .55, 110 * kk, 52 * kk][i] - 28, n));
  const disco = rot(s, sx + 30, sy + 26, 'disco', true);
  return t => {
    cab(t, L('c1') - .2); mostra(A, ap(t, L('c1')));
    const halo = t >= L('c2') - .1;
    Mar.draw(A.cv, { t, camadas: 1, nuvens: false, halo, ...Z(...CEU) });
    cores.forEach((c, i) => fade(c, ap(t, L('c1') + .5 + i * .45, .3) * (1 - ap(t, L('c2') - .2, .3)))); ns.forEach((c, i) => fade(c, ap(t, L('c1') + .5 + i * .45, .3) * (1 - ap(t, L('c2') - .2, .3))));
    circ.forEach((c, i) => c.style.opacity = ap(t, L('c2') + .4 + (2 - i) * .5, .3) * (1 - ap(t, E('c2'), .3)));
    lb.forEach((c, i) => fade(c, ap(t, L('c2') + .4 + (2 - i) * .5, .3) * (1 - ap(t, E('c2'), .3))));
    fade(disco, ap(t, L('c2') + D('c2') * .72, .3) * (1 - ap(t, E('c2'), .3)));
  };
});

shot('c3', 'c5', (s) => {
  const cab = cabecalho(s, 'Parte 2 · Céu e nuvens', 'Nuvem: <span class="hl">elipses + ruído</span>');
  const A = cena(s, 64, 156, 780);
  const sg = svg(s), kk = A.w / CEU[2];
  const els = [];
  for (const g of Mar.CUM) for (const b of g.b) { const [x, y] = noCartao(A, CEU, b[0], b[1]); els.push(sv(sg, 'ellipse', { cx: x, cy: y, rx: b[2] * kk, ry: b[3] * kk, fill: 'none', stroke: '#ffd08a', 'stroke-width': 1.6 })); }
  sg.style.clipPath = `inset(${A.y}px ${1280 - A.x - A.w}px ${720 - A.y - A.h}px ${A.x}px)`;
  const r1 = rot(s, 880, 200, 'elipses'), r2 = rot(s, 880, 240, '+ ruído: borda fofa');
  const ob = el(`<div style="position:absolute;left:880px;top:330px;width:330px;font:600 30px/1.2 News">O jeito óbvio:<br><span style="color:#c9cdd6">uma cor só.</span></div>`, s);
  const r3 = rot(s, 880, 430, 'cara de recorte de papel', true);
  return t => {
    cab(t, L('c3') - .2); mostra(A, ap(t, L('c3')));
    const tn = L('c3') + D('c3') * .45;
    Mar.draw(A.cv, { t, camadas: 1, luz: false, nuvens: t >= tn, ...Z(...CEU) });
    els.forEach((e, i) => e.style.opacity = ap(t, L('c3') + .3 + i * .08, .3) * (1 - ap(t, tn + .8, .5)));
    fade(r1, ap(t, L('c3') + .4) * (1 - ap(t, L('c4') - .3, .3))); fade(r2, ap(t, tn) * (1 - ap(t, L('c4') - .3, .3)));
    fade(ob, ap(t, L('c4') + D('c4') * .2)); fade(r3, ap(t, L('c4') + D('c4') * .65));
  };
});

shot('c5', 'c7', (s) => {
  const cab = cabecalho(s, 'Parte 2 · Céu e nuvens', 'Luz: <span class="hl">até seis passos</span> rumo ao sol');
  const A = cena(s, 64, 156, 780);
  const sg = svg(s);
  // os mesmos passos do código: 15 unidades cada, até 6, parando se passar do sol
  const passo = (x0, y0) => { const dx = SUN.x - x0, dy = SUN.y - y0, d = Math.hypot(dx, dy); return [...Array(7)].map((_, k) => k * 15 <= d ? noCartao(A, CEU, x0 + dx / d * 15 * k, y0 + dy / d * 15 * k) : null).filter(Boolean); };
  const P1 = passo(1520, 290), P2 = passo(1330, 425);
  sg.style.clipPath = `inset(${A.y}px ${1280 - A.x - A.w}px ${720 - A.y - A.h}px ${A.x}px)`;
  const linha = (P, cor) => ({ l: sv(sg, 'polyline', { points: P.map(p => p.join(',')).join(' '), fill: 'none', stroke: cor, 'stroke-width': 2, 'stroke-dasharray': '4 4' }), d: P.map((p, k) => sv(sg, 'circle', { cx: p[0], cy: p[1], r: k ? 2.6 : 5, fill: k ? cor : '#fff', stroke: '#000', 'stroke-width': 1 })) });
  const L1 = linha(P1, '#ffd08a'), L2 = linha(P2, '#ffd08a');
  const [sx, sy] = noCartao(A, CEU, SUN.x, SUN.y); const sol = rot(s, sx - 18, sy + 18, 'sol', true);
  const txt = el(`<div style="position:absolute;left:880px;top:190px;width:330px;font:600 26px/1.25 News">Cada pixel da nuvem anda até 6 passos na direção do sol e soma a nuvem do caminho.</div>`, s);
  const ra = el(`<div style="position:absolute;left:880px;top:340px;width:330px"><div style="font:600 24px News;color:#b9a3e6">Muita nuvem → sombra, roxo</div><div style="font:600 24px News;color:#ffb36b;margin-top:12px">Pouca nuvem → acende, laranja</div></div>`, s);
  return t => {
    cab(t, L('c5') - .2); mostra(A, ap(t, L('c5')));
    Mar.draw(A.cv, { t, camadas: 1, ...Z(...CEU) });
    fade(sol, ap(t, L('c5') + .5)); fade(txt, ap(t, L('c5') + .3));
    const mostraL = (Lx, t0) => { Lx.l.style.opacity = ap(t, t0, .3); Lx.d.forEach((c, k) => c.style.opacity = ap(t, t0 + k * .25, .2)); };
    mostraL(L1, L('c5') + D('c5') * .35); mostraL(L2, L('c6') + D('c6') * .45);
    fade(ra, ap(t, L('c6')));
  };
});

shot('c7', 'c8', (s) => {
  const cab = cabecalho(s, 'Parte 2 · Céu e nuvens', 'A borda contra o sol <span class="hl">brilha</span>');
  const CR = [1150, 300, 440];
  const A = cena(s, 64, 170, 560, 'sem o brilho da borda'), B = cena(s, 656, 170, 560, 'com o brilho da borda');
  return t => {
    cab(t, L('c7') - .2); mostra(A, ap(t, L('c7'))); mostra(B, ap(t, L('c7') + D('c7') * .35));
    Mar.draw(A.cv, { t, camadas: 1, borda: false, ...Z(...CR) }); Mar.draw(B.cv, { t, camadas: 1, ...Z(...CR) });
  };
});

shot('c8', 'c9', (s) => {
  const cab = cabecalho(s, 'Parte 2 · Céu e nuvens', 'Pesado? <span class="hl">Calcula uma vez</span>');
  const { j, pre } = janela(s, 64, 170, 640, 300, 'mar.js');
  const code = `<span class="k">// nuvens, pixel a pixel, em meia resolução</span>
const NW = CW / <span class="n">2</span>;
for (cada pixel) {
  <span class="k">// até 6 passos na direção do sol</span>
}
<span class="k">// guardado: só refaz se mudar o modo</span>
return cache[k] = { ceu, ... };`;
  const cs = [chip(s, 760, 210, '1 vez só', true), chip(s, 760, 260, 'meia resolução'), chip(s, 760, 310, 'guardado na memória')];
  return t => {
    cab(t, L('c8') - .2); fade(j, ap(t, L('c8'))); digita(pre, code, (t - L('c8') - .3) / (D('c8') * .8));
    cs.forEach((c, i) => fade(c, ap(t, L('c8') + D('c8') * (.3 + i * .2))));
  };
});

shot('c9', 'p3', (s) => {
  const cab = cabecalho(s, 'Parte 2 · Céu e nuvens', 'Textura: <span class="hl">pinceladas</span>');
  const A = cena(s, 64, 170, 560, 'sem pinceladas'), B = cena(s, 656, 170, 560, 'com pinceladas');
  const cont = el(`<div class="contador" style="left:64px;top:520px">0<small>pinceladas · céu, nuvens e penhasco</small></div>`, s);
  return t => {
    cab(t, L('c9') - .2); mostra(A, ap(t, L('c9'))); mostra(B, ap(t, L('c9') + .3));
    Mar.draw(A.cv, { t, camadas: 1, textura: false, ...Z(...NUV) }); Mar.draw(B.cv, { t, camadas: 1, ...Z(...NUV) });
    fade(cont, ap(t, L('c9') + .4));
    cont.firstChild.textContent = fmt(37087 * ease((t - L('c9') - .4) / 2.2));
  };
});

// ================================================================ PARTE 3 — O MAR
parteCard('p3', 3, 'O mar');

shot('m1', 'm3', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O mar', 'A parte <span class="hl">mais cara</span>');
  const A = cena(s, 64, 156, 780);
  const k = 780 / 1920, faixa = el(`<div style="position:absolute;left:64px;top:${156 + 612 * k}px;width:780px;height:${468 * k}px;border:2px dashed var(--ambar);border-radius:4px"></div>`, s);
  const c1 = el(`<div class="contador" style="left:880px;top:200px;font-size:44px">1920 × 468</div>`, s);
  const c2 = el(`<div class="contador" style="left:880px;top:270px">0<small>pixels</small></div>`, s);
  const c3 = chip(s, 880, 360, 'a cada frame', true);
  return t => {
    cab(t, L('m1') - .2); mostra(A, ap(t, L('m1')));
    Mar.draw(A.cv, { t });
    const ti = L('m1') + D('m1') * .35; fade(faixa, ap(t, ti)); fade(c1, ap(t, ti + .2)); fade(c2, ap(t, ti + .5));
    c2.firstChild.textContent = fmt(898560 * ease((t - ti - .5) / 1.6)); fade(c3, ap(t, ti + 1.4));
  };
});

shot('m3', 'm4', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O mar', 'Três camadas <span class="hl">de ondas</span>');
  const A = cena(s, 64, 156, 780, 'só as ondas, em tons de cinza azulado');
  const cs = [['grandes e lentas', 0], ['médias, em diagonal', 1], ['pequenas e rápidas', 2]].map(([n], i) => chip(s, 880, 200 + i * 52, n, i === 0));
  return t => {
    cab(t, L('m3') - .2); mostra(A, ap(t, L('m3')));
    Mar.draw(A.cv, { t, marVer: 'ondas', camadas: 4, ...Z(...MARV) });
    cs.forEach((c, i) => fade(c, ap(t, L('m3') + D('m3') * (.2 + i * .22))));
  };
});

shot('m4', 'm5', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O mar', 'A inclinação diz <span class="hl">pra onde o reflexo olha</span>');
  const sg = svg(s);
  sv(sg, 'rect', { x: 64, y: 150, width: 1152, height: 130, rx: 14, fill: 'rgba(255,170,120,.10)' });
  sv(sg, 'line', { x1: 64, y1: 280, x2: 1216, y2: 280, stroke: 'rgba(255,255,255,.3)', 'stroke-width': 1.5 });
  const agua = sv(sg, 'path', { fill: 'rgba(80,90,160,.45)', stroke: '#9fb3ff', 'stroke-width': 2 });
  const olho = [120, 330];
  const r1 = sv(sg, 'line', { stroke: '#f6f0e4', 'stroke-width': 2, 'stroke-dasharray': '6 5' });
  const r2 = sv(sg, 'line', { stroke: '#ffb347', 'stroke-width': 3 });
  const nrm = sv(sg, 'line', { stroke: '#9ad6a4', 'stroke-width': 2.5 });
  const alvo = sv(sg, 'circle', { r: 10, fill: 'none', stroke: '#ffb347', 'stroke-width': 3 });
  sv(sg, 'circle', { cx: olho[0], cy: olho[1], r: 9, fill: '#f6f0e4' });
  const lc = rot(s, 92, 344, 'câmera'), ln = rot(s, 0, 0, 'inclinação'), la = rot(s, 0, 0, 'olha aqui no céu', true), lceu = rot(s, 84, 166, 'céu');
  return t => {
    cab(t, L('m4') - .2);
    const w = ap(t, L('m4') + .2, .5); sg.style.opacity = w; [lc, lceu].forEach(n => fade(n, w));
    const tt = t - L('m4');
    const onda = x => 500 + 8 * Math.sin(x * 0.012 + tt * 1.2) + 3 * Math.sin(x * 0.031 - tt * 1.9);
    let d = 'M64 640 '; for (let x = 64; x <= 1216; x += 8) d += `L${x} ${onda(x).toFixed(1)} `; agua.setAttribute('d', d + 'L1216 640 Z');
    const px = 480, py = onda(px), sl = (onda(px + 1) - onda(px - 1)) / 2;
    const n = [sl, -1], nl = Math.hypot(...n); const nx = n[0] / nl, ny = n[1] / nl;
    let vx = px - olho[0], vy = py - olho[1]; const vl = Math.hypot(vx, vy); vx /= vl; vy /= vl;
    const dt = vx * nx + vy * ny, rx = vx - 2 * dt * nx, ry = vy - 2 * dt * ny;
    let k = (py - 215) / -ry, ax = px + rx * k, ay = 215; if (ax > 1200) { k = (1200 - px) / rx; ax = 1200; ay = py + ry * k; }
    r1.setAttribute('x1', olho[0]); r1.setAttribute('y1', olho[1]); r1.setAttribute('x2', px); r1.setAttribute('y2', py);
    r2.setAttribute('x1', px); r2.setAttribute('y1', py); r2.setAttribute('x2', ax); r2.setAttribute('y2', ay);
    nrm.setAttribute('x1', px); nrm.setAttribute('y1', py); nrm.setAttribute('x2', px + nx * 90); nrm.setAttribute('y2', py + ny * 90);
    alvo.setAttribute('cx', ax); alvo.setAttribute('cy', ay);
    ln.style.left = `${px + nx * 90 + 12}px`; ln.style.top = `${py + ny * 90 - 14}px`; la.style.left = `${Math.min(1030, ax + 16)}px`; la.style.top = `${ay - 42}px`;
    fade(ln, ap(t, L('m4') + D('m4') * .3)); fade(la, ap(t, L('m4') + D('m4') * .55));
    r2.style.opacity = alvo.style.opacity = ap(t, L('m4') + D('m4') * .5, .3); nrm.style.opacity = ap(t, L('m4') + D('m4') * .25, .3);
  };
});

shot('m5', 'm6', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O mar', 'O reflexo é <span class="hl">o próprio céu</span>');
  const A = cena(s, 64, 156, 780);
  const r1 = rot(s, 880, 200, 'o céu de cabeça pra baixo'), r2 = rot(s, 880, 240, '+ entortado pelas ondas', true);
  return t => {
    cab(t, L('m5') - .2); mostra(A, ap(t, L('m5')));
    const tw = L('m5') + D('m5') * .4;
    Mar.draw(A.cv, { t, camadas: 4, marVer: t < tw ? 'espelho' : '', ...Z(...MARV) });
    fade(r1, ap(t, L('m5') + .3)); fade(r2, ap(t, tw));
  };
});

shot('m6', 'm7', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O mar', 'Quanto a água <span class="hl">reflete</span>');
  const A = cena(s, 64, 156, 780, 'claro = reflete mais');
  const kk = A.w / MARV[2];
  const r1 = rot(s, 600, 156 + (622 - MARV[1]) * kk - 10, 'horizonte: quase 100%'), r2 = rot(s, 600, 156 + A.h - 44, 'aqui na frente: ~30%', true);
  const r3 = el(`<div style="position:absolute;left:880px;top:220px;width:330px;font:600 26px/1.25 News">O resto vem da cor do fundo do mar.</div>`, s);
  return t => {
    cab(t, L('m6') - .2); mostra(A, ap(t, L('m6')));
    Mar.draw(A.cv, { t, camadas: 4, marVer: 'fresnel', ...Z(...MARV) });
    fade(r1, ap(t, L('m6') + D('m6') * .1)); fade(r2, ap(t, L('m6') + D('m6') * .42)); fade(r3, ap(t, L('m6') + D('m6') * .7));
  };
});

shot('m7', 'm8', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O mar', 'Traços e <span class="hl">brilhos em cruz</span>');
  const CR = [990, 600, 560];
  const A = cena(s, 64, 170, 560, 'sem traços e brilhos'), B = cena(s, 656, 170, 560, 'com traços e brilhos');
  return t => {
    cab(t, L('m7') - .2); mostra(A, ap(t, L('m7'))); mostra(B, ap(t, L('m7') + .4));
    Mar.draw(A.cv, { t, tracos: false, ...Z(...CR) }); Mar.draw(B.cv, { t, ...Z(...CR) });
  };
});

const MARV0 = [600, 600, 850];
shot('m8', 'm10', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O mar', 'Erro real: <span class="hl">o mar manchado</span>');
  const A = foto(s, 64, 156, 640, 'erros/v0.jpg', MARV0, '1ª versão do mar, renderizada pelo código antigo');
  const st = carimbo(s, 470, 150, 'Erro real');
  const { j, pre } = janela(s, 740, 156, 476, 250, 'mar.js · 1ª versão');
  const code = `<span class="k">// ondas grandes</span>
KX = <span class="n">26</span> * fade
<span class="k">// reflexo olhando longe</span>
KZ = (<span class="n">34</span> + dy * <span class="n">0.75</span>) * fade
<span class="k">// corte seco no brilho</span>
brilho = r > 250 &amp;&amp; g > 215 ? <span class="n">1.35</span> : 1`;
  return t => {
    cab(t, L('m8') - .2); mostra(A, ap(t, L('m8') + D('m8') * .35)); st(t, L('m8') + D('m8') * .6);
    fade(j, ap(t, L('m9'))); digita(pre, code, (t - L('m9') - .2) / (D('m9') * .85));
  };
});

shot('m10', 'm11', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O mar', 'A correção, <span class="hl">em algumas rodadas</span>');
  const A = foto(s, 64, 170, 560, 'erros/v0.jpg', MARV0, 'antes'), B = cena(s, 656, 170, 560, 'depois');
  const cs = ['ondas menores', 'reflexo contido', 'brilho que sobe suave', 'resolução cheia'].map((n, i) => chip(s, [64, 230, 395, 600][i], 520, n, i === 3));
  return t => {
    cab(t, L('m10') - .2); mostra(A, ap(t, L('m10'))); mostra(B, ap(t, L('m10') + .3));
    Mar.draw(B.cv, { t, ...Z(...MARV0) });
    cs.forEach((c, i) => fade(c, ap(t, L('m10') + D('m10') * (.25 + i * .17))));
  };
});

shot('m11', 'p4', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O mar', 'Outro erro real: <span class="hl">a ampulheta</span>');
  const A = foto(s, 64, 170, 560, 'erros/v0.jpg', BARCOC, 'reflexo espelhado na linha errada'), B = cena(s, 656, 170, 560, 'corrigido');
  const st = carimbo(s, 420, 160, 'Erro real');
  return t => {
    cab(t, L('m11') - .2); mostra(A, ap(t, L('m11') + .2)); st(t, L('m11') + D('m11') * .55); mostra(B, ap(t, L('m11') + D('m11') * .75));
    Mar.draw(B.cv, { t, ...Z(...BARCOC) });
  };
});

// ================================================================ PARTE 4 — PENHASCO, FAROL E PRIMEIRO PLANO
parteCard('p4', 4, 'Penhasco, farol e primeiro plano');

shot('q1', 'q2', (s) => {
  const cab = cabecalho(s, 'Parte 4 · Penhasco', 'Pixel por pixel, <span class="hl">uma vez só</span>');
  const A = cena(s, 64, 156, 780);
  const c = chip(s, 880, 210, 'calculado 1 vez e guardado', true);
  return t => { cab(t, L('q1') - .2); mostra(A, ap(t, L('q1'))); Mar.draw(A.cv, { t, ...Z(...PEN) }); fade(c, ap(t, L('q1') + D('q1') * .5)); };
});

shot('q2', 'q3', (s) => {
  const cab = cabecalho(s, 'Parte 4 · Penhasco', 'Ruído → relevo → <span class="hl">luz</span>');
  const A = cena(s, 64, 170, 560, 'relevo: a cor mostra pra onde cada ponto está virado'), B = cena(s, 656, 170, 560, 'a luz que cada ponto recebe');
  return t => {
    cab(t, L('q2') - .2); mostra(A, ap(t, L('q2'))); mostra(B, ap(t, L('q2') + D('q2') * .5));
    Mar.draw(A.cv, { t, penVer: 'normal', ...Z(...PEN) }); Mar.draw(B.cv, { t, ...Z(...PEN) });
  };
});

shot('q3', 'q4', (s) => {
  const cab = cabecalho(s, 'Parte 4 · Penhasco', 'Três luzes <span class="hl">na pedra</span>');
  const A = cena(s, 64, 156, 780);
  const sg = svg(s);
  sv(sg, 'defs', {}).innerHTML = '<marker id="pt" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker>';
  const seta = (x1, y1, x2, y2, cor) => sv(sg, 'line', { x1, y1, x2, y2, stroke: cor, 'stroke-width': 4, 'marker-end': 'url(#pt)' });
  const sA = seta(830, 250, 720, 330, '#ffb347'), sB = seta(380, 160, 380, 250, '#b9c8ff'), sC = seta(380, 590, 380, 500, '#9fb3ff');
  const l1 = rot(s, 880, 220, 'sol de trás: acende a borda', true), l2 = rot(s, 880, 262, 'céu: de cima'), l3 = rot(s, 880, 304, 'mar: de baixo');
  return t => {
    cab(t, L('q3') - .2); mostra(A, ap(t, L('q3'))); Mar.draw(A.cv, { t, ...Z(...PEN) });
    const ts = [.05, .45, .72].map(f => L('q3') + D('q3') * f);
    [sA, sB, sC].forEach((n, i) => n.style.opacity = ap(t, ts[i], .3)); [l1, l2, l3].forEach((n, i) => fade(n, ap(t, ts[i], .3)));
  };
});

shot('q4', 'q5', (s) => {
  const cab = cabecalho(s, 'Parte 4 · Penhasco', 'Erro real, <span class="hl">duas vezes</span>');
  const A = foto(s, 64, 170, 560, 'erros/v0.jpg', PEN, '1ª vez: versão 0'), B = foto(s, 656, 170, 560, 'erros/v5.jpg', PEN, '2ª vez: versão 5');
  const s1 = carimbo(s, 410, 160, 'Erro real'), s2 = carimbo(s, 1000, 160, 'Erro real', 6);
  const r = el(`<div style="position:absolute;left:64px;top:520px;font:600 26px News">Relevo forte demais: <span style="color:#ffb36b">escorridos laranja</span></div>`, s);
  return t => {
    cab(t, L('q4') - .2); mostra(A, ap(t, L('q4'))); mostra(B, ap(t, L('q4') + D('q4') * .3));
    s1(t, L('q4') + D('q4') * .2); s2(t, L('q4') + D('q4') * .45); fade(r, ap(t, L('q4') + D('q4') * .55));
  };
});

shot('q5', 'q6', (s) => {
  const cab = cabecalho(s, 'Parte 4 · Penhasco', 'A solução: <span class="hl">aceitar a luz</span>');
  const A = cena(s, 64, 156, 780);
  const l1 = rot(s, 120, 380, 'parede na sombra'), l2 = rot(s, 600, 250, 'luz só nas bordas', true);
  const tx = el(`<div style="position:absolute;left:880px;top:210px;width:330px;font:600 26px/1.25 News">Com o sol atrás, a parede da frente fica na sombra. Escura e limpa.</div>`, s);
  return t => {
    cab(t, L('q5') - .2); mostra(A, ap(t, L('q5'))); Mar.draw(A.cv, { t, ...Z(...PEN) });
    fade(tx, ap(t, L('q5') + D('q5') * .2)); fade(l1, ap(t, L('q5') + D('q5') * .55)); fade(l2, ap(t, L('q5') + D('q5') * .78));
  };
});

shot('q6', 'q7', (s) => {
  const cab = cabecalho(s, 'Parte 4 · Penhasco', 'Os tufos de capim');
  const CR = [60, 420, 640];
  const A = foto(s, 64, 170, 560, 'erros/v8.jpg', CR, 'espalhados por igual: papel de parede'), B = foto(s, 656, 170, 560, 'erros/v9.jpg', CR, 'agrupados em 9 saliências');
  const st = carimbo(s, 420, 160, 'Erro real');
  return t => {
    cab(t, L('q6') - .2); mostra(A, ap(t, L('q6'))); st(t, L('q6') + D('q6') * .4); mostra(B, ap(t, L('q6') + D('q6') * .62));
  };
});

shot('q7', 'q9', (s) => {
  const cab = cabecalho(s, 'Parte 4 · O farol', 'Desenho <span class="hl">vetorial</span>');
  const A = cena(s, 64, 156, 780);
  const l1 = rot(s, 880, 210, 'degradê: torre redonda'), l2 = rot(s, 880, 252, 'sombra de um lado'), l3 = rot(s, 880, 294, 'luz quente do outro', true);
  const l4 = rot(s, 880, 380, 'dois fachos girando'), l5 = rot(s, 880, 422, 'apontou pra câmera: clarão', true);
  const tf = L('q8') + D('q8') * .62;          // o clarão cai nesta hora
  return t => {
    cab(t, L('q7') - .2); mostra(A, ap(t, L('q7')));
    const tm = t - tf + 1.963 + 3.927 * 6;    // clarão quando sin(0,8·t) = 1
    Mar.draw(A.cv, { t: tm, ...Z(...FAROLC) });
    [l1, l2, l3].forEach((n, i) => fade(n, ap(t, L('q7') + D('q7') * [.25, .55, .75][i])));
    fade(l4, ap(t, L('q8') + .2)); fade(l5, ap(t, tf - .4));
  };
});

shot('q9', 'p5', (s) => {
  const cab = cabecalho(s, 'Parte 4 · Primeiro plano', 'Capim, flores <span class="hl">e vento</span>');
  const A = cena(s, 64, 156, 780);
  const c1 = el(`<div class="contador" style="left:880px;top:190px">0<small>folhas</small></div>`, s);
  const c2 = el(`<div class="contador" style="left:880px;top:270px">0<small>flores</small></div>`, s);
  const gw = el(`<div style="position:absolute;left:880px;top:380px;width:330px;height:120px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)"><canvas width="495" height="180" style="width:330px;height:120px"></canvas></div>`, s);
  const gc = gw.querySelector('canvas').getContext('2d');
  const lg = legenda(s, 880, 510, 330, 'as 2 ondas lentas do vento (o ruído fica fora do gráfico)');
  // mesma fórmula do vento em mar.js (sem o ruído, que fica de fora do gráfico)
  const vento = (x, t) => Math.sin(t * 1.5 + x * 0.008) * 0.5 + Math.sin(t * 0.63 + x * 0.003) * 0.6;
  return t => {
    cab(t, L('q9') - .2); mostra(A, ap(t, L('q9')));
    Mar.draw(A.cv, { t, ...Z(...FRENTE) });
    fade(c1, ap(t, L('q9') + .4)); c1.firstChild.textContent = fmt(1369 * ease((t - L('q9') - .4) / 1.8));
    fade(c2, ap(t, L('q9') + D('q9') * .55)); c2.firstChild.textContent = fmt(68 * ease((t - L('q9') - D('q9') * .55) / 1.2));
    const a = ap(t, L('q10')); fade(gw, a); fade(lg, a);
    if (a > 0) { gc.clearRect(0, 0, 495, 180); gc.strokeStyle = '#e9a23b'; gc.lineWidth = 3; gc.beginPath();
      for (let i = 0; i <= 495; i += 3) { const v = vento(i * 2.2, t); gc.lineTo(i, 90 - v * 70); } gc.stroke(); }
  };
});

// ================================================================ PARTE 5 — LUZ E ACABAMENTO
parteCard('p5', 5, 'Luz e acabamento');

shot('l1', 'l2', (s) => {
  const cab = cabecalho(s, 'Parte 5 · Luz', 'O brilho: <span class="hl">bloom</span>');
  const A = cena(s, 64, 170, 560, 'sem bloom'), B = cena(s, 656, 170, 560, 'com bloom');
  const tx = el(`<div style="position:absolute;left:64px;top:520px;font:400 14px Mono;letter-spacing:.06em;color:#c9cdd6">CÓPIA PEQUENA · SÓ O QUE É CLARO · BORRADA · SOMADA POR CIMA</div>`, s);
  return t => {
    cab(t, L('l1') - .2); mostra(A, ap(t, L('l1'))); mostra(B, ap(t, L('l1') + .3)); fade(tx, ap(t, L('l1') + D('l1') * .35));
    Mar.draw(A.cv, { t, bloom: false }); Mar.draw(B.cv, { t });
  };
});

shot('l2', 'l3', (s) => {
  const cab = cabecalho(s, 'Parte 5 · Luz', 'Erro real: <span class="hl">imagem leitosa</span>');
  const A = foto(s, 64, 156, 780, 'erros/v0.jpg', [0, 0, 1920], '1ª versão: o corte do bloom era baixo demais');
  const st = carimbo(s, 640, 150, 'Erro real');
  return t => { cab(t, L('l2') - .2); mostra(A, ap(t, L('l2'))); st(t, L('l2') + D('l2') * .4); };
});

shot('l3', 'l4', (s) => {
  const cab = cabecalho(s, 'Parte 5 · Luz', 'Subir <span class="hl">o corte</span>');
  const { j, pre } = janela(s, 64, 170, 560, 190, 'mar.js · bloom');
  const code = `<span class="k">// 1ª versão</span>
brightness(<span class="n">0.95</span>) contrast(<span class="n">2.6</span>)
<span class="k">// corrigido</span>
brightness(<span class="n">0.72</span>) contrast(<span class="n">4.2</span>)`;
  const B = cena(s, 656, 170, 560, 'só o sol, a água e as lanternas brilham');
  return t => {
    cab(t, L('l3') - .2); fade(j, ap(t, L('l3'))); digita(pre, code, (t - L('l3') - .2) / (D('l3') * .6));
    mostra(B, ap(t, L('l3') + D('l3') * .4)); Mar.draw(B.cv, { t });
  };
});

shot('l4', 'l6', (s) => {
  const cab = cabecalho(s, 'Parte 5 · Luz', 'Erro real: <span class="hl">o sol sumiu</span>');
  const A = foto(s, 64, 156, 640, 'erros/v0.jpg', PERTO_SOL, '1ª versão: onde está o sol?');
  const st = carimbo(s, 480, 150, 'Erro real');
  const { j, pre } = janela(s, 740, 156, 476, 270, 'mar.js · 1ª versão');
  const code = `<span class="k">// brilho em volta do sol</span>
g3 = <span class="n">0.8</span> * exp(-d / 46)
<span class="k">// raios: mancha larga...</span>
exp(-d / <span class="n">230</span>)
<span class="k">// ...empilhada 40 vezes</span>
for (k2 = 0; k2 &lt; <span class="n">40</span>; k2++)`;
  return t => {
    cab(t, L('l4') - .2); mostra(A, ap(t, L('l4'))); st(t, L('l4') + D('l4') * .6);
    fade(j, ap(t, L('l5'))); digita(pre, code, (t - L('l5') - .2) / (D('l5') * .85));
  };
});

shot('l6', 'l7', (s) => {
  const cab = cabecalho(s, 'Parte 5 · Luz', 'O sol <span class="hl">de volta</span>');
  const A = foto(s, 64, 200, 360, 'erros/v0.jpg', PERTO_SOL, 'versão 0');
  const B = foto(s, 460, 200, 360, 'erros/v4.jpg', PERTO_SOL, 'versão 4: brilhos mais fracos');
  const C = cena(s, 856, 200, 360, 'final: + 16 fachos de leve');
  const se = [0, 1].map(i => el(`<div style="position:absolute;left:${428 + i * 396}px;top:280px;font:500 26px Sans;color:var(--ambar)">→</div>`, s));
  return t => {
    cab(t, L('l6') - .2); mostra(A, ap(t, L('l6'))); mostra(B, ap(t, L('l6') + D('l6') * .2)); mostra(C, ap(t, L('l6') + D('l6') * .55));
    se.forEach((n, i) => fade(n, ap(t, L('l6') + D('l6') * [.15, .5][i])));
    Mar.draw(C.cv, { t, ...Z(...PERTO_SOL) });
  };
});

shot('l7', 'p6', (s) => {
  const cv = tela(s);
  const cs = ['contraste', 'vinheta', 'grão de filme'].map((n, i) => chip(s, 64 + i * 140, 640, n, i === 2));
  return t => {
    Mar.draw(cv, { t, pan: 0.4 - 0.3 * ap(t, L('l7'), D('l7')) });
    cs.forEach((c, i) => fade(c, ap(t, L('l7') + D('l7') * (.25 + i * .2))));
  };
});

// ================================================================ PARTE 6 — MESMO CÓDIGO, OUTRA LUZ
parteCard('p6', 6, 'Mesmo código, outra luz');

shot('n1', 'n2', (s) => {
  const cv = tela(s);
  return t => Mar.draw(cv, { t, pan: -0.3 + 0.3 * ap(t, L('n1'), 3) });
});

function paleta(pai, x, y, modo) {
  const P = Mar.PAL[modo], c = a => `rgb(${a.slice(0, 3).map(v => Math.round(Math.min(255, v))).join(',')})`;
  const luz = a => c(a.map(v => v / Math.max(...a) * 235));
  const linhas = [['céu', P.stops.map(s => c(s[1]))], ['nuvens', [c(P.nSomb[0]), c(P.nSomb[1]), c(P.nLuz[0]), c(P.nLuz[1])]], ['luz nas pedras', [luz(P.luz3), luz(P.ceu3), luz(P.mar3)]], ['bordas', [c(P.rim), c(P.nBorda)]]];
  const g = el(`<div style="position:absolute;left:${x}px;top:${y}px">${linhas.map(([n, cs], i) => `<div style="position:absolute;left:0;top:${i * 78}px;font:400 12px Mono;letter-spacing:.1em;color:#8a92a6;text-transform:uppercase">${n}</div>` +
    cs.map((k, j) => `<div class="cor" style="position:absolute;left:${j * 52}px;top:${i * 78 + 20}px;width:44px;height:44px;background:${k}"></div>`).join('')).join('')}</div>`, pai);
  return g;
}

shot('n2', 'n5', (s) => {
  const cab = cabecalho(s, 'Parte 6 · Outra luz', 'Todas as cores <span class="hl">num lugar só</span>');
  const ps = paleta(s, 64, 170, 'sol'), pl = paleta(s, 64, 170, 'lua');
  const A = cena(s, 520, 170, 696);
  const { j, pre } = janela(s, 520, 170, 696, 200, 'mar.js');
  const code = `const PAL = {
  sol: { stops, nSomb, nLuz, rim, ... },
  lua: { stops, nSomb, nLuz, rim, ... },
};`;
  const c1 = chip(s, 64, 520, 'lua mais alta'), c2 = el(`<div class="contador" style="left:240px;top:500px;font-size:48px">0<small>estrelas</small></div>`, s);
  return t => {
    cab(t, L('n2') - .2);
    fade(ps, ap(t, L('n2') + .3) * (1 - ap(t, L('n4') + .3, .6))); fade(pl, ap(t, L('n4') + .3, .6));
    fade(j, ap(t, L('n2') + D('n2') * .35) * (1 - ap(t, L('n4'), .4))); digita(pre, code, (t - L('n2') - D('n2') * .4) / 2.5);
    mostra(A, ap(t, L('n4') + .2));
    if (t > L('n4') - .3) Mar.draw(A.cv, { t, modo: 'lua', camadas: 1, ...Z(...CEU) });
    fade(c1, ap(t, L('n4') + D('n4') * .45)); fade(c2, ap(t, L('n4') + D('n4') * .65));
    c2.firstChild.textContent = fmt(2600 * ease((t - L('n4') - D('n4') * .65) / 1.5));
  };
});

shot('n5', 'n8', (s) => {
  const A = tela(s), B = tela(s);
  const linha = el(`<div style="position:absolute;top:0;bottom:0;width:4px;background:#f6f0e4;box-shadow:0 0 24px rgba(0,0,0,.6)"></div>`, s);
  const l1 = chip(s, 40, 40, 'modo sol'), l2 = el(`<div class="chip ambar" style="right:40px;top:40px">modo lua</div>`, s);
  const r6 = chip(s, 64, 640, 'farol e janelas: quentes', true), r7 = chip(s, 64, 640, 'poeira dourada → vaga-lumes', true);
  return t => {
    const tn6 = L('n6') - .15, tn7 = L('n7') - .15;
    if (t < tn6) {
      const u = .5 + .32 * Math.sin((t - L('n5')) * 0.8);
      Mar.draw(A, { t }); Mar.draw(B, { t, modo: 'lua' }); A.style.display = '';
      B.style.clipPath = `inset(0 0 0 ${u * 100}%)`; linha.style.left = `${u * 1280 - 2}px`; linha.style.opacity = 1; fade(l1, 1); fade(l2, 1);
    } else {
      A.style.display = 'none'; B.style.clipPath = 'none'; linha.style.opacity = 0; fade(l1, 0); fade(l2, 0);
      if (t < tn7) Mar.draw(B, { t, modo: 'lua', ...Z(200, 100, 960 - 40 * ap(t, tn6, D('n6'))) });
      else Mar.draw(B, { t, modo: 'lua', ...Z(0, 516, 1000) });
    }
    fade(r6, ap(t, L('n6') + .3) * (1 - ap(t, tn7, .2))); fade(r7, ap(t, L('n7') + .3));
  };
});

shot('n8', 'f1', (s) => {
  const cab = cabecalho(s, 'Parte 6 · Outra luz', 'Muda <span class="hl">uma palavra</span>');
  const { j, pre } = janela(s, 64, 170, 1152, 110, 'video.js');
  const A = cena(s, 64, 310, 560), B = cena(s, 656, 310, 560);
  return t => {
    cab(t, L('n8') - .2); fade(j, ap(t, L('n8')));
    const lua = t > L('n8') + D('n8') * .55;
    pre.innerHTML = `Mar.draw(canvas, { t, modo: <span class="n">'${lua ? 'lua' : 'sol'}'</span> });`;
    mostra(A, ap(t, L('n8') + .3)); mostra(B, ap(t, L('n8') + D('n8') * .55));
    Mar.draw(A.cv, { t }); if (lua) Mar.draw(B.cv, { t, modo: 'lua' });
  };
});

// ================================================================ CENA FINAL
shot('f1', 'e1', (s) => {
  const A = tela(s), B = tela(s);
  const c1 = chip(s, 64, 640, '7 camadas · câmera passeando', true);
  const c2 = el(`<div style="position:absolute;left:0;right:0;top:600px;text-align:center"><span style="display:inline-block;padding:10px 20px;border-radius:12px;background:rgba(8,6,18,.72);font:500 20px Sans">1080p: menos de <b style="color:var(--ambar)">⅓ s</b> por frame · 4K: cerca de <b style="color:var(--ambar)">1 s</b></span></div>`, s);
  const t0 = L('f1') - .15, t1 = L('e1') - .15, tx = t1 - 9;   // nos últimos segundos, o pôr do sol vira noite
  return t => {
    const u = (t - t0) / (t1 - t0), cam = { pan: -0.9 + 1.8 * inOut(u), zoom: 1.08 - 0.06 * u };
    const x = clamp((t - tx) / 3.5);
    if (x < 1) { Mar.draw(A, { t, ...cam }); A.style.display = ''; } else A.style.display = 'none';
    if (x > 0) { Mar.draw(B, { t, modo: 'lua', ...cam }); B.style.display = ''; B.style.opacity = inOut(x); } else B.style.display = 'none';
    fade(c1, ap(t, L('f1') + .4) * (1 - ap(t, L('f2') - .3, .3)));
    fade(c2, ap(t, L('f2') + .2) * (1 - ap(t, E('f2') + 1.5, .5)));
  };
});

// ================================================================ A SKILL GRÁTIS
shot('e1', 'e5', (s) => {
  const cab = cabecalho(s, 'Grátis na descrição', 'Tudo que foi usado, <span class="hl">de graça</span>');
  const p = el(`<div class="pasta" style="left:64px;top:190px"><div class="aba"></div><div class="corpo">farol-no-mar/</div><div class="tag">GRÁTIS</div></div>`, s);
  const A = janela(s, 300, 156, 520, 420, 'farol-no-mar/');
  const arv = `farol-no-mar/
  SKILL.md        <span class="k">← regras pro Claude</span>
  mar.js          <span class="k">← motor: sol e lua</span>
  projeto/
    index.html    <span class="k">← slides</span>
    video.js
    roteiro.json
    tts.py        <span class="k">← voz</span>
    render.js     <span class="k">← frames</span>
    audio.py      <span class="k">← trilha</span>`;
  const B = janela(s, 850, 156, 366, 150, 'seu projeto');
  const cam = `.claude/
  skills/
    <span class="n">farol-no-mar/</span>`;
  const C = janela(s, 850, 326, 366, 100, 'claude code');
  const pr = `<span class="n">&gt;</span> um mar ao amanhecer`;
  const req = ['Node', 'Playwright', 'Python', 'ffmpeg'].map((n, i) => chip(s, 850 + [0, 70, 180, 263][i], 450, n));
  return t => {
    cab(t, L('e1') - .2);
    const a = ap(t, L('e1') + .3, .5); p.style.opacity = a; p.style.transform = `scale(${.85 + .15 * a})`;
    fade(A.j, ap(t, L('e2'))); digita(A.pre, arv, (t - L('e2') - .2) / (D('e2') * .9));
    fade(B.j, ap(t, L('e3'))); digita(B.pre, cam, (t - L('e3') - .3) / 1.4);
    fade(C.j, ap(t, L('e3') + D('e3') * .6)); digita(C.pre, pr, (t - L('e3') - D('e3') * .65) / 1.4);
    req.forEach((c, i) => fade(c, ap(t, L('e4') + i * .3)));
  };
});

shot('e5', 'fim', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(10px) brightness(.5)'; cv.style.transform = 'scale(1.08)';
  const q = el(`<div class="pergunta">E a chuva de meteoros na cidade?</div>`, s);
  const o = el(`<div class="opcao" style="left:380px;top:290px"><div class="l">?</div><div class="t">Fica pro próximo,<br>se vocês quiserem</div></div>`, s);
  const cm = el(`<div style="position:absolute;left:0;right:0;top:450px;text-align:center;font:400 14px Mono;letter-spacing:.14em;color:#c9cdd6">ME CONTA NOS COMENTÁRIOS</div>`, s);
  let feito = false;
  return t => {
    if (!feito) { Mar.draw(cv, { t: 5, modo: 'lua', pan: 0.5 }); feito = true; }
    fade(q, ap(t, L('e5') - .1)); fade(o, ap(t, L('e5') + D('e5') * .3)); fade(cm, ap(t, L('e5') + D('e5') * .62));
  };
});

shot('fim', FIM, (s) => {
  const lg = el(`<div class="logo"><svg width="74" height="74" viewBox="0 0 74 74"><rect x="2" y="2" width="70" height="70" rx="18" fill="#1d2440" stroke="rgba(255,255,255,.15)"/>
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

(function () { const c = document.getElementById('fundo').getContext('2d'), r = rng(77); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,225,235,${.06 + r() * .2})`; const s = r() < .9 ? 1.5 : 2.5; c.fillRect(r() * 1920, r() * 1080, s, s); } })();

// as imagens das versões antigas precisam estar carregadas antes do primeiro print
window.PRONTO = Promise.all([...new Set(FOTOS)].map(src => new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => ok(); i.src = src; })));

const prog = document.getElementById('progresso'), selo = document.getElementById('selo');
const PARTES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], NOMES = ['Regra da capa', 'Céu', 'Mar', 'Penhasco e farol', 'Luz', 'Noite'];
prog.innerHTML = NOMES.map((n, i) => `<span>${i + 1} · ${n}</span>`).join('');
const pills = [...prog.children];
const FX = 0.35;
function render(t) {
  for (const sh of SHOTS) {
    const a = Math.min(clamp((t - sh.t0) / FX + (sh.t0 === 0 ? 1 : 0)), clamp((sh.t1 - t) / 0.2));
    if (a <= 0) { sh.el.style.display = 'none'; continue; }
    sh.el.style.display = 'block'; sh.el.style.opacity = a; sh.up(t);
  }
  // pílulas visíveis nos slides das partes (não nos cartões de parte nem nas telas cheias)
  const cheias = [['l7', 'p6'], ['n1', 'n2'], ['n5', 'n8']];
  const dentro = t >= L('a1') - .15 && t < L('f1') - .15 && !PARTES.some(p => t >= L(p) - .15 && t < L(p) + D(p) + 1.2) && !cheias.some(([a, b]) => t >= L(a) - .15 && t < L(b) - .15);
  prog.style.opacity = dentro ? 1 : 0;
  let atual = -1; PARTES.forEach((p, i) => { if (t >= L(p) - .15) atual = i; });
  pills.forEach((p, i) => { p.className = i === atual ? 'on' : i < atual ? 'ok' : ''; p.textContent = (i < atual ? '✓ ' : '') + `${i + 1} · ${NOMES[i]}`; });
  selo.style.opacity = Math.min(clamp((t - L('p1')) / .5), clamp((L('e1') - .2 - t) / .4));
}
window.render = render;
window.DURACAO = FIM;
