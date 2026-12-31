const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const K = require('../src/commun/calcul'), { Donnees } = require('../src/principal/donnees'), Cmd = require('../src/principal/commandes');
const dossier = () => fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-')), auj = K.jourLocal(), il = n => K.plus(auj, -n);
const neuf = async (dir = dossier()) => { const chemin = path.join(dir, 'Aurum.aurum'), r = await Donnees.creer(chemin, { nom: 'Moi', motdepasse: '1234' }, { sauvegardes: path.join(dir, 'sauv') }); return { ...r, chemin, dir }; };
const appliquer = (D, a, t) => { const r = Cmd.analyser(D, a, t), f = r.lignes.filter(l => !l.ok); assert.deepEqual(f, []); if (r.changements.length) D.ecrire(r.changements, 'test', 'Moi'); return r; };

test('nombres écrits à la française et à l’anglaise', () => {
  for (const [s, v] of [['1 234,56', 1234.56], ['1234.56', 1234.56], ['1.234,56', 1234.56], ['1,234.56', 1234.56], ['0,00512', .00512], ['−12', -12], ['1.234.567', 1234567], ['25 €', 25]]) assert.equal(K.lireNombre(s), v, s);
  for (const s of ['', 'abc', '1,2,3', '12,34.56', '1.23.4', '--1']) assert.equal(K.lireNombre(s), null, s);
});
test('dates : fin de mois', () => { assert.equal(K.plusMois('2026-08-31', 6), '2027-02-28'); assert.equal(K.estDate('2026-02-30'), false); });
test('intérêts composés', () => { const p = K.prevoir(10000, 6, '2026-12-24', 6); assert.equal(p.length, 7); assert.ok(Math.abs(p[6].v - 10000 * 1.005 ** 6) < 1e-9); assert.equal(p[6].d, '2027-06-24'); });

test('ajouter un compte n’est pas compté comme un gain', () => {
  const c = { a: { devise: 'EUR' }, b: { devise: 'EUR' } }, r = { 1: { compte: 'a', date: '2026-01-01', montant: 100 }, 2: { compte: 'b', date: '2026-02-01', montant: 5000 }, 3: { compte: 'a', date: '2026-03-01', montant: 150 } };
  const { serie } = K.total(c, r, {}, 'EUR', '2026-03-10'); assert.deepEqual(serie.map(p => p.v), [100, 5100, 5150, 5150]); assert.deepEqual(serie.map(p => p.c), [0, 0, 50, 50]);
});
test('cours manquant : le compte est signalé, pas compté à zéro en silence', () => { const t = K.total({ a: { devise: 'AUD' } }, { 1: { compte: 'a', date: '2026-01-01', montant: 100 } }, {}, 'EUR', '2026-01-02'); assert.deepEqual(t.manque, ['a']); });
test('tendance : il faut un mois et trois soldes, puis elle suit la pente', () => {
  assert.equal(K.tendance([{ d: il(10), v: 1, c: 0 }], [il(10)], auj).ok, false);
  const serie = [], dates = []; for (let i = 120; i >= 0; i -= 1) { serie.push({ d: il(i), v: 1000 + (120 - i) * 10 + (i === 60 ? 9000 : 0), c: (120 - i) * 10 + (i === 60 ? 9000 : 0) }); if (i % 30 === 0) dates.push(il(i)); }
  const t = K.tendance(serie, dates, auj); assert.ok(t.ok); const attendu = 2200 + 10 * (K.num(t.date) - K.num(auj)); assert.ok(Math.abs(t.valeur - attendu) < 60, `${t.valeur} contre ${attendu}`); assert.ok(t.bas <= t.valeur && t.valeur <= t.haut);
});

test('le fichier est chiffré, s’ouvre avec le bon mot de passe et la clé de secours', async () => {
  const { D, acces, secours, chemin } = await neuf(); appliquer(D, acces, 'solde | x | y | 1'.replace(/.*/, 'compte | MaBanque | Livret | epargne | EUR | 3\nsolde | MaBanque | Livret | 1000'));
  const brut = fs.readFileSync(chemin, 'utf8'); assert.ok(!brut.includes('MaBanque')); assert.equal(await Donnees.ouvrir(chemin, acces, '0000'), null);
  const E = await Donnees.ouvrir(chemin, acces, '1234'); assert.equal(Object.values(E.liste('releves'))[0].montant, 1000);
  assert.ok(await Donnees.secourir(chemin, secours.toLowerCase().replace(/-/g, ' '))); assert.equal(await Donnees.secourir(chemin, 'AAAAA-AAAAA-AAAAA-AAAAA-AAAAA'), null);
  fs.writeFileSync(chemin, brut.slice(0, -40)); assert.throws(() => Donnees.entete(chemin), /abîmé/);
});
test('ne crée jamais par-dessus un fichier existant', async () => { const { dir } = await neuf(); await assert.rejects(neuf(dir), /déjà un fichier/); });

