// Lit un relevé (CSV, Excel, OFX, QIF) et en tire le solde de chaque jour. Tout se passe sur cet ordinateur. Aucun numéro de compte n'est gardé.
const zlib = require('node:zlib'), crypto = require('node:crypto'), path = require('node:path'), K = require('../commun/calcul'), Argent = require('../commun/argent');
const cle = s => K.simple(s ?? '').replace(/[^a-z0-9]/g, ''), rond = (v, dev) => +v.toFixed(K.CRYPTOS[dev] ? 8 : 2);
const erreur = m => { throw new Error(m); };

function texteDe(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
}
function decouper(t, sep) { // CSV avec guillemets
  const L = [[]]; let c = '', q = false, l = L[0]; const fin = () => { l.push(c.trim()); c = ''; };
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c.trim()) { q = true; c = ''; } else if (x === sep) fin(); else if (x === '\n') { fin(); L.push(l = []); } else if (x !== '\r') c += x; }
  fin(); return L.filter(r => r.some(x => x !== ''));
}
function tableauCsv(t) { t = t.replace(/^\uFEFF/, '').replace(/^sep=.\r?\n/i, ''); let m = null; for (const s of [';', ',', '\t', '|']) { const L = decouper(t, s), n = {}; for (const r of L) if (r.length > 1) n[r.length] = (n[r.length] || 0) + 1; const [k, x] = Object.entries(n).sort((a, b) => b[1] - a[1])[0] || [1, 0], note = x * Math.min(k, 6); if (!m || note > m.note) m = { note, L }; } return m.L; }

