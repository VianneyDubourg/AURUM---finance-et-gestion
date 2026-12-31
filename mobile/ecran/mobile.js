// Ce qui change sur le téléphone, chargé juste avant app.js. Le reste vient des écrans du logiciel, tels quels.
'use strict';
I.plusmenu = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="4.5" cy="10" r="1.3"/><circle cx="10" cy="10" r="1.3"/><circle cx="15.5" cy="10" r="1.3"/></svg>';
{ const dire = message; message = (t, a) => dire(surTelephone(t).replace('Windows Hello est activé', 'L’empreinte est activée').replace('Windows Hello est désactivé', 'L’empreinte est désactivée'), a); }
{ const e = Camera.etat; Camera.etat = () => { const x = e(); return { ...x, panne: x.panne && (/bloque la caméra/.test(x.panne) ? 'Aurum n’a pas le droit d’utiliser la caméra. Dans Android : Paramètres, Applis, Aurum, Autorisations, Appareil photo.' : surTelephone(x.panne).replace('par Windows', 'par Android')) }; }; }

// Première fois : relier Nextcloud, puis trouver le fichier.
premier = d => {
  const p = cadre(`<h1>${d.chemin ? 'Ton Nextcloud' : 'Bienvenue dans Aurum'}</h1><p>Aurum retrouve ton fichier sur ton Nextcloud et reste à jour avec ton ordinateur.</p><form><label for="n-ou">Adresse de ton Nextcloud</label><input id="n-ou" type="text" inputmode="url" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off" required placeholder="nuage.exemple.fr" value="${h(d.infos.serveur || '')}"><p class="erreur" role="alert"></p><button class="principal">Se connecter</button>${d.connecte ? '<button type="button" class="discret bord" data-chercher>Chercher mon fichier</button>' : ''}${d.chemin ? '<button type="button" class="lien" data-retour>Retour</button>' : ''}</form><p class="petit">La page de ton Nextcloud va s’ouvrir. Ton mot de passe reste chez lui : Aurum reçoit un accès à part, que tu peux retirer quand tu veux.</p>`), er = $('.erreur', p), b = $('.principal', p);
  $('[data-retour]', p)?.addEventListener('click', async () => ouvrirPorte({ ...await appel('debut'), verrouille: true })); $('[data-chercher]', p)?.addEventListener('click', () => chercher(d));
  $('form', p).onsubmit = async e => { e.preventDefault(); er.textContent = ''; b.disabled = true; const ou = $('#n-ou').value, attente = setTimeout(() => patienter(d), 1500); try { const l = await appel('connecter', ou); clearTimeout(attente); if (l) choisir(d, l); } catch (x) { clearTimeout(attente); premier({ ...d, infos: { ...d.infos, serveur: ou } }); $('#porte .erreur').textContent = x.message; } };
};
function patienter(d) { const p = cadre('<h1>Accepte dans ton navigateur</h1><p>Connecte-toi à ton Nextcloud dans la page qui vient de s’ouvrir, touche « Autoriser l’accès », puis reviens ici.</p><p class="attend" role="status">J’attends la réponse de Nextcloud…</p><div class="pile"><button class="lien" data-annuler>Annuler</button></div>'); $('[data-annuler]', p).onclick = async () => { await appel('connexionAnnuler'); premier(d); }; }
async function chercher(d) { cadre('<h1>Je cherche ton fichier</h1><p class="attend" role="status">Un instant…</p>'); try { choisir(d, await appel('fichiers')); } catch (x) { premier({ ...d, connecte: true }); $('#porte .erreur').textContent = x.message; } }
function choisir(d, l) {
  const prendre = async i => { cadre('<h1>Je prends ton fichier</h1><p class="attend" role="status">Un instant…</p>'); try { ouvrirPorte({ ...await appel('utiliser', i), verrouille: true }); } catch (x) { choisir(d, l); $('#porte .erreur').textContent = x.message; } };
  if (l.length === 1 && !$('#porte .erreur')?.textContent && !d.passe) { d.passe = true; return prendre(0); }
  const p = cadre(l.length ? `<h1>${l.length > 1 ? 'Quel fichier ?' : 'Ton fichier'}</h1><p>${l.length > 1 ? 'Il y a plusieurs fichiers Aurum sur ton Nextcloud.' : 'Touche-le pour réessayer.'}</p><div class="pile">${l.map((c, i) => `<button class="discret bord fichier" data-f="${i}"><b>${h(c.split('/').at(-1))}</b><small>${h(c.split('/').slice(0, -1).join(' / ') || 'À la racine')}</small></button>`).join('')}</div><p class="erreur" role="alert"></p>` : '<h1>Aucun fichier trouvé</h1><p>Ton fichier Aurum doit être rangé dans un dossier Nextcloud. Sur ton ordinateur : Réglages, Fichier, « Choisir un autre dossier ».</p><div class="pile"><button class="principal" data-encore>Chercher encore</button><button class="lien" data-retour>Retour</button></div><p class="erreur" role="alert"></p>');
  $$('[data-f]', p).forEach(b => b.onclick = () => prendre(+b.dataset.f)); $('[data-encore]', p)?.addEventListener('click', () => chercher(d)); $('[data-retour]', p)?.addEventListener('click', () => premier({ ...d, connecte: true }));
}
{ // l'écran du mot de passe est le même, avec les mots du téléphone
  const ecran = verrou; verrou = d => { ecran(d); const p = $('#porte'), H = $('[data-hello]', p), er = $('.erreur', p), n = NUAGE[d.infos.nuage]; if (H) H.lastChild.textContent = 'Empreinte'; const b = $('[data-autre]', p); if (b) b.textContent = 'Nextcloud'; if (er) new MutationObserver(() => { const t = er.textContent; if (t.startsWith('Windows Hello')) er.textContent = 'L’empreinte n’a pas confirmé. Tape ton mot de passe.'; }).observe(er, { childList: true }); if (['erreur', 'attente'].includes(d.infos.nuage) && d.infos.detail) $('.carte', p).insertAdjacentHTML('beforeend', `<p class="petit alerte">${h(d.infos.detail)}</p>`); };
  const perdu = introuvable; introuvable = d => { perdu({ ...d, raison: surTelephone(d.raison) }); const p = $('#porte'); $('.chemin', p)?.remove(); $('[data-site]', p)?.remove(); const t = $('.carte>p', p); if (t) t.textContent = surTelephone(t.textContent); const l = $('label[for=i-date]', p); if (l) l.textContent = surTelephone(l.textContent); };
}

