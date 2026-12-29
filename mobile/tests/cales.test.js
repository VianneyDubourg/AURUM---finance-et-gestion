// Les fichiers écrits par le téléphone s'ouvrent sur l'ordinateur, et l'inverse.
const test = require('node:test'), assert = require('node:assert/strict'), Module = require('node:module'), path = require('node:path'), nc = require('node:crypto'), nz = require('node:zlib');
const C = require('../src/cales/crypto'), Z = require('../src/cales/zlib'), vrai = require('../../src/principal/coffre');
const avecCales = f => { const o = Module._load; Module._load = (n, ...x) => n === 'node:crypto' ? C : n === 'node:zlib' ? Z : o(n, ...x); try { return f(); } finally { Module._load = o; } };
const p = require.resolve('../../src/principal/coffre'); delete require.cache[p]; const tel = avecCales(() => require(p)); delete require.cache[p];
test('chiffrement, dans les deux sens', async () => {
  for (const [A, B] of [[tel, vrai], [vrai, tel]]) {
    const cle = A.nouvelleCle(), s = await A.emballer(cle, 'mot de passe é', 1, 'f:a'), contenu = { memos: {}, x: 'é€'.repeat(5000) }, t = A.ecrire({ id: 'f', rev: 'r', serrures: { a: s }, secours: s }, cle, contenu), x = B.entete(t);
    assert.deepEqual(Buffer.from(await B.deballer(x.serrures.a, 'mot de passe é', 'f:a')), Buffer.from(cle)); assert.equal(await B.deballer(x.serrures.a, 'faux', 'f:a'), null); assert.equal(await B.deballer(x.serrures.a, 'mot de passe é', 'f:b'), null); assert.deepEqual(B.lire(x, cle), contenu);
    assert.throws(() => B.lire({ ...x, texte: x.texte.slice(0, 40) + (x.texte[40] === 'A' ? 'B' : 'A') + x.texte.slice(41) }, cle), /abîmé/);
  }
});
test('empreintes, hasard et compression', () => {
  assert.equal(C.createHash('sha256').update('été').digest('hex'), nc.createHash('sha256').update('été').digest('hex')); const l = Array.from({ length: 2000 }, () => C.randomInt(32)); assert.ok(Math.min(...l) === 0 && Math.max(...l) === 31); assert.equal(C.randomBytes(8).toString('hex').length, 16); assert.match(tel.cleSecours(), /^([A-Z2-9]{5}-){4}[A-Z2-9]{5}$/);
  const b = Buffer.from('abc'.repeat(9999)); assert.deepEqual(nz.inflateRawSync(Z.deflateRawSync(b)), b); assert.deepEqual(Z.inflateRawSync(nz.deflateRawSync(b)), b);
});
