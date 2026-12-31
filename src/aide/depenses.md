# Où part mon argent
Tes dépenses du mois, rangées par catégorie, à partir de tes relevés. Pour voir ce qui pèse vraiment, sans rien taper.

Tu as l’impression de dépenser trop en restaurants ? Ouvre la page [Dépenses](aurum:argent) : tu vois le total du mois, la part de chaque catégorie, et si c’est plus ou moins que d’habitude.

## Pour commencer
Il faut au moins un relevé. [Importe-le](releves.md) comme d’habitude, ou [relie ta banque](banques.md).

> [!NOTE]
> Tu as déjà importé tes relevés avant cette page ? Aurum n’avait gardé que les soldes. Importe les mêmes fichiers encore une fois : les soldes ne bougent pas, et rien n’est compté deux fois.

Un relevé en PDF ne se lit pas. Prends le CSV, l’OFX, le QIF ou l’Excel de ta banque.

## Lire la page
![La page Où part mon argent](images/depenses-page.webp)

1. Les flèches : changer de mois.
2. La comparaison avec la moyenne des trois mois d’avant, arrêtée au même jour. Il faut au moins deux mois complets. Un compte ajouté depuis peu n’est pas dans la comparaison, et c’est écrit.
3. Un mois d’un coup d’œil : clique sur sa barre pour l’ouvrir.
4. Une catégorie : un clic montre ses opérations.

En bas de la page, les comptes utilisés. Un compte sans relevé n’est pas compté, et c’est écrit.

## Corriger une catégorie
Clique sur le crayon d’une opération, puis choisis la catégorie.

- `Toutes les opérations` : Aurum s’en souvient pour ce commerçant, maintenant et plus tard.
- `Seulement celle-ci` : une exception, par exemple un cadeau acheté au supermarché.

`À classer` réunit ce qu’Aurum n’a pas reconnu. Il ne devine pas : c’est toi qui choisis, une seule fois par commerçant.

## Ce qui n’est pas une dépense
Ces lignes sont montrées à part, en dessous :

- **Entre mes comptes** : le même montant sort d’un compte et entre dans un autre, à quatre jours près. Il faut le relevé des deux comptes. Un loyer, une facture ou un prélèvement reste toujours une dépense.
- **Épargne et placements** : ce que tu envoies vers un livret, des cryptos ou de l’immobilier participatif.
- **Argent reçu** : salaire, loyers, virements.

Un remboursement se retire de sa catégorie.

## Ce qu’Aurum garde
Pour chaque opération : la date, le montant et le nom, sans numéro de compte ni de carte. C’est dans ton fichier chiffré. Un accès qui ne voit pas les comptes ne voit pas cette page.

## En résumé
- Importe tes relevés, la page se remplit seule.
- Classe une fois un commerçant inconnu.
- L’argent qui passe entre tes comptes n’est pas une dépense.
