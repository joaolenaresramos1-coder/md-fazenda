// render_short.js: salva os quadros do Short. uso: node render_short.js pasta [fps] [workers] [tempos,separados,por,vírgula]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const [out, fpsA, wA, so] = process.argv.slice(2); const fps = +(fpsA || 30), nw = +(wA || 4);
fs.mkdirSync(out, { recursive: true });
global.window = {}; eval(fs.readFileSync(path.join(__dirname, 'legendas.js'), 'utf8')); const total = window.SHORT.total + 0.3;
const tempos = so ? so.split(',').map(Number) : [...Array(Math.ceil(total * fps)).keys()].map(i => i / fps);
(async () => {
  const b = await chromium.launch();
  await Promise.all([...Array(nw).keys()].map(async (w) => {
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    p.on('pageerror', e => console.error('ERRO NA PÁGINA:', e.message));
    await p.goto('file://' + path.join(__dirname, 'short.html'));
    for (let i = w; i < tempos.length; i += nw) {
      await p.evaluate(t => quadro(t), tempos[i]);
      const nome = so ? `t_${tempos[i].toFixed(2)}.jpg` : `f_${String(i).padStart(5, '0')}.jpg`;
      await p.screenshot({ path: path.join(out, nome), type: 'jpeg', quality: 92 });
      if (!so && i % 150 === 0) console.log('quadro', i, '/', tempos.length);
    }
  }));
  await b.close(); console.log('FIM', tempos.length);
})();
