// video.js — linha do tempo do vídeo "Chuva de meteoros na cidade com Claude Code".
// render(t) desenha o frame do segundo t. Cada shot começa e termina amarrado a uma fala do roteiro.
// As imagens em erros/ são renders reais da produção: versões antigas do motor (../historico/) e quadros salvos no meio do caminho.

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
// imagem de qualquer tamanho num cartão (recortes salvos durante a produção)
function img(pai, x, y, w, h, src, leg) {
  FOTOS.push(src);
  const card = el(`<div class="img" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background-image:url(${src})"></div>`, pai);
  return { card, leg: leg ? legenda(pai, x, y + h + 12, w, leg) : null, x, y, w, h };
}
function nota(pai, x, y, txt, sub, rot = 2.5) { const n = el(`<div class="nota" style="left:${x}px;top:${y}px">${txt}${sub ? `<small>${sub}</small>` : ''}</div>`, pai); n.dataset.base = `rotate(${rot}deg)`; return n; }
const C = Cidade, desenha = (cv, o) => C.draw(cv, o);
const K = 2 / 3;                                         // mundo (1920) -> palco (1280)
function parteCard(id, num, nome) {
  shot(id, null, (s) => {
    const p = el(`<div class="parte"><div class="grande">${num}</div><div><div class="pk">PARTE ${num}</div><div class="pt">${nome}</div></div></div>`, s);
    return t => { const a = ap(t, L(id) - .3, .7); p.style.opacity = a; p.style.transform = `translateX(${(1 - a) * -18}px)`; };
  });
}
const SHOTS = [];
function shot(de, ate, build) { SHOTS.push({ de, ate, build }); }
// recortes do mundo [x, y, largura] (altura = largura · 9/16)
const PESSOA = [400, 612, 500], ROSTO = [478, 632, 190], BRACO = [500, 630, 220], PONTEc = [-100, 450, 1120], BALSAc = [850, 680, 320], RODAc = [1060, 570, 520];
const CIDADEc = [620, 340, 900], PERTOc = [1380, 540, 440], NEONc = [1300, 640, 640], IPEc = [-20, -10, 980], IPEz = [330, 120, 420], AGUAc = [700, 590, 700];
const tBalsa = 6.6;                                      // instante em que a balsa está no meio da baía (x ≈ 1000)

// ================================================================ GANCHO
shot(0, 'h4', (s) => {
  const cv = tela(s);
  const sombra = el(`<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,6,22,.8) 0%,rgba(10,6,22,.45) 34%,rgba(10,6,22,0) 58%)"></div>`, s);
  const r = ['Desenho', 'Vídeo de IA', 'Banco de imagens'].map((n, i) => el(`<div class="riscado" style="left:64px;top:${200 + i * 60}px">${n}<b></b></div>`, s));
  const itens = ['6.550 estrelas', '111 meteoros', '3.677 janelas acesas', '123.710 florzinhas no ipê'];
  const cs = itens.map((n, i) => chip(s, 64, 200 + i * 50, n, i === 1));
  return t => {
    const u = t / L('h4');
    desenha(cv, { t: t + 0.3, pan: -0.6 + 1.2 * inOut(u), zoom: 1.02 + 0.05 * u });
    const a2 = ap(t, L('h2') - .1, .4) * (1 - ap(t, E('h2') + .2, .3));
    r.forEach((n, i) => { fade(n, a2 * ap(t, L('h2') + i * .9, .35)); n.querySelector('b').style.width = `${ap(t, L('h2') + .5 + i * .9, .3) * 112}%`; });
    cs.forEach((c, i) => fade(c, ap(t, L('h3') + D('h3') * [.05, .3, .5, .72][i], .4) * (1 - ap(t, E('h3') + .2, .3))));
    sombra.style.opacity = Math.max(a2, ap(t, L('h3'), .4) * (1 - ap(t, E('h3') + .2, .3)));
  };
});

shot('h4', 'h5', (s) => {
  const cab = cabecalho(s, 'Feito com Claude Code', 'E os erros <span class="hl">do caminho</span>');
  const A = foto(s, 64, 170, 560, 'erros/v00.jpg', [0, 0, 1920], 'a 1ª versão, exatamente como saiu');
  const B = cena(s, 656, 170, 560, 'a versão final');
  const st = carimbo(s, 420, 160, 'Erro');
  return t => {
    cab(t, L('h4') - .2); mostra(A, ap(t, L('h4') + .3)); mostra(B, ap(t, L('h4') + .8));
    desenha(B.cv, { t: 0.85 + (t - L('h4')) * 0.4 });
    st(t, L('h4') + D('h4') * .62);
  };
});

shot('h5', 'h6', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(9px) brightness(.5)'; cv.style.transform = 'scale(1.08)';
  const q = el(`<div class="pergunta">No fim do vídeo do farol:</div>`, s);
  const o = el(`<div class="opcao" style="left:380px;top:270px"><div class="l">?</div><div class="t">A chuva de meteoros<br>na cidade fica pro próximo</div></div>`, s);
  const ok = chip(s, 560, 410, 'é este vídeo', true);
  let feito = false;
  return t => {
    if (!feito) { desenha(cv, { t: 5.45 }); feito = true; }
    fade(q, ap(t, L('h5') - .1)); fade(o, ap(t, L('h5') + D('h5') * .2)); fade(ok, ap(t, L('h5') + D('h5') * .7, .4));
  };
});

shot('h6', 'p1', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(8px) brightness(.42)'; cv.style.transform = 'scale(1.08)';
  const p = el(`<div class="pasta" style="left:545px;top:170px"><div class="aba"></div><div class="corpo">chuva-de-meteoros/</div><div class="tag">GRÁTIS</div></div>`, s);
  const tx = el(`<div style="position:absolute;left:0;right:0;top:350px;text-align:center;font:600 34px News">Tudo de graça, na descrição</div>`, s);
  const cs = ['motor da cena', 'scripts', 'skill do Claude Code'].map((n, i) => chip(s, [438, 600, 694][i], 420, n, i === 2));
  let feito = false;
  return t => {
    if (!feito) { desenha(cv, { t: 0.85 }); feito = true; }
    const a = ap(t, L('h6') - .1, .5); p.style.opacity = a; p.style.transform = `scale(${.85 + .15 * a})`;
    fade(tx, ap(t, L('h6') + .3));
    cs.forEach((c, i) => fade(c, ap(t, L('h6') + D('h6') * (.4 + i * .16))));
  };
});