// Notifications : ce que cet accès peut recevoir, et l'interrupteur.
const permiseAlerte = k => !!({ rappels: () => droit('immobilier') || droit('projets'), loyers: () => droit('immobilier'), biens: () => droit('immobilier'), comptes: () => droit('comptes') === 2, projets: () => droit('projets') }[k] || (() => true))();
async function activerAlertes(oui) { const r = await appel('alertesRegler', { actif: oui }); recevoir(r.etat); message(r.refus ? r.reglages ? 'Autorise les notifications dans cette page d’Android, puis reviens les activer.' : 'Android n’a pas eu ton accord : pas de notifications.' : oui ? 'Notifications activées' : 'Notifications désactivées'); }
window.departAndroid = async () => { if (!S) return; const r = await appel('depart').catch(() => ''); if (r) { if ($('#boite').open) $('#boite').close(); aller(r); } await Recu.voir(); }; // une notification touchée ouvre sa page, après le mot de passe s'il le faut
const depuis = t => { if (!t) return 'pas encore vérifié'; const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'vérifié à l’instant' : m < 60 ? `vérifié il y a ${m} min` : `vérifié le ${K.dateLongue(K.jourLocal(new Date(t)))}`; };
{
  const general = Onglets.general; Onglets.general = async z => {
    await general(z); if (!z.isConnected) return; const n = S.infos.alertes, oui = n.actif && n.permis;
    z.insertAdjacentHTML('afterbegin', `<section class="alertes"><div><h2>Notifications</h2><p>Sur ce téléphone, même quand Aurum est fermé.</p></div><div><input type="checkbox" role="switch" class="bascule" data-al aria-label="Notifications" ${oui ? 'checked' : ''}></div>${oui ? `<div class="reglees">${Object.entries(n.sortes).filter(([k]) => permiseAlerte(k)).map(([k, t]) => `<label class="coche"><input type="checkbox" data-al-sorte="${k}" ${n.sans[k] ? '' : 'checked'}><span>${h(t)}</span></label>`).join('')}<label class="heure">Vers<input type="time" data-al-heure value="${h(n.heure)}"></label><label class="coche"><input type="checkbox" data-al-discret ${n.discret ? 'checked' : ''}><span>Cacher les détails<small>La notification dit seulement qu’il y a quelque chose à voir.</small></span></label><button class="discret bord" data-al-essai>Tester</button></div>` : ''}</section>`);
    $('[data-al-essai]', z)?.addEventListener('click', tenter(async () => { await appel('alertesEssai'); message('Quitte Aurum : la notification arrive dans une dizaine de secondes'); }));
    $('[data-al]', z).onchange = tenter(e => activerAlertes(e.target.checked)); const regler = x => tenter(async () => recevoir((await appel('alertesRegler', x())).etat));
    $$('[data-al-sorte]', z).forEach(e => e.onchange = regler(() => ({ sans: Object.fromEntries($$('[data-al-sorte]', z).map(q => [q.dataset.alSorte, !q.checked])) }))); $('[data-al-heure]', z)?.addEventListener('change', regler(() => ({ heure: $('[data-al-heure]', z).value }))); $('[data-al-discret]', z)?.addEventListener('change', regler(() => ({ discret: $('[data-al-discret]', z).checked })));
    const b = $('[data-hello]', z); if (!b) return; const s = b.closest('section'); $('h2', s).textContent = 'Empreinte'; $('p', s).textContent = 'Ouvre Aurum sans taper ton mot de passe, sur ce téléphone.';
  };
  Onglets.fichier = async z => {
    const l = await appel('sauvegardes'); if (!z.isConnected) return; const i = S.infos, n = NUAGE[i.nuage];
    z.innerHTML = bloc('Nextcloud', `${h(n[0])}, ${h(depuis(i.quand))}.${i.detail ? ` ${h(i.detail)}` : ''}<br><span class="chemin">${h(i.chemin)}</span><br><span class="chemin">${h((i.serveur || '').replace('https://', ''))}</span>`, '<button class="discret bord" data-synchro>Vérifier maintenant</button><button class="discret bord" data-retrouver>Changer de fichier ou de Nextcloud</button><button class="discret bord" data-quitter>Déconnecter</button>') + bloc('Sauvegardes', 'Une copie par jour est gardée sur ce téléphone pendant 30 jours, en plus de ton fichier.', l.length ? `<div class="paire"><span class="choix"><select id="sauv" aria-label="Sauvegarde">${l.map(d => `<option value="${d}">${h(K.dateLongue(d))}</option>`).join('')}</select>${I.fleche}</span><button class="discret bord" data-restaurer>Revenir à cette date</button></div>` : 'Aucune pour l’instant') + bloc('Clé de secours', 'Elle ouvre ton fichier si tu oublies ton mot de passe. En créer une nouvelle remplace l’ancienne.', '<button class="discret bord" data-cle>Créer une nouvelle clé</button>') + `<section class="plein"><div><h2>Derniers changements</h2></div>${journal()}</section>`;
    $('[data-synchro]', z).onclick = tenter(async e => { e.target.disabled = true; const r = await appel('synchroniser'); if (r.etat) recevoir(r.etat); direNuage(r); }); $('[data-retrouver]', z).onclick = tenter(retrouver);
    $('[data-quitter]', z).onclick = () => quitter(false);
    $('[data-restaurer]', z)?.addEventListener('click', () => { const d = $('#sauv').value; saisir({ titre: `Revenir au ${K.dateLongue(d)} ?`, champs: [{ n: 'x', nom: '', type: 'html', html: '<p>Tes comptes, projets et biens reprennent leur état de ce jour-là, ici et sur ton ordinateur. Tu pourras annuler.</p>' }], ok: 'Revenir à cette date', surOk: async () => { recevoir(await appel('restaurer', d)); message('Sauvegarde remise en place', true); } }); });
    $('[data-cle]', z).onclick = tenter(async () => montrerCle(await appel('nouveauSecours'))); brancherJournal(z);
  };
}
async function retrouver() { await appel('verrouiller'); premier(await appel('debut')); } // ce qui n'est pas encore envoyé est gardé
const direNuage = r => { if (r.nuage !== 'erreur') return message(r.nuage === 'ajour' ? 'Ton fichier est à jour' : r.detail || NUAGE[r.nuage][1]); saisir({ titre: 'Nextcloud', champs: [{ n: 'x', nom: '', type: 'html', html: `<p>${h(r.detail)}</p><p>Rien n’est perdu : ce que tu notes reste sur ce téléphone.</p>` }], ok: 'Retrouver mon fichier', surOk: retrouver }); };
function quitter(perte) { saisir({ titre: 'Déconnecter ce téléphone ?', champs: [{ n: 'x', nom: '', type: 'html', html: perte ? '<p><b>Attention :</b> des changements faits ici ne sont pas encore sur Nextcloud. Ils seront perdus.</p>' : '<p>Tes données sont effacées de ce téléphone. Rien ne change sur ton Nextcloud ni sur ton ordinateur.</p>' }], ok: perte ? 'Déconnecter et les perdre' : 'Déconnecter', surOk: async () => { const r = await appel('deconnecter', perte); if (r.attente) { quitter(true); return false; } } }); }

