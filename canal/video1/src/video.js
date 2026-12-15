// video.js — linha do tempo do vídeo "Como fazer um céu noturno de anime com Claude Code".
// render(t) desenha o frame do segundo t. Cada shot começa e termina amarrado a uma fala do roteiro.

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

function el(html, pai) { const d = document.createElement('div'); d.innerHTML = html.trim(); const n = d.firstChild; if (pai) pai.appendChild(n); return n; }
function canvasCard(pai, x, y, w, h, legenda) {
  const c = el(`<div class="card" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><canvas width="${Math.round(w * 1.5)}" height="${Math.round(h * 1.5)}"></canvas></div>`, pai);
  const leg = legenda ? el(`<div class="legenda" style="left:${x}px;top:${y + h + 12}px;width:${w}px">${legenda}</div>`, pai) : null;
  return { card: c, cv: c.querySelector('canvas'), leg };
}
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
function minis(pai, x, y, itens) {
  return itens.map(([nome, sub, cor], i) => el(`<div class="mini" style="left:${x}px;top:${y + i * 94}px"><div class="num">${i + 1}</div><div><div class="nome">${nome}</div><div class="sub">${sub}</div></div>${cor ? `<div class="bola" style="background:${cor}"></div>` : ''}</div>`, pai));
}
function tela(pai, origem) { const c = el(`<canvas class="full" width="1920" height="1080"></canvas>`, pai); if (origem) c.style.transformOrigin = origem; return c; }
const NOITE = (o) => Object.assign({ lake: 'ripple', fireflies: 1, aurora: 1 }, o);
const SEM = { aurora: 0, fireflies: 0 };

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
  const n = el(`<div style="position:absolute;left:64px;top:40px;display:flex;align-items:baseline;gap:14px;text-shadow:0 4px 30px rgba(0,0,0,.6)"><span style="font:500 96px/1 News">3.000</span><span style="font:500 38px News">estrelas</span></div>`, s);
  return t => {
    cv.style.transform = `scale(${1.0 + 0.006 * t})`;
    Noite.draw(cv, NOITE({ t: t + 20, cam: 0.12, shooting: [L('h2') + 20.6] }));
    fade(n, ap(t, L('h3'), .6) * (1 - ap(t, E('h3') + .3, .4)));
  };
});

shot('h4', 'h5', (s) => {
  const r = ['Blender', 'After Effects', 'Vídeo de IA'].map((n, i) => el(`<div class="riscado" style="left:64px;top:${150 + i * 56}px">${n}<b></b></div>`, s));
  const txt = el(`<div style="position:absolute;left:64px;top:360px;font:600 36px/1.15 News;width:370px">Quem escreveu cada linha: <span class="hl">Claude Code</span></div>`, s);
  const sub = el(`<div style="position:absolute;left:64px;top:452px;font:400 13px Mono;color:#7d8599;letter-spacing:.12em">E O MÉTODO INTEIRO</div>`, s);
  const { cv, card } = canvasCard(s, 470, 120, 746, 420, 'a mesma cena, camada por camada');
  return t => {
    const t0 = L('h4') - 0.2, u = t - t0;
    r.forEach((n, i) => { fade(n, ap(t, t0 + i * .12, .35)); n.querySelector('b').style.width = `${ap(t, t0 + .4 + i * .3, .3) * 112}%`; });
    fade(txt, ap(t, t0 + 1.0)); hl(txt, ap(t, t0 + 1.8, .6)); fade(sub, ap(t, L('h4') + D('h4') * .55));
    fade(card, ap(t, t0, .5));
    Noite.draw(cv, NOITE({ t: t + 20, stars: clamp(u / 1.2), milky: clamp((u - .6) / 1), aurora: clamp((u - 1.2) / 1.2), ground: u > 2.0, lake: u > 2.6 ? 'ripple' : 'none', fireflies: clamp((u - 3.0) / 1) }));
  };
});

shot('h5', 'h6', (s) => {
  const cab = cabecalho(s, 'Fica até o final', 'Os erros <span class="hl">de verdade</span>');
  const A = canvasCard(s, 64, 156, 560, 315, 'a 1ª aurora, exatamente como saiu');
  const F = el(`<div class="card" style="left:656px;top:156px;width:560px;height:315px;background:#151b2e;display:flex;flex-direction:column;justify-content:center;padding:0 40px;gap:18px">
     <div style="font:600 40px serif;color:#f2ede3">Todo céu começa com um degradê</div>
     <div style="font:400 13px Mono;color:#8a92a6;letter-spacing:.1em">FONTE GENÉRICA NO LUGAR DA FONTE DO CANAL</div></div>`, s);
  const legF = el(`<div class="legenda" style="left:656px;top:483px;width:560px">a fonte que trocou sem aviso</div>`, s);
  const st1 = carimbo(s, 420, 150, 'Erro real'), st2 = carimbo(s, 1010, 150, 'Erro real', 6);
  return t => {
    cab(t, L('h5') - .2); fade(A.card, ap(t, L('h5'))); fade(A.leg, ap(t, L('h5')));
    Noite.draw(A.cv, NOITE({ t: t + 20, auroraV1: true, fireflies: 0 }));
    const tf = L('h5') + D('h5') * .45; fade(F, ap(t, tf)); fade(legF, ap(t, tf));
    st1(t, L('h5') + 1.0); st2(t, tf + .6);
  };
});

shot('h6', 'p1', (s) => {
  const p = el(`<div class="pasta" style="left:545px;top:170px"><div class="aba"></div><div class="corpo">ceu-noturno/</div><div class="tag">GRÁTIS</div></div>`, s);
  const tx = el(`<div style="position:absolute;left:0;right:0;top:350px;text-align:center;font:600 34px News">Tudo de graça, na descrição</div>`, s);
  const itens = ['motor da cena', 'scripts', 'skill do Claude Code'];
  const cs = itens.map((n, i) => el(`<div class="chip ${i === 2 ? 'ambar' : ''}" style="left:${[438, 600, 694][i]}px;top:420px">${n}</div>`, s));
  return t => {
    const a = ap(t, L('h6') - .1, .5); p.style.opacity = a; p.style.transform = `scale(${.85 + .15 * a})`;
    fade(tx, ap(t, L('h6') + .3));
    const d = D('h6'); cs.forEach((c, i) => fade(c, ap(t, L('h6') + d * (.5 + i * .14))));
  };
});

