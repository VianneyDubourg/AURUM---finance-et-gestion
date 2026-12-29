const { reperer } = require('./demarrer');
module.exports = async ({ p, aller, photo, ids, ia, taille, auj }) => {
  const R = l => reperer(p, l);
  await ia(`banque | Westpac\ncompte | Westpac | Compte Australie | courant | AUD\nsolde | Westpac | Compte Australie | 1500 | ${auj}`);
  await taille(1100, 600); await aller('comptes'); await photo('comptes-page', { cadre: 'main', marge: 0, points: await R(['#cherche', '[data-releve]', 'main [data-neuf]', '>[data-banque]', '<main a.rang .n']) });
  await taille(1100, 900); await p.click('main [data-neuf]'); await p.fill('#c-banque', 'bours'); await p.waitForSelector('#l-banque li'); await p.evaluate(() => { $('#c-banque').onblur = null; /* la liste reste ouverte pour la photo */ }); await photo('comptes-banque', { cadre: '[data-champ=banque]', marge: 130 }); await p.locator('#l-banque li').first().click();
  await p.fill('#c-nom', 'Livret d’épargne'); await p.selectOption('#c-type', 'epargne'); await p.fill('#c-solde', '1 250,40'); await p.fill('#c-taux', '2'); await photo('comptes-ajouter', { cadre: '#boite', points: await R(['#c-banque', '#c-nom', '#c-type', '#c-devise', '#c-solde', '#c-date', '#c-taux', '#c-investi', '<#c-vire']) });
  await p.click('#boite [data-fermer]'); await taille(1100, 700); await aller(`compte/${ids.livret}`); await p.waitForSelector('#courbe svg .trait'); await photo('comptes-fiche', { cadre: 'main', marge: 0, points: await R(['<.solde', '[data-editer]', '<#gt', '<.mvts [data-releve]', '<[data-r]']) });
  await p.locator('[data-r]').first().click(); await photo('comptes-corriger', { cadre: '#boite' });
};
