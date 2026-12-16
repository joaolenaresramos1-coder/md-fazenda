// faz_terra.js: gera o terra.js (contorno da terra) para a caixa do seu mapa, a partir do Natural Earth (domínio público).
// Precisa de: npm i world-atlas@2 topojson-client@3
// uso: node faz_terra.js lon_oeste lat_sul lon_leste lat_norte [10m|50m|110m] [saida]
//   ex.: node faz_terra.js -80 -45 25 55 10m terra.js
// Dê uma folga de uns 5 graus em volta da caixa do viagem.js. Com 10m, pontos a menos de 0,04 grau do anterior são descartados.
const topo = require('topojson-client'), fs = require('fs'), path = require('path');
const [o, s, l, n, res = '10m', saida = path.join(__dirname, 'terra.js')] = process.argv.slice(2);
if (n === undefined) { console.error('uso: node faz_terra.js lon_oeste lat_sul lon_leste lat_norte [10m|50m|110m] [saida]'); process.exit(1); }
const box = [+o, +s, +l, +n];
const t = JSON.parse(fs.readFileSync(require.resolve(`world-atlas/land-${res}.json`)));
const land = topo.feature(t, t.objects.land);
const aneis = [];
for (const f of land.features) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const p of polys) for (const r of p) {
    if (!r.some(([x, y]) => x > box[0] && x < box[2] && y > box[1] && y < box[3])) continue;
    const d = res === '10m' ? 0.04 : 0, out = [];
    for (const q of r) { const u = out[out.length - 1]; if (!u || Math.hypot(q[0] - u[0], q[1] - u[1]) > d) out.push([+q[0].toFixed(3), +q[1].toFixed(3)]); }
    if (out.length > 3) aneis.push(out);
  }
}
const pts = aneis.reduce((a, r) => a + r.length, 0);
fs.writeFileSync(saida, `// Contornos de terra (Natural Earth ${res}, domínio público, via world-atlas, ISC), caixa ${box.join(', ')}.\nconst TERRA = ${JSON.stringify(aneis)};\n`);
console.log(saida + ':', aneis.length, 'contornos,', pts, 'pontos');
