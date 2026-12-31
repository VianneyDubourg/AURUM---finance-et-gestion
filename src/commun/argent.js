// « Où part mon argent » : range chaque opération des relevés dans une catégorie, et fait les totaux du mois. Rien n'est inventé : tout vient des lignes importées.
(function (racine, fabrique) { if (typeof module === 'object' && module.exports) module.exports = fabrique(require('./calcul')); else racine.Argent = fabrique(racine.Calcul); })(typeof self !== 'undefined' ? self : this, function (K) {
  const SORTES = { courses: 'Courses', restos: 'Restaurants et bars', logement: 'Logement', factures: 'Énergie, téléphone, Internet', abos: 'Abonnements', transport: 'Transport', voyages: 'Voyages', achats: 'Achats', sante: 'Santé', loisirs: 'Loisirs et sport', assurances: 'Assurances', impots: 'Impôts et taxes', credits: 'Crédits', banque: 'Frais bancaires', retraits: 'Retraits d’espèces', virements: 'Virements envoyés', divers: 'Divers', autre: 'À classer' };
  const HORS = { placement: 'Épargne et placements', interne: 'Entre mes comptes', revenu: 'Argent reçu' }; // ne sont pas des dépenses
  const TOUTES = { ...SORTES, ...HORS };
  const cents = v => Math.round(v * 100), mots = t => K.simple(t).replace(/[^a-z0-9]+/g, ' ').trim();

  // Ce qui est gardé d'un libellé : ni numéro de compte, ni numéro de carte, ni longue référence, ni date.
  const propre = t => String(t ?? '').replace(/\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/g, x => x.replace(/\D/g, '').length >= 10 ? ' ' : x).replace(/\b(?:CB|carte|card)?\s?(?:\*+|[x•]{2,})\s?\d{2,8}\b/gi, ' ').replace(/\b\d{1,2}[/.]\d{1,2}(?:[/.]\d{2,4})?\b|\b\d{4}-\d\d-\d\d\b/g, ' ').replace(/\d(?:[ -]?\d){5,}(?!-[A-Za-z])/g, ' ').replace(/[\s\u0000-\u001f]+/g, ' ').replace(/^[\s*:;,.-]+|[\s*:;,-]+$/g, '').slice(0, 60).trim() || 'Opération';

  const VIDES = new Set('carte cb paiement achat achats payment purchase prlv prelevement sepa vir virement virements tfr inst instantane faveur de du des la le les un une emis recu eftpos debit visa mastercard card pos withdrawal mobile internet online pty ltd sas sarl sa www com fr au aus aust australia the par pour web europe ref facture transaction direct transfer to from osko payid sumup sq paypal zettle'.split(' '));
  // Le nom du commerçant, réduit à ses deux premiers mots utiles : deux achats au même endroit se retrouvent ensemble.
  const cle = t => { const l = mots(t).split(' '), b = l.filter(w => w.length > 1 && !/\d/.test(w) && !VIDES.has(w)); return (b.length ? b.slice(0, 2) : l.slice(0, 3)).join(' ') || 'operation'; };
  const idDe = k => k.replace(/ /g, '_').slice(0, 80);

  // Dans l'ordre : la première règle qui convient gagne.
  const REGLES = [
    ['interne', 'mouvements? internes?|virement interne|internal transfer'],
    ['placement', 'bitstack|binance|coinbase|kraken|bitpanda|crypto com|bricks|trade republic|degiro|etoro|interactive brokers|saxo|vers livret|livret a|ldds|(?<!caisse d )epargne|assurance vie|pea|raiz|spaceship|commsec|selfwealth|stake|vanguard|term deposit|superannuation|placements?|westpac lif\\w*'],
    ['retraits', 'retraits?|dab|atm|cash out|cash withdrawal|especes'],
    ['impots', 'impots?|dgfip|tresor public|finances publiques|taxe (?:fonciere|habitation)|ato|australian taxation|urssaf|amendes?|taxes'],
    ['credits', 'echeance (?:de )?pret|prets?|credits? (?:immobilier|conso\\w*)|remboursement (?:de )?pret|loan|mortgage|cofidis|cetelem|sofinco|younited|floa|cofinoga|franfinance'],
    ['banque', 'cotisation carte|frais (?:bancaires?|de tenue|carte|sur|de change|paiement)|commissions?(?: d)?|agios?|interets? debiteurs?|account fee|monthly fee|transaction fee|foreign transaction|overdrawn|bank fees?'],
    ['assurances', 'assurances?|insurance|maif|macif|matmut|maaf|axa|allianz|groupama|gmf|direct assurance|luko|lemonade|aami|nrma|budget direct|allrisks'],
    ['restos', 'restaurants?|resto|uber ?eats|deliveroo|just eat|menulog|doordash|mc ?donald\\w*|mcdo|burger|kfc|quick|subway|starbucks|cafes?|coffee|pizz\\w+|sushi|kebab|tacos|brasserie|bistro\\w*|bars?|pub|boulangerie|bakery|patisserie|grill|domino\\w*|hungry jacks?|guzman\\w*|nandos?|bakehouse|hotel bar|brewery|tavern|traiteur|creperie|discotheques?|bws|dan murphys?|liquorland'],
    ['voyages', 'airbnb|booking|hotels?|hostels?|hostelworld|expedia|agoda|air france|qantas|jetstar|virgin australia|rex airlines|easyjet|ryanair|transavia|volotea|vueling|emirates|qatar airways|singapore air\\w*|airlines?|airways|kiwi com|voyages?|camping|big4|rentalcars|hertz|avis|europcar|sixt|britz|jucy|greyhound|ferry|visa application|vfs'],
    ['transport', 'sncf|ratp|navigo|tcl|tisseo|tbm|uber|bolt|didi|ola|taxi|heetch|blablacar|lime|velib|myki|opal|translink|transperth|ptv|metro|tramway|bus|train|parking|indigo|wilson park\\w*|secure park\\w*|peages?|autoroutes?|vinci|aprr|sanef|linkt|toll\\w*|total ?energies|total access|esso|shell|bp|caltex|ampol|7 eleven|united petroleum|mobil|carburants?|fuel|petrol|station service|norauto|feu vert|midas|speedy|supercheap auto|repco|rego|vicroads|service nsw|garage|mecanique|auto moto|controle technique'],
    ['factures', 'edf|engie|totalenergies|eni|ekwateur|octopus|veolia|suez|saur|eau|origin energy|agl|energy ?australia|red energy|alinta|water|sfr|orange|bouygues telecom|bouygues|free|free mobile|freebox|sosh|red by sfr|prixtel|telstra|optus|vodafone|boost mobile|amaysim|aldi mobile|felix mobile|telecom\\w*|telephonie|electricite|gaz|energie'],
    ['abos', 'netflix|spotify|deezer|disney ?plus|disney|canal|prime video|amazon prime|apple com bill|itunes|apple|google (?:one|storage|play)|google|youtube|icloud|microsoft|adobe|openai|chatgpt|anthropic|claude|dropbox|notion|patreon|audible|twitch|playstation network|nintendo|xbox|stan|binge|kayo|abonnements?|subscription|github|ovh|figma|canva'],
    ['courses', 'carrefour|leclerc|auchan|intermarche|lidl|aldi|monoprix|franprix|casino|super u|hyper u|systeme u|u express|cora|picard|biocoop|naturalia|grand frais|match|spar|vival|proxi|coles|woolworths|iga|foodworks|harris farm|drakes|costco|supermarches?|supermarkets?|supermarket|hypermarche|epicerie|grocer\\w*|alimentation|primeur|boucherie|butcher|fromagerie|marche|fruit\\w*'],
    ['sante', 'pharmac\\w+|chemist|medecins?|docteur|dr|dentiste|dental|dentist|doctolib|hopital|hospital|clinique|clinic|medical|laboratoire|opticien|optic\\w*|optical|specsavers|kine\\w*|physio\\w*|mutuelle|cpam|ameli|medicare|bupa|medibank|priceline|sante|harmonie|alan'],
    ['loisirs', 'cinema|cinemas|ugc|pathe|gaumont|hoyts|village cinemas|event cinemas|theatre|musee|museum|concert|ticketmaster|ticketek|eventbrite|fnac spectacles|basic ?fit|fitness|gym|anytime|sport|sports|decathlon|rebel|piscine|pool|surf|ski|escalade|climbing|steam\\w*|playstation|jeux|games|livres?|books?|librairie|loisirs|bowling|zoo|aquarium|parc|festival|kathmandu|anaconda|bcf'],
    ['achats', 'amazon|amzn|cdiscount|fnac|darty|boulanger|ikea|leroy merlin|castorama|bricomarche|brico\\w*|bunnings|kmart|target|big w|myer|david jones|officeworks|jb hi ?fi|harvey norman|zara|h m|uniqlo|kiabi|primark|zalando|vinted|leboncoin|ebay|aliexpress|temu|shein|etsy|sephora|action|gifi|maisons du monde|cotton on|vetements?|shopping|store|apple store|nike|adidas|reject shop|vinnies|salvos|op shop|coiffeur|barber\\w*|hair\\w*|tabac|la poste|poste|auspost|australia post'],
    ['logement', 'loyers?|rent|bail|foncia|nexity|orpi|century 21|syndic|copropriete|charges copro\\w*|real estate|realty|ray white|deft|simple ?rent|flatmates|logement|travaux|plombier|electricien|serrurier'],
    ['virements', 'vir|tfr|virements?|transfer|payid|osko|pay anyone|wise|lydia|wero|paylib|western union|payment to']
  ].map(([c, r]) => [c, new RegExp(` (?:${r}) `)]);
  const regle = t => { const s = ` ${mots(t)} `; return REGLES.find(([, r]) => r.test(s))?.[0]; };
  const CARTE = /^(?:carte|cb|card|visa|mastercard|eftpos|debit card|achat|paiement)\b/, RENDU = /\b(?:rembours\w*|refund\w*|avoir|annulation|retour|reversal)\b/, SOINS = /\b(?:cpam|ameli|mutuelle|medicare|harmonie|alan|bupa|medibank)\b/;
  const estCarte = t => CARTE.test(mots(t));
  function classer(o) { // o : { t : libellé, g : catégorie donnée par la banque, m : montant }
    const s = mots(o.t); if (o.m < 0) return regle(o.t) || (o.g && regle(o.g)) || 'autre';
    if (SOINS.test(s)) return 'sante'; if (!estCarte(o.t) && !RENDU.test(s)) return o.g && regle(o.g) === 'interne' || / (?:virement interne|internal transfer) /.test(` ${s} `) ? 'interne' : 'revenu';
    const c = regle(o.t) || (o.g && regle(o.g)); return !c || HORS[c] || c === 'virements' ? 'autre' : c; // un remboursement se déduit de sa catégorie
  }

  // Toutes les opérations, la plus récente d'abord. V : ce que l'écran connaît. e : le montant dans la monnaie voulue, au cours du jour de l'opération.
  function analyser(V, devise) {
    const C = K.Cours(V.cours || {}), L = [], entrees = new Map();
    for (const [id, j] of Object.entries(V.mouvements || {})) { const c = V.comptes[j.compte]; if (!c) continue; j.lignes.forEach((o, n) => { const e = C.convertir(o.m, c.devise, devise, j.date); L.push({ id, n, d: j.date, compte: j.compte, devise: c.devise, t: o.t, g: o.g, m: o.m, e, cle: cle(o.t), choisi: o.s }); }); }
    L.sort((a, b) => a.d > b.d ? -1 : a.d < b.d ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : a.n - b.n);
    // Un même montant qui sort d'un compte et entre dans un autre : l'argent n'est pas parti.
    for (const o of L) if (o.m > 0 && !estCarte(o.t)) { const k = o.devise + cents(o.m); (entrees.get(k) || entrees.set(k, []).get(k)).push(o); }
    for (const o of L) if (o.m < 0 && !estCarte(o.t)) { const p = (entrees.get(o.devise + cents(-o.m)) || []).filter(x => !x.pris && x.compte !== o.compte && Math.abs(K.num(x.d) - K.num(o.d)) <= 4).sort((a, b) => Math.abs(K.num(a.d) - K.num(o.d)) - Math.abs(K.num(b.d) - K.num(o.d)))[0]; if (p) { p.pris = o.pris = true; } }
    for (const o of L) { const q = V.classements?.[idDe(o.cle)]?.sorte; o.sorte = o.choisi || (o.pris ? 'interne' : q && !(o.m > 0 && classer(o) === 'revenu' && !HORS[q]) ? q : classer(o)); }
    return L;
  }
  const depense = o => o.e !== null && !HORS[o.sorte], somme = l => l.reduce((t, o) => t + cents(o.e), 0) / 100;
  function mois(L, m) {
    const l = L.filter(o => o.d.startsWith(m)), par = new Map(); for (const o of l) if (o.e !== null) (par.get(o.sorte) || par.set(o.sorte, []).get(o.sorte)).push(o);
    const G = [...par].map(([sorte, l]) => ({ sorte, total: HORS[sorte] && sorte !== 'placement' ? somme(l) : -somme(l), l })).sort((a, b) => b.total - a.total || (a.sorte < b.sorte ? -1 : 1));
    const parts = G.filter(x => !HORS[x.sorte]), de = s => G.find(x => x.sorte === s);
    return { mois: m, depense: -somme(l.filter(depense)), parts, revenu: de('revenu'), placement: de('placement'), interne: de('interne'), sansCours: l.filter(o => o.e === null).length, nombre: l.length };
  }
  // Tous les mois depuis la première opération, même ceux où rien n'est noté.
  function lesMois(L) { if (!L.length) return []; const r = [], fin = L[0].d.slice(0, 7), T = {}; for (const o of L) if (depense(o)) T[o.d.slice(0, 7)] = (T[o.d.slice(0, 7)] || 0) - cents(o.e); const vus = new Set(L.map(o => o.d.slice(0, 7))); for (let m = L.at(-1).d.slice(0, 7); m <= fin && r.length < 600; m = K.plusMois(m + '-01', 1).slice(0, 7)) r.push({ mois: m, total: (T[m] || 0) / 100, vide: !vus.has(m) }); return r; }
  // Ce que tu dépenses d'habitude au même moment du mois : la moyenne des trois mois d'avant. Rien s'il n'y en a pas au moins deux complets.
  function habitude(L, m) {
    if (!L.length) return null; const dernier = L[0].d, jour = dernier.startsWith(m) ? dernier.slice(8) : '31', debut = L.at(-1).d, avant = [];
    for (let k = 1; k <= 3; k++) { const q = K.plusMois(m + '-01', -k).slice(0, 7); if (q < debut.slice(0, 7) || (q === debut.slice(0, 7) && +debut.slice(8) > 5)) break; const l = L.filter(o => o.d.startsWith(q)); if (!l.length) break; avant.push(-somme(l.filter(o => depense(o) && o.d.slice(8) <= jour))); }
    return avant.length < 2 ? null : { moyenne: Math.round(avant.reduce((a, b) => a + b, 0) / avant.length * 100) / 100, sur: avant.length, jour: jour === '31' ? null : +jour };
  }
  // Range les opérations d'un relevé, jour par jour. Un jour déjà connu n'est jamais compté deux fois. M : ce qui est noté. Renvoie les changements.
  function garder(ops, M, compte) {
    const par = new Map(), ch = []; for (const o of ops) if (cents(o.m)) (par.get(o.d) || par.set(o.d, []).get(o.d)).push({ t: propre(o.lib), m: cents(o.m) / 100, ...(o.g ? { g: propre(o.g).slice(0, 40) } : {}) }); if (!par.size) return ch;
    const debut = ops.reduce((a, o) => o.d < a ? o.d : a, ops[0].d), fin = ops.reduce((a, o) => o.d > a ? o.d : a, ops[0].d);
    for (const [d, l] of par) {
      const id = `${compte}_${d}`, a = M[id]?.lignes || [], reste = a.map(x => x), neuves = []; const pris = l.map(x => { const i = reste.findIndex(y => cents(y.m) === cents(x.m)); return i < 0 ? null : reste.splice(i, 1)[0]; }); l.forEach((x, i) => { if (!pris[i]) neuves.push(x); });
      const bord = d === debut || d === fin; if (!neuves.length && (bord || !reste.length)) continue; // le premier et le dernier jour d'un relevé peuvent être incomplets : on ajoute sans rien enlever
      ch.push({ c: 'mouvements', id, v: { compte, date: d, lignes: bord ? [...a, ...neuves] : l.map((x, i) => pris[i] || x) } });
    }
    for (const [id, x] of Object.entries(M)) if (x.compte === compte && x.date > debut && x.date < fin && !par.has(x.date)) ch.push({ c: 'mouvements', id, v: null });
    return ch;
  }
  return { SORTES, HORS, TOUTES, propre, cle, idDe, classer, analyser, mois, lesMois, habitude, garder };
});
