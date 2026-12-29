const { reperes } = require('./bien');
module.exports = async ({ p, aller, photo, ids, taille }) => {
  await taille(1100, 1180); await aller('bien/' + ids.studio); const L = '[data-section=locataire]'; await p.waitForSelector(L + ' .bail');
  await photo('mots-carte', { cadre: L, points: await reperes(p, L, [1, 2, 3, 4, 5, 6].map(n => `${L} .compte li:nth-child(${n}) > span`)) });
};
