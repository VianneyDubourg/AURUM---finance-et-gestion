// Le programme côté téléphone : les mêmes demandes que src/principal/main.js, pour toutes les pages sauf Accès IA.
const fs = require('node:fs'), path = require('node:path');
const { Donnees, ROLES, FICHIERS, REVIENNENT, nouvelId, remplacer, loyerProbable } = require('../../src/principal/donnees'), Coffre = require('../../src/principal/coffre'), { Cours } = require('../../src/principal/cours'), Rel = require('../../src/principal/releves'), { papiers, lien, IMAGES, OUVRABLES } = require('../../src/principal/papiers'), Logo = require('../../src/principal/logosite'), Estimation = require('../../src/commun/estimation'), { importer } = require('../../src/principal/import'), K = require('../../src/commun/calcul');
require('../../src/commun/loyers').source(() => self.LOYERS || '');
const { Nextcloud, Synchro } = require('./nextcloud'), { Documents, DOCS } = require('./documents'), Alertes = require('./alertes'), AIDE = require('./aide.json'), LOGOS = require('./logos.json'), NOUVEAUTES = require('../nouveautes.json');
const FICHIER = '/fichiers/Aurum.aurum', CONF = '/reglages.json', SAUVEGARDES = '/sauvegardes', IMPORT = '/import', VIGNETTES = '/vignettes', DEPOT = 'VianneyDubourg/AURUM---finance-et-gestion', VEILLE = 5 * 6e4;
const natif = globalThis.natif; if (fs.fournis) fs.fournis['/ecran/police/hanken-grotesk-latin-wght-normal.woff2'] = require('../../src/ecran/police/hanken-grotesk-latin-wght-normal.woff2');

// --- Le pont avec Android ---
const attendus = new Map(); let numero = 0;
globalThis.natifFini = n => { const f = attendus.get(n), r = JSON.parse(natif.prendre(n)); attendus.delete(n); f?.(r); };
const demander = (action, x = {}) => new Promise(ok => { const n = String(++numero); attendus.set(n, ok); natif.demander(n, action, JSON.stringify(x)); });
async function aller(url, { methode = 'GET', entetes = {}, corps, delai = 30 } = {}) { const r = await demander('http', { url, methode, entetes, corps, delai }); if (r.erreur) throw Object.assign(new Error('Pas de connexion à Internet.'), { reseau: true }); return r; }
async function parFichier(action, x) { const r = await demander(action, x); if (r.erreur) throw Object.assign(new Error(r.erreur === 'place' ? 'Il n’y a plus de place sur ce téléphone.' : 'Pas de connexion à Internet.'), { reseau: r.erreur !== 'place' }); return r; }
const commeFetch = async (url, o) => { const r = await aller(url, { delai: 12, entetes: o?.cache === 'no-store' ? { 'Cache-Control': 'no-cache' } : {} }); return { ok: r.statut >= 200 && r.statut < 300, status: r.statut, json: async () => JSON.parse(r.corps) }; };

