// video.js — linha do tempo do vídeo "Como fazer um Short de bonequinho de palito com Claude Code".
// render(t) desenha o frame do segundo t. Cada shot começa e termina amarrado a uma fala do roteiro.
// As imagens em erros/ são renders reais desta produção, salvos no histórico da sessão.
// O Short aparece ao vivo dentro do celular (Short.draw), no mesmo tempo do Short final.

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
function tela(pai) { return el(`<canvas class="full" width="1920" height="1080"></canvas>`, pai); }
// cartão com uma cena do Palito ao vivo (qualquer proporção)
function cena(pai, x, y, w, h, leg) {
  const card = el(`<div class="card" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><canvas width="${Math.round(w * 1.5)}" height="${Math.round(h * 1.5)}"></canvas></div>`, pai);
  return { card, cv: card.querySelector('canvas'), leg: leg ? legenda(pai, x, y + h + 12, w, leg) : null, x, y, w, h };
}
const FOTOS = [];
function img(pai, x, y, w, h, src, leg, pos = 'center', tam = 'cover') {
  FOTOS.push(src);
  const card = el(`<div class="img" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background-image:url(${src});background-position:${pos};background-size:${tam}"></div>`, pai);
  return { card, leg: leg ? legenda(pai, x, y + h + 12, w, leg) : null, x, y, w, h };
}
function mostra(card, a) { fade(card.card, a); if (card.leg) fade(card.leg, a); }
function nota(pai, x, y, txt, sub, r = 2.5) { const n = el(`<div class="nota" style="left:${x}px;top:${y}px">${txt}${sub ? `<small>${sub}</small>` : ''}</div>`, pai); n.dataset.base = `rotate(${r}deg)`; return n; }
// celular com o Short ao vivo (tela 9:16)
function celular(pai, x, y, h) {
  const w = (h - 18) * 9 / 16 + 18;
  const c = el(`<div class="cel" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="ilha"></div><div class="tela"><canvas width="1080" height="1920"></canvas></div></div>`, pai);
  return { card: c, cv: c.querySelector('canvas'), x, y, w, h };
}
// chat: mensagens que entram uma a uma
function chat(pai, x, y, w, h, titulo) {
  const c = el(`<div class="chat" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="barra"><b></b>${titulo}</div><div class="corpo"></div></div>`, pai);
  return { c, corpo: c.querySelector('.corpo') };
}
const msg = (ch, quem, txt) => el(`<div class="msg ${quem === 'eu' ? 'eu' : 'cl'}"><span class="quem">${quem === 'eu' ? 'Descodificando' : 'Claude'}</span>${txt}</div>`, ch.corpo);
const ferr = (ch, txt) => el(`<div class="ferr"><i></i>${txt}</div>`, ch.corpo);
const perg = (ch, q, ops, sim) => el(`<div class="perg"><div class="q">${q}</div>${ops.map((o, i) => `<span class="op ${i === sim ? 'sim' : ''}">${o}</span>`).join('')}</div>`, ch.corpo);
function entra(n, a) { n.style.display = a > 0 ? '' : 'none'; n.style.opacity = a; n.style.transform = `translateY(${(1 - a) * 14}px)`; }

const pal = (cv, o) => Palito.draw(cv, o);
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
const P = Palito.POSES;
const SH = window.SHORT, SL = Object.fromEntries(SH.linhas.map(l => [l.id, l]));
const T_EQ = (SL.s3.palavras.find(p => /equipe/i.test(p[0])) || [0, SL.s3.start])[1] + 0.05;   // "A EQUIPE" na legenda

// ================================================================ GANCHO
shot(0, 'h3', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(7px) brightness(.5)'; cv.style.transform = 'scale(1.06)';
  const cel = celular(s, 470, 40, 640);
  const r = ['Desenho', 'Vídeo de IA', 'Banco de imagens'].map((n, i) => el(`<div class="riscado" style="left:64px;top:${230 + i * 60}px">${n}<b></b></div>`, s));
  const c1 = chip(s, 900, 300, 'a imagem: código do Claude Code', true);
  let fundo = -1;
  return t => {
    const tf = Math.floor(t * 2) / 2; if (tf !== fundo) { pal(cv, { cena: 'lab', t: 3 + tf, mariposaLab: false }); fundo = tf; }
    Short.draw(cel.cv, Math.min(t, SH.total));
    const a2 = ap(t, L('h2') - .1, .4);
    r.forEach((n, i) => { fade(n, a2 * ap(t, L('h2') + i * .7, .35)); n.querySelector('b').style.width = `${ap(t, L('h2') + .4 + i * .7, .3) * 112}%`; });
    fade(c1, ap(t, L('h2') + D('h2') * .7, .4));
  };
});
shot('h3', 'h4', (s) => {
  const cab = cabecalho(s, 'Feito com Claude Code', 'Como foi feito, <span class="hl">e os erros</span>');
  const A = img(s, 64, 170, 560, 315, 'erros/v1_lab_horizontal.jpg', 'a 1ª versão, exatamente como saiu');
  const B = cena(s, 656, 170, 560, 315, 'a versão final');
  const st = carimbo(s, 440, 160, 'Erro');
  const g = chip(s, 980, 530, 'o Short inteiro no fim', true);
  return t => {
    cab(t, L('h3') - .2); mostra(A, ap(t, L('h3') + .3)); mostra(B, ap(t, L('h3') + .8));
    pal(B.cv, { cena: 'lab', t });
    st(t, L('h3') + D('h3') * .35); fade(g, ap(t, L('h3') + D('h3') * .7));
  };
});
shot('h4', 'p1', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(9px) brightness(.45)'; cv.style.transform = 'scale(1.08)';
  const q = el(`<div class="pergunta">Esse vídeo deu trabalho</div>`, s);
  const b1 = botao(s, 380, 300, 'like', 'Like'), b2 = botao(s, 620, 300, 'inscreva', 'Inscreva-se');
  const tx = el(`<div style="position:absolute;left:0;right:0;top:420px;text-align:center;font:500 italic 26px News;color:#eadfca">ajuda o canal a continuar</div>`, s);
  let feito = false;
  return t => {
    if (!feito) { pal(cv, { cena: 'retrato', t: 1 }); feito = true; }
    fade(q, ap(t, L('h4'), .4)); pop(b1, ap(t, L('h4') + D('h4') * .35, .35)); pop(b2, ap(t, L('h4') + D('h4') * .5, .35)); fade(tx, ap(t, L('h4') + D('h4') * .75));
  };
});

