const { reperer } = require('./demarrer');
module.exports = async ({ p, aller, photo, taille }) => {
  await taille(1100, 800); await aller('tableau'); await photo('premiere-heure-arrivee', { cadre: 'main', marge: 0, points: await reperer(p, ['<.total', '<.patrimoine', '.retards li', '.echeances li', '<#varie']) });
  await aller('comptes'); await photo('premiere-heure-comptes', { cadre: '.tete', marge: 14, points: await reperer(p, ['[data-releve]', 'main [data-neuf]']) });
};
