// clipe.js: grava alguns segundos da cena para ver o movimento.
// uso: node clipe.js pasta segundos '{"modo":"lua"}'
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const [out, seg, extra] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.error('ERRO:', e.message));
  await p.goto('file://' + path.join(__dirname, 'cena.html'));
  const o = JSON.parse(extra || '{}'), n = Math.round(+seg * 30);
  for (let f = 0; f < n; f++) {
    const t = f / 30;
    await p.evaluate(([o, t]) => go({ ...o, t, pan: Math.sin(t * 0.2) * 0.5, zoom: 1 + t * 0.006 }), [o, t]);
    await p.screenshot({ path: path.join(out, `f_${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 90 });
  }
  await b.close();
})();
