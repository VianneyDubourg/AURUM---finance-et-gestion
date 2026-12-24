(() => {
const D = Donnees, $ = s => document.querySelector(s), J = 864e5;
const num = d => Date.parse(d + 'T00:00:00Z') / J, iso = n => new Date(n * J).toISOString().slice(0, 10);
const AUJ = num(D.AUJ), DEBUT = num(D.totalHistorique[0].d);
const banque = c => D.BANQUES.find(b => b.id === c.banque);
const total = () => D.COMPTES.reduce((s, c) => s + c.eur, 0);
const signe = (v, dev, k = 2) => (v < 0 ? '−' : '+') + '\u00a0' + D.argent(Math.abs(v), dev, k);
const centimes = s => s.replace(/(,\d+.*)$/, '<small>$1</small>');
const sigle = b => `<i class="sigle" style="font-style:normal;background:${b.couleur}${b.id === 'bricks' ? ';color:#241000' : ''}">${b.sigle}</i>`;
const moisAn = d => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'));
const reculer = m => { const d = new Date(AUJ * J); d.setUTCMonth(d.getUTCMonth() - m); return d / J; };
const PASSE = [['3 mois', 3], ['6 mois', 6], ['1 an', 12], ['2 ans', 24]], FUTUR = [['1 an', 1], ['5 ans', 5], ['10 ans', 10], ['30 ans', 30]];
let choisi = null;

/* Volet gauche */
function liste() {
  const lien = (h, cls, corps) => `<a href="#${h}" class="${cls}">${corps}</a>`;
  $('#liste').innerHTML = '<div class="onglet"><i></i></div>' + lien('tout', 'tout', `<span>Tout mon argent</span><strong>${D.eur(total())}</strong>`) +
    D.BANQUES.map(b => `<div class="banque">${sigle(b)}<span>${b.nom}</span><strong>${D.eur(D.totalBanque(b.id))}</strong></div>` +
      D.comptesDe(b.id).map(c => lien('compte-' + c.id, '', `<span>${c.nom}</span>${c.devise === 'AUD' ? `<em>${D.argent(c.solde, 'AUD')}</em>` : ''}<strong>${D.eur(c.eur)}</strong>`)).join('')).join('');
}
function marquer() {
  const h = choisi ? '#compte-' + choisi.id : '#tout';
  document.querySelectorAll('#liste a').forEach(a => {
    if (a.getAttribute('href') !== h) return a.removeAttribute('aria-current');
    a.setAttribute('aria-current', 'page');
    const o = $('.onglet'); o.style.height = a.offsetHeight + 'px'; o.style.transform = `translateY(${a.offsetTop}px)`;
  });
}

/* Graphique : vue = [début, fin] en jours. La molette zoome autour du pointeur. */
function graphe(el, { passe, futur, dev, taux, vue, change }) {
  const P = passe.map(p => ({ x: num(p.d), v: p.v })), F = futur ? futur.map(p => ({ x: num(p.d), v: p.v })) : [];
  const max = F.length ? F[F.length - 1].x : AUJ, W = el.clientWidth, H = el.clientHeight, G = 78, R = W, T = 34, B = H - 32;
  el.innerHTML = '<svg role="img" aria-label="Courbe du solde"></svg><div class="bulle"></div>';
  const svg = el.firstChild, bulle = el.lastChild; let X, Y;
  const entre = (L, x) => { const i = L.findIndex(p => p.x >= x); if (i <= 0) return L[Math.max(i, 0)].v; const a = L[i - 1], b = L[i]; return a.v + (b.v - a.v) * (x - a.x) / (b.x - a.x); };
  function dessiner() {
    const [a, b] = vue, vus = [...P, ...F].filter(p => p.x >= a && p.x <= b).map(p => p.v);
    if (b > AUJ) vus.push(entre(F, b)); 
    let lo = Math.min(...vus), hi = Math.max(...vus); if (lo < hi * .45) lo = 0;
    const brut = (hi - lo || hi * .1) / 4, m = 10 ** Math.floor(Math.log10(brut)), pas = [1, 2, 2.5, 5, 10].map(k => k * m).find(k => k >= brut);
    lo = Math.floor(lo / pas) * pas; hi = Math.ceil(hi / pas) * pas;
    X = x => G + (x - a) / (b - a) * (R - G); Y = v => B - (v - lo) / (hi - lo) * (B - T);
    let s = `<defs><clipPath id="cadre"><rect x="${G}" y="${T - 6}" width="${R - G + 1}" height="${B - T + 12}"/></clipPath></defs>`;
    if (F.length && b > AUJ) { const x = Math.max(G, X(AUJ)); s += `<rect x="${x}" y="${T}" width="${R - x}" height="${B - T}" fill="var(--sable)" stroke="none"/>`; }
    for (let v = lo; v <= hi + pas / 2; v += pas) s += `<path class="grille" d="M${G} ${Y(v)}H${R}"/><text x="${G - 14}" y="${Y(v) + 5}" text-anchor="end">${D.argent(v, dev, pas < 1 ? 2 : 0)}</text>`;
    // dates : un pas assez large pour que les étiquettes ne se touchent jamais
    const ppj = (R - G) / (b - a), pm = [1, 2, 3, 6, 12, 24, 60, 120].find(k => k * 30.4 * ppj >= 104) || 120;
    if (30.4 * ppj > 420) for (let x = Math.ceil(a / 7) * 7; x <= b; x += 7) etiquette(x, new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(x * J)));
    else { const d = new Date(a * J); let n = d.getUTCFullYear() * 12 + d.getUTCMonth(); for (n = Math.ceil(n / pm) * pm; ; n += pm) { const x = Date.UTC(Math.floor(n / 12), n % 12, 1) / J; if (x > b) break; if (x >= a) etiquette(x, pm >= 12 ? '' + Math.floor(n / 12) : new Intl.DateTimeFormat('fr-FR', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(x * J))); } }
    function etiquette(x, t) { if (X(x) < G - 1 || X(x) > R - 34) return; s += `<text x="${Math.max(G + 34, X(x))}" y="${H - 6}" text-anchor="middle">${t}</text>`; }
    const trace = L => L.length < 2 ? '' : 'M' + L.map(p => X(p.x).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('L');
    s += `<g clip-path="url(#cadre)"><path class="ligne" d="${trace(P.filter(p => p.x > a - (a % 1 ? 1 : .5)))}"/>${F.length ? `<path class="avenir" d="${trace(F)}"/>` : ''}</g>`;
    if (AUJ >= a && AUJ <= b) {
      const x = X(AUJ), y = Y(P[P.length - 1].v);
      if (F.length) { const fin = R - x < 100;
        s += `<path class="auj" d="M${x} ${T - 24}V${B}"/><text class="tauj" x="${x + (fin ? -9 : 9)}" y="${T - 12}" text-anchor="${fin ? 'end' : 'start'}">Aujourd’hui</text>`;
        if (R - x > 340) s += `<text class="tfut" x="${R}" y="${T - 12}" text-anchor="end">Prévision à ${String(taux).replace('.', ',')} % par an</text>`; }
      s += `<circle cx="${x}" cy="${y}" r="6" fill="var(--vert)"/>`;
    }
    if (F.length && b > AUJ) s += `<circle cx="${R}" cy="${Y(entre(F, b))}" r="6" fill="var(--futur)"/>`;
    svg.innerHTML = s + '<g class="survol"></g>'; change(vue, x => entre(x > AUJ ? F : P, x));
  }
  const cacher = () => { bulle.style.visibility = 'hidden'; const g = svg.querySelector('.survol'); if (g) g.innerHTML = ''; };
  svg.onmousemove = e => {
    const r = svg.getBoundingClientRect(), px = e.clientX - r.left; if (px < G - 6 || px > R + 6) return cacher();
    const j = vue[0] + (px - G) / (R - G) * (vue[1] - vue[0]), L = (j > AUJ && F.length ? F : P).filter(p => p.x >= vue[0] && p.x <= vue[1] + .01); if (!L.length) return cacher();
    const p = L.reduce((m, q) => Math.abs(q.x - j) < Math.abs(m.x - j) ? q : m), f = p.x > AUJ, x = X(p.x), y = Y(p.v);
    svg.querySelector('.survol').innerHTML = `<path class="fil" d="M${x} ${T}V${B}"/><circle cx="${x}" cy="${y}" r="6" fill="var(${f ? '--futur' : '--vert'})"/>`;
    bulle.innerHTML = `${D.dateFr(iso(p.x))}${f ? ', prévision' : ''}<b>${D.argent(p.v, dev)}</b>${dev === 'AUD' ? 'soit ' + D.eur(p.v * D.TAUX_AUD) : ''}`;
    const w = bulle.offsetWidth, h = bulle.offsetHeight;
    bulle.style.transform = `translate(${x + 16 + w > W ? x - w - 16 : x + 16}px,${Math.max(T, Math.min(B - h - 4, y - h - 14))}px)`; bulle.style.visibility = 'visible';
  };
  svg.onmouseleave = cacher;
  svg.addEventListener('wheel', e => {
    e.preventDefault(); const r = svg.getBoundingClientRect(), k = Math.min(1, Math.max(0, (e.clientX - r.left - G) / (R - G)));
    const [a, b] = vue, l = Math.min(max - DEBUT, Math.max(30, (b - a) * (e.deltaY > 0 ? 1.18 : 1 / 1.18)));
    let na = a + k * (b - a) - k * l; na = Math.max(DEBUT, Math.min(max - l, na)); vue = [na, na + l]; vue.libre = true; dessiner(); cacher(); svg.onmousemove(e);
  }, { passive: false });
  dessiner();
  return v => { vue = v; dessiner(); };
}
const periodes = (L, nom) => `<div class="periodes" role="group" aria-label="${nom}" title="La molette de la souris zoome aussi sur la courbe">${L.map(([t, n]) => `<button data-n="${n}">${t}</button>`).join('')}</div>`;
function brancher(vueDe, defaut, options) {
  const B = [...document.querySelectorAll('.periodes button')]; let aller;
  const presser = n => B.forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n));
  presser(defaut);
  aller = graphe($('.graphe'), { ...options, vue: vueDe(defaut), change: (v, val) => { if (v.libre) presser(null); options.change(v, val); } });
  B.forEach(b => b.onclick = () => { presser(+b.dataset.n); aller(vueDe(+b.dataset.n)); });
}
const evolution = dev => (v, val) => {
  const a = Math.ceil(v[0]), b = Math.floor(v[1]), e = val(b) - val(a);
  $('.evol').innerHTML = `<b class="${e < 0 ? 'moins' : ''}">${signe(e, dev)}</b> ` + (b >= AUJ ? `depuis le ${D.dateFr(iso(a))}` : `du ${D.dateFr(iso(a))} au ${D.dateFr(iso(b))}`);
};

