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
test('un solde ajouté sur un ordinateur à un compte supprimé sur l’autre ne bloque pas le fichier', async () => {
  const { D, acces, chemin } = await neuf(); appliquer(D, acces, 'compte | B | Un | courant'); const E = await Donnees.ouvrir(chemin, acces, '1234');
  appliquer(D, acces, 'supprimer | compte | B | Un'); const id = Object.keys(E.liste('comptes'))[0]; E.ecrire([{ c: 'releves', id: `${id}_${auj}`, v: { compte: id, date: auj, montant: 5 } }], 'x'); appliquer(E, acces, 'projet | P'); assert.equal(Object.keys(E.liste('releves')).length, 0);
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
  appliquer(D, acces, `banque | Westpac | westpac.com.au\ncompte | Westpac | Life | epargne | AUD | 5,5\nsolde | westpac | LIFE | 11 240,55 | ${il(2)}\ncompte | Bitstack | Bitcoin | crypto | BTC\nachat | Bitstack | Bitcoin | 0,005 | 400 | ${il(9)}\nachat | Bitstack | Bitcoin | 0,0001 | 8,5\nprojet | Australie | 9000 | AUD | Le grand départ\ndepense | Australie | Billet d’avion | 890 | ${il(90)} | payé\nbien | Studio | appartement | 120000 | EUR | 24/12/2025 | 1 rue X\nfrais | Studio | Notaire | 9000`);
  const btc = Object.values(D.liste('comptes')).find(c => c.devise === 'BTC'); assert.equal(btc.investi, 408.5);
  const r = Cmd.analyser(D, acces, Cmd.etat(D, acces)); assert.ok(r.lignes.length > 8); assert.deepEqual(r.lignes.filter(l => !l.ok || !/^Déjà/.test(l.message)), []); assert.equal(r.changements.length, 0);
});
test('langage IA : erreurs claires', async () => {
  const { D, acces } = await neuf(); appliquer(D, acces, 'compte | B | Un | courant'); const l = Cmd.analyser(D, acces, 'solde | B | Deux | 5\nsolde | B | Un | dix\nsolde | B | Un | 5 | 2199-01-01\nvirement | x\nsolde | B | Un | 5\nconstructor | a').lignes;
  assert.deepEqual(l.map(x => x.ok), [false, false, false, false, true, false]); assert.match(l[0].message, /Existe : Un/);
});
