(() => {
const D = window.Donnees, $ = s => document.querySelector(s), J = 864e5;
const num = d => Date.parse(d + 'T00:00:00Z') / J, iso = n => new Date(n * J).toISOString().slice(0, 10);
const T = num(D.AUJ), T0 = num(D.COMPTES[0].historique[0].d), W = 1600;
const banque = id => D.BANQUES.find(b => b.id === id);
const mois = d => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d * J));
const court = d => new Intl.DateTimeFormat('fr-FR', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(d * J));
const signe = (v, dev = 'EUR') => (v < 0 ? '−\u00a0' : '+\u00a0') + D.argent(Math.abs(v), dev);
const crayon = '<svg viewBox="0 0 16 16"><path d="M2.500 13.500l.7-3.200 7.600-7.600 2.500 2.500-7.600 7.600z"/></svg>';
const TEINTE = { btc: '#5a4cc0', courant: '#17705f', livret: '#1c7e69', choice: '#ab1f3c', life: '#cb3a3a', parts: '#f3a05a' };
const PILE = ['btc', 'courant', 'livret', 'choice', 'life', 'parts'].map(i => D.COMPTES.find(c => c.id === i));

// Série complète d'un compte : passé jour par jour, puis avenir mois par mois.
let MOIS;
const preparer = c => { c.eur = c.solde * c.fx; c.fut = D.prevoir(c, 400); MOIS = c.fut.map(p => num(p.d)); };
D.COMPTES.forEach(preparer);
const iMois = t => { let i = Math.round((t - T) / 30.4369); i = Math.max(0, Math.min(400, i)); return i; };
const caler = t => t <= T ? Math.round(t) : MOIS[iMois(t)];
const val = (c, t) => t <= T ? c.historique[Math.max(0, Math.round(t - T0))].v : c.fut[iMois(t)].v;
const somme = t => D.COMPTES.reduce((s, c) => s + val(c, t) * c.fx, 0);

/* ---------- Vue d'ensemble ---------- */
// Deux échelles accolées, dites sous l'axe : deux ans passés à gauche, trente ans à venir à droite.
const XA = 800, XF = 1574, TF = MOIS[360], BAS = 850, HAUT = 268;
const X = t => t <= T ? (t - T0) / (T - T0) * XA : XA + (t - T) / (TF - T) * (XF - XA);
const inv = x => x <= XA ? T0 + x / XA * (T - T0) : T + (x - XA) / (XF - XA) * (TF - T);
let cur = T, Y, marques;
const passe = Array.from({ length: 366 }, (_, i) => T0 + i * 2), avenir = () => MOIS.filter(t => X(t) < W + 4);
const trace = P => P.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');

