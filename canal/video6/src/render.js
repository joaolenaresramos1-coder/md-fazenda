// render.js — abre a página no Chromium e salva cada frame como imagem.
// uso: node render.js timeline.json pasta_frames [fps] [workers] [só_estes_tempos_separados_por_vírgula]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [tlPath, outDir, fpsArg, wArg, soTempos] = process.argv.slice(2);
const fps = +(fpsArg || 30), workers = +(wArg || 4);
const tl = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
fs.writeFileSync(path.join(__dirname, 'timeline.js'), 'window.TL = ' + JSON.stringify(tl) + ';\n');
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--disable-gpu-vsync', '--force-color-profile=srgb'] });
  const abre = async () => {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
    p.on('pageerror', e => console.error('ERRO NA PÁGINA:', e.message));
    await p.goto('file://' + path.join(__dirname, 'index.html'));
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => window.PRONTO || null);
    return p;
  };
  if (soTempos) {                          // modo de checagem: só alguns tempos
    const p = await abre();
    for (const ts of soTempos.split(',')) {
      const t = +ts; await p.evaluate(t => render(t), t);
      await p.screenshot({ path: path.join(outDir, `t_${t.toFixed(2)}.jpg`), type: 'jpeg', quality: 90 });
    }
    await browser.close(); return;
  }
  const p0 = await abre(); const dur = await p0.evaluate(() => DURACAO); await p0.close();
  const total = Math.ceil(dur * fps), bloco = Math.ceil(total / workers);
  console.log('frames', total, 'duração', dur);
  // FALTAM=1: só os quadros que ainda não existem, alternados entre os workers (f % workers), para dividir por igual
  const nome = (f) => path.join(outDir, `f_${String(f).padStart(5, '0')}.jpg`);
  const faltam = process.env.FALTAM ? [...Array(total).keys()].filter(f => !fs.existsSync(nome(f))) : null;
  if (faltam) console.log('faltam', faltam.length);
  await Promise.all([...Array(workers)].map(async (_, w) => {
    const p = await abre();
    const meus = faltam ? faltam.filter((_, i) => i % workers === w) : [...Array(Math.max(0, Math.min(total, (w + 1) * bloco) - w * bloco)).keys()].map(i => w * bloco + i);
    for (const f of meus) {
      await p.evaluate(t => render(t), f / fps);
      await p.screenshot({ path: path.join(outDir, `f_${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
      if (f % 300 === 0) console.log('worker', w, 'frame', f);
    }
  }));
  await browser.close();
})();
