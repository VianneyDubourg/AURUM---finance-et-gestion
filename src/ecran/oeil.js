// L'œil : cache les montants à l'écran. On ne touche qu'au texte affiché, jamais aux champs, aux messages à envoyer ni aux fichiers : les vrais chiffres restent dessous.
'use strict';
const Oeil = (() => {
  const signes = [...new Set([...Object.values(K.MONNAIES).map(x => x[1]), ...Object.keys(K.MONNAIES), ...Object.keys(K.CRYPTOS), 'euros'])].sort((a, b) => b.length - a.length).map(s => s.replace(/[$]/g, '\\$&')).join('|'), E = '[ \\u00a0\\u202f]';
  const MONTANT = new RegExp(`(?:[+−-]${E}?)?\\d+(?:${E}\\d{3})*(?:[.,]\\d+)?${E}?(?=(?:${signes})(?![A-Za-zÀ-ÿ]))`, 'g'), masquer = t => t.replace(MONTANT, '••••\u00a0');
  const SAUF = 'textarea,script,style,option,[contenteditable],[data-clair]', ATTRS = ['title', 'aria-label']; let cache = false, garde = new Map(); // garde : ce qui était écrit, pour le remettre
  const texte = n => { if (!n.parentElement || n.parentElement.closest(SAUF)) return; const v = n.data, m = masquer(v); if (m !== v) { garde.set(n, { v, m }); n.data = m; } };
  const cacheGros = e => { if (!e.childNodes[0]?.data || !e.lastElementChild?.matches('small')) return; const a = e.childNodes[0], b = e.lastElementChild.firstChild; if (b?.nodeType !== 3 || masquer(a.data + b.data) === a.data + b.data) return; const s = b.data.replace(/^[,.]\d+/, ''); garde.set(a, { v: a.data, m: '••••' }); garde.set(b, { v: b.data, m: s }); a.data = '••••'; b.data = s; };
  const attributs = e => { if (e.closest(SAUF)) return; for (const a of ATTRS) { const v = e.getAttribute(a); if (!v) continue; const m = masquer(v); if (m !== v) { garde.set(e, { ...garde.get(e), [a]: { v, m } }); e.setAttribute(a, m); } } };
  const passer = r => { if (r.nodeType === 3) return texte(r); if (r.nodeType !== 1) return; attributs(r); if (r.matches('.montant')) cacheGros(r); r.querySelectorAll('.montant').forEach(cacheGros); r.querySelectorAll('[title],[aria-label]').forEach(attributs); const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); while (w.nextNode()) texte(w.currentNode); };
  // Avant que l'écran ne se dessine : un montant n'apparaît pas, même un instant.
  const veille = new MutationObserver(l => { for (const x of l) if (x.type === 'childList') x.addedNodes.forEach(passer); else if (x.type === 'attributes') attributs(x.target); else texte(x.target); if (garde.size > 3000) for (const n of garde.keys()) if (!n.isConnected) garde.delete(n); });
  const poser = c => {
    if (c !== cache) { cache = c; document.documentElement.classList.toggle('montants-caches', c); veille.disconnect(); if (c) { passer(document.body); veille.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS }); } else { for (const [n, x] of garde) if (n.nodeType === 3) { if (n.data === x.m) n.data = x.v; } else for (const a of ATTRS) if (x[a] && n.getAttribute(a) === x[a].m) n.setAttribute(a, x[a].v); garde = new Map(); } }
    const b = $('[data-oeil]'); if (b) b.outerHTML = bouton();
  };
  const bouton = () => `<button data-oeil aria-pressed="${cache}" title="${cache ? 'Montrer les montants' : 'Cacher les montants'}">${cache ? I.oeilferme : I.oeil}${cache ? 'Montants cachés' : 'Montants visibles'}</button>`;
  document.addEventListener('click', e => { if (e.target.closest('[data-oeil]')) { poser(!cache); $('[data-oeil]')?.focus(); } });
  return { poser, bouton, masquer, get cache() { return cache; } };
})();
