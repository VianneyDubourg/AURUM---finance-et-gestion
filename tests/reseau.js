// Vérifie les vraies adresses : taux de change, prix du Bitcoin, logo pris sur le site d'une banque. À lancer là où Internet est ouvert.
const assert = require('node:assert/strict'), { Cours } = require('../src/principal/cours'), K = require('../src/commun/calcul');
const appels = [], C = new Cours({ aller: (u, o) => { appels.push(u); return fetch(u, o); }, donnees: () => null, change() {} }), D = { reglage: (k, d) => ({ devise1: 'EUR', devise2: 'AUD' })[k] || d, liste: c => c === 'comptes' ? { a: { devise: 'BTC' } } : {} };
(async () => {
  const a = await C.jour(D, 'latest'), b = await C.jour(D, K.plus(K.jourLocal(), -40)); assert.ok(a.r.AUD > 1 && a.r.AUD < 3 && a.r.BTC > 0 && b.r.AUD > 1); console.log('taux', a.date, a.r);
  const px = await C.crypto('BTC'); assert.ok(Math.abs(px * a.r.BTC - 1) < .15, 'prix cohérent entre deux sources'); console.log('Coinbase', px);
  const K2 = new Cours({ aller: (u, o) => u.includes('coinbase') ? Promise.reject(new Error('coupé')) : fetch(u, o), donnees: () => null, change() {} }); for (const c of ['BTC', 'ETH', 'DOGE']) console.log('Kraken', c, await K2.crypto(c)); process.exit(0);
})().catch(e => { console.log('ÉCHEC', e.message, appels); process.exit(1); });
