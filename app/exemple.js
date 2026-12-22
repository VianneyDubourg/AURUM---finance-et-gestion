// Chiffres d'exemple, entièrement fictifs. Ils ne sont jamais écrits dans la base : ils disparaissent dès que le premier vrai compte existe.
(function () {
  const C = self.Calcul;
  // Cours réels du 22 décembre 2026, utilisés seulement si la base ne répond pas.
  const SECOURS = { '2026-12-22': { AUD: 0.60677534, USD: 0.93584341, GBP: 1.1942734, THB: 0.027423022, BTC: 41868.077, ETH: 1365.49 } };
  const LIFE = { modele: 'westpac-life', base: 0.1, bonus: 5.4, extra: 0.7, plafondExtra: 150000, achatsRequis: 20, verifie: '2026-11-13' };
  function exemple(cas, taux, auj) {
    let g = 77; const r = () => (g = (g * 16807) % 2147483647) / 2147483647, S = { comptes: {}, biens: {}, soldes: {}, operations: {}, projets: {}, previsions: {}, suivi: {}, journal: {}, reglages: {} };
    const aud = C.change(taux, 'AUD', auj).taux, B = {
      'courant-france': { nom: 'Compte courant France', classe: 'liquidites', pays: 'France', etablissement: 'Banque française', devise: 'EUR', taux: { modele: 'simple', annuel: 0 }, impot: 0, ordre: 1 },
      'livret-a': { nom: 'Livret A', classe: 'epargne', pays: 'France', etablissement: 'Banque française', devise: 'EUR', taux: { modele: 'simple', annuel: 1.7 }, capitalisation: 'annuelle', impot: 0, ordre: 2 },
      'westpac-choice': { nom: 'Westpac Choice', classe: 'liquidites', pays: 'Australie', etablissement: 'Westpac', devise: 'AUD', taux: { modele: 'simple', annuel: 0 }, impot: 0, ordre: 3 },
      'westpac-life': { nom: 'Westpac Life', classe: 'epargne', pays: 'Australie', etablissement: 'Westpac', devise: 'AUD', taux: LIFE, carteLiee: 'westpac-choice', impot: 15, ordre: 4 },
      actions: { nom: 'Portefeuille d’actions', classe: 'placements', pays: 'France', etablissement: 'Courtier', devise: 'EUR', taux: { modele: 'simple', annuel: 0 }, impot: 31.4, ordre: 5 },
      immeuble: { nom: 'Immeuble', classe: 'immobilier', pays: 'France', etablissement: 'En direct', devise: 'EUR', taux: { modele: 'simple', annuel: 0 }, impot: 0, investi: 4600000, ordre: 6 },
      'pret-immeuble': { nom: 'Prêt de l’immeuble', classe: 'dettes', pays: 'France', etablissement: 'Banque française', devise: 'EUR', bien: 'immeuble', pret: { capital: 1800000, taux: 3.4, mois: 240, debut: C.datePlusMois(auj, -64), assurance: 210 }, impot: 0, ordre: 8 },
      bricks: { nom: 'Bricks', classe: 'immobilier', pays: 'France', etablissement: 'Bricks', devise: 'EUR', taux: { modele: 'simple', annuel: 0 }, impot: 31.4, ordre: 9 },
      bitcoin: { nom: 'Bitcoin', classe: 'crypto', pays: 'Monde', etablissement: 'Portefeuille', devise: 'BTC', taux: { modele: 'simple', annuel: 0 }, impot: 31.4, investi: cas === 'g' ? 380000 : 9800, ordre: 7 } };
    const V = { p: { 'courant-france': 3.2, 'westpac-choice': 3.5 }, m: { 'courant-france': 18240.35, 'livret-a': 22950, 'westpac-choice': 31480.2, bitcoin: .34, bricks: 3260 }, g: { 'courant-france': 184300, 'livret-a': 22950, 'westpac-choice': 96500, actions: 6480000, immeuble: 5150000, bitcoin: 14.2, bricks: 3260 } }[cas]; if (!C.change(taux, 'BTC', auj)) delete V.bitcoin;
    const cible = { p: 10, m: 500000, g: 14000000 }[cas], autres = Object.entries(V).reduce((t, [k, v]) => t + v * C.change(taux, B[k].devise, auj).taux, 0) + (cas === 'g' ? C.relevesPret(B['pret-immeuble'].pret, [], auj).pop().solde : 0);
    if (cas === 'g') S.comptes['pret-immeuble'] = B['pret-immeuble'];
    V['westpac-life'] = C.arr((cible - autres) / aud);
    const debut = C.plus(auj, -364), semaines = 364;
    for (const k in V) {
      S.comptes[k] = B[k]; const pente = { 'courant-france': .1, 'livret-a': .25, 'westpac-choice': .2, 'westpac-life': .5, actions: .22, immeuble: .06, bitcoin: .35, bricks: .8 }[k];
      for (let i = 0, h = 0; i <= semaines; i++) { const d = C.plus(debut, i), p = i / semaines, calme = ['westpac-life', 'livret-a', 'immeuble', 'bricks', 'bitcoin'].includes(k), bruit = calme ? 0 : (h = h * .96 + (r() - .5) * .022) * Math.min(1, (1 - p) * 6); S.soldes[`${k}_${d}`] = { compte: k, date: d, solde: i === semaines ? V[k] : C.arr(V[k] * (1 - pente * (1 - (k === 'bitcoin' || k === 'bricks' ? Math.floor(p * 12) / 12 : p)) + bruit), k === 'bitcoin' ? 8 : 2) }; }
    }
    const op = (date, compte, montant, libelle, type, plus) => { if (date > auj || !(montant > 0)) return; const o = { date, compte, montant: C.arr(montant), devise: B[compte].devise, libelle, type, ...plus }; S.operations[C.idOperation(o, i => i in S.operations)] = o; };
    // Intérêts et versements sur l'épargne
    for (let i = 11; i >= 0; i--) { const m = C.moisPlus(auj.slice(0, 7), -i), d = m + '-01', s = C.soldeAu(B['westpac-life'], Object.values(S.soldes).filter(x => x.compte === 'westpac-life'), d); if (s && d > debut) op(d, 'westpac-life', s.solde * .055 / 12, 'Intérêts', 'interet'); op(m + '-04', 'westpac-choice', cas === 'p' ? 1 : 400, 'Vers l’épargne', 'virement', { vers: 'westpac-life' }); }
    // Projet Australie
    S.projets.australie = { nom: 'Australie', type: 'voyage', devise: 'EUR', budget: 9000, debut: '2026-09-15', ordre: 1, regles: [{ compte: 'courant-france', depuis: '2026-09-15' }, { compte: 'westpac-choice' }], categories: { depart: { nom: 'Vol et visa', budget: 1700 }, voiture: { nom: 'Voiture et essence', budget: 2600 }, courses: { nom: 'Courses', budget: 1700 }, logement: { nom: 'Logement', budget: 1300 }, sorties: { nom: 'Sorties et cafés', budget: 900 }, quotidien: { nom: 'Vie quotidienne', budget: 800 } } };
    op('2026-07-10', 'courant-france', 1040, 'Vol aller', 'depense', { projet: 'australie', categorie: 'depart' }); op('2026-07-02', 'courant-france', 415, 'Visa', 'depense', { projet: 'australie', categorie: 'depart' });
    const L = [['courses', 'Supermarché', 18, 74], ['courses', 'Marché', 9, 28], ['voiture', 'Station-service', 42, 96], ['sorties', 'Café', 5, 12], ['sorties', 'Restaurant', 22, 58], ['quotidien', 'Forfait mobile', 25, 25], ['quotidien', 'Laverie', 6, 12], ['courses', 'Supermarché', 12, 46]];
    const jour = +auj.slice(8), mois = auj.slice(0, 7); let d = '2026-09-15', n = 0; if (d < C.plus(auj, -200)) d = C.plus(auj, -200);
    for (; d < C.plus(mois + '-01', -5); d = C.plus(d, 1)) if (r() < .72) { const [c, l, a, b] = L[r() * L.length | 0]; op(d, r() < .25 && d < '2026-10-10' ? 'courant-france' : 'westpac-choice', a + r() * (b - a), l, 'depense', { categorie: c }); if (n++ % 13 === 4) op(d, 'westpac-choice', 180 + r() * 40, 'Auberge, la semaine', 'depense', { categorie: 'logement' }); }
    for (let i = 0; i < 17; i++) { const [c, l, a, b] = L[i % L.length]; op(`${mois}-${String(1 + Math.floor(i * jour / 17)).padStart(2, '0')}`, 'westpac-choice', a + r() * (b - a), l, 'depense', { categorie: c }); }
    // Des parts de Bricks et leurs loyers, puis un appartement en rêve
    if (V.bricks) {
      [['Immeuble à Lille', 120, 10, 10.4, 8.6], ['Résidence à Angers', 90, 10, 10, 7.9], ['Local à Bordeaux', 100, 10, 10, 9.2]].forEach(([nom, n, pa, pp, rd], i) => S.biens['bricks_' + C.slug(nom)] = { compte: 'bricks', nom, parts: n, prixAchat: pa, prixPart: pp, rendement: rd, date: auj, ordre: i });
      for (let i = 9; i >= 0; i--) op(C.moisPlus(auj.slice(0, 7), -i) + '-10', 'bricks', 12.4 + (9 - i) * .95, 'Loyers du mois', 'loyer');
      S.projets.appartement = { nom: 'Mon premier appartement', type: 'appartement', devise: 'EUR', epargne: 9000, versementMensuel: 650, ordre: 3, achat: { prix: 142000, notairePct: 8, emprunt: 140000, tauxPret: 3.5, dureeAns: 20, loyer: 850, charges: 140 }, categories: { cuisine: { nom: 'Cuisine', budget: 5500 }, 'salle-de-bain': { nom: 'Salle de bain', budget: 4200 }, chambre: { nom: 'Chambre', budget: 1300 }, salon: { nom: 'Salon', budget: 1800 } } };
      [['meubles', 'Meubles de cuisine', 3200, 'cuisine'], ['douche', 'Douche', 1900, 'salle-de-bain'], ['parquet', 'Parquet', 900, 'salon']].forEach(([i, l, m, c], k) => S.previsions['appartement_' + i] = { projet: 'appartement', libelle: l, montant: m, devise: 'EUR', categorie: c, payee: false, ordre: k });
    }
    // Une idée de voyage
    S.projets['thailande-scooter'] = { nom: 'Tour de la Thaïlande en scooter', type: 'idee', devise: 'EUR', budget: 0, epargne: 640, versementMensuel: 220, ordre: 2, categories: { transport: { nom: 'Transport' }, equipement: { nom: 'Équipement' }, surplace: { nom: 'Sur place' } } };
    [['billet', 'Billet d’avion', 620, 'EUR', 'transport'], ['scooter', 'Scooter d’occasion', 32000, 'THB', 'transport'], ['sac', 'Sac à dos', 140, 'EUR', 'equipement'], ['nuits', 'Nuits, 30 jours', 15000, 'THB', 'surplace'], ['repas', 'Repas, 30 jours', 12000, 'THB', 'surplace']].forEach(([i, l, m, v, c], k) => S.previsions['thailande-scooter_' + i] = { projet: 'thailande-scooter', libelle: l, montant: m, devise: v, categorie: c, payee: false, ordre: k });
    return S;
  }
  self.Exemple = { exemple, SECOURS, LIFE };
})();