// ================================================================ PARTE 1 — DO CÓDIGO AO VÍDEO
parteCard('p1', 1, 'Do código ao vídeo');

shot('v1', 'v4', (s) => {
  const cab = cabecalho(s, 'Parte 1 · Do código ao vídeo', 'Uma página, <span class="hl">uma função</span>');
  const { j, pre } = janela(s, 64, 156, 520, 300, 'video.js');
  const code = `<span class="k">// desenha o segundo t</span>
function render(t) {
  Noite.draw(canvas, { t });
}

render(<span class="n">12.0</span>);`;
  const { cv, card } = canvasCard(s, 620, 156, 596, 335);
  const tag = chip(s, 640, 174, 't = 12,0 s', true);
  return t => {
    cab(t, L('v1') - .2); fade(j, ap(t, L('v2') - .2)); digita(pre, code, (t - L('v2')) / (D('v2') * .85));
    fade(card, ap(t, L('v2') + .4)); fade(tag, ap(t, L('v3')));
    Noite.draw(cv, NOITE({ t: t < L('v3') ? t + 20 : 32 }));   // no "segundo doze", a cena congela em t = 12 (12 + 20 de deslocamento)
  };
});

shot('v4', 'v6', (s) => {
  const cab = cabecalho(s, 'Parte 1 · Do código ao vídeo', 'Um print <span class="hl">por frame</span>');
  const nomes = [['página web', 'canvas + render(t)'], ['navegador sem tela', 'Chromium + Playwright'], ['1 print por frame', '30 por segundo'], ['ffmpeg', 'frames + áudio → .mp4']];
  const bx = nomes.map(([a, b], i) => el(`<div style="position:absolute;left:${64 + i * 292}px;top:170px;width:262px;height:110px;border-radius:14px;background:${i === 3 ? 'var(--ambar)' : 'rgba(255,255,255,.05)'};border:1px solid rgba(255,255,255,.1);padding:22px 22px;color:${i === 3 ? '#1c1407' : 'inherit'}">
     <div style="font:600 24px News">${a}</div><div style="font:400 12px Mono;letter-spacing:.06em;margin-top:8px;color:${i === 3 ? '#5a3f10' : '#8a92a6'}">${b}</div></div>`, s));
  const setas = [0, 1, 2].map(i => el(`<div style="position:absolute;left:${64 + i * 292 + 266}px;top:212px;font:500 22px Mono;color:var(--ambar)">→</div>`, s));
  const tiras = [];
  for (let i = 0; i < 6; i++) { const c = canvasCard(s, 64 + i * 192, 340, 176, 99, `frame ${360 + i}`); Noite.draw(c.cv, NOITE({ t: 20 + (360 + i) / 30 })); tiras.push(c); }
  return t => {
    cab(t, L('v4') - .2);
    const d = D('v4'), mar = [0, .25, .6, 9];
    bx.forEach((b, i) => fade(b, i < 3 ? ap(t, L('v4') + d * mar[i]) : ap(t, L('v5'))));
    setas.forEach((b, i) => fade(b, i < 2 ? ap(t, L('v4') + d * mar[i + 1]) : ap(t, L('v5'))));
    tiras.forEach((c, i) => { const a = ap(t, L('v4') + d * .65 + i * .12, .35); fade(c.card, a); fade(c.leg, a); });
  };
});

shot('v6', 'v8', (s) => {
  const cab = cabecalho(s, 'Parte 1 · Do código ao vídeo', 'Sem sorteio <span class="hl">de verdade</span>');
  const { j, pre } = janela(s, 64, 156, 470, 250, 'noite.js');
  const code = `const R = rng(<span class="n">20261215</span>);  <span class="k">// semente fixa</span>
R();  <span class="k">// sempre</span> <span class="n">0.3379</span>
R();  <span class="k">// sempre</span> <span class="n">0.8505</span>`;
  const A = canvasCard(s, 570, 156, 300, 169, 'aba 1 · t = 12,0 s'), B = canvasCard(s, 916, 156, 300, 169, 'aba 2 · t = 12,0 s');
  const ig = el(`<div style="position:absolute;left:879px;top:218px;font:600 34px News;color:var(--ambar)">=</div>`, s);
  const ch = chip(s, 570, 380, 'mesmo tempo → mesmo frame', true);
  return t => {
    cab(t, L('v6') - .2); fade(j, ap(t, L('v6') + .4)); digita(pre, code, (t - L('v7')) / 1.8);
    [A, B].forEach((c, i) => { const a = ap(t, L('v7') + D('v7') * .5 + i * .25); fade(c.card, a); fade(c.leg, a); });
    if (t > L('v7')) { Noite.draw(A.cv, NOITE({ t: 32 })); Noite.draw(B.cv, NOITE({ t: 32 })); }
    fade(ig, ap(t, L('v7') + D('v7') * .5 + .5)); fade(ch, ap(t, E('v7') - .3));
  };
});

