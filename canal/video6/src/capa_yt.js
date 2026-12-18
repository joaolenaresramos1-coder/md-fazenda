// capa_yt.js — renderiza as capas do YouTube (estilo das referências) em 1280×720.
// uso: node capa_yt.js pasta_saida [A,B,C]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const out = process.argv[2], vs = (process.argv[3] || 'A,B,C').split(',');
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  for (const v of vs) {
    await p.goto('file://' + path.join(__dirname, 'capa_yt.html') + '?v=' + v);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, `capa_${v}_2x.png`) });
    console.log('ok', v);
  }
  await b.close();
})();
