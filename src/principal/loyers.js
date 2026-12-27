// Reconnaître les loyers dans un relevé. Seuls les virements qui ressemblent à un loyer sont gardés, sans numéro ni référence, et rien n'est noté sans confirmation.
const K = require('../commun/calcul'), { deMois } = require('./quittance');
const cent = v => Math.round(v * 100), liste = e => (e ? e.split(' ') : []), cle = v => `${v.compte}|${v.date}|${cent(v.montant)}`;

// lots : [{ compte, x }], x étant un relevé lu. Renvoie, pour chaque lot, les virements jamais vus qui peuvent être un loyer.
function trouver(D, lots) {
  const V = D.liste('virements'), R = Object.values(D.liste('recettes')), biens = D.liste('biens'), baux = Object.entries(D.liste('baux')).filter(([, b]) => b.debut && biens[b.bien]), C = D.liste('comptes');
  const refuses = Object.values(V).filter(v => v.ecarte), pris = { ...V }, tous = lots.map(() => []);
  const recu = (bail, m, plus) => R.filter(r => r.bail === bail && r.mois === m).reduce((t, r) => t + cent(r.montant), 0) + plus.filter(v => v.bail === bail && v.date.slice(0, 7) === m).reduce((t, v) => t + cent(v.montant), 0);
  lots.forEach(({ compte, x }, n) => {
    const dev = C[compte]?.devise, E = {}; for (const [i, v] of Object.entries(V)) if (v.compte === compte) (E[cle(v)] ||= []).push(v);
    const ops = x.ops.filter(o => o.m > 0).map(o => ({ compte, date: o.j || o.d, montant: cent(o.m) / 100, emetteur: K.emetteurDe(o.lib) })), neufs = [], reste = [];
    for (const o of ops) { const l = E[cle(o)] || [], k = l.findIndex(v => (v.emetteur || '') === o.emetteur); if (k >= 0) l.splice(k, 1); else reste.push(o); } for (const o of reste) { const l = E[cle(o)]; if (l?.length) l.shift(); else neufs.push(o); } /* déjà vu, même si un autre format écrit le libellé autrement */
    const note = (o, [id, b], deja) => {
      if (biens[b.bien].devise !== dev) return 0; const vente = biens[b.bien].vente !== undefined ? biens[b.bien].dateVente : undefined, fin = [b.depart, vente].filter(Boolean).sort()[0]; if (o.date < K.plus(b.debut, -45) || (fin && o.date > K.plus(fin, 120))) return 0;
      if ((b.emetteurs || []).some(e => K.memeEmetteur(e, o.emetteur))) return 4; const mots = liste(o.emetteur), nom = liste(K.emetteurDe(b.locataire)), la = nom.filter(t => mots.includes(t)).length, m = o.date.slice(0, 7), du = cent(K.loyerDu(b, m).loyer), v = cent(o.montant);
      if (la >= 2 || (la && mots.includes(nom.at(-1)) && v <= du * 1.5)) return 3; if (refuses.some(r => r.bail === id && (r.emetteur || '') === o.emetteur)) return 0;
      for (const d of [0, 1, -1]) { const q = K.plusMois(m + '-01', d).slice(0, 7), p = K.loyerDu(b, q), t = cent(p.loyer), r = t - recu(id, q, deja); if (t && (v === t || v === t - cent(p.charges || 0) || v === r)) return 2; }
      return K.estCaf(o.emetteur) && v < du ? 1 : 0; };
    for (let tour = 0; tour < 2; tour++) for (const o of neufs) { // au deuxième tour, un paiement qui complète une aide trouvée au premier se reconnaît aussi
      if (o.pris) continue; const l = baux.map(b => [note(o, b, tous.flat()), b]).filter(([p]) => p).sort((p, q) => q[0] - p[0]); if (!l.length) continue; o.pris = true; const { pris: _, ...v } = o, [i, b] = l[0][1]; if (!v.emetteur) delete v.emetteur; tous[n].push({ ...v, bien: b.bien, bail: i }); }
    for (const v of tous[n]) { const { bien, bail, ...o } = v; v.id = K.idPaiement({ bien: o.compte, date: o.date, montant: o.montant, libelle: '' }, pris); pris[v.id] = v; }
  });
  return tous.map(l => l.map(({ id, ...v }) => ({ c: 'virements', id, v })));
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
module.exports = { trouver, confirmer };
