// foto.js: renderiza uma versão antiga do motor (historico/) num instante.
// uso: node foto.js cidade_v00.js saida.jpg '{"t":0.85}'
const { chromium } = require('playwright'); const path = require('path');
const [versao, saida, o] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.error('ERRO:', e.message));
  await p.goto('file://' + path.join(__dirname, 'versao.html') + '#' + versao); await p.waitForTimeout(200);
  const ms = await p.evaluate(o => go(o), JSON.parse(o || '{"t":0.85}'));
  await p.screenshot({ path: saida, type: 'jpeg', quality: 92 }); console.log(saida, Math.round(ms) + ' ms'); await b.close();
})();