// --- L'état du programme ---
let D = null, acces = null, conf = {}, essais = 0, attente = 0, lus = null, nuage = null, connexion = 0, trouves = null, maj = { etat: 'inconnu', auto: false }; const ecouteurs = [];
const cloner = x => x === undefined ? undefined : structuredClone(x), dire = (nom, x) => { for (const f of ecouteurs) f(nom, cloner(x)); };
const garder = x => { Object.assign(conf, x); remplacer(CONF, JSON.stringify(conf)); };
try { conf = JSON.parse(fs.readFileSync(CONF, 'utf8')); } catch { conf = {}; }
function brancher() { const c = conf.compte, m = c && natif.secretLire('nextcloud'); nuage = c && m ? new Nextcloud(aller, { ...c, motdepasse: m }) : null; } brancher();
const moi = () => { const a = D && D.droits(acces); if (!a) throw new Error('Aurum est verrouillé.'); return a; }, admin = () => { if (!moi().admin) throw new Error('Réservé à l’administrateur.'); };
const cours = new Cours({ aller: commeFetch, donnees: () => D, change: () => { pousser(true); synchro.lancer(); } });
const infos = () => ({ version: natif.version(), chemin: conf.compte && conf.memoire ? decodeURIComponent(conf.memoire.nom || '') : '', serveur: conf.compte?.serveur, nuage: synchro.etat, detail: synchro.detail, quand: synchro.quand, maj, alertes: { ...choixAlertes(), permis: natif.alertesPermises(), sortes: Alertes.SORTES }, cours: cours.info, roles: ROLES, logos: LOGOS, masquer: conf.masquer ?? true });
const etat = () => ({ ...D.vue(acces), infos: infos() });
const pousser = cours => { if (!cours) alerterBientot(); if (D) { if (!D.droits(acces)) return verrouiller(); dire('etat', etat()); } };
const fait = () => { alerterBientot(); setTimeout(avertir, 50); synchro.lancer(); return etat(); };
// Les notifications : Aurum fermé ne peut pas lire le fichier, donc tout est prévu maintenant et confié à Android.
const choixAlertes = () => ({ actif: false, heure: '09:00', sans: {}, discret: false, ...conf.alertes }); let essaiA = 0, minuterie = null, calcul = null; // calcul : un plan est en train de se faire
function alerter(vite) {
  clearTimeout(minuterie); minuterie = null; const c = choixAlertes(); if (!c.actif || !D) { calcul = null; return; } const V = D.vue(acces); if (!V) { calcul = null; return natif.alertes('[]'); } // accès retiré
  const t = new Date(), g = calcul = Alertes.pas({ ...V, comptesLoyer: D.liste('comptes'), vus: Alertes.vus(V.comptes, V.releves) }, K.jourLocal(t), t.toTimeString().slice(0, 5), c);
  const suite = () => {
    if (calcul !== g) return; try { let r; const fin = Date.now() + 25; do r = g.next(); while (!r.done && (vite || Date.now() < fin)); if (!r.done) return void setTimeout(suite, 15); calcul = null;
      const envoi = enAttente() && !c.sans.envoi && nuage ? [{ id: 'envoi', ms: Date.now() + 3 * 36e5, sorte: 'envoi', titre: c.discret ? 'Aurum' : 'Des changements attendent', texte: c.discret ? 'Il y a quelque chose à voir.' : 'Ouvre Aurum avec Internet pour les envoyer à ton ordinateur.', ou: '' }] : []; const essai = essaiA > Date.now() ? [{ id: 'essai', ms: essaiA, sorte: 'rappels', titre: 'Aurum', texte: 'Les notifications marchent sur ce téléphone.', ou: '' }] : []; natif.alertes(JSON.stringify([...essai, ...envoi, ...r.value])); } catch { calcul = null; /* le plan d'avant reste */ }
  }; suite();
}
const alerterBientot = () => { if (choixAlertes().actif && D && !minuterie) minuterie = setTimeout(alerter, 1500); };
const avertir = () => { if (D && D.droits(acces)?.biens) D.avis = []; while (D?.avis.length) dire('message', D.avis.shift()); };
const toucher = (c, id) => D.permettre(acces, [{ c, id, v: null }]);
const datesSauvegardes = id => { try { return fs.readdirSync(path.join(SAUVEGARDES, id)).filter(f => /^aurum-\d{4}-\d\d-\d\d\.aurum$/.test(f)).sort().reverse().map(f => f.slice(6, 16)); } catch { return []; } };

const sien = x => { if (x.id !== conf.idFichier) throw new Error('Le fichier de ce téléphone n’est pas celui qui est choisi.'); return x; }, local = () => sien(Donnees.entete(FICHIER)); // l'appli a pu être coupée pendant un changement de fichier
// Le fichier du téléphone ne se lit plus : la dernière sauvegarde, si elle contient des changements jamais envoyés.
const oubliee = () => { if (!conf.idFichier || conf.memoire?.recu) return null; for (const j of datesSauvegardes(conf.idFichier)) try { const t = fs.readFileSync(path.join(SAUVEGARDES, conf.idFichier, `aurum-${j}.aurum`), 'utf8'); return sien(Coffre.entete(t)).rev === conf.memoire?.rev ? null : t; } catch { /* abîmée aussi : la précédente */ } return null; };
const ici = {
  rev: () => D ? D.rev : local().rev,
  lire: () => { const texte = fs.readFileSync(FICHIER, 'utf8'); return { texte, rev: sien(Coffre.entete(texte)).rev }; },
  revDe: t => Coffre.entete(t).rev,
  recevoir(texte) { // rend faux si l'on ne peut pas réunir maintenant : des changements d'ici attendent, et le mot de passe n'a pas été tapé
    const x = Coffre.entete(texte); if (x.id !== conf.idFichier) throw new Error('Un autre fichier Aurum a pris la place du tien sur Nextcloud. Rien n’a été changé.');
    if (D) { if (x.rev === D.rev) return true; const appris = D.absorber(x); if (D.aRendre) D.enregistrer(); else { remplacer(FICHIER, texte); D.rev = x.rev; D.sauver(texte); } if (appris) cours.actualiser(D); pousser(); setTimeout(avertir, 50); return true; }
    let y = null; try { y = local(); } catch (e) { if (e.recent) throw e; const t = oubliee(); if (t) { remplacer(FICHIER, t); y = local(); } } // absent ou abîmé sur le téléphone : la sauvegarde s'il manque des changements sur Nextcloud, sinon le fichier de Nextcloud
    const s = conf.dernier && x.serrures[conf.dernier]; if (conf.dernier && (!s || s.sup)) natif.alertes('[]'); // cet accès n'existe plus : plus rien ne doit s'afficher ici
    if (y && y.rev === x.rev) return true; if (y && y.rev !== conf.memoire.rev) return false; conf.memoire.recu = true; remplacer(FICHIER, texte); return true;
  }
};
const docs = new Documents({
  nuage: () => nuage, adresse: () => conf.memoire?.url, file: () => conf.file || [], garder: file => garder({ file }), fiches: f => D ? Object.keys(FICHIERS).flatMap(c => Object.values(D.liste(c)).filter(d => d.fichier === f)) : null,
  envoyer: async (N, url, de) => parFichier('envoyer', { url: N.permis(url), entetes: { Authorization: N.cle }, de }), prendre: async (N, url, vers, etag) => parFichier('prendre', { url: N.permis(url), entetes: { Authorization: N.cle, 'Accept-Encoding': 'identity', ...(etag ? { 'If-None-Match': etag } : {}) }, vers })
});
const synchro = new Synchro({ docs, nuage: () => nuage, memoire: () => conf.memoire, garder: () => garder({}), ici, change: () => { if (synchro.etat === 'ajour') natif.alerteOter('envoi'); dire('nuage', synchro.etat); } });

