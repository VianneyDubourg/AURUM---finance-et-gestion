# La fiche d’un bien
Crée la fiche d’un logement, comprends chacun de ses chiffres, puis range au même endroit ses frais, ses photos, ses contacts et même sa vente.

Tu as acheté un studio 92 000 €. Est-ce qu’il te rapporte ? Pour répondre, il faut aussi compter le notaire, la peinture, la taxe foncière, et tous les loyers reçus depuis le début. La fiche du bien garde tout cela et fait le calcul à ta place.

## Créer la fiche
1. Ouvre [Immobilier](aurum:immobilier).
2. Clique sur `Nouveau bien`.
3. Remplis ce que tu connais. Seul le nom est obligatoire.
4. Clique sur `Enregistrer` : la fiche s’ouvre.

![Le haut de la fenêtre Nouveau bien](images/bien-nouveau.webp)

1. `Nom` : un nom court que tu reconnais. Deux biens ne peuvent pas porter le même.
2. `Type` : appartement, maison, immeuble, terrain, parking, parts de SCI ou autre.
3. `Bannière` : la grande photo en haut de la fiche. Tu peux l’ajouter plus tard.
4. `Prix d’achat` : ce que toi tu as payé, sans les frais. Il est nécessaire pour voir le rendement.
5. `Frais de notaire` : la somme payée chez le notaire en plus du prix. Aurum la range seul dans les frais.
6. `Frais d’agence` : seulement s’ils ne sont pas déjà dans le prix.

![Le bas de la même fenêtre](images/bien-nouveau-suite.webp)

1. `Date d’achat` : si elle est dans le futur, le bien ne compte dans ton patrimoine qu’à partir de ce jour.
2. `Valeur aujourd’hui` : le prix auquel tu penses pouvoir le vendre. Vide, Aurum prend le prix d’achat.
3. `Crédit restant` : ce que tu dois encore à la banque.
4. `Ta part (%)` : laisse vide si tout est à toi. Dans une SCI, elle est obligatoire.

`Monnaie` et `Description` restent libres : la description sert à noter ce que tu veux, elle s’affiche sur la fiche.

Pour corriger une information plus tard, clique sur le crayon à côté du nom, en haut de la fiche. Les frais de notaire et d’agence, eux, se corrigent dans la partie `Frais`.

> [!NOTE]
> `Valeur aujourd’hui` et `Crédit restant` ne bougent pas tout seuls. Aurum ne connaît ni le marché ni ta banque. Mets-les à jour une ou deux fois par an.