function dessinerScene() {
  const max = somme(TF); Y = v => BAS - v / max * (BAS - HAUT);
  let h = '', base = { p: passe.map(() => 0), f: avenir().map(() => 0) };
  PILE.forEach((c, k) => {
    for (const [cle, ts] of [['p', passe], ['f', avenir()]]) {
      const b = base[cle], s = ts.map((t, i) => b[i] + val(c, t) * c.fx), neuf = k && PILE[k - 1].banque !== c.banque;
      const d = trace(ts.map((t, i) => [X(t), Y(s[i])])) + trace(ts.map((t, i) => [X(t), Y(b[i])]).reverse()).replace('M', 'L') + 'Z';
      h += `<path d="${d}" fill="${TEINTE[c.id]}" opacity="${cle === 'p' ? 1 : .9}"/>`;
      if (neuf) h += `<path d="${trace(ts.map((t, i) => [X(t), Y(b[i])]))}" stroke="#042f3a" stroke-opacity=".55" stroke-width="1.500"/>`;
      base[cle] = s;
    }
  });
  h += `<path d="${trace(passe.map((t, i) => [X(t), Y(base.p[i])]))}" stroke="#fff" stroke-width="2"/>`;
  h += `<path d="${trace(avenir().map((t, i) => [X(t), Y(base.f[i])]))}" stroke="#fff" stroke-width="2" stroke-dasharray="7 6"/>`;
  // Repères de montant, posés là où la courbe les franchit.
  for (const n of [20000, 40000, 60000]) {
    const t = [...passe, ...avenir()].find(t => somme(t) >= n); if (!t) continue;
    h += `<g class="repere" data-x="${X(t)}" data-y="${Y(n)}"><path d="M${X(t) - 104} ${Y(n)}H${X(t) - 5}" stroke="#fff" stroke-opacity=".6" stroke-width="1"/><text x="${X(t) - 104}" y="${Y(n) - 7}">${D.eur(n, 0)}</text></g>`;
  }
  // Nom de chaque banque dans sa bande.
  let bas = 0;
  [...new Set(PILE.map(c => c.banque))].forEach(b => {
    const v = PILE.filter(c => c.banque === b).reduce((s, c) => s + val(c, inv(1530)) * c.fx, 0), ep = Y(bas) - Y(bas + v);
    if (ep > 15) h += `<text x="1558" y="${Y(bas + v / 2) + (ep > 40 ? 5 : 4)}" text-anchor="end" style="font-weight:640;font-size:${ep > 40 ? 17 : 14}px${b === 'bricks' ? ';fill:#40190a' : ''}">${banque(b).nom}</text>`;
    bas += v;
  });
  h += `<rect y="${BAS}" width="1600" height="150" fill="#04262f"/>`;
  for (let m = 1; m < 24; m++) { const x = X(num(iso(T0 + 8 + m * 30.44).slice(0, 7) + '-01')); h += `<path d="M${x} ${BAS}v5" stroke="#fff" stroke-opacity=".45"  stroke-width="1"/>`; }
  for (let a = 2028; a <= 2056; a++) h += `<path d="M${X(num(a + '-01-01'))} ${BAS}v5" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>`;
  marques = [['2025-01-01', 'janv. 2025'], ['2025-07-01', 'juil. 2025'], ['2026-01-01', 'janv. 2026'], ['2026-07-01', 'juil. 2026'], [D.AUJ, 'Aujourd’hui'], ...[2030, 2035, 2040, 2045, 2050, 2055].map(a => [a + '-01-01', '' + a])]
    .map(([d, l]) => ({ x: Math.max(48, X(num(d))), l }));
  h += marques.map((m, i) => `<text id="mq${i}" x="${m.x}" y="${BAS + 41}" text-anchor="middle"${m.x === XA ? ' style="font-weight:640"' : ''}>${m.l}</text>`).join('');
  h += `<g style="opacity:.78"><text x="400" y="930" text-anchor="middle">Deux ans passés</text><text x="1187" y="930" text-anchor="middle">Trente ans à venir, si rien ne change</text></g>`;
  h += `<path d="M${XA} ${Y(somme(T))}V${BAS + 12}" stroke="#fff" stroke-width="1.500" stroke-opacity=".85"/>`;
  h += `<path id="fil" stroke="#fff" stroke-width="2"/><circle id="point" r="7" fill="#fff" stroke="#04333f" stroke-width="3"/>`;
  $('#scene').innerHTML = h;
}

function dessinerListe() {
  $('#liste').innerHTML = `<h2></h2>` + D.BANQUES.map(b => `<div class="bq"><span class="disc" style="background:${b.couleur}">${b.sigle}</span><span>${b.nom}</span><span data-b="${b.id}"></span></div>` +
    D.comptesDe(b.id).map(c => `<a class="cp" href="#compte-${c.id}"><b style="font-weight:500">${c.nom}</b><span data-d="${c.id}"></span><span data-c="${c.id}"></span></a>`).join('')).join('') +
    `<button class="maj">${crayon}Mettre à jour un solde</button>`;
}

