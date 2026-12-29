// Inventaire des meubles, estimation de la caution, accès limité à certains biens. Tous les noms sont inventés.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const K = require('../src/commun/calcul'), { Donnees, ROLES } = require('../src/principal/donnees'), Cmd = require('../src/principal/commandes'), L = require('../src/principal/etatlieux'), Loy = require('../src/principal/loyers');
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-p-')), neuf = () => Donnees.creer(path.join(dir(), 'A.aurum'), { nom: 'Alex', motdepasse: '1234' }, {});
const cmd = (D, a, t) => { const r = Cmd.analyser(D, a, t); assert.deepEqual(r.lignes.filter(l => !l.ok), []); if (r.changements.length) D.ecrire(r.changements, 'x', 'Alex'); return r.lignes.map(l => l.message); };
const tout = D => Object.fromEntries(['biens', 'baux', 'etats', 'lieux', 'retenues'].map(c => [c, D.liste(c)])), sortie = D => Object.entries(D.liste('etats')).find(([, e]) => e.sorte === 'sortie')[0];
const TEXTE = `bien | Studio | appartement | 100000 | EUR | 2020-01-10 | 1 rue des Essais, Ville
bail | Studio | 2023-01-01 | Camille Essai | 650 | 50 | | | | 1200
etat des lieux | Studio | entree | 2023-01-01 | Camille Essai
cle | Studio | entree 2023-01-01 | Porte | 3
element | Studio | entree 2023-01-01 | Chambre | Murs | neuf
element | Studio | entree 2023-01-01 | Chambre | Sol | bon
element | Studio | entree 2023-01-01 | Inventaire des meubles | Table et sièges | bon | | | 5
etat des lieux | Studio | sortie | 2026-07-01 | Camille Essai
cle | Studio | sortie 2026-07-01 | Porte | 2
element | Studio | sortie 2026-07-01 | Chambre | Murs | mauvais | trous
element | Studio | sortie 2026-07-01 | Chambre | Sol | bon
element | Studio | sortie 2026-07-01 | Inventaire des meubles | Table et sièges | bon | | | 4`;

test('inventaire : le nombre se garde, et un meuble en moins se voit', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const s = sortie(D), T = tout(D), P = Object.values(T.lieux).filter(l => l.nom === K.INVENTAIRE); assert.equal(P.length, 2); assert.ok(P.every(l => l.meubles));
  const v = L.preparer(D, s), y = v.pieces.find(p => p.nom === K.INVENTAIRE).elements[0]; assert.deepEqual([y.nombre, y.avant.nombre, y.pire], [4, 5, true]); assert.match(L.page(v, () => ''), /Nombre : 4/);
  assert.equal(K.MEUBLES.length, 11); assert.equal(K.meublesManquants(P[0]).length, 10); assert.equal(K.meublesManquants({ elements: K.MEUBLES.map(nom => ({ nom, etat: 'bon' })) }).length, 0);
  assert.throws(() => D.ecrire([{ c: 'lieux', id: 'z', v: { etat: s, nom: 'X', elements: [{ nom: 'Lit', nombre: 1.5 }] } }], 'x'), /nombre entier/); assert.equal(Cmd.analyser(D, a, 'element | Studio | sortie 2026-07-01 | Inventaire des meubles | Lit | bon | | | 0').lignes[0].ok, false);
});

test('caution : la part baisse avec l’âge, une ligne incomplète ne compte pas', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const s = sortie(D), C = () => K.caution(tout(D), s); let c = C();
  assert.deepEqual(c.lignes.map(x => [x.piece, x.nom, x.part]), [['Clés et badges', 'Porte', null], ['Chambre', 'Murs', null], [K.INVENTAIRE, 'Table et sièges', null]]); assert.deepEqual([c.total, c.rendre, c.attente, c.limite, c.penalite], [0, 1200, 3, '2026-09-01', 60]); assert.equal(c.lignes[1].neuf, '2023-01-01'); assert.match(c.lignes[1].dit, /Neuf à l’arrivée, mauvais maintenant, trous/);
  assert.match(cmd(D, a, 'retenue | Studio | sortie 2026-07-01 | Chambre | Murs | 700 | 2023-01-01 | 7')[0], /350,38/); cmd(D, a, 'retenue | Studio | sortie 2026-07-01 | Clés et badges | Porte | 40 | | plein\nretenue | Studio | sortie 2026-07-01 | | Ménage | 60 | | plein\nretenue | Studio | sortie 2026-07-01 | Inventaire des meubles | Table et sièges | 80');
  c = C(); assert.equal(c.lignes.length, 4); assert.equal(c.attente, 1, 'sans date ni durée, rien n’est compté'); const murs = c.lignes[1].part; assert.ok(Math.abs(murs.reste - .5) < .002 && Math.abs(murs.montant - 350) < 1); assert.equal(c.total, Math.round((murs.montant + 100) * 100) / 100); assert.equal(c.rendre, Math.round((1200 - c.total) * 100) / 100);
  assert.deepEqual(K.partRetenue({ cout: 500, refait: '2010-01-01', duree: 7 }, '2026-07-01').montant, 0); assert.equal(K.partRetenue({ cout: 500, refait: '2027-01-01', duree: 7 }, '2026-07-01').montant, 500);
  cmd(D, a, 'retenue | Studio | sortie 2026-07-01 | | Loyers | 5000 | | plein'); c = C(); assert.equal(c.rendre, 0); assert.ok(c.depasse > 3000);
  const e = Cmd.etat(D, a); assert.deepEqual(cmd(D, a, e.split('\n').filter(l => l.startsWith('retenue')).join('\n')), Array(5).fill('Déjà noté, rien à changer.')); cmd(D, a, 'supprimer | retenue | Studio | sortie 2026-07-01 | Ménage'); assert.equal(Object.keys(D.liste('retenues')).length, 4);
  assert.equal(Cmd.analyser(D, a, 'retenue | Studio | entree 2023-01-01 | Chambre | Murs | 10').lignes[0].ok, false); D.ecrire(D.dependants('etats', s), 'x', 'Alex'); assert.equal(Object.keys(D.liste('retenues')).length, 0); D.annuler(D.miens.at(-1)); assert.equal(Object.keys(D.liste('retenues')).length, 4);
});

