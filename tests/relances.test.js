// Relances de loyer. Tous les noms et montants sont inventés.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const K = require('../src/commun/calcul'), { Donnees } = require('../src/principal/donnees'), Cmd = require('../src/principal/commandes');
const D0 = plus => ({ biens: { s: { nom: 'Studio', devise: 'EUR' } }, baux: { b: { bien: 's', locataire: 'Camille Essai', debut: '2026-10-01', jour: 5, montants: [{ loyer: 600 }] } }, recettes: { r1: { bien: 's', bail: 'b', mois: '2026-10', montant: 600, date: '2026-10-04', libelle: 'x' } }, virements: {}, comptes: { c: { nom: 'Courant', type: 'courant', devise: 'EUR', loyers: [{ bail: 'b', de: '2026-09-01', au: '2026-11-30' }] } }, relances: {}, ...plus });
const R = (d, j, delais) => K.relances(d, j, delais)[0];
test('J+1 alerte, J+5 rappel, J+15 relance ferme ; les délais se règlent', () => {
  const d = D0(); assert.equal(R(d, '2026-11-05'), undefined); assert.deepEqual(['2026-11-06', '2026-11-09', '2026-11-10', '2026-11-19', '2026-11-20'].map(j => [R(d, j).jours, R(d, j).sorte]), [[1, null], [4, null], [5, 'rappel'], [14, 'rappel'], [15, 'ferme']]);
  assert.equal(R(d, '2026-11-07', { alerte: 3 }), undefined); assert.equal(R(d, '2026-11-08', { alerte: 3, rappel: 3 }).sorte, 'rappel'); assert.deepEqual([R(d, '2026-11-20').total, R(d, '2026-11-20').mois.length], [600, 1]);
  d.recettes.r2 = { bien: 's', bail: 'b', mois: '2026-11', montant: 250, date: '2026-11-08', libelle: 'CAF' }; assert.equal(R(d, '2026-11-20').total, 350); d.recettes.r3 = { ...d.recettes.r2, montant: 350 }; assert.equal(R(d, '2026-11-20'), undefined);
});
const lu = (d, au, de = '2026-09-01', bail = 'b') => (d.loyers = [...(d.loyers || []).filter(y => y.bail !== bail), { bail, de, au }]);
test('un relevé trop vieux, absent, ou un paiement à confirmer bloque la relance', () => {
  const d = D0(), b = i => { if (i) lu(d.comptes.c, i); else delete d.comptes.c.loyers; return R(d, '2026-11-20').bloque; }; assert.deepEqual([b(), b('2026-11-04'), b('2026-11-05'), b('2026-11-06')], ['releve', 'releve', 'releve', null]);
  lu(d.comptes.c, '2026-11-10', '2026-11-02'); assert.equal(R(d, '2026-11-20').manque.raison, 'debut', 'le début du mois n’a pas été vu');
  d.comptes.autre = { type: 'courant', devise: 'EUR' }; assert.equal(b('2026-11-10'), 'releve', 'il a pu payer sur l’autre compte'); d.baux.b.compteLoyer = 'c'; assert.equal(b('2026-11-10'), null); delete d.baux.b.compteLoyer; d.virements.v = { bien: 's', bail: 'b', compte: 'c', date: '2026-10-04', montant: 600 }; assert.equal(b('2026-11-01'), 'releve'); assert.equal(b('2026-11-10'), null, 'le paiement d’octobre est déjà noté');
  d.virements.caf = { bien: 's', bail: 'b', compte: 'autre', date: '2026-10-05', montant: 10, ecarte: true }; assert.equal(b('2026-11-10'), null); lu(d.comptes.autre, '2026-10-20'); d.virements.caf.ecarte = false; d.recettes.r9 = { bien: 's', bail: 'b', mois: '2026-10', montant: 10, date: '2026-10-05', libelle: 'CAF' }; assert.equal(b('2026-11-10'), 'releve', 'l’aide arrive sur un autre compte, pas à jour'); delete d.virements.caf; delete d.recettes.r9;
  d.virements.w = { bien: 's', bail: 'b', compte: 'c', date: '2026-11-08', montant: 600 }; assert.equal(b('2026-11-10'), 'confirmer'); d.virements.w.ecarte = true; assert.equal(b('2026-11-10'), null);
});
test('un paiement sans nom connu bloque tous les baux à qui il peut appartenir', () => {
  const d = D0({ biens: { s: { nom: 'S', devise: 'EUR' }, t: { nom: 'T', devise: 'EUR' } } }); d.baux.z = { bien: 't', locataire: 'Lou Exemple', debut: '2026-11-01', jour: 5, montants: [{ loyer: 600 }] }; lu(d.comptes.c, '2026-11-15'); lu(d.comptes.c, '2026-11-15', '2026-09-01', 'z'); assert.deepEqual(K.relances(d, '2026-11-20').map(r => r.bloque), [null, null]);
  d.virements.w = { bien: 's', bail: 'b', compte: 'c', date: '2026-11-08', montant: 600, emetteur: 'SOCIETE X' }; assert.deepEqual(K.relances(d, '2026-11-20').map(r => r.bloque), ['confirmer', 'confirmer']);
});
test('deux loyers payés d’un coup ne sont pas réclamés', () => {
  const d = D0(); d.recettes.r2 = { bien: 's', bail: 'b', mois: '2026-12', montant: 1200, date: '2026-12-08', libelle: 'x' }; assert.equal(R(d, '2026-12-10'), undefined); d.recettes.r2.montant = 800; assert.deepEqual([R(d, '2026-12-10').total, R(d, '2026-12-10').mois[0].mois], [400, '2026-11']);
});
test('les loyers cherchés dans les relevés : périodes qui se suivent, trou, bail ajouté après', async () => {
  const { D, acces: a } = await Donnees.creer(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-r-')), 'A.aurum'), { nom: 'Alex', motdepasse: '1234' }, {}), cmd = t => { const r = Cmd.analyser(D, a, t); assert.deepEqual(r.lignes.filter(l => !l.ok), []); D.ecrire(r.changements, 'x', 'Alex'); return r; }, l = () => Object.values(D.liste('comptes'))[0].loyers?.map(({ de, au }) => [de, au]);
  cmd('banque | B\ncompte | B | C | courant | EUR\nreleve | B | C | 2026-10-01 | 0 | 2026-10-30 | 10\nop | 2026-10-30 | 10 | X\nfin'); assert.equal(l(), undefined, 'pas encore de bail : rien n’a été cherché');
  cmd('bien | S | appartement | 1000 | EUR\nbail | S | 2026-10-01 | Camille Essai | 600 | | | | 5'); assert.equal(K.relances(D.d && Object.fromEntries(['biens', 'baux', 'recettes', 'virements', 'comptes', 'relances'].map(c => [c, D.liste(c)])), '2026-10-20')[0].manque.raison, 'jamais');
  cmd('releve | B | C | 2026-11-01 | 10 | 2026-11-20 | 610\nop | 2026-11-06 | 600 | VIR SEPA CAMILLE ESSAI LOYER\nfin'); assert.deepEqual(l(), [['2026-11-01', '2026-11-06']]); assert.equal(Object.keys(D.liste('virements')).length, 1, 'le loyer est trouvé aussi par la page Accès IA');
  cmd('releve | B | C | 2026-11-21 | 610 | 2026-12-10 | 600\nop | 2026-12-10 | -10 | X\nfin'); assert.deepEqual(l(), [['2026-11-01', '2026-12-10']], 'les soldes se suivent');
  cmd('releve | B | C | 2026-12-15 | 300 | 2026-12-20 | 290\nop | 2026-12-20 | -10 | X\nfin'); assert.deepEqual(l(), [['2026-12-15', '2026-12-20']], 'il manque un relevé entre les deux');
  cmd('compte loyer | S | | B / C'); assert.match(Cmd.etat(D, a), /compte loyer \| S \| .* \| B \/ C/); assert.deepEqual(Cmd.analyser(D, a, Cmd.etat(D, a)).changements, []);
});
test('historique : rien n’est proposé deux fois ; pause ; mois suivant', () => {
  const d = D0(), n = (mois, sorte, date) => { d.relances[mois + sorte] = { bien: 's', bail: 'b', mois, sorte, date }; }; n('2026-11', 'rappel', '2026-11-10'); assert.equal(R(d, '2026-11-12').sorte, null); assert.equal(R(d, '2026-11-12').derniere.sorte, 'rappel'); assert.equal(R(d, '2026-11-20').sorte, 'ferme'); n('2026-11', 'ferme', '2026-11-20'); assert.equal(R(d, '2026-11-25').sorte, null);
  assert.deepEqual([R(d, '2026-12-08').mois.length, R(d, '2026-12-08').sorte, R(d, '2026-12-08').total, R(d, '2026-12-08').bloque], [2, null, 1200, 'releve']); assert.equal(R(d, '2026-12-10').sorte, 'rappel');
  d.recettes.r2 = { bien: 's', bail: 'b', mois: '2026-11', montant: 600, date: '2026-11-26', libelle: 'x' }; assert.equal(R(d, '2026-12-08').derniere, null, 'une vieille relance d’un mois payé ne durcit pas le ton'); delete d.recettes.r2;
  d.baux.b.pause = true; assert.equal(R(d, '2026-12-10').pause, true); d.baux.b.pauseFin = '2026-12-10'; assert.deepEqual([R(d, '2026-12-10').pause, R(d, '2026-12-11').pause], [true, false]);
});
test('Visale : le délai vient du contrat, jamais inventé ; l’alerte s’arrête une fois déclaré', () => {
  const d = D0(); assert.equal(R(d, '2026-11-20').visale, undefined); Object.assign(d.baux.b, { garantie: 'visale', pause: true }); assert.deepEqual(R(d, '2026-11-06').visale, [{ mois: '2026-11', fin: null, reste: null }]); d.baux.b.visaleJours = 30; assert.deepEqual(R(d, '2026-11-20').visale, [{ mois: '2026-11', fin: '2026-12-05', reste: 15 }]); assert.equal(R(d, '2026-12-05').visale[0].reste, 0); assert.equal(R(d, '2026-12-05').visale.length, 1);
  assert.deepEqual(R(d, '2026-12-07').visale.map(v => [v.mois, v.reste]), [['2026-11', -2], ['2026-12', 28]]);
  d.relances.x = { bien: 's', bail: 'b', mois: '2026-11', sorte: 'visale', date: '2026-11-20' }; const r = R(d, '2026-11-21'); assert.equal(r.visale, undefined); assert.equal(r.derniere, null);
});
test('dans le fichier : enregistré, donné à l’IA et relu à l’identique, réservé à la zone Immobilier', async () => {
  const f = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-r-')), 'A.aurum'), un = async t => { const { D, acces: a } = await Donnees.creer(f(), { nom: 'Alex', motdepasse: '1234' }, {}), r = Cmd.analyser(D, a, t); assert.deepEqual(r.lignes.filter(l => !l.ok), []); D.ecrire(r.changements, 'x', 'Alex'); return { D, a }; }, dixMois = K.plusMois(K.jourLocal(), -2).slice(0, 7);
  const { D, a } = await un(`bien | Studio | appartement | 1000 | EUR\nbail | Studio | ${dixMois}-01 | Camille Essai | 600 | | | | 1 | | visale\ndelai visale | Studio | | 30\npause relance | Studio | | 2099-01-01\nrelance | Studio | | ${dixMois} | ${dixMois}-20 | rappel`), t = Cmd.etat(D, a); assert.match(t, /delai visale \| Studio \| .* \| 30/); assert.deepEqual(Cmd.analyser(D, a, t).changements, []);
  const B = await un(t); assert.equal(Cmd.etat(B.D, B.a), t); const v = D.vue(a); assert.equal(v.enRetard.length, 1); assert.equal(v.enRetard[0].bloque, 'releve'); assert.deepEqual(v.delais, { alerte: 1, rappel: 5, ferme: 15 }); D.ecrire(Cmd.analyser(D, a, 'pause relance | Studio | | non').changements, 'x', 'Alex'); assert.equal(D.vue(a).enRetard[0].pause, false);
  D.ecrire([{ c: 'reglages', id: 'relance_rappel', v: { valeur: 7 } }], 'x', 'Alex'); assert.equal(D.vue(a).delais.rappel, 7); assert.match(Cmd.analyser(D, a, 'relance | Studio | | 2026-11 | 2026-11-20 | gentil').lignes[0].message, /inconnu/);
  D.ecrire([{ c: 'acces', id: 'l', v: { nom: 'L', role: 'lecture', droits: { tableau: 1, comptes: 1, projets: 0, immobilier: 0, ia: 0 } } }], 'x', 'Alex'); const w = D.vue('l'); assert.equal(w.enRetard, undefined); assert.deepEqual(w.relances, {});
});