shot('v8', 'p2', (s) => {
  const cab = cabecalho(s, 'Parte 1 · Do código ao vídeo', 'Quatro abas, <span class="hl">um vídeo</span>');
  const faixas = [[0, 1165], [1166, 2331], [2332, 3497], [3498, 4663]];
  const bars = faixas.map(([a, b], i) => el(`<div style="position:absolute;left:64px;top:${176 + i * 70}px;width:1150px">
     <div style="display:flex;justify-content:space-between;font:400 12.5px Mono;color:#8a92a6;letter-spacing:.06em"><span>ABA ${i + 1}</span><span>frames ${a.toLocaleString('pt-BR')} – ${b.toLocaleString('pt-BR')}</span></div>
     <div style="margin-top:8px;height:14px;border-radius:7px;background:rgba(255,255,255,.08)"><div class="b" style="height:14px;border-radius:7px;background:var(--ambar);width:0"></div></div></div>`, s));
  const num = el(`<div class="contador" style="left:64px;top:470px">4.664<small>frames</small></div>`, s);
  const tempo = el(`<div class="contador" style="left:470px;top:470px">4 min 49 s<small>na prévia</small></div>`, s);
  return t => {
    cab(t, L('v8') - .2);
    bars.forEach((b, i) => { fade(b, ap(t, L('v8') + .3 + i * .15)); b.querySelector('.b').style.width = `${ap(t, L('v8') + 1.0, D('v8') + D('v9')) * (96 + i) }%`; });
    fade(num, ap(t, L('v9'))); fade(tempo, ap(t, L('v9') + D('v9') * .6));
  };
});

// ================================================================ PARTE 2 — O CÉU
parteCard('p2', 2, 'O céu');

shot('c1', 'c4', (s) => {
  const cab = cabecalho(s, 'Parte 2 · O céu', 'Todo céu começa com um <span class="hl">degradê</span>');
  const a = canvasCard(s, 64, 156, 690, 388);
  const cv2 = el(`<canvas width="${a.cv.width}" height="${a.cv.height}"></canvas>`, a.card);
  const ch = chip(s, 84, 174, 'o jeito óbvio · preto → azul');
  const nota = el(`<div class="nota" style="left:820px;top:240px;width:300px">“cara de papel de parede”</div>`, s);
  const m = minis(s, 800, 170, [['azul-marinho', 'no topo', '#0b1244'], ['violeta', 'no meio', '#4a3a7e'], ['brilho quente', 'no horizonte', '#e8957a']]);
  const ch2 = chip(s, 84, 174, '3 cores', true);
  return t => {
    cab(t, L('c1') - .2); fade(a.card, ap(t, L('c1'), .5));
    const o = { t: t + 20, stars: 0, milky: 0, ...SEM };
    Noite.draw(a.cv, NOITE({ ...o, sky: 'flat' }));
    const troca = ap(t, L('c3') + .2, 1.0);
    cv2.style.opacity = troca; if (troca > 0) Noite.draw(cv2, NOITE(o));
    fade(ch, ap(t, L('c2'), .4) * (1 - troca)); fade(ch2, troca);
    nota.dataset.base = 'rotate(2.5deg)'; fade(nota, ap(t, L('c2') + D('c2') * .5, .4) * (1 - ap(t, L('c3'), .3)));
    m.forEach((n, i) => fade(n, ap(t, L('c3') + D('c3') * (0.28 + i * 0.22), .45)));
  };
});

shot('c4', 'c6', (s) => {
  const cab = cabecalho(s, 'Parte 2 · O céu', 'Uma estrela é <span class="hl">uma linha de números</span>');
  const { j, pre } = janela(s, 64, 156, 500, 330, 'noite.js');
  const code = `estrelas.push({
  x: R() * W,  y: ...,
  r: Math.pow(R(), <span class="n">7</span>) * <span class="n">2.4</span> + <span class="n">0.45</span>,
  a: <span class="n">0.22</span> + R() * <span class="n">0.78</span>,
  cor: CORES[...],
  fase: R() * TAU,
  vel: <span class="n">0.5</span> + R() * <span class="n">2.6</span>,
});`;
  const { cv, card } = canvasCard(s, 600, 156, 616, 346);
  const cont = el(`<div class="contador" style="left:600px;top:530px">0<small>estrelas</small></div>`, s);
  return t => {
    cab(t, L('c4') - .2); fade(j, ap(t, L('c4'), .4)); fade(card, ap(t, L('c4') + .2, .5));
    digita(pre, code, (t - L('c4') - .3) / (D('c4') * .9));
    const f = inOut((t - L('c5') + .3) / D('c5'));
    Noite.draw(cv, NOITE({ t: t + 20, stars: f, milky: f * .6, ...SEM }));
    fade(cont, ap(t, L('c5') - .2)); cont.firstChild.textContent = Math.round(3000 * f).toLocaleString('pt-BR');
  };
});

shot('c6', 'c8', (s) => {
  const cab = cabecalho(s, 'O jeito óbvio', 'Todas piscando <span class="hl">juntas</span>');
  const { cv, card } = canvasCard(s, 240, 146, 800, 450, 'todas as estrelas no mesmo ritmo');
  const st = carimbo(s, 430, 520, 'Pisca-pisca de Natal', -6);
  return t => {
    cab(t, L('c6') - .2); fade(card, ap(t, L('c6'), .5));
    Noite.draw(cv, NOITE({ t: t + 20, sync: t > L('c6') + D('c6') * .7, ...SEM }));
    st(t, L('c7'));
  };
});

shot('c8', 'c9', (s) => {
  const cab = cabecalho(s, 'A correção', 'Cada estrela, <span class="hl">seu próprio ritmo</span>');
  const A = canvasCard(s, 64, 172, 560, 315), B = canvasCard(s, 656, 172, 560, 315);
  const c1 = chip(s, 80, 188, 'todas juntas'), c2 = chip(s, 672, 188, 'velocidade e fase próprias', true), c3 = chip(s, 672, 226, 'só 1 em cada 10 pisca', true);
  return t => {
    cab(t, L('c8') - .2); fade(A.card, ap(t, L('c8'))); fade(B.card, ap(t, L('c8') + .15));
    Noite.draw(A.cv, NOITE({ t: t + 20, sync: true, ...SEM })); Noite.draw(B.cv, NOITE({ t: t + 20, ...SEM }));
    fade(c1, ap(t, L('c8') + .3)); fade(c2, ap(t, L('c8') + D('c8') * .2)); fade(c3, ap(t, L('c8') + D('c8') * .6));
  };
});

