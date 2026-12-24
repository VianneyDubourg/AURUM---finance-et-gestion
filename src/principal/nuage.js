// Demande au client Nextcloud installé sur l'ordinateur où en est notre fichier (même canal local que les pastilles de l'explorateur Windows).
// Nextcloud répond parfois « OK » juste après une écriture, avant de l'avoir vue : on ne dit « À jour » qu'après l'avoir vu travailler, ou après un délai.
const net = require('node:net'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const DELAI = 25e3;
const pareil = (a, b) => { const f = s => { const t = path.normalize(s).normalize('NFC'); return process.platform === 'win32' ? t.toLowerCase() : t; }; return f(a) === f(b); };
const dedans = (racine, f) => { const r = path.relative(racine, f); return !!r && !r.startsWith('..') && !path.isAbsolute(r); };
function canal() { if (process.platform === 'win32') return `\\\\.\\pipe\\nextcloud-${process.env.USERNAME || os.userInfo().username}`; if (process.platform === 'linux' && process.env.XDG_RUNTIME_DIR) return path.join(process.env.XDG_RUNTIME_DIR, 'Nextcloud', 'socket'); return null; }
function dossiersNextcloud(cfg = process.env.APPDATA && path.join(process.env.APPDATA, 'Nextcloud', 'nextcloud.cfg')) { try { return [...fs.readFileSync(cfg, 'utf8').matchAll(/^.*\\localPath=(.+)$/gm)].map(m => path.normalize(m[1].trim().replace(/^"|"$/g, ''))).filter(d => fs.existsSync(d)); } catch { return []; } }

class Nuage {
  constructor({ change, confirme = () => {}, adresse = canal(), racines = dossiersNextcloud(), delai = DELAI }) { Object.assign(this, { change, confirme, adresse, delai }); this.connues = new Set(racines); this.actives = new Set(); this.statuts = {}; this.etat = 'local'; }
  suivre(fichier, documents, rev, revConfirmee) { Object.assign(this, { fichier, documents, rev, revConfirmee, ecrit: 0, vuTravailler: false, statuts: {} }); if (!this.minuteur) { this.minuteur = setInterval(() => this.demander(), 4000); this.minuteur.unref?.(); } this.demander(); this.juger(); }
  arreter() { clearInterval(this.minuteur); this.minuteur = null; this.prise?.destroy(); this.prise = null; this.fichier = null; this.actives.clear(); }
  aEcrit(rev) { this.rev = rev; this.ecrit = Date.now(); this.vuTravailler = false; this.juger(); setTimeout(() => this.demander(), 600).unref?.(); }
  recu(rev) { this.rev = this.revConfirmee = rev; this.confirme(rev); this.juger(); } // cette version vient du nuage : elle y est forcément
  connecter() {
    if (this.prise || !this.adresse) return; const p = this.prise = net.connect(this.adresse); let reste = ''; p.setEncoding('utf8');
    p.on('connect', () => this.demander()); p.on('error', () => {}); p.on('close', () => { if (this.prise === p) this.prise = null; this.actives.clear(); this.statuts = {}; this.juger(); });
    p.on('data', d => { reste += d; const l = reste.split('\n'); reste = l.pop(); for (const x of l) this.lire(x.trim()); });
  }
  lire(l) {
    let m; if ((m = /^REGISTER_PATH:(.+)$/.exec(l))) { this.connues.add(m[1]); this.actives.add(m[1]); } else if ((m = /^UNREGISTER_PATH:(.+)$/.exec(l))) this.actives.delete(m[1]);
    else if ((m = /^STATUS:([^:]*):(.*)$/.exec(l)) && this.fichier) { const s = m[1].replace('+SWM', ''), q = pareil(m[2], this.fichier) ? 'f' : this.documents && pareil(m[2], this.documents) ? 'd' : null; if (!q) return; this.statuts[q] = s; if (s === 'SYNC') this.vuTravailler = true; }
    else return; this.juger();
  }
  demander() { if (!this.fichier) return; if (!this.prise) return this.connecter(); if (this.prise.connecting) return; this.prise.write(`RETRIEVE_FILE_STATUS:${this.fichier}\n`); if (this.documents && fs.existsSync(this.documents)) this.prise.write(`RETRIEVE_FOLDER_STATUS:${this.documents}\n`); this.juger(); }
  juger() {
    if (!this.fichier) return; const dansNuage = [...this.connues].some(r => dedans(r, this.fichier)), actif = [...this.actives].some(r => dedans(r, this.fichier)), { f, d } = this.statuts; let e;
    if (!dansNuage) e = 'local';
    else if (f === 'ERROR' || f === 'IGNORE' || d === 'ERROR') e = 'erreur';
    else if (actif && (f === 'SYNC' || d === 'SYNC')) e = 'envoi';
    else if (actif && f === 'OK' && (this.vuTravailler || Date.now() - this.ecrit > this.delai)) { e = 'ajour'; if (this.revConfirmee !== this.rev) { this.revConfirmee = this.rev; this.confirme(this.rev); } }
    else if (this.revConfirmee === this.rev) e = 'ajour';
    else e = actif ? 'envoi' : 'attente';
    if (e !== this.etat) { this.etat = e; this.change(e); }
  }
}
module.exports = { Nuage, dossiersNextcloud };
