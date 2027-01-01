const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), E = require('../src/commun/estimation'), { Donnees } = require('../src/principal/donnees'), Cmd = require('../src/principal/commandes');
const feuille = { nom: 'Studio', type: 'appartement', prix: 55000, surface: 22.3, loyer: 400, copro: 1200, reste: 300, taxe: 440, travaux: 4000, meubles: 3000 };
test('le calcul fait sur papier', () => {
  const r = E.calculer(feuille); assert.equal(r.cout, 66400); assert.equal(r.loyers, 4400); assert.equal(r.charges, 1140); assert.equal(r.net.toFixed(2), '4.91'); assert.equal(r.couleur, 'rouge'); assert.deepEqual(r.supposes, ['notaire', 'vides', 'assurance', 'entretien']);
  const cc = E.calculer({ ...feuille, cc: true }); assert.equal(cc.charges, 2040); assert.equal(cc.net.toFixed(1), '3.6'); // charges comprises : le locataire ne rembourse rien en plus
  assert.deepEqual([4.94, 4.96, 5.44, 5.46].map(x => E.couleur(x)), ['rouge', 'orange', 'orange', 'vert']);
  for (const x of [feuille, { ...feuille, taxe: undefined, notaire: 5000 }]) { const v = E.viser(x, 5.5); assert.ok(Math.abs(E.calculer({ ...x, loyer: v.loyer }).net - 5.5) < .03); assert.ok(Math.abs(E.calculer({ ...x, prix: v.prix, notaire: x.notaire && x.notaire * v.prix / x.prix }).net - 5.5) < .03); }
});
test('ce qui manque est estimé et signalé, ou demandé', () => {
  const r = E.calculer({ prix: 100000, surface: 40, loyer: 600 }); assert.deepEqual(r.supposes, E.SUPPOSES.filter(k => k !== 'autres')); assert.deepEqual([r.v.notaire, r.v.copro, r.v.reste, r.v.taxe], [8000, 1000, 250, 600]);
  assert.deepEqual(E.calculer({ surface: 40 }).manque, ['prix', 'loyer']); assert.equal(E.calculer({ prix: 1000 }).net, undefined); assert.equal(E.calculer({ prix: 9e4, loyer: 500, type: 'maison' }).v.reste, 0); assert.equal(E.calculer({ ...feuille, vides: 0, taxe: 0 }).loyers, 4800);
});
test('le prêt', () => {
  assert.equal(Math.round(E.mensualite(44000, 4.25, 20)), 272); assert.equal(Math.round(E.mensualite(1200, 0, 1)), 100); const p = E.prets(feuille); assert.deepEqual(p.map(x => Math.round(x.mois)), [1239, 689, 511, 428, 382]); assert.equal(Math.round(p[3].reste), -156);
  assert.equal(E.prets({ ...feuille, apport: 66400 })[0].mois, 0); assert.equal(E.prets({ ...feuille, apport: 1e6 })[0].reste.toFixed(2), (3260 / 12).toFixed(2)); assert.equal(E.prets({ ...feuille, taux: 3 })[4].taux, 3);
});
const CAPTURE = `Acheter Louer Neuf Bureaux & Commerces
Appartement à vendre
55000 €
Email / SMS
2472 €/m°
À partir de 300 €/mois ©
1pièce » 22,3m? » Étage 3/3
(I Poitiers (@6000) >
STUDIO- PROCHE LYCEE EXEMPLE POITIERS
Appartement au 3ème et dernier étage avec un balcon vue dégagée.
Pas d'ascenseur
Parking
@ Pas de cave
Diagnostic de performance énergétique (DPE)
Prix du bien EE,
55 000 €
Estimation
300 €
par mois*
Apport
(20% recommandé)
11000 €
@ Montant emprunté 44 000€
@ Frais de notaire (8 %) 4400€
@ Coût des intérêts (4,25 %) 21391€
Charges de copropriété © 1200 €/an
Prix du bi
mr PP 20e Estimation de la facture entre 490 et 710
© Frais de notaire estimés (8%) 400€ © can
Montant estimé du projet 59400€
1516 €/m? 3345 €/m?
C2 Poitiers (86000)
&@ Charges de copropriété
1200 €/an
60 000 €
Appartement à vendre
1 pièce · 21 m² · RDC/2
59 500 €`;
test('mes critères changent tout', () => {
  const C = { ...E.DEPART, rouge: 4, vert: 4.9, entretien: 500, autres: 100, notaire: 7, vides: 0, taux20: 3, apport: 10000, assurancePret: 0 }, r = E.calculer(feuille, C); assert.deepEqual([r.v.notaire, r.v.entretien, r.v.autres, r.loyers], [3850, 500, 100, 4800]); assert.ok(r.supposes.includes('autres')); assert.equal(r.couleur, 'vert'); assert.equal(E.calculer(feuille, { ...C, vert: 8 }).couleur, 'orange');
  assert.equal(E.calculer({ ...feuille, entretien: 0, autres: 0 }, C).charges, 300 + 440 + 150); const p = E.prets(feuille, C)[3]; assert.equal(p.emprunt, 55850); assert.equal(p.taux, 3); const v = E.viser({ ...feuille, taxe: undefined }, 6, { ...C, taxe: 2 }); assert.ok(Math.abs(E.calculer({ ...feuille, taxe: undefined, loyer: v.loyer }, { ...C, taxe: 2 }).net - 6) < .03);
});
test('une capture, avec les erreurs de la lecture', () => {
  assert.deepEqual(E.lire({ texte: CAPTURE }), { prix: 55000, surface: 22.3, pieces: 1, etage: '3/3', ville: 'Poitiers 86000', copro: 1200, notaire: 4400, plus: 'Parking, Balcon', type: 'appartement', nom: 'Studio- proche lycee exemple poitiers' });
});
test('une page avec ses données', () => {
  const r = E.lire({ titre: 'Appartement 2 pièces 41 m² - leboncoin', texte: 'Appartement 2 pièces 41 m²\n89 000 €\n2 171 €/m²\nExempleville 99000\nDescription\nVendu loué 520 € par mois charges comprises. Taxe foncière : 710 €. Charges mensuelles 85 €. Garage non.\nClasse énergie\nA B C D E F G\nSurface habitable 41 m²\nTerrasse 12 m²', donnees: '{"price":[89000],"attributes":[{"key":"square","value":"41"},{"key":"rooms","value":"2"},{"key":"energy_rate","value":"d","values":["d"]}]}' });
  assert.deepEqual(r, { prix: 89000, surface: 41, pieces: 2, ville: 'Exempleville 99000', dpe: 'D', copro: 1020, taxe: 710, loyer: 520, cc: true, plus: 'Terrasse', type: 'appartement', nom: 'Appartement 2 pièces 41 m²' });
  const m = E.lire({ texte: 'Maison à vendre\n245.000 €\n5 pièces 110 m² terrain 600 m²\nSaint-Exemple-sur-Mer (99123)\nDPE : C\nPiscine' }); assert.deepEqual([m.type, m.prix, m.surface, m.ville, m.dpe, m.copro, m.loyer, m.plus], ['maison', 245000, 110, 'Saint-Exemple-sur-Mer 99123', 'C', undefined, undefined, 'Piscine']);
  assert.deepEqual(E.lire({ texte: 'Vérifions que vous êtes humain' }).prix, undefined); assert.doesNotThrow(() => E.lire({ texte: '€'.repeat(1e5) + ' 1'.repeat(5e4) })); assert.doesNotThrow(() => E.lire());
});
test('le lien partagé', () => {
  assert.equal(E.lien('Regarde cette annonce : https://www.exemple.fr/annonces/12.htm?x=1.'), 'https://www.exemple.fr/annonces/12.htm?x=1'); assert.equal(E.lien('www.exemple.fr/a/1'), 'https://www.exemple.fr/a/1'); assert.equal(E.lien('http://exemple.fr/a'), 'https://exemple.fr/a');
  for (const x of ['bonjour', '', null, 'https://localhost/a', 'https://192.168.1.1/', 'https://nas.local/x', 'https://a:b@exemple.fr/', 'https://exemple.fr:8080/', 'file:///etc/passwd', 'javascript:alert(1)']) assert.equal(E.lien(x), null, String(x));
});
test('le fichier, l’IA et les droits', async () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-e-')), 'A.aurum'), { D, acces } = await Donnees.creer(f, { nom: 'Alex', motdepasse: '1234', reglages: { devise1: 'EUR', devise2: 'AUD' } }, {}), cmd = t => { const r = Cmd.analyser(D, acces, t); D.ecrire(r.changements, 'essai', 'Alex'); return r; }, v = () => JSON.parse(fs.readFileSync(f, 'utf8')).version;
  cmd('bien | Maison | maison | 100000'); assert.ok(v() < 11); cmd('estimation | Studio test | 55000 | 400 | Exempleville | 22,3 | 1200 | 440 | 4000 | 3000 | https://www.exemple.fr/1'); assert.equal(v(), 11); const [i, x] = Object.entries(D.liste('estimations'))[0]; assert.equal(E.calculer(x).net.toFixed(2), '4.91'); assert.match(Cmd.etat(D, acces), /estimation \| Studio test \| 55000 \| 400 \| Exempleville \| 22,3 \| 1200 \| 440 \| 4000 \| 3000 \| https/);
  cmd('estimation | Studio test | | 450'); assert.equal(D.liste('estimations')[i].loyer, 450); assert.equal(D.liste('estimations')[i].prix, 55000); assert.match(cmd('estimation | Studio test | | 450').lignes[0].message, /Déjà/); assert.equal(cmd('estimation | Autre | 10000 | | | | | | | | http://192.168.0.1/').lignes[0].ok, false);
  D.d.acces.lea = { m: 1, v: { nom: 'Lea', role: 'proprio', droits: { immobilier: 2 }, biens: Object.keys(D.liste('biens')) } }; assert.deepEqual(D.vue('lea').estimations, {}); assert.throws(() => D.permettre('lea', [{ c: 'estimations', id: i, v: null }])); assert.throws(() => D.permettre('lea', [{ c: 'estimations', id: 'n', v: x }])); delete D.d.acces.lea;
  assert.equal(D.vue(acces).criteres.rouge, 5); D.ecrire([{ c: 'reglages', id: 'estim_rouge', v: { valeur: 4 } }], 'critère', 'Alex'); assert.equal(D.vue(acces).criteres.rouge, 4);
  cmd('supprimer | estimation | Studio test'); assert.deepEqual(D.liste('estimations'), {});
});

