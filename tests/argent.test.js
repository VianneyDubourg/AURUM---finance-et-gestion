// « Où part mon argent » : lignes gardées sans numéros, catégories, jamais deux fois, anciens fichiers.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const A = require('../src/commun/argent'), Rel = require('../src/principal/releves'), Cmd = require('../src/principal/commandes'), coffre = require('../src/principal/coffre'), { Donnees } = require('../src/principal/donnees');
const neuf = async () => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-a-')), 'A.aurum'), { D, acces } = await Donnees.creer(f, { nom: 'Alex', motdepasse: '1234' }, {}); return { D, acces, f, cmd: t => { const r = Cmd.analyser(D, acces, t); assert.ok(r.lignes.every(l => l.ok), JSON.stringify(r.lignes)); D.ecrire(r.changements, 'essai', 'Alex'); return r; } }; };
const csv = l => Buffer.from('Date;Libellé;Montant;Solde\n' + l.map(x => x.join(';')).join('\n')), importer = (D, compte, l, q = {}) => { const r = Rel.preparer(D, Rel.lire(csv(l), 'r.csv'), [{ compte, ...q }]); D.ecrire(r.changements, r.titre, 'Alex'); return r.apercus[0]; };
const lignes = D => Object.values(D.liste('mouvements')).sort((a, b) => a.date < b.date ? -1 : 1).flatMap(x => x.lignes.map(o => [x.date, o.t, o.m])), analyse = D => A.analyser({ mouvements: D.liste('mouvements'), classements: D.liste('classements'), comptes: D.liste('comptes'), cours: D.liste('cours') }, 'EUR');

