const { reperer } = require('./demarrer');
module.exports = async ({ p, aller, photo, taille }) => {
  const R = l => reperer(p, l); await taille(1100, 640);
  await aller('comptes'); await photo('tour-fenetre', { points: await R(['#menu a[href="#comptes"]', '<#vue h1', '>#aide']) });
  await photo('tour-menu', { cadre: '#menu', marge: 0, points: await R(['tableau', 'comptes', 'projets', 'immobilier', 'rappels', 'contacts', 'coffre', 'aide', 'reglages', 'ia'].map(x => `#menu a[href="#${x}"]`).concat('[data-verrou]', '.nuage')) });
  await aller('tableau'); await p.click('[data-maj]'); await p.fill('#c-montant', '2 120,00'); await p.press('#c-montant', 'Enter'); await p.waitForSelector('#messages button'); await photo('tour-annuler', { cadre: '#messages .message', marge: 40, messages: true }); await p.click('#messages button'); await p.waitForTimeout(300);
  await taille(1100, 760); await aller('reglages'); await p.waitForSelector('[data-mdp]'); await photo('tour-general', { cadre: 'main', marge: 0, points: await R(['#devise1', '#devise2', '[data-delai-de=alerte]', '[data-delai-de=rappel]', '[data-delai-de=ferme]', '[data-mdp]', '>[data-nouveau]']) });
  await taille(1100, 820); await p.click('[data-o=fichier]'); await p.waitForSelector('[data-cle]'); await p.evaluate(() => { $('#reglage .chemin').textContent = 'C:\\Users\\Alex\\Nextcloud\\Aurum\\Aurum.aurum'; });
  await photo('tour-fichier', { cadre: 'main', marge: 0, points: await R(['[data-montrer]', '[data-deplacer]', '#sauv', '[data-restaurer]', '[data-cle]', '<[data-annuler]']) });
};