test('deux ordinateurs : rien ne se perd, y compris dans une copie en conflit', async () => {
  const { D, acces, chemin, dir } = await neuf(); appliquer(D, acces, 'compte | B | Un | courant\nsolde | B | Un | 10 | ' + il(5));
  const E = await Donnees.ouvrir(chemin, acces, '1234'); appliquer(D, acces, 'solde | B | Un | 20 | ' + il(3)); appliquer(E, acces, 'solde | B | Un | 30 | ' + il(1));
  assert.equal(Object.keys(E.liste('releves')).length, 3); assert.equal(D.relire(), true); assert.equal(Object.keys(D.liste('releves')).length, 3); assert.equal(D.relire(), false);
  const copie = path.join(dir, 'Aurum (conflicted copy 2026-12-24 101010).aurum'); fs.copyFileSync(chemin, copie); const F = Donnees.avecCle(copie, Donnees.entete(copie), D.cle); appliquer(F, acces, 'solde | B | Un | 40'); appliquer(D, acces, 'projet | Voyage | 500');
  assert.equal(D.reunirCopies(/conflict/i), 1); assert.equal(Object.keys(D.liste('releves')).length, 4); assert.equal(Object.keys(D.liste('projets')).length, 1); assert.ok(!fs.existsSync(copie));
});
test('un solde ajouté sur un ordinateur à un compte supprimé sur l’autre fait revenir le compte', async () => {
  const { D, acces, chemin } = await neuf(); appliquer(D, acces, 'compte | B | Un | courant'); const E = await Donnees.ouvrir(chemin, acces, '1234');
  appliquer(D, acces, 'supprimer | compte | B | Un'); const id = Object.keys(E.liste('comptes'))[0]; E.ecrire([{ c: 'releves', id: `${id}_${auj}`, v: { compte: id, date: auj, montant: 5 } }], 'x'); appliquer(E, acces, 'projet | P'); assert.equal(Object.keys(E.liste('releves')).length, 1); assert.equal(E.lire('comptes', id).nom, 'Un'); assert.match(E.avis[0], /revenu/); D.synchroniser(); assert.equal(Object.keys(D.liste('comptes')).length, 1);
});

test('annuler, et refuser d’annuler ce qui a changé depuis', async () => {
  const { D, acces } = await neuf(); appliquer(D, acces, 'compte | B | Un | courant'); appliquer(D, acces, 'solde | B | Un | 10'); appliquer(D, acces, 'solde | B | Un | 20');
  const J = D.vue(acces).journal; assert.equal(J.length, 3); assert.throws(() => D.annuler(J[1].id), /plus récent/); D.annuler(J[0].id); assert.equal(Object.values(D.liste('releves'))[0].montant, 10); assert.throws(() => D.annuler(J[0].id));
});
test('une écriture refusée ne laisse aucune trace', async () => { const { D } = await neuf(); assert.throws(() => D.ecrire([{ c: 'banques', id: 'b', v: { nom: 'B' } }, { c: 'comptes', id: 'c', v: { banque: 'zz', nom: 'X' } }], 'x')); assert.deepEqual(D.liste('banques'), {}); });

test('droits : chacun ne voit et ne modifie que ce qui est coché', async () => {
  const { D, acces, chemin } = await neuf(); appliquer(D, acces, 'compte | B | Un | courant\nsolde | B | Un | 10\nprojet | Secret | 99');
  D.ecrire([{ c: 'acces', id: 'compta', v: { nom: 'Compta', role: 'comptable', droits: { tableau: 1, comptes: 1, projets: 0, immobilier: 0, ia: 0 } } }], 'x'); await D.motDePasse('compta', '9999'); D.enregistrer();
  const V = D.vue('compta'); assert.deepEqual(V.projets, {}); assert.equal(Object.keys(V.comptes).length, 1); assert.equal(V.tousAcces, undefined); assert.equal(V.journal, undefined); assert.equal(Cmd.analyser(D, 'compta', 'solde | B | Un | 5').lignes[0].ok, false); assert.throws(() => D.exiger('compta', 'acces'));
  assert.ok(await Donnees.ouvrir(chemin, 'compta', '9999')); D.ecrire([{ c: 'acces', id: 'compta', v: null }], 'x'); assert.equal(await Donnees.ouvrir(chemin, 'compta', '9999'), null);
  assert.throws(() => D.ecrire([{ c: 'acces', id: acces, v: null }], 'x'), /administrateur/);
});

