# Les comptes
Ajouter tes comptes, tenir leurs soldes à jour, corriger une erreur, et fermer un compte sans perdre son histoire.

Alex a un compte courant chez N26, un livret chez Revolut et des parts sur Bricks. Pour savoir combien cela fait en tout, il faudrait additionner trois écrans. Dans Aurum, chaque compte garde son **solde**, c’est-à-dire l’argent qu’il contient à une date donnée, et l’addition se fait seule.

## La page Comptes
[Ouvrir Comptes](aurum:comptes)

![Les comptes, rangés par banque](images/comptes-page.webp)

1. `Rechercher` : tape le nom d’une banque ou d’un compte.
2. `Importer un relevé` : remplit les soldes à partir d’un fichier de ta banque. C’est [le chapitre suivant](releves.md).
3. `Ajouter un compte`.
4. Le crayon change le nom, le logo ou la couleur de la banque.
5. Chaque ligne est un compte. Clique dessus pour ouvrir sa page.

Un compte dans une autre monnaie, comme le Compte Australie, est montré deux fois : dans sa monnaie, puis converti dans la tienne au cours du jour.

## Ajouter un compte
Clique sur `Ajouter un compte` et commence à taper le nom de la banque.

![Aurum propose les banques qu’il connaît](images/comptes-banque.webp)

Aurum connaît plus de 250 banques et sites de placement. La tienne n’y est pas ? Écris son nom quand même.

![La fenêtre Ajouter un compte](images/comptes-ajouter.webp)

1. `Banque`.
2. `Nom du compte` : par exemple « Livret d’épargne ». Une banque ne peut pas avoir deux comptes du même nom.
3. `Type` : compte courant, épargne, placement, crypto ou autre.
4. `Monnaie` : elle ne change plus une fois qu’un solde est noté.
5. `Solde` : ce que tu lis sur le site de ta banque.
6. `Date de ce solde` : aujourd’hui, ou une date passée.
7. `Rémunération par an (%)` : le taux d’un livret. Il sert seulement à dessiner la suite de la courbe.
8. `Argent mis` : ce que tu as versé en tout sur un placement. Aurum calcule alors ton gain ou ta perte.
9. La case `Cet argent vient d’un autre compte déjà dans Aurum`, expliquée juste après.

Termine avec `Enregistrer`.

> [!NOTE]
> Tu peux écrire « 1 250,40 » ou « 1250.40 ». Si une écriture peut se lire de deux façons, comme « 1,250 », Aurum te demande de préciser.

### À quoi sert la case « Cet argent vient d’un autre compte » ?
Tu ouvres un livret et tu y mets 1 000 € pris sur ton compte courant. Ta richesse n’a pas changé. Mais pour Aurum, un compte arrive avec 1 000 €, et plus tard le compte courant baissera de 1 000 €. Sans la case, le tableau de bord afficherait une perte qui n’existe pas.

```schema
choix
Le solde de l’autre compte, dans Aurum, a-t-il déjà baissé ?
Non, il doit encore baisser | Coche la case
Oui, il est déjà à jour | Ne coche rien
L’argent vient d’ailleurs | Ne coche rien
```

## La page d’un compte
![La page d’un livret](images/comptes-fiche.webp)

1. Le dernier solde connu. Sa date est écrite sous le nom du compte.
2. Le crayon `Mettre à jour` : pour noter un nouveau solde ou modifier le compte.
3. `Si rien ne change` : ce que donnera le compte dans six mois avec le seul taux que tu as noté, sans nouveau versement.
4. `Importer un relevé` directement dans ce compte.
5. Le crayon d’un solde ancien, pour le corriger.

La ligne pleine est le passé. Les pointillés sont une estimation.

### Noter un nouveau solde
1. Lis le solde sur le site de ta banque.
2. Clique sur le crayon rond, à côté du montant.
3. Écris le nouveau solde, vérifie la date, puis valide.

Un solde ne remplace pas les précédents : il s’ajoute à la liste. Si tu notes deux soldes le même jour, le dernier gagne.

> [!IMPORTANT]
> Aurum n’ajoute **jamais** d’intérêts à ton solde tout seul. Le taux de 2,5 % sert à l’estimation. Les vrais intérêts entrent quand tu notes le nouveau solde, ou quand tu [importes le relevé](releves.md#les-interets-separes-de-tes-versements).

### Corriger ou supprimer un solde
Tu as tapé 86 000 € à la place de 8 600 € ? Clique sur le petit crayon à côté de ce solde.

![Corriger un solde](images/comptes-corriger.webp)

Change le montant et enregistre, ou utilise `Supprimer` pour retirer ce solde de la liste. La courbe se redessine aussitôt. Un message permet d’[annuler](tour.md#annuler-une-erreur).

## Le cas des cryptos
Pour un compte de type Crypto, choisis la crypto comme monnaie et note la **quantité** : « 0,05 » bitcoin, par exemple. Aurum cherche le cours et affiche la valeur dans ta monnaie. La valeur bouge donc chaque jour, même si tu ne touches à rien. Il n’y a pas de taux de rémunération pour ces comptes.

## Fermer ou supprimer
Tu as clôturé un livret à la banque. Ne le supprime pas dans Aurum : tu perdrais aussi son passé.

1. Ouvre la page du compte et clique sur le crayon rond.
2. Clique sur `Fermer ou supprimer`, puis `Continuer`.
3. Choisis ce que tu veux.

| Choix | Ce qui se passe |
| --- | --- |
| Fermer | Le compte sort du total à la date choisie. Ses anciens soldes et sa courbe restent. |
| Supprimer | Le compte et tous ses soldes disparaissent, comme s’il n’avait jamais existé. |

Supprime seulement un compte créé par erreur. Un compte fermé se cache en bas de la page Comptes : clique sur `Afficher le compte fermé`, ouvre-le, puis `Rouvrir` si besoin.

## Le nom et le logo d’une banque
Le crayon à côté du nom d’une banque ouvre sa fenêtre. Tu peux y changer le nom, la couleur et le logo : `Choisir une image` sur ton ordinateur, `Prendre le logo du site` si tu as noté l’adresse de la banque, ou `Sans logo` pour garder ses initiales. Une banque ne se supprime que quand elle n’a plus de compte.

## En résumé
- Un compte, c’est une liste de soldes datés. Seul le plus récent entre dans ton total.
- Un nouveau solde s’ajoute aux autres. Une faute se corrige avec le petit crayon.
- Le taux dessine l’avenir, il ne crée pas d’argent.
- Un compte clôturé se ferme. On ne supprime que les erreurs.
- Noter les soldes à la main marche très bien, mais [importer un relevé](releves.md) va plus vite et en dit plus.
