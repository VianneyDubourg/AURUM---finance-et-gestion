// La ville : chaque compte est une tour (hauteur = part du total), chaque idée de projet un chantier.
// Autour, la ville grandit avec le patrimoine en euros : plus d'immeubles allumés, et une découverte à chaque seuil.
// Chaque couche du décor a son propre tirage : franchir un seuil ajoute quelque chose sans redessiner le reste.
(function () {
  const alea = g => () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const DECOUVERTES = [
    [100, 'lampes', 'Les réverbères', 'Le quai s’allume.'], [500, 'lune', 'La pleine lune', 'Elle se lève derrière tes tours.'], [1000, 'voilier', 'Le voilier', 'Le premier bateau jette l’ancre dans ta baie.'],
    [2500, 'phare', 'Le phare', 'On te voit depuis le large.'], [5000, 'pont', 'Le grand pont', 'Ta ville est reliée au reste du monde.'], [10000, 'roue', 'La grande roue', 'Les gens viennent s’amuser chez toi.'],
    [25000, 'projecteurs', 'Les projecteurs', 'Ils balaient le ciel les soirs de première.'], [50000, 'train', 'Le train de nuit', 'Il traverse le grand pont, toutes fenêtres allumées.'], [100000, 'hotel', 'Le Grand Hôtel', 'Coupole éclairée et suites complètes.'],
    [250000, 'yacht', 'Le yacht', 'Il est amarré devant chez toi.'], [500000, 'helico', 'L’hélicoptère', 'Quelqu’un d’important arrive.'], [1000000, 'million', 'La Tour du Million', 'La plus haute aiguille de l’horizon.'],
    [2500000, 'dirigeable', 'Le dirigeable', 'Il porte ton nom au-dessus des toits.'], [5000000, 'feux', 'Les feux d’artifice', 'Chaque nuit est une fête.'], [10000000, 'or', 'La ville d’or', 'Toutes les fenêtres sont allumées.']
  ].map(([seuil, id, nom, texte]) => ({ seuil, id, nom, texte }));
  const acquises = total => DECOUVERTES.filter(d => total >= d.seuil), suivante = total => DECOUVERTES.find(d => !(total >= d.seuil)) || null;
  // De 0 (10 € ou moins) à 1 (10 millions et plus), en échelle logarithmique : chaque « fois dix » compte autant.
  const ampleur = total => total > 10 ? Math.min(1, Math.log10(total / 10) / 6) : 0;
  const r1 = n => Math.round(n * 10) / 10;
  function immeuble(x, w, h, sol, r) { // silhouette en gradins, façon années 30
    const a = w * (.68 + r() * .12), b = w * (.36 + r() * .1), h1 = h * (.6 + r() * .12), h2 = h * (.84 + r() * .06), c = x + w / 2;
    return { d: `M${r1(x)} ${sol}V${r1(sol - h1)}H${r1(c - a / 2)}V${r1(sol - h2)}H${r1(c - b / 2)}V${r1(sol - h)}H${r1(c + b / 2)}V${r1(sol - h2)}H${r1(c + a / 2)}V${r1(sol - h1)}H${r1(x + w)}V${sol}Z`, etages: [[x, w, 0, h1], [c - a / 2, a, h1, h2], [c - b / 2, b, h2, h]], c };
  }
  function fenetres(etages, sol, graine, dens, pasX, pasY, fw, fh) { // un tirage par rangée : ajouter un étage ne rallume pas les autres
    const g = ['', '', '', '']; let k = 0;
    for (const [x, w, bas, haut] of etages) { k++; let j = 0;
      const n = Math.floor((w - 5) / pasX); if (n < 1) continue; const dx = (w - n * pasX + pasX - fw) / 2;
      for (let y = sol - bas - 6; y > sol - haut + 5; y -= pasY) { const q = alea(graine * 7919 + k * 101 + j++); for (let i = 0; i < n; i++) { const u = q(), v = q(); if (u < dens) g[v * 4 | 0] += `M${r1(x + dx + i * pasX)} ${r1(y)}h${fw}v${-fh}h${-fw}z`; } }
    }
    return g;
  }
  function dessiner(svg, { tours, chantiers, esc, total }) {
    const A = ampleur(total), a = Object.fromEntries(acquises(total).map(d => [d.id, d])), decor = (id, s) => a[id] ? `<g class="v-${id}" data-b="${esc(a[id].nom)}">${s}</g>` : '';
    const W = Math.max(320, svg.clientWidth), H = Math.max(200, svg.clientHeight), sol = H - 46, fin = W < 700, lune = fin ? [W * .86, H * .4] : [W * .7, H * .2]; let r = alea(1929);
    let o = `<defs><linearGradient id="v-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0908"/><stop offset=".45" stop-color="#120d0a"/><stop offset=".9" stop-color="#38200f"/><stop offset="1" stop-color="#4a2a12"/></linearGradient>
<radialGradient id="v-lueur" cx=".68" cy="1" r=".75" fx=".68" fy="1"><stop offset="0" stop-color="#b9772f" stop-opacity=".5"/><stop offset="1" stop-color="#b9772f" stop-opacity="0"/></radialGradient>
<linearGradient id="v-tour" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2a18"/><stop offset=".35" stop-color="#1d1510"/><stop offset="1" stop-color="#0c0908"/></linearGradient>
<linearGradient id="v-eau" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a0e"/><stop offset="1" stop-color="#0a0908"/></linearGradient>
<linearGradient id="v-reflet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2bd72" stop-opacity=".55"/><stop offset="1" stop-color="#e2bd72" stop-opacity="0"/></linearGradient>
<linearGradient id="v-rayon" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".34"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></linearGradient>
<linearGradient id="v-or" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a97a2e"/><stop offset=".45" stop-color="#6d4a1c"/><stop offset="1" stop-color="#2b1d11"/></linearGradient>
<linearGradient id="v-faisceau" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></linearGradient>
<radialGradient id="v-halo"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".75"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${sol + 1}" fill="url(#v-ciel)"/><rect width="${W}" height="${sol + 1}" fill="url(#v-lueur)"/>`;
    for (let i = 0; i < W / 26; i++) o += `<circle cx="${r1(r() * W)}" cy="${r1(r() * H * .42)}" r="${r1(.4 + r() * .6)}" fill="#f3ead9" opacity="${r1(.15 + r() * .4)}"/>`;
    o += decor('lune', `<circle cx="${r1(lune[0])}" cy="${r1(lune[1])}" r="52" fill="url(#v-halo)" opacity=".28"/><circle cx="${r1(lune[0])}" cy="${r1(lune[1])}" r="19" fill="#f3e3bd"/><path d="M${r1(lune[0] - 7)} ${r1(lune[1] - 5)}a4 4 0 1 0 .1 0M${r1(lune[0] + 5)} ${r1(lune[1] + 4)}a3 3 0 1 0 .1 0M${r1(lune[0] + 3)} ${r1(lune[1] - 10)}a2 2 0 1 0 .1 0" fill="#d9c493" opacity=".7"/>`);
    o += decor('projecteurs', [[.42, -14, 1], [.6, 10, 2], [.86, -8, 3]].map(([k, ang, i]) => `<g transform="rotate(${ang} ${r1(W * k)} ${sol})"><path class="v-pinceau v-pinceau${i}" style="transform-origin:${r1(W * k)}px ${sol}px" d="M${r1(W * k - 2)} ${sol}L${r1(W * k - 22)} ${r1(sol - H * .95)}h44L${r1(W * k + 2)} ${sol}z" fill="url(#v-rayon)"/></g>`).join(''));
    if (a.feux) { const q = alea(77); o += decor('feux', [[.61, .15, 1], [.79, .11, 2], [.74, .44, 3]].map(([x, y, i]) => { let d = ''; const cx = W * x, cy = H * y, R0 = 20 + q() * 12; for (let k = 0; k < 18; k++) { const an = k / 18 * 6.2832, c = Math.cos(an), s = Math.sin(an), R1 = R0 * (.85 + q() * .3); d += `M${r1(cx + c * R1 * .35)} ${r1(cy + s * R1 * .35)}L${r1(cx + c * R1)} ${r1(cy + s * R1 + 3)}`; } return `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="34" fill="transparent"/><path class="v-feu v-feu${i}" style="transform-origin:${r1(cx)}px ${r1(cy)}px" d="${d}" stroke="${['#ffd98a', '#e98d6b', '#f3ead9'][i - 1]}" stroke-width="1.4" stroke-linecap="round"/>`; }).join('')); }
    const relief = x => { const k = x / W; return .55 + .45 * Math.exp(-(((k - .68) / .3) ** 2)); };
    const rideau = (g, hmin, hmax, wmin, wmax, fond, dens, op) => {
      const r = alea(g), taille = .78 + .34 * A;
      let x = -12, d = '', f = '', n = g * 1000; while (x < W) { const w = wmin + r() * (wmax - wmin), h = (hmin + r() * (hmax - hmin)) * relief(x) * H * taille, b = immeuble(x, w, h, sol, r); d += b.d; f += fenetres(b.etages, sol, n++, dens, 6, 9, 1.8, 3).join(''); x += w + r() * 5; }
      return `<path d="${d}" fill="${fond}"/><path d="${f}" fill="#d9a95a" opacity="${op}"/>`;
    };
    const nuit = a.or ? .55 : 0; o += rideau(7, .2, .42, 22, 46, '#21160e', nuit || .05 + .2 * A, .35 + .25 * A) + `<g class="v-brume"><rect x="${-W * .2}" y="${sol - H * .2}" width="${W * 1.6}" height="${H * .2}" fill="url(#v-lueur)" opacity=".55"/></g>`;
    const tous = [...tours.map(t => ({ ...t, tour: 1 })), ...chantiers], gauche = fin ? .06 : .33, large = W * (.975 - gauche), pas = large / Math.max(1, tous.length), ordre = [];
    // Les monuments se glissent dans les trous entre tes tours.
    const trou = k => W * gauche + pas * Math.min(tous.length, Math.max(1, Math.round(tous.length * k))) - (tous.length < 2 ? pas * .1 : 0);
    if (a.million) { const x = trou(.8), h = H * (fin ? .46 : .74), y = sol - h; o += decor('million', `<path d="M${r1(x - 15)} ${sol}L${r1(x - 9)} ${r1(y + h * .3)}L${r1(x - 3)} ${r1(y + 22)}L${r1(x)} ${r1(y)}L${r1(x + 3)} ${r1(y + 22)}L${r1(x + 9)} ${r1(y + h * .3)}L${r1(x + 15)} ${sol}z" fill="url(#v-or)" stroke="#e2bd72" stroke-width=".8"/><path d="M${r1(x)} ${r1(y + 24)}V${sol}" stroke="#fff1cf" stroke-width="1" opacity=".5"/><circle class="v-halo" cx="${r1(x)}" cy="${r1(y)}" r="22" fill="url(#v-halo)"/>`); }
    o += rideau(8, .12, .3, 30, 62, '#130e0a', nuit || .07 + .2 * A, .5 + .2 * A);
    if (a.hotel) { const x = trou(.45), h = H * .3, w = 74, y = sol - h; let f = ''; for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) f += `M${r1(x - w / 2 + 6 + i * 8.2)} ${r1(y + 24 + j * 12)}h3.4v6h-3.4z`; o += decor('hotel', `<path d="M${r1(x - w / 2)} ${sol}V${r1(y + 18)}h${r1(w * .2)}V${r1(y + 10)}H${r1(x - 16)}A16 18 0 0 1 ${r1(x + 16)} ${r1(y + 10)}H${r1(x + w * .3)}V${r1(y + 18)}h${r1(w * .2)}V${sol}z" fill="#2b1d11" stroke="#a08250" stroke-width=".9"/><path d="M${r1(x - 11)} ${r1(y + 8)}A12 13 0 0 1 ${r1(x + 11)} ${r1(y + 8)}z" fill="#f0c878" opacity=".8"/><path d="${f}" fill="#f0c878" opacity=".8"/><path d="M${r1(x)} ${r1(y - 8)}v-12" stroke="#e2bd72" stroke-width="1.2"/>`); }
    const bx = fin ? W * .5 : W * .25, tab = sol - 13, py = sol - Math.min(58, H * .16), p1 = bx * .3, p2 = bx * .8, creux = tab - 5;
    if (a.pont) { let s = ''; const cable = (x, d, m) => { const k = (x - m) / d; return creux - (creux - py) * k * k; }; for (let x = p1 + 7; x < p2 - 3; x += 8) s += `M${r1(x)} ${tab}V${r1(cable(x, (p2 - p1) / 2, (p1 + p2) / 2))}`; o += decor('pont', `<path d="${s}" stroke="#a08250" stroke-width=".6" opacity=".7"/><path d="M-6 ${tab}H${r1(bx + 12)}" stroke="#a08250" stroke-width="3"/><path d="M${r1(p1)} ${sol + 6}V${r1(py)}M${r1(p2)} ${sol + 6}V${r1(py)}" stroke="#c8a45c" stroke-width="3.4"/><path d="M-6 ${tab}L${r1(p1)} ${r1(py)}Q${r1((p1 + p2) / 2)} ${r1(2 * creux - py)} ${r1(p2)} ${r1(py)}L${r1(bx + 12)} ${tab}" stroke="#e2bd72" stroke-width="1.1" fill="none"/>`); }
    if (a.train) { let s = ''; for (let k = 0; k < 5; k++) s += `<rect x="${k * 21}" y="${r1(tab - 8)}" width="19" height="6.500" rx="1.500" fill="#2b1d11"/><path d="M${k * 21 + 2.5} ${r1(tab - 6.4)}h14" stroke="#ffe2a0" stroke-width="2.600" stroke-dasharray="3 1.500"/>`; o += `<svg x="0" y="0" width="${r1(bx + 10)}" height="${H}" overflow="hidden">${decor('train', `<g class="v-rame" style="--fin:${r1(bx + 20)}px;--mi:${r1(bx * .36)}px">${s}</g>`)}</svg>`; }
    if (a.roue) { const x = fin ? W * .8 : W * .29, R0 = 31, y = sol - R0 - 7; let s = '', n = ''; for (let k = 0; k < 12; k++) { const an = k / 12 * 6.2832, X = x + Math.cos(an) * R0, Y = y + Math.sin(an) * R0; s += `M${r1(x)} ${r1(y)}L${r1(X)} ${r1(Y)}`; n += `<circle cx="${r1(X)}" cy="${r1(Y)}" r="2.200" fill="#ffd98a"/>`; } o += decor('roue', `<path d="M${r1(x)} ${r1(y)}L${r1(x - 15)} ${sol}M${r1(x)} ${r1(y)}L${r1(x + 15)} ${sol}" stroke="#c8a45c" stroke-width="1.800"/><g class="v-tourne" style="transform-origin:${r1(x)}px ${r1(y)}px"><circle cx="${r1(x)}" cy="${r1(y)}" r="${R0}" fill="#0a090855" stroke="#e2bd72" stroke-width="1.500"/><path d="${s}" stroke="#a08250" stroke-width=".7"/>${n}</g>`); }
    // Tes tours
    r = alea(1931);
    // Les plus petites à gauche, sous le texte ; la plus haute à droite, avec une dernière petite derrière elle.
    ordre.push(...[...tous].sort((a, b) => (a.tour ? a.part : .04) - (b.tour ? b.part : .04))); if (ordre.length > 3) ordre.push(ordre.shift());
    const max = Math.max(.0001, ...tours.map(t => t.part)), hmax = H * (fin ? .38 : .5 + .07 * A);
    ordre.forEach((t, i) => {
      const cx = W * gauche + pas * (i + .5), w = Math.min(92, Math.max(26, pas * .6));
      if (t.tour) {
        const h = hmax * (.3 + .7 * Math.max(0, t.part) / max), b = immeuble(cx - w / 2, w, h, sol, () => .5), g = fenetres(b.etages, sol, 5000 + i, .62, 7.5, 11, 2.6, 5), top = sol - h, fl = 12 + 22 * h / hmax;
        o += `<a href="#compte-${esc(t.id)}" class="v-tour" data-ville="${esc(t.id)}" aria-label="${esc(t.nom)}"><rect x="${r1(cx - w / 2 - 4)}" y="${r1(top - fl)}" width="${r1(w + 8)}" height="${r1(h + fl + 30)}" fill="transparent"/><path d="${b.d}" fill="url(#v-tour)"/><path d="${b.d}" class="v-arete" fill="none" stroke="#c8a45c" stroke-width="1"/>${g.map((p, j) => `<path class="v-f v-f${j}" d="${p}" fill="#f0c878"/>`).join('')}<path d="M${r1(cx)} ${r1(top)}v${-r1(fl)}" stroke="#e2bd72" stroke-width="1.6"/><circle class="v-halo" cx="${r1(cx)}" cy="${r1(top - fl)}" r="13" fill="url(#v-halo)"/><circle cx="${r1(cx)}" cy="${r1(top - fl)}" r="1.7" fill="#fff1cf"/><rect x="${r1(cx - w * .3)}" y="${sol + 2}" width="${r1(w * .6)}" height="38" fill="url(#v-reflet)" opacity=".5"/></a>`;
      } else {
        const h = hmax * .5, x = cx - w * .36, ww = w * .72, n = 9, eh = h / n, faits = Math.round(t.part * n); let e = '';
        for (let k = 0; k < n; k++) { const y = r1(sol - (k + 1) * eh); e += k < faits ? `<path d="M${r1(x)} ${y}h${r1(ww)}v${r1(eh)}h${-r1(ww)}z" fill="#1d1510"/><path d="M${r1(x + 4)} ${r1(y + eh * .35)}h${r1(ww - 8)}v${r1(eh * .32)}h${-r1(ww - 8)}z" fill="#f0c878" opacity=".75"/>` : `<path d="M${r1(x)} ${y}h${r1(ww)}M${r1(x)} ${y}v${r1(eh)}M${r1(x + ww)} ${y}v${r1(eh)}M${r1(x + ww / 2)} ${y}v${r1(eh)}" stroke="#a08250" stroke-width=".8" fill="none" opacity=".75"/>`; }
        const gx = x + ww + 5, gy = sol - h - 30; // la grue
        o += `<a href="#projet-${esc(t.id)}" class="v-tour" data-ville="${esc(t.id)}" aria-label="${esc(t.nom)}"><rect x="${r1(cx - w / 2 - 4)}" y="${r1(gy - 10)}" width="${r1(w + 12)}" height="${r1(h + 60)}" fill="transparent"/>${e}<path d="M${r1(gx)} ${sol}V${r1(gy)}M${r1(gx + 10)} ${r1(gy + 5)}H${r1(x - 6)}M${r1(gx)} ${r1(gy)}L${r1(x + 2)} ${r1(gy + 5)}M${r1(x + 6)} ${r1(gy + 5)}v14" stroke="#c8a45c" stroke-width="1.1" fill="none"/><circle cx="${r1(gx)}" cy="${r1(gy)}" r="1.8" fill="#d6604d" class="v-halo"/></a>`;
      }
    });
    o += `<rect y="${sol}" width="${W}" height="${H - sol}" fill="url(#v-eau)" opacity=".82"/>`;
    for (let i = 0; i < W / 34; i++) o += `<path d="M${r1(r() * W)} ${r1(sol + 5 + r() * 34)}h${r1(8 + r() * 40)}" stroke="#d9a95a" stroke-width=".8" opacity="${r1(.08 + r() * .2)}"/>`;
    if (a.lampes) { let s = ''; for (let x = 18; x < W; x += 46) s += `<path d="M${x} ${sol + 1}v-11" stroke="#8c7447" stroke-width="1.200"/><circle cx="${x}" cy="${sol - 11}" r="7" fill="url(#v-halo)" opacity=".8"/><circle cx="${x}" cy="${sol - 11}" r="1.600" fill="#fff1cf"/><path d="M${x} ${sol + 5}v13" stroke="#f0c878" stroke-width="1.600" opacity=".28"/>`; o += decor('lampes', s); }
    if (a.phare) { const x = fin ? W - 16 : W * .985 - 6, y = sol - 50; o += decor('phare', `<path class="v-balaye" style="transform-origin:${r1(x)}px ${r1(y)}px" d="M${r1(x)} ${r1(y)}L${r1(x - 230)} ${r1(y - 20)}v34z" fill="url(#v-faisceau)"/><path d="M${r1(x - 7)} ${sol + 4}L${r1(x - 4)} ${r1(y + 5)}h8L${r1(x + 7)} ${sol + 4}z" fill="#d8c9ab"/><path d="M${r1(x - 6)} ${r1(sol - 10)}h12v-9h-11zM${r1(x - 5)} ${r1(sol - 28)}h10v-8h-9z" fill="#8f3b30"/><rect x="${r1(x - 4)}" y="${r1(y - 4)}" width="8" height="9" fill="#ffe2a0"/><path d="M${r1(x - 6)} ${r1(y - 4)}L${r1(x)} ${r1(y - 10)}L${r1(x + 6)} ${r1(y - 4)}z" fill="#8f3b30"/>`); }
    o += decor('voilier', `<g class="v-flotte"><path d="M${r1(W * .1)} ${sol + 25}h28l-5 7h-18z" fill="#c9b28a"/><path d="M${r1(W * .1 + 13)} ${sol + 23}v-27l13 25zM${r1(W * .1 + 11)} ${sol + 22}v-21l-9 20z" fill="#f3ead9" opacity=".9"/></g>`);
    if (a.yacht) { const x = W * (fin ? .45 : .4), y = sol + 27; o += decor('yacht', `<g class="v-flotte v-lent"><path d="M${r1(x)} ${y - 7}h96l12 -3l-11 15h-86z" fill="#efe6d3"/><path d="M${r1(x + 14)} ${y - 7}l7 -8h50l12 8zM${r1(x + 28)} ${y - 15}l5 -6h28l9 6z" fill="#d8c9ab"/><path d="M${r1(x + 24)} ${y - 11}h46M${r1(x + 34)} ${y - 18}h24M${r1(x + 12)} ${y - 2}h74" stroke="#5a3c17" stroke-width="2" stroke-dasharray="5 3"/><path d="M${r1(x + 40)} ${y - 21}v-9" stroke="#d8c9ab" stroke-width="1.200"/><path d="M${r1(x + 8)} ${y + 11}h84" stroke="#f0c878" stroke-width="1.400" opacity=".45"/></g>`); }
    if (a.dirigeable) { const x = W * (fin ? .78 : .93), y = H * (fin ? .53 : .33); o += decor('dirigeable', `<g class="v-plane"><ellipse cx="${r1(x)}" cy="${r1(y)}" rx="46" ry="14" fill="url(#v-or)" stroke="#e2bd72" stroke-width=".8"/><path d="M${r1(x + 38)} ${r1(y - 4)}l14 -9v26l-14 -9z" fill="#5a3c17" stroke="#e2bd72" stroke-width=".7"/><rect x="${r1(x - 12)}" y="${r1(y + 14)}" width="24" height="5" rx="2" fill="#2b1d11" stroke="#a08250" stroke-width=".6"/><text x="${r1(x - 4)}" y="${r1(y + 4)}" text-anchor="middle" font-size="11" letter-spacing="2" fill="#ffe9b8">AURUM</text></g>`); }
    if (a.helico) { const x = W * (fin ? .3 : .6), y = H * (fin ? .56 : .34); o += decor('helico', `<g class="v-vole"><path d="M${r1(x)} ${r1(y)}q2 -7 11 -7q9 0 11 6l20 -2v3l-20 3q-4 4 -11 4q-9 0 -11 -7z" fill="#0f0b08" stroke="#c8a45c" stroke-width=".9"/><path d="M${r1(x - 12)} ${r1(y - 10)}h46M${r1(x + 11)} ${r1(y - 7)}v-3M${r1(x + 3)} ${r1(y + 9)}h17" stroke="#c8a45c" stroke-width="1"/><circle class="v-halo" cx="${r1(x + 1)}" cy="${r1(y + 5)}" r="4" fill="#d6604d"/></g>`); }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = o;
  }
  self.Ville = { dessiner, DECOUVERTES, acquises, suivante, ampleur };
})();
