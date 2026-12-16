// video.js — linha do tempo do vídeo "A viagem de Cabral: mapa animado com Claude Code".
// render(t) desenha o frame do segundo t. Cada shot começa e termina amarrado a uma fala do roteiro.
// As imagens em erros/ são renders reais da produção, salvos no histórico da sessão (v1.jpg, v2.jpg, frota_embolada.jpg, chegada_na_terra.jpg) e o teste aprovado (teste_c1.jpg).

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
const desenha = (cv, o) => Mapa.draw(cv, o);
const K = 2 / 3;                                         // mundo (1920) -> palco (1280)
const P = (lon, lat) => Mapa.folhaMundo(...Mapa.proj(lon, lat));   // lon/lat -> mundo
const aTela = (crop, x, y) => crop ? [(x - crop[0]) * 1280 / crop[2], (y - crop[1]) * 1280 / crop[2]] : [x * K, y * K];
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

// recortes do mundo [x, y, largura] (altura = largura · 9/16)
const ROSAc = [289, 274, 600], CANTOc = [200, 760, 520], DOBRAc = [690, 380, 520], AFRc = [900, 560, 700], PASCOALc = [500, 690, 560];
const CARTELAc = [300, 70, 480], ASTROc = [10, 90, 470], VELAc = [1450, 560, 500], AMPc = [1520, 440, 420], CORDAc = [0, 760, 560];
const VIAGEM = [Mapa.fracLugar[0], Mapa.fracLugar[1], Mapa.fracLugar[2], 1];

// ================================================================ GANCHO
shot(0, 'h4', (s) => {
  const cv = tela(s);
  const sombra = el(`<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(14,8,4,.85) 0%,rgba(14,8,4,.5) 34%,rgba(14,8,4,0) 58%)"></div>`, s);
  const r = ['Desenho', 'Vídeo de IA', 'Banco de imagens'].map((n, i) => el(`<div class="riscado" style="left:64px;top:${200 + i * 60}px">${n}<b></b></div>`, s));
  const c1 = chip(s, 64, 210, 'contorno da terra: dados públicos'), c2 = chip(s, 64, 260, 'todo o resto: código do Claude Code', true);
  return t => {
    const u = t / L('h4');
    desenha(cv, { t: t + 3, prog: 0.18 + 0.5 * u, zoom: 1.02 + 0.08 * inOut(u), zx: 900, zy: 520 });
    const a2 = ap(t, L('h2') - .1, .4) * (1 - ap(t, E('h2') + .2, .3));
    r.forEach((n, i) => { fade(n, a2 * ap(t, L('h2') + i * .9, .35)); n.querySelector('b').style.width = `${ap(t, L('h2') + .5 + i * .9, .3) * 112}%`; });
    const a3 = 1 - ap(t, E('h3') + .2, .3);
    fade(c1, ap(t, L('h3') + D('h3') * .1, .4) * a3); fade(c2, ap(t, L('h3') + D('h3') * .55, .4) * a3);
    sombra.style.opacity = Math.max(a2, ap(t, L('h3'), .4) * a3);
  };
});

shot('h4', 'h5', (s) => {
  const cab = cabecalho(s, 'Feito com Claude Code', 'Como foi feito, <span class="hl">e os erros</span>');
  const A = foto(s, 64, 170, 560, 'erros/v1.jpg', [0, 0, 1920], 'a 1ª versão, exatamente como saiu');
  const B = cena(s, 656, 170, 560, 'a versão final');
  const st = carimbo(s, 420, 160, 'Erro');
  const g = chip(s, 900, 520, 'skill grátis no fim', true);
  return t => {
    cab(t, L('h4') - .2); mostra(A, ap(t, L('h4') + .3)); mostra(B, ap(t, L('h4') + .8));
    desenha(B.cv, { t: t, prog: .62 });
    st(t, L('h4') + D('h4') * .45); fade(g, ap(t, L('h4') + D('h4') * .75));
  };
});

shot('h5', 'p1', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(9px) brightness(.45)'; cv.style.transform = 'scale(1.08)';
  const q = el(`<div class="pergunta">Esse vídeo deu trabalho</div>`, s);
  const b1 = botao(s, 380, 300, 'like', 'Like'), b2 = botao(s, 620, 300, 'inscreva', 'Inscreva-se');
  const tx = el(`<div style="position:absolute;left:0;right:0;top:420px;text-align:center;font:500 italic 26px News;color:#eadfca">ajuda o canal a continuar</div>`, s);
  let feito = false;
  return t => {
    if (!feito) { desenha(cv, { t: 2, prog: .62 }); feito = true; }
    fade(q, ap(t, L('h5') - .1));
    pop(b1, ap(t, L('h5') + D('h5') * .3, .35)); pop(b2, ap(t, L('h5') + D('h5') * .48, .35));
    fade(tx, ap(t, L('h5') + D('h5') * .72));
  };
});

// ================================================================ PARTE 1 — POR QUE UM MAPA
parteCard('p1', 1, 'Por que um mapa');

