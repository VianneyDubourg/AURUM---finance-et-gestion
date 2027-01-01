// Menu, navigation et messages venus du programme.
'use strict';
const MENU = [['tableau', 'Tableau de bord', 'tableau', 'tableau'], ['comptes', 'Comptes', 'comptes', 'comptes'], ['projets', 'Projets', 'projets', 'projets'], ['immobilier', 'Immobilier', 'immobilier', 'immobilier'], ['estimations', 'Estimations', 'estimations', null], ['argent', 'Dépenses', 'argent', null], ['rappels', 'Rappels', 'rappels', null], ['contacts', 'Contacts', 'contacts', null], ['coffre', 'Coffre-fort', 'coffre', null], ['aide', 'Documentation', 'aide', null], ['reglages', 'Réglages', 'reglages', null]];
const NUAGE = { ajour: ['À jour', 'Ton fichier est bien sur Nextcloud.'], envoi: ['Envoi en cours', 'Nextcloud envoie la dernière version.'], attente: ['Pas envoyé', 'Tes changements sont sur cet ordinateur, mais pas encore sur Nextcloud. Connecte-toi à Internet et vérifie que Nextcloud est ouvert.'], erreur: ['Erreur d’envoi', 'Nextcloud signale un problème avec ton fichier. Ouvre Nextcloud pour voir le détail.'], local: ['Enregistré', 'Ton fichier est enregistré sur cet ordinateur.'] };
const ZONE = { contrat: 'immobilier', compte: 'comptes', projet: 'projets', bien: 'immobilier', lieux: 'immobilier', guide: 'immobilier', evolution: 'immobilier', caution: 'immobilier', dossier: 'immobilier' };
const route = () => location.hash.slice(1).split('/'), aller = r => { if (location.hash === '#' + r) afficher(); else location.hash = r; };
const LIBRES = { estimations: () => !!peutEstimer(), argent: () => !!droit('comptes'), contrat: () => !!droit('immobilier'), rappels: () => !!droit('immobilier'), contacts: () => !!droit('immobilier'), reglages: () => true, aide: () => true, coffre: () => !!(droit('immobilier') || droit('projets')) }, permise = p => Object.hasOwn(LIBRES, p) ? LIBRES[p]() : Pages[p] && droit(ZONE[p] || p);
let derniere = '';
function afficher() {
  if (!S) return; let [p, k] = route(); if (!permise(p)) { p = MENU.find(m => m[3] && droit(m[3]))?.[0] || (droit('ia') ? 'ia' : 'reglages'); k = undefined; history.replaceState(null, '', '#' + p); }
  const actif = ZONE[p] || p, n = NUAGE[S.infos.nuage], m = S.infos.maj, nb = permise('rappels') ? K.memos(S, auj()).filter(x => x.la).length : 0;
  $('#menu').innerHTML = MENU.filter(x => permise(x[0])).map(([r, t, i]) => `<a href="#${r}" title="${t}" ${r === actif ? 'class="actif" aria-current="page"' : ''}>${I[i]}${t}${r === 'reglages' && ['dispo', 'prete'].includes(m.etat) ? '<i class="point" title="Mise à jour disponible"></i>' : ''}${r === 'rappels' && nb ? `<i class="nombre" title="À faire maintenant">${nb}</i>` : ''}</a>`).join('') + `<div class="bas">${droit('ia') ? `<a href="#ia" title="Accès IA" ${actif === 'ia' ? 'class="actif" aria-current="page"' : ''}>${I.ia}Accès IA</a>` : ''}${Oeil.bouton()}<button data-verrou title="Ctrl+L">${I.verrou}Verrouiller</button><p class="nuage ${S.infos.nuage}" title="${h(n[1])}">${I[S.infos.nuage] || I.attente}<span>${n[0]}</span></p></div>`;
  if (p !== 'aide') AIDE.retour = null; $('#aide').hidden = p === 'aide'; $('[data-verrou]').onclick = () => appel('verrouiller'); const v = $('#vue'), cle = p + '/' + (k || ''), haut = v.scrollTop; v.className = 'p-' + p;
  if (p === 'ia' && derniere === cle && document.activeElement?.id === 'ia-texte') { const s = document.activeElement.selectionStart; Promise.resolve(Pages.ia(v)).then(() => { const t = $('#ia-texte'); t?.focus(); t?.setSelectionRange(s, s); }); }
  else if (derniere === cle && document.activeElement?.id === 'cherche') { Pages[p](v, k); const t = $('#cherche'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
  else Pages[p](v, k);
  if (route()[0] !== 'guide') { Camera.arreter(); delete v.dataset.guide; } v.scrollTop = derniere === cle ? haut : 0; derniere = cle;
}
window.onhashchange = () => { if ($('#boite').open) $('#boite').close(); etatVue.zoom = null; afficher(); };
let averti = '';
aurum.sur((nom, x) => {
  if (nom === 'etat' && S) { S = x; afficher(); } else if (nom === 'verrou') Photos.oublier(), Camera.arreter(), ouvrirPorte({ ...x, verrouille: true }); else if (nom === 'message') message(x);
  else if (nom === 'nuage' && S) { S.infos.nuage = x; const n = NUAGE[x], p = $('.nuage'); if (p) { p.className = 'nuage ' + x; p.title = n[1]; p.innerHTML = `${I[x] || I.attente}<span>${n[0]}</span>`; } }
  else if (nom === 'maj' && !S) { const t = $('#porte-maj'); if (t) t.textContent = texteMaj(x); }
  else if (nom === 'maj') { S.infos.maj = x; aPrevenir(x); if (route()[0] === 'reglages') Pages.reglages($('#vue')); else if (['dispo', 'prete'].includes(x.etat)) afficher(); }
});
const aPrevenir = m => { if (m.etat === (m.auto && !m.echec ? 'prete' : 'dispo') && averti !== m.version) { averti = m.version; avertir(); } }; // en automatique, on prévient quand elle est prête
function avertir() { const e = document.createElement('div'); e.className = 'message'; e.textContent = texteMaj(S.infos.maj) + '.'; const b = document.createElement('button'); b.textContent = 'Voir'; b.onclick = () => { e.remove(); aller('reglages'); }; e.append(b); poserMessage(e, 12000); }
const ecrit = e => e?.matches('input:not([type=checkbox]),textarea') && e.checkVisibility(); // une boîte qui se ferme peut garder le curseur : Ctrl+Z doit quand même marcher
$('#aide').onclick = () => ouvrirAide(); document.addEventListener('keydown', e => { if (S && e.key === 'F1') { e.preventDefault(); if (!e.repeat && !$('#boite').open) ouvrirAide(); } if (!S || !e.ctrlKey) return; if (e.key === 'l') { e.preventDefault(); appel('verrouiller'); } else if (e.key === 'z' && !ecrit(document.activeElement)) { e.preventDefault(); if (!e.repeat && !$('#boite').open) defaire(); } });
document.addEventListener('dragover', e => e.preventDefault()); document.addEventListener('drop', tenter(async e => { e.preventDefault(); const [p, k] = route(), l = S && !$('#boite').open && ['comptes', 'compte'].includes(p) && droit('comptes') === 2 ? [...e.dataTransfer.files].map(aurum.chemin).filter(Boolean) : []; if (l.length) Releves.montrer(await appel('releveOuvrir', l, p === 'compte' ? k : null)); }));
const _entrer = entrer; entrer = e => { _entrer(e); aPrevenir(e.infos.maj); appel('nouveautes').then(l => { if (l.length) { montrerNouveautes(l); appel('nouveautesVues'); } }).catch(() => {}).then(() => S && montrerBilans()).catch(() => {}); };
appel('debut').then(d => d.ecran === 'ouvert' ? entrer(d.etat) : ouvrirPorte(d)).catch(e => message(e.message));