// Le bouton retour d'Android : ferme la fenêtre ouverte, sinon revient à la page d'avant, sinon rend la main à Android.
window.retourAndroid = () => { const B = $('#boite'); if (B.open) { const f = $('[data-fermer], [data-f]', B); if (f) f.click(); else if (!$('.cle', B)) B.close(); return true; } if (!S) { const b = $('#porte [data-annuler], #porte [data-retour]'); if (!b) return false; b.click(); return true; } const [p, k] = route(), page = MENU.some(m => m[0] === p) && !k; if (!page && piste.length > 1) { aller(piste.at(-2)); return true; } if (!page) { aller(ZONE[p] || p); return true; } if (p !== 'tableau' && droit('tableau')) { aller('tableau'); return true; } return false; };
const piste = []; window.addEventListener('hashchange', () => { const r = location.hash.slice(1); if (piste.at(-2) === r) piste.pop(); else if (MENU.some(m => m[0] === r)) piste.splice(0, piste.length, r); else if (piste.at(-1) !== r) piste.push(r); }); // les pages traversées depuis le dernier onglet
// Un numéro s'ouvre dans l'appli Téléphone, une adresse dans l'appli de mail. Le reste se copie, comme sur l'ordinateur.
document.addEventListener('click', e => { const b = e.target.closest('[data-copier]'), t = b?.dataset.copier.trim(); if (!t || !(/^\+?[\d ().\/-]{6,24}$/.test(t) || /^[^\s@]+@[^\s@]+$/.test(t))) return; e.preventDefault(); e.stopImmediatePropagation(); tenter(async () => { if (!await appel('joindre', t)) message('Copié'); })(); }, true);

