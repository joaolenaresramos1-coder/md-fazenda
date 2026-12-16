// clipe.js: grava a viagem inteira em N segundos, para ver o movimento (prévia; o vídeo de verdade segue a narração).
// uso: node clipe.js pasta segundos '{"q":1}'   e depois:  ffmpeg -framerate 30 -i pasta/f_%04d.jpg -pix_fmt yuv420p previa.mp4
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const [out, seg, extra] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.error('ERRO:', e.message));
  await p.goto('file://' + path.join(__dirname, 'cena.html'));
  const o = JSON.parse(extra || '{}'), n = Math.round(+seg * 30), dur = Math.max(1, +seg - 2);
  for (let f = 0; f < n; f++) {
    const t = f / 30;
    await p.evaluate(([o, t, dur]) => go({ ...o, t, duracao: dur }), [o, t, dur]);
    await p.screenshot({ path: path.join(out, `f_${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 90 });
  }
  await b.close();
})();
