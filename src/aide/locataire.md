# Accueillir un locataire
Avant de donner les clés, il y a des papiers à demander et d’autres à fournir. Ensuite, tu notes le bail dans Aurum, champ par champ.

Ton logement est prêt et quelqu’un veut le louer. L’erreur classique est d’aller trop vite : clés données sans attestation d’assurance, bail sans diagnostics, garantie demandée après la signature. Suis l’ordre ci-dessous et tu n’oublieras rien.

```schema
flux
Le dossier | Vérifier les papiers autorisés
La garantie | Un garant, Visale ou une assurance
Le bail | Signé, avec les diagnostics
Les clés | Assurance vue, état des lieux fait
```

Aurum te donne la liste des papiers, les range et suit la location : c’est [le dossier d’un futur locataire](dossier.md). Il prépare aussi [le bail à imprimer](bail.md). Mais il ne vérifie pas ce que contiennent les papiers.

## Étape 1 : le dossier du locataire
La loi fixe la liste des papiers que tu peux demander. En voici l’essentiel :

- **une** pièce d’identité avec photo ;
- **un** justificatif de domicile, par exemple les trois dernières quittances de loyer ;
- un justificatif de travail ou d’études, comme un contrat de travail ;
- des justificatifs de revenus, comme les trois derniers bulletins de salaire.

Tu peux recevoir une copie et demander à voir l’original. Pour cocher ces papiers au fur et à mesure, crée un dossier dans la fiche du bien, avec `Nouveau dossier`.

> [!WARNING]
> Un relevé de compte bancaire, un extrait de casier judiciaire ou un dossier médical ne se demandent pas. Réclamer un papier hors de la liste peut coûter jusqu’à 3 000 € d’amende à un particulier. Tu ne peux pas non plus faire payer une réservation. Choisis sur des critères comme les revenus, jamais sur l’origine, l’âge ou le sexe.

## Étape 2 : la garantie
Que se passe-t-il si le loyer n’arrive plus ? Décide-le **avant** la signature.

```schema
choix
Qui paie si le locataire ne paie pas ?
Un garant | Une personne s’engage par écrit. Tu peux lui demander des justificatifs, eux aussi limités par la loi
Visale | Un organisme, Action Logement, couvre les impayés, sous conditions
Une assurance | Tu paies un contrat contre les loyers impayés
```

En principe, on ne cumule pas un garant et une assurance contre les impayés, sauf si le locataire est étudiant ou apprenti. Visale ne se cumule pas avec une autre garantie du même risque. Et si le bailleur est une société, sauf une SCI familiale, elle ne peut en général pas demander une personne comme garant.

