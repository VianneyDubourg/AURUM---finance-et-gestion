// Lit le logo d'une banque sur son propre site.
const { nativeImage, net } = require('electron');
const petit = i => { const { width: w, height: h } = i.getSize(), k = 128 / Math.max(w, h); return k < 1 ? i.resize({ width: Math.round(w * k), height: Math.round(h * k), quality: 'best' }) : i; };
const lire = async x => { const r = await net.fetch(x, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error(); const b = Buffer.from(await r.arrayBuffer()); if (b.length > 5e6) throw new Error(); return { b, url: r.url }; };
function icoPng(b) { if (b.length < 22 || b.readUInt32LE(0) !== 0x10000) return null; let m = null; for (let i = 0; i < b.readUInt16LE(4) && 22 + i * 16 <= b.length; i++) { const o = 6 + i * 16, s = b.readUInt32LE(o + 8), d = b.readUInt32LE(o + 12); if (b.subarray(d, d + 4).toString('hex') === '89504e47' && (!m || s > m.length)) m = b.subarray(d, d + s); } return m; }
const image = b => { let i = nativeImage.createFromBuffer(b); if (i.isEmpty()) { const g = icoPng(b); if (g) i = nativeImage.createFromBuffer(g); } return i.isEmpty() ? null : i; };
async function logoDuSite(site) {
  let u; try { u = new URL(/^https?:/.test(site) ? site : 'https://' + site); } catch { throw new Error('Adresse incomprise. Exemple : westpac.com.au'); } if (u.protocol !== 'https:') u.protocol = 'https:'; const essais = [], debuts = [u.href, ...(u.hostname.startsWith('www.') ? [] : [`https://www.${u.hostname}/`])];
  for (const d of debuts) try { const { b, url } = await lire(d); u = new URL(url); for (const m of b.toString('utf8').matchAll(/<link\b[^>]*>/gi)) { const rel = /rel=["']?([^"'>]*)/i.exec(m[0])?.[1] || '', href = /href=["']?([^"'\s>]+)/i.exec(m[0])?.[1]; if (href && /icon/i.test(rel) && !/mask/i.test(rel) && !/\.svg/i.test(href)) essais.push([/apple/i.test(rel) ? 999 : Number(/sizes=["']?(\d+)/i.exec(m[0])?.[1] || 1), new URL(href.replace(/&amp;/g, '&'), url).href]); } break; } catch { /* on tente les adresses habituelles */ }
  essais.sort((a, b) => b[0] - a[0]); let mieux = null;
  for (const x of [...essais.map(e => e[1]), new URL('/apple-touch-icon.png', u).href, new URL('/favicon.ico', u).href].slice(0, 8)) try { const i = image((await lire(x)).b); if (i && i.getSize().width >= 57) return petit(i); if (i && i.getSize().width > (mieux?.getSize().width || 0)) mieux = i; } catch { /* suivante */ }
  if (mieux) return mieux; throw new Error('Pas de logo trouvé sur ce site. Tu peux choisir une image.');
}
module.exports = { logoDuSite, petit, image, lire };
