// Tous les contacts au même endroit. C'est la seule page d'où un contact se supprime : la fiche d'un bien peut seulement s'en détacher.
'use strict';
const CONTACTS = { q: '' };
const METIERS = ['Candidat locataire', 'Locataire', 'Garant', 'Plombier', 'Électricien', 'Peintre', 'Carreleur', 'Syndic', 'Notaire', 'Agence', 'Assurance', 'Banque', 'Gardien'];
const joindre = y => [y.tel, y.mail].filter(Boolean).map(t => `<button class="lien" data-copier="${h(t)}" title="Copier">${h(t)}</button>`).join('');
const dossierDuContact = i => Object.entries(S.dossiers).filter(([, d]) => d.contact === i).sort((a, b) => a[1].date < b[1].date ? 1 : -1)[0]?.[0];
Pages.contacts = vue => {
  const ed = droit('immobilier') === 2, L = tri(S.contacts), neuf = ed ? '<button class="principal" data-neuf>Nouveau contact</button>' : '';
  if (!L.length) { vue.innerHTML = vide('Aucun contact pour l’instant', 'Plombier, syndic, notaire, personne qui veut louer : note-les ici ou dans la fiche d’un bien.', neuf); $('[data-neuf]', vue)?.addEventListener('click', () => editerContact()); return; }
  vue.innerHTML = `<div class="tete"><h1 class="page">Contacts</h1><label class="cherche">${I.loupe}<input id="cherche" type="search" placeholder="Nom, métier, bien…" value="${h(CONTACTS.q)}" aria-label="Rechercher un contact"></label>${neuf}</div><div id="gens"></div>`;
  const lister = () => {
    const mots = K.simple(CONTACTS.q).replace(/’/g, "'").split(' ').filter(Boolean), l = L.filter(([, y]) => { const t = K.simple([y.nom, y.metier, y.tel, (y.tel || '').replace(/\D/g, ''), y.mail, y.note, S.biens[y.bien]?.nom, y.avant].filter(Boolean).join(' ')).replace(/’/g, "'"); return mots.every(m => t.includes(m)); });
    $('#gens').innerHTML = l.length ? `<ul class="lignes gens">${l.map(([i, y]) => { const b = S.biens[y.bien], q = dossierDuContact(i); return `<li><i class="rondin" aria-hidden="true">${h(initiales(y.nom))}</i><span>${h(y.nom)}<small>${h([y.metier, y.note].filter(Boolean).join('. '))}</small></span><span class="ou">${b ? `<a class="lien" href="#bien/${y.bien}">${h(b.nom)}</a>` : `<em>${y.avant ? `Avant : ${h(y.avant)}` : 'Sans bien'}</em>`}${q ? `<a class="lien" href="#dossier/${q}">Son dossier</a>` : ''}</span><span class="joindre">${joindre(y)}</span>${ed ? crayon(`data-c="${i}"`, y.nom) : ''}</li>`; }).join('')}</ul><p class="glisser">${l.length > 1 ? `${l.length} contacts` : 'Un contact'}. Supprimer un bien ne supprime jamais ses contacts : ils restent ici.</p>` : `<p class="g">Rien ne correspond à « ${h(CONTACTS.q)} ». <button class="lien" data-vider>Tout afficher</button></p>`;
    $$('[data-c]', vue).forEach(b => b.onclick = () => editerContact(null, b.dataset.c)); $$('[data-copier]', vue).forEach(b => b.onclick = tenter(async () => { await appel('copier', b.dataset.copier); message('Copié'); })); $('[data-vider]', vue)?.addEventListener('click', () => { CONTACTS.q = ''; afficher(); });
  };
  lister(); $('#cherche').oninput = e => { CONTACTS.q = e.target.value; lister(); }; $('[data-neuf]', vue)?.addEventListener('click', () => editerContact());
};
// k : depuis la fiche de ce bien ; sinon depuis la page Contacts, où l'on choisit le bien et où l'on peut supprimer.
function editerContact(k, i) {
  const y = S.contacts[i], libres = k && !y ? tri(S.contacts).filter(([, c]) => !c.bien) : [];
  saisir({ titre: y ? 'Modifier le contact' : k ? 'Ajouter un contact' : 'Nouveau contact', champs: [...(libres.length ? [{ n: 'repris', nom: 'Qui', type: 'choix', options: [['', 'Une nouvelle personne'], ...libres.map(([n, c]) => [n, `${c.nom}${c.metier ? `, ${c.metier}` : ''}`])], v: '' }] : []), { n: 'nom', nom: 'Nom', v: y?.nom, oblige: 1, demi: 1 }, { n: 'metier', nom: 'Métier', v: y?.metier, demi: 1, exemple: 'Plombier, syndic…', liste: METIERS }, { n: 'tel', nom: 'Téléphone', v: y?.tel, demi: 1 }, { n: 'mail', nom: 'Mail', v: y?.mail, demi: 1 }, ...(k ? [] : [{ n: 'bien', nom: 'Bien', type: 'choix', options: [['', 'Aucun'], ...tri(S.biens).map(([n, b]) => [n, b.nom])], v: y?.bien || '' }]), { n: 'note', nom: 'Note', type: 'texte', v: y?.note }],
    apres: f => { const s = f.elements.repris; if (s) s.onchange = () => { const c = S.contacts[s.value]; for (const n of ['nom', 'metier', 'tel', 'mail', 'note']) f.elements[n].value = c?.[n] || ''; }; },
    supprimer: y && (k ? { nom: 'Retirer de ce bien', sur: 'Confirmer, il reste dans Contacts', faire: () => noter([{ c: 'contacts', id: i, v: { ...S.contacts[i], bien: undefined } }], `${y.nom} retiré de ce bien`) } : retirer('contacts', i, y.nom)),
    surOk: r => { const { repris, ...v } = r, n = i || repris || id(), a = S.contacts[n], bien = k || v.bien || undefined; if (repris && !a) throw new Error('Ce contact vient d’être supprimé.'); return noter([{ c: 'contacts', id: n, v: parDessus(a && (y || { ...a }), { ...v, bien, ...(bien ? { avant: undefined } : {}) }, a) }], `${r.nom} enregistré`); } });
}
