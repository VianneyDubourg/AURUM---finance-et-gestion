const { reperes } = require('./bien');
module.exports = async ({ p, aller, photo, ids, taille, auj, K }) => {
  await p.evaluate(async ([k, a, b, c]) => { const pr = Object.keys(S.projets)[0]; await noter([{ c: 'memos', id: id(), v: { titre: 'Relancer Noa pour son adresse', date: a, bien: k } }, { c: 'memos', id: id(), v: { titre: 'Révision de la chaudière', date: b, avance: 14, repete: 12, bien: k } }, { c: 'memos', id: id(), v: { titre: 'Acheter les billets de train', date: c, avance: 7, projet: pr } }], 'exemple'); }, [ids.port, K.plus(auj, -1), K.plus(auj, 9), K.plus(auj, 70)]);
  await aller('rappels'); await taille(1100, 640); const L = '[data-section=afaire] li:nth-child(2)'; await photo('rappels-page', { cadre: 'body', marge: 0, points: ['#menu .nombre', `${L} .pion`, `${L} a.lien`, `${L} [data-r]`] }); await taille(1100, 760);
  await p.click('[data-r-neuf]'); await p.waitForSelector('#boite[open]'); await photo('rappels-nouveau', { cadre: '#boite', points: ['titre', 'date', 'heure', 'avance', 'repete', 'pour'].map(n => `#boite [data-champ=${n}] label`) });
};
