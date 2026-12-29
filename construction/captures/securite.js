const { reperer } = require('./demarrer');
module.exports = async ({ p, photo }) => {
  await p.evaluate(() => { onglet = 'fichier'; aller('reglages'); }); await p.waitForSelector('#sauv'); await p.evaluate(() => { $('.chemin').textContent = 'C:\\Users\\Alex\\Nextcloud\\Aurum.aurum'; $('#reglage .plein').hidden = true; });
  await photo('securite-fichier', { cadre: '#reglage', points: ['[data-montrer]', '[data-deplacer]', '[data-restaurer]', '[data-cle]'] });
  await p.click('[data-cle]'); await p.waitForSelector('.cle'); await photo('securite-cle', { cadre: '#boite', points: ['.cle', '[data-copie]', '#boite .principal'] }); await p.click('#boite .principal');
  // l'état de Nextcloud et une mise à jour prête n'existent pas dans un essai : on les donne à l'écran
  await p.evaluate(() => { S.infos.nuage = 'ajour'; S.infos.maj = { etat: 'dispo', version: '1.10.0', progres: 0 }; onglet = 'general'; afficher(); }); await p.waitForSelector('[data-maj]');
  await photo('securite-nuage', { cadre: '#menu .bas', points: ['[data-verrou]', '.nuage'] }); await photo('securite-maj', { cadre: '.version', marge: 24, points: await reperer(p, ['[data-maj]', '<[data-nouveau]']) });
};
