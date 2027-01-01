// De quoi piloter l'appli dans un vrai Android : la page par Playwright, le reste (fenêtres du système, boutons) par adb.
const { _android } = require('playwright'), { execSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const PKG = 'app.aurum.mobile.essai', adb = c => execSync('adb ' + c, { encoding: 'utf8', timeout: 60000, maxBuffer: 5e7 }), dormir = n => new Promise(r => setTimeout(r, n));
module.exports = cap => {
  fs.mkdirSync(cap, { recursive: true }); let d;
  const photo = n => fs.writeFileSync(path.join(cap, n + '.png'), execSync('adb exec-out screencap -p', { maxBuffer: 5e7, timeout: 30000 })), devant = () => /(?:topResumedActivity|mResumedActivity|ResumedActivity)[^\n]*?([\w.]+)\//.exec(adb('shell dumpsys activity activities'))?.[1], attendre = async (f, q, n = 30) => { for (let i = 0; i < n; i++) { if (await f()) return; await dormir(1000); } throw new Error('Trop long : ' + q); };
  const ecran = () => { try { adb('shell uiautomator dump /sdcard/u.xml'); return adb('shell cat /sdcard/u.xml'); } catch { return ''; } }, toucher = motif => { for (const [n] of ecran().matchAll(/<node [^>]*>/g)) { const t = /text="([^"]*)"/.exec(n)[1] || /content-desc="([^"]*)"/.exec(n)[1], b = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(n); if (motif.test(t) && b) { adb(`shell input tap ${(+b[1] + +b[3]) >> 1} ${(+b[2] + +b[4]) >> 1}`); return true; } } return false; };
  // L'émulateur arrête parfois l'appli quand un service de Google tombe : on la relance et on reprend la page.
  const page = async () => { for (let n = 0; ; n++) try { [d] = await _android.devices(); d.setDefaultTimeout(40000); adb(`shell am start -n ${PKG}/app.aurum.mobile.Ecran`); const p = await (await d.webView({ pkg: PKG })).page(); p.setDefaultTimeout(30000); await p.evaluate(() => 1); return p; } catch (e) { if (n > 2) throw e; await dormir(2000); } };
  const montrer = () => adb(`shell am start -n ${PKG}/app.aurum.mobile.Ecran`);
  // Connexion à Nextcloud : le navigateur s'ouvre, Nextcloud accepte, on revient dans l'appli.
  const connecter = async (p, F, port, entre) => { await p.fill('#n-ou', `http://10.0.2.2:${port}/nc`); await p.click('.principal'); await attendre(() => F.demandes.some(x => /login\/v2$/.test(x)), 'demande de connexion'); await attendre(() => devant() !== PKG, 'le navigateur ne s’ouvre pas'); F.accepte = true; await dormir(3000); entre?.(); montrer(); try { await p.waitForSelector('#v-mdp'); } catch { p = await page(); if (await p.locator('#n-ou').count()) { await p.fill('#n-ou', `http://10.0.2.2:${port}/nc`); await p.click('.principal'); await dormir(5000); montrer(); } await p.waitForSelector('#v-mdp'); } return p; };
  // Un essai bloqué s'arrête et dit où, au lieu de durer des heures.
  const limite = (ou, minutes) => setTimeout(() => { console.log('ÉCHEC bloqué à', ou()); try { photo('echec-bloque'); console.log(adb('logcat -d -t 400 AndroidRuntime:E chromium:I *:S').slice(-3000)); } catch { /* téléphone perdu */ } process.exit(1); }, minutes * 6e4);
  return { limite, PKG, adb, dormir, photo, devant, attendre, ecran, toucher, page, montrer, connecter };
};
