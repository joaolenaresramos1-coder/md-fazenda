// video.js — a linha do tempo do vídeo. render(t) desenha o frame do segundo t.
// Cada "shot" começa e termina amarrado a uma linha da narração (a imagem segue a voz, nunca o contrário).

const TL = window.TL;
const LINHA = Object.fromEntries(TL.lines.map(l => [l.id, l]));
const L = id => LINHA[id].start;                   // início da fala
const E = id => LINHA[id].start + LINHA[id].dur;   // fim da fala
const FIM = TL.total + 4.0;                        // + cartão final

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => 1 - Math.pow(1 - clamp(x), 3);
const ap = (t, at, d = 0.5) => ease((t - at) / d);          // aparece
const inOut = x => (x = clamp(x), x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function el(html, pai) {
  const d = document.createElement('div'); d.innerHTML = html.trim();
  const n = d.firstChild; if (pai) pai.appendChild(n); return n;
}
function canvasCard(pai, x, y, w, h, legenda) {
  const c = el(`<div class="card" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><canvas width="${Math.round(w * 1.5)}" height="${Math.round(h * 1.5)}"></canvas></div>`, pai);
  let leg = null;
  if (legenda) leg = el(`<div class="legenda" style="left:${x}px;top:${y + h + 12}px;width:${w}px">${legenda}</div>`, pai);
  return { card: c, cv: c.querySelector('canvas'), leg };
}
function fade(n, a, dy = 8) { n.style.opacity = a; n.style.transform = (n.dataset.base || '') + ` translateY(${(1 - a) * dy}px)`; }
function hl(n, a) { n.querySelectorAll('.hl').forEach(h => h.style.backgroundSize = `${a * 100}% 100%`); }
function digita(pre, html, frac) {          // digitação: mostra parte do texto, preservando tags
  let out = '', vis = 0, total = html.replace(/<[^>]+>/g, '').length, alvo = Math.floor(total * clamp(frac));
  for (let i = 0; i < html.length && vis < alvo; i++) {
    if (html[i] === '<') { const j = html.indexOf('>', i); out += html.slice(i, j + 1); i = j; continue; }
    out += html[i]; vis++;
  }
  // fecha spans abertos
  const abertos = (out.match(/<span/g) || []).length - (out.match(/<\/span>/g) || []).length;
  out += '</span>'.repeat(Math.max(0, abertos));
  pre.innerHTML = out + (frac < 1 ? '<span class="cursor"></span>' : '');
}
function cabecalho(pai, kicker, titulo) {
  const k = el(`<div class="kicker">${kicker}</div>`, pai);
  const ti = el(`<div class="titulo">${titulo}</div>`, pai);
  return (t, t0) => { fade(k, ap(t, t0, .4)); fade(ti, ap(t, t0 + .05, .5)); hl(ti, ap(t, t0 + .6, .7)); };
}
function janela(pai, x, y, w, h, caminho) {
  const j = el(`<div class="janela" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">
    <div class="barra"><i style="background:#e5675b"></i><i style="background:#e3b341"></i><i style="background:#5fb96f"></i><span style="margin-left:8px">${caminho}</span></div><pre></pre></div>`, pai);
  return { j, pre: j.querySelector('pre') };
}
const NOITE = (o) => Object.assign({ lake: 'ripple', fireflies: 1, aurora: 1 }, o);

// ---------------------------------------------------------------- shots
const SHOTS = [];
function shot(de, ate, build) { SHOTS.push({ de, ate, build }); }

// HOOK — a cena pronta
shot(0, 'h4', (s) => {
  const cv = el(`<canvas class="full" width="1920" height="1080"></canvas>`, s);
  const n = el(`<div style="position:absolute;left:64px;top:40px;display:flex;align-items:baseline;gap:14px;text-shadow:0 4px 30px rgba(0,0,0,.6)">
    <span style="font:500 96px/1 News">3.000</span><span style="font:500 38px News">estrelas</span></div>`, s);
  return t => {
    cv.style.transform = `scale(${1.0 + 0.006 * t})`;
    Noite.draw(cv, NOITE({ t: t + 20, cam: 0.12, shooting: [L('h2') + 20.6] }));
    fade(n, ap(t, L('h3'), .6) * (1 - ap(t, E('h3') + .3, .4)));
  };
});

// "nada de..." + a cena sendo construída
shot('h4', 'h5', (s) => {
  const nomes = ['Blender', 'After Effects', 'Vídeo de IA'];
  const r = nomes.map((n, i) => el(`<div class="riscado" style="left:64px;top:${150 + i * 56}px">${n}<b></b></div>`, s));
  const txt = el(`<div style="position:absolute;left:64px;top:360px;font:600 36px/1.15 News;width:360px">O Claude Code escreveu <span class="hl">cada pixel</span></div>`, s);
  const sub = el(`<div style="position:absolute;left:64px;top:452px;font:400 13px Mono;color:#7d8599;letter-spacing:.12em">DO ZERO</div>`, s);
  const { cv, card } = canvasCard(s, 470, 120, 746, 420, 'a mesma cena, camada por camada');
  return t => {
    const t0 = L('h4') - 0.2;
    r.forEach((n, i) => { fade(n, ap(t, t0 + i * .12, .35)); n.querySelector('b').style.width = `${ap(t, t0 + .4 + i * .3, .3) * 112}%`; });
    fade(txt, ap(t, t0 + 1.0)); hl(txt, ap(t, t0 + 1.6, .6)); fade(sub, ap(t, t0 + 1.3));
    fade(card, ap(t, t0, .5));
    const u = t - t0;
    Noite.draw(cv, NOITE({ t: t + 20, stars: clamp(u / 1.2), milky: clamp((u - .6) / 1), aurora: clamp((u - 1.2) / 1.2),
      ground: u > 2.0, lake: u > 2.6 ? 'ripple' : 'none', fireflies: clamp((u - 3.0) / 1) }));
  };
});

// o gancho do bug
shot('h5', 'h6', (s) => {
  const cab = cabecalho(s, 'Fica até o final', 'O céu que virou <span class="hl">árvore de Natal</span>');
  const { cv, card } = canvasCard(s, 270, 150, 740, 416);
  const st = el(`<div class="carimbo" style="left:860px;top:124px">Bug</div>`, s);
  return t => {
    cab(t, L('h5') - .2); fade(card, ap(t, L('h5'), .5));
    Noite.draw(cv, NOITE({ t: t + 20, sync: true, fireflies: 0, aurora: 0 }));
    const a = ap(t, L('h5') + 1.4, .25); st.style.opacity = a; st.style.transform = `rotate(-8deg) scale(${1.6 - .6 * a})`;
  };
});

// skill grátis
shot('h6', 'p1', (s) => {
  const p = el(`<div class="pasta" style="left:545px;top:210px"><div class="aba"></div><div class="corpo">ceu-noturno/</div><div class="tag">GRÁTIS</div></div>`, s);
  const tx = el(`<div style="position:absolute;left:0;right:0;top:390px;text-align:center;font:600 34px News">A skill completa do Claude Code</div>`, s);
  const sb = el(`<div style="position:absolute;left:0;right:0;top:442px;text-align:center;font:400 13px Mono;color:#7d8599;letter-spacing:.14em">NO COMENTÁRIO FIXADO</div>`, s);
  return t => {
    const a = ap(t, L('h6') - .1, .5); p.style.opacity = a; p.style.transform = `scale(${.85 + .15 * a})`;
    fade(tx, ap(t, L('h6') + .3)); fade(sb, ap(t, L('h6') + .7));
  };
});

function parteCard(id, num, nome) {
  shot(id, null, (s) => {
    const p = el(`<div class="parte"><div class="grande">${num}</div><div><div class="pk">PARTE ${num}</div><div class="pt">${nome}</div></div></div>`, s);
    return t => { const a = ap(t, L(id) - .3, .7); p.style.opacity = a; p.style.transform = `translateX(${(1 - a) * -18}px)`; };
  });
}

// PARTE 1 — O CÉU
parteCard('p1', 1, 'O céu');

shot('c1', 'c4', (s) => {
  const cab = cabecalho(s, 'Parte 1 · O céu', 'Todo céu começa com um <span class="hl">degradê</span>');
  const a = canvasCard(s, 64, 156, 690, 388);
  const cv2 = el(`<canvas width="${a.cv.width}" height="${a.cv.height}"></canvas>`, a.card);
  const ch = el(`<div class="chip" style="left:84px;top:174px">preto → azul</div>`, s);
  const nota = el(`<div class="nota" style="left:820px;top:240px;width:300px">“parece papel de parede”<small>nota · versão 1</small></div>`, s);
  const cores = [['#0b1244', 'azul-marinho', 'no topo'], ['#4a3a7e', 'violeta', 'no meio'], ['#e8957a', 'brilho quente', 'no horizonte']];
  const m = cores.map(([c, n, sub], i) => el(`<div class="mini" style="left:800px;top:${170 + i * 94}px"><div class="num">${i + 1}</div><div><div class="nome">${n}</div><div class="sub">${sub}</div></div><div class="bola" style="background:${c}"></div></div>`, s));
  const ch2 = el(`<div class="chip ambar" style="left:84px;top:174px">3 cores</div>`, s);
  return t => {
    cab(t, L('c1') - .2); fade(a.card, ap(t, L('c1'), .5));
    const o = { t: t + 20, stars: 0, milky: 0, aurora: 0, fireflies: 0 };
    Noite.draw(a.cv, NOITE({ ...o, sky: 'flat' }));
    const troca = ap(t, L('c3') + .2, 1.0);
    cv2.style.opacity = troca; if (troca > 0) Noite.draw(cv2, NOITE(o));
    fade(ch, ap(t, L('c2'), .4) * (1 - troca)); fade(ch2, troca);
    nota.dataset.base = 'rotate(2.5deg)'; fade(nota, ap(t, L('c2') + .5, .4) * (1 - ap(t, L('c3'), .3)));
    const d = LINHA.c3.dur;
    m.forEach((n, i) => fade(n, ap(t, L('c3') + d * (0.28 + i * 0.22), .45)));
  };
});

shot('c4', 'c5', (s) => {
  const cab = cabecalho(s, 'Parte 1 · O céu', 'Uma estrela é <span class="hl">uma linha de números</span>');
  const { j, pre } = janela(s, 64, 156, 500, 330, 'src/noite/estrelas.ts');
  const code = `<span class="k">// estrelas.ts</span>
estrela: {
  x: <span class="n">812</span>,  y: <span class="n">143</span>,
  tamanho: <span class="n">1.4</span>,
  brilho:  <span class="n">0.82</span>,
  cor:     <span class="s">'azul-frio'</span>,
},`;
  const { cv, card } = canvasCard(s, 600, 156, 616, 346);
  const cont = el(`<div class="contador" style="left:600px;top:530px">0<small>estrelas</small></div>`, s);
  return t => {
    cab(t, L('c4') - .2); fade(j, ap(t, L('c4'), .4)); fade(card, ap(t, L('c4') + .2, .5));
    digita(pre, code, (t - L('c4') - .3) / (LINHA.c4.dur * .8));
    const f = inOut((t - L('c4') - .5) / (LINHA.c4.dur));
    Noite.draw(cv, NOITE({ t: t + 20, stars: f, milky: f * .6, aurora: 0, fireflies: 0, ground: true }));
    fade(cont, ap(t, L('c4') + .4));
    cont.firstChild.textContent = Math.round(3000 * f).toLocaleString('pt-BR');
  };
});

shot('c5', 'c7', (s) => {
  const cab = cabecalho(s, 'O erro', 'Todas piscavam <span class="hl">juntas</span>');
  const { cv, card } = canvasCard(s, 240, 146, 800, 450, 'versão 1 · todas no mesmo ritmo');
  const st = el(`<div class="carimbo" style="left:430px;top:520px">Pisca-pisca de Natal</div>`, s);
  return t => {
    cab(t, L('c5') - .2); fade(card, ap(t, L('c5'), .5));
    Noite.draw(cv, NOITE({ t: t + 20, sync: true, aurora: 0, fireflies: 0 }));
    const a = ap(t, L('c6'), .25); st.style.opacity = a; st.style.transform = `rotate(-6deg) scale(${1.5 - .5 * a})`;
  };
});

shot('c7', 'p2', (s) => {
  const cab = cabecalho(s, 'A correção', 'Cada estrela, <span class="hl">seu próprio ritmo</span>');
  const A = canvasCard(s, 64, 172, 560, 315), B = canvasCard(s, 656, 172, 560, 315);
  const c1 = el(`<div class="chip" style="left:80px;top:188px">antes · todas juntas</div>`, s);
  const c2 = el(`<div class="chip ambar" style="left:672px;top:188px">depois · ritmo próprio</div>`, s);
  const c3 = el(`<div class="chip ambar" style="left:672px;top:226px">só 1 em cada 10 pisca</div>`, s);
  return t => {
    cab(t, L('c7') - .2); fade(A.card, ap(t, L('c7'))); fade(B.card, ap(t, L('c7') + .15));
    Noite.draw(A.cv, NOITE({ t: t + 20, sync: true, aurora: 0, fireflies: 0 }));
    Noite.draw(B.cv, NOITE({ t: t + 20, aurora: 0, fireflies: 0 }));
    fade(c1, ap(t, L('c7') + .3)); fade(c2, ap(t, L('c7') + 1.2)); fade(c3, ap(t, L('c7') + LINHA.c7.dur * .6));
  };
});

// PARTE 2 — A AURORA
parteCard('p2', 2, 'A aurora');

shot('a1', 'a3', (s) => {
  const cab = cabecalho(s, 'Parte 2 · A aurora', 'A parte difícil: <span class="hl">a aurora</span>');
  const { cv, card } = canvasCard(s, 240, 146, 800, 450, 'versão 1 · uma faixa sólida, parada');
  const st = el(`<div class="carimbo" style="left:560px;top:330px">Plástico</div>`, s);
  return t => {
    cab(t, L('a1') - .2); fade(card, ap(t, L('a1'), .5));
    Noite.draw(cv, NOITE({ t: t + 20, aurora: ap(t, L('a2'), .4), auroraMode: 'flat', fireflies: 0 }));
    const a = ap(t, L('a2') + LINHA.a2.dur * .7, .25); st.style.opacity = a; st.style.transform = `rotate(-7deg) scale(${1.5 - .5 * a})`;
  };
});

shot('a3', 'a4', (s) => {
  const cab = cabecalho(s, 'Parte 2 · A aurora', 'Cortinas de luz, <span class="hl">em camadas</span>');
  const { cv, card } = canvasCard(s, 64, 156, 690, 388, 'três cortinas, cada uma no seu ritmo');
  const cam = [['verde', 'embaixo', '#5fe0a8'], ['rosa', 'no alto', '#d070d8'], ['escuro', 'sumindo', '#0b1244']];
  const m = cam.map(([n, sub, c], i) => el(`<div class="mini" style="left:800px;top:${170 + i * 94}px"><div class="num">${i + 1}</div><div><div class="nome">${n}</div><div class="sub">${sub}</div></div><div class="bola" style="background:${c}"></div></div>`, s));
  return t => {
    cab(t, L('a3') - .2); fade(card, ap(t, L('a3'), .5));
    Noite.draw(cv, NOITE({ t: t + 20, aurora: ap(t, L('a3') + .2, 1.5), fireflies: 0 }));
    const d = LINHA.a3.dur, marcos = [.52, .68, .84];
    m.forEach((n, i) => {
      fade(n, ap(t, L('a3') + d * (marcos[i] - .1), .4));
      const at = t >= L('a3') + d * marcos[i] && (i === 2 || t < L('a3') + d * marcos[i + 1]);
      n.classList.toggle('ativo', at && t < L('a4') - .1);
    });
  };
});

shot('a4', 'p3', (s) => {
  const cv = el(`<canvas class="full" width="1920" height="1080"></canvas>`, s);
  const ch = el(`<div class="chip" style="left:40px;top:640px">cada cortina, uma velocidade</div>`, s);
  return t => {
    cv.style.transform = `scale(${1.04 - 0.01 * (t - L('a4'))})`;
    Noite.draw(cv, NOITE({ t: t + 20, cam: 0.35, fireflies: .6 }));
    fade(ch, ap(t, L('a4') + .4));
  };
});

// PARTE 3 — O LAGO
parteCard('p3', 3, 'O lago');

shot('l1', 'l3', (s) => {
  const cab = cabecalho(s, 'Parte 3 · O lago', 'Espelho <span class="hl">não é água</span>');
  const { cv, card } = canvasCard(s, 240, 146, 800, 450, 'versão 1 · o céu de cabeça pra baixo');
  const st = el(`<div class="carimbo" style="left:560px;top:470px">Espelho</div>`, s);
  return t => {
    cab(t, L('l1') - .2); fade(card, ap(t, L('l1'), .5));
    Noite.draw(cv, NOITE({ t: t + 20, lake: 'mirror', fireflies: 0, front: false }));
    const a = ap(t, L('l2') + .2, .25); st.style.opacity = a; st.style.transform = `rotate(-6deg) scale(${1.5 - .5 * a})`;
  };
});

shot('l3', 'l5', (s) => {
  const cab = cabecalho(s, 'A correção', 'Faixas finas, <span class="hl">e menos luz</span>');
  const A = canvasCard(s, 64, 172, 560, 315), B = canvasCard(s, 656, 172, 560, 315);
  const c1 = el(`<div class="chip" style="left:80px;top:448px">antes · espelho</div>`, s);
  const c2 = el(`<div class="chip ambar" style="left:672px;top:448px">depois · faixas deslocadas</div>`, s);
  const bar = el(`<div style="position:absolute;left:656px;top:516px;width:560px">
    <div style="display:flex;justify-content:space-between;font:400 12px Mono;color:#8a92a6;letter-spacing:.08em"><span>ESCURECER</span><span class="v">0%</span></div>
    <div style="margin-top:8px;height:6px;border-radius:3px;background:rgba(255,255,255,.12)"><div class="b" style="height:6px;border-radius:3px;background:var(--ambar);width:0"></div></div></div>`, s);
  return t => {
    cab(t, L('l3') - .2); fade(A.card, ap(t, L('l3'))); fade(B.card, ap(t, L('l3') + .15));
    const rip = ap(t, L('l3') + LINHA.l3.dur * .35, 1.2), esc = ap(t, L('l4') + .6, 1.2);
    Noite.draw(A.cv, NOITE({ t: t + 20, lake: 'mirror', fireflies: 0, front: false }));
    Noite.draw(B.cv, NOITE({ t: t + 20, lake: 'ripple', ripple: rip, lakeDark: esc, fireflies: 0, front: false }));
    fade(c1, ap(t, L('l3') + .3)); fade(c2, ap(t, L('l3') + LINHA.l3.dur * .4)); fade(bar, ap(t, L('l4')));
    bar.querySelector('.b').style.width = `${esc * 100}%`; bar.querySelector('.v').textContent = Math.round(esc * 20) + '%';
  };
});

shot('l5', 'f1', (s) => {
  const cv = el(`<canvas class="full" width="1920" height="1080"></canvas>`, s);
  cv.style.transformOrigin = '30% 85%';
  const ch = el(`<div class="chip" style="left:40px;top:640px">cada vaga-lume, o seu caminho</div>`, s);
  return t => {
    const u = t - L('l5');
    cv.style.transform = `scale(${1.45 - 0.012 * u})`;
    Noite.draw(cv, NOITE({ t: t + 20, cam: 0.1 }));
    fade(ch, ap(t, L('l5') + .5));
  };
});

// O PLANO FINAL
shot('f1', 'f2', (s) => {
  const cab = cabecalho(s, 'O plano final', 'Cinco camadas, <span class="hl">uma câmera</span>');
  const nomes = ['céu', 'estrelas', 'aurora', 'montanhas', 'lago + vaga-lumes'];
  const opts = [
    { stars: 0, milky: 0, aurora: 0, ground: false, lake: 'none', fireflies: 0, front: false },
    { aurora: 0, ground: false, lake: 'none', fireflies: 0, front: false },
    { ground: false, lake: 'none', fireflies: 0, front: false },
    { lake: 'none', fireflies: 0, front: false },
    {},
  ];
  const cs = nomes.map((n, i) => {
    const c = canvasCard(s, 66 + i * 232, 200, 220, 124, `${i + 1} · ${n}`);
    Noite.draw(c.cv, NOITE({ t: 23, ...opts[i] }));
    return c;
  });
  const tr = el(`<div style="position:absolute;left:66px;top:410px;width:1148px">
     <div style="font:400 12px Mono;color:#8a92a6;letter-spacing:.1em">CÂMERA</div>
     <div style="margin-top:10px;height:34px;border-radius:8px;background:rgba(255,255,255,.06);position:relative;overflow:hidden">
       <div class="b" style="position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,rgba(233,162,59,.25),var(--ambar));border-radius:8px"></div>
       <div style="position:absolute;left:14px;top:8px;font:600 13px Sans;color:#1c1407">subida lenta ↑ · 20 s</div></div>
     <div style="display:flex;justify-content:space-between;margin-top:8px;font:400 11px Mono;color:#6c748a"><span>0s</span><span>5s</span><span>10s</span><span>15s</span><span>20s</span></div></div>`, s);
  return t => {
    cab(t, L('f1') - .2);
    cs.forEach((c, i) => { const a = ap(t, L('f1') + .25 + i * .3, .4); fade(c.card, a); fade(c.leg, a); });
    fade(tr, ap(t, L('f1') + 1.6)); tr.querySelector('.b').style.width = `${ap(t, L('f1') + 1.9, 1.6) * 100}%`;
  };
});

shot('f2', 'e1', (s) => {
  const cv = el(`<canvas class="full" width="1920" height="1080"></canvas>`, s);
  const leg = el(`<div style="position:absolute;left:0;right:0;top:648px;text-align:center;font:500 14px Mono;letter-spacing:.16em;color:#d9dbe2;text-shadow:0 2px 12px #000">20 S · 600 FRAMES · 100% CÓDIGO</div>`, s);
  return t => {
    const u = (t - L('f2')) / (L('e1') - L('f2'));
    Noite.draw(cv, NOITE({ t: t + 20, cam: 0.95 * inOut(u), shooting: [L('f2') + 26] }));
    cv.style.transform = `scale(${1.03 + 0.03 * u})`;
    fade(leg, ap(t, L('f2') + .2) * (1 - ap(t, E('f2') + 1.2, .6)));
  };
});

// A SKILL GRÁTIS
shot('e1', 'e3', (s) => {
  const cab = cabecalho(s, 'A skill grátis', 'Uma skill, <span class="hl">a noite inteira</span>');
  const itens = ['céu', 'estrelas', 'aurora', 'lago', 'vaga-lumes'];
  const ch = itens.map((n, i) => el(`<div class="chip ${i === 0 ? 'ambar' : ''}" style="left:64px;top:${200 + i * 44}px">${n}</div>`, s));
  const p = el(`<div class="pasta" style="left:250px;top:250px"><div class="aba"></div><div class="corpo">ceu-noturno/</div><div class="tag">GRÁTIS</div></div>`, s);
  const A = janela(s, 560, 156, 650, 236, 'seu-projeto');
  const arv = `seu-projeto/
  .claude/
    skills/
      <span class="n">ceu-noturno/</span>
        SKILL.md`;
  const B = janela(s, 560, 414, 650, 120, 'claude code');
  const pr = `<span class="n">&gt;</span> uma lua cheia sobre o mar, com névoa`;
  return t => {
    cab(t, L('e1') - .2);
    ch.forEach((c, i) => fade(c, ap(t, L('e1') + .2 + i * .15)));
    const a = ap(t, L('e1') + .5, .5); p.style.opacity = a; p.style.transform = `scale(${.85 + .15 * a})`;
    fade(A.j, ap(t, L('e2') - .1)); digita(A.pre, arv, (t - L('e2')) / 1.6);
    fade(B.j, ap(t, L('e2') + LINHA.e2.dur * .55)); digita(B.pre, pr, (t - L('e2') - LINHA.e2.dur * .6) / 1.8);
  };
});

shot('e3', 'fim', (s) => {
  const cv = el(`<canvas class="full" width="1920" height="1080"></canvas>`, s);
  cv.style.filter = 'blur(10px) brightness(.55)'; cv.style.transform = 'scale(1.08)';
  const q = el(`<div class="pergunta">Qual céu no próximo vídeo?</div>`, s);
  const o1 = el(`<div class="opcao" style="left:100px;top:300px"><div class="l">A</div><div class="t">Lua cheia<br>sobre o mar</div></div>`, s);
  const o2 = el(`<div class="opcao" style="left:660px;top:300px"><div class="l">B</div><div class="t">Chuva de meteoros<br>na cidade</div></div>`, s);
  const cm = el(`<div style="position:absolute;left:0;right:0;top:470px;text-align:center;font:400 14px Mono;letter-spacing:.14em;color:#c9cdd6">ME CONTA NOS COMENTÁRIOS</div>`, s);
  let feito = false;
  return t => {
    if (!feito) { Noite.draw(cv, NOITE({ t: 40, cam: 0.5 })); feito = true; }   // fundo estático, desfocado
    fade(q, ap(t, L('e3') - .1));
    const d = LINHA.e3.dur;
    fade(o1, ap(t, L('e3') + d * .45)); fade(o2, ap(t, L('e3') + d * .72)); fade(cm, ap(t, L('e4')));
  };
});

// cartão final do canal
shot('fim', FIM, (s) => {
  const lg = el(`<div class="logo">
    <svg width="74" height="74" viewBox="0 0 74 74"><rect x="2" y="2" width="70" height="70" rx="18" fill="#1d2440" stroke="rgba(255,255,255,.15)"/>
      <text x="13" y="48" font-family="Mono" font-size="30" fill="#f2ede3">{</text><text x="47" y="48" font-family="Mono" font-size="30" fill="#f2ede3">}</text>
      <path d="M37 22 L40 34 L52 37 L40 40 L37 52 L34 40 L22 37 L34 34 Z" fill="#e9a23b"/></svg>
    <div class="nome">Cena em Código</div><div class="tag2">Animação de cinema, feita com Claude Code</div></div>`, s);
  return t => { fade(lg, ap(t, TL.total + .2, .8)); };
});

// ---------------------------------------------------------------- montagem
const raiz = document.getElementById('shots');
const tempo = x => x === 'fim' ? TL.total : (typeof x === 'number' ? x : L(x) - 0.15);
SHOTS.forEach((sh, i) => {
  sh.t0 = i === 0 ? 0 : tempo(sh.de);
  sh.t1 = sh.ate === null ? tempo(SHOTS[i + 1].de) : tempo(sh.ate);
  sh.el = el(`<div class="shot"></div>`, raiz);
  sh.up = sh.build(sh.el);
});
SHOTS.forEach((sh, i) => { if (sh.ate === null) sh.t1 = SHOTS[i + 1].t0; });

// fundo com estrelinhas paradas
(function () {
  const c = document.getElementById('fundo').getContext('2d'), r = rng(77);
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(220,225,255,${.08 + r() * .25})`; const s = r() < .9 ? 1.5 : 2.5; c.fillRect(r() * 1920, r() * 1080, s, s); }
})();

const prog = document.getElementById('progresso'), pills = [...prog.children], selo = document.getElementById('selo');
const FX = 0.35;  // duração do crossfade
function render(t) {
  for (const sh of SHOTS) {
    const a = Math.min(clamp((t - sh.t0) / FX + (sh.t0 === 0 ? 1 : 0)), clamp((sh.t1 - t) / 0.2));
    if (a <= 0) { sh.el.style.display = 'none'; continue; }
    sh.el.style.display = 'block'; sh.el.style.opacity = a; sh.up(t);
  }
  // barra de progresso por etapa e selo da skill grátis
  const etapas = [[L('c1'), L('p2')], [L('a1'), L('a4')], [L('l1'), L('l5')], [L('f1'), L('f2')]];
  let ativo = -1, vis = 0;
  etapas.forEach(([a, b], i) => { if (t >= a - .15 && t < b - .15) { ativo = i; vis = Math.min(clamp((t - a) / .4), clamp((b - .15 - t) / .3)); } });
  prog.style.opacity = vis;
  const parteAtual = t < L('p2') ? 0 : t < L('p3') ? 1 : t < L('f1') ? 2 : 3;
  pills.forEach((p, i) => { p.className = i === parteAtual ? 'on' : i < parteAtual ? 'ok' : ''; p.textContent = (i < parteAtual ? '✓ ' : '') + p.textContent.replace('✓ ', ''); });
  selo.style.opacity = Math.min(clamp((t - L('p1')) / .5), clamp((L('e1') - .2 - t) / .4));
}
window.render = render;
window.DURACAO = FIM;