> [!NOTE]
> Au-dessus des chiffres, Aurum affiche parfois une échéance : fin de bail, loyer à réviser, assurance à redemander, diagnostic à refaire. Chaque ligne a son bouton. Voir [les échéances](annee.md#ce-qu-aurum-te-rappelle).

## Les chiffres en haut de la fiche
![Les chiffres du Studio des Lilas](images/bien-chiffres.webp)

1. `Prix d’achat` : celui que tu as noté.
2. `Frais` : le total de toutes les lignes de la partie `Frais`, depuis le début.
3. `Coût total` : le prix plus les frais.
4. `Acheté le` : la date d’achat.
5. `Valeur actuelle` : ton estimation.
6. `Crédit restant` : affiché seulement s’il y en a un.
7. `Dans ton patrimoine` : ce que le bien vaut vraiment pour toi, une fois la banque remboursée.

```schema
calcul
Valeur actuelle | 98 000 €
Moins le crédit restant | 61 000 €
Dans ton patrimoine | 37 000 €
```

Si tu n’as qu’une part, Aurum fait ce calcul pour le bien entier, puis prend ta part. Avec 20 % ici, tu aurais 7 400 €. Sans valeur notée et avec une part de moins de 100 %, la fiche affiche `Valeur à noter`.

## Comprendre le rendement
Le rendement compare ce qui est **rentré** à ce que le bien a **coûté**.

![La partie Rendement du studio](images/bien-rendement.webp)

1. Le grand pourcentage : où tu en es aujourd’hui.
2. Le même résultat en euros. La barre dessous montre quelle part du coût est déjà revenue.
3. `Loyers et autres recettes` : tout l’argent reçu et noté depuis le début.
4. `Si tu vendais … aujourd’hui` : le résultat si tu vendais à la valeur notée. Cette ligne n’apparaît que si tu as noté une valeur.
5. `Loyer d’un an hors charges, par rapport au coût total` : le loyer actuel multiplié par 12, divisé par le coût total.

Le grand chiffre surprend souvent : **−96,1 %** alors que tout va bien. Voici pourquoi.

```schema
calcul
Loyers reçus, 7 mois à 560 € | 3 920 €
Moins le coût total | 101 140 €
Différence | −97 220 €
Différence divisée par le coût total | −96,1 %
```

Le jour de l’achat, tout est sorti et rien n’est rentré : c’est −100 %. Chaque loyer fait remonter le chiffre. À 0 %, le bien a remboursé tout ce qu’il t’a coûté. Au-dessus, tu gagnes.

Pour juger si le loyer est bon par rapport au coût, regarde plutôt la ligne 5. Ici : 500 € fois 12, divisé par 101 140 €, soit 5,9 % par an. Elle ne retire ni les charges que tu paies, ni les impôts, ni les mois sans locataire.

> [!WARNING]
> Le calcul prend le prix entier, même si une banque en a prêté une partie. Dans les frais, note donc les **intérêts** et l’**assurance** du crédit, pas la mensualité complète (toute la somme payée chaque mois). Sinon, une partie du prix serait comptée deux fois.

Le [dépôt de garantie](mots.md#les-protections) ne compte pas : il est à rendre. Si tu possèdes une part du bien, le résultat n’est juste que si le prix, les frais et les loyers notés sont aussi **ta part**.

En bas de cette partie, `Faire le bilan d’une année` crée un PDF avec les loyers reçus, les dépenses et leurs factures. Le lien apparaît dès qu’un frais ou une recette est noté. Voir [le bilan de l’année](annee.md#le-bilan-de-l-annee).

## Noter les frais
Dans la partie `Frais`, clique sur `Ajouter`. Écris quoi, le montant, la date et la sorte. Le bouton `Ajouter une photo ou un fichier` garde la facture avec la ligne.

![La partie Frais du studio](images/bien-frais.webp)

1. Le total par sorte de frais, du plus gros au plus petit.
2. Une ligne : le nom, la sorte et la date.
3. L’icône photo ouvre la facture jointe.
4. Le crayon modifie ou supprime la ligne.

Les sortes proposées sont Notaire, Agence, Travaux, Meubles, Crédit, Copropriété, Taxe foncière, Impôts, Assurance et Autre. Elles servent à ranger : le calcul du rendement est le même pour toutes.

## Les dossiers de location
Une personne veut louer ce logement ? Clique sur `Nouveau dossier` dans la partie `Dossiers de location`. Aurum donne la liste des papiers à réunir : tu coches, et tu ranges les fichiers à côté. Les `Diagnostics du logement` se déplient au même endroit, avec leur date de fin. Tout est expliqué dans [le dossier d’un futur locataire](dossier.md).

## Photos, documents et contacts
- `Photos` : clique sur `Ajouter` ou glisse tes images dans la partie. Ouvre une photo pour la supprimer ou cliquer sur `Mettre en bannière`.
- `Coffre-fort` : l’acte d’achat, les factures, les autres papiers. Ceux rangés avec un dossier ou un diagnostic restent dans `Dossiers de location`. Ces fichiers ne sont **pas chiffrés**, comme expliqué dans [Le coffre-fort](coffre-fort.md).
- `Rappels` : révision de la chaudière, date à ne pas rater. Voir [les rappels](rappels.md).
- `Contacts` : plombier, syndic, notaire, assurance. Un clic sur un téléphone ou un mail le copie. Ici, le crayon permet de `Retirer de ce bien`, pas de supprimer : la personne reste dans la page [Contacts](contacts.md).

Les photos prises pendant un état des lieux restent dans cet état des lieux. Elles ne se mélangent pas à la galerie.

## Vendre le bien
Quand le bien est vendu, ne supprime pas la fiche : tu perdrais son histoire. Seuls ses contacts resteraient. Clique sur `Noter la vente` dans la partie `Rendement`.

1. Dans `Prix reçu`, note le prix de vente.
2. Dans `Vendu le`, choisis la date : à partir de ce jour, le bien sort de ton patrimoine et les loyers ne sont plus attendus.

Le titre devient alors `Rendement final`. Ajoute les frais de vente et l’impôt dans `Frais` pour qu’il soit juste. L’argent reçu n’est pas ajouté à un compte tout seul : il apparaîtra avec le prochain solde que tu notes dans [Comptes](comptes.md). Une erreur ? Clique sur `Modifier la vente`, puis `Annuler la vente`.

## En résumé
- Le nom suffit pour créer un bien, mais le prix d’achat est nécessaire au rendement.
- Coût total : le prix plus tous les frais. Patrimoine : la valeur moins le crédit restant.
- Le rendement part de −100 % et remonte à chaque loyer. C’est normal.
- Du crédit, note les intérêts et l’assurance dans les frais, pas toute la mensualité.
- Un bien vendu se note comme vendu. Il ne se supprime pas.
