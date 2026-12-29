const { reperer } = require('./demarrer');
module.exports = async ({ p, aller, photo, taille }) => {
  await taille(1100, 960); await aller('tableau'); await p.waitForSelector('#courbe .trait'); await p.waitForTimeout(400);
  await photo('tableau-page', { cadre: 'main', marge: 0, points: await reperer(p, ['<.total', '>.autre', '[data-maj]', '<.patrimoine', '.retards li', '.echeances li', '<#varie', '<#courbe', '<.prevision']) });
  await p.click('[data-z=plus]'); await p.waitForTimeout(900); await photo('tableau-courbe', { cadre: '#courbe', marge: 14, points: await reperer(p, ['<[data-z=tout]', '_[data-z=moins]', '_[data-z=plus]']) }); await p.click('[data-z=tout]');
  await p.click('[data-maj]'); await photo('tableau-solde', { cadre: '#boite', points: await reperer(p, ['#c-compte', '#c-montant', '#c-date']) });
};