function entrer(E, a) { E.sauvegardes = path.join(SAUVEGARDES, E.id); D = E; acces = a; essais = 0; garder({ dernier: a, idFichier: E.id }); D.sauver(fs.readFileSync(FICHIER, 'utf8')); if (conf.memoire?.recu) { conf.memoire.recu = false; garder({}); } cours.actualiser(D); setTimeout(() => synchro.lancer(), 0); setTimeout(avertir, 300); alerterBientot(); return etat(); }
function verrouiller() { if (minuterie || calcul) alerter(true); clearTimeout(apres); apres = null; fs.rmSync(IMPORT); lus = null; prises = null; D = null; acces = null; dire('verrou', debut()); }
function debut() {
  const base = { infos: infos(), connecte: !!nuage, chemin: infos().chemin }; if (!conf.idFichier) return { ecran: 'premier', ...base };
  try { const x = local(); return { ecran: 'verrou', dernier: conf.dernier, hello: natif.empreinteDispo() ? Object.keys(conf.hello?.[x.id] || {}) : [], acces: Object.entries(x.serrures).filter(([, s]) => !s.sup).map(([id, s]) => ({ id, nom: s.nom })), ...base }; }
  catch (e) { return { ecran: 'introuvable', sauvegardes: e.recent ? [] : datesSauvegardes(conf.idFichier), raison: e.code ? 'Le fichier n’est plus sur ce téléphone.' : e.message, recent: !!e.recent, ...base }; }
}
const refuser = () => { if (++essais >= 5) attente = Date.now() + 1e4; return { refuse: true }; }, patienter = () => { if (Date.now() < attente) throw new Error('Trop d’essais. Attends quelques secondes.'); };
const quatre = m => { if (typeof m !== 'string' || m.length < 4) throw new Error('Le mot de passe doit avoir au moins 4 caractères.'); };
const enAttente = () => { if (docs.attend) return true; try { return !!conf.idFichier && ici.rev() !== conf.memoire?.rev; } catch { return !!oubliee(); } };
const releveOuvert = jeton => { moi(); D.exiger(acces, 'releves'); if (lus?.jeton !== jeton || lus.D !== D) throw new Error('Ouvre le relevé à nouveau.'); };

