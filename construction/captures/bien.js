// Pose des repères au bout des libellés, pour que les pastilles ne cachent pas les mots, et amène la partie à l'écran avant de numéroter.
const reperes = async (p, cadre, l) => {
  await p.locator(cadre).first().scrollIntoViewIfNeeded();
  return p.evaluate(l => { document.querySelectorAll('[data-repere]').forEach(e => e.remove()); return l.map((q, n) => { const e = document.querySelector(q); if (!e) throw new Error('introuvable : ' + q); const i = document.createElement('i'); i.dataset.repere = n; i.style.cssText = 'display:inline-block;width:1px;height:1px;margin-left:22px;vertical-align:middle'; e.append(i); return `[data-repere="${n}"]`; }); }, l);
};
const champs = (p, l) => reperes(p, '#boite', l.map(n => `#boite [data-champ=${n}] label`));
// Un cadre invisible autour de quelques champs qui se suivent : une grande fenêtre entière serait illisible dans la page.
const zone = (p, de, a) => p.evaluate(([de, a]) => { const B = document.querySelector('#boite'), b = B.getBoundingClientRect(), c = [de, a].map(n => B.querySelector(`[data-champ=${n}]`).getBoundingClientRect()), z = B.querySelector('[data-zone]') || document.createElement('div'); z.dataset.zone = ''; z.style.cssText = `position:absolute;pointer-events:none;left:14px;top:${c[0].top - b.top - 12}px;width:${b.width - 28}px;height:${c[1].bottom - c[0].top + 24}px`; B.append(z); return '[data-zone]'; }, [de, a]);
module.exports = async ({ p, aller, photo, ids, taille, auj }) => {
  await taille(1100, 1180);
  await aller('immobilier'); await p.click('[data-neuf]'); await p.waitForSelector('#boite[open]');
  for (const [n, v] of [['nom', 'Maison des Tilleuls'], ['adresse', '8 chemin du Test, 00000 Exempleville'], ['prix', '120000'], ['notaire', '9600'], ['dateAchat', auj], ['valeur', '125000'], ['dette', '95000']]) await p.fill(`#boite [name=${n}]`, v);
  await p.selectOption('#boite [name=type]', 'maison');
  let points = await champs(p, ['nom', 'type', 'image', 'prix', 'notaire', 'agence']); await photo('bien-nouveau', { cadre: await zone(p, 'nom', 'agence'), marge: 0, points });
  points = await champs(p, ['dateAchat', 'valeur', 'dette', 'part']); await photo('bien-nouveau-suite', { cadre: await zone(p, 'dateAchat', 'part'), marge: 0, points });
  await p.click('#boite [data-fermer]'); await aller('bien/' + ids.studio); await p.waitForSelector('.faits');
  await photo('bien-chiffres', { cadre: '.faits', points: await reperes(p, '.faits', [1, 2, 3, 4, 5, 6, 7].map(n => `.faits > div:nth-child(${n}) > span`)) });
  const R = '[data-section=rendement]'; await photo('bien-rendement', { cadre: R, points: await reperes(p, R, [`${R} .grand`, `${R} .grand + .g`, ...[1, 2, 3].map(n => `${R} .compte li:nth-child(${n}) > span`)]) });
  const F = '[data-section=frais]'; await photo('bien-frais', { cadre: F, points: [...await reperes(p, F, [`${F} > .g`, `${F} .lignes li:nth-child(3) > span small`]), `${F} [data-pieces]`, `${F} .lignes li:nth-child(3) .mini[data-l]`] });
};
Object.assign(module.exports, { reperes, champs, zone });