// ================================================================ PARTE 1: o pedido
parteCard('p1', 1, 'O pedido');
shot('a1', 'a5', (s) => {
  const cab = cabecalho(s, 'Parte 1 · o pedido', 'Tudo começou <span class="hl">com uma mensagem</span>');
  const ch = chat(s, 64, 128, 800, 524, 'conversa com o Claude Code');
  const m1 = msg(ch, 'eu', 'Quero um vídeo que ensine a criar Shorts com um bonequinho de palito, mostrando o passo a passo de como um Short nesse estilo é feito.');
  const q1 = perg(ch, 'O que eu entrego?', ['Vídeo explicando + o Short pronto', 'Só o vídeo explicando', 'Só o Short']);
  const q2 = perg(ch, 'Qual o tema do Short de exemplo?', ['História em 60 segundos', 'Curiosidade / "E se..."', 'Historinha engraçada', 'Programação / IA']);
  const m2 = msg(ch, 'eu', '<b>Formato:</b> o vídeo explicando e o Short pronto. Mostre o processo inteiro, do pedido até o Short final, com os prompts.<br><b>Tema:</b> programação. Escolha uma história boa para a demonstração.<br>Dessa vez, sem skill grátis.');
  const n1 = nota(s, 900, 200, '2 perguntas antes de fazer', 'formato e tema');
  const n2 = nota(s, 900, 400, 'sem skill grátis', 'dessa vez', -2);
  return t => {
    cab(t, L('a1') - .2);
    entra(m1, ap(t, L('a1') + .3, .4));
    entra(q1, ap(t, L('a3') + D('a3') * .35, .4)); entra(q2, ap(t, L('a3') + D('a3') * .6, .4));
    const esc = t > L('a4') + D('a4') * .25; q1.querySelectorAll('.op')[0].className = 'op' + (esc ? ' sim' : ''); q2.querySelectorAll('.op')[3].className = 'op' + (esc ? ' sim' : '');
    entra(m2, ap(t, L('a4') + .2, .4));
    fade(n1, ap(t, L('a3') + D('a3') * .5)); fade(n2, ap(t, L('a4') + D('a4') * .5));
  };
});
shot('a5', 'p2', (s) => {
  const cab = cabecalho(s, 'Parte 1 · o pedido', 'O tema: <span class="hl">o primeiro bug</span>');
  const ti = el(`<div style="position:absolute;left:64px;top:150px;font:600 italic 30px News;color:#f2ede3">"O primeiro bug de computador era um inseto de verdade"</div>`, s);
  const A = cena(s, 64, 240, 360, 203, 'uma máquina'), B = cena(s, 460, 240, 360, 203, 'uma mariposa'), C = cena(s, 856, 240, 360, 203, 'um caderno');
  const v = chip(s, 64, 520, 'e uma virada no final', true);
  return t => {
    cab(t, L('a5') - .2); fade(ti, ap(t, L('a5') + .6));
    const a = L('a6');
    mostra(A, ap(t, a + D('a6') * .2)); mostra(B, ap(t, a + D('a6') * .35)); mostra(C, ap(t, a + D('a6') * .5));
    if (t > a) { pal(A.cv, { cena: 'lab', t, mariposaLab: false, cam: [100, 300, 1800] }); pal(B.cv, { cena: 'retrato', t, ms: 1.6 }); pal(C.cv, { cena: 'caderno', t }); }
    fade(v, ap(t, a + D('a6') * .78));
  };
});

