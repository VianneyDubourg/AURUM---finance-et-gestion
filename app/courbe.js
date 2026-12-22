// La courbe : le réel en trait plein doré, la suite en gris. Souris ou flèches du clavier : date et montant.
(function () {
  const C = self.Calcul, MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const longue = d => { const [a, m, j] = d.split('-').map(Number); return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(a, m - 1, j)).replace(/^1 /, '1er '); };
  function graduations(a, b, n) {
    const e = b - a || Math.abs(b) || 1, p = 10 ** Math.floor(Math.log10(e / n)), k = [1, 2, 2.5, 5, 10].find(k => e / (k * p) <= n) * p, t = [];
    for (let v = Math.ceil(a / k) * k; v <= b + k * 1e-6; v += k) t.push(Math.abs(v) < k * 1e-9 ? 0 : v); return t;
  }
  function Courbe(boite) {
    boite.innerHTML = '<svg class="courbe" tabindex="0" role="img"></svg><div class="bulle" hidden></div>';
    const svg = boite.firstChild, bulle = boite.lastChild; let o = null, g = null, sel = -1;
    const X = d => { const n = C.num(d); if (!g.f1 || n <= g.t) return g.x0 + (g.xt - g.x0) * (g.t === g.r0 ? 1 : (n - g.r0) / (g.t - g.r0)); return g.xt + (g.x1 - g.xt) * (n - g.t) / (g.f1 - g.t); };
    const jourDe = x => { x = Math.max(g.x0, Math.min(g.x1, x)); return C.iso(Math.round(!g.f1 || x <= g.xt ? g.r0 + (g.xt === g.x0 ? 0 : (x - g.x0) / (g.xt - g.x0)) * (g.t - g.r0) : g.t + (x - g.xt) / (g.x1 - g.xt) * (g.f1 - g.t))); };
    const Y = v => g.y1 - (v - g.lo) / (g.hi - g.lo) * (g.y1 - g.y0);
    const chemin = p => p.map((q, i) => (i ? 'L' : 'M') + X(q.d).toFixed(1) + ' ' + Y(q.v).toFixed(1)).join('');
    function dessiner() {
      if (!o) return; const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
      const prevu = o.prevu && o.prevu.length > 1 ? o.prevu : null, dormir = prevu && o.dormir, tout = [...o.reel, ...(prevu || []), ...(dormir || [])].map(p => p.v);
      let lo = Math.min(...tout), hi = Math.max(...tout); const m = (hi - lo || Math.abs(hi) * .2 || 1) * .1; lo = lo >= 0 ? Math.max(0, lo - m) : lo - m; hi += m;
      const etroit = W < 560, der = o.reel[o.reel.length - 1];
      g = { x0: 2, x1: W - (etroit ? 56 : 74), y0: 14, y1: H - 26, lo, hi, r0: C.num(o.reel[0].d), t: C.num(der.d), f1: prevu ? C.num(prevu[prevu.length - 1].d) : 0 };
      g.xt = prevu ? g.x0 + (g.x1 - g.x0) * (o.reel.length > 1 ? .46 : 0) : g.x1;
      let s = `<defs><linearGradient id="${o.id}-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8a45c" stop-opacity=".22"/><stop offset="1" stop-color="#c8a45c" stop-opacity="0"/></linearGradient></defs>`;
      for (const v of graduations(lo, hi, H < 240 ? 3 : 5)) { const y = Y(v).toFixed(1); s += `<path d="M${g.x0} ${y}H${g.x1}" class="grille"/><text x="${W}" y="${+y + 4}" text-anchor="end">${o.court(v)}</text>`; }
      // Dates : quelques repères de chaque côté d'aujourd'hui
      const place = (a, b, x0, x1, n) => { let last = -1e9; for (let i = 0; i <= n; i++) { const d = C.iso(Math.round(a + (b - a) * i / n)), x = X(d), [an, mo, jo] = d.split('-'); const t = b - a > 1500 ? an : b - a > 100 ? `${MOIS[mo - 1]} ${an.slice(2)}` : `${+jo} ${MOIS[mo - 1]}`; const w = t.length * 6.8, xx = Math.max(x0 + w / 2, Math.min(x1 - w / 2, x)); if (xx - w / 2 < last + 14) continue; last = xx + w / 2; s += `<text x="${xx.toFixed(1)}" y="${H - 6}" text-anchor="middle">${t}</text>`; } };
      if (g.xt > g.x0 + 60) place(g.r0, g.t, g.x0, prevu ? g.xt - 46 : g.x1, prevu ? (etroit ? 1 : 2) : (etroit ? 3 : 6));
      if (prevu) { place(g.t + (g.f1 - g.t) * .25, g.f1, g.xt + 46, g.x1, etroit ? 1 : 3); s += `<path d="M${g.xt} ${g.y0 - 8}V${g.y1}" class="ajd"/><text x="${g.xt}" y="${H - 6}" text-anchor="middle" class="fort">Aujourd’hui</text>`; }
      const y0 = Y(lo).toFixed(1);
      if (o.reel.length > 1) s += `<path d="${chemin(o.reel)}L${X(der.d).toFixed(1)} ${y0}L${X(o.reel[0].d).toFixed(1)} ${y0}Z" fill="url(#${o.id}-a)"/>`;
      if (dormir) s += `<path d="${chemin(dormir)}" class="dormir"/>`;
      if (prevu) s += `<path d="${chemin(prevu)}" class="prevu"/>`;
      if (o.reel.length > 1) s += `<path d="${chemin(o.reel)}" class="reel" pathLength="1"/>`;
      if (o.cible > lo && o.cible < hi) s += `<path d="M${g.x0} ${Y(o.cible).toFixed(1)}H${g.x1}" class="cible"/><text x="${g.x0 + 4}" y="${(Y(o.cible) - 6).toFixed(1)}" class="fort">Objectif ${o.court(o.cible)}</text>`;
      s += `<circle cx="${X(der.d).toFixed(1)}" cy="${Y(der.v).toFixed(1)}" r="5" class="point"/><g class="vise" visibility="hidden"><path class="fil"/><circle r="5"/><circle r="4" class="c2"/></g>`;
      svg.innerHTML = s; svg.setAttribute('aria-label', o.titre); if (sel >= 0) viser(sel);
    }
    const lire = d => { const t = o.reel[o.reel.length - 1].d; if (d <= t) { let r = o.reel[0]; for (const p of o.reel) if (p.d <= d) r = p; else break; return { v: r.v, futur: false }; } return { v: C.valeurAu(o.prevu, d), dort: o.dormir && C.valeurAu(o.dormir, d), autre: o.autre && C.valeurAu(o.autre, d), futur: true }; };
    function viser(x) {
      if (!g) return; sel = x; const d = jourDe(x), l = lire(d); if (l.v == null) return; const cx = X(d), cy = Y(l.v), v = svg.querySelector('.vise');
      v.setAttribute('visibility', 'visible'); v.children[0].setAttribute('d', `M${cx} ${g.y0 - 8}V${g.y1}`); v.children[1].setAttribute('cx', cx); v.children[1].setAttribute('cy', cy); v.children[1].setAttribute('class', l.futur ? 'gris' : 'or');
      v.children[2].setAttribute('visibility', l.dort != null ? 'inherit' : 'hidden'); if (l.dort != null) { v.children[2].setAttribute('cx', cx); v.children[2].setAttribute('cy', Y(l.dort)); }
      bulle.replaceChildren(); const lig = (c, t) => { const e = document.createElement('div'); e.className = c; e.textContent = t; bulle.append(e); };
      if (l.futur) { lig('q', `Le ${longue(d)}, tu auras`); lig('v', `≈ ${o.exact(l.v)}`); lig('q', o.net ? 'après impôts' : 'avant impôts'); if (l.autre != null) lig('n', `${o.net ? 'Avant' : 'Après'} impôts : ${o.exact(l.autre)}`); if (l.dort != null) lig('n', `Sans verser : ${o.exact(l.dort)}`); lig('n', 'Estimation'); }
      else { lig('q', longue(d)); lig('v', o.exact(l.v)); if (o.note) { const n = o.note(d); if (n) lig('n', n); } }
      bulle.hidden = false; const bw = bulle.offsetWidth, W = svg.clientWidth; bulle.style.transform = `translate(${Math.round(cx + 16 + bw > W ? Math.max(0, cx - bw - 16) : cx + 16)}px,${Math.round(Math.max(0, Math.min(svg.clientHeight - bulle.offsetHeight - 30, cy - bulle.offsetHeight - 12)))}px)`;
    }
    const sortir = () => { sel = -1; bulle.hidden = true; const v = svg.querySelector('.vise'); if (v) v.setAttribute('visibility', 'hidden'); };
    svg.addEventListener('pointermove', e => viser(e.clientX - svg.getBoundingClientRect().left)); svg.addEventListener('pointerdown', e => viser(e.clientX - svg.getBoundingClientRect().left));
    svg.addEventListener('pointerleave', sortir); svg.addEventListener('blur', sortir);
    svg.addEventListener('keydown', e => { const p = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!p || !g) return; e.preventDefault(); viser(Math.max(g.x0, Math.min(g.x1, (sel < 0 ? g.xt : sel) + p * (e.shiftKey ? 40 : 6)))); });
    const ro = new ResizeObserver(dessiner); ro.observe(svg);
    return { maj(n) { o = n; dessiner(); }, fin() { ro.disconnect(); } };
  }
  self.Courbe = Courbe; self.dateLongue = longue;
})();
