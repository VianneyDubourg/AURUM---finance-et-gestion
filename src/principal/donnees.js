// La mémoire d'Aurum : lit, contrôle, enregistre, fusionne et annule. Une seule instance par fichier ouvert.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const coffre = require('./coffre'), K = require('../commun/calcul'), Argent = require('../commun/argent'), Estimation = require('../commun/estimation'), Loyers = require('../commun/loyers'), Contrat = require('../commun/contrat');

const COLLECTIONS = ['banques', 'comptes', 'releves', 'mouvements', 'classements', 'projets', 'depenses', 'biens', 'frais', 'documents', 'epargnes', 'etapes', 'postes', 'taches', 'textes', 'recettes', 'baux', 'virements', 'relances', 'etats', 'lieux', 'retenues', 'contacts', 'dossiers', 'papiers', 'rappels', 'memos', 'estimations', 'vues', 'pieces', 'acces', 'reglages', 'cours', 'journal'], FICHIERS = { documents: 'bien', pieces: 'projet', vues: 'estimation' };
const ZONE = { banques: 'comptes', comptes: 'comptes', releves: 'comptes', mouvements: 'comptes', classements: 'comptes', projets: 'projets', depenses: 'projets', biens: 'immobilier', frais: 'immobilier', documents: 'immobilier', epargnes: 'projets', etapes: 'projets', postes: 'projets', taches: 'projets', textes: 'projets', pieces: 'projets', recettes: 'immobilier', baux: 'immobilier', virements: 'immobilier', relances: 'immobilier', etats: 'immobilier', lieux: 'immobilier', retenues: 'immobilier', contacts: 'immobilier', dossiers: 'immobilier', papiers: 'immobilier', rappels: 'immobilier', memos: 'immobilier', estimations: 'immobilier', vues: 'immobilier' };
const ROLES = {
  admin: { nom: 'Administrateur', admin: true, droits: { tableau: 1, comptes: 2, projets: 2, immobilier: 2, ia: 1 } },
  comptable: { nom: 'Comptable', droits: { tableau: 1, comptes: 1, projets: 1, immobilier: 1, ia: 0 } },
  ia: { nom: 'IA', droits: { tableau: 1, comptes: 2, projets: 2, immobilier: 2, ia: 1 } },
  lecture: { nom: 'Lecture seule', droits: { tableau: 1, comptes: 1, projets: 0, immobilier: 0, ia: 0 } },
  proprio: { nom: 'Certains biens seulement', droits: { tableau: 0, comptes: 0, projets: 0, immobilier: 2, ia: 0 } }, // ne voit que les biens de sa liste, et rien d'autre
  perso: { nom: 'Sur mesure', droits: { tableau: 1, comptes: 0, projets: 0, immobilier: 0, ia: 0 } } };
const LIENS = [['comptes', 'banque', 'banques'], ['releves', 'compte', 'comptes'], ['mouvements', 'compte', 'comptes'], ['depenses', 'projet', 'projets'], ['frais', 'bien', 'biens'], ['documents', 'bien', 'biens'], ['vues', 'estimation', 'estimations'], ...['epargnes', 'etapes', 'postes', 'taches', 'textes', 'pieces'].map(c => [c, 'projet', 'projets']), ['recettes', 'bien', 'biens'], ['baux', 'bien', 'biens'], ['virements', 'bien', 'biens'], ['relances', 'bien', 'biens'], ['etats', 'bien', 'biens'], ['lieux', 'etat', 'etats'], ['retenues', 'etat', 'etats'], ['dossiers', 'bien', 'biens'], ['papiers', 'bien', 'biens'], ['papiers', 'dossier', 'dossiers', 'facultatif'], ['rappels', 'bien', 'biens'], ['memos', 'bien', 'biens', 'facultatif'], ['memos', 'projet', 'projets', 'facultatif']]; // un contact n'y est pas : il survit à son bien
const sansBien = ({ bien, ...x }, b) => ({ ...x, ...(b?.nom ? { avant: b.nom } : {}) });
const rattache = ({ avant, par, ...x }, a) => ({ ...x, bien: a.bien, ...(a.par ? { par: a.par } : {}) }); // l'inverse de sansBien
const nouvelId = () => crypto.randomBytes(8).toString('hex');
const LIBRES = ['contacts', 'memos'], seul = (c, v, acces) => LIBRES.includes(c) && !v.bien && v.par === acces; // un contact sans bien, vu par l'accès limité qui l'a créé
const vide = () => Object.fromEntries(COLLECTIONS.map(c => [c, {}]));

