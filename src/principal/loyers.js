// Reconnaître les loyers dans un relevé. Seuls les virements qui ressemblent à un loyer sont gardés, sans numéro ni référence, et rien n'est noté sans confirmation.
const K = require('../commun/calcul'), { deMois } = require('./quittance');
const cent = v => Math.round(v * 100), liste = e => (e ? e.split(' ') : []), cle = v => `${v.compte}|${v.date}|${cent(v.montant)}`;

// lots : [{ compte, x }], x étant un relevé lu. Renvoie, pour chaque lot, les virements jamais vus qui peuvent être un loyer.
function trouver(D, lots) {
  const V = D.liste('virements'), R = D.liste('recettes'), biens = D.liste('biens'), tousBaux = D.liste('baux'), baux = Object.entries(tousBaux).filter(([, b]) => b.debut && biens[b.bien]), C = D.liste('comptes'), auj = K.jourLocal(), jours = (a, b) => K.num(a) - K.num(b);
  const refuses = Object.values(V).filter(v => v.ecarte && v.emetteur && tousBaux[v.bail] && !K.estDepot(tousBaux[v.bail], v)), pris = { ...V }, connus = {}; // un refus sans nom, ou celui d'un dépôt de garantie, ne vaut que pour ce virement
  const G = K.rangement(tousBaux, R, biens, auj), noteur = K.dejaNotes(V, R); for (const a of K.attentes(V, tousBaux, R, biens, auj)) if (!a.depot) G.prendre(a.bail, a.mois, cent(a.v.montant));
  for (const [i, v] of Object.entries(V)) if (!v.ecarte && !R['v_' + i] && tousBaux[v.bail]) noteur(v, v.bail, v.bien, true); /* ces notes ont déjà leur virement */
  return lots.map(({ compte, x }) => {
    const dev = C[compte]?.devise, vus = connus[compte] ||= Object.entries(V).filter(([, v]) => v.compte === compte).map(([id, v]) => ({ ...v, id, perdu: !v.ecarte && !R['v_' + id] && !tousBaux[v.bail] })), E = {}; for (const v of vus) (E[cle(v)] ||= []).push(v);
    const ops = x.ops.filter(o => o.m > 0).map(o => ({ compte, date: o.j || o.d, montant: cent(o.m) / 100, emetteur: K.emetteurDe(o.lib) })), neufs = [], reste = [], vu = (o, v) => { if (v.perdu) { v.perdu = false; neufs.push({ ...o, id: v.id }); } }; /* son bail a été supprimé depuis : on lui en cherche un autre */
    for (const o of ops) { const l = E[cle(o)] || [], k = l.findIndex(v => (v.emetteur || '') === o.emetteur); if (k >= 0) vu(o, l.splice(k, 1)[0]); else reste.push(o); } for (const o of reste) { const l = E[cle(o)]; if (l?.length) vu(o, l.shift()); /* déjà vu, même si un autre format écrit le libellé autrement */ else { neufs.push(o); vus.push({ ...o }); } } // deux relevés du même compte importés ensemble peuvent se chevaucher
    // Ce qui fait penser à ce bail, du plus fort au plus faible. null : rien.
    const note = (o, [id, b]) => {
      const fin = G.B[id].fin; if (biens[b.bien].devise !== dev || o.date < K.plus(b.debut, -45) || (fin && o.date > K.plus(fin, 120))) return null;
      const caf = K.estCaf(o.emetteur), appris = (b.emetteurs || []).some(e => K.memeEmetteur(e, o.emetteur)), mots = liste(o.emetteur), nom = liste(K.emetteurDe(b.locataire)), la = nom.filter(t => mots.includes(t)).length, m = o.date.slice(0, 7), t = cent(o.montant), nomme = la >= 2 || (la && mots.includes(nom.at(-1)) && t <= cent(K.loyerDu(b, m).loyer) * 1.5);
      const M = [0, -1, 1].map(q => K.plusMois(m + '-01', q).slice(0, 7)).filter(q => G.dedans(id, q)), juste = M.some(q => q <= m && G.du(id, q) === t) ? 2 : M.some(q => G.du(id, q) === t) ? 1 : 0, normal = M.some(q => { const p = K.loyerDu(b, q), l = cent(p.loyer); return l && (t === l || t === l - cent(p.charges || 0)); });
      const rang = !caf && (appris || nomme) ? 2 : appris || juste || normal || (caf && t < cent(K.loyerDu(b, m).loyer)) ? 1 : 0; if (!rang || (!appris && !nomme && refuses.some(r => r.bail === id && r.emetteur === o.emetteur))) return null;
      return [rang, +(rang > 1 && (appris || la === nom.length)) /* deux locataires du même nom de famille */, +noteur(o, id, b.bien), juste, +appris, +(o.date >= b.debut && !(fin && o.date > fin)), -Math.abs(jours(o.date, b.debut))]; };
    const l = []; neufs.sort((p, q) => p.date < q.date ? -1 : p.date > q.date ? 1 : 0);
    for (let tour = 0; tour < 2; tour++) for (const o of neufs) { // au deuxième tour, un paiement qui complète une aide trouvée au premier se reconnaît aussi
      if (o.pris) continue; const c = baux.map(b => [note(o, b), b]).filter(([p]) => p).sort(([p], [q]) => { const k = p.findIndex((v, i) => v !== q[i]); return k < 0 ? 0 : q[k] - p[k]; }); if (!c.length) continue; o.pris = true; const [i, b] = c[0][1], { pris: _, id, ...v } = o; if (!v.emetteur) delete v.emetteur;
      if (!noteur(o, i, b.bien, true) && !K.estDepot(b, v)) G.prendre(i, G.mois(v, i), cent(v.montant)); const k = id || K.idPaiement({ bien: v.compte, date: v.date, montant: v.montant, libelle: '' }, pris); pris[k] = v; l.push({ c: 'virements', id: k, v: { ...v, bien: b.bien, bail: i } }); }
    return l;
  });
}
// Ce que devient un virement confirmé : une recette du bon mois, et un émetteur retenu pour la prochaine fois.
function confirmer(D, l) {
  const baux = D.liste('baux'), ch = []; if (!Array.isArray(l) || !l.length) throw new Error('Rien à confirmer.'); const la = new Set(K.attentes(D.liste('virements'), baux, D.liste('recettes'), D.liste('biens'), K.jourLocal()).map(a => a.id)), touches = new Set();
  for (const { id, bail, mois } of l) {
    const v = D.lire('virements', id), b = baux[bail]; if (!v || !la.delete(id)) throw new Error('Ce paiement est déjà noté, ou vient de changer.'); if (!b?.debut) throw new Error('Ce bail n’existe plus.'); if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mois) || mois < b.debut.slice(0, 7) || mois > b.depart?.slice(0, 7)) throw new Error('Ce mois n’est pas dans le bail.');
    if (D.lire('biens', b.bien).devise !== D.lire('biens', v.bien).devise) throw new Error('Ce bien n’est pas dans la même monnaie.');
    ch.push({ c: 'recettes', id: 'v_' + id, v: { bien: b.bien, bail, mois, libelle: `${K.estCaf(v.emetteur) ? 'CAF, loyer' : 'Loyer'} ${deMois(mois)}`, montant: v.montant, date: v.date } }); if (v.bail !== bail) ch.push({ c: 'virements', id, v: { ...v, bien: b.bien, bail } });
    if (v.emetteur && !(b.emetteurs || []).some(e => K.memeEmetteur(e, v.emetteur))) { baux[bail] = { ...b, emetteurs: [...(b.emetteurs || []), v.emetteur].slice(-20) }; touches.add(bail); }
  }
  for (const i of touches) ch.push({ c: 'baux', id: i, v: baux[i] }); const p = ch[0].v; return { changements: ch, titre: l.length > 1 ? `${l.length} loyers notés` : `${p.libelle} : ${K.format(p.montant, D.lire('biens', p.bien).devise)}` };
}
// Retient les jours où les loyers ont été cherchés dans un compte, bail par bail. Un nouveau relevé prolonge la période s'il la touche ou si les soldes se suivent ; sinon il manque un relevé entre les deux, et seule la plus récente compte.
function chercheDans(D, id, c, releves, x, fin) { // x : relevé lu, fin : son solde de fin
  const debut = x.debut || x.ops[0].d, au = x.ops.at(-1).d, H = K.historique(releves, id), eg = (a, b) => a !== undefined && Math.abs(a - b) < .005, avant = fin - x.ops.reduce((t, o) => t + o.m, 0), baux = Object.entries(D.liste('baux')).filter(([, b]) => b.debut && D.lire('biens', b.bien)?.devise === c.devise);
  const l = baux.map(([bail]) => { const e = c.loyers?.find(y => y.bail === bail); if (!e) return { bail, de: debut, au }; const touche = debut <= K.plus(e.au, 1) && au >= K.plus(e.de, -1), suit = debut > e.au ? eg(K.soldeA(H, e.au)?.v, avant) : eg(K.soldeA(H, K.plus(e.de, -1))?.v, fin); return touche || suit ? { bail, de: debut < e.de ? debut : e.de, au: au > e.au ? au : e.au } : au > e.au ? { bail, de: debut, au } : e; });
  return l.length ? { ...c, loyers: l } : c;
}
module.exports = { trouver, confirmer, chercheDans };
