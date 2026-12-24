// Courbe SVG : passé plein, futur en pointillé, zoom à la molette, lecture au survol.
(() => {
  const J = 864e5, num = d => Date.parse(d + 'T00:00:00Z') / J, iso = n => new Date(n * J).toISOString().slice(0, 10);
  const GAUCHE = 86, BAS = 34, HAUT = 34;
  const rond = v => { const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
  const mois = (n, long) => new Intl.DateTimeFormat('fr-FR', { month: 'short', year: long ? 'numeric' : undefined, timeZone: 'UTC' }).format(new Date(n * J));

  function reperes(t0, t1, L) {
    const max = Math.max(2, Math.floor(L / 105)), jours = t1 - t0, res = [];
    if (jours < 80) {
      const pas = [1, 2, 7, 14].find(p => jours / p <= max) || 14;
      for (let t = Math.ceil(t1 - pas / 2); t > t0; t -= pas) res.push([t, new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(t * J))]);
      return res;
    }
    const pas = [1, 2, 3, 6, 12, 24, 60].find(p => jours / 30.4 / p <= max) || 120, d = new Date(t0 * J);
    for (let m = Math.ceil((d.getUTCFullYear() * 12 + d.getUTCMonth()) / pas) * pas; ; m += pas) {
      const t = Date.UTC(Math.floor(m / 12), m % 12, 1) / J;
      if (t > t1) return res;
      if (t >= t0) res.push([t, pas >= 12 ? String(m / 12) : mois(t, true)]);
    }
  }

  // o : { passe, futur (ou null), format(v, décimales), debut, fin, surVue(t0, t1, valeurFin) }
  window.Courbe = (boite, o) => {
    const P = o.passe.map(p => [num(p.d), p.v]), F = o.futur && o.futur.map(p => [num(p.d), p.v]);
    const auj = P[P.length - 1][0], MIN = P[0][0], MAX = F ? F[F.length - 1][0] : auj;
    let t0 = o.debut, t1 = o.fin, x, y, W, H;
    const val = t => { const S = t <= auj ? P : F; let i = S.findIndex(p => p[0] >= t); if (i < 0) i = S.length - 1; if (!i) return S[0][1]; const [a, u] = S[i - 1], [b, v] = S[i]; return u + (v - u) * (t - a) / (b - a); };
    boite.innerHTML = '<svg role="img" aria-label="Évolution du solde"></svg><div class="bulle" hidden></div>';
    const svg = boite.firstChild, bulle = boite.lastChild;

    function dessiner() {
      W = boite.clientWidth; H = boite.clientHeight; const droite = W - 8, sol = H - BAS;
      const vus = S => S ? [[Math.max(t0, S[0][0]), 0], ...S.filter(p => p[0] > t0 && p[0] < t1), [Math.min(t1, S[S.length - 1][0]), 0]].map((p, i, l) => i && i < l.length - 1 ? p : [p[0], val(p[0])]) : [];
      const pa = t0 < auj ? vus(P) : [], fu = F && t1 > auj ? vus(F) : [], vs = [...pa, ...fu].map(p => p[1]);
      let lo = Math.min(...vs), hi = Math.max(...vs); const e = (hi - lo) || hi * .1 || 1;
      lo = lo < hi * .45 ? 0 : lo - e * .25; const pas = rond((hi - lo) / 4.2); lo = Math.max(0, Math.floor(lo / pas) * pas);
      const cran = Math.ceil((hi - lo) / pas - .02), top = Math.max(hi, lo + cran * pas);
      x = t => GAUCHE + (t - t0) / (t1 - t0) * (droite - GAUCHE); y = v => sol - (v - lo) / (top - lo) * (sol - HAUT);
      const ligne = S => S.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('');
      let h = '<defs><linearGradient id="aire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f63e0" stop-opacity=".26"/><stop offset="1" stop-color="#1f63e0" stop-opacity=".02"/></linearGradient></defs>';
      const xa = x(auj);
      for (let i = 0; i <= cran; i++) { const v = lo + i * pas, Y = y(v); h += `<path class="grille" d="M${GAUCHE} ${Y}H${droite}"/><text x="0" y="${Y + 5}">${o.format(v, 0)}</text>`; }
      for (const [t, s] of reperes(t0, t1, droite - GAUCHE)) { const X = x(t); if (X >= GAUCHE && X < droite - 30) h += `<text x="${Math.max(GAUCHE + 34, X)}" y="${H - 6}" text-anchor="middle">${s}</text>`; }
      if (pa.length) h += `<path d="${ligne(pa)}L${x(pa[pa.length - 1][0])} ${sol}L${x(pa[0][0])} ${sol}Z" fill="url(#aire)" stroke="none"/><path class="trait" d="${ligne(pa)}"/>`;
      if (fu.length) {
        const f = fu[fu.length - 1];
        h += `<path d="${ligne(fu)}L${x(f[0])} ${sol}L${x(fu[0][0])} ${sol}Z" fill="#1f63e0" fill-opacity=".045" stroke="none"/><path class="futur" d="${ligne(fu)}"/><circle cx="${x(f[0])}" cy="${y(f[1])}" r="5" fill="#fff" stroke="#1f63e0" stroke-width="2"/>`;
      }
      if (t0 <= auj && t1 >= auj) {
        if (F) { const fin = xa > droite - 100, deb = xa < GAUCHE + 44; h += `<path class="jour" d="M${xa} ${HAUT - 12}V${sol}"/><text class="jourtxt" x="${fin ? droite : deb ? GAUCHE : xa}" y="${HAUT - 20}" text-anchor="${fin ? 'end' : deb ? 'start' : 'middle'}">Aujourd’hui</text>`; }
        h += `<circle cx="${xa}" cy="${y(P[P.length - 1][1])}" r="5.5" fill="#1f63e0" stroke="#fff" stroke-width="2"/>`;
      }
      svg.innerHTML = h + '<g id="survol"></g>';
      o.surVue && o.surVue(t0, t1, F && t1 > auj ? val(t1) : null);
    }
    boite.onpointermove = ev => {
      const px = ev.clientX - boite.getBoundingClientRect().left, g = svg.querySelector('#survol');
      if (px < GAUCHE - 6) return boite.onpointerleave();
      const t = Math.min(t1, Math.max(t0, t0 + (px - GAUCHE) / (W - 8 - GAUCHE) * (t1 - t0))), S = t <= auj ? P : F;
      const p = S.reduce((m, q) => q[0] >= t0 && q[0] <= t1 && (!m || Math.abs(q[0] - t) < Math.abs(m[0] - t)) ? q : m, null); if (!p) return;
      const X = x(p[0]), Y = y(p[1]);
      g.innerHTML = `<path class="guide" d="M${X} ${HAUT}V${H - BAS}"/><circle cx="${X}" cy="${Y}" r="5.5" fill="#1f63e0" stroke="#fff" stroke-width="2"/>`;
      bulle.hidden = false; bulle.innerHTML = `<b>${o.format(p[1], 2)}</b>${Donnees.dateFr(iso(p[0]))}`;
      const d = bulle.offsetWidth / 2; bulle.style.left = Math.min(W - d, Math.max(GAUCHE + d, X)) + 'px'; bulle.style.top = (Y - 16 < bulle.offsetHeight ? Y + 18 + bulle.offsetHeight : Y - 16) + 'px';
    };
    boite.onpointerleave = () => { bulle.hidden = true; svg.querySelector('#survol').innerHTML = ''; };
    boite.onwheel = ev => {
      ev.preventDefault();
      const px = ev.clientX - boite.getBoundingClientRect().left, k = Math.min(1, Math.max(0, (px - GAUCHE) / (W - 8 - GAUCHE)));
      const c = t0 + k * (t1 - t0), l = Math.min(MAX - MIN, Math.max(30, (t1 - t0) * (ev.deltaY > 0 ? 1.2 : 1 / 1.2)));
      t0 = Math.min(MAX - l, Math.max(MIN, c - k * l)); t1 = t0 + l; dessiner(); boite.onpointermove(ev);
    };
    dessiner(); window.onresize = dessiner;
    return { voir(a, b) { t0 = Math.max(MIN, a); t1 = Math.min(MAX, b); dessiner(); } };
  };
  Object.assign(window.Courbe, { num, iso });
})();
