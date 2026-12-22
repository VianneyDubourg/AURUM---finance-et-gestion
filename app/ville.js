// La ville : chaque compte est une tour dorée, chaque projet un chantier. La hauteur suit la part du total,
// pas le montant : avec 10 € comme avec 14 millions, ta tour domine l'horizon. Le reste est du décor.
(function () {
  const alea = g => () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const r1 = n => Math.round(n * 10) / 10;
  function immeuble(x, w, h, sol, r) { // silhouette en gradins, façon années 30
    const a = w * (.68 + r() * .12), b = w * (.36 + r() * .1), h1 = h * (.6 + r() * .12), h2 = h * (.84 + r() * .06), c = x + w / 2;
    return { d: `M${r1(x)} ${sol}V${r1(sol - h1)}H${r1(c - a / 2)}V${r1(sol - h2)}H${r1(c - b / 2)}V${r1(sol - h)}H${r1(c + b / 2)}V${r1(sol - h2)}H${r1(c + a / 2)}V${r1(sol - h1)}H${r1(x + w)}V${sol}Z`, etages: [[x, w, 0, h1], [c - a / 2, a, h1, h2], [c - b / 2, b, h2, h]], c };
  }
  function fenetres(etages, sol, r, dens, pasX, pasY, fw, fh) {
    const g = ['', '', '', ''];
    for (const [x, w, bas, haut] of etages) {
      const n = Math.floor((w - 5) / pasX); if (n < 1) continue; const dx = (w - n * pasX + pasX - fw) / 2;
      for (let y = sol - bas - 6; y > sol - haut + 5; y -= pasY) for (let i = 0; i < n; i++) if (r() < dens) g[r() * 4 | 0] += `M${r1(x + dx + i * pasX)} ${r1(y)}h${fw}v${-fh}h${-fw}z`;
    }
    return g;
  }
  function dessiner(svg, { tours, chantiers, esc }) {
    const W = Math.max(320, svg.clientWidth), H = Math.max(200, svg.clientHeight), sol = H - 46, r = alea(1929);
    let o = `<defs><linearGradient id="v-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0908"/><stop offset=".45" stop-color="#120d0a"/><stop offset=".9" stop-color="#38200f"/><stop offset="1" stop-color="#4a2a12"/></linearGradient>
<radialGradient id="v-lueur" cx=".68" cy="1" r=".75" fx=".68" fy="1"><stop offset="0" stop-color="#b9772f" stop-opacity=".5"/><stop offset="1" stop-color="#b9772f" stop-opacity="0"/></radialGradient>
<linearGradient id="v-tour" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2a18"/><stop offset=".35" stop-color="#1d1510"/><stop offset="1" stop-color="#0c0908"/></linearGradient>
<linearGradient id="v-eau" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a0e"/><stop offset="1" stop-color="#0a0908"/></linearGradient>
<linearGradient id="v-reflet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2bd72" stop-opacity=".55"/><stop offset="1" stop-color="#e2bd72" stop-opacity="0"/></linearGradient>
<radialGradient id="v-halo"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".75"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${sol + 1}" fill="url(#v-ciel)"/><rect width="${W}" height="${sol + 1}" fill="url(#v-lueur)"/>`;
    for (let i = 0; i < W / 26; i++) o += `<circle cx="${r1(r() * W)}" cy="${r1(r() * H * .42)}" r="${r1(.4 + r() * .6)}" fill="#f3ead9" opacity="${r1(.15 + r() * .4)}"/>`;
    const relief = x => { const k = x / W; return .55 + .45 * Math.exp(-(((k - .68) / .3) ** 2)); };
    const rideau = (hmin, hmax, wmin, wmax, fond, dens, op) => {
      let x = -12, d = '', f = ''; while (x < W) { const w = wmin + r() * (wmax - wmin), h = (hmin + r() * (hmax - hmin)) * relief(x) * H, b = immeuble(x, w, h, sol, r); d += b.d; f += fenetres(b.etages, sol, r, dens, 6, 9, 1.8, 3).join(''); x += w + r() * 5; }
      return `<path d="${d}" fill="${fond}"/><path d="${f}" fill="#d9a95a" opacity="${op}"/>`;
    };
    o += rideau(.2, .42, 22, 46, '#21160e', .07, .35) + `<g class="v-brume"><rect x="${-W * .2}" y="${sol - H * .2}" width="${W * 1.6}" height="${H * .2}" fill="url(#v-lueur)" opacity=".55"/></g>` + rideau(.12, .3, 30, 62, '#130e0a', .1, .5);
    // Tes tours
    const tous = [...tours.map(t => ({ ...t, tour: 1 })), ...chantiers], gauche = W < 700 ? .06 : .33, large = W * (.975 - gauche), pas = large / Math.max(1, tous.length), ordre = [];
    // Les plus petites à gauche, sous le texte ; la plus haute à droite, avec une dernière petite derrière elle.
    ordre.push(...[...tous].sort((a, b) => (a.tour ? a.part : .04) - (b.tour ? b.part : .04))); if (ordre.length > 3) ordre.push(ordre.shift());
    const max = Math.max(.0001, ...tours.map(t => t.part)), hmax = H * (W < 700 ? .5 : .56);
    ordre.forEach((t, i) => {
      const cx = W * gauche + pas * (i + .5), w = Math.min(92, Math.max(26, pas * .6));
      if (t.tour) {
        const h = hmax * (.3 + .7 * Math.max(0, t.part) / max), b = immeuble(cx - w / 2, w, h, sol, () => .5), g = fenetres(b.etages, sol, r, .62, 7.5, 11, 2.6, 5), top = sol - h, fl = 12 + 22 * h / hmax;
        o += `<a href="#compte-${esc(t.id)}" class="v-tour" data-ville="${esc(t.id)}" aria-label="${esc(t.nom)}"><rect x="${r1(cx - pas / 2)}" y="${r1(top - fl)}" width="${r1(pas)}" height="${r1(h + fl + 30)}" fill="transparent"/><path d="${b.d}" fill="url(#v-tour)"/><path d="${b.d}" class="v-arete" fill="none" stroke="#c8a45c" stroke-width="1"/>${g.map((p, j) => `<path class="v-f v-f${j}" d="${p}" fill="#f0c878"/>`).join('')}<path d="M${r1(cx)} ${r1(top)}v${-r1(fl)}" stroke="#e2bd72" stroke-width="1.6"/><circle class="v-halo" cx="${r1(cx)}" cy="${r1(top - fl)}" r="13" fill="url(#v-halo)"/><circle cx="${r1(cx)}" cy="${r1(top - fl)}" r="1.7" fill="#fff1cf"/><rect x="${r1(cx - w * .3)}" y="${sol + 2}" width="${r1(w * .6)}" height="38" fill="url(#v-reflet)" opacity=".5"/></a>`;
      } else {
        const h = hmax * .5, x = cx - w * .36, ww = w * .72, n = 9, eh = h / n, faits = Math.round(t.part * n); let e = '';
        for (let k = 0; k < n; k++) { const y = r1(sol - (k + 1) * eh); e += k < faits ? `<path d="M${r1(x)} ${y}h${r1(ww)}v${r1(eh)}h${-r1(ww)}z" fill="#1d1510"/><path d="M${r1(x + 4)} ${r1(y + eh * .35)}h${r1(ww - 8)}v${r1(eh * .32)}h${-r1(ww - 8)}z" fill="#f0c878" opacity=".75"/>` : `<path d="M${r1(x)} ${y}h${r1(ww)}M${r1(x)} ${y}v${r1(eh)}M${r1(x + ww)} ${y}v${r1(eh)}M${r1(x + ww / 2)} ${y}v${r1(eh)}" stroke="#a08250" stroke-width=".8" fill="none" opacity=".75"/>`; }
        const gx = x + ww + 5, gy = sol - h - 30; // la grue
        o += `<a href="#projet-${esc(t.id)}" class="v-tour" data-ville="${esc(t.id)}" aria-label="${esc(t.nom)}"><rect x="${r1(cx - pas / 2)}" y="${r1(gy - 10)}" width="${r1(pas)}" height="${r1(h + 60)}" fill="transparent"/>${e}<path d="M${r1(gx)} ${sol}V${r1(gy)}M${r1(gx + 10)} ${r1(gy + 5)}H${r1(x - 6)}M${r1(gx)} ${r1(gy)}L${r1(x + 2)} ${r1(gy + 5)}M${r1(x + 6)} ${r1(gy + 5)}v14" stroke="#c8a45c" stroke-width="1.1" fill="none"/><circle cx="${r1(gx)}" cy="${r1(gy)}" r="1.8" fill="#d6604d" class="v-halo"/></a>`;
      }
    });
    o += `<rect y="${sol}" width="${W}" height="${H - sol}" fill="url(#v-eau)" opacity=".82"/>`;
    for (let i = 0; i < W / 34; i++) o += `<path d="M${r1(r() * W)} ${r1(sol + 5 + r() * 34)}h${r1(8 + r() * 40)}" stroke="#d9a95a" stroke-width=".8" opacity="${r1(.08 + r() * .2)}"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = o;
  }
  self.Ville = { dessiner };
})();
