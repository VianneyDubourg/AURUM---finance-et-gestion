const { app, BrowserWindow, ipcMain, dialog, shell, net, clipboard, nativeImage, Menu, session } = require('electron');
const fs = require('node:fs'), path = require('node:path');
if (process.env.AURUM_DOSSIER && !app.isPackaged) app.setPath('userData', process.env.AURUM_DOSSIER);
const { Donnees, deplace, ROLES, nouvelId, remplacer } = require('./donnees'), Cmd = require('./commandes'), { Nuage, dossiersNextcloud } = require('./nuage'), { Cours } = require('./cours'), Hello = require('./hello'), { Maj } = require('./maj'), K = require('../commun/calcul');
const CONFLIT = /\(conflicted copy |_conflict-|\(case clash from |\(copie en conflit|\(\d+\)\.aurum$/i;
const OUVRABLES = /\.(pdf|png|jpe?g|gif|webp|bmp|tiff?|heic|txt|md|csv|docx?|xlsx?|pptx?|od[tsp]|rtf|eml|msg)$/i;

let fen, D = null, acces = null, nuage, cours, maj, conf = {}, essais = 0, attente = 0;
const confChemin = () => path.join(app.getPath('userData'), 'reglages.json'), sauvegardes = () => path.join(app.getPath('userData'), 'sauvegardes');
const garder = x => { Object.assign(conf, x); fs.mkdirSync(app.getPath('userData'), { recursive: true }); remplacer(confChemin(), JSON.stringify(conf, null, 1)); };
const dire = (nom, x) => fen && !fen.isDestroyed() && fen.webContents.send('aurum', nom, x);
const options = () => ({ sauvegardes: path.join(sauvegardes(), D?.id || 'attente') });
const docs = () => path.join(path.dirname(D.chemin), path.basename(D.chemin, '.aurum') + ' documents');
const moi = () => { const a = D && D.droits(acces); if (!a) throw new Error('Aurum est verrouillé.'); return a; };
const admin = () => { if (!moi().admin) throw new Error('Réservé à l’administrateur.'); };
const infos = () => ({ version: app.getVersion(), chemin: conf.chemin, nuage: nuage.etat, maj: maj.etat, cours: cours.info, roles: ROLES });
const etat = () => ({ ...D.vue(acces), infos: infos() });
const pousser = () => { if (D) { if (!D.droits(acces)) return verrouiller(); dire('etat', etat()); } };
const fait = () => { setTimeout(avertir, 50); nuage.aEcrit(D.rev); return etat(); };
const aurums = d => { try { return fs.readdirSync(d).filter(f => f.endsWith('.aurum') && !CONFLIT.test(f)).map(f => path.join(d, f)); } catch { return []; } };

function dossierIncertain(c) { try { Donnees.entete(c); return false; } catch (e) { return !e.code || (e.code === 'ENOENT' && !deplace(c, conf.idFichier)); } } // abîmé ou disparu, mais pas seulement occupé
const datesSauvegardes = id => { try { return fs.readdirSync(path.join(sauvegardes(), id)).filter(f => /^aurum-\d{4}-\d\d-\d\d\.aurum$/.test(f)).sort().reverse().map(f => f.slice(6, 16)); } catch { return []; } };
const libre = (dir, nom, ext) => { for (let i = 1; ; i++) { const p = path.join(dir, `${nom}${i > 1 ? ` ${i}` : ''}${ext}`); if (!fs.existsSync(p)) return p; } };
const avertir = () => { while (D?.avis.length) dire('message', D.avis.shift()); };

function entrer(E, a) {
  E.sauvegardes = path.join(sauvegardes(), E.id); D = E; acces = a; essais = 0; garder({ chemin: E.chemin, dernier: a, idFichier: E.id });
  let copies = 0; try { copies = D.reunirCopies(CONFLIT); } catch { /* dossier illisible : sans gravité */ }
  nuage.suivre(D.chemin, docs(), D.rev, conf.revConfirmee); cours.actualiser(D); setTimeout(avertir, 300); return { ...etat(), copies };
}
function verrouiller() { D = null; acces = null; nuage.arreter(); dire('verrou', debut()); }
function debut() {
  const c = conf.chemin; const base = { infos: infos(), nextcloud: dossiersNextcloud()[0] || null };
  if (!c) return { ecran: 'premier', ...base };
  try { const x = Donnees.entete(c); return { ecran: 'verrou', chemin: c, dernier: conf.dernier, hello: Object.keys(conf.hello?.[x.id] || {}), acces: Object.entries(x.serrures).filter(([, s]) => !s.sup).map(([id, s]) => ({ id, nom: s.nom })), ...base }; }
  catch (e) { return { ecran: 'introuvable', chemin: c, sauvegardes: conf.idFichier && dossierIncertain(c) ? datesSauvegardes(conf.idFichier).slice(0, 30) : [], raison: e.code === 'ENOENT' ? deplace(c, conf.idFichier) ? 'Il a été déplacé depuis un autre ordinateur. Choisis son nouvel emplacement.' : 'Le fichier n’est plus à cet endroit.' : e.code ? 'Le fichier ne se laisse pas lire. Si Nextcloud ne l’a pas encore téléchargé, reconnecte-toi à Internet.' : e.message, ...base }; }
}
const chercherDossier = async defaut => { const r = await dialog.showOpenDialog(fen, { title: 'Où ranger tes données ?', defaultPath: defaut, properties: ['openDirectory', 'createDirectory'] }); return r.canceled ? null : r.filePaths[0]; };
function fichierDoc(id) { const d = D.lire('documents', id); if (!d || !moi().droits.immobilier) throw new Error('Document introuvable.'); const p = path.resolve(docs(), d.fichier); if (path.relative(docs(), p).startsWith('..')) throw new Error('Document introuvable.'); return p; }
const propre = s => s.replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/[. ]+$/, '').trim().slice(0, 80) || 'Sans nom';

const F = {
  debut: () => D ? { ecran: 'ouvert', etat: etat() } : debut(),
  dossier: async defaut => { const d = await chercherDossier(defaut); return d && { dossier: d, existants: aurums(d) }; },
  fichier: async () => { const r = await dialog.showOpenDialog(fen, { title: 'Ouvrir un fichier Aurum', filters: [{ name: 'Aurum', extensions: ['aurum'] }], properties: ['openFile'] }); return r.canceled ? null : r.filePaths[0]; },
  utiliser: c => { if (D) admin(); if (!path.relative(sauvegardes(), path.resolve(c)).startsWith('..')) throw new Error('C’est une sauvegarde. Ouvre ton fichier, puis va dans Réglages, Fichier, « Revenir à cette date ».'); const x = Donnees.entete(c); D = null; acces = null; nuage.arreter(); garder({ chemin: c, dernier: null, idFichier: x.id }); return debut(); },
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

  ecrire: (l, titre) => { const a = moi(); for (const { c, id, v } of l) { D.exiger(acces, c); if (c === 'documents') { const x = D.lire('documents', id); if (v && x?.fichier !== v.fichier) throw new Error('Changement refusé.'); } } if (l.some(x => x.c === 'acces')) throw new Error('Changement refusé.'); D.ecrire(l, titre, a.nom); if (l.some(x => ['comptes', 'reglages', 'projets', 'biens', 'releves'].includes(x.c))) cours.actualiser(D); return fait(); },
  supprimer: async (c, id, titre) => { const a = moi(); D.exiger(acces, c); if (c === 'acces') throw new Error('Changement refusé.'); const E = D, l = D.dependants(c, id), ici = new Set(l.map(x => x.c + x.id)), partis = []; let bloque = null;
    const gardes = new Set(Object.entries(D.liste('documents')).filter(([k]) => !ici.has('documents' + k)).map(([, x]) => x.fichier));
    for (const x of l.filter(y => y.c === 'documents')) { const d = E.lire('documents', x.id), p = fichierDoc(x.id); try { if (!gardes.has(d.fichier) && fs.existsSync(p)) await shell.trashItem(p); partis.push(x); } catch { bloque = d.nom; break; } if (D !== E) break; }
    if (bloque || D !== E) { if (partis.length) E.ecrire(partis, null, a.nom); if (D === E) { nuage.aEcrit(D.rev); pousser(); } throw new Error(bloque ? `« ${bloque} » ne peut pas aller à la corbeille. Ferme-le s’il est ouvert, puis réessaie.` : 'Aurum est verrouillé.'); }
    D.ecrire(l, titre, a.nom); return fait(); },
  annuler: id => { const a = moi(); if (!D.vue(acces).journal && D.lire('journal', id)?.par !== a.nom) throw new Error('Ton accès ne permet pas d’annuler ce changement.'); D.annuler(id, c => D.exiger(acces, c)); return fait(); },
  annulerDernier: () => { moi(); const k = D.miens.findLast(k => { const j = D.lire('journal', k); return j && !j.annule && j.faits.length; }); if (!k) throw new Error('Rien à annuler depuis l’ouverture. Les changements plus anciens sont dans Réglages, Fichier.'); const { titre } = D.lire('journal', k); D.annuler(k, c => D.exiger(acces, c)); return { titre, etat: fait() }; },

  iaEtat: () => { if (!moi().droits.ia) throw new Error('Accès refusé.'); return { guide: Cmd.GUIDE, etat: Cmd.etat(D, acces) }; },
  iaVerifier: t => { if (!moi().droits.ia) throw new Error('Accès refusé.'); const r = Cmd.analyser(D, acces, t); return { lignes: r.lignes, nombre: r.changements.length }; },
  iaAppliquer: t => { const a = moi(); if (!a.droits.ia) throw new Error('Accès refusé.'); const r = Cmd.analyser(D, acces, t); if (r.lignes.some(l => !l.ok)) throw new Error('Une ligne est fausse : rien n’a été enregistré.'); if (!r.changements.length) throw new Error('Rien à changer.'); D.ecrire(r.changements, `Accès IA : ${r.lignes.length} ligne${r.lignes.length > 1 ? 's' : ''}`, a.nom); cours.actualiser(D); return fait(); },

  accesEnregistrer: async (id, v, mdp) => { admin(); const neuf = !id; id ||= nouvelId(); if (neuf && !mdp) throw new Error('Choisis un mot de passe pour cet accès.'); if (mdp && mdp.length < 4) throw new Error('Le mot de passe doit avoir au moins 4 caractères.'); if (Object.entries(D.liste('acces')).some(([k, x]) => k !== id && K.simple(x.nom) === K.simple(v.nom || ''))) throw new Error('Ce nom est déjà pris.'); const E = D, s = mdp && await E.serrure(id, mdp); if (D !== E) throw new Error('Aurum est verrouillé.'); D.ecrire([{ c: 'acces', id, v }], null, null, s ? { serrures: { [id]: s } } : {}); return fait(); },
  accesSupprimer: id => { admin(); if (id === acces) throw new Error('Tu ne peux pas supprimer l’accès que tu utilises.'); D.ecrire([{ c: 'acces', id, v: null }], null); return fait(); },
  motDePasse: async (ancien, neuf) => { moi(); if (typeof neuf !== 'string' || neuf.length < 4) throw new Error('Le mot de passe doit avoir au moins 4 caractères.'); if (!await Donnees.ouvrir(D.chemin, acces, ancien, {})) throw new Error('Le mot de passe actuel n’est pas le bon.'); moi(); await D.motDePasse(acces, neuf); return fait(); },
  nouveauSecours: async () => { admin(); const s = await D.nouveauSecours(); if (D) fait(); return s; },

  documentsChoisir: async bien => { D.exiger(acces, 'documents'); const r = await dialog.showOpenDialog(fen, { title: 'Ajouter des documents', properties: ['openFile', 'multiSelections'] }); return r.canceled ? null : F.documentsAjouter(bien, r.filePaths); },
  documentsAjouter: (bien, chemins) => {
    const a = moi(); D.exiger(acces, 'documents'); const b = D.lire('biens', bien); if (!b) throw new Error('Bien introuvable.'); const sous = `${propre(b.nom)} ${bien.slice(0, 4)}`, dir = path.join(docs(), sous), l = [], copies = []; fs.mkdirSync(dir, { recursive: true });
    try { for (const c of chemins) { const s = fs.statSync(c); if (!s.isFile()) throw new Error('Ajoute des fichiers, pas un dossier.'); if (s.size > 200e6) throw new Error(`${path.basename(c)} dépasse 200 Mo.`); const e = path.extname(c), id = nouvelId(), f = `${propre(path.basename(c, e))} ${id.slice(0, 6)}${e}`; /* un nom unique : deux ordinateurs peuvent ajouter « Facture.pdf » le même jour */ fs.copyFileSync(c, path.join(dir, f), fs.constants.COPYFILE_EXCL); copies.push(path.join(dir, f)); l.push({ c: 'documents', id, v: { bien, nom: path.basename(c), fichier: `${sous}/${f}`, taille: s.size, date: K.jourLocal() } }); } if (l.length) D.ecrire(l, null, a.nom); }
    catch (e) { for (const p of copies) fs.rmSync(p, { force: true }); throw e; } return fait();
  },
  documentOuvrir: async id => { const p = fichierDoc(id); if (!fs.existsSync(p)) throw new Error('Le fichier n’est plus dans le dossier.'); if (OUVRABLES.test(p)) { const e = await shell.openPath(p); if (e) throw new Error('Aucun logiciel n’a pu ouvrir ce fichier.'); } else shell.showItemInFolder(p); },
  documentMontrer: id => shell.showItemInFolder(fichierDoc(id)),

  logoImage: async () => { D.exiger(acces, 'banques'); const r = await dialog.showOpenDialog(fen, { title: 'Logo de la banque', filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'ico', 'bmp'] }], properties: ['openFile'] }); if (r.canceled) return null; const i = nativeImage.createFromPath(r.filePaths[0]); if (i.isEmpty()) throw new Error('Cette image ne se laisse pas lire.'); return petit(i); },
  logoSite: site => { D.exiger(acces, 'banques'); return logoDuSite(site); },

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
  restaurer: date => { admin(); if (!K.estDate(date)) throw new Error('Date invalide.'); const x = Donnees.entete(path.join(D.sauvegardes, `aurum-${date}.aurum`)), S = Donnees.avecCle(D.chemin, x, D.cle, {}), l = []; for (const c of ['banques', 'comptes', 'releves', 'projets', 'depenses', 'biens', 'frais', 'reglages']) { const a = D.liste(c), b = S.liste(c); for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[id]) !== JSON.stringify(b[id])) { if (c === 'biens' && !b[id] && Object.values(D.liste('documents')).some(q => q.bien === id)) continue; l.push({ c, id, v: b[id] ?? null }); } } if (!l.length) throw new Error('Cette sauvegarde est identique à tes données actuelles.'); D.ecrire(l, `Retour à la sauvegarde du ${K.dateLongue(date)}`, moi().nom); return fait(); },

  majVerifier: () => maj.verifier(), majInstaller: () => maj.installer(async () => { if (D) { D.enregistrer(); } }),
  nouveautes: tout => { const l = require('../nouveautes.json'), v = app.getVersion(); if (tout) return l; if (!conf.versionVue) garder({ versionVue: v }); if (conf.versionVue === v) return []; return l.filter(x => plusRecent(x.version, conf.versionVue) && !plusRecent(x.version, v)); },
  nouveautesVues: () => garder({ versionVue: app.getVersion() }),
  copier: t => clipboard.writeText(String(t)),
  coursMaintenant: async () => { moi(); await cours.actualiser(D); return etat(); }
};
function plusRecent(a, b) { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }
const petit = i => { const { width: w, height: h } = i.getSize(), k = 128 / Math.max(w, h); return (k < 1 ? i.resize({ width: Math.round(w * k), height: Math.round(h * k), quality: 'best' }) : i).toDataURL(); };
async function logoDuSite(site) { // lit l'icône sur le site de la banque lui-même, uniquement quand on clique sur le bouton
  let u; try { u = new URL(/^https?:/.test(site) ? site : 'https://' + site); } catch { throw new Error('Adresse incomprise. Exemple : westpac.com.au'); } if (u.protocol !== 'https:') u.protocol = 'https:';
  const lire = async x => { const r = await net.fetch(x, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error(); const b = Buffer.from(await r.arrayBuffer()); if (b.length > 5e6) throw new Error(); return { b, url: r.url }; }, essais = [];
  try { const { b, url } = await lire(u.href); for (const m of b.toString('utf8').matchAll(/<link\b[^>]*>/gi)) { const rel = /rel=["']?([^"'>]*)/i.exec(m[0])?.[1] || '', href = /href=["']?([^"'\s>]+)/i.exec(m[0])?.[1]; if (href && /icon/i.test(rel) && !/mask/i.test(rel) && !/\.svg/i.test(href)) essais.push([/apple/i.test(rel) ? 999 : Number(/sizes=["']?(\d+)/i.exec(m[0])?.[1] || 1), new URL(href.replace(/&amp;/g, '&'), url).href]); } } catch { /* on tente les adresses habituelles */ }
  essais.sort((a, b) => b[0] - a[0]); for (const x of [...essais.map(e => e[1]), new URL('/apple-touch-icon.png', u).href, new URL('/favicon.ico', u).href].slice(0, 8)) try { const { b } = await lire(x); let i = nativeImage.createFromBuffer(b); if (i.isEmpty()) { const g = icoPng(b); if (g) i = nativeImage.createFromBuffer(g); } if (!i.isEmpty()) return petit(i); } catch { /* suivante */ }
  throw new Error('Pas de logo trouvé sur ce site. Tu peux choisir une image.');
}
function icoPng(b) { if (b.length < 22 || b.readUInt32LE(0) !== 0x10000) return null; let m = null; for (let i = 0; i < b.readUInt16LE(4) && 22 + i * 16 <= b.length; i++) { const o = 6 + i * 16, s = b.readUInt32LE(o + 8), d = b.readUInt32LE(o + 12); if (b.subarray(d, d + 4).toString('hex') === '89504e47' && (!m || s > m.length)) m = b.subarray(d, d + s); } return m; }

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (fen) { if (fen.isMinimized()) fen.restore(); fen.focus(); } });
  app.commandLine.appendSwitch('lang', 'fr'); app.setAppUserModelId('app.aurum.bureau');
  app.whenReady().then(() => {
    try { conf = JSON.parse(fs.readFileSync(confChemin(), 'utf8')); } catch { conf = {}; }
    nuage = new Nuage({ change: e => dire('nuage', e), confirme: rev => garder({ revConfirmee: rev }) }); cours = new Cours({ aller: (u, o) => net.fetch(u, o), donnees: () => D, change: pousser }); maj = new Maj(e => dire('maj', e));
    session.defaultSession.setPermissionRequestHandler((_, __, ok) => ok(false));
    ipcMain.handle('aurum', async (e, nom, ...x) => { try { if (e.senderFrame !== fen.webContents.mainFrame || !Object.hasOwn(F, nom)) throw new Error('Demande refusée.'); return { ok: await F[nom](...x) }; } catch (err) { return { erreur: err.code === 'ENOSPC' ? 'Le disque est plein : rien n’a été enregistré.' : err.code ? `Le fichier ne se laisse pas écrire ou lire (${err.code}). Rien n’a été perdu, réessaie.` : err.message }; } });
    Menu.setApplicationMenu(null);
    fen = new BrowserWindow({ width: 1440, height: 900, minWidth: 1080, minHeight: 680, ...(conf.fenetre || {}), show: false, title: 'Aurum', backgroundColor: '#f3f6fb', icon: path.join(__dirname, '../../construction/icon.png'), titleBarStyle: 'hidden', titleBarOverlay: { color: '#f3f6fb', symbolColor: '#0e1a2f', height: 36 }, webPreferences: { preload: path.join(__dirname, '../preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false } });
    if (conf.plein) fen.maximize();
    fen.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); fen.webContents.on('will-navigate', e => e.preventDefault());
    fen.once('ready-to-show', () => fen.show()); fen.on('close', () => { try { garder({ plein: fen.isMaximized(), ...(fen.isMaximized() ? {} : { fenetre: { width: fen.getSize()[0], height: fen.getSize()[1] } }) }); } catch { /* on ferme quand même */ } });
    fen.loadFile(path.join(__dirname, '../ecran/index.html'));
    setInterval(() => { if (!D) return; try { const e = D.ecritures, r = D.rev, n = D.reunirCopies(CONFLIT), appris = D.synchroniser(); if (D.ecritures !== e) nuage.aEcrit(D.rev); else if (D.rev !== r) nuage.recu(D.rev); if (appris || n) { pousser(); dire('message', n ? 'Deux versions du fichier ont été réunies.' : 'Aurum a été mis à jour depuis un autre ordinateur.'); avertir(); } } catch (e) { if (e.deplace) verrouiller(); else if (!e.code) dire('message', e.message); } }, 5000);
    setInterval(() => D && cours.direct(D), 3e5); setInterval(() => D && cours.actualiser(D), 36e5);
    setTimeout(() => maj.verifier(), 3000); setInterval(() => maj.etat.etat !== 'dispo' && maj.verifier(), 216e5);
  });
  app.on('window-all-closed', () => app.quit());
}
