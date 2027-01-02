// Le loyer probable, d'après la carte des loyers. Les chiffres de ce fichier sont inventés.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), zlib = require('node:zlib');
const L = require('../src/commun/loyers'), E = require('../src/commun/estimation'), { Donnees, loyerProbable } = require('../src/principal/donnees');
const CARTE = ['Exempleville|99000,99100|130000|1250|1000|1560|1|950|750|1200|1|900|700|1200|0', 'Paris 15e Arrondissement|75015|230000|3500|2800|4300|1|3000|2400|3600|1|||', 'Saint-Denis|97400|150000|1500|1200|1900|1|1200|900|1500|1||||', 'Saint-Denis|93200|110000|2000|1700|2500|1|1700|1400|2000|1||||', 'Le Petit-Bourg|99200|300|800|500|1200|0|700|500|1000|0|650|400|900|0', 'Bourg|99200|4000|900|600|1200|1|800|600|1000|1|700|500|900|1'].join('\n'), nom = v => L.commune(v)?.nom;
test.beforeEach(() => L.source(() => CARTE));
test('la commune : code postal, adresse, quartier, arrondissement, accents', () => {
  for (const v of ['Exempleville 99000', 'exempleville', 'Exempleville, Les Lilas', 'Les Lilas - Exempleville', '12 rue des Lilas 99100 Exempleville', '99000']) assert.equal(nom(v), 'Exempleville', v); for (const v of ['Paris 15e', 'Paris 15ème', 'Paris (75015)', 'Paris 15e arrondissement']) assert.equal(nom(v), 'Paris 15e Arrondissement', v);
  assert.equal(nom('St Denis 93200'), 'Saint-Denis'); assert.equal(L.commune('Saint-Denis 93200').hab, 110000); assert.equal(nom('Le Petit Bourg 99200'), 'Le Petit-Bourg'); assert.equal(nom('Bourg 99200'), 'Bourg');
  for (const v of ['Saint-Denis', 'Inconnue', 'Exempleville 12345', '', undefined]) assert.equal(nom(v), undefined, `${v} : on ne devine pas`);
});
test('le loyer : taille, charges, meublé, ce qui manque', () => {
  const e = { ville: 'Exempleville 99000', surface: 37, type: 'appartement' }, r = L.estimer(e); assert.deepEqual([r.loyer, r.bas, r.haut, r.sur], [465, 370, 575, true]); assert.equal(L.estimer({ ...e, surface: 72 }).loyer, 685);
  const petit = L.estimer({ ...e, surface: 20 }); assert.ok(petit.loyer / 20 > 12.5 && petit.loyer < 465); let avant = 0; for (let s = 10; s < 200; s += 3) { const v = L.estimer({ ...e, surface: s }).loyer; assert.ok(v >= avant, `plus grand, jamais moins cher : ${s} m²`); avant = v; }
  assert.equal(L.estimer(e, { charges: 65 }).loyer, 400); assert.equal(L.estimer({ ...e, cc: true }, { charges: 65 }).loyer, 465); assert.equal(L.estimer({ ...e, meubles: 2000 }, { meuble: 10 }).loyer, 510); assert.equal(L.estimer({ ...e, type: 'maison', surface: 92 }).loyer, 830);
  for (const x of [{ ...e, surface: undefined }, { ...e, ville: undefined }, { ...e, type: 'parking' }, { ...e, type: 'immeuble' }, { ville: 'Paris 15e', surface: 90, type: 'maison' }]) assert.equal(L.estimer(x), null); L.source(() => ''); assert.equal(L.estimer(e), null, 'sans carte, rien n’est inventé');
});
test('une estimation sans loyer se calcule, le dit, et n’enregistre rien', async () => {
  const x = { nom: 'Studio', prix: 55000, ville: 'Exempleville 99000', surface: 37, type: 'appartement', copro: 1200 }, M = loyerProbable(x, E.DEPART); assert.equal(M.loyer, 390); // 462,50 moins 75 de charges
  const R = E.calculer(E.completer(x, M)); assert.ok(R.net > 0); assert.equal(R.supposes[0], 'loyer'); assert.deepEqual(R.manque, []); assert.equal(x.loyer, undefined); const note = { ...x, loyer: 500 }; assert.equal(E.completer(note, M), note); assert.deepEqual(E.calculer(E.completer(x, null)).manque, ['loyer']);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-l-')), 'A.aurum'), { D, acces } = await Donnees.creer(f, { nom: 'Alex', motdepasse: '1234', reglages: { devise1: 'EUR' } }, {}).then(async r => ({ D: await Donnees.ouvrir(f, r.acces, '1234', {}), acces: r.acces }));
  D.ecrire([{ c: 'estimations', id: 'e1', v: { ...x, date: '2026-01-01' } }]); assert.equal(D.vue(acces).loyers.e1.loyer, 390); assert.equal(D.lire('estimations', 'e1').loyer, undefined);
});
test('la vraie carte : complète et lisible', { skip: !fs.existsSync(path.join(__dirname, '../src/loyers/loyers.txt.gz')) && 'carte pas encore préparée' }, () => {
  L.source(() => zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '../src/loyers/loyers.txt.gz'))).toString('utf8')); for (const v of ['Limoges 87100', 'Paris 15e', 'Lyon 69003', 'Marseille 8e', 'Lille', 'Saint-Étienne']) { const r = L.estimer({ ville: v, surface: 30, type: 'appartement' }); assert.ok(r && r.loyer > 200 && r.loyer < 1800 && r.bas < r.loyer && r.loyer < r.haut, v); }
});