shot('b1', 'b3', (s) => {
  const cab = cabecalho(s, 'Parte 1 · Por que um mapa', 'O que outros canais <span class="hl">fazem com o Claude</span>');
  const J = janela(s, 64, 170, 560, 300, 'canal/PESQUISA_ESTILOS.md');
  const txt = `<span class="k"># formatos que aparecem</span>
<span class="n">1. mapa animado</span>
2. 3D (Three.js, Blender)
3. gráficos animados
4. Shorts em 2D`;
  const A = cena(s, 660, 170, 556, 'o teste: a viagem de Cabral');
  const n1 = nota(s, 700, 520, '“testa o mapa animado primeiro”', 'o pedido', -2);
  const ch = chip(s, 64, 500, 'Cabral, 1500 · de Lisboa até o Brasil', true);
  return t => {
    cab(t, L('b1') - .2); fade(J.j, ap(t, L('b1') + .2)); digita(J.pre, txt, (t - L('b1') - .4) / (D('b1') * .8));
    fade(n1, ap(t, L('b2'), .35)); mostra(A, ap(t, L('b2') + D('b2') * .3));
    const u = clamp((t - L('b2') - D('b2') * .3) / (D('b2') * .7));
    desenha(A.cv, { t: t, prog: .02 + .5 * u }); fade(ch, ap(t, L('b2') + D('b2') * .5));
  };
});

// contorno da terra: os anéis do Natural Earth aparecendo, sem nada da cena
function contorno(cv, frac, caixa) {
  const c = cv.getContext('2d'), k = cv.width / 1920; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#120b06'; c.fillRect(0, 0, cv.width, cv.height);
  c.setTransform(k, 0, 0, k, 0, 0);
  c.strokeStyle = 'rgba(240,226,196,.9)'; c.lineWidth = 1.4; c.beginPath();
  const n = Math.floor(TERRA.length * clamp(frac));
  for (let r = 0; r < n; r++) { const anel = TERRA[r]; let ant = null;
    for (let i = 0; i < anel.length; i++) { const [x, y] = P(anel[i][0], anel[i][1]); if (!ant || Math.abs(anel[i][0] - ant) > 90) c.moveTo(x, y); else c.lineTo(x, y); ant = anel[i][0]; } }
  c.stroke();
  if (caixa > 0) { const F = Mapa.FOLHA; c.save(); c.translate(F.x + F.w / 2, F.y + F.h / 2); c.rotate(F.rot); c.setLineDash([16, 10]);
    c.strokeStyle = `rgba(233,162,59,${caixa})`; c.lineWidth = 3; c.strokeRect(-F.w / 2 + 46, -F.h / 2 + 46, F.w - 92, F.h - 92); c.restore(); }
}
shot('b3', 'b5', (s) => {
  const cv = tela(s);
  const c1 = chip(s, 64, 60, 'Natural Earth · domínio público', true);
  const k1 = el(`<div class="contador" style="left:64px;top:110px">0<small>contornos</small></div>`, s);
  const k2 = el(`<div class="contador" style="left:64px;top:200px">0<small>pontos</small></div>`, s);
  const rt = rot(s, 820, 40, 'recorte: só o Atlântico', true);
  return t => {
    const u = clamp((t - L('b3')) / (D('b3') * .9));
    contorno(cv, inOut(u), ap(t, L('b3') + D('b3') * .6));
    fade(c1, ap(t, L('b3'))); fade(rt, ap(t, L('b3') + D('b3') * .65));
    const v = clamp((t - L('b4')) / (D('b4') * .6));
    k1.innerHTML = `${fmt(498 * inOut(v))}<small>contornos, entre continentes e ilhas</small>`; fade(k1, ap(t, L('b4')));
    k2.innerHTML = `${fmt(66226 * inOut(clamp((t - L('b4') - D('b4') * .45) / (D('b4') * .45))))}<small>pontos</small>`; fade(k2, ap(t, L('b4') + D('b4') * .45));
  };
});

shot('b5', 'p2', (s) => {
  const cab = cabecalho(s, 'Parte 1 · Por que um mapa', 'A projeção <span class="hl">de Mercator</span>');
  const sv0 = svg(s);
  // grade: longitudes igualmente espaçadas, latitudes cada vez mais longe do Equador (como no Mercator)
  const gx0 = 64, gy0 = 180, gw = 520, gh = 400, merc = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360));
  const yl = la => gy0 + gh / 2 - merc(la) / merc(75) * gh / 2;
  const lons = [...Array(9)].map((_, i) => sv(sv0, 'line', { x1: gx0 + i * gw / 8, x2: gx0 + i * gw / 8, y1: gy0, y2: gy0 + gh, stroke: 'rgba(242,237,227,.35)', 'stroke-width': 1.2 }));
  const lats = [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75].map(la => sv(sv0, 'line', { x1: gx0, x2: gx0 + gw, y1: yl(la), y2: yl(la), stroke: la ? 'rgba(233,162,59,.8)' : '#e0604f', 'stroke-width': la ? 1.6 : 2.4 }));
  const r1 = rot(s, gx0, gy0 + gh + 14, 'longitude: passo igual'), r2 = rot(s, gx0 + 260, gy0 + gh + 14, 'latitude: esticada', true);
  const J = janela(s, 640, 170, 576, 150, 'mapa.js · proj()');
  const code = `x = lon · k
y = ln( tan( 45° + lat / 2 ) ) · k`;
  const c1 = el(`<div class="opcao" style="left:640px;top:360px;width:576px;height:100px"><div class="l">1500</div><div class="t">a viagem de Cabral</div></div>`, s);
  const c2 = el(`<div class="opcao" style="left:640px;top:476px;width:576px;height:100px"><div class="l">1569</div><div class="t">a projeção de Mercator<br><span style="font-size:20px;color:#8a5a20">69 anos depois</span></div></div>`, s);
  const lc = carimbo(s, 1010, 330, 'licença', 6);
  return t => {
    cab(t, L('b5') - .2);
    lons.forEach((n, i) => n.setAttribute('opacity', ap(t, L('b5') + D('b5') * .3 + i * .05, .3)));
    lats.forEach((n, i) => n.setAttribute('opacity', ap(t, L('b6') + i * .12, .3)));
    fade(r1, ap(t, L('b6') + .2)); fade(r2, ap(t, L('b6') + D('b6') * .5));
    fade(J.j, ap(t, L('b6'))); digita(J.pre, code, (t - L('b6') - .3) / (D('b6') * .8));
    fade(c1, ap(t, L('b7') + D('b7') * .3)); fade(c2, ap(t, L('b7') + D('b7') * .55)); lc(t, L('b8') + D('b8') * .2);
  };
});