shot('c9', 'p3', (s) => {
  const cv = tela(s, '30% 10%');
  const ch = chip(s, 40, 640, '14 estrelas com brilho em cruz');
  return t => {
    cv.style.transform = `scale(${1.9 - 0.02 * (t - L('c9'))})`;
    Noite.draw(cv, NOITE({ t: t + 20, ...SEM, cam: 0.3 }));
    fade(ch, ap(t, L('c9') + .4));
  };
});

// ================================================================ PARTE 3 — A AURORA
parteCard('p3', 3, 'A aurora');

shot('a1', 'a3', (s) => {
  const cab = cabecalho(s, 'Parte 3 · A aurora', 'A parte difícil: <span class="hl">a aurora</span>');
  const { cv, card } = canvasCard(s, 240, 146, 800, 450, 'o jeito óbvio · uma faixa sólida, parada');
  const st = carimbo(s, 560, 330, 'Plástico');
  return t => {
    cab(t, L('a1') - .2); fade(card, ap(t, L('a1'), .5));
    Noite.draw(cv, NOITE({ t: t + 20, aurora: ap(t, L('a2'), .4), auroraMode: 'flat', fireflies: 0 }));
    st(t, L('a2') + D('a2') * .7);
  };
});

shot('a3', 'a6', (s) => {
  const cab = cabecalho(s, 'Parte 3 · A aurora', 'Cortinas de luz, <span class="hl">em camadas</span>');
  const { cv, card } = canvasCard(s, 64, 156, 690, 388, 'três cortinas, cada uma no seu ritmo');
  const m = minis(s, 800, 170, [['verde', 'embaixo', '#5fe0a8'], ['rosa e vermelho', 'mais no alto', '#d070d8'], ['escuro', 'sumindo', '#0b1244']]);
  const { j, pre } = janela(s, 790, 156, 426, 250, 'noite.js · aurora');
  const code = `<span class="k">// cada coluna da cortina</span>
base = y0
  + sin(x*k1 + t*<span class="n">v1</span>) * a
  + sin(x*k2 - t*<span class="n">v2</span>) * a*<span class="n">0.45</span>`;
  const ch = chip(s, 790, 430, 'v1 e v2 diferentes em cada cortina', true);
  return t => {
    cab(t, L('a3') - .2); fade(card, ap(t, L('a3'), .5));
    Noite.draw(cv, NOITE({ t: t + 20, aurora: ap(t, L('a3') + .2, 1.5), fireflies: 0 }));
    const d = D('a3'), sai = 1 - ap(t, L('a4') - .2, .3);
    m.forEach((n, i) => fade(n, ap(t, L('a3') + d * (.3 + i * .2), .4) * sai));
    fade(j, ap(t, L('a4') + .2)); digita(pre, code, (t - L('a4') - .4) / (D('a4') * .8));
    fade(ch, ap(t, L('a5')));
  };
});

shot('a6', 'a9', (s) => {
  const cab = cabecalho(s, 'Erro real', 'A primeira aurora: <span class="hl">um pente</span>');
  const { cv, card } = canvasCard(s, 240, 146, 800, 450, 'versão 1, reproduzida a partir do código original');
  const st = carimbo(s, 820, 150, 'Listras');
  const c1 = chip(s, 260, 520, 'colunas sobrepostas + brilho somado'), c2 = chip(s, 560, 520, 'raios regulares demais');
  return t => {
    cab(t, L('a6') - .2); fade(card, ap(t, L('a6'), .5));
    Noite.draw(cv, NOITE({ t: t + 20, auroraV1: true, fireflies: 0 }));
    st(t, L('a7')); fade(c1, ap(t, L('a8') + .2)); fade(c2, ap(t, L('a8') + D('a8') * .6));
  };
});

shot('a9', 'p4', (s) => {
  const cab = cabecalho(s, 'A correção', 'Um quarto do tamanho, <span class="hl">e um desfoque</span>');
  const A = canvasCard(s, 64, 172, 560, 315), B = canvasCard(s, 656, 172, 560, 315);
  const c1 = chip(s, 80, 188, 'antes'), c2 = chip(s, 672, 188, 'depois', true);
  const c3 = chip(s, 656, 506, '¼ da largura e da altura → amplia com blur(2.5px)', true);
  const c4 = chip(s, 656, 546, 'mais verde na base · céu mais azul-marinho', true);
  return t => {
    cab(t, L('a9') - .2); fade(A.card, ap(t, L('a9'))); fade(B.card, ap(t, L('a9') + .15));
    Noite.draw(A.cv, NOITE({ t: t + 20, auroraV1: true, fireflies: 0 })); Noite.draw(B.cv, NOITE({ t: t + 20, fireflies: 0 }));
    fade(c1, ap(t, L('a9') + .3)); fade(c2, ap(t, L('a9') + .5)); fade(c3, ap(t, L('a9') + D('a9') * .3)); fade(c4, ap(t, L('a10')));
  };
});

// ================================================================ PARTE 4 — O LAGO
parteCard('p4', 4, 'O lago');

shot('l1', 'l3', (s) => {
  const cab = cabecalho(s, 'Parte 4 · O lago', 'Espelho <span class="hl">não é água</span>');
  const { cv, card } = canvasCard(s, 240, 146, 800, 450, 'o jeito óbvio · o céu de cabeça pra baixo');
  const st = carimbo(s, 560, 470, 'Espelho', -6);
  return t => {
    cab(t, L('l1') - .2); fade(card, ap(t, L('l1'), .5));
    Noite.draw(cv, NOITE({ t: t + 20, lake: 'mirror', fireflies: 0, front: false }));
    st(t, L('l2') + .2);
  };
});