// ================================================================ PARTE 2: os fatos
parteCard('p2', 2, 'Os fatos');
shot('b1', 'b2', (s) => {
  const cab = cabecalho(s, 'Parte 2 · os fatos', 'Antes de desenhar, <span class="hl">pesquisar</span>');
  const ch = chat(s, 64, 150, 900, 420, 'conversa com o Claude Code');
  const f = ['Pesquisou: Harvard Mark II moth 1947 logbook "First actual case of bug being found"…', 'Pesquisou: Edison 1878 letter "bug" defect term origin before 1947 Grace Hopper', 'Pesquisou: 1947 Mark II operators traced an error to a moth trapped in a relay…'].map(x => ferr(ch, x));
  const m = msg(ch, 'cl', 'Fatos confirmados com fontes confiáveis. O detalhe "relé 70, painel F" veio de uma fonte fraca, então fica de fora.');
  return t => { cab(t, L('b1') - .2); f.forEach((n, i) => entra(n, ap(t, L('b1') + D('b1') * (.3 + i * .18), .3))); entra(m, ap(t, E('b1') - .2, .4)); };
});
shot('b2', 'b4', (s) => {
  const cab = cabecalho(s, 'Parte 2 · os fatos', 'O que <span class="hl">aconteceu</span>');
  const C = cena(s, 700, 140, 516, 290);
  const fs = [['1947', 'Harvard, o computador Mark II'], ['mariposa', 'presa num relé da máquina'], ['fita', 'colada no caderno de registro']].map(([n, d], i) => el(`<div class="fato" style="left:64px;top:${150 + i * 120}px"><div class="n">${n}</div><div class="d">${d}</div></div>`, s));
  const s1 = el(`<div class="fonte" style="left:700px;top:470px">Smithsonian<small>guarda o caderno · objeto nmah_334663</small></div>`, s);
  const s2 = el(`<div class="fonte" style="left:700px;top:550px">Computer History Museum<small>a data: 9 de setembro de 1947</small></div>`, s);
  return t => {
    cab(t, L('b2') - .2); fs.forEach((n, i) => fade(n, ap(t, L('b2') + D('b2') * (.1 + i * .3)))); mostra(C, ap(t, L('b2') + .4)); pal(C.cv, { cena: 'caderno', t });
    fade(s1, ap(t, L('b3') + .2)); fade(s2, ap(t, L('b3') + D('b3') * .5));
  };
});
shot('b4', 'b5', (s) => {
  const cab = cabecalho(s, 'Parte 2 · os fatos', 'O que <span class="hl">ficou de fora</span>');
  const f = el(`<div class="fato" style="left:400px;top:230px;width:480px"><div class="n">relé nº ? · painel ?</div><div class="d">o número exato do relé e do painel</div></div>`, s);
  const c = chip(s, 430, 380, 'fonte: um site fraco');
  const st = carimbo(s, 720, 370, 'Fora');
  return t => { cab(t, L('b4') - .2); fade(f, ap(t, L('b4') + D('b4') * .2)); fade(c, ap(t, L('b4') + D('b4') * .55)); st(t, L('b4') + D('b4') * .6); };
});
shot('b5', 'b7', (s) => {
  const cab = cabecalho(s, 'Parte 2 · os fatos', 'A <span class="hl">pegadinha</span>');
  const q = el(`<div class="fato" style="left:64px;top:170px;width:520px"><div class="n">"Foi a Grace Hopper"?</div><div class="d">é assim que muita gente conta a história</div></div>`, s);
  const r = el(`<div class="fonte" style="left:64px;top:340px;font-size:20px">Smithsonian: o caderno provavelmente não era dela<small>ela e a equipe do Mark II ajudaram a deixar o termo famoso</small></div>`, s);
  const n = nota(s, 700, 220, 'o Short não diz que foi ela', 'só diz "a equipe"', -2);
  const cel = celular(s, 1000, 120, 470);
  return t => { cab(t, L('b5') - .2); fade(q, ap(t, L('b5') + .4)); fade(r, ap(t, L('b5') + D('b5') * .55)); fade(n, ap(t, L('b6') + .2)); fade(cel.card, ap(t, L('b6'))); Short.draw(cel.cv, T_EQ + Math.min(1.2, Math.max(0, t - L('b6')) * .5)); };
});
shot('b7', 'p3', (s) => {
  const cv = tela(s);
  const c1 = chip(s, 64, 60, '1878 · cartas do Thomas Edison', true), c2 = chip(s, 64, 104, 'bug = defeito, gíria de engenheiro');
  const c3 = el(`<div class="pergunta" style="top:600px">a virada do final do Short</div>`, s);
  return t => { const u = (t - L('b7')) / D('b7'); pal(cv, { cena: 'carta', t, circulo: ease((u - .15) / .4) }); fade(c1, ap(t, L('b7') + .3)); fade(c2, ap(t, L('b7') + D('b7') * .35)); fade(c3, ap(t, L('b7') + D('b7') * .72)); };
});

