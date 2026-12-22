// Les données : lecture en direct de la base, contrôle de chaque ligne, écriture avec historique.
(function () {
  const C = self.Calcul, COLL = ['comptes', 'soldes', 'operations', 'projets', 'previsions', 'suivi', 'taux', 'journal', 'reglages', 'guide'];
  const TYPES = ['depense', 'remboursement', 'revenu', 'depot', 'retrait', 'interet', 'virement'], CLASSES = ['liquidites', 'epargne', 'placements', 'crypto', 'immobilier'];
  const date = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(C.num(v)) && C.iso(C.num(v)) === v, nb = v => typeof v === 'number' && isFinite(v), dev = v => typeof v === 'string' && /^[A-Z]{3}$/.test(v), txt = v => typeof v === 'string' && v.trim() !== '';
  // Une ligne mal écrite n'est ni affichée ni comptée : elle est signalée dans « Données ».
  const REGLES = {
    comptes: x => !txt(x.nom) ? 'nom manquant' : !CLASSES.includes(x.classe) ? 'classe inconnue' : !dev(x.devise) ? 'devise invalide' : x.ouvert != null && !date(x.ouvert) ? 'date d’ouverture invalide' : null,
    soldes: (x, S) => !(x.compte in S.comptes) ? 'compte inconnu : ' + x.compte : !date(x.date) ? 'date invalide' : !nb(x.solde) ? 'solde invalide' : null,
    operations: (x, S) => !(x.compte in S.comptes) ? 'compte inconnu : ' + x.compte : !date(x.date) ? 'date invalide' : !(nb(x.montant) && x.montant > 0) ? 'montant invalide (toujours positif)' : !dev(x.devise) ? 'devise invalide' : !TYPES.includes(x.type) ? 'type inconnu : ' + x.type : x.type === 'virement' && x.vers && !(x.vers in S.comptes) ? 'compte de destination inconnu' : null,
    projets: x => !txt(x.nom) ? 'nom manquant' : !dev(x.devise) ? 'devise invalide' : null,
    previsions: (x, S) => !(x.projet in S.projets) ? 'projet inconnu : ' + x.projet : !(nb(x.montant) && x.montant >= 0) ? 'montant invalide' : !dev(x.devise) ? 'devise invalide' : !txt(x.libelle) ? 'libellé manquant' : null,
    suivi: x => !txt(x.compte) || !/^\d{4}-\d\d$/.test(x.mois || '') ? 'compte ou mois manquant' : null
  };
  const vide = () => Object.fromEntries(COLL.map(c => [c, {}]));
  function lire(brut) { // brut : { collection: { id: données } } → données propres + lignes rejetées
    const S = { refus: [] }; for (const c of COLL) S[c] = {};
    for (const c of COLL) for (const id in brut[c]) { const x = brut[c][id], m = REGLES[c] && REGLES[c](x, S); if (m) S.refus.push({ chemin: c + '/' + id, motif: m }); else S[c][id] = { ...x, id }; }
    const T = {}; for (const m in S.taux) Object.assign(T, S.taux[m].jours || {}); S.change = T;
    S.listeComptes = Object.values(S.comptes).filter(c => !c.archive).sort((a, b) => (a.ordre ?? 99) - (b.ordre ?? 99) || (a.nom < b.nom ? -1 : 1));
    S.idx = C.indexerSoldes(Object.values(S.soldes)); S.ops = Object.values(S.operations).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? 1 : -1); S.prev = Object.values(S.previsions).sort((a, b) => (a.ordre ?? 99) - (b.ordre ?? 99));
    S.listeProjets = Object.values(S.projets).filter(p => !p.archive).sort((a, b) => (a.ordre ?? 99) - (b.ordre ?? 99));
    return S;
  }
  const canon = v => v === undefined ? 'null' : v && typeof v === 'object' ? Array.isArray(v) ? '[' + v.map(canon).join() + ']' : '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join() + '}' : JSON.stringify(v);
  const copie = v => v == null ? null : JSON.parse(JSON.stringify(v));

  function Base(db, { change, erreur }) {
    const brut = vide(), lots = {}; let pret = false, attente = 0, tard;
    const signaler = () => { if (!attente) pret = true; change(); };
    const suivre = (coll, req, lot, limite) => {
      attente++; let premier = true; const cle = coll + lot; lots[cle] = {};
      req.onSnapshot(s => {
        if (premier && s.metadata.fromCache && s.empty) return; // rien de confirmé : on attend la vraie réponse
        lots[cle] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); lots[cle].__plein = undefined; delete lots[cle].__plein;
        brut[coll] = Object.assign({}, ...Object.keys(lots).filter(k => k === coll || k.startsWith(coll + '#')).map(k => lots[k]));
        if (limite && s.size >= limite) erreur(`Trop de lignes dans « ${coll} » : certaines ne sont pas affichées.`);
        if (premier) { premier = false; attente--; } clearTimeout(tard); tard = setTimeout(signaler, 30);
      }, e => { if (premier) { premier = false; attente--; } erreur('La base ne répond plus. Recharge la page. (' + e.code + ')'); });
    };
    for (const c of ['comptes', 'projets', 'previsions', 'suivi', 'taux', 'reglages', 'guide']) suivre(c, db.collection(c).limit(1000), '', 1000);
    suivre('journal', db.collection('journal').orderBy('quand', 'desc').limit(300), '');
    const an = +C.aujourdhui('Australia/Sydney').slice(0, 4);
    for (const c of ['soldes', 'operations']) { // par semestre : une seule requête est plafonnée à 1 000 lignes
      suivre(c, db.collection(c).where('date', '<', '2026-01-01').limit(1000), '#0', 1000);
      for (let a = 2026; a <= an + 1; a++) for (const [x, y] of [[`${a}-01-01`, `${a}-07-01`], [`${a}-07-01`, `${a + 1}-01-01`]]) suivre(c, db.collection(c).where('date', '>=', x).where('date', '<', y).limit(1000), '#' + x, 1000);
    }
    const refDe = ch => db.doc(ch);
    return { brut, estPret: () => pret, async ecrire(modifs, entree) {
      await refDe('journal/' + entree.id).set(entree.data);
      for (const m of modifs) { if (m.apres === null) await refDe(m.chemin).delete(); else await refDe(m.chemin).set(m.apres); }
      if (entree.annule) await refDe('journal/' + entree.annule).update({ annule: true });
    }, async taux(mois, jour, valeurs) { const c = 'taux/' + mois, s = await refDe(c).get(); if (s.exists) await refDe(c).update({ jours: { [jour]: valeurs } }); else if (!s.metadata.fromCache) await refDe(c).set({ mois, source: 'fawazahmed0/currency-api', sens: '1 unité = x EUR', jours: { [jour]: valeurs } }); } };
  }
  function Memoire(donnees, change) { // les exemples : tout marche, rien n'est enregistré
    const brut = Object.assign(vide(), donnees);
    const poser = (ch, v) => { const [c, id] = ch.split('/'); brut[c] = { ...brut[c] }; if (v === null) delete brut[c][id]; else brut[c][id] = v; };
    return { brut, estPret: () => true, async ecrire(modifs, entree) { poser('journal/' + entree.id, entree.data); modifs.forEach(m => poser(m.chemin, m.apres)); if (entree.annule) poser('journal/' + entree.annule, { ...brut.journal[entree.annule], annule: true }); change(); }, async taux() {} };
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
