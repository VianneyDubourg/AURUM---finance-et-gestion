// La caution après une sortie : ce qu'on peut retenir selon le devis et l'âge de chaque chose, ce qu'il faut rendre, et avant quand. Une estimation, jamais un barème officiel.
'use strict';
const ansDe = n => { const m = Math.max(0, Math.round(n * 12)), a = Math.floor(m / 12), r = m % 12; return [a ? `${a} an${a > 1 ? 's' : ''}` : '', r ? `${r} mois` : ''].filter(Boolean).join(' et ') || 'moins d’un mois'; };
const calculDe = (x, f) => {
  const r = x.r; if (!r || r.cout === undefined) return 'Note le prix du devis ou de la facture'; if (r.plein) return x.seule || x.cle ? '' : `${f(r.cout)}, sans compter l’âge`;
  if (!r.refait) return `Devis ${f(r.cout)}. Il manque la date où c’était neuf`; if (!r.duree) return `Devis ${f(r.cout)}. Il manque la durée de vie`;
  return `Devis ${f(r.cout)}, a servi ${ansDe(x.part.age)} sur ${K.ecrit(r.duree)} ans : ${x.part.montant ? `le locataire paie ${Math.round(x.part.reste * 100)} %` : 'trop vieux, rien à retenir'}`;
};

