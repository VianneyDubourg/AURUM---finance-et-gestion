// Petits outils partagés par les pages. S = tout ce que le programme nous a envoyé.
'use strict';
const K = Calcul; let S = null;
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const auj = () => K.jourLocal(), id = () => [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
const tri = o => Object.entries(o).sort((a, b) => (a[1].nom || '').localeCompare(b[1].nom || '', 'fr'));
const I = Object.fromEntries(Object.entries({
  estimations: '<rect x="4" y="2.5" width="12" height="15" rx="2"/><path d="M7 6h6M7 10v.01M10 10v.01M13 10v.01M7 13.5v.01M10 13.500v.01M13 13.5v.01"/>', argent: '<path d="M10 2.8a7.2 7.2 0 1 0 7.2 7.2H10z"/><path d="M12.8 2.6a7 7 0 0 1 4.6 4.6h-4.6z"/>', tableau: '<path d="M2.5 14.5l4.6-5 3.6 3 6.8-7.6"/><path d="M13 4.6h4.6v4.6"/>', comptes: '<path d="M3 5.5h14M3 10h14M3 14.5h14"/>', projets: '<path d="M4.5 17.5v-15M4.5 3.5h11l-2.6 3.7 2.6 3.8h-11"/>', immobilier: '<path d="M3 9.2L10 3l7 6.2"/><path d="M5 8v9h10V8"/><path d="M8.3 17v-4.6h3.4V17"/>',
  oeil: '<path d="M1.8 10S4.8 4.5 10 4.5 18.2 10 18.2 10 15.2 15.5 10 15.5 1.8 10 1.8 10z"/><circle cx="10" cy="10" r="2.4"/>', oeilferme: '<path d="M3 3l14 14M8 4.7A8 8 0 0 1 10 4.5c5.2 0 8.2 5.5 8.2 5.5a14 14 0 0 1-2.4 3M5.4 6A13.600 13.600 0 0 0 1.800 10s3 5.500 8.200 5.500a8 8 0 0 0 3.700-.9M8.300 8.300a2.400 2.400 0 0 0 3.400 3.400"/>',
  reglages: '<path d="M3 6h7M14 6h3M3 14h3M10 14h7"/><circle cx="12" cy="6" r="2"/><circle cx="8" cy="14" r="2"/>', ia: '<circle cx="6.5" cy="13.5" r="3.5"/><path d="M9 11l7.5-7.5M13.5 6.5l2.5 2.5"/>', verrou: '<rect x="4" y="9" width="12" height="8" rx="2"/><path d="M6.8 9V6.4a3.2 3.2 0 0 1 6.4 0V9"/>',
  ajour: '<path d="M5.6 15.5a3.6 3.6 0 0 1-.3-7.2 5 5 0 0 1 9.6.9 3.2 3.2 0 0 1-.4 6.3z"/><path d="M7.6 11.6l1.8 1.8 3.2-3.4"/>', envoi: '<path d="M5.6 15.5a3.6 3.6 0 0 1-.3-7.2 5 5 0 0 1 9.6.9 3.2 3.2 0 0 1-.4 6.3"/><path d="M10 16.8v-5.6M7.9 13L10 10.9l2.1 2.1"/>', attente: '<path d="M5.6 15.5a3.6 3.6 0 0 1-.3-7.2 5 5 0 0 1 9.6.9 3.2 3.2 0 0 1-.4 6.3z"/><path d="M10 8.6v3M10 13.6v.01"/>', local: '<rect x="3" y="4" width="14" height="9.5" rx="1.5"/><path d="M7 17h6"/>',
  photo: '<rect x="2.5" y="4.5" width="15" height="11.5" rx="2"/><circle cx="7" cy="8.6" r="1.4"/><path d="M3 14.5l4-3.6 2.6 2.2 3.4-3.6 4.4 4.4"/>', voyage: '<path d="M17.5 2.5L2.5 8.6l5.6 3.3 3.3 5.6z"/><path d="M8.1 11.9l4-4"/>', achat: '<path d="M4 6.5h12l-.9 10.5H4.9z"/><path d="M7.2 8.8V6a2.8 2.8 0 0 1 5.6 0v2.8"/>', investissement: '<path d="M2.5 14.5l4.6-5 3.6 3 6.8-7.6"/><path d="M13 4.6h4.6v4.6"/>', logement: '<path d="M3 9.2L10 3l7 6.2"/><path d="M5 8v9h10V8"/>', evenement: '<rect x="3" y="4.5" width="14" height="12.5" rx="2"/><path d="M3 8.5h14M7 2.8v3M13 2.8v3"/>', autre: '<path d="M4.5 17.5v-15M4.5 3.5h11l-2.6 3.7 2.6 3.8h-11"/>',
  e_avion: '<path d="M17.5 2.5L2.5 8.6l5.6 3.3 3.3 5.6z"/><path d="M8.1 11.9l4-4"/>', e_train: '<rect x="5" y="3" width="10" height="11" rx="2.5"/><path d="M5 9h10M7.2 14l-1.7 3M12.8 14l1.7 3M8 11.6v.01M12 11.6v.01"/>', e_route: '<path d="M3 11.5l1.6-4.3A2 2 0 0 1 6.5 6h7a2 2 0 0 1 1.9 1.2l1.6 4.3v4H3z"/><path d="M3 11.5h14M6 13.6v.01M14 13.6v.01"/>', e_logement: '<path d="M3 16V5M3 13.5h14V16M17 13.5V11a2.5 2.5 0 0 0-2.5-2.5H8v5"/><circle cx="5.5" cy="10" r="1.2"/>', e_ville: '<path d="M10 17.5s5.5-5 5.5-9a5.5 5.5 0 0 0-11 0c0 4 5.5 9 5.5 9z"/><circle cx="10" cy="8.4" r="1.9"/>', e_activite: '<path d="M10 2.8l2.2 4.6 5 .7-3.6 3.5.9 5L10 14.2l-4.5 2.4.9-5-3.6-3.5 5-.7z"/>', e_autre: '<circle cx="10" cy="10" r="3"/>',
  coffre: '<rect x="3" y="3.5" width="14" height="12" rx="2"/><circle cx="10" cy="9.5" r="2.6"/><path d="M10 6.9V5.8M10 13.2v-1.1M12.6 9.5h1.1M6.3 9.5h1.1M5.5 15.5V17M14.5 15.5V17"/>', aide: '<path d="M10 5.4C8.4 4.1 6 3.7 3 3.9v11c3-.2 5.4.2 7 1.6 1.6-1.4 4-1.8 7-1.6v-11c-3-.2-5.4.2-7 1.5z"/><path d="M10 5.4v11.1"/>', coche: '<path d="M4.5 10.5l3.7 3.7 7.3-8"/>',
  rappels: '<path d="M5.2 13.8c.9-1 1.3-2.2 1.3-4.6a3.5 3.5 0 0 1 7 0c0 2.4.4 3.6 1.3 4.6z"/><path d="M8.4 16.4a1.7 1.7 0 0 0 3.2 0"/>', contacts: '<circle cx="10" cy="7" r="3.2"/><path d="M3.8 16.8a6.2 6.2 0 0 1 12.4 0"/>', trombone: '<path d="M14.8 9.4l-5.3 5.3a3.1 3.1 0 0 1-4.4-4.4l6-6a2.1 2.1 0 0 1 3 3l-5.8 5.8a1.05 1.05 0 0 1-1.5-1.5l4.9-4.9"/>',
  crayon: '<path d="M12.8 4.2l3 3L7 16l-3.6.6L4 13z"/>', plus: '<path d="M10 4v12M4 10h12"/>', retour: '<path d="M16 10H4M9 5l-5 5 5 5"/>', loupe: '<circle cx="8.8" cy="8.8" r="5"/><path d="M12.6 12.6L17 17"/>', corbeille: '<path d="M3.5 5.5h13M8 5.5V3.5h4v2M5.2 5.5l.8 11h8l.8-11"/>', document: '<path d="M5 2.8h6.5L15.5 7v10.2H5z"/><path d="M11.3 3v4.2h4"/>', haut: '<path d="M10 16V4M5 9l5-5 5 5"/>', bas: '<path d="M10 4v12M5 11l5 5 5-5"/>', fleche: '<path d="M5 7.5l5 5 5-5"/>', maj: '<path d="M10 3v9M6.3 8.5L10 12.2l3.7-3.7M4 16.5h12"/>', visage: '<path d="M3 7V4.5A1.5 1.5 0 0 1 4.5 3H7M13 3h2.5A1.5 1.5 0 0 1 17 4.5V7M17 13v2.5a1.5 1.5 0 0 1-1.5 1.5H13M7 17H4.5A1.5 1.5 0 0 1 3 15.5V13"/><path d="M7.5 8v.8M12.5 8v.8M7.4 12.2a3.7 3.7 0 0 0 5.2 0"/>'
}).map(([k, v]) => [k, `<svg viewBox="0 0 20 20" aria-hidden="true">${v}</svg>`]));

function poserMessage(e, duree) { // il part tout seul, ou avec la croix
  const b = document.createElement('button'); b.className = 'croix'; b.title = 'Fermer ce message'; b.setAttribute('aria-label', b.title); b.innerHTML = '<svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15"/></svg>'; b.onclick = () => e.remove(); e.append(b); $('#messages').replaceChildren(e); setTimeout(() => e.remove(), duree);
}
function message(t, annuler) {
  const e = document.createElement('div'); e.className = 'message'; e.textContent = t;
  if (annuler) { const b = document.createElement('button'); b.textContent = 'Annuler'; b.onclick = () => { e.remove(); defaire(); }; e.append(b); }
  poserMessage(e, annuler ? 8000 : 5000);
}
// Appelle le programme. Une erreur remonte sous forme de phrase.
async function appel(nom, ...x) { const r = await aurum.appel(nom, ...x); if (r.erreur) throw new Error(r.erreur); return r.ok; }
let defait = false; const tenter = f => async (...x) => { try { return await f(...x); } catch (e) { message(e.message); } };
const recevoir = e => { S = e; afficher(); };
const defaire = tenter(async () => { if (defait) return; defait = true; try { const r = await appel('annulerDernier'); recevoir(r.etat); message(`Annulé : ${r.titre}`); } finally { defait = false; } });
async function noter(l, titre) { recevoir(await appel('ecrire', l, titre)); message(titre, true); }

const droit = z => S.acces.admin ? 2 : S.acces.droits[z] || 0;
const devise = () => S.reglages.devise1;
let _c, _cs; const cours = () => _cs === S ? _c : (_cs = S, _c = K.Cours(S.cours));
const enPrincipale = (v, dev, date = auj()) => cours().convertir(v, dev, devise(), date);
const soldeDe = cid => K.historique(S.releves, cid).at(-1);
const initiales = n => n.split(/[\s-]+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const clairOuFonce = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#0e1a2f' : '#fff'; };
// Une banque connue prend son logo et sa couleur toute seule, sauf si on en a choisi d'autres.
const connue = b => Banques.trouver(b.nom);
const logoDe = b => { const x = b.logo || b.sans ? null : connue(b); return b.logo || (x && S.infos.logos[x.id] ? `../logos/${x.id}.png` : null); };
const couleurDe = b => { const x = !b.teinte && K.COULEURS.includes(b.couleur) && connue(b); return x ? S.infos.logos[x.id] || x.couleur : b.couleur; };
const tuile = b => logoDe(b) ? `<span class="tuile logo"><img src="${h(logoDe(b))}" alt=""></span>` : `<span class="tuile" style="background:${h(couleurDe(b))};color:${clairOuFonce(couleurDe(b))}">${h(initiales(b.nom))}</span>`;
const gros = (v, dev) => { const s = K.format(v, dev), i = s.indexOf(','); return i < 0 ? h(s) : `<span class="montant">${h(s.slice(0, i))}<small>${h(s.slice(i))}</small></span>`; };
const jour = () => S.jour > auj() ? S.jour : auj();
const actuel = k => { const c = S.comptes[k], s = soldeDe(k); return c.ferme && s ? { d: c.ferme, v: 0 } : s; };
const sommeBanque = l => l.some(([k]) => soldeDe(k) && S.valeurs[k] === undefined) ? '<span title="Il manque un taux de change">Incomplet</span>' : h(K.format(l.reduce((t, [k]) => t + (S.valeurs[k] || 0), 0), devise()));
// N'enregistre que les champs vraiment changés ici, par-dessus la version du moment : un autre ordinateur a pu modifier le reste pendant que la boîte était ouverte.
function parDessus(depart, saisi, actuelle) {
  if (!depart) return saisi; if (!actuelle) throw new Error('Cet élément vient d’être supprimé sur un autre ordinateur.'); const js = v => JSON.stringify(v ?? null), r = { ...actuelle };
  for (const k of Object.keys(saisi)) if (js(saisi[k]) !== js(depart[k])) { if (js(actuelle[k]) !== js(depart[k]) && js(actuelle[k]) !== js(saisi[k])) throw new Error('Un autre ordinateur vient de changer la même chose. Ferme cette fenêtre et rouvre-la.'); r[k] = saisi[k]; } return r;
}

// Boîte de saisie : champs = [{ n, nom, type, v, options, aide, oblige }]. Entrée valide, Échap ferme.
function saisir({ titre, champs, ok = 'Enregistrer', surOk, supprimer, large, apres }) {
  const B = $('#boite'), un = c => {
    const at = `id="c-${c.n}" name="${c.n}" ${c.oblige ? 'required' : ''} autocomplete="off"`, v = c.v ?? '';
    const corps = c.type === 'choix' ? `<span class="choix"><select ${at}>${c.options.map(o => Array.isArray(o) ? o : [o, o]).map(([k, t]) => `<option value="${h(k)}" ${String(k) === String(v) ? 'selected' : ''}>${h(t)}</option>`).join('')}</select>${I.fleche}</span>`
      : c.type === 'texte' ? `<textarea ${at} rows="3">${h(v)}</textarea>` : c.type === 'case' ? `<input type="checkbox" ${at} ${v ? 'checked' : ''}>` : c.type === 'html' ? c.html
      : c.type === 'banque' ? `<span class="combo"><input ${at} type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="l-${c.n}" placeholder="${h(c.exemple || '')}" value="${h(v)}"><ul id="l-${c.n}" role="listbox" hidden></ul></span>`
      : `<input ${at} type="${c.type === 'date' ? 'date' : c.type === 'heure' ? 'time' : c.type === 'mdp' ? 'password' : c.type === 'couleur' ? 'color' : 'text'}" ${c.type === 'date' ? 'max="2199-12-31"' : ''} ${c.type === 'nombre' ? 'inputmode="decimal"' : ''} ${c.liste ? `list="l-${c.n}"` : ''} placeholder="${h(c.exemple || '')}" value="${h(c.type === 'nombre' && v !== '' ? K.ecrit(v) : v)}">${c.liste ? `<datalist id="l-${c.n}">${c.liste.map(x => `<option value="${h(x)}">`).join('')}</datalist>` : ''}`;
    return `<div class="champ ${c.type === 'case' ? 'coche' : ''} ${c.demi ? 'demi' : ''}" data-champ="${c.n}"><label for="c-${c.n}">${h(c.nom)}</label>${corps}${c.aide ? `<small>${h(c.aide)}</small>` : ''}</div>`;
  };
  B.className = large ? 'large' : ''; B.innerHTML = `<form method="dialog"><h2>${h(titre)}</h2><div class="champs">${champs.map(un).join('')}</div><p class="erreur" role="alert"></p><div class="actions">${supprimer ? `<button type="button" class="discret rouge" data-suppr>${h(supprimer.nom)}</button>` : ''}<span class="vide"></span><button type="button" class="discret" data-fermer>Annuler</button><button class="principal">${h(ok)}</button></div></form>`;
  const f = $('form', B), err = $('.erreur', B); let encours = false; $('[data-fermer]', B).onclick = () => B.close();
  if (supprimer) $('[data-suppr]', B).onclick = async e => { if (!e.target.dataset.sur) { e.target.dataset.sur = 1; e.target.textContent = supprimer.sur; return; } if (encours) return; encours = true; try { await supprimer.faire(); B.close(); } catch (x) { err.textContent = x.message; } finally { encours = false; } };
  f.onsubmit = async e => {
    e.preventDefault(); if (encours) return; err.textContent = ''; const r = {};
    for (const c of champs) { const el = f.elements[c.n]; if (!el) continue; const v = c.type === 'case' ? el.checked : el.value.trim(); if (c.type === 'nombre') { if (v === '') r[c.n] = undefined; else { const pour = c.nom.includes('%'), n = K.lireNombre(pour ? v.replace(/\s*%$/, '') : v); if (n === null) { err.textContent = `« ${v} » n’est pas un ${pour ? 'pourcentage' : 'montant'}.`; el.focus(); return; } if (K.ambigu(v) && v !== el.defaultValue && !(typeof c.libre === 'function' ? c.libre(f) : c.libre)) { err.textContent = K.precise(v); el.focus(); return; } r[c.n] = n; } } else r[c.n] = v === '' ? undefined : c.type === 'mdp' ? el.value : v; }
    encours = true; try { if (await surOk(r) !== false && f.isConnected) B.close(); /* une autre boîte a pu s'ouvrir entre-temps */ } catch (x) { err.textContent = x.message; } finally { encours = false; }
  };
  for (const c of champs) if (c.type === 'banque') listeBanques(f.elements[c.n], $(`#l-${c.n}`, f), x => c.choisie?.(f, x));
  if (B.open) B.close(); B.showModal(); if (apres?.(f, B) === 'garde') return; /* le curseur est déjà placé */ const p = $('[autofocus],input:not([type=color]):not([type=checkbox]),select,textarea', f); p?.focus(); if (p?.select && p.type !== 'date') p.select();
}

// Liste des banques sous le champ : les tiennes d'abord, puis les banques connues. Un autre nom reste permis.
function listeBanques(champ, ul, choisie) {
  let l = [], i = -1; const fermer = () => { ul.hidden = true; i = -1; champ.setAttribute('aria-expanded', 'false'); champ.removeAttribute('aria-activedescendant'); };
  const prendre = b => { champ.value = b.nom; fermer(); choisie(connue(b)); };
  const viser = n => { i = n; [...ul.children].forEach((e, k) => e.setAttribute('aria-selected', k === i)); ul.children[i]?.scrollIntoView({ block: 'nearest' }); champ.setAttribute('aria-activedescendant', ul.children[i]?.id || ''); };
  const montrer = () => {
    const q = Banques.cle(champ.value), trouvees = new Set(Banques.chercher(champ.value).map(b => b.id)), miennes = tri(S.banques).map(([, b]) => b).filter(b => !q || Banques.cle(b.nom).includes(q) || trouvees.has(connue(b)?.id)), deja = new Set(miennes.map(b => connue(b)?.id)); l = [...miennes, ...Banques.chercher(champ.value).filter(b => !deja.has(b.id))].slice(0, 8);
    if (!l.length || (l.length === 1 && l[0].nom === champ.value)) { if (l.length) choisie(connue(l[0])); return fermer(); }
    ul.innerHTML = l.map((b, k) => `<li role="option" id="${ul.id}-${k}" aria-selected="false">${tuile(b)}<span>${h(b.nom)}</span><small>${h(miennes.includes(b) ? 'Déjà dans Aurum' : b.pays)}</small></li>`).join(''); ul.hidden = false; i = -1; champ.setAttribute('aria-expanded', 'true');
    [...ul.children].forEach((e, k) => { e.onpointerdown = ev => { ev.preventDefault(); prendre(l[k]); }; });
  };
  ul.onmousedown = e => e.preventDefault(); /* garder le champ actif quand on fait défiler */ champ.oninput = champ.onclick = montrer; champ.onblur = fermer;
  champ.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (ul.hidden) return montrer(); viser((i + (e.key === 'ArrowDown' ? 1 : l.length + (i < 0 ? 1 : 0) - 1)) % l.length); } else if (ul.hidden) return; else if (e.key === 'Enter' && i >= 0) { e.preventDefault(); prendre(l[i]); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(); } };
}
// Couleur principale d'un logo choisi à la main.
async function couleurLogo(url) { const im = new Image(); im.src = url; await im.decode(); const t = document.createElement('canvas'); t.width = t.height = 64; const g = t.getContext('2d'); g.drawImage(im, 0, 0, 64, 64); return Banques.dominante(g.getImageData(0, 0, 64, 64).data); }