Avec Visale, l’ordre compte : le locataire obtient son visa (l’accord de Visale), tu valides le contrat de garantie, **puis** vous signez le bail. Si tu signes d’abord, la garantie ne s’applique pas. Le loyer, charges comprises, ne doit pas non plus dépasser le montant du visa. Tout se fait sur [visale.fr](https://www.visale.fr/).

## Étape 3 : les diagnostics
Ce sont des contrôles faits par un professionnel, sauf exception. Tu les joins au bail.

| Diagnostic | Quand il est demandé |
|---|---|
| DPE (énergie) | Dans presque tous les cas, valable 10 ans. À refaire s’il date d’avant juillet 2021 |
| Électricité et gaz | Installation de plus de 15 ans, valable 6 ans |
| Plomb | Logement construit avant 1949 |
| État des risques | Selon l’endroit, daté de moins de 6 mois |
| Bruit | Près d’un aéroport, dans une zone de bruit |

Pour un appartement dont le permis de construire date d’avant juillet 1997, il faut aussi un dossier sur l’**amiante**. Il ne se joint pas au bail, mais le locataire peut demander à le voir.

En France métropolitaine, un logement classé **G** au DPE ne respecte plus le minimum exigé pour les baux signés depuis le 1er janvier 2025. La règle touche aussi un bail plus ancien, le jour où il est renouvelé ou repart tout seul. Elle s’étendra à la classe F en 2028, puis E en 2034.

## Étape 4 : le bail écrit
Pars du **contrat type** officiel. Le modèle a changé pour les baux signés depuis le 1er octobre 2026, et la notice à joindre depuis le 18 octobre 2026 : ne reprends pas d’anciens documents. Aurum en suit les rubriques : [Le bail à imprimer](bail.md) explique comment faire. Le contrat indique notamment :

- vos noms, l’adresse et la surface habitable ;
- la date de début et la durée ;
- le loyer, les charges et la date de paiement ;
- la règle de révision du loyer, sans laquelle tu ne pourras pas l’augmenter chaque année ;
- la **clause résolutoire** : la phrase qui permet de mettre fin au bail si le loyer n’est pas payé, après une procédure précise. Elle est obligatoire ;
- le dépôt de garantie : un mois de loyer hors charges au plus en location vide, deux en meublé ;
- le dernier loyer du locataire d’avant, si son départ date de moins de 18 mois.

Joins la notice d’information officielle et les diagnostics.

> [!IMPORTANT]
> Tu ne fixes pas toujours le loyer librement. En [zone tendue](mots.md#le-contrat), ou si le logement est classé F ou G, tu ne peux en principe pas demander plus que le loyer du locataire d’avant. Dans certaines villes, un plafond s’ajoute. L’ADIL, l’agence gratuite d’information sur le logement, te dit ce qui vaut chez toi.

## Étape 5 : avant de donner les clés
- [ ] Le bail est signé par tout le monde.
- [ ] La garantie est en place.
- [ ] Le dépôt de garantie est reçu.
- [ ] Le locataire t’a remis son attestation d’assurance habitation.
- [ ] L’état des lieux d’entrée est fait et signé : voir [Le jour de l’état des lieux](jour-j.md).

## Ranger les papiers dans Aurum
Le plus simple est le [dossier de la personne](dossier.md) : chaque fichier va avec sa ligne, et la ligne se coche. Les diagnostics ont aussi leur place, dans `Dossiers de location`.

Pour un papier qui n’est pas dans cette liste, ouvre la fiche du bien et descends jusqu’à la partie `Coffre-fort`.

![Les documents rangés dans la fiche du bien](images/locataire-documents.webp)

1. Clique sur un document pour l’ouvrir.
2. `Ajouter` choisit un fichier sur ton ordinateur. Tu peux aussi le glisser dans la partie.
3. La corbeille le supprime, après confirmation.

> [!IMPORTANT]
> Ces fichiers ne sont pas chiffrés. Garde le bail, les diagnostics et l’assurance. Ne laisse pas traîner les pièces d’identité et les bulletins de salaire : supprime le dossier des personnes que tu n’as pas retenues.

## Noter le bail dans Aurum
Ouvre [Immobilier](aurum:immobilier), puis le bien. Si tu n’y as jamais eu de locataire, clique sur `Mettre en location` dans la partie `Loyers`. Sinon, va dans la partie `Locataire`.

Tu as déjà fait son dossier ? Pars de là : `C’est mon locataire` ouvre la même fenêtre, avec le nom, le mail et la garantie déjà remplis.

![Un logement libre, avec son ancien locataire](images/locataire-bouton.webp)

1. `Nouveau locataire` ouvre la fenêtre du bail.
2. `Ancien locataire` garde l’historique, et ce qu’il doit encore.

![Le haut de la fenêtre du bail](images/locataire-bail.webp)

1. `Locataire` : son nom. Il apparaît sur les quittances.
2. `Mail du locataire` : pour préparer quittances et relances.
3. `Loyer hors charges` : le loyer seul. Obligatoire.
4. `Charges` : le montant par mois, en plus du loyer.
5. `Début du bail` : le premier mois suivi part de cette date. Obligatoire.
6. `Fin prévue du bail` : les loyers continuent après cette date. Aurum te la rappelle sept mois avant, sur le tableau de bord.
7. `Jour limite de paiement` : de 1 à 31. Passé ce jour, un loyer non reçu est en retard. Vide, c’est le dernier jour du mois.
8. `Locataire parti le` : laisse vide tant que la personne habite là.

![Le bas de la même fenêtre](images/locataire-bail-suite.webp)

1. `Dépôt de garantie` : gardé à part, jamais compté comme un revenu.
2. `Garantie` : aucune, garant ou Visale. Avec un garant, un champ s’ouvre pour son nom.
3. `Impayé à déclarer sous` : visible avec Visale. Recopie le nombre de jours écrit dans **ton** contrat.
4. `Compte qui reçoit le loyer` : aide Aurum à chercher les loyers dans le bon relevé. Voir [Les loyers](loyers.md).
5. `D’accord pour les quittances par mail, le` : la date de l’accord du locataire. Vide sans accord.
6. `Le bail prévoit une révision du loyer` : lis le bail. Avec `Non`, Aurum ne te parlera pas de réviser. Avec `Oui, chaque année`, deux champs s’ouvrent.
7. `Dernier indice IRL` : le nombre écrit dans le bail. Laisse vide si tu ne l’as pas. Ici, 150 est inventé.
8. `Trimestre de cet indice` : par exemple T2 2026. Il sert à prendre le même trimestre l’an prochain. Voir [réviser le loyer](annee.md#une-fois-par-an-reviser-le-loyer).

> [!NOTE]
> Si une autre personne loue encore le logement, un champ de plus apparaît en haut : la date de son départ. Laisse-le vide seulement si les deux louent en même temps.

Clique sur `Enregistrer`. La carte du locataire apparaît.

![La carte du nouveau locataire](images/locataire-carte.webp)

1. Le crayon rouvre le bail pour le corriger.
2. Un clic sur le mail le copie.
3. `Faire son dossier` crée la liste de ses papiers. Si le dossier existe déjà, le lien s’appelle `Voir son dossier`. En dessous, `Bail à imprimer` prépare [le contrat à signer](bail.md).
4. L’ancien locataire reste consultable ici.

Si le bail commence en cours de mois, clique sur ce mois dans la partie `Loyers`. Le bouton `Calculer au prorata` ne compte que les jours loués.

> [!WARNING]
> Pour une nouvelle personne, passe toujours par `Nouveau locataire`. Si tu changes seulement le nom sur l’ancien bail, ses paiements seraient mélangés. Aurum te prévient si ce bail a déjà des paiements.

## En résumé
- Demande seulement les papiers autorisés et choisis sur des critères justes.
- Mets la garantie en place avant de signer, surtout avec Visale.
- Diagnostics et notice vont avec le bail, sur le modèle officiel récent.
- Pas de clés sans attestation d’assurance ni état des lieux.
- Dans Aurum : un dossier pour les papiers, puis un locataire, un bail. L’ancien garde le sien.

## Sources
Règles pour une résidence principale en France en 2026. Elles peuvent changer : vérifie avant de signer.

- [Les justificatifs du futur locataire, Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F1169)
- [Les diagnostics obligatoires, ANIL](https://www.anil.org/votre-besoin/gerer-un-bien/bailleur/diagnostics/)
- [Nouveaux modèles de bail et nouvelle notice, Service Public](https://www.service-public.gouv.fr/particuliers/actualites/A19067)
- [Cautions, assurances et garanties, ANIL](https://www.anil.org/votre-besoin/gerer-un-bien/bailleur/impayes-de-loyer/)
- [Cinq réflexes avec Visale](https://www.visale.fr/5-reflexes-indemnisation-visale/)
- [Fixer le loyer en zone tendue, Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F1314)
- [Les étiquettes G, ANIL](https://www.anil.org/parole-expert-logement-renovation-energetique/nouvelles-obligations-logements-etiquette-g/)
- [L’assurance du locataire, Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F31300)