// ================================================================ PARTE 2 — O PAPEL E O MAR
parteCard('p2', 2, 'O papel e o mar');

shot('c1', 'c4', (s) => {
  const cv = tela(s);
  const c1 = chip(s, 64, 60, 'pixel por pixel', true), c2 = chip(s, 230, 60, 'borda queimada');
  const c3 = chip(s, 64, 60, '9 manchas em anel', true), c4 = chip(s, 260, 60, 'as duas dobras do meio');
  const k1 = el(`<div class="contador" style="left:64px;top:110px">0<small>pinceladas</small></div>`, s);
  return t => {
    const fase = t < L('c2') - .1 ? 0 : t < L('c3') - .1 ? 1 : 2;
    const cr = fase === 0 ? CANTOc : fase === 1 ? DOBRAc : [180, 80, 1500];
    desenha(cv, { t: t, prog: .62, q: 2, ...Z(...cr), luz: fase === 2 });
    const a1 = 1 - ap(t, L('c2') - .3, .3);
    fade(c1, ap(t, L('c1')) * a1); fade(c2, ap(t, L('c1') + D('c1') * .55) * a1);
    const a2 = ap(t, L('c2')) * (1 - ap(t, L('c3') - .3, .3));
    fade(c3, a2); fade(c4, ap(t, L('c2') + D('c2') * .55) * (1 - ap(t, L('c3') - .3, .3)));
    k1.innerHTML = `${fmt(22575 * inOut(clamp((t - L('c3')) / (D('c3') * .5))))}<small>pinceladas, na mesa e no papel</small>`; fade(k1, ap(t, L('c3')));
  };
});

shot('c4', 'c7', (s) => {
  const cv = tela(s), sv0 = svg(s);
  const [rx, ry] = aTela(ROSAc, ...P(-52, 22)), rot0 = Mapa.FOLHA.rot;
  const ls = [...Array(32)].map((_, i) => sv(sv0, 'line', { x1: rx, y1: ry, stroke: i % 4 === 0 ? '#1d140c' : i % 2 === 0 ? '#2f8a4a' : '#c0392b', 'stroke-width': i % 4 === 0 ? 3 : 2.2 }));
  const c1 = chip(s, 64, 60, 'linhas de rumo', true);
  const lg = [['principais', '#1d140c'], ['do meio', '#2f8a4a'], ['menores', '#c0392b']].map(([n, c], i) => el(`<div class="chip" style="left:${64 + i * 150}px;top:110px"><span style="display:inline-block;width:22px;height:4px;background:${c};vertical-align:middle;margin-right:8px;border:1px solid rgba(255,255,255,.4)"></span>${n}</div>`, s));
  const k1 = el(`<div class="contador" style="left:880px;top:540px">0<small>linhas</small></div>`, s);
  return t => {
    desenha(cv, { t: t, prog: .62, q: 2, ...Z(...ROSAc) });
    fade(c1, ap(t, L('c4') + D('c4') * .3));
    const g = clamp((t - L('c5')) / (D('c5') * .7));
    ls.forEach((n, i) => { const a = i / 32 * Math.PI * 2 - Math.PI / 2 + rot0, grupo = i % 4 === 0 ? 0 : i % 2 === 0 ? 1 : 2;
      const f = ap(t, L('c5') + D('c5') * [.15, .45, .7][grupo], .5) * 900;
      n.setAttribute('x2', rx + Math.cos(a) * f); n.setAttribute('y2', ry + Math.sin(a) * f); n.setAttribute('opacity', (f > 1 ? .85 : 0) * (1 - ap(t, L('c6') + D('c6') * .6, .4))); });
    lg.forEach((n, i) => fade(n, ap(t, L('c5') + D('c5') * [.15, .45, .7][i])));
    k1.innerHTML = `${fmt(128 * inOut(clamp((t - L('c6')) / (D('c6') * .5))))}<small>linhas · 4 rosas × 32</small>`; fade(k1, ap(t, L('c6')));
  };
});

