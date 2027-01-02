const { app, BrowserWindow, ipcMain, dialog, shell, net, clipboard, nativeImage, Menu, session } = require('electron');
const fs = require('node:fs'), path = require('node:path');
if (process.env.AURUM_DOSSIER && !app.isPackaged) app.setPath('userData', process.env.AURUM_DOSSIER);
const { Donnees, deplace, ROLES, FICHIERS, REVIENNENT, nouvelId, remplacer, loyerProbable } = require('./donnees'), { papiers, dedans, lien, IMAGES, OUVRABLES } = require('./papiers'), Cmd = require('./commandes'), Annonce = require('./annonce'), { Nuage, dossiersNextcloud } = require('./nuage'), { Cours } = require('./cours'), Hello = require('./hello'), { Maj } = require('./maj'), Rel = require('./releves'), { importer } = require('./import'), { Lien, propre } = require('./lien'), Banques = require('../commun/banques'), K = require('../commun/calcul');
const CONFLIT = /\(conflicted copy |_conflict-|\(case clash from |\(copie en conflit|\(\d+\)\.aurum$/i;

let lus = null; // relevés ouverts, en mémoire seulement
let fen, D = null, acces = null, nuage, cours, maj, lienBanque, cleLue = null, conf = {}, essais = 0, attente = 0;
const confChemin = () => path.join(app.getPath('userData'), 'reglages.json'), sauvegardes = () => path.join(app.getPath('userData'), 'sauvegardes');
const garder = x => { Object.assign(conf, x); fs.mkdirSync(app.getPath('userData'), { recursive: true }); remplacer(confChemin(), JSON.stringify(conf, null, 1)); };
const dire = (nom, x) => fen && !fen.isDestroyed() && fen.webContents.send('aurum', nom, x);
const options = () => ({ sauvegardes: path.join(sauvegardes(), D?.id || 'attente') });
const docs = () => path.join(path.dirname(D.chemin), path.basename(D.chemin, '.aurum') + ' documents');
const moi = () => { const a = D && D.droits(acces); if (!a) throw new Error('Aurum est verrouillé.'); return a; };
const admin = () => { if (!moi().admin) throw new Error('Réservé à l’administrateur.'); };
const LOGOS = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '../logos/liste.json'), 'utf8')); } catch { return {}; } })(); // logos et couleurs rangés dans le logiciel à sa fabrication
const { logoDuSite, petit } = require('./logos');
require('../commun/loyers').source(() => { try { return require('node:zlib').gunzipSync(fs.readFileSync(path.join(__dirname, '../loyers/loyers.txt.gz'))).toString('utf8'); } catch { return ''; } });
const infos = () => ({ version: app.getVersion(), chemin: conf.chemin, nuage: nuage.etat, maj: maj.etat, cours: cours.info, roles: ROLES, logos: LOGOS, masquer: conf.masquer ?? !(!app.isPackaged && process.env.AURUM_MONTANTS), lien: D?.droits(acces)?.admin ? lienBanque.resume() : null });
const etat = () => ({ ...D.vue(acces), infos: infos() });
const pousser = () => { if (D) { if (!D.droits(acces)) return verrouiller(); dire('etat', etat()); } };
const fait = () => { setTimeout(avertir, 50); nuage.aEcrit(D.rev); return etat(); };
const aurums = d => { try { return fs.readdirSync(d).filter(f => f.endsWith('.aurum') && !CONFLIT.test(f)).map(f => path.join(d, f)); } catch { return []; } };

function dossierIncertain(c) { try { Donnees.entete(c); return false; } catch (e) { return (!e.code && !e.recent) || (e.code === 'ENOENT' && !deplace(c, conf.idFichier)); } } // abîmé ou disparu, mais pas seulement occupé
const datesSauvegardes = id => { try { return fs.readdirSync(path.join(sauvegardes(), id)).filter(f => /^aurum-\d{4}-\d\d-\d\d\.aurum$/.test(f)).sort().reverse().map(f => f.slice(6, 16)); } catch { return []; } };
const libre = (dir, nom, ext) => { for (let i = 1; ; i++) { const p = path.join(dir, `${nom}${i > 1 ? ` ${i}` : ''}${ext}`); if (!fs.existsSync(p)) return p; } };
const avertir = () => { if (D?.avis.length && D.droits(acces)?.biens) { const l = D.avis, b = D.droits(acces).biens; D.avis = l.filter(q => b.includes(D.avisDe[q])); if (D.avis.length < l.length) dire('message', 'Des changements faits sur un autre ordinateur sont à vérifier par l’administrateur.'); } /* ces avis peuvent nommer les biens des autres */ while (D?.avis.length) dire('message', D.avis.shift()); }, toucher = (c, id) => D.permettre(acces, [{ c, id, v: null }]);

