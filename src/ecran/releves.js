// Fenêtre d'import : ce que le relevé contient, dans quel compte il va, et ce qui va changer. Rien n'est enregistré avant « Importer ».
'use strict';
const Releves = (() => {
  const D = K.dateLongue, s = (n, m) => `${n.toLocaleString('fr-FR')} ${m}${n > 1 ? 's' : ''}`;
  const SUR = { fichier: 'Écrit dans le fichier, vérifié opération par opération.', ecrit: 'Écrit dans le fichier.', suite: 'Calculé à partir de ton dernier import.', note: 'Calculé à partir du solde que tu avais noté', zero: 'Calculé en partant de zéro, si ce fichier contient tout depuis le début.', export: 'Le fichier donne le solde du jour où tu l’as exporté.', banque: 'Donné par ta banque' };
  const montrer = r => {
    if (!r) return; if (!r.apercus.length) return message(r.refus.join(' ') || 'Aucune opération dans ce fichier.');
    const B = $('#boite'), choix = r.comptes.map(k => ({ compte: k })), options = tri(S.banques).flatMap(([b, x]) => tri(S.comptes).filter(([, c]) => c.banque === b && !c.ferme).map(([k, c]) => [k, `${x.nom}, ${c.nom} (${c.devise})`])); let A = r.apercus, n = 0, attend = false;
    if (!options.length) return message('Ajoute d’abord le compte, puis importe son relevé.');
    B.className = 'large'; B.innerHTML = `<form method="dialog"><h2>${r.lien ? 'Ce que ta banque envoie' : A.length > 1 ? `${A.length} relevés à importer` : 'Importer un relevé'}</h2>${r.refus.map(x => `<p class="alerte">${h(x)}</p>`).join('')}${A.map((a, i) => `<section class="lot" data-lot="${i}"><h3>${h([a.nom, a.fichier].filter(Boolean).join(', '))}</h3><p class="g">${h(`${a.nombre ? `${s(a.nombre, 'opération')}, ` : ''}${a.debut === a.fin ? `le ${D(a.debut)}` : `du ${D(a.debut)} au ${D(a.fin)}`}${a.devise ? `, en ${a.devise}` : ''}`)}</p>
      <div class="champs"><div class="champ demi"><label for="l-c${i}">Compte</label><span class="choix"><select id="l-c${i}" data-compte><option value="">${A.length > 1 ? 'Ne pas importer' : 'Choisir le compte'}</option>${options.map(([k, t]) => `<option value="${h(k)}" ${k === choix[i].compte ? 'selected' : ''}>${h(t)}</option>`).join('')}</select>${I.fleche}</span></div>
      <div class="champ demi" data-zone><label for="l-s${i}">Solde le ${h(D(a.fin))}</label><input id="l-s${i}" data-solde inputmode="decimal" autocomplete="off"></div></div><div data-suite aria-live="polite"></div></section>`).join('')}<p class="erreur" role="alert"></p><div class="actions"><span class="vide"></span><button type="button" class="discret" data-fermer>Annuler</button><button class="principal">Importer</button></div></form>`;
    const f = $('form', B), err = $('.erreur', B), bouton = $('.actions .principal', B), lot = i => $(`[data-lot="${i}"]`, B);
    const dessiner = () => {
      A.forEach((a, i) => {
        const L = lot(i), q = choix[i], c = S.comptes[q.compte], fmt = v => K.format(v, c.devise), t = [], champ = $('[data-solde]', L); $('[data-zone]', L).hidden = !c || !!a.erreur; if (!c) { $('[data-suite]', L).innerHTML = ''; return; } if (document.activeElement !== champ && q.solde === undefined && !q.texte) champ.value = a.solde === undefined ? '' : K.ecrit(a.solde);
        if (a.erreur) t.push(['alerte', a.erreur]); else if (a.besoin) t.push(['alerte', a.apres ? `Ce relevé commence après ton dernier import. Exporte plutôt à partir du ${D(a.apres)}, ou écris le solde du ${D(a.fin)}.` : `Ce fichier ne donne pas le solde. Écris celui que ta banque affichait le ${D(a.fin)}.`]);
        else {
          t.push(['g', q.solde !== undefined ? 'Écrit par toi.' : SUR[r.lien && a.sur === 'export' ? 'banque' : a.sur] + (a.depuis ? ` le ${D(a.depuis)}.` : r.lien && ['export', 'banque'].includes(a.sur) ? `${a.quand ? ` le ${D(a.quand)}` : ''}${a.quand < a.fin ? ', plus les opérations passées depuis' : ''}.` : '')]); if (a.importe && a.nouvelles < a.nombre) t.push(['g', a.nouvelles ? `Déjà importé jusqu’au ${D(a.importe)}. ${s(a.nouvelles, 'opération')} après cette date.` : `Déjà importé jusqu’au ${D(a.importe)}.`]);
          if (a.neufs) t.push(['ok', `${s(a.neufs, 'jour')} de plus dans la courbe.`]); else if (a.rien && !a.conflits.length) t.push(['ok', 'Tout est déjà dans Aurum.']);
          if (a.interets) t.push(['ok', `${fmt(a.interets)} d’intérêts reçus dans ce relevé.`]);
          if (a.garde) t.push(['g', `Le ${D(a.garde.d)}, Aurum connaît plus d’opérations que ce fichier et garde ${fmt(a.garde.note)}.`]);
          if (a.complete) t.push(['ok', `Le ${D(a.complete.d)} n’était pas fini au dernier import : ${fmt(a.complete.avant)} devient ${fmt(a.complete.releve)}.`]);
          if (a.suite) t.push(['alerte', `Ce relevé finit à ${fmt(a.suite.releve)}, mais le suivant, déjà importé, part de ${fmt(a.suite.apres)} le ${D(a.suite.d)}. Vérifie que c’est le bon compte.`]);
          if (a.ecart) t.push(['alerte', `Le ${D(a.ecart.d)}, Aurum avait ${fmt(a.ecart.avant)}. Ce relevé part de ${fmt(a.ecart.releve)}. Il manque sans doute des opérations entre les deux : exporte depuis cette date.`]);
          if (a.trous) t.push(['alerte', `${s(a.trous, 'opération')} ne ${a.trous > 1 ? 'tombent' : 'tombe'} pas juste avec le solde du fichier. Il manque peut-être des lignes.`]); if (a.changes) t.push(['alerte', `${s(a.changes, 'solde')} d’un import précédent ${a.changes > 1 ? 'vont' : 'va'} changer.`]);
        }
        if (a.loyers) t.push(['ok', `${s(a.loyers, 'virement')} ${a.loyers > 1 ? 'ressemblent' : 'ressemble'} à un loyer. Tu confirmes juste après.`]);
        if (a.avenir) t.push(['g', `${s(a.avenir, 'opération')} à venir, pas encore ${a.avenir > 1 ? 'comptées' : 'comptée'}.`]); const cf = a.erreur || a.besoin ? [] : a.conflits;
        $('[data-suite]', L).innerHTML = t.map(([k, x]) => `<p class="${k}">${h(x)}</p>`).join('') + (cf.length ? `<p class="alerte">${cf.length > 1 ? `${cf.length} soldes que tu avais notés sont différents` : 'Un solde que tu avais noté est différent'} dans le relevé.</p><ul>${cf.slice(0, 4).map(x => `<li>${h(`${D(x.d)} : noté ${fmt(x.note)}, relevé ${fmt(x.releve)}`)}</li>`).join('')}${cf.length > 4 ? `<li class="g">et ${cf.length - 4} de plus</li>` : ''}</ul><label class="coche"><input type="checkbox" data-remplacer ${q.remplacer ? 'checked' : ''}> Prendre ceux du relevé</label>` : '')
          + (a.confirmer ? `<label class="coche"><input type="checkbox" data-confirme ${q.confirme === a.solde ? 'checked' : ''}> ${h(`Oui, le solde était bien de ${fmt(a.solde)} le ${D(a.fin)}`)}</label>` : '')
          + (a.mis && !a.erreur ? `<label class="coche"><input type="checkbox" data-mis ${q.mis ? 'checked' : ''}> ${h(`Noter ${K.format(a.mis, a.misDevise)} d’argent mis, si ce fichier contient tous tes achats`)}</label>` : '');
        for (const n of ['remplacer', 'mis', 'confirme']) { const b = $(`[data-${n}]`, L); if (b) b.onchange = () => { q[n] = n === 'confirme' ? (b.checked ? a.solde : undefined) : b.checked; voir().then(() => $(`[data-${n}]`, L)?.focus()); }; }
      });
      const pris = A.filter((a, i) => choix[i].compte); bouton.disabled = attend || !pris.length || pris.some(a => a.erreur || a.besoin) || choix.some((q, i) => q.compte && (q.texte || (A[i].confirmer && q.confirme !== A[i].solde)));
    };
    const voir = tenter(async () => { const k = ++n; attend = bouton.disabled = true; const x = await appel('releveVoir', r.jeton, choix); if (k !== n) return; attend = false; A = x; dessiner(); });
    A.forEach((a, i) => {
      const L = lot(i), q = choix[i], champ = $('[data-solde]', L); $('[data-compte]', L).onchange = e => { choix[i] = Object.assign(q, { compte: e.target.value, solde: undefined, remplacer: false, mis: false, confirme: false, texte: '' }); champ.value = ''; err.textContent = ''; voir(); };
      champ.oninput = () => { const v = champ.value.trim(), m = K.lireNombre(v), dev = S.comptes[q.compte]?.devise; q.confirme = false; q.texte = !v ? 'Il manque le solde.' : m === null ? `« ${v} » n’est pas un montant.` : v && !K.CRYPTOS[dev] && K.ambigu(v) ? K.precise(v) : ''; err.textContent = q.texte; if (q.texte) { n++; attend = false; return void (bouton.disabled = true); } q.solde = m; voir(); };
    });
    $('[data-fermer]', B).onclick = () => B.close(); let encours = false;
    f.onsubmit = async e => { e.preventDefault(); if (encours || bouton.disabled) return; encours = true; bouton.disabled = true; err.textContent = ''; try { const x = await appel('releveImporter', r.jeton, choix), k = choix.filter(q => q.compte); if (x.apercus) { for (const q of choix) q.remplacer = false; await voir(); err.textContent = 'Tes données viennent de changer. Vérifie encore, puis importe.'; return; } B.close(); recevoir(x.etat); if (x.rien) message('Tout était déjà dans Aurum.'); else { if (k.length === 1) aller('compte/' + k[0].compte); message(k.length > 1 ? `${k.length} relevés importés` : 'Relevé importé', true); } setTimeout(() => { if (S && droit('immobilier') === 2 && !$('#boite').open && aConfirmer().length) confirmerLoyers(); }, 80); /* après le changement de page, qui ferme les boîtes */ } catch (x) { err.textContent = x.message; bouton.disabled = false; } finally { encours = false; } };
    if (B.open) B.close(); B.showModal(); dessiner(); $('[data-compte]', B).focus();
  };
  return { montrer, choisir: tenter(async k => montrer(await appel('releveChoisir', k || null))) };
})();
