// Calculs purs, partagés entre le programme et l'écran. Aucun accès au disque ni au réseau.
(function (racine, fabrique) { if (typeof module === 'object' && module.exports) module.exports = fabrique(); else racine.Calcul = fabrique(); })(typeof self !== 'undefined' ? self : this, function () {
  const J = 864e5;
  const MONNAIES = { EUR: ['Euro', '€'], AUD: ['Dollar australien', '$'], USD: ['Dollar américain', '$'], GBP: ['Livre sterling', '£'], CHF: ['Franc suisse', 'CHF'], CAD: ['Dollar canadien', '$'], NZD: ['Dollar néo-zélandais', '$'], JPY: ['Yen', '¥'], SGD: ['Dollar de Singapour', '$'], HKD: ['Dollar de Hong Kong', '$'], THB: ['Baht thaïlandais', '฿'], IDR: ['Roupie indonésienne', 'Rp'], INR: ['Roupie indienne', '₹'], CNY: ['Yuan', '¥'], KRW: ['Won sud-coréen', '₩'], MAD: ['Dirham marocain', 'MAD'], PLN: ['Zloty', 'zł'], SEK: ['Couronne suédoise', 'kr'], NOK: ['Couronne norvégienne', 'kr'], DKK: ['Couronne danoise', 'kr'], BRL: ['Réal brésilien', 'R$'], MXN: ['Peso mexicain', '$'], ZAR: ['Rand sud-africain', 'R'], AED: ['Dirham des Émirats', 'AED'], TRY: ['Livre turque', '₺'] };
  const CRYPTOS = { BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', XRP: 'XRP', ADA: 'Cardano', DOGE: 'Dogecoin', LTC: 'Litecoin', DOT: 'Polkadot', LINK: 'Chainlink', AVAX: 'Avalanche', USDC: 'USD Coin', USDT: 'Tether' };
  const TYPES = { courant: 'Compte courant', epargne: 'Épargne', placement: 'Placement', crypto: 'Crypto', autre: 'Autre' };

  const COULEURS = ['#1f6f5c', '#c8102e', '#1f63e0', '#e07a1f', '#6b5bd2', '#0f7c90', '#a63a79', '#4b5b73'];

  const num = d => Date.parse(d + 'T00:00:00Z') / J;
  const iso = n => new Date(Math.round(n) * J).toISOString().slice(0, 10);
  const plus = (d, jours) => iso(num(d) + jours);
  const jourLocal = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const estDate = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(num(d)) && iso(num(d)) === d;
  function plusMois(d, m) { const [a, b, c] = d.split('-').map(Number), t = a * 12 + b - 1 + m, y = Math.floor(t / 12), k = t % 12, fin = new Date(Date.UTC(y, k + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, k, Math.min(c, fin))).toISOString().slice(0, 10); }

  const nu = s => String(s ?? '').replace(/[\s\u00a0\u202f'’]/g, '').replace(/−/g, '-').replace(/^([+-]?)(A\$|[€$£])/, '$1').replace(/(€|\$|£|[A-Za-z]{3,4})$/, ''); // sans espaces ni symbole
  // Lit « 1 234,56 », « 1234.56 », « 1.234,56 », « 1,234.56 ». Renvoie null si ce n'est pas un nombre sûr.
  function lireNombre(s) {
    if (typeof s === 'number') return Number.isFinite(s) ? s : null;
    let t = nu(s);
    if (!/^[+-]?[\d.,]*\d[\d.,]*$/.test(t)) return null;
    const v = t.lastIndexOf(','), p = t.lastIndexOf('.');
    if (v >= 0 && p >= 0) { const dec = v > p ? ',' : '.', mil = dec === ',' ? '.' : ','; if (t.split(dec).length > 2) return null; const [ent, fr] = t.split(dec); if (!/^[+-]?\d{1,3}$/.test(ent.split(mil)[0]) || ent.split(mil).slice(1).some(x => x.length !== 3) || fr.includes(mil)) return null; t = ent.split(mil).join('') + '.' + fr; }
    else if (v >= 0) { if (t.split(',').length > 2) return null; t = t.replace(',', '.'); }
    else if (t.split('.').length > 2) { const g = t.split('.'); if (g.slice(1).some(x => x.length !== 3)) return null; t = g.join(''); }
    const n = Number(t); return Number.isFinite(n) ? n : null;
  }

  // « 11,240 » ou « 10.000 » : onze mille ou onze ? Pour une somme d'argent, on demande.
  const ambigu = s => /^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(nu(s));
  const precise = s => { const [a, b] = String(s).replace(/−/g, '-').replace(/[^\d.,-]/g, '').split(/[.,]/); return `« ${s} » peut se lire de deux façons. Écris ${a}${b} ou ${a},${b.slice(0, 2)}.`; };
  const ecrit = v => { const s = String(v); return (/e-/.test(s) ? v.toFixed(12).replace(/\.?0+$/, '') : s).replace('.', ','); };

  // cours : { '2026-12-24': { AUD: 1.65, BTC: 0.0000116 } }, en unités pour 1 euro.
  function Cours(cours) {
    const par = {};
    for (const d of Object.keys(cours).sort()) for (const [k, v] of Object.entries(cours[d])) if (v > 0) (par[k] ||= []).push([d, v]);
    const lire = (code, date) => { // dernier cours connu à cette date, sinon le premier d'après s'il est tout proche
      if (code === 'EUR') return { v: 1, date }; const l = par[code]; if (!l) return null;
      let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m][0] <= date) a = m + 1; else b = m; }
      const p = l[Math.max(0, a - 1)]; if (!a && num(p[0]) - num(date) > 7) return null; return { v: p[1], date: p[0] };
    };
    return { lire, convertir(montant, de, vers, date) { if (de === vers) return montant; const x = lire(de, date), y = lire(vers, date); return x && y ? montant / x.v * y.v : null; } };
  }

  // Soldes d'un compte triés par date : [{ d, v }]
  const historique = (releves, compte) => Object.values(releves).filter(r => r.compte === compte).map(r => ({ d: r.date, v: r.montant })).sort((a, b) => a.d < b.d ? -1 : 1);
  const soldeA = (h, date) => { let r = null; for (const p of h) { if (p.d > date) break; r = p; } return r; };

  // Compte suivi par relevés : ce qu'il a rapporté est ce que la banque a appelé intérêts, le reste du solde est de l'argent mis. null : pas concerné. lu faux : relevé importé avant que les intérêts soient lus.
  function interets(c, releves, compte, solde) {
    if (!c.importe || CRYPTOS[c.devise] || !['courant', 'epargne'].includes(c.type) || c.ferme) return null; if (!c.interets) return { lu: false };
    const recus = Object.values(releves).reduce((t, r) => r.compte === compte ? t + Math.round((r.interet || 0) * 100) : t, 0) / 100; return { lu: true, recus, mis: Math.round((solde - recus) * 100) / 100, depuis: c.interets };
  }
  // Total jour par jour. v : total connu ce jour-là. c : variation cumulée, sans compter comme un gain l'arrivée d'un compte que l'on vient d'ajouter.
  function total(comptes, releves, cours, devise, aujourdhui) {
    const C = Cours(cours), par = {}, manque = new Set(); let partiel = null;
    for (const r of Object.values(releves)) if (r.date <= aujourdhui) (par[r.compte] ||= []).push({ d: r.date, v: r.montant });
    const L = Object.keys(comptes).filter(k => par[k]).map(k => ({ id: k, dev: comptes[k].devise, h: par[k].sort((a, b) => a.d < b.d ? -1 : 1) }));
    for (const x of L) { const f = comptes[x.id].ferme; if (f && f <= aujourdhui) x.h = [...x.h.filter(p => p.d < f), { d: f, v: 0 }]; } // fermé : plus rien à partir de cette date
    if (!L.length) return { serie: [], manque: [], partiel: null, parCompte: {} };
    const debut = L.reduce((m, x) => x.h[0].d < m ? x.h[0].d : m, aujourdhui), jours = new Set([aujourdhui]);
    for (const x of L) for (const p of x.h) jours.add(p.d);
    if (L.some(x => x.dev !== devise)) for (const d of Object.keys(cours)) if (d >= debut && d <= aujourdhui) jours.add(d);
    const base = {}, parCompte = {}, pos = L.map(() => 0);
    const serie = [...jours].sort().map(d => {
      let v = 0, c = 0, vus = 0, trous = 0; manque.clear();
      L.forEach((x, i) => {
        while (pos[i] < x.h.length && x.h[pos[i]].d <= d) pos[i]++;
        if (!pos[i]) return; const e = C.convertir(x.h[pos[i] - 1].v, x.dev, devise, d);
        if (e === null) { manque.add(x.id); trous++; return; } vus++;
        if (!(x.id in base)) { const p = cours[d]?.['=' + x.id]; base[x.id] = comptes[x.id].vire ? 0 : p > 0 ? e * C.lire(x.dev, d).v / p : e; } // « =compte » : prix de la crypto au moment où elle a été notée ; sans lui, le gain resterait à zéro toute la première journée
        v += e; c += e - base[x.id]; parCompte[x.id] = e;
      });
      if (trous && d !== aujourdhui) partiel = d; return vus || d === aujourdhui ? { d, v, c } : null;
    }).filter(Boolean);
    return { serie, manque: [...manque], partiel: manque.size ? null : partiel, parCompte };
  }
  // Ce qu'un bien pèse dans le patrimoine : (valeur du bien entier - crédit restant) x part détenue. Sans valeur notée, le prix d'achat sert de valeur, sauf pour une part : on ne sait pas si ce prix est celui du tout ou de la part.
  const netBien = b => { const v = b.valeur ?? ((b.part ?? 100) === 100 ? b.prix : undefined); return v === undefined ? null : (v - (b.dette || 0)) * (b.part ?? 100) / 100; };
  const vendu = (b, date) => b.vente !== undefined && b.dateVente <= date, present = (b, date) => !(b.dateAchat > date) && !vendu(b, date); // un bien vendu ne compte plus : l'argent est arrivé sur un compte
  function patrimoine(biens, cours, devise, date) { // biens achetés à cette date, dans la monnaie demandée
    const C = Cours(cours), r = { biens: 0, compte: 0, sansValeur: 0, sansCours: 0 };
    for (const b of Object.values(biens)) { if (!present(b, date)) continue; const n = netBien(b); if (n === null) { r.sansValeur++; continue; } const e = C.convertir(n, b.devise, devise, date); if (e === null) { r.sansCours++; continue; } r.biens += e; r.compte++; }
    return r;
  }
  const pointA = (serie, date) => { let r = serie[0]; for (const p of serie) { if (p.d > date) break; r = p; } return r; };

  // Tendance : pente médiane (Theil-Sen) des six derniers mois, une mesure par semaine. Un gros mouvement isolé ne la fait donc pas dérailler.
  function tendance(serie, datesSaisies, aujourdhui, jours = 90) {
    const MINI = 30, premiere = serie.length ? serie[0].d : aujourdhui, debut = plus(aujourdhui, -180) > premiere ? plus(aujourdhui, -180) : premiere;
    const duree = num(aujourdhui) - num(debut), saisies = new Set(datesSaisies.filter(d => d >= debut && d <= aujourdhui)).size;
    if (duree < MINI || saisies < 3) return { ok: false, joursRestants: Math.max(0, MINI - duree), saisiesRestantes: Math.max(0, 3 - saisies) };
    const pts = []; for (let t = num(aujourdhui); t >= num(debut); t -= 7) pts.push([t, pointA(serie, iso(t)).c]);
    // Un mouvement très au-dessus des autres (héritage, gros achat) ne dit rien de la suite : on l'enlève avant de mesurer la pente.
    const sauts = pts.slice(1).map((p, i) => pts[i][1] - p[1]), rang = sauts.map(Math.abs).sort((a, b) => b - a), g = sauts.findIndex(x => Math.abs(x) === rang[0]); if (sauts.length > 2 && rang[0] > 3 * rang[1]) for (let i = 0; i <= g; i++) pts[i][1] -= sauts[g];
    const pentes = []; for (let i = 0; i < pts.length; i++) for (let k = i + 1; k < pts.length; k++) if (pts[i][0] - pts[k][0] >= 21) pentes.push((pts[i][1] - pts[k][1]) / (pts[i][0] - pts[k][0]));
    pentes.sort((a, b) => a - b); const q = x => { const p = x * (pentes.length - 1), i = Math.floor(p); return pentes[i] + (pentes[Math.min(i + 1, pentes.length - 1)] - pentes[i]) * (p - i); };
    const v = serie[serie.length - 1].v, date = plusMois(aujourdhui, 3), n = num(date) - num(aujourdhui);
    return { ok: true, date, valeur: v + q(.5) * n, bas: v + q(.2) * n, haut: v + q(.8) * n, parMois: q(.5) * 30.44, depuis: debut };
  }

  // Mois écoulés entre deux dates, avec la fraction du mois entamé ; et l'inverse.
  const moisEntre = (a, b) => { let m = Math.max(0, Math.floor((num(b) - num(a)) / 31) - 1); while (plusMois(a, m + 1) <= b) m++; const x = num(plusMois(a, m)); return m + (num(b) - x) / (num(plusMois(a, m + 1)) - x); };
  const ajouterMois = (d, x) => { const m = Math.floor(x + 1e-9), a = plusMois(d, m); return plus(a, Math.max(0, Math.round((x - m) * (num(plusMois(d, m + 1)) - num(a))))); };
  // Où en est un projet. serie : [{ d, v, c }] ; v = argent de côté, c = ce qui a été ajouté (sans l'arrivée d'un compte que l'on vient de noter). Rythme moyen sur environ six mois, toujours entre deux vraies mesures.
  function objectif(serie, but, voulu, jour) {
    if (!serie.length) return { v: null }; const z = serie.at(-1), r = { v: z.v, d: z.d, part: but > 0 ? Math.max(0, z.v / but) : null, reste: but > 0 ? Math.max(0, but - z.v) : null, atteint: but > 0 && z.v >= but };
    const auj = jour > z.d ? jour : z.d; if (r.reste && voulu) { if (voulu > auj) r.ilFaut = r.reste / moisEntre(auj, voulu); else r.passee = true; }
    const avant = plusMois(z.d, -6), b = serie[0].d >= avant ? serie[0] : (d => ({ c: pointA(serie, d).c, d }))(serie.depart ? serie.depart(avant) : pointA(serie, avant).d); if (num(z.d) - num(b.d) < 14) return r;
    r.parMois = (z.c - b.c) / moisEntre(b.d, z.d); r.depuis = b.d; if (r.reste && r.parMois > .005) { const m = r.reste / r.parMois; if (m < 1200) { const d = ajouterMois(z.d, m); if (d > auj) r.date = d; else r.vieux = true; } } return r;
  }
  // Argent de côté d'un projet : tous les comptes, certains, ou des montants notés à la main. Les cours du jour servent pour toutes les dates : seul l'argent ajouté compte comme épargne, pas les variations de change.
  function deCote(p, pid, { comptes, releves, cours, epargnes }, date) {
    if (p.cote === 'main') return Object.values(epargnes).filter(e => e.projet === pid && e.date <= date).map(e => ({ d: e.date, v: e.montant, c: e.montant })).sort((a, b) => a.d < b.d ? -1 : 1);
    const pris = Object.fromEntries(Object.entries(comptes).filter(([k]) => p.cote !== 'comptes' || (p.comptes || []).includes(k))), L = Object.values(releves).filter(r => pris[r.compte] && r.date <= date), C = Cours(cours), fixe = { EUR: 1 };
    if (!L.length) return []; for (const c of [...Object.values(pris).map(x => x.devise), p.devise]) { const x = C.lire(c, date); if (x) fixe[c] = x.v; }
    const fin = Object.values(pris).reduce((m, c) => c.ferme && c.ferme <= date && c.ferme > m ? c.ferme : m, L.reduce((m, r) => r.date > m ? r.date : m, '')), T = total(pris, releves, { '1900-01-01': fixe }, p.devise, fin); const par = {}; for (const r of L) (par[r.compte] ||= []).push(r.date);
    // Un compte rarement noté : on remonte à sa mesure d'avant, sinon toute sa hausse semblerait dater des six derniers mois.
    const depart = d => Object.values(par).reduce((m, l) => { const a = l.filter(x => x <= d).sort().at(-1); return a && a < m && l.some(x => x > d) ? a : m; }, d); return Object.assign(T.serie, { manque: T.manque.length, depart });
  }
  // Ce qu'un bien a coûté et rapporté. Au départ -100 % : rien n'est encore rentré.
  function bilan(b, frais, recettes, date, baux = []) {
    const s = l => l.reduce((t, x) => t + x.montant, 0), f = s(frais), rentre = s(recettes), cout = (b.prix || 0) + f, v = vendu(b, date), total = rentre + (v ? b.vente : 0), taux = x => b.prix === undefined || !(cout > 0) ? null : (x - cout) / cout * 100;
    const valeur = b.valeur === undefined ? null : b.valeur * (b.part ?? 100) / 100;
    const ici = date.slice(0, 7), la = baux.filter(x => !(x.depart < date)), prochain = la.map(x => x.debut || '').sort()[0], loues = la.filter(x => !(x.debut > date) || x.debut === prochain).map(x => loyerDu(x, x.debut > date ? x.debut.slice(0, 7) : ici, true)), loyer = loues.reduce((t, p) => t + p.loyer - (p.charges || 0), 0);
    return { frais: f, cout, recettes: rentre, rentre: total, vendu: v, gain: total - cout, taux: taux(total), siVendu: v || valeur === null ? null : { valeur, taux: taux(rentre + valeur) }, locatif: loyer && taux(0) !== null ? loyer * 1200 / cout : null, charges: loues.some(p => p.charges) };
  }
  // Montants d'un bail, dans l'ordre : depuis le début, puis à partir d'un mois, puis pour un seul mois. Un changement qui ne change rien disparaît.
  function rangerMontants(l) {
    const r = p => p.seul ? 2 : p.mois ? 1 : 0, t = l.map(p => ({ ...(p.mois ? { mois: p.mois } : {}), loyer: p.loyer, ...(p.charges ? { charges: p.charges } : {}), ...(p.seul ? { seul: true } : {}) })).sort((x, y) => r(x) - r(y) || ((x.mois || '') < (y.mois || '') ? -1 : 1)), v = []; for (const p of t) { const a = v.at(-1); if (!(r(p) === 1 && a && a.loyer === p.loyer && (a.charges || 0) === (p.charges || 0))) v.push(p); } return v;
  }
  // Loyer attendu un mois donné, charges comprises. normal : sans tenir compte d'un montant prévu pour ce seul mois.
  const loyerDu = (bail, mois, normal) => { const l = bail.montants || [], s = !normal && l.find(p => p.seul && p.mois === mois); return s || l.findLast(p => !p.seul && !(p.mois > mois)) || l.find(p => !p.seul) || { loyer: 0 }; };
  const finMois = m => plus(plusMois(m + '-01', 1), -1), centimes = v => Math.round(v * 100);
  // L'état de chaque mois loué. Plusieurs paiements (locataire, CAF) s'additionnent. Statut : avenir, paye, partiel, retard ou sans (pas de loyer ce mois-là).
  function moisLoyers(b, recettes, date, vente) {
    if (!b.debut || !b.montants?.some(p => p.loyer)) return []; const recu = {}; for (const r of recettes) if (r.mois) (recu[r.mois] ||= []).push(r);
    const debut = b.debut.slice(0, 7), avance = plusMois(date, 12).slice(0, 7), bout = [b.depart, vente].filter(Boolean).sort()[0]?.slice(0, 7), l = [];
    let fin = [date.slice(0, 7), debut, ...Object.keys(recu).filter(m => m <= avance)].sort().at(-1); if (bout && fin > bout) fin = bout; /* un loyer payé d'avance se voit aussi */
    for (let m = debut; m <= fin; m = plusMois(m + '-01', 1).slice(0, 7)) {
      const P = recu[m] || []; let p = loyerDu(b, m); if (!p.loyer && P.length) p = loyerDu(b, m, true);
      const total = P.reduce((t, r) => t + centimes(r.montant), 0), du = centimes(p.loyer), dernier = finMois(m), j = `${m}-${String(b.jour || 31).padStart(2, '0')}`; let limite = j < dernier ? j : dernier; if (limite < b.debut) limite = b.debut;
      const sans = !P.length && !du, reste = Math.max(0, du - total), retard = reste > 0 && date > limite;
      l.push({ mois: m, du: du / 100, charges: p.charges || 0, recu: total / 100, reste: reste / 100, trop: Math.max(0, total - du) / 100, limite, retard, statut: sans ? 'sans' : !reste ? 'paye' : total > 0 ? 'partiel' : retard ? 'retard' : 'avenir' });
    } return l;
  }
  // Tous les baux d'un bien, du plus ancien au plus récent, avec leurs mois. Chaque recette va à son bail ; une ancienne recette sans bail va au premier bail qui couvre son mois.
  function suiviLoyers(bien, baux, recettes, date) {
    const vente = bien.vente !== undefined ? bien.dateVente : undefined, l = baux.map(([id, b]) => ({ id, b, R: [], fin: [b.depart, vente].filter(Boolean).sort()[0] })).sort((x, y) => { const c = [x, y].map(z => `${z.b.debut || ''}|${simple(z.b.locataire || '')}|${z.id}`); return c[0] < c[1] ? -1 : 1; });
    const couvre = (x, m) => x.b.debut && x.b.debut.slice(0, 7) <= m && !(x.fin?.slice(0, 7) < m); for (const e of recettes) { const r = e[1]; if (r.mois) (r.bail ? l.find(x => x.id === r.bail) : l.find(x => couvre(x, r.mois)))?.R.push(e); }
    const places = new Set(); for (const x of l) { x.mois = moisLoyers(x.b, x.R.map(e => e[1]), date, vente).map(m => ({ ...m, bail: x.id })); x.retard = x.mois.reduce((t, m) => t + (m.retard ? centimes(m.reste) : 0), 0) / 100; x.la = !(x.fin < date); const M = new Set(x.mois.map(m => m.mois)); x.R = x.R.filter(e => M.has(e[1].mois)); for (const e of x.R) places.add(e[0]); }
    return { baux: l, mois: l.flatMap(x => x.mois), autres: recettes.filter(([i]) => !places.has(i)), retard: l.reduce((t, x) => t + centimes(x.retard), 0) / 100 };
  }
  // Part du mois vraiment louée, pour une entrée ou un départ en cours de mois.
  const partLouee = (b, m) => { const a = b.debut > m + '-01' ? b.debut : m + '-01', z = b.depart && b.depart < finMois(m) ? b.depart : finMois(m); return Math.max(0, num(z) - num(a) + 1) / +finMois(m).slice(8); };
  // Nouveau montant à partir d'un mois ('debut' : correction depuis le début). Les mois d'avant gardent l'ancien, une augmentation déjà notée pour plus tard reste.
  function changerMontant(bail, des, loyer, charges, date) {
    const ici = date.slice(0, 7), l = bail.montants || [], deb = des === 'debut' || !bail.debut || !l.some(p => !p.seul && !p.mois), v = { ...(deb ? {} : { mois: des }), loyer, ...(charges ? { charges } : {}) };
    return rangerMontants([...l.filter(p => p.seul || (p.mois ? (deb ? p.mois > ici : p.mois < des || (p.mois > ici && p.mois !== des)) : !deb)), v]);
  }
  // Montant pour un seul mois ; sans loyer : retour au montant normal.
  const montantSeul = (bail, mois, loyer, charges) => rangerMontants([...(bail.montants || []).filter(p => !(p.seul && p.mois === mois)), ...(loyer === undefined ? [] : [{ mois, loyer, ...(charges ? { charges } : {}), seul: true }])]);
  // Le même paiement noté sur deux ordinateurs reste un seul paiement ; deux paiements différents ne se remplacent jamais.
  function idPaiement(r, pris) {
    const t = [r.bien, r.bail || '', r.mois || '', r.date, centimes(r.montant), simple(r.libelle)].join('|'); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); const i = 'p' + (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0'); for (let n = 1; ; n++) { const k = n > 1 ? `${i}_${n}` : i; if (!pris[k]) return k; }
  }
  // Qui a payé, tiré du libellé de la banque : sans numéro, ni référence, ni mois.
  const VIDES = new Set('VIR VIREMENT VIREMENTS VRT INST INSTANTANE INSTANTANEE SEPA RECU RECUE RECUS EMIS DE DU DES EN LE LA LES POUR ET PAR FAVEUR MR MME MLLE MONSIEUR MADAME LOYER LOYERS CHARGES RENT REF REFERENCE MOTIF PERMANENT IBAN BIC SWIFT RIB ID CREDIT TRANSFER FROM PAYMENT PAIEMENT NOTPROVIDED EMETTEUR DATE EUR MOIS JANVIER JANV FEVRIER FEVR FEV MARS AVRIL AVR MAI JUIN JUILLET JUIL AOUT SEPTEMBRE SEPT OCTOBRE OCT NOVEMBRE NOV DECEMBRE DEC'.split(' '));
  function emetteurDe(s) {
    const T = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean), l = [], num = t => /\d/.test(t || '');
    for (let i = 0; i < T.length; i++) {
      const t = T[i], suite = T[i + 1]; if (/^[A-Z]{2}\d{2}$/.test(t) && (num(suite) || T[i - 1] === 'IBAN' || num(T[i + 2]))) { /* un IBAN écrit par groupes de quatre, dont certains sans chiffre */ let k = i, n = t.length; for (let q = i + 1; q < T.length && (T[q].length === 4 || (num(T[q]) && T[q].length < 4)) && (n += T[q].length) <= 34; q++) if (num(T[q])) k = q; i = k; continue; }
      if (['BIC', 'SWIFT'].includes(t) && [8, 11].includes(suite?.length)) { i++; continue; } if (['REF', 'REFERENCE', 'ID'].includes(t) && suite && !VIDES.has(suite)) { i++; continue; } if (/^[A-Z]{6}[A-Z0-9]{2}XXX$/.test(t)) continue; l.push(t);
    }
    return l.filter(t => t.length > 1 && !/\d/.test(t) && !VIDES.has(t)).slice(0, 8).join(' ').slice(0, 80).trim();
  }
  const estCaf = e => /\b(CAF|MSA|ALLOCATIONS FAMILIALES)\b/.test(e || ''), memeEmetteur = (connu, e) => { const a = connu.split(' '), b = new Set((e || '').split(' ')), l = a.filter(t => b.has(t)); return l.length >= a.length * .6 && l.some(t => t.length > 2); };
  // Ce qui reste dû, bail par bail, pendant qu'on y range des paiements les uns après les autres.
  function rangement(baux, recettes, biens, date) {
    const B = {}, reste = {}, mm = (m, n) => plusMois(m + '-01', n).slice(0, 7);
    for (const [k, x] of Object.entries(biens)) { const l = Object.entries(baux).filter(([, b]) => b.bien === k); if (l.length) for (const y of suiviLoyers(x, l, Object.entries(recettes).filter(([, r]) => r.bien === k), date).baux) { B[y.id] = { ...y, devise: x.devise }; for (const m of y.mois) reste[y.id + '|' + m.mois] = centimes(m.reste); } }
    const dedans = (j, m) => B[j].b.debut?.slice(0, 7) <= m && !(B[j].fin?.slice(0, 7) < m), du = (j, m) => reste[j + '|' + m] ??= dedans(j, m) ? centimes(loyerDu(B[j].b, m).loyer) : 0;
    const ordre = (v, j) => (estCaf(v.emetteur) ? [-1, 0, -2, -3, 1] : +v.date.slice(8) >= 20 ? [0, 1, -1, -2, -3] : [0, -1, -2, -3, 1]).map(q => mm(v.date.slice(0, 7), q)).filter(q => dedans(j, q)); /* l'aide au logement d'un mois arrive le mois suivant */
    const mois = (v, j) => { // le mois qui tombe juste, sinon le premier qui peut prendre tout le paiement, sinon le premier où il manque quelque chose
      const l = ordre(v, j), t = centimes(v.montant), y = B[j], m = v.date.slice(0, 7); return l.find(q => du(j, q) === t) || l.find(q => du(j, q) > t) || l.find(q => du(j, q) > 0) || y.mois.find(q => du(j, q.mois) > 0)?.mois || l[0] || (m < y.b.debut.slice(0, 7) ? y.b.debut.slice(0, 7) : y.fin.slice(0, 7)); };
    return { B, mm, dedans, du, mois, prendre: (j, m, t) => { reste[j + '|' + m] = Math.max(0, du(j, m) - t); } };
  }
  // Un paiement noté à la main, ou confirmé depuis un relevé retiré ensuite : le même montant, à dix jours près, est le même paiement. Chaque note ne sert qu'une fois.
  function dejaNotes(virements, recettes) {
    const l = Object.entries(recettes).filter(([i, r]) => r.mois && !(i.startsWith('v_') && virements[i.slice(2)])).map(([, r]) => r);
    return (v, bail, bien, prendre) => { let n = -1; const e = r => Math.abs(num(r.date) - num(v.date)); l.forEach((r, i) => { if ((r.bail ? r.bail === bail : r.bien === bien) && centimes(r.montant) === centimes(v.montant) && e(r) <= 10 && (n < 0 || e(r) < e(l[n]))) n = i; }); if (n >= 0 && prendre) l.splice(n, 1); return n >= 0; };
  }
  // Le dépôt de garantie arrive autour de l'entrée dans les lieux, seul ou avec le premier loyer. 1 : seul, 2 : avec le loyer.
  const estDepot = (b, v) => { if (!b.depot || !b.debut || v.date < plus(b.debut, -45) || v.date > plus(b.debut, 31)) return 0; const t = centimes(v.montant), d = centimes(b.depot); return t === d ? 1 : t === d + centimes(loyerDu(b, b.debut.slice(0, 7)).loyer) ? 2 : 0; };
  // Les virements qui attendent une réponse, avec le bail et le mois proposés.
  function attentes(virements, baux, recettes, biens, date) {
    const V = Object.entries(virements).filter(([i, v]) => !v.ecarte && !recettes['v_' + i] && baux[v.bail]?.debut && biens[baux[v.bail].bien]).sort(([i, x], [j, y]) => x.date < y.date ? -1 : x.date > y.date ? 1 : i < j ? -1 : 1); if (!V.length) return [];
    const { B, mm, dedans, du, mois: leMois, prendre } = rangement(baux, recettes, biens, date), note = dejaNotes(virements, recettes), l = [];
    for (const [id, v] of V) {
      if (note(v, v.bail, v.bien, true)) continue; const b = B[v.bail].b, depot = Object.values(virements).some(x => x.ecarte && x.bail === v.bail && x.montant === v.montant && estDepot(b, x)) ? 0 : estDepot(b, v);
      const m = v.date.slice(0, 7), t = centimes(v.montant), mois = leMois(v, v.bail), avant = du(v.bail, mois); if (!depot) prendre(v.bail, mois, t);
      const choix = Object.values(B).filter(y => y.b.debut && y.devise === B[v.bail].devise).flatMap(y => [...new Set([...(y.id === v.bail ? [mois] : []), ...[-3, -2, -1, 0, 1].map(q => mm(m, q)).filter(q => dedans(y.id, q)), ...y.mois.filter(q => q.reste).map(q => q.mois)])].sort().reverse().map(q => ({ bail: y.id, mois: q })));
      l.push({ id, v, bail: v.bail, mois, ...(depot ? { depot } : {}), reste: Math.max(0, avant - t) / 100, trop: Math.max(0, t - avant) / 100, choix });
    } return l;
  }
  // Un loyer noté à la main sur un ordinateur et confirmé depuis un relevé sur un autre : à montrer, jamais à effacer tout seul. Renvoie [note à la main, paiement du relevé].
  function doublons(recettes, mois) {
    const trop = new Set(mois.filter(m => m.trop).map(m => m.bail + '|' + m.mois)), R = Object.entries(recettes).filter(([, r]) => r.mois && r.bail), pris = new Set();
    return R.filter(([i]) => !i.startsWith('v_')).flatMap(([i, r]) => { const z = R.find(([k, s]) => k.startsWith('v_') && !pris.has(k) && s.bail === r.bail && centimes(s.montant) === centimes(r.montant) && Math.abs(num(s.date) - num(r.date)) <= 10 && (trop.has(s.bail + '|' + s.mois) || trop.has(r.bail + '|' + r.mois) || s.date === r.date && s.mois !== r.mois)); if (!z) return []; pris.add(z[0]); return [[i, z[0]]]; });
  }
  // États des lieux. ETATS va du meilleur au pire : c'est cet ordre qui dit si quelque chose s'est abîmé.
  const ETATS = { neuf: 'Neuf', bon: 'Bon', use: 'Usé', mauvais: 'Mauvais', absent: 'Absent' }, SORTES_LIEUX = { entree: 'État des lieux d’entrée', sortie: 'État des lieux de sortie', visite: 'Visite du logement' }, BASE = ['Sol', 'Murs', 'Plafond', 'Porte', 'Fenêtre et volets', 'Prises et interrupteurs', 'Éclairage', 'Chauffage'];
  const PIECES = { 'Entrée': ['Sol', 'Murs', 'Plafond', 'Porte d’entrée et serrure', 'Prises et interrupteurs', 'Éclairage', 'Interphone', 'Rangements'], 'Pièce principale': BASE, 'Cuisine': [...BASE, 'Évier et robinet', 'Plan de travail', 'Meubles', 'Plaques de cuisson', 'Hotte', 'Réfrigérateur'], 'Chambre': [...BASE, 'Rangements'], 'Salle de bain': [...BASE, 'Lavabo et robinet', 'Douche ou baignoire', 'Joints', 'Miroir et meubles', 'Aération'], 'WC': ['Sol', 'Murs', 'Plafond', 'Porte', 'Éclairage', 'Cuvette et chasse d’eau', 'Aération'], 'Balcon ou terrasse': ['Sol', 'Murs', 'Garde-corps'], 'Cave': ['Sol', 'Murs', 'Porte et serrure', 'Éclairage'], 'Parking': ['Sol', 'Porte ou barrière'] };
  const aTester = nom => /prise|interrupt|eclair|lumiere|chauff|radiateur|interphone|robinet|evier|lavabo|douche|baignoire|chasse|plaque|hotte|four|frigo|refrig|aeration|vmc|volet|store|fenetre|porte|serrure|barriere|chaudiere|machine|lave|cumulus|ballon/.test(simple(nom)) && !/porte-|garde/.test(simple(nom)); // ce qui se teste sur place
  const suiteLieux = (lieux, etat) => Object.entries(lieux).filter(([, l]) => l.etat === etat).sort(([i, x], [j, y]) => (x.rang ?? 0) - (y.rang ?? 0) || (i < j ? -1 : 1)), rangEtat = e => Object.keys(ETATS).indexOf(e), pire = (avant, apres) => !!avant && !!apres && rangEtat(apres) > rangEtat(avant), abime = (a, b) => !!a && !!b && (pire(a.etat, b.etat) || a.marche === 'oui' && b.marche === 'non' || a.nombre > b.nombre || (a.nombre > 0 && !a.etat && b.etat === 'absent')); // abime : en moins bon état, ne marche plus, ou il en manque
  // Les onze catégories qu'un logement loué meublé doit avoir : décret n° 2015-981 du 31 juillet 2015, article 2.
  const INVENTAIRE = 'Inventaire des meubles', MEUBLES = ['Literie avec couette ou couverture', 'Rideaux ou volets des chambres', 'Plaques de cuisson', 'Four ou micro-ondes', 'Réfrigérateur avec congélateur', 'Vaisselle pour les repas', 'Ustensiles de cuisine', 'Table et sièges', 'Étagères de rangement', 'Luminaires', 'Matériel de ménage'];
  const meublesManquants = l => MEUBLES.filter(n => { const y = l.elements?.find(e => simple(e.nom) === simple(n)); return !y || y.etat === 'absent'; });
  const ordreEtat = ([i, x]) => x.date + { sortie: 0, visite: 1, entree: 2 }[x.sorte] + i; // le même jour, l'ancien locataire sort avant que le nouveau entre
  const suiteEtats = (etats, bien) => Object.entries(etats).filter(([, x]) => x.bien === bien).sort((a, b) => ordreEtat(a) < ordreEtat(b) ? -1 : 1);
  const memeLocataire = (x, y) => x.bail && y.bail ? x.bail === y.bail : !!x.locataire && simple(x.locataire) === simple(y.locataire || ''); // sans bail d'un côté, le nom décide ; sans nom non plus, on ne sait pas
  const autreLocataire = (x, y) => !memeLocataire(x, y) && !!((x.bail && y.bail) || (x.locataire && y.locataire));
  // L'état des lieux auquel comparer : pour une sortie, l'entrée du même locataire, ou une entrée sans nom que personne n'a encore quittée ; sinon le dernier fait avant.
  function etatAvant(etats, id) { const e = etats[id], l = suiteEtats(etats, e.bien).filter(x => ordreEtat(x) < ordreEtat([id, e])).reverse(); if (e.sorte === 'sortie') { const n = l.findIndex(([, x]) => x.sorte === 'entree'), sien = l.find(([, x]) => x.sorte === 'entree' && memeLocataire(x, e)) || (n >= 0 && !autreLocataire(l[n][1], e) && !l.slice(0, n).some(([, x]) => x.sorte === 'sortie') && l[n]); if (sien) return sien[0]; } return l[0]?.[0] ?? null; }
  // Ce document peut-il montrer l'état d'avant ? Jamais celui laissé par un autre locataire.
  const montrable = (x, e) => memeLocataire(x, e) || (x.sorte !== 'sortie' && !autreLocataire(x, e));
  const pieceAvant = (lieux, etat, piece) => { const L = etat ? suiteLieux(lieux, etat) : []; return L.find(([, l]) => simple(l.nom) === simple(piece.nom)) || (piece.meubles && L.find(([, l]) => l.meubles)) || undefined; }; // l'inventaire se retrouve même s'il a changé de nom
  const elementAvant = (lieux, etat, piece, nom) => etat ? pieceAvant(lieux, etat, piece)?.[1].elements?.find(x => simple(x.nom) === simple(nom)) : undefined;

  // La caution. Ce qui a vieilli ne se fait pas payer : la part du locataire baisse avec l'âge, jusqu'à zéro au bout de la durée de vie. Les durées proposées sont des repères, aucun barème n'est imposé par la loi.
  const dureeVie = nom => { const n = simple(nom); return /mur|plafond|peinture|papier|moquette/.test(n) ? 7 : /parquet|carrelage/.test(n) ? 20 : /(^| )sol( |$)|lino/.test(n) ? 10 : undefined; };
  function partRetenue(r, jour) { // null : il manque quelque chose pour calculer
    if (r.cout === undefined) return null; if (r.plein) return { montant: r.cout, reste: 1 }; if (!r.refait || !r.duree) return null; const age = Math.max(0, (num(jour) - num(r.refait)) / 365.25), reste = Math.max(0, 1 - age / r.duree); return { montant: centimes(r.cout * reste) / 100, reste, age };
  }
  // Ce qui s'est abîmé entre l'entrée et la sortie de ce locataire, et les clés qui manquent.
  function degats({ etats, lieux }, id) {
    const e = etats[id], a = etatAvant(etats, id), av = a && montrable(etats[a], e) ? etats[a] : null; if (!av) return { entree: null, l: [], aVoir: 0 }; const n = v => /^\s*\d+\s*$/.test(v || '') ? +v : null, l = []; let flou = 0; // flou : clé ou meuble compté à l'entrée, pas à la sortie
    for (const y of av.cles || []) { const x = n(y.valeur), z = e.cles?.find(q => simple(q.nom) === simple(y.nom)), r = n(z?.valeur) ?? (z && !z.valeur && e.cles.some(q => q.valeur) ? 0 : null); if (x && r === null && !z?.valeur) flou++; if (x && r !== null && r < x) l.push({ piece: 'Clés et badges', nom: y.nom, cle: true, dit: `${x - r} en moins` }); }
    for (const [, p] of suiteLieux(lieux, id)) for (const y of p.elements || []) { const v = elementAvant(lieux, a, p, y.nom); if (abime(v, y)) l.push({ piece: p.nom, nom: y.nom, dit: [pire(v.etat, y.etat) ? `${ETATS[v.etat]} à l’arrivée, ${ETATS[y.etat].toLowerCase()} maintenant` : y.etat === 'absent' ? 'Absent maintenant' : '', v.marche === 'oui' && y.marche === 'non' ? 'ne marche plus' : '', v.nombre > y.nombre ? `${v.nombre - y.nombre} en moins` : '', y.note || ''].filter(Boolean).join(', '), neuf: v.etat === 'neuf' ? av.date : null }); else if (!v?.etat && (y.etat === 'mauvais' || y.marche === 'non')) l.push({ piece: p.nom, nom: y.nom, dit: ['Pas noté à l’entrée', y.etat === 'mauvais' ? 'mauvais maintenant' : 'ne marche pas', y.note || ''].filter(Boolean).join(', '), neuf: null }); else if (v?.nombre && y.etat && y.etat !== 'absent' && !y.nombre) flou++; }
    /* pas encore regardé : sans état, ou présent à l'entrée et oublié à la sortie */ const S = suiteLieux(lieux, id), vus = (p, y) => S.some(([, q]) => (simple(q.nom) === simple(p.nom) || (q.meubles && p.meubles)) && q.elements?.some(z => simple(z.nom) === simple(y.nom))), aVoir = S.reduce((t, [, p]) => t + (p.elements || []).filter(y => !y.etat).length, 0) + suiteLieux(lieux, a).reduce((t, [, p]) => t + (p.elements || []).filter(y => y.etat && y.etat !== 'absent' && !vus(p, y)).length, 0) + flou;
    return { entree: { id: a, date: av.date, sorte: av.sorte }, l, aVoir };
  }
  // Le compte : lignes, total, reste à rendre et date limite (loi du 6 juillet 1989, article 22 : un mois si tout est conforme, deux sinon).
  function caution(D, id) {
    const e = D.etats[id], b = D.baux[e.bail], { entree, l, aVoir } = degats(D, id), R = Object.entries(D.retenues).filter(([, r]) => r.etat === id), pris = new Set(), meme = (r, x) => simple(r.piece || '') === simple(x.piece) && simple(r.nom) === simple(x.nom);
    const P = suiteLieux(D.lieux, id), voit = r => P.find(([, p]) => simple(p.nom) === simple(r.piece)), chercher = f => l.map(x => { const r = R.find(([k, y]) => !pris.has(k) && f(y, x)); if (r) pris.add(r[0]); return r; }), exact = chercher(meme), autre = l.map((x, n) => { if (exact[n]) return exact[n]; const r = R.find(([k, y]) => !pris.has(k) && y.piece && !voit(y) && !/^cles/.test(simple(y.piece)) && !x.cle && simple(y.nom) === simple(x.nom)); if (r) pris.add(r[0]); return r; }); /* la pièce a pu changer de nom */
    const lignes = l.map((x, n) => { const r = autre[n]; return { ...x, id: r?.[0] || null, r: r?.[1] || null }; }); for (const [k, r] of R) if (!pris.has(k)) lignes.push({ piece: r.piece || '', nom: r.nom, dit: '', id: k, r, seule: true, ...(entree && r.piece && voit(r)?.[1].elements?.some(y => simple(y.nom) === simple(r.nom) && y.etat && elementAvant(D.lieux, entree.id, voit(r)[1], y.nom)?.etat && !abime(elementAvant(D.lieux, entree.id, voit(r)[1], y.nom), y)) ? { perime: true } : {}) }); /* perime : le dégât a été corrigé dans l'état des lieux */
    for (const x of lignes) x.part = x.r && !x.perime ? partRetenue(x.r, e.date) : null; const total = lignes.reduce((t, x) => t + centimes(x.part?.montant || 0), 0) / 100, depot = b?.depot, loyer = b ? loyerDu(b, e.date.slice(0, 7), true) : null, du = loyer?.loyer ? centimes(loyer.loyer - (loyer.charges || 0)) / 100 : 0;
    return { entree, lignes, total, depot, rendre: depot === undefined ? null : Math.max(0, centimes(depot - total)) / 100, depasse: depot !== undefined && total > depot ? centimes(total - depot) / 100 : 0, limite: plusMois(e.date, l.length ? 2 : 1), mois: l.length ? 2 : 1, aVoir, conforme: !!entree && entree.sorte === 'entree' && !l.length && !aVoir, penalite: centimes(du / 10) / 100, attente: lignes.filter(x => !x.part && !x.perime).length };
  }

  // Relances : ce qui est en retard, ce qu'il est temps d'écrire au locataire, et ce qui l'empêche. Rien ne part tout seul.
  const DELAIS = { alerte: 1, rappel: 5, ferme: 15 }, SORTES_RELANCE = { rappel: 'Rappel', ferme: 'Relance ferme', visale: 'Impayé déclaré à Visale' };
  // Les comptes où ce locataire peut avoir payé : celui noté dans le bail et ceux de ses virements récents ; sinon tous les comptes courants de la même monnaie. Mieux vaut demander un relevé de trop que réclamer un loyer déjà payé.
  function comptesLoyer({ comptes, virements }, id, b, devise, date) {
    const la = c => comptes[c] && !comptes[c].ferme, l = new Set([b.compteLoyer, ...Object.values(virements).filter(v => v.bail === id && !v.ecarte && v.date > plus(date, -120)).map(v => v.compte)].filter(c => c && la(c))); if (l.size) return [...l];
    const de = q => Object.keys(comptes).filter(c => la(c) && comptes[c].devise === devise && comptes[c].type === q), courants = de('courant'); return courants.length ? courants : de('epargne');
  }
  // Ce qui manque pour être sûr qu'il n'a pas payé : les loyers de ce bail doivent avoir été cherchés sans trou, du début du premier mois en retard jusqu'après la dernière date limite.
  function releveManquant(D, id, b, M, devise, date) {
    const l = comptesLoyer(D, id, b, devise, date), des = plus(M[0].mois + '-01', -7) /* un loyer se paie parfois quelques jours en avance */, limite = M.map(m => m.limite).sort().at(-1); if (!l.length) return { raison: 'compte' };
    for (const compte of l) { const e = D.comptes[compte].loyers?.find(y => y.bail === id), plusieurs = l.length > 1 && !b.compteLoyer; if (!e) return { raison: 'jamais', compte, plusieurs }; if (e.au <= limite) return { raison: 'vieux', compte, plusieurs, date: e.au }; if (e.de > des) return { raison: 'debut', compte, plusieurs, date: e.de }; }
    return null;
  }
  function relances(D, date, delais = {}, releves = true) {
    const d = { ...DELAIS, ...delais }, r = [], att = attentes(D.virements, D.baux, D.recettes, D.biens, date), F = Object.values(D.relances).sort((p, q) => p.date < q.date ? 1 : -1);
    for (const [bien, x] of Object.entries(D.biens)) { const l = Object.entries(D.baux).filter(([, b]) => b.bien === bien); if (!l.length) continue;
      for (const { id, b, mois } of suiviLoyers(x, l, Object.entries(D.recettes).filter(([, y]) => y.bien === bien), date).baux) {
        let trop = mois.reduce((t, m) => t + centimes(m.trop), 0); /* payé en trop sur un mois : ça couvre d'abord les plus vieux retards */
        const M = mois.filter(m => m.retard).map(m => { const p = Math.min(trop, centimes(m.reste)); trop -= p; return { mois: m.mois, du: m.du, recu: (centimes(m.recu) + p) / 100, reste: (centimes(m.reste) - p) / 100, limite: m.limite, jours: num(date) - num(m.limite) }; }).filter(m => m.reste > 0 && m.jours >= d.alerte); if (!M.length) continue;
        const faites = F.filter(y => y.bail === id && M.some(m => m.mois === y.mois)), deja = (m, s) => faites.some(y => y.mois === m.mois && s.includes(y.sorte)), sorte = M.some(m => m.jours >= d.ferme && !deja(m, ['ferme'])) ? 'ferme' : M.some(m => m.jours >= d.rappel && !deja(m, ['rappel', 'ferme'])) ? 'rappel' : null;
        const pause = !!b.pause && !(b.pauseFin && b.pauseFin < date), manque = releves || [b.compteLoyer, ...Object.values(D.virements).filter(v => v.bail === id && !v.ecarte).map(v => v.compte)].some(c => D.comptes[c] && !D.comptes[c].ferme) ? releveManquant(D, id, b, M, x.devise, date) : null, bloque = att.some(a => a.bail === id || a.v.bien === bien || a.choix.some(c => c.bail === id)) ? 'confirmer' : manque ? 'releve' : null;
        const visale = b.garantie === 'visale' ? M.filter(m => !deja(m, ['visale'])).map(m => { const fin = b.visaleJours === undefined ? null : plus(m.limite, b.visaleJours); return { mois: m.mois, fin, reste: fin && num(fin) - num(date) }; }) : [];
        r.push({ bail: id, bien, devise: x.devise, mois: M, total: M.reduce((t, m) => t + centimes(m.reste), 0) / 100, jours: Math.max(...M.map(m => m.jours)), sorte, derniere: faites.find(y => y.sorte !== 'visale') || null, pause, bloque, manque, ...(visale.length ? { visale } : {}) });
      } }
    return r.sort((a, b) => b.jours - a.jours);
  }

  // Ce que devient un placement : une mise, un versement chaque mois, un rendement par an.
  const placement = (mise, mensuel, taux, annees) => { const q = (1 + taux / 100) ** (1 / 12); let v = mise; const l = [v]; for (let i = 1; i <= Math.round(annees * 12); i++) { v = v * q + mensuel; if (!(i % 12) || i === Math.round(annees * 12)) l.push(v); } return { annees: l, valeur: v, verse: mise + mensuel * Math.round(annees * 12) }; };

  // Un même poste rempli sur deux ordinateurs reste une seule ligne : son identifiant vient du projet et du nom.
  const idPoste = (pid, nom) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of simple(nom)) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); } return `${pid}_${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`; };
  const CATEGORIES = {
    voyage: { nom: 'Voyage', sections: ['frise', 'budget', 'photos', 'documents'], postes: ['Transport (vol, train)', 'Sur place (voiture, train, essence)', 'Logement', 'Nourriture', 'Activités', 'Assurance et visa'] },
    achat: { nom: 'Achat', sections: ['budget', 'photos', 'documents'], postes: ['Prix', 'Livraison et frais', 'Assurance', 'Accessoires', 'Entretien'] },
    investissement: { nom: 'Investissement', sections: ['placement', 'budget', 'documents', 'photos'], postes: ['Mise de départ', 'Frais', 'Matériel', 'Conseil'] },
    logement: { nom: 'Logement et travaux', sections: ['budget', 'taches', 'photos', 'documents'], postes: ['Apport', 'Notaire', 'Travaux', 'Meubles', 'Déménagement', 'Caution'] },
    evenement: { nom: 'Événement', sections: ['frise', 'budget', 'taches', 'photos'], postes: ['Lieu', 'Repas', 'Tenues', 'Animation', 'Invitations', 'Transport'] },
    autre: { nom: 'Autre', sections: ['budget', 'photos', 'documents'], postes: ['Achat', 'Matériel', 'Frais'] } };
  const SECTIONS = { frise: 'Étapes', budget: 'Budget', placement: 'Simulation', depenses: 'Dépenses', taches: 'À faire', photos: 'Photos', documents: 'Coffre-fort' };
  const ETAPES = { ville: 'Ville', avion: 'Avion', train: 'Train', route: 'Route', logement: 'Logement', activite: 'Activité', autre: 'Autre' };
  const GARANTIES = { aucune: 'Aucune', garant: 'Garant', visale: 'Visale' };
  const SORTES = { notaire: 'Notaire', agence: 'Agence', travaux: 'Travaux', meubles: 'Meubles', credit: 'Crédit (intérêts, assurance)', copro: 'Copropriété', taxe: 'Taxe foncière', impots: 'Impôts', assurance: 'Assurance', autre: 'Autre' };
  // Sections affichées : celles choisies, sinon celles de la catégorie. Les anciens projets gardent leurs dépenses.
  const sectionsDe = (p, depenses) => p.sections || [...CATEGORIES[p.categorie || 'autre'].sections, ...(depenses ? ['depenses'] : [])];
  // Objectif : le montant choisi, sinon la somme du budget détaillé.
  const butDe = (p, postes) => p.budget ?? (postes.length ? postes.reduce((t, x) => t + x.montant, 0) : undefined);

  // Solde futur si rien ne change : intérêts composés chaque mois.
  const prevoir = (solde, taux, date, mois = 6) => Array.from({ length: mois + 1 }, (_, i) => ({ d: plusMois(date, i), v: solde * (1 + taux / 1200) ** i }));

  const decimales = (code, v) => CRYPTOS[code] ? 8 : ['JPY', 'KRW', 'IDR'].includes(code) ? 0 : 2;
  function format(v, code, k) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '–';
    const c = CRYPTOS[code], n = k ?? decimales(code);
    const s = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: c ? Math.min(2, n) : n, maximumFractionDigits: n }).format(Math.abs(v)).replace(/\u202f/g, '\u00a0');
    return (v < 0 && /[1-9]/.test(s) ? '−' : '') + s + '\u00a0' + (c ? code : MONNAIES[code]?.[1] ?? code);
  }
  const signe = (v, code, k) => { const s = format(v, code, k); return /[1-9]/.test(s) && v > 0 ? '+\u00a0' + s : s.replace('−', '−\u00a0'); };
  const LONGUE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), dateLongue = d => LONGUE.format(new Date(d + 'T00:00:00Z')).replace(/^1 /, '1er ');
  const pct = (v, k = 1) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: k, minimumFractionDigits: 0 }).format(v).replace('-', '−') + '\u00a0%';
  const simple = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');

  // Les papiers d'une location. groupe : qui les donne, ou ce qu'ils concernent. La liste du locataire et du garant est limitée par la loi.
  const PAPIERS = {
    identite: { groupe: 'locataire', nom: 'Pièce d’identité', aide: 'Une seule, avec photo' }, domicile: { groupe: 'locataire', nom: 'Justificatif de domicile', aide: 'Un seul : les trois dernières quittances, par exemple' }, situation: { groupe: 'locataire', nom: 'Contrat de travail ou d’études', aide: 'Ou une attestation de l’employeur, une carte d’étudiant' }, revenus: { groupe: 'locataire', nom: 'Justificatifs de revenus', aide: 'Les trois derniers bulletins de salaire, par exemple' },
    g_identite: { groupe: 'garant', nom: 'Pièce d’identité du garant', aide: 'Une seule, avec photo' }, g_domicile: { groupe: 'garant', nom: 'Justificatif de domicile du garant', aide: 'Un seul' }, g_situation: { groupe: 'garant', nom: 'Situation professionnelle du garant', aide: 'Son contrat de travail, par exemple' }, g_revenus: { groupe: 'garant', nom: 'Revenus du garant', aide: 'Ses trois derniers bulletins de salaire, par exemple' }, g_acte: { groupe: 'garant', nom: 'Acte de cautionnement signé', aide: 'Au plus tard avec le bail', toi: true },
    v_visa: { groupe: 'visale', nom: 'Visa Visale du locataire', aide: 'À demander sur visale.fr' }, v_contrat: { groupe: 'visale', nom: 'Contrat Visale validé', aide: 'Toujours avant de signer le bail', toi: true },
    dpe: { groupe: 'logement', nom: 'DPE', aide: 'Valable 10 ans', mois: 120 }, elec: { groupe: 'logement', nom: 'Électricité', aide: 'Si l’installation a plus de 15 ans. Valable 6 ans', mois: 72 }, gaz: { groupe: 'logement', nom: 'Gaz', aide: 'Si l’installation a plus de 15 ans. Valable 6 ans', mois: 72 }, plomb: { groupe: 'logement', nom: 'Plomb', aide: 'Si le logement date d’avant 1949', mois: 72, libre: true }, erp: { groupe: 'logement', nom: 'État des risques', aide: 'Daté de moins de 6 mois à la signature', mois: 6 }, bruit: { groupe: 'logement', nom: 'Bruit des avions', aide: 'Seulement près d’un aéroport' }, amiante: { groupe: 'logement', nom: 'Amiante', aide: 'Appartement au permis d’avant juillet 1997, à garder à disposition' },
    bail: { groupe: 'cles', nom: 'Bail signé', aide: 'Par tout le monde', toi: true }, depot: { groupe: 'cles', nom: 'Dépôt de garantie reçu', aide: '', toi: true }, assurance: { groupe: 'cles', nom: 'Attestation d’assurance habitation', aide: 'À redemander chaque année', mois: 12 }, etat: { groupe: 'cles', nom: 'État des lieux d’entrée', aide: 'Se coche tout seul quand il est terminé dans Aurum', auto: true } };
  const GROUPES_PAPIERS = { locataire: 'Ce que le locataire te donne', garant: 'Son garant', visale: 'Visale', logement: 'Les diagnostics du logement', cles: 'Avant de donner les clés' };
  // Jusqu'à quand un papier vaut : ce que l'utilisateur a noté, sinon la durée habituelle depuis sa date.
  function finPapier(sorte, p) { if (!p || p.sans || p.sansFin) return null; if (p.fin) return p.fin; const m = PAPIERS[sorte].mois; if (!p.recu || !m) return null; if (sorte === 'dpe' && p.recu < '2021-07-01') return p.recu < '2018-01-01' ? '2022-12-31' : '2024-12-31'; return plusMois(p.recu, m); }
  function papiersDe(D, parent, groupe, date, signe) { // les lignes d'un groupe. parent : le dossier, ou le bien pour les diagnostics
    return Object.entries(PAPIERS).filter(([, y]) => y.groupe === groupe).map(([sorte, y]) => { const id = `${parent}_${sorte}`, p = D.papiers[id], docs = Object.entries(D.documents).filter(([, d]) => d.papier === id).map(([i]) => i), fin = finPapier(sorte, p), perime = !!fin && fin < date && !(sorte === 'erp' && signe), la = !p?.sans && !!(p?.recu || docs.length); return { sorte, id, ...y, p, docs, fin, perime, sans: !!p?.sans, fait: la && !perime }; });
  }
  // Un dossier de location : ce qui est là, ce qui manque.
  function dossier(D, id, date) {
    const d = D.dossiers[id], bail = d.bail && D.baux[d.bail] ? d.bail : null, signe = !!(bail || D.papiers[id + '_bail']?.recu), g = d.garantie, entree = bail && Object.values(D.etats).some(e => e.bail === bail && e.sorte === 'entree' && e.fini);
    const groupes = ['locataire', ...(g === 'garant' ? ['garant'] : g === 'visale' ? ['visale'] : []), 'logement', 'cles'].map(q => ({ groupe: q, nom: GROUPES_PAPIERS[q], l: papiersDe(D, q === 'logement' ? d.bien : id, q, date, signe).map(x => x.auto ? { ...x, fait: x.fait || !!entree } : x) })), l = groupes.flatMap(q => q.l).filter(x => !x.sans), manque = l.filter(x => !x.fait);
    return { d, bail, groupes, total: l.length + (g ? 0 : 1), faits: l.length - manque.length, manque, garantie: !!g };
  }
  // Ce qui arrive bientôt : fin de bail, loyer à réviser, attestation d'assurance, diagnostics. Une échéance marquée « vue » ne revient pas, la suivante si.
  function echeances(D, date) {
    const r = [], mettre = (sorte, i, quand, x) => { const id = `${sorte}_${i}_${quand}`; if (!D.rappels[id]) r.push({ id, sorte, date: quand, jours: num(quand) - num(date), ...x }); }, bientot = plus(date, 30), anniversaire = d => { let a = null; for (let n = 12; ; n += 12) { const q = plusMois(d, n); if (q > bientot) return a; a = q; } };
    for (const [i, b] of Object.entries(D.baux)) {
      const x = D.biens[b.bien]; if (!x || vendu(x, date) || b.depart || !b.debut) continue; const ici = { bien: b.bien, bail: i }, net = p => centimes(p.loyer - (p.charges || 0)), revise = a => { let v = net(loyerDu(b, plusMois(a.slice(0, 7) + '-01', -1).slice(0, 7), true)); return b.montants.some(p => { if (p.seul || !(p.mois >= a.slice(0, 7))) return false; const change = net(p) !== v; v = net(p); return change; }); }; /* des charges qui bougent ne sont pas une révision */
      if (b.finPrevue && b.finPrevue <= plusMois(date, 7)) mettre('fin', i, b.finPrevue, ici);
      const a = anniversaire(b.debut); if (a && b.revision !== 'non' && b.montants?.length && !revise(a)) mettre('revision', i, a, ici);
      const [q] = Object.entries(D.dossiers).find(([, d]) => d.bail === i) || [], p = q && D.papiers[q + '_assurance'], lim = p?.sans ? null : finPapier('assurance', p) || a; if (lim && lim <= bientot) mettre('assurance', i, lim, { ...ici, dossier: q });
    }
    for (const [k, x] of Object.entries(D.biens)) { if (vendu(x, date) || !(Object.values(D.baux).some(b => b.bien === k && !(b.depart < date)) || Object.values(D.dossiers).some(d => d.bien === k && !D.baux[d.bail]))) continue; for (const y of papiersDe(D, k, 'logement', date)) if (y.sorte !== 'erp' && y.fin && y.fin <= plusMois(date, 3)) mettre(y.sorte, k, y.fin, { bien: k, papier: y.sorte }); }
    return r.sort((p, q) => p.date < q.date ? -1 : p.date > q.date ? 1 : p.id < q.id ? -1 : 1);
  }
  // Les rappels, du plus proche au plus lointain. la : le moment d'en parler est venu.
  const memos = (D, date) => Object.entries(D.memos).map(([id, y]) => ({ ...y, id, jours: num(y.date) - num(date), la: !y.fait && plus(y.date, -(y.avance || 0)) <= date })).sort((p, q) => p.date < q.date ? -1 : p.date > q.date ? 1 : p.id < q.id ? -1 : 1);
  function memoSuivant(y, date) { if (!y.repete || y.fait) return null; for (let n = y.repete; ; n += y.repete) { const p = plusMois(y.date, n), fin = plus(plusMois(p.slice(0, 8) + '01', 1), -1), d = !y.jour ? p : fin.slice(8) < y.jour ? fin : p.slice(0, 8) + y.jour; if (d > date) return d; } } // jamais une date déjà passée
  function memoFait(y, date) { const s = memoSuivant(y, date), j = +y.date.slice(8); return s ? { ...y, date: s, ...(!y.jour && j > 28 ? { jour: j } : {}) } : { ...y, fait: date }; } // un rappel du 31 reste au 31, même après février
  // Une année d'un bien, avec ce qui est noté et rien d'autre. Reçu et dépensé suivent la date du paiement ; mois suit les loyers attendus.
  function bilanAnnee(D, k, annee, date) {
    const x = D.biens[k], de = c => Object.entries(D[c]).filter(([, y]) => y.bien === k), an = d => !!d && d.slice(0, 4) === annee, F = de('frais'), R = de('recettes'), ordre = (p, q) => p[1].date < q[1].date ? -1 : p[1].date > q[1].date ? 1 : p[0] < q[0] ? -1 : 1, rec = R.filter(([, y]) => an(y.date)).sort(ordre), dep = F.filter(([, y]) => an(y.date)).sort(ordre), s = l => l.reduce((t, [, y]) => t + centimes(y.montant), 0) / 100;
    const suivi = suiviLoyers(x, de('baux'), R, date), seuls = new Set(suivi.autres.map(([i]) => i)), mois = suivi.baux.flatMap(b => b.mois.filter(m => an(m.mois) && (m.mois <= date.slice(0, 7) || m.recu)).map(m => ({ ...m, locataire: b.b.locataire || '' }))).sort((p, q) => p.mois < q.mois ? -1 : p.mois > q.mois ? 1 : 0), par = {}; for (const e of dep) (par[e[1].sorte || 'autre'] ||= []).push(e);
    const recu = s(rec), depense = s(dep); return { recu, depense, reste: centimes(recu - depense) / 100, mois, loyers: s(rec.filter(([, y]) => y.mois)), ailleurs: s(rec.filter(([i, y]) => y.mois && !an(y.mois) && !seuls.has(i))), autres: rec.filter(([i]) => seuls.has(i)), frais: Object.entries(par).map(([sorte, l]) => ({ sorte, total: s(l), l })).sort((p, q) => q.total - p.total || (p.sorte < q.sorte ? -1 : 1)), sansDate: F.filter(([, y]) => !y.date).length, vide: !rec.length && !dep.length && !mois.some(m => m.du || m.recu) };
  }
  return { PAPIERS, GROUPES_PAPIERS, finPapier, papiersDe, dossier, echeances, memos, memoSuivant, memoFait, bilanAnnee, COULEURS, MONNAIES, CRYPTOS, TYPES, num, iso, plus, plusMois, jourLocal, estDate, lireNombre, ambigu, precise, ecrit, Cours, historique, soldeA, total, netBien, patrimoine, vendu, present, moisEntre, ajouterMois, objectif, deCote, bilan, rangerMontants, loyerDu, moisLoyers, suiviLoyers, partLouee, changerMontant, montantSeul, idPaiement, emetteurDe, memeEmetteur, estCaf, rangement, dejaNotes, estDepot, attentes, doublons, GARANTIES, placement, idPoste, CATEGORIES, SECTIONS, ETAPES, SORTES, sectionsDe, butDe, pointA, tendance, prevoir, interets, ETATS, SORTES_LIEUX, PIECES, aTester, suiteLieux, suiteEtats, memeLocataire, montrable, etatAvant, pieceAvant, elementAvant, pire, abime, INVENTAIRE, MEUBLES, meublesManquants, dureeVie, partRetenue, degats, caution, DELAIS, SORTES_RELANCE, relances, format, signe, dateLongue, pct, simple };
});
