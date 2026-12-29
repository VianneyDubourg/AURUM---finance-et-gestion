const { app, BrowserWindow, ipcMain, dialog, shell, net, clipboard, nativeImage, Menu, session } = require('electron');
const fs = require('node:fs'), path = require('node:path');
if (process.env.AURUM_DOSSIER && !app.isPackaged) app.setPath('userData', process.env.AURUM_DOSSIER);
const { Donnees, deplace, ROLES, ZONE, FICHIERS, REVIENNENT, nouvelId, remplacer } = require('./donnees'), Cmd = require('./commandes'), { Nuage, dossiersNextcloud } = require('./nuage'), { Cours } = require('./cours'), Hello = require('./hello'), { Maj } = require('./maj'), Bil = require('./bilan'), Bail = require('./bail'), Rel = require('./releves'), Q = require('./quittance'), Loy = require('./loyers'), L = require('./etatlieux'), K = require('../commun/calcul');
const CONFLIT = /\(conflicted copy |_conflict-|\(case clash from |\(copie en conflit|\(\d+\)\.aurum$/i;
const OUVRABLES = /\.(pdf|png|jpe?g|gif|webp|bmp|tiff?|heic|txt|md|csv|docx?|xlsx?|pptx?|od[tsp]|rtf|eml|msg)$/i;

let lus = null; // relevés ouverts, en mémoire seulement
let fen, D = null, acces = null, nuage, cours, maj, conf = {}, essais = 0, attente = 0;
const confChemin = () => path.join(app.getPath('userData'), 'reglages.json'), sauvegardes = () => path.join(app.getPath('userData'), 'sauvegardes');
const garder = x => { Object.assign(conf, x); fs.mkdirSync(app.getPath('userData'), { recursive: true }); remplacer(confChemin(), JSON.stringify(conf, null, 1)); };
const dire = (nom, x) => fen && !fen.isDestroyed() && fen.webContents.send('aurum', nom, x);
const options = () => ({ sauvegardes: path.join(sauvegardes(), D?.id || 'attente') });
const docs = () => path.join(path.dirname(D.chemin), path.basename(D.chemin, '.aurum') + ' documents');
const moi = () => { const a = D && D.droits(acces); if (!a) throw new Error('Aurum est verrouillé.'); return a; };
const admin = () => { if (!moi().admin) throw new Error('Réservé à l’administrateur.'); };
const LOGOS = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '../logos/liste.json'), 'utf8')); } catch { return {}; } })(); // logos et couleurs rangés dans le logiciel à sa fabrication
const { logoDuSite, petit } = require('./logos');
const infos = () => ({ version: app.getVersion(), chemin: conf.chemin, nuage: nuage.etat, maj: maj.etat, cours: cours.info, roles: ROLES, logos: LOGOS });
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
  nuage.suivre(D.chemin, docs(), D.rev, conf.revConfirmee); cours.actualiser(D); setTimeout(avertir, 300); return { ...etat(), copies };
}
function verrouiller() { lus = null; D = null; acces = null; nuage.arreter(); dire('verrou', debut()); }
function debut() {
  const c = conf.chemin; const base = { infos: infos(), nextcloud: dossiersNextcloud()[0] || null };
  if (!c) return { ecran: 'premier', ...base };
  try { const x = Donnees.entete(c); return { ecran: 'verrou', chemin: c, dernier: conf.dernier, hello: Object.keys(conf.hello?.[x.id] || {}), acces: Object.entries(x.serrures).filter(([, s]) => !s.sup).map(([id, s]) => ({ id, nom: s.nom })), ...base }; }
  catch (e) { return { ecran: 'introuvable', chemin: c, sauvegardes: conf.idFichier && dossierIncertain(c) ? datesSauvegardes(conf.idFichier).slice(0, 30) : [], raison: e.code === 'ENOENT' ? deplace(c, conf.idFichier) ? 'Il a été déplacé depuis un autre ordinateur. Choisis son nouvel emplacement.' : 'Le fichier n’est plus à cet endroit.' : e.code ? 'Le fichier ne se laisse pas lire. Si Nextcloud ne l’a pas encore téléchargé, reconnecte-toi à Internet.' : e.message, recent: !!e.recent, ...base }; }
}
const chercherDossier = async defaut => { const r = await dialog.showOpenDialog(fen, { title: 'Où ranger tes données ?', defaultPath: defaut, properties: ['openDirectory', 'createDirectory'] }); return r.canceled ? null : r.filePaths[0]; };
const IMAGES = /\.(png|jpe?g|webp|gif|bmp|avif)$/i, vignettes = () => path.join(app.getPath('userData'), 'vignettes');
const dedans = (dir, p) => { const r = path.relative(dir, p); return !r || !(path.isAbsolute(r) || r === '..' || r.startsWith('..' + path.sep)); }; // sous Windows, un autre disque donne un chemin absolu
function fichierDoc(c, id) { const d = FICHIERS[c] && D?.lire(c, id); if (!d || !moi().droits[ZONE[c]] || !D.voit(acces, c, id)) throw new Error('Document introuvable.'); const p = path.resolve(docs(), d.fichier); if (!dedans(docs(), p)) throw new Error('Document introuvable.'); return p; }
const propre = s => s.replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/[. ]+$/, '').trim().slice(0, 80) || 'Sans nom';

