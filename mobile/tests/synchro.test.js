// Le téléphone et l'ordinateur changent le même fichier : rien ne se perd.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), faux = require('./faux-nuage');
const { Nextcloud, Synchro, adresse } = require('../src/nextcloud'), { Donnees } = require('../../src/principal/donnees'), Coffre = require('../../src/principal/coffre');
globalThis.natif = { essai: () => true };
const aller = async (url, { methode = 'GET', entetes, corps } = {}) => { try { const r = await fetch(url, { method: methode, headers: entetes, body: ['GET', 'HEAD'].includes(methode) ? undefined : corps }); return { statut: r.status, entetes: Object.fromEntries(r.headers), corps: await r.text() }; } catch (e) { throw Object.assign(new Error('réseau'), { reseau: true }); } };
async function monde() {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-m-')), nuage = await faux(), pc = path.join(T, 'pc.aurum'), tel = path.join(T, 'tel.aurum'), { D: P, acces } = await Donnees.creer(pc, { nom: 'Alex', motdepasse: '1234' }, {}); nuage.poser('Argent/Aurum.aurum', fs.readFileSync(pc, 'utf8'));
  const c = await Nextcloud.connecter(aller, nuage.adresse, u => fetch(u), async () => {}, () => true), N = new Nextcloud(aller, c); await N.moi(); const [f] = await N.fichiers(), { texte, etag } = await N.lire(f.url); fs.writeFileSync(tel, texte);
  const M = { D: null, m: { url: f.url, etag, rev: Coffre.entete(texte).rev } }, ouvrir = async () => { M.D = await Donnees.ouvrir(tel, acces, '1234', {}); };
  const ici = { rev: () => M.D ? M.D.rev : Donnees.entete(tel).rev, lire: () => { const texte = fs.readFileSync(tel, 'utf8'); return { texte, rev: Coffre.entete(texte).rev }; }, revDe: t => Coffre.entete(t).rev, recevoir(t) { const x = Coffre.entete(t); if (M.D) { if (x.rev === M.D.rev) return true; M.D.absorber(x); if (M.D.aRendre) M.D.enregistrer(); else { fs.writeFileSync(tel, t); M.D.rev = x.rev; } return true; } const y = Donnees.entete(tel); if (y.rev === x.rev) return true; if (y.rev !== M.m.rev) return false; fs.writeFileSync(tel, t); return true; } };
  const S = new Synchro({ nuage: () => N, memoire: () => M.m, garder() {}, ici, change() {} });
  const lePc = () => { const t = nuage.fichiers.get('Argent/Aurum.aurum').t; fs.writeFileSync(pc, t); P.synchroniser(); }, pcEcrit = (id, nom) => { lePc(); P.ecrire([{ c: 'banques', id, v: { nom, couleur: '#1f63e0' } }], nom, 'Alex'); nuage.poser('Argent/Aurum.aurum', fs.readFileSync(pc, 'utf8')); }, telEcrit = (id, nom) => M.D.ecrire([{ c: 'banques', id, v: { nom, couleur: '#1f63e0' } }], nom, 'Alex');
  const noms = async () => { const t = nuage.fichiers.get('Argent/Aurum.aurum').t, p = path.join(T, 'lu.aurum'); fs.writeFileSync(p, t); const E = await Donnees.ouvrir(p, acces, '1234', {}); return Object.values(E.liste('banques')).map(b => b.nom).sort().join(); };
  return { T, nuage, P, M, S, N, ouvrir, pcEcrit, telEcrit, noms, tel, acces, fin: () => { nuage.fermer(); fs.rmSync(T, { recursive: true }); } };
}
test('adresses tapées ou collées', () => {
  for (const [a, b] of [['nuage.exemple.fr', 'https://nuage.exemple.fr'], [' https://x.fr/nextcloud/index.php/apps/files/?dir=/ ', 'https://x.fr/nextcloud'], ['https://x.fr/apps/dashboard/', 'https://x.fr'], ['x.fr:8443/', 'https://x.fr:8443']]) assert.equal(adresse(a), b);
  globalThis.natif = { essai: () => false }; assert.throws(() => adresse('http://x.fr'), /https/); globalThis.natif = { essai: () => true }; assert.throws(() => adresse('bonjour'), /incomprise/);
});
test('chacun son tour, puis en même temps', async () => {
  const w = await monde(); await w.ouvrir();
  w.pcEcrit('b1', 'Pc'); await w.S.lancer(); assert.equal(w.M.D.lire('banques', 'b1').nom, 'Pc'); assert.equal(w.S.etat, 'ajour'); assert.equal(w.M.D.rev, w.M.m.rev);
  w.telEcrit('b2', 'Tel'); await w.S.lancer(); assert.equal(await w.noms(), 'Pc,Tel');
  w.telEcrit('b3', 'Tel3'); w.pcEcrit('b4', 'Pc4'); await w.S.lancer(); assert.equal(await w.noms(), 'Pc,Pc4,Tel,Tel3'); assert.equal(w.S.etat, 'ajour');
  w.telEcrit('b5', 'Tel5'); w.nuage.avantPut = () => w.pcEcrit('b6', 'Pc6'); await w.S.lancer(); assert.equal(await w.noms(), 'Pc,Pc4,Pc6,Tel,Tel3,Tel5'); // l'ordinateur passe juste entre la lecture et l'envoi
  const avant = w.nuage.demandes.length; await w.S.lancer(); assert.equal(w.nuage.demandes.length, avant + 1); w.fin(); // rien de neuf : une seule demande
});
test('sans réseau, puis réponse perdue', async () => {
  const w = await monde(); await w.ouvrir(); w.nuage.panne = true; w.telEcrit('b1', 'Hors ligne'); await w.S.lancer(); assert.equal(w.S.etat, 'attente'); w.nuage.panne = false; w.nuage.perdu = true; await w.S.lancer(); assert.equal(w.S.etat, 'attente'); await w.S.lancer(); assert.equal(w.S.etat, 'ajour'); assert.equal(await w.noms(), 'Hors ligne'); w.fin();
});
test('verrouillé : envoie ce qui attend, mais ne réunit pas sans la clé', async () => {
  const w = await monde(); await w.ouvrir(); w.nuage.panne = true; w.telEcrit('b1', 'Un'); await w.S.lancer(); w.M.D = null; w.nuage.panne = false; await w.S.lancer(); assert.equal(await w.noms(), 'Un');
  w.pcEcrit('b2', 'Deux'); await w.S.lancer(); assert.equal(w.S.etat, 'ajour'); await w.ouvrir(); assert.ok(w.M.D.lire('banques', 'b2'));
  w.nuage.panne = true; w.telEcrit('b3', 'Trois'); w.M.D = null; w.nuage.panne = false; w.pcEcrit('b4', 'Quatre'); await w.S.lancer(); assert.equal(w.S.etat, 'attente'); assert.match(w.S.detail, /mot de passe/); assert.equal(await w.noms(), 'Deux,Quatre,Un'); await w.ouvrir(); await w.S.lancer(); assert.equal(await w.noms(), 'Deux,Quatre,Trois,Un'); w.fin();
});
test('accès retiré, fichier déplacé, fichier abîmé, version plus récente', async () => {
  const w = await monde(); await w.ouvrir(); w.telEcrit('b1', 'Garde'); const f = w.nuage.fichiers.get('Argent/Aurum.aurum'), j = w.nuage.jeton;
  w.nuage.jeton = 'x'; await w.S.lancer(); assert.equal(w.S.etat, 'erreur'); assert.match(w.S.detail, /Reconnecte/); w.nuage.jeton = j;
  w.nuage.fichiers.delete('Argent/Aurum.aurum'); await w.S.lancer(); assert.match(w.S.detail, /plus à cet endroit/); assert.equal(w.nuage.fichiers.size, 0); // jamais recréé tout seul
  w.nuage.poser('Argent/Aurum.aurum', f.t.slice(0, 300)); await w.S.lancer(); assert.match(w.S.detail, /abîmé/); assert.equal(w.nuage.fichiers.get('Argent/Aurum.aurum').t.length, 300);
  w.nuage.poser('Argent/Aurum.aurum', JSON.stringify({ ...JSON.parse(f.t), rev: 'z', version: 99 })); await w.S.lancer(); assert.match(w.S.detail, /plus récente/); assert.equal(JSON.parse(w.nuage.fichiers.get('Argent/Aurum.aurum').t).version, 99);
  w.nuage.poser('Argent/Aurum.aurum', f.t); await w.S.lancer(); assert.equal(await w.noms(), 'Garde'); w.fin();
});
test('recherche sans SEARCH, copies en conflit ignorées, serveur qui compresse', async () => {
  const w = await monde(); w.nuage.chercher = false; w.nuage.poser('a/b/c/Autre & co.aurum', 'x'); w.nuage.poser('Argent/Aurum (conflicted copy 2026).aurum', 'x'); assert.deepEqual((await w.N.fichiers()).map(x => x.chemin), ['Argent/Aurum.aurum', 'a/b/c/Autre & co.aurum']);
  w.nuage.gzip = true; await w.ouvrir(); w.pcEcrit('b1', 'A'); await w.S.lancer(); w.telEcrit('b2', 'B'); await w.S.lancer(); assert.equal(await w.noms(), 'A,B'); await w.N.oublier(); await assert.rejects(w.N.moi(), /Reconnecte/); w.fin();
});
