// busca.js: procura o melhor momento para uma tecla nova (ajuda a montar a partida). Não entra no vídeo.
// uso: node busca.js tecla t0 t1 passo duracoes(sep. por vírgula) horizonte
global.document = { createElement: () => ({ getContext: () => null }) };
const J = require('./jogo.js'), fs = require('fs');
const base = JSON.parse(fs.readFileSync(__dirname + '/partida.json', 'utf8')).teclas;
const [k, a, b, p, durs, hor] = process.argv.slice(2);
const res = [];
for (let t = +a; t <= +b + 1e-9; t += +p) for (const d of durs.split(',').map(Number)) {
  const st = J.simula([...base, [+t.toFixed(3), +(t + d).toFixed(3), k]], +hor), f = st[st.length - 1];
  const nota = f.pegos.length * 10 + f.mortos.length * 15 + f.poderes.length * 30 - f.danos * 50 - f.quedas * 80 + f.x * 0.01 + (f.chegou !== null ? 100 : 0);
  res.push([nota, t.toFixed(2), d, `x ${f.x.toFixed(0)} vag ${f.pegos.length} ini ${f.mortos.length} pod ${f.poderes.length} danos ${f.danos} quedas ${f.quedas}`]);
}
res.sort((x, y) => y[0] - x[0]); (process.env.TODOS ? res : res.slice(0, 8)).forEach(r => console.log(r.map(String).join('  ')));