// ================================================================ PARTE 3: o bonequinho
parteCard('p3', 3, 'O bonequinho');
function esqueleto(cv, pose, t, rotulos) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height; Palito.tempo(t);
  c.drawImage(Palito.papel(W, H, [236, 226, 204], 21), 0, 0);
  const m = Palito.boneco(c, { pose, x: W * .5, y: H * .52, s: H / 560, f: 1, t, seed: 3, olhos: 'normal', boca: 'reta', resp: true });
  if (rotulos > 0) { c.save(); c.globalAlpha = rotulos; c.fillStyle = '#f68c28'; c.strokeStyle = '#1c1915'; c.lineWidth = 3;
    const U = 110 * H / 560, hip = [W * .5, H * .52];
    const pts = [hip, m.ombro, m.mT, m.mF, [m.cabeca[0], m.cabeca[1] + m.R]];
    for (const [x, y] of pts) { c.beginPath(); c.arc(x, y, 11, 0, Math.PI * 2); c.fill(); c.stroke(); } c.restore(); }
}
shot('d1', 'd3', (s) => {
  const cab = cabecalho(s, 'Parte 3 · o bonequinho', 'Um <span class="hl">esqueleto</span> de palito');
  const A = cena(s, 64, 140, 440, 480);
  const j = janela(s, 560, 140, 656, 300, 'palito.js · POSES');
  const cod = `<span class="k">// [ombro, cotovelo] e [quadril, joelho], em radianos</span>
aponta: { aF: [<span class="n">2.05</span>, <span class="n">0.05</span>], pT: [<span class="n">0.12</span>, <span class="n">0</span>], ... },
coca:   { aF: [<span class="n">2.5</span>, <span class="n">2.35</span>], ... },
susto:  { aT: [<span class="n">2.6</span>, <span class="n">0.35</span>], aF: [<span class="n">2.7</span>, <span class="n">0.3</span>], ... },`;
  const cs = ['quadril', 'pescoço', '4 membros × 2 partes'].map((x, i) => chip(s, 560, 200 + i * 60, x, i === 2));
  const nomes = ['aponta', 'coca', 'susto'], tag = chip(s, 80, 156, '', true);
  return t => {
    cab(t, L('d1') - .2); mostra(A, ap(t, L('d1') + .2));
    const k = Math.floor(clamp((t - L('d2') - D('d2') * .3) / (D('d2') * .7 / 3), -1, 2.99));
    const pose = k < 0 ? P.pe : P[nomes[k]]; tag.textContent = k < 0 ? 'em pé' : nomes[k]; fade(tag, ap(t, L('d1') + .4));
    esqueleto(A.cv, pose, t, k < 0 ? ap(t, L('d1') + D('d1') * .3) : 0);
    cs.forEach((c, i) => fade(c, ap(t, L('d1') + D('d1') * (.3 + i * .22)) * (1 - ap(t, L('d2'), .3))));
    fade(j.j, ap(t, L('d2'))); digita(j.pre, cod, (t - L('d2') - .2) / (D('d2') * .7));
  };
});
shot('d3', 'd4', (s) => {
  const cab = cabecalho(s, 'Parte 3 · o bonequinho', 'De uma pose <span class="hl">pra outra</span>');
  const A = cena(s, 64, 140, 440, 480);
  const j = janela(s, 560, 140, 656, 160, 'palito.js');
  const cod = `misturaPose(pe, susto, k)   <span class="k">// k vai de 0 a 1</span>`;
  const bar = el(`<div style="position:absolute;left:560px;top:340px;width:656px;height:14px;border-radius:7px;background:rgba(255,255,255,.1)"><div style="height:100%;width:0;border-radius:7px;background:var(--ambar)"></div></div>`, s), bi = bar.firstChild;
  const kk = el(`<div class="contador" style="left:560px;top:380px">0,00<small>k</small></div>`, s);
  return t => {
    cab(t, L('d3') - .2); mostra(A, ap(t, L('d3') + .2)); fade(j.j, ap(t, L('d3') + .3)); digita(j.pre, cod, (t - L('d3') - .3) / 1.2);
    const k = inOut((((t - L('d3') - .8) / 1.8) % 2 + 2) % 2 > 1 ? 2 - (((t - L('d3') - .8) / 1.8) % 2) : (((t - L('d3') - .8) / 1.8) % 2));
    esqueleto(A.cv, Palito.misturaPose(P.pe, P.susto, t < L('d3') + .8 ? 0 : k), t, 0);
    bi.style.width = `${(t < L('d3') + .8 ? 0 : k) * 100}%`; fade(bar, ap(t, L('d3') + .6)); fade(kk, ap(t, L('d3') + .6)); kk.firstChild.textContent = (t < L('d3') + .8 ? 0 : k).toFixed(2).replace('.', ',');
  };
});
shot('d4', 'd5', (s) => {
  const cab = cabecalho(s, 'Parte 3 · o bonequinho', 'O traço que <span class="hl">treme</span>');
  const C = [0, 1, 2].map(i => cena(s, 64 + i * 390, 140, 360, 320, `quadro ${i + 1} · t = ${(i / 8).toFixed(3).replace('.', ',')} s`));
  const j = janela(s, 64, 515, 1152, 92, 'palito.js');
  const cod = `BT = Math.floor(t * <span class="n">8</span>)   <span class="k">// a fervura do traço muda 8 vezes por segundo</span>`;
  return t => {
    cab(t, L('d4') - .2);
    C.forEach((c, i) => { mostra(c, ap(t, L('d4') + .2 + i * .25)); esqueleto(c.cv, P.aponta, i / 8 + 0.001, 0); });
    fade(j.j, ap(t, L('d4') + D('d4') * .45)); digita(j.pre, cod, (t - L('d4') - D('d4') * .45) / 1.2);
  };
});
shot('d5', 'p4', (s) => {
  const cab = cabecalho(s, 'Parte 3 · o bonequinho', 'Olhos, boca e <span class="hl">emoção</span>');
  const EX = [['normal', 'normal', 'reta'], ['triste', 'normal', 'triste'], ['susto', 'surpreso', 'o'], ['sorriso', 'normal', 'sorriso']];
  const C = EX.map((e, i) => cena(s, 64 + i * 292, 160, 268, 300, e[0]));
  const c1 = chip(s, 64, 520, 'piscam sozinhos, cada um no seu tempo'), c2 = chip(s, 420, 520, 'o tronco balança: respiração', true);
  return t => {
    cab(t, L('d5') - .2);
    Palito.tempo(t); C.forEach((c, i) => { const a = ap(t, (i === 0 ? L('d5') + .2 : L('d6') + i * D('d6') * .2)); mostra(c, a); if (a <= 0) return;
      const cx = c.cv.getContext('2d'), W = c.cv.width, H = c.cv.height; cx.drawImage(Palito.papel(W, H, [236, 226, 204], 21), 0, 0);
      const sb = 1.55, U = 110 * sb;
      Palito.boneco(cx, { pose: P.pe, x: W / 2, y: H * .44 + U * 1.35, s: sb, f: 1, t: t + i * .9, seed: 3 + i, olhos: EX[i][1], boca: EX[i][2], resp: true }); });
    fade(c1, ap(t, L('d5') + D('d5') * .2)); fade(c2, ap(t, L('d5') + D('d5') * .6));
  };
});

