const { reperes, champs, zone } = require('./bien');
module.exports = async ({ p, aller, photo, ids, taille, m, mois, K }) => {
  await taille(1100, 1180); const L = '[data-section=locataire]', E = '.echeances';
  await p.evaluate(async ([k, debut, finPrevue]) => { const i = Object.keys(S.baux).find(i => S.baux[i].bien === k); await noter([{ c: 'baux', id: i, v: { ...S.baux[i], debut, finPrevue, accordMail: debut, revision: 'oui', irl: 150, irlDe: 'T2 2025' } }], 'Bail'); }, [ids.studio, m(-11), K.plus(m(1), -1)]); // un an de bail le mois prochain
  await aller('bien/' + ids.studio); await p.waitForSelector(E); await photo('annee-echeances', { cadre: E, points: ['[data-e-bail]', '[data-e-vu]', '[data-e-message]', '[data-e-loyer]'] });
  await p.click('[data-e-loyer]'); await p.waitForSelector('#boite[open]'); await p.fill('#boite [name=irl]', '153'); await p.fill('#boite [name=irlDe]', 'T2 2026');
  await photo('annee-calculer', { cadre: '#boite', marge: 0, points: await reperes(p, '#boite', [...['ancien', 'irl', 'des'].map(n => `#boite [data-champ=${n}] label`), '[data-calcul]', '[data-lettre]']) }); await p.click('#boite [data-fermer]');
  await p.click(L + ' [data-bail]'); await p.waitForSelector('#boite[open]');
  await p.fill('#boite [name=loyer]', '510'); await p.selectOption('#boite [name=des]', mois(1));
  const points = await champs(p, ['loyer', 'charges', 'des']); await photo('annee-revision', { cadre: await zone(p, 'locataire', 'des'), marge: 0, points });
  await p.click('#boite .principal'); await p.waitForFunction(() => !document.querySelector('#boite').open);
  await photo('annee-apres', { cadre: L, points: [...await reperes(p, L, [1, 2].map(n => `${L} .compte li:nth-child(${n}) > span`)), `${L} [data-futur]`] });
  await p.click('[data-recette]'); await p.waitForSelector('#boite[open]'); await p.fill('#boite [name=libelle]', 'Régularisation des charges'); await p.fill('#boite [name=montant]', '60');
  await photo('annee-regularisation', { cadre: '#boite', marge: 0, points: await champs(p, ['pour', 'libelle', 'montant', 'date']) }); await p.click('#boite [data-fermer]');
  await p.click('[data-section=frais] [data-ligne]'); await p.waitForSelector('#boite[open]'); await p.fill('#boite [name=libelle]', 'Taxe foncière'); await p.fill('#boite [name=montant]', '780'); await p.selectOption('#boite [name=sorte]', 'taxe');
  await photo('annee-taxe', { cadre: '#boite', marge: 0, points: await champs(p, ['libelle', 'montant', 'sorte', 'joints']) });
  await p.click('#boite [data-fermer]'); await p.evaluate(() => montrerBilans()); await p.waitForSelector('#boite.bilans[open]'); await photo('annee-bilan', { cadre: '#boite', points: await reperes(p, '#boite', ['#boite [data-o] small', '#boite .ne-plus span', '#boite [data-voir-coffre]']) });
};
