// Avant de fabriquer le logiciel : prend le logo de chaque banque connue sur son site et le range dans src/logos. Une banque sans logo garde ses initiales.
const { app } = require('electron'), fs = require('node:fs'), path = require('node:path'), B = require('../src/commun/banques'), { logoDuSite, image, lire, petit } = require('../src/principal/logos');
const but = path.join(__dirname, '../src/logos'), IMPORTANTES = ['boursobank', 'westpac', 'bitstack', 'bricks', 'revolut', 'wise', 'creditagricole', 'bnpparibas', 'societegenerale', 'caissedepargne', 'commonwealthbank'];
app.whenReady().then(async () => {
  fs.rmSync(but, { recursive: true, force: true }); fs.mkdirSync(but, { recursive: true }); const file = [...B.LISTE], ok = {}, notes = [], fin = Date.now() + 4 * 6e4;
  const un = async b => {
    let i = null, d = ''; const large = () => i?.getSize().width || 0, voir = (x, o) => { if (x && x.getSize().width > large()) { i = petit(x); d = o; } };
    for (const s of b.sites) { if (large() >= 57) break; voir(await logoDuSite(s).catch(() => null), 'site'); for (const u of [`https://www.google.com/s2/favicons?domain=${s}&sz=128`, `https://www.google.com/s2/favicons?domain=www.${s}&sz=128`, `https://icons.duckduckgo.com/ip3/${s}.ico`]) if (large() < 57) voir(await lire(u).then(x => image(x.b)).catch(() => null), 'moteur'); }
    if (!i || i.getSize().width < 32) return notes.push(`${b.nom}: aucun`); const p = i.toBitmap(); for (let k = 0; k < p.length; k += 4) [p[k], p[k + 2]] = [p[k + 2], p[k]]; // BGRA vers RGBA
    fs.writeFileSync(path.join(but, b.id + '.png'), i.toPNG()); const m = B.dominante(p); ok[b.id] = B.accorder(b.couleur, m); notes.push(`${b.nom}: ${i.getSize().width} ${d} ${b.couleur}/${m || 'gris'}${ok[b.id] === b.couleur ? '' : ' > ' + ok[b.id]}`);
  };
  await Promise.all(Array.from({ length: 12 }, async () => { while (file.length && Date.now() < fin) await un(file.shift()); }));
  fs.writeFileSync(path.join(but, 'liste.json'), JSON.stringify(ok)); const n = Object.keys(ok).length, manque = IMPORTANTES.filter(k => !ok[k]);
  for (let i = 0; i < notes.length; i += 40) console.log(`::notice title=logos ${n}/${B.LISTE.length} ${manque.length ? 'manque ' + manque : ''}::${notes.slice(i, i + 40).join('%0A')}`);
  app.exit(n < B.LISTE.length * .6 ? 1 : 0);
}).catch(e => { console.log('::error::' + e.message); app.exit(1); });
