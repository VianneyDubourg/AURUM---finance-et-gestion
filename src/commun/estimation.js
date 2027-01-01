// Estimer un logement avant de l'acheter : lire une annonce (page web ou capture), calculer la rentabilité nette et le prêt.
// Ce qui n'est pas noté est estimé au moment du calcul, et toujours signalé : une valeur estimée n'est jamais enregistrée comme une vraie.
(function (racine, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./calcul')); else racine.Estimation = f(racine.Calcul); })(typeof self === 'object' ? self : this, K => {
  const TYPES = { appartement: 'Appartement', maison: 'Maison', immeuble: 'Immeuble', parking: 'Parking', autre: 'Autre' }, DUREES = [5, 10, 15, 20, 25], TAUX = { 5: 4, 10: 4, 15: 4.1, 20: 4.25, 25: 4.4 };
  const arrondi = v => Math.round(v), fini = v => typeof v === 'number' && Number.isFinite(v);

  // Les critères de départ. Chacun les change dans la page Estimations ; ils sont rangés dans les réglages du fichier. [valeur, nom, unité, mini, maxi]
  const CRITERES = { rouge: [5, 'Rouge en dessous de', '%', 0, 100], vert: [5.5, 'Vert à partir de', '%', 0, 100], notaire: [8, 'Frais de notaire, part du prix', '%', 0, 30], vides: [1, 'Mois sans locataire par an', '', 0, 11], copro: [25, 'Charges de copropriété par m² et par an', '€', 0, 500], reste: [25, 'Part de ces charges qui reste pour toi', '%', 0, 100], taxe: [1, 'Taxe foncière, en mois de loyer', '', 0, 12], assurance: [150, 'Assurance par an', '€', 0, 1e5], entretien: [250, 'Entretien par an', '€', 0, 1e6], autres: [0, 'Autres frais par an', '€', 0, 1e6], apport: [0, 'Ton apport', '€', 0, 1e9], assurancePret: [.3, 'Assurance du prêt par an', '%', 0, 10], ...Object.fromEntries(DUREES.map(n => ['taux' + n, [TAUX[n], `Taux du prêt sur ${n} ans`, '%', 0, 30]])) };
  const DEPART = Object.fromEntries(Object.entries(CRITERES).map(([k, x]) => [k, x[0]]));

  // Ce qui est pris quand il manque quelque chose. C : les critères.
  function defauts(e, C = DEPART) {
    const copro = e.copro ?? (['appartement', undefined].includes(e.type) ? fini(e.surface) ? arrondi(e.surface * C.copro / 10) * 10 : undefined : 0);
    return { notaire: fini(e.prix) ? arrondi(e.prix * C.notaire / 100) : undefined, copro, reste: copro === undefined ? undefined : e.cc ? copro : arrondi(copro * C.reste / 100), taxe: fini(e.loyer) ? arrondi(e.loyer * C.taxe) : undefined, vides: C.vides, assurance: C.assurance, entretien: C.entretien, autres: C.autres, travaux: 0, meubles: 0 };
  }
  const SUPPOSES = ['notaire', 'copro', 'reste', 'taxe', 'vides', 'assurance', 'entretien', 'autres'];
  // Le calcul : (loyers reçus - ce qui reste à payer) / (prix + notaire + travaux + meubles). Avant impôts.
  function calculer(e, C = DEPART) {
    const d = defauts(e, C), v = Object.fromEntries(Object.entries(d).map(([k, x]) => [k, k === 'reste' && e.cc ? x : e[k] ?? x])), supposes = SUPPOSES.filter(k => k === 'reste' ? !e.cc && e.reste === undefined && v.copro !== 0 : e[k] === undefined && !(['copro', 'autres'].includes(k) && v[k] === 0)), manque = ['prix', 'loyer'].filter(k => !(e[k] > 0));
    const r = { v, supposes, manque }; if (e.prix > 0) r.cout = e.prix + v.notaire + v.travaux + v.meubles; if (manque.length) return r;
    r.loyers = e.loyer * (12 - v.vides); r.charges = (v.reste || 0) + v.taxe + v.assurance + v.entretien + v.autres; r.an = r.loyers - r.charges; r.net = r.an / r.cout * 100; r.brut = e.loyer * 12 / e.prix * 100; r.couleur = couleur(r.net, C); r.sansCopro = v.copro === undefined; return r;
  }
  const couleur = (n, C = DEPART) => { const x = Math.round(n * 10) / 10; return x < C.rouge ? 'rouge' : x < C.vert ? 'orange' : 'vert'; }; // sur ce qui est affiché
  // Le loyer et le prix qu'il faudrait pour arriver à ce taux, le reste ne changeant pas.
  function viser(e, taux, C = DEPART) {
    const R = calculer(e, C), t = taux / 100; if (!R.cout || !(t > 0)) return {}; const v = R.v, fixes = (v.reste || 0) + v.assurance + v.entretien + v.autres, r = {};
    const k = 12 - v.vides - (e.taxe === undefined ? C.taxe : 0); if (k > 0) r.loyer = Math.ceil((t * R.cout + fixes + (e.taxe ?? 0)) / k); if (R.an > 0) { const p = (R.an / t - v.travaux - v.meubles) / (1 + v.notaire / e.prix); if (p >= 100) r.prix = Math.floor(p / 100) * 100; } return r;
  }
  const mensualite = (c, taux, ans) => { const r = taux / 1200, n = ans * 12; return c <= 0 ? 0 : r ? c * r / (1 - (1 + r) ** -n) : c / n; };
  function prets(e, C = DEPART) { const R = calculer(e, C), c = R.cout ? Math.max(0, R.cout - (e.apport ?? C.apport)) : 0; return DUREES.map(ans => { const taux = e.taux ?? C['taux' + ans], m = mensualite(c, taux, ans) + c * C.assurancePret / 1200; return { ans, taux, emprunt: c, mois: m, cout: m * ans * 12 - c, reste: fini(R.an) ? R.an / 12 - m : null }; }); }

  // --- Lire une annonce ---
  const NB = '\\d{1,3}(?:[ .]\\d{3})+(?!\\d)|\\d+(?:,\\d{1,2})?', nombre = s => { const v = Number(String(s).replace(/[ .](?=\d{3}(?!\d))/g, '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const net = t => String(t || '').replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/’/g, "'").replace(/(?<![A-Za-zÀ-ÿ])m ?(?:²|2|°|\?|\*|&sup2;)(?![\d])/g, 'm²').replace(/€ ?\/ ?m(?!²|o)/g, '€/m²').replace(/\b(?:EUR|euros?)\b/gi, '€').replace(/[ \t]+/g, ' ').replace(/ *\n+ */g, '\n').slice(0, 2e5);
  const entre = (v, a, b) => v !== null && v >= a && v <= b;
  // Un montant écrit juste après un de ces mots. an : ramené à l'année ; mois : ramené au mois.
  function pres(T, mot, { loin = 60, min, max, en, non }) {
    for (const m of T.matchAll(new RegExp(mot, 'gi'))) {
      const s = T.slice(m.index + m[0].length, m.index + m[0].length + loin + 24), x = new RegExp(`(?<![\\d,.])(${NB}) ?€(?: ?(?:cc|hc|ttc))?(?: ?(?:\\/|par|-)? ?(m²|mois|mensuel\\w*|ans?\\b|annuel\\w*))?`, 'i').exec(s); if (!x || x.index > loin || /m²/.test(x[2] || '') || (non && non.test(s.slice(0, x.index)))) continue;
      let v = nombre(x[1]); const u = (x[2] || '').toLowerCase(), dit = s.slice(0, x.index) + m[0]; if (v === null) continue; const parMois = /^m/.test(u) || (!u && /mensuel/i.test(dit)), parAn = /^a/.test(u) || (!u && /annuel/i.test(dit));
      if (en === 'an' && parMois) v *= 12; if (en === 'mois' && parAn) v /= 12; v = Math.round(v * 100) / 100; if (entre(v, min, max)) return v;
    }
  }
  const PLUS = [['Parking', 'parking|place de stationnement|stationnement'], ['Garage', 'garage|box'], ['Balcon', 'balcon'], ['Terrasse', 'terrasse'], ['Cave', 'cave'], ['Ascenseur', 'ascenseur'], ['Jardin', 'jardin'], ['Piscine', 'piscine']];
  const lettre = s => /^[A-G]$/.test(s || '') ? s : undefined;
  // texte : ce que montre la page ou la capture. donnees : ce que le site écrit pour les moteurs de recherche, quand il y en a.
  function lire({ texte, titre, donnees } = {}) {
    const T = net(texte), J = String(donnees || '').slice(0, 3e6), r = {}, poser = (k, v) => { if (v !== undefined && v !== null && v !== '' && r[k] === undefined) r[k] = v; }, cle = (k, motif = '"?\\[?"?([^",\\]}]{1,40})') => new RegExp(`"${k}"\\s*:\\s*${motif}`, 'i').exec(J)?.[1], attribut = k => new RegExp(`"key"\\s*:\\s*"${k}"[^{}]{0,80}?"value"\\s*:\\s*"([^"]{1,40})"`, 'i').exec(J)?.[1];
    // Le prix : celui que le site annonce, sinon le montant qui revient le plus parmi ceux qui peuvent être un prix.
    const N = [...T.matchAll(new RegExp(`(?<![\\d,.])(${NB}) ?€(?! ?(?:\\/|par|cc|hc))`, 'gi'))].map(m => ({ v: nombre(m[1]), i: m.index, avant: T.slice(Math.max(0, m.index - 45), m.index).split('\n').slice(-2).join(' ') })).filter(x => entre(x.v, 5000, 5e7) && !/honoraires|notaire|apport|emprunt|int[ée]r[êe]ts?|mensualit|co[ûu]t|projet|travaux|budget|revenus/i.test(x.avant)), fois = new Map(); for (const x of N) fois.set(x.v, (fois.get(x.v) || 0) + 1);
    const dit = [cle('price'), cle('prix')].map(x => x && nombre(net(x).trim())).find(x => entre(x, 5000, 5e7) && (!N.length || fois.has(x))), nomme = pres(T, '\\bprix(?: du bien| de vente| demandé)?\\b', { loin: 12, min: 5000, max: 5e7 }); poser('prix', dit ?? nomme ?? [...fois].sort((a, b) => b[1] - a[1])[0]?.[0]);
    const S = [...T.matchAll(/(?<![\d,.])(\d{1,4}(?:[.,]\d{1,2})?) ?m²/g)].map(m => ({ v: Number(m[1].replace(',', '.')), avant: T.slice(Math.max(0, m.index - 22), m.index) })).filter(x => entre(x.v, 5, 3000) && !/€ ?\/? ?$|balcon|terrasse|cave|terrain|jardin|garage|loggia/i.test(x.avant)); poser('surface', [attribut('square')].map(Number).find(x => entre(x, 5, 3000)) ?? (S.find(x => /surface|habitable/i.test(x.avant)) || S[0])?.v);
    const tete = `${titre || ''}\n${T.slice(0, 4000)}`, q = [attribut('rooms'), /(?<!\d)(\d{1,2}) ?pi[èe]ces?\b/i.exec(tete)?.[1], /\b[TF](\d)\b/.exec(tete)?.[1]].map(Number).find(x => entre(x, 1, 30)); poser('pieces', q ?? (/\bstudio\b/i.test(tete) ? 1 : undefined));
    const et = /[ée]tage ?:? ?(\d{1,2})(?:er|[èe]me|e)? ?(?:\/|sur) ?(\d{1,2})/i.exec(T), e1 = /(?<!\d)(\d{1,2}) ?(?:er|[èe]me|e) (?:et dernier )?[ée]tage/i.exec(T); poser('etage', et ? `${et[1]}/${et[2]}` : e1 ? e1[1] : /rez[- ]de[- ]chauss[ée]e|\bRDC\b/i.test(tete) ? 'RDC' : undefined);
    const V = [...T.matchAll(/([A-ZÀ-Ý][A-Za-zÀ-ÿ'-]*(?: (?:[A-ZÀ-Ý][A-Za-zÀ-ÿ'-]*|d[eu]s?|la|les?|en|sur|sous|aux?|et|lès))*) ?\(?(\d{5})\)?(?!\d)/g)].map(m => [m[0].includes('('), `${m[1].replace(/^(?:[A-Z] |à |Appartement |Maison |Studio |Vente )+/, '')} ${m[2]}`]); poser('ville', (V.find(x => x[0]) || V[0])?.[1].slice(0, 80));
    const E = /(?:\bDPE\b|performance [ée]nerg[ée]tique|classe [ée]nergi\w*)(?: ?\(DPE\))?[^A-Za-zÀ-ÿ0-9]{0,6}([A-G])(?![A-Za-zÀ-ÿ'])(?!\s+[A-G]\b)/.exec(T.replace(/\n/g, ' \n ')); poser('dpe', lettre((attribut('energy_rate') || cle('energyClass') || cle('energy_rate') || '').toUpperCase()) ?? lettre(E?.[1]));
    poser('copro', [attribut('annual_charges')].map(x => x && nombre(net(x))).find(x => entre(x, 1, 50000)) ?? pres(T, 'charges?(?: (?:courantes?|pr[ée]visionnelles?|annuelles?|mensuelles?|moyennes?|de|la))*(?: copropri[ée]t[ée]| copro\\b)', { loin: 45, min: 1, max: 50000, en: 'an', non: /taxe|loyer|notaire/i }) ?? pres(T, '\\bcharges? (?:annuelles?|mensuelles?)', { loin: 30, min: 1, max: 50000, en: 'an', non: /taxe|loyer/i }));
    poser('taxe', pres(T, 'taxes? fonci[èe]res?', { loin: 40, min: 30, max: 30000, en: 'an', non: /charges|loyer/i }));
    const lo = pres(T, "\\b(?:lou[ée]e?s?|loyers?(?! ?:? ?charges comprises\\n)|revenus? locatifs?)(?![A-Za-zÀ-ÿ])", { loin: 50, min: 60, max: 20000, en: 'mois', non: /charges? de copro|taxe|prix/i }); poser('loyer', lo); if (lo && /(?:loyer|lou[ée])[^\n€]{0,60}€[^\n]{0,20}(?:\bcc\b|charges comprises)|loyer charges comprises/i.test(T)) r.cc = true;
    const no = pres(T, 'notaire', { loin: 40, min: 300, max: 5e6 }); if (no && r.prix && entre(no / r.prix, .015, .12)) r.notaire = no;
    const plus = PLUS.filter(([, m]) => { for (const x of T.matchAll(new RegExp(`\\b(?:${m})s?\\b`, 'gi'))) if (!/(?:pas d['e]|sans|aucune?|non|ni)\s*(?:\w+ )?$/i.test(T.slice(Math.max(0, x.index - 14), x.index)) && !/^ ?:? ?non\b/i.test(T.slice(x.index + x[0].length, x.index + x[0].length + 8))) return true; return false; }).map(([n]) => n); if (plus.length) r.plus = plus.join(', ');
    const Y = [['parking', /\b(?:parking|garage|box)\b/i], ['immeuble', /\bimmeuble\b/i], ['maison', /\b(?:maison|villa)\b/i], ['appartement', /\b(?:appartement|studio|duplex|T\d|F\d)\b/i]], court = `${titre || ''}\n${T.slice(0, 1200)}`, ty = Y.map(([k, x]) => [k, court.search(x)]).filter(x => x[1] >= 0); r.type = (/\b(?:appartement|maison|immeuble|parking|garage) à vendre/i.exec(T)?.[0].split(' ')[0].toLowerCase().replace('garage', 'parking')) || (ty.some(x => x[0] === 'appartement') ? 'appartement' : ty.sort((a, b) => a[1] - b[1])[0]?.[0]) || 'appartement';
    const propre = t => net(t).replace(/\s*[|•·–-]\s*(?:se ?loger|leboncoin|bien'?ici|pap|logic[- ]?immo|figaro|ouest[- ]france)[^\n]*$/i, '').replace(/\s+/g, ' ').trim(), gras = T.split('\n').find(l => { const a = l.replace(/[^A-Za-zÀ-ÿ]/g, ''); return a.length > 14 && l.split(' ').length > 2 && a.replace(/[^A-ZÀ-Ý]/g, '').length / a.length > .8; }), fabrique = [r.type === 'appartement' && r.pieces === 1 ? 'Studio' : TYPES[r.type], r.surface && `${K.ecrit(r.surface)} m²`, r.ville?.replace(/ \d{5}$/, '')].filter(Boolean).join(' ');
    const ti = propre(titre); r.nom = (ti.length > 5 && !/^(?:se ?loger|leboncoin|annonce)\b/i.test(ti) ? ti : gras ? gras[0] + gras.slice(1).toLowerCase() : fabrique).slice(0, 110); return r;
  }
  // L'adresse d'une annonce dans un texte partagé. Jamais une adresse du réseau de la maison.
  function lien(t) { const m = /https?:\/\/[^\s<>"']+/i.exec(String(t || '')) || (/^(?:www\.)?[\w-]+(?:\.[\w-]+)+\/\S*$/.test(String(t || '').trim()) ? ['https://' + String(t).trim()] : null); if (!m) return null; try { const u = new URL(m[0].replace(/[),.;!?]+$/, '')); if (u.username || u.port || !/\.[a-z]{2,}$/i.test(u.hostname) || /(?:^|\.)(?:local|localhost|lan|internal|home|arpa)$/i.test(u.hostname)) return null; u.protocol = 'https:'; return u.href.length <= 2000 ? u.href : null; } catch { return null; } }
  // Ce que la fenêtre de l'annonce exécute, sur l'ordinateur comme sur le téléphone. Elle lit, rien de plus. pret : on y voit un prix et une surface.
  const PAGE = `(()=>{try{const m=(n)=>document.querySelector('meta[property="'+n+'"],meta[name="'+n+'"]')?.content||'',t=(document.body?.innerText||'').slice(0,60000),d=[...document.querySelectorAll('script[type="application/ld+json"],script#__NEXT_DATA__')].map(s=>s.textContent).join('\\n').slice(0,1500000),g=[...document.images].filter(i=>i.naturalWidth>=300&&i.naturalHeight>=180&&i.getBoundingClientRect().width>=200).sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top)[0];return JSON.stringify({texte:t,titre:(m('og:title')||document.title||'').slice(0,300),image:(m('og:image')||g?.currentSrc||'').slice(0,2000),donnees:d,pret:/\\d[\\d\\s.]{3,}\\s?(€|EUR)/.test(t)&&/\\d\\s?m(²|2)/.test(t)})}catch(e){return ''}})()`;
  return { TYPES, DUREES, CRITERES, DEPART, SUPPOSES, PAGE, defauts, calculer, couleur, viser, mensualite, prets, lire, lien };
});