// Un PDF fabriqué ici, dans une fenêtre cachée sans script ni accès à Internet.
async function enPdf(html, photos = {}) { // photos : les seules images qu'elle peut lire
  const f = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, javascript: false, partition: 'pdf' } }); const s = f.webContents.session; s.webRequest.onBeforeRequest((d, ok) => ok({ cancel: !/^(data|aurum-pdf):/.test(d.url) })); if (s.protocol.isProtocolHandled('aurum-pdf')) s.protocol.unhandle('aurum-pdf');
  s.protocol.handle('aurum-pdf', async r => { const i = r.url.split('/').pop(); return /^aurum-pdf:\/\/photo\//.test(r.url) ? Object.hasOwn(photos, i) ? new Response(await fs.promises.readFile(photos[i]), { headers: { 'content-type': 'image/jpeg' } }) : new Response('', { status: 404 }) : new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }); });
  try { await f.loadURL('aurum-pdf://page/'); return await f.webContents.printToPDF({ preferCSSPageSize: true, printBackground: true }); } finally { f.destroy(); }
}
// Un fichier rangé dans un dossier de location, ou avec un diagnostic : le papier est alors reçu. Un diagnostic a besoin de sa vraie date, on ne la devine pas.
function lePapier(c, bien, { sorte, dossier }) { const y = c === 'documents' && Object.hasOwn(K.PAPIERS, sorte) && K.PAPIERS[sorte]; if (!y || (y.groupe === 'logement') === !!dossier || (dossier && D.lire('dossiers', dossier)?.bien !== bien)) throw new Error('Ce dossier n’existe plus.'); const id = `${dossier || bien}_${sorte}`, x = D.lire('papiers', id); return { c: 'papiers', id, v: { bien, ...(dossier ? { dossier } : {}), sorte, ...x, sans: undefined, ...(dossier && !x?.recu ? { recu: K.jourLocal() } : {}) } }; }
let pdfEnCours = Promise.resolve(); const chacunSonTour = f => { const p = pdfEnCours.then(f, f); pdfEnCours = p.catch(() => {}); return p; }; // deux clics ne font jamais deux documents

// Une photo d'iPhone renommée en .jpg ne s'affiche pas : le début du fichier dit ce qu'il est vraiment.
function lisible(f) { const b = Buffer.alloc(16), h = fs.openSync(f, 'r'); try { fs.readSync(h, b, 0, 16, 0); } finally { fs.closeSync(h); } const t = b.toString('latin1'); return t.startsWith('\xff\xd8\xff') || t.startsWith('\x89PNG') || t.startsWith('GIF8') || t.startsWith('BM') || (t.startsWith('RIFF') && t.slice(8, 12) === 'WEBP') || /^....ftypavi[fs]/s.test(t); }
// Range un PDF fabriqué ici dans le coffre-fort du bien. S'il en remplace un, l'ancien prend le nouveau nom puis est remplacé : ouvert ailleurs, il refuse avant que rien ne change, et une simple majuscule corrigée ne l'efface pas.
function poserPdf(v, pdf, vieux, nom, base, date, par, plus = {}) {
  const fichier = `${propre(D.lire('biens', v.bien).nom)} ${v.bien.slice(0, 4)}/${base}`, p = path.join(docs(), fichier); fs.mkdirSync(path.dirname(p), { recursive: true }); let bouge = false;
  try { if (vieux && vieux !== p && fs.existsSync(vieux)) { fs.renameSync(vieux, p); bouge = true; } remplacer(p, pdf); }
  catch (e) { if (bouge) try { fs.renameSync(p, vieux); } catch { /* il reste sous son nouveau nom */ } if (['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw new Error('Le document est ouvert dans un autre logiciel. Ferme-le, puis réessaie.'); throw e; }
  D.ecrire([{ c: 'documents', id: v.id, v: { bien: v.bien, nom: `${nom}.pdf`, fichier, taille: pdf.length, date, empreinte: v.empreinte, ...plus } }], null, par);
}
async function poserBilan(bien, annee) {
  const a = moi(); D.exiger(acces, 'documents'); toucher('biens', bien); const E = D, v = Bil.preparer(D, bien, annee, K.jourLocal()), vieux = v.fait && fichierDoc('documents', v.id); if (v.vide) throw new Error(`Rien n’est noté pour ${annee} : ni loyer, ni recette, ni frais daté.`); if (v.fait?.pareil && fs.existsSync(vieux)) return v.id;
  const date = K.jourLocal(), pdf = await enPdf(Bil.page(v, date)); if (D !== E || !D.lire('biens', bien)) throw new Error('Aurum a été verrouillé, ou ce bien vient d’être supprimé.'); if (Bil.preparer(D, bien, annee, K.jourLocal()).empreinte !== v.empreinte) throw new Error('Un montant vient de changer. Réessaie.');
  const nom = Bil.nomFichier(v); poserPdf(v, pdf, vieux, nom, `${propre(nom)} ${bien.slice(0, 6)}.pdf`, date, a.nom); return v.id;
}
// Un brouillon s'ouvre dans le logiciel de mail et le PDF à joindre est montré. Rien ne part tout seul.
async function parMail(v, { sujet, corps }) { const p = fichierDoc('documents', v.id); if (!fs.existsSync(p)) throw new Error('Le fichier n’est plus dans le dossier. Refais-le.'); shell.showItemInFolder(p); await shell.openExternal(`mailto:${encodeURIComponent(v.mail || '').replace(/%40/g, '@')}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`); }

// L'import, plus les virements qui ressemblent à un loyer si cet accès gère l'immobilier.
function preparerReleves(lots, choix) {
  const r = Rel.preparer(D, lots, choix); if (moi().droits.immobilier !== 2 && !moi().admin) return r; const pris = r.apercus.map((a, i) => i).filter(i => choix[i]?.compte && !r.apercus[i].erreur && !r.apercus[i].besoin);
  Loy.trouver(D, pris.map(i => ({ compte: choix[i].compte, x: lots[i] }))).forEach((l, n) => { if (l.length) { r.changements.push(...l); const V = { ...D.liste('virements'), ...Object.fromEntries(l.filter(x => x.c === 'virements').map(x => [x.id, x.v])) }, a = new Set(K.attentes(V, D.liste('baux'), D.liste('recettes'), D.liste('biens'), K.jourLocal()).map(y => y.v)), q = l.filter(x => a.has(x.v)).length; if (q) r.apercus[pris[n]].loyers = q; } /* un loyer déjà noté à la main n'est plus à confirmer */ });
  const releves = D.liste('releves'), comptes = D.liste('comptes'); for (const m of r.changements) { const o = { releves, comptes }[m.c]; if (o) { if (m.v) o[m.id] = m.v; else delete o[m.id]; } }
  for (const i of pris.sort((a, b) => lots[a].ops.at(-1).d < lots[b].ops.at(-1).d ? -1 : 1)) { const k = choix[i].compte, v = Loy.chercheDans(D, k, comptes[k], releves, lots[i], r.apercus[i].solde); if (JSON.stringify(v.loyers) === JSON.stringify(comptes[k].loyers)) continue; comptes[k] = v; const m = r.changements.find(y => y.c === 'comptes' && y.id === k); if (m) m.v = v; else r.changements.push({ c: 'comptes', id: k, v }); }
  return r;
}

// Un PDF déjà signé est une preuve : il reste dans le coffre-fort quand un autre prend sa place.
const estSigne = d => / signé [0-9a-f]{4}\.pdf$/.test(d?.fichier || ''), mettreDeCote = (id, qui) => { const d = D.lire('documents', 'e_' + id); D.ecrire([{ c: 'documents', id: 'e_' + id, v: null }, { c: 'documents', id: nouvelId(), v: { ...d, nom: `Remplacé, ${d.nom}`.slice(0, 200), etat: undefined, empreinte: undefined } }], null, qui); };
const SITES = ['www.service-public.fr', 'www.service-public.gouv.fr', 'www.legifrance.gouv.fr', 'www.anil.org', 'www.visale.fr', 'github.com']; // les seuls liens de la documentation
const F = {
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

  ecrire: (l, titre) => { const a = moi(); for (const { c, id, v } of l) { D.exiger(acces, c); if (!/^[\w-]{1,80}$/.test(id)) throw new Error('Changement refusé.'); if (FICHIERS[c]) { const x = D.lire(c, id); if (v && x?.fichier !== v.fichier) throw new Error('Changement refusé.'); } } if (l.some(x => x.c === 'acces')) throw new Error('Changement refusé.'); D.ecrire(D.permettre(acces, l), titre, a.nom); if (l.some(x => ['comptes', 'reglages', 'projets', 'biens', 'releves'].includes(x.c))) cours.actualiser(D); return fait(); },
  supprimer: async (c, id, titre) => { const a = moi(); toucher(c, id); if (c === 'documents') { const d = D.lire(c, id), e = d && D.lire('etats', d.releve || D.lire('lieux', d.lieu || '')?.etat || ''); if (e?.fini) throw new Error('Cette photo fait partie d’un état des lieux terminé. Rouvre-le d’abord.'); } if (c === 'acces') throw new Error('Changement refusé.'); const E = D, l = D.dependants(c, id, acces), ici = new Set(l.map(x => x.c + x.id)), partis = []; let bloque = null;
    const gardes = new Set(Object.keys(FICHIERS).flatMap(q => Object.entries(D.liste(q)).filter(([k]) => !ici.has(q + k)).map(([, x]) => x.fichier)));
    for (const x of l.filter(y => FICHIERS[y.c])) { const d = E.lire(x.c, x.id), p = fichierDoc(x.c, x.id); try { if (!gardes.has(d.fichier) && fs.existsSync(p)) await shell.trashItem(p); for (const v of ['v', 'b', 'p']) fs.rmSync(path.join(vignettes(), `${x.id}${v}.jpg`), { force: true }); partis.push(x); } catch { bloque = d.nom; break; } if (D !== E) break; }
    if (bloque || D !== E) { if (partis.length) E.ecrire(partis, null, a.nom); if (D === E) { nuage.aEcrit(D.rev); pousser(); } throw new Error(bloque ? `« ${bloque} » ne peut pas aller à la corbeille. Ferme-le s’il est ouvert, puis réessaie.` : 'Aurum est verrouillé.'); }
    D.ecrire(l, titre, a.nom); return fait(); },
  annuler: id => { const a = moi(); if (!D.vue(acces).journal && D.lire('journal', id)?.par !== a.nom) throw new Error('Ton accès ne permet pas d’annuler ce changement.'); D.annuler(id, l => D.permettre(acces, l)); return fait(); },
  annulerDernier: () => { moi(); const k = D.miens.findLast(k => { const j = D.lire('journal', k); return j && !j.annule && j.faits.length; }); if (!k) throw new Error('Rien à annuler depuis l’ouverture. Les changements plus anciens sont dans Réglages, Fichier.'); const { titre } = D.lire('journal', k); try { D.annuler(k, l => D.permettre(acces, l)); } catch (e) { if (e.passer) D.miens = D.miens.filter(x => x !== k); throw e; } return { titre, etat: fait() }; },

  iaEtat: () => { if (!moi().droits.ia) throw new Error('Accès refusé.'); return { guide: Cmd.GUIDE, etat: Cmd.etat(D, acces) }; },
  iaVerifier: t => { if (!moi().droits.ia) throw new Error('Accès refusé.'); const r = Cmd.analyser(D, acces, t); return { lignes: r.lignes, nombre: r.changements.length }; },
  iaAppliquer: t => { const a = moi(); if (!a.droits.ia) throw new Error('Accès refusé.'); const r = Cmd.analyser(D, acces, t); if (r.lignes.some(l => !l.ok)) throw new Error('Une ligne est fausse : rien n’a été enregistré.'); if (!r.changements.length) throw new Error('Rien à changer.'); D.ecrire(r.changements, r.lignes.length > 1 ? `Accès IA : ${r.lignes.length} lignes` : `Accès IA : ${r.lignes[0].message}`, a.nom); cours.actualiser(D); return fait(); },

  accesEnregistrer: async (id, v, mdp, retires = []) => { /* retires : biens décochés ; ceux que cet accès avait créés perdent sa marque */ admin(); const neuf = !id; id ||= nouvelId(); if (neuf && !mdp) throw new Error('Choisis un mot de passe pour cet accès.'); if (mdp && mdp.length < 4) throw new Error('Le mot de passe doit avoir au moins 4 caractères.'); if (Object.entries(D.liste('acces')).some(([k, x]) => k !== id && K.simple(x.nom) === K.simple(v.nom || ''))) throw new Error('Ce nom est déjà pris.'); const E = D, s = mdp && await E.serrure(id, mdp); if (D !== E) throw new Error('Aurum est verrouillé.'); D.ecrire([{ c: 'acces', id, v }, ...retires.filter(b => D.lire('biens', b)?.par === id).map(b => ({ c: 'biens', id: b, v: { ...D.lire('biens', b), par: undefined } }))], null, null, s ? { serrures: { [id]: s } } : {}); return fait(); },
  accesSupprimer: id => { admin(); if (id === acces) throw new Error('Tu ne peux pas supprimer l’accès que tu utilises.'); D.ecrire([{ c: 'acces', id, v: null }], null); return fait(); },
  motDePasse: async (ancien, neuf) => { moi(); if (typeof neuf !== 'string' || neuf.length < 4) throw new Error('Le mot de passe doit avoir au moins 4 caractères.'); if (!await Donnees.ouvrir(D.chemin, acces, ancien, {})) throw new Error('Le mot de passe actuel n’est pas le bon.'); moi(); await D.motDePasse(acces, neuf); return fait(); },
  nouveauSecours: async () => { admin(); const s = await D.nouveauSecours(); if (D) fait(); return s; },

  fichiersChoisir: async photo => { moi(); const r = await dialog.showOpenDialog(fen, { title: photo ? 'Choisir des photos' : 'Ajouter des documents', ...(photo ? { filters: [{ name: 'Photos', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'] }] } : {}), properties: ['openFile', 'multiSelections'] }); return r.canceled ? null : r.filePaths; },
  // c : documents (d'un bien) ou pieces (d'un projet). quoi : { photo, frais, banniere }.
  fichiersAjouter: (c, parent, chemins, quoi = {}) => {
    const a = moi(), lien = FICHIERS[c], pc = lien + 's'; if (!lien) throw new Error('Changement refusé.'); toucher(pc, parent); const b = D.lire(pc, parent); if (!b) throw new Error('Cette fiche n’existe plus.'); if (quoi.frais && D.lire('frais', quoi.frais)?.bien !== parent) throw new Error('Ce frais n’existe plus.'); if (quoi.releve) { const e = c === 'documents' && D.lire('etats', quoi.releve); if (e?.bien !== parent) throw new Error('Cet état des lieux n’existe plus.'); if (e.fini) throw new Error('Cet état des lieux est terminé. Rouvre-le pour ajouter une photo.'); } const papier = quoi.papier && lePapier(c, parent, quoi.papier); if (quoi.lieu) { const e = c === 'documents' && D.lire('etats', D.lire('lieux', quoi.lieu)?.etat); if (e?.bien !== parent) throw new Error('Cette pièce n’existe plus.'); if (e.fini) throw new Error('Cet état des lieux est terminé. Rouvre-le pour ajouter une photo.'); }
    const sous = `${propre(b.nom)} ${parent.slice(0, 4)}`, dir = path.join(docs(), sous), l = [], copies = []; fs.mkdirSync(dir, { recursive: true });
    try { for (const x of chemins) { const s = fs.statSync(x); if (!s.isFile()) throw new Error('Ajoute des fichiers, pas un dossier.'); if (s.size > 200e6) throw new Error(`${path.basename(x)} dépasse 200 Mo.`); if (quoi.photo && !IMAGES.test(x)) throw new Error(`${path.basename(x)} ne peut pas s’afficher comme photo. ${/\.hei[cf]$/i.test(x) ? 'Enregistre-la en JPEG, ou range-la avec les documents. Sur iPhone : Réglages, Appareil photo, Formats, « Le plus compatible ».' : 'Range ce fichier avec les documents.'}`);
      if (quoi.photo && !lisible(x)) throw new Error(`${path.basename(x)} n’est pas une vraie photo JPEG ou PNG, ou elle est abîmée. Sur iPhone : Réglages, Appareil photo, Formats, « Le plus compatible », puis refais ou renvoie la photo.`);
      const e = path.extname(x), id = nouvelId(), f = `${propre(path.basename(x, e))} ${id.slice(0, 6)}${e}`; /* un nom unique : deux ordinateurs peuvent ajouter « Facture.pdf » le même jour */ fs.copyFileSync(x, path.join(dir, f), fs.constants.COPYFILE_EXCL); copies.push(path.join(dir, f)); l.push({ c, id, v: { [lien]: parent, nom: path.basename(x), fichier: `${sous}/${f}`, taille: s.size, date: K.jourLocal(), ...(quoi.photo || (quoi.frais && IMAGES.test(x)) ? { photo: true } : {}), ...(quoi.frais ? { frais: quoi.frais } : {}), ...(papier ? { papier: papier.id } : {}), ...(quoi.lieu ? { lieu: quoi.lieu } : {}), ...(quoi.releve ? { releve: quoi.releve } : {}), ...(quoi.element ? { element: String(quoi.element) } : {}) } }); }
      if (l.length) D.ecrire([...l, ...(papier ? [papier] : [])], null, a.nom); }
    catch (e) { for (const p of copies) fs.rmSync(p, { force: true }); throw e; } if (quoi.banniere && l.length) D.ecrire([{ c: pc, id: parent, v: { ...D.lire(pc, parent), banniere: l[0].id } }], `${b.nom} : bannière changée`, a.nom); return fait();
  },
  // Photo prise dans Aurum : rangée comme les autres, avec ce qu'elle montre et l'heure dans son nom.
  photoPrendre: (quoi, octets) => {
    moi(); D.exiger(acces, 'documents'); const l = quoi?.lieu && D.lire('lieux', quoi.lieu), e = D.lire('etats', l ? l.etat : quoi?.releve); if (!e) throw new Error('Cet état des lieux n’existe plus.'); const b = Buffer.from(octets || []); if (b.length < 1000 || b.length > 3e7) throw new Error('La photo n’a pas marché. Réessaie.');
    const d = fs.mkdtempSync(path.join(app.getPath('temp'), 'aurum-')), f = path.join(d, `${propre([l?.nom, quoi.element || 'ensemble'].filter(Boolean).join(', '))} ${new Date().toTimeString().slice(0, 8).replace(/:/g, '-')}.jpg`); try { fs.writeFileSync(f, b); return F.fichiersAjouter('documents', e.bien, [f], { photo: true, ...(l ? { lieu: quoi.lieu } : { releve: quoi.releve }), element: quoi.element }); } finally { fs.rmSync(d, { recursive: true, force: true }); }
  },
  signer: (id, role, nom, trace, place, vu) => { const a = moi(); toucher('etats', id); const v = L.preparer(D, id), e = D.lire('etats', id); if (v.fini) throw new Error('Cet état des lieux est déjà terminé.'); if (v.sorte === 'visite') throw new Error('Une visite ne se signe pas.'); if (v.manque.length) throw new Error('Il manque le nom ou une adresse : reviens à la première étape.'); if (v.signatures.filter(s => s.role === role).length > place) throw new Error('Cette signature est déjà enregistrée.'); if (vu !== v.contenu) throw new Error('Quelque chose a changé depuis la relecture. Relisez, puis signez.'); D.ecrire([{ c: 'etats', id, v: { ...e, signatures: [...(e.signatures || []), { role, nom: String(nom).trim(), trace, le: `${K.jourLocal()}T${new Date().toTimeString().slice(0, 5)}`, sur: v.contenu }], fige: JSON.stringify(L.dehors(D, id)) } }], null, a.nom); return fait(); },
  signatureOter: (id, une) => { const a = moi(); toucher('etats', id); const e = D.lire('etats', id); if (!e) throw new Error('Cet état des lieux n’existe plus.'); if (e.fini) throw new Error('Cet état des lieux est déjà terminé.'); let n = -1; const l = une ? (e.signatures || []).filter(s => s.role !== une.role || ++n !== une.q) : []; D.ecrire([{ c: 'etats', id, v: { ...e, signatures: l.length ? l : undefined, ...(l.length ? {} : { fige: undefined }) } }], null, a.nom); return fait(); },
  // Rouvrir efface les signatures, mais le PDF déjà signé reste dans le coffre-fort : c'est une preuve.
  lieuxRouvrir: id => { const a = moi(); toucher('etats', id); const e = D.lire('etats', id), d = D.lire('documents', 'e_' + id); if (!e) throw new Error('Cet état des lieux n’existe plus.'); D.ecrire([{ c: 'etats', id, v: { ...e, fini: undefined, signatures: undefined, fige: undefined } }], 'État des lieux rouvert', a.nom); if (estSigne(d)) mettreDeCote(id, a.nom); return fait(); },
  quittance: (bail, mois) => { moi(); D.exiger(acces, 'documents'); toucher('baux', bail); const v = Q.preparer(D, bail, mois, K.jourLocal()); return { ...v, absent: !!v.fait && !fs.existsSync(fichierDoc('documents', v.id)) }; },
  quittanceFaire: (bail, mois) => chacunSonTour(async () => {
    const a = moi(); D.exiger(acces, 'documents'); toucher('baux', bail); const E = D, v = Q.preparer(D, bail, mois, K.jourLocal()), vieux = v.fait && fichierDoc('documents', v.id); if (v.manque.length) throw new Error('Il manque le nom ou une adresse pour faire ce document.'); if (v.fait?.pareil && fs.existsSync(vieux)) return { id: v.id, etat: etat() };
    const date = K.jourLocal(), pdf = await enPdf(Q.page(v, date)); if (D !== E || !D.lire('baux', bail)) throw new Error('Aurum a été verrouillé, ou ce bail vient d’être supprimé.'); if (Q.preparer(D, bail, mois, K.jourLocal()).empreinte !== v.empreinte) throw new Error('Les paiements viennent de changer. Réessaie.');
    const nom = Q.nomFichier(v); poserPdf(v, pdf, vieux, nom, `${propre(nom)} ${bail.slice(0, 6)}${v.entier ? '' : ` ${Math.round(v.recu * 100)}`}.pdf`, date, a.nom); return { id: v.id, etat: fait() };
  }),
  // Le bilan d'une année. bilans : ceux de l'année passée, faits ou refaits tout seuls à l'ouverture si quelque chose a changé.
  bilan: (bien, annee) => { moi(); D.exiger(acces, 'documents'); toucher('biens', bien); const { vide, fait, id } = Bil.preparer(D, bien, String(annee), K.jourLocal()); return { vide, fait, id }; },
  bilanFaire: (bien, annee) => chacunSonTour(async () => { const id = await poserBilan(bien, String(annee)); return { id, etat: fait() }; }),
  bilans: () => chacunSonTour(async () => {
    const a = moi(), E = D, qui = acces, annee = String(+K.jourLocal().slice(0, 4) - 1); if (!a.admin && a.droits.immobilier !== 2) return null; const l = []; let neuf = false;
    for (const k of Object.keys(D.vue(acces).biens)) { if (D !== E || acces !== qui) return null; const v = Bil.preparer(D, k, annee, K.jourLocal()); if (v.vide) continue; if (!v.fait?.pareil) try { await poserBilan(k, annee); neuf = true; } catch { if (!v.fait) continue; /* ouvert ailleurs ou disque occupé : ce sera pour la prochaine ouverture */ } l.push(v.id); }
    return D !== E || acces !== qui || !l.length ? null : { annee, l, masque: D.reglage('bilan_vu_' + acces) === annee, ...(neuf ? { etat: fait() } : {}) }; }),
  // Le bail à imprimer. Refait seulement si quelque chose a changé.
  bailPapier: bail => { moi(); D.exiger(acces, 'documents'); toucher('baux', bail); const { fait, id } = Bail.preparer(D, bail, K.jourLocal()); return { id, fait, absent: !!fait && !fs.existsSync(fichierDoc('documents', id)) }; },
  bailPapierFaire: bail => chacunSonTour(async () => {
    const a = moi(); D.exiger(acces, 'documents'); toucher('baux', bail); const E = D, v = Bail.preparer(D, bail, K.jourLocal()), vieux = v.fait && fichierDoc('documents', v.id); if (v.bloque.length) throw new Error(v.bloque[0].t); if (v.fait?.pareil && fs.existsSync(vieux)) return { id: v.id, etat: etat() };
    const date = K.jourLocal(), pdf = await enPdf(Bail.page(v)); if (D !== E || !D.lire('baux', bail)) throw new Error('Aurum a été verrouillé, ou ce bail vient d’être supprimé.'); if (Bail.preparer(D, bail, K.jourLocal()).empreinte !== v.empreinte) throw new Error('Quelque chose vient de changer. Réessaie.');
    const nom = Bail.nomFichier(v); poserPdf({ ...v, bien: v.b.bien }, pdf, vieux, nom, `${propre(nom)} ${bail.slice(0, 6)}.pdf`, date, a.nom); return { id: v.id, etat: fait() };
  }),
  bilanVu: annee => { moi(); D.ecrire([{ c: 'reglages', id: 'bilan_vu_' + acces, v: { valeur: String(annee) } }], null); return fait(); },
  lieux: id => { moi(); D.exiger(acces, 'documents'); toucher('etats', id); const v = L.preparer(D, id); return { ...v, absent: !!v.fait && !fs.existsSync(fichierDoc('documents', v.id)) }; },
  lieuxFaire: id => chacunSonTour(async () => { // les photos et les textes d'un état des lieux signé ne changent plus : le même PDF ressort
    const a = moi(); D.exiger(acces, 'documents'); toucher('etats', id); const E = D, v = L.preparer(D, id), vieux = v.fait && fichierDoc('documents', v.id); if (!v.fini) throw new Error('Termine d’abord cet état des lieux.'); if (v.fait?.pareil && fs.existsSync(vieux)) return { id: v.id, etat: etat() }; if (v.signatures.some(s => !s.bon)) throw new Error(v.fait?.pareil ? 'Le PDF signé n’est pas encore sur cet ordinateur. Attends la fin de la synchronisation, puis réessaie.' : 'Quelque chose a changé depuis la signature. Rouvre l’état des lieux, puis faites signer à nouveau.'); if (v.manque.length) throw new Error('Il manque le nom ou une adresse pour faire ce document.');
    const reduites = Object.fromEntries(v.photos.map(i => { fichierDoc('documents', i); const p = path.join(vignettes(), `${i}p.jpg`); if (!fs.existsSync(p)) throw new Error('Une photo n’est pas encore sur cet ordinateur. Attends la fin de la synchronisation, puis réessaie.'); return [i, p]; }));
    const pdf = await enPdf(L.page(v, i => `aurum-pdf://photo/${i}`), reduites); if (D !== E || !D.lire('etats', id)) throw new Error('Aurum a été verrouillé, ou cet état des lieux vient d’être supprimé.'); const v2 = L.preparer(D, id); if (v2.empreinte !== v.empreinte || v2.contenu !== v.contenu) throw new Error('Cet état des lieux vient de changer. Réessaie.');
    const garde = estSigne(D.lire('documents', v.id)) && !v.fait.pareil; if (garde) mettreDeCote(id, a.nom); const nom = L.nomFichier(v); poserPdf(garde ? { ...v, fait: null } : v, pdf, garde ? null : vieux, nom, `${propre(nom)} ${id.slice(0, 6)}${v.signe ? ` signé ${v.empreinte.slice(0, 4)}` : ''}.pdf`, v.date, a.nom, { etat: id }); return { id: v.id, etat: fait() };
  }),
  lieuxMail: async id => { moi(); D.exiger(acces, 'documents'); toucher('etats', id); const v = L.preparer(D, id); if (!v.fait?.pareil) throw new Error('Fais d’abord le document.'); await parMail(v, L.lettre(v)); },
  quittanceMail: async (bail, mois) => { moi(); D.exiger(acces, 'documents'); toucher('baux', bail); const v = Q.preparer(D, bail, mois, K.jourLocal()); if (!v.mail) throw new Error('Le locataire n’a pas donné son accord pour recevoir ses quittances par mail. Note-le d’abord dans son bail.'); if (!v.fait?.pareil) throw new Error('Fais d’abord le document.'); await parMail(v, Q.lettre(v, v.bailleur)); },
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
    if (!r.changements.length) return { rien: true, etat: etat() }; D.ecrire(r.changements, r.titre, a.nom); lus = null; cours.actualiser(D); return { etat: fait() };
  },

  relanceMail: async (bail, sujet, corps) => { moi(); D.exiger(acces, 'relances'); D.synchroniser(); const r = D.vue(acces).enRetard.find(x => x.bail === bail), b = D.lire('baux', bail); if (!r) throw new Error('Il n’y a plus de retard sur ce bail.'); if (r.pause) throw new Error('Les relances de ce bail sont en pause.'); if (r.bloque) throw new Error(r.bloque === 'releve' ? 'Il manque un relevé pour être sûr que ce loyer n’est pas payé.' : 'Confirme d’abord les paiements trouvés.'); if (!b.mail) throw new Error('Note d’abord le mail du locataire dans son bail.'); const u = `mailto:${encodeURIComponent(b.mail).replace(/%40/g, '@')}?subject=${encodeURIComponent(String(sujet))}&body=${encodeURIComponent(String(corps).replace(/\r?\n/g, '\r\n'))}`; if (u.length > 2000) throw new Error('Ce texte est trop long pour s’ouvrir dans ton logiciel de mail. Utilise « Copier le texte ».'); await shell.openExternal(u); },
  loyersConfirmer: l => { const a = moi(); for (const c of ['recettes', 'virements', 'baux']) D.exiger(acces, c); D.synchroniser(); for (const x of l) toucher('virements', x.id); const r = Loy.confirmer(D, l); D.permettre(acces, r.changements); D.ecrire(r.changements, r.titre, a.nom); return { titre: r.titre, etat: fait() }; },
  loyerIgnorer: id => { const a = moi(); toucher('virements', id); const v = D.lire('virements', id); if (!v) throw new Error('Ce paiement n’existe plus.'); D.ecrire([{ c: 'virements', id, v: { ...v, ecarte: true } }], `Virement de ${K.format(v.montant, D.lire('biens', v.bien).devise)} mis de côté`, a.nom); return fait(); },

  logoImage: async () => { D.exiger(acces, 'banques'); const r = await dialog.showOpenDialog(fen, { title: 'Logo de la banque', filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'ico', 'bmp'] }], properties: ['openFile'] }); if (r.canceled) return null; const i = nativeImage.createFromPath(r.filePaths[0]); if (i.isEmpty()) throw new Error('Cette image ne se laisse pas lire.'); return petit(i).toDataURL(); },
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
  restaurer: date => { admin(); if (!K.estDate(date)) throw new Error('Date invalide.'); const x = Donnees.entete(path.join(D.sauvegardes, `aurum-${date}.aurum`)), S = Donnees.avecCle(D.chemin, x, D.cle, {}), l = []; for (const c of [...REVIENNENT, 'reglages']) { const a = D.liste(c), b = S.liste(c); for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[id]) !== JSON.stringify(b[id])) { if (['biens', 'projets'].includes(c) && !b[id] && Object.entries(FICHIERS).some(([q, lien]) => Object.values(D.liste(q)).some(y => y[lien] === id))) continue; l.push({ c, id, v: c === 'biens' && b[id] && D.d.biens[id] ? { ...b[id], par: D.d.biens[id].v?.par } : b[id] ?? null }); /* un accès retiré ne revient pas avec une sauvegarde */ } } if (!l.length) throw new Error('Cette sauvegarde est identique à tes données actuelles.'); D.ecrire(l, `Retour à la sauvegarde du ${K.dateLongue(date)}`, moi().nom); return fait(); },

  majVerifier: () => maj.verifier(), majInstaller: () => maj.installer(async () => { if (D) { D.enregistrer(); } }),
  majAuto: v => { moi(); garder({ majAuto: !!v }); maj.regler(!!v); return etat(); }, // pour cet ordinateur, pas dans le fichier
  majSite: () => shell.openExternal('https://github.com/VianneyDubourg/AURUM---finance-et-gestion/releases/latest'),
  aide: () => { moi(); const d = path.join(__dirname, '../aide'), sommaire = JSON.parse(fs.readFileSync(path.join(d, 'sommaire.json'), 'utf8')), textes = {}; for (const p of sommaire) for (const { id } of p.chapitres) try { textes[id] = fs.readFileSync(path.join(d, `${id}.md`), 'utf8').replace(/\r/g, ''); } catch { /* chapitre pas encore écrit */ } return { sommaire, textes }; },
  aideLien: async u => { moi(); const x = new URL(u); if (x.protocol !== 'https:' || !SITES.includes(x.hostname) || (x.hostname === 'github.com' && !x.pathname.startsWith('/VianneyDubourg/AURUM---finance-et-gestion/'))) throw new Error('Ce lien n’est pas prévu.'); await shell.openExternal(x.href); },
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
    nuage = new Nuage({ change: e => dire('nuage', e), confirme: rev => garder({ revConfirmee: rev }) }); cours = new Cours({ aller: (u, o) => net.fetch(u, o), donnees: () => D, change: pousser }); maj = new Maj(e => dire('maj', e), conf.majAuto);
    session.defaultSession.setPermissionRequestHandler((w, quoi, ok, d) => ok(quoi === 'media' && !!D && w === fen?.webContents && d.isMainFrame && d.mediaTypes?.length === 1 && d.mediaTypes[0] === 'video')); // la caméra seule, pour les photos d'un état des lieux ; jamais le micro
    ipcMain.handle('aurum', async (e, nom, ...x) => { try { if (e.senderFrame !== fen.webContents.mainFrame || !Object.hasOwn(F, nom)) throw new Error('Demande refusée.'); return { ok: await F[nom](...x) }; } catch (err) { if (err.recent) setImmediate(() => { const d = debut(); if (d.recent) D ? verrouiller() : dire('verrou', d); }); return { erreur: err.code === 'ENOSPC' ? 'Le disque est plein : rien n’a été enregistré.' : err.code ? `Le fichier ne se laisse pas écrire ou lire (${err.code}). Rien n’a été perdu, réessaie.` : err.message }; } });
    Menu.setApplicationMenu(null);
    fen = new BrowserWindow({ width: 1440, height: 900, minWidth: 760, minHeight: 560, ...(conf.fenetre || {}), show: false, title: 'Aurum', backgroundColor: '#f3f6fb', icon: path.join(__dirname, '../../construction/icon.png'), titleBarStyle: 'hidden', titleBarOverlay: { color: '#f3f6fb', symbolColor: '#0e1a2f', height: 36 }, webPreferences: { preload: path.join(__dirname, '../preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false } });
    if (conf.plein) fen.maximize();
    fen.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); fen.webContents.on('will-navigate', e => e.preventDefault());
    fen.once('ready-to-show', () => fen.show()); fen.on('close', () => { try { garder({ plein: fen.isMaximized(), ...(fen.isMaximized() ? {} : { fenetre: { width: fen.getSize()[0], height: fen.getSize()[1] } }) }); } catch { /* on ferme quand même */ } });
    fen.loadFile(path.join(__dirname, '../ecran/index.html'));
    let dernierAvis = ''; setInterval(() => { if (!D) return; try { const e = D.ecritures, r = D.rev, n = D.reunirCopies(CONFLIT), appris = D.synchroniser(); if (D.ecritures !== e) nuage.aEcrit(D.rev); else if (D.rev !== r) nuage.recu(D.rev); if (appris || n) { pousser(); dire('message', n ? 'Deux versions du fichier ont été réunies.' : 'Aurum a été mis à jour depuis un autre ordinateur.'); avertir(); } dernierAvis = ''; } catch (e) { if (e.deplace || e.recent) verrouiller(); else if (!e.code && dernierAvis !== e.message) dire('message', dernierAvis = e.message); /* une seule fois, pas en boucle */ } }, 5000);
    setInterval(() => D && cours.direct(D), 3e5); setInterval(() => D && cours.actualiser(D), 36e5);
    setTimeout(() => maj.verifier(), 3000); setInterval(() => (maj.etat.auto || maj.etat.etat !== 'dispo') && maj.verifier(), 216e5);
  });
  app.on('window-all-closed', () => app.quit());
}
