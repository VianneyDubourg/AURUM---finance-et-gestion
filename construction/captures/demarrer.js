// La première ouverture. Le chemin affiché est un exemple : celui de cet ordinateur ne parle à personne.
module.exports = async ({ p, photo, choisir, taille, D }) => {
  const R = l => reperer(p, l), porte = '#porte .carte';
  await taille(1000, 760); await photo('demarrer-bienvenue', { cadre: porte, points: await R(['[data-neuf]', '[data-ouvrir]']) });
  await choisir(D); await p.click('[data-neuf]'); await p.waitForSelector('#p-nom'); await p.fill('#p-nom', 'Alex'); await p.fill('#p-a', 'exemple-long'); await p.fill('#p-b', 'exemple-long'); await p.evaluate(() => { $('#porte .chemin').textContent = 'C:\\Users\\Alex\\Nextcloud\\Aurum'; });
  await photo('demarrer-creation', { cadre: porte, marge: 24, points: await R(['~#porte .chemin', '#p-nom', '#p-a', '#p-1', '#p-2', '#porte .principal']) });
  await p.press('#p-b', 'Enter'); await p.waitForSelector('#boite .cle'); await photo('demarrer-cle', { cadre: '#boite', points: await R(['#boite .cle', '[data-copie]', '#boite .principal']) });
  await p.click('.principal >> text=notée'); await p.waitForSelector('#menu a'); await p.click('[data-verrou]'); await p.waitForSelector('#v-mdp');
  await photo('demarrer-verrou', { cadre: porte, marge: 40, points: await R(['#v-mdp', '#porte .principal', '<[data-oubli]', '<[data-autre]']) });
};
module.exports.vide = true;
// Place les pastilles sans cacher le texte : au milieu du bord gauche ; « < » en dehors, à gauche ; « > » en dehors, à droite ; « _ » dessous ; « ~ » juste avant un texte centré. À appeler juste avant la photo, page déjà défilée.
// Une banque dont le logo de cet ordinateur est faux (src/logos n'est pas dans le dépôt) reprend ses initiales, comme une banque sans logo.
const reperer = module.exports.reperer = (p, l, haut) => p.evaluate(([l, haut]) => {
  if (haut) $(haut).scrollIntoView(); document.querySelectorAll('[data-repere]').forEach(e => e.remove());
  for (const [f, c] of [['bricks', '#1a3dff'], ['westpac', '#d5002b']]) $$(`.tuile.logo img[src*="${f}"]`).forEach(i => { const t = i.parentElement; t.className = 'tuile'; t.style.cssText = `background:${c};color:#fff`; t.textContent = f[0].toUpperCase(); });
  return l.map((q, n) => { const s = q[0], e = $$(q.replace(/^[<>_~]/, '')).find(x => x.checkVisibility()); if (!e) return q; const b = e.getBoundingClientRect(); let x = b.left; if (s === '~') { const r = document.createRange(); r.selectNodeContents(e); x = r.getBoundingClientRect().left - 20; } else if (s === '<') x -= 17; else if (s === '>') x = b.right + 17; else if (s === '_') x += b.width / 2;
    const y = s === '_' ? b.bottom + 14 : b.top + Math.min(b.height, 64) / 2, m = document.createElement('i'); m.dataset.repere = n; m.style.cssText = `position:fixed;left:${x - 1}px;top:${y - 1}px;width:1px;height:1px`; document.body.append(m); return `[data-repere="${n}"]`; });
}, [l, haut]);
