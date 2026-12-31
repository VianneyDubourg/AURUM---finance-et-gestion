// Le lien avec les banques, en lecture seule, par Enable Banking. Chacun y crée son accès et importe sa propre clé : Aurum n'en contient aucune.
// Aucun mot de passe de banque ne passe ici, aucun IBAN n'est gardé. La clé reste sur cet ordinateur, chiffrée avec celle du fichier Aurum : sans ton mot de passe, elle ne se lit pas.
const crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path'), K = require('../commun/calcul'), Rel = require('./releves'), { remplacer } = require('./donnees');
const API = 'https://api.enablebanking.com', RETOUR = 'https://localhost:47615/aurum', JOUR = 864e5, PAUSE = 6 * 36e5; // plusieurs banques n'acceptent que quatre lectures par jour
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, FINI = ['EXPIRED_SESSION', 'CLOSED_SESSION', 'REVOKED_SESSION', 'SESSION_DOES_NOT_EXIST'];
const DITES = { REDIRECT_URI_NOT_ALLOWED: 'L’adresse de retour n’est pas celle de ton application Enable Banking. Copie celle d’Aurum, puis recommence.', ASPSP_RATE_LIMIT_EXCEEDED: 'Ta banque n’accepte que quelques lectures par jour. Réessaie dans quelques heures.', ASPSP_ERROR: 'Ta banque n’a pas répondu correctement. Réessaie plus tard.', WRONG_ASPSP_PROVIDED: 'Enable Banking ne connaît plus cette banque. Choisis-la à nouveau.', EXPIRED_AUTHORIZATION_CODE: 'C’était trop long : recommence la connexion.', WRONG_AUTHORIZATION_CODE: 'Cette adresse a déjà servi : recommence la connexion.', NO_ACCOUNTS_ADDED: 'Aucun compte n’est relié à ton application. Dans Enable Banking, utilise « Link accounts », puis recommence.' };
const erreur = (m, x) => Object.assign(new Error(m), x), net = s => String(s || '').replace(/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,}(?:\s?[A-Z0-9]{1,4})?\b/g, '').replace(/\d[\d\s]{6,}\d/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url'), monnaie = x => /^[A-Z]{3}$/.test(x || '') && x !== 'XXX' ? x : '';

function lireCle(texte) {
  let k; try { k = crypto.createPrivateKey(String(texte).trim()); } catch { throw erreur('Ce fichier n’est pas la clé d’Enable Banking. Choisis le fichier .pem téléchargé à la création de ton application.'); }
  if (k.asymmetricKeyType !== 'rsa') throw erreur('Cette clé n’est pas du bon type.'); return k.export({ type: 'pkcs8', format: 'pem' });
}
function jeton({ id, pem }, ici = Date.now()) { const t = Math.floor(ici / 1000), c = `${b64({ typ: 'JWT', alg: 'RS256', kid: id })}.${b64({ iss: 'enablebanking.com', aud: 'api.enablebanking.com', iat: t - 10, exp: t + 3000 })}`; return `${c}.${crypto.sign('RSA-SHA256', Buffer.from(c), pem).toString('base64url')}`; }

// Le solde comptable le plus récent, avec sa vraie date : il dit ce que les opérations passées doivent donner. Un autre (disponible, prévu, ancien) peut compter un découvert ou des paiements en attente : ferme reste faux, et tu confirmes.
function soldeDe(l, auj) {
  const v = (l || []).map(b => { const n = Number(b.balance_amount?.amount), d = String(b.reference_date || '').slice(0, 10); return { t: b.balance_type, n: b.credit_debit_indicator === 'DBIT' ? -Math.abs(n) : n, d: K.estDate(d) && d <= auj ? d : '', dev: monnaie(b.balance_amount?.currency) }; }).filter(b => b.n !== null && Number.isFinite(b.n)), rang = ['CLBD', 'ITBD', 'XPCD', 'ITAV', 'CLAV'], r = b => rang.includes(b.t) ? rang.indexOf(b.t) : 9;
  const tri = x => x.sort((a, b) => a.d === b.d ? r(a) - r(b) : a.d < b.d ? 1 : -1)[0], bon = tri(v.filter(b => ['CLBD', 'ITBD'].includes(b.t) && b.d && K.num(auj) - K.num(b.d) <= 4)); if (bon) return { ...bon, ferme: true };
  const x = tri(v.filter(b => !b.d || K.num(auj) - K.num(b.d) <= 4)) || tri(v); return x ? { ...x, d: x.d || auj, ferme: false } : null;
}
// Seules les opérations passées comptent : une ligne en attente peut encore changer, ou arriver deux fois.
function operations(l, auj) {
  const r = [], dev = new Set(); for (const o of l) {
    if (o.status !== 'BOOK') continue; const n = Math.abs(Number(o.transaction_amount?.amount)), d = [o.booking_date, o.value_date, o.transaction_date].map(x => String(x || '').slice(0, 10)).find(x => K.estDate(x) && x > '1990'); if (!Number.isFinite(n) || o.transaction_amount?.amount === '' || !d || !['CRDT', 'DBIT'].includes(o.credit_debit_indicator)) throw erreur('Une opération de ta banque ne se laisse pas lire. Rien n’a été enregistré.');
    const m = monnaie(o.transaction_amount.currency); if (m) dev.add(m); if (d > auj) continue; const entre = o.credit_debit_indicator === 'CRDT', texte = [].concat(o.remittance_information || []).filter(Boolean).join(' ');
    r.push({ d, m: entre ? n : -n, lib: [(entre ? o.debtor : o.creditor)?.name, texte || o.bank_transaction_code?.description].filter(Boolean).join(' ').slice(0, 200) });
  }
  return { ops: r.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0), dev: [...dev] };
}