// --- Fichiers, PDF et mails, à la façon du téléphone ---
const nommer = t => { const d = fs.mkdtempSync(IMPORT + '/'); return path.join(d, t); };
async function enPdf(html, photos = {}) { // la page est imprimée par Android, sans script ni Internet ; photos : les seules images qu'elle peut lire
  const page = nommer('page.html'), vers = path.join(path.dirname(page), 'page.pdf'); fs.writeFileSync(page, html.replaceAll('aurum-pdf://photo/', 'https://aurum.local/photo/'));
  try { const r = await demander('pdf', { page, vers, photos }); if (!r.fait) throw new Error('Le PDF n’a pas pu être fabriqué. Réessaie.'); return fs.readFileSync(vers); } finally { fs.rmSync(path.dirname(page)); }
}
const encoreOuvert = (E, a, c, id) => { if (!D || D !== E || acces !== a) throw new Error('Aurum est verrouillé.'); fichierDoc(c, id); }; // un téléchargement a pu durer
async function mail({ a, sujet, corps, fichier, doc }) { const E = D, a0 = acces, joint = fichier ? { fichier: await docs.assurer(fichier) } : {}; if (fichier) { encoreOuvert(E, a0, ...doc); joint.nom = D.lire(...doc).nom; } const r = await demander('mail', { a, sujet, corps, ...joint }); if (!r.fait) throw new Error('Aucune appli de mail n’est installée. Utilise « Copier le texte ».'); }
const { P, fichierDoc } = papiers({ get D() { return D; }, get acces() { return acces; }, moi, admin, toucher, fait, etat, enPdf, mail, docs: () => DOCS, vignettes: () => VIGNETTES, temp: () => IMPORT, existe: p => docs.existe(p), jeter: async p => docs.jeter(p), cours: () => cours.actualiser(D), signaler: () => { fait(); pousser(); }, range: (...x) => docs.range(...x), deranger: l => docs.deranger(l) });
// Une photo prise après une longue absence ne doit pas disparaître avec le verrouillage : elle est d'abord rangée, puis Aurum se verrouille.
let enChoix = 0, choisis = false, apres = null; const verrouApres = n => { clearTimeout(apres); apres = setTimeout(() => { apres = null; if (D) verrouiller(); }, n); };
const choisir = async x => {
  let r = {}; enChoix++; try { r = await demander('choisir', { dossier: path.dirname(nommer('x')), ...x }); } finally { enChoix--; choisis = !!r.fichiers?.length && !visible(); if (apres) verrouApres(r.fichiers?.length ? 12e4 : 0); }
  if (r.erreur) throw new Error(r.erreur); return r.fichiers?.length ? r.fichiers : null;
};
// Une image réduite pour un logo, dessinée par la page.
const dessiner = async b => { try { return await createImageBitmap(new Blob([b])); } catch { const g = Logo.icoPng(b); try { return g && await createImageBitmap(new Blob([g])); } catch { return null; } } };
const petite = i => { const q = Math.min(1, 128 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * q)); c.height = Math.max(1, Math.round(i.height * q)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/png'); };
let prises = null; // les photos de l'annonce qu'on vient de lire
async function photoAnnonce(url) { let vers; try { vers = nommer('annonce'); const q = await parFichier('prendre', { url, entetes: {}, vers, suivre: true, delai: 10 }); return q.statut === 200 && fs.statSync(vers).size < 1.2e7 ? fs.readFileSync(vers) : null; } catch { return null; } finally { if (vers) fs.rmSync(path.dirname(vers)); } }
const partagee = n => { const r = JSON.parse(natif.partage() || '{}'); if (!r.fichiers || r.n !== n) throw new Error('Ce fichier n’est plus là. Partage-le à nouveau.'); return r.fichiers; };
const F = {
  ...P,
  debut: async () => { const d = debut(); if (d.ecran === 'introuvable' && nuage && !d.recent) { await synchro.lancer(); return debut(); } return d; },
  // Nextcloud
  connecter: async tape => { const n = ++connexion; const c = await Nextcloud.connecter(aller, tape, u => natif.ouvrir(u), () => new Promise(r => setTimeout(r, 2000)), () => n === connexion); if (!c) return null; const N = new Nextcloud(aller, c), qui = await N.moi(); natif.secretPoser('nextcloud', c.motdepasse); garder({ compte: { serveur: c.serveur, identifiant: c.identifiant, qui } }); brancher(); return F.fichiers(); },
  connexionAnnuler: () => { connexion++; },
  fichiers: async () => { if (!nuage) throw new Error('Connecte d’abord ton Nextcloud.'); trouves = await nuage.fichiers(); return trouves.map(x => x.chemin); },
  utiliser: async i => {
    const f = trouves?.[i]; if (!f || !nuage) throw new Error('Cherche ton fichier à nouveau.'); const { texte, etag } = await nuage.lire(f.url), x = Coffre.entete(texte), nom = encodeURIComponent(f.chemin);
    if (conf.idFichier === x.id) { garder({ memoire: { ...conf.memoire, url: f.url, nom, etag: null } }); await synchro.lancer(); return debut(); } // le même fichier, déplacé ou après une reconnexion : ce qui n'était pas envoyé est gardé
    if (enAttente()) throw new Error('Des changements faits ici ne sont pas encore sur Nextcloud. Reprends d’abord ton fichier habituel.');
    D = null; acces = null; natif.alertes('[]'); docs.oublier(); fs.rmSync(VIGNETTES); remplacer(FICHIER, texte); garder({ idFichier: x.id, dernier: null, memoire: { url: f.url, nom, etag, rev: x.rev, recu: true } }); synchro.quand = Date.now(); synchro.poser('ajour'); return debut();
  },
  synchroniser: async () => { await synchro.lancer(); return { etat: D ? etat() : null, nuage: synchro.etat, detail: synchro.detail }; },
  deconnecter: async force => {
    if (enAttente() && !force) return { attente: true }; connexion++; const N = nuage; nuage = null; try { await N?.oublier(); } catch { /* hors ligne : l'accès se retire aussi depuis Nextcloud */ }
    natif.alertes('[]'); natif.secretPoser('nextcloud', ''); natif.empreinteOublier(); for (const p of [FICHIER, SAUVEGARDES, IMPORT, VIGNETTES, '/partage']) fs.rmSync(p); docs.oublier(); conf = {}; garder({}); synchro.poser('local'); verrouiller(); return {};
  },
  // Ouvrir
  ouvrir: async (a, mdp) => { patienter(); const E = await Donnees.ouvrir(FICHIER, a, mdp, {}); return E ? entrer(E, a) : refuser(); },
  hello: async a => { const x = Donnees.entete(FICHIER), nom = `${x.id}:${a}`; if (!conf.hello?.[x.id]?.[a] || !x.serrures[a] || x.serrures[a].sup) return { refuse: true }; const r = await demander('empreinteRendre', { nom, titre: 'Ouvrir Aurum' }); if (r.perdue) { delete conf.hello[x.id][a]; garder({}); throw new Error('Tes empreintes ont changé sur ce téléphone. Tape ton mot de passe, puis réactive l’empreinte dans les réglages.'); } if (!r.valeur) return { refuse: true }; return entrer(Donnees.avecCle(FICHIER, Donnees.entete(FICHIER), Buffer.from(r.valeur, 'base64'), {}), a); },
  secours: async (cle, mdp, qui) => { patienter(); quatre(mdp); const E = await Donnees.secourir(FICHIER, cle, {}); if (!E) return refuser(); const a = await E.reprendreAcces(qui, mdp); return { ...entrer(E, a), repris: E.lire('acces', a).nom }; },
  verrouiller: () => { verrouiller(); },
  helloDispo: () => ({ dispo: natif.empreinteDispo(), actif: !!conf.hello?.[D?.id]?.[acces] }),
  helloActiver: async oui => { moi(); const h = structuredClone(conf.hello || {}), E = D, a = acces; h[E.id] ||= {}; if (oui) { const r = await demander('empreinteGarder', { nom: E.lie(a), valeur: E.cle.toString('base64'), titre: 'Activer l’empreinte pour Aurum' }); if (!r.fait) throw new Error('L’empreinte n’a pas été confirmée.'); h[E.id][a] = 1; } else delete h[E.id][a]; garder({ hello: h }); return !!oui; },
  reprendre: date => { if (D || !conf.idFichier || !K.estDate(date)) throw new Error('Ouvre ton fichier normalement.'); const t = fs.readFileSync(path.join(SAUVEGARDES, conf.idFichier, `aurum-${date}.aurum`), 'utf8'); if (Coffre.entete(t).id !== conf.idFichier) throw new Error('Cette sauvegarde vient d’un autre fichier.'); garder({ memoire: { ...conf.memoire, etag: null } }); /* Nextcloud sera relu et réuni avant tout envoi */ remplacer(FICHIER, t); return debut(); },
  motDePasse: async (ancien, neuf) => { moi(); quatre(neuf); if (!await Donnees.ouvrir(FICHIER, acces, ancien, {})) throw new Error('Le mot de passe actuel n’est pas le bon.'); moi(); await D.motDePasse(acces, neuf); return fait(); },
  nouveauSecours: async () => { admin(); const s = await D.nouveauSecours(); if (D) fait(); return s; },
  // Relevés
  releveChoisir: async compte => { moi(); D.exiger(acces, 'releves'); const l = await choisir({ max: 3e7 }); return l && F.releveOuvrir(l, compte); },
  releveOuvrir: (chemins, compte, garde) => {
    moi(); D.exiger(acces, 'releves'); const lots = [], refus = []; for (const c of chemins.slice(0, 40)) try { if (fs.statSync(c).size > 3e7) throw new Error('Ce fichier est trop gros.'); lots.push(...Rel.lire(fs.readFileSync(c), c)); } catch (e) { refus.push(`${path.basename(c)} : ${e.code ? 'ce fichier ne se laisse pas lire.' : e.message}`); } if (!garde) for (const c of chemins) fs.rmSync(path.dirname(c));
    lus = { D, jeton: nouvelId(), lots }; const comptes = Rel.destinations(D, lots, compte); lus.vus = importer(D, moi(), lots, comptes.map(k => ({ compte: k }))).apercus; return { jeton: lus.jeton, refus, comptes, apercus: lus.vus };
  },
  releveVoir: (jeton, choix) => { releveOuvert(jeton); return lus.vus = importer(D, moi(), lus.lots, choix).apercus; },
  releveImporter: (jeton, choix) => {
    const a = moi(); D.exiger(acces, 'comptes'); releveOuvert(jeton); const r = importer(D, a, lus.lots, choix), f = r.apercus.find((x, i) => choix[i]?.compte && (x.erreur || x.besoin || (x.confirmer && choix[i].confirme !== x.solde))); if (JSON.stringify(r.apercus) !== JSON.stringify(lus.vus)) { lus.vus = r.apercus; return { apercus: r.apercus }; } if (f) throw new Error(f.erreur || (f.besoin ? 'Il manque un solde.' : 'Confirme le solde.'));
    if (!r.changements.length) return { rien: true, etat: etat() }; D.ecrire(r.changements, r.titre, a.nom); lus = null; cours.actualiser(D); return { etat: fait() };
  },
  // Photos et documents
  fichiersChoisir: async photo => { moi(); return choisir({ photo: !!photo, camera: true, max: 2e8 }); },
  fichiersAjouter: (c, parent, chemins, quoi) => { const r = P.fichiersAjouter(c, parent, chemins, quoi); choisis = false; if (apres) verrouApres(1500); for (const x of chemins) if (x.startsWith(IMPORT + '/')) fs.rmSync(path.dirname(x)); return r; },
  fichierOuvrir: async (c, id) => { const x = fichierDoc(c, id); if (!OUVRABLES.test(x)) throw new Error('Ce type de fichier s’ouvre seulement sur ton ordinateur.'); const E = D, a = acces, p = await docs.assurer(x); encoreOuvert(E, a, c, id); const r = await demander('voir', { fichier: p, nom: D.lire(c, id).nom }); if (!r.fait) throw new Error('Aucune appli de ce téléphone ne peut ouvrir ce fichier.'); },
  // Une vignette : celle déjà faite ici, sinon celle de Nextcloud, sinon la photo entière, que la page réduit. Pour un PDF, toujours la vraie photo.
  photo: async (c, id, taille) => {
    const p = fichierDoc(c, id), v = path.join(VIGNETTES, `${id}${taille}.jpg`); if (!IMAGES.test(p)) throw new Error('Ce fichier n’est pas une photo.'); if (['v', 'b', 'p'].includes(taille) && fs.existsSync(v)) return { petite: fs.readFileSync(v) };
    if (['v', 'b'].includes(taille) && !fs.existsSync(p) && nuage && conf.memoire?.nom) { const E = D, u = `${decodeURIComponent(conf.memoire.nom).replace(/\.aurum$/i, '')} documents/${docs.de(p)}`; try { const r = await parFichier('prendre', { url: nuage.apercu(u, taille === 'v' ? 640 : 1800), entetes: { Authorization: nuage.cle }, vers: v + '.x', delai: 40 }); const b = r.statut === 200 && fs.readFileSync(v + '.x'); if (b && b[0] === 0xff && b[1] === 0xd8 && b.length < 4e6 && D === E) { fs.renameSync(v + '.x', v); return { petite: b }; } } catch { /* pas d'aperçu : la photo entière */ } finally { fs.rmSync(v + '.x'); } }
    return { photo: fs.readFileSync(await docs.assurer(p, true)) };
  },
  photoReduite: (c, id, taille, octets) => { fichierDoc(c, id); if (!['v', 'b', 'p'].includes(taille) || !(octets instanceof Uint8Array) || octets.length > 4e6 || octets[0] !== 0xff || octets[1] !== 0xd8) throw new Error('Image refusée.'); fs.writeFileSync(path.join(VIGNETTES, `${id}${taille}.jpg`), octets); },
  logoImage: async () => { D.exiger(acces, 'banques'); const l = await choisir({ photo: true, max: 3e7 }); if (!l) return null; const i = await dessiner(fs.readFileSync(l[0])); for (const x of l) fs.rmSync(path.dirname(x)); if (!i) throw new Error('Cette image ne se laisse pas lire.'); return petite(i); },
  // une annonce à estimer : sa page s'ouvre par-dessus Aurum le temps d'être lue
  annonceLire: async u => { D.exiger(acces, 'estimations'); u = Estimation.lien(u); if (!u) throw new Error('Ce lien n’est pas une adresse d’annonce.'); const r = await demander('annonce', { url: u, script: Estimation.PAGE }); if (r.erreur) throw new Error('Cette page ne répond pas. Vérifie ta connexion à Internet et le lien.'); if (!r.page) throw new Error('Lecture arrêtée.'); const x = JSON.parse(r.page), l = Estimation.photos(x), prise = l.map(() => null), o = { texte: x.texte, titre: x.titre, donnees: x.donnees, photo: null, n: l.length, jeton: nouvelId() }; if (l.length) prise[0] = o.photo = await photoAnnonce(l[0]); let n = 1; prises = { prise, jeton: o.jeton, fini: Promise.all([1, 2].map(async () => { while (n < l.length) { const i = n++; prise[i] = await photoAnnonce(l[i]); } })) }; return o; },
  annoncePhotos: async (k, jeton) => { const E = D, x = prises; D.exiger(acces, 'vues'); if (!x || x.jeton !== jeton) return { n: 0, etat: etat() }; await x.fini; if (prises === x) prises = null; if (D !== E) throw new Error('Aurum est verrouillé.'); return P.annonceRanger(k, x.prise.filter(Boolean)); },
  annonceArreter: () => demander('annonceArreter'), lettres: () => { moi(); return null; },
  loyerProbable: x => { D.exiger(acces, 'estimations'); return loyerProbable(x, D.vue(acces).criteres); },
  annonceVoir: k => { moi(); const u = D.voit(acces, 'estimations', k) && D.lire('estimations', k)?.lien; if (!u) throw new Error('Cette estimation n’a pas de lien.'); natif.ouvrir(u); },
  captures: async () => { D.exiger(acces, 'estimations'); const l = await choisir({ photo: true, camera: true, max: 5e7 }); if (!l) return null; try { return l.map(x => fs.readFileSync(x)); } finally { for (const x of l) fs.rmSync(path.dirname(x)); } },
  partageLire: n => { D.exiger(acces, 'estimations'); return partagee(n).filter(p => IMAGES.test(p)).map(p => fs.readFileSync(p)); },
  logoSite: async site => { D.exiger(acces, 'banques'); return Logo.chercher(site, { image: dessiner, petit: petite, large: i => i.width, lire: async url => { const vers = nommer('logo'); try { const r = await parFichier('prendre', { url, entetes: {}, vers, suivre: true, delai: 10 }); if (r.statut !== 200 || fs.statSync(vers).size > 5e6) throw new Error('Pas de réponse.'); return { b: fs.readFileSync(vers), url: r.url || url }; } finally { fs.rmSync(path.dirname(vers)); } } }); },
  aide: () => { moi(); return AIDE; }, aideLien: u => { moi(); natif.ouvrir(lien(u)); },
  // Notifications, réglées pour ce téléphone seulement
  masquer: v => { moi(); garder({ masquer: !!v }); return etat(); }, // l'œil, pour ce téléphone
  alertesRegler: async x => {
    moi(); const c = choixAlertes(), v = { actif: x.actif ?? c.actif, heure: /^([01]\d|2[0-3]):[0-5]\d$/.test(x.heure) ? x.heure : c.heure, discret: x.discret ?? c.discret, sans: x.sans ? Object.fromEntries(Object.keys(Alertes.SORTES).filter(k => x.sans[k] ?? c.sans[k]).map(k => [k, true])) : c.sans };
    if (x.actif && !natif.alertesPermises()) { const r = await demander('alertesPermettre'); moi(); if (!natif.alertesPermises()) return { etat: etat(), refus: true, reglages: !!r.reglages }; }
    garder({ alertes: { actif: !!v.actif, heure: v.heure, discret: !!v.discret, sans: v.sans, vu: true } }); if (!v.actif || (v.discret && !c.discret)) natif.alertes('[]'); /* retire aussi celles déjà affichées */ if (v.actif) alerter(); return { etat: etat() };
  },
  alertesEssai: () => { moi(); if (!choixAlertes().actif || !natif.alertesPermises()) throw new Error('Active d’abord les notifications.'); essaiA = Date.now() + 1e4; alerter(true); },
  alertesPlusTard: () => { moi(); garder({ alertes: { ...conf.alertes, vu: true } }); return etat(); },
  // Un fichier partagé depuis une autre appli. Il reste en attente jusqu'à ce qu'il soit rangé ou refusé : un verrouillage ne le perd pas.
  partage: () => { moi(); const t = natif.partage(); if (!t) return null; const r = JSON.parse(t); if (r.erreur) { natif.partageFini(r.n); throw new Error(r.erreur); } if (r.texte !== undefined) { const u = Estimation.lien(r.texte); if (!u) { natif.partageFini(r.n); throw new Error('Il n’y a pas de lien dans ce partage.'); } return { n: r.n, lien: u }; } return { n: r.n, fichiers: r.fichiers.map(p => ({ chemin: p, nom: path.basename(p), image: IMAGES.test(p) })), releve: r.fichiers.every(p => /\.(csv|tsv|txt|ofx|qfx|qbo|qif|xlsx)$/i.test(p)) }; },
  partageReleve: n => { const r = F.releveOuvrir(partagee(n), null, true); if (r.apercus.length) natif.partageFini(n); return r; },
  partageRanger: (n, c, parent, quoi) => { const r = P.fichiersAjouter(c, parent, partagee(n), quoi); natif.partageFini(n); return r; },
  partageFini: n => { natif.partageFini(n); },
  depart: () => { const t = natif.depart(); return /^(rappels|immobilier|comptes|projets|(bien|compte|projet)\/[\w-]{1,80})$/.test(t) ? t : ''; },
  // Sauvegardes du téléphone
  sauvegardes: () => { admin(); return datesSauvegardes(D.id); },
  restaurer: date => {
    admin(); if (!K.estDate(date)) throw new Error('Date invalide.'); const S = Donnees.avecCle(FICHIER, Donnees.entete(path.join(D.sauvegardes, `aurum-${date}.aurum`)), D.cle, {}), l = [];
    for (const c of [...REVIENNENT, 'reglages']) { const a = D.liste(c), b = S.liste(c); for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[id]) !== JSON.stringify(b[id])) { if (['biens', 'projets', 'estimations'].includes(c) && !b[id] && Object.entries(FICHIERS).some(([q, lien]) => Object.values(D.liste(q)).some(y => y[lien] === id))) continue; l.push({ c, id, v: c === 'biens' && b[id] && D.d.biens[id] ? { ...b[id], par: D.d.biens[id].v?.par } : b[id] ?? null }); } }
    if (!l.length) throw new Error('Cette sauvegarde est identique à tes données actuelles.'); D.ecrire(l, `Retour à la sauvegarde du ${K.dateLongue(date)}`, moi().nom); return fait();
  },
  // Version
  majVerifier: async () => {
    const poser = x => { maj = { auto: false, ...x }; dire('maj', maj); return maj; }; poser({ etat: 'recherche' });
    try { const r = await aller(`https://api.github.com/repos/${DEPOT}/releases?per_page=60`, { delai: 15 }); if (r.statut !== 200) return poser({ etat: 'erreur', absente: r.statut === 404 }); const v = JSON.parse(r.corps).filter(x => !x.draft && !x.prerelease).map(x => ({ version: /^android-v(\d+\.\d+\.\d+)$/.exec(x.tag_name)?.[1], lien: x.assets.find(a => a.name.endsWith('.apk'))?.browser_download_url })).filter(x => x.version && x.lien?.startsWith(`https://github.com/${DEPOT}/releases/download/`)).sort((a, b) => plusRecent(a.version, b.version) ? -1 : 1)[0]; return poser(v && plusRecent(v.version, natif.version()) ? { etat: 'dispo', ...v } : { etat: 'ajour' }); }
    catch { return poser({ etat: 'erreur' }); }
  },
  majInstaller: () => { if (!maj.lien) throw new Error('Cherche d’abord une mise à jour.'); natif.ouvrir(maj.lien); return maj; }, // le navigateur la télécharge, Android demande la permission de l'installer
  nouveautes: tout => { if (tout) return NOUVEAUTES; const v = natif.version(); if (!conf.versionVue) garder({ versionVue: v }); return conf.versionVue === v ? [] : NOUVEAUTES.filter(x => plusRecent(x.version, conf.versionVue)); },
  nouveautesVues: () => garder({ versionVue: natif.version() }),
  joindre: async t => { moi(); const a = String(t).trim(), r = await (a.includes('@') ? demander('mail', { a }) : demander('appeler', { a })); if (!r.fait) { natif.copier(a); return false; } return true; },
  copier: t => { natif.copier(String(t)); },
  coursMaintenant: async () => { moi(); await cours.actualiser(D); return etat(); }
};
function plusRecent(a, b) { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }

