// La description d'une version Android sur GitHub. version, APK signé, empreinte de la clé.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), [, , v, apk, cle] = process.argv;
const x = require('../mobile/nouveautes.json').find(n => n.version === v); if (!x) throw new Error('Rien sur ' + v + ' dans mobile/nouveautes.json');
const o = fs.readFileSync(apk), nom = path.basename(apk);
console.log(`## Ce qui change

${x.points.map(p => `- **${p.nom}** : ${p.detail}`).join('\n')}

## L'installer

1. Sur le téléphone, touche \`${nom}\` plus bas, sous « Assets », puis ouvre le fichier téléchargé.
2. Android demande d'autoriser ton navigateur à installer des applis : accepte.
3. Si Aurum est déjà là, la nouvelle version la remplace et garde tout. Ne la désinstalle pas avant.

Il faut Android 9 ou plus récent, et un fichier Aurum rangé dans ton Nextcloud. Le logiciel Windows se trouve dans les versions nommées « Aurum » tout court.

<details><summary>Vérifier le fichier</summary>

- Taille : ${(o.length / 1e6).toFixed(1).replace('.', ',')} Mo
- SHA-256 du fichier : \`${crypto.createHash('sha256').update(o).digest('hex')}\`
- SHA-256 de la clé qui le signe, toujours la même : \`${cle}\`

</details>`);