function placer(t) {
  cur = Math.max(T0, Math.min(TF, caler(t))); if (Math.abs(X(cur) - XA) < 5) cur = T; if (cur < T) cur = Math.round(cur);
  const x = X(cur), v = somme(cur), auj = somme(T), y = Y(v), fut = cur > T;
  const quand = cur === T ? 'Aujourd’hui' : fut ? mois(cur) : D.dateFr(iso(cur));
  $('#heros .quand').textContent = cur === T ? 'Aujourd’hui, vous avez en tout' : fut ? `En ${mois(cur)}, si rien ne change` : `Le ${quand}`;
  $('#heros .somme').innerHTML = D.eur(v).replace(/(,\d+.€)/, '<small>$1</small>');
  const H = D.totalHistorique, an = H[H.length - 366];
  $('#heros .ecart').textContent = cur === T ? `${signe(auj - an.v)} en un an` : fut ? `${signe(v - auj)} par rapport à aujourd’hui` : `${signe(auj - v)} depuis cette date`;
  $('#liste h2').textContent = cur === T ? 'Soldes aujourd’hui' : fut ? `Soldes prévus en ${quand}` : `Soldes au ${quand}`;
  D.COMPTES.forEach(c => { const s = val(c, cur); $(`[data-c=${c.id}]`).textContent = D.eur(s * c.fx); $(`[data-d=${c.id}]`).textContent = c.devise === 'AUD' ? D.argent(s, 'AUD') : ''; });
  D.BANQUES.forEach(b => $(`[data-b=${b.id}]`).textContent = D.eur(D.comptesDe(b.id).reduce((s, c) => s + val(c, cur) * c.fx, 0)));
  // Le total flotte au-dessus de la courbe, sans jamais la toucher ni passer sur la liste.
  const e = $('#heros'), w = e.offsetWidth, hh = e.offsetHeight, g = Math.max(446, Math.min(x - w + 8, W - w - 30));
  let haut = y; for (let q = g - 20; q <= Math.min(1600, g + w + 20); q += 10) haut = Math.min(haut, Y(somme(caler(inv(q)))));
  const top = Math.max(50, haut - hh - 26); e.style.transform = `translate(${g}px,${top}px)`;
  document.querySelectorAll('.repere').forEach(r => { const rx = +r.dataset.x, ry = +r.dataset.y; r.style.opacity = (x > rx - 112 && x < rx + 8) || rx > g - 12 && rx - 104 < g + w + 12 && ry > top - 8 && ry - 22 < top + hh + 8 ? 0 : 1; });
  const dessous = x > g - 4 && x < g + w + 30;
  $('#fil').setAttribute('d', `M${x} ${dessous ? Math.min(y, top + hh + 6) : y}V${BAS + 20}`);
  $('#point').setAttribute('cx', x); $('#point').setAttribute('cy', y);
  const p = $('#poignee'); p.lastElementChild.previousElementSibling.textContent = quand; const pw = p.offsetWidth, px = Math.max(10, Math.min(W - pw - 10, x - pw / 2));
  p.style.transform = `translateX(${px}px)`; p.setAttribute('aria-valuetext', `${quand}, ${D.eur(v)}`); p.setAttribute('aria-valuemin', 2025); p.setAttribute('aria-valuemax', 2056); p.setAttribute('aria-valuenow', iso(cur).slice(0, 4));
  marques.forEach((m, i) => { const l = m.l.length * 4 + 8; $('#mq' + i).style.opacity = m.x + l > px && m.x - l < px + pw ? 0 : 1; });
}
let ech = 1; const posX = e => e.clientX / ech;
for (const s of ['#surface', '#poignee']) {
  const el = $(s); let dx = null;
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); dx = s === '#poignee' ? X(cur) - posX(e) : 0; if (!dx) placer(inv(posX(e))); });
  el.addEventListener('pointermove', e => { if (dx !== null) placer(inv(Math.max(0, Math.min(W, posX(e) + dx)))); });
  for (const f of ['pointerup', 'pointercancel']) el.addEventListener(f, () => dx = null);
}
$('#poignee').addEventListener('keydown', e => {
  const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 12, PageDown: -12 }[e.key];
  if (s) { e.preventDefault(); let t = cur + s * 30.44; if ((cur - T) * (t - T) < 0) t = T; placer(t); } else if (e.key === 'Home') placer(T0); else if (e.key === 'End') placer(TF);
});

