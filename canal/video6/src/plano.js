// plano.js: roda a simulação com as teclas de partida.json e mostra o que aconteceu (para montar a partida jogada do vídeo).
// uso: node plano.js [até_segundos] [passo_do_rastro]
global.document = { createElement: () => ({ getContext: () => null }) };
const J = require('./jogo.js'), fs = require('fs');
const teclas = JSON.parse(fs.readFileSync(__dirname + '/partida.json', 'utf8')).teclas;
const ate = +(process.argv[2] || 60), passo = +(process.argv[3] || 0.5);
const st = J.simula(teclas, ate);
let ant = st[0];
for (const s of st) {
  const ev = [];
  if (s.pegos.length > ant.pegos.length) ev.push('vagalume ' + s.pegos[s.pegos.length - 1]);
  if (s.mortos.length > ant.mortos.length) ev.push('desfez inimigo ' + s.mortos[s.mortos.length - 1][0]);
  if (s.poderes.length > ant.poderes.length) ev.push('PODER ' + s.poderes[s.poderes.length - 1]);
  if (s.danos > ant.danos) ev.push('DANO (vidas ' + s.vidas + ')');
  if (s.quedas > ant.quedas) ev.push('CAIU NA ÁGUA');
  if (s.acesas.length > ant.acesas.length) ev.push('lanterna ' + s.acesas[s.acesas.length - 1][0]);
  if (s.chegou !== null && ant.chegou === null) ev.push('CHEGOU NA TOCA');
  if (s.batidaGrande !== ant.batidaGrande) ev.push('bateu na sombra grande');
  if (s.noChao && !ant.noChao) ev.push('pousou');
  const marca = Math.round(s.t * 120) % Math.round(passo * 120) === 0;
  const perto = J.INIMIGOS.map((e, k) => [k, J.posInimigo(e, s.t)]).filter(([k, p]) => !s.mortos.some(([m]) => m === k) && Math.abs(p.x - s.x) < 420).map(([k, p]) => `i${k}@${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' ');
  if (ev.length || marca) console.log(s.t.toFixed(2).padStart(6), 'x', s.x.toFixed(0).padStart(5), 'y', s.y.toFixed(0).padStart(4), s.noChao ? 'chão' : '    ', ev.join(', ').padEnd(26), perto);
  ant = s;
}
const f = st[st.length - 1];
console.log(`FIM: x ${f.x.toFixed(0)} vagalumes ${f.pegos.length}/18 inimigos ${f.mortos.length}/7 poderes ${f.poderes} danos ${f.danos} quedas ${f.quedas} chegou ${f.chegou}`);
