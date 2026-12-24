// La mémoire d'Aurum : lit, contrôle, enregistre, fusionne et annule. Une seule instance par fichier ouvert.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const coffre = require('./coffre'), K = require('../commun/calcul');

const COLLECTIONS = ['banques', 'comptes', 'releves', 'projets', 'depenses', 'biens', 'frais', 'documents', 'acces', 'reglages', 'cours', 'journal'];
const ZONE = { banques: 'comptes', comptes: 'comptes', releves: 'comptes', projets: 'projets', depenses: 'projets', biens: 'immobilier', frais: 'immobilier', documents: 'immobilier' };
const ROLES = {
  admin: { nom: 'Administrateur', admin: true, droits: { tableau: 1, comptes: 2, projets: 2, immobilier: 2, ia: 1 } },
  comptable: { nom: 'Comptable', droits: { tableau: 1, comptes: 1, projets: 1, immobilier: 1, ia: 0 } },
  ia: { nom: 'IA', droits: { tableau: 1, comptes: 2, projets: 2, immobilier: 2, ia: 1 } },
  lecture: { nom: 'Lecture seule', droits: { tableau: 1, comptes: 1, projets: 0, immobilier: 0, ia: 0 } },
  perso: { nom: 'Sur mesure', droits: { tableau: 1, comptes: 0, projets: 0, immobilier: 0, ia: 0 } } };
const LIENS = [['comptes', 'banque', 'banques'], ['releves', 'compte', 'comptes'], ['depenses', 'projet', 'projets'], ['frais', 'bien', 'biens'], ['documents', 'bien', 'biens']];
const nouvelId = () => crypto.randomBytes(8).toString('hex');
const vide = () => Object.fromEntries(COLLECTIONS.map(c => [c, {}]));