// ================================================================ PARTE 4: cenário e erros
parteCard('p4', 4, 'O cenário e os erros');
shot('e1', 'e3', (s) => {
  const cv = tela(s);
  const R = [['1 · parede', 230, 60], ['2 · armários do fundo, na névoa', 40, 270], ['3 · o Mark II', 860, 300], ['4 · chão', 900, 662], ['5 · bonecos', 600, 560], ['6 · cabos fora de foco', 60, 676]].map(([x, l, tp], i) => rot(s, l, tp, x, i === 2));
  const ti = el(`<div class="pergunta">Cena rica: ela vai na capa</div>`, s);
  return t => { pal(cv, { cena: 'lab', t }); fade(ti, ap(t, L('e1') + .2) * (1 - ap(t, L('e2'), .3)));
    R.forEach((r, i) => fade(r, ap(t, L('e2') + i * D('e2') / 6.5, .3))); };
});
shot('e3', 'e4', (s) => {
  const cv = tela(s);
  const c1 = chip(s, 64, 60, 'cada contato abre e fecha', true), c2 = chip(s, 64, 104, 'luzes, cada uma no seu ritmo');
  return t => { pal(cv, { cena: 'painel', t, pinca: -1, ms: 0.001 }); fade(c1, ap(t, L('e3') + .3)); fade(c2, ap(t, L('e3') + D('e3') * .5)); };
});
shot('e4', 'e5', (s) => {
  const cab = cabecalho(s, 'Parte 4 · o cenário', 'Uma <span class="hl">única luz</span>');
  const A = cena(s, 64, 150, 560, 315, 'sem a lâmpada'), B = cena(s, 656, 150, 560, 315, 'com a lâmpada');
  const Z = cena(s, 900, 505, 316, 160); const zl = chip(s, 910, 515, 'fio de luz na borda', true);
  return t => { cab(t, L('e4') - .2); mostra(A, ap(t, L('e4') + .2)); mostra(B, ap(t, L('e4') + D('e4') * .3));
    pal(A.cv, { cena: 'lab', t, semLuz: true, cam: [0, 160, 2000] }); pal(B.cv, { cena: 'lab', t, cam: [0, 160, 2000] });
    const a = ap(t, L('e4') + D('e4') * .7); mostra(Z, a); fade(zl, a); if (a > 0) pal(Z.cv, { cena: 'lab', t, cam: [1095, 800, 260] }); };
});
shot('e5', 'e8', (s) => {
  const cab = cabecalho(s, 'Parte 4 · os erros', 'A <span class="hl">primeira versão</span>');
  const A = img(s, 64, 150, 1152 * .62, 1152 * .62 * 960 / 1620, 'erros/v1_tres_cenas.jpg', 'a 1ª versão das três cenas, exatamente como saiu');
  const st = carimbo(s, 600, 140, 'Erro');
  const it = ['sala clara e chapada', 'luzes dos relés: manchas enormes', 'braços pintados de laranja', 'mariposa em cima da frase'].map((x, i) => chip(s, 820, 200 + i * 60, x, i === 3));
  return t => { cab(t, L('e5') - .2); mostra(A, ap(t, L('e5') + .2)); st(t, L('e5') + D('e5') * .5);
    it.slice(0, 3).forEach((c, i) => fade(c, ap(t, L('e6') + D('e6') * (.05 + i * .3)))); fade(it[3], ap(t, L('e7') + .2)); };
});
shot('e8', 'e9', (s) => {
  const cab = cabecalho(s, 'Parte 4 · os erros', 'O <span class="hl">conserto</span>');
  const A = img(s, 64, 150, 560, 315, 'erros/v1_lab_horizontal.jpg', 'antes'); const B = cena(s, 656, 150, 560, 315, 'depois');
  const it = ['sala mais escura', 'menos luzes, e menores', 'fio de luz fino, só na borda'].map((x, i) => chip(s, 64 + i * 260, 540, x, true));
  return t => { cab(t, L('e8') - .2); mostra(A, ap(t, L('e8') + .1)); mostra(B, ap(t, L('e8') + .4)); pal(B.cv, { cena: 'lab', t, cam: [0, 160, 2000] }); it.forEach((c, i) => fade(c, ap(t, L('e8') + D('e8') * (.3 + i * .22)))); };
});
shot('e9', 'e10', (s) => {
  const cab = cabecalho(s, 'Parte 4 · os erros', 'Mais <span class="hl">dois erros</span>');
  const A = img(s, 64, 150, 720, 405, 'erros/v3_lab_e_retrato.jpg', 'versão deitada: bonecos cortados no ombro', 'top left', `${720 * 1685 / 1280}px auto`);
  const B = img(s, 840, 150, 240, 427, 'erros/linhas_na_cabeca.jpg', 'o fio de luz por cima da cabeça');
  const s1 = carimbo(s, 520, 160, 'Erro'), s2 = carimbo(s, 990, 160, 'Erro', 6);
  return t => { cab(t, L('e9') - .2); mostra(A, ap(t, L('e9') + .3)); s1(t, L('e9') + D('e9') * .35); mostra(B, ap(t, L('e9') + D('e9') * .5)); s2(t, L('e9') + D('e9') * .8); };
});
shot('e10', 'p5', (s) => {
  const cab = cabecalho(s, 'Parte 4 · os erros', 'Renderiza, <span class="hl">olha, corrige</span>');
  const A = img(s, 64, 150, 760, 430, 'erros/capas_opcoes.jpg', 'as 4 opções de capa que eu recebi');
  const pass = ['renderiza', 'olha cada quadro', 'corrige'].map((x, i) => el(`<div class="fato" style="left:870px;top:${160 + i * 120}px;width:330px"><div class="n">${i + 1}</div><div class="d">${x}</div></div>`, s));
  return t => { cab(t, L('e10') - .2); pass.forEach((p, i) => fade(p, ap(t, L('e10') + D('e10') * (.15 + i * .2)))); mostra(A, ap(t, L('e10') + D('e10') * .75)); };
});

