// Juste après app.js : toutes les pages, sauf Accès IA.
'use strict';
Pages.ia = v => Pages.reglages(v); // un accès qui n'a que l'IA arrive sur les réglages
{ // en bas : quatre pages et « Plus », qui ouvre les autres
  const dessiner = afficher; afficher = () => {
    dessiner(); if (!S) return; const l = $$('#menu>a'); if (l.length > 5) { const reste = l.slice(4), ici = reste.find(a => a.classList.contains('actif')), n = $('.nombre', $('#menu'))?.textContent, b = document.createElement('button'); b.className = 'plus' + (ici ? ' actif' : ''); b.dataset.plusMenu = ''; b.innerHTML = `${I.plusmenu}Plus${n ? `<i class="nombre">${n}</i>` : reste.some(a => $('.point', a)) ? '<i class="point"></i>' : ''}`; if (ici) b.setAttribute('aria-current', 'page'); reste.forEach(a => a.remove()); l[3].after(b); b.onclick = () => ouvrirPlus(reste); }
    const t = $('#menu [title="Tableau de bord"]'); if (t) t.lastChild.textContent = 'Tableau';
  };
  const ouvrirPlus = l => { const B = $('#boite'); B.className = 'feuille'; B.innerHTML = `<h2>Plus</h2><nav>${l.map(a => a.outerHTML).join('')}</nav><button class="discret bord" data-fermer>Fermer</button>`; $$('a', B).forEach(a => a.onclick = () => { if (a.getAttribute('href') === location.hash) B.close(); }); $('[data-fermer]', B).onclick = () => B.close(); B.showModal(); };
  $('#boite').addEventListener('click', e => { if (e.target === e.currentTarget && e.target.classList.contains('feuille')) e.target.close(); });
}
NUAGE.attente[1] = 'Tes changements sont sur ce téléphone. Ils partiront dès que tu auras Internet.'; NUAGE.erreur = ['À vérifier', 'Nextcloud signale un problème. Touche ici pour voir.']; NUAGE.local = ['Hors ligne', 'Pas de réponse de Nextcloud. Tu vois la dernière version connue.'];
document.addEventListener('click', e => { if (S && e.target.closest('.menu .nuage')) appel('synchroniser').then(r => { if (r.etat) recevoir(r.etat); direNuage(r); }).catch(x => message(x.message)); });
