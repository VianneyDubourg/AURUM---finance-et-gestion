(() => {
  const D = Donnees, { num, iso } = Courbe, vue = document.getElementById('vue'), $ = s => document.querySelector(s);
  const auj = num(D.AUJ), banque = id => D.BANQUES.find(b => b.id === id), compte = id => D.COMPTES.find(c => c.id === id);
  const pourcent = t => t.toLocaleString('fr-FR') + ' %', signe = v => (v < 0 ? '−' : '+') + ' ';
  const dernier = c => c.historique[c.historique.length - 1], tuile = b => `<span class="tuile" style="background:${b.couleur}${b.id === 'bricks' ? ';color:#241000' : ''}">${b.sigle}</span>`;
  const plusMois = n => { const d = new Date(D.AUJ + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d / 864e5; };
  let periode = 12, origine = '#';

  const durees = (l, actif) => `<div class="duree">${l.map(([m, s]) => `<button data-m="${m}" aria-pressed="${m === actif}">${s}</button>`).join('')}</div>`;
  const PERIODES = [[1, '1 mois', 'en un mois'], [6, '6 mois', 'en six mois'], [12, '1 an', 'en un an'], [24, '2 ans', 'en deux ans']];
  // Écart entre les deux bords visibles de la courbe : période nommée, ou dates exactes après un zoom.
  const ecart = (S, f, t0, t1) => {
    const V = S.filter(p => num(p.d) >= t0 - .01 && num(p.d) <= t1 + .01), a = V[0], z = V[V.length - 1], d = z.v - a.v, p = z.d === D.AUJ && PERIODES.find(p => Math.abs(plusMois(-p[0]) - t0) < .01);
    const quand = p ? p[2] : z.d === D.AUJ ? 'depuis le ' + D.dateFr(a.d) : `du ${D.dateFr(a.d)} au ${D.dateFr(z.d)}`;
    return `<svg class="${d < 0 ? 'moins' : ''}" viewBox="0 0 14 14"><path d="${d < 0 ? 'M7 2v10M3 8l4 4 4-4' : 'M7 12V2M3 6l4-4 4 4'}"/></svg><span><b class="${d < 0 ? 'moins' : ''}">${signe(d)}${f(Math.abs(d))}</b> ${quand}</span>`;
  };
  const presser = b => vue.querySelectorAll('.duree button').forEach(o => o.setAttribute('aria-pressed', o === b));

  function accueil() {
    const total = D.COMPTES.reduce((s, c) => s + c.eur, 0), [e, c] = D.eur(total).split(',');
    const bloc = id => { const b = banque(id); return `<section><div class="rang banque">${tuile(b)}<span>${b.nom}</span><span></span><span class="e">${D.eur(D.totalBanque(id))}</span></div>${D.comptesDe(id).map(c => `<a class="rang" href="#compte-${c.id}"><span class="n">${c.nom}</span><span>${c.devise === 'AUD' ? D.argent(c.solde, 'AUD') : ''}</span><span class="e${c.devise === 'AUD' ? ' g' : ''}">${D.eur(c.eur)}</span></a>`).join('')}</section>`; };
    const ids = D.BANQUES.map(b => b.id);
    vue.innerHTML = `<div class="tete"><div><h1>Total de vos comptes</h1><p class="total">${e}<small>,${c}</small></p></div><button class="principal" data-maj>Mettre à jour un solde</button></div>
      <div class="ligne"><p class="varie"></p>${durees(PERIODES, periode)}</div><div class="courbe"></div>
      <div class="banques"><div class="colonne">${ids.filter((_, i) => i % 2 === 0).map(bloc).join('')}</div><div class="colonne">${ids.filter((_, i) => i % 2).map(bloc).join('')}</div></div>`;
    const g = Courbe($('.courbe'), { passe: D.totalHistorique, format: D.eur, debut: plusMois(-periode), fin: auj, surVue: (a, z) => $('.varie').innerHTML = ecart(D.totalHistorique, D.eur, a, z) });
    vue.querySelectorAll('.duree button').forEach(b => b.onclick = () => { periode = +b.dataset.m; presser(b); g.voir(plusMois(-periode), auj); });
    $('.courbe').addEventListener('wheel', () => presser(null));
  }

  function comptes() {
    vue.innerHTML = `<div class="tete"><h1 class="page">Comptes</h1><button class="principal" data-maj>Mettre à jour un solde</button></div>
      <div class="liste"><div class="rang entete"><span class="n">Compte</span><span>Taux par an</span><span>Mis à jour</span><span>Solde</span><span>En euros</span></div>
      ${D.BANQUES.map(b => `<section><div class="rang banque">${tuile(b)}<span>${b.nom}</span><span class="e">${D.eur(D.totalBanque(b.id))}</span></div>${D.comptesDe(b.id).map(c => `<a class="rang" href="#compte-${c.id}"><span class="n">${c.nom}</span><span class="g">${c.taux ? pourcent(c.taux) : 'Non rémunéré'}</span><span class="g">${D.dateFr(dernier(c).d)}</span><span>${D.argent(c.solde, c.devise)}</span><span class="g">${D.eur(c.eur)}</span></a>`).join('')}</section>`).join('')}</div>`;
  }

  function fiche(c) {
    const b = banque(c.banque), f = (v, k) => D.argent(v, c.devise, k), choix = c.taux ? [[12, '1 an'], [60, '5 ans'], [120, '10 ans'], [360, '30 ans']] : PERIODES.slice(1);
    const depart = c.taux ? 120 : 24, bornes = m => c.taux ? [num(c.historique[0].d), plusMois(m)] : [plusMois(-m), auj];
    vue.innerHTML = `<a class="retour" href="${origine}"><svg viewBox="0 0 14 14"><path d="M12 7H2M6 3L2 7l4 4"/></svg>${origine === '#' ? 'Vue d’ensemble' : 'Comptes'}</a>
      <div class="fiche">${tuile(b)}<div><h1>${c.nom}</h1><p>${b.nom}, ${c.taux ? pourcent(c.taux) + ' par an' : 'non rémunéré'}. Mis à jour le ${D.dateFr(dernier(c).d)}.</p></div>
      <div class="solde"><b>${f(c.solde)}</b>${c.devise === 'AUD' ? `<p>soit ${D.eur(c.eur)}</p>` : ''}</div><button class="principal" data-maj="${c.id}">Mettre à jour le solde</button></div>
      <div class="corps"><section class="graphe"><div class="ligne">${c.taux ? '<h2></h2>' : '<p class="varie"></p>'}${durees(choix, depart)}</div><p class="aide">${c.taux ? 'Intérêts compris, sans nouveau versement. ' : ''}Molette pour zoomer.</p><div class="courbe"></div></section>
      <section class="mvts"><h2>Derniers mouvements</h2><ul>${(D.MOUVEMENTS[c.id] || []).map(([d, l, m]) => `<li><span>${l}</span><b>${signe(m)}${f(Math.abs(m))}</b><small>${D.dateFr(d)}</small></li>`).join('')}</ul></section></div>`;
    const [a, z] = bornes(depart);
    const g = Courbe($('.courbe'), { passe: c.historique, futur: c.taux ? D.prevoir(c, 360) : null, format: f, debut: a, fin: z, surVue(t0, t1, v) {
      if (!c.taux) return $('.varie').innerHTML = ecart(c.historique, f, t0, t1);
      $('.graphe h2').innerHTML = v ? `Si rien ne change, <em>${f(v, 0)}</em> en ${D.dateFr(iso(Math.round(t1))).replace(/^\S+ /, '')}` : 'Évolution du solde';
    } });
    vue.querySelectorAll('.duree button').forEach(o => o.onclick = () => { presser(o); g.voir(...bornes(+o.dataset.m)); });
    $('.courbe').addEventListener('wheel', () => presser(null));
  }

  function aller() {
    const h = location.hash, c = compte(h.replace('#compte-', ''));
    if (c) fiche(c); else if (h === '#comptes') { origine = h; comptes(); } else { origine = '#'; accueil(); }
    const nav = c || h === '#comptes' ? 'comptes' : 'accueil';
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('actif', a.dataset.nav === nav));
  }

  // Mise à jour manuelle d'un solde
  const maj = $('#maj'), quel = $('#quel'), montant = $('#montant');
  quel.innerHTML = D.BANQUES.map(b => `<optgroup label="${b.nom}">${D.comptesDe(b.id).map(c => `<option value="${c.id}">${c.nom}, ${b.nom}</option>`).join('')}</optgroup>`).join('');
  const remplir = () => { const c = compte(quel.value); montant.value = c.solde.toLocaleString('fr-FR', { minimumFractionDigits: 2, useGrouping: false }); $('#devise').textContent = c.devise === 'AUD' ? '$' : '€'; $('#erreur').textContent = ''; };
  quel.onchange = remplir; $('#annuler').onclick = () => maj.close(); $('#ia').onclick = () => $('#dia').showModal();
  vue.addEventListener('click', e => { const b = e.target.closest('[data-maj]'); if (!b) return; if (b.dataset.maj) quel.value = b.dataset.maj; remplir(); maj.showModal(); montant.select(); });
  $('#ok').onclick = e => {
    const s = montant.value.replace(/[\s€$]/g, '').replace(',', '.'), v = Number(s), c = compte(quel.value);
    if (!s || !isFinite(v) || v < 0) { e.preventDefault(); $('#erreur').textContent = 'Écrivez un montant, par exemple 1 250,40.'; return; }
    c.solde = v; c.eur = v * (c.devise === 'AUD' ? D.TAUX_AUD : 1); dernier(c).v = v;
    D.totalHistorique[D.totalHistorique.length - 1].v = D.COMPTES.reduce((t, k) => t + k.eur, 0); aller();
  };
  addEventListener('hashchange', aller); aller(); document.fonts.ready.then(aller);
})();
