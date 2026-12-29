// États des lieux : suite dans le temps, comparaison, fusion, document. Tous les noms sont inventés.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const K = require('../src/commun/calcul'), { Donnees } = require('../src/principal/donnees'), Cmd = require('../src/principal/commandes'), L = require('../src/principal/etatlieux');
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-e-')), neuf = () => Donnees.creer(path.join(dir(), 'A.aurum'), { nom: 'Alex', motdepasse: '1234' }, {});
const cmd = (D, a, t) => { const r = Cmd.analyser(D, a, t); assert.deepEqual(r.lignes.filter(l => !l.ok), []); if (r.changements.length) D.ecrire(r.changements, 'x', 'Alex'); return r.lignes.map(l => l.message); };
const TEXTE = `bien | Studio | appartement | 100000 | EUR | 2026-01-10 | 1 rue des Essais, Ville
bail | Studio | 2026-02-01 | Camille Essai | 600
etat des lieux | Studio | entree | 2026-02-01 | Camille Essai
element | Studio | 2026-02-01 | Cuisine | Sol | bon
element | Studio | 2026-02-01 | Cuisine | Évier | neuf | robinet changé
element | Studio | 2026-02-01 | WC | Murs | bon
compteur | Studio | 2026-02-01 | Eau froide | 120
cle | Studio | 2026-02-01 | Porte d'entrée | 2
etat des lieux | Studio | visite | 2026-08-01 | Camille Essai
element | Studio | 2026-08-01 | Cuisine | Sol | use
etat des lieux | Studio | sortie | 2026-12-20 | Camille Essai
element | Studio | 2026-12-20 | cuisine | Sol | mauvais | brûlure
element | Studio | 2026-12-20 | Cuisine | evier | neuf
element | Studio | 2026-12-20 | WC | Murs
compteur | Studio | 2026-12-20 | Eau froide | 160
bail | Studio | 2026-12-20 | Dominique Test | 620
etat des lieux | Studio | entree | 2026-12-20 | Dominique Test
element | Studio | entree 2026-12-20 | Cuisine | Sol | bon`;
const E = (D, so, d) => Object.entries(D.liste('etats')).find(([, x]) => x.sorte === so && x.date === d)[0];

