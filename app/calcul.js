// Aurum — moteur de calcul. Aucune écriture, aucun affichage : que des fonctions pures, testées dans tests/.
// Toutes les dates sont des chaînes 'AAAA-MM-JJ'. Tous les montants d'opérations sont positifs : c'est le type qui donne le sens.
(function (racine) {
  const J = 86400000;
  const num = d => Date.parse(d + 'T00:00:00Z') / J;
  const iso = n => new Date(n * J).toISOString().slice(0, 10);
  const plus = (d, n) => iso(num(d) + n);
  const finMois = m => { const [a, b] = m.split('-').map(Number); return new Date(Date.UTC(a, b, 0)).toISOString().slice(0, 10); };
  const moisPlus = (m, n) => { const [a, b] = m.split('-').map(Number); return new Date(Date.UTC(a, b - 1 + n, 1)).toISOString().slice(0, 7); };
  // Même jour, n mois plus tard (le 31 devient le dernier jour du mois).
  const datePlusMois = (d, n) => { const f = finMois(moisPlus(d.slice(0, 7), n)); const j = d.slice(8); return f.slice(0, 8) + (j > f.slice(8) ? f.slice(8) : j); };
  const aujourdhui = (tz) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}`;
  };
  // Les cryptos se comptent en quantité : le compte a pour devise le code du jeton, et son prix est un taux de change comme un autre.
  const CRYPTOS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX', 'LINK', 'DOT', 'LTC', 'TRX', 'POL', 'USDT', 'USDC'];
  const arr = (n, k = 2) => { const p = 10 ** k; return Math.sign(n) * Math.round((Math.abs(n) + Number.EPSILON) * p) / p; };

  // ---------- Taux de change : table { 'AAAA-MM-JJ': { AUD: 0.61 } }, 1 unité = x EUR ----------
  const memo = new WeakMap();
  function change(table, devise, date) {
    if (devise === 'EUR') return { taux: 1, date };
    let m = memo.get(table); if (!m) memo.set(table, m = new Map());
    const k = devise + date; if (!m.has(k)) m.set(k, chercherChange(table, devise, date));
    return m.get(k);
  }
  function chercherChange(table, devise, date) {
    let avant = null, apres = null;
    for (const d in table) {
      if (!(table[d][devise] > 0)) continue;
      if (d <= date) { if (!avant || d > avant) avant = d; } else if (!apres || d < apres) apres = d;
    }
    const d = avant || apres;
    return d ? { taux: table[d][devise], date: d } : null;
  }
  // Convertit d'une devise à l'autre. null si le taux manque : on n'invente jamais un taux.
  function convertir(table, montant, de, vers, date) {
    if (de === vers) return montant;
    const a = change(table, de, date), b = change(table, vers, date);
    return a && b ? montant * a.taux / b.taux : null;
  }

  // ---------- Soldes ----------
  // releves : [{date, solde}] triés. Le solde d'un jour est le dernier relevé connu.
  function soldeAu(compte, releves, date) {
    let r = null;
    for (const x of releves) { if (x.date <= date) r = x; else break; }
    if (r) return { solde: r.solde, date: r.date };
    if (compte.ouvert && date < compte.ouvert) return { solde: 0, date: compte.ouvert };
    return null; // inconnu : on ne suppose rien
  }
  function indexerSoldes(soldes) {
    const m = {};
    for (const s of soldes) (m[s.compte] = m[s.compte] || []).push(s);
    for (const k in m) m[k].sort((a, b) => a.date < b.date ? -1 : 1);
    return m;
  }
  function total(comptes, idx, table, date, devise) {
    let t = 0; const manque = [], sansTaux = [];
    for (const c of comptes) {
      const s = soldeAu(c, idx[c.id] || [], date);
      if (!s) { manque.push(c.id); continue; }
      const v = convertir(table, s.solde, c.devise, devise, date);
      if (v == null) { sansTaux.push(c.id); continue; }
      t += v;
    }
    return { total: t, manque, sansTaux };
  }
  // Premier jour où tous les comptes sont connus : en dessous, une « évolution » mélangerait argent gagné et comptes ajoutés.
  // Ouvert depuis longtemps mais suivi depuis peu : son solde d'avant est inconnu, ce n'est pas zéro.
  const suiviDesOuverture = (c, r) => !!c.ouvert && num(r[0].date) - num(c.ouvert) <= 31;
  const debutConnu = (c, r) => r && r.length ? suiviDesOuverture(c, r) && c.ouvert < r[0].date ? c.ouvert : r[0].date : null;
  function debutComparable(comptes, idx) {
    let d = null;
    for (const c of comptes) {
      const r = idx[c.id]; if (!r || !r.length || suiviDesOuverture(c, r)) continue;
      if (!d || r[0].date > d) d = r[0].date;
    }
    return d;
  }
  // Écart depuis « de », en ne comparant que des jours où tous les comptes sont connus. null s'il n'y a rien à comparer.
  function evolution(comptes, idx, table, de, a, devise) {
    const manque = x => total(comptes, idx, table, x, devise).manque.filter(i => (idx[i] || []).length), deb = debutComparable(comptes, idx);
    let d = deb && deb > de ? deb : de; const m = manque(d); if (m.length) d = m.map(i => idx[i][0].date).sort().pop(); if (d >= a) return null;
    const x = total(comptes, idx, table, d, devise).total, y = total(comptes, idx, table, a, devise).total; return { v: y - x, p: x > 0 ? (y - x) / x * 100 : null, d };
  }
  function serie(comptes, idx, table, de, a, devise) {
    const n0 = num(de), n1 = num(a), pas = Math.max(1, Math.ceil((n1 - n0) / 500)), out = [];
    for (let n = n0; n <= n1; n += pas) out.push({ d: iso(n), v: total(comptes, idx, table, iso(n), devise).total });
    if (out.length && out[out.length - 1].d !== a) out.push({ d: a, v: total(comptes, idx, table, a, devise).total });
    return out;
  }

  // ---------- Taux d'intérêt ----------
  // taux : {modele:'simple', annuel} ou {modele:'westpac-life', base, bonus, extra, plafondExtra}. En pourcentage par an.
  function interetAnnuel(taux, solde, cas) {
    if (!taux || solde <= 0) return 0;
    if (taux.modele === 'westpac-life') {
      let r = solde * taux.base;
      if (cas === 'bonus' || cas === 'complet') r += solde * taux.bonus;
      if (cas === 'complet') r += Math.min(solde, taux.plafondExtra) * taux.extra;
      return r / 100;
    }
    return solde * (taux.annuel || 0) / 100;
  }

  // ---------- Prêts ----------
  // pret : { capital, taux (% par an), mois (durée), debut, mensualite (facultative, sans assurance), assurance (par mois) }. Première échéance un mois après debut.
  function mensualite(capital, taux, mois) { const r = taux / 1200; return !(mois > 0) ? 0 : r ? capital * r / (1 - (1 + r) ** -mois) : capital / mois; }
  // Une mensualité arrondie au centime laisse quelques centimes à la fin : la banque les solde avec la dernière échéance.
  const reliquat = (p, m) => Math.min(p.mois * .02, m * .1);
  const mensPret = p => p.mensualite || mensualite(p.capital, p.taux, p.mois);
  // Rejoue le prêt échéance par échéance. Un vrai relevé (solde négatif) remplace le calcul à sa date, puis le calcul repart de lui.
  function rejouerPret(pret, reels, jusqua) {
    const m = mensPret(pret), r = pret.taux / 1200, R = reels.filter(x => x.date >= pret.debut), out = []; let du = pret.capital, k = 0, interets = 0;
    const poser = (date, x) => out.push(x ? { ...x } : { date, solde: 0 - arr(du), calcule: true });
    if (pret.debut > jusqua) return { releves: [], du: 0, interets: 0, fin: null };
    if (!(R[0] && R[0].date === pret.debut)) poser(pret.debut);
    let fin = null; for (let i = 1; i <= 1200; i++) {
      const d = datePlusMois(pret.debut, i);
      while (k < R.length && R[k].date < d && R[k].date <= jusqua) { du = Math.max(0, -R[k].solde); poser(null, R[k++]); }
      if (d > jusqua || du < .005) { if (du < .005) fin = out[out.length - 1].date; break; }
      const g = du * r, paye = Math.min(m, du + g); du += g - paye; if (du < reliquat(pret, m)) du = 0; interets += g;
      if (k < R.length && R[k].date === d) { du = Math.max(0, -R[k].solde); poser(null, R[k++]); } else poser(d);
    }
    while (k < R.length && R[k].date <= jusqua) { du = Math.max(0, -R[k].solde); poser(null, R[k++]); }
    return { releves: out, du, interets, fin };
  }
  const relevesPret = (pret, reels, date) => rejouerPret(pret, reels, date).releves;
  function etatPret(pret, reels, date, plus = 0) { // plus : ce que tu rembourserais en plus chaque mois à partir de maintenant
    const a = rejouerPret(pret, reels.filter(x => !x.calcule && x.date <= date), date), m = mensPret(pret) + plus, r = pret.taux / 1200; let du = date < pret.debut ? pret.capital : a.du, reste = 0, n = 0, fin = a.fin;
    const base = Math.max(0, (+date.slice(0, 4) - +pret.debut.slice(0, 4)) * 12 + +date.slice(5, 7) - +pret.debut.slice(5, 7) - 1); let i = base; while (datePlusMois(pret.debut, i) <= date || i < 1) i++;
    while (du >= .005 && n < 1200) { const g = du * r; if (g >= m) return { du: a.du, mensualite: m, interetsPayes: a.interets, interetsRestants: null, fin: null, echeances: null }; reste += g; du = du + g - m; if (du < reliquat(pret, m)) du = 0; fin = datePlusMois(pret.debut, i + n); n++; }
    return { du: date < pret.debut ? 0 : a.du, mensualite: m, interetsPayes: a.interets, interetsRestants: reste, fin, echeances: n };
  }

  // ---------- Parts immobilières ----------
  // bien : { compte, nom, parts, prixAchat, prixPart (sinon prixAchat), rendement (% annoncé), termine }
  function parts(biens) {
    const l = biens.filter(b => !b.termine), v = b => b.parts * (b.prixPart ?? b.prixAchat), valeur = l.reduce((t, b) => t + v(b), 0), investi = l.reduce((t, b) => t + b.parts * b.prixAchat, 0), avec = l.filter(b => b.rendement != null), pi = avec.reduce((t, b) => t + b.parts * b.prixAchat, 0);
    return { valeur: arr(valeur), investi: arr(investi), rendement: pi ? avec.reduce((t, b) => t + b.parts * b.prixAchat * b.rendement, 0) / pi : null };
  }
  // Au-delà de ce nombre de jours, le dernier solde d'un compte mérite un rappel. null : jamais (un prêt se calcule tout seul).
  const delaiNouvelles = c => c.pret ? null : c.classe === 'immobilier' ? 180 : c.classe === 'crypto' ? 120 : 35;

  // ---------- Prévisions ----------
  // parts : [{solde, taux, cas, force, impot, capitalisation, fx, recoit}]. force = taux annuel choisi à la main.
  // Intérêts calculés chaque mois, versés chaque mois (ou en fin d'année), versement en fin de mois : estimation prudente.
  // Sans versement, le bonus Westpac Life saute : c'est la règle du compte, et c'est tout l'intérêt de la comparaison.
  function projeter(parts, { debut, mois, versement = 0, net = false }) {
    const p = parts.map(x => ({ ...x, s: x.solde, couru: 0 }));
    const pts = [{ d: debut, v: p.reduce((t, x) => t + x.s * x.fx, 0), verse: 0, interets: 0 }];
    let verse = 0, interets = 0;
    for (let i = 1; i <= mois; i++) {
      const d = datePlusMois(debut, i);
      for (const x of p) {
        if (x.pret) { const g = -Math.min(0, x.s) * x.pret.taux / 1200; const m = mensPret(x.pret); x.s = x.s - g + m; if (x.s > -reliquat(x.pret, m)) x.s = 0; continue; } // la dette fond, payée par tes revenus
        const nourri = x.recoit && versement > 0;
        let an;
        if (x.taux && x.taux.modele === 'westpac-life' && !nourri) an = interetAnnuel(x.taux, x.s, 'base');
        else if (x.force != null) an = Math.max(0, x.s) * x.force / 100;
        else an = interetAnnuel(x.taux, x.s, x.cas || 'bonus');
        const g = an / 12 * (net ? 1 - (x.impot || 0) / 100 : 1);
        interets += g * x.fx;
        if (x.capitalisation === 'annuelle') { x.couru += g; if (d.slice(5, 7) === '01') { x.s += x.couru; x.couru = 0; } }
        else x.s += g;
        if (nourri) { x.s += versement; verse += versement * x.fx; }
      }
      pts.push({ d, v: p.reduce((t, x) => t + (x.s + x.couru) * x.fx, 0), verse, interets });
    }
    return pts;
  }
  function valeurAu(pts, date) {
    if (!pts.length || date < pts[0].d || date > pts[pts.length - 1].d) return null;
    for (let i = 1; i < pts.length; i++) if (date <= pts[i].d) {
      const a = pts[i - 1], b = pts[i], k = (num(date) - num(a.d)) / (num(b.d) - num(a.d) || 1);
      return a.v + (b.v - a.v) * k;
    }
    return pts[0].v;
  }
  // « Quand est-ce que j'atteins X ? » → {date}, {deja:true} ou null si ce n'est pas atteint en 100 ans.
  function quand(parts, cible, opt) {
    const pts = projeter(parts, { ...opt, mois: 1200 });
    if (pts[0].v >= cible) return { deja: true, date: opt.debut };
    for (let i = 1; i < pts.length; i++) if (pts[i].v >= cible) {
      const a = pts[i - 1], b = pts[i];
      return { date: iso(Math.ceil(num(a.d) + (num(b.d) - num(a.d)) * (cible - a.v) / (b.v - a.v))) };
    }
    return null;
  }

  // ---------- Calendrier bancaire de Sydney ----------
  function paques(a) {
    const g = a % 19, c = a / 100 | 0, h = (c - (c / 4 | 0) - ((8 * c + 13) / 25 | 0) + 19 * g + 15) % 30, i = h - (h / 28 | 0) * (1 - (29 / (h + 1) | 0) * ((21 - g) / 11 | 0));
    const j = (a + (a / 4 | 0) + i + 2 - c + (c / 4 | 0)) % 7, l = i - j, m = 3 + ((l + 40) / 44 | 0);
    return `${a}-0${m}-${String(l + 28 - 31 * (m / 4 | 0)).padStart(2, '0')}`;
  }
  const js = d => (num(d) + 4) % 7; // 0 = dimanche
  function feries(a) {
    const nieme = (m, k) => { let d = `${a}-${m}-01`; while (js(d) !== 1) d = plus(d, 1); return plus(d, 7 * (k - 1)); };
    const lundi = d => js(d) === 6 ? plus(d, 2) : js(d) === 0 ? plus(d, 1) : d;
    const p = paques(a), noel = js(`${a}-12-25`);
    const f = new Set([lundi(`${a}-01-01`), lundi(`${a}-01-26`), plus(p, -2), plus(p, 1), `${a}-04-25`, nieme('06', 2), nieme('10', 1), `${a}-12-25`, `${a}-12-26`]);
    if (noel === 5) f.add(`${a}-12-28`);                               // 26 un samedi
    if (noel === 6) { f.add(`${a}-12-27`); f.add(`${a}-12-28`); }      // 25 samedi, 26 dimanche
    if (noel === 0) f.add(`${a}-12-27`);                               // 25 dimanche
    return f;
  }
  const ouvre = d => js(d) !== 0 && js(d) !== 6 && !feries(+d.slice(0, 4)).has(d);
  function ouvreAvant(d) { do d = plus(d, -1); while (!ouvre(d)); return d; }
  function dernierOuvre(m) { let d = finMois(m); while (!ouvre(d)) d = plus(d, -1); return d; }

  // ---------- Westpac Life : le bonus du mois ----------
  // Le mois bancaire va du lendemain du dernier jour ouvré du mois d'avant au dernier jour ouvré du mois.
  function moisWestpac(date) {
    let m = date.slice(0, 7);
    if (date > dernierOuvre(m)) m = moisPlus(m, 1);
    const fin = dernierOuvre(m), debut = plus(dernierOuvre(moisPlus(m, -1)), 1), limiteAchats = ouvreAvant(fin);
    return { mois: m, debut, fin, limiteAchats, debutAchats: plus(ouvreAvant(dernierOuvre(moisPlus(m, -1))), 1) };
  }
  function bonusWestpac({ compte, releves, operations, suivi, date }) {
    const w = moisWestpac(date), t = { base: 0, bonus: 0, extra: 0, plafondExtra: 0, ...compte.taux }, entree = o => (o.type === 'virement' ? o.vers === compte.id : o.compte === compte.id && ['depot', 'revenu', 'remboursement', 'loyer'].includes(o.type));
    const auto = { depot: operations.some(o => entree(o) && o.date >= w.debut && o.date <= w.fin && o.date <= date),
      achats: operations.filter(o => o.type === 'depense' && o.compte === compte.carteLiee && o.moyen !== 'autre' && o.date >= w.debutAchats && o.date <= w.limiteAchats && o.date <= date).length };
    const depot = suivi && suivi.depot != null ? suivi.depot : auto.depot;
    const achats = suivi && suivi.achats != null ? suivi.achats : auto.achats;
    const ref = soldeAu(compte, releves, plus(w.debut, -1)), act = soldeAu(compte, releves, date);
    const solde = act ? act.solde : 0, hausse = ref && act ? solde > ref.solde : null;
    const bonus = depot && hausse === true, requis = t.achatsRequis || 20, extra = achats >= requis;
    const jours = +finMois(w.mois).slice(8), ann = new Date(Date.UTC(+w.mois.slice(0, 4), 1, 29)).getUTCMonth() === 1 ? 366 : 365;
    const gain = cas => interetAnnuel(t, solde, cas) * jours / ann;
    // L'extra Spend&Save se cumule avec la base, que le bonus de croissance soit gagné ou non.
    const gExtra = gain('complet') - gain('bonus');
    return { ...w, depot, achats, requis, solde, soldeRef: ref ? ref.solde : null, dateRef: ref ? ref.date : null, jourRef: plus(w.debut, -1), refSure: !!ref && ref.date >= plus(w.debut, -1), dateSolde: act ? act.date : null, hausse, bonus, extra,
      manuel: { depot: !!(suivi && suivi.depot != null), achats: !!(suivi && suivi.achats != null) },
      gains: { base: gain('base'), bonus: gain('bonus'), complet: gain('complet') }, enCours: gain(bonus ? 'bonus' : 'base') + (extra ? gExtra : 0),
      joursRestants: num(w.fin) - num(date), joursAchats: num(w.limiteAchats) - num(date) };
  }

  // ---------- Projets ----------
  const dansProjet = (p, o) => {
    if (o.projet) return o.projet === p.id;
    return (p.regles || []).some(r => r.compte === o.compte && (!r.depuis || o.date >= r.depuis) && (!r.jusqua || o.date <= r.jusqua));
  };
  // Un projet à financer : une idée, ou un appartement pas encore acheté.
  const aFinancer = p => p.type === 'idee' || p.type === 'appartement' && !(p.achat && p.achat.fait);
  const POSTES = { prix: 'Prix d’achat', notaire: 'Frais de notaire' };
  function bilanProjet(p, operations, previsions, table) {
    const ops = operations.filter(o => (o.type === 'depense' || o.type === 'remboursement') && dansProjet(p, o));
    const cats = {}; let reel = 0, prevu = 0; const sansTaux = [];
    const cat = id => cats[id] = cats[id] || { id, nom: (p.categories && p.categories[id] && p.categories[id].nom) || (id === 'autre' ? 'À classer' : p.type === 'appartement' && POSTES[id] || id), budget: (p.categories && p.categories[id] && p.categories[id].budget) || 0, reel: 0, prevu: 0, n: 0 };
    for (const id in p.categories || {}) cat(id);
    for (const o of ops) {
      const v = convertir(table, o.montant, o.devise, p.devise, o.date);
      if (v == null) { sansTaux.push(o.id); continue; }
      const s = o.type === 'remboursement' ? -v : v, c = cat(o.categorie || 'autre'); c.reel += s; c.n++; reel += s;
    }
    const lignes = previsions.filter(x => x.projet === p.id);
    for (const l of lignes) {
      if (l.payee) continue; // déjà comptée dans les dépenses réelles
      const v = convertir(table, l.montant, l.devise, p.devise, '9999-12-31');
      if (v == null) { sansTaux.push(l.id); continue; }
      cat(l.categorie || 'autre').prevu += v; prevu += v;
    }
    if (p.type === 'appartement' && p.achat && !p.achat.fait) for (const [id, v] of [['prix', p.achat.prix || 0], ['notaire', (p.achat.prix || 0) * (p.achat.notairePct || 0) / 100]]) { const c = cat(id), r = Math.max(0, v - c.reel - c.prevu); c.prevu += r; prevu += r; }
    // Une fois acheté, le prix et le notaire enregistrés comme dépenses se comparent à ce qui était prévu, pas au budget des travaux.
    if (p.type === 'appartement' && p.achat && p.achat.fait) for (const [id, v] of [['prix', p.achat.prix || 0], ['notaire', (p.achat.prix || 0) * (p.achat.notairePct || 0) / 100]]) if (cats[id] && cats[id].reel && !cats[id].budget) cats[id].budget = v;
    return { ops, lignes, cats: Object.values(cats), reel, prevu, sansTaux, budget: p.budget || (p.type === 'appartement' ? Object.values(cats).reduce((t, c) => t + c.budget, 0) : 0) };
  }
  function financement(p, bilan, date) {
    // Appartement : une pièce coûte son budget tant que ses dépenses ne le dépassent pas, et la banque prête une partie.
    const ap = p.type === 'appartement', cout = ap ? bilan.cats.reduce((t, c) => t + Math.max(c.budget, c.reel + c.prevu), 0) : bilan.reel + bilan.prevu, but = ap ? p.achat && p.achat.prix > 0 ? cout : 0 : Math.max(p.budget || 0, cout), emprunt = ap && p.achat ? Math.min(but, p.achat.emprunt || 0) : 0, apport = but - emprunt, pret = (p.epargne || 0) + bilan.reel, manque = Math.max(0, apport - pret);
    if (!but) return { but, apport, emprunt, manque: 0, part: 0, date: null };
    const n = p.versementMensuel > 0 ? Math.ceil(arr(manque / p.versementMensuel, 6)) : null;
    return { but, apport, emprunt, manque, part: apport > 0 ? Math.max(0, Math.min(1, pret / apport)) : 1, mois: n, date: manque === 0 ? date : n != null && n <= 1200 ? datePlusMois(date, n) : null };
  }

  // Ce que coûte l'achat une fois signé. Tout est estimé : le notaire et la banque donnent les vrais chiffres.
  function achat(p, f) {
    const a = p.achat || {}, mois = (a.dureeAns || 0) * 12, m = mensualite(f.emprunt, a.tauxPret || 0, mois), loyer = a.loyer || 0, charges = a.charges || 0;
    return { mensualite: m, coutCredit: mois ? Math.max(0, m * mois - f.emprunt) : 0, brut: loyer && f.but ? loyer * 1200 / f.but : null, net: loyer && f.but ? (loyer - charges) * 1200 / f.but : null, parMois: loyer ? loyer - charges - m : null };
  }

  // ---------- Identifiants ----------
  const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24).replace(/-+$/, '') || 'x';
  function idOperation(o, existe = () => false) {
    const b = `${o.date}_${o.compte}_${Math.round(o.montant * (CRYPTOS.includes(o.devise) ? 1e8 : 100))}_${slug(o.libelle)}`; let id = b, n = 2;
    while (existe(id)) id = `${b}-${n++}`;
    return id;
  }
  const PALIERS = [100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1e6, 2e6, 5e6, 1e7, 1.5e7, 2e7, 5e7, 1e8, 1e9];
  const palier = v => PALIERS.find(p => p > v + 0.005) || null;

  const C = { CRYPTOS, mensualite, mensPret, relevesPret, etatPret, parts, delaiNouvelles, aFinancer, POSTES, achat, num, iso, plus, finMois, moisPlus, datePlusMois, aujourdhui, arr, change, convertir, soldeAu, indexerSoldes, total, debutComparable, debutConnu, evolution, serie, interetAnnuel, projeter, valeurAu, quand, paques, feries, ouvre, dernierOuvre, ouvreAvant, moisWestpac, bonusWestpac, dansProjet, bilanProjet, financement, slug, idOperation, palier };
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else racine.Calcul = C;
})(typeof self !== 'undefined' ? self : this);
