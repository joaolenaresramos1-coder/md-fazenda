// thumbs.js: renderiza as opções de capa (1280x720) e a versão pequena (320x180)
const { chromium } = require('playwright'); const path = require('path');
const out = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.error('ERRO:', e.message));
  for (const v of [1, 2, 3, 4]) {
    await p.goto('file://' + path.join(__dirname, 'thumb.html') + '?v=' + v);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(out, `capa_${v}.jpg`), type: 'jpeg', quality: 92 });
  }
  await b.close();
})();