/* ---------- Vue d'un compte ---------- */
let C = null, a0, a1, fin, GY; const GB = 800, GH = 375, MAXT = MOIS[360];
const GX = t => (t - a0) / (a1 - a0) * W, ginv = x => a0 + x / W * (a1 - a0);
const horizon = ans => { a0 = T0; a1 = fin = MOIS[ans * 12]; dessinerCompte(); };

function ouvrir(id) {
  C = D.COMPTES.find(c => c.id === id); const b = banque(C.banque), aud = C.devise === 'AUD', taux = String(C.taux).replace('.', ',');
  $('#fiche').innerHTML = `<div class="qui"><span class="disc" style="background:${b.couleur}">${b.sigle}</span><div><small>${b.nom}</small>${C.nom}</div></div>
   <div class="solde">${D.argent(C.solde, C.devise)}<button class="maj">${crayon}Mettre à jour un solde</button></div>
   <dl>${aud ? `<div><dt>Soit</dt><dd>${D.eur(C.eur)}</dd></div>` : ''}<div>${C.taux ? `<dt>Taux</dt><dd>${taux}\u00a0% par an</dd>` : '<dd>Non rémunéré</dd>'}</div><div><dt>Mis à jour le</dt><dd>${D.dateFr(C.historique.at(-1).d)}</dd></div></dl>`;
  $('#mouv').innerHTML = `<h2>Derniers<br>mouvements</h2><ol>` + D.MOUVEMENTS[id].map(m => `<li><time>${D.dateFr(m[0])}</time>${m[1]}<b>${signe(m[2], C.devise)}</b></li>`).join('') + '</ol>';
  if (C.taux) horizon(10); else { a0 = T0; a1 = T + 40; fin = null; dessinerCompte(); }
}
function graduations() {
  const an = (a1 - a0) / 365.25, r = []; const pas = an > 20 ? 60 : an > 13 ? 24 : an > 3.5 ? 12 : an > 1.5 ? 3 : an > .6 ? 2 : an > .25 ? 1 : 0;
  if (!pas) { const j = an > .1 ? 14 : 7; for (let t = Math.ceil(a0 / j) * j; t < a1; t += j) r.push([t, new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(t * J))]); return r; }
  for (let m = 2024 * 12; m < 2058 * 12; m++) { if (m % pas) continue; const t = num(`${m / 12 | 0}-${String(m % 12 + 1).padStart(2, '0')}-01`); if (t > a0 && t < a1) r.push([t, pas >= 12 ? '' + (m / 12) : court(t)]); }
  return r;
}
function dessinerCompte() {
  const P = C.historique.map(p => [num(p.d), p.v]).filter(p => p[0] >= a0 - 2 && p[0] <= a1 + 2);
  const F = C.taux ? C.fut.map((p, i) => [MOIS[i], p.v]).filter(p => p[0] >= a0 - 32 && p[0] <= a1 + 32) : [];
  const max = Math.max(...P.map(p => p[1]), ...F.filter(p => p[0] <= a1 + 1).map(p => p[1])) * 1.01; GY = v => GB - v / max * (GB - GH);
  const px = L => L.map(p => [GX(p[0]), GY(p[1])]), aire = L => L.length > 1 ? trace(px(L)) + `L${GX(L.at(-1)[0])} ${GB}L${GX(L[0][0])} ${GB}Z` : '';
  const col = C.id === 'parts' ? '#b4551b' : TEINTE[C.id];
  let h = `<defs><linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".92"/><stop offset="1" stop-color="${col}" stop-opacity=".86"/></linearGradient></defs>
   <path d="${aire(P)}" fill="${col}"/><path d="${aire(F)}" fill="url(#gf)"/>`;
  const brut = max / 4.6, p10 = 10 ** Math.floor(Math.log10(brut)), pas = [1, 2, 2.5, 5, 10].map(k => k * p10).find(k => k >= brut);
  for (let n = pas; n < max; n += pas) {
        // Montants au bord gauche, sinon à droite, au-dessus ou au-dessous du filet : jamais sur la courbe.
    const dr = Math.min(1572, GX(T) > 900 ? GX(T) - 16 : 1572), yl = GY(n);
    const libre = (g, dy) => { for (let q = g - 8; q <= g + 88; q += 4) { const t = caler(Math.max(T0, Math.min(C.taux ? MAXT : T, ginv(q)))), yc = GY(val(C, t)); if (yc > yl + dy - 17 && yc < yl + dy + 8) return false; } return true; };
    const pos = [[28, -7], [28, 19], [dr - 80, -7], [dr - 80, 19]].find(p => libre(...p));
    h += `<path d="M0 ${GY(n)}H1600" stroke="#fff" stroke-opacity=".2" stroke-width="1"/>`; if (pos) h += `<text x="${pos[0] === 28 ? 28 : dr}" y="${yl + pos[1]}"${pos[0] === 28 ? '' : ' text-anchor="end"'}>${D.argent(n, C.devise, 0)}</text>`;
  }
  if (P.length > 1) h += `<path d="${trace(px(P))}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`;
  if (F.length > 1) h += `<path d="${trace(px(F))}" stroke="#fff" stroke-width="2" stroke-dasharray="7 6"/>`;
  h += `<rect y="${GB}" width="1600" height="200" fill="#04262f"/>`;
  const xa = GX(T), vu = xa >= 0 && xa <= W, pa = Math.max(56, Math.min(1544, xa));
  if (vu) h += `<path d="M${xa} ${GY(C.solde) }V${GB + 8}" stroke="#fff" stroke-width="1.500"/><circle cx="${xa}" cy="${GY(C.solde)}" r="7" fill="#fff" stroke="#04333f" stroke-width="3"/><rect x="${pa - 50}" y="${GB + 6}" width="100" height="26" rx="13" fill="#fff"/><text x="${pa}" y="${GB + 24}" text-anchor="middle" style="fill:#04333f;font-weight:640">Aujourd’hui</text>`;
  let der = -99;
  for (const [t, l] of graduations()) { const x = GX(t), d = l.length * 4 + 4; if (x - d < 12 || x + d > 1588 || (vu && Math.abs(x - pa) < 56 + d) || x - d < der + 14) continue; der = x + d; h += `<path d="M${x} ${GB}v5" stroke="#fff" stroke-opacity=".5" stroke-width="1"/><text x="${x}" y="${GB + 24}" text-anchor="middle">${l}</text>`; }
  h += '<path id="gfil" stroke="#fff" stroke-width="1"/><circle id="gpt" r="0" fill="#fff" stroke="#04333f" stroke-width="3"/>';
  $('#graphe').innerHTML = h;
  if (C.taux) { const v = val(C, fin); $('#futur').innerHTML = `<h2>Si rien ne change,<br>${D.argent(v, C.devise, 0)} en ${mois(fin)}</h2>${C.devise === 'AUD' ? `<p>soit ${D.eur(v * C.fx, 0)}</p>` : ''}<div class="duree" role="group" aria-label="Durée affichée">${[1, 5, 10, 30].map(n => `<button data-n="${n}" aria-pressed="${a0 === T0 && a1 === MOIS[n * 12]}">${n} an${n > 1 ? 's' : ''}</button>`).join('')}</div>`; }
  else $('#futur').innerHTML = '';
}
const cacher = () => { $('#bulle').hidden = true; $('#gfil')?.setAttribute('d', ''); $('#gpt')?.setAttribute('r', 0); };
function survol(e) {
  const t = caler(Math.max(T0, Math.min(C.taux ? MAXT : T, ginv(posX(e))))), v = val(C, t), x = GX(t), y = GY(v), b = $('#bulle');
  $('#gfil').setAttribute('d', `M${x} ${y}V${GB}`); $('#gpt').setAttribute('cx', x); $('#gpt').setAttribute('cy', y); $('#gpt').setAttribute('r', 6);
  b.hidden = false; b.innerHTML = `${t > T ? 'Prévu le ' : ''}${D.dateFr(iso(t))}<b>${D.argent(v, C.devise)}</b>`;
  // La bulle se pose au-dessus du tracé qu'elle surplombe, sans remonter sur l'en-tête.
  const lb = b.offsetWidth, gx = Math.max(12, Math.min(W - lb - 12, x - lb / 2)); let haut = y;
  for (let q = gx; q <= gx + lb; q += 4) haut = Math.min(haut, GY(val(C, caler(Math.max(T0, Math.min(C.taux ? MAXT : T, ginv(q)))))));
  b.style.transform = `translate(${gx}px,${Math.max(290, haut - b.offsetHeight - 16)}px)`;
}
$('#zone').addEventListener('pointermove', survol); $('#zone').addEventListener('pointerleave', cacher);
$('#zone').addEventListener('wheel', e => {
  e.preventDefault(); const lim = C.taux ? MAXT : T + 40, x = posX(e), t = ginv(x); let s = (a1 - a0) * (e.deltaY > 0 ? 1.18 : 1 / 1.18);
  s = Math.max(45, Math.min(lim - T0, s)); a0 = t - x / W * s; a1 = a0 + s; if (a0 < T0) { a0 = T0; a1 = a0 + s; } if (a1 > lim) { a1 = lim; a0 = a1 - s; }
  if (C.taux && a1 > T + 20) fin = MOIS[Math.max(1, iMois(a1))]; dessinerCompte(); survol(e);
}, { passive: false });
$('#futur').addEventListener('click', e => { const n = e.target.dataset.n; if (n) { horizon(+n); $(`[data-n="${n}"]`).focus({ preventScroll: true }); } });