// linhas d'água: o mesmo truque do motor, passo a passo, num recorte da costa da África
function aguas(cv, passos, terra) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, cr = [880, 330, 520], k = W / cr[2];
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#e9dcb8'; c.fillRect(0, 0, W, H);
  const caminho = (g) => { g.beginPath(); for (const anel of TERRA) { let ant = null; for (let i = 0; i < anel.length; i++) { const [x, y] = P(anel[i][0], anel[i][1]); const X = (x - cr[0]) * k, Y = (y - cr[1]) * k;
    if (!ant || Math.abs(anel[i][0] - ant) > 90) g.moveTo(X, Y); else g.lineTo(X, Y); ant = anel[i][0]; } g.closePath(); } };
  const A = document.createElement('canvas'); A.width = W; A.height = H; const a = A.getContext('2d'); a.lineJoin = 'round';
  for (let j = 0; j < passos; j++) { const kk = 9 - j;
    caminho(a); a.globalCompositeOperation = 'source-over'; a.strokeStyle = `rgba(30,64,68,${0.45 + 0.2 * (9 - kk) / 8})`; a.lineWidth = kk * 6.4 * k * .8; a.stroke();
    a.globalCompositeOperation = 'destination-out'; a.lineWidth = kk * 6.4 * k * .8 - 1.6 * k; a.strokeStyle = '#000'; a.stroke(); }
  c.drawImage(A, 0, 0);
  if (terra) { caminho(c); c.fillStyle = 'rgb(206,170,104)'; c.fill('evenodd'); c.strokeStyle = 'rgba(58,32,16,.92)'; c.lineWidth = 1.5 * k; c.stroke(); }
}
shot('c7', 'c9', (s) => {
  const cab = cabecalho(s, 'Parte 2 · O papel e o mar', 'Os anéis <span class="hl">em volta da costa</span>');
  const card = el(`<div class="card" style="left:64px;top:170px;width:640px;height:360px"><canvas width="960" height="540"></canvas></div>`, s), cv = card.querySelector('canvas');
  const J = janela(s, 740, 170, 476, 230, 'mapa.js · linhas d\'água');
  const code = `<span class="k">for</span> (k = 9; k >= 1; k--) {
  costa(); traço <span class="n">k · 6,4</span>
  <span class="k">// apaga o miolo</span>
  apaga(); traço <span class="n">k · 6,4 − 1,6</span>
}`;
  const k1 = el(`<div class="contador" style="left:740px;top:440px">0<small>de 9 vezes</small></div>`, s);
  return t => {
    cab(t, L('c7') - .2); fade(card, ap(t, L('c7') + .2));
    const n = Math.floor(clamp((t - L('c8') - .3) / (D('c8') * .75)) * 9);
    aguas(cv, t < L('c8') ? 9 : n, t < L('c8') || n >= 9);
    fade(J.j, ap(t, L('c8'))); digita(J.pre, code, (t - L('c8') - .2) / (D('c8') * .5));
    k1.innerHTML = `${t < L('c8') ? 0 : n}<small>de 9 vezes</small>`; fade(k1, ap(t, L('c8') + .3));
  };
});

shot('c9', 'p3', (s) => {
  const cv = tela(s);
  const its = [['aguada ocre', .02], ['sombra por dentro da costa', .18], ['montes', .38], ['Linha Equinocial = Equador', .5], ['Trópico de Câncer', .66], ['baleia, de enfeite', .82]];
  const cs = its.map(([n], i) => chip(s, 64, 60 + i * 46, n, i === 5));
  return t => {
    const u = clamp((t - L('c9')) / D('c9'));
    desenha(cv, { t: t, prog: .62, q: 2, ...Z(820 + 80 * u, 380 + 120 * u, 820 - 60 * u) });
    cs.forEach((c, i) => fade(c, ap(t, L('c9') + D('c9') * its[i][1], .35)));
  };
});

// ================================================================ PARTE 3 — OS ERROS DA PRIMEIRA VERSÃO
parteCard('p3', 3, 'Os erros');

shot('d1', 'd3', (s) => {
  const cab = cabecalho(s, 'Parte 3 · Os erros', 'O primeiro erro: <span class="hl">a página vazia</span>');
  const vazio = el(`<div class="card" style="left:64px;top:170px;width:420px;height:236px;background:#000"></div>`, s);
  const lgv = legenda(s, 64, 418, 420, 'cena.html: nada desenhado');
  const J = janela(s, 520, 170, 696, 130, 'console do navegador');
  const msg = `<span class="erro-msg">Unary operator used immediately before
exponentiation expression.</span>`;
  const J2 = janela(s, 520, 320, 696, 260, 'mapa.js · manchas e dobras');
  const antes = `<span class="k">// antes: o JavaScript não aceita</span>
Math.exp(<span class="erro-msg">-((d - 1) / 0.06) ** 2</span>)

<span class="k">// depois: parênteses, nas 3 contas</span>
Math.exp(<span class="n">-(((d - 1) / 0.06) ** 2)</span>)`;
  const st = carimbo(s, 300, 230, 'Erro');
  const Ok = cena(s, 64, 170, 420, 'com os parênteses');
  return t => {
    cab(t, L('d1') - .2); fade(vazio, ap(t, L('d1') + .3) * (1 - ap(t, L('d2') + D('d2') * .8, .4))); fade(lgv, ap(t, L('d1') + .3) * (1 - ap(t, L('d2') + D('d2') * .8, .4)));
    st(t, L('d1') + D('d1') * .5);
    fade(J.j, ap(t, L('d2'))); digita(J.pre, msg, (t - L('d2') - .2) / 1.2);
    fade(J2.j, ap(t, L('d2') + D('d2') * .3)); digita(J2.pre, antes, (t - L('d2') - D('d2') * .3) / (D('d2') * .5));
    const a = ap(t, L('d2') + D('d2') * .82); mostra(Ok, a); if (a > 0) desenha(Ok.cv, { t: t, prog: .45 });
  };
});