test('un libellé ne garde ni IBAN, ni carte, ni longue référence, ni date', () => {
  for (const [a, b] of [['CARTE 12/11/26 CARREFOUR MARKET LYON CB*1234', 'CARTE CARREFOUR MARKET LYON CB'], ['PRLV SEPA EDF FR76 3000 6000 0112 3456 7890 189', 'PRLV SEPA EDF'], ['VIR FR7630006000011234567890189 Loyer', 'VIR Loyer'], ['Card xx1234 COLES 0423', 'Card COLES 0423'], ['4974 1234 5678 9012 SHOP', 'SHOP'], ['CARTE X1234 03/11 LIDL', 'CARTE LIDL'], ['EFTPOS 0012345 7-ELEVEN 2034', 'EFTPOS 7-ELEVEN 2034'], ['', 'Opération'], ['CARREFOUR 12 rue', 'CARREFOUR 12 rue']]) assert.equal(A.propre(a), b);
});
test('les catégories : commerçants connus, remboursements, argent reçu, inconnu jamais deviné', () => {
  const c = (t, m = -5, g) => A.classer({ t, m, g });
  for (const [t, s] of [['CARTE CARREFOUR MARKET', 'courses'], ['UBER *EATS', 'restos'], ['UBER TRIP', 'transport'], ['PRLV EDF', 'factures'], ['RETRAIT DAB CAISSE D EPARGNE', 'retraits'], ['VIR BITSTACK', 'placement'], ['ECHEANCE PRET', 'credits'], ['Netflix.com', 'abos'], ['VIR Camille', 'virements'], ['ZORGLUB 12', 'autre'], ['OCLACITY', 'autre']]) assert.equal(c(t), s, t);
  assert.equal(c('ZORGLUB', -5, 'Alimentation'), 'courses'); assert.equal(c('VIR SALAIRE CARREFOUR', 2000), 'revenu'); assert.equal(c('CARTE AMAZON', 20), 'achats'); assert.equal(c('VIR CPAM', 16), 'sante'); assert.equal(c('CARTE ZORGLUB', 20), 'autre');
});
test('un relevé importé garde ses lignes, une seule fois, même quand deux relevés se suivent dans la même journée', async () => {
  const { D, cmd, f } = await neuf(); cmd('compte | N26 | Courant | courant | EUR'); const k = Object.keys(D.liste('comptes'))[0], l = [['01/11/2026', 'CARTE CARREFOUR', '-20,00', '980,00'], ['02/11/2026', 'CARTE SNCF', '-30,00', '950,00'], ['03/11/2026', 'CAFE A', '-2,00', '948,00']];
  assert.equal(importer(D, k, l).lignes, 3); assert.equal(importer(D, k, l).lignes, undefined); assert.equal(lignes(D).length, 3);
  assert.equal(importer(D, k, [['03/11/2026', 'CAFE B', '-3,00', '945,00'], ['04/11/2026', 'LIDL', '-10,00', '935,00']]).lignes, 2); assert.deepEqual(lignes(D).map(x => x[2]), [-20, -30, -2, -3, -10]);
  importer(D, k, [...l, ['03/11/2026', 'CAFE B', '-3,00', '945,00'], ['04/11/2026', 'LIDL', '-10,00', '935,00']]); assert.equal(lignes(D).length, 5); // tout le mois d'un coup
  const L = analyse(D), m = A.mois(L, '2026-11'); assert.equal(m.depense, 65); assert.deepEqual(m.parts.map(p => [p.sorte, p.total]), [['transport', 30], ['courses', 30], ['restos', 5]].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)));
  assert.equal(JSON.parse(fs.readFileSync(f, 'utf8')).version, 10); cmd('supprimer | compte | N26 | Courant'); assert.deepEqual(D.liste('mouvements'), {});
});
test('un fichier déjà importé avant cette version se complète sans toucher aux soldes', async () => {
  const { D, cmd, f } = await neuf(); cmd('compte | N26 | Courant | courant | EUR'); const k = Object.keys(D.liste('comptes'))[0], l = [['01/11/2026', 'LIDL', '-20,00', '980,00'], ['02/11/2026', 'SNCF', '-30,00', '950,00']]; importer(D, k, l);
  for (const i of Object.keys(D.d.mouvements)) delete D.d.mouvements[i]; D.enregistrer(); assert.equal(JSON.parse(fs.readFileSync(f, 'utf8')).version, 8); const avant = JSON.stringify(D.liste('releves'));
  const E = await Donnees.ouvrir(f, Object.keys(Donnees.entete(f).serrures)[0], '1234', {}); assert.equal(JSON.stringify(E.liste('releves')), avant); const a = importer(E, k, l); assert.equal(a.rien, true); assert.equal(a.lignes, 2); assert.equal(JSON.stringify(E.liste('releves')), avant); assert.equal(lignes(E).length, 2);
});
test('l’argent qui passe d’un compte à l’autre n’est pas une dépense', () => {
  const V = { cours: {}, classements: {}, comptes: { a: { devise: 'EUR' }, b: { devise: 'EUR' } }, mouvements: { a1: { compte: 'a', date: '2026-11-02', lignes: [{ t: 'VIR Alex', m: -100 }, { t: 'CARTE LIDL', m: -100 }] }, b1: { compte: 'b', date: '2026-11-03', lignes: [{ t: 'VIR Alex', m: 100 }, { t: 'VIR Salaire', m: 2000 }] } } };
  const m = A.mois(A.analyser(V, 'EUR'), '2026-11'); assert.equal(m.depense, 100); assert.equal(m.revenu.total, 2000); assert.equal(m.interne.l.length, 2); assert.deepEqual(m.parts.map(p => p.sorte), ['courses']);
  V.classements.lidl = { nom: 'lidl', sorte: 'divers' }; assert.equal(A.mois(A.analyser(V, 'EUR'), '2026-11').parts[0].sorte, 'divers'); V.mouvements.a1.lignes[1].s = 'sante'; assert.equal(A.mois(A.analyser(V, 'EUR'), '2026-11').parts[0].sorte, 'sante');
  V.comptes.a.devise = 'AUD'; assert.equal(A.mois(A.analyser(V, 'EUR'), '2026-11').sansCours, 2); // pas de taux : jamais compté au hasard
});
test('d’habitude : deux mois complets au moins, comparés au même jour du mois', () => {
  const o = (d, m) => ({ d, m, e: m, sorte: 'courses' }), L = [o('2026-12-10', -50), o('2026-11-25', -500), o('2026-11-05', -100), o('2026-10-08', -200), o('2026-10-01', -0)];
  assert.deepEqual(A.habitude(L, '2026-12'), { depense: 50, moyenne: 150, sur: 2, jour: 10, bons: 1, sans: [] }); assert.equal(A.habitude(L, '2026-11'), null); assert.equal(A.habitude([], '2026-11'), null); assert.deepEqual(A.lesMois(L).map(x => x.total), [200, 600, 50]);
});
test('une IA classe un commerçant, sans voir le détail des opérations', async () => {
  const { D, acces, cmd } = await neuf(); cmd('releve | N26 | Courant | 2026-11-01 | 100 | 2026-11-02 | 70'.replace(/^/, 'compte | N26 | Courant | courant | EUR\n') + '\nop | 2026-11-01 | -10 | ZORGLUB 12\nop | 2026-11-02 | -20 | LIDL\nfin'); assert.match(Cmd.etat(D, acces), /# à classer : zorglub/);
  cmd('classer | Zorglub | loisirs'); assert.match(Cmd.etat(D, acces), /classer \| zorglub \| loisirs/); assert.equal(analyse(D).find(o => o.cle === 'zorglub').sorte, 'loisirs'); assert.equal(Cmd.analyser(D, acces, 'classer | Inconnu | loisirs').lignes[0].ok, false); assert.equal(Cmd.analyser(D, acces, 'classer | Zorglub | bidule').lignes[0].ok, false);
  cmd('classer | Zorglub | auto'); assert.deepEqual(D.liste('classements'), {});
});
test('qui ne voit pas les comptes ne voit ni les opérations ni les catégories', async () => {
  const { D, cmd } = await neuf(); cmd('compte | N26 | Courant | courant | EUR'); const k = Object.keys(D.liste('comptes'))[0]; importer(D, k, [['01/11/2026', 'LIDL', '-20,00', '980,00'], ['02/11/2026', 'SNCF', '-30,00', '950,00']]);
  D.ecrire([{ c: 'acces', id: 'sam', v: { nom: 'Sam', role: 'proprio', droits: { immobilier: 2 }, biens: [] } }], null, 'Alex', { serrures: { sam: await coffre.emballer(D.cle, 'abcd', D.maintenant(), D.lie('sam')) } }); const v = D.vue('sam'); assert.deepEqual([v.mouvements, v.classements], [{}, {}]);
});
test('l’heure d’un rappel : gardée, vérifiée, et le fichier prend le bon numéro', async () => {
  const { D, cmd, acces, f } = await neuf(); cmd('rappel | Test | 2027-01-05'); assert.equal(JSON.parse(fs.readFileSync(f, 'utf8')).version, 9); cmd('rappel | Test |  |  |  |  |  | 18h30'); assert.equal(Object.values(D.liste('memos'))[0].heure, '18:30'); assert.equal(JSON.parse(fs.readFileSync(f, 'utf8')).version, 10); assert.match(Cmd.etat(D, acces), /18:30/);
  assert.equal(Cmd.analyser(D, acces, 'rappel | Test |  |  |  |  |  | 25:00').lignes[0].ok, false); cmd('rappel | Test |  |  |  |  |  | non'); assert.equal(Object.values(D.liste('memos'))[0].heure, undefined);
});

test('deux appareils changent le même jour : ni ligne ni catégorie perdue, et une annulation reste annulée', async () => {
  const { D, cmd, f, acces } = await neuf(); cmd('compte | N26 | Courant | courant | EUR'); const k = Object.keys(D.liste('comptes'))[0], id = k + '_2026-11-03'; importer(D, k, [['01/11/2026', 'VIR X', '100,00', '1000,00'], ['03/11/2026', 'CARTE LIDL', '-10,00', '990,00']]);
  const g = f + '2'; fs.copyFileSync(f, g); const E = await Donnees.ouvrir(g, acces, '1234', {}), pause = () => new Promise(r => setTimeout(r, 15)); importer(E, k, [['03/11/2026', 'CARTE LIDL', '-10,00', '990,00'], ['03/11/2026', 'SNCF', '-30,00', '960,00']]); await pause();
  const j = D.lire('mouvements', id); D.ecrire([{ c: 'mouvements', id, v: { ...j, lignes: [{ ...j.lignes[0], s: 'sante' }] } }], 'cat', 'Alex'); D.absorber(Donnees.entete(g)); D.enregistrer(); const bon = [{ t: 'CARTE LIDL', m: -10, s: 'sante' }, { t: 'SNCF', m: -30 }]; assert.deepEqual(D.lire('mouvements', id).lignes, bon); assert.deepEqual(D.avis.filter(x => /object/.test(x)), []);
  E.absorber(Donnees.entete(f)); assert.deepEqual(E.lire('mouvements', id).lignes, bon); D.absorber(Donnees.entete(g)); assert.deepEqual(D.lire('mouvements', id).lignes, bon);
  await pause(); D.ecrire([{ c: 'mouvements', id, v: { ...j, lignes: [bon[1]] } }], 'moins', 'Alex'); D.absorber(Donnees.entete(g)); assert.equal(D.lire('mouvements', id).lignes.length, 1); // l'autre copie, plus ancienne, ne ramène rien
});
test('même montant le même jour : chacun garde son nom, et la suite d’un jour s’ajoute', async () => {
  const { D, cmd } = await neuf(); cmd('compte | N26 | Courant | courant | EUR\ncompte | N26 | Autre | courant | EUR'); const [k, q] = Object.keys(D.liste('comptes')), t = c => Object.values(D.liste('mouvements')).filter(x => x.compte === c && x.date === '2026-11-03').flatMap(x => x.lignes.map(o => o.t)).sort();
  importer(D, k, [['01/11/2026', 'VIR X', '100,00', '1000,00'], ['03/11/2026', 'CARTE LIDL', '-10,00', '990,00']]); importer(D, k, [['01/11/2026', 'VIR X', '100,00', '1000,00'], ['03/11/2026', 'SNCF', '-10,00', '990,00'], ['03/11/2026', 'CARTE LIDL', '-10,00', '980,00'], ['05/11/2026', 'EDF', '-5,00', '975,00']]); assert.deepEqual(t(k), ['CARTE LIDL', 'SNCF']);
  const b = [['03/11/2026', 'CAFE B', '-2,00', '976,00'], ['04/11/2026', 'SNCF', '-10,00', '966,00']]; importer(D, q, [['01/11/2026', 'CARTE LIDL', '-20,00', '980,00'], ['03/11/2026', 'CAFE A', '-2,00', '978,00']]); importer(D, q, b); assert.deepEqual(t(q), ['CAFE A', 'CAFE B']); importer(D, q, b); assert.deepEqual(t(q), ['CAFE A', 'CAFE B']);
});
test('un loyer reste une dépense même si le même montant arrive ailleurs, et ton choix passe avant tout', () => {
  const V = { cours: {}, classements: {}, comptes: { a: { devise: 'EUR' }, b: { devise: 'EUR' } }, mouvements: { a1: { compte: 'a', date: '2026-12-08', lignes: [{ t: 'PRLV LOYER AGENCE', m: -500 }] }, a2: { compte: 'a', date: '2026-12-06', lignes: [{ t: 'VIR Alex', m: -500 }] }, b1: { compte: 'b', date: '2026-12-06', lignes: [{ t: 'VIR Alex', m: 500 }] } } }, s = () => Object.fromEntries(A.analyser(V, 'EUR').map(o => [o.id, o.sorte]));
  assert.deepEqual(s(), { a1: 'logement', a2: 'interne', b1: 'interne' }); V.classements.alex = { nom: 'alex', sorte: 'divers' }; assert.deepEqual(s(), { a1: 'logement', a2: 'divers', b1: 'revenu' });
});
test('d’habitude, avec plusieurs comptes : seulement ceux connus d’un bout à l’autre', () => {
  const o = (compte, d, m) => ({ compte, d, m, e: m, sorte: 'courses' }), L = []; for (const q of ['09', '10', '11', '12']) L.push(o('a', `2026-${q}-02`, -100), o('a', `2026-${q}-18`, -300)); const trie = l => l.sort((x, y) => x.d < y.d ? 1 : -1);
  const neuf = A.habitude(trie([...L, o('b', '2026-12-03', -900)]), '2026-12'); assert.deepEqual([neuf.depense, neuf.moyenne, neuf.sans], [400, 400, ['b']]);
  const tot = A.habitude(trie([...L, ...['09', '10', '11'].flatMap(q => [o('b', `2026-${q}-03`, -50), o('b', `2026-${q}-15`, -900)]), o('b', '2026-12-03', -50)]), '2026-12', { b: { importe: '2026-12-04' } }); assert.deepEqual([tot.depense, tot.moyenne, tot.jour, tot.sans], [150, 150, 4, []]);
});
test('les noms qui trompent', () => {
  for (const [t, s, m = -5] of [['VIR INST ALAN MARTIN', 'revenu', 500], ['VIR C.P.A.M. PARIS', 'sante', 20], ['VIR ASSURANCE MALADIE', 'sante', 20], ['PRLV SEPA ALAN', 'sante'], ['PRLV CAISSE EPARGNE ECHEANCE PRET', 'credits'], ['COTIS CAISSE EPARGNE', 'banque'], ['VISA PURCHASE STAKE HOUSE', 'autre'], ['VIR EPARGNE', 'placement'], ['WOOLWORTHS METRO 1234 SYDNEY', 'courses'], ['WOOLWORTHS PETROL', 'transport'], ['COLES EXPRESS 12', 'transport'], ['COLES 0456 ORANGE AU', 'courses'], ['CB DUTY FREE CDG', 'achats'], ['PRLV SEPA ORANGE SA', 'factures'], ['PRLV FREE', 'factures'], ['ALDI MOBILE', 'factures'], ['RATP METRO', 'transport'], ['KMART ORANGE', 'achats'], ['CARTE CARREFOUR EXPRESS', 'courses']]) assert.equal(A.classer({ t, m }), s, t);
});