// ================================================================ PARTE 1 — A CENA PRIMEIRO
parteCard('p1', 1, 'A cena primeiro');

shot('a1', 'a2', (s) => {
  const cab = cabecalho(s, 'Parte 1 · A cena primeiro', 'A cena vem antes <span class="hl">e vai pra capa</span>');
  const A = cena(s, 64, 170, 680, 'tamanho cheio');
  const mini = el(`<div class="card" style="left:800px;top:250px;width:213.33px;height:120px"><canvas width="320" height="180"></canvas></div>`, s);
  const mcv = mini.querySelector('canvas');
  const yt = el(`<div style="position:absolute;left:800px;top:382px;width:300px">
     <div style="height:14px;width:280px;border-radius:4px;background:rgba(255,255,255,.75)"></div>
     <div style="height:14px;width:180px;border-radius:4px;background:rgba(255,255,255,.75);margin-top:8px"></div>
     <div style="height:10px;width:130px;border-radius:4px;background:rgba(255,255,255,.3);margin-top:12px"></div></div>`, s);
  const lg = legenda(s, 800, 470, 214, '320 × 180, tamanho de miniatura');
  return t => {
    cab(t, L('a1') - .2); mostra(A, ap(t, L('a1') + .3));
    desenha(A.cv, { t: 5.45 + (t - L('a1')) * .5, zoom: 1.8, zx: 640, zy: 700 });
    const a = ap(t, L('a1') + D('a1') * .5); fade(mini, a); fade(yt, a); fade(lg, a);
    if (a > 0) mcv.getContext('2d').drawImage(A.cv, 0, 0, 320, 180);
  };
});

shot('a2', 'a4', (s) => {
  const cab = cabecalho(s, 'Parte 1 · A cena primeiro', 'A primeira versão');
  const A = foto(s, 64, 170, 700, 'erros/v00.jpg', [0, 0, 1920], 'a 1ª versão do Claude Code');
  const itens = ['céu', 'meteoros', 'cidade', 'baía', 'ponte', 'terraço', 'galho de ipê'];
  const cs = itens.map((n, i) => chip(s, 800 + (i % 2) * 150, 190 + Math.floor(i / 2) * 50, n));
  const B = foto(s, 800, 370, 330, 'erros/v0_pessoa.png', [0, 0, 700], 'de costas');
  B.card.style.backgroundSize = 'cover'; B.card.style.backgroundPosition = 'center'; B.card.style.height = '247px';
  if (B.leg) B.leg.style.top = `${400 + 247 + 12}px`;
  const n1 = nota(s, 820, 330, '“está simples demais”', 'rodada 1', -2), st = carimbo(s, 950, 430, 'não parece gente', -5);
  return t => {
    cab(t, L('a2') - .2); mostra(A, ap(t, L('a2') + .2));
    cs.forEach((c, i) => fade(c, ap(t, L('a2') + D('a2') * (.25 + i * .09), .3) * (1 - ap(t, L('a3') - .2, .3))));
    fade(n1, ap(t, L('a3') + D('a3') * .2, .35)); mostra(B, ap(t, L('a3') + D('a3') * .5)); st(t, L('a3') + D('a3') * .75);
  };
});

shot('a4', 'p2', (s) => {
  const cab = cabecalho(s, 'Parte 1 · A cena primeiro', 'Três rodadas <span class="hl">de pedido</span>');
  const ns = [['“um ipê mais cheio”', 'rodada 2'], ['“melhorar a ponte”', 'rodada 2'], ['“e o barco”', 'rodada 2'], ['“mais detalhe em tudo”', 'rodada 2']]
    .map(([a, b], i) => nota(s, 70 + i * 290, 175, a, b, [-2, 2, -1.5, 2.5][i]));
  const A = foto(s, 64, 300, 370, 'erros/v00.jpg', [0, 0, 1920], '1ª versão');
  const B = foto(s, 455, 300, 370, 'erros/v0.jpg', [0, 0, 1920], 'reprovada');
  const Cc = cena(s, 846, 300, 370, 'aprovada');
  const se = [0, 1].map(i => el(`<div style="position:absolute;left:${434 + i * 391}px;top:383px;font:500 22px Sans;color:var(--ambar)">→</div>`, s));
  const n3 = nota(s, 960, 540, '“o dedo e a mão”', 'rodada 3', 2);
  return t => {
    cab(t, L('a4') - .2);
    ns.forEach((n, i) => fade(n, ap(t, L('a4') + D('a4') * (.2 + i * .18), .3)));
    mostra(A, ap(t, L('a5'))); mostra(B, ap(t, L('a5') + .4)); mostra(Cc, ap(t, L('a5') + .8)); se.forEach((a, i) => fade(a, ap(t, L('a5') + .3 + i * .4)));
    fade(n3, ap(t, L('a5') + D('a5') * .5));
    desenha(Cc.cv, { t: 5.45 + (t - L('a5')) * .5 });
  };
});

// ================================================================ PARTE 2 — O CÉU E OS METEOROS
parteCard('p2', 2, 'O céu e os meteoros');

shot('c1', 'c3', (s) => {
  const cv = tela(s);
  const c1 = chip(s, 64, 60, 'pixel por pixel, uma vez só', true), c2 = chip(s, 64, 60, 'Via Láctea + poeira', true);
  const g = el(`<div style="position:absolute;right:64px;top:80px;width:26px;height:420px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:linear-gradient(#04071c,#0a164a,#1a2878,#3e3494,#8042a0,#cd6498,#fa9484)"></div>`, s);
  return t => {
    const via = t >= L('c2') - .1;
    desenha(cv, { t: 5.45, camadas: 1, via, bloom: false });
    fade(c1, ap(t, L('c1')) * (1 - ap(t, L('c2') - .3, .3))); fade(g, ap(t, L('c1') + D('c1') * .4) * (1 - ap(t, L('c2') - .3, .3)));
    fade(c2, ap(t, L('c2') + .2));
  };
});

shot('c3', 'c5', (s) => {
  const cv = tela(s);
  const k1 = el(`<div class="contador" style="left:64px;top:70px">0<small>estrelas</small></div>`, s);
  const cs = chip(s, 64, 150, 'algumas cintilam, cada uma no seu ritmo', true);
  return t => {
    const u = clamp((t - L('c3') - .3) / (D('c3') * .45));
    desenha(cv, { t: t, camadas: 1, zoom: 1.0 + 0.25 * inOut(u), zx: 700, zy: 300, bloom: false });
    k1.innerHTML = `${fmt(6550 * inOut(u))}<small>estrelas</small>`; fade(k1, ap(t, L('c3')));
    fade(cs, ap(t, L('c3') + D('c3') * .62));
  };
});