shot('d3', 'd6', (s) => {
  const cab = cabecalho(s, 'Parte 3 · Os erros', 'A primeira versão <span class="hl">que apareceu</span>');
  const A = foto(s, 64, 160, 800, 'erros/v1.jpg', [0, 0, 1920], 'a 1ª versão, exatamente como saiu');
  const sv0 = svg(s);
  // pontos na imagem v1.jpg (1920 x 1080)
  const marcas = [[1100, 140, 60, 'd3', .3], [1445, 255, 150, 'd4', .05], [640, 860, 95, 'd4', .55], [885, 500, 40, 'd5', .05], [400, 290, 115, 'd5', .5]];
  const cs = marcas.map(([x, y, r]) => { const [X, Y] = noCartao(A, [0, 0, 1920], x, y); return sv(sv0, 'circle', { cx: X, cy: Y, r: r * A.w / 1920, fill: 'none', stroke: '#e0604f', 'stroke-width': 3 }); });
  const lista = [['Lisboa colada na borda de cima', 'd3', .3], ['o compasso em cima do Mediterrâneo', 'd4', .05], ['montes cobrindo Porto Seguro', 'd4', .55], ['a nau pequena demais', 'd5', .05], ['a data fora da cartela', 'd5', .5]];
  const ns = lista.map(([n], i) => el(`<div class="chip" style="left:890px;top:${180 + i * 56}px;white-space:normal;width:326px">${n}</div>`, s));
  const st = carimbo(s, 980, 500, 'Erro');
  return t => {
    cab(t, L('d3') - .2); mostra(A, ap(t, L('d3') + .1));
    marcas.forEach((m, i) => { const a = ap(t, L(m[3]) + D(m[3]) * m[4], .3); cs[i].setAttribute('opacity', a); fade(ns[i], a); });
    st(t, L('d5') + D('d5') * .85);
  };
});

shot('d6', 'd8', (s) => {
  const cab = cabecalho(s, 'Parte 3 · Os erros', 'O conserto');
  const A = foto(s, 64, 170, 560, 'erros/v1.jpg', [0, 0, 1920], 'antes');
  const B = foto(s, 656, 170, 560, 'erros/v2.jpg', [0, 0, 1920], 'depois');
  const cs = [['do Caribe ao Mediterrâneo', 0, .1], ['folha mais estreita', 0, .4], ['o compasso foi pra mesa', 0, .75], ['montes longe dos lugares', 1, .05], ['um limite por serra', 1, .35]].map(([n, , ], i) => chip(s, 64 + (i % 3) * 300, 520 + Math.floor(i / 3) * 50, n, i >= 3));
  const k1 = el(`<div class="contador" style="left:960px;top:500px">0<small>montes</small></div>`, s);
  const ts = [['d6', .1], ['d6', .4], ['d6', .75], ['d7', .05], ['d7', .35]];
  return t => {
    cab(t, L('d6') - .2); mostra(A, ap(t, L('d6'))); mostra(B, ap(t, L('d6') + .5));
    cs.forEach((c, i) => fade(c, ap(t, L(ts[i][0]) + D(ts[i][0]) * ts[i][1])));
    k1.innerHTML = `${fmt(43 * inOut(clamp((t - L('d7') - D('d7') * .6) / .8)))}<small>montes</small>`; fade(k1, ap(t, L('d7') + D('d7') * .55));
  };
});

shot('d8', 'p4', (s) => {
  const cab = cabecalho(s, 'Parte 3 · Os erros', 'Os nomes <span class="hl">em cima da terra</span>');
  const cr = [860, 110, 440];
  const A = foto(s, 64, 170, 560, 'erros/v2.jpg', cr, '2ª versão: os nomes batem na costa');
  const B = cena(s, 656, 170, 560, 'cada nome do lado do mar');
  const st = carimbo(s, 400, 180, 'Erro');
  return t => {
    cab(t, L('d8') - .2); mostra(A, ap(t, L('d8') + .2)); st(t, L('d8') + D('d8') * .6);
    const a = ap(t, L('d9')); mostra(B, a); if (a > 0) desenha(B.cv, { t: t, prog: .5, ...Z(860, 150, 420) });
  };
});

// ================================================================ PARTE 4 — A VIAGEM
parteCard('p4', 4, 'A viagem');

// a nau anda no ritmo da fala: Lisboa no começo de v2, Canárias e Cabo Verde durante v2, terra à vista em v3
function progViagem(t) {
  const ks = [[L('v2'), VIAGEM[0]], [L('v2') + D('v2') * .45, VIAGEM[1]], [L('v2') + D('v2') * .85, VIAGEM[2]], [L('v3') + D('v3') * .35, VIAGEM[3]]];
  if (t <= ks[0][0]) return 0;
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return mix(ks[i - 1][1], ks[i][1], inOut((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])));
  return 1;
}
const mix = (a, b, u) => a + (b - a) * u;
shot('v1', 'v6', (s) => {
  const cv = tela(s);
  const n1 = nota(s, 64, 60, 'carta de Pero Vaz de Caminha', 'o escrivão da frota', -2);
  const ds = [['Lisboa · 9 de março', 'v2', .05], ['Canárias · 14 de março', 'v2', .45], ['Cabo Verde · 22 de março', 'v2', .85], ['terra à vista · 22 de abril', 'v3', .35]].map(([n], i) => chip(s, 64, 150 + i * 46, n, i === 3));
  const ts = [['v2', .05], ['v2', .45], ['v2', .85], ['v3', .35]];
  const c4 = chip(s, 64, 340, 'Porto Seguro · 24 de abril'), c5 = chip(s, 64, 386, '“Ilha de Vera Cruz”', true);
  return t => {
    const f = progViagem(t);
    const zz = ap(t, L('v3') + D('v3') * .4, 1.4), cr = [mix(140, PASCOALc[0], zz), mix(60, PASCOALc[1], zz), mix(1500, PASCOALc[2], zz)];
    desenha(cv, { t: t, prog: f, q: zz > .3 ? 2 : 1, ...Z(...cr) });
    fade(n1, ap(t, L('v1') + .2));
    ds.forEach((c, i) => fade(c, ap(t, L(ts[i][0]) + D(ts[i][0]) * ts[i][1], .35)));
    fade(c4, ap(t, L('v4') + D('v4') * .5)); fade(c5, ap(t, L('v5') + D('v5') * .3));
  };
});