test('langage IA : l’état se relit tel quel, sans rien changer', async () => {
  const { D, acces } = await neuf();
  appliquer(D, acces, `banque | Westpac | westpac.com.au\ncompte | Westpac | Saver | epargne | AUD | 5,5\nsolde | westpac | SAVER | 11 240,55 | ${il(2)}\ncompte | Bitstack | Bitcoin | crypto | BTC\nachat | Bitstack | Bitcoin | 0,005 | 400 | ${il(9)}\nachat | Bitstack | Bitcoin | 0,0001 | 8,5\nprojet | Australie | 9000 | AUD | Le grand départ\ndepense | Australie | Billet d’avion | 890 | ${il(90)} | payé\nbien | Studio | appartement | 120000 | EUR | 24/12/2025 | 1 rue X\nfrais | Studio | Notaire | 9000`);
  const btc = Object.values(D.liste('comptes')).find(c => c.devise === 'BTC'); assert.equal(btc.investi, 408.5);
  const r = Cmd.analyser(D, acces, Cmd.etat(D, acces)); assert.ok(r.lignes.length > 8); assert.deepEqual(r.lignes.filter(l => !l.ok || !/^Déjà/.test(l.message)), []); assert.equal(r.changements.length, 0);
});
test('langage IA : erreurs claires', async () => {
  const { D, acces } = await neuf(); appliquer(D, acces, 'compte | B | Un | courant'); const l = Cmd.analyser(D, acces, 'solde | B | Deux | 5\nsolde | B | Un | dix\nsolde | B | Un | 5 | 2199-01-01\nvirement | x\nsolde | B | Un | 5\nconstructor | a').lignes;
  assert.deepEqual(l.map(x => x.ok), [false, false, false, false, true, false]); assert.match(l[0].message, /Existe : Un/);
});

