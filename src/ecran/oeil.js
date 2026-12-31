// L'œil : cache les montants à l'écran. On ne touche qu'au texte affiché, jamais aux champs, aux messages à envoyer ni aux fichiers : les vrais chiffres restent dessous.
'use strict';
const Oeil = (() => {
  const signes = [...new Set([...Object.values(K.MONNAIES).map(x => x[1]), ...Object.keys(K.MONNAIES), ...Object.keys(K.CRYPTOS), 'euros'])].sort((a, b) => b.length - a.length).map(s => s.replace(/[$]/g, '\\$&')).join('|'), E = '[ \\u00a0\\u202f]';
  const MONTANT = new RegExp(`(?:[+−-]${E}?)?\\d+(?:${E}\\d{3})*(?:[.,]\\d+)?${E}?(?=(?:${signes})(?![A-Za-zÀ-ÿ]))`, 'g'), DIT = /(gardé |l’autre disait )[−-]?\d[\d ]*(?:,\d+)?(?=$|[,;. ])/g, masquer = t => t.replace(MONTANT, '••••\u00a0').replace(DIT, '$1••••');
  const SAUF = 'textarea,script,style,option,[contenteditable],[data-clair]', ATTRS = ['title', 'aria-label', 'placeholder']; let cache = false, garde = new Map(); // garde : ce qui était écrit, pour le remettre
  // Le flou cache un faux nombre, écrit par le style : le vrai n'est nulle part dans la page. m-c entoure le texte, m-f est la partie floue ; ni l'un ni l'autre n'est touché par le style des pages.
  const el = (nom, t) => { const e = document.createElement(nom); if (t) e.textContent = t; return e; }, COUPES = [[MONTANT, () => 0], [DIT, m => m[1].length]];
  const entourer = (n, bouts) => { const c = el('m-c'); for (const [t, flou] of bouts) c.append(flou ? el('m-f') : t); garde.set(c, { n, bouts }); n.replaceWith(c); };
  const couper = v => { const z = []; for (const [R, saut] of COUPES) for (const m of v.matchAll(R)) z.push([m.index + saut(m), m.index + m[0].length]); z.sort((a, b) => a[0] - b[0]); const r = []; let i = 0; for (const [a, b] of z) { if (a < i) continue; if (a > i) r.push([v.slice(i, a)]); const t = v.slice(a, b), nu = t.trimEnd(); r.push([nu, true]); if (nu !== t) r.push([t.slice(nu.length)]); i = b; } if (i < v.length) r.push([v.slice(i)]); return r; };
  const texte = n => {
    const p = n.parentElement; if (!p || p.closest(SAUF) || p.closest('m-c')) return; const v = n.data, m = masquer(v); if (m === v) return;
    if (p instanceof SVGElement) { const f = v.replace(MONTANT, 'B BBB\u00a0'); garde.set(n, { v, m: f }); n.data = f; p.classList.remove('net'); p.classList.add('flou'); } else entourer(n, couper(v));
  };
  const cacheGros = e => { const a = e.childNodes[0], b = e.lastElementChild?.matches('small') && e.lastElementChild.firstChild; if (a?.nodeType !== 3 || b?.nodeType !== 3 || masquer(a.data + b.data) === a.data + b.data) return; const m = b.data.replace(/^[,.]\d+/, ''); garde.set(b, { v: b.data, m }); b.data = m; entourer(a, [[a.data, true]]); };
  const attributs = e => { if (e.closest(SAUF) && !e.matches('textarea')) return; for (const a of ATTRS) { const v = e.getAttribute(a); if (!v) continue; const m = masquer(v); if (m !== v) { garde.set(e, { ...garde.get(e), [a]: { v, m } }); e.setAttribute(a, m); } } };
  const passer = r => { if (r.nodeType === 3) return texte(r); if (r.nodeType !== 1) return; attributs(r); if (r.matches('.montant')) cacheGros(r); r.querySelectorAll('.montant').forEach(cacheGros); r.querySelectorAll('[title],[aria-label],[placeholder]').forEach(attributs); const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(texte); };
  // Avant que l'écran ne se dessine : un montant n'apparaît pas, même un instant.
  const veille = new MutationObserver(l => { for (const x of l) if (x.type === 'childList') x.addedNodes.forEach(passer); else if (x.type === 'attributes') attributs(x.target); else texte(x.target); if (garde.size > 3000) for (const n of garde.keys()) if (!n.isConnected) garde.delete(n); });
  // Le vrai montant apparaît flou, puis devient net ; ensuite la page redevient exactement ce qu'elle était.
  let fin = null; const finir = () => { fin?.(); fin = null; };
  const montrer = () => {
    const l = []; for (const [n, x] of garde) if (x.n) { n.replaceChildren(...x.bouts.map(([t, flou]) => flou ? el('m-f', t) : t)); n.className = 'net'; l.push(() => n.replaceWith(x.n)); } else if (n.nodeType === 3) { if (n.data === x.m) n.data = x.v; const p = n.parentElement; if (p?.classList.contains('flou')) { p.classList.replace('flou', 'net'); l.push(() => p.classList.remove('net')); } } else for (const a of ATTRS) if (x[a] && n.getAttribute(a) === x[a].m) n.setAttribute(a, x[a].v);
    let fait = false; fin = () => { if (!fait) { fait = true; l.forEach(f => f()); } }; setTimeout(fin, 600);
  };
  const poser = c => {
    if (c !== cache) { finir(); cache = c; document.documentElement.classList.toggle('montants-caches', c); veille.disconnect(); if (c) { passer(document.body); veille.takeRecords(); veille.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS }); } else { montrer(); garde = new Map(); } }
    const b = $('[data-oeil]'); if (b) b.outerHTML = bouton();
  };
  const bouton = () => `<button data-oeil aria-pressed="${cache}" title="${cache ? 'Montrer les montants' : 'Cacher les montants'}">${cache ? I.oeilferme : I.oeil}${cache ? 'Montants cachés' : 'Montants visibles'}</button>`;
  document.addEventListener('click', e => { if (e.target.closest('[data-oeil]')) { poser(!cache); $('[data-oeil]')?.focus(); } });
  return { poser, bouton, masquer, get cache() { return cache; } };
})();
