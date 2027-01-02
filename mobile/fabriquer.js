// Prépare la page de l'appli : les écrans du logiciel, plus le programme du téléphone réuni en un seul fichier.
const fs = require('node:fs'), path = require('node:path'), esbuild = require('esbuild');
const racine = path.join(__dirname, '..'), but = path.join(__dirname, 'android/app/src/main/assets'), cale = n => path.join(__dirname, 'src/cales', n + '.js');
const logos = path.join(racine, 'src/logos'); fs.writeFileSync(path.join(__dirname, 'src/logos.json'), fs.existsSync(path.join(logos, 'liste.json')) ? fs.readFileSync(path.join(logos, 'liste.json')) : '{}');
fs.rmSync(but, { recursive: true, force: true }); fs.mkdirSync(but, { recursive: true });
const aide = path.join(racine, 'src/aide'), sommaire = JSON.parse(fs.readFileSync(path.join(aide, 'sommaire.json'), 'utf8')), textes = {}; for (const p of sommaire) for (const { id } of p.chapitres) if (fs.existsSync(path.join(aide, id + '.md'))) textes[id] = fs.readFileSync(path.join(aide, id + '.md'), 'utf8').replace(/\r/g, '');
fs.writeFileSync(path.join(__dirname, 'src/aide.json'), JSON.stringify({ sommaire, textes })); fs.cpSync(path.join(aide, 'images'), path.join(but, 'aide/images'), { recursive: true });
for (const d of ['ecran', 'commun', 'logos']) if (fs.existsSync(path.join(racine, 'src', d))) fs.cpSync(path.join(racine, 'src', d), path.join(but, d), { recursive: true });
for (const f of fs.readdirSync(path.join(__dirname, 'ecran'))) fs.copyFileSync(path.join(__dirname, 'ecran', f), path.join(but, 'ecran', f));
// La lecture du texte d'une image : le moteur, et le français dans un fichier que l'ouvrier sait charger.
const lettres = path.join(racine, 'src/lettres'); fs.mkdirSync(path.join(but, 'lettres'), { recursive: true }); fs.copyFileSync(path.join(lettres, 'tesseract-core-simd-lstm.wasm.js'), path.join(but, 'lettres/tesseract-core-simd-lstm.wasm.js')); fs.writeFileSync(path.join(but, 'lettres/fra.js'), `self.FRA='${require('node:zlib').gunzipSync(fs.readFileSync(path.join(lettres, 'fra.traineddata.gz'))).toString('base64')}';`);
fs.writeFileSync(path.join(but, 'ecran/carte-loyers.js'), `self.LOYERS=${JSON.stringify(require('node:zlib').gunzipSync(fs.readFileSync(path.join(racine, 'src/loyers/loyers.txt.gz'))).toString('utf8'))}`);
const mots = require('./src/mots'); for (const f of fs.readdirSync(path.join(racine, 'src/ecran')).filter(f => f.endsWith('.js'))) fs.writeFileSync(path.join(but, 'ecran', f), mots(fs.readFileSync(path.join(racine, 'src/ecran', f), 'utf8')));
let page = fs.readFileSync(path.join(racine, 'src/ecran/index.html'), 'utf8'); const mettre = (a, b) => { if (page.split(a).length !== 2) throw new Error('index.html a changé : ' + a); page = page.replace(a, b); };
mettre('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">');
mettre('<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css"><link rel="stylesheet" href="mobile.css">');
mettre('<script src="../commun/calcul.js"></script>', '<script src="carte-loyers.js"></script><script src="programme.js"></script><script src="../commun/calcul.js"></script>'); mettre('<script src="app.js"></script>', '<script src="mobile.js"></script><script src="app.js"></script><script src="mobile-fin.js"></script>');
fs.writeFileSync(path.join(but, 'ecran/index.html'), page);
esbuild.buildSync({ entryPoints: [path.join(__dirname, 'src/principal.js')], bundle: true, format: 'iife', platform: 'browser', target: 'chrome109', minify: true, charset: 'utf8', legalComments: 'none', outfile: path.join(but, 'ecran/programme.js'), inject: [cale('depart')],
  alias: { 'node:fs': cale('fs'), 'node:crypto': cale('crypto'), 'node:zlib': cale('zlib'), 'node:path': require.resolve('path-browserify') }, loader: { '.woff2': 'base64' }, define: { __dirname: '"/principal"', 'process.pid': '1', 'process.platform': '"android"', global: 'globalThis' }, nodePaths: [path.join(__dirname, 'node_modules')], logLevel: 'warning' });
console.log('Page prête :', but);
