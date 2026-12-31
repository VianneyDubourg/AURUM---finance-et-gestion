// Les documents et les photos : dans le dossier « … documents » à côté du fichier Aurum sur Nextcloud, comme sur l'ordinateur.
// Un fichier rangé ici part dès que possible, même après un arrêt de l'appli. Un fichier rangé ailleurs est pris quand on l'ouvre, puis gardé un moment.
const fs = require('node:fs'), path = require('node:path');
const DOCS = '/documents', INDEX = '/documents.json', PLACE = 3e8, ATTENTE = '/import'; let numero = 0;
const horsLigne = () => Object.assign(new Error('Ce fichier n’est pas encore sur ce téléphone. Connecte-toi à Internet pour l’ouvrir.'), { reseau: true });
class Documents {
  // file : ce qui attend, gardé sur le téléphone : [{ o: 'poser' ou 'oter', f, e }], e étant l'empreinte d'un PDF fabriqué. fiches : celles qui désignent un fichier, ou null si Aurum est verrouillé. envoyer et prendre : par le pont, d'un fichier à une adresse et retour.
  constructor({ nuage, adresse, file, garder, envoyer, prendre, fiches = () => [] }) { Object.assign(this, { nuage, adresse, file, garder, envoyer, prendre, fiches }); try { this.index = JSON.parse(fs.readFileSync(INDEX, 'utf8')); } catch { this.index = {}; } this.prises = new Map(); this.casse = ''; }
  get attend() { return this.file().length > 0; }
  de(p) { return path.relative(DOCS, p); }
  base() { const u = this.adresse(); if (!u) throw new Error('Connecte d’abord ton Nextcloud.'); return `${u.replace(/\.aurum$/i, '')}%20documents/`; }
  url(f) { const l = f.split('/'); if (l.some(x => !x || x === '.' || x === '..')) throw new Error('Document introuvable.'); return this.base() + l.map(encodeURIComponent).join('/'); }
  noter() { fs.writeFileSync(INDEX, JSON.stringify(this.index)); }
  sans(l) { return this.file().filter(x => !l.includes(x.f)); }

  // Ce que l'on a fait ici
  range(f, vieux, e) { delete this.index[f]; this.garder([...this.sans([f, vieux]), { o: 'poser', f, ...(e ? { e } : {}) }, ...(vieux ? [{ o: 'oter', f: vieux }] : [])]); }
  deranger(l) { this.garder(this.sans(l)); }
  jeter(p) { const f = this.de(p); fs.rmSync(p); delete this.index[f]; this.garder([...this.sans([f]), { o: 'oter', f }]); }

  // Envoie ce qui attend. Rend '' ou ce qui bloque ; ce qui passe est retiré de la file au fur et à mesure.
  async vider(encore) {
    const N = this.nuage(); let souci = ''; const fini = x => this.garder(this.file().filter(y => y !== x)); // s'il a été refait pendant l'envoi, il repart
    for (const x of [...this.file()]) {
      if (!encore() || this.nuage() !== N) return souci; if (!this.file().includes(x)) continue; const nom = x.f.split('/').pop();
      if (x.o === 'oter' || x.e) { const l = this.fiches(x.f); if (!l) continue; /* verrouillé : on ne sait pas, donc rien ne bouge */ if (x.o === 'oter' ? l.length : l.length && !l.some(d => d.empreinte === x.e)) { if (x.o === 'poser') { fs.rmSync(path.join(DOCS, x.f)); delete this.index[x.f]; this.noter(); } fini(x); continue; } } // un autre appareil l'a refait depuis : c'est le sien qui reste
      if (x.o === 'oter') { const r = await N.demander(this.url(x.f), 'DELETE'); if ([200, 204, 404].includes(r.statut)) fini(x); else if (r.statut === 401) throw N.refus(401); else souci ||= `« ${nom} » n’a pas pu être supprimé de Nextcloud (${r.statut}).`; continue; }
      const p = path.join(DOCS, x.f); if (!fs.existsSync(p)) { fini(x); continue; } let r; try { r = await this.envoyer(N, this.url(x.f), p); } catch (e) { if (e.reseau && this.file().includes(x)) this.garder([...this.file().filter(y => y !== x), x]); throw e; } // coupé : les autres passeront avant, la prochaine fois
      if ([404, 409].includes(r.statut)) { for (const d of [this.base(), this.url(x.f.split('/')[0]) + '/']) { const m = await N.demander(d, 'MKCOL'); if (![201, 405].includes(m.statut)) break; } r = await this.envoyer(N, this.url(x.f), p); } // premier document : les dossiers n'existent pas encore
      if ([201, 204].includes(r.statut)) { this.index[x.f] = { etag: N.empreinte(r.entetes), vu: Date.now(), taille: fs.statSync(p).size }; this.noter(); fini(x); } else if (r.statut === 401) throw N.refus(401);
      else souci ||= r.statut === 507 ? 'Ton Nextcloud est plein : des fichiers attendent sur ce téléphone.' : r.statut === 413 ? `« ${nom} » est trop gros pour ton Nextcloud.` : `« ${nom} » attend : Nextcloud a répondu une erreur (${r.statut}).`;
    }
    this.menage(); return souci;
  }

