// La documentation : des chapitres écrits dans src/aide/*.md, avec schémas et captures. Ajouter un chapitre = un fichier et une ligne dans sommaire.json.
'use strict';
const AIDE = { d: null, q: '', retour: null, vu: '' }, ENCADRES = { NOTE: 'Bon à savoir', IMPORTANT: 'À retenir', WARNING: 'Attention', TIP: 'Exemple' };
const ancre = t => K.simple(t.replace(/[*`]/g, '')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const VIDES = new Set('de la le les un une des du mon ma mes ton ta tes son sa ses comment que quoi qui est ai as et ou en au aux ce ca je tu il on pour dans avec quand pourquoi faire fait dois peux'.split(' '));
const net = t => K.simple(t).replace(/œ/g, 'oe').replace(/[^a-z0-9%€]+/g, ' ').trim(), motsDe = q => { const l = net(q).split(' ').filter(m => m.length > 1), u = l.filter(m => !VIDES.has(m)); return u.length ? u : l; };
const lusCle = () => `aide-${S.acces.id}`, lus = () => { try { return new Set(JSON.parse(localStorage.getItem(lusCle()) || '[]')); } catch { return new Set(); } }, garderLus = s => localStorage.setItem(lusCle(), JSON.stringify([...s]));

// Un petit Markdown : tout est échappé d'abord, rien d'autre que ces formes ne devient une balise.
const enLigne = t => h(t).replace(/`([^`]+)`/g, '<kbd>$1</kbd>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => /^aurum:[\w/-]+$/.test(u) ? `<a class="lien" href="#${u.slice(6)}">${a}</a>` : /^[\w-]+\.md(#[\w-]+)?$/.test(u) ? `<a class="lien" href="#aide/${u.replace('.md', '').replace('#', '.')}">${a}</a>` : /^#[\w-]+$/.test(u) ? `<button class="lien" data-saut="${u.slice(1)}">${a}</button>` : /^https:\/\//.test(u) ? `<button class="lien" data-dehors="${u}">${a}</button>` : a);
const SCHEMAS = {
  flux: l => `<ol class="s-flux ${l.length > 4 ? 'long' : ''}">${l.map(([a, b]) => `<li><b>${enLigne(a)}</b>${b ? `<span>${enLigne(b)}</span>` : ''}</li>`).join('')}</ol>`,
  frise: l => `<ol class="s-frise">${l.map(([d, a, b]) => `<li><em>${enLigne(d)}</em><div><b>${enLigne(a || '')}</b>${b ? `<span>${enLigne(b)}</span>` : ''}</div></li>`).join('')}</ol>`,
  choix: ([[q], ...l]) => `<div class="s-choix"><p>${enLigne(q)}</p><ul style="--n:${l.length}">${l.map(([a, b]) => `<li><em>${enLigne(a)}</em><span>${enLigne(b || '')}</span></li>`).join('')}</ul></div>`,
  calcul: l => `<ul class="s-calcul">${l.map(([a, v], i) => `<li ${i === l.length - 1 ? 'class="fin"' : ''}><span>${enLigne(a)}</span><b>${enLigne(v || '')}</b></li>`).join('')}</ul>` };
function lireMd(md) {
  const L = md.replace(/\r/g, '').split('\n'), R = [], titres = []; let i = 0, titre = '', resume = '', cases = 0;
  const suite = f => { const r = []; while (i < L.length && f(L[i])) r.push(L[i++]); return r; }, elements = (l, re) => { const r = []; for (const x of l) if (re.test(x)) r.push(x.replace(re, '')); else r[r.length - 1] += ' ' + x.trim(); return r; };
  while (i < L.length) {
    const x = L[i]; if (!x.trim()) { i++; continue; }
    if (x.startsWith('```')) { const g = x.slice(3).trim(); i++; const c = suite(y => !y.startsWith('```')); i++; if (g === 'schema') { const [s, ...r] = c.filter(y => y.trim()); R.push(`<figure class="schema">${(SCHEMAS[s.trim()] || SCHEMAS.flux)(r.map(y => y.split('|').map(z => z.trim())))}</figure>`); } else R.push(`<pre>${h(c.join('\n'))}</pre>`); continue; }
    const t = x.match(/^(#{1,3}) (.+)/); if (t) { i++; if (t[1].length === 1) titre = t[2]; else { const a = ancre(t[2]); if (t[1].length === 2) titres.push([a, t[2]]); R.push(`<h${t[1].length} id="t-${a}">${enLigne(t[2])}</h${t[1].length}>`); } continue; }
    const im = x.match(/^!\[([^\]]*)\]\((images\/[\w.-]+)\)\s*$/); if (im) { i++; R.push(`<figure class="capture"><button data-grand="${im[2]}" aria-label="Agrandir : ${h(im[1])}"><img src="../aide/${im[2]}" alt="${h(im[1])}" loading="lazy"></button><figcaption>${enLigne(im[1])}</figcaption></figure>`); continue; }
    if (x.startsWith('>')) { const l = suite(y => y.startsWith('>')).map(y => y.replace(/^> ?/, '')), g = l[0].match(/^\[!(\w+)\]/)?.[1]; if (g) l.shift(); R.push(`<aside class="e-${(g || 'NOTE').toLowerCase()}"><b>${ENCADRES[g] || ENCADRES.NOTE}</b>${lireMd(l.join('\n')).corps}</aside>`); continue; }
    if (/^- \[[ x]\] /.test(x)) { const l = elements(suite(y => /^(- \[[ x]\] | {2,}\S)/.test(y)), /^- \[[ x]\] /); R.push(`<ul class="a-cocher">${l.map(y => `<li><label><input type="checkbox" data-case="${cases++}"><span>${enLigne(y)}</span></label></li>`).join('')}</ul>`); continue; }
    if (/^- /.test(x)) { const l = elements(suite(y => /^(- (?!\[[ x]\] )| {2,}\S)/.test(y)), /^- /); R.push(`<ul>${l.map(y => `<li>${enLigne(y)}</li>`).join('')}</ul>`); continue; }
    if (/^\d+\. /.test(x)) { const l = elements(suite(y => /^(\d+\. | {2,}\S)/.test(y)), /^\d+\. /); R.push(`<ol class="etapes">${l.map(y => `<li><span>${enLigne(y)}</span></li>`).join('')}</ol>`); continue; }
    if (x.startsWith('|')) { const l = suite(y => y.startsWith('|')).filter(y => !/^\|[\s:|-]+\|$/.test(y)).map(y => y.replace(/^\||\|\s*$/g, '').split('|').map(z => z.trim())), [a, ...r] = l; R.push(`<div class="defile"><table><tr>${a.map(y => `<th>${enLigne(y)}</th>`).join('')}</tr>${r.map(y => `<tr>${y.map(z => `<td>${enLigne(z)}</td>`).join('')}</tr>`).join('')}</table></div>`); continue; }
    const p = [L[i++], ...suite(y => y.trim() && !/^(#{1,3} |```|!\[|>|- |\d+\. |\|)/.test(y))].join(' '); if (titre && !resume && !R.length) resume = p; else R.push(`<p>${enLigne(p)}</p>`);
  }
  return { titre, resume, titres, corps: R.join('\n') };
}
const enTexte = md => md.replace(/^```.*$/gm, '').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[!\w+\]/g, '').replace(/^- \[[ x]\] /gm, '').replace(/^[>#\-|\s]+/gm, '').replace(/[*`|]/g, ' ').replace(/\s+/g, ' ');
async function chargerAide() {
  if (AIDE.d) return AIDE.d; const { sommaire, textes } = await appel('aide'), liste = [];
  const parties = sommaire.map(p => ({ nom: p.nom, chapitres: p.chapitres.filter(c => textes[c.id]).map(c => { const r = { ...c, md: textes[c.id], ...lireMd(textes[c.id]), partie: p.nom, n: liste.length + 1 }; r.minutes = Math.max(1, Math.round(enTexte(r.md).split(' ').length / 180)); liste.push(r); return r; }) }));
  return AIDE.d = { parties, liste };
}
const chapitreDe = page => AIDE.d?.liste.find(c => c.pages?.includes(page))?.id;
function sections(c) { // pour la recherche : le texte de chaque partie du chapitre
  const r = [{ a: '', t: c.titre, x: '' }]; let code = false; for (const y of c.md.split('\n')) { if (y.startsWith('```')) code = !code; const t = !code && y.match(/^#{2,3} (.+)/); if (t) r.push({ a: ancre(t[1]), t: t[1].replace(/[*`]/g, ''), x: '' }); else if (!/^# /.test(y)) r.at(-1).x += y + '\n'; } return r.map(s => ({ ...s, x: enTexte(s.x) }));
}
function chercherAide(q) {
  const mots = motsDe(q); if (!mots.length) return []; const r = [];
  for (const c of AIDE.d.liste) for (const s of c.sections ||= sections(c).map(s => ({ ...s, T: net(s.t), X: net(s.x), C: net(c.titre) }))) { if (!mots.some(m => s.T.includes(m) || s.X.includes(m))) continue; r.push({ c, s, n: mots.filter(m => s.T.includes(m) || s.X.includes(m) || s.C.includes(m)).length, note: mots.reduce((k, m) => k + (s.T.includes(m) ? 5 : 0) + Math.min(4, s.X.split(m).length - 1), 0) }); }
  const max = Math.max(0, ...r.map(x => x.n)); return r.filter(x => x.n === max).sort((a, b) => b.note - a.note).slice(0, 12); /* tous les mots, sinon ce qui en a le plus */
}
const extrait = (x, q) => { const m = motsDe(q), l = x.split(/(?<=[.!?:]) /), i = Math.max(0, l.findIndex(p => m.some(y => net(p).includes(y)))), t = l.slice(i, i + 2).join(' '); return t.length > 190 ? t.slice(0, 190).replace(/\s\S*$/, '') + '…' : t; };

Pages.aide = async (vue, k) => {
  const [id0, saut] = (k || '').split('.'), cle = k || ''; if (AIDE.vu === cle && $('[data-aide]', vue)) return; // un changement venu d'ailleurs ne fait pas perdre l'endroit où on lit
  try { await chargerAide(); } catch (e) { return message(e.message); } if (route()[0] !== 'aide' || (route()[1] || '') !== (k || '')) return;
  const change = AIDE.vu !== cle || !$('[data-aide]', vue); AIDE.vu = cle; const c = AIDE.d.liste.find(x => x.id === id0); if (c) pageChapitre(vue, c); else pageSommaire(vue);
  const ret = AIDE.retour && !/^aide/.test(AIDE.retour) ? `<a class="retour" href="#${h(AIDE.retour)}">${I.retour}Revenir où j’étais</a>` : ''; if (ret) vue.insertAdjacentHTML('afterbegin', ret);
  if (change) requestAnimationFrame(() => { const t = saut && $(`#t-${CSS.escape(saut)}`, vue); if (t) t.scrollIntoView(); if (!$('#boite').open) vue.focus({ preventScroll: true }); /* pour que les touches de défilement marchent */ });
};
function pageSommaire(vue) {
  const L = AIDE.d.liste, vus = lus(), faits = L.filter(c => vus.has(c.id)).length, suivant = L.find(c => !vus.has(c.id));
  vue.innerHTML = `<div data-aide data-clair class="aide-som"><div class="tete"><div><h1 class="page">Documentation</h1><p class="g">Tout Aurum et les bases de la location, expliqués depuis zéro.</p></div><label class="cherche">${I.loupe}<input id="cherche-aide" type="search" placeholder="Une question, un mot…" value="${h(AIDE.q)}" aria-label="Rechercher dans la documentation"></label></div>
    <div id="aide-res"></div><div id="aide-parties">${suivant ? `<a class="continuer" href="#aide/${suivant.id}"><span><b>${faits ? 'Continuer' : 'Commencer'} : ${h(suivant.titre)}</b><small>${faits ? `${faits} chapitre${faits > 1 ? 's' : ''} lu${faits > 1 ? 's' : ''} sur ${L.length}` : `${L.length} chapitres courts, à lire dans l’ordre ou selon ton besoin`}</small></span>${I.retour}</a>` : ''}
    ${AIDE.d.parties.map((p, n) => `<section><h2><small>Partie ${n + 1}</small>${h(p.nom)}</h2><ol class="chapitres">${p.chapitres.map(x => `<li><a href="#aide/${x.id}"><em class="${vus.has(x.id) ? 'lu' : ''}">${vus.has(x.id) ? I.coche : x.n}</em><span><b>${h(x.titre)}</b><small>${enLigne(x.resume)}</small></span><i>${x.minutes} min</i></a></li>`).join('')}</ol></section>`).join('')}</div></div>`;
  const t = $('#cherche-aide'), voir = () => { AIDE.q = t.value; const r = chercherAide(AIDE.q), actif = motsDe(AIDE.q).length > 0; $('#aide-parties').hidden = actif; $('#aide-res').innerHTML = !actif ? '' : r.length ? `<ul class="trouves">${r.map(({ c, s }) => `<li><a href="#aide/${c.id}${s.a ? '.' + s.a : ''}"><b>${h(s.t)}</b><small>${h(c.titre === s.t ? c.partie : c.titre)}</small><span>${h(extrait(s.x, AIDE.q))}</span></a></li>`).join('')}</ul>` : '<p class="g">Rien trouvé. Essaie un mot plus simple : loyer, caution, photo.</p>'; };
  t.oninput = voir; voir();
}
function pageChapitre(vue, c) {
  const L = AIDE.d.liste, i = L.indexOf(c), avant = L[i - 1], apres = L[i + 1];
  vue.innerHTML = `<div data-aide data-clair class="aide-chap"><article><a class="retour" href="#aide">${I.retour}Sommaire</a><p class="g fil">Partie ${AIDE.d.parties.findIndex(p => p.nom === c.partie) + 1}, ${h(c.partie)}. Chapitre ${c.n}, ${c.minutes} min</p><h1>${h(c.titre)}</h1><p class="chapeau">${enLigne(c.resume)}</p>${c.corps}
    <div class="suivre">${avant ? `<a class="discret bord" href="#aide/${avant.id}">${I.retour}Précédent</a>` : ''}<span class="vide"></span><button class="principal" data-lu>${apres ? 'J’ai compris, suite' : 'J’ai compris, terminer'}</button></div></article>
    <nav class="dans" aria-label="Dans ce chapitre"><b>Dans ce chapitre</b>${c.titres.map(([a, t]) => `<button data-saut="${a}">${enLigne(t)}</button>`).join('')}</nav></div>`;
  const sur = (q, f) => $$(q, vue).forEach(b => b.onclick = () => f(b));
  sur('[data-saut]', b => $(`#t-${CSS.escape(b.dataset.saut)}`, vue)?.scrollIntoView({ behavior: 'smooth' })); sur('[data-dehors]', tenter(b => appel('aideLien', b.dataset.dehors))); sur('[data-grand]', b => grandeImage(b.dataset.grand, $('img', b).alt));
  sur('[data-lu]', () => { const s = lus(); s.add(c.id); garderLus(s); AIDE.q = ''; aller(apres ? `aide/${apres.id}` : 'aide'); });
  const cochees = `${lusCle()}-${c.id}`; let C; try { C = new Set(JSON.parse(localStorage.getItem(cochees) || '[]')); } catch { C = new Set(); } $$('[data-case]', vue).forEach(x => { x.checked = C.has(x.dataset.case); x.onchange = () => { C[x.checked ? 'add' : 'delete'](x.dataset.case); localStorage.setItem(cochees, JSON.stringify([...C])); boutons(); }; });
  const boutons = () => $$('.a-cocher', vue).forEach(u => { const l = $$('[data-case]', u), un = l.some(x => x.checked); let b = u.nextElementSibling; if (!b?.matches('[data-decocher]')) { b = document.createElement('button'); b.className = 'lien'; b.dataset.decocher = ''; b.textContent = 'Tout décocher'; b.onclick = () => { for (const x of l) { x.checked = false; C.delete(x.dataset.case); } localStorage.setItem(cochees, JSON.stringify([...C])); l[0].focus(); b.hidden = true; }; u.after(b); } b.hidden = !un; }); boutons();
}
function grandeImage(src, alt) { const B = $('#boite'); B.className = 'visionneuse'; B.innerHTML = `<figure><img src="../aide/${h(src)}" alt="${h(alt)}"><figcaption><span>${h(alt)}</span><i class="vide"></i><button class="principal" data-f>Fermer</button></figcaption></figure>`; $('[data-f]', B).onclick = () => B.close(); B.showModal(); $('[data-f]', B).focus(); }
// « Aide » en haut de la fenêtre, ou F1 : le chapitre qui parle de la page ouverte.
const ouvrirAide = tenter(async () => { if (!S) return; await chargerAide(); const [p] = route(); if (p === 'aide') return aller('aide'); AIDE.retour = location.hash.slice(1); const c = chapitreDe(p); aller(c ? `aide/${c}` : 'aide'); });