const conflit = (chemin, D, dir) => { const c = path.join(dir, 'Aurum (conflicted copy 2026-12-24 101010).aurum'); fs.copyFileSync(chemin, c); return Donnees.avecCle(c, Donnees.entete(c), D.cle); }, reunir = D => D.reunirCopies(/conflict/i);
const echouer = f => { const r = fs.renameSync; fs.renameSync = () => { throw Object.assign(new Error('plein'), { code: 'ENOSPC' }); }; try { return f(); } finally { fs.renameSync = r; } };
test('un enregistrement raté ne fait rien perdre, ni ici ni sur l’autre ordinateur', async () => {
  const { D, acces, secours, chemin } = await neuf(); appliquer(D, acces, 'compte | B | Un\nsolde | B | Un | 1 | ' + il(3)); const E = await Donnees.ouvrir(chemin, acces, '1234'); appliquer(E, acces, 'solde | B | Un | 777');
  assert.throws(() => echouer(() => appliquer(D, acces, 'projet | P')), /plein/); appliquer(D, acces, 'projet | P'); const F = await Donnees.ouvrir(chemin, acces, '1234'); assert.ok(Object.values(F.liste('releves')).some(r => r.montant === 777));
  const r = fs.renameSync; fs.renameSync = () => { throw Object.assign(new Error('plein'), { code: 'ENOSPC' }); }; try { await assert.rejects(D.nouveauSecours()); await assert.rejects(D.motDePasse(acces, '5678')); } finally { fs.renameSync = r; }
  appliquer(D, acces, 'projet | Q'); assert.ok(await Donnees.secourir(chemin, secours)); assert.ok(await Donnees.ouvrir(chemin, acces, '1234')); assert.equal(await Donnees.ouvrir(chemin, acces, '5678'), null);
});
test('horloges décalées : la correction faite en dernier gagne', async () => {
  const { D, acces, chemin } = await neuf(); appliquer(D, acces, 'compte | B | Un'); const E = await Donnees.ouvrir(chemin, acces, '1234'); E.horloge = () => Date.now() + 6e5; appliquer(E, acces, 'solde | B | Un | 100');
  const F = await Donnees.ouvrir(chemin, acces, '1234'); appliquer(F, acces, 'solde | B | Un | 200'); E.relire(); assert.equal(Object.values(E.liste('releves'))[0].montant, 200);
});
test('deux champs du même compte changés chacun de son côté : les deux restent ; le même champ : on le dit', async () => {
  const { D, acces, chemin, dir } = await neuf(); appliquer(D, acces, 'compte | B | Un | epargne\nsolde | B | Un | 10'); const E = conflit(chemin, D, dir);
  appliquer(D, acces, 'taux | B | Un | 3\nsolde | B | Un | 20'); appliquer(E, acces, 'note | compte | B / Un | bonjour\nsolde | B | Un | 30'); assert.equal(reunir(D), 1);
  const c = Object.values(D.liste('comptes'))[0]; assert.deepEqual([c.taux, c.note], [3, 'bonjour']); assert.equal(D.avis.length, 1); assert.match(D.avis[0], /« Un ».*solde : gardé 30,00.€, l’autre disait 20,00.€/); assert.ok(D.vue(acces).journal.some(j => j.fixe && /vérifier/.test(j.titre)));
  const F = await Donnees.ouvrir(chemin, acces, '1234'); assert.equal(F.relire(), false); appliquer(F, acces, 'projet | P'); D.synchroniser(); const r = D.rev; D.synchroniser(); F.synchroniser(); assert.equal(D.rev, r, 'pas de ping-pong'); assert.equal(F.rev, r);
});
test('le disque a perdu une saisie : elle lui est rendue', async () => {
  const { D, acces, chemin } = await neuf(); appliquer(D, acces, 'compte | B | Un'); const vieux = fs.readFileSync(chemin), E = await Donnees.ouvrir(chemin, acces, '1234'); appliquer(D, acces, 'solde | B | Un | 1234'); fs.writeFileSync(chemin, vieux); appliquer(E, acces, 'projet | P');
  D.synchroniser(); const F = await Donnees.ouvrir(chemin, acces, '1234'); assert.equal(Object.keys(F.liste('releves')).length, 1); assert.equal(Object.keys(F.liste('projets')).length, 1);
});
test('plus aucun administrateur : la clé de secours en remet un', async () => {
  const { D, acces, chemin, secours, dir } = await neuf(), adm = n => ({ nom: n, role: 'admin', droits: {} }), lec = n => ({ nom: n, role: 'lecture', droits: { tableau: 1 } }); D.ecrire([{ c: 'acces', id: 'deux', v: adm('Deux') }], null, null, { serrures: { deux: await D.serrure('deux', '2222') } });
  const E = conflit(chemin, D, dir); D.ecrire([{ c: 'acces', id: 'deux', v: lec('Deux') }]); E.ecrire([{ c: 'acces', id: acces, v: lec('Moi') }]); reunir(D); appliquer(D, acces === 'x' ? '' : acces, ''); D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P' } }]);
  const S = await Donnees.secourir(chemin, secours), a = await S.reprendreAcces('deux', '3333'); assert.equal(a, 'deux'); assert.ok(S.droits('deux').admin); assert.ok(await Donnees.ouvrir(chemin, 'deux', '3333'));
});
test('une serrure recopiée sur un autre accès n’ouvre rien', async () => {
  const { D, acces, chemin } = await neuf(); D.ecrire([{ c: 'acces', id: 'compta', v: { nom: 'C', role: 'comptable', droits: {} } }], null, null, { serrures: { compta: await D.serrure('compta', '9999') } });
  const j = JSON.parse(fs.readFileSync(chemin)); j.serrures[acces] = { ...j.serrures.compta }; fs.writeFileSync(chemin, JSON.stringify(j)); assert.equal(await Donnees.ouvrir(chemin, acces, '9999'), null); assert.ok(await Donnees.ouvrir(chemin, 'compta', '9999'));
});
test('virement vers un nouveau compte : ni gain ni perte ; compte fermé : plus dans le total', () => {
  const c = { a: { devise: 'EUR' }, b: { devise: 'EUR', vire: true } }, r = { 1: { compte: 'a', date: '2026-01-01', montant: 100 }, 2: { compte: 'a', date: '2026-02-01', montant: 40 }, 3: { compte: 'b', date: '2026-02-01', montant: 60 } };
  assert.deepEqual(K.total(c, r, {}, 'EUR', '2026-03-01').serie.map(p => [p.v, p.c]), [[100, 0], [100, 0], [100, 0]]);
  const f = K.total({ ...c, b: { ...c.b, ferme: '2026-02-20' } }, r, {}, 'EUR', '2026-03-01'); assert.equal(f.serie.at(-1).v, 40); assert.equal(f.parCompte.b, 0);
});
test('cours trop éloigné : pas de conversion inventée', () => {
  const t = K.total({ a: { devise: 'BTC' }, b: { devise: 'EUR' } }, { 1: { compte: 'a', date: '2022-12-24', montant: 1 }, 2: { compte: 'b', date: '2022-12-24', montant: 5 } }, { '2024-03-06': { BTC: .00002 } }, 'EUR', '2024-03-10');
  assert.deepEqual(t.serie.map(p => Math.round(p.v)), [5, 50005, 50005]); assert.deepEqual(t.manque, []); assert.equal(t.partiel, '2022-12-24');
});
test('un gros mouvement isolé ne change pas la prévision, où qu’il tombe', () => {
  for (const x of [30, 60, 90, 120, 150]) { const s = []; for (let i = 180; i >= 0; i--) { const v = i <= x ? 20000 : 10000; s.push({ d: il(i), v, c: v - 10000 }); } assert.ok(Math.abs(K.tendance(s, [il(180), il(90), il(0)], auj).valeur - 20000) < 1, 'il y a ' + x); }
});
test('langage IA : rien d’ambigu, rien d’inventé', async () => {
  const { D, acces } = await neuf(); appliquer(D, acces, `compte | W | L | epargne | AUD\nsolde | W | L | 5 | ${il(9)}\ncompte | Bit | BTC | crypto | BTC\nsolde | Bit | BTC | 0,02 | ${il(9)}\nprojet | P\ndepense | P | Hotel | 100 | ${il(9)} | prévu`);
  const l = t => Cmd.analyser(D, acces, t).lignes[0]; for (const t of ['solde | W | L | 11,240', 'solde | W | L | 100 EUR', 'solde | W | L | 100 €', 'achat | Bit | BTC | 0,0003 | 25']) assert.equal(l(t).ok, false, t); for (const t of ['solde | W | L | 100 AUD', 'solde | W | L | 100 $', 'solde | Bit | BTC | 0,125', 'taux | W | L | 1,125 %']) assert.equal(l(t).ok, true, t);
  const [k, x] = Object.entries(D.liste('depenses'))[0]; D.ecrire([{ c: 'depenses', id: k, v: { ...x, libelle: 'Hotel Rome', montant: 250 } }]); appliquer(D, acces, `depense | P | Hotel | 100 | ${il(9)} | payé`); assert.deepEqual(Object.values(D.liste('depenses')).map(y => y.montant).sort(), [100, 250]);
  appliquer(D, acces, 'fermer | W | L'); assert.equal(Object.values(D.liste('releves')).find(r => r.montant === 5).montant, 5); assert.equal(D.vue(acces).valeurs[Object.keys(D.liste('comptes'))[0]] ?? 0, 0); assert.throws(() => D.ecrire([{ c: 'comptes', id: Object.keys(D.liste('comptes'))[0], v: { ...Object.values(D.liste('comptes'))[0], ferme: il(20) } }]), /fermé/); appliquer(D, acces, 'rouvrir | W | L');
  D.ecrire([{ c: 'acces', id: 'ia', v: { nom: 'IA', role: 'perso', droits: { ia: 1 } } }]); assert.doesNotMatch(Cmd.analyser(D, 'ia', 'solde | z | L | 1').lignes[0].message, /Existe/); assert.equal(Cmd.analyser(D, acces, Cmd.etat(D, acces)).changements.length, 0);
});

