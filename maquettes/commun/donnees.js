// Chiffres d'exemple inventés, communs aux six maquettes.
(function () {
  const J = 864e5, AUJ = '2026-12-24', AUD = 0.607;
  const iso = n => new Date(n * J).toISOString().slice(0, 10), num = d => Date.parse(d + 'T00:00:00Z') / J;
  const BANQUES = [
    { id: 'france', nom: 'Banque française', sigle: 'BF', couleur: '#1f6f5c' },
    { id: 'westpac', nom: 'Westpac', sigle: 'W', couleur: '#c8102e' },
    { id: 'bricks', nom: 'Bricks', sigle: 'B', couleur: '#e07a1f' },
    { id: 'crypto', nom: 'Cryptos', sigle: '₿', couleur: '#6b5bd2' }];
  // solde dans la devise du compte ; taux en % par an (0 = non rémunéré) ; de = solde il y a deux ans
  const COMPTES = [
    { id: 'courant', banque: 'france', nom: 'Compte courant', devise: 'EUR', solde: 1842.36, taux: 0, de: 1150, vie: 1 },
    { id: 'livret', banque: 'france', nom: 'Livret A', devise: 'EUR', solde: 8450, taux: 1.7, de: 5200 },
    { id: 'choice', banque: 'westpac', nom: 'Choice', devise: 'AUD', solde: 2316.8, taux: 0, de: 900, vie: 1 },
    { id: 'life', banque: 'westpac', nom: 'Life', devise: 'AUD', solde: 11240.55, taux: 5.5, de: 1500 },
    { id: 'parts', banque: 'bricks', nom: 'Parts immobilières', devise: 'EUR', solde: 1260, taux: 7.8, de: 400 },
    { id: 'btc', banque: 'crypto', nom: 'Bitcoin', devise: 'EUR', solde: 2093.4, taux: 0, de: 700, vie: 2 }];
  const N = 730, t = num(AUJ);
  COMPTES.forEach((c, k) => {
    let g = 41 + k * 97; const r = () => (g = g * 16807 % 2147483647) / 2147483647 - .5; let b = 0; c.fx = c.devise === 'AUD' ? AUD : 1; c.eur = c.solde * c.fx;
    c.historique = Array.from({ length: N + 1 }, (_, i) => {
      const p = i / N; let v = c.de + (c.solde - c.de) * (c.vie ? p : Math.floor(p * 24) / 24);
      if (c.vie === 1) v *= 1 + .32 * (.5 - (i % 30) / 30) * Math.min(1, (N - i) / 30) + .05 * r() * Math.min(1, (N - i) / 5);
      if (c.vie === 2) { b = b * .985 + r() * .07; v *= 1 + b * Math.min(1, (N - i) / 40); }
      return { d: iso(t - N + i), v: i === N ? c.solde : Math.max(0, Math.round(v * 100) / 100) };
    });
  });
  // Solde futur si rien ne change : intérêts composés chaque mois. Un point par mois.
  const prevoir = (c, mois = 120) => Array.from({ length: mois + 1 }, (_, i) => { const d = new Date(AUJ + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + i); return { d: d.toISOString().slice(0, 10), v: c.solde * (1 + c.taux / 1200) ** i }; });
  const total = COMPTES.reduce((s, c) => s + c.eur, 0);
  const totalHistorique = COMPTES[0].historique.map((p, i) => ({ d: p.d, v: COMPTES.reduce((s, c) => s + c.historique[i].v * c.fx, 0) }));
  const totalPrevu = (mois = 120) => { const P = COMPTES.map(c => prevoir(c, mois)); return P[0].map((p, i) => ({ d: p.d, v: P.reduce((s, l, k) => s + l[i].v * COMPTES[k].fx, 0) })); };
  const MOUVEMENTS = { // derniers mouvements : [date, libellé, montant dans la devise du compte]
    courant: [['2026-12-22', 'Supermarché', -42.18], ['2026-12-20', 'Vers Livret A', -150], ['2026-12-18', 'Forfait mobile', -12.99], ['2026-12-15', 'Virement reçu', 480], ['2026-12-12', 'Assurance', -31.4]],
    livret: [['2026-12-20', 'Depuis Compte courant', 150], ['2026-11-20', 'Depuis Compte courant', 150], ['2026-10-20', 'Depuis Compte courant', 150]],
    choice: [['2026-12-23', 'Courses', -56.3], ['2026-12-21', 'Station-service', -68.1], ['2026-12-19', 'Salaire', 1120], ['2026-12-18', 'Vers Life', -500], ['2026-12-16', 'Café', -5.5]],
    life: [['2026-12-18', 'Depuis Choice', 500], ['2026-11-30', 'Intérêts', 47.9], ['2026-11-18', 'Depuis Choice', 500], ['2026-10-31', 'Intérêts', 45.2]],
    parts: [['2026-12-10', 'Loyers', 8.1], ['2026-11-10', 'Loyers', 7.9]], btc: [['2026-11-04', 'Achat', 200], ['2026-08-02', 'Achat', 200]] };
  const eur = (v, k = 2) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: k, maximumFractionDigits: k }).format(v).replace(/\u202f/g, '\u00a0') + '\u00a0€';
  const argent = (v, dev, k = 2) => dev === 'AUD' ? eur(v, k).replace('€', '$') : eur(v, k);
  const dateFr = d => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'));
  self.Donnees = { AUJ, BANQUES, COMPTES, MOUVEMENTS, total, totalHistorique, totalPrevu, prevoir, eur, argent, dateFr, comptesDe: b => COMPTES.filter(c => c.banque === b), totalBanque: b => COMPTES.filter(c => c.banque === b).reduce((s, c) => s + c.eur, 0), TAUX_AUD: AUD };
})();