test('lire : centimes, prix au m², ancien prix, honoraires, annonces du bas', () => {
  const L = (texte, plus) => E.lire({ texte, ...plus });
  assert.equal(L('Charges de copropriété : 1 234,56 €/an').copro, 1234.56); assert.equal(L('Taxe foncière : 1 234,56 €').taxe, 1234.56); assert.equal(L('150 000,00 €\n40 m²').prix, 150000);
  assert.equal(L('Prix au m² : 5 000 €\nPrix : 200 000 €\n40 m²').prix, 200000); assert.equal(L('200 000 €\n5 000 €/m²\n40 m²\nPrix au m²\n6 250 €').prix, 200000); assert.equal(L('Ancien prix : 220 000 €\nPrix : 200 000 €').prix, 200000);
  assert.equal(L('Prix de vente honoraires inclus : 212 000 €\nPrix hors honoraires : 200 000 €\n40 m²').prix, 212000);
  const long = 'Bel appartement\n250 000 €\n40 m²\n' + 'Lumineux et calme. '.repeat(30) + '\nAnnonces similaires\n199 000 €\n30 m²\n199 000 €'; assert.equal(L(long).prix, 250000); assert.equal(L(long, { donnees: '{"similar":[{"price":199000}],"offer":{"price":250000}}' }).prix, 250000);
});
test('lire : charges au mois ou au trimestre, loyer hors charges, surfaces', () => {
  const c = t => E.lire({ texte: t }).copro; assert.equal(c('Charges de copropriété : 300 € par trimestre'), 1200); assert.equal(c('Charges de copropriété : 300 €/trimestre'), 1200); assert.equal(c('Montant mensuel des charges de copropriété : 120 €'), 1440); assert.equal(c('Charges de copropriété\n100 €\npar mois'), 1200); assert.equal(c('Loyer mensuel 400 €, charges de copropriété 1 200 €'), 1200);
  const r = E.lire({ texte: 'Loyer hors charges 550 €, charges comprises 600 €' }); assert.equal(r.loyer, 550); assert.equal(r.cc, undefined); assert.equal(E.lire({ texte: 'Loué 480 € charges comprises' }).cc, true); assert.equal(E.lire({ texte: 'Loyer : 480 €/mois CC' }).cc, true);
  const s = t => E.lire({ texte: t }).surface; assert.equal(s('Surface habitable 1 200 m²'), 1200); assert.equal(s('Maison 6 pièces, 800 m² de terrain, surface de 120 m²'), 120); assert.equal(s('Terrain de 800 m²\n120 m² habitables'), 120); assert.equal(s('Terrain\n800 m²\nSurface\n120 m²'), 120); assert.equal(s('1 pièce 22,3 m²'), 22.3);
});
test('garder : la description, le texte et les photos, sans les annonces du bas', () => {
  const d = 'Studio lumineux au troisième étage, proche du lycée, avec un grand balcon plein sud et une place de parking.', texte = `Studio\n55 000 €\n22 m²\n\nDescription\n${d}\nVoir plus\nCharges : 100 €\n${'Encore un peu de texte. '.repeat(20)}\nCes biens pourraient vous plaire\nAutre studio`;
  const a = E.garder({ texte }); assert.equal(a.description, d); assert.match(a.page, /55 000 €/); assert.doesNotMatch(a.page, /Autre studio/);
  const b = E.garder({ texte, donnees: JSON.stringify({ description: 'Le site numéro un des annonces, pour acheter, vendre ou louer partout en France, tous les jours.' }) + '\n\u0001\n' + JSON.stringify({ ad: { body: d.replace('étage, ', 'étage,<br>') + ' <b>À voir vite.</b>' } }) }); assert.match(b.description, /étage,\nproche[\s\S]*À voir vite\.$/);
  const u = n => `https://img.exemple.fr/${n}.jpg`, donnees = JSON.stringify({ logos: [u('l1'), u('l2')], ad: { images: { urls_thumb: [u('t1'), u('t2')], urls: [u('a'), u('b')], urls_large: [u('A'), u('B')] } }, similar: [{ images: [u('x'), u('y'), u('z')] }] });
  assert.deepEqual(E.photos({ donnees, image: u('og') }), [u('A'), u('B')]); assert.deepEqual(E.photos({ image: u('og'), images: [u('1'), u('1'), 'https://192.168.1.1/a.jpg', 'http://img.exemple.fr/c.jpg', u('2')] }), [u('og'), u('1'), u('2')]);
  assert.deepEqual(E.photos({ donnees: '{cassé', images: [] }), []); for (const h of ['127.0.0.1', 'localhost', 'nas.local', '[::1]', 'box.lan']) assert.equal(E.dehors(h), false); assert.equal(E.dehors('www.exemple.fr'), true);
});
