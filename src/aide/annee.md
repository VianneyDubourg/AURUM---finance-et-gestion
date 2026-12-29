# L’année d’un bailleur
Une fois le locataire installé, quelques rendez-vous reviennent chaque mois ou chaque année. Voici lesquels, quoi faire, et où le noter.

Louer ne demande pas de travail tous les jours. Le piège est ailleurs : oublier la date où tu pouvais augmenter le loyer, ou découvrir la taxe foncière en octobre. Une bonne liste évite les deux.

```schema
frise
Chaque mois | Le loyer | Vérifier qu’il est arrivé, donner la quittance
À la date du bail | La révision du loyer | Une fois par an, si le bail le prévoit
Chaque année | L’assurance | Demander la nouvelle attestation au locataire
Chaque année | Les charges | Comparer les avances et les vraies dépenses
Au printemps | Les impôts | Déclarer les loyers de l’année d’avant
Avant le 1er juillet | L’occupation | Signaler un changement de locataire
À l’automne | La taxe foncière | Payer, puis la noter dans les frais
```

> [!IMPORTANT]
> Aurum te rappelle les loyers en retard, la fin du bail, la révision du loyer, l’assurance du locataire et les diagnostics. Il ne te rappelle **pas** les charges, les impôts ni ton assurance à toi. Pour ces dates, crée un [rappel](rappels.md) régulier, ou mets-les dans l’agenda de ton téléphone.

## Ce qu’Aurum te rappelle
Une **échéance** est une date qui approche. Aurum les affiche sur le tableau de bord et en haut de la fiche du bien. Il faut ouvrir Aurum pour les voir : il n’envoie ni mail ni notification.

| Échéance | Quand elle apparaît | D’où vient la date |
|---|---|---|
| Fin de bail | 7 mois avant | `Fin prévue du bail` |
| Loyer à réviser | 30 jours avant l’anniversaire du bail | `Début du bail` |
| Attestation d’assurance | 30 jours avant | La dernière attestation notée, sinon l’anniversaire du bail |
| Diagnostic à refaire | 3 mois avant | La date notée avec le diagnostic |

![Trois échéances du même bail](images/annee-echeances.webp)

1. `Ouvrir le bail` : pour noter une nouvelle date de fin, ou un départ.
2. `C’est vu` : enlève cette ligne. La suivante, l’an prochain, reviendra. Un clic de trop ? `Ctrl+Z`.
3. `Copier le message` : une demande toute prête, à coller dans un mail ou un SMS. Aurum ne l’envoie pas.
4. `Calculer le loyer` : ouvre le calcul de la révision, expliqué plus bas.

Deux autres boutons existent. `Je l’ai reçue` note la nouvelle attestation, si la personne a un [dossier](dossier.md). `Noter le nouveau` écrit la date d’un diagnostic refait.

Sur le tableau de bord, Aurum montre les trois plus proches. `Voir les … autres` affiche le reste.

> [!NOTE]
> Sans date, pas de rappel. Note la fin du bail et la date des diagnostics. Si ton bail prévoit une autre date de révision que son anniversaire, c’est le bail qui compte.

## Chaque mois : le loyer
Le jour de paiement est écrit dans le bail. Dans Aurum, c’est `Jour limite de paiement`. Avec 5, un loyer pas encore reçu est `À venir` jusqu’au 5 inclus, puis `En retard` dès le 6.

- Noter ou confirmer un loyer : [Les loyers](loyers.md).
- Donner la preuve du paiement : [Les quittances](quittances.md).
- Réagir à un retard : [Les loyers en retard](retards.md).

## Une fois par an : réviser le loyer
Les prix montent, ton loyer peut suivre, dans une limite. Cette limite est l’**IRL**, un indice publié chaque trimestre par l’Insee.

Trois conditions :

- le bail contient une clause de révision, c’est-à-dire une phrase qui la permet ;
- un an s’est écoulé depuis le début du bail ou la dernière révision ;
- en métropole, le logement n’est pas classé **F ou G** au DPE : son loyer est gelé pour les baux signés, renouvelés ou reconduits depuis le 24 août 2022.

```schema
flux
Lire le bail | Date de révision et trimestre de référence
Trouver deux indices | Le même trimestre, l’an dernier et cette année
Calculer | Loyer × nouvel indice ÷ ancien indice
Prévenir | Écrire au locataire avec le calcul
```

> [!TIP]
> Le loyer de Camille est de 500 € hors charges. **Les deux indices suivants sont inventés** pour simplifier : 150 l’année d’avant, 153 cette année. Le calcul : 500 × 153 ÷ 150 = **510 €**. Les charges ne sont pas concernées : 510 € + 60 € = 570 € par mois.

