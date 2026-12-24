// Mises à jour depuis les « Releases » GitHub du projet.
const { app } = require('electron');
class Maj {
  constructor(change) { this.change = change; this.etat = { etat: app.isPackaged ? 'inconnu' : 'inactif', version: null, progres: 0 }; if (!app.isPackaged) return;
    const { autoUpdater: u } = require('electron-updater'); this.u = u; u.autoDownload = false; u.autoInstallOnAppQuit = false; u.logger = null;
    u.on('update-available', i => this.mettre({ etat: 'dispo', version: i.version })); u.on('update-not-available', () => this.mettre({ etat: 'ajour' })); u.on('download-progress', p => this.mettre({ etat: 'telechargement', progres: Math.round(p.percent) })); u.on('error', () => {}); }
  mettre(x) { Object.assign(this.etat, x); this.change(this.etat); }
  async verifier() { if (!this.u || this.etat.etat === 'telechargement') return this.etat; this.mettre({ etat: 'recherche' }); try { await this.u.checkForUpdates(); } catch { this.mettre({ etat: 'erreur' }); } return this.etat; }
  async installer(avant) { if (this.etat.etat !== 'dispo') return this.etat; this.mettre({ etat: 'telechargement', progres: 0 }); try { await this.u.downloadUpdate(); await avant(); this.mettre({ etat: 'installation' }); setImmediate(() => this.u.quitAndInstall(true, true)); } catch { this.mettre({ etat: 'dispo', echec: true }); } return this.etat; }
}
module.exports = { Maj };
