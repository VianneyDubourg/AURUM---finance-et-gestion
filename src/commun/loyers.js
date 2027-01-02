// Le loyer probable d'un logement, d'après la carte officielle des loyers : par commune, taille et type. Tout se passe ici, sans Internet.
// La carte donne un loyer au m², charges comprises, pour trois logements types loués vides : 37 m² (1 ou 2 pièces), 72 m² (3 pièces et plus) et une maison.
(function (racine, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./calcul')); else racine.Loyers = f(racine.Calcul); })(typeof self === 'object' ? self : this, K => {
  const SOURCE = 'Estimations ANIL, à partir des données du Groupe SeLoger et de leboncoin', P2 = 37, P3 = 72, MAISON = 92;
  let parCode = null, parNom = null, lire = null; const simple = t => K.simple(String(t || '')).replace(/\bste\b/g, 'sainte').replace(/\bst\b/g, 'saint').replace(/[^a-z0-9]+/g, ' ').trim();
  // f : donne le texte de la carte, lu seulement à la première estimation. Une ligne par commune : nom|codes postaux|habitants|puis pour chaque type : loyer, bas, haut (centimes par m²), fiable.
  const source = f => { lire = f; parCode = parNom = null; };
  function ouvrir() {
    if (parCode) return true; const t = lire?.(); if (!t) return false; parCode = new Map(); parNom = new Map(); const ranger = (M, k, c) => { const l = M.get(k); if (l) l.push(c); else M.set(k, [c]); };
    for (const s of t.split('\n')) { if (!s) continue; const [nom, codes, hab, ...n] = s.split('|'), type = i => { const [v, bas, haut, sur] = n.slice(i * 4, i * 4 + 4).map(Number); return v ? { v: v / 100, bas: bas / 100, haut: haut / 100, sur: !!sur } : null; }, c = { nom, cle: simple(nom), hab: +hab, petit: type(0), grand: type(1), maison: type(2) }; for (const x of codes.split(',')) ranger(parCode, x, c); ranger(parNom, c.cle, c); } return true;
  }
  // « Limoges 87100 », « 12 rue des Lilas, 87100 Limoges », « Limoges, Louyat » ou « Paris 15e » : la commune, ou rien si on hésite.
  function commune(ville) {
    if (!ville || !ouvrir()) return null; const t = String(ville), codes = [...t.matchAll(/(?<!\d)(\d{5})(?!\d)/g)].map(m => m[1]), mots = ` ${simple(t)} `, dedans = l => l.filter(c => mots.includes(` ${c.cle} `)).sort((a, b) => b.cle.length - a.cle.length)[0];
    for (const code of codes) { const l = parCode.get(code); if (l) return dedans(l) || (l.length === 1 ? l[0] : l.slice().sort((a, b) => b.hab - a.hab)[0]); } if (codes.length) return null;
    const arr = /\b(paris|lyon|marseille) (\d{1,2})(?: ?(?:er|e|eme|ieme|arrondissement|arr))?\b/.exec(mots); if (arr) { const l = parCode.get({ paris: '750', lyon: '690', marseille: '130' }[arr[1]] + arr[2].padStart(2, '0')); if (l) return l[0]; }
    for (const m of [t, ...t.split(/[,(/;-]| – /)]) { const l = parNom.get(simple(m)); if (!l) continue; if (l.length === 1) return l[0]; const [a, b] = l.slice().sort((x, y) => y.hab - x.hab); return a.hab > 10 * b.hab ? a : null; } return null; // deux villages du même nom : il faut le code postal
  }
  // Plus c'est petit, plus le m² est cher : la pente se lit entre les deux tailles de la commune.
  function auM2(c, type, s) {
    const p = Math.min(Math.max(s, 12), 200); if (type === 'maison') { const x = c.maison; return x && { ...x, k: (p / MAISON) ** -.45 }; } const { petit: a, grand: b } = c; if (!a && !b) return null; const pente = a && b ? Math.min(0, Math.max(-.7, Math.log(b.v / a.v) / Math.log(P3 / P2))) : -.4;
    const x = !b || (a && p < Math.sqrt(P2 * P3)) ? a : b; return { ...x, k: (p / (x === a ? P2 : P3)) ** pente };
  }
  // e : l'estimation. charges : ce que le locataire paierait en plus chaque mois. Rend le loyer comme il se note : hors charges, ou charges comprises si la case est cochée.
  function estimer(e, { meuble = 0, charges = 0 } = {}) {
    if (!(e.surface > 0) || !['appartement', 'maison', undefined].includes(e.type)) return null; const c = commune(e.ville), x = c && auM2(c, e.type, e.surface); if (!x) return null;
    const plein = m2 => { const t = m2 * x.k * e.surface * (e.meubles > 0 ? 1 + meuble / 100 : 1); return t - (e.cc ? 0 : Math.min(charges, t * .2)); }, rond = v => Math.round(v / 5) * 5;
    return { loyer: rond(plein(x.v)), bas: rond(plein(x.bas)), haut: rond(plein(x.haut)), lieu: c.nom, sur: x.sur, meuble: e.meubles > 0 && meuble > 0 };
  }
  return { SOURCE, source, commune, estimer };
});