shot('c5', 'c7', (s) => {
  const cv = tela(s), sv0 = svg(s);
  const gl = [...Array(16)].map(() => sv(sv0, 'line', { stroke: 'rgba(255,214,130,.55)', 'stroke-width': 1.4, 'stroke-dasharray': '5 6' }));
  const seta = el(`<div class="rot ambar" style="left:1080px;top:30px">radiante ↗ (fora da tela)</div>`, s);
  const tx = chip(s, 64, 60, 'todos parecem sair do mesmo ponto', true);
  return t => {
    const ts = 5.45 + (t - L('c5')) * 0.6;
    desenha(cv, { t: ts, camadas: 2, bloom: false });
    const a = ap(t, L('c6') - .2, .6), hs = C.cabecas(ts);
    gl.forEach((ln, i) => { const h = hs[i]; if (!h) { ln.setAttribute('opacity', 0); return; }
      const R = C.RAD, f = clamp(a); ln.setAttribute('x1', h[0] * K); ln.setAttribute('y1', h[1] * K);
      ln.setAttribute('x2', (h[0] + (R.x - h[0]) * f) * K); ln.setAttribute('y2', (h[1] + (R.y - h[1]) * f) * K); ln.setAttribute('opacity', f > 0 ? 1 : 0); });
    fade(tx, ap(t, L('c5') + D('c5') * .3)); fade(seta, ap(t, L('c6') + D('c6') * .25));
  };
});

shot('c7', 'c8', (s) => {
  const cab = cabecalho(s, 'Parte 2 · O céu e os meteoros', 'Um risco, <span class="hl">três partes</span>');
  const card = el(`<div class="card" style="left:64px;top:170px;width:1152px;height:400px"><canvas width="1728" height="600"></canvas></div>`, s);
  const cv = card.querySelector('canvas');
  const rs = [['brilho largo e fraco', 250, 470], ['linha fina, cabeça branca', 560, 400], ['bola de luz na ponta', 900, 300]].map(([n, x, y]) => rot(s, x, y, n, true));
  return t => {
    cab(t, L('c7') - .2); fade(card, ap(t, L('c7')));
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#070a22'; c.fillRect(0, 0, 1728, 600);
    const dx = Math.cos(-0.42 + Math.PI), dy = Math.sin(-0.42 + Math.PI);
    c.save(); c.scale(3, 3); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    const passo = [.15, .4, .65].map(f => ap(t, L('c7') + D('c7') * f, .4));
    // as três camadas do mesmo risco, acesas uma de cada vez (o resultado final é a soma)
    if (passo[2] > 0.99) C.risco(c, 470, 70, -dx, -dy, 380, 3, [160, 255, 220], 1);
    else {
      const hx = 470, hy = 70, tx = hx + dx * 380, ty = hy + dy * 380;
      let g = c.createLinearGradient(hx, hy, tx, ty); g.addColorStop(0, `rgba(160,255,220,${.32 * passo[0]})`); g.addColorStop(1, 'rgba(160,255,220,0)');
      c.strokeStyle = g; c.lineWidth = 13.5; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
      g = c.createLinearGradient(hx, hy, tx, ty); g.addColorStop(0, `rgba(255,255,255,${passo[1]})`); g.addColorStop(.12, `rgba(160,255,220,${.9 * passo[1]})`); g.addColorStop(1, 'rgba(160,255,220,0)');
      c.strokeStyle = g; c.lineWidth = 3; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
    }
    c.restore();
    rs.forEach((r, i) => fade(r, ap(t, L('c7') + D('c7') * [.15, .4, .65][i], .3)));
  };
});

shot('c8', 'c10', (s) => {
  const cv = tela(s);
  const k = el(`<div class="contador" style="left:64px;top:60px">110<small>meteoros</small></div>`, s);
  const ag = el(`<div class="contador" style="left:64px;top:140px;font-size:44px">0<small>no céu agora</small></div>`, s);
  const bola = chip(s, 64, 60, 'bola de fogo: a cada 18 s', true);
  return t => {
    const naBola = t >= L('c9') - .15;
    const ts = naBola ? 18 * 3 - 0.3 + (t - L('c9')) : 5.45 + (t - L('c8'));
    desenha(cv, { t: ts });
    fade(k, ap(t, L('c8')) * (1 - ap(t, L('c9') - .3, .3))); fade(ag, ap(t, L('c8') + D('c8') * .55) * (1 - ap(t, L('c9') - .3, .3)));
    ag.innerHTML = `${C.quantos(ts)}<small>no céu agora · média ≈ 7</small>`;
    fade(bola, ap(t, L('c9') + .2));
  };
});

shot('c10', 'c11', (s) => {
  const cv = tela(s), sv0 = svg(s);
  const P0 = [1390, 300], M = C.MOON, dx = M.x - P0[0], dy = M.y - P0[1], l = Math.hypot(dx, dy);
  const pts = [1, 2, 3, 4, 5].map(k => sv(sv0, 'circle', { cx: (P0[0] + dx / l * k * 15 * 3) * K, cy: (P0[1] + dy / l * k * 15 * 3) * K, r: 5, fill: '#e9a23b', opacity: 0 }));
  const p0 = sv(sv0, 'circle', { cx: P0[0] * K, cy: P0[1] * K, r: 7, fill: '#fff', opacity: 0 });
  const lg = rot(s, (P0[0] - 40) * K, (P0[1] + 30) * K, 'pixel da nuvem → 5 passos até a lua', true);
  return t => {
    desenha(cv, { t: 5.45, camadas: 3, zoom: 1.25, zx: 1500, zy: 260 });
    const a = ap(t, L('c10') + D('c10') * .35); p0.setAttribute('opacity', a); fade(lg, a);
    pts.forEach((p, i) => p.setAttribute('opacity', ap(t, L('c10') + D('c10') * (.45 + i * .08), .2)));
  };
});

