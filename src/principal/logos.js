// Lit le logo d'une banque sur son propre site.
const { nativeImage, net } = require('electron'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { icoPng, chercher } = require('./logosite');
const petit = i => { const { width: w, height: h } = i.getSize(), k = 128 / Math.max(w, h); return k < 1 ? i.resize({ width: Math.round(w * k), height: Math.round(h * k), quality: 'best' }) : i; };
const lire = async x => { const r = await net.fetch(x, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error(); const b = Buffer.from(await r.arrayBuffer()); if (b.length > 5e6) throw new Error(); return { b, url: r.url }; };
const image = b => { let i = nativeImage.createFromBuffer(b); if (i.isEmpty()) { const g = icoPng(b); if (g) i = nativeImage.createFromBuffer(g); } if (i.isEmpty() && process.platform === 'win32' && b.length > 22 && b.readUInt32LE(0) === 0x10000) { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aurum-')), 'i.ico'); try { fs.writeFileSync(f, b); i = nativeImage.createFromPath(f); } finally { fs.rmSync(path.dirname(f), { recursive: true, force: true }); } } return i.isEmpty() ? null : i; }; // Windows sait lire les vieilles icônes
const logoDuSite = site => chercher(site, { lire, image, petit, large: i => i.getSize().width });
module.exports = { logoDuSite, petit, image, lire };
