const { reperes } = require('./bien');
module.exports = async ({ p, aller, photo, ids, taille, choisir, fichiers, auj, K }) => {
  await taille(1100, 1180); const D = '[data-section=dossiers]', A = '.avance', L = '[data-section=locataire]', G = '[data-section=logement]', de = s => `[data-pion$="_${s}"]`;
  await aller('bien/' + ids.port); await p.click('[data-dossier]'); await p.waitForSelector('#boite[open]');
  for (const [n, v] of [['nom', 'Lou Petit'], ['tel', '00 00 00 00 02'], ['mail', 'lou@exemple.fr'], ['note', 'Visite faite samedi.']]) await p.fill(`#boite [name=${n}]`, v);
  await photo('dossier-nouveau', { cadre: '#boite' });
  await p.click('#boite .principal'); await p.waitForSelector('[data-garantie]'); await photo('dossier-garantie', { cadre: '[data-section=garantie]' });
  await p.click('[data-garantie=visale]'); await p.waitForSelector('[data-section=visale]');
  await p.click(de('identite')); await p.waitForSelector(de('identite') + '[aria-pressed=true]'); await p.click(de('situation')); await p.waitForSelector(de('situation') + '[aria-pressed=true]');
  await choisir(fichiers['Attestation assurance'].replace(/[^/]+$/, 'Bulletins de salaire.pdf')); require('node:fs').writeFileSync(fichiers['Attestation assurance'].replace(/[^/]+$/, 'Bulletins de salaire.pdf'), '%PDF-1.4\n% document d’exemple\n%%EOF');
  await p.click('[data-trombone$="_revenus"]'); await p.waitForSelector(de('revenus') + '[aria-pressed=true]');
  await photo('dossier-avance', { cadre: A, points: await reperes(p, A, [`${A} p b`]).then(l => [...l, `${A} [data-louer]`, `${A} [data-demander]`]) });
  await photo('dossier-papiers', { cadre: L, points: [`${L} ${de('identite')}`, `${L} [data-trombone$="_domicile"]`, `${L} [data-papier$="_situation"]`, `${L} .jointe`] });
  // les diagnostics : un valable, un périmé, un pas concerné
  await p.evaluate(async ([k, a, b]) => { const v = (sorte, x) => ({ c: 'papiers', id: `${k}_${sorte}`, v: { bien: k, sorte, ...x } }); await noter([v('dpe', { recu: a }), v('elec', { recu: b }), v('plomb', { sans: true }), v('bruit', { sans: true })], 'exemple'); }, [ids.port, K.plusMois(auj, -26), K.plusMois(auj, -75)]);
  await photo('dossier-diagnostics', { cadre: G });
  await p.click(`${G} [data-papier$="_gaz"]`); await p.waitForSelector('#boite[open]'); await p.fill('#c-recu', K.plusMois(auj, -1)); await photo('dossier-date', { cadre: '#boite' }); await p.click('#boite [data-fermer]');
  await aller('bien/' + ids.port); await photo('dossier-fiche', { cadre: D, points: [`${D} [data-dossier]`, `${D} .carte-dossier`, `${D} [data-garde]`] });
};