Pages.caution = (vue, i) => {
  const e = S.etats[i], bien = e && S.biens[e.bien]; if (!bien || e.sorte !== 'sortie') return aller('immobilier');
  const ed = droit('immobilier') === 2, brut = v => K.format(v, bien.devise), f = v => h(brut(v)), C = K.caution(S, i), bail = S.baux[e.bail], retard = S.enRetard.find(r => r.bail === e.bail), dejaRetard = C.lignes.some(x => K.simple(x.nom) === 'loyers en retard'), qui = quiLieux(e);
  const ligne = (x, n) => `<li><span>${h(x.nom)}<small>${h([x.piece, x.dit].filter(Boolean).join(' : '))}</small><small class="${x.part ? '' : 'moins'}">${h(calculDe(x, brut))}</small>${x.r?.note ? `<small>${h(x.r.note)}</small>` : ''}</span><b>${x.part ? f(x.part.montant) : '–'}</b>${ed ? crayon(`data-r="${n}"`, x.nom) : ''}</li>`;
  const avis = !C.entree ? 'Pas d’état des lieux d’entrée pour ce locataire dans Aurum : difficile de prouver qu’il a abîmé quelque chose.' : C.entree.sorte !== 'entree' ? `Comparé au ${K.dateLongue(C.entree.date)}, qui n’est pas un état des lieux d’entrée : la preuve est plus faible.` : '', s = C.attente > 1 ? 's' : '';
  const manque = C.depot !== undefined ? C.depasse ? `<p class="note">La caution ne couvre pas tout : il manque ${f(C.depasse)}.</p>` : '' : `<p class="note">${bail ? 'Note la caution dans le bail pour voir ce qu’il faut rendre.' : 'Cet état des lieux n’est relié à aucun bail : la caution n’est pas connue.'}${bail && ed ? ' <button class="lien" data-bail>Ouvrir le bail</button>' : ''}</p>`;
  const lignes = C.lignes.length ? `<ul class="lignes">${C.lignes.map(ligne).join('')}</ul>` : `<p class="g">${C.entree ? 'Rien d’abîmé par rapport à l’entrée : tu rends toute la caution.' : 'Rien de noté.'}</p>`;
  vue.innerHTML = `<a class="retour" href="#lieux/${i}">${I.retour}${h(nomLieux(e))}</a><div class="fiche"><div><h1>Caution${qui ? ` de ${h(qui)}` : ''}</h1><p>${h(bien.nom)}, sortie du ${h(K.dateLongue(e.date))}</p></div><i class="vide"></i>${C.lignes.some(x => x.part) ? '<button class="discret bord" data-copie>Copier le détail</button>' : ''}</div>
    <div class="faits"><div><span>Caution versée</span><b>${C.depot === undefined ? '–' : f(C.depot)}</b></div><div><span>À retenir, estimation</span><b>${f(C.total)}</b></div><div><span>À rendre</span><b>${C.rendre === null ? '–' : f(C.rendre)}</b></div><div><span>Au plus tard le</span><b>${h(K.dateLongue(C.limite))}</b></div></div>
    ${manque}${avis ? `<p class="note moins">${h(avis)}</p>` : ''}
    <div class="deux">${section('retenues', 'Ce qui s’est abîmé ou manque', ed ? ajouter('Autre chose', 'data-plus') : '', `${lignes}${C.attente ? `<p class="g">${C.attente} ligne${s} pas encore comptée${s}. Laisse comme ça ce que tu ne veux pas retenir.</p>` : ''}${retard && !dejaRetard && ed ? `<p class="glisser"><button class="lien" data-retard>Ajouter les loyers en retard, ${f(retard.total)}</button></p>` : ''}`, 'large')}
    ${section('regles', 'Ce qu’il faut savoir', '', `<ul class="regles"><li>Tu as ${C.mois === 1 ? 'un mois pour rendre la caution, car rien n’a bougé depuis l’entrée' : 'deux mois pour rendre la caution'}. Aurum compte depuis le jour de l’état des lieux ; la loi, depuis la remise des clés.</li>${C.penalite ? `<li>En retard, tu dois ${f(C.penalite)} de plus par mois commencé, sauf si le locataire n’a pas donné sa nouvelle adresse.</li>` : ''}<li>Garde une preuve pour chaque somme : devis, facture, photos.</li><li>L’usure normale ne se fait pas payer. C’est pour ça que la part baisse avec l’âge.</li><li>C’est une estimation : aucun barème n’est imposé. Si une grille de vétusté est jointe au bail, prends ses durées.</li></ul>`, 'large')}</div>`;
  const sur = (q, g) => $$(q, vue).forEach(b => b.addEventListener('click', () => g(b)));
  sur('[data-copie]', tenter(async () => { await appel('copier', texteCaution(C, e, bien)); message('Détail copié'); })); if (!ed) return;
  sur('[data-r]', b => editerRetenue(i, C.lignes[+b.dataset.r])); sur('[data-plus]', () => editerRetenue(i, null)); sur('[data-bail]', () => editerBail(e.bien, e.bail));
  sur('[data-retard]', tenter(() => noter([{ c: 'retenues', id: id(), v: { etat: i, nom: 'Loyers en retard', cout: retard.total, plein: true } }], 'Loyers en retard ajoutés à la caution')));
};
function texteCaution(C, e, bien) {
  const f = v => K.format(v, bien.devise).replace(/[\u00a0\u202f]/g, ' '), l = C.lignes.filter(x => x.part?.montant).map(x => `- ${[x.piece, x.nom].filter(Boolean).join(', ')} : ${f(x.part.montant)}${x.r.plein ? '' : ` (devis ${f(x.r.cout)}, ${ansDe(x.part.age)} d’usage sur ${K.ecrit(x.r.duree)} ans)`}`);
  return [`Dépôt de garantie, ${bien.adresse || bien.nom}`, `Sortie du ${K.dateLongue(e.date)}`, '', ...(C.depot === undefined ? [] : [`Dépôt versé : ${f(C.depot)}`]), ...l, `Total retenu : ${f(C.total)}`, ...(C.rendre === null ? [] : [`Reste à rendre : ${f(C.rendre)}`])].join('\r\n');
}
function editerRetenue(i, x) {
  const r = x?.r, seule = !x || x.seule, libre = !x || x.cle || (x.seule && !r.refait && !r.duree && r.plein), neuf = !r && x?.neuf, dv = S.biens[S.etats[i].bien].devise;
  const age = libre ? [] : [{ n: 'refait', nom: 'Neuf ou refait le', type: 'date', v: r ? r.refait : neuf || '', demi: 1, aide: neuf ? 'C’était neuf à l’entrée. Corrige si tu connais la vraie date.' : 'Dernière peinture, pose du sol, achat' }, { n: 'duree', nom: 'Durée de vie, en années', type: 'nombre', libre: true, v: r ? r.duree : K.dureeVie(x.nom), demi: 1, aide: 'Souvent cité : 7 pour peinture et moquette, 20 pour parquet et carrelage' }, { n: 'plein', nom: 'Ne pas compter l’âge', type: 'case', v: r?.plein, aide: 'Le locataire paie tout. Plus facile à contester.' }];
  saisir({ titre: x ? x.nom : 'Autre chose à retenir', large: true, champs: [...(seule ? [{ n: 'nom', nom: 'Quoi', v: x?.nom, oblige: 1, demi: 1, exemple: 'Par exemple ménage' }] : []), { n: 'cout', nom: 'Prix du devis ou de la facture', type: 'nombre', v: r?.cout, demi: 1, oblige: 1 }, ...age, { n: 'note', nom: 'Remarque', v: r?.note, exemple: 'Numéro du devis, artisan' }],
    supprimer: r ? { nom: 'Enlever', sur: 'Confirmer', faire: () => noter([{ c: 'retenues', id: x.id, v: null }], `Retenue enlevée : ${x.nom}`) } : null,
    surOk: v => {
      if (v.cout < 0) throw new Error('Le prix ne peut pas être négatif.'); if (v.duree !== undefined && !(v.duree >= 1 && v.duree <= 100)) throw new Error('La durée va de 1 à 100 ans.'); if (v.refait > S.etats[i].date) throw new Error('Cette date est après la sortie.'); const nom = v.nom || x.nom;
      return noter([{ c: 'retenues', id: x?.id || id(), v: parDessus(r, { etat: i, piece: x?.piece || undefined, nom, cout: v.cout, note: v.note, ...(libre ? { plein: true } : { refait: v.refait, duree: v.duree, plein: v.plein || undefined }) }, x?.id ? S.retenues[x.id] : undefined) }], `${nom} : ${K.format(v.cout, dv)} noté pour la caution`);
    } });
}
