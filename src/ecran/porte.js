// Avant l'ouverture : première installation, mot de passe, fichier introuvable.
'use strict';
const options = v => Object.entries(K.MONNAIES).map(([c, [t]]) => `<option value="${c}" ${c === v ? 'selected' : ''}>${t} (${c})</option>`).join('');
const cadre = c => { const p = $('#porte'); p.hidden = false; $('#menu').hidden = $('#vue').hidden = true; $('#messages').replaceChildren(); if ($('#boite').open) $('#boite').close(); p.innerHTML = `<div class="carte"><img src="icone.svg" alt="" width="84" height="84">${c}</div>`; return p; };
let entrer = e => { const p = $('#porte'); p.hidden = true; p.innerHTML = ''; $('#menu').hidden = $('#vue').hidden = false; recevoir(e); if (e.copies) message('Deux versions du fichier ont été réunies.'); };
function ouvrirPorte(d) { S = null; history.replaceState(null, '', location.pathname); ({ premier, verrou, introuvable })[d.ecran](d); }

function premier(d) {
  const p = cadre(`<h1>Bienvenue dans Aurum</h1><p>Tes données tiennent dans un seul fichier, rangé où tu veux. Dans un dossier Nextcloud ou Google Drive, il est aussi sauvegardé en ligne.</p><div class="pile"><button class="principal" data-neuf>Commencer</button><button class="discret bord" data-ouvrir>J’ai déjà un fichier Aurum</button></div><p class="erreur" role="alert"></p>`);
  const err = e => { $('.erreur', p).textContent = e.message; };
  $('[data-neuf]', p).onclick = async () => { try { const r = await appel('dossier', d.nextcloud || undefined); if (!r) return; if (r.existants.length) ouvrirPorte(await appel('utiliser', r.existants[0])); else creation(r.dossier, d); } catch (e) { err(e); } };
  $('[data-ouvrir]', p).onclick = async () => { try { const c = await appel('fichier'); if (c) ouvrirPorte(await appel('utiliser', c)); } catch (e) { err(e); } }; $('[data-neuf]', p).focus();
}
function creation(dossier, d) {
  const p = cadre(`<h1>Ton fichier Aurum</h1><p class="chemin">${h(dossier)}</p><form><label for="p-nom">Ton prénom</label><input id="p-nom" required maxlength="40" autocomplete="off"><div class="paire"><div><label for="p-a">Mot de passe</label><input id="p-a" type="password" required minlength="4"></div><div><label for="p-b">Encore une fois</label><input id="p-b" type="password" required></div></div><div class="paire"><div><label for="p-1">Monnaie principale</label><span class="choix"><select id="p-1">${options('EUR')}</select>${I.fleche}</span></div><div><label for="p-2">Deuxième monnaie</label><span class="choix"><select id="p-2">${options('AUD')}</select>${I.fleche}</span></div></div><p class="erreur" role="alert"></p><button class="principal">Créer mon fichier</button><button type="button" class="lien" data-retour>Retour</button></form>`);
  $('#p-nom').focus(); $('[data-retour]', p).onclick = () => premier(d);
  $('form', p).onsubmit = async e => { e.preventDefault(); const er = $('.erreur', p); er.textContent = ''; if ($('#p-a').value !== $('#p-b').value) { er.textContent = 'Les deux mots de passe sont différents.'; $('#p-b').select(); return; } const b = $('.principal', p); b.disabled = true; try { const r = await appel('creer', dossier, { nom: $('#p-nom').value.trim(), motdepasse: $('#p-a').value, devise1: $('#p-1').value, devise2: $('#p-2').value }); entrer(r.etat); montrerCle(r.secours); } catch (x) { er.textContent = x.message; b.disabled = false; } };
}
function verrou(d) {
  const plusieurs = d.acces.length > 1, choisi = d.acces.some(a => a.id === d.dernier) ? d.dernier : d.acces[0].id;
  const p = cadre(`<h1>${plusieurs ? 'Aurum' : `Bonjour ${h(d.acces[0].nom || '')}`}</h1><form>${plusieurs ? `<label for="v-qui">Qui es-tu ?</label><span class="choix"><select id="v-qui">${d.acces.map(a => `<option value="${h(a.id)}" ${a.id === choisi ? 'selected' : ''}>${h(a.nom)}</option>`).join('')}</select>${I.fleche}</span>` : ''}<label for="v-mdp">Mot de passe</label><input id="v-mdp" type="password" autocomplete="off" required><p class="erreur" role="alert"></p><button class="principal">Ouvrir</button><button type="button" class="discret bord" data-hello hidden>${I.visage}Windows Hello</button><div class="bas"><button type="button" class="lien" data-oubli>Mot de passe oublié</button><button type="button" class="lien" data-autre>Autre fichier</button></div></form>`);
  const qui = () => plusieurs ? $('#v-qui').value : choisi, m = $('#v-mdp'), er = $('.erreur', p), b = $('.principal', p); let occupe = false;
  const lancer = async f => { if (occupe) return; occupe = b.disabled = true; er.textContent = ''; try { const r = await f(); if (r.refuse) return true; entrer(r); } catch (x) { er.textContent = x.message; } finally { occupe = b.disabled = false; } };
  $('form', p).onsubmit = async e => { e.preventDefault(); if (await lancer(() => appel('ouvrir', qui(), m.value))) { er.textContent = 'Ce n’est pas le bon mot de passe.'; m.value = ''; m.focus(); } };
  const H = $('[data-hello]', p), hello = async () => { if (await lancer(() => appel('hello', qui()))) { er.textContent = 'Windows Hello n’a pas confirmé. Tape ton mot de passe.'; m.focus(); } }, voir = () => H.hidden = !d.hello.includes(qui()); H.onclick = hello; voir(); if (plusieurs) $('#v-qui').onchange = () => { voir(); m.focus(); };
  $('[data-oubli]', p).onclick = () => oubli(d); $('[data-autre]', p).onclick = () => premier(d); m.focus(); if (!H.hidden && !d.verrouille) hello();
}
function oubli(d) {
  const p = cadre(`<h1>Mot de passe oublié</h1><p>Utilise la clé de secours donnée à la création du fichier. Elle redonne l’accès administrateur.</p><form><label for="o-cle">Clé de secours</label><input id="o-cle" required autocomplete="off" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"><label for="o-mdp">Nouveau mot de passe</label><input id="o-mdp" type="password" required minlength="4"><p class="erreur" role="alert"></p><button class="principal">Ouvrir mon fichier</button><button type="button" class="lien" data-retour>Retour</button></form>`);
  $('#o-cle').focus(); $('[data-retour]', p).onclick = () => verrou({ ...d, verrouille: true }); $('form', p).onsubmit = async e => { e.preventDefault(); const er = $('.erreur', p); er.textContent = ''; try { const r = await appel('secours', $('#o-cle').value, $('#o-mdp').value); if (r.refuse) er.textContent = 'Cette clé n’ouvre pas ce fichier.'; else entrer(r); } catch (x) { er.textContent = x.message; } };
}
function introuvable(d) {
  const p = cadre(`<h1>Fichier introuvable</h1><p>${h(d.raison)}</p><p class="chemin">${h(d.chemin)}</p><div class="pile"><button class="principal" data-encore>Réessayer</button><button class="discret bord" data-autre>Choisir un autre fichier</button></div>`);
  $('[data-encore]', p).onclick = async () => { const r = await appel('debut'); ouvrirPorte(r); }; $('[data-autre]', p).onclick = () => premier(d); $('[data-encore]', p).focus();
}
