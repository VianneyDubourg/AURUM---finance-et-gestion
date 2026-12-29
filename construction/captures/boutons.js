const { reperer } = require('./demarrer');
module.exports = async ({ p, aller, photo, ids, taille }) => {
  await aller('tableau'); await photo('boutons-menu', { cadre: '#menu', marge: 0, points: [...['tableau', 'comptes', 'projets', 'immobilier', 'rappels', 'contacts', 'coffre', 'aide', 'reglages', 'ia'].map(r => `#menu [href="#${r}"]`), '[data-verrou]', '.nuage'] });
  await p.click('[data-z=plus]'); await p.waitForTimeout(600); await photo('boutons-courbe', { cadre: '#courbe', marge: 90 });
  await taille(1100, 900); await aller('bien/' + ids.studio); await p.waitForTimeout(600); await photo('boutons-fiche', { cadre: '.banniere', marge: 100, points: ['.retour', '[data-banniere]', '[data-editer]'] });
  await p.locator('[data-section=loyers]').scrollIntoViewIfNeeded(); await photo('boutons-loyers', { cadre: '[data-section=loyers]', marge: 40, points: await reperer(p, ['[data-recette]', '<.nommois', '>[data-payer]', '>[data-quittance]']) });
};