shot('l3', 'l5', (s) => {
  const cab = cabecalho(s, 'A correção', 'Faixas de <span class="hl">dois pixels</span>');
  const A = canvasCard(s, 64, 172, 560, 315), B = canvasCard(s, 656, 172, 560, 315);
  const c1 = chip(s, 80, 448, 'espelho'), c2 = chip(s, 672, 448, 'faixas deslocadas', true);
  const c3 = chip(s, 656, 510, 'mais perto de você → mais deslocamento', true);
  return t => {
    cab(t, L('l3') - .2); fade(A.card, ap(t, L('l3'))); fade(B.card, ap(t, L('l3') + .15));
    const rip = ap(t, L('l3') + D('l3') * .35, 1.2);
    Noite.draw(A.cv, NOITE({ t: t + 20, lake: 'mirror', fireflies: 0, front: false }));
    Noite.draw(B.cv, NOITE({ t: t + 20, lake: 'ripple', ripple: rip, lakeDark: 0, fireflies: 0, front: false }));
    fade(c1, ap(t, L('l3') + .3)); fade(c2, ap(t, L('l3') + D('l3') * .4)); fade(c3, ap(t, L('l4')));
  };
});

shot('l5', 'l7', (s) => {
  const cab = cabecalho(s, 'Parte 4 · O lago', 'A água devolve <span class="hl">menos luz</span>');
  const { cv, card } = canvasCard(s, 64, 156, 760, 428);
  const barra = el(`<div style="position:absolute;left:880px;top:300px;width:40px;height:284px;border-radius:8px;background:linear-gradient(rgba(4,6,24,.18),rgba(2,3,14,.95));border:1px solid rgba(255,255,255,.18)"></div>`, s);
  const t1 = el(`<div style="position:absolute;left:940px;top:294px"><div style="font:500 40px News">18%</div><div style="font:400 12px Mono;color:#8a92a6;letter-spacing:.08em">PERTO DO HORIZONTE</div></div>`, s);
  const t2 = el(`<div style="position:absolute;left:940px;top:530px"><div style="font:500 40px News">55%</div><div style="font:400 12px Mono;color:#8a92a6;letter-spacing:.08em">AQUI NA FRENTE</div></div>`, s);
  const lab = el(`<div style="position:absolute;left:880px;top:260px;font:400 12px Mono;color:#8a92a6;letter-spacing:.1em">ESCURECIMENTO</div>`, s);
  return t => {
    cab(t, L('l5') - .2); fade(card, ap(t, L('l5')));
    Noite.draw(cv, NOITE({ t: t + 20, lakeDark: ap(t, L('l5') + D('l5') * .2, 2.0), fireflies: 0, front: false }));
    fade(barra, ap(t, L('l6'))); fade(lab, ap(t, L('l6'))); fade(t1, ap(t, L('l6') + D('l6') * .35)); fade(t2, ap(t, L('l6') + D('l6') * .65));
  };
});

shot('l7', 'p5', (s) => {
  const cv = tela(s, '50% 100%');
  const ch = chip(s, 40, 640, 'brilhos que mudam 6 vezes por segundo');
  return t => { cv.style.transform = `scale(${1.6 - 0.01 * (t - L('l7'))})`; Noite.draw(cv, NOITE({ t: t + 20, fireflies: 0, cam: 0 })); fade(ch, ap(t, L('l7') + .4)); };
});

// ================================================================ PARTE 5 — VAGA-LUMES E PROFUNDIDADE
parteCard('p5', 5, 'Vaga-lumes e profundidade');

shot('g1', 'g3', (s) => {
  const cv = tela(s, '30% 85%');
  const ch = chip(s, 40, 640, 'cada vaga-lume, o seu caminho');
  const painel = el(`<div style="position:absolute;right:40px;bottom:40px;width:340px;height:170px;border-radius:14px;background:rgba(8,10,22,.82);border:1px solid rgba(255,255,255,.12);padding:16px 18px">
     <div style="font:400 11.5px Mono;color:#8a92a6;letter-spacing:.1em">BRILHO = (½ + ½·sen)<sup>2,4</sup></div>
     <svg width="304" height="110" style="margin-top:8px"><path class="cur" fill="none" stroke="#e9a23b" stroke-width="2.5"/><circle class="pt" r="6" fill="#eaff9a"/></svg></div>`, s);
  const path = painel.querySelector('.cur'), pt = painel.querySelector('.pt');
  const f = x => Math.pow(0.5 + 0.5 * Math.sin(x), 2.4);
  let d = ''; for (let i = 0; i <= 304; i += 4) d += `${i ? 'L' : 'M'}${i},${100 - 90 * f(i / 304 * 4 * Math.PI)}`; path.setAttribute('d', d);
  return t => {
    cv.style.transform = `scale(${1.45 - 0.012 * (t - L('g1'))})`;
    Noite.draw(cv, NOITE({ t: t + 20, cam: 0.1 }));
    fade(ch, ap(t, L('g1') + .5)); fade(painel, ap(t, L('g2')));
    const x = ((t - L('g2')) * 0.6) % (4 * Math.PI); pt.setAttribute('cx', x / (4 * Math.PI) * 304); pt.setAttribute('cy', 100 - 90 * f(x));
  };
});

shot('g3', 'g6', (s) => {
  const cab = cabecalho(s, 'Erro real', 'Vaga-lume <span class="hl">fora de foco</span>');
  const A = canvasCard(s, 64, 172, 560, 315, 'versão 1 · halo enorme'), B = canvasCard(s, 656, 172, 560, 315, 'depois · halo menor, centro mais forte');
  [A, B].forEach(c => { c.cv.style.transformOrigin = '30% 88%'; c.cv.style.transform = 'scale(2.2)'; });
  const st = carimbo(s, 300, 330, 'Manchas de luz', -6);
  return t => {
    cab(t, L('g3') - .2); fade(A.card, ap(t, L('g3'))); fade(A.leg, ap(t, L('g3')));
    Noite.draw(A.cv, NOITE({ t: t + 20, lumeV1: true }));
    st(t, L('g4'));
    const b = ap(t, L('g5')); fade(B.card, b); fade(B.leg, b); if (b > 0) Noite.draw(B.cv, NOITE({ t: t + 20 }));
  };
});