shot('v6', 'v8', (s) => {
  const cv = tela(s), sv0 = svg(s);
  const ptsLL = [[-9.14, 38.71], [-10.3, 36.4], [-13.4, 31.2], [-16.4, 28.1], [-19.4, 23.2], [-24.3, 16.6], [-27.2, 8.5], [-29.6, 0.5], [-32.6, -7.5], [-35.2, -13.4], [-36.3, -16.5]];
  const cr = [180, 60, 1500];
  const dots = ptsLL.map(([lo, la]) => { const [x, y] = aTela(cr, ...P(lo, la)); return sv(sv0, 'circle', { cx: x, cy: y, r: 7, fill: '#e9a23b', stroke: '#1c1407', 'stroke-width': 2 }); });
  const [ax, ay] = aTela(cr, ...P(-24.3, 16.6)), [bx, by] = aTela(cr, ...P(-36.3, -16.5));
  const faixa = sv(sv0, 'line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: 'rgba(233,162,59,.35)', 'stroke-width': 46, 'stroke-linecap': 'round' });
  const rt = rot(s, bx + 40, (ay + by) / 2, 'rota aproximada', true);
  const cs = [chip(s, 64, 60, '11 pontos', true), chip(s, 64, 106, 'uma curva suave por eles'), chip(s, 64, 152, 'medida inteira: velocidade igual')];
  return t => {
    const u = clamp((t - L('v7') - D('v7') * .6) / (D('v7') * .4));
    desenha(cv, { t: t, prog: t < L('v7') + D('v7') * .6 ? 1 : .05 + .95 * u, ...Z(...cr) });
    faixa.setAttribute('opacity', ap(t, L('v6') + D('v6') * .5) * (1 - ap(t, L('v7') - .2, .3))); fade(rt, ap(t, L('v6') + D('v6') * .5) * (1 - ap(t, L('v7') - .2, .3)));
    dots.forEach((d, i) => d.setAttribute('opacity', ap(t, L('v7') + i * .12, .2) * (1 - ap(t, L('v8') - .3, .3))));
    cs.forEach((c, i) => fade(c, ap(t, L('v7') + D('v7') * [.05, .3, .55][i])));
  };
});

shot('v8', 'v10', (s) => {
  const cv = tela(s);
  const cs = [chip(s, 64, 60, 'tinta vermelha atrás da nau', true), chip(s, 64, 106, 'tracejado andando'), chip(s, 64, 152, 'esteira branca'), chip(s, 64, 60, 'chegou: círculo pulsando e a data', true)];
  return t => {
    const f = .3 + .25 * clamp((t - L('v8')) / (E('v9') - L('v8')));
    const p = Mapa.pontoRota(f), [x, y] = Mapa.folhaMundo(p.x, p.y);
    desenha(cv, { t: t, prog: f, q: 2, ...Z(x - 330, y - 240, 620) });
    const a = 1 - ap(t, L('v9') - .2, .3);
    fade(cs[0], ap(t, L('v8') + .2) * a); fade(cs[1], ap(t, L('v8') + D('v8') * .4) * a); fade(cs[2], ap(t, L('v8') + D('v8') * .7) * a);
    fade(cs[3], ap(t, L('v9') + D('v9') * .3));
  };
});

shot('v10', 'p5', (s) => {
  const cv = tela(s);
  const n1 = nota(s, 760, 470, 'entre dois lugares: conta proporcional', 'não é diário de bordo', 2);
  const k1 = el(`<div class="contador" style="left:64px;top:520px">13<small>navios na frota · 3 no mapa</small></div>`, s);
  return t => {
    if (t < L('v11') - .1) { const f = VIAGEM[1] + (VIAGEM[2] - VIAGEM[1]) * clamp((t - L('v10')) / D('v10'));
      desenha(cv, { t: t, prog: f, q: 2, ...Z(...CARTELAc) }); }
    else { const f = .5 + .06 * clamp((t - L('v11')) / D('v11')), p = Mapa.pontoRota(f), [x, y] = Mapa.folhaMundo(p.x, p.y);
      desenha(cv, { t: t, prog: f, q: 2, ...Z(x - 230, y - 160, 440) }); }
    fade(n1, ap(t, L('v10') + D('v10') * .35) * (1 - ap(t, L('v11') - .3, .3)));
    fade(k1, ap(t, L('v11') + .2));
  };
});

// ================================================================ PARTE 5 — A MESA
parteCard('p5', 5, 'A mesa');

shot('m1', 'm2', (s) => {
  const cab = cabecalho(s, 'Parte 5 · A mesa', 'Aprovado, <span class="hl">mas pode mais</span>');
  const A = foto(s, 64, 170, 560, 'erros/teste_c1.jpg', [0, 0, 1920], 'o teste aprovado');
  const B = cena(s, 656, 170, 560, 'depois de encher a mesa');
  const n1 = nota(s, 420, 520, 'regra do canal: cena rica, porque vai na capa', 'CLAUDE.md', -1.5);
  return t => {
    cab(t, L('m1') - .2); mostra(A, ap(t, L('m1') + .2)); fade(n1, ap(t, L('m1') + D('m1') * .45));
    const a = ap(t, L('m1') + D('m1') * .7); mostra(B, a); if (a > 0) desenha(B.cv, { t: t, prog: .62 });
  };
});

shot('m2', 'm4', (s) => {
  const cv = tela(s);
  const c1 = chip(s, 64, 60, 'já estavam: pena, tinteiro, compasso'), c2 = chip(s, 64, 106, 'novos: ampulheta e astrolábio náutico', true);
  const n1 = nota(s, 760, 500, 'Mestre João, 1500: a altura do sol medida com astrolábio', 'astrônomo da frota', 2);
  return t => {
    const u = clamp((t - L('m2')) / D('m2'));
    const cr = t < L('m2') + D('m2') * .55 ? [mix(0, AMPc[0] - 600, 0), 0, 1920] : t < L('m3') - .1 ? AMPc : ASTROc;
    desenha(cv, { t: t, prog: .62, q: cr[2] < 1000 ? 2 : 1, ...Z(...cr) });
    const a = 1 - ap(t, L('m3') - .2, .3); fade(c1, ap(t, L('m2') + .1) * a); fade(c2, ap(t, L('m2') + D('m2') * .5) * a);
    fade(n1, ap(t, L('m3') + D('m3') * .3));
  };
});

shot('m4', 'm5', (s) => {
  const cv = tela(s);
  const rs = [[1590, 60, 'folha velha'], [60, 880, 'folha velha'], [60, 990, 'corda fora de foco'], [560, 330, 'o mapa'], [1180, 470, 'os objetos'], [1100, 600, 'a luz da vela']];
  const ns = rs.map(([x, y, n], i) => rot(s, x * K, y * K, n, i < 3));
  return t => {
    desenha(cv, { t: t, prog: .62 });
    ns.forEach((n, i) => fade(n, ap(t, L('m4') + D('m4') * [.05, .12, .4, .7, .78, .86][i], .3)));
  };
});

shot('m5', 'm7', (s) => {
  const cv = tela(s), cv2 = tela(s);
  const linha = el(`<div style="position:absolute;top:0;bottom:0;width:4px;background:var(--ambar);opacity:0"></div>`, s);
  const r1 = rot(s, 64, 40, 'sem a luz da vela'), r2 = rot(s, 1050, 40, 'com a luz da vela', true);
  const cs = [chip(s, 64, 600, 'tremula'), chip(s, 180, 600, 'poeira perto da chama'), chip(s, 410, 600, 'fio de fumaça', true)];
  return t => {
    const u = clamp((t - L('m5') - D('m5') * .3) / (D('m5') * .4));
    const cr = t < L('m6') - .1 ? [0, 0, 1920] : VELAc;
    desenha(cv, { t: t, prog: .62, luz: false, ...Z(...cr), q: cr[2] < 1000 ? 2 : 1 }); desenha(cv2, { t: t, prog: .62, ...Z(...cr), q: cr[2] < 1000 ? 2 : 1 });
    const x = t < L('m6') - .1 ? 100 * (1 - inOut(u)) : 0;
    cv2.style.clipPath = `inset(0 0 0 ${x}%)`; linha.style.left = `${x * 12.8 - 2}px`; linha.style.opacity = x > 0.5 && x < 99.5 ? 1 : 0;
    const a = 1 - ap(t, L('m6') - .3, .3); fade(r1, ap(t, L('m5')) * a); fade(r2, ap(t, L('m5') + D('m5') * .3) * a);
    fade(cs[0], ap(t, L('m5') + D('m5') * .75)); fade(cs[1], ap(t, L('m6') + .2)); fade(cs[2], ap(t, L('m6') + D('m6') * .55));
  };
});

shot('m7', 'f1', (s) => {
  const cab = cabecalho(s, 'Parte 5 · A mesa', 'Essa rodada <span class="hl">também teve erro</span>');
  const A = foto(s, 64, 170, 560, 'erros/frota_embolada.jpg', [380, 300, 900], 'as naus emboladas');
  const B = cena(s, 656, 170, 560, 'afastadas, e a linha para atrás');
  const A2 = foto(s, 64, 170, 560, 'erros/chegada_na_terra.jpg', [520, 520, 620], 'a frota em cima da terra');
  const B2 = cena(s, 656, 170, 560, 'o último ponto foi pro mar');
  const st = carimbo(s, 400, 180, 'Erro'), st2 = carimbo(s, 400, 180, 'Erro');
  return t => {
    cab(t, L('m7') - .2);
    const fora = 1 - ap(t, L('m9') - .3, .3), dentro = ap(t, L('m9'));
    mostra(A, ap(t, L('m7') + .3) * fora); st(t, L('m7') + D('m7') * .6);
    const a = ap(t, L('m8')) * fora; mostra(B, a); if (a > 0) { const f = .62, p = Mapa.pontoRota(f), [x, y] = Mapa.folhaMundo(p.x, p.y); desenha(B.cv, { t: t, prog: f, ...Z(x - 180, y - 140, 380) }); }
    mostra(A2, dentro); st2(t, L('m9') + D('m9') * .3);
    const b = ap(t, L('m9') + D('m9') * .55); mostra(B2, b); if (b > 0) desenha(B2.cv, { t: t, prog: 1, ...Z(640, 760, 400) });
  };
});

// ================================================================ A SKILL GRÁTIS
shot('f1', 'f4', (s) => {
  const cab = cabecalho(s, 'Grátis na descrição', 'Tudo que foi usado, <span class="hl">de graça</span>');
  const p = el(`<div class="pasta" style="left:64px;top:190px"><div class="aba"></div><div class="corpo">mapa-animado/</div><div class="tag">GRÁTIS</div></div>`, s);
  const A = janela(s, 300, 156, 500, 420, 'mapa-animado/');
  const arv = `mapa-animado/
  SKILL.md        <span class="k">← regras pro Claude</span>
  mapa.js         <span class="k">← motor do mapa</span>
  terra.js        <span class="k">← contorno da terra</span>
  viagem.json     <span class="k">← sua viagem</span>
  projeto/
    video.js      <span class="k">← slides</span>
    tts.py        <span class="k">← voz</span>
    render.js     <span class="k">← frames</span>
    audio.py      <span class="k">← trilha</span>`;
  const B = janela(s, 830, 156, 386, 250, 'viagem.json');
  const vj = `{ <span class="s">"lugares"</span>: [
  { <span class="s">"nome"</span>: <span class="n">"Lisboa"</span>,
    <span class="s">"data"</span>: <span class="n">"9 de março"</span> },
  ... ],
  <span class="s">"rota"</span>: [ [-9.1, 38.7], ... ] }`;
  const req = ['Node', 'Playwright', 'Python', 'ffmpeg'].map((n, i) => chip(s, 830 + [0, 70, 180, 263][i], 440, n));
  return t => {
    cab(t, L('f1') - .2);
    const a = ap(t, L('f1') + .3, .5); p.style.opacity = a; p.style.transform = `scale(${.85 + .15 * a})`;
    fade(A.j, ap(t, L('f1') + D('f1') * .4)); digita(A.pre, arv, (t - L('f1') - D('f1') * .4) / (D('f1') * .6));
    fade(B.j, ap(t, L('f2'))); digita(B.pre, vj, (t - L('f2') - .2) / (D('f2') * .8));
    req.forEach((c, i) => fade(c, ap(t, L('f3') + i * .3)));
  };
});

shot('f4', 'fim', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(10px) brightness(.45)'; cv.style.transform = 'scale(1.08)';
  const b1 = botao(s, 380, 120, 'inscreva', 'Inscreva-se');
  const t1 = el(`<div style="position:absolute;left:630px;top:134px;font:500 italic 26px News;color:#eadfca">pra ver a próxima cena</div>`, s);
  const o = el(`<div class="opcao" style="left:380px;top:290px"><div class="l">?</div><div class="t">Que cena você quer ver<br>feita só com código?</div></div>`, s);
  const b2 = botao(s, 380, 450, 'comente', 'Comente');
  let feito = false;
  return t => {
    if (!feito) { desenha(cv, { t: 2, prog: 1 }); feito = true; }
    pop(b1, ap(t, L('f4') + .1, .35)); fade(t1, ap(t, L('f4') + .5));
    fade(o, ap(t, L('f4') + D('f4') * .4)); pop(b2, ap(t, L('f4') + D('f4') * .6, .35));
  };
});

