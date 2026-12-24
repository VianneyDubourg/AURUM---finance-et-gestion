(() => {
  const D = Donnees, { COMPTES, BANQUES, AUJ } = D, page = document.getElementById('page'), $ = s => page.querySelector(s);
  const J = 864e5, ms = d => Date.parse(d + 'T00:00:00Z'), T0 = ms(AUJ), isoDe = m => new Date(m).toISOString().slice(0, 10);
  const mois = (n, de = AUJ) => { const d = new Date(de + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return isoDe(+d); };
  const fmt = (d, o) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...o }).format(new Date(ms(d)));
  const court = d => fmt(d, { day: 'numeric', month: 'short', year: 'numeric' }), moisAn = d => fmt(d, { month: 'long', year: 'numeric' });
  const signe = (v, dev, k = 2) => (v < 0 ? '−\u00a0' : '+\u00a0') + D.argent(Math.abs(v), dev, k);
  const nu = v => D.eur(v).replace('\u00a0€', ''); // dans le tableau, l'en-tête donne l'unité
  const coupe = t => { const [a, b] = t.split(','); return `${a}<small>,${b}</small>`; };
  const disque = b => `<span class="disque" style="background:${b.couleur}">${b.sigle}</span>`;
  const UN_AN = mois(-12), UN_MOIS = mois(-1), idx = d => D.totalHistorique.length - 1 - Math.round((T0 - ms(d)) / J);
  let edition = false, h = 120, anim = 0;

  // ——— outils de dessin
  const chemin = P => 'M' + P.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
  const pasRond = (e, n) => { const p = 10 ** Math.floor(Math.log10(e / n)); return [1, 2, 2.5, 5, 10].map(k => k * p).find(k => e / k <= n); };
  function survol(svg, X0, X1, inv, valeur, y, dev, fx) {
    const large = dev === 'AUD' ? 262 : 152, yA = X => y(valeur(Math.round((inv(X) - T0) / J) * J + T0));
    const g = svg.querySelector('.sv'), W = X1;
    svg.onpointermove = e => {
      const x = Math.max(X0, Math.min(X1, e.clientX - svg.getBoundingClientRect().left)), m = Math.round((inv(x) - T0) / J) * J + T0, v = valeur(m), py = y(v), f = m > T0;
      const droite = x > W - (dev === 'AUD' ? 270 : 160), a = droite ? 'end' : 'start', tx = x + (droite ? -12 : 12);
      // L'étiquette se range sous la courbe, ou au-dessus s'il n'y a pas la place : elle ne la recouvre jamais.
      let hautC = py, basC = py; for (let q = 0; q <= large; q += 4) { const X = Math.max(X0, Math.min(X1, x + (droite ? -q : q))), v = yA(X); hautC = Math.min(hautC, v); basC = Math.max(basC, v); }
      const ty = basC + 62 < +svg.dataset.bas ? basC + 36 : Math.max(26, hautC - 38);
      g.setAttribute('class', 'sv' + (f ? ' b' : ''));
      g.innerHTML = `<path class="rep ${f ? 'b' : ''}" d="M${x} 0V${svg.dataset.bas}"/><circle cx="${x}" cy="${py}" r="4.5" fill="${f ? 'var(--bleu)' : 'var(--encre)'}"/>
        <text class="m" x="${tx}" y="${ty}" text-anchor="${a}">${D.argent(v, dev)}</text><text x="${tx}" y="${ty + 20}" text-anchor="${a}">${D.dateFr(isoDe(m))}${dev === 'AUD' ? ', soit ' + D.eur(v * fx) : ''}</text>`;
    };
    svg.onpointerleave = () => g.innerHTML = '';
  }
  const passeA = H => m => H[Math.max(0, Math.min(H.length - 1, H.length - 1 + Math.round((m - T0) / J)))].v;
  const lire = P => m => { let i = P.findIndex(p => ms(p.d) >= m); if (i < 1) return P[i < 0 ? P.length - 1 : 0].v; const a = P[i - 1], b = P[i]; return a.v + (b.v - a.v) * (m - ms(a.d)) / (ms(b.d) - ms(a.d)); };

  // ——— accueil : la courbe est posée sur les colonnes du tableau, chaque colonne descend de son point
  const GX = 600, GW = 872;
  function accueil() {
    const H = D.totalHistorique, P = D.totalPrevu(12), tot = COMPTES.reduce((s, c) => s + c.eur, 0); H[H.length - 1].v = tot;
    const an = tot - H[idx(UN_AN)].v, mo = tot - H[idx(UN_MOIS)].v;
    const t0 = ms(H[0].d), t1 = ms(P[12].d), x = m => (m - t0) / (t1 - t0) * GW, B = 310;
    const max = Math.max(...H.map(p => p.v), P[12].v), pas = pasRond(max, 5), haut = max * 1.06, y = v => B - v / haut * B;
    const xs = [UN_AN, UN_MOIS, AUJ, P[12].d].map(d => x(ms(d))), cx = [xs[0], xs[2] - 98, xs[2] + 98, GW];
    const vs = [H[idx(UN_AN)].v, H[idx(UN_MOIS)].v, tot, P[12].v];
    const L = GX + cx[0];
    const cols = [230, 150, L - 380, cx[1] - cx[0], cx[2] - cx[1], cx[3] - cx[2]];
    const val = (c, f) => f(c) * c.fx, a = [c => c.historique[idx(UN_AN)].v, c => c.historique[idx(UN_MOIS)].v, c => c.solde, c => D.prevoir(c, 12)[12].v];
    const cl = ['', '', 'auj', 'futur'], som = L => a.map((f, i) => `<td class="n ${cl[i]}">${nu(L.reduce((s, c) => s + val(c, f), 0))}</td>`).join('');
    const champ = c => `<input data-id="${c.id}" aria-label="Solde de ${c.nom}" value="${nu(c.solde)}">`;
    let gr = ''; for (let v = 0; v < haut; v += pas) gr += `<path class="g" d="M0 ${y(v)}H${GW}"/><text x="-12" y="${y(v) + 5}" text-anchor="end">${D.eur(v, 0)}</text>`;
    page.innerHTML = `<section class="hero"><h1>En tout, au ${D.dateFr(AUJ)}</h1><div class="total serif">${coupe(D.eur(tot))}</div>
      <p><b>${signe(an, 'EUR', 0)} en un an</b>, dont ${mo < 0 ? signe(mo, 'EUR', 0) : D.eur(mo, 0)} depuis un mois</p>${boutons()}</section>
      <svg class="trace" data-bas="${B}" style="left:${GX}px;top:44px" width="${GW}" height="${B}"><rect width="${GW}" height="${B}" fill="transparent"/>${gr}
      ${xs.map((v, i) => `<path class="rep ${i === 3 ? 'b' : ''}" d="M${v} ${y(vs[i])}V${B + 6}L${cx[i]} ${B + 34}V${B + 42}"/>`).join('')}
      <path class="passe" d="${chemin(H.map(p => [x(ms(p.d)), y(p.v)]))}"/><path class="avenir" d="${chemin(P.map(p => [x(ms(p.d)), y(p.v)]))}"/>
      ${xs.map((v, i) => `<circle cx="${v}" cy="${y(vs[i])}" r="${i === 1 ? 3 : 4.5}" fill="${i === 3 ? 'var(--bleu)' : 'var(--encre)'}"/>`).join('')}
      <text x="0" y="${B + 24}">${court(H[0].d)}</text><g class="sv" pointer-events="none"></g></svg>
      <table><colgroup>${cols.map(c => `<col style="width:${c}px">`).join('')}</colgroup><thead><tr><th></th><th></th><th><b>Il y a un an</b>${court(UN_AN)}</th><th><b>Il y a un mois</b>${court(UN_MOIS)}</th><th><b>Aujourd’hui</b>en euros</th><th class="futur"><b>Dans un an</b>si rien ne change</th></tr></thead>
      ${BANQUES.map(b => `<tbody><tr class="bq"><td>${disque(b)}${b.nom}</td><td></td>${som(D.comptesDe(b.id))}</tr>${D.comptesDe(b.id).map(c => `<tr class="cp" data-id="${c.id}"><td><a href="#compte-${c.id}">${c.nom}</a></td><td class="n aud">${c.devise === 'AUD' ? (edition ? champ(c) + '\u00a0$' : D.argent(c.solde, 'AUD')) : ''}</td>${a.map((f, i) => `<td class="n ${cl[i]}">${i === 2 && edition && c.devise === 'EUR' ? champ(c) : nu(val(c, f))}</td>`).join('')}</tr>`).join('')}</tbody>`).join('')}
      <tfoot><tr><td>Total</td><td></td>${som(COMPTES)}</tr></tfoot></table>`;
    const l = lire(P), p = passeA(H); survol($('svg.trace'), 0, GW, X => t0 + X / GW * (t1 - t0), m => m > T0 ? l(m) : p(m), y, 'EUR', 1);
    page.querySelectorAll('.cp').forEach(r => r.onclick = e => { if (!edition) location.hash = 'compte-' + r.dataset.id; else e.preventDefault(); });
    lier();
  }
  const boutons = () => edition ? '<button class="agir" data-a="ok">Enregistrer</button><button class="lien" data-a="non">Annuler</button><span class="err" role="alert"></span>' : '<button class="agir" data-a="maj">Mettre à jour un solde</button>';

  // ——— modifier un solde à la main
  function lier() {
    const ok = () => {
      const L = [...page.querySelectorAll('input')], V = L.map(i => { const s = i.value.replace(/[\s\u00a0\u202f€$]/g, '').replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(s) ? +s : NaN; });
      L.forEach((i, k) => i.setAttribute('aria-invalid', isNaN(V[k]))); const k = V.findIndex(isNaN);
      if (k >= 0) { $('.err').textContent = 'Ce montant n’est pas un nombre.'; L[k].focus(); return; }
      L.forEach((i, k) => { const c = COMPTES.find(c => c.id === i.dataset.id); c.solde = V[k]; c.eur = V[k] * c.fx; c.historique[c.historique.length - 1].v = V[k]; });
      edition = false; rendre();
    }, non = () => { edition = false; rendre(); };
    page.querySelectorAll('[data-a]').forEach(b => b.onclick = { maj: () => { edition = true; rendre(); $('input').select(); }, ok, non }[b.dataset.a]);
    page.querySelectorAll('input').forEach(i => { i.onclick = e => e.stopPropagation(); i.onkeydown = e => e.key === 'Enter' ? ok() : e.key === 'Escape' && non(); });
  }

  // ——— un compte
  function compte(c) {
    const b = BANQUES.find(b => b.id === c.banque), f = c.taux > 0, dev = c.devise, aud = dev === 'AUD', taux = String(c.taux).replace('.', ',');
    const choix = f ? [[12, '1 an'], [60, '5 ans'], [120, '10 ans'], [360, '30 ans']] : [[1, '1 mois'], [6, '6 mois'], [12, '1 an'], [24, '2 ans']];
    page.innerHTML = `<a class="retour" href="#"><svg width="16" height="10" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M16 5H1M5 1L1 5l4 4"/></svg>Tous les comptes</a>
      <section class="tete"><div class="b">${disque(b)}${b.nom}</div><h1>${c.nom}</h1>
      <dl><div><dt>Taux</dt><dd>${f ? taux + '\u00a0% par an' : 'Aucun'}</dd></div><div><dt>Dernière mise à jour</dt><dd>${D.dateFr(c.historique[c.historique.length - 1].d)}</dd></div></dl>
      <div class="solde"><div class="v serif">${edition ? `<input data-id="${c.id}" aria-label="Nouveau solde" value="${nu(c.solde)}"><small>\u00a0${aud ? '$' : '€'}</small>` : coupe(D.argent(c.solde, dev))}</div>${aud ? `<p class="serif">soit ${D.eur(c.eur)}</p>` : ''}</div></section>
      <div class="si"><h2 class="${f ? 'futur' : ''}"></h2><div class="hor" role="group" aria-label="${f ? 'Horizon' : 'Période'}">${choix.map(([m, t]) => `<button data-m="${m}">${t}</button>`).join('')}</div></div>
      <svg class="trace" style="left:0;top:290px" width="1080" height="590"></svg>
      <aside><h2>Derniers mouvements</h2><ul style="padding:0">${D.MOUVEMENTS[c.id].map(([d, l, m]) => `<li><span>${l}</span><span class="n">${signe(m, dev)}</span><time>${D.dateFr(d)}</time></li>`).join('')}</ul><div class="maj">${boutons().replace('jour un', 'jour le')}</div></aside>`;
    const svg = $('svg.trace'), W = 1080, G = 84, B = 556, P = f ? D.prevoir(c, 360) : [], vP = f && lire(P), H = c.historique, vH = passeA(H);
    const dessin = () => {
      const fin = f ? (() => { const k = Math.floor(h), a = ms(mois(k)), z = ms(mois(k + 1)); return a + (z - a) * (h - k); })() : T0;
      const deb = Math.max(ms(H[0].d), f ? T0 - Math.min(24, h * 2) * 30.44 * J : ms(mois(-Math.ceil(h))) + (Math.ceil(h) - h) * 30.44 * J), D1 = f ? W - 8 : W - 60;
      const x = m => G + (m - deb) / (fin - deb) * (D1 - G), vF = f ? vP(fin) : 0, HH = H.filter(p => ms(p.d) >= deb);
      const max = Math.max(...HH.map(p => p.v), vF), pas = pasRond(max * 1.1, 5), haut = max * 1.1, y = v => B - v / haut * (B - 34);
      let s = `<rect width="${W}" height="${B}" fill="transparent"/>`;
      for (let v = 0; v < haut; v += pas) s += `<path class="g" d="M${G} ${y(v)}H${W}"/><text x="${G - 12}" y="${y(v) + 5}" text-anchor="end">${D.argent(v, dev, 0)}</text>`;
      const an = (fin - deb) / J / 365.25, d0 = new Date(deb), Y = d0.getUTCFullYear();
      const bord = (X, t) => X > G + 24 && X < W - 24 ? `<path class="g" d="M${X} ${B}v7"/><text x="${X}" y="${B + 26}" text-anchor="middle">${t}</text>` : '';
      if (an > 3.2) { const k = an > 20 ? 5 : an > 9 ? 2 : 1; for (let a = Math.ceil(Y / k) * k; a < Y + 40; a += k) { const m = Date.UTC(a, 0, 1); if (m >= deb && m <= fin) s += bord(x(m), a); } }
      else if (an > .3) { const k = an > 1.6 ? 6 : an > .8 ? 3 : 1; for (let i = 0; i < 60; i++) { const m = Date.UTC(Y, i, 1); if (i % k === 0 && m >= deb && m <= fin) s += bord(x(m), fmt(isoDe(m), { month: 'short', year: 'numeric' })); } }
      else { const k = an > .12 ? 14 : 7; for (let m = T0 - 1e3 * J; m <= fin; m += k * J) if (m >= deb) s += bord(x(m), fmt(isoDe(m), { day: 'numeric', month: 'short' })); }
      const xa = x(T0);
      s += `<path d="M${xa} 22V${B}" stroke="var(--encre)"/><text x="${xa}" y="12" text-anchor="${xa > W - 50 ? 'end' : xa < G + 44 ? 'start' : 'middle'}" style="fill:var(--encre);font-weight:600;font-size:15px">Aujourd’hui</text>`;
      s += `<path class="passe" d="${chemin(HH.map(p => [x(ms(p.d)), y(p.v)]))}"/>`;
      if (f) { const Q = [[T0, c.solde], ...P.slice(1).map(p => [ms(p.d), p.v]).filter(p => p[0] < fin), [fin, vF]]; s += `<path class="avenir" d="${chemin(Q.map(p => [x(p[0]), y(p[1])]))}"/><circle cx="${x(fin)}" cy="${y(vF)}" r="4.5" fill="var(--bleu)"/>`; }
      s += `<circle cx="${xa}" cy="${y(c.solde)}" r="4.5" fill="var(--encre)"/><g class="sv" pointer-events="none"></g>`;
      svg.dataset.bas = B; svg.innerHTML = s;
      $('.si h2').textContent = f ? `Si rien ne change, ${D.argent(vF, dev, 0)}${aud ? ` (${D.eur(vF * c.fx, 0)})` : ''} en ${moisAn(isoDe(fin))}` : `Solde depuis le ${D.dateFr(isoDe(deb))}`;
      page.querySelectorAll('.hor button').forEach(b => b.setAttribute('aria-pressed', Math.abs(b.dataset.m - h) < .05));
      survol(svg, G, x(fin), X => deb + (X - G) / (D1 - G) * (fin - deb), m => m > T0 ? vP(m) : vH(m), y, dev, c.fx);
    };
    if (!f) h = 24; dessin();
    page.querySelectorAll('.hor button').forEach(b => b.onclick = () => { cancelAnimationFrame(anim); const a = h, z = +b.dataset.m, t = performance.now(), calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
      const pas = n => { const k = calme ? 1 : Math.min(1, Math.max(0, (n - t) / 420)), e = 1 - (1 - k) ** 3; h = k === 1 ? z : a * (z / a) ** e; dessin(); if (k < 1) anim = requestAnimationFrame(pas); }; pas(t); });
    svg.onwheel = e => { e.preventDefault(); cancelAnimationFrame(anim); h = Math.min(f ? 359.99 : 24, Math.max(f ? 3 : 1, h * Math.exp(e.deltaY * .0012))); if (h > 359.9) h = 360; dessin(); svg.onpointermove(e); };
    lier();
  }

  function rendre() { cancelAnimationFrame(anim); const c = COMPTES.find(c => '#compte-' + c.id === location.hash); c ? compte(c) : accueil(); }
  addEventListener('hashchange', () => { edition = false; h = 120; rendre(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !edition && location.hash.length > 1) location.hash = ''; });
  const ia = document.getElementById('ia'), etat = document.getElementById('etat-ia');
  ia.onclick = () => { const o = !etat.textContent; etat.textContent = o ? 'Aucune IA n’est connectée à vos comptes.' : ''; ia.setAttribute('aria-expanded', o); };
  rendre();
})();
