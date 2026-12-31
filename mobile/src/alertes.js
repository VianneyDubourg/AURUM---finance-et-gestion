// Ce qu'Android affichera, même Aurum fermé. Le fichier est alors chiffré : tout est donc prévu d'avance, à chaque changement, jour après jour, comme si rien ne bougeait d'ici là.
const K = require('../../src/commun/calcul');
const SORTES = { rappels: 'Rappels', loyers: 'Loyers', biens: 'Baux et diagnostics', comptes: 'Soldes à mettre à jour', projets: 'Projets', envoi: 'Envois en attente' };
const DUREE = 120, MAX = 80, VIEUX = 35; // en jours ; en nombre ; en jours
const dans = n => n <= 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n < 60 ? `dans ${n} jours` : `dans ${Math.round(n / 30.4)} mois`, le = d => 'le ' + K.dateLongue(d), qui = b => b.locataire || 'ton locataire', MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' }), moisDe = m => MOIS.format(new Date(m + '-01T00:00:00Z'));
const PALIERS = { fin: [90, 30, 0], revision: [0], assurance: [0] }; // en plus du premier avis
const du = m => (/^[aeo]/.test(moisDe(m)) ? 'd’' : 'de ') + moisDe(m);

// Ce qui se voit ce jour-là : une clé qui apparaît est une nouvelle à annoncer. V : ce que cet accès a le droit de voir.
function jour(V, d) {
  const r = new Map(), mettre = (sorte, cle, texte, ou, heure) => r.set(sorte + ':' + cle, { sorte, texte, ou, heure }), droit = V.acces.droits, bien = i => V.biens[i]?.nom || '';
  for (const x of K.memos(V, d)) if (x.la) { const heure = x.heure, ou = x.bien && V.biens[x.bien] ? 'bien/' + x.bien : x.projet && V.projets[x.projet] ? 'projet/' + x.projet : 'rappels'; mettre('rappels', `${x.id}_${x.date}_la`, `${x.titre}, ${x.jours > 0 ? le(x.date) : x.jours ? 'en retard' : 'aujourd’hui'}`, ou, heure); if (x.jours <= 0) mettre('rappels', `${x.id}_${x.date}_jour`, `${x.titre}, ${x.jours ? 'en retard' : 'aujourd’hui'}`, ou, heure); }
  if (droit.immobilier) {
    for (const x of K.echeances(V, d)) { const b = V.baux[x.bail], ou = 'bien/' + x.bien; const t = x.sorte === 'fin' ? `Le bail de ${qui(b)} finit ${le(x.date)}` : x.sorte === 'revision' ? `Le loyer de ${qui(b)} peut être révisé ${x.jours > 0 ? le(x.date) : 'maintenant'}` : x.sorte === 'assurance' ? `Redemande à ${qui(b)} son attestation d’assurance` : `${K.PAPIERS[x.papier].nom} de ${bien(x.bien)} : valable jusqu’au ${K.dateLongue(x.date)}`; mettre('biens', x.id, t, ou); for (const n of PALIERS[x.sorte] || [30, 0]) if (x.jours <= n) mettre('biens', `${x.id}_${n}`, t, ou); }
    for (const x of K.relances({ ...V, comptes: V.comptesLoyer }, d, V.delais, !V.acces.biens)) {
      const b = V.baux[x.bail], ou = 'bien/' + x.bien; if (!x.pause) for (const m of x.mois) mettre('loyers', `${x.bail}_${m.mois}`, `Loyer ${du(m.mois)}, ${qui(b)} : ${m.recu > 0 ? 'payé en partie' : 'pas encore noté comme payé'}`, ou);
      if (!x.pause && !x.bloque && x.sorte) mettre('loyers', `${x.bail}_${x.mois.map(m => m.mois).join()}_${x.sorte}`, x.sorte === 'ferme' ? `${qui(b)} : il est temps d’écrire plus fermement` : `${qui(b)} : il est temps d’envoyer un rappel`, ou);
      for (const v of x.visale || []) for (const n of [14, 3]) if (v.reste !== null && v.reste >= 0 && v.reste <= n) mettre('loyers', `${x.bail}_${v.mois}_v${n}`, `Visale : déclare l’impayé ${du(v.mois)} avant ${le(v.fin)}`, ou);
    }
  }
  if (droit.comptes === 2) for (const [i, c] of Object.entries(V.comptes)) { if (c.ferme || !V.vus[i]) continue; const n = Math.floor((K.num(d) - K.num(V.vus[i])) / VIEUX); if (n > 0) mettre('comptes', `${i}_${V.vus[i]}_${n}`, `${V.banques[c.banque]?.nom || ''} ${c.nom}`.trim(), 'compte/' + i); }
  if (droit.projets) {
    for (const [i, e] of Object.entries(V.etapes)) { const p = V.projets[e.projet], n = K.num(e.date) - K.num(d); if (p) for (const q of [1, 0]) if (n >= 0 && n <= q) mettre('projets', `${i}_${e.date}_${q}`, `${e.titre}, ${dans(n)} (${p.nom})`, 'projet/' + e.projet); }
    for (const [i, p] of Object.entries(V.projets)) { const n = p.voulu ? K.num(p.voulu) - K.num(d) : -1; for (const q of [30, 0]) if (n >= 0 && n <= q) mettre('projets', `${i}_${p.voulu}_${q}`, `${p.nom} : c’est ${n ? `prévu ${le(p.voulu)}` : 'le jour prévu'}`, 'projet/' + i); }
  }
  return r;
}
const TITRE = { rappels: n => n > 1 ? `${n} rappels` : 'Rappel', loyers: n => n > 1 ? `${n} choses à voir pour tes loyers` : 'Loyer à vérifier', biens: () => 'Tes locations', comptes: n => n > 1 ? `${n} soldes à mettre à jour` : 'Solde à mettre à jour', projets: () => 'Tes projets' };
// Une notification par sorte et par jour. date et heure : maintenant, sur ce téléphone.
// Un pas par jour : sur un gros fichier, la page peut respirer entre deux.
function* pas(V, date, heure, choix) {
  const quand = choix.heure || '09:00', r = []; let avant = jour(V, K.plus(date, -1));
  for (let n = 0; n <= DUREE && r.length < MAX; n++) {
    const d = K.plus(date, n), l = jour(V, d), neufs = {}; for (const [cle, x] of l) if (!avant.has(cle) && choix.sans?.[x.sorte] !== true) (neufs[`${x.sorte}|${x.heure || quand}`] ||= []).push(x); avant = l; yield;
    for (const [k, x] of Object.entries(neufs).sort((a, b) => a[0].split('|')[1] < b[0].split('|')[1] ? -1 : 1)) { const [sorte, a] = k.split('|'); if (!n && heure >= a) continue; /* l'heure est passée */ const lignes = [...new Set(x.map(y => y.texte))], ous = new Set(x.map(y => y.ou)); r.push({ id: `${sorte}_${d}${a === quand ? '' : '_' + a.replace(':', '')}`, jour: d, heure: a, sorte, titre: choix.discret ? 'Aurum' : TITRE[sorte](lignes.length), texte: choix.discret ? 'Il y a quelque chose à voir.' : lignes.slice(0, 6).join('\n') + (lignes.length > 6 ? `\nEt ${lignes.length - 6} de plus` : ''), ou: ous.size === 1 ? [...ous][0] : { rappels: 'rappels', loyers: 'immobilier', biens: 'immobilier', comptes: 'comptes', projets: 'projets' }[sorte] }); }
  }
  return r;
}
const prevoir = (...x) => { const g = pas(...x); for (;;) { const r = g.next(); if (r.done) return r.value; } };
// Dernier solde connu de chaque compte. Une valeur calculée par Aurum (intérêts) ne compte pas, et une crypto a son prix en direct.
const vus = (comptes, releves) => { const r = {}; for (const x of Object.values(releves)) if (!x.auto && !(r[x.compte] > x.date)) r[x.compte] = x.date; for (const [i, c] of Object.entries(comptes)) if (c.type === 'crypto') delete r[i]; else if (c.importe > (r[i] || '')) r[i] = c.importe; return r; };
module.exports = { SORTES, prevoir, pas, vus };