// Un fichier partagé depuis une autre appli : un relevé s'importe, le reste se range dans un bien ou un projet.
const Recu = (() => {
  let la = null, dernier = '';
  const finir = async () => { const n = la; la = null; if (n) await appel('partageFini', n).catch(() => {}); };
  $('#boite').addEventListener('close', () => { if (!S) return void (la = null); /* Aurum s'est verrouillé : le fichier attend */ if ($('#boite').open) return; if (la) finir(); else voir(); });
  const voir = async () => {
    if (!S || la) return; let r; try { r = await appel('partage'); } catch (e) { return message(e.message); } if (!r || !S) return;
    if ($('#boite').open && $('#boite').className === 'bilans') return $('#boite').close(); /* il reviendra : le fichier passe d'abord, dès que cette fenêtre est fermée */
    if ($('#boite').open) return message('Ferme cette fenêtre pour ranger le fichier que tu viens de partager.');
    if (la) return; la = r.n; if (r.releve && droit('comptes') === 2) { const x = await appel('partageReleve', r.n).catch(e => message(e.message)); if (!S) return void (la = null); if (x?.apercus.length) { la = null; return Releves.montrer(x); } if (x?.refus.length) message(x.refus.join(' ')); }
    demander(r);
  };
  const demander = r => {
    const lieux = [['biens', 'immobilier', 'Un bien'], ['projets', 'projets', 'Un projet']].flatMap(([c, z]) => droit(z) === 2 ? tri(S[c]).map(([k, x]) => [`${c}/${k}`, x.nom]) : []), n = r.fichiers.length, images = r.fichiers.every(f => f.image);
    if (!lieux.length) { finir(); return message(droit('immobilier') === 2 || droit('projets') === 2 ? 'Crée d’abord un bien ou un projet, puis partage ton fichier à nouveau.' : 'Ton accès ne permet pas de ranger un fichier.'); }
    const ici = location.hash.slice(1).replace(/^bien\//, 'biens/').replace(/^projet\//, 'projets/'), choisi = [ici, dernier].find(x => lieux.some(([k]) => k === x)) || lieux[0][0];
    const sortes = ou => [...(images ? [['photo', n > 1 ? 'Des photos' : 'Une photo']] : []), ['document', n > 1 ? 'Des documents' : 'Un document'], ...(ou.startsWith('biens/') ? [['frais', 'Une facture, avec son montant']] : [])];
    saisir({ titre: n > 1 ? `Ranger ${n} fichiers` : 'Ranger ce fichier', ok: 'Ranger', champs: [{ n: 'x', nom: '', type: 'html', html: `<ul class="joints">${r.fichiers.slice(0, 5).map(f => `<li>${h(f.nom)}</li>`).join('')}${n > 5 ? `<li>et ${n - 5} de plus</li>` : ''}</ul>` }, { n: 'ou', nom: 'Où', type: 'choix', options: lieux, v: choisi }, { n: 'sorte', nom: 'C’est', type: 'choix', options: sortes(choisi) }],
      apres: f => { f.elements.ou.onchange = () => { const q = f.elements.sorte, v = q.value, l = sortes(f.elements.ou.value); q.innerHTML = l.map(([k, t]) => `<option value="${k}">${h(t)}</option>`).join(''); if (l.some(([k]) => k === v)) q.value = v; }; f.elements.ou.focus(); return 'garde'; },
      surOk: async q => {
        const [c, k] = q.ou.split('/'), z = c === 'biens' ? 'documents' : 'pieces'; dernier = q.ou;
        if (q.sorte === 'frais') { editerLigne('biens', k, null, r.fichiers.map(f => f.nom), i => appel('partageRanger', r.n, z, k, { frais: i })); return false; }
        recevoir(await appel('partageRanger', r.n, z, k, q.sorte === 'photo' ? { photo: true } : {})); la = null; aller(`${c === 'biens' ? 'bien' : 'projet'}/${k}`); message(n > 1 ? `${n} fichiers rangés` : 'Fichier rangé');
      } });
  };
  return { voir };
})();