/* Volet droit */
function voirTout() {
  $('#volet').className = '';
  $('#volet').innerHTML = `<h1>Tout mon argent</h1><p class="heros">${centimes(D.eur(total()))}</p>
    <div class="rang"><p class="evol"></p>${periodes(PASSE, 'Période')}</div><div class="graphe"></div>`;
  brancher(m => [reculer(m), AUJ], 12, { passe: D.totalHistorique, dev: 'EUR', change: evolution('EUR') });
}
function voirCompte(c) {
  const b = banque(c), aud = c.devise === 'AUD', h = c.historique;
  $('#volet').className = 'compte';
  $('#volet').innerHTML = `<div class="entete">${sigle(b)}<div><p>${b.nom}</p><h1>${c.nom}</h1></div></div>
    <div class="etat"><p class="solde">${centimes(D.argent(c.solde, c.devise))}${aud ? `<span class="euros">soit ${D.eur(c.eur)}</span>` : ''}</p>
    <dl><div><dt>Taux</dt><dd>${c.taux ? String(c.taux).replace('.', ',') + ' % par an' : 'Sans intérêts'}</dd></div><div><dt>Dernière mise à jour</dt><dd>${D.dateFr(h[h.length - 1].d)}</dd></div></dl></div>
    <div class="rang">${c.taux ? '<h2 id="phrase"></h2>' + periodes(FUTUR, 'Horizon') : '<p class="evol"></p>' + periodes(PASSE, 'Période')}</div>
    <div class="graphe"></div>
    <section class="mouv"><h2>Derniers mouvements</h2><table>${(D.MOUVEMENTS[c.id] || []).slice(0, 5).map(([d, t, v]) => `<tr><td>${D.dateFr(d)}</td><td>${t}</td><td class="${v > 0 ? 'plus' : ''}">${signe(v, c.devise)}</td></tr>`).join('')}</table></section>`;
  if (!c.taux) return brancher(m => [reculer(m), AUJ], 12, { passe: h, dev: c.devise, change: evolution(c.devise) });
  brancher(n => [Math.max(DEBUT, reculer(12 * n)), reculer(-12 * n)], 10, { passe: h, futur: D.prevoir(c, 360), dev: c.devise, taux: c.taux, change: (v, val) => {
    if (v[1] <= AUJ + 1) return $('#phrase').textContent = 'Solde passé';
    const f = val(v[1]);
    $('#phrase').innerHTML = `Si rien ne change, <em>${D.argent(f, c.devise, 0)}</em> en ${moisAn(iso(v[1]))}${aud ? `<span>soit ${D.eur(f * D.TAUX_AUD, 0)}</span>` : ''}`;
  } });
}
function afficher() {
  choisi = D.COMPTES.find(c => '#compte-' + c.id === location.hash) || null;
  marquer(); choisi ? voirCompte(choisi) : voirTout();
}
$('#liste').addEventListener('keydown', e => {
  const L = [...document.querySelectorAll('#liste a')], i = L.indexOf(document.activeElement), n = L[i + ({ ArrowDown: 1, ArrowUp: -1 }[e.key] || 0)];
  if (i >= 0 && n && n !== L[i]) { e.preventDefault(); n.focus(); n.click(); }
});