class Lien {
  constructor({ aller, dossier, base, pause }) { this.pause = +pause || PAUSE; this.aller = aller; this.dossier = dossier; this.base = base || API; this.x = null; }
  // Un petit fichier par fichier Aurum, jamais dans Nextcloud.
  ouvrir(D) { this.D = D; this.x = { sessions: [] }; try { const j = JSON.parse(fs.readFileSync(this.fichier(), 'utf8')), d = crypto.createDecipheriv('aes-256-gcm', this.secret(), Buffer.from(j.iv, 'base64'), { authTagLength: 16 }); d.setAuthTag(Buffer.from(j.sceau, 'base64')); this.x = JSON.parse(Buffer.concat([d.update(Buffer.from(j.texte, 'base64')), d.final()])); } catch { /* pas encore de lien, ou un fichier d'un autre ordinateur */ } }
  fermer() { this.D = this.x = null; }
  fichier() { return path.join(this.dossier(), `banques-${crypto.createHash('sha256').update(this.D.id).digest('hex').slice(0, 16)}.json`); }
  secret() { return Buffer.from(crypto.hkdfSync('sha256', this.D.cle, this.D.id, 'aurum lien bancaire', 32)); }
  garder() { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', this.secret(), iv), t = Buffer.concat([c.update(JSON.stringify(this.x)), c.final()]); fs.mkdirSync(this.dossier(), { recursive: true }); remplacer(this.fichier(), JSON.stringify({ iv: iv.toString('base64'), sceau: c.getAuthTag().toString('base64'), texte: t.toString('base64') })); }
  // Ce que l'écran peut savoir : ni la clé, ni les identifiants de session.
  resume() { if (!this.x) return null; const { app, sessions, attente } = this.x; return { retour: RETOUR, app: app ? { id: app.id, actif: app.actif } : null, attente: attente && attente.jusque > Date.now() ? attente.banque.name : null, banques: sessions.map(s => ({ id: s.k, nom: s.banque.name, pays: s.banque.country, fin: s.fin, lu: s.lu || 0, erreur: s.erreur || '', expiree: !!s.expiree || s.fin < Date.now(), verifier: !!s.verifier, comptes: s.comptes.filter(c => c.compte).map(c => c.compte), cartes: s.cartes || 0 })) }; }

  async demander(chemin, { methode = 'GET', corps, app = this.x?.app } = {}) {
    if (!app) throw erreur('Importe d’abord ta clé Enable Banking.'); let r, j; try { r = await this.aller(this.base + chemin, { method: methode, headers: { authorization: 'Bearer ' + jeton(app), accept: 'application/json', ...(corps ? { 'content-type': 'application/json' } : {}) }, body: corps && JSON.stringify(corps), signal: AbortSignal.timeout(60000), cache: 'no-store', redirect: 'error' }); } catch { throw erreur('Pas de réponse d’Enable Banking. Vérifie ta connexion à Internet.', { reseau: true }); }
    try { j = await r.json(); } catch { j = null; } if (r.ok && j) return j; const c = typeof j?.error === 'string' ? j.error : '';
    if (FINI.includes(c)) throw erreur('Ton accord avec cette banque est terminé. Reconnecte-la.', { fini: true, c }); if (r.status === 429) throw erreur(DITES.ASPSP_RATE_LIMIT_EXCEEDED, { c: 'ASPSP_RATE_LIMIT_EXCEEDED' }); if (/not active/i.test(String(j?.message) + String(j?.detail))) throw erreur('Ton application Enable Banking n’est pas encore active. Relies-y tes comptes avec « Link accounts ».', { c });
    throw erreur(DITES[c] || (r.status === 401 || r.status === 403 ? 'Enable Banking refuse cette clé. Vérifie que l’identifiant est bien celui de ton application.' : `Enable Banking a refusé (${c || r.status}).`), { c, statut: r.status });
  }

  // La clé et son application, vérifiées avant d'être gardées.
  async cle(texte, id) {
    const D = this.D, app = { id: String(id || '').trim().toLowerCase(), pem: lireCle(texte) }; if (!UUID.test(app.id)) throw erreur('L’identifiant de l’application ressemble à aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.');
    const j = await this.demander('/application', { app }); if (this.D !== D) throw erreur('Aurum est verrouillé.'); if (j.environment !== 'PRODUCTION') throw erreur('Cette application est un essai (« Sandbox »). Crées-en une en « Production ».'); if (!(j.redirect_urls || []).includes(RETOUR)) throw erreur(`Il manque l’adresse de retour ${RETOUR} dans ton application Enable Banking.`);
    if (this.x.app && this.x.app.id !== app.id) this.x.sessions = []; /* les accords d'une autre application ne valent plus */ this.x.app = { ...app, actif: !!j.active, pays: j.countries }; this.garder(); return this.resume();
  }
  async activer() { const j = await this.demander('/application'); if (!this.x?.app) return null; this.x.app.actif = !!j.active; this.x.app.pays = j.countries; this.garder(); return this.resume(); }
  async banques(pays) { if (!/^[A-Z]{2}$/.test(pays)) throw erreur('Pays inconnu.'); const j = await this.demander(`/aspsps?country=${pays}&psu_type=personal&service=AIS`), l = (j.aspsps || []).filter(b => b.name && b.country && (!b.psu_types || b.psu_types.includes('personal'))); this.liste = l; return l.map(b => ({ nom: b.name, pays: b.country })).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')); }

  // La banque s'ouvre dans le navigateur. Renvoie son adresse ; l'état ne sert qu'une fois, pendant une demi-heure.
  async connecter(nom, pays, renouer) {
    const b = this.liste?.find(b => b.name === nom && b.country === pays) || this.x.sessions.find(s => s.banque.name === nom && s.banque.country === pays)?.banque; if (!b) throw erreur('Choisis ta banque dans la liste.'); const D = this.D, duree = Math.min(180 * JOUR, (Number(b.maximum_consent_validity) || 90 * 86400) * 1000) - 36e5, banque = { name: b.name, country: b.country, maximum_consent_validity: b.maximum_consent_validity }, etat = crypto.randomUUID();
    const j = await this.demander('/auth', { methode: 'POST', corps: { access: { valid_until: new Date(Date.now() + duree).toISOString(), balances: true, transactions: true }, aspsp: { name: b.name, country: b.country }, state: etat, redirect_url: RETOUR, psu_type: 'personal', language: 'fr' } }); if (this.D !== D) throw erreur('Aurum est verrouillé.');
    if (!/^https:\/\//.test(j.url || '')) throw erreur('Enable Banking n’a pas donné d’adresse de connexion.'); this.x.attente = { etat, banque, renouer, jusque: Date.now() + 18e5 }; this.garder(); return j.url;
  }
  estRetour(t) { const a = this.x?.attente; if (!a || typeof t !== 'string' || t.length > 6000 || !t.trim().startsWith(RETOUR + '?')) return false; try { return new URL(t.trim()).searchParams.get('state') === a.etat; } catch { return false; } }
  async retour(t) {
    const a = this.x?.attente, D = this.D; if (!a || a.jusque < Date.now()) throw erreur('C’était trop long : recommence la connexion.'); if (!this.estRetour(t)) throw erreur('Ce n’est pas la bonne adresse. Copie toute l’adresse de la dernière page, en haut du navigateur.');
    const q = new URL(t.trim()).searchParams; delete this.x.attente; this.garder(); if (q.get('error') || !q.get('code')) throw erreur(q.get('error') === 'access_denied' ? 'Tu as refusé ou annulé dans la page de ta banque. Rien n’a changé.' : 'Ta banque n’a pas terminé la connexion. Recommence.');
    const j = await this.demander('/sessions', { methode: 'POST', corps: { code: q.get('code') } }).catch(e => { if (e.reseau && this.D === D && !this.x.attente) { this.x.attente = a; this.garder(); } throw e; }); if (this.D !== D) throw erreur('Aurum est verrouillé.'); const l = (j.accounts || []).filter(c => UUID.test(c.uid || '') && c.identification_hash), cartes = l.filter(c => c.cash_account_type === 'CARD').length, vus = new Set();
    const vieux = this.x.sessions.filter(s => s.k === a.renouer || (s.banque.name === a.banque.name && s.banque.country === a.banque.country && s.comptes.some(c => l.some(q => q.identification_hash === c.hash)))), connus = Object.fromEntries(vieux.flatMap(s => s.comptes).map(c => [c.hash, c.compte]));
    const comptes = l.filter(c => c.cash_account_type !== 'CARD' && !vus.has(c.identification_hash) && vus.add(c.identification_hash)).map(c => ({ uid: c.uid, hash: c.identification_hash, nom: net(c.product) || net(c.details) || net(c.name) || 'Compte', devise: monnaie(c.currency), compte: connus[c.identification_hash] || '' }));
    if (!comptes.length) { this.demander('/sessions/' + encodeURIComponent(j.session_id), { methode: 'DELETE' }).catch(() => {}); throw erreur('Ta banque a dit oui, mais Enable Banking ne montre aucun compte. Relie d’abord ce compte à ton application avec « Link accounts », puis recommence ici.'); }
    const s = { k: crypto.randomUUID(), id: j.session_id, banque: a.banque, fin: Date.parse(j.access?.valid_until) || Date.now() + 90 * JOUR, comptes, cartes, neuve: true }; this.x.sessions = [...this.x.sessions.filter(q => !vieux.includes(q)), s]; this.x.app.actif = true; this.garder();
    for (const q of vieux) this.demander('/sessions/' + encodeURIComponent(q.id), { methode: 'DELETE' }).catch(() => {}); return s.k;
  }
  async detacher(k) { const s = this.x.sessions.find(q => q.k === k); if (!s) return; this.x.sessions = this.x.sessions.filter(q => q !== s); this.garder(); await this.demander('/sessions/' + encodeURIComponent(s.id), { methode: 'DELETE' }).catch(() => {}); }
  async oublier() { const l = this.x.sessions, app = this.x.app; this.x = { sessions: [] }; fs.rmSync(this.fichier(), { force: true }); await Promise.all(l.map(s => this.demander('/sessions/' + encodeURIComponent(s.id), { methode: 'DELETE', app }).catch(() => {}))); }

  async pages(c, depuis, longue) {
    const l = [], vues = new Set(); let suite = ''; for (let n = 0; n < 100; n++) { const q = new URLSearchParams({ date_from: depuis, ...(longue ? { strategy: 'longest' } : {}), ...(suite ? { continuation_key: suite } : {}) }), j = await this.demander(`/accounts/${encodeURIComponent(c.uid)}/transactions?${q}`); if (!Array.isArray(j.transactions)) throw erreur('La réponse de ta banque ne se laisse pas lire.'); l.push(...j.transactions); suite = j.continuation_key; if (!suite || vues.has(suite)) return l; vues.add(suite); }
    throw erreur('Ta banque envoie trop de pages. Rien n’a été enregistré.');
  }
  // Lit les comptes d'une banque et les rend comme des relevés : la suite est celle de l'import habituel. seulement : ceux déjà rangés dans Aurum.
  async lire(k, seulement) {
    const D = this.D, s = this.x?.sessions.find(q => q.k === k); if (!s) throw erreur('Cette banque n’est plus reliée.'); if (s.repos > Date.now()) throw erreur(DITES.ASPSP_RATE_LIMIT_EXCEEDED); const auj = K.jourLocal(), releves = Object.values(D.liste('releves')), lots = [], refus = [];
    try {
      for (const c of s.comptes) {
        if (seulement && (!c.compte || !D.lire('comptes', c.compte) || D.lire('comptes', c.compte).ferme)) continue;
        const der = c.compte && releves.filter(r => r.compte === c.compte && r.auto > 0).map(r => r.date).sort().at(-1), plancher = K.plus(auj, -89), loin = n => K.plus(der, -n) > plancher ? K.plus(der, -n) : plancher, essais = der ? [[loin(3), false], [loin(30), false], [plancher, false]] : [[K.plus(auj, -730), true], [plancher, false], [K.plus(auj, -30), false]]; let t = null;
        try {
          let lot = null; const S = soldeDe((await this.demander(`/accounts/${encodeURIComponent(c.uid)}/balances`)).balances, auj);
          for (const [i, [d, longue]] of essais.entries()) {
            try { t = await this.pages(c, d, longue); } catch (e) { if (lot && !e.fini && !e.reseau) break; if (i === essais.length - 1 || !['WRONG_TRANSACTIONS_PERIOD', 'ASPSP_ERROR'].includes(e.c)) throw e; continue; }
            const { ops, dev } = operations(t, auj); if (dev.length > 1) throw erreur('ce compte mélange plusieurs monnaies.'); const devise = dev[0] || S?.dev || c.devise || 'EUR', x = { hash: c.hash, lien: k, fichier: s.banque.name, numero: '', nom: c.nom, devise, jusque: K.plus(auj, -1) }, v = S && (!S.dev || S.dev === devise) ? S.n : null;
            if (ops.length) lot = { ...x, ops, ...(v === null ? {} : { ancre: { d: S.d, v: ops.reduce((q, o) => o.d > S.d ? q + o.m : q, v), banque: true, ferme: S.ferme } }) }; // le solde de la banque, plus ce qui est passé depuis
            else if (!der && v !== null) lot = { ...x, seul: true, ops: [{ d: S.d, m: 0, lib: '' }], ancre: { d: S.d, v, banque: true, ferme: S.ferme } }; // un livret sans opérations : son solde, à sa date
            if (!der || !lot || !lot.ancre?.ferme || propre(Rel.preparer(D, [lot], [{ compte: c.compte }]).apercus[0])) break; // le compte ne tombe pas juste : la banque a pu ajouter une opération à une date passée, on relit plus loin
          }
          if (lot) lots.push(lot);
        } catch (e) { if (e.fini || e.reseau || e.c === 'ASPSP_RATE_LIMIT_EXCEEDED') throw e; refus.push(`${c.nom} : ${e.message}`); }
      }
      if (this.D !== D) throw erreur('Aurum est verrouillé.'); Object.assign(s, { lu: Date.now(), erreur: refus[0] || '', essai: Date.now() }); delete s.neuve; this.garder(); return { lots, refus };
    } catch (e) { if (this.D === D) { if (!e.reseau) s.essai = Date.now(); /* sans Internet, on réessaie bientôt */ s.erreur = e.message; if (e.fini) s.expiree = true; if (e.c === 'ASPSP_RATE_LIMIT_EXCEEDED') s.repos = Date.now() + PAUSE; this.garder(); } throw e; }
  }
  // Après un import : quel compte d'Aurum pour quel compte de la banque. Rien : ne pas suivre.
  ranger(lots, choix) { if (!this.x) return; lots.forEach((x, i) => { const s = this.x.sessions.find(q => q.k === x.lien), c = s?.comptes.find(q => q.hash === x.hash); if (!c) return; c.compte = choix[i]?.compte || ''; delete s.verifier; }); this.garder(); }
  destinations(lots) { return lots.map(x => { const c = this.x.sessions.find(q => q.k === x.lien)?.comptes.find(q => q.hash === x.hash)?.compte; return c && this.D.lire('comptes', c) ? c : null; }); }
  aLire(ici = Date.now()) { return (this.x?.sessions || []).filter(s => !s.expiree && s.fin > ici && !(s.repos > ici) && ici - (s.essai || 0) > this.pause && s.comptes.some(c => c.compte)).map(s => s.k); }
  aVerifier(k, oui) { const s = this.x?.sessions.find(q => q.k === k); if (s && !!s.verifier !== oui) { s.verifier = oui; this.garder(); } }
}
// Un relevé de banque qui tombe juste, sans rien demander et sans toucher à un solde écrit à la main.
const propre = a => !(a.erreur || a.besoin || a.confirmer || a.conflits?.length || a.ecart || a.suite || a.garde || a.trous);
module.exports = { Lien, propre, soldeDe, operations, jeton, lireCle, RETOUR };
