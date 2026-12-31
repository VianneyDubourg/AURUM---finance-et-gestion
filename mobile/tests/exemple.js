// Fabrique le dossier d'essai du téléphone avec le vrai logiciel : un faux patrimoine, des photos, des PDF, des états des lieux.
// xvfb-run -a node mobile/tests/exemple.js <dossier neuf>
const fs = require('node:fs'), path = require('node:path'), { ouvrir, exemple } = require('../../construction/captures');
(async () => {
  const but = process.argv[2]; if (!but || fs.existsSync(but)) throw new Error('Donne un dossier qui n’existe pas encore.');
  const o = await ouvrir(); o.photo = async () => {}; await exemple(o); for (const n of ['dossier', 'caution']) await require(`../../construction/captures/${n}`)(o);
  await o.p.evaluate(async k => { recevoir((await appel('bilanFaire', k, +K.jourLocal().slice(0, 4))).etat); }, o.ids.studio);
  fs.cpSync(o.D, but, { recursive: true }); fs.writeFileSync(path.join(but, 'ids.json'), JSON.stringify(o.ids)); await o.app.close(); if (o.erreurs.length) throw new Error(o.erreurs.join(' ; ')); console.log('exemple :', but); process.exit(0);
})().catch(e => { console.log('ÉCHEC', e.message); process.exit(1); });
