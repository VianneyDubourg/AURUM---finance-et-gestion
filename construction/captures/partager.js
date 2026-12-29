module.exports = async ({ p, photo, ids }) => {
  await p.evaluate(() => { onglet = 'acces'; aller('reglages'); }); await p.waitForSelector('#reglage [data-neuf]');
  await p.click('#reglage [data-neuf]'); await p.fill('#c-nom', 'Inès'); await p.fill('#c-mdp', 'exemple-ines');
  await photo('partager-nouveau', { cadre: '#boite', points: ['#c-nom', '#c-role', '#c-mdp', '#grille'] }); await p.click('#boite .principal'); await p.waitForFunction(() => !$('#boite').open);
  await p.click('#reglage [data-neuf]'); await p.fill('#c-nom', 'Sami'); await p.fill('#c-mdp', 'exemple-sami'); await p.selectOption('#c-role', 'proprio'); await p.check(`[data-bien="${ids.port}"]`);
  await photo('partager-biens', { cadre: '#boite', points: ['#c-role', '[data-champ=biens] .cases', '#c-peut'] }); await p.click('#boite .principal'); await p.waitForFunction(() => !$('#boite').open);
  await photo('partager-liste', { cadre: '#reglage', points: ['#reglage [data-neuf]', '#reglage .lignes li', '#reglage [data-a]'] });
  await p.evaluate(() => { appel('verrouiller'); }); await p.waitForSelector('#v-qui'); await p.selectOption('#v-qui', { label: 'Sami' }); await photo('partager-porte', { cadre: '.carte', points: ['#v-qui', '#v-mdp'] });
  await p.fill('#v-mdp', 'exemple-sami'); await p.press('#v-mdp', 'Enter'); await p.waitForSelector('.fiches a'); await p.click('#boite.bilans .principal'); /* son bilan de l'an dernier s'annonce à l'ouverture */ await p.waitForTimeout(500); await photo('partager-vue', { points: ['#menu [href="#immobilier"]', '.fiches a'] });
};