// ================================================================ PARTE 5: montando o Short
parteCard('p5', 5, 'Montando o Short');
shot('g1', 'g3', (s) => {
  const cab = cabecalho(s, 'Parte 5 · montando', 'Primeiro, <span class="hl">a voz</span>');
  const cv = el(`<canvas style="position:absolute;left:64px;top:330px;width:1152px;height:160px" width="1728" height="240"></canvas>`, s);
  const ks = [['10', 'frases curtas'], ['140', 'palavras'], ['1', 'pedido ao Gemini (voz Rami)'], ['48 s', 'de voz']].map(([n, d], i) => el(`<div class="fato" style="left:${64 + i * 292}px;top:150px;width:270px"><div class="n">${n}</div><div class="d">${d}</div></div>`, s));
  return t => {
    cab(t, L('g1') - .2); ks.forEach((k, i) => fade(k, ap(t, (i < 2 ? L('g1') + D('g1') * (.4 + i * .25) : L('g2') + D('g2') * (.2 + (i - 2) * .45)))));
    const a = ap(t, L('g1') + .5); cv.style.opacity = a; const c = cv.getContext('2d'); c.clearRect(0, 0, 1728, 240);
    const pk = window.ONDA.pk, n = pk.length, k = clamp((t - L('g1') - .5) / (E('g2') - L('g1') - .5));
    for (let i = 0; i < n; i++) { const h = pk[i] * 220; c.fillStyle = i / n < k ? '#e9a23b' : 'rgba(255,255,255,.18)'; c.fillRect(i * 1728 / n, 120 - h / 2, 1728 / n - 1.5, h); }
  };
});
shot('g3', 'g4', (s) => {
  const cab = cabecalho(s, 'Parte 5 · montando', 'O tempo de <span class="hl">cada palavra</span>');
  const j = janela(s, 64, 150, 640, 440, 'legendas.js (s3)');
  const pw = SL.s3.palavras.slice(0, 10).map(([w, tt]) => `  [<span class="s">"${w}"</span>, <span class="n">${tt.toFixed(2)}</span>],`).join('\n');
  const cel = celular(s, 820, 80, 560);
  return t => { cab(t, L('g3') - .2); fade(j.j, ap(t, L('g3') + .3)); digita(j.pre, `<span class="k">// [palavra, segundo em que ela é dita]</span>\n` + pw, (t - L('g3') - .5) / (D('g3') * .7));
    fade(cel.card, ap(t, L('g3') + .6)); Short.draw(cel.cv, SL.s3.start + ((t - L('g3')) % 5)); };
});
shot('g4', 'g5', (s) => {
  const cab = cabecalho(s, 'Parte 5 · montando', 'A <span class="hl">legenda</span>');
  const cel = celular(s, 470, 60, 620);
  const n = [['até 3 palavras por vez', 120, 230], ['a palavra dita cresce', 120, 330], ['importantes em laranja', 830, 280]].map(([x, l, tp], i) => chip(s, l, tp, x, i === 2));
  return t => { cab(t, L('g4') - .2); fade(cel.card, ap(t, L('g4') + .2)); Short.draw(cel.cv, SL.s1.start + (t - L('g4'))); n.forEach((c, i) => fade(c, ap(t, L('g4') + D('g4') * (.15 + i * .27)))); };
});
shot('g5', 'g6', (s) => {
  const cab = cabecalho(s, 'Parte 5 · os erros', 'As palavras <span class="hl">grudaram</span>');
  const A = img(s, 64, 150, 520, 300, 'erros/legenda_grudada_2.jpg', 'antes: "UMBICHOMESMO", "COMA MARIPOSA"', '-1300px -130px', '2600px auto');
  const B = cena(s, 696, 150, 520, 300, 'depois: o Short final');
  const tw = (id, re) => { const w = SL[id].palavras.find(p => re.test(p[0])); return (w ? w[1] : SL[id].start) + 0.08; };
  let feito = false;
  const st = carimbo(s, 420, 140, 'Erro');
  const j = janela(s, 64, 512, 1152, 92, 'short.js');
  return t => { cab(t, L('g5') - .2); mostra(A, ap(t, L('g5') + .2)); st(t, L('g5') + D('g5') * .3); mostra(B, ap(t, L('g5') + D('g5') * .55));
    if (!feito) { const F = document.createElement('canvas'); F.width = 1080; F.height = 1920; const c = B.cv.getContext('2d'), w = B.cv.width / 2, h = B.cv.height;
      [tw('s8', /mesmo/i), tw('s9', /mariposa/i)].forEach((tt, i) => { Short.draw(F, tt); c.drawImage(F, 0, 541, 1080, 1245, i * w, 0, w, h); }); feito = true; }
    fade(j.j, ap(t, L('g5') + D('g5') * .6)); digita(j.pre, `x += largura * escala + <span class="n">espaço</span>   <span class="k">// espaço fixo: 30% do tamanho da letra</span>`, (t - L('g5') - D('g5') * .6) / 1.2); };
});
shot('g6', 'g7', (s) => {
  const cab = cabecalho(s, 'Parte 5 · montando', 'Um plano <span class="hl">por frase</span>');
  const C = SH.linhas.map((l, i) => { const c = el(`<div class="card" style="left:${64 + (i % 5) * 260}px;top:${140 + Math.floor(i / 5) * 252}px;width:112px;height:199px"><canvas width="270" height="480"></canvas></div>`, s); return c; });
  const F = document.createElement('canvas'); F.width = 1080; F.height = 1920; let feito = false;
  const rots = SH.linhas.map((l, i) => el(`<div class="legenda" style="left:${64 + (i % 5) * 260}px;top:${345 + Math.floor(i / 5) * 252}px;width:112px">${l.id}</div>`, s));
  return t => { cab(t, L('g6') - .2);
    if (!feito) { SH.linhas.forEach((l, i) => { Short.draw(F, l.start + l.dur * .6); C[i].querySelector('canvas').getContext('2d').drawImage(F, 0, 0, 270, 480); }); feito = true; }
    C.forEach((c, i) => { fade(c, ap(t, L('g6') + i * .25, .3)); fade(rots[i], ap(t, L('g6') + i * .25, .3)); }); };
});
shot('g7', 'f1', (s) => {
  const cab = cabecalho(s, 'Parte 5 · montando', 'O som, <span class="hl">feito em código</span>');
  const tot = SH.total, X = x => 200 + x / tot * 1000;
  const p3 = SL.s3, p4 = SL.s4, p6 = SL.s6, p10 = SL.s10;
  const faixas = [['voz', [[SH.linhas[0].start, SH.linhas[SH.linhas.length - 1].fim]], '#f2ede3'], ['música', [[0, tot]], '#8a92a6'],
    ['cliques', [[p3.start + 3.5, p3.start + p3.dur]], '#e9a23b'], ['alarme', [[p4.start + 1.2, p4.start + 2.1]], '#e0604f'],
    ['fita', [[p6.start + 2.4, p6.start + 2.9]], '#9ad6a4'], ['asas', [[p10.start + 2.9, p10.start + 4.6]], '#d9bf93']];
  const linhas = faixas.map(([n, seg, c], i) => { const y = 170 + i * 66; const nm = el(`<div class="nome-pista" style="left:64px;top:${y + 7}px">${n}</div>`, s);
    const ps = seg.map(([a, b]) => el(`<div class="pista" style="left:${X(a)}px;top:${y}px;width:${Math.max(10, X(b) - X(a))}px;background:${c}"></div>`, s)); return [nm, ps]; });
  const cab2 = el(`<div class="legenda" style="left:200px;top:580px;width:1000px">0 s ─────────────────────── linha do tempo do Short ─────────────────────── ${tot.toFixed(0)} s</div>`, s);
  return t => { cab(t, L('g7') - .2); linhas.forEach(([nm, ps], i) => { const a = ap(t, L('g7') + D('g7') * (.05 + i * .13)); fade(nm, a); ps.forEach(p => { p.style.opacity = a; p.style.clipPath = `inset(0 ${(1 - a) * 100}% 0 0)`; }); }); fade(cab2, ap(t, L('g7') + .4)); };
});

