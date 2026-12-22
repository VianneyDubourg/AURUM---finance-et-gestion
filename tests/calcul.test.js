const t = require('node:test'), a = require('node:assert/strict'), C = require('../app/calcul.js');
const pres = (x, y, e = 0.01) => a.ok(Math.abs(x - y) <= e, `${x} ≠ ${y}`);
const LIFE = { modele: 'westpac-life', base: 0.10, bonus: 5.40, extra: 0.70, plafondExtra: 150000, achatsRequis: 20 };
t('dates', () => {
  a.equal(C.datePlusMois('2026-01-31', 1), '2026-02-28'); a.equal(C.datePlusMois('2026-12-22', 51), '2031-03-22'); a.equal(C.finMois('2028-02'), '2028-02-29');
  a.equal(C.paques(2027), '2027-03-28'); a.equal(C.paques(2026), '2026-04-05'); a.equal(C.paques(2025), '2025-04-20');
});
t('mois bancaire Westpac', () => {
  const w = C.moisWestpac('2026-12-22'); a.deepEqual([w.mois, w.debut, w.fin, w.limiteAchats], ['2026-12', '2026-12-01', '2026-12-31', '2026-12-30']);
  a.equal(C.dernierOuvre('2027-01'), '2027-01-29'); a.equal(C.moisWestpac('2027-01-30').mois, '2027-02'); // samedi 30 : compte déjà pour février
  a.equal(C.ouvre('2026-12-28'), false);
});
t('intérêts Westpac Life : trois cas', () => {
  pres(C.interetAnnuel(LIFE, 10000, 'base'), 10); pres(C.interetAnnuel(LIFE, 10000, 'bonus'), 550); pres(C.interetAnnuel(LIFE, 10000, 'complet'), 620);
  pres(C.interetAnnuel(LIFE, 200000, 'complet'), 200000 * .055 + 150000 * .007);
});
t('intérêts composés : comparaison à la formule', () => {
  const P = [{ solde: 1000, taux: { modele: 'simple', annuel: 6 }, impot: 0, fx: 1, recoit: true }];
  const p = C.projeter(P, { debut: '2026-01-01', mois: 120, versement: 100 }), r = .005;
  pres(p[120].v, 1000 * (1 + r) ** 120 + 100 * ((1 + r) ** 120 - 1) / r); pres(p[120].v, 1000 + p[120].verse + p[120].interets);
  const n = C.projeter([{ ...P[0], impot: 50 }], { debut: '2026-01-01', mois: 12, net: true }); pres(n[12].v, 1000 * 1.0025 ** 12);
});
t('capitalisation annuelle', () => {
  const p = C.projeter([{ solde: 1000, taux: { modele: 'simple', annuel: 12 }, fx: 1, capitalisation: 'annuelle' }], { debut: '2026-01-01', mois: 24 }); pres(p[24].v, 1254.4);
});
t('sans versement, le bonus Westpac saute', () => {
  const p = [{ solde: 10000, taux: LIFE, cas: 'complet', fx: 1, recoit: true, impot: 0 }];
  pres(C.projeter(p, { debut: '2026-01-01', mois: 12, versement: 0 })[12].v, 10000 * (1 + .001 / 12) ** 12);
  a.ok(C.projeter(p, { debut: '2026-01-01', mois: 12, versement: 1 })[12].v > 10600);
});
t('quand', () => {
  const p = [{ solde: 0, taux: { modele: 'simple', annuel: 0 }, fx: 1, recoit: true }];
  a.equal(C.quand(p, 1200, { debut: '2026-01-01', versement: 100 }).date, '2027-01-01'); a.equal(C.quand(p, 10, { debut: '2026-01-01', versement: 0 }), null);
  a.equal(C.quand([{ ...p[0], solde: 50 }], 50, { debut: '2026-01-01', versement: 0 }).deja, true);
});
t('change : dernier taux connu, jamais inventé', () => {
  const T = { '2026-12-01': { AUD: .6 }, '2026-12-05': { AUD: .61 } };
  a.equal(C.change(T, 'AUD', '2026-12-04').taux, .6); a.equal(C.change(T, 'AUD', '2026-12-09').date, '2026-12-05'); a.equal(C.convertir(T, 10, 'THB', 'EUR', '2026-12-09'), null);
});
t('soldes', () => {
  const c = { id: 'x', devise: 'EUR' }, r = [{ date: '2026-10-01', solde: 5 }, { date: '2026-11-01', solde: 9 }];
  a.equal(C.soldeAu(c, r, '2026-10-15').solde, 5); a.equal(C.soldeAu(c, r, '2026-09-01'), null); a.equal(C.soldeAu({ ...c, ouvert: '2026-10-01' }, r, '2026-09-01').solde, 0);
});
t('bonus du mois', () => {
  const compte = { id: 'life', carteLiee: 'choice', taux: LIFE }, releves = [{ date: '2026-11-30', solde: 1000 }, { date: '2026-12-04', solde: 1200 }];
  const operations = [{ type: 'virement', compte: 'choice', vers: 'life', montant: 200, date: '2026-12-04' }, ...Array.from({ length: 19 }, () => ({ type: 'depense', compte: 'choice', date: '2026-12-10', montant: 5 }))];
  let b = C.bonusWestpac({ compte, releves, operations, date: '2026-12-22' }); a.deepEqual([b.bonus, b.extra, b.achats], [true, false, 19]);
  b = C.bonusWestpac({ compte, releves, operations, date: '2026-12-22', suivi: { achats: 20 } }); a.equal(b.extra, true); pres(b.enCours, 1200 * .062 * 31 / 365);
  b = C.bonusWestpac({ compte, releves, operations: [{ type: 'interet', compte: 'life', date: '2026-12-02', montant: 3 }], date: '2026-12-22' }); a.equal(b.depot, false); a.equal(b.bonus, false);
});
t('projets : règles, virements exclus, remboursements, prévu payé non recompté', () => {
  const p = { id: 'au', devise: 'EUR', budget: 100, regles: [{ compte: 'fr', depuis: '2026-09-15' }, { compte: 'choice' }], categories: { vol: { nom: 'Vol', budget: 50 } } }, T = { '2026-01-01': { AUD: .5 } };
  const ops = [{ id: 1, type: 'depense', compte: 'fr', date: '2026-09-14', montant: 9, devise: 'EUR' }, { id: 2, type: 'depense', compte: 'fr', date: '2026-09-15', montant: 10, devise: 'EUR' },
    { id: 3, type: 'depense', compte: 'fr', date: '2026-06-01', montant: 40, devise: 'EUR', projet: 'au', categorie: 'vol' }, { id: 4, type: 'virement', compte: 'fr', vers: 'choice', date: '2026-10-01', montant: 500, devise: 'EUR' },
    { id: 5, type: 'depense', compte: 'choice', date: '2026-10-02', montant: 20, devise: 'AUD' }, { id: 6, type: 'remboursement', compte: 'choice', date: '2026-10-03', montant: 4, devise: 'AUD' }, { id: 7, type: 'depense', compte: 'choice', date: '2026-10-02', montant: 20, devise: 'AUD', projet: 'aucun' }];
  const b = C.bilanProjet(p, ops, [{ id: 'a', projet: 'au', montant: 40, devise: 'EUR', payee: true }, { id: 'b', projet: 'au', montant: 30, devise: 'EUR' }], T); pres(b.reel, 58); pres(b.prevu, 30);
  const f = C.financement({ budget: 1000, epargne: 100, versementMensuel: 300 }, { reel: 0, prevu: 900 }, '2026-12-22'); a.deepEqual([f.manque, f.mois, f.date], [900, 3, '2027-03-22']);
});
t('identifiants stables et sans doublon', () => {
  const o = { date: '2026-12-01', compte: 'choice', montant: 12.35, libelle: 'Café “Élan” & Co' }, i = C.idOperation(o); a.equal(i, '2026-12-01_choice_1235_cafe-elan-co'); a.equal(C.idOperation(o, x => x === i), i + '-2'); a.match(i, /^[\w.~:@+-]+$/);
});
t('compte ancien suivi depuis peu : son solde n’est pas un gain', () => {
  const vieux = { id: 'v', ouvert: '2015-03-01' }, neuf = { id: 'n', ouvert: '2026-12-10' }, idx = { v: [{ date: '2026-12-10', solde: 5 }], n: [{ date: '2026-12-10', solde: 5 }] };
  a.equal(C.debutComparable([vieux], idx), '2026-12-10'); a.equal(C.debutConnu(vieux, idx.v), '2026-12-10');
  a.equal(C.debutComparable([neuf], idx), null);
});
t('bonus : un vieux solde de référence se voit', () => {
  const compte = { id: 'l', taux: LIFE }, f = releves => C.bonusWestpac({ compte, releves, operations: [], suivi: { depot: true }, date: '2026-12-22' }), fin = { date: '2026-12-15', solde: 2000 };
  let b = f([{ date: '2026-08-10', solde: 1000 }, fin]); a.equal(b.refSure, false); a.equal(b.jourRef, '2026-11-30');
  b = f([{ date: '2026-11-30', solde: 1000 }, fin]); a.equal(b.refSure, true); a.equal(b.bonus, true);
});
t('chiffres d’exemple : totaux exacts et aucune ligne rejetée', () => {
  global.self = { Calcul: C }; require('../app/exemple.js'); require('../app/donnees.js');
  for (const [cas, v] of [['p', 10], ['m', 500000], ['g', 14e6]]) for (const jour of ['2026-12-22', '2027-01-01', '2027-03-31']) {
    const S = self.Donnees.lire({ ...self.Donnees.vide(), ...self.Exemple.exemple(cas, self.Exemple.SECOURS, jour) });
    a.deepEqual(S.refus, []); pres(C.total(S.listeComptes, S.idx, self.Exemple.SECOURS, jour, 'EUR').total, v, .011);
  }
});
t('mail du dimanche', () => {
  const { rapport } = require('../outils/rapport.js'); a.equal(rapport({}, '2026-12-27').envoyer, false);
  const b = { comptes: { f: { nom: 'France', classe: 'liquidites', devise: 'EUR' }, w: { nom: 'Choice <b>', classe: 'liquidites', devise: 'AUD' } }, taux: { t: { jours: { '2026-12-01': { AUD: .6 }, '2026-12-27': { AUD: .7 } } } },
    soldes: { a: { compte: 'f', date: '2026-12-01', solde: 100 }, b: { compte: 'f', date: '2026-12-26', solde: 90 }, c: { compte: 'w', date: '2026-12-01', solde: 1000 } }, operations: { o: { compte: 'f', date: '2026-12-26', montant: 10, devise: 'EUR', type: 'depense', libelle: 'x' }, v: { compte: 'f', vers: 'w', date: '2026-12-26', montant: 50, devise: 'EUR', type: 'virement', libelle: 'v' } } };
  const r = rapport(b, '2026-12-27'); pres(r.faits.totalEUR, 790); pres(r.faits.semaine.v, 90); pres(r.faits.effetChange, 100); pres(r.faits.depensesSemaine, 10); a.ok(!r.html.includes('<b>,') && !r.html.includes('Choice <b>'));
  const sans = rapport({ ...b, taux: {}, operations: { o: { compte: 'w', date: '2026-12-26', montant: 10, devise: 'AUD', type: 'depense', libelle: 'x' } } }, '2026-12-27'); a.ok(!sans.html.includes('Aucune dépense') && !sans.html.includes('soit ')); a.deepEqual(sans.faits.horsTotal, ['Choice <b>']);
  const clos = rapport({ ...b, comptes: { ...b.comptes, z: { nom: 'Vieux', classe: 'epargne', devise: 'EUR', archive: true } }, soldes: { ...b.soldes, d: { compte: 'z', date: '2026-12-01', solde: 500 }, e: { compte: 'z', date: '2026-12-24', solde: 0 }, b: { compte: 'f', date: '2026-12-26', solde: 590 } } }, '2026-12-27'); pres(clos.faits.semaine.v, 90);
  const { charger } = require('../outils/rapport.js'), fs = require('fs'), path = require('path'), dos = fs.mkdtempSync(path.join(require('os').tmpdir(), 'aurum-')), f = path.join(dos, 'c.txt'), sous = path.join(dos, 'd'); fs.mkdirSync(sous); fs.writeFileSync(path.join(sous, 'a.json'), '{"x":1}'); fs.writeFileSync(f, '{"notice":"n","id":"a","data":{"x":1}}\n');
  const reste = ['projets', 'soldes', 'operations', 'previsions', 'suivi', 'taux'].map(c => c + '=vide'); for (const s of [f, sous]) { a.equal(charger([`comptes=${s}#1`, ...reste]).comptes.a.x, 1); a.throws(() => charger([`comptes=${s}#2`, ...reste])); a.throws(() => charger([`comptes=${s}#1`])); } fs.rmSync(dos, { recursive: true });
  for (const c of ['p', 'm', 'g']) a.ok(!/NaN|undefined|null|Infinity/.test(rapport({ ...self.Exemple.exemple(c, self.Exemple.SECOURS, '2026-12-22'), taux: { x: { jours: self.Exemple.SECOURS } } }, '2026-12-22', true).html));
});
t('documentation : chaque découverte, type et page y est', () => {
  global.self.Ville = undefined; require('../app/ville.js'); require('../app/documentation.js');
  const x = { esc: s => s, pct: v => v + ' %', eur: v => v + ' €', date: s => s, taux: self.Exemple.LIFE, aud: null, decouvertes: self.Ville.DECOUVERTES };
  const ouvert = self.Documentation.sections({ ...x, total: 1e9 }).map(s => s.html).join(''), debut = self.Documentation.sections({ ...x, total: 10 }).map(s => s.html).join(''), ferme = self.Documentation.sections({ ...x, total: null }).map(s => s.html).join('');
  for (const d of self.Ville.DECOUVERTES) { a.ok(ouvert.includes(d.nom)); a.ok(!debut.includes(d.nom), 'dévoilé trop tôt : ' + d.nom); a.ok(!ferme.includes(d.nom)); }
  a.ok(!/undefined|NaN/.test(ouvert + debut + ferme));
});