const texte = (max, oblige) => v => (v === undefined || v === '') && !oblige ? undefined : typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : erreur(`texte ${oblige ? 'obligatoire' : 'trop long'}`);
const nombre = (min, max, oblige) => v => (v === undefined || v === null || v === '') && !oblige ? undefined : typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : erreur('nombre attendu ou hors limite');
const parmi = (l, d) => v => v === undefined && d !== undefined ? d : l.includes(v) ? v : erreur(`« ${v} » n’est pas prévu`);
const date = oblige => v => (v === undefined || v === '') && !oblige ? undefined : K.estDate(v) && v >= '1900-01-01' && v <= '2200-01-01' ? v : erreur('date invalide');
function erreur(m) { throw new Error(m); }
const CODES = [...Object.keys(K.MONNAIES), ...Object.keys(K.CRYPTOS)], G = 1e12;
const image = v => v === undefined || v === '' ? undefined : typeof v === 'string' && v.length < 4e5 && /^data:image\/(png|jpeg|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : erreur('image refusée');
const FORME = {
  banques: { nom: texte(60, 1), couleur: v => v === undefined ? '#1f63e0' : /^#[0-9a-f]{6}$/i.test(v) ? v : erreur('couleur invalide'), logo: image, site: texte(200) },
  comptes: { banque: texte(40, 1), nom: texte(80, 1), type: parmi(Object.keys(K.TYPES), 'courant'), devise: parmi(CODES, 'EUR'), taux: nombre(0, 100), investi: nombre(0, G), investiDevise: v => v === undefined ? undefined : parmi(Object.keys(K.MONNAIES))(v), note: texte(2000), ferme: date() },
  releves: { compte: texte(40, 1), date: date(1), montant: nombre(-G, G, 1) },
  projets: { nom: texte(80, 1), budget: nombre(0, G), devise: parmi(Object.keys(K.MONNAIES), 'EUR'), note: texte(4000) },
  depenses: { projet: texte(40, 1), libelle: texte(120, 1), montant: nombre(-G, G, 1), date: date(), payee: v => !!v },
  biens: { nom: texte(80, 1), type: parmi(['appartement', 'maison', 'immeuble', 'terrain', 'parking', 'autre'], 'appartement'), adresse: texte(300), dateAchat: date(), prix: nombre(0, G), devise: parmi(Object.keys(K.MONNAIES), 'EUR'), note: texte(4000) },
  frais: { bien: texte(40, 1), libelle: texte(120, 1), montant: nombre(-G, G, 1), date: date() },
  documents: { bien: texte(40, 1), nom: texte(200, 1), fichier: texte(400, 1), taille: nombre(0, G), date: date(1) },
  acces: { nom: texte(40, 1), role: parmi(Object.keys(ROLES)), droits: v => { const r = {}; for (const [k, max] of [['tableau', 1], ['comptes', 2], ['projets', 2], ['immobilier', 2], ['ia', 1]]) r[k] = Number.isInteger(v?.[k]) && v[k] >= 0 && v[k] <= max ? v[k] : 0; return r; } },
  reglages: { valeur: v => ['string', 'number', 'boolean'].includes(typeof v) && String(v).length < 500 ? v : erreur('réglage invalide') } };
const NOM = { banques: 'Banque', comptes: 'Compte', releves: 'Solde', projets: 'Projet', depenses: 'Dépense', biens: 'Bien', frais: 'Frais', documents: 'Document', acces: 'Accès', reglages: 'Réglage' };
function valider(c, v) {
  const f = FORME[c]; if (!f) erreur('collection inconnue'); const r = {};
  for (const k of Object.keys(f)) { let x; try { x = f[k](v[k]); } catch (e) { throw new Error(`${NOM[c]}, ${k} : ${e.message}.`); } if (x !== undefined) r[k] = x; }
  return r;
}

// Deux versions du même fichier : on garde, élément par élément, la plus récente.
const recent = (x, y) => !x ? y : !y ? x : x.m !== y.m ? (x.m > y.m ? x : y) : JSON.stringify(x) >= JSON.stringify(y) ? x : y;
function fusionner(a, z) { const r = vide(); for (const c of COLLECTIONS) for (const id of new Set([...Object.keys(a[c] || {}), ...Object.keys(z[c] || {})])) r[c][id] = recent(a[c]?.[id], z[c]?.[id]); return r; }
const memes = (a, z) => COLLECTIONS.every(c => { const x = a[c] || {}, y = z[c] || {}, k = Object.keys(x); return k.length === Object.keys(y).length && k.every(i => y[i] && x[i].m === y[i].m && JSON.stringify(x[i]) === JSON.stringify(y[i])); });

function remplacer(chemin, contenu) { // écrit à côté puis remplace d'un coup : une coupure ne laisse jamais un fichier à moitié écrit
  const tmp = path.join(path.dirname(chemin), `.~${path.basename(chemin)}.${process.pid}.tmp`), f = fs.openSync(tmp, 'w');
  try { fs.writeFileSync(f, contenu); fs.fsyncSync(f); } finally { fs.closeSync(f); }
  for (let i = 0; ; i++) { try { fs.renameSync(tmp, chemin); return; } catch (e) { if (i > 7 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) { fs.rmSync(tmp, { force: true }); throw e; } const fin = Date.now() + 40 * (i + 1); while (Date.now() < fin); } }
}

class Donnees {
  constructor(chemin, x, cle, contenu, options = {}) { Object.assign(this, { chemin, id: x.id, rev: x.rev, serrures: x.serrures, secours: x.secours, cle, sauvegardes: options.sauvegardes, horloge: options.horloge || Date.now }); this.d = { ...vide(), ...contenu }; this.direct = {}; this.dernierM = 0; }

  static async creer(chemin, { nom, motdepasse, reglages = {} }, options) {
    if (fs.existsSync(chemin)) throw new Error('Il y a déjà un fichier Aurum à cet endroit.');
    const cle = coffre.nouvelleCle(), secours = coffre.cleSecours(), acces = nouvelId(), m = Date.now();
    const D = new Donnees(chemin, { id: nouvelId(), rev: '', serrures: { [acces]: await coffre.emballer(cle, motdepasse) }, secours: await coffre.emballer(cle, secours) }, cle, {}, options);
    D.d.acces[acces] = { m, v: valider('acces', { nom, role: 'admin', droits: ROLES.admin.droits }) }; D.noms();
    for (const [k, v] of Object.entries({ devise1: 'EUR', devise2: 'USD', ...reglages })) D.d.reglages[k] = { m, v: valider('reglages', { valeur: v }) };
    D.enregistrer(); return { D, acces, secours };
  }
  static entete(chemin) { return coffre.entete(fs.readFileSync(chemin, 'utf8')); }
  static async ouvrir(chemin, acces, motdepasse, options) { const x = Donnees.entete(chemin), s = x.serrures[acces]; const cle = s && !s.sup && await coffre.deballer(s, motdepasse); return cle ? Donnees.avecCle(chemin, x, cle, options) : null; }
  static avecCle(chemin, x, cle, options) { return new Donnees(chemin, x, cle, coffre.lire(x, cle), options); }
  static async secourir(chemin, secours, options) { const x = Donnees.entete(chemin), cle = await coffre.deballer(x.secours, coffre.lireSecours(secours)); return cle ? Donnees.avecCle(chemin, x, cle, options) : null; }

  maintenant() { return this.dernierM = Math.max(this.horloge(), this.dernierM + 1); }
  lire(c, id) { return this.d[c][id] && !this.d[c][id].sup ? this.d[c][id].v : undefined; }
  liste(c) { const r = {}; for (const [k, x] of Object.entries(this.d[c])) if (!x.sup) r[k] = x.v; return r; }
  reglage(k, defaut) { return this.lire('reglages', k)?.valeur ?? defaut; }
  noms() { for (const [k, s] of Object.entries(this.serrures)) { const a = this.lire('acces', k); if (a) s.nom = a.nom; else if (!s.sup) this.serrures[k] = { m: this.maintenant(), sup: 1 }; } } // le nom reste lisible sur l'écran d'ouverture

  absorber(x) { // réunit une autre version du même fichier ; renvoie vrai si elle nous a appris quelque chose
    if (x.id !== this.id) return false; const autre = { ...vide(), ...coffre.lire(x, this.cle) }, f = fusionner(this.d, autre), appris = !memes(f, this.d);
    this.d = f; for (const k of Object.keys(x.serrures)) this.serrures[k] = recent(this.serrures[k], x.serrures[k]); this.secours = recent(this.secours, x.secours);
    for (const c of COLLECTIONS) for (const e of Object.values(this.d[c])) if (e.m > this.dernierM) this.dernierM = Math.min(e.m, this.horloge() + 6e4);
    this.nettoyer(); return appris;
  }
  nettoyer() { // un compte supprimé sur un ordinateur pendant qu'on lui ajoutait un solde sur l'autre : le solde orphelin part aussi
    for (let n = 1; n;) { n = 0; for (const [c, k, vers] of LIENS) for (const [id, x] of Object.entries(this.liste(c))) if (!this.lire(vers, x[k])) { this.d[c][id] = { m: this.maintenant(), sup: 1 }; n++; } }
  }
  relire() { // le fichier a-t-il changé sur le disque (autre ordinateur) ?
    let x; try { x = Donnees.entete(this.chemin); } catch (e) { if (e.code === 'ENOENT') return false; throw e; }
    if (x.rev === this.rev) return false; if (x.id !== this.id) throw new Error('Un autre fichier Aurum a pris la place du tien. Rien n’a été enregistré par-dessus.');
    const appris = this.absorber(x); this.rev = x.rev; return appris;
  }
  reunirCopies(motif) { // copies créées par Nextcloud quand deux ordinateurs ont écrit en même temps
    const dir = path.dirname(this.chemin), base = path.basename(this.chemin, '.aurum'); let n = 0;
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.aurum') || f === path.basename(this.chemin) || !f.startsWith(base) || !motif.test(f)) continue;
      const p = path.join(dir, f); try { const x = Donnees.entete(p); if (x.id !== this.id) continue; this.absorber(x); this.enregistrer(); if (this.sauvegardes) { fs.mkdirSync(this.sauvegardes, { recursive: true }); fs.copyFileSync(p, path.join(this.sauvegardes, `copie-${Date.now()}.aurum`)); } fs.rmSync(p); n++; } catch { /* illisible : on la laisse en place */ }
    }
    return n;
  }
  enregistrer() {
    if (fs.existsSync(this.chemin)) this.relire();
    const j = Object.entries(this.d.journal).sort((a, z) => z[1].m - a[1].m); for (const [k] of j.slice(150)) delete this.d.journal[k];
    this.noms(); const rev = nouvelId(), t = coffre.ecrire({ id: this.id, rev, serrures: this.serrures, secours: this.secours }, this.cle, this.d);
    remplacer(this.chemin, t); this.rev = rev; this.sauver(t);
  }
  sauver(t) { // une copie par jour, trente jours, sur cet ordinateur
    if (!this.sauvegardes) return;
    try { fs.mkdirSync(this.sauvegardes, { recursive: true }); fs.writeFileSync(path.join(this.sauvegardes, `aurum-${K.jourLocal()}.aurum`), t); const l = fs.readdirSync(this.sauvegardes).filter(f => /^aurum-\d{4}-\d\d-\d\d\.aurum$/.test(f)).sort(); for (const f of l.slice(0, -30)) fs.rmSync(path.join(this.sauvegardes, f)); } catch { /* la sauvegarde ne doit jamais bloquer l'enregistrement */ }
  }

  // changements : [{ c, id, v }] ; v = null supprime. Tout passe ou rien ne passe.
  ecrire(changements, titre, par) {
    const avant = structuredClone(this.d), serrures = structuredClone(this.serrures), m = this.maintenant(), faits = [];
    try {
      for (const { c, id, v } of changements) {
        if (!COLLECTIONS.includes(c) || c === 'journal' || c === 'cours' || !/^[\w-]{1,80}$/.test(id)) erreur('Changement refusé.');
        faits.push({ c, id, a: this.lire(c, id) ?? null, b: v === null ? null : valider(c, v) });
        this.d[c][id] = v === null ? { m, sup: 1 } : { m, v: faits.at(-1).b };
      }
      this.controler(); if (titre) this.d.journal[nouvelId()] = { m, v: { date: new Date(this.horloge()).toISOString(), titre: String(titre).slice(0, 200), par: par || '', faits: faits.filter(f => f.c !== 'acces') } };
      this.enregistrer();
    } catch (e) { this.d = avant; this.serrures = serrures; throw e; }
  }
  controler() { // les liens entre éléments doivent tous exister, et il reste toujours un administrateur
    for (const [c, k, vers] of LIENS) for (const x of Object.values(this.liste(c))) if (!this.lire(vers, x[k])) erreur(`${NOM[c]} sans ${NOM[vers].toLowerCase()}.`);
    if (!Object.values(this.liste('acces')).some(a => a.role === 'admin')) erreur('Il faut garder au moins un administrateur.');
  }
  annuler(id, peut) {
    const j = this.lire('journal', id); if (!j || j.annule) erreur('Ce changement ne peut plus être annulé.');
    if (peut) for (const f of j.faits) peut(f.c);
    for (const f of j.faits) if (JSON.stringify(this.lire(f.c, f.id) ?? null) !== JSON.stringify(f.b)) erreur('Cet élément a été modifié depuis : annule d’abord le changement le plus récent.');
    if (!j.faits.length) erreur('Ce changement ne s’annule pas.');
    this.ecrire(j.faits.map(f => ({ c: f.c, id: f.id, v: f.a })), null); this.d.journal[id] = { m: this.maintenant(), v: { ...j, annule: true } }; this.enregistrer();
  }
  // Supprimer un élément supprime aussi ce qui en dépend.
  dependants(c, id) {
    const r = [{ c, id, v: null }], enfants = { banques: [['comptes', 'banque']], comptes: [['releves', 'compte']], projets: [['depenses', 'projet']], biens: [['frais', 'bien'], ['documents', 'bien']] }[c] || [];
    for (const [ec, k] of enfants) for (const [eid, x] of Object.entries(this.liste(ec))) if (x[k] === id) r.push(...this.dependants(ec, eid)); return r;
  }
  noterCours(date, valeurs, garder) { // garder : écrire sur le disque ; sinon seulement en mémoire (prix en direct)
    const v = { ...(this.lire('cours', date) || {}), ...valeurs }; this.d.cours[date] = { m: this.maintenant(), v }; if (garder) this.enregistrer();
  }
  async motDePasse(acces, mdp) { this.serrures[acces] = { ...await coffre.emballer(this.cle, mdp, this.maintenant()), nom: this.lire('acces', acces)?.nom }; }

  droits(acces) { const a = this.lire('acces', acces); if (!a) return null; const admin = a.role === 'admin'; return { id: acces, nom: a.nom, role: a.role, admin, droits: admin ? ROLES.admin.droits : a.droits }; }
  exiger(acces, c) { const a = this.droits(acces), z = ZONE[c]; if (!a || !(a.admin || (z && a.droits[z] === 2))) erreur('Ton accès ne permet pas cette modification.'); }
  // Ce que l'écran reçoit : uniquement ce que cet accès a le droit de voir.
  vue(acces) {
    const a = this.droits(acces); if (!a) return null; const v = { acces: a, reglages: { devise1: this.reglage('devise1', 'EUR'), devise2: this.reglage('devise2', 'USD') } };
    for (const [c, z] of Object.entries(ZONE)) v[c] = a.droits[z] ? this.liste(c) : {};
    const cours = this.liste('cours'), auj = K.jourLocal(), T = K.total(this.liste('comptes'), this.liste('releves'), cours, v.reglages.devise1, auj);
    if (a.droits.tableau) v.tableau = { serie: T.serie, incomplet: T.manque.length, tendance: K.tendance(T.serie, Object.values(this.liste('releves')).map(r => r.date), auj) };
    v.cours = a.droits.comptes || a.droits.projets || a.droits.immobilier || a.droits.tableau ? cours : {}; v.valeurs = a.droits.comptes ? T.parCompte : {};
    if (a.admin) v.tousAcces = this.liste('acces'); if (a.admin || a.droits.ia) v.journal = Object.entries(this.liste('journal')).map(([id, j]) => ({ id, m: this.d.journal[id].m, date: j.date, titre: j.titre, par: j.par, annule: !!j.annule, zones: [...new Set(j.faits.map(f => ZONE[f.c] || 'admin'))] })).filter(j => a.admin || j.zones.every(z => a.droits[z])).sort((x, y) => y.m - x.m).slice(0, 40);
    return v;
  }
}
module.exports = { Donnees, ROLES, ZONE, nouvelId, remplacer, valider };
