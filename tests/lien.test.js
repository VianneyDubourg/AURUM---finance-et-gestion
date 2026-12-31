const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), fausse = require('./fausse-banque'), { Lien, propre, soldeDe, operations, RETOUR } = require('../src/principal/lien'), { Donnees } = require('../src/principal/donnees'), { importer } = require('../src/principal/import'), Cmd = require('../src/principal/commandes'), K = require('../src/commun/calcul');
const auj = K.jourLocal(), j = n => K.plus(auj, -n);
async function pret() {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-l-')), B = await fausse(), { D, acces } = await Donnees.creer(path.join(T, 'A.aurum'), { nom: 'Alex', motdepasse: '1234', reglages: { devise1: 'EUR', devise2: 'AUD' } }, {}), cmd = t => { const r = Cmd.analyser(D, acces, t); assert.ok(r.lignes.every(l => l.ok), JSON.stringify(r.lignes)); D.ecrire(r.changements, 'x', 'Alex'); };
  cmd('compte | Boursorama | Courant | courant | EUR\ncompte | Boursorama | Livret | epargne | EUR'); const L = new Lien({ aller: fetch, dossier: () => path.join(T, 'profil'), base: B.adresse }); L.ouvrir(D); const nom = n => Object.keys(D.liste('comptes')).find(k => D.lire('comptes', k).nom === n), a = D.droits(acces);
  const relier = async () => { await L.banques('FR'); await L.connecter('Boursorama Banque', 'FR'); return L.retour(`${RETOUR}?state=${B.etat}&code=bon`); }, noter = (lots, choix) => { const r = importer(D, a, lots, choix); if (r.changements.length) D.ecrire(r.changements, r.titre, 'Alex'); L.ranger(lots, choix); return r; };
  const solde = (k, d) => Object.values(D.liste('releves')).find(r => r.compte === k && r.date === d)?.montant; return { T, B, D, L, a, nom, relier, noter, solde, cmd };
}
test('la clé, la banque, la première lecture, puis la suite toute seule', async () => {
  const { T, B, D, L, a, nom, relier, noter, solde } = await pret(), courant = nom('Courant'), livret = nom('Livret'); try {
    await assert.rejects(L.cle('rien', B.id), /pas la clé/); await assert.rejects(L.cle(B.pem, 'x'), /identifiant/); await assert.rejects(L.cle(B.pem, '00000000-0000-0000-0000-000000000000'), /refuse cette clé/); B.app.redirect_urls = []; await assert.rejects(L.cle(B.pem, B.id), /adresse de retour/); assert.equal(L.resume().app, null); B.app.redirect_urls = [RETOUR]; await L.cle(B.pem, B.id);
    assert.deepEqual((await L.banques('FR')).map(b => b.nom), ['Boursorama Banque', 'Fortuneo']); const k = await relier(), dem = B.vus.find(v => v.u === '/auth').corps; assert.equal(dem.redirect_url, RETOUR); assert.ok(Date.parse(dem.access.valid_until) < Date.now() + 180 * 864e5); await assert.rejects(L.retour(`${RETOUR}?state=${B.etat}&code=bon`), /trop long/);
    // rien de lisible sur le disque, et rien de secret vers l'écran
    const disque = fs.readdirSync(path.join(T, 'profil')).map(f => fs.readFileSync(path.join(T, 'profil', f), 'utf8')).join(''); assert.doesNotMatch(disque, /PRIVATE|sess-|Boursorama/); const vu = JSON.stringify([L.resume(), L.x.sessions]); assert.doesNotMatch(vu, /FR76/); assert.doesNotMatch(JSON.stringify(L.resume()), /PRIVATE|sess-/); assert.equal(L.resume().banques[0].cartes, 1);
    const { lots } = await L.lire(k); assert.equal(lots.length, 2); assert.equal(lots[0].ops.length, 4); assert.equal(lots[0].devise, 'EUR'); assert.deepEqual(lots[1].ancre, { d: auj, v: 5000, banque: true, ferme: true });
    let v = importer(D, a, lots, [{ compte: courant }, { compte: livret }]); assert.equal(v.apercus[0].solde, 2549.5); noter(lots, [{ compte: courant, solde: 2549.5 }, { compte: livret }]); assert.equal(solde(courant, j(1)), 2549.5); assert.equal(solde(livret, auj), 5000);
    // le lendemain : deux opérations de plus, le solde se suit sans question
    B.ops.unshift(B.op(0, -49.5, 'CARTE LIBRAIRIE')); B.solde = 2500; L.x.sessions[0].essai = 0; assert.deepEqual(L.aLire(), [k]); const r = await L.lire(k, true), choix = L.destinations(r.lots).map(c => ({ compte: c })); assert.equal(choix[0].compte, courant); v = importer(D, a, r.lots, choix); assert.ok(propre(v.apercus[0]), JSON.stringify(v.apercus[0])); noter(r.lots, choix); assert.equal(solde(courant, auj), 2500); assert.deepEqual(L.aLire(), []);
    // rouvert : le lien est toujours là ; détaché : la banque est prévenue
    const M = new Lien({ aller: fetch, dossier: () => path.join(T, 'profil'), base: B.adresse }); M.ouvrir(D); assert.equal(M.resume().banques[0].comptes.length, 2); await M.detacher(k); assert.ok(B.vus.some(x => x.m === 'DELETE')); await M.oublier(); assert.equal(fs.readdirSync(path.join(T, 'profil')).length, 0);
  } finally { B.fermer(); }
});
test('un solde écrit à la main n’est jamais remplacé tout seul', async () => {
  const { B, D, L, a, nom, relier, cmd } = await pret(), livret = nom('Livret'); try { await L.cle(B.pem, B.id); const k = await relier(); cmd('solde | Boursorama | Livret | 4800'); const { lots } = await L.lire(k), v = importer(D, a, lots, [{ compte: null }, { compte: livret }]); assert.deepEqual(v.apercus[1].conflits, [{ d: auj, note: 4800, releve: 5000 }]); assert.equal(propre(v.apercus[1]), false); assert.equal(v.changements.length, 0); } finally { B.fermer(); }
});
test('refus, accord terminé, trop de lectures, opération illisible', async () => {
  const { B, L, relier } = await pret(); try {
    await L.cle(B.pem, B.id); await L.banques('FR'); await L.connecter('Fortuneo', 'FR'); assert.equal(L.estRetour('https://autre.exemple/?state=' + B.etat), false); await assert.rejects(L.retour(`${RETOUR}?state=autre&code=bon`), /bonne adresse/); await assert.rejects(L.retour(`${RETOUR}?state=${B.etat}&error=access_denied`), /refusé ou annulé/); B.vide = true; await assert.rejects(relier(), /Link accounts/); B.vide = false; const k = await relier();
    B.ops.push({ ...B.op(3, 5, 'x'), credit_debit_indicator: undefined }); const r = await L.lire(k); assert.match(r.refus[0], /ne se laisse pas lire/); assert.equal(r.lots.length, 1); B.ops.pop();
    B.erreur = { sur: /balances/, statut: 429, code: 'ASPSP_RATE_LIMIT_EXCEEDED' }; await assert.rejects(L.lire(k), /quelques lectures/); B.erreur = null; await assert.rejects(L.lire(k), /quelques lectures/); L.x.sessions[0].repos = 0; B.erreur = { sur: /transactions/, code: 'EXPIRED_SESSION' }; await assert.rejects(L.lire(k), /Reconnecte/); assert.equal(L.resume().banques[0].expiree, true); assert.deepEqual(L.aLire(), []);
    B.erreur = null; L.x.sessions[0].comptes[0].compte = 'c1'; await relier(); assert.equal(L.x.sessions.length, 1); assert.equal(L.x.sessions[0].comptes[0].compte, 'c1');
  } finally { B.fermer(); }
});
test('le bon solde et le bon sens', () => {
  const b = (t, a, d, s) => ({ balance_type: t, reference_date: d, balance_amount: { amount: a, currency: 'EUR' }, credit_debit_indicator: s }); assert.equal(soldeDe([b('XPCD', '1', auj), b('CLBD', '12.5', auj, 'DBIT')], auj).n, -12.5); assert.deepEqual([b('CLBD', '9', j(30)), b('ITAV', '3', auj)].map(x => soldeDe([x], auj).ferme), [false, false]); assert.equal(soldeDe([b('CLBD', '9', j(30)), b('ITAV', '3', auj)], auj).n, 3); assert.equal(soldeDe([b('CLBD', '9', j(1)), b('ITBD', '7', auj)], auj).n, 7); assert.equal(soldeDe([], auj), null);
  assert.throws(() => operations([{ status: 'BOOK', transaction_amount: { amount: '' }, credit_debit_indicator: 'DBIT' }], auj));
});
test('la banque ajoute une opération à une date passée, ou donne le solde d’hier', async () => {
  const { B, D, L, a, nom, relier, noter, solde } = await pret(), courant = nom('Courant'); try {
    await L.cle(B.pem, B.id); const k = await relier(), lire = async seul => { const r = await L.lire(k, seul), choix = r.lots.map(x => ({ compte: x.hash === 'h1' ? courant : null })); return { r, choix, v: importer(D, a, r.lots, choix).apercus[0] }; };
    B.quand = j(1); B.solde = 2549.5; B.ops.unshift(B.op(0, -49.5, 'CARTE')); let x = await lire(); assert.equal(x.v.solde, 2500); assert.equal(x.v.quand, j(1)); noter(x.r.lots, [{ compte: courant, solde: 2500 }, { compte: null }]); assert.equal(solde(courant, auj), 2500); assert.equal(solde(courant, j(1)), 2549.5);
    B.quand = null; B.ops.push(B.op(7, -200, 'PRLV TARDIF')); B.ops.sort((p, q) => p.booking_date < q.booking_date ? 1 : -1); B.solde = 2300; x = await lire(true); assert.ok(propre(x.v), JSON.stringify(x.v)); assert.equal(x.v.solde, 2300); noter(x.r.lots, x.choix); assert.equal(solde(courant, auj), 2300); assert.equal(solde(courant, j(20)), 1919.5);
    B.solde = 2000; x = await lire(true); assert.equal(propre(x.v), false); assert.equal(x.v.solde, 2000); // rien n'explique l'écart : on demande
  } finally { B.fermer(); }
});
test('livret ancien, deux clients de la même banque, pas d’Internet', async () => {
  const { B, D, L, a, nom, relier, noter, solde } = await pret(), livret = nom('Livret'); try {
    await L.cle(B.pem, B.id); const k = await relier(); let r = await L.lire(k); noter(r.lots, [{ compte: null }, { compte: livret }]); B.quand = j(60); B.livret = 4000; r = await L.lire(k, true); const v = importer(D, a, r.lots, [{ compte: livret }]); assert.equal(propre(v.apercus[0]), false); assert.equal(v.apercus[0].fin, j(60)); assert.equal(solde(livret, auj), 5000);
    B.autre = true; await relier(); assert.equal(L.x.sessions.length, 2); B.autre = false; await relier(); assert.equal(L.x.sessions.length, 2);
    const vrai = L.aller; L.x.sessions.forEach(s => { s.essai = 0; s.comptes[0].compte = 'c'; }); L.aller = async () => { throw new Error('coupé'); }; const n = L.aLire().length; await assert.rejects(L.lire(L.aLire()[0]), /connexion à Internet/); assert.equal(L.aLire().length, n); L.aller = vrai; await L.connecter('Fortuneo', 'FR').catch(() => {}); L.aller = async () => { throw new Error('coupé'); }; const url = `${RETOUR}?state=${B.etat}&code=bon`; await assert.rejects(L.retour(url), /connexion à Internet/); L.aller = vrai; await L.retour(url);
  } finally { B.fermer(); }
});