  // Ce qui vient de Nextcloud
  async existe(p) { const f = this.de(p); if (fs.existsSync(p)) return true; const N = this.nuage(); if (!N) return true; try { return (await N.demander(this.url(f), 'HEAD')).statut !== 404; } catch { return true; } } // sans réseau, on ne dit pas qu'il a disparu
  assurer(p, figee) { const f = this.de(p); if (this.prises.has(f)) return this.prises.get(f); const t = this.prendreUn(p, f, figee).finally(() => this.prises.delete(f)); this.prises.set(f, t); return t; }
  async prendreUn(p, f, figee) { // figee : une photo ne change jamais, inutile de demander si elle est à jour
    const ici = fs.existsSync(p), i = this.index[f] || {}; if (ici && (figee || this.file().some(x => x.f === f))) return p; const N = this.nuage(); let r; if (!N) { if (ici) return p; throw horsLigne(); }
    const u = this.url(f), neuf = `${ATTENTE}/pris${++numero}`, change = () => { try { return this.nuage() !== N || this.url(f) !== u; } catch { return true; } };
    try { r = await this.prendre(N, u, neuf, ici ? i.etag : null); } catch (e) { fs.rmSync(neuf); if (ici && !change()) return p; throw e.reseau ? horsLigne() : e; }
    if (change()) { fs.rmSync(neuf); throw new Error('Ouvre ce document à nouveau.'); } // déconnecté ou autre fichier entre-temps : rien ne reste ici
    if (this.file().some(x => x.f === f) || this.index[f]?.etag !== i.etag) { fs.rmSync(neuf); if (fs.existsSync(p)) return p; throw new Error('Ouvre ce document à nouveau.'); } // refait ici pendant ce temps
    if (r.statut === 200) { if (!fs.existsSync(neuf)) throw horsLigne(); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.renameSync(neuf, p); this.index[f] = { etag: N.empreinte(r.entetes), vu: Date.now(), taille: fs.statSync(p).size }; this.noter(); this.menage(f); return p; } fs.rmSync(neuf); if (ici) { this.index[f] = { ...i, vu: Date.now() }; this.noter(); return p; }
    throw r.statut === 404 ? new Error('Ce fichier n’est pas encore sur Nextcloud, ou il a été enlevé. S’il vient d’un autre appareil, attends la fin de son envoi.') : N.refus(r.statut);
  }
  menage(garde) { // au-delà de 300 Mo, les plus anciens s'en vont du téléphone ; ils restent sur Nextcloud
    let total = Object.values(this.index).reduce((t, x) => t + (x.taille || 0), 0); if (total <= PLACE) return; const la = new Set(this.file().map(x => x.f));
    for (const [f, x] of Object.entries(this.index).sort((a, b) => a[1].vu - b[1].vu)) { if (total <= PLACE * .8) break; if (la.has(f) || f === garde || this.prises.has(f)) continue; fs.rmSync(path.join(DOCS, f)); total -= x.taille || 0; delete this.index[f]; } this.noter();
  }
  oublier() { this.index = {}; for (const p of [DOCS, INDEX]) fs.rmSync(p); }
}
module.exports = { Documents, DOCS };
