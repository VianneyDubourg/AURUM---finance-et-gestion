// Les fichiers, par le pont natif : seulement ce dont le cœur d'Aurum a besoin, et seulement dans le dossier privé de l'appli.
const natif = () => globalThis.natif, faute = (code, p) => { throw Object.assign(new Error(`${code}: ${p}`), { code }); };
const fait = (r, p) => { if (r) faute(r, p); };
const octets = d => typeof d === 'string' ? Buffer.from(d, 'utf8') : Buffer.from(d);
const fs = {
  existsSync: p => natif().sorte(p) !== '',
  fournis: {}, // ce qui est dans l'appli elle-même, comme la police des PDF
  readFileSync(p, code) { const t = fs.fournis[p] ?? natif().lire(p); if (t === null || t === undefined) faute('ENOENT', p); const b = Buffer.from(t, 'base64'); return code ? b.toString(typeof code === 'string' ? code : code.encoding) : b; },
  writeFileSync(p, d) { const c = p?.fichier || p; fait(natif().ecrire(c, octets(d).toString('base64')), c); }, // le pont attend que ce soit vraiment sur le disque
  openSync: p => ({ fichier: p }), closeSync() {}, fsyncSync() {},
  renameSync(a, b) { fait(natif().renommer(a, b), a); },
  constants: { COPYFILE_EXCL: 1 }, copyFileSync(a, b, m) { fait(natif().dupliquer(a, b, m === 1), b); }, mkdtempSync(p) { const d = p + Math.random().toString(36).slice(2, 10); fs.mkdirSync(d); return d; },
  readSync(d, b, ou, n) { const t = natif().debut(d.fichier, n); if (t === null || t === undefined) faute('ENOENT', d.fichier); return Buffer.from(t, 'base64').copy(b, ou); },
  rmSync(p) { natif().oter(p); },
  mkdirSync(p) { fait(natif().dossier(p), p); },
  readdirSync(p) { if (natif().sorte(p) !== 'd') faute('ENOENT', p); return JSON.parse(natif().liste(p)); },
  statSync(p) { const s = natif().sorte(p); if (!s) faute('ENOENT', p); return { size: s === 'd' ? 0 : Number(natif().taille(p)), isFile: () => s === 'f', isDirectory: () => s === 'd' }; }
};
module.exports = fs;
