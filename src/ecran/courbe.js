// Courbe SVG : passé plein, futur en pointillé, lecture au survol, zoom à la molette.
'use strict';
const Courbe = (() => {
  const { num, iso } = K, J = 864e5, HAUT = 26, BAS = 32; let suivi = null, n = 0;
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
    boite.innerHTML = '<svg role="img" aria-label="Évolution"></svg><div class="bulle" hidden></div>'; const svg = boite.firstChild, bulle = boite.lastChild;
    function dessiner() {
      W = boite.clientWidth; H = boite.clientHeight; if (!W || H < 60) return; const D = W - 8, sol = H - BAS;
      const vus = S => [Math.max(t0, S[0][0]), ...S.filter(p => p[0] > t0 && p[0] < t1).map(p => p[0]), Math.min(t1, S.at(-1)[0])].map(t => [t, val(t)]);
      const pa = t0 < auj ? vus(P) : [], fu = F && t1 > auj ? vus(F) : []; if (fu.length) fu[0] = [Math.max(t0, auj), t0 <= auj ? F[0][1] : val(t0)];
      const vs = [...pa, ...fu].map(p => p[1]); let lo = Math.min(...vs), hi = Math.max(...vs); const e = (hi - lo) || Math.abs(hi) * .1 || 1;
      lo = lo >= 0 && lo < hi * .45 ? 0 : lo - e * .2; const lignes = Math.max(2, Math.min(5, (sol - HAUT) / 64)), pas = rond((hi - lo) / lignes); lo = Math.min(...vs) >= 0 ? Math.max(0, Math.floor(lo / pas) * pas) : Math.floor(lo / pas) * pas;
      const cran = Math.max(1, Math.ceil((hi - lo) / pas - .02)), top = Math.max(hi, lo + cran * pas), k = pas < 1 ? 2 : 0; G = Math.max(...Array.from({ length: cran + 1 }, (_, i) => o.format(lo + i * pas, k).length)) * 7.6 + 14;
      x = t => G + (t - t0) / (t1 - t0 || 1) * (D - G); y = v => sol - (v - lo) / (top - lo) * (sol - HAUT);
      const L = S => S.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('');
      let s = `<defs><linearGradient id="${cle}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C}" stop-opacity=".24"/><stop offset="1" stop-color="${C}" stop-opacity=".02"/></linearGradient></defs>`;
      for (let i = 0; i <= cran; i++) { const Y = y(lo + i * pas); s += `<path class="grille" d="M${G} ${Y}H${D}"/><text x="0" y="${Y + 5}">${h(o.format(lo + i * pas, k))}</text>`; }
      for (const [t, l] of reperes(t0, t1, D - G)) { const X = x(t); if (X >= G - 2 && X <= D - 26) s += `<text x="${Math.max(G + 30, X)}" y="${H - 6}" text-anchor="middle">${h(l)}</text>`; }
      if (pa.length) s += `<path d="${L(pa)}L${x(pa.at(-1)[0])} ${sol}L${x(pa[0][0])} ${sol}Z" fill="url(#${cle})" stroke="none"/><path class="trait" d="${L(pa)}"/>`;
      if (fu.length) { const f = fu.at(-1); s += `<path d="${L(fu)}L${x(f[0])} ${sol}L${x(fu[0][0])} ${sol}Z" fill="${C}" fill-opacity=".045" stroke="none"/><path class="futur" d="${L(fu)}"/><circle cx="${x(f[0])}" cy="${y(f[1])}" r="5" fill="#fff" stroke="${C}" stroke-width="2"/>`; }
      if (t0 <= auj && t1 >= auj) { const X = x(auj); if (F) { const d = X > D - 50, g = X < G + 44; s += `<path class="jour" d="M${X} ${HAUT - 8}V${sol}"/><text class="jourtxt" x="${d ? D : g ? G : X}" y="${HAUT - 13}" text-anchor="${d ? 'end' : g ? 'start' : 'middle'}">Aujourd’hui</text>`; } s += `<circle cx="${X}" cy="${y(P.at(-1)[1])}" r="5.5" fill="${C}" stroke="#fff" stroke-width="2"/>`; }
      svg.innerHTML = s + '<g class="survol"></g>'; o.surVue?.(iso(t0), iso(t1));
    }
    boite.onpointermove = ev => {
      if (!x) return; const px = ev.clientX - boite.getBoundingClientRect().left; if (px < G - 6) return boite.onpointerleave();
      const t = Math.min(t1, Math.max(t0, t0 + (px - G) / (W - 8 - G) * (t1 - t0))), p = (t <= auj || !F ? P : F).reduce((m, q) => q[0] >= t0 && q[0] <= t1 && (!m || Math.abs(q[0] - t) < Math.abs(m[0] - t)) ? q : m, null); if (!p) return;
      const X = x(p[0]), Y = y(p[1]); $('.survol', svg).innerHTML = `<path class="guide" d="M${X} ${HAUT}V${H - BAS}"/><circle cx="${X}" cy="${Y}" r="5.5" fill="${C}" stroke="#fff" stroke-width="2"/>`;
      bulle.hidden = false; bulle.innerHTML = `<b>${h(o.format(p[1]))}</b>${h(K.dateLongue(iso(p[0])))}${F && p[0] > auj ? ', estimation' : ''}`; const d = bulle.offsetWidth / 2; bulle.style.left = Math.min(W - d, Math.max(G + d, X)) + 'px'; bulle.style.top = (Y - 16 < bulle.offsetHeight ? Y + 18 + bulle.offsetHeight : Y - 16) + 'px';
    };
    boite.onpointerleave = () => { bulle.hidden = true; const g = $('.survol', svg); if (g) g.innerHTML = ''; };
    boite.onwheel = ev => { if (MAX - MIN < 21 || !x) return; ev.preventDefault(); const c = t0 + Math.min(1, Math.max(0, (ev.clientX - boite.getBoundingClientRect().left - G) / (W - 8 - G))) * (t1 - t0), l = Math.min(MAX - MIN, Math.max(14, (t1 - t0) * (ev.deltaY > 0 ? 1.2 : 1 / 1.2))), k = (c - t0) / (t1 - t0); t0 = Math.min(MAX - l, Math.max(MIN, c - k * l)); t1 = t0 + l; dessiner(); boite.onpointermove(ev); };
    suivi?.disconnect(); suivi = new ResizeObserver(dessiner); suivi.observe(boite); dessiner();
  };
})();
