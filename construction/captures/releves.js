// Des relevés inventés : un livret importé deux fois, puis un compte courant où un solde noté à la main était faux.
const fs = require('node:fs'), path = require('node:path'), { reperer } = require('./demarrer');
module.exports = async ({ p, aller, photo, ids, ia, choisir, m, auj, T, K, taille }) => {
  const R = l => reperer(p, l); await taille(1100, 740);
  const fr = v => v.toFixed(2).replace('.', ','), ecrire = (nom, l, solde) => { let s = solde; const t = l.map(([d, x, v]) => { s = Math.round((s + v) * 100) / 100; return [d.split('-').reverse().join('/'), x, fr(v), fr(s)].join(';'); }); const f = path.join(T, nom); fs.writeFileSync(f, ['Date;Libellé;Montant;Solde', ...t].join('\n')); return [f, s]; };
  const importer = async f => { await choisir(f); await p.click('main [data-releve]'); await p.waitForSelector('#boite [data-lot]'); await p.waitForTimeout(300); };
  await ia('banque | BoursoBank\ncompte | BoursoBank | Livret d’épargne | epargne | EUR | 2'); const k = await p.evaluate(() => Object.keys(S.comptes).find(i => S.comptes[i].nom.startsWith('Livret d')));
  await aller('comptes');
  const mois = n => [[m(n, '03'), 'Virement épargne', 200], [m(n, '27'), 'Intérêts du mois', 5.1 + (n + 6) / 10]], [A, fin] = ecrire('livret-1.csv', [-6, -5, -4, -3].flatMap(mois), 3000);
  await importer(A); await p.selectOption('[data-compte]', k); await p.waitForSelector('.lot .ok'); await p.waitForTimeout(300); await photo('releves-fenetre', { cadre: '#boite', points: await R(['<.lot h3', '[data-compte]', '[data-solde]', '<.lot [data-suite] p.g', '<.lot [data-suite] p.ok', '#boite .actions .principal']) });
  await p.click('#boite .actions .principal'); await p.waitForSelector('.faits');
  const [B] = ecrire('livret-2.csv', [...mois(-3), ...[-2, -1].flatMap(mois)], Math.round((fin - 200 - 5.4) * 100) / 100); await importer(B); await p.waitForSelector('.lot .ok'); await photo('releves-encore', { cadre: '#boite', points: await R(['<.lot [data-suite] p:nth-child(2)']) });
  await p.click('#boite .actions .principal'); await p.waitForFunction(() => !$('#boite').open); await p.waitForTimeout(300); await photo('releves-interets', { cadre: 'main', marge: 0, points: await R(['<.faits > div:nth-child(1)', '<.faits > div:nth-child(2)', '<.releve', '<.mvts li']) });
  const j = n => K.plus(auj, -n), noté = await p.evaluate(([c, d]) => K.historique(S.releves, c).filter(x => x.d < d).at(-1), [ids.courant, j(2)]);
  const debut = K.plus(noté.d, -4), v0 = noté.v - 500, [C] = ecrire('compte-courant.csv', [[debut, 'Virement salaire', 600], [noté.d, 'Courses', -150], [j(20) > noté.d ? j(20) : noté.d, 'Virement Camille Durand loyer', 560], [j(4), 'Assurance', -62.5]], v0);
  await aller(`compte/${ids.courant}`); await importer(C); await p.waitForSelector('[data-remplacer]'); await photo('releves-ecart', { cadre: '#boite', points: await R(['<.lot [data-suite] p.alerte', '<[data-remplacer]']) });
};