shot('g6', 'p6', (s) => {
  const cab = cabecalho(s, 'Parte 5 · Profundidade', 'Três serras, <span class="hl">com névoa</span>');
  const { cv, card } = canvasCard(s, 64, 156, 690, 388);
  const m = minis(s, 800, 170, [['longe', 'mais clara', '#232a5e'], ['meio', 'mais escura', '#161b46'], ['perto', 'quase preta', '#11133a']]);
  const ch = chip(s, 84, 506, 'a aurora acende a borda de cada serra', true);
  return t => {
    cab(t, L('g6') - .2); fade(card, ap(t, L('g6')));
    Noite.draw(cv, NOITE({ t: t + 20, stars: .5, milky: .3, fireflies: 0, lake: 'none', aurora: ap(t, L('g7'), 1.0) }));
    m.forEach((n, i) => fade(n, ap(t, L('g6') + D('g6') * (.2 + i * .15))));
    fade(ch, ap(t, L('g7') + .3));
  };
});

// ================================================================ PARTE 6 — VOZ E SOM
parteCard('p6', 6, 'A voz e o som');

shot('s1', 's3', (s) => {
  const cab = cabecalho(s, 'Parte 6 · A voz e o som', 'Uma fala, <span class="hl">um arquivo</span>');
  const falas = TL.lines.slice(0, 5);
  const r = rng(3);
  const rows = falas.map((f, i) => {
    let barras = ''; for (let k = 0; k < 46; k++) { const h = 6 + r() * 26; barras += `<i style="display:inline-block;width:3px;height:${h}px;margin-right:2px;background:#e9a23b;border-radius:2px;vertical-align:middle;opacity:.85"></i>`; }
    return el(`<div style="position:absolute;left:64px;top:${160 + i * 62}px;width:1150px;height:50px;display:flex;align-items:center;gap:18px;border-radius:10px;background:rgba(255,255,255,.04);padding:0 16px">
      <span style="font:400 12.5px Mono;color:#8a92a6;width:110px">${String(i).padStart(2, '0')}_${f.id}.wav</span><span style="width:250px">${barras}</span><span style="font:500 17px News">${f.txt}</span></div>`, s);
  });
  const ch = chip(s, 64, 486, 'a imagem se ajusta à voz, nunca o contrário', true);
  return t => {
    cab(t, L('s1') - .2); rows.forEach((n, i) => fade(n, ap(t, L('s1') + D('s1') * (.35 + i * .1))));
    fade(ch, ap(t, L('s2') + D('s2') * .5));
  };
});

shot('s3', 's8', (s) => {
  const cab = cabecalho(s, 'Parte 6 · A voz e o som', 'Conferir a voz <span class="hl">sem ouvir</span>');
  const { j, pre } = janela(s, 64, 156, 720, 300, 'whisper · transcrevendo o áudio de volta');
  const code = `<span class="s">✓</span> "Cada estrela desse céu é código."
<span style="color:#e0604f">✗</span> "nada de vídeo de <span style="color:#e0604f">ar</span>, nada de banco..."
<span style="color:#e0604f">✗</span> "<span style="color:#e0604f">e esse que o</span> completa é grátis..."
<span class="s">✓</span> "Me conta nos comentários."`;
  const fix = el(`<div style="position:absolute;left:820px;top:156px;width:396px">
     <div style="font:400 12px Mono;color:#8a92a6;letter-spacing:.1em;margin-bottom:12px">REESCRITO PRA VOZ</div>
     <div class="mini" style="position:relative;width:396px;margin-bottom:12px"><div><div class="nome" style="font-size:19px">“vídeo de inteligência artificial”</div><div class="sub">no lugar de “vídeo de IA”</div></div></div>
     <div class="mini" style="position:relative;width:396px"><div><div class="nome" style="font-size:19px">“esquíl”</div><div class="sub">grafia de como se fala “skill”</div></div></div></div>`, s);
  const nota = el(`<div class="nota" style="left:92px;top:480px;width:360px">“o Claude não consegue ouvir áudio”<small>por isso a conferência</small></div>`, s);
  return t => {
    cab(t, L('s3') - .2); nota.dataset.base = 'rotate(-2deg)'; fade(nota, ap(t, L('s4')));
    fade(j, ap(t, L('s5'))); digita(pre, code, (t - L('s5') - .3) / 2.4);
    fade(fix, ap(t, L('s7')));
  };
});

shot('s8', 's10', (s) => {
  const cab = cabecalho(s, 'Parte 6 · A voz e o som', 'Música em código, <span class="hl">e um silêncio</span>');
  const trilhas = [['voz', '#f2ede3', [[0, .22], [.26, .44], [.48, .62], [.66, .78], [.9, 1]]], ['música', '#e9a23b', [[0, .8], [.84, 1]]], ['sininhos', '#8fb8ff', [[.05, .07], [.18, .2], [.31, .33], [.47, .49], [.6, .62], [.74, .76], [.9, .92]]]];
  const box = el(`<div style="position:absolute;left:64px;top:170px;width:1150px;height:250px"></div>`, s);
  trilhas.forEach(([n, c, segs], i) => {
    el(`<div style="position:absolute;left:0;top:${i * 70 + 8}px;font:400 12.5px Mono;color:#8a92a6;width:100px">${n}</div>`, box);
    segs.forEach(([a, b]) => el(`<div style="position:absolute;left:${110 + a * 1040}px;top:${i * 70}px;width:${(b - a) * 1040}px;height:30px;border-radius:6px;background:${c};opacity:.8"></div>`, box));
  });
  const sil = el(`<div style="position:absolute;left:${64 + 110 + .8 * 1040}px;top:150px;width:${.04 * 1040}px;height:240px;border-left:2px dashed var(--vermelho);border-right:2px dashed var(--vermelho)"></div>`, s);
  const ch = chip(s, 64 + 110 + .8 * 1040 - 160, 410, '1 segundo de silêncio → plano final', true);
  return t => {
    cab(t, L('s8') - .2); fade(box, ap(t, L('s8') + .4)); fade(sil, ap(t, L('s9'))); fade(ch, ap(t, L('s9') + .4));
  };
});

