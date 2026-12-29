const { reperer } = require('./demarrer');
// La sortie : l'état d'avant montré à chaque étape, puis l'évolution du logement.
module.exports = async ({ p, aller, photo, ids, taille }) => {
  await taille(1280, 860); await aller('guide/' + ids.sortiePort); await p.evaluate(() => partirGuide(etapesGuide(G.id).find(e => e.ou === 'Salon' && e.nom === 'Murs').k)); await p.waitForSelector('.cam video'); await p.waitForTimeout(500);
  await photo('sortie-comparer', { points: ['.avant', '.avant .galerie', '[data-etat]', '[data-texte]'] });
  await taille(1280, 860); await aller('lieux/' + ids.sortiePort); await photo('sortie-page', { cadre: 'main', marge: 0, points: await reperer(p, ['<.fiche + .note', '[href^="#caution"]', '<[data-section=cles]', '>.etats .p-mauvais']) });
  await aller('evolution/' + ids.port); await photo('sortie-evolution', { cadre: 'main', marge: 0, points: ['[data-section=abime]', '.evo th:nth-child(2)', '.evo tr:nth-child(2) td:nth-child(3)'] });
};
