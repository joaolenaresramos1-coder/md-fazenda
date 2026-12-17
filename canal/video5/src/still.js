// still.js: quadros soltos. uso: node still.js pasta 'nome={"cena":"lab","t":3,"w":1080,"h":1920}' ...
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const [out, ...pedidos] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1920 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.error('ERRO NA PÁGINA:', e.message));
  p.on('console', m => console.log('console:', m.text()));
  await p.goto('file://' + path.join(__dirname, 'cena.html'));
  for (const ped of pedidos) {
    const i = ped.indexOf('='), nome = ped.slice(0, i), o = JSON.parse(ped.slice(i + 1));
    o.w = o.w || 1080; o.h = o.h || 1920;
    const ms = await p.evaluate(o => go(o), o);
    await p.screenshot({ path: path.join(out, nome + '.jpg'), type: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: o.w, height: o.h } });
    console.log(nome, Math.round(ms) + ' ms');
  }
  await b.close();
})();