function entrer(E, a) {
  E.sauvegardes = path.join(sauvegardes(), E.id); D = E; acces = a; essais = 0; garder({ chemin: E.chemin, dernier: a, idFichier: E.id });
  let copies = 0; try { copies = D.reunirCopies(CONFLIT); } catch { /* dossier illisible : sans gravité */ }
  nuage.suivre(D.chemin, docs(), D.rev, conf.revConfirmee); cours.actualiser(D); setTimeout(avertir, 300); lienBanque.ouvrir(D); setTimeout(relire, 4000); return { ...etat(), copies };
}
function verrouiller() { lus = null; lienBanque.fermer(); D = null; acces = null; nuage.arreter(); dire('verrou', debut()); }
function debut() {
  const c = conf.chemin; const base = { infos: infos(), nextcloud: dossiersNextcloud()[0] || null };
  if (!c) return { ecran: 'premier', ...base };
  try { const x = Donnees.entete(c); return { ecran: 'verrou', chemin: c, dernier: conf.dernier, hello: Object.keys(conf.hello?.[x.id] || {}), acces: Object.entries(x.serrures).filter(([, s]) => !s.sup).map(([id, s]) => ({ id, nom: s.nom })), ...base }; }
  catch (e) { return { ecran: 'introuvable', chemin: c, sauvegardes: conf.idFichier && dossierIncertain(c) ? datesSauvegardes(conf.idFichier).slice(0, 30) : [], raison: e.code === 'ENOENT' ? deplace(c, conf.idFichier) ? 'Il a été déplacé depuis un autre ordinateur. Choisis son nouvel emplacement.' : 'Le fichier n’est plus à cet endroit.' : e.code ? 'Le fichier ne se laisse pas lire. Si Nextcloud ne l’a pas encore téléchargé, reconnecte-toi à Internet.' : e.message, recent: !!e.recent, ...base }; }
}
const chercherDossier = async defaut => { const r = await dialog.showOpenDialog(fen, { title: 'Où ranger tes données ?', defaultPath: defaut, properties: ['openDirectory', 'createDirectory'] }); return r.canceled ? null : r.filePaths[0]; };
const vignettes = () => path.join(app.getPath('userData'), 'vignettes');