function tableauxExcel(b) { // un .xlsx est un zip de fichiers XML
  let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) erreur('Ce fichier Excel ne se laisse pas lire.'); const F = {}; let p = b.readUInt32LE(e + 16);
  for (let n = b.readUInt16LE(e + 10); n--;) { const m = b.readUInt16LE(p + 10), t = b.readUInt32LE(p + 20), ln = b.readUInt16LE(p + 28), le = b.readUInt16LE(p + 30), lc = b.readUInt16LE(p + 32), o = b.readUInt32LE(p + 42), nom = b.toString('utf8', p + 46, p + 46 + ln); F[nom] = () => { const d = o + 30 + b.readUInt16LE(o + 26) + b.readUInt16LE(o + 28), x = b.subarray(d, d + t); return (m ? zlib.inflateRawSync(x, { maxOutputLength: 6e7 }) : x).toString('utf8'); }; p += 46 + ln + le + lc; }
  const clair = s => s.replace(/<[^>]+>/g, '').replace(/&#(x?)([0-9a-f]+);/gi, (_, h, n) => String.fromCodePoint(parseInt(n, h ? 16 : 10))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '\'').replace(/&amp;/g, '&');
  const S = F['xl/sharedStrings.xml'] ? [...F['xl/sharedStrings.xml']().matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map(m => [...(m[1] || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x => clair(x[1])).join('')) : [];
  return Object.keys(F).filter(n => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort().map(n => [...F[n]().matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map(r => { const l = []; for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const ref = /\br="([A-Z]+)/.exec(c[1])?.[1], i = ref ? [...ref].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1 : l.length, t = /\bt="(\w+)"/.exec(c[1])?.[1], v = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(c[2] || '')?.[1]; if (i > 200) continue; l[i] = t === 's' ? S[Number(v)] ?? '' : t === 'inlineStr' ? clair(c[2]) : v === undefined ? '' : t === 'str' ? clair(v) : Number.isFinite(Number(v)) ? { n: Number(v) } : clair(v); } return Array.from(l, x => x ?? ''); }).filter(r => r.some(x => x !== '')));
}

// Dates : l'ordre jour/mois se décide sur toute la colonne. À égalité, le jour vient en premier.
const MOIS = [['jan'], ['feb', 'fev'], ['mar'], ['apr', 'avr'], ['may', 'mai'], ['jun', 'juin'], ['jul', 'juil'], ['aug', 'aou'], ['sep'], ['oct'], ['nov'], ['dec']];
function lireDates(col) {
  const morceaux = col.map(x => { if (x?.n) return x.n > 25569 && x.n < 80000 ? { iso: K.iso(Math.floor(x.n) - 25569) } : null; const s = K.simple(x ?? ''); let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(s) || /^(\d{4})(\d{2})(\d{2})(?:\d{6}.*)?$/.exec(s); if (m) return { iso: `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` };
    m = /^(\d{1,2})[\s-]+([a-z]{3,9})\.?,?[\s-]+(\d{4}|\d{2})(?!\d)/.exec(s) || (m = /^([a-z]{3,9})\.? (\d{1,2}),? (\d{4})/.exec(s), m && [0, m[2], m[1], m[3]]); if (m) { const k = MOIS.findIndex(l => l.some(z => m[2].startsWith(z) && !(z === 'mar' && m[2] === 'mai'))); return k < 0 ? null : { iso: `${annee(m[3])}-${String(k + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}` }; }
    m = /^(\d{1,2})[/.'-]\s?(\d{1,2})[/.'-]\s?(\d{4}|\d{2})(?!\d)/.exec(s); return m ? { a: +m[1], b: +m[2], an: annee(m[3]) } : null; });
  const us = morceaux.some(x => x?.b > 12) && !morceaux.some(x => x?.a > 12); return morceaux.map(x => { if (!x) return null; const d = x.iso || `${x.an}-${String(us ? x.a : x.b).padStart(2, '0')}-${String(us ? x.b : x.a).padStart(2, '0')}`; return K.estDate(d) ? d : null; });
}
const annee = a => a.length === 4 ? a : '20' + a;
// Montants : le signe décimal se décide aussi sur toute la colonne. Des montants qui restent ambigus sont refusés, jamais devinés.
function lireMontants(col) {
  const nets = col.map(x => { if (x?.n !== undefined) return x.n; let s = String(x ?? '').replace(/[\s\u00a0\u202f'’]/g, '').replace(/[−–—]/g, '-'), neg = /^\(.*\)$/.test(s) || /-$/.test(s) || /DR$/i.test(s); if (/^[+-]?\d+(?:[.,]\d+)?e[+-]?\d+$/i.test(s)) return Number(s.replace(',', '.')); s = s.replace(/[()]|-$/g, '').replace(/(DR|CR)$/i, '').replace(/^([+-]?)(?:[A-Z]{0,3}[$€£]|[A-Z]{3,4})/i, '$1').replace(/(?:[$€£]|[A-Z]{3,4})$/i, ''); if (/^[$€£]-/.test(s)) s = s.slice(1); return /^[+-]?\d[\d.,]*$|^[+-]?[.,]\d+$/.test(s) ? { s, neg } : null; });
  const seuls = nets.filter(x => x?.s && /[.,]/.test(x.s)); let dec = null;
  for (const { s } of seuls) { const p = s.lastIndexOf('.'), v = s.lastIndexOf(','); if (p >= 0 && v >= 0) dec ||= p > v ? '.' : ','; else { const c = p >= 0 ? '.' : ',', bouts = s.split(c); if (bouts.length === 2 && (bouts[1].length !== 3 || /^[+-]?0*$/.test(bouts[0]))) dec ||= c; else if (bouts.length > 2) dec ||= c === '.' ? ',' : '.'; } }
  if (seuls.length && !dec) erreur('Les montants de ce fichier peuvent se lire de deux façons (1,250). Exporte-le dans un autre format, comme OFX.');
  return nets.map(x => { if (x === null || typeof x === 'number') return x; const v = Number(x.s.split(dec === ',' ? '.' : ',').join('').replace(',', '.')); return Number.isFinite(v) ? (x.neg ? -Math.abs(v) : v) : null; });
}

const TITRES = { genre: ['categoryparent', 'categorieparent', 'category', 'categorie'],
  date: ['datecomptable', 'datedecomptabilisation', 'datedecomptabilite', 'bookingdate', 'dateop', 'dateoperation', 'datedoperation', 'datedeloperation', 'completeddate', 'datedefin', 'transactiondate', 'datetransaction', 'datedetransaction', 'date', 'dateheure', 'datetime', 'dateutc', 'timestamp', 'effectivedate', 'jour', 'dateval', 'datevaleur', 'datedevaleur'],
  montant: ['montant', 'amount', 'montanteur', 'montanteuros', 'montantdeloperation', 'montantoperation', 'transactionamount', 'amountaud', 'amounteur', 'montantaud', 'somme', 'valeur'],
  debit: ['debit', 'debitamount', 'montantdebit', 'debiteur', 'debiteuros', 'withdrawal', 'withdrawals', 'moneyout', 'paidout', 'sorties'], credit: ['credit', 'creditamount', 'montantcredit', 'crediteur', 'crediteuros', 'deposit', 'deposits', 'moneyin', 'paidin', 'entrees'],
  solde: ['balance', 'solde', 'accountbalance', 'runningbalance', 'soldeapresoperation', 'soldeapres', 'closingbalance', 'soldecompte', 'soldeducompte', 'balanceaud', 'soldeeur'], frais: ['fee', 'fees', 'frais', 'montantdesfrais'],
  libelle: ['label', 'libelle', 'narrative', 'description', 'transactiondetails', 'details', 'libelleoperation', 'libellesimplifie', 'type'],
  numero: ['accountnum', 'accountnumber', 'bankaccount', 'numerodecompte', 'numerocompte', 'iban', 'compte', 'account'], nom: ['accountlabel', 'accountname', 'nomducompte', 'libellecompte', 'product', 'produit'], devise: ['devise', 'currency', 'monnaie'], etat: ['state', 'status', 'etat', 'statut'],
  quantite: ['quantite', 'quantity', 'quantitytransacted', 'qte', 'amountasset', 'montantcrypto', 'montantactif'], symbole: ['symbole', 'symbol', 'asset', 'actif', 'crypto', 'jeton', 'token'], sens: ['type', 'transactiontype', 'typedetransaction', 'typedoperation', 'operation', 'side', 'sens'],
  recu: ['montantrecu', 'receivedamount', 'amountreceived', 'quantiterecue', 'montantentrant'], devRecu: ['deviserecue', 'receivedcurrency', 'currencyreceived', 'monnaierecue', 'monnaieoujetonrecu', 'jetonrecu', 'tokenrecu', 'montantrecudevise', 'devisemontantrecu'], envoye: ['montantenvoye', 'sentamount', 'amountsent', 'quantiteenvoyee', 'montantsortant'], devEnvoye: ['deviseenvoyee', 'sentcurrency', 'currencysent', 'monnaieenvoyee', 'monnaieoujetonenvoye', 'jetonenvoye', 'tokenenvoye', 'devisemontantenvoye'], fraisM: ['montantdesfrais', 'feeamount', 'montantfrais', 'frais'], devFrais: ['devisedesfrais', 'feecurrency', 'devisefrais', 'monnaiefrais', 'monnaieoujetondesfrais', 'jetonfrais', 'tokenfrais', 'devisemontantdesfrais'] };
const REFUS = /revert|declin|reject|pending|annul|cancel|echou|echec|fail|refus|rejet|encours|attente|expir|processing|traitement|avenir|upcoming/;
const ENTRE = /achat|buy|recu|receiv|deposit|depot|reward|recompense|staking|interet|interest|cashback|earn|learning/, SORT = /vente|sell|sold|envoi|envoye|send|sent|retrait|withdraw|paiement|payment|spend/;

function colonnes(L) { // la ligne de titres, sinon null
  for (let i = 0; i < Math.min(L.length, 40); i++) { const t = L[i].map(x => typeof x === 'string' ? cle(x) : ''), C = {}; for (const [k, l] of Object.entries(TITRES)) { let j = -1; for (const n of l) if ((j = t.indexOf(n)) >= 0) break; if (j >= 0) C[k] = j; } if (C.montant === undefined) { const j = t.findIndex(x => /^(montant|amount)/.test(x) && !/recu|envoy|frais|fee|received|sent|tva|debit|credit|fiat|asset|crypto|actif|native|original|origine|devise|foreign/.test(x)); if (j >= 0) C.montant = j; }
    if (C.date !== undefined && (C.montant !== undefined || C.debit !== undefined || C.credit !== undefined || C.recu !== undefined || C.quantite !== undefined || C.symbole !== undefined)) return { C, i, titres: t }; }
  return null;
}
function sansTitres(L) { // certaines banques (CommBank, ANZ, LCL) n'écrivent pas de titres
  const n = Math.max(...L.map(r => r.length)), C = {}, N = []; for (let j = 0; j < n; j++) {
    const c = L.map(r => r[j] ?? ''); if (C.date === undefined && lireDates(c).every(Boolean)) { C.date = j; continue; } if (c.every(x => x === '')) continue;
    try { const m = lireMontants(c); if (c.every((x, k) => x === '' || m[k] !== null)) { if (m.some(Boolean)) N.push({ j, m, vides: m.filter(x => x === null).length }); } else if (C.libelle === undefined && c.some(x => /[a-z]/i.test(x))) C.libelle = j; } catch { /* pas une colonne de montants */ } // une colonne de zéros n'est ni un montant ni un solde
  }
  if (C.date === undefined || !N.length) return null; const deux = N.findIndex((a, k) => a.vides && N[k + 1] && a.m.every((v, i) => (v === null) !== (N[k + 1].m[i] === null))), pleines = N.filter(x => !x.vides), S = pleines.at(-1);
  if (deux >= 0) { if (!S || S.j < N[deux].j) return null; Object.assign(C, { debit: N[deux].j, credit: N[deux + 1].j, solde: S.j }); return { C, i: -1, titres: [], strict: true }; }
  const M = N.find(x => x.vides <= L.length * .2); if (!M) return null; C.montant = M.j; if (S && S !== M) C.solde = S.j; return { C, i: -1, titres: [], strict: C.solde !== undefined };
}
const titre = s => typeof s === 'string' ? s : s?.n !== undefined ? String(s.n) : '';

function lireTableau(L) { // un fichier peut contenir plusieurs comptes à la suite, chacun avec sa ligne de titres
  const T = colonnes(L); if (!T) {
    let S = L, fin = null; for (const k of [L.length - 1, 0]) { const c = L[k]?.map(titre) || [], num = c.find(x => /^\d{5}\s?\d{6}[A-Z]$/.test(x)); if (num && L.length > 1) { fin = { num, d: lireDates([c.find(x => lireDates([x])[0])])[0], v: lireMontants([c.find(x => /[.,]\d{2}$/.test(x))])[0] }; S = L.filter((_, i) => i !== k); break; } } // dernière ligne LCL : le solde du compte
    const Z = sansTitres(S); if (!Z) erreur('Je ne trouve pas les colonnes date et montant dans ce fichier.'); const l = lireBloc(S, Z, []); if (fin && fin.v !== null && l.length === 1 && !l[0].suivi) { l[0].numero = fin.num.replace(/\s/g, ''); l[0].ancre = { d: fin.d, v: fin.v }; } return l;
  }
  const memes = L.map((r, i) => i).filter(i => i >= T.i && L[i].map(x => typeof x === 'string' ? cle(x) : '').join('|') === T.titres.join('|')), lots = []; let debut = 0;
  memes.forEach((i, k) => { let fin = L.length; if (k + 1 < memes.length) { const suiv = memes[k + 1], d = lireDates(L.slice(i + 1, suiv).map(r => r[T.C.date])); fin = i + 1 + d.findLastIndex(Boolean) + 1; } if (fin <= i + 1 || (memes.length > 1 && !lireDates(L.slice(i + 1, fin).map(r => r[T.C.date])).some(Boolean))) { debut = fin; return; } const B = L.slice(debut, fin); const l = lireBloc(B, { ...T, i: i - debut }, memes.length > 1 ? B.slice(0, i - debut) : []); lots.push(...l); debut = fin; });
  if (!lots.length) erreur('Aucune opération lisible dans ce fichier.'); return lots;
}
function lireBloc(L, { C, i, titres, strict }, entete) {
  C = { ...C }; if (C.debit !== undefined && C.credit !== undefined) delete C.montant; else if (titres[C.montant] === 'valeur' && lireDates(L.slice(i + 1).map(r => r[C.montant])).some(Boolean)) delete C.montant; if (titres.some(x => /^(payee|beneficiaire|nomdubeneficiaire|partnername|partneriban)$/.test(x))) delete C.numero; /* c'est alors le compte de l'autre */
  const R = L.slice(i + 1), prend = j => R.map(r => r[j]), dates = lireDates(prend(C.date)), num = j => j === undefined ? null : lireMontants(prend(j)), plein = (r, j) => j !== undefined && titre(r[j]).trim() !== '';
  const etat = (r, j) => j === undefined ? '' : cle(typeof r[j] === 'string' ? r[j] : ''), ok = R.map((r, k) => dates[k] && !REFUS.test(etat(r, C.etat))), lots = new Map();
  const lot = (numero, nom, devise) => { const k = [numero, numero ? '' : nom, devise].join('|'); if (!lots.has(k)) lots.set(k, { numero, nom, devise, ops: [] }); return lots.get(k); }, code = s => { const c = cle(titre(s)).toUpperCase().replace(/^EUROS?$/, 'EUR'); return /^[A-Z0-9]{2,6}$/.test(c) ? c : ''; };
  // Une ligne que l'on ne sait pas lire fausserait tous les soldes : on refuse le fichier plutôt que de l'ignorer.
  const lisible = (...cols) => { const l = cols.filter(c => c[0] !== undefined), bas = dates.findIndex(Boolean), haut = dates.findLastIndex(Boolean); R.forEach((r, k) => { const faux = dates[k] ? ok[k] && l.find(([j, v]) => plein(r, j) && v[k] === null && /\d/.test(titre(r[j]))) : k > bas && k < haut && plein(r, C.date) && /\d/.test(titre(r[C.date])) && l.some(([, v]) => v[k] !== null) ? [C.date] : null; if (faux) erreur(`Une ligne ne se laisse pas lire (« ${titre(r[faux[0]]).slice(0, 30)} »). Rien n’a été pris, pour ne pas fausser les soldes.`); }); };
  if (C.recu !== undefined && C.envoye !== undefined) { // échanges d'une plateforme crypto : ce qui entre, ce qui sort, dans quelle monnaie
    const re = num(C.recu), en = num(C.envoye), fr = num(C.fraisM), mis = {}; lisible([C.recu, re], [C.envoye, en], [C.fraisM, fr]); if (C.devRecu === undefined || C.devEnvoye === undefined) erreur('Ce fichier ne dit pas dans quelle monnaie sont les montants.');
    R.forEach((r, k) => { if (!ok[k]) return; const dr = code(r[C.devRecu]), de = code(r[C.devEnvoye]), df = C.devFrais === undefined ? '' : code(r[C.devFrais]); if (re[k] && dr) lot('', '', dr).ops.push({ d: dates[k], m: Math.abs(re[k]) }); if (en[k] && de) lot('', '', de).ops.push({ d: dates[k], m: -Math.abs(en[k]) }); if (fr?.[k] && df) lot('', '', df).ops.push({ d: dates[k], m: -Math.abs(fr[k]) }); if (K.CRYPTOS[dr] && K.MONNAIES[de]) mis[de] = (mis[de] || 0) + Math.abs(en[k] || 0); if (K.CRYPTOS[de] && K.MONNAIES[dr]) mis[dr] = (mis[dr] || 0) - Math.abs(re[k] || 0); });
    const l = [...lots.values()].filter(x => K.CRYPTOS[x.devise] || K.MONNAIES[x.devise]), c = l.filter(x => K.CRYPTOS[x.devise]), [m, autre] = Object.entries(mis); if (!l.length) erreur('Aucune opération lisible dans ce fichier.'); if (c.length === 1 && m && !autre && m[1] > 0) { c[0].mis = +m[1].toFixed(2); c[0].misDevise = m[0]; } for (const x of c.length ? c : l) ranger(x); return c.length ? c : l;
  }
  if (C.symbole !== undefined && C.quantite === undefined && C.devise === undefined) erreur('Ce fichier parle de cryptos, mais je ne trouve pas la colonne des quantités.');
  if (C.quantite !== undefined) { // achats et ventes d'une crypto : seule la quantité compte, jamais la valeur en euros
    if (C.symbole === undefined || C.sens === undefined) erreur('Ce fichier donne des quantités sans dire clairement la crypto et le sens (achat ou vente).'); const q = num(C.quantite); lisible([C.quantite, q]); const signe = q.some(v => v < 0);
    R.forEach((r, k) => { if (!ok[k] || !q[k]) return; const s = etat(r, C.sens), dv = code(r[C.symbole]); if (!dv) erreur('Une ligne ne dit pas de quelle crypto il s’agit.'); if (/conver|swap/.test(s)) { const m = r.map(titre).map(x => /([\d.,]+)\s*([A-Z]{2,6})\s+(?:to|en|vers|contre)\s+([\d.,]+)\s*([A-Z]{2,6})\b/.exec(x)).find(Boolean), v = m && lireMontants([m[3], '0.0000001'])[0]; if (!v || m[2] !== dv) erreur('Ce fichier contient une conversion entre cryptos que je ne sais pas lire. Donne-le à une IA avec la page Accès IA.'); lot('', '', dv).ops.push({ d: dates[k], m: -Math.abs(q[k]) }); lot('', '', m[4]).ops.push({ d: dates[k], m: v }); return; } if (!signe && ENTRE.test(s) === SORT.test(s)) erreur(`Je ne sais pas si « ${titre(r[C.sens])} » est une entrée ou une sortie. Donne ce fichier à une IA avec la page Accès IA.`); lot('', '', dv).ops.push({ d: dates[k], m: signe ? q[k] : SORT.test(s) ? -Math.abs(q[k]) : Math.abs(q[k]) }); });
    const l = [...lots.values()]; if (!l.length) erreur('Aucune opération lisible dans ce fichier.'); l.forEach(ranger); return l;
  }
  const mo = num(C.montant), db = num(C.debit), cr = num(C.credit), so = num(C.solde), fe = num(C.frais); lisible([C.montant, mo], [C.debit, db], [C.credit, cr], [C.solde, so], [C.frais, fe]); let autres = '';
  // Montants tous positifs et une colonne « Débit » ou « Crédit » : c'est elle qui donne le signe.
  if (mo && mo.every(v => !(v < 0))) { const j = R[0].findIndex((_, j) => { const v = R.filter((r, k) => dates[k]).map(r => etat(r, j)); return v.length && v.every(x => /^(debit|credit|d|c|dr|cr|dbit|crdt)$/.test(x)); }); if (j >= 0) R.forEach((r, k) => { if (mo[k] && /^d/.test(etat(r, j))) mo[k] = -mo[k]; }); }
  const ecrites = [C.montant, C.debit, C.credit].filter(j => j !== undefined), signes = titres.length ? ecrites.map(j => titres[j]).join(' ') : '', cellules = ecrites.flatMap(j => prend(j)).map(titre).join(' '), vues = [...new Set([...(cellules + ' ').matchAll(/€|£|(?<![A-Z])[A-Z]{3}(?![A-Z])/g)].map(m => ({ '€': 'EUR', '£': 'GBP' })[m[0]] || m[0]).concat((/(eur|aud|usd|gbp|chf|cad|nzd)(os)?(?= |$)/.exec(signes.replace(/(debit|credit)eur(?= |$)/g, ''))?.[1] || '').toUpperCase() || []))].filter(c => K.MONNAIES[c]), seule = vues.length === 1 ? vues[0] : '';
  R.forEach((r, k) => { if (!dates[k]) { autres += r.map(titre).join(' ; ') + '\n'; return; } if (!ok[k]) return; const deux = (db?.[k] || cr?.[k]) ? Math.abs(cr?.[k] || 0) - Math.abs(db?.[k] || 0) : null, m = deux ?? mo?.[k]; if (m === null || m === undefined) return; const x = lot(C.numero === undefined ? '' : titre(r[C.numero]).replace(/\s/g, ''), C.nom === undefined ? '' : titre(r[C.nom]), (C.devise === undefined ? '' : code(r[C.devise])) || seule); if (cellules.includes('$')) x.dollar = true; x.ops.push({ d: dates[k], m, f: fe?.[k] || 0, s: so?.[k] ?? null, lib: C.libelle === undefined ? undefined : titre(r[C.libelle]), ...(C.genre !== undefined && titre(r[C.genre]) ? { g: titre(r[C.genre]) } : {}), signe: deux !== null || C.montant === undefined || /^\s*[+\-−(]/.test(titre(r[C.montant])) }); });
  const l = [...lots.values()]; if (!l.length) erreur('Aucune opération lisible dans ce fichier.'); for (const x of l) regler(x, strict ? 'strict' : titres.length ? titres[C.solde] === 'accountbalance' ? 'repete' : '' : 'sansTitre');
  if (l.length === 1) {
    if (entete.length) { const g = entete.map(r => r.map(titre).join(' ')).find(s => /n[°ºo]\s*[\d ]{6,}/i.test(s)); if (g) { l[0].numero ||= /n[°ºo]\s*([\d ]{6,})/i.exec(g)[1].replace(/ /g, ''); l[0].nom ||= g.replace(/(carte|compte)?\s*n[°ºo]\s*[\d ]{6,}.*/i, '').trim().slice(0, 60); } }
    if (!l[0].ancre && !l[0].suivi) for (const g of (L.slice(0, i + 1).map(r => r.map(titre).join(' ; ')).join('\n') + '\n' + autres).split('\n')) { // « Solde au 15/11/2026 : 1 234,56 € » au-dessus ou au-dessous du tableau
      const s = K.simple(g); if (!/solde|balance/.test(s) || /debut|initial|preced|ancien|opening|franc/.test(s)) continue; const j = /\d{1,2}[/.-]\d{1,2}[/.-]\d{4}/.exec(g)?.[0], m = [...(j ? g.replace(j, ' ; ') : g).replace(/\(.*?\)/g, x => /\d/.test(x) ? ' ' : x).matchAll(/(?<![\d/.,])[+\-−–]?\s?\d{1,3}(?:[\s\u00a0\u202f.,]?\d{3})*[.,]\d{2}(?!\d)/g)].at(-1); if (!m) continue; const v = lireMontants([m[0]])[0]; if (v === null) continue;
      l[0].ancre = { d: j ? lireDates([j])[0] : null, v: /debiteur|a decouvert|overdrawn/.test(s) ? -Math.abs(v) : v }; break;
    }
  }
  return l;
}
const ranger = x => { if (x.ops.length > 1 && x.ops[0].d > x.ops.at(-1).d) x.ops.reverse(); return x; };
function regler(x, genre) { // la colonne solde suit-elle les opérations, ou donne-t-elle seulement le solde du jour de l'export ?
  const O = x.ops, S = O.filter(o => o.s !== null), eg = (a, b) => Math.abs(a - b) < (K.CRYPTOS[x.devise] ? 1e-8 : .006), n = O.length - 1;
  if (S.length === O.length) {
    const suite = (l, g) => { let c = 0; for (let k = 1; k < l.length; k++) if (eg(l[k].s, l[k - 1].s + g(l[k]))) c++; return c; }, avec = o => o.m - Math.abs(o.f), sans = o => o.m, inv = [...O].reverse(), envers = n > 0 && O[0].d > O.at(-1).d, sens = envers ? [inv, O] : [O, inv], m = [[sens[0], sans], [sens[1], sans], [sens[0], avec], [sens[1], avec]].map(([l, g]) => ({ l, g, n: suite(l, g) })).reduce((a, b) => b.n > a.n ? b : a), fixe = O.every(o => eg(o.s, O[0].s));
    if (genre === 'strict') { // sans titres, seule la suite des soldes prouve quelle colonne est quoi
      const moins = [O, inv].some(l => n && suite(l, o => -o.m) >= n * .8); if (moins && m.n < n * .8) { for (const o of O) o.m = -o.m; return regler(x, genre); }
      if (!n && x.ops[0].signe === false) erreur('Ce fichier n’a pas de titres et une seule ligne : je ne sais pas si l’argent entre ou sort. Exporte une période plus longue.');
      if (n && m.n < n * .8 && !fixe) erreur('Ce fichier n’a pas de titres et ses colonnes ne tombent pas juste. Exporte-le avec les titres, ou en OFX.'); genre = 'sansTitre';
    }
    if (genre !== 'sansTitre' && fixe && (genre === 'repete' || (n && m.n < n))) x.ancre = { d: null, v: O[0].s };
    else if (genre === 'sansTitre' ? n && m.n >= n * .8 : genre !== 'repete' && (!n || m.n >= n / 2)) {
      x.suivi = true; x.trous = n - m.n; x.verifie = n > 0; const l = m.l.map(o => ({ d: o.d, m: m.g(o), s: o.s, j: o.d, lib: o.lib, g: o.g })); x.ouverture = l[0].s - l[0].m;
      if (x.trous) { for (let k = 1; k < l.length; k++) if (l[k].d < l[k - 1].d) l[k].d = l[k - 1].d; x.ops = l; } else { let s = x.ouverture; x.ops = trier(l).map(o => ({ ...o, s: s += o.m })); } return; // une opération inscrite après une autre peut porter une date plus ancienne : on recompte dans l'ordre des dates
    }
  }
  x.ops = O.map(o => ({ d: o.d, m: o.m - Math.abs(o.f || 0), lib: o.lib, g: o.g })); ranger(x);
}
const trier = l => [...l].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);

function lireOfx(t) {
  const lots = [], champ = (s, n) => new RegExp(`<${n}>([^<\\r\\n]*)`, 'i').exec(s)?.[1].trim();
  for (const s of t.split(/<(?:CC)?STMTRS>/i).slice(1)) { const vus = new Set(), ops = [], ids = [...s.matchAll(/<FITID>([^<\r\n]*)/gi)].map(m => m[1].trim()), unique = new Set(ids).size > 1 || ids.length < 2; for (const b of s.split(/<STMTTRN>/i).slice(1)) { const f = b.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0], d = lireDates([champ(f, 'DTPOSTED')?.slice(0, 8)])[0], brut = champ(f, 'TRNAMT') || '', m = Number(/,\d{1,2}$/.test(brut) ? brut.replace(/\./g, '').replace(',', '.') : brut.replace(/,/g, '')), id = champ(f, 'FITID'); if (!d || !brut || !Number.isFinite(m)) erreur('Une opération de ce fichier ne se laisse pas lire.'); const k = unique && id && [id, d, m].join('|'); if (k && vus.has(k)) continue; vus.add(k); ops.push({ d, m, lib: [champ(f, 'TRNTYPE')?.toUpperCase() === 'INT' ? 'interest' : '', champ(f, 'NAME'), champ(f, 'MEMO')].filter(Boolean).join(' ') }); }
    const dev = (champ(s, 'CURDEF') || '').toUpperCase(), g = /<LEDGERBAL>([\s\S]*?)(?:<\/LEDGERBAL>|<AVAILBAL>|$)/i.exec(s)?.[1], v = g && champ(g, 'BALAMT'), d = g && lireDates([champ(g, 'DTASOF')?.slice(0, 8)])[0]; ops.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); if (ops.length) lots.push({ numero: champ(s, 'ACCTID') || '', nom: '', devise: /^[A-Z]{3}$/.test(dev) ? dev : '', ops, ...(v && d && Number.isFinite(Number(v.replace(',', '.'))) ? { ancre: { d, v: Number(v.replace(',', '.')), jusque: lireDates([champ(s, 'DTEND')?.slice(0, 8)])[0] } } : {}) }); }
  if (!lots.length) erreur('Aucune opération dans ce fichier.'); return lots;
}
function lireQif(t) { const R = t.split(/^\^\s*$/m).map(b => { const l = b.split(/\r?\n/), g = c => l.find(x => x[0] === c && !x.startsWith('!'))?.slice(1).trim(); return [g('D'), g('T') || g('U'), [g('P'), g('M')].filter(Boolean).join(' ')]; }).filter(r => r[0] && r[1]); if (!R.length) erreur('Aucune opération dans ce fichier.'); const d = lireDates(R.map(r => r[0])), m = lireMontants(R.map(r => r[1])); return [{ numero: '', nom: '', devise: '', ops: R.map((r, i) => ({ d: d[i], m: m[i], lib: r[2] })).filter(o => o.d && o.m !== null).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0) }]; }

// Renvoie les comptes trouvés : [{ fichier, numero, nom, devise, ops: [{ d, m, s }], ancre: { d, v, sur }, suivi, mis }], opérations dans l'ordre du temps.
function lire(contenu, nom) {
  if (contenu.length > 3e7) erreur('Ce fichier est trop gros.'); if (contenu.subarray(0, 5).toString('latin1') === '%PDF-') erreur('Un PDF ne se lit pas ici. Exporte ton relevé en CSV ou OFX, ou donne le PDF à une IA avec la page Accès IA.');
  let l; if (contenu.subarray(0, 2).toString('latin1') === 'PK') { let e; l = []; const F = tableauxExcel(contenu); F.forEach((T, i) => { try { const b = lireTableau(T); if (F.length > 1) for (const x of b) x.nom ||= `Feuille ${i + 1}`; l.push(...b); } catch (x) { if (T.length && colonnes(T) && lireDates(T.map(r => r[colonnes(T).C.date])).some(Boolean)) throw x; /* une feuille d'opérations illisible ne se passe pas sous silence */ e ||= x; } }); if (!l.length) throw e || new Error('Ce fichier Excel est vide.'); }
  else if (contenu.subarray(0, 4).toString('hex') === 'd0cf11e0') erreur('Cet ancien format Excel (.xls) ne se lit pas ici. Enregistre-le en .xlsx ou en CSV.');
  else { const t = texteDe(contenu); if (/<OFX>/i.test(t)) l = lireOfx(t); else if (/^\s*!Type:/im.test(t)) l = lireQif(t); else { const T = tableauCsv(t); if (!T.length) erreur('Ce fichier est vide.'); l = lireTableau(T); } }
  const auj = K.jourLocal(), demain = K.plus(auj, 1);
  for (const x of l) {
    x.fichier = path.basename(nom || ''); x.avenir = x.ops.filter(o => o.d > demain).length; x.ops = trier(x.ops.filter(o => o.d <= demain)); if (!x.ops.length) continue; const fin = x.ops.at(-1).d;
    // Le solde écrit à côté des opérations est celui du jour de l'export. Il ne vaut pour la dernière opération que si rien ne manque entre les deux.
    if (x.ancre) { const d = x.ancre.d || auj; if (d < fin) delete x.ancre; else x.ancre.sur = x.ancre.jusque ? K.num(d) - K.num(x.ancre.jusque) <= 1 : K.num(d) - K.num(fin) <= 3; }
  }
  l = l.filter(x => x.ops.length); if (!l.length) erreur('Toutes les opérations de ce fichier sont dans le futur.'); return l;
}

// Solde à la fin de chaque jour, et la veille du premier. fin : solde après la dernière opération, inutile si le relevé donne le solde après chacune. n : nombre d'opérations du jour, -1 pour la veille.
const estInteret = o => { const t = K.simple(o.lib || ''); return o.m > 0 && /\b(interets?|interest)\b/.test(t) && !/debiteur|rembours|refund|reversal|annul|sans interet|interest free/.test(t); };
function jours(x, fin, dev) {
  const par = new Map(), n = new Map(), gain = new Map(); let t = x.suivi ? x.ouverture : fin - x.ops.reduce((s, o) => s + o.m, 0); const l = [{ d: K.plus(x.ops[0].d, -1), v: rond(t, dev), n: -1 }];
  for (const o of x.ops) { t = x.suivi ? o.s : t + o.m; par.set(o.d, t); n.set(o.d, (n.get(o.d) || 0) + 1); if (estInteret(o)) gain.set(o.d, (gain.get(o.d) || 0) + o.m); } for (const [d, v] of par) l.push({ d, v: rond(v, dev), n: n.get(d), ...(gain.has(d) ? { i: rond(gain.get(d), dev) } : {}) }); return l;
}
// Solde après la dernière opération : écrit dans le relevé, ou calculé depuis ce qu'Aurum sait déjà. confirmer : l'utilisateur doit dire oui. null : il faut le lui demander.
function proposer(x, releves, compte, importe, dev) {
  const debut = x.ops[0].d, fin = x.ops.at(-1).d, veille = K.plus(debut, -1), r = d => releves[`${compte}_${d}`], apres = d => x.ops.reduce((s, o) => o.d > d ? s + o.m : s, 0), rep = (v, sur, confirmer, depuis) => ({ v: rond(v, dev), sur, confirmer, depuis });
  if (x.suivi) return rep(x.ops.at(-1).s, x.verifie ? 'fichier' : 'ecrit'); if (x.ancre?.sur) return rep(x.ancre.v, 'ecrit');
  const n = new Map(); for (const o of x.ops) n.set(o.d, (n.get(o.d) || 0) + 1); const H = K.historique(releves, compte), p = K.soldeA(H, veille);
  const eve = r(veille)?.auto === -1 || (r(veille)?.auto && importe !== veille), communs = [...n.keys()].reverse().filter(d => r(d)?.auto === n.get(d)).concat(eve ? veille : []).map(d => r(d).montant + apres(d)); // chaque jour connu des deux côtés, avec autant d'opérations, doit mener au même solde
  const banque = x.ancre?.banque && x.ancre.ferme ? x.ancre.v : null, faux = v => banque !== null && Math.abs(v - banque) >= .005; // la banque donne son solde : ce qu'on calcule doit tomber dessus, sinon on demande
  if (communs.length && banque !== null) return rep(banque, communs.some(v => !faux(v)) ? 'suite' : 'export', communs.every(faux));
  if (communs.length) return communs.every(v => Math.abs(v - communs[0]) < (K.CRYPTOS[dev] ? 5e-9 : .005)) ? rep(communs[0], 'suite') : x.ancre ? rep(x.ancre.v, 'export', true) : null;
  if (r(debut)?.auto > 0 && p && r(p.d).auto && !faux(p.v + apres(veille))) return rep(p.v + apres(veille), 'suite'); // dernier jour importé trop tôt : on repart de la veille
  if (x.ancre) return rep(x.ancre.v, 'export', true);
  const main = H.filter(q => !r(q.d).auto), m = main.findLast(q => q.d >= veille && q.d <= fin) || main.find(q => q.d > fin && K.num(q.d) - K.num(fin) <= 7); if (m) return rep(m.v + apres(m.d), 'note', true, m.d);
  if (K.CRYPTOS[dev] && !H.length) { let t = 0; if (x.ops.every(o => (t += o.m) > -1e-9)) return rep(t, 'zero', true); } return null;
}
// Compare avec ce qui est noté. Un solde écrit à la main n'est jamais remplacé sans le dire.
function comparer(l, releves, compte, remplacer, dev, importe) {
  const eg = (a, b) => Math.abs(a - b) < (K.CRYPTOS[dev] ? 5e-9 : .005), r = d => releves[`${compte}_${d}`], fin = l.at(-1).d, H = K.historique(releves, compte), A = H.filter(p => r(p.d).auto), par = new Map(l.map(p => [p.d, p])), ch = [], conflits = [], changes = [], premier = l[1], ap = r(premier.d), af = r(fin); let neufs = 0, complete = null, ecart = null, garde = null, reprise = null;
  const noter = (d, v, n, i) => { const a = r(d), main = a && (a.main || !a.auto); /* écrit à la main, même si un relevé l'a confirmé depuis */ if (main && !eg(a.montant, v)) { conflits.push({ d, note: a.montant, releve: v }); if (!remplacer) { if (i && i !== a.interet) ch.push({ c: 'releves', id: `${compte}_${d}`, v: { ...a, interet: i } }); return; } } else if (a?.auto && !eg(a.montant, v)) { if (d === importe && n > a.auto) complete = { d, avant: a.montant, releve: v }; else changes.push({ d, avant: a.montant, releve: v }); } else if (a?.auto >= n && eg(a.montant, v) && (!i || a.auto > n || i === a.interet)) return; if (!a) neufs++; ch.push({ c: 'releves', id: `${compte}_${d}`, v: { compte, date: d, montant: a && eg(a.montant, v) ? a.montant : v, auto: n, ...(main && eg(a.montant, v) ? { main: true } : {}), ...(i || a?.interet ? { interet: i || a.interet } : {}) } }); };
  // Le premier et le dernier jour d'un relevé peuvent être incomplets : ce qu'Aurum sait déjà de plus complet reste, à condition que tout le reste concorde.
  const eve = K.soldeA(A, l[0].d), depart = !eve || eg(eve.v, l[0].v), milieu = l.slice(1, -1).every(p => !r(p.d)?.auto || (p === premier && r(p.d).auto > p.n) || eg(r(p.d).montant, p.v));
  if (ap?.auto > 0 && eg(ap.montant, l[0].v) && !eg(ap.montant, premier.v) && !(eve && eg(eve.v, ap.montant))) { reprise = premier.d; par.delete(l[0].d); premier.n += ap.auto; if (ap.interet) premier.i = rond((premier.i || 0) + ap.interet, dev); } // la suite du même jour
  else if (ap?.auto > premier.n && eve && !depart && eg(ap.montant, premier.v)) { par.delete(l[0].d); par.delete(premier.d); } // la fin d'un jour déjà connu en entier
  else if (af?.auto > l.at(-1).n && depart && milieu) { par.delete(fin); if (!eg(af.montant, l.at(-1).v)) garde = { d: fin, note: af.montant, releve: l.at(-1).v }; } // un export plus ancien, arrêté en cours de journée
  if (par.has(l[0].d)) { const a = K.soldeA(A, l[0].d); if (a && a.d !== l[0].d && !eg(a.v, l[0].v)) ecart = { d: a.d, avant: a.v, releve: l[0].v }; else if (a && a.d === l[0].d && a.d === importe && !eg(a.v, l[0].v)) ecart = { d: a.d, avant: a.v, releve: l[0].v }; if (a && a.d !== l[0].d && eg(a.v, l[0].v) && !r(l[0].d)) par.delete(l[0].d); } // rien n'a bougé depuis le dernier solde connu : inutile de le répéter
  for (const p of par.values()) noter(p.d, p.v, p.n, p.i);
  for (const p of H) if (p.d > l[0].d && p.d < fin && !l.some(q => q.d === p.d)) { const a = r(p.d), v = K.soldeA(l, p.d).v; if (eg(a.montant, v)) continue; if (a.auto && !a.main) { changes.push({ d: p.d, avant: a.montant, releve: v }); ch.push({ c: 'releves', id: `${compte}_${p.d}`, v: null }); } else { conflits.push({ d: p.d, note: a.montant, releve: v }); if (remplacer) ch.push({ c: 'releves', id: `${compte}_${p.d}`, v: { compte, date: p.d, montant: v, auto: -1 } }); } }
  const s = A.find(p => p.d > fin), suite = s && par.has(fin) && r(s.d).auto === -1 && !eg(s.v, l.at(-1).v) ? { d: s.d, apres: s.v, releve: l.at(-1).v } : null; // le relevé suivant, déjà importé, doit repartir de là
  return { ch, garde, conflits: trier(conflits), changes: trier(changes), neufs, complete, ecart, suite, reprise };
}

// Prépare l'import de plusieurs comptes d'un coup, sans rien écrire. choix : [{ compte, solde, remplacer, mis }] dans l'ordre des lots. Un compte vide veut dire « ne pas importer ».
const marque = (D, x) => x.numero ? crypto.createHash('sha256').update(D.id + '|' + x.numero).digest('hex').slice(0, 24) : undefined; // retrouve le bon compte la fois suivante, sans garder son numéro
function preparer(D, lots, choix) {
  const comptes = D.liste('comptes'), releves = D.liste('releves'), mouvements = D.liste('mouvements'), modifs = new Map(), titres = [], apercus = lots.map(x => ({ fichier: x.fichier, nom: x.nom, devise: x.devise, debut: x.ops[0].d, fin: x.ops.at(-1).d, nombre: x.seul ? 0 : x.ops.length }));
  for (const i of lots.map((_, k) => k).sort((a, b) => lots[a].ops.at(-1).d < lots[b].ops.at(-1).d ? -1 : lots[a].ops.at(-1).d > lots[b].ops.at(-1).d ? 1 : lots[a].ops.length - lots[b].ops.length)) {
    const x = lots[i], q = choix[i] || {}, a = apercus[i]; if (!q.compte) continue; const c = comptes[q.compte]; if (!c) { a.erreur = 'Ce compte n’existe plus.'; continue; } const dev = c.devise;
    if (x.devise && x.devise !== dev) { a.erreur = `Ce relevé est en ${x.devise}, ce compte est en ${dev}.`; continue; } if (x.dollar && (K.CRYPTOS[dev] || dev === 'EUR')) { a.erreur = `Ce relevé est en dollars, ce compte est en ${dev}.`; continue; } if (c.ferme && a.fin >= c.ferme) { a.erreur = 'Ce compte est fermé à cette date. Rouvre-le d’abord.'; continue; }
    if (x.seul) { // un solde donné par la banque, sans opérations : il ne vaut que pour ce jour-là
      const id = `${q.compte}_${a.fin}`, r = releves[id], v = rond(q.solde ?? x.ancre.v, dev), eg = r && Math.abs(r.montant - v) < .005, main = r && (r.main || !r.auto); Object.assign(a, { nombre: 0, solde: v, sur: 'banque', conflits: main && !eg ? [{ d: a.fin, note: r.montant, releve: v }] : [], neufs: r ? 0 : 1, rien: !!eg });
      if (!eg && !x.ancre.ferme && q.solde === undefined) a.confirmer = true; a.quand = a.fin;
      if (!eg && (!main || q.remplacer)) { const m = { c: 'releves', id, v: { compte: q.compte, date: a.fin, montant: v, auto: -1 } }; releves[id] = m.v; modifs.set('releves/' + id, m); titres.push(`${c.nom} : solde ${K.format(v, dev)}`); } continue;
    }
    const p = proposer(x, releves, q.compte, c.importe, dev); a.importe = c.importe; a.nouvelles = c.importe ? x.ops.filter(o => o.d > c.importe).length : x.ops.length; a.sur = p?.sur; if (x.ancre?.banque) a.quand = x.ancre.d; a.depuis = p?.depuis; a.solde = q.solde ?? p?.v; if (x.trous) a.trous = x.trous; if (x.avenir) a.avenir = x.avenir; if (x.mis && x.mis !== c.investi) { a.mis = x.mis; a.misDevise = x.misDevise; }
    if (a.solde === undefined) { a.besoin = true; if (c.importe && c.importe < a.debut) a.apres = c.importe; continue; } if (p?.confirmer && q.solde === undefined) a.confirmer = true;
    const l = jours(x.suivi && q.solde !== undefined && Math.abs(q.solde - p.v) > (K.CRYPTOS[dev] ? 5e-9 : .004) ? { ops: x.ops } : x, a.solde, dev), r = comparer(l, releves, q.compte, q.remplacer, dev, c.importe); Object.assign(a, { neufs: r.neufs, conflits: r.conflits, changes: r.changes.length, complete: r.complete, ecart: r.ecart, suite: r.suite, garde: r.garde, rien: !r.ch.length, interets: +l.reduce((t, p) => t + (p.i || 0), 0).toFixed(2) });
    for (const m of r.ch) { if (m.v) releves[m.id] = m.v; else delete releves[m.id]; modifs.set('releves/' + m.id, m); }
    if (!K.CRYPTOS[dev] && x.ops.some(o => o.lib)) { let n = 0; for (const m of Argent.garder(x.ops, mouvements, q.compte, r.reprise)) { n += (m.v?.lignes.length || 0) - (mouvements[m.id]?.lignes.length || 0); if (m.v) mouvements[m.id] = m.v; else delete mouvements[m.id]; modifs.set('mouvements/' + m.id, m); } if (n > 0) a.lignes = n; } // pour « Où part mon argent »
    const lu = x.jusque > a.fin ? x.jusque : a.fin, v = { ...c, importe: c.importe > lu ? c.importe : lu }, e = marque(D, x); if (e) v.releve = e; if (!K.CRYPTOS[dev] && x.ops.some(o => o.lib) && !(c.interets <= a.debut)) v.interets = a.debut; if (q.mis && a.mis) { v.investi = a.mis; v.investiDevise = a.misDevise; } if (JSON.stringify(v) !== JSON.stringify(c)) { comptes[q.compte] = v; modifs.set('comptes/' + q.compte, { c: 'comptes', id: q.compte, v }); }
    titres.push(`${c.nom} : ${a.nombre} opération${a.nombre > 1 ? 's' : ''}, du ${K.dateLongue(a.debut)} au ${K.dateLongue(a.fin)}, solde ${K.format(a.solde, dev)}`);
  }
  return { apercus, changements: [...modifs.values()].filter(m => m.v || D.lire(m.c, m.id)), titre: titres.length > 1 ? `${titres.length} relevés importés. ${titres.join(' ; ')}` : `Relevé importé, ${titres[0]}` };
}
// Compte proposé pour chaque lot : celui de la dernière fois, sinon celui de la page ouverte, sinon le seul qui a la même monnaie et le même nom.
function destinations(D, lots, ouvert) {
  const C = Object.entries(D.liste('comptes')).filter(([, c]) => !c.ferme), pris = new Set(), va = (x, c) => !x.devise || x.devise === c.devise, l = lots.map(x => { const m = marque(D, x), t = m && C.find(([, c]) => c.releve === m); return t ? t[0] : ''; });
  lots.forEach((x, i) => { if (!l[i] && lots.length === 1 && ouvert && D.lire('comptes', ouvert) && !D.lire('comptes', ouvert).ferme && va(x, D.lire('comptes', ouvert))) l[i] = ouvert; if (l[i]) pris.add(l[i]); });
  lots.forEach((x, i) => { if (l[i]) return; const n = cle(x.nom), t = C.filter(([k, c]) => !pris.has(k) && va(x, c) && !c.releve && (n && (n.includes(cle(c.nom)) || cle(c.nom).includes(n)) || K.CRYPTOS[x.devise])); if (t.length === 1) pris.add(l[i] = t[0][0]); }); return l;
}
module.exports = { lire, jours, proposer, comparer, preparer, destinations };
