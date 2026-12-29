// La documentation : chaque chapitre, lien, capture et schéma existe. Et l'outil de recherche ne casse pas.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), K = require('../src/commun/calcul');
const D = path.join(__dirname, '../src/aide'), S = JSON.parse(fs.readFileSync(path.join(D, 'sommaire.json'), 'utf8')), L = S.flatMap(p => p.chapitres), md = Object.fromEntries(L.map(c => [c.id, fs.readFileSync(path.join(D, c.id + '.md'), 'utf8').replace(/\r/g, '')]));
const ancre = t => K.simple(t.replace(/[*`]/g, '')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), titres = Object.fromEntries(Object.entries(md).map(([i, t]) => [i, new Set([...t.matchAll(/^#{2,3} (.+)$/gm)].map(x => ancre(x[1])))]));
const ecran = fs.readdirSync(path.join(__dirname, '../src/ecran')).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(__dirname, '../src/ecran', f), 'utf8')).join('\n'), pages = new Set([...ecran.matchAll(/Pages\.(\w+) = /g)].map(x => x[1]));
test('chaque chapitre a un titre, un résumé et des liens qui marchent', () => {
  assert.equal(new Set(L.map(c => c.id)).size, L.length); const vues = new Set();
  for (const [i, t] of Object.entries(md)) {
    assert.match(t, /^# .+\n+[^#\n>!`|-]/, `${i} : titre puis résumé`); assert.equal((t.match(/^```/gm) || []).length % 2, 0, `${i} : bloc pas fermé`); assert.ok(!/```quiz|&nbsp;|00A0|\p{Extended_Pictographic}/u.test(t), `${i} : forme inconnue`);
    for (const [, u] of t.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) { assert.ok(fs.existsSync(path.join(D, u)), `${i} : ${u}`); vues.add(path.basename(u)); }
    for (const [, u] of t.matchAll(/(?<!!)\[[^\]]+\]\(([^)]+)\)/g)) {
      const a = u.match(/^aurum:([\w-]+)$/), c = u.match(/^([\w-]+)\.md(?:#([\w-]+))?$/), s = u.match(/^#([\w-]+)$/);
      if (a) assert.ok(pages.has(a[1]), `${i} : page ${u}`); else if (c) { assert.ok(md[c[1]], `${i} : ${u}`); if (c[2]) assert.ok(titres[c[1]].has(c[2]), `${i} : ${u}`); } else if (s) assert.ok(titres[i].has(s[1]), `${i} : ${u}`);
      else assert.match(u, /^https:\/\/(www\.(service-public\.(gouv\.)?fr|legifrance\.gouv\.fr|anil\.org|visale\.fr)\/|github\.com\/VianneyDubourg\/AURUM---finance-et-gestion\/)/, `${i} : ${u}`);
    }
    for (const [, b] of t.matchAll(/^```schema\n([\s\S]*?)^```/gm)) assert.match(b, /^(flux|frise|choix|calcul)\n.+/, `${i} : schéma`);
  }
  assert.deepEqual(fs.readdirSync(path.join(D, 'images')).filter(f => !vues.has(f)), [], 'captures qui ne servent pas');
});
test('le bouton « Aide sur cette page » a un chapitre pour chaque page', () => { const l = L.flatMap(c => c.pages || []); assert.equal(new Set(l).size, l.length); for (const p of pages) if (p !== 'aide') assert.ok(l.includes(p), p); for (const p of l) assert.ok(pages.has(p), p); });
