// Avant de fabriquer le logiciel : prend le logo de chaque banque connue sur son site et le range dans src/logos. Une banque sans logo garde ses initiales.
const { app } = require('electron'), fs = require('node:fs'), path = require('node:path'), B = require('../src/commun/banques'), { logoDuSite, image, lire, petit } = require('../src/principal/logos');
const but = path.join(__dirname, '../src/logos'), IMPORTANTES = ['boursobank', 'westpac', 'bitstack', 'bricks', 'revolut', 'wise', 'creditagricole', 'bnpparibas', 'commonwealthbank'];
app.whenReady().then(async () => {
  fs.rmSync(but, { recursive: true, force: true }); fs.mkdirSync(but, { recursive: true }); const file = [...B.LISTE], ok = {}, notes = [], fin = Date.now() + 4 * 6e4;
  const un = async b => {
    let i = await logoDuSite(b.site).catch(() => null), d = 'site'; if (!i || i.getSize().width < 57) { const g = await lire(`https://www.google.com/s2/favicons?domain=${b.site}&sz=128`).then(x => image(x.b)).catch(() => null); if (g && g.getSize().width > (i?.getSize().width || 0)) { i = petit(g); d = 'moteur'; } }
    if (!i || i.getSize().width < 32) return notes.push(`${b.nom}: aucun`); const p = i.toBitmap(); for (let k = 0; k < p.length; k += 4) [p[k], p[k + 2]] = [p[k + 2], p[k]]; // BGRA vers RGBA
    fs.writeFileSync(path.join(but, b.id + '.png'), i.toPNG()); ok[b.id] = 1; notes.push(`${b.nom}: ${i.getSize().width} ${d} ${b.couleur}/${B.dominante(p) || 'gris'}`);
  };
  await Promise.all(Array.from({ length: 12 }, async () => { while (file.length && Date.now() < fin) await un(file.shift()); }));
  fs.writeFileSync(path.join(but, 'liste.json'), JSON.stringify(Object.keys(ok).sort())); const n = Object.keys(ok).length, manque = IMPORTANTES.filter(k => !ok[k]);
  for (let i = 0; i < notes.length; i += 40) console.log(`::notice title=logos ${n}/${B.LISTE.length} ${manque.length ? 'manque ' + manque : ''}::${notes.slice(i, i + 40).join('%0A')}`);
  app.exit(n < B.LISTE.length * .6 ? 1 : 0);
}).catch(e => { console.log('::error::' + e.message); app.exit(1); });
