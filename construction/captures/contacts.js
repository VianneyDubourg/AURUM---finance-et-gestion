const { reperes } = require('./bien');
module.exports = async ({ p, aller, photo, ia, ids, taille }) => {
  await ia('contact | Appartement du Port | Agence du Quai | Syndic | 00 00 00 00 01 | syndic@exemple.fr | Appeler le matin');
  await p.evaluate(async k => { const i = id(); await noter([{ c: 'contacts', id: i, v: { nom: 'Lou Petit', metier: 'Candidat locataire', tel: '00 00 00 00 02', mail: 'lou@exemple.fr', bien: k } }, { c: 'contacts', id: id(), v: { nom: 'Claude Bernin', metier: 'Notaire', tel: '00 00 00 00 03', mail: 'notaire@exemple.fr' } }, { c: 'dossiers', id: id(), v: { bien: k, contact: i, nom: 'Lou Petit', date: auj() } }], 'exemple'); }, ids.port);
  await aller('contacts'); await p.waitForSelector('.gens li');
  const n = await p.evaluate(() => [...document.querySelectorAll('.gens li')].findIndex(e => e.textContent.includes('Lou Petit')) + 1), L = `.gens li:nth-child(${n})`;
  await taille(1100, 590); const liens = await reperes(p, '.gens', [`${L} .ou a[href^="#bien"]`, `${L} .ou a[href^="#dossier"]`]);
  await photo('contacts-page', { cadre: 'main', marge: 0, points: ['#cherche', ...liens, `${L} [data-copier]`, `${L} [data-c]`] }); await taille(1100, 760);
  await p.click('[data-neuf]'); await p.waitForSelector('#boite[open]'); await photo('contacts-nouveau', { cadre: '#boite' });
};
