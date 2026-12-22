// Les données : lecture en direct de la base, contrôle de chaque ligne, écriture avec historique.
(function () {
  const C = self.Calcul, COLL = ['comptes', 'projets', 'biens', 'soldes', 'operations', 'previsions', 'suivi', 'taux', 'journal', 'reglages', 'guide'];
  const TYPES = ['depense', 'remboursement', 'revenu', 'depot', 'retrait', 'interet', 'loyer', 'virement'], CLASSES = ['liquidites', 'epargne', 'placements', 'crypto', 'immobilier', 'dettes'];
  const date = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(C.num(v)) && C.iso(C.num(v)) === v, nb = v => typeof v === 'number' && isFinite(v), dev = v => typeof v === 'string' && (/^[A-Z]{3}$/.test(v) || C.CRYPTOS.includes(v)), txt = v => typeof v === 'string' && v.trim() !== '', obj = v => !!v && typeof v === 'object' && !Array.isArray(v), nbOuVide = v => v == null || nb(v);
  const tauxOk = t => t == null || obj(t) && ['annuel', 'base', 'bonus', 'extra', 'plafondExtra', 'achatsRequis'].every(k => nbOuVide(t[k])) && (t.verifie == null || date(t.verifie)) && (t.modele !== 'westpac-life' || ['base', 'bonus', 'extra', 'plafondExtra'].every(k => nb(t[k])));
  const pos = v => nb(v) && v >= 0, posOuVide = v => v == null || pos(v);
  const pretOk = p => p == null || obj(p) && nb(p.capital) && p.capital > 0 && pos(p.taux) && p.taux < 100 && Number.isInteger(p.mois) && p.mois > 0 && p.mois <= 600 && date(p.debut) && posOuVide(p.assurance) && (p.mensualite == null || nb(p.mensualite) && p.mensualite > p.capital * p.taux / 1200);
  const achatOk = a => a == null || obj(a) && ['prix', 'notairePct', 'emprunt', 'tauxPret', 'dureeAns', 'loyer', 'charges'].every(k => posOuVide(a[k])) && (a.fait == null || typeof a.fait === 'boolean') && !(a.emprunt > 0 && !(a.dureeAns > 0));
  // Une ligne mal écrite n'est ni affichée ni comptée : elle est signalée dans « Données ».
  const REGLES = {
    comptes: x => !txt(x.nom) ? 'nom manquant' : !CLASSES.includes(x.classe) ? 'classe inconnue' : !dev(x.devise) ? 'devise invalide' : x.ouvert != null && !date(x.ouvert) ? 'date d’ouverture invalide' : !tauxOk(x.taux) ? 'taux invalide' : !nbOuVide(x.impot) ? 'impôt invalide' : !posOuVide(x.investi) ? 'montant payé invalide' : !pretOk(x.pret) ? 'prêt mal écrit' : x.pret && x.classe !== 'dettes' ? 'un prêt est un compte à part, de classe dettes' : null,
    biens: (x, S) => !(x.compte in S.comptes) ? 'compte inconnu : ' + x.compte : !txt(x.nom) ? 'nom manquant' : !(nb(x.parts) && x.parts > 0) ? 'nombre de parts invalide' : !pos(x.prixAchat) ? 'prix d’achat invalide' : ![x.prixPart, x.rendement].every(posOuVide) ? 'prix ou rendement invalide' : [x.depuis, x.fin, x.date].some(d => d != null && !date(d)) ? 'date invalide' : null,
    soldes: (x, S) => !(x.compte in S.comptes) ? 'compte inconnu : ' + x.compte : !date(x.date) ? 'date invalide' : !nb(x.solde) ? 'solde invalide' : S.comptes[x.compte].classe === 'dettes' && x.solde > 0 ? 'une dette s’écrit en négatif' : null,
    operations: (x, S) => !(x.compte in S.comptes) ? 'compte inconnu : ' + x.compte : !date(x.date) ? 'date invalide' : !(nb(x.montant) && x.montant > 0) ? 'montant invalide (toujours positif)' : !dev(x.devise) ? 'devise invalide' : !TYPES.includes(x.type) ? 'type inconnu : ' + x.type : x.type === 'virement' && x.vers && !(x.vers in S.comptes) ? 'compte de destination inconnu' : x.projet && x.projet !== 'aucun' && !(x.projet in S.projets) ? 'projet inconnu : ' + x.projet : null,
    projets: x => !txt(x.nom) ? 'nom manquant' : !dev(x.devise) ? 'devise invalide' : ![x.budget, x.epargne, x.versementMensuel].every(nbOuVide) ? 'budget, épargne ou versement invalide' : x.debut != null && !date(x.debut) ? 'date de début invalide' : x.regles != null && !(Array.isArray(x.regles) && x.regles.every(r => obj(r) && txt(r.compte))) ? 'règles mal écrites (une liste est attendue)' : x.categories != null && !(obj(x.categories) && Object.values(x.categories).every(c => obj(c) && nbOuVide(c.budget))) ? 'catégories mal écrites' : !achatOk(x.achat) ? 'achat mal écrit' : null,
    previsions: (x, S) => !(x.projet in S.projets) ? 'projet inconnu : ' + x.projet : !(nb(x.montant) && x.montant >= 0) ? 'montant invalide' : !dev(x.devise) ? 'devise invalide' : !txt(x.libelle) ? 'libellé manquant' : null,
    suivi: x => !txt(x.compte) || !/^\d{4}-\d\d$/.test(x.mois || '') ? 'compte ou mois manquant' : !nbOuVide(x.achats) ? 'nombre d’achats invalide' : null,
    taux: x => !obj(x.jours) ? 'jours manquants' : null,
    journal: x => !txt(x.quand) || isNaN(Date.parse(x.quand)) ? 'date invalide' : !(Array.isArray(x.modifs) && x.modifs.every(m => obj(m) && /^[^/]+\/[^/]+$/.test(m.chemin || ''))) ? 'modifs mal écrites' : null
  };
  const vide = () => Object.fromEntries(COLL.map(c => [c, {}]));
  function lire(brut, jour = C.aujourdhui('Australia/Sydney')) { // brut : { collection: { id: données } } → données propres + lignes rejetées
    const S = { refus: [] }; for (const c of COLL) S[c] = Object.create(null);
    for (const c of COLL) for (const id in brut[c]) { const x = brut[c][id], m = REGLES[c] && REGLES[c](x, S); if (m) S.refus.push({ chemin: c + '/' + id, motif: m }); else S[c][id] = { ...x, id }; }
    const T = {}; for (const m in S.taux) for (const j in S.taux[m].jours) { const v = S.taux[m].jours[j]; if (date(j) && obj(v)) T[j] = v; else S.refus.push({ chemin: 'taux/' + m, motif: 'jour mal écrit : ' + j }); } S.change = T;
    S.listeComptes = Object.values(S.comptes).filter(c => !c.archive).sort((a, b) => (a.ordre ?? 99) - (b.ordre ?? 99) || (a.nom < b.nom ? -1 : 1));
    S.idx = C.indexerSoldes(Object.values(S.soldes));
    // Un prêt se calcule tout seul : le capital restant dû est ajouté comme relevé « calculé », jamais enregistré dans la base.
    // Il n'entre dans le total qu'à partir du jour où le bien (sinon un autre compte) est connu : une dette sans son bien ferait une courbe fausse.
    S.echeances = {}; const premier = l => l.map(i => S.idx[i] && S.idx[i][0].date).filter(Boolean).sort()[0], autres = premier(Object.values(S.comptes).filter(c => !c.pret).map(c => c.id));
    for (const c of Object.values(S.comptes)) if (c.pret) {
      const l = S.echeances[c.id] = C.relevesPret(c.pret, S.idx[c.id] || [], jour), attend = c.bien in S.comptes && !premier([c.bien]), d0 = premier([c.bien]) || autres, i = d0 ? l.findLastIndex(r => r.date <= d0) : -1;
      if (attend) { S.idx[c.id] = []; continue; } // la valeur du bien n'est pas encore connue
      S.idx[c.id] = i < 0 || l[i].date === d0 ? l.slice(Math.max(0, i)) : [{ date: d0, solde: l[i].solde, calcule: true }, ...l.slice(i + 1)];
      if (!c.ouvert && !(d0 > c.pret.debut)) Object.defineProperty(c, 'ouvert', { value: c.pret.debut, enumerable: false });
    }
    S.listeBiens = Object.values(S.biens).sort((a, b) => (a.ordre ?? 99) - (b.ordre ?? 99) || (a.nom < b.nom ? -1 : 1));
    // Un compte clôturé à zéro reste dans l'historique : sinon l'argent qui en est parti ressemblerait à un gain.
    S.listeHisto = [...S.listeComptes, ...Object.values(S.comptes).filter(c => c.archive && (S.idx[c.id] || []).length && Math.abs(S.idx[c.id][S.idx[c.id].length - 1].solde) < (C.CRYPTOS.includes(c.devise) ? 1e-8 : .005))];
    S.ops = Object.values(S.operations).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? 1 : -1); S.prev = Object.values(S.previsions).sort((a, b) => (a.ordre ?? 99) - (b.ordre ?? 99));
    S.listeProjets = Object.values(S.projets).filter(p => !p.archive).sort((a, b) => (a.ordre ?? 99) - (b.ordre ?? 99));
    return S;
  }
  const canon = v => v === undefined ? 'null' : v && typeof v === 'object' ? Array.isArray(v) ? '[' + v.map(canon).join() + ']' : '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join() + '}' : JSON.stringify(v);
  const copie = v => v == null ? null : JSON.parse(JSON.stringify(v));

  function Base(db, { change, erreur }) {
    const brut = vide(), lots = {}, echecs = new Set(); let pret = false, perdu = false, attente = 0, tard;
    const signaler = () => { if (!attente) pret = true; change(); };
    const suivre = (coll, req, lot, limite) => {
      attente++; let premier = true; const cle = coll + lot; lots[cle] = {};
      req.onSnapshot(s => {
        if (premier && s.metadata.fromCache && s.empty) return; // rien de confirmé : on attend la vraie réponse
        lots[cle] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); lots[cle].__plein = undefined; delete lots[cle].__plein;
        brut[coll] = Object.assign({}, ...Object.keys(lots).filter(k => k === coll || k.startsWith(coll + '#')).map(k => lots[k]));
        if (limite && s.size >= limite) erreur(`Trop de lignes dans « ${coll} » : certaines ne sont pas affichées.`);
        if (premier) { premier = false; attente--; } clearTimeout(tard); tard = setTimeout(signaler, 30);
      }, e => { perdu = true; if (premier) { premier = false; attente--; echecs.add(coll); } erreur('La base ne répond plus. Recharge la page. (' + e.code + ')'); clearTimeout(tard); tard = setTimeout(signaler, 30); });
    };
    for (const c of ['comptes', 'projets', 'biens', 'previsions', 'suivi', 'taux', 'reglages', 'guide']) suivre(c, db.collection(c).limit(1000), '', 1000);
    suivre('journal', db.collection('journal').orderBy('quand', 'desc').limit(300), '');
    const an = +C.aujourdhui('Australia/Sydney').slice(0, 4);
    for (const c of ['soldes', 'operations']) { // par semestre : une seule requête est plafonnée à 1 000 lignes
      suivre(c, db.collection(c).where('date', '<', '2026-01-01').limit(1000), '#0', 1000);
      for (let a = 2026; a <= an + 1; a++) for (const [x, y] of [[`${a}-01-01`, `${a}-07-01`], [`${a}-07-01`, `${a + 1}-01-01`]]) suivre(c, db.collection(c).where('date', '>=', x).where('date', '<', y).limit(1000), '#' + x, 1000);
    }
    const refDe = ch => db.doc(ch);
    const poser = (ch, v) => v === null ? refDe(ch).delete() : refDe(ch).set(v);
    // Sans ces collections, un total serait faux : mieux vaut ne rien afficher.
    const incomplet = () => ['comptes', 'biens', 'soldes', 'operations', 'projets', 'previsions', 'suivi', 'taux'].filter(c => echecs.has(c));
    return { brut, estPret: () => pret, incomplet, perdu: () => perdu, async ecrire(modifs, entree) {
      const faits = [], jr = 'journal/' + entree.id;
      try { await refDe(jr).set(entree.data); } catch { throw new Error('la base ne répond pas, rien n’a changé'); }
      try {
        for (const m of modifs) { faits.push(m); await poser(m.chemin, m.apres); }
        if (entree.annule) await refDe('journal/' + entree.annule).update({ annule: true });
      } catch (e) { // la base n'a pas d'écriture groupée depuis une page : on remet tout comme avant
        try { for (const m of faits.reverse()) { const s = await refDe(m.chemin).get(); if (canon(s.exists ? s.data() : null) !== canon(m.avant)) await poser(m.chemin, m.avant); } await refDe(jr).delete(); }
        catch { throw new Error('la base a coupé au milieu. Regarde le dernier changement dans Historique, puis annule-le si besoin'); }
        throw new Error('la base a refusé, rien n’a changé');
      }
    }, async taux(mois, jour, valeurs) { const c = 'taux/' + mois, s = await refDe(c).get(); if (s.exists) await refDe(c).update({ jours: { [jour]: valeurs } }); else if (!s.metadata.fromCache) await refDe(c).set({ mois, source: 'fawazahmed0/currency-api', sens: '1 unité = x EUR', jours: { [jour]: valeurs } }); } };
  }
  function Memoire(donnees, change) { // les exemples : tout marche, rien n'est enregistré
    const brut = Object.assign(vide(), donnees);
    const poser = (ch, v) => { const [c, id] = ch.split('/'); brut[c] = { ...brut[c] }; if (v === null) delete brut[c][id]; else brut[c][id] = v; };
    return { brut, estPret: () => true, incomplet: () => [], perdu: () => false, async ecrire(modifs, entree) { poser('journal/' + entree.id, entree.data); modifs.forEach(m => poser(m.chemin, m.apres)); if (entree.annule) poser('journal/' + entree.annule, { ...brut.journal[entree.annule], annule: true }); change(); }, async taux() {} };
  }
  // Toute modification passe ici : l'état d'avant et d'après part dans l'historique.
  async function enregistrer(source, resume, changements, annule) {
    const lu = ch => { const [c, id] = ch.split('/'); return copie(source.brut[c][id]); }, modifs = changements.map(m => ({ chemin: m.chemin, avant: lu(m.chemin), apres: m.apres === null ? null : copie(m.apres) })).filter(m => canon(m.avant) !== canon(m.apres));
    if (!modifs.length) return false;
    const quand = new Date().toISOString(), id = quand.slice(0, 19).replace(/:/g, '-') + '_' + Math.random().toString(36).slice(2, 6);
    await source.ecrire(modifs, { id, data: { quand, auteur: 'moi', resume, modifs, annule: false }, annule }); return true;
  }
  function preparerAnnulation(source, entree) {
    const conflits = []; for (const m of entree.modifs) { const [c, id] = m.chemin.split('/'); if (canon(source.brut[c] && source.brut[c][id]) !== canon(m.apres)) conflits.push(m.chemin); }
    return { conflits, changements: [...entree.modifs].reverse().map(m => ({ chemin: m.chemin, apres: m.avant ?? null })) };
  }
  self.Donnees = { COLL, TYPES, CLASSES, lire, Base, Memoire, enregistrer, preparerAnnulation, vide, canon };
})();
