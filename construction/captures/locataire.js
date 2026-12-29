const { reperes, champs, zone } = require('./bien');
module.exports = async ({ p, aller, photo, ids, taille, m, K }) => {
  await taille(1100, 1180); const L = '[data-section=locataire]', D = '[data-section=documents]';
  await aller('bien/' + ids.studio); await p.waitForSelector(D + ' li');
  await photo('locataire-documents', { cadre: D, points: [...await reperes(p, D, [`${D} .docs li:nth-child(2) small`]), `${D} [data-fichier]`, `${D} .docs li:nth-child(1) [data-suppr]`] });
  await aller('bien/' + ids.port); await p.waitForSelector(L);
  await photo('locataire-bouton', { cadre: L, points: [`${L} [data-nouveau]`, `${L} details`] });
  await p.click('[data-nouveau]'); await p.waitForSelector('#boite[open]');
  for (const [n, v] of [['locataire', 'Lou Petit'], ['mail', 'lou@exemple.fr'], ['loyer', '720'], ['charges', '80'], ['debut', m(1)], ['finPrevue', K.plus(m(37), -1)], ['jour', '5'], ['depot', '720'], ['accordMail', m(0)]]) await p.fill(`#boite [name=${n}]`, v);
  await p.selectOption('#boite [name=garantie]', 'visale'); await p.selectOption('#boite [name=revision]', 'oui'); await p.fill('#boite [name=irl]', '150'); await p.fill('#boite [name=irlDe]', 'T2 2026'); await p.evaluate(() => { const s = document.querySelector('#boite [name=compteLoyer]'); s.value = [...s.options].find(o => o.textContent.includes('Compte courant')).value; });
  let points = await champs(p, ['locataire', 'mail', 'loyer', 'charges', 'debut', 'finPrevue', 'jour', 'depart']); await photo('locataire-bail', { cadre: await zone(p, 'locataire', 'depart'), marge: 0, points });
  points = await champs(p, ['depot', 'garantie', 'visaleJours', 'compteLoyer', 'accordMail', 'revision', 'irl', 'irlDe']); await photo('locataire-bail-suite', { cadre: await zone(p, 'depot', 'irlDe'), marge: 0, points });
  await p.click('#boite .principal'); await p.waitForFunction(() => !document.querySelector('#boite').open);
  await photo('locataire-carte', { cadre: L, points: [`${L} .bail .nomloc .mini`, ...await reperes(p, L, [`${L} .bail [data-copier]`, `${L} .bail [data-son]`]), `${L} details`] });
};
