// Juste après app.js : seules trois pages existent pour l'instant.
'use strict';
MENU.splice(0, MENU.length, ...MENU.filter(m => ['tableau', 'comptes', 'reglages'].includes(m[0])));
for (const p of Object.keys(LIBRES)) if (p !== 'reglages') LIBRES[p] = () => false; for (const p of Object.keys(Pages)) if (!['tableau', 'comptes', 'compte', 'reglages'].includes(p)) delete Pages[p]; Pages.ia = v => Pages.reglages(v); // un accès sans tableau ni comptes arrive sur les réglages
NUAGE.attente[1] = 'Tes changements sont sur ce téléphone. Ils partiront dès que tu auras Internet.'; NUAGE.erreur = ['À vérifier', 'Nextcloud signale un problème. Va dans Réglages, Fichier.']; NUAGE.local = ['Hors ligne', 'Pas de réponse de Nextcloud. Tu vois la dernière version connue.'];
document.addEventListener('click', e => { if (S && e.target.closest('.menu .nuage')) appel('synchroniser').then(r => { if (r.etat) recevoir(r.etat); message(r.nuage === 'ajour' ? 'Ton fichier est à jour' : r.detail || NUAGE[r.nuage][1]); }).catch(x => message(x.message)); });
