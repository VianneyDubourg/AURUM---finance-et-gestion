const { reperer } = require('./demarrer');
// La caution après la sortie. La peinture a juste 4 ans sur 7 : 700 € de devis font 300 €, comme dans le chapitre.
module.exports = async ({ p, aller, photo, ia, ids, m, mois, K, auj }) => {
  await ia(`element | Appartement du Port | entree ${m(-26)} | Salon | Murs | bon\nrecette | Appartement du Port | Loyer | 660 | ${m(-1, '05')} | ${mois(-1)}${K.plus(auj, -2).startsWith(mois(0)) ? `\nrecette | Appartement du Port | Loyer | 780 | ${K.plus(auj, -2)} | ${mois(0)}` : ''}`);
  await aller('caution/' + ids.sortiePort); const ligne = t => p.locator('[data-section=retenues] li', { hasText: t }).first().locator('button');
  await ligne('Porte d’entrée').click(); await p.fill('#c-cout', '25'); await p.click('#boite .principal'); await p.waitForTimeout(400);
  const quatre = await p.evaluate(i => { const [a, ...r] = S.etats[i].date.split('-'); return [a - 4, ...r].join('-'); }, ids.sortiePort);
  await ligne('Salon').click(); await p.fill('#c-cout', '700'); await p.fill('#c-refait', quatre); await p.fill('#c-note', 'Devis du peintre'); await photo('caution-retenue', { cadre: '#boite', points: ['#c-cout', '#c-refait', '#c-duree', '#c-plein', '#c-note'] }); await p.click('#boite .principal'); await p.waitForTimeout(400);
  await photo('caution-page', { cadre: 'main', marge: 0, points: await reperer(p, ['<.faits', '[data-copie]', '[data-r]', '[data-section=retenues] [data-plus]', '<[data-retard]']) });
};
