const { reperer } = require('./demarrer');
// Préparer un état des lieux la veille : un bien neuf, jamais visité, avec son bail qui commence.
module.exports = async ({ p, aller, photo, ia, auj, K }) => {
  await ia(`bien | Maison des Tilleuls | maison | 135000 | EUR | ${K.plus(auj, -200)} | 8 rue des Tilleuls, 00000 Exempleville\nbailleur | Maison des Tilleuls | Alex Exemple | 3 avenue du Test, 00000 Exempleville\nbail | Maison des Tilleuls | ${K.plus(auj, 1)} | Lou Bernard | 690 | 50 | | | 5 | 640`);
  const k = await p.evaluate(() => Object.keys(S.biens).find(i => S.biens[i].nom.startsWith('Maison')));
  await aller('bien/' + k); await p.locator('[data-section=lieux]').scrollIntoViewIfNeeded(); await photo('preparer-section', { cadre: '[data-section=lieux]', points: ['[data-lieux]'] });
  await p.click('[data-lieux]'); await p.fill('#c-date', K.plus(auj, 1)); await p.waitForTimeout(400); await photo('preparer-nouveau', { cadre: '#boite', points: await reperer(p, ['#c-sorte', '#c-date', '#c-bail', '<[data-champ=x] label', '<#c-meuble', '#boite .principal']) });
  await p.click('#boite .principal'); await p.waitForSelector('.guide'); await p.click('[data-quitter]'); await p.waitForSelector('[data-finir]');
  await photo('preparer-page', { cadre: 'main', marge: 0, points: ['[data-regler]', '[data-valeurs=compteurs]', '[data-valeurs=cles]', '[data-remplir]', '.fiche .lienb'] });
  await p.click('[data-plus]'); await photo('preparer-piece', { cadre: '#boite', points: ['#c-modele', '#c-nom'] });
};
