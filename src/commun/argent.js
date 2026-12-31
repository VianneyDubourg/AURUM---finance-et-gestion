// « Où part mon argent » : range chaque opération des relevés dans une catégorie, et fait les totaux du mois. Rien n'est inventé : tout vient des lignes importées.
(function (racine, fabrique) { if (typeof module === 'object' && module.exports) module.exports = fabrique(require('./calcul')); else racine.Argent = fabrique(racine.Calcul); })(typeof self !== 'undefined' ? self : this, function (K) {
  const SORTES = { courses: 'Courses', restos: 'Restaurants et bars', logement: 'Logement', factures: 'Énergie, téléphone, Internet', abos: 'Abonnements', transport: 'Transport', voyages: 'Voyages', achats: 'Achats', sante: 'Santé', loisirs: 'Loisirs et sport', assurances: 'Assurances', impots: 'Impôts et taxes', credits: 'Crédits', banque: 'Frais bancaires', retraits: 'Retraits d’espèces', virements: 'Virements envoyés', divers: 'Divers', autre: 'À classer' };
  const HORS = { placement: 'Épargne et placements', interne: 'Entre mes comptes', revenu: 'Argent reçu' }; // ne sont pas des dépenses
  const TOUTES = { ...SORTES, ...HORS };
  const cents = v => Math.round(v * 100), mots = t => K.simple(t).replace(/[^a-z0-9]+/g, ' ').trim();

  // Ce qui est gardé d'un libellé : ni numéro de compte, ni numéro de carte, ni longue référence, ni date.
  const propre = t => String(t ?? '').replace(/\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/g, x => x.replace(/\D/g, '').length >= 10 ? ' ' : x).replace(/\b(CB|carte|card)\s?(?:n[o°]\s?)?[x•*]+\s?\d{2,8}\b/gi, '$1').replace(/\b(?:CB|carte|card)?\s?(?:\*+|[x•]{2,})\s?\d{2,8}\b/gi, ' ').replace(/\b\d{1,2}[/.]\d{1,2}(?:[/.]\d{2,4})?\b|\b\d{4}-\d\d-\d\d\b/g, ' ').replace(/\d(?:[ -]?\d){5,}(?!-[A-Za-z])/g, ' ').replace(/[\s\u0000-\u001f]+/g, ' ').replace(/^[\s*:;,.-]+|[\s*:;,-]+$/g, '').slice(0, 60).trim() || 'Opération';

  const VIDES = new Set('carte cb paiement achat achats payment purchase prlv prelevement sepa vir virement virements tfr inst instantane faveur de du des la le les un une emis recu eftpos debit visa mastercard card pos withdrawal mobile internet online pty ltd sas sarl sa www com fr au aus aust australia the par pour web europe ref facture transaction direct transfer to from osko payid sumup sq paypal zettle'.split(' '));
  // Le nom du commerçant, réduit à ses deux premiers mots utiles : deux achats au même endroit se retrouvent ensemble.
  const cle = t => { const l = mots(t).split(' '), b = l.filter(w => w.length > 1 && !/\d/.test(w) && !VIDES.has(w)); return (b.length ? b.slice(0, 2) : l.slice(0, 3)).join(' ') || 'operation'; };
  const idDe = k => k.replace(/ /g, '_').slice(0, 80);

  // Dans l'ordre : la première règle qui convient gagne.
  const PORTE = '(?<=^ (?:(?:carte|cb|prlv|sepa|prelevement|paiement|achat|facture|vir|direct|debit) )*)'; // le nom vient en premier : « Orange » l'opérateur, pas la ville où est le magasin
  const REGLES = [
    ['courses', '(?:carrefour|leclerc|auchan|intermarche|lidl|aldi|monoprix|franprix|woolworths|coles|iga)(?! mobile| express service| insurance| travel)', null, / (?:petrol|fuel|caltex|ampol|carburants?|station|essence|energies?|assurances?|insurance|voyages?|banque|mobile|parking|coles express|liquor|bws) /],
    ['interne', 'mouvements? internes?|virement interne|internal transfer'],
    ['retraits', 'retraits?|dab|atm|cash out|cash withdrawal|especes'],
    ['credits', 'echeance (?:de )?pret|prets?|credits? (?:immobilier|conso\\w*)|remboursement (?:de )?pret|loan|mortgage|cofidis|cetelem|sofinco|younited|floa|cofinoga|franfinance'],
    ['banque', 'cotis(?:ation)? (?:carte|caisse|visa|bancaire)|frais (?:bancaires?|de tenue|carte|sur|de change|paiement)|commissions?(?: d)?|agios?|interets? debiteurs?|account fee|monthly fee|transaction fee|foreign transaction|overdrawn|bank fees?'],
    ['placement', 'bitstack|binance|coinbase|kraken|bitpanda|crypto com|bricks|trade republic|degiro|etoro|interactive brokers|saxo|vers livret|livret a|ldds|assurance vie|spaceship|commsec|selfwealth|term deposit|superannuation|placements?|westpac lif\\w*'],
    ['placement', '(?<!caisse (?:d )?)epargne|pea|raiz|stake|vanguard', t => !estCarte(t)], // le même mot, dans un magasin payé par carte, n'est pas un placement
    ['impots', 'impots?|dgfip|tresor public|finances publiques|taxe (?:fonciere|habitation)|ato|australian taxation|urssaf|amendes?|taxes'],
    ['assurances', 'assurances?|insurance|maif|macif|matmut|maaf|axa|allianz|groupama|gmf|direct assurance|luko|lemonade|aami|nrma|budget direct|allrisks'],
    ['restos', 'restaurants?|resto|uber ?eats|deliveroo|just eat|menulog|doordash|mc ?donald\\w*|mcdo|burger|kfc|quick|subway|starbucks|cafes?|coffee|pizz\\w+|sushi|kebab|tacos|brasserie|bistro\\w*|bars?|pub|boulangerie|bakery|patisserie|grill|domino\\w*|hungry jacks?|guzman\\w*|nandos?|bakehouse|hotel bar|brewery|tavern|traiteur|creperie|discotheques?|bws|dan murphys?|liquorland'],
    ['voyages', 'airbnb|booking|hotels?|hostels?|hostelworld|expedia|agoda|air france|qantas|jetstar|virgin australia|rex airlines|easyjet|ryanair|transavia|volotea|vueling|emirates|qatar airways|singapore air\\w*|airlines?|airways|kiwi com|voyages?|camping|big4|rentalcars|hertz|avis|europcar|sixt|britz|jucy|greyhound|ferry|visa application|vfs'],
    ['transport', 'coles express|sncf|ratp|navigo|tcl|tisseo|tbm|uber|bolt|didi|ola|taxi|heetch|blablacar|lime|velib|myki|opal|translink|transperth|ptv|metro|tramway|bus|train|parking|indigo|wilson park\\w*|secure park\\w*|peages?|autoroutes?|vinci|aprr|sanef|linkt|toll\\w*|total ?energies|total access|esso|shell|bp|caltex|ampol|7 eleven|united petroleum|mobil|carburants?|fuel|petrol|station service|norauto|feu vert|midas|speedy|supercheap auto|repco|rego|vicroads|service nsw|garage|mecanique|auto moto|controle technique'],
    ['factures', `edf|engie|totalenergies|eni|ekwateur|octopus|veolia|suez|saur|eau|origin energy|agl|energy ?australia|red energy|alinta|water|sfr|${PORTE}orange|bouygues telecom|bouygues|${PORTE}free|free mobile|freebox|sosh|red by sfr|prixtel|telstra|optus|vodafone|boost mobile|amaysim|aldi mobile|felix mobile|telecom\\w*|telephonie|electricite|gaz|energie`],
    ['abos', 'netflix|spotify|deezer|disney ?plus|disney|canal|prime video|amazon prime|apple com bill|itunes|apple|google (?:one|storage|play)|google|youtube|icloud|microsoft|adobe|openai|chatgpt|anthropic|claude|dropbox|notion|patreon|audible|twitch|playstation network|nintendo|xbox|stan|binge|kayo|abonnements?|subscription|github|ovh|figma|canva'],
    ['courses', 'carrefour|leclerc|auchan|intermarche|lidl|aldi|monoprix|franprix|casino|super u|hyper u|systeme u|u express|cora|picard|biocoop|naturalia|grand frais|match|spar|vival|proxi|coles|woolworths|iga|foodworks|harris farm|drakes|costco|supermarches?|supermarkets?|supermarket|hypermarche|epicerie|grocer\\w*|alimentation|primeur|boucherie|butcher|fromagerie|marche|fruit\\w*'],
    ['sante', 'pharmac\\w+|chemist|medecins?|docteur|dr|dentiste|dental|dentist|doctolib|hopital|hospital|clinique|clinic|medical|laboratoire|opticien|optic\\w*|optical|specsavers|kine\\w*|physio\\w*|mutuelle|cpam|ameli|medicare|bupa|medibank|priceline|sante|harmonie|prlv alan|sepa alan|alan sa|assurance maladie|c p a m'],
    ['loisirs', 'cinema|cinemas|ugc|pathe|gaumont|hoyts|village cinemas|event cinemas|theatre|musee|museum|concert|ticketmaster|ticketek|eventbrite|fnac spectacles|basic ?fit|fitness|gym|anytime|sport|sports|decathlon|rebel|piscine|pool|surf|ski|escalade|climbing|steam\\w*|playstation|jeux|games|livres?|books?|librairie|loisirs|bowling|zoo|aquarium|parc|festival|kathmandu|anaconda|bcf'],
    ['achats', 'duty free|amazon|amzn|cdiscount|fnac|darty|boulanger|ikea|leroy merlin|castorama|bricomarche|brico\\w*|bunnings|kmart|target|big w|myer|david jones|officeworks|jb hi ?fi|harvey norman|zara|h m|uniqlo|kiabi|primark|zalando|vinted|leboncoin|ebay|aliexpress|temu|shein|etsy|sephora|action|gifi|maisons du monde|cotton on|vetements?|shopping|store|apple store|nike|adidas|reject shop|vinnies|salvos|op shop|coiffeur|barber\\w*|hair\\w*|tabac|la poste|poste|auspost|australia post'],
    ['logement', 'loyers?|rent|bail|foncia|nexity|orpi|century 21|syndic|copropriete|charges copro\\w*|real estate|realty|ray white|deft|simple ?rent|flatmates|logement|travaux|plombier|electricien|serrurier'],
    ['virements', 'vir|tfr|virements?|transfer|payid|osko|pay anyone|wise|lydia|wero|paylib|western union|payment to']
  ].map(([c, r, si, sauf]) => [c, new RegExp(` (?:${r}) `), si, sauf]);
  const regle = t => { const s = ` ${mots(t)} `; return REGLES.find(([, r, si, sauf]) => r.test(s) && (!si || si(t)) && !sauf?.test(s))?.[0]; };
  const CARTE = /^(?:carte|cb|card|visa|mastercard|eftpos|debit card|achat|paiement)\b/, RENDU = /\b(?:rembours\w*|refund\w*|avoir|annulation|retour|reversal)\b/, SOINS = /\b(?:cpam|c p a m|assurance maladie|ameli|mutuelle|medicare|alan (?:sa|assurance)|bupa|medibank)\b/, PRELEVE = /\b(?:prlv|prelevement|direct debit)\b/, PAIE = /\b(?:salaires?|salary|wages?|payroll|paie|pension|retraite|caf|france travail|pole emploi|centrelink)\b/;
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
    // Ta catégorie pour ce commerçant. Un virement reçu ne devient pas une dépense pour autant.
    const voulue = o => { const q = V.classements?.[idDe(o.cle)]?.sorte; return q && !(o.m > 0 && classer(o) === 'revenu' && !HORS[q]) ? q : null; }, libre = o => !o.choisi && [null, 'interne'].includes(voulue(o)) && !estCarte(o.t);
    // Un même montant qui sort d'un compte et entre dans un autre : l'argent n'est pas parti. Seulement si la sortie peut être un virement : ni loyer, ni facture, ni prélèvement. Les plus proches d'abord.
    for (const o of L) if (o.m > 0 && libre(o) && !PAIE.test(mots(o.t))) { const k = o.devise + cents(o.m); (entrees.get(k) || entrees.set(k, []).get(k)).push(o); }
    const paires = []; for (const o of L) if (o.m < 0 && libre(o) && !PRELEVE.test(mots(o.t)) && [undefined, 'virements', 'interne', 'placement'].includes(regle(o.t))) for (const x of entrees.get(o.devise + cents(-o.m)) || []) { const n = Math.abs(K.num(x.d) - K.num(o.d)); if (x.compte !== o.compte && n <= 4) paires.push([n, o, x]); }
    for (const [, o, x] of paires.sort((a, b) => a[0] - b[0])) if (!o.pris && !x.pris) o.pris = x.pris = true;
    for (const o of L) o.sorte = o.choisi || (o.pris ? 'interne' : voulue(o) || classer(o));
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
  // Ce que tu dépenses d'habitude au même moment du mois : la moyenne des trois mois d'avant, ou des deux si c'est tout ce qu'il y a. Seuls comptent les comptes connus d'un bout à l'autre ; sans : les autres.
  function habitude(L, m, comptes = {}) {
    const C = new Map(), un = m + '-01'; for (const o of L) { const x = C.get(o.compte); if (!x) C.set(o.compte, { debut: o.d, fin: o.d }); else { if (o.d < x.debut) x.debut = o.d; if (o.d > x.fin) x.fin = o.d; } }
    for (const [i, x] of C) { const c = comptes[i]; if (c?.importe > x.fin) x.fin = c.importe; if (c?.interets < x.debut) x.debut = c.interets; }
    let r = null; for (const n of [3, 2]) {
      const mois = Array.from({ length: n }, (_, k) => K.plusMois(un, -k - 1).slice(0, 7)), bons = new Set([...C].filter(([, x]) => x.fin >= un && x.debut <= mois.at(-1) + '-05').map(([i]) => i)); if (!bons.size || (r && bons.size <= r.bons)) continue;
      const fins = [...bons].map(i => C.get(i).fin).filter(d => d.startsWith(m)).map(d => d.slice(8)).sort(), jour = fins[0] || '31', l = L.filter(o => bons.has(o.compte)), total = q => -somme(l.filter(o => o.d.startsWith(q) && depense(o) && o.d.slice(8) <= jour)); if (mois.some(q => !l.some(o => o.d.startsWith(q)))) continue;
      r = { depense: total(m), moyenne: Math.round(mois.reduce((t, q) => t + total(q), 0) / n * 100) / 100, sur: n, jour: jour === '31' ? null : +jour, bons: bons.size, sans: [...new Set(L.filter(o => !bons.has(o.compte) && depense(o) && o.d >= mois.at(-1) && o.d.slice(0, 7) <= m).map(o => o.compte))] };
    } return r;
  }
  // Range les opérations d'un relevé, jour par jour. Un jour déjà connu n'est jamais compté deux fois. M : ce qui est noté. Renvoie les changements.
  // suite : le jour où ce relevé reprend juste après le précédent, d'après les soldes. Tout y est nouveau, même un montant déjà vu.
  function garder(ops, M, compte, suite) {
    const par = new Map(), ch = []; for (const o of ops) if (cents(o.m)) (par.get(o.d) || par.set(o.d, []).get(o.d)).push({ t: propre(o.lib), m: cents(o.m) / 100, ...(o.g ? { g: propre(o.g).slice(0, 40) } : {}) }); if (!par.size) return ch;
    const debut = ops.reduce((a, o) => o.d < a ? o.d : a, ops[0].d), fin = ops.reduce((a, o) => o.d > a ? o.d : a, ops[0].d);
    for (const [d, l] of par) {
      const id = `${compte}_${d}`, a = M[id]?.lignes || [], reste = a.map(x => x), neuves = []; const pris = l.map(() => null); if (d !== suite) for (const meme of [(x, y) => x.t === y.t, () => true]) l.forEach((x, i) => { if (pris[i]) return; const k = reste.findIndex(y => cents(y.m) === cents(x.m) && meme(x, y)); if (k >= 0) pris[i] = reste.splice(k, 1)[0]; }); l.forEach((x, i) => { if (!pris[i]) neuves.push(x); });
      const bord = d === debut || d === fin; if (!neuves.length && (bord || !reste.length)) continue; // le premier et le dernier jour d'un relevé peuvent être incomplets : on ajoute sans rien enlever
      ch.push({ c: 'mouvements', id, v: { compte, date: d, lignes: bord ? [...a, ...neuves] : l.map((x, i) => pris[i] || x) } });
    }
    for (const [id, x] of Object.entries(M)) if (x.compte === compte && x.date > debut && x.date < fin && !par.has(x.date)) ch.push({ c: 'mouvements', id, v: null });
    return ch;
  }
  // Le même jour changé sur deux appareils à la fois : aucune ligne ne se perd. a : la version la plus récente.
  function unir(a, b) { const reste = [...b]; for (const meme of [(x, y) => x.t === y.t, () => true]) { const vus = new Set(); for (const x of a) { if (x._p) continue; const k = reste.findIndex(y => cents(y.m) === cents(x.m) && meme(x, y)); if (k >= 0) { vus.add(x); reste.splice(k, 1); } } a = a.map(x => vus.has(x) ? { ...x, _p: 1 } : x); } return [...a.map(({ _p, ...x }) => x), ...reste]; }
  return { SORTES, HORS, TOUTES, propre, cle, idDe, classer, analyser, mois, lesMois, habitude, garder, unir };
});
