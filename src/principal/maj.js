// Mises à jour depuis les « Releases » GitHub du projet. auto : réglage de cet ordinateur, la version se télécharge seule et s'installe quand on ferme Aurum.
const { app } = require('electron');
class Maj {
  constructor(change, auto = false, u = app?.isPackaged ? require('electron-updater').autoUpdater : null) {
    this.change = change; this.u = u; this.etat = { etat: u ? 'inconnu' : 'inactif', version: null, progres: 0, auto: !!auto }; if (!u) return;
    u.autoDownload = false; u.autoInstallOnAppQuit = !!auto; u.logger = null;
    u.on('update-available', i => this.mettre({ etat: 'dispo', version: i.version })); u.on('update-not-available', () => this.mettre({ etat: 'ajour' })); u.on('download-progress', p => this.enCours && this.mettre({ etat: 'telechargement', progres: Math.round(p.percent) }));
    u.on('error', () => { if (this.etat.etat === 'installation') this.mettre({ etat: 'dispo', echec: true }); });
  }
  mettre(x) { Object.assign(this.etat, x); this.change(this.etat); }
  regler(auto) { this.mettre({ auto: !!auto }); if (!this.u) return; if (!this.enCours) this.u.autoInstallOnAppQuit = this.etat.auto; if (this.etat.auto) { if (this.etat.etat === 'dispo') this.charger(); else this.verifier(); } }
  async verifier() {
    if (!this.u || ['telechargement', 'prete', 'installation'].includes(this.etat.etat)) return this.etat; this.mettre({ etat: 'recherche', echec: false });
    try { await this.u.checkForUpdates(); } catch (e) { this.mettre({ etat: 'erreur', absente: !/net::ERR_|\b(429|5\d\d)\b/.test(e?.message) && (['ERR_UPDATER_CHANNEL_FILE_NOT_FOUND', 'ERR_UPDATER_NO_PUBLISHED_VERSIONS'].includes(e?.code) || /\b404\b|No published versions/i.test(e?.message)) }); }
    if (this.etat.auto && this.etat.etat === 'dispo') this.charger(); return this.etat;
  }
  charger() { // un seul téléchargement à la fois : qui en a besoin attend celui qui est en route
    return this.enCours ||= (async () => { this.mettre({ etat: 'telechargement', progres: 0, echec: false }); this.u.autoInstallOnAppQuit = true; /* sans quoi l'installation à la fermeture n'est pas préparée */ try { await this.u.downloadUpdate(); this.enCours = null; this.mettre({ etat: 'prete' }); } catch { this.enCours = null; this.mettre({ etat: 'dispo', echec: true }); } this.u.autoInstallOnAppQuit = this.etat.auto; })();
  }
  async installer(avant) {
    if (['dispo', 'telechargement'].includes(this.etat.etat)) await this.charger(); if (this.etat.etat !== 'prete') return this.etat;
    try { await avant(); } catch { /* chaque changement est déjà enregistré : un fichier occupé, ou trop récent pour cette version, n'empêche pas de la remplacer */ }
    this.mettre({ etat: 'installation' }); setImmediate(() => this.u.quitAndInstall(true, true)); return this.etat;
  }
}
module.exports = { Maj };
