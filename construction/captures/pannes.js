const fs = require('node:fs'), path = require('node:path');
module.exports = async ({ p, aller, photo, ids, D }) => {
  await p.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('non', 'NotAllowedError'); }; }); // Windows qui bloque la caméra
  const e = await p.evaluate(async bien => { const i = id(); recevoir(await appel('ecrire', [{ c: 'etats', id: i, v: { bien, sorte: 'visite', date: auj() } }, { c: 'lieux', id: id(), v: { etat: i, nom: 'Séjour', rang: 0, elements: [{ nom: 'Murs' }, { nom: 'Sol' }] } }], 'Visite')); return i; }, ids.studio);
  await aller('guide/' + e); await p.waitForSelector('.cam button'); await photo('pannes-camera', { cadre: '.scene', points: ['.cam button', '[data-fichier]'] });
  await p.evaluate(() => { appel('verrouiller'); }); await p.waitForSelector('[data-oubli]'); await p.click('[data-oubli]'); await photo('pannes-oubli', { cadre: '.carte', points: ['#o-cle', '#o-mdp'] });
  fs.writeFileSync(path.join(D, 'Aurum.aurum'), 'abîmé'); await p.evaluate(async () => ouvrirPorte(await appel('debut'))); await p.waitForSelector('#i-date'); await p.evaluate(() => { $('.chemin').textContent = 'C:\\Users\\Alex\\Nextcloud\\Aurum.aurum'; });
  await photo('pannes-abime', { cadre: '.carte', points: ['[data-encore]', '[data-autre]', '#i-date'] });
};
