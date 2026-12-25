// Courbe SVG : passé plein, futur en pointillé, lecture au survol, zoom à la molette ou aux boutons, déplacement à la souris.
'use strict';
const Courbe = (() => {
  const { num, iso } = K, J = 864e5, HAUT = 46, BAS = 32; let suivi = null, n = 0, page = 0; const doux = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('scroll', () => { page = performance.now(); }, true);
  const rond = v => { const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
  const jm = (t, o) => new Intl.DateTimeFormat('fr-FR', { ...o, timeZone: 'UTC' }).format(new Date(t * J));
  function reperes(t0, t1, L) {
    const max = Math.max(2, Math.floor(L / 105)), jours = t1 - t0, r = [];
    if (jours < 100) { const pas = [1, 2, 7, 14, 28].find(p => jours / p <= max) || 28; for (let t = Math.floor(t1); t > t0; t -= pas) r.push([t, jm(t, { day: 'numeric', month: 'short' })]); return r; }
    const pas = [1, 2, 3, 6, 12, 24, 60].find(p => jours / 30.4 / p <= max) || 120, d = new Date(t0 * J);
    for (let m = Math.ceil((d.getUTCFullYear() * 12 + d.getUTCMonth()) / pas) * pas; ; m += pas) { const t = Date.UTC(Math.floor(m / 12), m % 12, 1) / J; if (t > t1) return r; if (t >= t0) r.push([t, pas >= 12 ? String(m / 12) : jm(t, { month: 'short', year: 'numeric' })]); }
  }
  // o : { passe:[{d,v}], futur, couleur, format(v,k), debut, fin, surVue }
  return (boite, o) => {
    let P = o.passe.map(p => [num(p.d), p.v]); if (P.length === 1) P = [[P[0][0] - 1, P[0][1]], P[0]];
    const F = o.futur ? o.futur.map(p => [num(p.d), p.v]) : null, auj = P.at(-1)[0], MIN = P[0][0], MAX = F ? F.at(-1)[0] : auj, cle = 'aire' + ++n;
    let t0 = Math.max(MIN, o.debut ?? MIN), t1 = Math.min(MAX, o.fin ?? MAX), x, y, W, H, G; if (t0 >= auj) t0 = Math.max(MIN, auj - 1);
    const val = t => { const S = t <= auj || !F ? P : F; let i = 0, z = S.length - 1; while (i < z) { const m = (i + z) >> 1; if (S[m][0] >= t) z = m; else i = m + 1; } if (!i) return S[0][1]; const [a, u] = S[i - 1], [b, v] = S[i]; return u + (v - u) * (t - a) / (b - a || 1); };
    const C = o.couleur || '#1f63e0'; boite.style.setProperty('--trait', C);
    boite.innerHTML = `<svg role="img" aria-label="Évolution"></svg><div class="bulle" hidden></div><div class="zoom" ${MAX - MIN < 21 ? 'hidden' : ''}><button type="button" data-z="tout" hidden>Revenir</button><button type="button" data-z="moins" aria-label="Voir plus large" title="Voir plus large">−</button><button type="button" data-z="plus" aria-label="Voir de plus près" title="Voir de plus près">+</button></div>`; const [svg, bulle, outils] = boite.children;
    const D0 = t0, D1 = t1, MINI = 14; let but = null, image = 0, ech = null, prise = null; const M = o.memoire && etatVue.zoom?.cle === o.memoire ? etatVue.zoom : null; if (M) { t0 = Math.max(MIN, Math.min(M.t0, MAX - MINI)); t1 = M.fin ? MAX : Math.min(MAX, Math.max(M.t1, t0 + MINI)); }
    if (o.memoire && etatVue.glisse && !M) { const a = etatVue.vu; etatVue.glisse = false; if (a?.cle === o.memoire) { const z = [t0, t1]; t0 = Math.max(MIN, a.t0); t1 = Math.min(MAX, a.t1); if (doux()) { but = z; image = requestAnimationFrame(pas); } else [t0, t1] = z; } } /* changer de période glisse d'une vue à l'autre */
    function pas() { image = 0; if ((!but && !ech?.bouge) || !boite.isConnected) return; if (!but) return suivre(); const l = t1 - t0, e = Math.max(Math.abs(but[0] - t0), Math.abs(but[1] - t1)); if (e < Math.max(.02, l * .002)) { [t0, t1] = but; but = null; } else { t0 += (but[0] - t0) * .24; t1 += (but[1] - t1) * .24; } suivre(); }
    function suivre() { dessiner(); if (but || ech?.bouge) image ||= requestAnimationFrame(pas); }
    function voir(a, b, lent = true) { const l = Math.min(MAX - MIN, Math.max(Math.min(MINI, MAX - MIN), b - a)); a = Math.min(MAX - l, Math.max(MIN, a)); but = [a, a + l]; if (o.memoire) etatVue.zoom = Math.abs(a - D0) < .5 && Math.abs(a + l - D1) < .5 ? null : { cle: o.memoire, t0: a, t1: a + l, fin: a + l >= MAX - .01 }; if (!lent || !doux()) { [t0, t1] = but; but = null; if (doux()) suivre(); else dessiner(true); } else image ||= requestAnimationFrame(pas); }
    const vise = () => but || [t0, t1], zoomer = (q, c) => { const [a, b] = vise(), l = Math.min(MAX - MIN, Math.max(MINI, (b - a) * q)), k = (c - a) / (b - a || 1); voir(c - k * l, c - k * l + l); }, dateA = X => t0 + Math.min(1, Math.max(0, (X - boite.getBoundingClientRect().left - G) / (W - 8 - G))) * (t1 - t0);
    function dessiner(net) {
      W = boite.clientWidth; H = boite.clientHeight; if (!W || H < 60) return; const D = W - 8, sol = H - BAS;
      const vus = S => [Math.max(t0, S[0][0]), ...S.filter(p => p[0] > t0 && p[0] < t1).map(p => p[0]), Math.min(t1, S.at(-1)[0])].map(t => [t, val(t)]);
      const pa = t0 < auj ? vus(P) : [], fu = F && t1 > auj ? vus(F) : []; if (fu.length) fu[0] = [Math.max(t0, auj), t0 <= auj ? F[0][1] : val(t0)];
      const vs = [...pa, ...fu].map(p => p[1]); let lo = Math.min(...vs), hi = Math.max(...vs); const e = (hi - lo) || Math.abs(hi) * .1 || 1;
      lo = lo >= 0 && lo < hi * .45 ? 0 : lo - e * .2; const lignes = Math.max(2, Math.min(5, (sol - HAUT) / 64)), pas = rond((hi - lo) / lignes); lo = Math.min(...vs) >= 0 ? Math.max(0, Math.floor(lo / pas) * pas) : Math.floor(lo / pas) * pas;
      const cran = Math.max(1, Math.ceil((hi - lo) / pas - .02)); let top = Math.max(hi, lo + cran * pas); const k = pas < 1 ? 2 : 0, base = lo; G = Math.max(...Array.from({ length: cran + 1 }, (_, i) => o.format(lo + i * pas, k).length)) * 7.6 + 14; if (ech && !net && doux()) { const v = [ech.lo + (lo - ech.lo) * .24, ech.top + (top - ech.top) * .24, ech.G + (G - ech.G) * .24], b = Math.max(Math.abs(v[0] - lo), Math.abs(v[1] - top)) > (top - lo) * .003; if (b) [lo, top, G] = v; ech = { lo, top, G, bouge: b }; } else ech = { lo, top, G, bouge: false }; /* l'échelle suit en douceur, sans sauter */
      x = t => G + (t - t0) / (t1 - t0 || 1) * (D - G); y = v => sol - (v - lo) / (top - lo) * (sol - HAUT);
      const L = S => S.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('');
      let s = `<defs><clipPath id="${cle}c"><rect x="${G - 1}" y="0" width="${D - G + 8}" height="${sol + 1}"/></clipPath><linearGradient id="${cle}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C}" stop-opacity=".24"/><stop offset="1" stop-color="${C}" stop-opacity=".02"/></linearGradient></defs>`;
      for (let i = 0; i <= cran; i++) { const Y = y(base + i * pas); if (Y > sol + 1 || Y < HAUT - 14) continue; s += `<path class="grille" d="M${G} ${Y}H${D}"/><text x="0" y="${Y + 5}">${h(o.format(base + i * pas, k))}</text>`; }
      for (const [t, l] of reperes(t0, t1, D - G)) { const X = x(t); if (X >= G - 2 && X <= D - 26) s += `<text x="${Math.max(G + 30, X)}" y="${H - 6}" text-anchor="middle">${h(l)}</text>`; }
      s += `<g clip-path="url(#${cle}c)">`; if (pa.length) s += `<path d="${L(pa)}L${x(pa.at(-1)[0])} ${sol}L${x(pa[0][0])} ${sol}Z" fill="url(#${cle})" stroke="none"/><path class="trait" d="${L(pa)}"/>`;
      if (fu.length) { const f = fu.at(-1); s += `<path d="${L(fu)}L${x(f[0])} ${sol}L${x(fu[0][0])} ${sol}Z" fill="${C}" fill-opacity=".045" stroke="none"/><path class="futur" d="${L(fu)}"/><circle cx="${x(f[0])}" cy="${y(f[1])}" r="5" fill="#fff" stroke="${C}" stroke-width="2"/>`; } s += '</g>';
      if (t0 <= auj && t1 >= auj) { const X = x(auj); if (F) { const d = X > D - 50, g = X < G + 44; s += `<path class="jour" d="M${X} ${HAUT - 8}V${sol}"/><text class="jourtxt" x="${d ? D : g ? G : X}" y="${HAUT - 13}" text-anchor="${d ? 'end' : g ? 'start' : 'middle'}">Aujourd’hui</text>`; } s += `<circle cx="${X}" cy="${y(P.at(-1)[1])}" r="5.5" fill="${C}" stroke="#fff" stroke-width="2"/>`; }
      svg.innerHTML = s + '<g class="survol"></g>'; $('[data-z=tout]', outils).hidden = Math.abs(vise()[0] - D0) < .5 && Math.abs(vise()[1] - D1) < .5; $('[data-z=plus]', outils).disabled = vise()[1] - vise()[0] <= MINI + .01; $('[data-z=moins]', outils).disabled = vise()[1] - vise()[0] >= MAX - MIN - .01; boite.classList.toggle('prenable', t1 - t0 < MAX - MIN - .5); if (o.memoire) etatVue.vu = { cle: o.memoire, t0, t1 }; o.surVue?.(iso(t0), iso(t1));
    }
    boite.onpointermove = ev => {
      if (!x) return; if (prise && !(ev.buttons & 1)) boite.onpointerup(); if (prise) { const d = (ev.clientX - prise.x) / (W - 8 - G) * (t1 - t0); if (!prise.va && Math.abs(ev.clientX - prise.x) < 4) return; if (!prise.va) { prise.va = true; boite.setPointerCapture(ev.pointerId); boite.classList.add('prise'); boite.onpointerleave(); } return voir(prise.t0 - d, prise.t1 - d, false); } if (ev.target.closest?.('.zoom')) return boite.onpointerleave(); const px = ev.clientX - boite.getBoundingClientRect().left; if (px < G - 6) return boite.onpointerleave();
      const t = Math.min(t1, Math.max(t0, t0 + (px - G) / (W - 8 - G) * (t1 - t0))), p = (t <= auj || !F ? P : F).reduce((m, q) => q[0] >= t0 && q[0] <= t1 && (!m || Math.abs(q[0] - t) < Math.abs(m[0] - t)) ? q : m, null); if (!p) return;
      const X = x(p[0]), Y = y(p[1]); $('.survol', svg).innerHTML = `<path class="guide" d="M${X} ${HAUT}V${H - BAS}"/><circle cx="${X}" cy="${Y}" r="5.5" fill="${C}" stroke="#fff" stroke-width="2"/>`;
      bulle.hidden = false; bulle.innerHTML = `<b>${h(o.format(p[1]))}</b>${h(K.dateLongue(iso(p[0])))}${F && p[0] > auj ? ', estimation' : ''}`; const d = bulle.offsetWidth / 2; bulle.style.left = Math.min(W - d, Math.max(G + d, X)) + 'px'; bulle.style.top = (Y - 16 < bulle.offsetHeight ? Y + 18 + bulle.offsetHeight : Y - 16) + 'px';
    };
    boite.onpointerleave = () => { bulle.hidden = true; const g = $('.survol', svg); if (g) g.innerHTML = ''; };
    boite.onpointerdown = ev => { if (ev.button || !x || ev.target.closest('.zoom') || t1 - t0 >= MAX - MIN - .5) return; if (but) { but = null; } prise = { x: ev.clientX, t0, t1, va: false }; };
    boite.onpointerup = boite.onpointercancel = () => { prise = null; boite.classList.remove('prise'); };
    boite.ondblclick = ev => { if (!ev.target.closest('.zoom')) voir(D0, D1); };
    boite.onwheel = ev => {
      if (MAX - MIN < 21 || !x) return; const [a, b] = vise(), u = ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? 400 : 1, dx = (ev.shiftKey && !ev.deltaX ? ev.deltaY : ev.deltaX) * u, dy = ev.shiftKey ? 0 : ev.deltaY * u;
      if (Math.abs(dx) > Math.abs(dy)) { if (b - a >= MAX - MIN - .5) return; ev.preventDefault(); const d = dx / (W - 8 - G) * (b - a); return voir(a + d, b + d); }
      if (!ev.ctrlKey && (performance.now() - page < 250 || (dy > 0 && b - a >= MAX - MIN - .5))) return; /* la page défilait déjà, ou tout est visible : elle garde la molette */
      ev.preventDefault(); boite.onpointerleave(); zoomer(Math.exp(Math.max(-240, Math.min(240, dy)) * (ev.ctrlKey ? .01 : .0022)), dateA(ev.clientX)); };
    outils.onclick = ev => { const z = ev.target.closest('button')?.dataset.z; if (z === 'tout') voir(D0, D1); else if (z) { const [a, b] = vise(); zoomer(z === 'plus' ? .6 : 1 / .6, b >= MAX - 1 ? MAX : (a + b) / 2); } };
    suivi?.disconnect(); suivi = new ResizeObserver(() => dessiner(!image)); suivi.observe(boite); dessiner(true);
  };
})();
