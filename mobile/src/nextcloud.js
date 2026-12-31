// Nextcloud, directement depuis le téléphone. Aurum n'a jamais le mot de passe du compte : Nextcloud lui donne un mot de passe à part, qu'on peut retirer à tout moment dans ses réglages de sécurité.
const CONFLIT = /\(conflicted copy |_conflict-|\(case clash from |\(copie en conflit|\(\d+\)\.aurum$/i;
const local = u => u.protocol === 'http:' && globalThis.natif?.essai?.() === true; // http seulement pour les essais, jamais dans l'appli publiée
function adresse(t) { // ce que l'on tape, ou ce que l'on colle depuis le navigateur
  let u; try { u = new URL(/^[a-z]+:\/\//i.test(t.trim()) ? t.trim() : 'https://' + t.trim()); } catch { throw new Error('Adresse incomprise. Exemple : nuage.exemple.fr'); }
  if (u.protocol !== 'https:' && !local(u)) throw new Error('L’adresse doit commencer par https:// pour que tes données soient protégées pendant le trajet.');
  if (!u.hostname.includes('.')) throw new Error('Adresse incomprise. Exemple : nuage.exemple.fr');
  return u.origin + u.pathname.replace(/\/(index\.php|apps|login|settings|remote\.php|s|f)(\/.*)?$/, '').replace(/\/+$/, '');
}
const sur = (l, serveur) => { const u = new URL(l); if (u.protocol !== 'https:' && !local(u)) throw new Error('Ton Nextcloud répond sans protection (http). Il doit être réglé en https.'); if (serveur && u.origin !== new URL(serveur).origin) throw new Error('Réponse inattendue de Nextcloud.'); return u.href; };
const texteXml = s => s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[\da-f]+);/gi, (_, c) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[c.toLowerCase()] ?? String.fromCodePoint(/^#x/i.test(c) ? parseInt(c.slice(2), 16) : +c.slice(1)));
const echapper = s => s.replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
const empreinte = h => { const t = h['oc-etag'] || h.etag; return t ? t.replace(/^W\//, '').replace(/-gzip"$/, '"') : null; }; // un serveur qui compresse ajoute « -gzip »
const erreur = (m, plus) => Object.assign(new Error(m), plus);
const refus = s => s === 401 ? erreur('Nextcloud a fermé l’accès de ce téléphone. Reconnecte-toi.', { acces: true }) : s === 404 ? erreur('Ton fichier n’est plus à cet endroit sur Nextcloud. Retrouve son nouvel emplacement.', { absent: true }) : s === 507 ? erreur('Ton Nextcloud est plein : rien ne peut y être envoyé.', {}) : erreur(s === 423 ? 'Le fichier est occupé sur Nextcloud.' : `Nextcloud a répondu une erreur (${s}).`, { plusTard: true, statut: s });

class Nextcloud {
  constructor(aller, { serveur, identifiant, motdepasse, qui }) { Object.assign(this, { aller, serveur, identifiant, qui }); this.cle = 'Basic ' + Buffer.from(`${identifiant}:${motdepasse}`, 'utf8').toString('base64'); }
  permis(url) { return sur(url, this.serveur); } refus(s) { return refus(s); } empreinte(h) { return empreinte(h); }
  // La vignette que Nextcloud sait faire tout seul : bien plus légère que la photo entière.
  apercu(chemin, l) { return `${this.serveur}/index.php/core/preview.png?file=${encodeURIComponent('/' + chemin)}&x=${l}&y=${l * 3}&a=1&forceIcon=0`; }
  demander(url, methode = 'GET', entetes = {}, corps) { return this.aller(sur(url, this.serveur), { methode, entetes: { Authorization: this.cle, ...entetes }, corps }); }

  // La connexion se fait dans le navigateur du téléphone. Aurum attend la réponse de Nextcloud.
  static async connecter(aller, tape, ouvrir, pause, continuer) {
    let serveur = adresse(tape), r; const poster = () => aller(`${serveur}/index.php/login/v2`, { methode: 'POST', entetes: { 'Content-Type': 'application/x-www-form-urlencoded' }, corps: '' }); try { r = await poster(); for (let n = 0; n < 3 && [301, 302, 307, 308].includes(r.statut) && r.entetes.location; n++) { serveur = adresse(new URL(r.entetes.location, serveur).href); r = await poster(); } } catch (e) { if (/https/.test(e.message)) throw e; throw new Error('Pas de réponse à cette adresse. Vérifie-la, et vérifie ta connexion à Internet.'); }
    let j; try { j = JSON.parse(r.corps); sur(j.login); sur(j.poll.endpoint); } catch (e) { if (/https/.test(e.message)) throw e; throw new Error(r.statut === 429 ? 'Nextcloud demande d’attendre un peu avant de réessayer.' : 'Il n’y a pas de Nextcloud à cette adresse.'); }
    ouvrir(j.login); const fin = Date.now() + 19 * 6e4; // la demande vaut vingt minutes
    while (Date.now() < fin) {
      await pause(); if (!continuer()) return null;
      try { const p = await aller(j.poll.endpoint, { methode: 'POST', entetes: { 'Content-Type': 'application/x-www-form-urlencoded' }, corps: 'token=' + encodeURIComponent(j.poll.token) }); if (p.statut === 200) { const x = JSON.parse(p.corps); sur(x.server); return { serveur: x.server.replace(/\/+$/, ''), identifiant: x.loginName, motdepasse: x.appPassword }; } } catch (e) { if (/https/.test(e.message)) throw e; /* réseau coupé pendant qu'on change d'appli : on redemande */ }
    }
    throw new Error('La connexion a pris trop de temps. Recommence.');
  }
  async moi() { const r = await this.demander(`${this.serveur}/ocs/v2.php/cloud/user?format=json`, 'GET', { 'OCS-APIRequest': 'true' }); if (r.statut !== 200) throw refus(r.statut); return this.qui = JSON.parse(r.corps).ocs.data.id; } // pas toujours le nom tapé pour se connecter
  get racine() { return `${this.serveur}/remote.php/dav/files/${encodeURIComponent(this.qui)}/`; }
  reponses(xml) { // liste des { url, chemin, dossier } d'une réponse WebDAV
    const base = new URL(this.racine).pathname; return [...xml.matchAll(/<(?:\w+:)?response\b[^>]*>([\s\S]*?)<\/(?:\w+:)?response>/g)].map(([, x]) => { const l = texteXml(/<(?:\w+:)?href>([^<]*)</.exec(x)?.[1] || ''), u = new URL(l, this.serveur); return { url: u.href, chemin: decodeURIComponent(u.pathname).slice(decodeURIComponent(base).length), dossier: /<(?:\w+:)?collection\b/.test(x) }; });
  }
  async fichiers() { // tous les fichiers Aurum de ce compte, les copies en conflit mises à part
    let l; const r = await this.demander(`${this.serveur}/remote.php/dav/`, 'SEARCH', { 'Content-Type': 'text/xml' }, `<?xml version="1.0" encoding="UTF-8"?><d:searchrequest xmlns:d="DAV:"><d:basicsearch><d:select><d:prop><d:displayname/><d:resourcetype/></d:prop></d:select><d:from><d:scope><d:href>/files/${echapper(encodeURIComponent(this.qui))}</d:href><d:depth>infinity</d:depth></d:scope></d:from><d:where><d:like><d:prop><d:displayname/></d:prop><d:literal>%.aurum</d:literal></d:like></d:where><d:orderby/><d:limit><d:nresults>100</d:nresults></d:limit></d:basicsearch></d:searchrequest>`);
    if (r.statut === 401) throw refus(401); if (r.statut === 207) l = this.reponses(r.corps); else l = await this.parcourir();
    return l.filter(x => !x.dossier && /\.aurum$/i.test(x.chemin) && !CONFLIT.test(x.chemin)).sort((a, b) => a.chemin.split('/').length - b.chemin.split('/').length || a.chemin.localeCompare(b.chemin, 'fr'));
  }
  async parcourir() { // si la recherche n'existe pas sur ce serveur : dossier par dossier, sans aller trop loin
    const l = [], file = [this.racine], vus = new Set(file); for (let n = 0; file.length && n < 150; n++) { const u = file.shift(), r = await this.demander(u, 'PROPFIND', { Depth: '1', 'Content-Type': 'text/xml' }, '<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:resourcetype/></d:prop></d:propfind>'); if (r.statut !== 207) { if (n) continue; throw refus(r.statut); } for (const x of this.reponses(r.corps)) if (!vus.has(x.url)) { vus.add(x.url); l.push(x); if (x.dossier) file.push(x.url); } } return l;
  }
  // Rend null si rien n'a changé depuis cette empreinte.
  async lire(url, connue) { const r = await this.demander(url, 'GET', { 'Accept-Encoding': 'identity', ...(connue ? { 'If-None-Match': connue } : {}) }); if (r.statut === 304) return null; if (r.statut !== 200) throw refus(r.statut); return { texte: r.corps, etag: empreinte(r.entetes) }; }
  // N'écrit que si le fichier est encore celui que l'on a lu. Rend false si un autre appareil est passé avant.
  async ecrire(url, texte, etag) { if (!etag) throw erreur('Nextcloud ne dit pas quelle version il a.', { plusTard: true }); const r = await this.demander(url, 'PUT', { 'Content-Type': 'application/octet-stream', 'If-Match': etag }, texte); if (r.statut === 412) return false; if (r.statut !== 204 && r.statut !== 201) /* 200 ou une redirection : rien n'a été écrit */ throw refus(r.statut); return { etag: empreinte(r.entetes) }; }
  async oublier() { await this.demander(`${this.serveur}/ocs/v2.php/core/apppassword`, 'DELETE', { 'OCS-APIRequest': 'true' }); } // retire ce téléphone de la liste des appareils
}

// Garde le fichier du téléphone et celui de Nextcloud pareils. Rien n'est jamais envoyé sans avoir d'abord réuni ce qui a changé là-bas.
class Synchro {
  // memoire : { url, etag, rev } gardé sur le téléphone, rev étant la dernière version commune. ici : le fichier local.
  constructor({ nuage, memoire, garder, ici, change, docs }) { Object.assign(this, { nuage, memoire, garder, ici, change, docs, etat: 'local', detail: '', quand: 0, avant: 0 }); }
  poser(etat, detail = '') { if (etat === this.etat && detail === this.detail) return; this.etat = etat; this.detail = detail; this.change(); }
  get attend() { if (this.docs?.attend) return true; try { return this.ici.rev() !== this.memoire().rev; } catch { return false; } }
  lancer() { this.encore = true; return this.tour ||= (async () => { try { while (this.encore) { this.encore = false; await this.passer(); } } finally { this.tour = null; } })(); }
  // Le fichier Aurum d'abord, puis les documents : un changement de comptes passe entre deux documents.
  async finir(change) { if (!this.docs?.attend) return this.poser('ajour'); this.poser('envoi'); const neuf = () => { try { return this.ici.rev() !== this.memoire().rev; } catch { return false; } }, souci = await this.docs.vider(() => !change() && !neuf()); if (change()) return; if (neuf()) { this.encore = true; return; } this.poser(this.docs.attend ? 'attente' : 'ajour', souci); }
  async passer() {
    const N = this.nuage(), m = this.memoire(), change = () => { const autre = this.memoire() !== m; if (autre) this.encore = true; return autre || this.nuage() !== N; }; if (!N || !m?.url) return; // un autre fichier choisi entre-temps : ce tour ne vaut plus rien
    try {
      if (this.attend) this.poser('envoi');
      for (let n = 0; n < 6; n++) {
        let sain = true; try { this.ici.rev(); } catch (e) { sain = !!e.recent; } const x = await N.lire(m.url, sain ? m.etag : null); /* abîmé ici : on le reprend en entier */ if (change()) return;
        if (x) { if (!this.ici.recevoir(x.texte)) { this.quand = Date.now(); return this.poser('attente', 'Ton ordinateur a changé des choses. Ouvre Aurum avec ton mot de passe pour réunir les deux.'); } m.etag = x.etag; m.rev = this.ici.revDe(x.texte); this.garder(); }
        this.quand = Date.now(); const { texte, rev } = this.ici.lire(); if (rev === m.rev) return await this.finir(change);
        this.poser('envoi'); const e = await N.ecrire(m.url, texte, m.etag); if (change()) return; if (!e) { m.etag = null; continue; } // quelqu'un est passé avant : on relit et on réunit
        m.etag = e.etag; m.rev = rev; this.garder(); if (this.ici.rev() === rev) return await this.finir(change);
      }
      this.poser('attente', 'Un autre appareil écrit en même temps. Aurum réessaie tout seul.');
    } catch (e) { if (change()) return; if (e.reseau || e.plusTard) this.poser(this.attend ? 'attente' : 'local', e.reseau ? '' : e.message); else this.poser('erreur', e.message); }
  }
}
module.exports = { Nextcloud, Synchro, adresse, CONFLIT };