test('chaque état des lieux se compare au bon : une sortie à l’entrée du même locataire', async () => {
  const { D, acces: a } = await neuf(); assert.throws(() => cmd(D, a, 'element | Rien | 2026-02-01 | Cuisine | Sol')); cmd(D, a, TEXTE); const T = D.liste('etats'), so = E(D, 'sortie', '2026-12-20'), en = E(D, 'entree', '2026-02-01'), vi = E(D, 'visite', '2026-08-01'), n2 = E(D, 'entree', '2026-12-20');
  assert.deepEqual(K.suiteEtats(T, T[so].bien).map(([i]) => i), [en, vi, so, n2]); assert.equal(K.etatAvant(T, so), en); assert.equal(K.etatAvant(T, vi), en); assert.equal(K.etatAvant(T, n2), so); assert.equal(K.etatAvant(T, en), null);
  assert.deepEqual([K.pire('bon', 'use'), K.pire('use', 'bon'), K.pire(undefined, 'mauvais'), K.pire('bon', 'bon')], [true, false, false, false]);
  const v = L.preparer(D, so); assert.equal(v.locataire, 'Camille Essai'); assert.deepEqual(v.manque, ['bailleur', 'adresseBailleur']); assert.deepEqual(v.pieces[0].elements.map(y => [y.nom, y.etat, y.avant?.etat, !!y.pire]), [['Sol', 'mauvais', 'bon', true], ['evier', 'neuf', 'neuf', false]]); assert.deepEqual(v.compteurs, [{ nom: 'Eau froide', valeur: '160', avant: '120' }]);
  assert.equal(L.preparer(D, n2).avant, null, 'le nouveau locataire ne voit pas l’état laissé par l’ancien');
  const p = L.page(v, i => 'x' + i); assert.match(p, /État des lieux de sortie/); assert.match(p, /Mauvais \*/); assert.match(p, /brûlure/); assert.match(p, /état non noté/); assert.ok(!p.includes('Dominique')); assert.ok(!/undefined|null|NaN/.test(p.replace(/base64,[^)]*/, ""))); assert.match(L.lettre(v).corps, /Voici l’état des lieux de sortie du 20 décembre 2026/);
  D.ecrire([{ c: 'biens', id: T[so].bien, v: { ...D.lire('biens', T[so].bien), bailleur: '<b>Alex</b> & fils', adresseBailleur: '2 rue X' } }], 'x', 'Alex'); assert.ok(!L.page(L.preparer(D, so), String).includes('<b>Alex</b> & fils')); assert.notEqual(L.preparer(D, so).empreinte, v.empreinte);
});
test('l’état donné à l’IA redonne la même chose, sans doublon ; un état terminé ne change plus', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const t = Cmd.etat(D, a), r = Cmd.analyser(D, a, t); assert.deepEqual(r.lignes.filter(l => !l.ok), []); assert.deepEqual(r.changements, []);
  const B = await neuf(); cmd(B.D, B.acces, t); assert.equal(Cmd.etat(B.D, B.acces), t); const so = E(D, 'sortie', '2026-12-20'); D.ecrire([{ c: 'etats', id: so, v: { ...D.lire('etats', so), fini: '2026-12-20' } }], 'x', 'Alex');
  for (const l of ['element | Studio | sortie 2026-12-20 | Cuisine | Sol | bon', 'compteur | Studio | sortie 2026-12-20 | Gaz | 3', 'etat des lieux | Studio | sortie | 2026-12-20 | | coucou']) assert.match(Cmd.analyser(D, a, l).lignes[0].message, /terminé/); assert.match(Cmd.analyser(D, a, 'cle | Studio | 2026-12-20 | Badge | 1').lignes[0].message, /Plusieurs/); assert.deepEqual(Cmd.analyser(D, a, Cmd.etat(D, a)).changements, []);
});
test('supprimer un état des lieux emporte ses pièces, ses photos et son PDF, rien d’autre', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const so = E(D, 'sortie', '2026-12-20'), b = D.lire('etats', so).bien, [cu] = K.suiteLieux(D.liste('lieux'), so)[0], doc = x => ({ bien: b, nom: 'a.jpg', fichier: 'S/a.jpg', taille: 1, date: '2026-12-20', ...x });
  D.ecrire([{ c: 'documents', id: 'p1', v: doc({ photo: true, lieu: cu }) }, { c: 'documents', id: 'e_' + so, v: doc({ etat: so }) }, { c: 'documents', id: 'p2', v: doc({ photo: true }) }], 'x', 'Alex'); const l = D.dependants('etats', so); assert.equal(l.length, 1 + 2 + 2); assert.equal(new Set(l.map(x => x.c + x.id)).size, 5);
  assert.deepEqual(D.dependants('lieux', cu).map(x => x.c).sort(), ['documents', 'lieux']); D.ecrire(l, 'x', 'Alex'); assert.deepEqual(Object.keys(D.liste('documents')), ['p2']); assert.equal(Object.keys(D.liste('etats')).length, 3); assert.equal(D.dependants('biens', b).filter(x => x.c === 'etats').length, 3);
});
test('valeurs refusées, et zone Immobilier respectée', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const [i, l] = Object.entries(D.liste('lieux'))[0]; for (const elements of [[{ nom: 'Sol', etat: 'parfait' }], [{ etat: 'bon' }], 'x']) assert.throws(() => D.ecrire([{ c: 'lieux', id: i, v: { ...l, elements } }], 'x', 'Alex'));
  const { ZONE } = require('../src/principal/donnees'); if (ZONE) assert.deepEqual([ZONE.etats, ZONE.lieux], ['immobilier', 'immobilier']);
});
test('sans bail, le nom décide : jamais l’entrée d’un autre locataire', () => {
  const e = (sorte, date, x) => ({ bien: 's', sorte, date, ...x }), T = { a: e('entree', '2020-01-01', { locataire: 'Camille' }), b: e('sortie', '2026-01-01', { locataire: 'Dominique' }), c: e('sortie', '2026-02-01', { locataire: 'camille', bail: 'x' }) };
  assert.equal(K.memeLocataire(T.a, T.b), false); assert.equal(K.memeLocataire({}, {}), false); assert.equal(K.etatAvant(T, 'c'), 'a'); assert.equal(K.memeLocataire(T.a, T.c), true);
});
test('remarque sur deux lignes, barre dans un nom, deux fois le même jour : le texte de l’IA reste relisible', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const so = E(D, 'sortie', '2026-12-20'), x = D.lire('etats', so); D.ecrire([{ c: 'etats', id: so, v: { ...x, note: 'un\ndeux | trois', locataire: 'Ancien Nom', fini: '2026-12-20' } }, { c: 'etats', id: 'zz', v: { ...x, note: undefined } }, { c: 'lieux', id: 'l9', v: { etat: so, nom: 'Coin | nuit', rang: 9, elements: [{ nom: 'Lit | bas', etat: 'bon', note: 'a\nb' }] } }], 'x', 'Alex');
  const r = Cmd.analyser(D, a, Cmd.etat(D, a)); const lu = Object.keys(D.liste('etats')).sort().find(i => i === so || i === 'zz'); assert.equal(lu, so); assert.match(Cmd.etat(D, a), /deuxième état des lieux/); assert.match(r.lignes.find(l => !l.ok)?.message || 'même type', /même type/); assert.ok(!r.changements.some(c => c.c === 'lieux'));
});
test('terminé sur un ordinateur, modifié sur un autre : on prévient', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const f = path.join(dir(), 'B.aurum'); fs.copyFileSync(D.chemin, f); const B = await Donnees.ouvrir(f, a, '1234', {}), so = E(D, 'sortie', '2026-12-20'), [i, l] = K.suiteLieux(D.liste('lieux'), so)[0];
  D.ecrire([{ c: 'etats', id: so, v: { ...D.lire('etats', so), fini: '2026-12-20' } }], 'x', 'Alex'); B.ecrire([{ c: 'lieux', id: i, v: { ...l, elements: [{ nom: 'Sol', etat: 'bon' }] } }], 'x', 'Alex'); D.absorber(Donnees.entete(f)); assert.match(D.avis.join(), /terminé sur un ordinateur, mais modifié sur un autre/); D.avis.length = 0; D.absorber(Donnees.entete(f)); assert.deepEqual(D.avis, []);
});
test('annuler la création d’une pièce qui a déjà des photos est refusé', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const so = E(D, 'sortie', '2026-12-20'); D.ecrire([{ c: 'lieux', id: 'n1', v: { etat: so, nom: 'Cave', rang: 9 } }], 'Pièce ajoutée', 'Alex'); const [j] = Object.entries(D.liste('journal')).find(([, y]) => y.titre === 'Pièce ajoutée');
  D.ecrire([{ c: 'documents', id: 'p1', v: { bien: D.lire('etats', so).bien, nom: 'a.jpg', fichier: 'S/a.jpg', taille: 1, date: '2026-12-20', photo: true, lieu: 'n1' } }], null, 'Alex'); assert.throws(() => D.annuler(j), /photos/); assert.ok(D.lire('lieux', 'n1'));
});
test('une entrée sans nom reste comparable, tant que personne n’est sorti depuis', () => {
  const e = (sorte, date, x) => ({ bien: 's', sorte, date, ...x }), T = { en: e('entree', '2020-01-01'), vi: e('visite', '2024-01-01'), so: e('sortie', '2026-01-01', { locataire: 'Camille' }), s2: e('sortie', '2026-06-01', { locataire: 'Dominique' }) };
  assert.equal(K.etatAvant(T, 'so'), 'en'); assert.equal(K.montrable(T.en, T.so), true); assert.equal(K.etatAvant(T, 's2'), 'so'); assert.equal(K.montrable(T.so, T.s2), false);
});
test('fichier de la version 1.5.0 : tout est relu à l’identique, puis il passe à la version suivante', async () => {
  const f = path.join(dir(), 'A.aurum'); fs.copyFileSync(path.join(__dirname, 'fichiers/version-1.5.0.aurum'), f); const x = Donnees.entete(f), a = Object.keys(x.serrures)[0], brut = require('../src/principal/coffre'), D = await Donnees.ouvrir(f, a, '1234', {}), avant = brut.lire(x, D.cle);
  for (const c of ['biens', 'baux', 'comptes', 'etats', 'lieux', 'relances']) assert.deepEqual(D.liste(c), Object.fromEntries(Object.entries(avant[c]).filter(([, y]) => !y.sup).map(([i, y]) => [i, y.v])), c);
  assert.equal(Object.keys(D.liste('lieux')).length, 1); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P' } }], 'x', 'A'); assert.equal(Donnees.entete(f).version, 8);
});
test('signatures : valables pour ce qui a été signé, dessinées dans le PDF, jamais une trace inventée', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const i = E(D, 'sortie', '2026-12-20'), v = L.preparer(D, i), s = { role: 'locataire', nom: 'Camille <Essai>', trace: 'M1 1L20 30L40 5', le: '2026-12-20T14:05', sur: v.contenu }, poser = l => D.ecrire([{ c: 'etats', id: i, v: { ...D.lire('etats', i), signatures: l } }], null, 'Alex');
  poser([s]); const w = L.preparer(D, i); assert.equal(w.contenu, v.contenu); assert.equal(w.signatures[0].bon, true); const h = L.page(w, String); assert.match(h, /<path d="M1 1L20 30L40 5"/); assert.match(h, /Signé le 20 décembre 2026 à 14 h 05/); assert.ok(!h.includes('<Essai>'));
  const [p, l] = K.suiteLieux(D.liste('lieux'), i)[0]; D.ecrire([{ c: 'lieux', id: p, v: { ...l, elements: [...l.elements, { nom: 'Ajout', etat: 'mauvais', marche: 'non' }] } }], null, 'Alex'); const z = L.preparer(D, i); assert.equal(z.signatures[0].bon, false); assert.ok(!L.page(z, String).includes('<path')); assert.match(L.page(z, String), /Ne fonctionne pas/);
  assert.match(Cmd.etat(D, a), /Ajout \| mauvais \| .*\| non/); assert.deepEqual(Cmd.analyser(D, a, Cmd.etat(D, a)).changements, []); for (const trace of ['', '"/><script>', 'M1 1']) assert.throws(() => poser([{ ...s, trace }])); assert.equal(K.aTester('Garde-corps'), false); assert.equal(K.aTester('Porte-manteau'), false); assert.equal(K.aTester('Éclairage'), true); assert.equal(K.aTester('Sol'), false);
});
test('sortie : ce qui ne marchait déjà pas à l’entrée se voit, ce qui ne marche plus est signalé', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const poser = (e, ch) => { const [p, l] = K.suiteLieux(D.liste('lieux'), e)[0]; D.ecrire([{ c: 'lieux', id: p, v: { ...l, elements: [...l.elements, ...Object.entries(ch).map(([nom, marche]) => ({ nom, etat: 'bon', marche }))] } }], null, 'Alex'); }, s = E(D, 'sortie', '2026-12-20'), avant = K.etatAvant(D.liste('etats'), s);
  poser(s, { Interphone: 'non', Hotte: 'non' }); const nom = K.suiteLieux(D.liste('lieux'), s)[0][1].nom, [q, m] = K.suiteLieux(D.liste('lieux'), avant).find(([, l]) => K.simple(l.nom) === K.simple(nom)); D.ecrire([{ c: 'lieux', id: q, v: { ...m, elements: [...m.elements, { nom: 'Interphone', etat: 'bon', marche: 'non' }, { nom: 'Hotte', etat: 'bon', marche: 'oui' }] } }], null, 'Alex');
  const v = L.preparer(D, s), y = n => v.pieces.flatMap(p => p.elements).find(z => z.nom === n); assert.deepEqual([y('Interphone').avant.marche, y('Interphone').pire, y('Hotte').avant.marche, y('Hotte').pire], ['non', undefined, 'oui', true]); assert.equal(L.page(v, String).match(/Ne fonctionne pas/g).length, 3);
});
