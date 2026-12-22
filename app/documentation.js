// La documentation affichée dans Aurum. Règle : toute fonction ajoutée, changée ou retirée est décrite ici dans la même version,
// et la section « Nouveautés » gagne une ligne. Les seuils et les taux viennent du code ou des données, jamais recopiés à la main.
(function () {
  const li = l => `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`, p = (...l) => l.map(x => `<p>${x}</p>`).join('');
  const table = (tete, l) => `<div class="defile"><table><thead><tr>${tete.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${l.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const calcul = t => `<p class="formule">${t}</p>`;
  // x : { esc, pct, eur, date, taux (Westpac Life), aud ({taux,date}|null), total (EUR ou null si coffre fermé ou inconnu), decouvertes, exemple }
  function sections(x) {
    const { esc, pct, eur, taux: w } = x, D = x.decouvertes, eues = x.total == null ? [] : D.filter(d => x.total >= d.seuil), maxi = w.base + w.bonus + w.extra;
    const ex = 10000, n0 = v => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(v);
    return [
      ['depart', 'Aurum en bref', p('Aurum rassemble tes comptes, tes projets et tes prévisions au même endroit. Tu parles à Claude, il remplit la base, et la page se met à jour toute seule.',
        'Trois règles valent partout :') + li(['<b>Rien n’est inventé.</b> S’il manque un solde ou un taux de change, Aurum l’écrit au lieu de deviner.', '<b>Rien n’est relié à tes banques.</b> Les chiffres viennent de ce que tu dis à Claude, de tes relevés ou de ce que tu tapes ici.', '<b>Tout s’annule.</b> Chaque changement est gardé dans <a href="#historique">Historique</a>, sauf les taux de change, mis à jour automatiquement.'])
        + p('Tant qu’aucun vrai compte n’existe, la page montre des chiffres inventés, avec une barre claire « Exemple » en haut. Dans ce mode tu peux tout essayer, rien de ce que tu modifies n’est enregistré. Seule exception : « Ajouter un compte » crée ton premier vrai compte et fait disparaître l’exemple.')],

      ['accueil', 'L’accueil', p('De haut en bas :') + li([
        '<b>Le grand total</b> : la somme des derniers soldes connus de tous tes comptes actifs, convertis dans la devise choisie en haut à droite (€ ou $ australien).',
        '<b>L’évolution</b> : le total d’aujourd’hui moins celui du début de la période. Si un compte n’est suivi que depuis peu, la comparaison commence le jour où tous les comptes sont connus. Un compte ancien que tu ajoutes n’est donc pas compté comme un gain. Un compte tout juste ouvert part de zéro : l’argent venu de l’extérieur apparaît alors dans l’évolution.',
        '<b>La courbe</b> : trait plein doré pour le réel, trait gris pour la prévision, pointillés si l’argent dort. Passe la souris pour lire la date et le montant. Au clavier, flèches gauche et droite.',
        '<b>Le Consigliere</b>, <b>la répartition</b> (par type, pays ou devise) et <b>les intérêts et loyers reçus</b>.', '<b>Tes comptes</b> puis <b>tes projets</b>.'])
        + p('L’évolution mélange tout ce qui fait bouger le total : ce que tu gagnes, ce que tu dépenses, les intérêts et le change. Si l’euro bouge face au dollar, ton total en euros bouge aussi, même sans rien toucher.',
        'Les prêts et découverts sont déduits du total, mais pas de la répartition. Les <b>intérêts et loyers</b> additionnent seulement ce que tu as vraiment reçu, enregistrés comme opérations. Ce n’est pas une estimation.')],

      ['consigliere', 'Le Consigliere', p('Dans les films de gangsters, le <i>consigliere</i> est le conseiller du patron. Ici, c’est la petite liste à droite de l’accueil : ce qui mérite ton attention aujourd’hui. Il ne donne pas d’avis sur la bourse, il lit tes chiffres et applique des règles fixes. Il montre quatre points au maximum, le plus urgent d’abord :')
        + table(['Il te dit', 'Quand'], [
          ['Des lignes sont à corriger', 'Une donnée est mal écrite, donc hors des totaux'],
          ['Bonus Westpac pas encore gagné, ou à confirmer', 'Il manque un dépôt, une hausse du solde, ou ton solde de fin du mois d’avant'],
          ['Encore quelques achats par carte', 'Tu n’as pas atteint le nombre d’achats du mois'],
          ['Un compte n’a aucun solde', 'Le compte existe, mais aucun montant n’est saisi'],
          ['Une catégorie dépasse son budget', 'Les dépenses réelles d’un projet passent au-dessus du budget de la catégorie'],
          ['Prix des cryptos à rafraîchir', 'Le plus ancien prix de tes cryptos date de plus de 7 jours'],
          ['Le solde ne suit pas', 'Tes parts immobilières valent plus que le solde du compte'],
          ['Un compte n’a plus de nouvelles', 'Dernier solde de plus de 35 jours, 120 jours pour une crypto, 180 pour de l’immobilier. Jamais pour un prêt'],
          ['Taux maximum décroché', 'Toutes les conditions Westpac du mois sont remplies'],
          ['De l’argent dort', 'Un compte courant sans intérêts rapporterait au moins 20 € de plus par an au taux bonus de ton épargne Westpac'],
          ['Prochain palier', 'Le prochain chiffre rond, et sa date estimée avec tes réglages de prévision']])
        + p('Quand l’enjeu du bonus vaut moins de 1 €, il passe en bas de la liste.')],

      ['ville', 'La ville', p('La ville derrière ton total est dessinée avec tes vrais chiffres.') + li([
        '<b>Chaque compte est une tour.</b> Sa hauteur suit sa part de ton patrimoine : ton plus gros compte est toujours la plus haute. Clique dessus pour ouvrir le compte.',
        '<b>Chaque idée de projet, appartement compris, est un chantier</b> avec une grue. Les étages se remplissent quand tu mets de l’argent de côté. Les trois premières idées sont affichées.',
        '<b>La ville autour grandit avec ton total</b>, toujours compté en euros. Les immeubles montent et s’allument peu à peu. Chaque « fois dix » compte autant : passer de 100 € à 1 000 € se voit autant que de 100 000 € à un million.',
        '<b>Des découvertes apparaissent</b> à certains montants. Passe la souris dessus pour lire leur nom (sauf la première et la dernière, qui touchent toute la ville). Si ton total redescend sous le seuil, la découverte s’en va, et elle revient avec lui.'])
        + p('Coffre fermé, la ville prend toujours la même taille neutre, pour ne pas trahir ton patrimoine.')
        + (x.total == null ? p('La liste de tes découvertes est masquée tant que le coffre est fermé.')
          : p(`Tu as <b>${eues.length} découverte${eues.length > 1 ? 's' : ''} sur ${D.length}</b>${x.exemple ? ', avec les chiffres d’exemple' : ''}.`) + `<ol class="trouvailles">${D.map(d => x.total >= d.seuil ? `<li class="eue"><b>${esc(d.nom)}</b><span>${esc(d.texte)}</span><em>${eur(d.seuil)}</em></li>` : `<li><b>Encore secret</b><span></span><em>${eur(d.seuil)}</em></li>`).join('')}</ol>`)
       ],

      ['comptes', 'Comptes et soldes', p('Un compte a un nom, un type (compte courant, épargne, placement, crypto, immobilier, prêt), une devise, un taux et un impôt sur les intérêts.')
        + li(['<b>Un solde est une photo datée.</b> Entre deux photos, Aurum garde la dernière connue. Le jour affiché sous chaque compte est celui de la photo.',
          '<b>Une opération ne change pas le solde toute seule.</b> Quand tu dis à Claude « j’ai ajouté 2 000 $ », il écrit l’opération et le nouveau solde ensemble. À la main ici, pense à corriger aussi le solde.',
          '<b>Corriger</b> : clique sur un crayon. Un solde déjà saisi le même jour est remplacé.', '<b>Supprimer un compte</b> le masque et le sort du total. Ses opérations restent, y compris dans tes projets. S’il finit à zéro, il reste dans la courbe passée : son argent parti ailleurs n’est donc pas compté comme un gain. S’il lui restait un solde, il sort aussi de la courbe.'])
        + p('Sur la page d’un compte : sa courbe, ses prévisions, ses intérêts, tous ses soldes relevés et ses opérations, avec un filtre par mois et une recherche.', 'Le suivi du bonus Westpac et les intérêts versés une fois par an se demandent à Claude : les formulaires de la page ne les proposent pas.')],

      ['cryptos', 'Les cryptos', p('Un compte par crypto. Tu donnes la quantité, par exemple 0,05 BTC, et Aurum trouve le prix.')
        + calcul('valeur = quantité × prix du jour<br>gain = valeur − ce que tu as payé')
        + li([`<b>Reconnues</b> : ${self.Calcul.CRYPTOS.join(', ')}. Pour une autre, crée un compte crypto en euros et mets sa valeur à la main.`, '<b>Le prix</b> vient de la même source que les taux de change. C’est un prix par jour, pas à la seconde. Sa date est toujours affichée.', '<b>Le gain</b> apparaît si tu remplis « Payé en tout » dans le compte. Pense à le mettre à jour quand tu rachètes ou revends. Il ne tient pas compte des impôts.', '<b>Et si le prix changeait ?</b> Un curseur montre l’effet sur cette crypto et sur ton total. Ce n’est pas une prévision.', 'Dans les prévisions de l’accueil, une crypto garde son prix d’aujourd’hui.'])
        + p('N’enregistre jamais une clé, une phrase de récupération ou une adresse de portefeuille.')],

      ['parts', 'Les parts immobilières (Bricks)', p('Crée un compte de type Immobilier, par exemple « Bricks », puis « Ajouter des parts » pour chaque bien : nombre de parts, prix payé, prix actuel, rendement annoncé.')
        + calcul('valeur d’un bien = parts × prix actuel (sinon prix payé)<br>solde du compte = toutes les parts + l’argent qui attend<br>plus-value = valeur des parts − ce que tu as payé')
        + li(['Le solde se met à jour quand tu ajoutes ou modifies un bien. Aurum n’est pas relié à Bricks : le prix des parts ne bouge que si tu le donnes.', 'Un <b>loyer reçu</b> est une opération de type « Loyer reçu ». Il apparaît mois par mois sur la page du compte et compte dans « Intérêts et loyers » à l’accueil.', '<b>Rendement annoncé</b> : la moyenne de ce que la plateforme promet, selon ce que tu as payé dans chaque bien. Ce n’est pas ce que tu as vraiment gagné.', 'Un bien vendu ou remboursé passe en « Terminé » : il reste dans la liste, sans compter. Dis si l’argent est resté sur le compte ou s’il est parti ailleurs.', 'Un loyer que Bricks verse sur ta banque s’enregistre d’abord sur le compte Bricks, puis comme un virement.'])],

      ['prets', 'Les prêts', p('Un prêt est un compte à part, avec un solde négatif. Il est déduit de ton total. Donne le montant, le taux, la durée et la date : Aurum calcule tout le reste.')
        + calcul('intérêts du mois = reste dû × taux ÷ 12<br>capital remboursé = mensualité − intérêts du mois')
        + li(['Le reste dû baisse tout seul à chaque échéance, un mois après la date du prêt, puis tous les mois.', 'Si la banque donne un autre chiffre, saisis-le avec le crayon : le calcul repart de là.', 'Lié à un bien, le prêt montre « ce qui est vraiment à toi » : la valeur du bien moins ce que tu dois.', 'Dans la courbe, le prêt compte à partir du jour où la valeur du bien est connue, pour ne pas afficher une dette sans son bien. Tant que tu n’as pas donné cette valeur, le prêt reste hors du total, et c’est écrit.', '<b>Prêt remboursé en entier</b> met le reste dû à zéro. Fais-le avant de supprimer un prêt que tu as vraiment fini de payer.', '<b>Et si tu remboursais plus vite ?</b> montre les mois et les intérêts gagnés en ajoutant une somme chaque mois.', 'L’assurance est ajoutée à la mensualité affichée, pas aux intérêts. Les prêts à taux variable ou à échéances irrégulières ne sont pas gérés : corrige avec le chiffre de la banque.'])],

      ['appartement', 'Un projet d’appartement', p('Un projet de type « Appartement ou maison » répond à : combien il me faut, et est-ce que ça tient chaque mois ? Tu donnes le prix, les frais de notaire en %, l’emprunt et, si tu loues, le loyer et les charges. Les travaux se rangent par pièce, une catégorie chacune.')
        + calcul('coût total = prix + notaire + travaux<br>apport = coût total − emprunt<br>il manque = apport − déjà de côté − déjà payé<br>chaque mois = loyer − charges − mensualité')
        + li(['Une pièce compte pour son budget, ou pour ses dépenses prévues et réelles si elles le dépassent.', '<b>Rendement brut</b> = loyers d’un an ÷ coût total. Après charges, on retire les charges.', 'La mensualité est calculée sans assurance, et le résultat de chaque mois est avant impôts.', 'Les frais de notaire proposés (8 %) sont un ordre de grandeur pour l’ancien. Seul le notaire donne le vrai montant.', 'Une fois acheté, passe-le en « Déjà acheté » : le projet suit alors tes travaux. Ajoute aussi le bien et son prêt dans Comptes pour qu’ils entrent dans ton patrimoine.', 'Si tu enregistres l’achat comme dépense, range-le dans « Prix d’achat » et « Frais de notaire » : il est alors comparé au prix prévu, pas au budget des travaux.'])],

      ['change', 'Taux de change', p('À l’ouverture, la page va chercher les taux du jour si les derniers ont plus d’un jour. Ils viennent d’une source publique et gratuite (<i>currency-api</i>). C’est un taux moyen de marché : ta banque en applique souvent un moins bon.',
          x.aud ? `Dernier taux connu : 1 $ australien = ${x.aud.taux} €, le ${esc(x.aud.date)}.` : 'Aucun taux n’est enregistré pour l’instant.')
        + li(['<b>Un solde</b> est converti au taux du jour regardé.', '<b>Une dépense</b> est convertie au taux du jour où elle a eu lieu, et n’en change plus.', '<b>Une dépense prévue</b> est convertie au dernier taux connu.', 'S’il n’y a pas de taux ce jour-là, Aurum prend le dernier connu avant. S’il n’y en a aucun avant, le premier connu après. Sans aucun taux, la ligne est mise hors total et c’est écrit.'])
        + p('Un nouveau taux qui s’écarte trop d’un taux récent (moins de 30 jours) est refusé, pour éviter une erreur de la source. Si la mise à jour échoue, demande à Claude : « mets à jour les taux d’Aurum ».')],

      ['previsions', 'Les prévisions', p('Elles répondent à deux questions : « combien j’aurai le… ? » et « quand est-ce que j’atteins… ? ». Tu règles le versement par mois, le taux et la durée, et tout bouge en direct.', '<b>Le calcul, mois par mois :</b>')
        + calcul('intérêts du mois = solde × taux annuel ÷ 12<br>nouveau solde = solde + intérêts du mois + versement')
        + li(['Les intérêts rapportent à leur tour des intérêts : ce sont les intérêts composés.', 'Le versement arrive en fin de mois. C’est volontairement prudent.', 'Pour un compte qui paie une fois par an, comme un Livret A, les intérêts attendent janvier avant de rejoindre le solde.',
          '<b>Après impôts</b> : l’impôt du compte est retiré des intérêts chaque mois. Le taux d’impôt se règle avec le crayon du compte.', '<b>Si l’argent dort</b> : même calcul, sans aucun versement.', `Sur Westpac Life, sans versement, le bonus saute : seul le taux de base (${pct(w.base)}) compte, même si tu as choisi un taux à la main. « Verser chaque mois te rapporte » comprend alors ce bonus.`, '<b>« Verser chaque mois te rapporte »</b> : seulement les intérêts en plus. Ton propre argent est écrit à côté.',
          'Un taux choisi à la main ne vaut que pour ce compte. Un bouton permet de revenir au vrai taux.', 'Les cryptos, les prêts et l’immobilier en direct n’ont pas de versement mensuel. Un prêt continue de se rembourser, avec tes revenus.', 'À l’accueil, le versement va sur un seul compte, que tu choisis. Les autres avancent avec leur propre taux, et Westpac Life à son taux de base. Un placement sans taux garde sa valeur d’aujourd’hui.', '« Pas en 100 ans » veut dire que tes réglages n’y mènent pas.'])
        + p(`Exemple : ${n0(ex)} à 5 % pendant 10 ans, sans versement, deviennent ${n0(ex * (1 + .05 / 12) ** 120)}. En versant 200 par mois, ${n0(ex * (1 + .05 / 12) ** 120 + 200 * ((1 + .05 / 12) ** 120 - 1) / (.05 / 12))}.`,
          '<b>Ce sont des estimations.</b> Elles supposent que les taux, les impôts et le change ne bougent plus.')],

      ['westpac', 'Le bonus Westpac Life', p('Ce compte n’a pas un taux mais trois, qui se gagnent chaque mois :')
        + table(['Ce que tu as fait', 'Taux'], [['Rien', pct(w.base)], ['Un dépôt, et un solde qui finit plus haut que le mois d’avant', pct(w.base + w.bonus)], [`En plus, ${w.achatsRequis || 20} achats par carte (18 à 40 ans)`, pct(maxi)]])
        + (w.verifie ? p(`Taux en vigueur depuis le ${esc(x.date(w.verifie))}. Si Westpac les change, corrige-les avec le crayon du compte ou dis-le à Claude.`) : '')
        + li([`Le supplément de ${pct(w.extra)} ne vaut que sur les premiers ${n0(w.plafondExtra)} $.`, 'Westpac regarde le solde à 23 h 59, heure de Sydney, le dernier jour ouvré du mois. Aurum connaît les jours fériés de Sydney.', 'Les achats doivent être débités au plus tard l’avant-dernier jour ouvré.', 'Les intérêts versés par la banque ne comptent pas comme un dépôt.', 'Un virement depuis un autre de tes comptes compte comme un dépôt.'])
        + p('<b>Comment Aurum sait où tu en es.</b> Il cherche un dépôt parmi tes opérations du mois, compte les dépenses payées avec la carte du compte lié, et compare ton dernier solde à celui de la fin du mois d’avant. S’il n’a pas le solde exact de ce jour-là, il écrit « à confirmer ». « Corriger le suivi » permet de donner toi-même le nombre d’achats ou de dire que le dépôt est fait.',
          '« En poche, à ce jour » n’est pas définitif : si tu retires de l’argent avant la fin du mois, le bonus peut sauter. Les intérêts du mois affichés supposent que le solde d’aujourd’hui reste le même tout le mois.',
          `Le cas « ${w.achatsRequis || 20} achats sans hausse du solde » est marqué « à vérifier » : je n’ai pas trouvé de confirmation officielle du taux exact.`)],

      ['operations', 'Les opérations', p('Le montant est toujours positif. C’est le type qui dit dans quel sens va l’argent :')
        + table(['Type', 'Ce que c’est', 'Compte comme dépense ?'], [['Dépense', 'Un achat, une facture', 'Oui'], ['Remboursement', 'On te rend de l’argent', 'Oui, en moins'], ['Revenu', 'Un salaire, une vente', 'Non'], ['Dépôt', 'De l’argent qui arrive de l’extérieur', 'Non'], ['Retrait', 'Des espèces au distributeur', 'Non'], ['Intérêts', 'Versés par la banque', 'Non'], ['Loyer reçu', 'D’un locataire ou de Bricks', 'Non'], ['Virement entre mes comptes', 'D’un de tes comptes à un autre', 'Non']])
        + p('Un virement entre tes comptes est une seule ligne, avec un départ et une arrivée. Chaque opération a un identifiant fabriqué avec sa date, son compte, son montant et son libellé. C’est lui qui évite les doublons quand tu envoies deux fois le même relevé.')],

      ['projets', 'Les projets', p('Il y a trois sortes de projets : en cours, idée à financer, et <a href="#doc-appartement">appartement</a>.', '<b>En cours</b>, comme Australie : tu suis ce que tu dépenses.')
        + li(['Les dépenses arrivent toutes seules grâce à des règles, par exemple « tout ce qui part de ce compte depuis cette date ». Tu peux aussi rattacher une dépense à la main, ou l’exclure.', '<b>Il reste</b> = budget − dépenses réelles. S’il y a des dépenses prévues, Aurum dit aussi ce qu’il restera après elles.', '<b>Par jour</b> = dépenses depuis le début ÷ nombre de jours. Ce qui a été payé avant le départ, comme le billet, n’entre pas dans ce rythme.', '<b>Le budget tient jusqu’au</b> = ce qu’il reste après les dépenses prévues ÷ dépense par jour.'])
        + p('<b>Idée à financer</b>, comme un tour de la Thaïlande : tu veux savoir combien il manque.')
        + calcul('coût = le plus grand entre ton budget et (déjà payé + prévu)<br>il manque = coût − déjà de côté − déjà payé<br>date = il manque ÷ ce que tu mets de côté par mois, arrondi au mois d’après')
        + li(['« Déjà de côté » est un chiffre que tu donnes. Aurum ne bloque rien sur tes comptes, et deux projets peuvent compter sur le même argent.', 'Quand une dépense prévue est payée, dis si c’était avec l’argent mis de côté. Aurum le retire alors du projet, pour ne pas le compter deux fois.', 'Chaque projet a ses catégories, avec un budget facultatif. Le trait blanc sur la barre marque ce budget.', 'La date de départ et les règles d’un projet se demandent à Claude.'])],

      ['coffre', 'Fermer le coffre', p('Le bouton en bas à gauche, ou la touche <kbd>C</kbd>, cache tous tes montants d’un coup. Pratique quand tu filmes ou quand quelqu’un regarde ton écran. Aurum s’en souvient : si tu le fermes, il reste fermé à la prochaine ouverture sur cet ordinateur.',
        'Coffre fermé, les pourcentages, les noms de comptes et tes réglages de prévision restent visibles. On ne peut ni modifier ni télécharger. Ce n’est pas un mot de passe : il suffit d’appuyer encore sur <kbd>C</kbd>.')],

      ['corriger', 'Corriger et annuler', p('Tout ce que toi ou Claude changez arrive dans <a href="#historique">Historique</a>, avec la valeur d’avant et celle d’après. « Annuler » remet la valeur d’avant.')
        + li(['Si la ligne a encore changé depuis, Aurum te prévient avant de revenir en arrière.', 'Une annulation est elle-même dans l’historique : tu peux donc l’annuler.', 'Si Claude change une ligne pendant que tu la modifies, Aurum refuse d’écraser et te demande de rouvrir.', 'Si l’enregistrement échoue au milieu, tout est remis comme avant.', 'La page montre les 300 derniers changements.'])],

      ['claude', 'Parler à Claude', p('Claude lit et écrit directement dans la base, en suivant un mode d’emploi rangé avec tes données (visible dans <a href="#claude">Interface Claude</a>). Tu peux dire par exemple :')
        + li(['« J’ai ajouté 2 000 $ sur mon épargne Westpac »', '« Mon solde Westpac Choice est de 1 340 $ »', '« J’ai 0,05 Bitcoin, payés 2 000 € »', '« Bricks m’a versé 12 € de loyers »', '« Crée un projet Thaïlande en scooter avec ce qu’on vient de dire »', '« Combien j’ai dépensé en Australie ce mois-ci ? »', '« Annule ta dernière modification »'])
        + p('S’il manque une information, il pose une seule question courte. À la fin, il te dit en une ligne ce qui a changé.', '<b>À venir :</b> le raccourci « Aurum » (une skill), qui fera marcher ça depuis n’importe quelle conversation, y compris sur ton téléphone. En attendant, donne à Claude le lien d’Aurum.')],

      ['releves', 'Envoyer un relevé', p('Donne à Claude un relevé de compte, en CSV de préférence, sinon en PDF. Avant d’enregistrer quoi que ce soit, il te montre :')
        + li(['le nombre de lignes, le total des dépenses et celui des entrées ;', 'les doublons, y compris les probables : même compte et même montant à trois jours près ;', 'les virements entre tes comptes, qui ne sont pas des dépenses ;', 'les lignes douteuses.'])
        + p('Après ton accord, il enregistre puis vérifie que solde de départ + entrées − sorties = solde de fin. Sinon, il te donne l’écart.')],

      ['mail', 'Le mail du dimanche', p('Chaque dimanche matin, vers 8 h 40 heure de Sydney, tu reçois un mail comme en enverrait un conseiller. Il part de ta propre adresse Gmail, vers toi seul.')
        + li(['ton total et ce qui a changé en une semaine et en un mois ;', 'où en est le bonus Westpac et ce qu’il reste à faire ;', 'tes dépenses de la semaine, par projet et par catégorie ;', 'tes projets : ce qu’il manque et la date estimée ;', 'les comptes dont le solde est trop vieux ;', 'un court mot du conseiller, tiré de ces chiffres.'])
        + p('Les chiffres sont calculés par le même code que cette page. Tant qu’il n’y a aucun vrai compte, aucun mail ne part. Pour l’arrêter ou changer l’heure, demande à Claude.', 'Attention : ce mail contient tes montants. Il est aussi protégé que ta boîte Gmail, pas plus.')],

      ['securite', 'Sécurité et sauvegarde', li(['<b>Privé.</b> La page et la base sont réglées pour toi seul. Même si le lien était partagé par erreur, la base resterait illisible pour les autres.', '<b>Jamais ici</b> : mot de passe, numéro de carte, IBAN, clé crypto. N’en écris pas non plus dans un libellé.', '<b>Aucune connexion à tes banques.</b> Aurum ne peut pas déplacer d’argent.', '<b>Sauvegarde</b> : dans <a href="#donnees">Données</a>, un fichier avec tes comptes, soldes, opérations, projets et les 300 derniers changements, et un autre avec les opérations pour un tableur. Fais-en une de temps en temps : Aurum n’en crée pas tout seul. La page ne sait pas recharger ce fichier : en cas de problème, donne-le à Claude.'])
        + p('Aurum est hébergé dans Claude, comme artifact privé. La base peut contenir jusqu’à 25 000 lignes. La page lit au plus 1 000 opérations et 1 000 soldes par semestre, et 1 000 de chaque en tout avant 2026. Au-delà, elle te prévient, mais les lignes en trop manquent dans les totaux.')],

      ['limites', 'Ce qu’Aurum ne fait pas encore', li(['Une vraie version téléphone. La page s’affiche, mais elle est pensée pour un PC.', 'La déclaration d’impôts. Les prévisions après impôts utilisent un pourcentage simple, que tu dois vérifier.', 'L’impôt de 15 % sur les intérêts australiens, dans l’exemple, est une hypothèse. Il dépend de ta situation fiscale.', 'Aurum n’est pas un conseiller financier agréé : il calcule et il rappelle, tu décides.'])],

      ['nouveautes', 'Nouveautés', table(['Date', 'Ce qui change'], [
        ['22 décembre 2026', 'Version 2 : cryptos avec leur prix du jour, parts immobilières (Bricks), prêts, projet d’appartement, loyers reçus. En plus : ton gain face à ce que tu as payé, et deux « Et si ? », sur le prix d’une crypto et sur un prêt remboursé plus vite.'],
        ['22 décembre 2026', 'Cet onglet Documentation. La ville grandit avec ton patrimoine et cache des découvertes. Le mail du dimanche. Le poids en or est retiré.'],
        ['22 décembre 2026', 'Relecture complète : une trentaine de corrections, dont le taux choisi à la main, gardé par compte, et le bonus « à confirmer ».'],
        ['22 décembre 2026', 'Première version : accueil, comptes, prévisions, bonus Westpac, projets, historique et interface de Claude.']])]
    ].map(([id, titre, html]) => ({ id, titre, html }));
  }
  self.Documentation = { sections };
})();