// ================================================================ FINAL: o Short inteiro
const T0S = () => E('f1') + 0.3;            // o Short começa aqui (o áudio dele entra no mesmo segundo)
shot('f1', 'f2', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(10px) brightness(.4)'; cv.style.transform = 'scale(1.08)';
  const cel = celular(s, 455, 16, 688);
  const ti = el(`<div class="pergunta">O Short inteiro</div>`, s);
  let fundo = false;
  return t => { if (!fundo) { pal(cv, { cena: 'lab', t: 2, cam: [0, 160, 2000] }); fundo = true; }
    fade(ti, ap(t, L('f1') + .2) * (1 - ap(t, T0S() + 2, .5)));
    const ts = t - T0S(); Short.draw(cel.cv, clamp(ts, 0.3, SH.total + 0.25)); };
});
shot('f2', 'fim', (s) => {
  const cv = tela(s); cv.style.filter = 'blur(10px) brightness(.45)'; cv.style.transform = 'scale(1.08)';
  const b1 = botao(s, 380, 120, 'inscreva', 'Inscreva-se');
  const t1 = el(`<div style="position:absolute;left:672px;top:136px;font:500 italic 26px News;color:#eadfca">pra ver a próxima cena</div>`, s);
  const o = el(`<div class="opcao" style="left:380px;top:290px"><div class="l">?</div><div class="t">Que cena você quer ver<br>feita só com código?</div></div>`, s);
  const b2 = botao(s, 380, 450, 'comente', 'Comente');
  let feito = false;
  return t => { if (!feito) { pal(cv, { cena: 'retrato', t: 1, w: 1920 }); feito = true; }
    pop(b1, ap(t, L('f2') + .1, .35)); fade(t1, ap(t, L('f2') + .5)); fade(o, ap(t, L('f2') + D('f2') * .4)); pop(b2, ap(t, L('f2') + D('f2') * .6, .35)); };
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

(function () { const c = document.getElementById('fundo').getContext('2d'); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,220,170,${.04 + r() * .12})`; const z = r() < .9 ? 1.5 : 2.5; c.fillRect(r() * 1920, r() * 1080, z, z); } })();

window.PRONTO = Promise.all(['900 40px Sans', '800 40px Sans', '600 40px Mao', '700 40px Mao', '600 40px Mono', '500 40px News'].map(f => document.fonts.load(f)).concat([...new Set(FOTOS)].map(src => new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => ok(); i.src = src; }))));

const prog = document.getElementById('progresso');
const PARTES = ['p1', 'p2', 'p3', 'p4', 'p5'], NOMES = ['O pedido', 'Os fatos', 'O bonequinho', 'Cenário e erros', 'Montando o Short'];
prog.innerHTML = NOMES.map((n, i) => `<span>${i + 1} · ${n}</span>`).join('');
const pills = [...prog.children];
const FX = 0.35;
function render(t) {
  for (const sh of SHOTS) {
    const a = Math.min(clamp((t - sh.t0) / FX + (sh.t0 === 0 ? 1 : 0)), clamp((sh.t1 - t) / 0.2));
    if (a <= 0) { sh.el.style.display = 'none'; continue; }
    sh.el.style.display = 'block'; sh.el.style.opacity = a; sh.up(t);
  }
  const cheias = [['b7', 'p3'], ['e1', 'e4']];
  const dentro = t >= L('a1') - .15 && t < L('f1') - .15 && !PARTES.some(p => t >= L(p) - .15 && t < L(p) + D(p) + 1.2) && !cheias.some(([a, b]) => t >= L(a) - .15 && t < L(b) - .15);
  prog.style.opacity = dentro ? 1 : 0;
  let atual = -1; PARTES.forEach((p, i) => { if (t >= L(p) - .15) atual = i; });
  pills.forEach((p, i) => { p.className = i === atual ? 'on' : i < atual ? 'ok' : ''; p.textContent = (i < atual ? '✓ ' : '') + `${i + 1} · ${NOMES[i]}`; });
}
window.render = render;
window.DURACAO = FIM;
window.INICIO_DO_SHORT = T0S;
