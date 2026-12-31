// La file des documents : ce qui pourrait remplacer un bon fichier par un vieux, ou en bloquer d'autres.
const test = require('node:test'), assert = require('node:assert/strict'), Module = require('node:module'), path = require('node:path');
const F = new Map(); globalThis.natif = { sorte: p => F.has(p) ? 'f' : [...F.keys()].some(k => k.startsWith(p + '/')) ? 'd' : '', taille: p => F.get(p).length, lire: p => F.has(p) ? F.get(p).toString('base64') : null, ecrire: (p, t) => { F.set(p, Buffer.from(t, 'base64')); return ''; }, renommer: (a, b) => { if (!F.has(a)) return 'ENOENT'; F.set(b, F.get(a)); F.delete(a); return ''; }, oter: p => { for (const k of [...F.keys()]) if (k === p || k.startsWith(p + '/')) F.delete(k); }, dossier: () => '', liste: () => '[]' };
const charge = Module._load; Module._load = (n, p, ...x) => n === 'node:path' ? path.posix : n === 'node:fs' && /src[\\/]documents/.test(p?.filename || '') ? charge(path.join(__dirname, '../src/cales/fs'), p, ...x) : charge(n, p, ...x); const { Documents } = require('../src/documents'), { Synchro } = require('../src/nextcloud'); Module._load = charge;
const f = 'Studio b1/Bilan.pdf', p = '/documents/' + f, tour = () => new Promise(r => setTimeout(r, 5));
function neuf(plus = {}) {
  F.clear(); const s = { file: [], la: new Map(), fiches: [], envois: [], coupe: null, attendre: null, adresse: 'https://n/A.aurum' }; const cle = u => decodeURIComponent(u.split('documents/')[1]);
  s.N = { empreinte: e => e.etag, refus: n => new Error('refus ' + n), demander: async (u, m) => { if (m === 'DELETE') { s.la.delete(cle(u)); return { statut: 204 }; } return { statut: s.la.has(cle(u)) ? 200 : 404 }; } }; s.nuage = s.N;
  s.d = new Documents({ nuage: () => s.nuage, adresse: () => s.adresse, file: () => s.file, garder: l => { s.file = l; }, fiches: () => s.fiches, envoyer: async (N, u, de) => { const k = cle(u); s.envois.push(k); await s.attendre?.(k); if (s.coupe === k) throw Object.assign(new Error('coupé'), { reseau: true }); s.la.set(k, String(F.get(de))); return { statut: 201, entetes: { etag: 'e' + s.envois.length } }; }, prendre: async (N, u, vers) => { const t = s.la.get(cle(u)); await s.attendre?.(cle(u)); if (t === undefined) return { statut: 404 }; F.set(vers, Buffer.from(t)); return { statut: 200, entetes: { etag: 'p' } }; }, ...plus }); return s;
}
const poser = (s, g, t, e) => { F.set('/documents/' + g, Buffer.from(t)); s.d.range(g, null, e); };
test('un PDF refait ailleurs entre-temps n’est ni écrasé ni supprimé', async () => {
  const s = neuf(); s.la.set(f, 'ordinateur'); poser(s, f, 'téléphone', 'vieille'); s.fiches = null; await s.d.vider(() => true); assert.equal(s.file.length, 1); assert.equal(s.la.get(f), 'ordinateur'); // verrouillé : rien ne bouge
  s.fiches = [{ empreinte: 'neuve' }]; await s.d.vider(() => true); assert.equal(s.la.get(f), 'ordinateur'); assert.deepEqual(s.file, []); assert.ok(!F.has(p)); await s.d.assurer(p); assert.equal(String(F.get(p)), 'ordinateur');
  s.d.jeter(p); await s.d.vider(() => true); assert.equal(s.la.get(f), 'ordinateur'); s.d.jeter(p); s.fiches = []; await s.d.vider(() => true); assert.ok(!s.la.has(f));
  poser(s, f, 'le mien', 'x'); s.fiches = [{ empreinte: 'x' }]; await s.d.vider(() => true); assert.equal(s.la.get(f), 'le mien');
});
test('un téléchargement en retard ne remplace pas ce qui vient d’être fait ici', async () => {
  const s = neuf(); s.la.set(f, 'ancien'); let lacher; s.attendre = () => new Promise(r => { lacher = r; }); const t = s.d.assurer(p); await tour(); poser(s, f, 'nouveau'); lacher(); await t; s.attendre = null; assert.equal(String(F.get(p)), 'nouveau'); await s.d.vider(() => true); assert.equal(s.la.get(f), 'nouveau'); assert.ok(![...F.keys()].some(k => k.startsWith('/import')));
});
test('rien ne revient sur le téléphone après une déconnexion ou un changement de fichier', async () => {
  for (const partir of [s => { s.nuage = null; }, s => { s.adresse = 'https://n/B.aurum'; }]) { const s = neuf(); s.la.set(f, 'bail'); let lacher; s.attendre = () => new Promise(r => { lacher = r; }); const t = s.d.assurer(p); await tour(); partir(s); s.d.oublier(); lacher(); await assert.rejects(t, /à nouveau/); assert.deepEqual([...F.keys()], []); }
});
test('un envoi coupé laisse passer les autres', async () => {
  const s = neuf(); poser(s, 'a/video.mp4', 'v'); poser(s, 'a/1.jpg', '1'); poser(s, 'a/2.jpg', '2'); s.coupe = 'a/video.mp4'; await assert.rejects(s.d.vider(() => true)); await assert.rejects(s.d.vider(() => true)); assert.deepEqual([...s.la.keys()], ['a/1.jpg', 'a/2.jpg']); assert.deepEqual(s.file.map(x => x.f), ['a/video.mp4']);
});
test('un changement de comptes passe entre deux documents', async () => {
  const s = neuf(), ordre = []; let rev = 1; for (const x of 'abc') poser(s, `a/${x}.jpg`, x); const m = { url: 'u', etag: 'e', rev: 1 }; s.attendre = k => { ordre.push(k); if (k === 'a/a.jpg') rev = 2; };
  Object.assign(s.N, { lire: async () => null, ecrire: async () => { ordre.push('comptes'); return { etag: 'z' }; } }); const y = new Synchro({ docs: s.d, nuage: () => s.N, memoire: () => m, garder() {}, change() {}, ici: { rev: () => rev, lire: () => ({ texte: '', rev }) } }); await y.lancer(); assert.deepEqual(ordre, ['a/a.jpg', 'comptes', 'a/b.jpg', 'a/c.jpg']); assert.equal(y.etat, 'ajour');
});