shot('s10', 'p7', (s) => {
  const cab = cabecalho(s, 'Erro real', 'Música baixa <span class="hl">demais</span>');
  const m = el(`<div style="position:absolute;left:64px;top:200px;width:1150px">
    <div style="display:flex;justify-content:space-between;font:400 12.5px Mono;color:#8a92a6;letter-spacing:.08em"><span>PLANO FINAL · VOLUME DA MÚSICA</span><span>−60 dB ……… 0 dB</span></div>
    <div style="margin-top:14px;height:36px;border-radius:8px;background:rgba(255,255,255,.07);position:relative">
      <div class="a" style="position:absolute;left:0;top:0;bottom:0;border-radius:8px;background:rgba(224,96,79,.8);width:45%"></div>
      <div class="b" style="position:absolute;left:0;top:0;bottom:0;border-radius:8px;background:var(--ambar);width:45%"></div></div></div>`, s);
  const n1 = el(`<div class="contador" style="left:64px;top:300px">−33 dB<small>medido no 1º mix</small></div>`, s);
  const n2 = el(`<div class="contador" style="left:560px;top:300px">↑<small>volume corrigido e medido de novo</small></div>`, s);
  return t => {
    cab(t, L('s10') - .2); fade(m, ap(t, L('s10') + .3)); fade(n1, ap(t, L('s10') + D('s10') * .45));
    const up = ap(t, L('s10') + D('s10') * .75, 1); m.querySelector('.b').style.width = `${45 + 15 * up}%`; m.querySelector('.b').style.opacity = up; fade(n2, up);
  };
});

// ================================================================ PARTE 7 — O QUE NINGUÉM TE CONTA
parteCard('p7', 7, 'O que ninguém te conta');

shot('m1', 'm5', (s) => {
  const cab = cabecalho(s, 'Erro real', 'A fonte que <span class="hl">trocou sozinha</span>');
  const A = el(`<div class="card" style="left:64px;top:160px;width:560px;height:150px;background:#151b2e;display:flex;align-items:center;padding:0 30px"><span style="font:600 40px serif">O Claude Code escreveu</span></div>`, s);
  const B = el(`<div class="card" style="left:656px;top:160px;width:560px;height:150px;background:#151b2e;display:flex;align-items:center;padding:0 30px"><span style="font:600 40px News">O Claude Code escreveu</span></div>`, s);
  const la = el(`<div class="legenda" style="left:64px;top:322px;width:560px">o que saiu · fonte genérica</div>`, s);
  const lb = el(`<div class="legenda" style="left:656px;top:322px;width:560px">o que era pra sair · fonte do canal</div>`, s);
  const { j, pre } = janela(s, 64, 370, 1152, 150, 'video.js');
  const code = `font: <span class="n">600</span> 36px <span style="color:#e0604f">Serif</span>;   <span class="k">// sem aspas, "serif" é palavra reservada do CSS → fonte genérica</span>
font: <span class="n">600</span> 36px <span class="s">News</span>;    <span class="k">// a correção: só trocar o nome</span>`;
  return t => {
    cab(t, L('m1') - .2); fade(A, ap(t, L('m1') + .3)); fade(la, ap(t, L('m1') + .3));
    fade(B, ap(t, L('m2') + D('m2') * .6)); fade(lb, ap(t, L('m2') + D('m2') * .6));
    fade(j, ap(t, L('m3'))); digita(pre, code, (t - L('m3') - .3) / (D('m3') + D('m4') * .5));
  };
});

shot('m5', 'm7', (s) => {
  const cab = cabecalho(s, 'Erro real', 'Dois títulos, <span class="hl">um em cima do outro</span>');
  const box = el(`<div class="card" style="left:240px;top:160px;width:800px;height:260px;background:#141a2d"></div>`, s);
  const t1 = el(`<div style="position:absolute;left:40px;top:90px;font:600 44px News;opacity:.55">Todo céu começa com um degradê</div>`, box);
  const t2 = el(`<div style="position:absolute;left:40px;top:96px;font:600 44px News;opacity:.55">Uma estrela é uma linha de números</div>`, box);
  const st = carimbo(s, 820, 150, 'Sobreposto');
  const leg = el(`<div class="legenda" style="left:240px;top:432px;width:800px"></div>`, s);
  return t => {
    cab(t, L('m5') - .2); fade(box, ap(t, L('m5') + .2)); st(t, L('m5') + D('m5') * .6);
    const fix = t > L('m6');
    if (!fix) { t1.style.opacity = .55; t2.style.opacity = .55; leg.textContent = 'antes · os dois ao mesmo tempo'; }
    else {      // depois: um sai, depois o outro entra (em loop)
      const u = ((t - L('m6')) % 2.4) / 2.4;
      t1.style.opacity = clamp(1 - u * 4); t2.style.opacity = clamp((u - .3) * 4);
      leg.textContent = 'depois · o que sai some primeiro, depois o próximo entra';
      st(t, 1e9);
    }
    fade(leg, ap(t, L('m5') + .4));
  };
});

shot('m7', 'f1', (s) => {
  const cab = cabecalho(s, 'A regra mais importante', 'Renderize alguns frames. <span class="hl">E olhe.</span>');
  const cfg = [{ t: 25 }, { t: 30, auroraV1: true }, { t: 35, lake: 'mirror' }, { t: 40, lumeV1: true }, { t: 45, sync: true }, { t: 50, cam: .6 }];
  const cs = cfg.map((o, i) => { const c = canvasCard(s, 64 + (i % 3) * 388, 160 + Math.floor(i / 3) * 220, 364, 205); Noite.draw(c.cv, NOITE(o)); return c; });
  return t => { cab(t, L('m7') - .2); cs.forEach((c, i) => fade(c.card, ap(t, L('m7') + .4 + i * .18))); };
});

