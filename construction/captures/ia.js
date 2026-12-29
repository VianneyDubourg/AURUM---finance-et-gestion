const { reperer } = require('./demarrer');
module.exports = async ({ p, aller, photo, m }) => {
  await aller('ia'); await p.waitForSelector('#ia-etat'); await photo('ia-page', { points: ['[data-copier]', '#ia-etat', '#ia-texte', '#ia-verifier', '#ia-appliquer'] });
  const l = bien => `solde | N26 | Compte courant | 2612,80\nfrais | ${bien} | Assurance du logement | 126,40 | ${m(-1, '18')} | assurance\ntache | Voyage au Japon | Acheter un adaptateur de prise | a faire`, cadre = '.ia section:nth-of-type(2)';
  await p.fill('#ia-texte', l('Studio des Roses')); await p.click('#ia-verifier'); await p.waitForSelector('#ia-resultat .faux'); await photo('ia-erreur', { cadre, marge: 30, points: await reperer(p, ['#ia-verifier', '<#ia-resultat .faux']) });
  await p.fill('#ia-texte', l('Studio des Lilas')); await p.click('#ia-verifier'); await p.waitForSelector('#ia-appliquer:enabled'); await photo('ia-verifie', { cadre, marge: 30, points: await reperer(p, ['#ia-appliquer', '<#ia-resultat']) });
  await p.click('#ia-appliquer'); await p.waitForFunction(() => !$('#ia-texte').value); await p.evaluate(() => $$('.journal li').slice(3).forEach(e => { e.hidden = true; e.style.display = 'none'; })); await photo('ia-annuler', { cadre: '.ia section:nth-of-type(4)', points: await reperer(p, ['<[data-annuler]']) });
};