shot('c11', 'p3', (s) => {
  const cab = cabecalho(s, 'Parte 2 · O céu e os meteoros', 'Um zero <span class="hl">no lugar de menos um</span>');
  const J = janela(s, 64, 160, 520, 130, 'cidade.js · densN()');
  const A = foto(s, 620, 170, 596, 'erros/v00.jpg', [180, 40, 1500], 'a 1ª versão: nuvem vazando em manchas');
  const B = cena(s, 64, 316, 480, 'corrigido');
  const st = carimbo(s, 1020, 150, 'Erro');
  const antes = `<span class="k">// a nuvem mais forte por perto</span>
let d = <span class="n">0</span>;`, depois = `<span class="k">// a nuvem mais forte por perto</span>
let d = <span class="s">-1</span>;`;
  return t => {
    cab(t, L('c11') - .2); fade(J.j, ap(t, L('c11') + .2));
    J.pre.innerHTML = t < L('c12') + D('c12') * .55 ? antes : depois;
    mostra(A, ap(t, L('c12'))); st(t, L('c12') + .5);
    mostra(B, ap(t, L('c12') + D('c12') * .55)); desenha(B.cv, { t: 5.45, camadas: 3, zoom: 1.15, zx: 900, zy: 200 });
  };
});

// ================================================================ PARTE 3 — A CIDADE
parteCard('p3', 3, 'A cidade');

shot('d1', 'd5', (s) => {
  const cv = tela(s), sv0 = svg(s);
  const fil = ['fileira 1 · mais longe', 'fileira 2', 'fileira 3 · mais perto'].map((n, i) => rot(s, 64, 380 + i * 36, n, i === 0));
  const curva = sv(sv0, 'path', { fill: 'none', stroke: '#e9a23b', 'stroke-width': 3, 'stroke-dasharray': '8 6', opacity: 0 });
  let d = ''; for (let x = -100; x <= 2020; x += 10) d += (d ? 'L' : 'M') + (x * K).toFixed(1) + ',' + ((C.AGUA - 6 - C.prof(x)) * K).toFixed(1);
  curva.setAttribute('d', d);
  const lc = rot(s, 760, 160, 'altura: mais alta no centro', true);
  const c3 = chip(s, 64, 60, 'janelas que acendem e apagam · luzes vermelhas piscando · torre de TV', true);
  return t => {
    const zoom = t >= L('d3') - .1;
    desenha(cv, zoom ? { t, ...Z(560, 340, 760) } : { t, camadas: 4 });
    fil.forEach((f, i) => fade(f, ap(t, L('d1') + D('d1') * (.2 + i * .15)) * (1 - ap(t, L('d2') - .2, .3))));
    const a = ap(t, L('d2') + D('d2') * .3) * (1 - ap(t, L('d3') - .3, .3)); curva.setAttribute('opacity', a); fade(lc, a);
    fade(c3, ap(t, L('d3') + .2));
  };
});

shot('d5', 'd7', (s) => {
  const cv = tela(s);
  const cs = ['cortina', 'planta na janela', 'TV piscando azul', 'roupa no varal'].map((n, i) => chip(s, 64, 200 + i * 50, n, i === 2));
  const n2 = chip(s, 64, 60, 'neon que falha de vez em quando', true);
  return t => {
    const neon = t >= L('d6') - .1;
    desenha(cv, neon ? { t, ...Z(...NEONc) } : { t, ...Z(...PERTOc) });
    cs.forEach((c, i) => fade(c, ap(t, L('d5') + D('d5') * (.15 + i * .2), .3) * (1 - ap(t, L('d6') - .2, .3))));
    fade(n2, ap(t, L('d6') + .2));
  };
});

shot('d7', 'p4', (s) => {
  const cab = cabecalho(s, 'Parte 3 · A cidade', 'O letreiro <span class="hl">fora da tela</span>');
  const A = foto(s, 64, 170, 560, 'erros/v00.jpg', [1300, 560, 620], '1ª versão: só sobrou “CA”');
  const B = cena(s, 656, 170, 560, 'corrigido');
  const st = carimbo(s, 430, 170, 'Erro');
  return t => {
    cab(t, L('d7') - .2); mostra(A, ap(t, L('d7') + .2)); mostra(B, ap(t, L('d7') + D('d7') * .6)); st(t, L('d7') + D('d7') * .45);
    desenha(B.cv, { t, ...Z(1300, 560, 620) });
  };
});

// ================================================================ PARTE 4 — A BAÍA
parteCard('p4', 4, 'A baía');

shot('m1', 'm3', (s) => {
  const cv = tela(s), sv0 = svg(s);
  const lg = chip(s, 64, 60, 'a própria cidade, de cabeça pra baixo', true), lg2 = chip(s, 64, 60, 'mais de cem faixas finas, cada uma anda pro lado', true);
  const linhas = [...Array(36)].map((_, i) => sv(sv0, 'line', { x1: 0, x2: 1280, y1: (C.AGUA + 3 + i * 6) * K, y2: (C.AGUA + 3 + i * 6) * K, stroke: 'rgba(233,162,59,.4)', 'stroke-width': .8, opacity: 0 }));
  return t => {
    desenha(cv, { t, ...Z(...AGUAc) });
    fade(lg, ap(t, L('m1') + .3) * (1 - ap(t, L('m2') - .2, .3))); fade(lg2, ap(t, L('m2') + .3));
    const a = ap(t, L('m2') + D('m2') * .3) * (1 - ap(t, E('m2') + .3, .3));
    const z = 1920 / AGUAc[2], x0 = AGUAc[0], y0 = AGUAc[1];
    linhas.forEach((ln, i) => { const y = (C.AGUA + 3 + i * 6 - y0) * z * K; ln.setAttribute('y1', y); ln.setAttribute('y2', y); ln.setAttribute('opacity', y < 720 ? a : 0);
      ln.setAttribute('x1', Math.sin(i * 1.7 + t * 3) * 14); ln.setAttribute('x2', 1280 + Math.sin(i * 1.7 + t * 3) * 14); });
  };
});

shot('m3', 'm4', (s) => {
  const cab = cabecalho(s, 'Parte 4 · A baía', 'Zigue-zague <span class="hl">em vez de água</span>');
  const A = foto(s, 64, 170, 560, 'erros/v00.jpg', AGUAc, '1ª versão: uma onda certinha');
  const B = cena(s, 656, 170, 560, 'movimento irregular');
  const st = carimbo(s, 430, 170, 'Erro');
  return t => {
    cab(t, L('m3') - .2); mostra(A, ap(t, L('m3') + .2)); st(t, L('m3') + D('m3') * .4); mostra(B, ap(t, L('m3') + D('m3') * .65));
    desenha(B.cv, { t, ...Z(...AGUAc) });
  };
});

