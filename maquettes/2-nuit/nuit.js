(() => {
const D = Donnees, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const jour = d => Date.parse(d + 'T00:00:00Z') / 864e5, date = n => new Date(n * 864e5), AUJ = jour(D.AUJ);
const signe = s => s.replace('-', '−'), plus = s => (s.startsWith('-') ? signe(s) : '+' + s);
const banque = c => D.BANQUES.find(b => b.id === c.banque), pct = t => String(t).replace('.', ',') + ' %';
const pt = l => l.map(p => ({ x: jour(p.d), v: p.v, d: p.d })), somme = () => D.COMPTES.reduce((s, c) => s + c.eur, 0);
const tuile = b => `<span class="tuile" style="background:${b.couleur}${b.id === 'bricks' ? ';color:#241000' : ''}">${b.sigle}</span>`;
const fmt = (o) => { const f = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...o }); return d => f.format(d); };
const moisAn = fmt({ month: 'long', year: 'numeric' }), moisCourt = fmt({ month: 'short' }), jourMois = fmt({ day: 'numeric', month: 'long' }), jourCourt = fmt({ day: 'numeric', month: 'short' });

/* Graphique commun. Passé : trait plein et peigne serré. Futur : pointillé, autre teinte, peigne plus large. */
function tracer(el, { passe, futur = [], de, a, bord, axe, bulle, fondu, survol }) {
  const W = el.clientWidth, H = el.clientHeight, [ht, dr, ba, ga] = bord;
  const P = passe.filter(p => p.x >= de), F = futur.filter(p => p.x <= a + 1);
  const max = Math.max(...P.map(p => p.v), ...F.map(p => p.v)) * 1.05;
  const mini = Math.min(...P.map(p => p.v)), zoome = !F.length && mini > max * .5, etendue = zoome ? (max - mini) * 1.5 : max;
  const brut = etendue / 4, dix = 10 ** Math.floor(Math.log10(brut)), pas = [1, 2, 2.5, 5, 10].map(k => k * dix).find(k => k >= brut), bas = zoome ? Math.max(0, Math.floor((max - etendue) / pas) * pas) : 0;
  const X = x => ga + (x - de) / (a - de) * (W - ga - dr), Y = v => H - ba - (v - bas) / (max - bas) * (H - ba - ht);
  let s = `<defs><linearGradient id="gr" gradientUnits="userSpaceOnUse" x1="${fondu || 0}" x2="${(fondu || 0) + 260}" y1="0" y2="0"><stop stop-color="#363a38" stop-opacity="${fondu ? 0 : 1}"/><stop offset="1" stop-color="#363a38"/></linearGradient>
  <linearGradient id="pg" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${ht}" y2="${H - ba}"><stop stop-color="#74ebb4" stop-opacity=".5"/><stop offset="1" stop-color="#74ebb4" stop-opacity=".05"/></linearGradient>
  <linearGradient id="fg" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${ht}" y2="${H - ba}"><stop stop-color="#9cbcff" stop-opacity=".42"/><stop offset="1" stop-color="#9cbcff" stop-opacity=".04"/></linearGradient></defs>`;
  for (let v = bas; v <= max; v += pas) { const y = Math.round(Y(v)) + .5;
    s += `<rect x="${ga}" y="${y - .5}" width="${W - dr - ga}" height="1" fill="${v > bas ? 'url(#gr)' : '#4b504d'}"/><text x="${W - dr + 14}" y="${y + 5}">${axe(v)}</text>`; }
  // peigne vertical sous la courbe
  const lire = x => x <= AUJ ? P[Math.max(0, Math.min(P.length - 1, Math.round(x - P[0].x)))] : F.reduce((m, p) => Math.abs(p.x - x) < Math.abs(m.x - x) ? p : m);
  const val = x => { if (x <= AUJ || !F.length) return lire(x).v; const i = Math.max(1, F.findIndex(p => p.x >= x)), q = F[i - 1], r = F[i]; return q.v + (r.v - q.v) * (x - q.x) / (r.x - q.x); };
  const base = H - ba, inv = px => de + (px - ga) / (W - ga - dr) * (a - de), xa = X(AUJ); let d1 = '', d2 = '';
  for (let x = xa - 6; x > ga + 1; x -= 6) d1 += `M${x.toFixed(1)} ${base}V${(Y(val(inv(x))) + 5).toFixed(1)}`;
  for (let x = xa + 12; x < W - dr - 2 && F.length; x += 12) d2 += `M${x.toFixed(1)} ${base}V${(Y(val(inv(x))) + 5).toFixed(1)}`;
  s += `<path d="${d1}" stroke="url(#pg)" fill="none"/><path d="${d2}" stroke="url(#fg)" fill="none"/>`;
  // dates
  const court = a - de < 80;
  if (court) for (let x = a - 7; x > de; x -= 7) { if (X(x) < ga + 30 || X(x) > W - dr - 110) continue; s += `<text x="${X(x)}" y="${H - ba + 26}" text-anchor="middle">${jourCourt(date(x))}</text>`; }
  const mois = [1, 3, 6, 12, 24, 60, 120].find(m => (m * 30.44) / (a - de) * (W - ga - dr) >= 92) || 120, d = date(de); d.setUTCDate(1);
  for (d.setUTCMonth(d.getUTCMonth() + 1); !court && d / 864e5 <= a; d.setUTCMonth(d.getUTCMonth() + 1)) {
    const ok = mois < 12 ? d.getUTCMonth() % mois === 0 : d.getUTCMonth() === 0 && d.getUTCFullYear() % (mois / 12) === 0, x = X(d / 864e5);
    if (!ok || x < ga + 40 || x > W - dr - (F.length ? 24 : 96)) continue;
    s += `<text x="${x}" y="${H - ba + 26}" text-anchor="middle">${mois < 12 ? moisCourt(d) + (d.getUTCMonth() ? '' : ' ' + d.getUTCFullYear()) : d.getUTCFullYear()}</text>`; }
  if (!ga) s += `<text x="40" y="${H - ba + 26}">${moisCourt(date(de))} ${date(de).getUTCFullYear()}</text>`;
  const li = L => 'M' + L.map(p => X(p.x).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('L'), der = P[P.length - 1];
  s += `<path d="${li(P)}" fill="none" stroke="#74ebb4" stroke-width="2" stroke-linejoin="round"/>`;
  if (F.length) { const f = F[F.length - 1];
    s += `<path d="${li(F)}" fill="none" stroke="#9cbcff" stroke-width="2" stroke-dasharray="7 5"/><circle cx="${X(f.x)}" cy="${Y(f.v)}" r="5" fill="#1a1c1b" stroke="#9cbcff" stroke-width="2"/>
    <path d="M${xa} ${ht - 22}V${base}" stroke="#f0f2ee"/><text x="${xa + 10}" y="${ht - 10}" style="fill:#f0f2ee">Aujourd’hui</text>`;
  } else s += `<text x="${xa}" y="${H - ba + 26}" text-anchor="end" style="fill:#f0f2ee">Aujourd’hui</text>`;
  s += `<circle cx="${xa}" cy="${Y(der.v)}" r="12" fill="#74ebb4" opacity=".2"/><circle cx="${xa}" cy="${Y(der.v)}" r="5" fill="#74ebb4"/><g class="cur"></g>`;
  el.innerHTML = `<svg>${s}</svg><div class="bulle"></div>`;
  const b = $('.bulle', el), cur = $('.cur', el);
  el.onpointermove = e => { const px = e.clientX - el.getBoundingClientRect().left, p = lire(Math.max(de, Math.min(a, inv(px)))), x = X(p.x), y = Y(p.v);
    cur.innerHTML = `<path d="M${x} ${ht}V${base}" stroke="#f0f2ee" opacity=".55"/><circle cx="${x}" cy="${y}" r="5" fill="#f0f2ee"/>`;
    b.innerHTML = bulle(p); b.style.display = 'block';
    b.style.left = (x + 18 + b.offsetWidth > W ? x - 18 - b.offsetWidth : x + 18) + 'px'; b.style.top = Math.max(6, y - b.offsetHeight - 14) + 'px'; survol && survol(p); };
  el.onpointerleave = () => { cur.innerHTML = ''; b.style.display = 'none'; survol && survol(null); };
}

/* Pupitre des banques. i = jour lu dans l'historique (survol de la courbe du total). */
function solde(c, v) { return D.argent(v, c.devise) + (c.devise === 'AUD' ? `<small>${D.eur(v * c.fx)}</small>` : ''); }
function pupitre(ouvert) {
  $('#pupitre').innerHTML = D.BANQUES.map(b => `<section class="tranche" data-b="${b.id}"><div class="banque">${tuile(b)}<h2>${b.nom}</h2><strong>${D.eur(D.totalBanque(b.id))}</strong></div>` +
    D.comptesDe(b.id).map(c => `<button class="ligne" data-c="${c.id}" ${ouvert === c.id ? 'aria-current="true"' : ''}><span class="nom">${c.nom}${c.taux ? `<small>${pct(c.taux)} par an</small>` : ''}</span><span class="sol">${solde(c, c.solde)}</span><svg class="mini"></svg></button>`).join('') + '</section>').join('');
  $$('.ligne').forEach(l => { const c = D.COMPTES.find(c => c.id === l.dataset.c); l.onclick = () => location.hash = 'compte-' + c.id;
    const g = $('.mini', l), W = g.clientWidth, H = g.clientHeight; if (!W) return;
    const h = c.historique, m = Math.max(...h.map(p => p.v)), y = v => H - 3 - v / m * (H - 10), x = i => i / 730 * (W - 6);
    g.innerHTML = `<path d="M0 ${H - 2.5}H${W}" stroke="#444a47"/><path d="M${h.map((p, i) => x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join('L')}" fill="none" stroke="#74ebb4" stroke-width="2" stroke-linejoin="round"/><circle r="4" fill="#74ebb4"/>`;
    l.lire = i => { const o = $('circle', g); o.setAttribute('cx', x(i)); o.setAttribute('cy', y(h[i].v)); o.setAttribute('fill', i < 730 ? '#f0f2ee' : '#74ebb4'); $('.sol', l).innerHTML = solde(c, h[i].v); }; l.lire(730); });
}
function lirePupitre(p) { const i = p ? Math.round(p.x - AUJ + 730) : 730; $('#pupitre').classList.toggle('passe', i < 730);
  $$('.ligne').forEach(l => l.lire && l.lire(i));
  $$('.tranche').forEach(t => $('strong', t).textContent = D.eur(D.comptesDe(t.dataset.b).reduce((s, c) => s + c.historique[i].v * c.fx, 0))); }

function accueil() {
  document.body.className = ''; const T = D.totalHistorique, [ent, cent] = D.eur(somme()).split(',');
  $('#ecran').innerHTML = `<div class="trace"></div><div class="heros"><h1>Tout mon argent</h1><div class="montant">${ent}<small>,${cent}</small></div><p class="evol">${plus(D.eur(somme() - T[0].v, 0))} en deux ans<span>dont ${plus(D.eur(somme() - T[365].v, 0))} depuis un an</span></p></div>`;
  pupitre();
  tracer($('.trace'), { passe: pt(T), de: AUJ - 730, a: AUJ, bord: [44, 104, 42, 0], axe: v => D.eur(v, 0), fondu: 700, survol: lirePupitre, bulle: p => `${D.dateFr(p.d)}<b>${D.eur(p.v)}</b>${p.x < AUJ ? "Soldes ci-dessous à cette date" : ""}` });
}

let mois = 120;
function compte(c) {
  document.body.className = 'compte'; const b = banque(c), futur = c.taux > 0, aud = c.devise === 'AUD';
  const choix = futur ? [[12, '1 an'], [60, '5 ans'], [120, '10 ans'], [360, '30 ans']] : [[1, '1 mois'], [6, '6 mois'], [12, '1 an'], [24, '2 ans']], borne = futur ? [3, 360] : [1, 24];
  mois = futur ? 120 : 24;
  $('#ecran').innerHTML = `<div class="fiche"><div class="tete"><button class="retour"><svg viewBox="0 0 18 18"><path d="M11 3L5 9l6 6"/></svg>Tout mon argent</button>${tuile(b)}<div class="qui"><h1>${c.nom}</h1><p>${b.nom}</p></div>
    <div class="solde"><b>${D.argent(c.solde, c.devise)}</b>${aud ? `<span>soit ${D.eur(c.eur)}</span>` : ''}</div>
    <dl class="infos"><div><dt>Taux</dt><dd>${futur ? pct(c.taux) + ' par an' : 'Non rémunéré'}</dd></div><div><dt>Dernière mise à jour</dt><dd>${D.dateFr(D.AUJ)}</dd></div></dl></div>
    <div class="annonce"><div class="phrase"></div><div class="horizon ${futur ? '' : 'vu'}" role="group" aria-label="${futur ? 'Horizon' : 'Période'}">${choix.map(([m, t]) => `<button data-m="${m}">${t}</button>`).join('')}</div></div>
    <div class="zone"><div class="trace"></div></div>
    <aside class="mvts"><h2>Derniers mouvements</h2><ul>${(D.MOUVEMENTS[c.id] || []).map(([d, l, m]) => `<li><span>${l}</span><span class="${m > 0 ? 'plus' : ''}">${plus(D.argent(m, c.devise))}</span><small>${jourMois(date(jour(d)))}</small></li>`).join('')}</ul></aside></div>`;
  pupitre(c.id); $('.retour').onclick = () => location.hash = '';
  const dessiner = () => { const m = Math.round(mois), F = futur ? D.prevoir(c, m) : [], fin = F[F.length - 1];
    $$('.horizon button').forEach(o => o.setAttribute('aria-pressed', +o.dataset.m === m));
    $('.phrase').innerHTML = futur ? `<h2>Si rien ne change, <b>${D.argent(fin.v, c.devise, 0)}</b> en ${moisAn(date(jour(fin.d)))}</h2><p>${aud ? `Soit ${D.eur(fin.v * c.fx, 0)} au taux de change actuel. ` : ''}Calcul à ${pct(c.taux)} par an, sans nouveau versement.</p>`
      : `<h2>${plus(D.argent(c.solde - c.historique[Math.max(0, 730 - Math.round(m * 30.42))].v, c.devise))} en ${m === 24 ? 'deux ans' : m === 12 ? 'un an' : m === 6 ? 'six mois' : m === 1 ? 'un mois' : m + ' mois'}</h2><p>Ce compte ne rapporte pas d’intérêts : seul le passé est affiché.</p>`;
    const p = pt(c.historique);
    tracer($('.trace'), { passe: p, futur: pt(F), de: AUJ - Math.min(730, Math.round((futur ? m * 2 : m) * 30.42)), a: futur ? jour(fin.d) : AUJ, bord: [44, 104, 44, 40], axe: v => D.argent(v, c.devise, 0),
      bulle: q => `${D.dateFr(q.d)}${q.x > AUJ ? ', prévision' : ''}<b>${D.argent(q.v, c.devise)}</b>${aud ? D.eur(q.v * c.fx) : ''}` }); };
  $$('.horizon button').forEach(o => o.onclick = () => { mois = +o.dataset.m; dessiner(); });
  $('.zone').onwheel = e => { e.preventDefault(); mois = Math.min(borne[1], Math.max(borne[0], mois * Math.exp(Math.sign(e.deltaY) * .16))); dessiner(); $('.trace').onpointermove(e); };
  dessiner();
}

const ouvert = () => D.COMPTES.find(c => '#compte-' + c.id === location.hash);
const vue = () => { const c = ouvert(); c ? compte(c) : accueil(); };
const dlg = $('#dlg');
$('#maj').onclick = () => { const o = ouvert() || D.COMPTES[0];
  dlg.innerHTML = `<form><h2>Mettre à jour un solde</h2><label>Compte<select>${D.BANQUES.map(b => `<optgroup label="${b.nom}">${D.comptesDe(b.id).map(c => `<option value="${c.id}" ${c === o ? 'selected' : ''}>${c.nom}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <label><span></span><input inputmode="decimal" autocomplete="off"></label><p role="alert"></p><div class="bas"><button type="button" class="discret">Annuler</button><button class="principal">Enregistrer</button></div></form>`;
  const s = $('select', dlg), i = $('input', dlg), c = () => D.COMPTES.find(k => k.id === s.value);
  const remplir = () => { $('label span', dlg).textContent = 'Nouveau solde en ' + (c().devise === 'AUD' ? 'dollars australiens' : 'euros'); i.value = c().solde.toFixed(2).replace('.', ','); $('[role=alert]', dlg).textContent = ''; };
  s.onchange = remplir; remplir(); $('.discret', dlg).onclick = () => dlg.close();
  $('form', dlg).onsubmit = e => { e.preventDefault(); const t = i.value.replace(/\s/g, '').replace(',', '.'), v = Number(t);
    if (!t || !isFinite(v) || v < 0) { $('[role=alert]', dlg).textContent = 'Écrivez un montant, par exemple 1250,50.'; return; }
    const k = c(); k.solde = v; k.eur = v * k.fx; k.historique[730].v = v; D.totalHistorique[730].v = somme(); dlg.close(); vue(); };
  dlg.showModal(); i.select(); };
$('#ia').onclick = () => { dlg.innerHTML = '<h2>Accès IA</h2><p>Vos comptes tiennent dans un seul fichier, sur votre Nextcloud. L’IA à qui vous ouvrez ce fichier peut le lire et mettre à jour vos soldes.</p><div class="bas"><button class="principal">Fermer</button></div>'; $('button', dlg).onclick = () => dlg.close(); dlg.showModal(); };
addEventListener('hashchange', vue); addEventListener('resize', vue); addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.open && ouvert()) location.hash = ''; });
vue(); document.fonts.ready.then(vue);
})();
