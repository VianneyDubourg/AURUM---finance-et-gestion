// node maquettes/capture.js 1-clair [route] [suffixe] : capture une maquette en 1600×1000, à double densité.
const { chromium } = require('playwright'), path = require('path');
(async () => { const [n, route = '', suf = 'accueil'] = process.argv.slice(2), b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
  const p = await (await b.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2, ignoreHTTPSErrors: true })).newPage(); p.on('pageerror', e => console.log('ERREUR', e.message));
  await p.goto('file://' + path.join(__dirname, n, 'index.html') + (route ? '#' + route : '')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1200);
  console.log(n, JSON.stringify(await p.evaluate(() => ({ debordeX: document.documentElement.scrollWidth - innerWidth, debordeY: document.documentElement.scrollHeight - innerHeight }))));
  await p.screenshot({ path: path.join(__dirname, 'captures', `${n}-${suf}.png`) }); await b.close(); })();
