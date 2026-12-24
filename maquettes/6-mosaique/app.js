(() => {
const D = Donnees, $ = s => document.querySelector(s), J = 864e5, NB = '\u00a0';
const E = '#1b1026', B = '#ffffff';
// tete : bandeau de la banque, fond : premier compte, clair : second compte
const TEINTES = {
  france:  { tete: '#1a35cf', fond: '#2546f0', clair: '#1a35cf', second: '#4a5cf0', texte: B },
  westpac: { tete: '#ff5630', fond: '#ff6f4d', clair: '#ff8c70', second: '#ff947a', texte: E },
  crypto:  { tete: '#fdb913', fond: '#ffcb3d', clair: '#ffd968', second: '#ffd968', texte: E },
  bricks:  { tete: '#07573f', fond: '#0b6f51', clair: '#07573f', second: '#0b6f51', texte: B } };
const banque = id => D.BANQUES.find(b => b.id === id), compte = id => D.COMPTES.find(c => c.id === id);
const vars = t => `--tete:${t.tete};--fond:${t.fond};--clair:${t.clair};--texte:${t.texte}`;
const T = d => Date.parse(d + 'T00:00:00Z'), AUJ = T(D.AUJ);
const total = () => D.COMPTES.reduce((s, c) => s + c.eur, 0);
const signe = (v, dev, k) => (v < 0 ? '−' : '+') + NB + D.argent(Math.abs(v), dev, k);
const mt = (v, dev = 'EUR') => { const [a, b] = D.argent(v, dev).split(','); return `<span class="mt">${a}<small>,${b}</small></span>`; };
const disque = b => `<span class="disque" style="color:${b.couleur}">${b.sigle}</span>`;
const moisAn = t => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(t);

function ajuste(el, large, max) { el.style.fontSize = '100px'; el.style.fontSize = Math.floor(Math.min(max, 100 * large / el.offsetWidth)) + 'px'; }

/* ---------- Graphique ---------- */
function graphe(svg, o) {
  const { W, H, m, past, fut = [], t0, t1, dev } = o, tout = past.concat(fut.slice(1));
  const vus = tout.filter(p => p.t >= t0 && p.t <= t1);
  const haut = Math.max(...vus.map(p => p.v), 1), brut = haut / o.lignes, p10 = 10 ** Math.floor(Math.log10(brut));
  const pas = [1, 2, 2.5, 5, 10].map(k => k * p10).find(k => k >= brut), max = haut * 1.04;
  const X = t => m.g + (t - t0) / (t1 - t0) * (W - m.g - m.d), Y = v => H - m.b - v / max * (H - m.h - m.b);
  const ligne = l => l.map((p, i) => (i ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('');
  let s = `<clipPath id="${svg.id}k"><rect x="${m.g}" y="0" width="${W - m.g - m.d}" height="${H}"/></clipPath>`;
  const xa = X(AUJ), futur = fut.length && t1 > AUJ;
  if (futur) { const x = Math.max(xa, m.g); s += `<rect x="${x}" y="${m.h - 34}" width="${W - m.d - x}" height="${H - m.b - m.h + 34}" fill="${o.zone}"/>`; }
  for (let v = 0; v <= max; v += pas) s += `<line class="grille" x1="${m.g}" x2="${W - m.d}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${m.g - 12}" y="${Y(v) + 5}" text-anchor="end">${D.argent(v, dev, 0)}</text>`;
  const mois = (t1 - t0) / J / 30.44, sm = [1, 2, 3, 6, 12, 24, 60, 120].find(k => mois / k <= 8), d = new Date(t0);
  let k = d.getUTCFullYear() * 12 + d.getUTCMonth(); k = Math.ceil(k / sm) * sm;
  for (;; k += sm) { const t = Date.UTC(Math.floor(k / 12), k % 12, 1); if (t > t1) break; const x = X(t); if (x < m.g + 24 || x > W - m.d - 30) continue;
    s += `<text x="${x}" y="${H - m.b + 25}" text-anchor="middle">${sm >= 12 ? k / 12 : new Intl.DateTimeFormat('fr-FR', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(t)}</text>`; }
  s += `<g clip-path="url(#${svg.id}k)"><path class="trait" d="${ligne(past)}"/>${fut.length ? `<path class="trait futur" d="${ligne(fut)}"/>` : ''}</g>`;
  if (o.jour && t0 < AUJ && t1 >= AUJ) { const yv = Y(past.at(-1).v), g = xa > W - m.d - 110;
    s += `<line x1="${xa}" x2="${xa}" y1="${m.h - 34}" y2="${H - m.b}" stroke="currentColor" stroke-width="2"/><text x="${xa + (g ? 1 : -1)}" y="${m.h - 43}" text-anchor="${g ? 'end' : 'start'}" style="font-size:16px;font-weight:700">Aujourd’hui</text><circle cx="${xa}" cy="${yv}" r="6" fill="currentColor"/>`; }
  else if (!o.jour) s += `<circle cx="${xa}" cy="${Y(past.at(-1).v)}" r="6" fill="currentColor"/>`;
  if (futur) { const f = fut.at(-1); if (f.t <= t1 + J) s += `<circle cx="${X(f.t)}" cy="${Y(f.v)}" r="6" fill="${o.zone}" stroke="currentColor" stroke-width="2.5"/>`; }
  s += '<g class="vise"></g>';
  svg.setAttribute('width', W); svg.setAttribute('height', H); svg.innerHTML = s;
  const vise = svg.querySelector('.vise'), bul = $('#bul');
  svg.onpointerleave = () => { vise.innerHTML = ''; bul.hidden = true; };
  svg.onpointermove = e => { const r = svg.getBoundingClientRect(), t = t0 + (e.clientX - r.left - m.g) / (W - m.g - m.d) * (t1 - t0);
    const p = vus.reduce((a, b) => Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a, vus[0]); if (!p) return;
    const x = X(p.t), y = Y(p.v);
    vise.innerHTML = `<line x1="${x}" x2="${x}" y1="${m.h - 34}" y2="${H - m.b}" stroke="currentColor"/><circle cx="${x}" cy="${y}" r="6" fill="currentColor"/>`;
    bul.innerHTML = `${D.dateFr(p.d)}${p.t > AUJ ? ', si rien ne change' : ''}<b>${D.argent(p.v, dev)}</b>`; bul.hidden = false;
    // L'étiquette passe à gauche (la courbe monte) et se cale au-dessus du tracé qu'elle surplombe.
    const lb = bul.offsetWidth, gx = x - lb - 14 > m.g ? x - lb - 14 : x + 14;
    const sommet = Math.min(y, ...vus.filter(q => X(q.t) > gx - 8 && X(q.t) < gx + lb + 8).map(q => Y(q.v)));
    bul.style.left = Math.max(8, Math.min(innerWidth - lb - 8, gx + r.left)) + 'px';
    bul.style.top = Math.max(44, r.top + m.h - 32, sommet + r.top - bul.offsetHeight - 14) + 'px'; };
}
const pts = l => l.map(p => ({ ...p, t: T(p.d) }));

/* ---------- Mosaïque : la surface de chaque banque est sa part exacte du total ---------- */
function mosaique() {
  const W = innerWidth, H = innerHeight - 36, ht = Math.round(H * .475), S = total(), part = id => D.totalBanque(id) / (S || 1), borne = (v, a, b) => Math.max(a, Math.min(b, v || 0));
  // Westpac occupe toute la hauteur à droite, les autres se rangent sous le total.
  const w = part('westpac'), g = borne((W * H - w * W * H) / (H - w * ht), W * .55, W - 330), reste = 1 - w, hb = H - ht;
  // Planchers : une très petite banque garde de quoi rester lisible.
  const lf = borne(g * part('france') / reste, 330, g - 290), lp = g - lf, hc = borne(hb * part('crypto') / (part('crypto') + part('bricks')), 180, hb - 180);
  const place = { france: [0, ht, lf, hb], westpac: [g, 0, W - g, H], crypto: [lf, ht, lp, hc], bricks: [lf, ht + hc, lp, hb - hc] };
  const M = $('#mosaique'), h = D.totalHistorique, dif = S - h[0].v;
  M.innerHTML = `<section class="bloc total" style="left:0;top:0;width:${g}px;height:${ht}px"><h1>Tout mon argent</h1>${mt(S)}
    <p class="delta" style="top:112px"><b>${signe(dif, 'EUR', 0)}</b>en deux ans, depuis<br>le ${D.dateFr(h[0].d)}</p>
    <button class="plein" data-maj>Mettre à jour un solde</button><svg id="ct"></svg></section>` +
    D.BANQUES.map(b => { const [x, y, l, k] = place[b.id], t = TEINTES[b.id], cs = [...D.comptesDe(b.id)].sort((a, c) => c.eur - a.eur), et = l < 330, th = et ? 80 : 92, tb = D.totalBanque(b.id), n = cs.length;
      let yy = th;
      return `<section class="bloc ${et ? 'etroit' : ''}" style="left:${x}px;top:${y}px;width:${l + .5}px;height:${k + .5}px;${vars(t)}"><div class="tete">${disque(b)}<span>${b.nom}</span><span class="t">${D.eur(tb)}</span></div>` +
        cs.map((c, i) => { const hh = n === 1 ? k - th : borne((k - th) * c.eur / tb, 72, k - th - 72), s = `<a class="cpt ${hh < 100 && !et ? 'ligne' : hh < 190 ? 'serre' : ''}" href="#compte-${c.id}" style="top:${yy}px;height:${hh + .5}px;background:${i ? t.second : t.fond}"><div class="nom">${c.nom}</div><div>${mt(c.solde, c.devise)}</div>${c.devise === 'AUD' ? `<div class="eur">${D.eur(c.eur)}</div>` : ''}</a>`; yy += hh; return s; }).join('') + '</section>'; }).join('');
  M.querySelectorAll('.cpt').forEach(a => { const c = compte(a.hash.slice(8)), n = a.querySelector('.mt'), r = a.offsetHeight;
    ajuste(n, a.offsetWidth - 106 - (a.classList.contains('ligne') ? 220 : 0), Math.min(1.9 * Math.sqrt(c.eur), a.classList.contains('ligne') ? r * .62 : r - (c.devise === 'AUD' ? 72 : 44))); });
  ajuste(M.querySelector('.total .mt'), g - 330, 216);
  const past = pts(h); past.at(-1).v = S;
  graphe($('#ct'), { W: Math.floor(g), H: ht - 262, m: { g: 104, d: 32, h: 36, b: 40 }, past, t0: past[0].t, t1: AUJ, dev: 'EUR', lignes: 3 });
}

/* ---------- Un compte, plein écran ---------- */
let mois = 120, ouvert = null;
function vueCompte(c) {
  const b = banque(c.banque), t = TEINTES[c.banque], V = $('#compte'), dev = c.devise;
  V.style.cssText = vars(t);
  V.innerHTML = `<div class="haut"><a class="retour" href="#"><svg width="20" height="14" viewBox="0 0 20 14"><path d="M19 7H2M8 1L2 7l6 6"/></svg>Tous les comptes</a>
    <div class="qui">${disque(b)}<span>${b.nom}</span><b>${c.nom}</b></div>${mt(c.solde, dev)}
    <button class="plein" data-maj="${c.id}">Mettre à jour un solde</button>
    <dl class="faits">${dev === 'AUD' ? `<div><dt>En euros</dt><dd>${D.eur(c.eur)}</dd></div>` : ''}<div><dt>Taux</dt><dd>${c.taux ? String(c.taux).replace('.', ',') + NB + '% par an' : 'Non rémunéré'}</dd></div><div><dt>Mis à jour le</dt><dd>${D.dateFr(c.historique.at(-1).d)}</dd></div></dl></div>
    <div class="graphe"><h2></h2><p></p>${c.taux ? `<div class="horizon" role="group" aria-label="Horizon">${[[12, '1 an'], [60, '5 ans'], [120, '10 ans'], [360, '30 ans']].map(([m, l]) => `<button data-m="${m}">${l}</button>`).join('')}</div>` : ''}<svg class="c" id="cc"></svg></div>
    <aside class="cote"><h2>Derniers mouvements</h2><ul>${D.MOUVEMENTS[c.id].map(([d, l, v]) => `<li><span>${l}</span><b>${signe(v, dev)}</b><time>${D.dateFr(d)}</time></li>`).join('')}</ul></aside>`;
  const past = pts(c.historique), svg = $('#cc'); let fut, t0, t1, min, max;
  const m = { g: 116, d: 32, h: 56, b: 48 };
  const trace = () => { const G = svg.parentNode; graphe(svg, { W: G.offsetWidth, H: G.offsetHeight - 98, m, past, fut, t0, t1, dev, jour: true, zone: t.clair, lignes: 4 }); };
  const cadre = () => { fut = c.taux ? pts(D.prevoir(c, mois)) : []; min = t0 = past[0].t; max = t1 = c.taux ? fut.at(-1).t : AUJ;
    V.querySelectorAll('.horizon button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.m === mois));
    const f = fut.at(-1), [h2, p] = V.querySelectorAll('.graphe>h2,.graphe>p');
    h2.textContent = f ? `Si rien ne change, ${D.argent(f.v, dev, 0)} en ${moisAn(f.t)}` : 'Le solde depuis deux ans';
    p.textContent = f ? (dev === 'AUD' ? `Soit ${D.eur(f.v * c.fx, 0)} au cours actuel, sans rien ajouter ni retirer.` : 'Sans rien ajouter ni retirer.') : 'Ce compte ne rapporte pas d’intérêts.';
    trace(); };
  V.onclick = e => { const x = e.target.closest('[data-m]'); if (x) { mois = +x.dataset.m; cadre(); } };
  svg.onwheel = e => { e.preventDefault(); const r = svg.getBoundingClientRect(), q = Math.max(0, Math.min(1, (e.clientX - r.left - m.g) / (r.width - m.g - m.d)));
    const c0 = t0 + q * (t1 - t0), l = Math.min(max - min, Math.max(60 * J, (t1 - t0) * (e.deltaY > 0 ? 1.2 : 1 / 1.2)));
    t0 = Math.max(min, Math.min(max - l, c0 - q * l)); t1 = t0 + l; trace(); svg.onpointermove(e); };
  cadre(); V.retrace = trace;
}

/* ---------- Navigation : le bloc grandit jusqu'à remplir la fenêtre ---------- */
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const decoupe = id => { const a = document.querySelector(`#mosaique a[href="#compte-${id}"]`).getBoundingClientRect(); return `inset(${Math.max(0, a.top - 36)}px ${Math.max(0, innerWidth - a.right)}px ${Math.max(0, innerHeight - a.bottom)}px ${a.left}px)`; };
function route(anime) {
  const c = compte((location.hash.match(/^#compte-(.+)/) || [])[1]), V = $('#compte'), barre = $('.barre'), opt = { duration: calme ? 0 : 380, easing: 'cubic-bezier(.7,0,.2,1)' };
  $('#bul').hidden = true; V.getAnimations().forEach(a => a.cancel());
  const plein = 'inset(0px 0px 0px 0px)', avant = ouvert; ouvert = c ? c.id : null;
  barre.classList.toggle('teinte', !!c); barre.style.cssText = c ? vars(TEINTES[c.banque]) : '';
  $('#mosaique').inert = !!c;
  if (c) { V.hidden = false; vueCompte(c); if (anime && !avant) V.animate({ clipPath: [decoupe(c.id), plein] }, opt); }
  else if (anime && avant) V.animate({ clipPath: [plein, decoupe(avant)] }, opt).onfinish = () => V.hidden = true;
  else V.hidden = true;
}
addEventListener('hashchange', () => route(true));
addEventListener('keydown', e => { if (e.key === 'Escape' && ouvert && !$('#maj').open) location.hash = ''; });

/* ---------- Mettre à jour un solde ---------- */
const dlg = $('#maj'), quel = $('#quel'), champ = $('#solde');
quel.innerHTML = D.BANQUES.map(b => `<optgroup label="${b.nom}">${D.comptesDe(b.id).map(c => `<option value="${c.id}">${c.nom}</option>`).join('')}</optgroup>`).join('');
const remplit = () => { const c = compte(quel.value); champ.value = D.argent(c.solde, c.devise).slice(0, -2); $('#dev').textContent = c.devise === 'AUD' ? '$' : '€'; $('#err').textContent = ''; champ.focus(); champ.select(); };
quel.onchange = remplit; $('#annuler').onclick = () => dlg.close();
$('#ok').onclick = e => { e.preventDefault(); const s = champ.value.replace(/\s/g, '').replace(',', '.'), v = Number(s), c = compte(quel.value);
  if (!s || !isFinite(v) || v < 0) { $('#err').textContent = 'Écrivez un montant, par exemple 1 250,40.'; champ.focus(); return; }
  c.solde = v; c.eur = v * c.fx; c.historique.at(-1).v = v; dlg.close(); mosaique(); if (ouvert) vueCompte(compte(ouvert)); };
$('#ia').onclick = e => { const b = $('#bulle'); b.hidden = !b.hidden; e.currentTarget.setAttribute('aria-expanded', !b.hidden); };
document.addEventListener('click', e => { const x = e.target.closest('[data-maj]'); if (x) { dlg.showModal(); if (x.dataset.maj) quel.value = x.dataset.maj; remplit(); }
  if (!e.target.closest('#ia')) { $('#bulle').hidden = true; $('#ia').setAttribute('aria-expanded', false); } });

addEventListener('resize', () => { mosaique(); if (ouvert) $('#compte').retrace(); });
mosaique(); route(false);
document.fonts.ready.then(() => { mosaique(); if (ouvert) $('#compte').retrace(); });
})();
