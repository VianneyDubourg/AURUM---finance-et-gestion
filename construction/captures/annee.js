const { reperes, champs, zone } = require('./bien');
module.exports = async ({ p, aller, photo, ids, taille, m, mois, K }) => {
  await taille(1100, 1180); const L = '[data-section=locataire]';
  await p.evaluate(async ([k, debut, finPrevue]) => { const i = Object.keys(S.baux).find(i => S.baux[i].bien === k); await noter([{ c: 'baux', id: i, v: { ...S.baux[i], debut, finPrevue, accordMail: debut } }], 'Bail'); }, [ids.studio, m(-11), K.plus(m(1), -1)]); // un an de bail le mois prochain
  await aller('bien/' + ids.studio); await p.click(L + ' [data-bail]'); await p.waitForSelector('#boite[open]');
  await p.fill('#boite [name=loyer]', '510'); await p.selectOption('#boite [name=des]', mois(1));
  const points = await champs(p, ['loyer', 'charges', 'des']); await photo('annee-revision', { cadre: await zone(p, 'locataire', 'des'), marge: 0, points });
  await p.click('#boite .principal'); await p.waitForFunction(() => !document.querySelector('#boite').open);
  await photo('annee-apres', { cadre: L, points: [...await reperes(p, L, [1, 2].map(n => `${L} .compte li:nth-child(${n}) > span`)), `${L} [data-futur]`] });
  await p.click('[data-recette]'); await p.waitForSelector('#boite[open]'); await p.fill('#boite [name=libelle]', 'Régularisation des charges'); await p.fill('#boite [name=montant]', '60');
  await photo('annee-regularisation', { cadre: '#boite', marge: 0, points: await champs(p, ['pour', 'libelle', 'montant', 'date']) }); await p.click('#boite [data-fermer]');
  await p.click('[data-section=frais] [data-ligne]'); await p.waitForSelector('#boite[open]'); await p.fill('#boite [name=libelle]', 'Taxe foncière'); await p.fill('#boite [name=montant]', '780'); await p.selectOption('#boite [name=sorte]', 'taxe');
  await photo('annee-taxe', { cadre: '#boite', marge: 0, points: await champs(p, ['libelle', 'montant', 'sorte', 'joints']) });
};
