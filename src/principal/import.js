const Rel = require('./releves'), Loy = require('./loyers'), K = require('../commun/calcul');

// L'import, plus les virements qui ressemblent à un loyer si cet accès gère l'immobilier.
function importer(D, a, lots, choix) { // a : l'accès ouvert
  const r = Rel.preparer(D, lots, choix); if (a.droits.immobilier !== 2 && !a.admin) return r; const pris = r.apercus.map((_, i) => i).filter(i => choix[i]?.compte && !r.apercus[i].erreur && !r.apercus[i].besoin);
  Loy.trouver(D, pris.map(i => ({ compte: choix[i].compte, x: lots[i] }))).forEach((l, n) => { if (l.length) { r.changements.push(...l); const V = { ...D.liste('virements'), ...Object.fromEntries(l.filter(x => x.c === 'virements').map(x => [x.id, x.v])) }, a = new Set(K.attentes(V, D.liste('baux'), D.liste('recettes'), D.liste('biens'), K.jourLocal()).map(y => y.v)), q = l.filter(x => a.has(x.v)).length; if (q) r.apercus[pris[n]].loyers = q; } /* un loyer déjà noté à la main n'est plus à confirmer */ });
  const releves = D.liste('releves'), comptes = D.liste('comptes'); for (const m of r.changements) { const o = { releves, comptes }[m.c]; if (o) { if (m.v) o[m.id] = m.v; else delete o[m.id]; } }
  for (const i of pris.sort((a, b) => lots[a].ops.at(-1).d < lots[b].ops.at(-1).d ? -1 : 1)) { const k = choix[i].compte, v = Loy.chercheDans(D, k, comptes[k], releves, lots[i], r.apercus[i].solde); if (JSON.stringify(v.loyers) === JSON.stringify(comptes[k].loyers)) continue; comptes[k] = v; const m = r.changements.find(y => y.c === 'comptes' && y.id === k); if (m) m.v = v; else r.changements.push({ c: 'comptes', id: k, v }); }
  return r;
}
module.exports = { importer };