/* ---------- Mise à jour manuelle d'un solde ---------- */
const dlg = $('#maj'), f = dlg.querySelector('form');
f.c.innerHTML = D.BANQUES.map(b => `<optgroup label="${b.nom}">${D.comptesDe(b.id).map(c => `<option value="${c.id}">${c.nom}</option>`).join('')}</optgroup>`).join('');
const remplir = () => { const c = D.COMPTES.find(c => c.id === f.c.value); f.v.value = D.argent(c.solde, c.devise).slice(0, -2); f.querySelector('i').textContent = c.devise === 'AUD' ? '$' : '€'; f.v.setCustomValidity(''); };
f.c.onchange = remplir; f.v.oninput = () => f.v.setCustomValidity('');
document.addEventListener('click', e => { if (e.target.closest('.maj')) { if (C) f.c.value = C.id; remplir(); dlg.showModal(); f.v.focus(); f.v.select(); } });
f.querySelector('.annuler').onclick = () => dlg.close();
f.onsubmit = e => {
  const s = f.v.value.replace(/[\s\u00a0\u202f€$]/g, '').replace(',', '.'), n = Number(s);
  if (!s || !isFinite(n) || n < 0) { e.preventDefault(); f.v.setCustomValidity('Entrez un montant, par exemple 1 250,00'); f.v.reportValidity(); return; }
  const c = D.COMPTES.find(c => c.id === f.c.value); c.solde = n; c.historique.at(-1).v = n; preparer(c); dessinerScene(); placer(cur); if (C) ouvrir(C.id);
};

$('#ia').onclick = () => { const e = $('#etat-ia'), o = !e.textContent; e.textContent = o ? 'Aucune IA n’est connectée à vos comptes.' : ''; $('#ia').setAttribute('aria-expanded', o); };

/* ---------- Navigation ---------- */
function route() {
  const id = location.hash.replace('#compte-', ''), ok = D.COMPTES.some(c => c.id === id); cacher();
  $('#compte').hidden = !ok; $('#ensemble').hidden = ok; if (ok) ouvrir(id); else { C = null; placer(cur); }
}
const taille = () => { ech = Math.min(innerWidth / 1600, innerHeight / 1000); $('#app').style.transform = ech === 1 ? '' : `scale(${ech})`; };
addEventListener('resize', taille); addEventListener('hashchange', route); taille(); dessinerListe(); dessinerScene(); route();
document.fonts.ready.then(() => { if (!C) placer(cur); });
})();