shot('m4', 'm6', (s) => {
  const cv = tela(s), sv0 = svg(s);
  const z = 1920 / PONTEc[2], toS = (x, y) => [(x - PONTEc[0]) * z * K, (y - PONTEc[1]) * z * K];
  const marcas = [0.12, 0.33, 0.55, 0.77, 0.97].map(u => { const d = C.deck(u), [x, y] = toS(d.x, d.y); return [sv(sv0, 'circle', { cx: x, cy: y, r: 16 * d.s, fill: 'none', stroke: '#e9a23b', 'stroke-width': 3, opacity: 0 }), u]; });
  const [p1x, p1y] = toS(C.deck(0.12).x, C.deck(0.12).y), [p2x, p2y] = toS(C.deck(0.97).x, C.deck(0.97).y);
  const r1 = rot(s, p1x - 20, p1y + 34, 'perto: tamanho 1', true), r2 = rot(s, p2x - 200, p2y - 70, 'longe: tamanho 0,42', true);
  const cs = ['pilares na água', 'torres iluminadas de baixo', 'viga treliçada', 'postes de luz', 'dois cabos'].map((n, i) => chip(s, 64, 60 + i * 44, n, i === 1));
  return t => {
    desenha(cv, { t, ...Z(...PONTEc) });
    const a = ap(t, L('m4') + D('m4') * .4) * (1 - ap(t, L('m5') - .2, .3));
    marcas.forEach(([m, u], i) => m.setAttribute('opacity', a * ap(t, L('m4') + D('m4') * (.4 + i * .08), .2))); fade(r1, a); fade(r2, a);
    cs.forEach((c, i) => fade(c, ap(t, L('m5') + D('m5') * (.2 + i * .14), .3)));
  };
});

shot('m6', 'm7', (s) => {
  const cab = cabecalho(s, 'Parte 4 · A baía', 'Duas luzes <span class="hl">iguais</span>');
  const A = img(s, 64, 170, 560, 180, 'erros/ponte_luzes.png', 'antes: cabo branco, igual ao varal');
  const B = cena(s, 656, 170, 560, 'depois: a ponte em ciano');
  const st = carimbo(s, 420, 150, 'Erro');
  return t => {
    cab(t, L('m6') - .2); mostra(A, ap(t, L('m6') + .2)); st(t, L('m6') + D('m6') * .35); mostra(B, ap(t, L('m6') + D('m6') * .7));
    desenha(B.cv, { t, ...Z(0, 520, 1060) });
  };
});

shot('m7', 'm8', (s) => {
  const cv = tela(s);
  const cs = ['casco com faixa vermelha', 'dois andares de janelas', 'casa do leme', 'chaminé', 'mastro e luzes', 'boias', 'farol na proa'].map((n, i) => chip(s, 64, 60 + i * 44, n, i === 6));
  return t => {
    desenha(cv, { t: tBalsa + (t - L('m7')) * .5, ...Z(...BALSAc) });
    cs.forEach((c, i) => fade(c, ap(t, L('m7') + D('m7') * (.1 + i * .11), .3)));
  };
});

shot('m8', 'm10', (s) => {
  const cab = cabecalho(s, 'Parte 4 · A baía', 'Um segundo barco, <span class="hl">de cabeça pra baixo</span>');
  const A = img(s, 64, 170, 560, 352, 'erros/balsa_reflexo.png', 'antes: reflexo nítido');
  const B = cena(s, 656, 170, 560, 'depois: reflexo desfocado');
  const st = carimbo(s, 420, 150, 'Erro'), q = carimbo(s, 1060, 150, '?', 6);
  return t => {
    cab(t, L('m8') - .2); mostra(A, ap(t, L('m8') + .2)); st(t, L('m8') + D('m8') * .4); mostra(B, ap(t, L('m9')));
    desenha(B.cv, { t: tBalsa + (t - L('m8')) * .5, ...Z(...BALSAc) });
    q(t, L('m9') + D('m9') * .6);
  };
});

shot('m10', 'p5', (s) => {
  const cv = tela(s);
  const c1 = chip(s, 64, 60, 'roda-gigante: luzes que trocam de cor', true), c2 = chip(s, 64, 104, 'veleiro com lampião');
  return t => {
    desenha(cv, { t, ...Z(...RODAc) });
    fade(c1, ap(t, L('m10') + .2)); fade(c2, ap(t, L('m10') + D('m10') * .5));
  };
});

// ================================================================ PARTE 5 — A PERSONAGEM
parteCard('p5', 5, 'A personagem');

shot('q1', 'q2', (s) => {
  const cab = cabecalho(s, 'Parte 5 · A personagem', 'Os braços <span class="hl">saíram pretos</span>');
  const A = foto(s, 64, 170, 700, 'erros/v00.jpg', [360, 600, 460], 'a 1ª versão');
  const st = carimbo(s, 560, 170, 'Erro');
  return t => { cab(t, L('q1') - .2); mostra(A, ap(t, L('q1') + .2)); st(t, L('q1') + D('q1') * .6); };
});

shot('q2', 'q4', (s) => {
  const cab = cabecalho(s, 'Parte 5 · A personagem', 'O truque <span class="hl">da borda de luz</span>');
  const cards = [0, 1, 2].map(i => el(`<div class="card" style="left:${64 + i * 392}px;top:180px;width:368px;height:300px"><canvas width="552" height="450"></canvas></div>`, s));
  const lg = ['1 · a forma na cor da luz', '2 · por cima, deslocada uns 3 px, na cor escura', '3 · sobra a borda iluminada'].map((n, i) => legenda(s, 64 + i * 392, 492, 368, n));
  const J = janela(s, 64, 540, 760, 120, 'cidade.js · silhueta()');
  const forma = (k, linha) => { k.beginPath(); k.ellipse(276, 170, 62, 70, 0, 0, Math.PI * 2); k.fill(); k.beginPath(); k.moveTo(150, 430); k.bezierCurveTo(150, 300, 200, 250, 276, 250); k.bezierCurveTo(352, 250, 402, 300, 402, 430); k.fill();
    k.lineWidth = 26; k.lineCap = 'round'; k.beginPath(); k.moveTo(370, 300); k.lineTo(470, 160); if (linha) k.stroke(); };
  const pinta = (cv, passo, conserto) => { const k = cv.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.fillStyle = '#121a3a'; k.fillRect(0, 0, 552, 450);
    const L2 = document.createElement('canvas'); L2.width = 552; L2.height = 450; const q = L2.getContext('2d');
    q.fillStyle = '#c4d2ff'; if (conserto) q.strokeStyle = '#c4d2ff'; forma(q, true);
    if (passo >= 2) { q.globalCompositeOperation = passo === 2 ? 'source-over' : 'source-atop'; q.save(); q.translate(-8, 8); q.fillStyle = '#1c1c48'; if (conserto) q.strokeStyle = '#1c1c48'; forma(q, true); q.restore(); }
    k.drawImage(L2, 0, 0); };
  const antes = `k.fillStyle = cor(borda); forma(k);`, depois = `k.fillStyle = <span class="s">k.strokeStyle</span> = cor(borda); forma(k);`;
  return t => {
    cab(t, L('q2') - .2);
    const conserto = t >= L('q3') + D('q3') * .75;
    cards.forEach((c, i) => { const a = ap(t, L('q2') + D('q2') * [.2, .45, .75][i], .35); fade(c, a); fade(lg[i], a); if (a > 0) pinta(c.querySelector('canvas'), i + 1, conserto); });
    fade(J.j, ap(t, L('q3'))); J.pre.innerHTML = conserto ? depois : antes;
  };
});