test('annuler ici une valeur corrigée ailleurs : on le dit', async () => {
  const { D, acces, chemin, dir } = await neuf(); appliquer(D, acces, 'compte | B | Un\nsolde | B | Un | 10'); const E = conflit(chemin, D, dir); appliquer(D, acces, 'solde | B | Un | 20'); appliquer(E, acces, 'solde | B | Un | 30'); D.annuler(D.miens.at(-1)); reunir(D); assert.equal(D.avis.length, 1); assert.match(D.avis[0], /30/);
});
test('un compte supprimé puis revenu garde les dernières modifications et tout son historique', async () => {
  const { D, acces, chemin, dir } = await neuf(); appliquer(D, acces, `compte | B | Un\nsolde | B | Un | 1 | ${il(9)}\nsolde | B | Un | 2 | ${il(8)}`); const E = conflit(chemin, D, dir); appliquer(E, acces, 'argent mis | B | Un | 5000\nrenommer | B | Un | Deux\nsolde | B | Deux | 3'); appliquer(D, acces, 'supprimer | banque | B'); reunir(D);
  const c = Object.values(D.liste('comptes')); assert.deepEqual([c.length, c[0].nom, c[0].investi], [1, 'Deux', 5000]); assert.deepEqual(Object.values(D.liste('releves')).map(r => r.montant).sort(), [1, 2, 3]); appliquer(D, acces, 'projet | P');
});
test('journal plein : pas de fausse alerte', async () => {
  const { D, acces, chemin } = await neuf(); D.sauvegardes = null; appliquer(D, acces, 'compte | B | Un'); for (let i = 0; i < 152; i++) D.ecrire([{ c: 'projets', id: 'p', v: { nom: 'P' + i } }], 'x', 'Moi'); D.annuler(D.miens.at(-1)); const E = await Donnees.ouvrir(chemin, acces, '1234'); for (let i = 1; i < 5; i++) { appliquer(D, acces, `argent mis | B | Un | ${i}`); E.synchroniser(); } assert.deepEqual(E.avis, []);
});
test('fichier déplacé ailleurs : l’ancien n’est pas recréé', async () => { const { D, acces, chemin, dir } = await neuf(); fs.renameSync(chemin, path.join(dir, 'Aurum (déplacé).ancien')); assert.throws(() => appliquer(D, acces, 'projet | P'), /déplacé/); assert.ok(!fs.existsSync(chemin)); assert.deepEqual(D.liste('projets'), {}); });
test('relire l’état ne double rien, même dans les cas tordus', async () => {
  const { D, acces } = await neuf(); D.ecrire([{ c: 'banques', id: 'b', v: { nom: 'CA / LCL' } }, { c: 'comptes', id: 'c', v: { banque: 'b', nom: 'N', note: 'un\ndeux' } }, { c: 'projets', id: 'p', v: { nom: 'P', note: 'a\nb' } }, { c: 'depenses', id: 'd', v: { projet: 'p', libelle: 'Avion', montant: 5, payee: true } }, { c: 'depenses', id: 'e', v: { projet: 'p', libelle: 'Avion', montant: 5, payee: false } }, { c: 'biens', id: 'i', v: { nom: 'S', note: 'x' } }]);
  const r = Cmd.analyser(D, acces, Cmd.etat(D, acces)); assert.deepEqual(r.lignes.filter(l => !l.ok), []); assert.equal(r.changements.length, 0); assert.match(K.precise('-1,250'), /-1250 ou -1,25/); D.ecrire([{ c: 'projets', id: 'p', v: null }, { c: 'depenses', id: 'd', v: null }, { c: 'depenses', id: 'e', v: null }], 's'); const n = D.miens.length; D.ecrire([{ c: 'projets', id: 'p', v: null }], 's'); assert.equal(D.miens.length, n);
});
test('trois ordinateurs, changements au hasard : tout converge, rien ne disparaît sans avis', async () => {
  let g = 7; const h = n => (g = g * 16807 % 2147483647) % n; const { D, acces, chemin, dir } = await neuf(); appliquer(D, acces, 'compte | B | Un\ncompte | B | Deux\nprojet | P'); const L = [D, await Donnees.ouvrir(chemin, acces, '1234'), await Donnees.ouvrir(chemin, acces, '1234')], id = Object.keys(D.liste('comptes'))[0]; L.forEach((x, i) => { x.sauvegardes = null; x.horloge = () => Date.now() + i * 9e4 * (i - 1.5); });
  for (let t = 0; t < 250; t++) { const x = L[h(3)]; if (h(4) === 0) { const c = path.join(dir, `Aurum (conflicted copy ${t}).aurum`); fs.copyFileSync(chemin, c); const E = Donnees.avecCle(c, Donnees.entete(c), D.cle); E.ecrire([{ c: 'releves', id: `${id}_${il(h(30))}`, v: { compte: id, date: auj, montant: t } }].filter(() => E.lire('comptes', id)), 'conflit', 'E'); }
    try { [() => x.ecrire([{ c: 'comptes', id, v: { ...x.lire('comptes', id), note: 'n' + t } }], 'n', 'M'), () => x.ecrire(x.dependants('comptes', id), 's', 'M'), () => x.annuler(x.miens.at(-1)), () => x.synchroniser(), () => x.reunirCopies(/conflict/), () => x.ecrire([{ c: 'projets', id: 'q' + t, v: { nom: 'Q' + t } }], 'q', 'M')][h(6)](); } catch (e) { if (!/annul|obligatoire|sans/.test(e.message)) throw e; } }
  for (let i = 0; i < 6; i++) for (const x of L) { x.reunirCopies(/conflict/); x.synchroniser(); } const rev = L.map(x => x.rev); for (const x of L) x.synchroniser(); assert.deepEqual(L.map(x => x.rev), rev); assert.equal(new Set(rev).size, 1);
  for (const c of ['banques', 'comptes', 'releves', 'projets']) assert.deepEqual(L[1].liste(c), L[0].liste(c)); L[2].ecrire([{ c: 'projets', id: 'fin', v: { nom: 'Fin' } }]); assert.ok(await Donnees.ouvrir(chemin, acces, '1234'));
});

