// Le fichier .aurum : un texte JSON dont le contenu est chiffré (AES-256-GCM).
// Une seule clé chiffre les données ; elle est elle-même chiffrée une fois par accès (mot de passe) et une fois avec la clé de secours.
const crypto = require('node:crypto'), zlib = require('node:zlib');
const SCRYPT = { N: 1 << 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const FORMAT = 11; // 2 : valeur, part et crédit des biens. 3 : sections des projets, photos, loyers, vente, contacts. 4 : intérêts lus dans les relevés. 5 : un bail par locataire (les loyers du bien y sont repris), états des lieux. 6 : photo de chaque élément, ce qui marche, signatures. 7 : meubles comptés, retenues sur la caution, accès limité à certains biens. 8 : contacts sans bien, dossiers de location, papiers, échéances vues. 9 : rappels, bail à imprimer. Un Aurum plus ancien effacerait ces champs, il doit donc refuser le fichier.
const b = x => Buffer.from(x, 'base64');

function fermer(cle, clair, lie) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', cle, iv); if (lie) c.setAAD(Buffer.from(lie)); const t = Buffer.concat([c.update(clair), c.final()]); return { iv: iv.toString('base64'), sceau: c.getAuthTag().toString('base64'), texte: t.toString('base64') }; }
function ouvrir(cle, x, lie) { const d = crypto.createDecipheriv('aes-256-gcm', cle, b(x.iv), { authTagLength: 16 }); if (lie) d.setAAD(Buffer.from(lie)); d.setAuthTag(b(x.sceau)); return Buffer.concat([d.update(b(x.texte)), d.final()]); }
const deriver = (mdp, sel) => new Promise((ok, non) => crypto.scrypt(String(mdp).normalize('NFKC'), sel, 32, SCRYPT, (e, k) => e ? non(e) : ok(k)));

const nouvelleCle = () => crypto.randomBytes(32);
// lie : à qui appartient cette serrure. Recopiée sur un autre accès, elle n'ouvre plus rien.
async function emballer(cle, mdp, m, lie) { const sel = crypto.randomBytes(16); return { m, sel: sel.toString('base64'), ...fermer(await deriver(mdp, sel), cle, lie) }; }
async function deballer(serrure, mdp, lie) { try { return ouvrir(await deriver(mdp, b(serrure.sel)), serrure, lie); } catch { return null; } }

// 25 caractères sans lettres ambiguës, soit environ 122 bits.
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const cleSecours = () => Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ALPHA[crypto.randomInt(ALPHA.length)]).join('')).join('-');
const lireSecours = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{5})(?=.)/g, '$1-');

// Le fichier prend le numéro le plus bas qui suffit : tant que rien de nouveau n'y est noté, un ordinateur resté sur la version d'avant l'ouvre encore.
const neuf9 = d => Object.keys(d.memos || {}).length > 0 || Object.values(d.baux || {}).some(x => Object.keys({ ...x.v, ...x.f }).some(k => k.startsWith('c_')));
const neuf10 = d => ['mouvements', 'classements'].some(c => Object.keys(d[c] || {}).length) || Object.values(d.memos || {}).some(x => ({ ...x.v, ...x.f }).heure !== undefined); // 10 : opérations des relevés et leurs catégories, heure d'un rappel
const neuf11 = d => Object.keys(d.estimations || {}).length > 0; // 11 : estimations d'achat
function ecrire({ id, rev, serrures, secours }, cle, contenu) {
  return JSON.stringify({ format: 'aurum', version: neuf11(contenu) ? FORMAT : neuf10(contenu) ? 10 : neuf9(contenu) ? 9 : 8, id, rev, serrures, secours, ...fermer(cle, zlib.deflateRawSync(Buffer.from(JSON.stringify(contenu))), id) });
}
function entete(texte) {
  let x; try { x = JSON.parse(texte); } catch { throw new Error('Ce fichier est abîmé ou n’est pas un fichier Aurum.'); }
  if (x?.format !== 'aurum' || !x.serrures || !x.texte) throw new Error('Ce n’est pas un fichier Aurum.');
  if (x.version > FORMAT) throw Object.assign(new Error('Ce fichier vient d’une version plus récente d’Aurum. Mets le logiciel à jour.'), { recent: true });
  return x;
}
const lire = (x, cle) => { try { return JSON.parse(zlib.inflateRawSync(ouvrir(cle, x, x.id)).toString()); } catch { throw new Error('Le contenu de ce fichier est abîmé.'); } };
module.exports = { nouvelleCle, emballer, deballer, cleSecours, lireSecours, ecrire, entete, lire };