shot('fim', FIM, (s) => {
  const lg = el(`<div class="logo"><svg width="74" height="74" viewBox="0 0 74 74"><rect x="2" y="2" width="70" height="70" rx="18" fill="#2a1d12" stroke="rgba(255,255,255,.15)"/>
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

(function () { const c = document.getElementById('fundo').getContext('2d'), r = rng(77); for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,220,170,${.04 + r() * .12})`; const s = r() < .9 ? 1.5 : 2.5; c.fillRect(r() * 1920, r() * 1080, s, s); } })();

window.PRONTO = Promise.all([...new Set(FOTOS)].map(src => new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => ok(); i.src = src; })));

const prog = document.getElementById('progresso'), selo = document.getElementById('selo');
const PARTES = ['p1', 'p2', 'p3', 'p4', 'p5'], NOMES = ['Por que um mapa', 'Papel e mar', 'Erros', 'A viagem', 'A mesa'];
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
  const cheias = [['b3', 'b5'], ['c1', 'c7'], ['c9', 'p3'], ['v1', 'p5'], ['m2', 'm7']];
  const dentro = t >= L('b1') - .15 && t < L('f1') - .15 && !PARTES.some(p => t >= L(p) - .15 && t < L(p) + D(p) + 1.2) && !cheias.some(([a, b]) => t >= L(a) - .15 && t < L(b) - .15);
  prog.style.opacity = dentro ? 1 : 0;
  let atual = -1; PARTES.forEach((p, i) => { if (t >= L(p) - .15) atual = i; });
  pills.forEach((p, i) => { p.className = i === atual ? 'on' : i < atual ? 'ok' : ''; p.textContent = (i < atual ? '✓ ' : '') + `${i + 1} · ${NOMES[i]}`; });
  selo.style.opacity = Math.min(clamp((t - L('p1')) / .5), clamp((L('f1') - .2 - t) / .4));
}
window.render = render;
window.DURACAO = FIM;
