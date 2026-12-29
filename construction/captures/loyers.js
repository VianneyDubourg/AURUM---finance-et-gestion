// Un relevé où le loyer du mois arrive en deux virements : import, confirmation, états d'un mois, note à la main, mois à un autre montant.
const fs = require('node:fs'), path = require('node:path');
// Une pastille posée à côté d'un texte, pour ne cacher aucune lettre. À appeler quand la page ne bouge plus.
const ancrer = (p, l) => p.waitForTimeout(400).then(() => p.evaluate(l => { document.querySelectorAll('[data-ancre]').forEach(e => e.remove()); l.forEach(([q, gauche], n) => { const e = [...document.querySelectorAll(q)].find(x => x.checkVisibility()), r = document.createRange(); r.selectNodeContents(e); const b = [...r.getClientRects()].filter(x => x.width).sort((x, y) => x.top - y.top || y.right - x.right)[0], a = document.createElement('i'); a.dataset.ancre = n + 1; a.style.cssText = `position:fixed;width:2px;height:2px;left:${gauche ? b.left - 21 : b.right + 21}px;top:${b.top + b.height / 2 - 1}px`; (document.querySelector('#boite[open]') || document.body).append(a); }); }, l));
module.exports = async ({ p, aller, photo, ids, choisir, taille, m, mois, auj, K, T }) => {
  const n = +auj.slice(8) > 11 ? 0 : -1; // en début de mois, c'est le mois d'avant qui sert d'exemple
  if (n) await p.evaluate(async q => noter(Object.entries(S.recettes).filter(([, r]) => r.mois === q && r.libelle === 'Loyer' && S.biens[r.bien].nom.startsWith('Studio')).map(([id]) => ({ c: 'recettes', id, v: null })), 'x'), mois(n));
  const f = path.join(T, 'releve-n26.csv'), ops = [[m(n - 1, '24'), 'CARTE SUPERMARCHE', -64], [m(n, '03'), 'VIR INST DE CAMILLE DURAND LOYER', 400], [m(n, '06'), 'PRLV ASSURANCE', -31], [m(n, '10'), 'VIR SEPA CAMILLE DURAND SOLDE LOYER', 160]]; let s = 2540 - ops.reduce((t, o) => t + o[2], 0);
  fs.writeFileSync(f, 'Date;Libellé;Montant;Solde\n' + ops.map(([d, l, v]) => `${d};${l};${v};${s += v}`).join('\n')); await choisir(f);
  await aller('compte/' + ids.courant); await p.click('[data-releve]'); await p.waitForSelector('#boite [data-suite] p'); await p.waitForTimeout(400);
  await ancrer(p, [['#boite [data-suite] p:last-child']]); await photo('loyers-import', { cadre: '#boite', points: ['#boite [data-compte]', '#boite [data-solde]', '[data-ancre="1"]', '#boite .actions .principal'] });
  await p.click('#boite .actions .principal'); await p.waitForSelector('#boite [data-v="1"]');
  await ancrer(p, [['[data-v="0"] p b + small'], ['[data-v="0"] [data-dit]']]); await photo('loyers-confirmer', { cadre: '#boite', points: ['[data-ancre="1"]', '[data-v="0"] select', '[data-ancre="2"]', '[data-v="0"] [data-oui]', '[data-v="0"] [data-non]', '#boite .actions .principal'] });
  await p.click('[data-v="0"] [data-oui]'); await p.waitForSelector('#boite :text("Un paiement à confirmer")'); await p.click('#boite [data-fermer]');
  await taille(1100, 1100); await aller('bien/' + ids.studio); await p.evaluate(() => { document.querySelector('[data-attentes]')?.scrollIntoView({ block: 'center' }); });
  const c = 'section:has([data-recette])'; await p.locator(c).scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await ancrer(p, [[`${c} .moislist .nommois span`], [`${c} .moislist li:nth-child(2) .statut`, 1]]); await photo('loyers-mois', { cadre: c, points: ['[data-attentes]', '[data-ancre="1"]', '[data-ancre="2"]', `${c} [data-payer]`, `${c} [data-quittance]`, '[data-recette]'] });
  await p.click('[data-payer]'); await photo('loyers-main', { cadre: '#boite', points: ['#c-pour', '#c-libelle', '#c-montant', '#c-date'] });
  await p.click('#boite [data-fermer]'); await p.click(`[data-mois$="|${mois(n - 1)}"]`); await ancrer(p, [['#boite .lignes li span']]); await photo('loyers-montant', { cadre: '#boite', points: ['[data-ancre="1"]', '#boite [data-plus]', '#c-loyer', '#c-charges'] });
};