const surTelephone = require('./mots');
globalThis.surTelephone = surTelephone;
globalThis.aurum = {
  appel: async (nom, ...x) => { try { if (!Object.hasOwn(F, nom) || nom.startsWith('ia')) throw new Error('Ce n’est pas encore possible sur le téléphone.'); return { ok: cloner(await F[nom](...cloner(x))) }; } catch (e) { return { erreur: surTelephone(e.code === 'ENOSPC' ? 'Il n’y a plus de place sur ce téléphone : rien n’a été enregistré.' : e.message) }; } },
  sur: f => { ecouteurs.push(f); }, chemin: () => ''
};

// Rien ne tourne quand l'appli n'est pas à l'écran. Au retour, on se remet à jour, et on verrouille si elle est restée longtemps de côté.
let cachee = 0; const visible = () => document.visibilityState === 'visible';
document.addEventListener('visibilitychange', () => { if (!visible()) { cachee = Date.now(); if (minuterie || calcul || enAttente()) alerter(true); return; } if (D && cachee && Date.now() - cachee > VEILLE) { if (enChoix || choisis) verrouApres(12e4); else verrouiller(); } choisis = false; synchro.lancer(); if (D) cours.direct(D); });
setInterval(() => visible() && synchro.lancer(), 2e4); setInterval(() => visible() && D && cours.direct(D), 6e4); setInterval(() => visible() && D && cours.actualiser(D), 36e5);
fs.rmSync(IMPORT); setTimeout(() => synchro.lancer(), 0); setTimeout(() => F.majVerifier(), 4000); setInterval(() => visible() && F.majVerifier(), 216e5);