test('caution : tout conforme, un mois ; jamais l’état d’un autre locataire', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, `bien | Studio | appartement | 1 | EUR\netat des lieux | Studio | entree | 2023-01-31\nelement | Studio | 2023-01-31 | WC | Sol | bon\netat des lieux | Studio | sortie | 2026-01-31\nelement | Studio | 2026-01-31 | WC | Sol | bon`);
  const c = K.caution(tout(D), sortie(D)); assert.deepEqual([c.lignes, c.limite, c.depot, c.rendre, c.penalite], [[], '2026-02-28', undefined, null, 0]); assert.ok(c.entree);
  const e = sortie(D), T = tout(D); T.etats = { [e]: { ...T.etats[e], locataire: 'Dominique' }, av: { bien: T.etats[e].bien, sorte: 'sortie', date: '2025-01-01', locataire: 'Camille' } }; assert.deepEqual(K.degats(T, e), { entree: null, l: [] });
});

const partage = async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, `banque | B\ncompte | B | Courant | courant | EUR\nsolde | B | Courant | 5000\nprojet | Voyage | 900\n${TEXTE}\nbien | Maison secrète | maison | 300000 | EUR | 2021-01-01 | 9 rue Cachée\nbail | Maison secrète | 2026-01-01 | Dominique Exemple | 900\nfrais | Maison secrète | Toit | 4000\netat des lieux | Maison secrète | entree | 2026-01-01 | Dominique Exemple\nelement | Maison secrète | 2026-01-01 | Salon | Sol | bon`);
  const B = Object.fromEntries(Object.entries(D.liste('biens')).map(([i, b]) => [b.nom, i])); D.ecrire([{ c: 'acces', id: 'ami', v: { nom: 'Sacha', role: 'proprio', droits: ROLES.admin.droits, biens: [B.Studio] } }], null); return { D, a, B };
};
test('accès limité : il ne reçoit rien des autres biens, même avec des droits trop larges', async () => {
  const { D, B } = await partage(), v = D.vue('ami'), t = JSON.stringify(v); assert.deepEqual(Object.keys(v.biens), [B.Studio]); assert.ok(!/secrète|Dominique|Cachée|Toit|Voyage|5000/.test(t)); assert.ok(/Camille/.test(t));
  assert.deepEqual([v.patrimoine, v.tableau, v.journal, v.tousAcces], [undefined, undefined, undefined, undefined]); assert.deepEqual([Object.keys(v.comptes), Object.keys(v.projets), Object.values(v.valeurs)], [[], [], []]); assert.deepEqual(v.acces.droits, { tableau: 0, comptes: 0, projets: 0, immobilier: 2, ia: 0 });
  assert.ok(v.enRetard.length && v.enRetard.every(r => r.bien === B.Studio && r.bloque !== 'releve'), 'sans relevé à attendre, ses retards restent utilisables');
  const M = Object.entries(D.liste('etats')).find(([, e]) => e.bien === B['Maison secrète'])[0], salon = Object.entries(D.liste('lieux')).find(([, l]) => l.nom === 'Salon')[0]; for (const [c, i] of [['biens', B['Maison secrète']], ['etats', M], ['lieux', salon], ['comptes', Object.keys(D.liste('comptes'))[0]]]) assert.equal(D.voit('ami', c, i), false, c); assert.equal(D.voit('ami', 'etats', sortie(D)), true); assert.equal(D.voit('ami', 'etats', 'rien'), false);
});
test('accès limité : il n’écrit que chez lui, et un bien créé rejoint sa liste', async () => {
  const { D, a, B } = await partage(), autre = B['Maison secrète'], bail = Object.entries(D.liste('baux')).find(([, b]) => b.bien === autre), M = Object.entries(D.liste('etats')).find(([, e]) => e.bien === autre)[0], salon = Object.entries(D.liste('lieux')).find(([, l]) => l.nom === 'Salon'), non = (l, m) => assert.throws(() => D.permettre('ami', l), /ne fait pas partie|ne permet pas/, m);
  non([{ c: 'biens', id: autre, v: null }], 'supprimer'); non([{ c: 'biens', id: autre, v: D.lire('biens', autre) }], 'modifier'); non([{ c: 'baux', id: bail[0], v: { ...bail[1], bien: B.Studio } }], 'voler un bail'); non([{ c: 'frais', id: 'n', v: { bien: autre, libelle: 'X', montant: 1 } }], 'ajouter ailleurs'); non([{ c: 'lieux', id: salon[0], v: { ...salon[1], etat: sortie(D) } }], 'déplacer une pièce'); non([{ c: 'lieux', id: 'n', v: { etat: M, nom: 'X' } }]); non([{ c: 'retenues', id: 'n', v: { etat: M, nom: 'X' } }]);
  non([{ c: 'etats', id: 'n', v: { bien: B.Studio, bail: bail[0], sorte: 'visite', date: '2026-02-01' } }], 'lire un nom par un bail'); non([{ c: 'lieux', id: 'n', v: { etat: 'inconnu', nom: 'X' } }]); non([{ c: 'comptes', id: 'n', v: { banque: 'b', nom: 'X' } }], 'comptes'); non([{ c: 'acces', id: 'ami', v: { nom: 'Sacha', role: 'admin' } }], 'ses droits');
  D.ecrire([{ c: 'baux', id: bail[0], v: null }], 'x', 'Alex'); non([{ c: 'baux', id: bail[0], v: { bien: B.Studio } }], 'reprendre un élément supprimé'); D.annuler(D.miens.at(-1));
  const l = D.permettre('ami', [{ c: 'biens', id: 'nouv', v: { nom: 'Garage', type: 'parking' } }, { c: 'etats', id: 'e1', v: { bien: 'nouv', sorte: 'visite', date: '2026-02-01' } }, { c: 'lieux', id: 'l1', v: { etat: 'e1', nom: 'Sol' } }]); D.ecrire(l, 'Garage', 'Sacha'); assert.deepEqual(Object.keys(D.vue('ami').biens).sort(), [B.Studio, 'nouv'].sort()); assert.equal(Object.keys(D.vue(a).biens).length, 3); assert.equal(D.vue('ami').lieux.l1.nom, 'Sol');
  D.annuler(D.miens.at(-1), l => D.permettre('ami', l)); assert.equal(D.lire('biens', 'nouv'), undefined); D.ecrire([{ c: 'biens', id: autre, v: { ...D.lire('biens', autre), note: 'n' } }], 'note', 'Sacha'); assert.throws(() => D.annuler(D.miens.at(-1), l => D.permettre('ami', l)), /ne fait pas partie/);
  D.ecrire([{ c: 'acces', id: 'ami', v: { ...D.lire('acces', 'ami'), droits: { immobilier: 1 } } }], null); non([{ c: 'biens', id: B.Studio, v: D.lire('biens', B.Studio) }], 'voir seulement'); D.ecrire([{ c: 'acces', id: 'ami', v: { ...D.lire('acces', 'ami'), biens: undefined } }], null); assert.deepEqual(D.vue('ami').biens, {}, 'aucune liste : aucun bien');
});
test('accès limité : sa liste changée ici pendant qu’il crée un bien ailleurs', async () => {
  const { D, a, B } = await partage(), E = await Donnees.ouvrir(D.chemin, a, '1234', {}); D.ecrire(D.permettre('ami', [{ c: 'biens', id: 'nouv', v: { nom: 'Garage' } }]), 'x', 'Sacha'); E.d = structuredClone(E.d); E.ecrire([{ c: 'acces', id: 'ami', v: { ...E.lire('acces', 'ami'), biens: [B['Maison secrète']] } }], null);
  D.synchroniser(); assert.deepEqual([...D.lire('acces', 'ami').biens].sort(), [...E.lire('acces', 'ami').biens].sort()); assert.ok(D.lire('acces', 'ami').biens.includes('nouv')); void Loy;
});
test('fichier de la version 1.6.0 : relu à l’identique, puis il passe à la version suivante', async () => {
  const f = path.join(dir(), 'A.aurum'); fs.copyFileSync(path.join(__dirname, 'fichiers/version-1.6.0.aurum'), f); const x = Donnees.entete(f), a = Object.keys(x.serrures)[0], brut = require('../src/principal/coffre'); assert.equal(x.version, 6); const D = await Donnees.ouvrir(f, a, '1234', {}), avant = brut.lire(x, D.cle);
  for (const c of Object.keys(avant).filter(c => c !== 'cours')) assert.deepEqual(D.liste(c), Object.fromEntries(Object.entries(avant[c]).filter(([, y]) => !y.sup).map(([i, y]) => [i, y.v])), c); assert.equal(Object.values(D.liste('lieux'))[0].elements[0].marche, 'oui'); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P' } }], 'x', 'A'); assert.equal(Donnees.entete(f).version, 7); assert.equal(D.vue(a).acces.biens, undefined);
});