test('supprimé ici, modifié ensuite ailleurs : tout revient, avec les dernières valeurs', async () => {
  for (const copie of [true, false]) {
    const { D, acces, chemin, dir } = await neuf(); appliquer(D, acces, `compte | B | Un\nsolde | B | Un | 1000 | ${il(9)}\nsolde | B | Un | 1500 | ${il(3)}\nprojet | P | 500\ndepense | P | Hotel | 100 | ${il(2)} | prévu`); const E = copie ? conflit(chemin, D, dir) : await Donnees.ouvrir(chemin, acces, '1234'); if (!copie) E.relire = () => false;
    appliquer(D, acces, 'supprimer | banque | B\nsupprimer | projet | P'); delete E.relire; E.relire = Donnees.prototype.relire; appliquer(E, acces, `renommer | B | Un | Livret\nprojet | P | 900\nsolde | B | Livret | 9000 | ${il(3)}\ndepense | P | Hotel | 777 | ${il(1)} | payé\nsupprimer | solde | B | Livret | ${il(9)}`); if (copie) reunir(D); else D.synchroniser();
    if (copie) { assert.deepEqual(Object.values(D.liste('comptes')).map(c => c.nom), ['Livret']); assert.deepEqual(Object.values(D.liste('releves')).map(r => r.montant), [9000]); assert.deepEqual(Object.values(D.liste('projets')).map(x => x.budget), [900]); assert.deepEqual(Object.values(D.liste('depenses')).map(x => [x.montant, x.payee]), [[777, true]]); }
    appliquer(D, acces, 'projet | Z');
  }
  const { D, acces, chemin, dir } = await neuf(); appliquer(D, acces, 'compte | B | Un\nsolde | B | Un | 1000'); const E = conflit(chemin, D, dir); appliquer(D, acces, 'supprimer | banque | B'); appliquer(E, acces, 'banque | B | b.fr'); reunir(D); assert.equal(D.vue(acces).tableau.serie.at(-1).v, 1000);
});
test('langage IA : corriger et supprimer une dépense, monnaie de l’argent mis, symbole devant', async () => {
  const { D, acces } = await neuf(); appliquer(D, acces, 'projet | P | 2500\ndepense | P | Vélo | 700 | | prévu\nbien | S\nfrais | S | Notaire | 9'); const r = appliquer(D, acces, 'depense | P | Vélo | 680 | | payé'); assert.match(r.lignes[0].message, /Remplace.*700/); assert.deepEqual(Object.values(D.liste('depenses')).map(x => x.montant), [680]); appliquer(D, acces, 'supprimer | depense | P | vélo\nsupprimer | frais | S | notaire'); assert.deepEqual([D.liste('depenses'), D.liste('frais')], [{}, {}]);
  appliquer(D, acces, 'compte | Bit | BTC | crypto | BTC | | 400'); D.ecrire([{ c: 'reglages', id: 'devise1', v: { valeur: 'AUD' } }]); assert.match(Cmd.etat(D, acces), /BTC \|  \| 400 EUR/); assert.equal(Cmd.analyser(D, acces, Cmd.etat(D, acces)).changements.length, 0); assert.equal(Cmd.analyser(D, acces, 'argent mis | Bit | BTC | $704').lignes[0].ok, false);
  assert.equal(K.lireNombre('$11,240.55'), 11240.55); assert.equal(K.lireNombre('-€5'), -5); assert.ok(K.ambigu('$11,240')); appliquer(D, acces, 'compte | W | L | epargne | AUD\nsolde | W | L | A$13,000.55'); assert.ok(Object.values(D.liste('releves')).some(x => x.montant === 13000.55));
});
test('patrimoine : comptes, bien à crédit, part de SCI, bien sans valeur ou acheté plus tard', async () => {
  const { D, acces } = await neuf(); appliquer(D, acces, `compte | B | Un\nsolde | B | Un | 10000\nbien | Appart | appartement | 280000 | EUR | ${il(30)} | | 300000 | | 250000\nbien | SCI Test | sci | | EUR | | | 500000 | 20 | 100000\nbien | Terrain | terrain | 1000\nbien | Flou | autre\nfrais | Appart | Notaire | 20000`);
  let v = D.vue(acces); assert.equal(v.patrimoine.biens, 50000 + 80000 + 1000); assert.deepEqual([v.patrimoine.compte, v.patrimoine.sansValeur, v.patrimoine.sansCours], [3, 1, 0]); assert.equal(v.tableau.serie.at(-1).v, 10000);
  assert.match(Cmd.etat(D, acces), /# Patrimoine, immobilier compris : 141.000,00/); assert.equal(Cmd.analyser(D, acces, Cmd.etat(D, acces)).changements.length, 0);
  assert.equal(Cmd.analyser(D, acces, 'bien | X | sci | | EUR | | | 5 | 120').lignes[0].ok, false);
  const id = Object.keys(D.liste('biens'))[0]; D.ecrire([{ c: 'biens', id, v: { ...D.lire('biens', id), dateAchat: il(-30) } }], 'x'); assert.equal(D.vue(acces).patrimoine.biens, 81000);
  assert.equal(K.netBien({ valeur: 100, dette: 150, part: 50 }), -25); assert.equal(K.netBien({}), null);
});

test('patrimoine : part sans valeur, SCI sans part, achat futur, incomplet dit à l’IA', async () => {
  assert.equal(K.netBien({ prix: 60000, part: 20 }), null); const { D, acces } = await neuf(); const dit = t => Cmd.analyser(D, acces, t).lignes[0];
  assert.equal(dit('bien | S | sci | | | | | 500000').ok, false); assert.match(dit(`bien | F | maison | 300000 | EUR | ${il(-30)}`).message, /comptera pour .* à partir du/); assert.match(dit('bien | S | sci | 60000 | | | | | 20').message, /valeur à noter/);
  appliquer(D, acces, 'bien | S | sci | 60000 | | | | | 20'); assert.match(Cmd.etat(D, acces), /immobilier compris : .*\(incomplet, biens sans valeur : 1\)\n/); appliquer(D, acces, 'bien | S | | | | | | 500000'); assert.equal(D.vue(acces).patrimoine.biens, 100000); assert.match(Cmd.etat(D, acces), /immobilier compris : [^(\n]*\n/);
});
test('banques connues : noms, couleurs lisibles, couleur d’un logo', () => {
  const B = require('../src/commun/banques'); assert.ok(B.LISTE.length > 250); assert.equal(new Set(B.LISTE.map(b => b.id)).size, B.LISTE.length); for (const b of B.LISTE) { assert.match(b.couleur, /^#[0-9a-f]{6}$/, b.nom); for (const s of b.sites) assert.ok(s.includes('.') && !/[\s/]/.test(s), b.nom); assert.equal(B.trouver(b.nom), b); assert.ok(B.contraste(B.lisible(b.couleur)) >= 3, b.nom); }
  for (const [n, a] of [['Boursorama', 'BoursoBank'], ['WESTPAC saver', 'Westpac'], ['Brix', 'Bricks'], ['Crédit Agricole Normandie', 'Crédit Agricole'], ['Banque BNP', 'BNP Paribas']]) assert.equal(B.trouver(n)?.nom, a); for (const n of ['Banque française', 'Tirelire', 'Upstairs', 'Banque', '']) assert.equal(B.trouver(n), null, n);
  const p = []; for (let i = 0; i < 400; i++) p.push(...(i % 4 ? [255, 255, 255, 255] : [213, 0, 43, 255])); assert.equal(B.dominante(p), '#d5002b'); assert.equal(B.dominante([0, 0, 0, 0]), null); assert.equal(B.accorder('#d5002b', '#d2221e'), '#d5002b'); assert.equal(B.accorder('#1a3dff', '#ed603e'), '#ed603e'); assert.equal(B.accorder('#1a3dff', '#1b1b1b'), '#1a3dff'); assert.equal(B.accorder('#c20000', '#6c472b'), '#c20000');
});
test('taux de change : redemandés à chaque fois, jamais relus dans la copie gardée par le navigateur', async () => {
  const { Cours } = require('../src/principal/cours'), vus = [], C = new Cours({ aller: async (u, o) => { vus.push(o.cache); return { ok: true, json: async () => ({ date: '2026-12-26', eur: { aud: 1.7 } }) }; }, donnees: () => null, change() {} }); await C.jour({ reglage: () => 'AUD', liste: () => ({}) }, 'latest'); assert.deepEqual(vus, ['no-store']);
});

test('crypto notée aujourd’hui : le total et le gain suivent le prix tout de suite', async () => {
  const { Cours } = require('../src/principal/cours'), { D, acces } = await Donnees.creer(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-btc-')), 'x.aurum'), { nom: 'T', motdepasse: '1234', reglages: { devise1: 'EUR', devise2: 'AUD' } }, {}), j = K.jourLocal(), C = new Cours({ aller: null, donnees: () => D, change() {} }); let prix = 80000; C.crypto = async () => prix;
  D.ecrire([{ c: 'banques', id: 'b', v: { nom: 'B' } }, { c: 'comptes', id: 'k', v: { banque: 'b', nom: 'BTC', devise: 'BTC', type: 'crypto' } }, { c: 'releves', id: 'k_' + j, v: { compte: 'k', date: j, montant: .1 } }], 'x', 'T');
  const voir = async p => { prix = p; await C.direct(D); const z = D.vue(acces).tableau.serie.at(-1); return [Math.round(z.v), Math.round(z.c)]; };
  assert.deepEqual(await voir(80000), [8000, 0]); assert.deepEqual(await voir(90000), [9000, 1000]); assert.deepEqual(await voir(70000), [7000, -1000]);
  const demain = K.plus(j, 1), T = K.total(D.liste('comptes'), D.liste('releves'), { ...D.liste('cours'), [demain]: { BTC: 1 / 100000 } }, 'EUR', demain).serie.at(-1); assert.deepEqual([Math.round(T.v), Math.round(T.c)], [10000, 2000]); // le prix de départ reste le même le lendemain
});
