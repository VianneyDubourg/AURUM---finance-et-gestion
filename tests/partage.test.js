// Inventaire des meubles, estimation de la caution, accès limité à certains biens. Tous les noms sont inventés.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const K = require('../src/commun/calcul'), { Donnees, ROLES } = require('../src/principal/donnees'), Cmd = require('../src/principal/commandes'), L = require('../src/principal/etatlieux');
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
  const c = K.caution(tout(D), sortie(D)); assert.deepEqual([c.lignes, c.limite, c.depot, c.rendre, c.penalite, c.conforme], [[], '2026-02-28', undefined, null, 0, true]); assert.ok(c.entree);
  const e = sortie(D), T = tout(D); T.etats = { [e]: { ...T.etats[e], locataire: 'Dominique' }, av: { bien: T.etats[e].bien, sorte: 'sortie', date: '2025-01-01', locataire: 'Camille' } }; assert.deepEqual(K.degats(T, e), { entree: null, l: [], aVoir: 0 });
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
  D.synchroniser(); for (const X of [D, E]) assert.deepEqual(Object.keys(X.vue('ami').biens).sort(), [B['Maison secrète'], 'nouv'].sort(), 'le bien retiré ne revient pas, le bien créé reste');
  const F = await Donnees.ouvrir(D.chemin, a, '1234', {}), l = D.permettre('ami', [{ c: 'biens', id: 'nouv', v: { ...D.lire('biens', 'nouv'), par: undefined, note: 'n' } }]); assert.equal(l[0].v.par, 'ami'); void F;
});
test('fichier de la version 1.6.0 : relu à l’identique, puis il passe à la version suivante', async () => {
  const f = path.join(dir(), 'A.aurum'); fs.copyFileSync(path.join(__dirname, 'fichiers/version-1.6.0.aurum'), f); const x = Donnees.entete(f), a = Object.keys(x.serrures)[0], brut = require('../src/principal/coffre'); assert.equal(x.version, 6); const D = await Donnees.ouvrir(f, a, '1234', {}), avant = brut.lire(x, D.cle);
  for (const c of Object.keys(avant).filter(c => c !== 'cours')) assert.deepEqual(D.liste(c), Object.fromEntries(Object.entries(avant[c]).filter(([, y]) => !y.sup).map(([i, y]) => [i, y.v])), c); assert.equal(Object.values(D.liste('lieux'))[0].elements[0].marche, 'oui'); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P' } }], 'x', 'A'); assert.equal(Donnees.entete(f).version, 7); assert.equal(D.vue(a).acces.biens, undefined);
});
test('inventaire renommé, compté à zéro, dégât corrigé, sortie pas finie', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const s = sortie(D), T = tout(D), Q = f => Object.values(T.lieux).find(l => l.meubles && f(T.etats[l.etat])), en = Q(e => e.sorte === 'entree'), so = Q(e => e.sorte === 'sortie'), meuble = () => K.degats(T, s).l.find(x => x.nom === 'Table et sièges');
  en.nom = 'Meubles du séjour'; assert.equal(meuble().dit, '1 en moins'); so.elements = [{ nom: 'Table et sièges', etat: 'absent' }]; assert.match(meuble().dit, /absent/); en.elements = [{ nom: 'Table et sièges', nombre: 5 }]; assert.equal(meuble().dit, 'Absent maintenant');
  so.elements = [{ nom: 'Table et sièges' }]; assert.equal(K.caution(T, s).aVoir, 1); en.elements = [{ nom: 'Table et sièges', etat: 'bon' }]; so.elements = []; assert.equal(K.caution(T, s).aVoir, 1); assert.equal(K.caution(T, s).conforme, false);
  T.retenues = { r: { etat: s, piece: 'Chambre', nom: 'Sol', cout: 100, plein: true } }; const c = K.caution(T, s); assert.equal(c.total, 0); assert.ok(c.lignes.find(x => x.perime));
  const U = tout(D); for (const l of Object.values(U.lieux)) l.elements = [{ nom: 'Sol', etat: 'bon' }]; for (const e of Object.values(U.etats)) delete e.cles; U.retenues = { r: { etat: s, nom: 'Loyers en retard', cout: 650, plein: true } }; const m = K.caution(U, s); assert.deepEqual([m.mois, m.total, m.conforme], [1, 650, true], 'un loyer dû ne change pas le délai');
});
test('accès limité : un loyer suivi par relevé attend le relevé ; l’avis d’un état des lieux modifié reste au journal', async () => {
  const { D, B, a } = await partage(), [i, b] = Object.entries(D.liste('baux')).find(([, x]) => x.bien === B.Studio); D.ecrire([{ c: 'baux', id: i, v: { ...b, compteLoyer: Object.keys(D.liste('comptes'))[0] } }], null); assert.equal(D.vue('ami').enRetard[0].bloque, 'releve');
  const E = await Donnees.ouvrir(D.chemin, a, '1234', {}), s = sortie(D), [l, x] = Object.entries(D.liste('lieux')).find(([, y]) => y.etat === s); D.ecrire([{ c: 'etats', id: s, v: { ...D.lire('etats', s), fini: '2026-07-01' } }], null); E.ecrire([{ c: 'lieux', id: l, v: { ...x, nom: 'Autre' } }], null); assert.equal(E.avis.length, 1); assert.equal(E.avisDe[E.avis[0]], B.Studio); D.synchroniser(); assert.ok(D.vue(a).journal.some(j => /terminé sur un ordinateur/.test(j.titre)));
});
test('caution : dégât nouveau, aucune clé rendue, meuble pas compté, pièce renommée', async () => {
  const { D, acces: a } = await neuf(); cmd(D, a, TEXTE); const s = sortie(D), base = () => { const T = structuredClone(tout(D)); return { T, ch: Object.values(T.lieux).find(l => l.etat === s && l.nom === 'Chambre'), m: Object.values(T.lieux).find(l => l.etat === s && l.meubles) }; };
  { const { T, ch } = base(); ch.elements.push({ nom: 'Trou au mur', etat: 'mauvais', note: '20 cm' }, { nom: 'Vieux clou', etat: 'use' }); T.retenues = { r: { etat: s, piece: 'Chambre', nom: 'Trou au mur', cout: 150, plein: true }, q: { etat: s, piece: 'Chambre', nom: 'Vieux clou', cout: 5, plein: true } }; const c = K.caution(T, s); assert.match(c.lignes.find(x => x.nom === 'Trou au mur').dit, /Pas noté à l’entrée, mauvais/); assert.equal(c.total, 155); }
  { const { T } = base(); T.etats[s].cles = [{ nom: 'Porte' }]; assert.equal(K.caution(T, s).aVoir, 1); T.etats[s].cles = [{ nom: 'Porte', valeur: '0' }]; assert.equal(K.degats(T, s).l[0].dit, '3 en moins'); }
  { const { T, m } = base(); m.elements = [{ nom: 'Table et sièges', etat: 'bon' }]; assert.equal(K.caution(T, s).aVoir, 1); }
  { const { T, m } = base(); T.retenues = { r: { etat: s, piece: K.INVENTAIRE, nom: 'Table et sièges', cout: 90, plein: true } }; m.nom = 'Meubles du séjour'; const c = K.caution(T, s); assert.equal(c.total, 90); assert.equal(c.lignes.filter(x => x.nom === 'Table et sièges').length, 1); }
});
test('accès limité : un bien retiré ne revient ni par une annulation ni par un ordinateur en retard', async () => {
  const { D, a, B } = await partage(), vu = X => Object.keys(X.vue('ami').biens); D.ecrire(D.permettre('ami', [{ c: 'biens', id: 'g', v: { nom: 'Garage' } }]), 'x', 'Sacha'); D.ecrire([{ c: 'biens', id: 'g', v: { ...D.lire('biens', 'g'), prix: 5 } }], 'prix', 'Alex'); const E = await Donnees.ouvrir(D.chemin, a, '1234', {});
  D.ecrire([{ c: 'biens', id: 'g', v: { ...D.lire('biens', 'g'), par: undefined } }], null); D.annuler(D.miens.at(-1)); assert.equal(D.lire('biens', 'g').prix, undefined); assert.deepEqual(vu(D), [B.Studio]); D.ecrire(D.dependants('biens', 'g'), 'supprimé', 'Alex'); D.annuler(D.miens.at(-1)); assert.deepEqual(vu(D), [B.Studio]); E.synchroniser(); D.synchroniser(); assert.deepEqual([vu(D), vu(E)], [[B.Studio], [B.Studio]]);
  const [i, b] = Object.entries(D.liste('baux')).find(([, x]) => x.bien === B.Studio), [k, c] = Object.entries(D.liste('comptes'))[0]; D.ecrire([{ c: 'baux', id: i, v: { ...b, compteLoyer: k } }, { c: 'comptes', id: k, v: { ...c, ferme: K.plus(K.jourLocal(), 1) } }], null); assert.equal(D.vue('ami').enRetard[0].bloque, null, 'compte fermé : ses loyers se notent à la main');
});