/* Mise à jour manuelle d'un solde */
const sel = $('#fCompte'), champ = $('#fSolde');
sel.innerHTML = D.BANQUES.map(b => `<optgroup label="${b.nom}">${D.comptesDe(b.id).map(c => `<option value="${c.id}">${c.nom}</option>`).join('')}</optgroup>`).join('');
const remplir = () => { const c = D.COMPTES.find(c => c.id === sel.value); champ.value = D.argent(c.solde, c.devise).slice(0, -2); $('#fDev').textContent = c.devise === 'AUD' ? '$' : '€'; $('#fErr').textContent = ''; champ.focus(); champ.select(); };
sel.onchange = remplir;
$('#maj').onclick = () => { if (choisi) sel.value = choisi.id; $('#dMaj').showModal(); remplir(); };
$('#ia').onclick = () => $('#dIa').showModal();
document.querySelectorAll('[data-ferme]').forEach(b => b.onclick = () => b.closest('dialog').close());
$('#dMaj form').onsubmit = e => {
  const t = champ.value.replace(/\s/g, '').replace(',', '.'), v = Number(t), c = D.COMPTES.find(c => c.id === sel.value);
  if (!t || !isFinite(v) || v < 0) { e.preventDefault(); $('#fErr').textContent = 'Entrez un montant, par exemple 1 250,00.'; return champ.focus(); }
  c.solde = v; c.eur = v * c.fx; c.historique[c.historique.length - 1].v = v; D.totalHistorique[D.totalHistorique.length - 1].v = total();
  liste(); afficher();
};
addEventListener('hashchange', afficher);
let att; addEventListener('resize', () => { clearTimeout(att); att = setTimeout(afficher, 80); });
liste(); document.fonts.ready.then(afficher);
})();