shot('q4', 'q5', (s) => {
  const cab = cabecalho(s, 'Parte 5 · A personagem', 'De costas, <span class="hl">não parecia gente</span>');
  const A = foto(s, 64, 170, 700, 'erros/v0_pessoa.png', [0, 0, 700], 'a versão reprovada');
  A.card.style.backgroundSize = 'cover'; A.card.style.backgroundPosition = 'center';
  const st = carimbo(s, 560, 170, 'Erro');
  return t => { cab(t, L('q4') - .2); mostra(A, ap(t, L('q4') + .2)); st(t, L('q4') + D('q4') * .55); };
});

shot('q5', 'q8', (s) => {
  const cv = tela(s), sv0 = svg(s);
  const cs = ['testa', 'nariz', 'boca', 'queixo'].map((n, i) => chip(s, 64, 200 + i * 50, n, i === 1));
  const jts = [[-9, -82, 'ombro'], [24, -92, 'cotovelo'], [53, -126, 'pulso']].map(([x, y, n]) => [C.HEROI.x + x * 1.7, C.PAR + y * 1.7, n]);
  const z = 1920 / BRACO[2], toS = (x, y) => [(x - BRACO[0]) * z * K, (y - BRACO[1]) * z * K];
  const marcas = jts.map(([x, y, n]) => { const [sx, sy] = toS(x, y); return [sv(sv0, 'circle', { cx: sx, cy: sy, r: 10, fill: '#e9a23b', stroke: '#1c1407', 'stroke-width': 2, opacity: 0 }), rot(s, sx + 16, sy + 8, n, true)]; });
  const l1 = rot(s, 860, 200, 'borda fria: a lua'), l2 = rot(s, 120, 560, 'calor: a lanterna', true);
  return t => {
    const fase = t < L('q6') - .1 ? 0 : t < L('q7') - .1 ? 1 : 2;
    desenha(cv, { t, ...Z(...(fase === 0 ? ROSTO : fase === 1 ? BRACO : PESSOA)) });
    cs.forEach((c, i) => fade(c, (fase === 0 ? 1 : 0) * ap(t, L('q5') + D('q5') * (.5 + i * .1), .3)));
    marcas.forEach(([m, r], i) => { const a = (fase === 1 ? 1 : 0) * ap(t, L('q6') + D('q6') * (.4 + i * .15), .3); m.setAttribute('opacity', a); fade(r, a); });
    fade(l1, (fase === 2 ? 1 : 0) * ap(t, L('q7') + D('q7') * .35)); fade(l2, (fase === 2 ? 1 : 0) * ap(t, L('q7') + D('q7') * .6));
  };
});

shot('q8', 'q9', (s) => {
  const cab = cabecalho(s, 'Parte 5 · A personagem', 'O dedo <span class="hl">e a mão</span>');
  const A = img(s, 64, 160, 520, 440, 'erros/perfil_1.png', '1ª versão de perfil');
  const B = cena(s, 656, 170, 560, 'corrigida');
  const n1 = nota(s, 700, 520, '“o dedo está muito desproporcional”', 'rodada 3', -2);
  const st = carimbo(s, 420, 150, 'Erro');
  return t => {
    cab(t, L('q8') - .2); mostra(A, ap(t, L('q8') + .2)); st(t, L('q8') + D('q8') * .3); fade(n1, ap(t, L('q8') + D('q8') * .45));
    mostra(B, ap(t, L('q8') + D('q8') * .75)); desenha(B.cv, { t, ...Z(440, 560, 380) });
  };
});

shot('q9', 'p6', (s) => {
  const cv = tela(s);
  const cs = ['brinco', 'cílios', 'rabo de cavalo', 'tênis de sola branca', 'o gato'].map((n, i) => chip(s, 64, 60 + i * 44, n, i === 4));
  return t => {
    const u = clamp((t - L('q9')) / D('q9'));
    desenha(cv, { t, ...Z(mix(470, 430, u), mix(610, 590, u), mix(300, 480, inOut(u))) });
    cs.forEach((c, i) => fade(c, ap(t, L('q9') + D('q9') * (.2 + i * .13), .3)));
  };
});
const mix = (a, b, u) => a + (b - a) * u;

// ================================================================ PARTE 6 — O IPÊ
parteCard('p6', 6, 'O ipê');

shot('g1', 'g2', (s) => {
  const cab = cabecalho(s, 'Parte 6 · O ipê', 'Começou <span class="hl">ralo</span>');
  const A = foto(s, 64, 170, 700, 'erros/v0.jpg', [0, 0, 960], 'a versão reprovada');
  return t => { cab(t, L('g1') - .2); mostra(A, ap(t, L('g1') + .2)); };
});

shot('g2', 'g3', (s) => {
  const cab = cabecalho(s, 'Parte 6 · O ipê', 'Cada galho <span class="hl">se divide de novo</span>');
  const sv0 = svg(s), r = rng(5), ramos = [];
  (function ramo(x, y, a, len, w, d) { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; ramos.push([x, y, x2, y2, w, 4 - d]);
    if (d > 0) { const n = 2 + (r() < 0.5 ? 1 : 0); for (let k = 0; k < n; k++) ramo(x2, y2, a + (k - (n - 1) / 2) * 0.55 + (r() - .5) * .2, len * 0.68, w * 0.6, d - 1); } })(640, 680, -Math.PI / 2, 170, 16, 4);
  const ls = ramos.map(([x, y, x2, y2, w, nivel]) => [sv(sv0, 'line', { x1: x, y1: y, x2: x, y2: y, stroke: nivel === 4 ? '#f07ab8' : '#c9b8e8', 'stroke-width': w, 'stroke-linecap': 'round' }), x, y, x2, y2, nivel]);
  const nv = [0, 1, 2, 3, 4].map(i => rot(s, 1040, 600 - i * 90, i === 0 ? 'tronco' : `divisão ${i}`, i === 4));
  return t => {
    cab(t, L('g2') - .2);
    ls.forEach(([n, x, y, x2, y2, nivel]) => { const u = ap(t, L('g2') + D('g2') * (.08 + nivel * .17), .35); n.setAttribute('x2', x + (x2 - x) * u); n.setAttribute('y2', y + (y2 - y) * u); n.setAttribute('opacity', u > 0 ? 1 : 0); });
    nv.forEach((n, i) => fade(n, ap(t, L('g2') + D('g2') * (.08 + i * .17), .3)));
  };
});