const texte = (max, oblige) => v => (v === undefined || v === '') && !oblige ? undefined : typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : erreur(`texte ${oblige ? 'obligatoire' : 'trop long'}`);
const nombre = (min, max, oblige) => v => (v === undefined || v === null || v === '') && !oblige ? undefined : typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : erreur('nombre attendu ou hors limite');
const parmi = (l, d) => v => v === undefined && d !== undefined ? d : l.includes(v) ? v : erreur(`« ${v} » n’est pas prévu`);
const date = oblige => v => (v === undefined || v === '') && !oblige ? undefined : K.estDate(v) && v >= '1900-01-01' && v <= '2200-01-01' ? v : erreur('date invalide');
function erreur(m) { throw new Error(m); }
const CODES = [...Object.keys(K.MONNAIES), ...Object.keys(K.CRYPTOS)], G = 1e12;
const image = v => v === undefined || v === '' ? undefined : typeof v === 'string' && v.length < 4e5 && /^data:image\/(png|jpeg|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : erreur('image refusée');
const oui = v => v ? true : undefined, liste = (ok, max) => v => v === undefined ? undefined : Array.isArray(v) && v.length <= max && v.every(x => typeof x === 'string' && ok(x)) ? [...new Set(v)] : erreur('liste refusée'), ident = x => /^[\w-]{1,80}$/.test(x);
const mois = v => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v : erreur('mois invalide');
const montants = v => { if (v === undefined) return undefined; if (!Array.isArray(v) || v.length > 1500) erreur('liste refusée'); const vus = new Set(), l = v.map(x => { const r = { ...(x?.mois === undefined ? {} : { mois: mois(x.mois) }), loyer: nombre(0, G, 1)(x?.loyer), ...(x.charges ? { charges: nombre(0, G)(x.charges) } : {}), ...(x.seul ? { seul: true } : {}) }, cle = `${r.mois}${r.seul}`; if (r.charges > r.loyer) erreur('charges plus grandes que le total'); if ((r.seul && !r.mois) || vus.has(cle)) erreur('montant en double ou sans mois'); vus.add(cle); return r; }); return l.length ? K.rangerMontants(l) : undefined; };
const signes = v => { if (v === undefined) return undefined; if (!Array.isArray(v) || v.length > 8) erreur('liste refusée'); return v.length ? v.map(x => ({ role: parmi(['bailleur', 'locataire'])(x?.role), nom: texte(120, 1)(x.nom), trace: /^(M\d{1,4} \d{1,3}(L\d{1,4} \d{1,3})+)+$/.test(x.trace) ? texte(6e4, 1)(x.trace) : erreur('signature illisible'), le: /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(x.le) && K.estDate(x.le.slice(0, 10)) ? x.le : erreur('date invalide'), sur: texte(32, 1)(x.sur) })) : undefined; }; // tracées au doigt. sur : empreinte de ce qui a été signé
const nommes = (max, champs) => v => v === undefined ? undefined : !Array.isArray(v) || v.length > max ? erreur('liste refusée') : v.length ? v.map(x => { const r = { nom: texte(80, 1)(x?.nom) }; for (const [k, f] of Object.entries(champs)) { const y = f(x[k]); if (y !== undefined) r[k] = y; } return r; }) : undefined;
const FORME = {
  banques: { nom: texte(60, 1), couleur: v => v === undefined ? '#1f63e0' : /^#[0-9a-f]{6}$/i.test(v) ? v : erreur('couleur invalide'), logo: image, sans: v => v ? true : undefined, teinte: v => v ? true : undefined, site: texte(200) },
  comptes: { banque: texte(40, 1), nom: texte(80, 1), type: parmi(Object.keys(K.TYPES), 'courant'), devise: parmi(CODES, 'EUR'), taux: nombre(0, 100), investi: nombre(0, G), investiDevise: v => v === undefined ? undefined : parmi(Object.keys(K.MONNAIES))(v), note: texte(2000), ferme: date(), vire: v => v ? true : undefined, importe: date(), releve: texte(64), interets: date(), loyers: v => { if (v === undefined) return undefined; if (!Array.isArray(v) || v.length > 300) erreur('liste refusée'); return v.length ? v.map(x => ({ bail: texte(80, 1)(x?.bail), de: date(1)(x?.de), au: date(1)(x?.au) })) : undefined; } } /* loyers : jours où les loyers de chaque bail ont été cherchés dans les relevés, sans trou. */ /* interets : premier jour dont les intérêts ont été lus dans un relevé */,
  releves: { compte: texte(40, 1), date: date(1), montant: nombre(-G, G, 1), auto: v => Number.isInteger(v) && v ? v : undefined, main: v => v ? true : undefined, interet: nombre(0, G) },
  // les opérations d'un jour, lues dans un relevé. t : libellé sans numéro de compte ni de carte. g : catégorie donnée par la banque. s : catégorie choisie pour cette ligne seulement
  mouvements: { compte: texte(40, 1), date: date(1), lignes: v => Array.isArray(v) && v.length && v.length <= 2000 ? v.map(x => { const r = { t: texte(60, 1)(x?.t), m: nombre(-G, G, 1)(x?.m) }, g = texte(40)(x?.g); if (g) r.g = g; if (x.s !== undefined) r.s = parmi(Object.keys(Argent.TOUTES))(x.s); return r; }) : erreur('liste refusée') },
  classements: { nom: texte(80, 1), sorte: parmi(Object.keys(Argent.TOUTES)) }, // la catégorie choisie pour un commerçant
  projets: { nom: texte(80, 1), budget: nombre(0, G), devise: parmi(Object.keys(K.MONNAIES), 'EUR'), note: texte(20000), categorie: v => v === undefined ? undefined : parmi(Object.keys(K.CATEGORIES))(v), banniere: texte(80), sections: liste(x => K.SECTIONS[x] || /^texte:[\w-]{1,80}$/.test(x), 60), cote: v => v === undefined || v === 'tout' ? undefined : parmi(['comptes', 'main'])(v), comptes: liste(ident, 200), voulu: date(), mise: nombre(0, G), mensuel: nombre(0, G), rendement: nombre(-99, 1000), annees: nombre(0, 80) },
  depenses: { projet: texte(40, 1), libelle: texte(120, 1), montant: nombre(-G, G, 1), date: date(), payee: v => !!v },
  biens: { nom: texte(80, 1), type: parmi(['appartement', 'maison', 'immeuble', 'terrain', 'parking', 'sci', 'autre'], 'appartement'), adresse: texte(300), dateAchat: date(), prix: nombre(0, G), valeur: nombre(0, G), part: nombre(0, 100), dette: nombre(0, G), devise: parmi(Object.keys(K.MONNAIES), 'EUR'), note: texte(20000), banniere: texte(80), loyer: nombre(0, G), loueDepuis: date(), loueJusque: date(), sansLoyer: liste(x => /^\d{4}-\d\d$/.test(x), 1200), vente: nombre(0, G), dateVente: date(), bailleur: texte(160), adresseBailleur: texte(300), par: texte(80) }, // par : l'accès limité qui a créé ce bien, et qui le voit. loyer, loueDepuis, loueJusque et sansLoyer : versions 1.4.0 et avant, repris dans « baux »
  /* montants : le total payé chaque mois (loyer) et la part de charges comprise dedans. Sans mois : depuis le début ; avec mois : à partir de ce mois ; seul : ce mois-là uniquement */
  baux: { bien: texte(40, 1), locataire: texte(120), mail: texte(120), debut: date(), finPrevue: date(), depart: date(), montants, jour: v => v === undefined || (Number.isInteger(v) && v >= 1 && v <= 31) ? v : erreur('jour entre 1 et 31 attendu'), depot: nombre(0, G), garantie: v => v === undefined ? undefined : parmi(Object.keys(K.GARANTIES))(v), garant: texte(200), accordMail: date(), emetteurs: liste(x => x.trim() && x.length <= 80, 20), pause: oui, pauseFin: date(), compteLoyer: texte(40), visaleJours: nombre(0, 1000), revision: v => v === undefined || v === '' ? undefined : parmi(['oui', 'non'])(v), irl: nombre(0, 1000), irlDe: texte(20), ...Contrat.FORME }, // c_… : ce que le bail à imprimer dit en plus // revision : une clause du bail la prévoit. irl et irlDe : le dernier indice utilisé et son trimestre // pause : pas de relance, jusqu'à pauseFin si elle est notée. visaleJours : délai du contrat pour déclarer un impayé, depuis la date limite de paiement
  virements: { bien: texte(40, 1), bail: texte(80, 1), compte: texte(40, 1), date: date(1), montant: nombre(0, G, 1), emetteur: texte(80), ecarte: oui }, // vus dans un relevé, à confirmer ; confirmé : la recette « v_ » suivie du même identifiant existe
  etats: { bien: texte(40, 1), bail: texte(80), sorte: parmi(Object.keys(K.SORTES_LIEUX)), date: date(1), locataire: texte(120), nouvelleAdresse: texte(300), compteurs: nommes(40, { valeur: texte(60) }), cles: nommes(40, { valeur: texte(60) }), note: texte(5000), fini: date(), signatures: signes, fige: v => { if (v === undefined) return undefined; try { if (typeof v === 'string' && v.length < 2e6 && JSON.parse(v).elements) return v; } catch { /* refusé */ } return erreur('copie illisible'); } }, // état des lieux ; fige : noms, adresses et état d'avant tels qu'ils étaient à la signature ; fini : terminé ce jour-là, on ne le change plus sans le rouvrir
  lieux: { etat: texte(80, 1), nom: texte(80, 1), rang: nombre(0, 1e4), meubles: oui, elements: nommes(120, { nombre: v => v === undefined || v === '' ? undefined : Number.isInteger(v) && v > 0 && v < 1000 ? v : erreur('nombre entier attendu'), etat: v => v === undefined || v === '' ? undefined : parmi(Object.keys(K.ETATS))(v), marche: v => v === undefined || v === '' ? undefined : parmi(['oui', 'non'])(v), note: texte(1000) }) }, // une pièce d'un état des lieux. meubles : l'inventaire d'un logement meublé, où nombre compte chaque chose
  retenues: { etat: texte(80, 1), piece: texte(80), nom: texte(120, 1), cout: nombre(0, G), refait: date(), duree: nombre(1, 100), plein: oui, note: texte(1000) }, // ce qu'on pense retenir sur la caution après cette sortie. refait et duree (en années) : ce qui a vieilli ne se paie pas ; plein : l'âge ne compte pas
  relances: { bien: texte(40, 1), bail: texte(80, 1), mois: v => mois(v), date: date(1), sorte: parmi(Object.keys(K.SORTES_RELANCE)), montant: nombre(0, G) }, // ce que l'utilisateur dit avoir envoyé ou déclaré, un par mois
  frais: { bien: texte(40, 1), libelle: texte(120, 1), montant: nombre(-G, G, 1), date: date(), sorte: v => v === undefined ? undefined : parmi(Object.keys(K.SORTES))(v) },
  epargnes: { projet: texte(40, 1), date: date(1), montant: nombre(-G, G, 1) },
  etapes: { projet: texte(40, 1), titre: texte(120, 1), genre: parmi(Object.keys(K.ETAPES), 'ville'), date: date(1), fin: date(), lieu: texte(200), note: texte(2000) },
  postes: { projet: texte(40, 1), nom: texte(80, 1), montant: nombre(0, G, 1), rang: nombre(0, 1e4) },
  taches: { projet: texte(40, 1), nom: texte(200, 1), faite: oui },
  textes: { projet: texte(40, 1), titre: texte(80, 1), texte: texte(20000) },
  recettes: { bien: texte(40, 1), libelle: texte(120, 1), montant: nombre(-G, G, 1), date: date(1), mois: v => v === undefined ? undefined : mois(v), bail: texte(80) },
  contacts: { bien: texte(40), avant: texte(80), par: texte(80), nom: texte(80, 1), metier: texte(80), tel: texte(40), mail: texte(120), note: texte(2000) }, // avant : le bien supprimé où il était. par : sans bien, l'accès limité qui le voit
  dossiers: { bien: texte(40, 1), contact: texte(80), nom: texte(80, 1), date: date(1), garantie: v => v === undefined || v === '' ? undefined : parmi(Object.keys(K.GARANTIES))(v), bail: texte(80), note: texte(2000) }, // une personne qui veut louer ; bail : devenue locataire
  papiers: { bien: texte(40, 1), dossier: texte(80), sorte: parmi(Object.keys(K.PAPIERS)), recu: date(), fin: date(), sansFin: oui, sans: oui }, // un papier de la liste, reçu ou pas ; sans dossier : un diagnostic du logement. recu : sa date. sans : pas concerné. Identifiant : dossier ou bien, puis sorte
  memos: { titre: texte(120, 1), date: date(1), heure: v => v === undefined || v === '' ? undefined : /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : erreur('heure invalide'), avance: nombre(0, 365), repete: v => v === undefined || (Number.isInteger(v) && v >= 1 && v <= 240) ? v : erreur('nombre de mois attendu'), fait: date(), jour: v => v === undefined || (Number.isInteger(v) && v >= 29 && v <= 31) ? v : erreur('jour de 29 à 31 attendu'), bien: texte(40), projet: texte(40), note: texte(2000), par: texte(80) }, // un rappel noté par l'utilisateur. avance : jours avant. repete : tous les n mois, la date avance quand c'est fait. jour : 29, 30 ou 31 voulu, quand le mois est trop court
  // un logement à l'étude. Un champ vide est estimé au calcul, avec les critères. copro : par an ; reste : la part que le locataire ne rembourse pas. cc : le loyer comprend déjà les charges. image : la photo de l'annonce, réduite
  estimations: { nom: texte(120, 1), date: date(1), type: parmi(Object.keys(Estimation.TYPES), 'appartement'), ville: texte(120), prix: nombre(0, G), loyer: nombre(0, 1e7), cc: oui, surface: nombre(0, 1e5), pieces: nombre(0, 200), etage: texte(20), dpe: v => v === undefined || v === '' ? undefined : parmi([...'ABCDEFG'])(v), etat: nombre(0, 10), notaire: nombre(0, G), travaux: nombre(0, G), meubles: nombre(0, G), copro: nombre(0, 1e7), reste: nombre(0, 1e7), taxe: nombre(0, 1e7), vides: nombre(0, 11), assurance: nombre(0, 1e7), entretien: nombre(0, 1e7), autres: nombre(0, 1e7), apport: nombre(0, G), taux: nombre(0, 30), plus: texte(300), note: texte(5000), description: texte(10000), page: texte(20000), lien: v => { if (v === undefined || v === '') return undefined; return Estimation.lien(v) || erreur('adresse de l’annonce incomprise'); }, image },
  rappels: { bien: texte(40, 1), bail: texte(80), date: date(1) }, // une échéance marquée « vue »
  vues: { estimation: texte(40, 1), nom: texte(200, 1), fichier: texte(400, 1), taille: nombre(0, G), date: date(1), photo: oui }, // les photos d'une annonce
  pieces: { projet: texte(40, 1), nom: texte(200, 1), fichier: texte(400, 1), taille: nombre(0, G), date: date(1), photo: oui },
  documents: { bien: texte(40, 1), nom: texte(200, 1), fichier: texte(400, 1), taille: nombre(0, G), date: date(1), photo: oui, frais: texte(40), empreinte: texte(16), lieu: texte(80), etat: texte(80), releve: texte(80), element: texte(80), papier: texte(80) }, // papier : range ce fichier dans un dossier ou avec un diagnostic. releve : photo d'un compteur ou des clés de cet état des lieux. element : ce qu'elle montre. empreinte : document fabriqué par Aurum. lieu : photo d'une pièce d'un état des lieux. etat : PDF de cet état des lieux
  acces: { nom: texte(40, 1), role: parmi(Object.keys(ROLES)), droits: v => { const r = {}; for (const [k, max] of [['tableau', 1], ['comptes', 2], ['projets', 2], ['immobilier', 2], ['ia', 1]]) r[k] = Number.isInteger(v?.[k]) && v[k] >= 0 && v[k] <= max ? v[k] : 0; return r; }, biens: liste(ident, 500) } /* biens : pour un accès « proprio », les seuls qu'il voit */,
  reglages: { valeur: v => ['string', 'number', 'boolean'].includes(typeof v) && String(v).length < 500 ? v : erreur('réglage invalide') } };
// Le loyer probable d'une estimation : la carte des loyers compte les charges du locataire, Aurum les enlève.
function loyerProbable(x, C) { const d = Estimation.defauts(x, C), copro = d.copro ?? 0, reste = x.reste ?? d.reste ?? 0; return Loyers.estimer(x, { meuble: C.meuble, charges: Math.max(0, copro - reste) / 12 }); }
const NOM = { banques: 'Banque', comptes: 'Compte', releves: 'Solde', mouvements: 'Opérations', classements: 'Catégorie', projets: 'Projet', depenses: 'Dépense', biens: 'Bien', frais: 'Frais', documents: 'Document', epargnes: 'Épargne', etapes: 'Étape', postes: 'Budget', taches: 'Tâche', textes: 'Texte', pieces: 'Fichier', recettes: 'Recette', baux: 'Bail', virements: 'Virement', relances: 'Relance', etats: 'État des lieux', lieux: 'Pièce', retenues: 'Retenue', contacts: 'Contact', dossiers: 'Dossier', papiers: 'Papier', rappels: 'Échéance', memos: 'Rappel', estimations: 'Estimation', vues: 'Photo', acces: 'Accès', reglages: 'Réglage' };
function valider(c, v) {
  const f = FORME[c]; if (!f) erreur('collection inconnue'); const r = {};
  for (const k of Object.keys(f)) { let x; try { x = f[k](v[k]); } catch (e) { throw new Error(`${NOM[c]}, ${k} : ${e.message}.`); } if (x !== undefined) r[k] = x; }
  return r;
}

// Chaque élément garde la date de sa dernière modification (m), et f donne celle des champs plus anciens. Deux versions se réunissent donc champ par champ.
const GROUPES = { comptes: [['type', 'devise'], ['investi', 'investiDevise']], acces: [['role', 'droits']], memos: [['date', 'fait', 'jour'], ['bien', 'projet']] }, REVIENNENT = ['banques', 'comptes', 'releves', 'mouvements', 'classements', 'projets', 'depenses', 'biens', 'frais', 'epargnes', 'etapes', 'postes', 'taches', 'textes', 'recettes', 'baux', 'virements', 'relances', 'etats', 'lieux', 'retenues', 'contacts', 'dossiers', 'papiers', 'rappels', 'memos', 'estimations'], js = v => JSON.stringify(v ?? null);
const quand = (x, k) => x.f?.[k] ?? (k in x.v ? x.m : 0);
const recent = (x, y) => !x ? y : !y ? x : x.m !== y.m ? (x.m > y.m ? x : y) : JSON.stringify(x) >= JSON.stringify(y) ? x : y;
function joindre(c, x, y) {
  if (!x?.v || !y?.v || JSON.stringify(x) === JSON.stringify(y)) return recent(x, y); const m = Math.max(x.m, y.m), sup = recent(x, y).sup; // un élément supprimé garde ses champs à jour, au cas où il revienne
  if (c === 'cours') { const n = recent(x, y); return { m, v: { ...(n === x ? y : x).v, ...n.v } }; } if (!FORME[c]) return recent(x, y);
  const v = {}, f = {}; for (const k of new Set([...Object.keys(FORME[c]), ...Object.keys(x.v), ...Object.keys(y.v)])) { /* les champs d'une version plus récente d'Aurum traversent aussi */ const q = c === 'releves' && (k === 'auto' || k === 'main') ? 'montant' : k /* « venu d'un relevé » suit toujours le montant, même quand le champ est absent */, a = quand(x, q), b = quand(y, q), t = Math.max(a, b), s = a !== b ? (a > b ? x : y) : js(x.v[k]) >= js(y.v[k]) ? x : y; if (!t) continue; if (k in s.v) { v[k] = s.v[k]; if (t !== m) f[k] = t; } else f[k] = t; }
  return { m, ...(sup ? { sup } : {}), v, ...(Object.keys(f).length ? { f } : {}) };
}
// Jusqu'à la 1.4.0, le loyer était noté sur le bien : il devient un bail. Chaque champ garde sa date d'origine et le bail le même identifiant partout :
// deux ordinateurs qui le font chacun de leur côté se réunissent donc comme n'importe quel changement, et le plus récent gagne. Renvoie les mois déjà réglés à un autre montant.
const REPRIS = ['loyer', 'loueDepuis', 'loueJusque', 'sansLoyer'], sansRepris = v => { const r = { ...v }; for (const k of REPRIS) delete r[k]; return r; }, bailRepris = id => id + '_bail';
function reprendreBaux(d) {
  const regles = {}; for (const [id, x] of Object.entries(d.biens || {})) {
    if (!x.v || !REPRIS.some(k => k in x.v)) continue; const { loyer, loueDepuis, loueJusque, sansLoyer } = x.v, i = bailRepris(id), a = d.baux[i], t = { debut: quand(x, 'loueDepuis'), depart: quand(x, 'loueJusque'), montants: Math.max(quand(x, 'loyer'), quand(x, 'sansLoyer')) }, m = x.sup ? x.m : Math.max(...Object.values(t));
    if ((loyer || loueDepuis) && (!a || (a.sup && a.m < m))) {
      const R = Object.entries(d.recettes || {}).filter(([, r]) => r.v?.bien === id && r.v.mois), recu = {}; for (const [, r] of R) if (!r.sup) recu[r.v.mois] = (recu[r.v.mois] || 0) + Math.round(r.v.montant * 100);
      /* un mois qui avait une recette était réglé : il le reste, même si le loyer a changé depuis */ const payes = Object.entries(recu).filter(([, v]) => loyer && v > 0 && v !== Math.round(loyer * 100)).map(([q, v]) => ({ mois: q, loyer: v / 100, seul: true })), vides = (loyer && sansLoyer || []).filter(q => !(recu[q] > 0)).map(q => ({ mois: q, loyer: 0, seul: true }));
      const v = valider('baux', { bien: id, debut: loueDepuis, depart: loueJusque, montants: loyer ? [{ loyer }, ...payes, ...vides] : undefined }), f = {}; for (const [k, q] of Object.entries(t)) if (q && (q !== m || !(k in v))) f[k] = q; d.baux[i] = { m, ...(x.sup ? { sup: 1 } : {}), v, ...(Object.keys(f).length ? { f } : {}) }; regles[i] = [...payes, ...vides];
      for (const [k, r] of R) if (!r.v.bail) d.recettes[k] = { ...r, v: { ...r.v, bail: i }, f: { ...r.f, bail: 1 } };
    }
    d.biens[id] = { ...x, v: sansRepris(x.v), f: { ...x.f, ...Object.fromEntries(REPRIS.map(k => [k, quand(x, k)]).filter(q => q[1])) } };
  } return regles;
}
function fusionner(a, z) { const r = vide(); for (const c of new Set([...COLLECTIONS, ...Object.keys(a), ...Object.keys(z)])) for (const id of new Set([...Object.keys(a[c] || {}), ...Object.keys(z[c] || {})])) (r[c] ||= {})[id] = joindre(c, a[c]?.[id], z[c]?.[id]); return r; }
const memes = (a, z, l = COLLECTIONS) => l.every(c => { const x = a[c] || {}, y = z[c] || {}, k = Object.keys(x); return k.length === Object.keys(y).length && k.every(i => y[i] && JSON.stringify(x[i]) === JSON.stringify(y[i])); });
const VRAIES = COLLECTIONS.filter(c => c !== 'cours' && c !== 'journal');

function remplacer(chemin, contenu) { // écrit à côté puis remplace d'un coup : une coupure ne laisse jamais un fichier à moitié écrit
  const tmp = path.join(path.dirname(chemin), `.~${path.basename(chemin)}.${process.pid}.tmp`), f = fs.openSync(tmp, 'w');
  try { fs.writeFileSync(f, contenu); fs.fsyncSync(f); } finally { fs.closeSync(f); }
  for (let i = 0; ; i++) { try { fs.renameSync(tmp, chemin); return; } catch (e) { if (i > 7 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) { fs.rmSync(tmp, { force: true }); throw e; } const fin = Date.now() + 40 * (i + 1); while (Date.now() < fin); } }
}

const deplace = (chemin, id) => { const dir = path.dirname(chemin), debut = `${path.basename(chemin, '.aurum')} (déplacé)`; try { return fs.readdirSync(dir).some(f => { if (!f.startsWith(debut) || !f.endsWith('.ancien')) return false; try { return coffre.entete(fs.readFileSync(path.join(dir, f), 'utf8')).id === id; } catch { return false; } }); } catch { return false; } };

class Donnees {
  constructor(chemin, x, cle, contenu, options = {}) { Object.assign(this, { chemin, id: x.id, rev: x.rev, serrures: x.serrures, secours: x.secours, cle, sauvegardes: options.sauvegardes, horloge: options.horloge || Date.now }); this.d = { ...vide(), ...contenu }; this.regles = reprendreBaux(this.d); this.miens = []; this.reunies = new Set(); this.avis = []; this.avisDe = {}; this.aRendre = false; this.dernierM = 0; this.horlogeCommune(); }
  horlogeCommune() { for (const l of [...Object.values(this.d), this.serrures, [this.secours]]) for (const e of Object.values(l)) if (e?.m > this.dernierM) this.dernierM = e.m; } // une correction faite après avoir lu une valeur est toujours plus récente qu'elle, même si les horloges ne sont pas d'accord
  lie(qui) { return `${this.id}:${qui}`; }

  static async creer(chemin, { nom, motdepasse, reglages = {} }, options) {
    if (fs.existsSync(chemin)) throw new Error('Il y a déjà un fichier Aurum à cet endroit.');
    const cle = coffre.nouvelleCle(), secours = coffre.cleSecours(), acces = nouvelId(), m = Date.now(), id = nouvelId();
    const D = new Donnees(chemin, { id, rev: '', serrures: { [acces]: await coffre.emballer(cle, motdepasse, m, `${id}:${acces}`) }, secours: await coffre.emballer(cle, secours, m, `${id}:secours`) }, cle, {}, options);
    D.d.acces[acces] = { m, v: valider('acces', { nom, role: 'admin', droits: ROLES.admin.droits }) }; D.noms();
    for (const [k, v] of Object.entries({ devise1: 'EUR', devise2: 'USD', ...reglages })) D.d.reglages[k] = { m, v: valider('reglages', { valeur: v }) };
    D.enregistrer(); return { D, acces, secours };
  }
  static entete(chemin) { return coffre.entete(fs.readFileSync(chemin, 'utf8')); }
  static async ouvrir(chemin, acces, motdepasse, options) { const x = Donnees.entete(chemin), s = x.serrures[acces]; const cle = s && !s.sup && await coffre.deballer(s, motdepasse, `${x.id}:${acces}`); return cle ? Donnees.avecCle(chemin, x, cle, options) : null; }
  static avecCle(chemin, x, cle, options) { const D = new Donnees(chemin, x, cle, coffre.lire(x, cle), options); D.nettoyer(new Set()); return D; } // un élément orphelin ne doit pas bloquer les enregistrements suivants
  static async secourir(chemin, secours, options) { const x = Donnees.entete(chemin), cle = await coffre.deballer(x.secours, coffre.lireSecours(secours), `${x.id}:secours`); return cle ? Donnees.avecCle(chemin, x, cle, options) : null; }

  maintenant() { return this.dernierM = Math.max(this.horloge(), this.dernierM + 1); }
  lire(c, id) { return this.d[c][id] && !this.d[c][id].sup ? this.d[c][id].v : undefined; }
  liste(c) { const r = {}; for (const [k, x] of Object.entries(this.d[c])) if (!x.sup) r[k] = x.v; return r; }
  reglage(k, defaut) { return this.lire('reglages', k)?.valeur ?? defaut; }
  noms() { for (const [k, s] of Object.entries(this.serrures)) { const a = this.lire('acces', k); if (a) s.nom = a.nom; else if (!s.sup) this.serrures[k] = { m: this.maintenant(), sup: 1 }; } } // le nom reste lisible sur l'écran d'ouverture

  absorber(x) { // réunit une autre version du même fichier ; renvoie vrai si elle nous a appris quelque chose
    if (x.id !== this.id) return false; const autre = { ...vide(), ...coffre.lire(x, this.cle) }, regles = [this.regles, reprendreBaux(autre)], f = fusionner(this.d, autre), appris = !memes(f, this.d), doutes = this.doutes(autre), J = this.d.journal, seules = new Set([...Object.keys(J).filter(k => !autre.journal[k]), ...Object.keys(autre.journal).filter(k => !J[k])]);
    const ici = this.d; this.d = f; for (const k of Object.keys(x.serrures)) this.serrures[k] = recent(this.serrures[k], x.serrures[k]); this.secours = recent(this.secours, x.secours);
    this.horlogeCommune(); this.nettoyer(seules);
    for (const r of regles) for (const [i, l] of Object.entries(r)) { const b = this.lire('baux', i), plus = b?.montants && l.filter(p => !b.montants.some(q => q.seul && q.mois === p.mois) && K.loyerDu(b, p.mois).loyer !== p.loyer); if (plus?.length) this.poser('baux', i, { ...b, montants: K.rangerMontants([...b.montants, ...plus]) }, this.maintenant()); } // un mois réglé dans une copie 1.4.0 le reste
    for (const [k, p] of Object.entries(this.liste('projets'))) { // une section libre ajoutée d'un côté reste visible, même si l'autre ordinateur a changé la liste après, ou supprimé le projet
      const L = [ici, autre], brut = L.map(d => d.projets[k]?.v?.sections), revenu = L.some(d => d.projets[k]?.sup), w = K.sectionsDe(p, Object.values(this.liste('depenses')).some(x => x.projet === k));
      const plus = new Set([0, 1].flatMap(n => !revenu && js(brut[n]) === js(p.sections) ? [] : (brut[n] || []).filter(s => s.startsWith('texte:') && !w.includes(s) && this.lire('textes', s.slice(6)) && (revenu || !L[1 - n].textes?.[s.slice(6)])))); if (plus.size) this.poser('projets', k, { ...p, sections: [...w, ...plus] }, this.maintenant()); }
    const ote = (i, n) => [ici, autre].some(d => Object.values(d.journal).some(({ v: j }) => j?.faits.some(f => { if (f.c !== 'baux' || f.id !== i) return false; const [p, q] = j.annule ? [f.b, f.a] : [f.a, f.b]; return p?.emetteurs?.includes(n) && !q?.emetteurs?.includes(n); })));
    for (const [i, b] of Object.entries(this.liste('baux'))) { const plus = [...new Set([ici, autre].flatMap(d => d.baux[i]?.v?.emetteurs || []))].filter(n => !b.emetteurs?.includes(n) && !ote(i, n)); if (plus.length) this.poser('baux', i, { ...b, emetteurs: [...(b.emetteurs || []), ...plus].slice(-20) }, this.maintenant()); } // un nom appris d'un côté sert des deux
    for (const z of doutes) { // les opérations d'un jour, changées des deux côtés : toutes gardées, donc rien à vérifier
      const [p, q] = [ici, autre].map(d => d.mouvements?.[z.x.id]); if (z.x.c !== 'mouvements' || !z.x.b || !z.y.b || !p || !q || p.sup || q.sup) { this.signaler(z); continue; }
      const n = recent(p, q), v = { ...n.v, lignes: Argent.unir(n.v.lignes, (n === p ? q : p).v.lignes) }; if (js(v) !== js(this.lire('mouvements', z.x.id))) this.poser('mouvements', z.x.id, v, this.maintenant()); }
    for (const [i, e] of Object.entries(this.liste('etats'))) if (e.fini) { // terminé d'un côté, encore rempli de l'autre : le contenu a pu bouger après la signature
      const L = [ici, autre], fige = L.filter(d => d.etats[i]?.v?.fini && !d.etats[i].sup), vif = c => Object.fromEntries(Object.entries(c).filter(([, y]) => !y.sup).map(([k, y]) => [k, y.v])), de = d => { const P = K.suiteLieux(vif(d.lieux), i), ids = new Set(P.map(([k]) => k)); return js([{ ...d.etats[i]?.v, fini: 0 }, P, Object.entries(vif(d.documents)).filter(([, y]) => ids.has(y.lieu) || y.releve === i).map(([k]) => k).sort()]); }; if (fige.length === 1 && de(fige[0]) !== de(this.d)) { const q = `L’état des lieux du ${K.dateLongue(e.date)} a été terminé sur un ordinateur, mais modifié sur un autre : relis-le avant de t’en servir.`, n = crypto.createHash('sha256').update(i + de(this.d)).digest('hex').slice(0, 16); this.avis.push(q); this.avisDe[q] = e.bien; this.d.journal[n] ||= { m: this.maintenant(), v: { date: new Date(this.horloge()).toISOString(), titre: `À vérifier, ${q[0].toLowerCase()}${q.slice(1, -1)}`, par: '', zone: 'immobilier', faits: [] } }; } }
    this.aRendre = !memes(this.d, autre, VRAIES) || Object.entries(this.serrures).some(([k, s]) => s.m !== x.serrures[k]?.m) || this.secours.m !== x.secours.m; return appris;
  }
  // Changements faits chacun de son côté sur le même champ : une seule valeur reste, on le dit. Une annulation compte comme un changement.
  doutes(autre) {
    const debut = J => { const l = Object.values(J); return l.length < 150 ? 0 : Math.min(...l.map(x => x.m)); };
    const bilan = (J, J2) => { // pour chaque élément touché ici et pas là-bas : valeur finale et champs changés
      const d = debut(J2), r = {}; for (const [k, x] of Object.entries(J).sort((p, q) => p[1].m - q[1].m)) {
        if (!x.v) continue; const o = J2[k]; if (x.v.annule ? o?.v?.annule : o) continue; if (!o && x.m < d) continue;
        for (const f of x.v.faits) { if (!FORME[f.c]) continue; /* collection d'une version future */ const [a, b] = x.v.annule ? [f.b, f.a] : [f.a, f.b], e = r[f.c + '/' + f.id] ||= { c: f.c, id: f.id, champs: new Set() }; e.b = b; e.j = k + (x.v.annule ? '-' : ''); if (!a !== !b) e.existence = true; for (const q of Object.keys(FORME[f.c])) if (js(a?.[q]) !== js(b?.[q])) e.champs.add(q); }
      } return r; };
    const A = bilan(this.d.journal, autre.journal), B = bilan(autre.journal, this.d.journal), r = [];
    for (const k of Object.keys(A)) { const x = A[k], y = B[k]; if (!y || js(x.b) === js(y.b)) continue; const champs = x.b && y.b ? Object.keys(FORME[x.c]).filter(q => !['sans', 'teinte', 'auto', 'main', 'importe', 'releve', 'sections', 'emetteurs', 'loyers', 'fige', 'c_propre'].includes(q) && x.champs.has(q) && y.champs.has(q) && js(x.b[q]) !== js(y.b[q])) : []; if (champs.length || !x.b || !y.b) r.push({ x, y, champs }); }
    return r;
  }
  signaler({ x, y, champs }) {
    const id = crypto.createHash('sha256').update([x.j, y.j].sort().join() + x.c + x.id).digest('hex').slice(0, 16); if (this.d.journal[id]) return;
    const v = this.lire(x.c, x.id), de = o => x.c === 'releves' || x.c === 'mouvements' ? this.lire('comptes', o?.compte)?.nom : o?.nom ?? o?.libelle ?? o?.locataire, nom = de(v || x.b || y.b) || NOM[x.c], o1 = v || x.b || y.b, dev = (o1?.compte ? this.lire('comptes', o1.compte) : o1?.projet ? this.lire('projets', o1.projet) : o1?.bien ? this.lire('biens', o1.bien) : o1)?.devise, court = (q, k) => { if (typeof q === 'number' && dev && ['montant', 'budget', 'prix', 'valeur', 'dette', 'vente', 'investi', 'depot', 'cout', 'loyer'].includes(k)) return K.format(q, dev); const s = String(q ?? 'vide').replace(/^(-?\d+)\.(\d+)$/, '$1,$2'); return s.length > 40 ? s.slice(0, 40) + '…' : s; };
    const detail = v && champs.length ? '. ' + champs.map(k => k === 'logo' ? 'logo' : k === 'montants' ? 'montant du loyer, à relire dans la fiche du bien' : ['elements', 'compteurs', 'cles', 'signatures'].includes(k) ? 'à relire dans l’état des lieux' : k === 'c_regles' ? 'règles du bail à imprimer, à relire dans sa page' : `${k === 'montant' && x.c === 'releves' ? 'solde' : k.startsWith('c_') ? Contrat.nomDe(k) : k} : gardé ${court(v[k], k)}, l’autre disait ${court([x.b[k], y.b[k]].find(q => js(q) !== js(v[k])), k)}`).join(' ; ') : v ? ' (changé d’un côté, supprimé de l’autre). Il a été gardé' : ' (changé d’un côté, supprimé de l’autre). Il a été supprimé';
    const titre = `À vérifier, « ${nom} » a changé sur deux ordinateurs${detail}`;
    this.d.journal[id] = { m: this.maintenant(), v: { date: new Date(this.horloge()).toISOString(), titre, par: '', zone: ZONE[x.c] || 'admin', faits: [] } }; this.avis.push(titre + '.');
  }
  nettoyer(seules) { // supprimé sur un ordinateur pendant qu'on y ajoutait quelque chose sur l'autre : on garde, rien ne doit disparaître sans qu'on l'ait voulu
    const J = () => Object.entries(this.liste('journal')).filter(([, j]) => !j.annule).sort((a, b) => this.d.journal[b[0]].m - this.d.journal[a[0]].m);
    const raviver = (c, id) => { // l'élément revient, avec ce que la suppression avait emporté
      const p = this.d[c][id]; if (p.sup) this.d[c][id] = { m: this.maintenant(), v: p.v, ...(p.f ? { f: p.f } : {}) }; const trouve = J().find(([, j]) => j.faits.some(f => f.c === c && f.id === id && !f.b)); if (!trouve) return; const [k, j] = trouve;
      for (const f of j.faits) if (!f.b && f.a && (LIENS.some(([fc, champ, vers]) => fc === f.c && vers === c && f.a[champ] === id) || (c === 'biens' && f.c === 'contacts' && f.a.bien === id)) && this.d[f.c][f.id]?.sup && !J().some(([l, y]) => l !== k && seules.has(l) && y.faits.some(q => q.c === f.c && q.id === f.id && !q.b))) { /* sauf ce que l'autre ordinateur avait lui aussi supprimé */ this.d[f.c][f.id].v ||= f.a; raviver(f.c, f.id); }
      if (c === 'biens' && this.d.baux[bailRepris(id)]?.sup && j.faits.some(f => f.c === c && f.id === id && f.a && REPRIS.some(q => q in f.a))) raviver('baux', bailRepris(id));
      if (c === 'biens') for (const f of j.faits) if (f.c === 'contacts' && f.a?.bien === id && this.lire('contacts', f.id) && !this.lire('contacts', f.id).bien) this.poser('contacts', f.id, rattache(this.lire('contacts', f.id), f.a), this.maintenant()); // ses contacts lui reviennent
      if (j.faits.every(f => js(this.lire(f.c, f.id)) !== js(f.b))) this.d.journal[k] = { m: this.maintenant(), v: { ...j, annule: true } };
    };
    for (const [k, j] of J()) if (seules.has(k)) for (const f of j.faits) if (!f.b && this.lire(f.c, f.id) && !this.lire('journal', k).annule) raviver(f.c, f.id); // modifié ailleurs après la suppression : il est revenu, son contenu aussi
    for (let n = 1; n;) { n = 0; for (const [c, k, vers, libre] of LIENS) for (const [id, x] of Object.entries(this.liste(c))) if (!(libre && !x[k]) && !this.lire(vers, x[k])) { n++; if (this.d[vers][x[k]]?.v) { raviver(vers, x[k]); this.avis.push(`« ${this.lire(vers, x[k]).nom || NOM[vers]} » avait été supprimé, mais quelque chose y a été ajouté sur un autre ordinateur : il est revenu.`); } else this.d[c][id] = { m: this.maintenant(), sup: 1 }; } }
    for (const [id, x] of Object.entries(this.liste('contacts'))) if (x.bien && !this.lire('biens', x.bien)) { const y = sansBien(x, this.d.biens[x.bien]?.v); if (y.par && !this.suitContact(y.par, x.bien)) delete y.par; this.poser('contacts', id, y, this.maintenant()); } // le bien a disparu ailleurs : le contact reste
  }
  relire() { // le fichier a-t-il changé sur le disque (autre ordinateur) ?
    let x; try { x = Donnees.entete(this.chemin); } catch (e) { if (e.code === 'ENOENT') { if (deplace(this.chemin, this.id)) throw Object.assign(new Error('Ton fichier a été déplacé depuis un autre ordinateur. Rien n’a été enregistré ici : choisis son nouvel emplacement.'), { deplace: true }); return false; } throw e; }
    if (x.rev === this.rev) return false; if (x.id !== this.id) throw new Error('Un autre fichier Aurum a pris la place du tien. Rien n’a été enregistré par-dessus.');
    const appris = this.absorber(x); this.rev = x.rev; return appris;
  }
  synchroniser() { const r = this.relire(); if (this.aRendre) this.enregistrer(); return r; } // si le disque a perdu quelque chose que l'on connaît, on le lui rend
  reunirCopies(motif) { // copies créées par Nextcloud quand deux ordinateurs ont écrit en même temps
    const dir = path.dirname(this.chemin), base = path.basename(this.chemin, '.aurum'); let n = 0;
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.aurum') || f === path.basename(this.chemin) || !f.startsWith(base) || !motif.test(f)) continue;
      const p = path.join(dir, f); try { const x = Donnees.entete(p); if (x.id !== this.id) continue; if (this.reunies.has(x.rev)) { fs.rmSync(p); continue; } this.absorber(x); this.enregistrer(); this.reunies.add(x.rev); n++; if (this.sauvegardes) { fs.mkdirSync(this.sauvegardes, { recursive: true }); fs.copyFileSync(p, path.join(this.sauvegardes, `copie-${Date.now()}.aurum`)); } fs.rmSync(p); } catch { /* illisible : on la laisse en place */ }
    }
    return n;
  }
  enregistrer() {
    this.relire();
    const j = Object.entries(this.d.journal).sort((a, z) => z[1].m - a[1].m); for (const [k] of j.slice(150)) delete this.d.journal[k];
    this.noms(); const rev = nouvelId(), t = coffre.ecrire({ id: this.id, rev, serrures: this.serrures, secours: this.secours }, this.cle, this.d);
    remplacer(this.chemin, t); this.rev = rev; this.regles = {}; this.aRendre = false; this.ecritures = (this.ecritures || 0) + 1; this.sauver(t);
  }
  sauver(t) { // une copie par jour, trente jours, sur cet ordinateur
    if (!this.sauvegardes) return;
    try { fs.mkdirSync(this.sauvegardes, { recursive: true }); fs.writeFileSync(path.join(this.sauvegardes, `aurum-${K.jourLocal()}.aurum`), t); const l = fs.readdirSync(this.sauvegardes).filter(f => path.join(this.sauvegardes, f) !== this.chemin).filter(f => /^aurum-\d{4}-\d\d-\d\d\.aurum$/.test(f)).sort(); for (const f of l.slice(0, -30)) fs.rmSync(path.join(this.sauvegardes, f)); } catch { /* la sauvegarde ne doit jamais bloquer l'enregistrement */ }
  }

  essayer(f) { // tout passe, ou rien n'a bougé, ni en mémoire ni sur le disque
    const avant = { d: structuredClone(this.d), serrures: structuredClone(this.serrures), secours: this.secours, rev: this.rev, aRendre: this.aRendre };
    try { const r = f(); this.enregistrer(); return r; } catch (e) { Object.assign(this, avant); throw e; }
  }
  poser(c, id, v, m) {
    const x = this.d[c][id]; if (v === null) { this.d[c][id] = { m, sup: 1, ...(REVIENNENT.includes(c) && x?.v ? { v: x.v, f: Object.fromEntries(Object.keys(FORME[c]).map(k => [k, quand(x, k)]).filter(q => q[1])) } : {}) }; return; }
    const f = {}; if (x && !x.sup) { const change = k => js(x.v[k]) !== js(v[k]); for (const k of Object.keys(FORME[c])) { const t = (GROUPES[c]?.find(g => g.includes(k)) || [k]).some(change) ? m : quand(x, k); if (t && (t !== m || !(k in v))) f[k] = t; } } else if (x?.v) for (const k of Object.keys(FORME[c])) if (!(k in v) && quand(x, k)) f[k] = quand(x, k); /* il revient : ce qui avait été enlevé avant le reste */
    this.d[c][id] = { m, v, ...(Object.keys(f).length ? { f } : {}) };
  }
  // changements : [{ c, id, v }] ; v = null supprime. serrures : mots de passe à poser en même temps. annule : changement du journal que l'on défait.
  ecrire(changements, titre, par, { serrures = {}, annule } = {}) {
    changements = changements.filter(x => x.v !== null || !COLLECTIONS.includes(x.c) || this.lire(x.c, x.id)); if (!changements.length && !annule) return; const cle = nouvelId(); // supprimer deux fois ne compte qu'une fois
    this.essayer(() => {
      const m = this.maintenant(), faits = [];
      for (const { c, id, v } of changements) {
        if (!COLLECTIONS.includes(c) || c === 'journal' || c === 'cours' || !/^[\w-]{1,80}$/.test(id)) erreur('Changement refusé.');
        const b = v === null ? null : valider(c, v), avant = this.lire(c, id); if (b && avant && FORME[c]) for (const k of Object.keys(avant)) if (!(k in FORME[c])) b[k] = avant[k]; if (LIBRES.includes(c) && b?.par && !this.suitContact(b.par, b.bien || avant?.bien)) delete b.par; faits.push({ c, id, a: this.lire(c, id) ?? null, b }); this.poser(c, id, b, m);
      }
      reprendreBaux(this.d); Object.assign(this.serrures, serrures); this.controler(changements);
      if (titre) this.d.journal[cle] = { m, v: { date: new Date(this.horloge()).toISOString(), titre: String(titre).slice(0, 200), par: par || '', faits: faits.every(f => FICHIERS[f.c] && f.a && f.b) ? faits : faits.filter(f => f.c !== 'acces' && !FICHIERS[f.c]) } }; /* le nom d'un document corrigé s'annule ; un document ajouté ou jeté, non */
      if (annule) this.d.journal[annule] = { m: this.maintenant(), v: { ...this.lire('journal', annule), annule: true } };
    });
    if (titre) this.miens.push(cle);
  }
  controler(changements) { // les liens entre éléments doivent tous exister, et il reste toujours un administrateur
    for (const [c, k, vers, libre] of [...LIENS, ['contacts', 'bien', 'biens', 1]]) for (const x of Object.values(this.liste(c))) if (!(libre && !x[k]) && !this.lire(vers, x[k])) erreur(`${NOM[c]} sans ${NOM[vers].toLowerCase()}.`);
    if (changements.some(x => x.c === 'acces') && !Object.values(this.liste('acces')).some(a => a.role === 'admin')) erreur('Il faut garder au moins un administrateur.');
    const vus = new Set(changements.map(x => x.c === 'comptes' ? x.id : x.c === 'releves' ? x.v?.compte : null));
    for (const id of vus) { const c = id && this.lire('comptes', id); if (c?.ferme && Object.values(this.liste('releves')).some(r => r.compte === id && r.date > c.ferme)) erreur(`${c.nom} est fermé depuis le ${K.dateLongue(c.ferme)} : rouvre-le, ou choisis une autre date.`); }
  }
  suitContact(acces, bien) { return !bien || !!this.droits(acces)?.biens?.includes(bien); } // qui a créé un contact le garde, sauf s'il est passé par un bien qui n'est pas le sien
  annuler(id, peut) {
    const j = this.lire('journal', id); if (!j || j.annule) erreur('Ce changement ne peut plus être annulé.');
    if (!j.faits.length) erreur('Ce changement ne s’annule pas.'); if (peut) peut(j.faits.map(f => ({ c: f.c, id: f.id, v: f.a })));
    for (const f of j.faits) if (!f.a && f.b) for (const [c, lien] of Object.entries(FICHIERS)) if (lien + 's' === f.c && Object.values(this.liste(c)).some(x => x[lien] === f.id)) throw Object.assign(new Error(`« ${f.b.nom} » contient des photos ou des documents : supprime-le depuis sa fiche.`), { passer: true });
    for (const f of j.faits) if (!f.a && f.b && ['etats', 'lieux'].includes(f.c) && Object.values(this.liste('documents')).some(x => x[f.c === 'lieux' ? 'lieu' : 'etat'] === f.id || (f.c === 'etats' && x.releve === f.id))) throw Object.assign(new Error(`${f.c === 'lieux' ? `« ${f.b.nom} »` : 'Cet état des lieux'} contient des photos ou un document : supprime-le depuis sa page.`), { passer: true });
    for (const f of j.faits) if (!f.a && f.b && ['dossiers', 'papiers'].includes(f.c) && Object.values(this.liste('documents')).some(x => x.papier && (x.papier === f.id || this.lire('papiers', x.papier)?.dossier === f.id))) throw Object.assign(new Error('Ce dossier contient des fichiers : supprime-les depuis sa page.'), { passer: true });
    const net = (c, v) => c === 'biens' && v ? { ...sansRepris(v), par: undefined } : c === 'recettes' && v?.bail && v.bail === bailRepris(v.bien) ? { ...v, bail: undefined } : v, repris = f => f.c === 'biens' && this.lire('baux', bailRepris(f.id));
    const detache = f => f.c === 'contacts' && f.a?.bien && f.b && !f.b.bien && j.faits.some(g => g.c === 'biens' && g.id === f.a.bien && !g.b); // parti avec son bien : ce qui a été corrigé depuis est gardé
    for (const f of j.faits) if (!detache(f) && js(net(f.c, this.lire(f.c, f.id))) !== js(net(f.c, f.b))) erreur('Cet élément a été modifié depuis : annule d’abord le changement le plus récent.');
    if (j.faits.some(f => repris(f) && f.a && f.b && REPRIS.some(k => js(f.a[k]) !== js(f.b[k])))) erreur('Ce loyer est maintenant dans le bail du locataire : corrige-le dans la fiche du bien.');
    const partis = new Set(j.faits.filter(f => f.c === 'dossiers' && !f.a).map(f => f.id)), restes = Object.entries(this.liste('papiers')).filter(([i, x]) => partis.has(x.dossier) && !j.faits.some(f => f.c === 'papiers' && f.id === i)).map(([i]) => ({ c: 'papiers', id: i, v: null }));
    this.ecrire([...restes, ...j.faits.flatMap(f => { if (detache(f)) { const x = this.lire('contacts', f.id); return !x || x.bien ? [] : [{ c: 'contacts', id: f.id, v: rattache(x, f.a) }]; } const v = f.c === 'biens' && f.a ? { ...f.a, par: this.d.biens[f.id]?.v?.par } /* qui le voit ne s'annule pas ici */ : f.a, i = f.c === 'recettes' && v?.mois && !v.bail && bailRepris(v.bien); return [{ c: f.c, id: f.id, v: v && repris(f) ? sansRepris(v) : i && this.lire('baux', i) ? { ...v, bail: i } : v }, ...(!v && repris(f) ? [{ c: 'baux', id: bailRepris(f.id), v: null }] : [])]; })], null, null, { annule: id });
  }
  // Supprimer un élément supprime aussi ce qui en dépend.
  dependants(c, id, acces) { // un contact ne part pas avec son bien : il en est seulement détaché
    const r = [{ c, id, v: null }], enfants = LIENS.filter(l => l[2] === c);
    for (const [ec, k] of enfants) for (const [eid, x] of Object.entries(this.liste(ec))) if (x[k] === id) r.push(...this.dependants(ec, eid)); if (c === 'biens') for (const [i, x] of Object.entries(this.liste('contacts'))) if (x.bien === id) r.push({ c: 'contacts', id: i, v: { ...sansBien(x, this.lire('biens', id)), ...(this.droits(acces)?.biens ? { par: acces } : {}) } }); const champ = { lieux: 'lieu', etats: 'etat', papiers: 'papier', dossiers: 'papier' }[c]; if (champ) for (const [i, d] of Object.entries(this.liste('documents'))) if (d[champ] === id || (c === 'dossiers' && d.papier?.startsWith(id + '_')) || (c === 'etats' && d.releve === id)) r.push({ c: 'documents', id: i, v: null }); /* ses photos et son PDF */ return r.filter((x, n) => r.findIndex(y => y.c === x.c && y.id === x.id) === n);
  }
  noterCours(date, valeurs, garder) { // garder : écrire sur le disque ; sinon seulement en mémoire (prix en direct)
    const v = { ...(this.lire('cours', date) || {}), ...valeurs }; this.d.cours[date] = { m: this.maintenant(), v }; if (garder) this.enregistrer();
  }
  async serrure(acces, mdp) { return coffre.emballer(this.cle, mdp, this.maintenant(), this.lie(acces)); }
  async motDePasse(acces, mdp) { const s = await this.serrure(acces, mdp); this.essayer(() => { this.serrures[acces] = s; }); }
  async nouveauSecours() { const s = coffre.cleSecours(), x = await this.serrure('secours', s); this.essayer(() => { this.secours = x; }); return s; }
  async reprendreAcces(voulu, mdp) { // après la clé de secours : l'administrateur choisi, sinon le premier, sinon on en recrée un
    const L = this.liste('acces'), a = L[voulu]?.role === 'admin' ? voulu : Object.keys(L).find(k => L[k].role === 'admin') || (L[voulu] ? voulu : Object.keys(L)[0]) || nouvelId(), s = await this.serrure(a, mdp);
    this.ecrire([{ c: 'acces', id: a, v: { nom: 'Administrateur', ...this.lire('acces', a), role: 'admin', droits: ROLES.admin.droits } }], null, null, { serrures: { [a]: s } }); return a;
  }

  droits(acces) { const a = this.lire('acces', acces); if (!a) return null; const admin = a.role === 'admin'; const seuls = a.role === 'proprio'; return { id: acces, nom: a.nom, role: a.role, admin, droits: admin ? ROLES.admin.droits : seuls ? { ...ROLES.proprio.droits, immobilier: a.droits.immobilier === 2 ? 2 : 1 } : a.droits, ...(seuls ? { biens: [...new Set([...(a.biens || []), ...Object.entries(this.d.biens).filter(([, x]) => x.v?.par === acces).map(([i]) => i)])] } : {}) }; } // biens : limité à ceux que l'administrateur a cochés, et à ceux qu'il a créés
  exiger(acces, c) { const a = this.droits(acces), z = ZONE[c]; if (!a || !(a.admin || (z && a.droits[z] === 2))) erreur('Ton accès ne permet pas cette modification.'); }
  bienDe(c, id, v, l = []) { return c === 'biens' ? id : ['lieux', 'retenues'].includes(c) ? (l.find(x => x.c === 'etats' && x.id === v.etat && x.v)?.v || this.d.etats[v.etat]?.v)?.bien : v.bien; }
  // Un accès limité à certains biens ne lit et n'écrit que chez lui. Un bien qu'il crée porte sa marque : la liste cochée par l'administrateur, elle, n'est jamais réécrite d'ici.
  voit(acces, c, id) { const a = this.droits(acces), v = this.lire(c, id); return !!a && !!v && (!a.biens || (ZONE[c] === 'immobilier' && (a.biens.includes(this.bienDe(c, id, v)) || seul(c, v, acces)))); }
  permettre(acces, l) {
    for (const x of l) { if (x.c !== 'memos') { this.exiger(acces, x.c); continue; } for (const y of [x.v, this.lire('memos', x.id)]) if (y) { if (y.projet) this.exiger(acces, 'projets'); if (y.bien || !y.projet) this.exiger(acces, 'memos'); } if (!x.v && !this.lire('memos', x.id)) this.exiger(acces, 'memos'); /* le rappel d'un projet suit les droits du projet */ } const { biens } = this.droits(acces); if (!biens) return l; const neufs = l.filter(x => x.c === 'biens' && x.v && !this.d.biens[x.id]).map(x => x.id), permis = new Set([...biens, ...neufs]), non = () => erreur('Ce bien ne fait pas partie de ton accès.');
    for (const { c, id, v } of l) for (const y of [this.d[c][id]?.v, v]) { if (!y) continue; const libre = LIBRES.includes(c) && !y.bien; if (libre ? this.d[c][id]?.v === y && y.par !== acces : !permis.has(this.bienDe(c, id, y, l))) non(); const q = y.dossier && (l.find(x => x.c === 'dossiers' && x.id === y.dossier && x.v)?.v || this.d.dossiers[y.dossier]?.v); if (q && !permis.has(q.bien)) non(); const b = y.bail && (l.find(x => x.c === 'baux' && x.id === y.bail && x.v)?.v || this.d.baux[y.bail]?.v); if (b && !permis.has(b.bien)) non(); }
    return l.map(x => LIBRES.includes(x.c) && x.v ? { ...x, v: { ...x.v, par: x.v.bien && this.lire(x.c, x.id) ? this.lire(x.c, x.id).par : acces } } : x.c === 'biens' && x.v ? { ...x, v: { ...x.v, par: this.d.biens[x.id] ? this.d.biens[x.id].v?.par : acces } } : x);
  }
  // Ce que l'écran reçoit : uniquement ce que cet accès a le droit de voir.
  vue(acces) {
    const a = this.droits(acces); if (!a) return null; const v = { acces: a, reglages: { devise1: this.reglage('devise1', 'EUR'), devise2: this.reglage('devise2', 'USD') } };
    for (const [c, z] of Object.entries(ZONE)) { v[c] = a.droits[z] ? this.liste(c) : {}; if (a.biens) for (const [id, x] of Object.entries(v[c])) if (!a.biens.includes(this.bienDe(c, id, x)) && !seul(c, x, acces)) delete v[c][id]; }
    if (!a.droits.projets) for (const [id, x] of Object.entries(v.memos)) if (x.projet) delete v.memos[id];
    const cours = this.liste('cours'), ici = K.jourLocal(), demain = K.plus(ici, 1), auj = Object.values(this.liste('releves')).some(r => r.date === demain) ? demain : ici, T = K.total(this.liste('comptes'), this.liste('releves'), cours, v.reglages.devise1, auj);
    if (a.droits.tableau && a.droits.immobilier) v.patrimoine = K.patrimoine(this.liste('biens'), cours, v.reglages.devise1, auj);
    if (a.droits.immobilier) { v.delais = Object.fromEntries(Object.entries(K.DELAIS).map(([k, n]) => [k, this.reglage('relance_' + k, n)])); v.enRetard = K.relances(Object.fromEntries(['biens', 'baux', 'recettes', 'virements', 'comptes', 'relances'].map(c => [c, a.biens && c !== 'comptes' ? v[c] : this.liste(c)])), ici, v.delais, !a.biens); } // un accès limité note ses loyers à la main : aucun relevé à attendre, sauf si ce bail est suivi par relevés
    if (a.droits.immobilier) v.criteres = Object.fromEntries(Object.entries(Estimation.DEPART).map(([k, n]) => { const x = this.reglage('estim_' + k, n); return [k, typeof x === 'number' && Number.isFinite(x) ? x : n]; }));
    if (a.droits.immobilier) v.loyers = Object.fromEntries(Object.entries(v.estimations).map(([k, x]) => [k, loyerProbable(x, v.criteres)]).filter(([, x]) => x)); // jamais enregistré : recalculé à chaque fois
    v.jour = auj; // un solde noté dans un autre fuseau horaire peut être daté de demain vu de France
    if (a.droits.tableau) v.tableau = { serie: T.serie, incomplet: T.manque.length, partiel: T.partiel, tendance: K.tendance(T.serie, Object.values(this.liste('releves')).map(r => r.date), auj) };
    v.cours = a.droits.comptes || a.droits.projets || a.droits.immobilier || a.droits.tableau ? cours : {}; v.valeurs = a.droits.comptes ? T.parCompte : {};
    if (a.admin) v.tousAcces = this.liste('acces'); if (a.admin || a.droits.ia) v.journal = Object.entries(this.liste('journal')).map(([id, j]) => ({ id, m: this.d.journal[id].m, date: j.date, titre: j.titre, par: j.par, annule: !!j.annule, fixe: !j.faits.length, zones: j.zone ? [j.zone] : [...new Set(j.faits.map(f => f.c === 'memos' && (f.b || f.a)?.projet ? 'projets' : ZONE[f.c] || 'admin'))] })).filter(j => a.admin || (j.zones.length && j.zones.every(z => a.droits[z]))).sort((x, y) => y.m - x.m).slice(0, 40);
    return v;
  }
}
module.exports = { loyerProbable, Donnees, deplace, ROLES, ZONE, FICHIERS, LIENS, REVIENNENT, nouvelId, sansBien, remplacer, valider };
