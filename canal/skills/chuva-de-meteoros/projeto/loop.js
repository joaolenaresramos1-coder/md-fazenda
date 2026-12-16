// loop.js: grava a cena parada (sem câmera) para virar um vídeo em loop.
// uso: node loop.js pasta segundos_totais '{"modo":"lua"}'   (K4=1 para 4K: 3840x2160)
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const [out, seg, extra, de, passo] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const k4 = process.env.K4 === '1';
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: k4 ? 2 : 1 });
  p.on('pageerror', e => console.error('ERRO:', e.message));
  await p.goto('file://' + path.join(__dirname, 'cena.html') + (k4 ? '?k=4' : ''));
  const o = JSON.parse(extra || '{}'), n = Math.round(+seg * 30);
  for (let f = +(de || 0); f < n; f += +(passo || 1)) {
    await p.evaluate(([o, t]) => go({ ...o, t }), [o, f / 30]);
    await p.screenshot({ path: path.join(out, `f_${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 94 });
  }
  await b.close();
})();