Prends les vrais indices sur le site de l’Insee ou le [tableau de l’ANIL](https://www.anil.org/outils/indices-et-plafonds/tableau-de-lirl/). Compare toujours le **même trimestre** de deux années.

La révision n’est pas automatique : tu dois la demander. Elle vaut à partir de ta demande, jamais pour les mois déjà passés. Si tu laisses passer un an après la date prévue, elle est perdue pour cette année-là.

### Le noter dans Aurum
Aurum fait la multiplication, mais il ne connaît pas l’IRL : c’est toi qui donnes les deux indices. Quand l’échéance s’affiche, clique sur `Calculer le loyer`.

![Le calcul avec les deux indices inventés de l’exemple](images/annee-calculer.webp)

1. `Ancien indice` : celui du bail, ou de la dernière révision. Il est déjà rempli si tu l’as noté.
2. `Nouvel indice` : le même trimestre, un an après. Note aussi son trimestre, il servira la prochaine fois.
3. `À partir` : le premier mois au nouveau prix. Aurum commence au premier mois entier après la date de révision, jamais avant.
4. Le résultat, sans les charges. Rien n’est encore changé.
5. `Copier le message au locataire` : le calcul écrit en clair. À toi de l’envoyer.

Clique ensuite sur `Changer le loyer`. Les mois d’avant gardent l’ancien prix, les charges ne bougent pas, et Aurum retient le nouvel indice. Si les deux indices sont trop éloignés, il refuse : tu as sans doute fait une faute de frappe.

> [!WARNING]
> Aurum ne vérifie ni la clause de ton bail, ni la classe du DPE. Relis les trois conditions plus haut avant de changer le loyer.

### Changer le montant à la main
Pour une baisse, un accord entre vous ou de nouvelles charges, passe par le bail :

1. Ouvre le bien et clique sur le crayon à côté du nom du locataire.
2. Change `Loyer hors charges`.
3. Choisis le mois de départ, puis clique sur `Enregistrer`.

![Le nouveau loyer et son mois de départ](images/annee-revision.webp)

1. Le nouveau loyer, sans les charges.
2. Les charges : ne les change que si leur montant change aussi.
3. `Ce nouveau montant s’applique` : apparaît dès que tu changes un montant. Les mois d’avant gardent l’ancien loyer.

`Depuis le début, c’était une erreur` sert à corriger une faute de frappe, pas à réviser un loyer. Tu peux choisir un mois jusqu’à trois mois à l’avance.

![La carte affiche le loyer actuel et le prochain](images/annee-apres.webp)

1. Le loyer d’aujourd’hui ne bouge pas.
2. Le nouveau commence au mois choisi.
3. La corbeille enlève ce changement s’il n’a pas encore commencé.

## Une fois par an : régulariser les charges
Si ton locataire paie des **provisions**, c’est-à-dire des avances, tu dois les comparer aux vraies dépenses.

```schema
calcul
Vraies charges de l’année | 780 €
Avances de Camille, 12 × 60 € | 720 €
Camille te doit encore | 60 €
```

Si les avances dépassent les dépenses, c’est toi qui rends la différence.

1. Rassemble les factures et le décompte du syndic. Ne garde que les charges que la loi met du côté du locataire.
2. Envoie le détail, par type de charge, au moins un mois avant la régularisation.
3. Garde les justificatifs à sa disposition pendant six mois après cet envoi.

Ne tarde pas. Si les comptes d’une année ne sont pas faits avant la fin de l’année suivante, le locataire peut demander à payer en douze fois. Après trois ans, tu ne peux plus réclamer. Avec un **forfait**, possible en meublé, il n’y a rien à régulariser.

Dans Aurum, la différence reçue n’est pas un loyer. Dans la partie `Loyers`, clique sur `Recette`.

![Noter la différence reçue](images/annee-regularisation.webp)

1. `Pour` : laisse `Autre chose qu’un loyer`.
2. `Quoi` : un nom clair.
3. `Montant reçu` : la différence.
4. `Reçu le` : le jour où l’argent arrive.

Si c’est toi qui rembourses, ajoute plutôt une ligne dans `Frais`, avec la sorte `Autre`. Si le montant mensuel des avances change, modifie `Charges` dans le bail.

## La taxe foncière et les assurances
La taxe foncière est due par la personne propriétaire au 1er janvier. L’avis arrive vers septembre. Il contient souvent la taxe d’enlèvement des ordures ménagères, que tu peux demander au locataire avec les charges. Le reste est pour toi.

![Noter la taxe foncière avec son avis](images/annee-taxe.webp)

1. `Quoi` : par exemple Taxe foncière et l’année.
2. `Montant` : ce que tu as payé.
3. `Sorte` : `Taxe foncière`.
4. `Photo ou facture` : joins l’avis, tu le retrouveras dans le coffre-fort.

Côté assurance, demande chaque année sa nouvelle attestation au locataire. Aurum te le rappelle. Range-la dans son [dossier](dossier.md), sur la ligne `Attestation d’assurance habitation`, et corrige la date avec le crayon. De ton côté, si l’immeuble a plusieurs propriétaires (une **copropriété**), tu dois avoir une assurance responsabilité civile, même sans habiter le logement. Elle paie les dégâts causés aux autres, par exemple une fuite chez le voisin.

## Le bilan de l’année
Au moment de déclarer, il faut retrouver un an de loyers et de factures. Aurum les réunit dans un PDF, un par bien.

Le bilan de l’année passée se fait tout seul, à l’ouverture d’Aurum, pour chaque bien où quelque chose est noté cette année-là. Un message te le dit.

![Le message à l’ouverture d’Aurum](images/annee-bilan.webp)

1. Clique sur un bien pour ouvrir son PDF.
2. `Ne plus afficher ce message` : sans cette case, il revient à chaque ouverture. Une fois cochée, il ne reviendra que pour l’année suivante.
3. `Voir le coffre-fort` : montre tous tes bilans.

Pour une autre année, ou pour l’année en cours, ouvre le bien. En bas de la partie `Rendement`, clique sur `Faire le bilan d’une année`, choisis l’année, puis `Faire le bilan`.

Le PDF contient :

- ce qui est reçu, ce qui est dépensé, et la différence ;
- les loyers, mois par mois : attendu et payé ;
- les autres recettes ;
- les dépenses par sorte, avec le nom de la facture, ou « sans facture dans Aurum ».

Les factures elles-mêmes ne sont pas dans le PDF : elles restent dans le coffre-fort. Le total reçu suit la date du paiement. Un loyer de décembre payé en janvier compte donc dans l’année de janvier.

> [!NOTE]
> Le bilan ne montre que ce que tu as noté. Un frais sans date n’est pas compté, et le PDF te le dit. Le prix d’achat, une vente et les dépôts de garantie n’y sont pas non plus. Si tu corriges un montant de l’année passée, le bilan est refait à la prochaine ouverture.

## Les impôts, très simplement
Les loyers reçus se déclarent chaque année. La case dépend du type de location.

| | Location vide | Location meublée |
|---|---|---|
| Nom du revenu | Revenus fonciers | Bénéfices industriels et commerciaux (BIC) |
| Régime simple | Micro-foncier | Micro-BIC |
| Régime détaillé | Réel, avec la déclaration 2044 | Réel |

Au régime **simple**, l’administration retire un pourcentage fixe pour tes dépenses. Pour une location meublée de longue durée, c’est 50 % en 2026, tant que tu ne reçois pas plus de 83 600 € dans l’année. Au régime **réel**, tu déduis tes vraies dépenses autorisées, avec les justificatifs. Il peut être plus intéressant après de gros travaux.

> [!NOTE]
> Les plafonds et pourcentages changent avec les lois de finances. Vérifie toujours ceux de l’année sur la déclaration. [Le bilan de l’année](#le-bilan-de-l-annee) t’aide à préparer la déclaration, mais Aurum ne calcule pas l’impôt et ne sait pas quelles dépenses tu peux déduire.

Pense aussi à la **déclaration d’occupation** sur le site des impôts : si le locataire a changé, signale-le avant le 1er juillet. L’oubli peut coûter 150 € par logement.

## Si quelqu’un veut partir
Le **préavis** est le délai entre la lettre de congé et la fin du bail.

| Qui donne congé | Vide | Meublé |
|---|---|---|
| Le locataire, à tout moment | 3 mois, ou 1 mois en zone tendue et dans certains cas | 1 mois |
| Toi, seulement pour la fin du bail | 6 mois au moins | 3 mois au moins |

Toi, il te faut aussi un motif : vendre, reprendre le logement pour y habiter ou y loger un proche, ou un motif légitime et sérieux. Les personnes de plus de 65 ans aux revenus modestes sont mieux protégées. La lettre obéit à des règles strictes : fais-toi aider par l’ADIL, l’agence gratuite d’information sur le logement de ton département.

Dans l’échéance de fin de bail, Aurum rappelle la dernière date où ta lettre peut arriver, en location vide et en meublé. Garde de la marge pour la poste.

Quand le départ est certain, note la date dans `Locataire parti le`, puis prépare [L’état des lieux de sortie](sortie.md) et [Le retour de la caution](caution.md).

## En résumé
- Aurum rappelle les loyers, la fin du bail, la révision, l’assurance et les diagnostics. Les charges et les impôts : crée un [rappel](rappels.md).
- Révision : une fois par an, avec deux indices que tu donnes à `Calculer le loyer`. À demander toi-même, sans rattrapage.
- Provisions : compare chaque année les avances et les vraies dépenses.
- Note chaque taxe et chaque facture dans `Frais`, avec sa date et son document : elles iront dans le bilan de l’année.
- Vide ou meublé : l’impôt et les préavis ne sont pas les mêmes.

## Sources
Règles pour une résidence principale en France en 2026. Elles peuvent changer.

- [Réviser le loyer en cours de bail, ANIL](https://www.anil.org/votre-besoin/louer/le-loyer/modalites-de-revision-du-loyer-en-cours-de-bail/)
- [Charges payées par le locataire, Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F947)
- [Taxe foncière, Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F59)
- [Déclaration d’occupation en 2026, Service Public](https://www.service-public.gouv.fr/particuliers/actualites/A17346)
- [Impôt sur une location vide, Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F1991)
- [Impôt sur une location meublée, Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F32744)
- [Congé donné par le propriétaire, Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F929)
- [Comment mettre fin au bail, ANIL](https://www.anil.org/parole-expert-logement-location/parole-expert-logement-location-resiliation-bail/)