// Un PDF fabriqué ici, dans une fenêtre cachée sans script ni accès à Internet.
async function enPdf(html, photos = {}) { // photos : les seules images qu'elle peut lire
  const f = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, javascript: false, partition: 'pdf' } }); const s = f.webContents.session; s.webRequest.onBeforeRequest((d, ok) => ok({ cancel: !/^(data|aurum-pdf):/.test(d.url) })); if (s.protocol.isProtocolHandled('aurum-pdf')) s.protocol.unhandle('aurum-pdf');
  s.protocol.handle('aurum-pdf', async r => { const i = r.url.split('/').pop(); return /^aurum-pdf:\/\/photo\//.test(r.url) ? Object.hasOwn(photos, i) ? new Response(await fs.promises.readFile(photos[i]), { headers: { 'content-type': 'image/jpeg' } }) : new Response('', { status: 404 }) : new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }); });
  try { await f.loadURL('aurum-pdf://page/'); return await f.webContents.printToPDF({ preferCSSPageSize: true, printBackground: true }); } finally { f.destroy(); }
}

// Au plus toutes les six heures : ce qui tombe juste est enregistré, le reste attend que tu regardes.
let relit = false;
async function relire() {
  if (relit || !D || !D.droits(acces)?.admin) return; relit = true; const E = D; try {
    for (const k of lienBanque.aLire()) { let r; try { r = await lienBanque.lire(k, true); } catch (e) { if (e.reseau) setTimeout(relire, 3e5); continue; } finally { if (D === E) pousser(); } if (D !== E) return; D.synchroniser(); const choix = lienBanque.destinations(r.lots).map(c => ({ compte: c })), a = moi(), bons = importer(D, a, r.lots, choix).apercus.map((x, i) => choix[i].compte && propre(x) ? choix[i] : { compte: null }), x = importer(D, a, r.lots, bons);
      if (x.changements.length) { D.ecrire(x.changements, `Lu à la banque. ${x.titre}`, a.nom); cours.actualiser(D); fait(); } lienBanque.aVerifier(k, !!r.refus.length || bons.some((b, i) => !b.compte && !!choix[i].compte)); pousser(); }
  } catch (e) { if (!e.code && D === E) dire('message', e.message); } finally { relit = false; }
}
const adminLien = () => { admin(); D.exiger(acces, 'releves'); D.exiger(acces, 'comptes'); };

const preparerReleves = (lots, choix) => importer(D, moi(), lots, choix);

async function mail({ a, sujet, corps, fichier, relance }) {
  const u = `mailto:${encodeURIComponent(a).replace(/%40/g, '@')}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(relance ? corps.replace(/\r?\n/g, '\r\n') : corps)}`; if (relance && u.length > 2000) throw new Error('Ce texte est trop long pour s’ouvrir dans ton logiciel de mail. Utilise « Copier le texte ».');
  if (fichier) shell.showItemInFolder(fichier); await shell.openExternal(u);
}
const { P, fichierDoc } = papiers({ get D() { return D; }, get acces() { return acces; }, moi, admin, toucher, fait, etat, docs, vignettes, enPdf, mail, temp: () => app.getPath('temp'), existe: async p => fs.existsSync(p), jeter: async p => { if (fs.existsSync(p)) await shell.trashItem(p); }, cours: () => cours.actualiser(D), signaler: () => { nuage.aEcrit(D.rev); pousser(); } });
const F = {
  ...P,
  debut: () => D ? { ecran: 'ouvert', etat: etat() } : debut(),
  dossier: async defaut => { const d = await chercherDossier(defaut); return d && { dossier: d, existants: aurums(d) }; },
  fichier: async () => { const r = await dialog.showOpenDialog(fen, { title: 'Ouvrir un fichier Aurum', filters: [{ name: 'Aurum', extensions: ['aurum'] }], properties: ['openFile'] }); return r.canceled ? null : r.filePaths[0]; },
  utiliser: c => { if (D) admin(); if (dedans(sauvegardes(), path.resolve(c))) throw new Error('C’est une sauvegarde. Ouvre ton fichier, puis va dans Réglages, Fichier, « Revenir à cette date ».'); const x = Donnees.entete(c); D = null; acces = null; nuage.arreter(); garder({ chemin: c, dernier: null, idFichier: x.id }); return debut(); },
  reprendre: date => { // le fichier est abîmé ou a disparu : une sauvegarde reprend sa place, l'abîmé est gardé à côté
    const c = conf.chemin; if (D || !c || !conf.idFichier || !K.estDate(date) || !dossierIncertain(c)) throw new Error('Ton fichier se lit bien : ouvre-le normalement.');
    const s = path.join(sauvegardes(), conf.idFichier, `aurum-${date}.aurum`), t = fs.readFileSync(s, 'utf8'); if (Donnees.entete(s).id !== conf.idFichier) throw new Error('Cette sauvegarde vient d’un autre fichier.'); if (!fs.existsSync(path.dirname(c))) throw new Error('Le dossier n’existe plus. Rebranche-le, ou vérifie que Nextcloud est ouvert.');
    if (fs.existsSync(c)) fs.renameSync(c, libre(path.dirname(c), `${path.basename(c, '.aurum')} (abîmé)`, '.ancien')); remplacer(c, t); return debut();
  },
  creer: async (dossier, { nom, motdepasse, devise1, devise2 }) => { if (D || typeof motdepasse !== 'string' || motdepasse.length < 4) throw new Error('Le mot de passe doit avoir au moins 4 caractères.'); fs.mkdirSync(dossier, { recursive: true }); const r = await Donnees.creer(path.join(dossier, 'Aurum.aurum'), { nom, motdepasse, reglages: { devise1, devise2 } }, {}); garder({ versionVue: app.getVersion() }); return { secours: r.secours, etat: entrer(r.D, r.acces) }; },
  ouvrir: async (a, mdp) => { if (Date.now() < attente) throw new Error('Trop d’essais. Attends quelques secondes.'); const E = await Donnees.ouvrir(conf.chemin, a, mdp, {}); if (!E) { if (++essais >= 5) attente = Date.now() + 1e4; return { refuse: true }; } return entrer(E, a); },
  hello: async a => { const x = Donnees.entete(conf.chemin), h = conf.hello?.[x.id]?.[a]; if (!h || !x.serrures[a] || x.serrures[a].sup || !await Hello.confirmer(fen, 'Ouvrir Aurum')) return { refuse: true }; return entrer(Donnees.avecCle(conf.chemin, x, Hello.rendre(h, `${x.id}:${a}`), {}), a); },
  secours: async (cle, mdp, qui) => { if (Date.now() < attente) throw new Error('Trop d’essais. Attends quelques secondes.'); if (typeof mdp !== 'string' || mdp.length < 4) throw new Error('Le mot de passe doit avoir au moins 4 caractères.'); const E = await Donnees.secourir(conf.chemin, cle, {}); if (!E) { if (++essais >= 5) attente = Date.now() + 1e4; return { refuse: true }; } const a = await E.reprendreAcces(qui, mdp); return { ...entrer(E, a), repris: E.lire('acces', a).nom }; },
  verrouiller: () => { verrouiller(); },
  helloDispo: async () => ({ dispo: await Hello.disponible(fen), actif: !!conf.hello?.[D?.id]?.[acces] }),
  helloActiver: async oui => { moi(); const h = structuredClone(conf.hello || {}); h[D.id] ||= {}; if (oui) { if (!await Hello.confirmer(fen, 'Activer Windows Hello pour Aurum')) throw new Error('Windows Hello n’a pas confirmé.'); h[D.id][acces] = Hello.garder(D.cle, D.lie(acces)); } else delete h[D.id][acces]; garder({ hello: h }); return !!oui; },

  iaEtat: () => { if (!moi().droits.ia) throw new Error('Accès refusé.'); return { guide: Cmd.GUIDE, etat: Cmd.etat(D, acces) }; },
  iaVerifier: t => { if (!moi().droits.ia) throw new Error('Accès refusé.'); const r = Cmd.analyser(D, acces, t); return { lignes: r.lignes, nombre: r.changements.length }; },
  iaAppliquer: t => { const a = moi(); if (!a.droits.ia) throw new Error('Accès refusé.'); const r = Cmd.analyser(D, acces, t); if (r.lignes.some(l => !l.ok)) throw new Error('Une ligne est fausse : rien n’a été enregistré.'); if (!r.changements.length) throw new Error('Rien à changer.'); D.ecrire(r.changements, r.lignes.length > 1 ? `Accès IA : ${r.lignes.length} lignes` : `Accès IA : ${r.lignes[0].message}`, a.nom); cours.actualiser(D); return fait(); },

  motDePasse: async (ancien, neuf) => { moi(); if (typeof neuf !== 'string' || neuf.length < 4) throw new Error('Le mot de passe doit avoir au moins 4 caractères.'); if (!await Donnees.ouvrir(D.chemin, acces, ancien, {})) throw new Error('Le mot de passe actuel n’est pas le bon.'); moi(); await D.motDePasse(acces, neuf); return fait(); },
  nouveauSecours: async () => { admin(); const s = await D.nouveauSecours(); if (D) fait(); return s; },

  fichiersChoisir: async photo => { moi(); const r = await dialog.showOpenDialog(fen, { title: photo ? 'Choisir des photos' : 'Ajouter des documents', ...(photo ? { filters: [{ name: 'Photos', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'] }] } : {}), properties: ['openFile', 'multiSelections'] }); return r.canceled ? null : r.filePaths; },
  fichierOuvrir: async (c, id) => { const p = fichierDoc(c, id); if (!fs.existsSync(p)) throw new Error('Le fichier n’est plus dans le dossier.'); if (OUVRABLES.test(p)) { const e = await shell.openPath(p); if (e) throw new Error('Aucun logiciel n’a pu ouvrir ce fichier.'); } else shell.showItemInFolder(p); },
  // Une photo : sa version réduite si cet ordinateur l'a déjà faite, sinon l'original. taille : v (vignette), b (bannière), p (PDF), rien (original).
  photo: async (c, id, taille) => { const p = fichierDoc(c, id); if (!IMAGES.test(p)) throw new Error('Ce fichier n’est pas une photo.'); if (['v', 'b', 'p'].includes(taille)) try { return { petite: await fs.promises.readFile(path.join(vignettes(), `${id}${taille}.jpg`)) }; } catch { /* pas encore réduite */ } return { photo: await fs.promises.readFile(p) }; },
  photoReduite: async (c, id, taille, octets) => { fichierDoc(c, id); if (!['v', 'b', 'p'].includes(taille) || !(octets instanceof Uint8Array) || octets.length > 4e6 || octets[0] !== 0xff || octets[1] !== 0xd8) throw new Error('Image refusée.'); await fs.promises.mkdir(vignettes(), { recursive: true }); await fs.promises.writeFile(path.join(vignettes(), `${id}${taille}.jpg`), octets); },

  releveChoisir: async compte => { moi(); D.exiger(acces, 'releves'); const r = await dialog.showOpenDialog(fen, { title: 'Importer un relevé', filters: [{ name: 'Relevés', extensions: ['csv', 'ofx', 'qfx', 'qbo', 'qif', 'xlsx', 'txt', 'tsv'] }, { name: 'Tous les fichiers', extensions: ['*'] }], properties: ['openFile', 'multiSelections'] }); return r.canceled ? null : F.releveOuvrir(r.filePaths, compte); },
  releveOuvrir: (chemins, compte) => {
    moi(); D.exiger(acces, 'releves'); const lots = [], refus = []; for (const c of chemins.slice(0, 40)) try { if (fs.statSync(c).size > 3e7) throw new Error('Ce fichier est trop gros.'); lots.push(...Rel.lire(fs.readFileSync(c), c)); } catch (e) { refus.push(`${path.basename(c)} : ${e.code ? 'ce fichier ne se laisse pas lire.' : e.message}`); }
    lus = { D, jeton: nouvelId(), lots }; const comptes = Rel.destinations(D, lots, compte); lus.vus = preparerReleves(lots, comptes.map(k => ({ compte: k }))).apercus; return { jeton: lus.jeton, refus, comptes, apercus: lus.vus };
  },
  releveVoir: (jeton, choix) => { moi(); D.exiger(acces, 'releves'); if (lus?.jeton !== jeton || lus.D !== D) throw new Error('Ouvre le relevé à nouveau.'); return lus.vus = preparerReleves(lus.lots, choix).apercus; },
  releveImporter: (jeton, choix) => {
    const a = moi(); D.exiger(acces, 'releves'); D.exiger(acces, 'comptes'); if (lus?.jeton !== jeton || lus.D !== D) throw new Error('Ouvre le relevé à nouveau.'); D.synchroniser(); const r = preparerReleves(lus.lots, choix), f = r.apercus.find((x, i) => choix[i]?.compte && (x.erreur || x.besoin || (x.confirmer && choix[i].confirme !== x.solde))); if (JSON.stringify(r.apercus) !== JSON.stringify(lus.vus)) { lus.vus = r.apercus; return { apercus: r.apercus }; } /* ce qui est écrit est toujours ce qui a été montré */ if (f) throw new Error(f.erreur || (f.besoin ? 'Il manque un solde.' : 'Confirme le solde.'));
    if (!r.changements.length) { if (lus.lien) lienBanque.ranger(lus.lots, choix); return { rien: true, etat: etat() }; } if (lus.lien) lienBanque.ranger(lus.lots, choix); D.ecrire(r.changements, r.titre, a.nom); lus = null; cours.actualiser(D); return { etat: fait() };
  },

  // Le lien avec les banques : réservé à l'administrateur, sur cet ordinateur seulement
  lienCle: async () => { adminLien(); const r = await dialog.showOpenDialog(fen, { title: 'La clé d’Enable Banking', filters: [{ name: 'Clé', extensions: ['pem'] }, { name: 'Tous les fichiers', extensions: ['*'] }], properties: ['openFile'] }); if (r.canceled) return null; if (fs.statSync(r.filePaths[0]).size > 2e4) throw new Error('Ce fichier n’est pas une clé.'); cleLue = { D, t: fs.readFileSync(r.filePaths[0], 'utf8') }; return { id: path.basename(r.filePaths[0]).replace(/( \(\d+\))?\.pem$/i, '') }; },
  lienGarder: async id => { adminLien(); if (cleLue?.D !== D) throw new Error('Choisis à nouveau le fichier de la clé.'); await lienBanque.cle(cleLue.t, id); cleLue = null; return etat(); },
  lienActif: async () => { adminLien(); await lienBanque.activer(); return etat(); },
  lienBanques: pays => { adminLien(); return lienBanque.banques(pays); },
  lienConnecter: async (nom, pays, k) => { adminLien(); await shell.openExternal(await lienBanque.connecter(nom, pays, k)); return etat(); },
  lienPresse: async () => { adminLien(); const t = await clipboard.readText(); return lienBanque.estRetour(t) ? t : ''; }, // seulement si c'est l'adresse attendue
  lienRetour: async t => { adminLien(); const k = await lienBanque.retour(t); if (String(await clipboard.readText()).trim() === String(t).trim()) await clipboard.clear(); return { k, etat: etat() }; },
  lienLire: async k => {
    adminLien(); const { lots, refus } = await lienBanque.lire(k).finally(() => D && pousser()); adminLien(); if (!lots.length) return { jeton: '', refus: refus.length ? refus : ['Rien de nouveau à ta banque.'], comptes: [], apercus: [] };
    lus = { D, jeton: nouvelId(), lots, lien: true }; const connus = lienBanque.destinations(lots), meme = (k, x) => { const a = D.lire('banques', D.lire('comptes', k).banque)?.nom || '', b = x.fichier, ta = Banques.trouver(a); return Banques.cle(a) === Banques.cle(b) || !!ta && ta === Banques.trouver(b); }, autres = Rel.destinations(D, lots.map((x, i) => connus[i] ? { ...x, nom: '', devise: '-' } : x)), comptes = connus.map((c, i) => c || (!autres[i] || connus.includes(autres[i]) || !meme(autres[i], lots[i]) ? '' : autres[i])); lus.vus = preparerReleves(lots, comptes.map(c => ({ compte: c }))).apercus; return { jeton: lus.jeton, refus, comptes, apercus: lus.vus, lien: true };
  },
  lienDetacher: async k => { adminLien(); await lienBanque.detacher(k); return etat(); },
  lienOublier: async () => { adminLien(); await lienBanque.oublier(); return etat(); },
  lienAide: async quoi => { adminLien(); await shell.openExternal(quoi === 'comptes' ? 'https://enablebanking.com/cp/applications' : 'https://enablebanking.com/sign-in/'); },

  logoImage: async () => { D.exiger(acces, 'banques'); const r = await dialog.showOpenDialog(fen, { title: 'Logo de la banque', filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'ico', 'bmp'] }], properties: ['openFile'] }); if (r.canceled) return null; const i = nativeImage.createFromPath(r.filePaths[0]); if (i.isEmpty()) throw new Error('Cette image ne se laisse pas lire.'); return petit(i).toDataURL(); },
  // une annonce à estimer, lue dans une fenêtre à part
  annonceLire: async u => { D.exiger(acces, 'estimations'); return Annonce.lire(u, fen); }, annonceArreter: () => Annonce.arreter(), annoncePhotos: async (k, jeton) => { const E = D; D.exiger(acces, 'vues'); const l = await Annonce.prises(jeton); if (D !== E) throw new Error('Aurum est verrouillé.'); return P.annonceRanger(k, l); },
  loyerProbable: x => { D.exiger(acces, 'estimations'); return loyerProbable(x, D.vue(acces).criteres); },
  annonceVoir: async k => { moi(); const u = D.voit(acces, 'estimations', k) && D.lire('estimations', k)?.lien; if (!u) throw new Error('Cette estimation n’a pas de lien.'); await shell.openExternal(u); },
  lettres: async () => { moi(); return require('node:zlib').gunzipSync(await fs.promises.readFile(path.join(__dirname, '../lettres/fra.traineddata.gz'))); },
  logoSite: async site => { D.exiger(acces, 'banques'); return (await logoDuSite(site)).toDataURL(); },

  deplacer: async () => {
    admin(); const E = D, d = await chercherDossier(path.dirname(D.chemin)); if (D !== E || !d || path.resolve(d) === path.dirname(path.resolve(D.chemin))) return null;
    const l = aurums(d), meme = l.find(p => { try { return Donnees.entete(p).id === D.id; } catch { return false; } }); if (l.length && !meme) return { existant: l[0] };
    D.enregistrer(); const but = meme || path.join(d, path.basename(D.chemin)), ancien = D.chemin, vieux = docs(), neuf = path.join(d, path.basename(but, '.aurum') + ' documents');
    if (fs.existsSync(vieux)) fs.cpSync(vieux, neuf, { recursive: true, force: false });
    if (meme) { D.chemin = but; try { D.enregistrer(); } catch (e) { D.chemin = ancien; throw e; } } // une version plus ancienne du même fichier : on les réunit
    else { fs.copyFileSync(ancien, but, fs.constants.COPYFILE_EXCL); if (!fs.readFileSync(but).equals(fs.readFileSync(ancien))) { fs.rmSync(but); throw new Error('La copie a échoué. Rien n’a changé.'); } D.chemin = but; }
    for (const f of fs.readdirSync(d)) if (/ \(déplacé\).*\.ancien$/.test(f)) try { fs.renameSync(path.join(d, f), libre(d, f.replace(/ \(déplacé\).*$/, ' (vieux)'), '.ancien')); } catch { /* sans gravité */ } // le fichier est revenu ici : l'ancienne marque ne vaut plus
    garder({ chemin: but }); let reste = ancien; try { const x = libre(path.dirname(ancien), `${path.basename(ancien, '.aurum')} (déplacé)`, '.ancien'); fs.renameSync(ancien, x); reste = x; } catch { /* occupé : il reste sous son nom */ }
    nuage.suivre(but, docs(), D.rev, null); return { ancien: reste, reuni: !!meme, etat: etat() };
  },
  montrerFichier: () => { moi(); shell.showItemInFolder(D.chemin); },
  sauvegardes: () => { admin(); return datesSauvegardes(D.id); },
  restaurer: date => { admin(); if (!K.estDate(date)) throw new Error('Date invalide.'); const x = Donnees.entete(path.join(D.sauvegardes, `aurum-${date}.aurum`)), S = Donnees.avecCle(D.chemin, x, D.cle, {}), l = []; for (const c of [...REVIENNENT, 'reglages']) { const a = D.liste(c), b = S.liste(c); for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[id]) !== JSON.stringify(b[id])) { if (['biens', 'projets', 'estimations'].includes(c) && !b[id] && Object.entries(FICHIERS).some(([q, lien]) => Object.values(D.liste(q)).some(y => y[lien] === id))) continue; l.push({ c, id, v: c === 'biens' && b[id] && D.d.biens[id] ? { ...b[id], par: D.d.biens[id].v?.par } : b[id] ?? null }); /* un accès retiré ne revient pas avec une sauvegarde */ } } if (!l.length) throw new Error('Cette sauvegarde est identique à tes données actuelles.'); D.ecrire(l, `Retour à la sauvegarde du ${K.dateLongue(date)}`, moi().nom); return fait(); },

  majVerifier: () => maj.verifier(), majInstaller: () => maj.installer(async () => { if (D) { D.enregistrer(); } }),
  masquer: v => { moi(); garder({ masquer: !!v }); return etat(); }, // l'œil, pour cet ordinateur
  majAuto: v => { moi(); garder({ majAuto: !!v }); maj.regler(!!v); return etat(); }, // pour cet ordinateur, pas dans le fichier
  majSite: () => shell.openExternal('https://github.com/VianneyDubourg/AURUM---finance-et-gestion/releases/latest'),
  aide: () => { moi(); const d = path.join(__dirname, '../aide'), sommaire = JSON.parse(fs.readFileSync(path.join(d, 'sommaire.json'), 'utf8')), textes = {}; for (const p of sommaire) for (const { id } of p.chapitres) try { textes[id] = fs.readFileSync(path.join(d, `${id}.md`), 'utf8').replace(/\r/g, ''); } catch { /* chapitre pas encore écrit */ } return { sommaire, textes }; },
  aideLien: async u => { moi(); await shell.openExternal(lien(u)); },
  nouveautes: tout => { const l = require('../nouveautes.json'), v = app.getVersion(); if (tout) return l; if (!conf.versionVue) garder({ versionVue: v }); if (conf.versionVue === v) return []; return l.filter(x => plusRecent(x.version, conf.versionVue) && !plusRecent(x.version, v)); },
  nouveautesVues: () => garder({ versionVue: app.getVersion() }),
  copier: t => clipboard.writeText(String(t)),
  coursMaintenant: async () => { moi(); await cours.actualiser(D); return etat(); }
};
function plusRecent(a, b) { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (fen) { if (fen.isMinimized()) fen.restore(); fen.focus(); } });
  app.commandLine.appendSwitch('lang', 'fr'); app.setAppUserModelId('app.aurum.bureau');
  app.whenReady().then(() => {
    try { conf = JSON.parse(fs.readFileSync(confChemin(), 'utf8')); } catch { conf = {}; }
    nuage = new Nuage({ change: e => dire('nuage', e), confirme: rev => garder({ revConfirmee: rev }) }); cours = new Cours({ aller: (u, o) => net.fetch(u, o), donnees: () => D, change: pousser }); lienBanque = new Lien({ aller: (u, o) => net.fetch(u, o), dossier: () => app.getPath('userData'), base: !app.isPackaged && process.env.AURUM_BANQUE, pause: !app.isPackaged && process.env.AURUM_PAUSE }); maj = new Maj(e => dire('maj', e), conf.majAuto);
    session.defaultSession.setPermissionRequestHandler((w, quoi, ok, d) => ok(quoi === 'media' && !!D && w === fen?.webContents && d.isMainFrame && d.mediaTypes?.length === 1 && d.mediaTypes[0] === 'video')); // la caméra seule, pour les photos d'un état des lieux ; jamais le micro
    ipcMain.handle('aurum', async (e, nom, ...x) => { try { if (e.senderFrame !== fen.webContents.mainFrame || !Object.hasOwn(F, nom)) throw new Error('Demande refusée.'); return { ok: await F[nom](...x) }; } catch (err) { if (err.recent) setImmediate(() => { const d = debut(); if (d.recent) D ? verrouiller() : dire('verrou', d); }); return { erreur: err.code === 'ENOSPC' ? 'Le disque est plein : rien n’a été enregistré.' : err.code ? `Le fichier ne se laisse pas écrire ou lire (${err.code}). Rien n’a été perdu, réessaie.` : err.message }; } });
    Menu.setApplicationMenu(null);
    fen = new BrowserWindow({ width: 1440, height: 900, minWidth: 760, minHeight: 560, ...(conf.fenetre || {}), show: false, title: 'Aurum', backgroundColor: '#f3f6fb', icon: path.join(__dirname, '../../construction/icon.png'), titleBarStyle: 'hidden', titleBarOverlay: { color: '#f3f6fb', symbolColor: '#0e1a2f', height: 36 }, webPreferences: { preload: path.join(__dirname, '../preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false } });
    if (conf.plein) fen.maximize();
    fen.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); fen.webContents.on('will-navigate', e => e.preventDefault());
    fen.once('ready-to-show', () => fen.show()); fen.on('close', () => { try { garder({ plein: fen.isMaximized(), ...(fen.isMaximized() ? {} : { fenetre: { width: fen.getSize()[0], height: fen.getSize()[1] } }) }); } catch { /* on ferme quand même */ } });
    fen.loadFile(path.join(__dirname, '../ecran/index.html'));
    let dernierAvis = ''; setInterval(() => { if (!D) return; try { const e = D.ecritures, r = D.rev, n = D.reunirCopies(CONFLIT), appris = D.synchroniser(); if (D.ecritures !== e) nuage.aEcrit(D.rev); else if (D.rev !== r) nuage.recu(D.rev); if (appris || n) { pousser(); cours.actualiser(D); /* un compte ajouté sur l'autre appareil a peut-être une nouvelle monnaie */ dire('message', n ? 'Deux versions du fichier ont été réunies.' : 'Aurum a été mis à jour depuis un autre ordinateur.'); avertir(); } dernierAvis = ''; } catch (e) { if (e.deplace || e.recent) verrouiller(); else if (!e.code && dernierAvis !== e.message) dire('message', dernierAvis = e.message); /* une seule fois, pas en boucle */ } }, 5000);
    setInterval(() => D && cours.direct(D), 6e4); setInterval(() => D && cours.actualiser(D), 36e5); setInterval(relire, 36e5);
    setTimeout(() => maj.verifier(), 3000); setInterval(() => (maj.etat.auto || maj.etat.etat !== 'dispo') && maj.verifier(), 216e5);
  });
  app.on('window-all-closed', () => app.quit());
}
