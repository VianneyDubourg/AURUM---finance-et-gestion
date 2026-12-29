const { reperer } = require('./demarrer');
module.exports = async ({ p, aller, photo, taille }) => {
  await aller('coffre'); await p.waitForSelector('#rayons li'); await photo('coffre-fort-page', { points: await reperer(p, ['#cherche', '.filtres .duree', '[data-ou]', '[data-tri]', '<#rayons .nomdoc', '<#rayons .chez']) });
  await taille(1100, 500); await p.fill('#cherche', 'peinture'); await photo('coffre-fort-recherche', { cadre: 'main', marge: 0 }); await taille(1100, 760);
  await p.fill('#cherche', ''); await p.click('[data-ajout]'); await photo('coffre-fort-ajouter', { cadre: '#boite' });
  await p.click('#boite [data-fermer]'); await p.click('[aria-label^="Modifier Diagnostic"]'); await photo('coffre-fort-modifier', { cadre: '#boite', points: ['#c-nom', '#c-date', '#boite [data-suppr]'] });
};