shot('g3', 'g5', (s) => {
  const cv = tela(s);
  const k = el(`<div class="contador" style="left:840px;top:600px">0<small>cachos</small></div>`, s);
  const c2 = chip(s, 840, 560, 'lado da lua: quase branco · fundo: mais escuro', true);
  return t => {
    const z = t >= L('g4') - .1;
    desenha(cv, { t, ...Z(...(z ? IPEz : IPEc)) });
    k.innerHTML = `${fmt(321 * inOut(clamp((t - L('g3') - .3) / (D('g3') * .6))))}<small>cachos</small>`; fade(k, ap(t, L('g3')) * (1 - ap(t, L('g4') - .2, .3)));
    fade(c2, ap(t, L('g4') + D('g4') * .3));
  };
});

shot('g5', 'g7', (s) => {
  const cab = cabecalho(s, 'Parte 6 · O ipê', 'A flor <span class="hl">em trombeta</span>');
  const card = el(`<div class="card" style="left:64px;top:170px;width:560px;height:420px"><canvas width="840" height="630"></canvas></div>`, s);
  const B = cena(s, 656, 170, 560, 'na borda de cada cacho');
  const rs = [['tubo', 200, 470], ['5 pétalas', 420, 250], ['garganta amarela', 330, 540]].map(([n, x, y]) => rot(s, x, y, n, true));
  return t => {
    cab(t, L('g5') - .2); fade(card, ap(t, L('g5'))); mostra(B, ap(t, L('g5') + D('g5') * .5));
    const c = card.querySelector('canvas').getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#100c26'; c.fillRect(0, 0, 840, 630);
    c.translate(460, 300); c.rotate(-0.25); const sz = 150, col = [236, 120, 186];
    c.fillStyle = 'rgb(150,62,118)'; c.beginPath(); c.ellipse(-sz * 0.85, 0, sz * 0.95, sz * 0.27, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = `rgb(${col})`;
    for (let p = 0; p < 5; p++) { const pa = (p - 2) * 0.58; c.beginPath(); c.ellipse(sz * 0.2 + Math.cos(pa) * sz * 0.36, Math.sin(pa) * sz * 0.62, sz * 0.44, sz * 0.3, pa, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(120,40,90,.5)'; c.lineWidth = 3; c.stroke(); }
    c.fillStyle = 'rgba(255,226,140,.95)'; c.beginPath(); c.ellipse(sz * 0.12, 0, sz * 0.22, sz * 0.13, 0, 0, Math.PI * 2); c.fill();
    rs.forEach((r, i) => fade(r, ap(t, L('g5') + D('g5') * (.2 + i * .15), .3)));
    desenha(B.cv, { t, ...Z(560, 240, 240) });
  };
});

shot('g7', 'g8', (s) => {
  const cab = cabecalho(s, 'Parte 6 · O ipê', 'A copa <span class="hl">embolada no canto</span>');
  const A = foto(s, 64, 170, 700, 'erros/copa_embolada.jpg', [0, 0, 1100], 'a 1ª tentativa de copa cheia');
  const st = carimbo(s, 560, 170, 'Erro');
  return t => { cab(t, L('g7') - .2); mostra(A, ap(t, L('g7') + .2)); st(t, L('g7') + D('g7') * .45); };
});

shot('g8', 'f1', (s) => {
  const cv = tela(s);
  const k = el(`<div class="contador" style="left:720px;top:40px">0<small>florzinhas</small></div>`, s);
  return t => {
    const u = clamp((t - L('g8')) / (D('g8') + .5));
    desenha(cv, { t, zoom: 1.35 - 0.3 * inOut(u), zx: 200, zy: 80 });
    k.innerHTML = `${fmt(123710 * inOut(clamp((t - L('g8') - D('g8') * .3) / (D('g8') * .5))))}<small>florzinhas</small>`; fade(k, ap(t, L('g8') + D('g8') * .3));
  };
});

// ================================================================ A LUZ E O ÚLTIMO ERRO
shot('f1', 'f2', (s) => {
  const A = tela(s), B = tela(s);
  const linha = el(`<div style="position:absolute;top:0;bottom:0;width:4px;background:#f6f0e4;box-shadow:0 0 24px rgba(0,0,0,.6)"></div>`, s);
  const r1 = rot(s, 40, 610, 'sem a luz'), r2 = rot(s, 1010, 610, 'com a luz', true);
  return t => {
    const u = inOut((t - L('f1') - .3) / (D('f1') * .8));
    desenha(A, { t: 0.85 + (t - L('f1')) * .5, luz: false, bloom: false }); desenha(B, { t: 0.85 + (t - L('f1')) * .5 });
    const x = 100 * (1 - u); B.style.clipPath = `inset(0 0 0 ${x}%)`; linha.style.left = `${x * 12.8 - 2}px`; linha.style.opacity = u > 0.01 && u < 0.99 ? 1 : 0;
    fade(r1, ap(t, L('f1') + .2)); fade(r2, ap(t, L('f1') + D('f1') * .5));
  };
});

const barra = (b, a, w) => { b.style.opacity = Math.min(1, a * 4); b.style.width = `${Math.max(Math.min(w, 140), a * w)}px`; };
shot('f2', 'e1', (s) => {
  const cab = cabecalho(s, 'O último erro', 'Um desfoque <span class="hl">caro demais</span>');
  const b1 = el(`<div class="barra2" style="left:300px;top:200px;background:#5fb96f;width:0px">0,2 s</div>`, s);
  const b2 = el(`<div class="barra2" style="left:300px;top:270px;background:var(--vermelho);width:0px;color:#fff">2 s por frame</div>`, s);
  const l1 = el(`<div style="position:absolute;left:64px;top:210px;font:500 18px Sans;color:#c9cdd6">antes do desfoque</div>`, s);
  const l2 = el(`<div style="position:absolute;left:64px;top:280px;font:500 18px Sans;color:#c9cdd6">com o desfoque</div>`, s);
  const l3 = el(`<div style="position:absolute;left:64px;top:350px;font:500 18px Sans;color:#c9cdd6">imagem guardada</div>`, s);
  const b3 = el(`<div class="barra2" style="left:300px;top:340px;background:var(--ambar);width:0px">0,2 s</div>`, s);
  const J = janela(s, 64, 440, 760, 150, 'cidade.js · balsa()');
  const R = cena(s, 880, 400, 336, 'o reflexo desfocado da balsa'), G = cena(s, 300, 170, 680, 'o reflexo desfocado da balsa');
  const antes = `c.filter = <span class="n">'blur(1.6px)'</span>;  <span class="k">// desfoca cada traço, um por um</span>
corpo(c); janelas(c);              <span class="k">// dezenas de traços</span>`;
  const depois = `<span class="k">// uma vez só: a balsa e o reflexo desfocado viram imagens</span>
c.drawImage(BALSA.ref, ...); c.drawImage(BALSA.spr, ...);`;
  const st = carimbo(s, 1000, 250, 'Erro');
  return t => {
    cab(t, L('f2') - .2); const aG = ap(t, L('f2') + .3) * (1 - ap(t, L('f3') - .3, .3)), aR = ap(t, L('f4') + .3);
    mostra(G, aG); mostra(R, aR); const ob = { t: tBalsa + (t - L('f2')) * .3, ...Z(...BALSAc) };
    if (aG > 0) desenha(G.cv, ob); if (aR > 0) desenha(R.cv, ob);
    fade(l1, ap(t, L('f3'))); barra(b1, ap(t, L('f3') + .2, .6), 84);
    fade(l2, ap(t, L('f3') + D('f3') * .45)); barra(b2, ap(t, L('f3') + D('f3') * .5, 1), 840); st(t, L('f3') + D('f3') * .8);
    fade(J.j, ap(t, L('f4'))); J.pre.innerHTML = t < L('f5') + D('f5') * .2 ? antes : depois;
    fade(l3, ap(t, L('f5') + D('f5') * .6)); barra(b3, ap(t, L('f5') + D('f5') * .65, .6), 84);
  };
});

// ================================================================ A SKILL GRÁTIS
shot('e1', 'e4', (s) => {
  const cab = cabecalho(s, 'Grátis na descrição', 'Tudo que foi usado, <span class="hl">de graça</span>');
  const p = el(`<div class="pasta" style="left:64px;top:190px"><div class="aba"></div><div class="corpo">chuva-de-meteoros/</div><div class="tag">GRÁTIS</div></div>`, s);
  const A = janela(s, 300, 156, 520, 420, 'chuva-de-meteoros/');
  const arv = `chuva-de-meteoros/
  SKILL.md        <span class="k">← regras pro Claude</span>
  cidade.js       <span class="k">← motor da cena</span>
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
    <span class="n">chuva-de-meteoros/</span>`;
  const Cj = janela(s, 850, 326, 366, 100, 'claude code');
  const pr = `<span class="n">&gt;</span> uma cidade com neve`;
  const req = ['Node', 'Playwright', 'Python', 'ffmpeg'].map((n, i) => chip(s, 850 + [0, 70, 180, 263][i], 450, n));
  return t => {
    cab(t, L('e1') - .2);
    const a = ap(t, L('e1') + .3, .5); p.style.opacity = a; p.style.transform = `scale(${.85 + .15 * a})`;
    fade(A.j, ap(t, L('e1') + D('e1') * .4)); digita(A.pre, arv, (t - L('e1') - D('e1') * .4) / (D('e1') * .6));
    fade(B.j, ap(t, L('e2'))); digita(B.pre, cam, (t - L('e2') - .3) / 1.4);
    fade(Cj.j, ap(t, L('e2') + D('e2') * .6)); digita(Cj.pre, pr, (t - L('e2') - D('e2') * .65) / 1.4);
    req.forEach((c, i) => fade(c, ap(t, L('e3') + i * .3)));
  };
});

shot('e4', 'fim', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(10px) brightness(.5)'; cv.style.transform = 'scale(1.08)';
  const q = el(`<div class="pergunta">E o próximo vídeo?</div>`, s);
  const o = el(`<div class="opcao" style="left:380px;top:290px"><div class="l">?</div><div class="t">Que cena você quer ver<br>feita só com código?</div></div>`, s);
  const cm = el(`<div style="position:absolute;left:0;right:0;top:450px;text-align:center;font:400 14px Mono;letter-spacing:.14em;color:#c9cdd6">ME CONTA NOS COMENTÁRIOS</div>`, s);
  let feito = false;
  return t => {
    if (!feito) { desenha(cv, { t: 0.85 }); feito = true; }
    fade(q, ap(t, L('e4') - .1)); fade(o, ap(t, L('e4') + D('e4') * .3)); fade(cm, ap(t, L('e4') + D('e4') * .62));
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

window.PRONTO = Promise.all([...new Set(FOTOS)].map(src => new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => ok(); i.src = src; })));

const prog = document.getElementById('progresso'), selo = document.getElementById('selo');
const PARTES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], NOMES = ['A cena', 'Céu', 'Cidade', 'Baía', 'Personagem', 'Ipê'];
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
  const cheias = [['c1', 'c7'], ['c8', 'c11'], ['d1', 'd7'], ['m1', 'm3'], ['m4', 'm6'], ['m7', 'm8'], ['m10', 'p5'], ['q5', 'q8'], ['q9', 'p6'], ['g3', 'g5'], ['g8', 'f2']];
  const dentro = t >= L('a1') - .15 && t < L('e1') - .15 && !PARTES.some(p => t >= L(p) - .15 && t < L(p) + D(p) + 1.2) && !cheias.some(([a, b]) => t >= L(a) - .15 && t < L(b) - .15);
  prog.style.opacity = dentro ? 1 : 0;
  let atual = -1; PARTES.forEach((p, i) => { if (t >= L(p) - .15) atual = i; });
  pills.forEach((p, i) => { p.className = i === atual ? 'on' : i < atual ? 'ok' : ''; p.textContent = (i < atual ? '✓ ' : '') + `${i + 1} · ${NOMES[i]}`; });
  selo.style.opacity = Math.min(clamp((t - L('p1')) / .5), clamp((L('e1') - .2 - t) / .4));
}
window.render = render;
window.DURACAO = FIM;
