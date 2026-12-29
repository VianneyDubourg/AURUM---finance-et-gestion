// Les mêmes fonctions que node:crypto, avec les bibliothèques noble. Les fichiers écrits ici s'ouvrent sur l'ordinateur, et l'inverse.
const { gcm } = require('@noble/ciphers/aes'), { sha256 } = require('@noble/hashes/sha256'), { scryptAsync } = require('@noble/hashes/scrypt');
const oct = x => typeof x === 'string' ? Buffer.from(x, 'utf8') : x;
const alea = n => { const b = Buffer.alloc(n); globalThis.crypto.getRandomValues(b); return b; };
const exiger = a => { if (a !== 'aes-256-gcm') throw new Error('Chiffrement inconnu.'); };
module.exports = {
  randomBytes: alea,
  randomInt(max) { const borne = Math.floor(2 ** 32 / max) * max; for (;;) { const n = alea(4).readUInt32LE(0); if (n < borne) return n % max; } }, // sans favoriser les premiers nombres
  createHash(a) { if (a !== 'sha256') throw new Error('Empreinte inconnue.'); const s = sha256.create(), o = { update(x) { s.update(oct(x)); return o; }, digest(c) { const r = Buffer.from(s.digest()); return c ? r.toString(c) : r; } }; return o; },
  createCipheriv(a, cle, iv) { exiger(a); let lie, sceau; const l = []; return { setAAD(x) { lie = x; }, update(x) { l.push(Buffer.from(oct(x))); return Buffer.alloc(0); }, final() { const t = Buffer.from(gcm(cle, iv, lie).encrypt(Buffer.concat(l))); sceau = t.subarray(-16); return t.subarray(0, -16); }, getAuthTag: () => sceau }; },
  createDecipheriv(a, cle, iv) { exiger(a); let lie, sceau; const l = []; return { setAAD(x) { lie = x; }, setAuthTag(x) { if (x.length !== 16) throw new Error('Sceau invalide.'); sceau = x; }, update(x) { l.push(Buffer.from(x)); return Buffer.alloc(0); }, final: () => Buffer.from(gcm(cle, iv, lie).decrypt(Buffer.concat([...l, sceau]))) }; },
  scrypt(mdp, sel, n, { N, r, p, maxmem }, fini) { scryptAsync(oct(mdp), sel, { N, r, p, dkLen: n, maxmem: maxmem + 1024 }).then(k => fini(null, Buffer.from(k)), fini); }
};
