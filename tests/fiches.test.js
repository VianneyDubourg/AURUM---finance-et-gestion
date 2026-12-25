// Projets et immobilier : estimation, rendement, droits, langage IA, réunion de deux ordinateurs.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const K = require('../src/commun/calcul'), { Donnees } = require('../src/principal/donnees'), Cmd = require('../src/principal/commandes');
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-f-')), neuf = () => Donnees.creer(path.join(dir(), 'A.aurum'), { nom: 'Alex', motdepasse: '1234' }, {});
const cmd = (D, a, t) => { const r = Cmd.analyser(D, a, t); assert.deepEqual(r.lignes.filter(l => !l.ok), []); if (r.changements.length) D.ecrire(r.changements, 'x', 'Alex'); return r; }, il = n => K.plus(K.jourLocal(), -n);
test('objectif : 10 000 au 1er janvier, 20 000 au 1er février, 50 000 au 1er mai', () => {
  const s = [['2027-01-01', 1e4], ['2027-02-01', 2e4]].map(([d, v]) => ({ d, v, c: v })), o = K.objectif(s, 5e4, '2027-04-01'); assert.deepEqual([o.date, o.part, o.parMois, Math.round(o.ilFaut)], ['2027-05-01', .4, 1e4, 15000]);
  assert.equal(K.objectif(s, 2e4).atteint, true); assert.equal(K.objectif(s, 2e4).date, undefined); assert.equal(K.objectif([s[0], { d: '2027-02-01', v: 5e3, c: 5e3 }], 5e4).date, undefined); assert.equal(K.objectif([s[0]], 5e4).parMois, undefined); assert.equal(K.objectif([], 5e4).v, null);
  assert.equal(K.objectif([{ d: '2020-01-01', v: 0, c: 0 }, { d: '2027-01-01', v: 0, c: 0 }, { d: '2027-07-01', v: 600, c: 600 }], 1200).date, '2028-01-01', 'seuls les six derniers mois comptent');
  for (const [a, b] of [['2027-01-31', '2027-02-28'], ['2024-02-29', '2027-08-13'], ['2027-05-05', '2027-05-05']]) assert.ok(Math.abs(K.num(K.ajouterMois(a, K.moisEntre(a, b))) - K.num(b)) <= 1);
});
test('argent de côté : arrivée d’un compte, change et crypto ne sont pas de l’épargne', () => {
  const comptes = { a: { devise: 'EUR' }, b: { devise: 'EUR' }, c: { devise: 'AUD' } }, r = (compte, date, montant) => ({ compte, date, montant }), releves = [r('a', '2026-10-01', 1000), r('a', '2026-12-01', 1200), r('b', '2026-11-01', 9000), r('c', '2026-10-01', 160)], cours = { '2026-10-01': { AUD: 2 }, '2026-12-01': { AUD: 1.6 } };
  const s = K.deCote({ devise: 'EUR' }, 'p', { comptes, releves, cours, epargnes: {} }, '2026-12-20'), o = K.objectif(s, 20000); assert.equal(o.v, 10300); assert.equal(o.d, '2026-12-01'); assert.ok(Math.abs(o.parMois - 100) < 1e-6);
  assert.equal(K.deCote({ devise: 'EUR', cote: 'comptes', comptes: ['a'] }, 'p', { comptes, releves, cours, epargnes: {} }, '2026-12-20').at(-1).v, 1200);
  assert.deepEqual(K.deCote({ devise: 'EUR', cote: 'main' }, 'p', { epargnes: { x: { projet: 'p', date: '2026-02-01', montant: 5 }, y: { projet: 'q', date: '2026-02-01', montant: 9 }, z: { projet: 'p', date: '2026-01-01', montant: 3 } } }, '2026-12-20').map(x => x.v), [3, 5]);
});
test('bien : de −100 % à la vente, loyers manquants, hors du patrimoine une fois vendu', () => {
  const b = { prix: 1e5, devise: 'EUR', loyer: 500, loueDepuis: '2026-10-15', valeur: 12e4 }, x = K.bilan(b, [], [], '2026-12-25'); assert.deepEqual([x.taux, x.siVendu.taux, x.locatif], [-100, 20, 6]); assert.equal(K.bilan(b, [{ montant: 1e4 }], [{ montant: 1100 }], '2026-12-25').taux, -99);
  assert.deepEqual(K.loyersManquants(b, [{ mois: '2026-11' }], '2026-12-25'), ['2026-10', '2026-12']); assert.deepEqual(K.loyersManquants({ ...b, loueJusque: '2026-10-31' }, [], '2026-12-25'), ['2026-10']);
  const v = { ...b, vente: 15e4, dateVente: '2026-12-20' }; assert.equal(K.bilan(v, [{ montant: 2e4 }], [], '2026-12-25').taux, 25); assert.equal(K.patrimoine({ v }, {}, 'EUR', '2026-12-19').biens, 12e4); assert.equal(K.patrimoine({ v }, {}, 'EUR', '2026-12-20').compte, 0); assert.equal(K.bilan({ devise: 'EUR' }, [], [], '2026-12-25').taux, null);
});
test('langage IA : tout se remplit, l’état rejoué ne change rien', async () => {
  const { D, acces } = await neuf(); cmd(D, acces, `compte | W | Life | epargne | EUR\nsolde | W | Life | 4400 | ${il(1)}\nprojet | Japon | 50000 | EUR | Cerisiers | voyage | 2028-04-01\nmis de cote | Japon | W / Life\nposte | Japon | Logement | 2400\netape | Japon | Départ | 2028-04-01 | | Lyon | avion\ntache | Japon | Passeport\ntexte | Japon | Pourquoi | Pour les cerisiers\nsimulation | Japon | 1000 | 100 | 5 | 10\nprojet | Moto | 3000\nmis de cote | Moto | main\nepargne | Moto | 500 | ${il(40)}\nbien | Studio | appartement | 100000\nfrais | Studio | Notaire | 8000 | ${il(90)} | notaire\nloyer | Studio | 600 | ${il(70)}\nrecette | Studio | Loyer | 600 | ${il(20)} | ${il(20).slice(0, 7)}\ncontact | Studio | Camille | Plombier | 04 00 00 00 00`);
  const p = Object.values(D.liste('projets')).find(x => x.nom === 'Japon'); assert.deepEqual([p.cote, p.comptes.length, p.categorie, p.voulu], ['comptes', 1, 'voyage', '2028-04-01']); assert.ok(p.sections.includes('taches') && p.sections.includes('placement') && p.sections.some(s => s.startsWith('texte:')));
  const e = Cmd.etat(D, acces), r = Cmd.analyser(D, acces, e); assert.deepEqual(r.lignes.filter(l => !l.ok), []); assert.deepEqual(r.changements, []); const { D: D2, acces: a2 } = await neuf(); cmd(D2, a2, e); assert.equal(Cmd.etat(D2, a2), e);
  const non = t => Cmd.analyser(D, acces, t).lignes[0]; for (const [t, m] of [['epargne | Japon | 500', /viennent|vient/], [`recette | Studio | Loyer | 610 | ${il(20)} | ${il(20).slice(0, 7)}`, /déjà noté/], ['vente | Studio | 5', /date/], ['mis de cote | Japon | Life', /banque/], ['etape | Japon | X', /date/]]) { const l = non(t); assert.equal(l.ok, false); assert.match(l.message, m); }
  cmd(D, acces, 'supprimer | projet | Japon'); assert.ok(['etapes', 'postes', 'taches', 'textes'].every(c => !Object.keys(D.liste(c)).length)); const j = Object.entries(D.liste('journal')).at(-1); D.annuler(Object.entries(D.liste('journal')).find(([, x]) => x.faits.some(f => f.c === 'textes' && !f.b))[0]); assert.equal(Object.keys(D.liste('textes')).length, 1); assert.ok(j);
});
test('droits : les nouvelles sections suivent leur page', async () => {
  const { D } = await neuf(); D.ecrire([{ c: 'acces', id: 's', v: { nom: 'Sam', role: 'perso', droits: { projets: 1 } } }, { c: 'projets', id: 'p', v: { nom: 'P' } }, { c: 'taches', id: 't', v: { projet: 'p', nom: 'T' } }, { c: 'biens', id: 'b', v: { nom: 'B' } }, { c: 'contacts', id: 'c', v: { bien: 'b', nom: 'C' } }]);
  const v = D.vue('s'); assert.equal(Object.keys(v.taches).length, 1); assert.deepEqual([v.contacts, v.recettes, v.documents, v.comptes], [{}, {}, {}, {}]); assert.throws(() => D.exiger('s', 'taches')); assert.throws(() => D.ecrire([{ c: 'taches', id: 'z', v: { projet: 'rien', nom: 'Z' } }]), /sans projet/); assert.throws(() => D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P', sections: ['pirate'] } }]), /liste/);
});
test('deux ordinateurs : sections de chaque côté réunies, champs d’une version future gardés', async () => {
  const { D, acces } = await neuf(); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P' } }]); const c2 = path.join(dir(), 'A.aurum'); fs.copyFileSync(D.chemin, c2); const E = await Donnees.ouvrir(c2, acces, '1234', {});
  D.ecrire([{ c: 'taches', id: 't', v: { projet: 'p', nom: 'T' } }, { c: 'projets', id: 'p', v: { nom: 'P', budget: 5 } }]); E.ecrire([{ c: 'etapes', id: 'e', v: { projet: 'p', titre: 'E', date: '2027-01-01' } }, { c: 'projets', id: 'p', v: { nom: 'P', categorie: 'voyage' } }]); E.d.projets.p.v.futur = 7; (E.d.inconnue = {}).x = { m: 1, v: { a: 1 } }; E.enregistrer();
  D.absorber(Donnees.entete(c2)); assert.deepEqual(D.lire('projets', 'p'), { nom: 'P', budget: 5, categorie: 'voyage', devise: 'EUR', futur: 7 }); assert.ok(D.lire('taches', 't') && D.lire('etapes', 'e') && D.d.inconnue.x); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'Q' } }]); assert.equal(D.lire('projets', 'p').futur, 7);
});
test('rythme : des soldes espacés ne gonflent pas la date, une date passée ne s’affiche pas', () => {
  const m = l => l.map(([d, v]) => ({ d, v, c: v })), o = K.objectif(m([['2025-01-01', 1e4], ['2026-12-25', 22e3]]), 5e4, undefined, '2026-12-25'); assert.ok(Math.abs(o.parMois - 505) < 5, o.parMois); assert.ok(o.date > '2031-01-01');
  const comptes = { a: { devise: 'EUR' }, b: { devise: 'EUR' } }, releves = [{ compte: 'b', date: '2025-01-01', montant: 1e4 }, { compte: 'b', date: '2026-12-25', montant: 22e3 }, ...Array.from({ length: 13 }, (_, i) => ({ compte: 'a', date: K.plusMois('2025-12-25', i), montant: 100 * i }))]; const r = K.objectif(K.deCote({ devise: 'EUR' }, 'p', { comptes, releves, cours: {}, epargnes: {} }, '2026-12-25'), 5e4, undefined, '2026-12-25'); assert.ok(Math.abs(r.parMois - 555) < 6, r.parMois);
  const v = K.objectif(m([['2026-01-01', 1e4], ['2026-02-01', 2e4]]), 5e4, '2026-06-01', '2026-12-25'); assert.deepEqual([v.date, v.vieux, v.ilFaut, v.passee], [undefined, true, undefined, true]); assert.ok(Math.abs(K.objectif(m([['2026-01-01', 1e4], ['2026-02-01', 2e4]]), 5e4, '2027-06-25', '2026-12-25').ilFaut - 5000) < 1);
});
test('fichier d’une version plus récente refusé, élément orphelin réparé à l’ouverture', async () => {
  const { D, acces } = await neuf(); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P' } }, { c: 'etapes', id: 'e', v: { projet: 'p', titre: 'E', date: '2027-01-01' } }]); assert.equal(Donnees.entete(D.chemin).version, 3);
  D.d.projets.p = { m: Date.now() + 5, sup: 1 }; D.d.journal = {}; D.enregistrer(); const E = await Donnees.ouvrir(D.chemin, acces, '1234', {}); E.ecrire([{ c: 'banques', id: 'b', v: { nom: 'B' } }], 'x', 'A'); assert.ok(E.lire('banques', 'b'));
  const x = JSON.parse(fs.readFileSync(D.chemin)); x.version = 4; fs.writeFileSync(D.chemin, JSON.stringify(x)); assert.throws(() => Donnees.entete(D.chemin), /Mets le logiciel à jour/);
});
test('deux ordinateurs : sections libres des deux côtés, même budget compté une fois', async () => {
  const { D, acces } = await neuf(); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P' } }]); const c2 = path.join(dir(), 'A.aurum'); fs.copyFileSync(D.chemin, c2); const E = await Donnees.ouvrir(c2, acces, '1234', {});
  for (const [X, n] of [[D, 'un'], [E, 'deux']]) X.ecrire([{ c: 'textes', id: n, v: { projet: 'p', titre: n } }, { c: 'projets', id: 'p', v: { nom: 'P', sections: ['budget', 'texte:' + n] } }, { c: 'postes', id: K.idPoste('p', 'Logement'), v: { projet: 'p', nom: 'Logement', montant: 1000 } }], n, 'A');
  D.absorber(Donnees.entete(c2)); assert.deepEqual([...D.lire('projets', 'p').sections].sort(), ['budget', 'texte:deux', 'texte:un']); assert.equal(Object.keys(D.liste('postes')).length, 1); D.enregistrer(); E.absorber(Donnees.entete(D.chemin)); assert.deepEqual(E.lire('projets', 'p'), D.lire('projets', 'p')); assert.deepEqual(D.avis, []);
  D.d.journal.futur = { m: Date.now() + 9, v: { date: '', titre: 'x', faits: [{ c: 'nouvelle', id: 'z', a: null, b: {} }] } }; D.enregistrer(); E.absorber(Donnees.entete(D.chemin));
});
test('annuler : une fiche qui a des photos l’explique', async () => {
  const { D } = await neuf(); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P' } }], 'P ajouté', 'A'); D.ecrire([{ c: 'pieces', id: 'f', v: { projet: 'p', nom: 'a.jpg', fichier: 'a.jpg', date: '2026-01-01', photo: true } }], null, 'A'); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P', banniere: 'f' } }], 'bannière', 'A');
  D.annuler(D.miens[1]); assert.equal(D.lire('projets', 'p').banniere, undefined); assert.throws(() => D.annuler(D.miens[0]), e => e.passer && /depuis sa fiche/.test(e.message));
});
test('IA : sections et tâches en double, texte vide, comptes disparus : l’état se rejoue', async () => {
  const { D, acces } = await neuf(); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P', cote: 'comptes', comptes: ['parti'], sections: ['budget'] } }, { c: 'textes', id: 'a', v: { projet: 'p', titre: 'Notes', texte: 'un' } }, { c: 'textes', id: 'b', v: { projet: 'p', titre: 'Notes', texte: 'deux' } }, { c: 'textes', id: 'c', v: { projet: 'p', titre: 'Vide' } }, { c: 'taches', id: 't', v: { projet: 'p', nom: 'T' } }, { c: 'taches', id: 'u', v: { projet: 'p', nom: 'T' } }]);
  const r = Cmd.analyser(D, acces, Cmd.etat(D, acces)); assert.deepEqual(r.lignes.filter(l => !l.ok), []); assert.deepEqual(r.changements, []); cmd(D, acces, 'depense | P | Billet | 890'); assert.ok(D.lire('projets', 'p').sections.includes('depenses'));
});
test('loyers : un mois refusé n’est plus demandé', () => assert.deepEqual(K.loyersManquants({ loyer: 5, loueDepuis: '2026-10-01', sansLoyer: ['2026-11'] }, [], '2026-12-02'), ['2026-10', '2026-12']));
test('rythme : un virement entre comptes ou une clôture ne change rien', () => {
  const comptes = { a: { devise: 'EUR', ferme: '2026-09-01' }, b: { devise: 'EUR' } }, r = (compte, date, montant) => ({ compte, date, montant }), f = (c, releves) => K.objectif(K.deCote({ devise: 'EUR' }, 'p', { comptes: c, releves, cours: {}, epargnes: {} }, '2026-12-25'), 5e4, undefined, '2026-12-25').parMois;
  assert.ok(Math.abs(f(comptes, [r('a', '2025-12-20', 5000), r('b', '2025-12-20', 1000), r('b', '2026-09-01', 6100), r('b', '2026-12-20', 6400)]) - 400 / 12) < 1);
  assert.ok(Math.abs(f({ a: { devise: 'EUR' }, b: { devise: 'EUR' } }, [...Array.from({ length: 12 }, (_, i) => r('a', K.plusMois('2025-12-20', i), 5000)), r('a', '2026-12-20', 0), r('b', '2025-12-20', 1000), r('b', '2026-12-20', 6600)]) - 50) < 1);
});
test('sections libres : gardées malgré une annulation ou un projet supprimé de l’autre côté', async () => {
  for (const cas of ['annule', 'supprime']) { const { D, acces } = await neuf(); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P', categorie: 'voyage' } }]); const c2 = path.join(dir(), 'A.aurum'); fs.copyFileSync(D.chemin, c2); const E = await Donnees.ouvrir(c2, acces, '1234', {}), aj = (X, n) => X.ecrire([{ c: 'textes', id: n, v: { projet: 'p', titre: n } }, { c: 'projets', id: 'p', v: { ...X.lire('projets', 'p'), sections: ['photos', 'texte:' + n] } }], n, 'A');
    aj(E, 'tb'); if (cas === 'annule') { aj(D, 'ta'); D.annuler(D.miens.at(-1)); } else { D.ecrire([{ c: 'projets', id: 'p', v: { ...D.lire('projets', 'p'), sections: ['budget'] } }], 'x', 'A'); D.ecrire(D.dependants('projets', 'p'), 'x', 'A'); }
    D.absorber(Donnees.entete(c2)); D.enregistrer(); E.absorber(Donnees.entete(D.chemin)); assert.ok(D.lire('projets', 'p').sections.includes('texte:tb'), cas); assert.deepEqual(E.lire('projets', 'p'), D.lire('projets', 'p')); assert.equal(E.aRendre, false); }
});
