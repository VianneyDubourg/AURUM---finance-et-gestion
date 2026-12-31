// Taux de change et prix des cryptos. Seuls des codes de monnaie partent sur Internet, jamais un montant.
const K = require('../commun/calcul');
const JOUR = d => `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${d}/v1/currencies/eur.min.json`;
const PAIRES = { BTC: 'XBT', DOGE: 'XDG' };
class Cours {
  constructor({ aller, donnees, change }) { Object.assign(this, { aller, donnees, change }); this.info = { date: null, direct: {}, erreur: false }; this.absents = new Set(); }
  async json(url) { const r = await this.aller(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' /* la source permet de garder sa réponse sept jours : sans cela, les taux restaient figés */ }); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { statut: r.status }); return r.json(); }
  codes(D) { const s = new Set([D.reglage('devise1', 'EUR'), D.reglage('devise2', 'USD')]); for (const c of ['comptes', 'projets', 'biens']) for (const x of Object.values(D.liste(c))) { s.add(x.devise); if (x.investiDevise) s.add(x.investiDevise); } s.delete('EUR'); return [...s]; }
  async jour(D, date) { const j = await this.json(JOUR(date)), r = {}; if (!K.estDate(j.date) || !j.eur) throw new Error('réponse inattendue'); for (const c of this.codes(D)) if (j.eur[c.toLowerCase()] > 0) r[c] = j.eur[c.toLowerCase()]; return { date: date === 'latest' ? j.date : date, r }; }
  async crypto(code) { // prix en euros
    try { const n = Number((await this.json(`https://api.coinbase.com/v2/prices/${code}-EUR/spot`)).data.amount); if (n > 0) return n; } catch { /* second essai ailleurs */ }
    const j = await this.json(`https://api.kraken.com/0/public/Ticker?pair=${PAIRES[code] || code}EUR`), n = Number(Object.values(j.result || {})[0]?.c?.[0]); if (!(n > 0)) throw new Error('prix absent'); return n;
  }
  async actualiser(D) { // taux du jour, puis dates passées qui manquent
    if (this.occupe) { this.encore = true; return; } this.occupe = true; let neuf = false; const ouvert = () => this.donnees() === D;
    try {
      const codes = this.codes(D);
      if (codes.length) {
        const { date, r } = await this.jour(D, 'latest'); if (!ouvert()) return; this.info.date = date; this.info.erreur = false;
        const a = D.lire('cours', date) || {}; if (codes.some(c => r[c] && !(c in a))) { D.noterCours(date, { ...r, ...a }, true); neuf = true; }
        await this.direct(D); if (!ouvert()) return; if (neuf) this.change();
        const connus = D.liste('cours'), par = {}; for (const c of codes) par[c] = Object.keys(connus).filter(d => c in connus[d]);
        const besoin = new Set(); const comptes = D.liste('comptes'), auj = K.jourLocal();
        for (const x of Object.values(D.liste('releves'))) for (const c of new Set([comptes[x.compte].devise, D.reglage('devise1', 'EUR')])) if (c !== 'EUR' && x.date >= '2024-03-06' && x.date < auj && !par[c].some(d => d <= x.date && K.num(x.date) - K.num(d) <= 3)) besoin.add(x.date);
        let n = 0, trous = true; const faits = new Set(); while (trous) { trous = false; let vue = null; /* un taux vaut pour les trois jours qui suivent ; une date absente chez la source laisse sa place à la suivante */
        for (const d of [...besoin].filter(d => !this.absents.has(d)).sort().filter(d => { if (vue && K.num(d) - K.num(vue) <= 3) return false; vue = d; return true; }).reverse()) { if (faits.has(d)) continue; faits.add(d); try { const p = await this.jour(D, d); if (!ouvert()) return; D.noterCours(d, { ...p.r, ...(D.lire('cours', d) || {}) }, false); n++; if (n % 60 === 0) { D.enregistrer(); this.change(); } } catch (e) { if (e.statut === 404) { this.absents.add(d); trous = true; } else { trous = false; break; } } } }
        if (n) { D.enregistrer(); this.change(); }
      }
    } catch { this.info.erreur = true; this.change(); } finally { this.occupe = false; if (this.encore) { this.encore = false; const E = this.donnees(); if (E) this.actualiser(E); } }
  }
  async direct(D) { // prix du moment, gardé en mémoire et enregistré avec la prochaine modification
    const l = this.codes(D).filter(c => K.CRYPTOS[c]); if (!l.length) return; const r = {}; for (const c of l) { try { r[c] = 1 / await this.crypto(c); this.info.direct[c] = Date.now(); } catch { /* le dernier prix connu reste affiché, avec sa date */ } }
    if (!Object.keys(r).length || this.donnees() !== D) return; const auj = K.jourLocal(), la = D.lire('cours', auj) || {}, premier = {}, comptes = D.liste('comptes'); let entree = false;
    for (const x of Object.values(D.liste('releves'))) if (!(premier[x.compte] <= x.date)) premier[x.compte] = x.date;
    for (const [k, d] of Object.entries(premier)) if (d === auj && r[comptes[k]?.devise] && !(la['=' + k] > 0)) { r['=' + k] = r[comptes[k].devise]; entree = true; } // crypto notée aujourd'hui : son prix de départ, pour que le gain bouge dès le premier jour
    D.noterCours(auj, r, entree); this.change();
  }
}
module.exports = { Cours };
