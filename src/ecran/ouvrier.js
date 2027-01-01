// Lit le texte d'une image, à part pour ne pas bloquer l'écran. Tout se passe sur cet appareil : Tesseract, sans Internet.
'use strict';
importScripts('../lettres/tesseract-core-simd-lstm.wasm.js');
let pret; const preparer = langue => pret ||= TesseractCore({ print() {}, printErr() {} }).then(M => {
  if (!langue) importScripts('../lettres/fra.js'); M.FS.writeFile('fra.traineddata', langue || Uint8Array.from(atob(self.FRA), c => c.charCodeAt(0))); self.FRA = null;
  const a = new M.TessBaseAPI(); if (a.Init(null, 'fra', 1)) throw new Error('langue'); return { M, a };
});
onmessage = async e => { const { n, image, langue } = e.data; try { const { M, a } = await preparer(langue); M.FS.writeFile('/input', image); a.SetPageSegMode(3); if (a.SetImageFile(1, 0)) throw new Error('image'); a.Recognize(null); const texte = a.GetUTF8Text(); a.Clear(); M.FS.unlink('/input'); postMessage({ n, texte }); } catch (x) { postMessage({ n, erreur: String(x?.message || x) }); } };
