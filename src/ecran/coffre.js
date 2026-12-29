// Le coffre-fort : tous les documents et toutes les photos des biens et des projets, au même endroit.
'use strict';
const COFFRE = { q: '', sorte: '', ou: '', tri: 'recent', max: 60 };
const SORTES_DOC = [['', 'Tout'], ['photo', 'Photos'], ['facture', 'Factures'], ['quittance', 'Quittances'], ['etat', 'États des lieux'], ['dossier', 'Dossiers de location'], ['bilan', 'Bilans'], ['bail', 'Baux à signer'], ['autre', 'Autres documents']];
function toutDocument() {
  const jours = {}, jour = d => jours[d] ||= K.dateLongue(d);
  const de = (c, l) => Object.entries(S[l]).map(([i, d]) => {
    const Z = SORTES[c], k = d[Z.lien], f = S.frais[d.frais], p = c === 'biens' && S.lieux[d.lieu], e = c === 'biens' && S.etats[p?.etat || d.releve || d.etat], q = c === 'biens' && /^[qr]_/.test(i) && d.empreinte;
    const w = c === 'biens' && S.papiers[d.papier], sorte = q ? 'quittance' : c === 'biens' && /^b_/.test(i) && d.empreinte ? 'bilan' : c === 'biens' && /^c_/.test(i) && d.empreinte ? 'bail' : w ? 'dossier' : d.etat && e ? 'etat' : f ? 'facture' : estImage(d.fichier) ? 'photo' : 'autre';
    return { c, i, d, k, sorte, jour: jour(d.date), chez: S[c][k]?.nom || '', detail: [f?.libelle, w ? `${K.PAPIERS[w.sorte].nom}${S.dossiers[w.dossier] ? `, dossier de ${nomDossier(S.dossiers[w.dossier])}` : ''}` : '', e ? `${nomLieux(e)} du ${jour(e.date)}` : '', p?.nom, d.element].filter(Boolean).join(', '), fige: !!(d.lieu || d.releve || d.etat || d.empreinte) };
  });
  return [...de('biens', 'documents'), ...de('projets', 'pieces')];
}
Pages.coffre = vue => {
  const L = toutDocument(), maisons = ['biens', 'projets'].flatMap(c => tri(S[c]).map(([i, x]) => [`${c}/${i}`, x.nom, c])), bords = maisons.filter(([, , c]) => droit(SORTES[c].zone) === 2), ed = bords.length > 0;
  if (!L.length) {
    vue.innerHTML = `<div class="depot-large" data-depot>${vide('Ton coffre-fort est vide', bords.length || !['immobilier', 'projets'].some(z => droit(z) === 2) ? 'Baux, factures, diagnostics, photos : tout ce qui est rangé dans un bien ou un projet se retrouve ici.' : 'Tes documents se rangent dans un bien ou un projet. Crées-en un, puis reviens ici.', bords.length ? '<button class="principal" data-ajout>Ajouter un document</button>' : '')}</div>`;
    return brancherAjout(vue, bords);
  }
  if (COFFRE.ou && !maisons.some(([v]) => v === COFFRE.ou)) COFFRE.ou = '';
  vue.innerHTML = `<div class="tete"><h1 class="page">Coffre-fort</h1><label class="cherche">${I.loupe}<input id="cherche" type="search" placeholder="Nom, bien, pièce, mois…" value="${h(COFFRE.q)}" aria-label="Rechercher un document"></label>${ed ? '<button class="principal" data-ajout>Ajouter un document</button>' : ''}</div>
    <div class="filtres"><div class="duree" role="group" aria-label="Sorte de document"></div><span class="choix"><select data-ou aria-label="Bien ou projet"><option value="">Tous les biens et projets</option>${maisons.map(([v, n]) => `<option value="${h(v)}" ${v === COFFRE.ou ? 'selected' : ''}>${h(n)}</option>`).join('')}</select>${I.fleche}</span><span class="choix"><select data-tri aria-label="Trier">${[['recent', 'Plus récents'], ['ancien', 'Plus anciens'], ['nom', 'Par nom'], ['taille', 'Plus lourds']].map(([v, n]) => `<option value="${v}" ${v === COFFRE.tri ? 'selected' : ''}>${n}</option>`).join('')}</select>${I.fleche}</span></div>
    <div id="rayons" data-depot></div>`;
  const lister = () => {
    const mots = K.simple(COFFRE.q).replace(/’/g, "'").split(' ').filter(Boolean), la = L.filter(x => (!COFFRE.ou || COFFRE.ou === `${x.c}/${x.k}`) && mots.every(m => (x.texte ||= K.simple(`${x.d.nom} ${x.chez} ${x.detail} ${x.jour} ${SORTES_DOC.find(s => s[0] === x.sorte)[1]}`).replace(/’/g, "'")).includes(m)));
    if (COFFRE.sorte && !L.some(x => x.sorte === COFFRE.sorte)) COFFRE.sorte = '';
    $('.filtres .duree', vue).innerHTML = SORTES_DOC.filter(([s]) => !s || L.some(x => x.sorte === s)).map(([s, n]) => `<button data-sorte="${s}" aria-pressed="${s === COFFRE.sorte}">${n} <small>${la.filter(x => !s || x.sorte === s).length}</small></button>`).join('');
    const nom = (a, b) => a.d.nom.localeCompare(b.d.nom, 'fr', { numeric: true }), F = { recent: (a, b) => b.d.date.localeCompare(a.d.date) || nom(a, b), ancien: (a, b) => a.d.date.localeCompare(b.d.date) || nom(a, b), nom, taille: (a, b) => (b.d.taille || 0) - (a.d.taille || 0) || nom(a, b) }, l = la.filter(x => !COFFRE.sorte || x.sorte === COFFRE.sorte).sort(F[COFFRE.tri]), vus = l.slice(0, COFFRE.max);
    const parMois = ['recent', 'ancien'].includes(COFFRE.tri), groupes = []; for (const x of vus) { const m = parMois ? x.d.date.slice(0, 7) : ''; if (groupes.at(-1)?.[0] !== m) groupes.push([m, []]); groupes.at(-1)[1].push(x); }
    const ref = x => `${x.c}/${x.i}`, carte = x => `<button data-doc="${ref(x)}" aria-label="Voir ${h(x.d.nom)}" title="${h([x.d.nom, x.chez, x.detail].filter(Boolean).join(', '))}">${Photos.img(SORTES[x.c].fichiers, x.i, 'v', x.d.nom)}</button>`;
    const rang = x => `<li><button class="nomdoc" data-doc="${ref(x)}">${estImage(x.d.fichier) ? `<span class="mini-photo">${Photos.img(SORTES[x.c].fichiers, x.i, 'v', '')}</span>` : `<span class="mini-photo">${I.document}</span>`}<span>${h(x.d.nom)}<small>${h([x.detail, x.jour, taille(x.d.taille || 0)].filter(Boolean).join(', '))}</small></span></button><a class="chez" href="#${SORTES[x.c].un}/${x.k}" title="Ouvrir la fiche">${h(x.chez)}</a>${droit(SORTES[x.c].zone) === 2 && !x.fige ? `<button class="mini" data-regler="${ref(x)}" aria-label="Modifier ${h(x.d.nom)}" title="Modifier">${I.crayon}</button>` : ''}</li>`;
    $('#rayons').innerHTML = l.length ? groupes.map(([m, g]) => `<section>${m ? `<h2 class="mois">${h(moisAnnee(m))}</h2>` : ''}${COFFRE.sorte === 'photo' ? `<div class="galerie">${g.map(carte).join('')}</div>` : `<ul class="lignes docs">${g.map(rang).join('')}</ul>`}</section>`).join('') + (l.length > vus.length ? `<button class="lien" data-encore>Voir la suite (${l.length - vus.length})</button>` : '') + `<p class="glisser">${l.length > 1 ? `${l.length} documents` : 'Un document'}, ${taille(l.reduce((t, x) => t + (x.d.taille || 0), 0))}. ${ed ? 'Tu peux glisser un fichier ici. ' : ''}Ils sont rangés à côté de ton fichier Aurum, mais pas chiffrés.</p>` : `<p class="g">Rien ne correspond${COFFRE.q ? ` à « ${h(COFFRE.q)} »` : ''}. <button class="lien" data-vider>Tout afficher</button></p>`;
    const sur = (q, f) => $$(q, vue).forEach(b => b.onclick = () => f(b)); Photos.charger(vue);
    sur('[data-sorte]', b => { COFFRE.sorte = b.dataset.sorte; COFFRE.max = 60; lister(); $(`[data-sorte="${COFFRE.sorte}"]`, vue)?.focus(); }); sur('[data-encore]', () => { COFFRE.max += 60; lister(); }); sur('[data-vider]', () => { Object.assign(COFFRE, { q: '', sorte: '', ou: '' }); afficher(); });
    sur('[data-doc]', b => { const [c, i] = b.dataset.doc.split('/'), Z = SORTES[c]; if (!estImage(S[Z.fichiers][i].fichier)) return ouvrirFichier(Z, i); const P = l.filter(x => x.c === c && estImage(x.d.fichier)).map(x => x.i); visionneuse(null, null, P, P.indexOf(i), Z); });
    sur('[data-regler]', b => editerDocument(...b.dataset.regler.split('/')));
  };
  lister(); $('#cherche').oninput = e => { COFFRE.q = e.target.value; COFFRE.max = 60; lister(); }; $('[data-ou]', vue).onchange = e => { COFFRE.ou = e.target.value; COFFRE.max = 60; lister(); }; $('[data-tri]', vue).onchange = e => { COFFRE.tri = e.target.value; lister(); }; brancherAjout(vue, bords);
};
function brancherAjout(vue, bords) {
  const demander = chemins => saisir({ titre: chemins?.length > 1 ? `Ranger ${chemins.length} documents` : 'Ranger un document', ok: chemins ? 'Ranger' : 'Choisir les fichiers', champs: [{ n: 'ou', nom: 'Dans quel bien ou projet ?', type: 'choix', options: bords.map(([v, n]) => [v, n]), v: COFFRE.ou || bords[0][0] }],
    surOk: async r => { const [c, k] = r.ou.split('/'), l = chemins || await appel('fichiersChoisir', false); if (!l) return false; await ranger(SORTES[c], k, l, {}); } });
  if (!bords.length) return; $('[data-ajout]', vue)?.addEventListener('click', () => demander()); const z = $('[data-depot]', vue); if (!z) return;
  z.ondragover = e => { e.preventDefault(); z.classList.add('sur-lui'); }; z.ondragleave = e => { if (!z.contains(e.relatedTarget)) z.classList.remove('sur-lui'); }; z.ondrop = e => { e.preventDefault(); z.classList.remove('sur-lui'); const l = [...e.dataTransfer.files].map(aurum.chemin).filter(Boolean); if (l.length) demander(l); };
}
// Le nom affiché et la date se corrigent ; le fichier sur le disque, lui, garde son nom.
function editerDocument(c, i) {
  const Z = SORTES[c], f = Z.fichiers, d = S[f][i];
  saisir({ titre: 'Modifier le document', champs: [{ n: 'nom', nom: 'Nom', v: d.nom, oblige: 1 }, { n: 'date', nom: 'Date', type: 'date', v: d.date, oblige: 1, aide: 'Celle du document, pour le retrouver au bon mois.' }],
    supprimer: { nom: 'Mettre à la corbeille', sur: 'Confirmer', faire: async () => { recevoir(await appel('supprimer', f, i, null)); message('Mis à la corbeille'); } },
    surOk: async r => { recevoir(await appel('ecrire', [{ c: f, id: i, v: parDessus(d, { nom: r.nom, date: r.date }, S[f][i]) }], `Document « ${r.nom} » modifié`)); message('Document modifié', true); } });
}