// ================================================================ PLANO FINAL
shot('f1', 'f2', (s) => {
  const cab = cabecalho(s, 'O plano final', 'Cinco camadas, <span class="hl">uma câmera</span>');
  const nomes = ['céu', 'estrelas', 'aurora', 'montanhas', 'lago + vaga-lumes'];
  const opts = [{ stars: 0, milky: 0, aurora: 0, ground: false, lake: 'none', fireflies: 0, front: false }, { aurora: 0, ground: false, lake: 'none', fireflies: 0, front: false }, { ground: false, lake: 'none', fireflies: 0, front: false }, { lake: 'none', fireflies: 0, front: false }, {}];
  const cs = nomes.map((n, i) => { const c = canvasCard(s, 66 + i * 232, 200, 220, 124, `${i + 1} · ${n}`); Noite.draw(c.cv, NOITE({ t: 23, ...opts[i] })); return c; });
  const tr = el(`<div style="position:absolute;left:66px;top:410px;width:1148px"><div style="font:400 12px Mono;color:#8a92a6;letter-spacing:.1em">CÂMERA</div>
     <div style="margin-top:10px;height:34px;border-radius:8px;background:rgba(255,255,255,.06);position:relative;overflow:hidden"><div class="b" style="position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,rgba(233,162,59,.25),var(--ambar));border-radius:8px"></div>
       <div style="position:absolute;left:14px;top:8px;font:600 13px Sans;color:#1c1407">subida lenta ↑ · 20 s</div></div>
     <div style="display:flex;justify-content:space-between;margin-top:8px;font:400 11px Mono;color:#6c748a"><span>0s</span><span>5s</span><span>10s</span><span>15s</span><span>20s</span></div></div>`, s);
  return t => {
    cab(t, L('f1') - .2);
    cs.forEach((c, i) => { const a = ap(t, L('f1') + .25 + i * .3, .4); fade(c.card, a); fade(c.leg, a); });
    fade(tr, ap(t, L('f1') + 1.6)); tr.querySelector('.b').style.width = `${ap(t, L('f1') + 1.9, 1.6) * 100}%`;
  };
});

shot('f2', 'e1', (s) => {
  const cv = tela(s);
  const leg = el(`<div style="position:absolute;left:0;right:0;top:648px;text-align:center;font:500 14px Mono;letter-spacing:.16em;color:#d9dbe2;text-shadow:0 2px 12px #000">20 S · 600 FRAMES · 100% CÓDIGO</div>`, s);
  return t => {
    const u = (t - L('f2')) / (L('e1') - L('f2'));
    Noite.draw(cv, NOITE({ t: t + 20, cam: 0.95 * inOut(u), shooting: [L('f2') + 29] }));
    cv.style.transform = `scale(${1.03 + 0.03 * u})`;
    fade(leg, ap(t, L('f2') + .2) * (1 - ap(t, E('f2') + 1.2, .6)));
  };
});

// ================================================================ A SKILL GRÁTIS
shot('e1', 'e5', (s) => {
  const cab = cabecalho(s, 'Grátis na descrição', 'Tudo que foi usado, <span class="hl">de graça</span>');
  const p = el(`<div class="pasta" style="left:64px;top:190px"><div class="aba"></div><div class="corpo">ceu-noturno/</div><div class="tag">GRÁTIS</div></div>`, s);
  const A = janela(s, 300, 156, 520, 380, 'ceu-noturno/');
  const arv = `ceu-noturno/
  SKILL.md        <span class="k">← regras pro Claude</span>
  noite.js        <span class="k">← motor da cena</span>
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
    <span class="n">ceu-noturno/</span>`;
  const C = janela(s, 850, 326, 366, 100, 'claude code');
  const pr = `<span class="n">&gt;</span> lua cheia sobre o mar`;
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
  const cv = tela(s); cv.style.filter = 'blur(10px) brightness(.55)'; cv.style.transform = 'scale(1.08)';
  const q = el(`<div class="pergunta">Qual céu no próximo vídeo?</div>`, s);
  const o1 = el(`<div class="opcao" style="left:100px;top:300px"><div class="l">A</div><div class="t">Lua cheia<br>sobre o mar</div></div>`, s);
  const o2 = el(`<div class="opcao" style="left:660px;top:300px"><div class="l">B</div><div class="t">Chuva de meteoros<br>na cidade</div></div>`, s);
  const cm = el(`<div style="position:absolute;left:0;right:0;top:470px;text-align:center;font:400 14px Mono;letter-spacing:.14em;color:#c9cdd6">ME CONTA NOS COMENTÁRIOS</div>`, s);
  let feito = false;
  return t => {
    if (!feito) { Noite.draw(cv, NOITE({ t: 40, cam: 0.5 })); feito = true; }
    fade(q, ap(t, L('e5') - .1)); fade(o1, ap(t, L('e5') + D('e5') * .45)); fade(o2, ap(t, L('e5') + D('e5') * .72)); fade(cm, ap(t, L('e6')));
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

(function () { const c = document.getElementById('fundo').getContext('2d'), r = rng(77); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(220,225,255,${.08 + r() * .25})`; const s = r() < .9 ? 1.5 : 2.5; c.fillRect(r() * 1920, r() * 1080, s, s); } })();

const prog = document.getElementById('progresso'), selo = document.getElementById('selo');
const PARTES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'], NOMES = ['Código → vídeo', 'Céu', 'Aurora', 'Lago', 'Vaga-lumes', 'Som', 'Montagem'];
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
  const cheias = [['c9', 'p3'], ['l7', 'p5'], ['g1', 'g3']];
  const dentro = t >= L('v1') - .15 && t < L('f1') - .15 && !PARTES.some(p => t >= L(p) - .15 && t < L(p) + D(p) + 1.2) && !cheias.some(([a, b]) => t >= L(a) - .15 && t < L(b) - .15);
  prog.style.opacity = dentro ? 1 : 0;
  let atual = -1; PARTES.forEach((p, i) => { if (t >= L(p) - .15) atual = i; });
  pills.forEach((p, i) => { p.className = i === atual ? 'on' : i < atual ? 'ok' : ''; p.textContent = (i < atual ? '✓ ' : '') + `${i + 1} · ${NOMES[i]}`; });
  selo.style.opacity = Math.min(clamp((t - L('p1')) / .5), clamp((L('e1') - .2 - t) / .4));
}
window.render = render;
window.DURACAO = FIM;
