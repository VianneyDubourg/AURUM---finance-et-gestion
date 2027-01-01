// Ouvre une annonce comme un navigateur, à la demande de l'utilisateur, et lit ce qu'elle montre. Cette fenêtre ne connaît rien d'Aurum.
// Si le site demande une vérification, elle s'affiche et c'est l'utilisateur qui y répond : Aurum ne la contourne jamais.
const { BrowserWindow, session } = require('electron'), { PAGE, lien } = require('../commun/estimation');
let f = null, fin = null;
const arreter = () => fin?.(null);
async function lire(u, parent) {
  arreter(); u = lien(u); if (!u) throw new Error('Ce lien n’est pas une adresse d’annonce.');
  const s = session.fromPartition('annonce'); s.setPermissionRequestHandler((w, q, ok) => ok(false)); s.setPermissionCheckHandler(() => false); if (!s.listenerCount('will-download')) s.on('will-download', e => e.preventDefault());
  const w = f = new BrowserWindow({ parent, show: false, width: 1100, height: 820, title: 'Annonce', autoHideMenuBar: true, webPreferences: { partition: 'annonce', sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true, disableDialogs: true } }), c = w.webContents; c.setAudioMuted(true);
  c.setUserAgent(c.getUserAgent().replace(/\s(?:aurum|Electron)\/\S+/gi, '')); // le nom d'Aurum n'est pas envoyé au site
  c.setWindowOpenHandler(() => ({ action: 'deny' })); for (const e of ['will-navigate', 'will-redirect']) c.on(e, x => { if (!lien(x.url) || !x.url.startsWith('https:')) x.preventDefault(); });
  let r = null, panne = null, suite = 0;
  try {
    r = await new Promise(ok => {
      const debut = Date.now(); let h; fin = x => { clearTimeout(h); fin = null; ok(x); }; const a = fin; w.on('closed', () => fin === a && a(dernier)); let dernier = null;
      const voir = async () => {
        if (fin !== a) return; let x = null; try { const t = await Promise.race([c.executeJavaScript(PAGE), new Promise(y => setTimeout(y, 4000, ''))]); x = t && JSON.parse(t); } catch { /* page en train de changer */ } if (fin !== a) return;
        if (x?.texte) dernier = x; suite = x?.pret ? suite + 1 : 0; if (suite >= 3) return a(x); const t = Date.now() - debut; if (t > 6000 && !x?.pret && !w.isDestroyed() && !w.isVisible() && !panne) w.show(); if (t > 180000 || (panne && !dernier)) return a(dernier); h = setTimeout(voir, 700);
      }; c.on('did-fail-load', (e, code, d, url, principale) => { if (principale && code !== -3) panne = code; }); w.loadURL(u).catch(() => {}); h = setTimeout(voir, 900);
    });
    if (!r) throw new Error(panne ? 'Cette page ne répond pas. Vérifie ta connexion à Internet et le lien.' : 'Lecture arrêtée.');
    const o = { texte: r.texte, titre: r.titre, donnees: r.donnees, photo: null }, im = lien(r.image); if (im) try { const q = await s.fetch(im, { signal: AbortSignal.timeout(8000) }), b = Buffer.from(await q.arrayBuffer()); if (q.ok && b.length < 2e7) o.photo = b; } catch { /* sans photo */ } return o;
  } finally { if (!w.isDestroyed()) w.destroy(); if (f === w) f = null; }
}
module.exports = { lire, arreter };
