const { reperer } = require('./demarrer');
module.exports = async ({ p, aller, photo, ids, taille }) => {
  const R = (l, haut) => reperer(p, l, haut);
  await taille(1100, 560); await aller('projets'); await photo('projets-liste', { cadre: 'main', marge: 0, points: await R(['[data-neuf]', '<.fiches h2', '<.jauge']) });
  await taille(1100, 1000); await p.click('[data-neuf]'); await p.fill('#c-nom', 'Vélo électrique'); await p.selectOption('#c-categorie', 'achat'); await p.fill('#c-budget', '1 800'); await p.fill('#c-voulu', '2027-06-01'); await p.selectOption('#c-cote', 'comptes'); await photo('projets-nouveau', { cadre: '#boite', points: await R(['#c-nom', '#c-categorie', '#c-budget', '#c-voulu', '#c-cote', '<[data-champ=choisis] input']) });
  await p.click('#boite [data-fermer]'); await aller(`projet/${ids.projet}`); await photo('projets-objectif', { cadre: '.but', points: await R(['<.but-tete > b', '[data-epargne]', '<.jauge', '<.estime', '<.but summary']) });
  await photo('projets-sections', { cadre: '.deux', marge: 34, points: await R(['<[data-section=frise] h2', '<[data-section=budget] h2', '<[data-section=documents] h2', '<[data-section=photos] h2', '<[data-section=taches] h2'], '.deux') });
  await p.click('[data-organiser]'); await photo('projets-organiser', { cadre: '#boite', points: await R(['<.ordre input', '<.ordre [data-d="-1"]', '<[data-libre]']) });
};
