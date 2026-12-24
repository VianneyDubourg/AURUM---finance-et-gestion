const test = require('node:test'), assert = require('node:assert/strict'), net = require('node:net'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { Nuage, dossiersNextcloud } = require('../src/principal/nuage'), attendre = async f => { for (let i = 0; i < 150; i++) { if (f()) return; await new Promise(r => setTimeout(r, 20)); } assert.fail('trop long : ' + f); };
test('la pastille suit Nextcloud sans jamais croire un « OK » trop rapide', async () => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-n-'))), f = path.join(dir, 'Aurum.aurum'), adresse = process.platform === 'win32' ? `\\\\.\\pipe\\aurum-essai-${process.pid}` : path.join(dir, 's'); let statut = 'OK', prise; fs.writeFileSync(f, 'x');
  const s = net.createServer(p => { prise = p; p.on('error', () => {}); p.write(`REGISTER_PATH:${dir}\n`); p.on('data', d => { for (const l of String(d).split('\n')) if (l.startsWith('RETRIEVE_FILE_STATUS:')) { const t = `STATUS:${statut}:${l.slice(21)}\n`; p.write(t.slice(0, 9)); p.write(t.slice(9)); } }); }); await new Promise(r => s.listen(adresse, r));
  const vus = []; let ok = null; const N = new Nuage({ adresse, racines: [], change: e => vus.push(e), confirme: r => { ok = r; }, delai: 1e6 }); N.suivre(f, null, 'r1', null); await attendre(() => N.etat === 'ajour'); assert.equal(ok, 'r1');
  N.aEcrit('r2'); assert.equal(N.etat, 'envoi'); N.demander(); await new Promise(r => setTimeout(r, 100)); assert.equal(N.etat, 'envoi', 'OK trop tôt refusé');
  statut = 'SYNC'; N.demander(); await attendre(() => N.vuTravailler); statut = 'OK+SWM'; N.demander(); await attendre(() => N.etat === 'ajour'); assert.equal(ok, 'r2');
  prise.write(`UNREGISTER_PATH:${dir}\n`); await new Promise(r => setTimeout(r, 60)); assert.equal(N.etat, 'ajour', 'déjà envoyé : reste à jour hors ligne'); N.aEcrit('r3'); await attendre(() => N.etat === 'attente'); assert.equal(ok, 'r2');
  N.arreter(); s.close(); prise.destroy();
});
test('hors Nextcloud : simplement enregistré', () => { const N = new Nuage({ adresse: null, racines: [], change() {} }); N.suivre('/x/Aurum.aurum', null, 'r'); assert.equal(N.etat, 'local'); N.arreter(); });
test('trouve le dossier Nextcloud', () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-n-')), c = path.join(d, 'nextcloud.cfg'); fs.writeFileSync(c, `[Accounts]\n0\\Folders\\1\\localPath=${d.replace(/\\/g, '/')}/\n`); assert.equal(dossiersNextcloud(c).length, 1); });
