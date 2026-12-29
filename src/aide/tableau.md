# Lire le tableau de bord
Comprendre chaque chiffre de la première page : le total, le patrimoine, la variation, la courbe et l’estimation.

Tu ouvres Aurum et tu vois « 13 240 € », puis « 118 240 € », puis « + 3 390 € ». Trois chiffres différents, tous justes. Ils ne répondent pas à la même question.

| Question | Où regarder |
| --- | --- |
| Combien ai-je sur mes comptes ? | Total |
| Combien vaut tout ce que je possède ? | Patrimoine |
| Est-ce que ça monte ou ça descend ? | La variation et la courbe |
| Où j’en serai dans trois mois ? | « Si ça continue comme ça » |

## La page, morceau par morceau
[Ouvrir le tableau de bord](aurum:tableau)

![Le tableau de bord d’Alex](images/tableau-page.webp)

1. `Total` : la somme de tes comptes ouverts, convertie dans ta monnaie principale.
2. Le même total dans ta deuxième monnaie.
3. `Mettre à jour un solde` : le raccourci pour noter un montant sans chercher le compte.
4. `Patrimoine` : les comptes, plus l’immobilier.
5. Les loyers en retard. Chaque ligne dit qui, combien, depuis quand, et propose la prochaine action. Voir [Les retards](retards.md).
6. Les échéances : fin de bail, loyer à réviser, assurance à redemander, diagnostic à refaire. `C’est vu` enlève la ligne. Voir [ce qu’Aurum te rappelle](annee.md#ce-qu-aurum-te-rappelle). Tes [rappels](rappels.md) s’y ajoutent.
7. La variation, avec le choix de la période.
8. La courbe de tes comptes. L’immobilier n’y est pas.
9. L’estimation à trois mois.

En dessous, tes banques et leurs comptes. Clique sur un compte pour ouvrir [sa page](comptes.md#la-page-d-un-compte).

Les parties qui ne te concernent pas ne s’affichent pas. Sans logement, par exemple, il n’y a ni patrimoine, ni retard, ni échéance. Aurum montre les trois échéances les plus proches, et `Voir les … autres` ouvre la suite.

## Total et patrimoine : la différence
Le **total** est l’argent de tes comptes. Le **patrimoine** y ajoute tes biens immobiliers, une fois la banque remboursée.

```schema
calcul
Tes comptes | 13 240 €
Valeur des biens, moins les crédits restants | + 105 000 €
Patrimoine | 118 240 €
```

Pour chaque bien, Aurum prend la valeur d’aujourd’hui, enlève le crédit restant, puis garde ta part. Sans valeur notée, il prend le prix d’achat. Un bien vendu ne compte plus : l’argent de la vente doit apparaître sur un de tes comptes.

> [!IMPORTANT]
> Le patrimoine dépend de la valeur que **tu** as écrite dans [la fiche du bien](bien.md). Aurum ne connaît pas le marché. Une estimation trop optimiste donne un patrimoine trop optimiste.

## Mettre à jour un solde
![La fenêtre Mettre à jour un solde](images/tableau-solde.webp)

1. `Compte` : choisis lequel.
2. `Nouveau solde` : en gris, le dernier montant connu.
3. `Date` : aujourd’hui, ou le jour où tu as lu ce solde.

Appuie sur `Entrée` ou clique sur `Enregistrer`. Le total et la courbe changent aussitôt. Pour plusieurs mois d’un coup, [importe un relevé](releves.md).

## La variation
« + 3 390 € depuis le début, sur tes comptes » compare le total d’aujourd’hui à celui du début de la période. Tu peux choisir `3 mois`, `6 mois`, `1 an` ou `Tout`. Une période n’apparaît que si ton historique est plus long qu’elle.

Deux choses à savoir :

- **Un compte que tu ajoutes ne compte pas comme un gain.** Si tu notes aujourd’hui un vieux livret de 5 000 €, tu n’as pas gagné 5 000 €. Aurum retire cette arrivée du calcul, même si la courbe fait un saut.
- **Le cours des monnaies compte.** Si tu as des dollars et que le dollar baisse, ta variation baisse, même sans dépense.

La variation ne dit pas d’où vient l’argent. Un salaire, un cadeau et un placement réussi se ressemblent tous. Pour séparer les intérêts d’un livret, regarde [sa page](releves.md#les-interets-separes-de-tes-versements).

## Se déplacer dans la courbe
Passe la souris sur la courbe : la date et le montant s’affichent. Pour regarder une période de près, utilise la molette ou les boutons.

![Les boutons de la courbe, une fois agrandie](images/tableau-courbe.webp)

1. `Revenir` : retrouve la courbe entière. Un double clic fait pareil.
2. Le bouton moins : élargit la période.
3. Le bouton plus : agrandit.

Une fois la courbe agrandie, fais-la glisser avec la souris pour aller vers le passé ou l’avenir.

> [!NOTE]
> La courbe est faite des soldes connus. Entre deux soldes, Aurum ne sait pas ce qui s’est passé. Avec un solde par mois, elle est grossière. Avec des relevés importés, elle montre chaque jour qui a bougé.

## « Si ça continue comme ça »
Sur l’image, Aurum annonce 15 069 € le 29 mars 2027, « entre 14 526 € et 15 591 € ». Ce n’est pas une promesse. Voici comment il trouve ce chiffre :

```schema
flux
Tes six derniers mois | Aurum regarde chaque semaine
Le rythme habituel | ni la meilleure, ni la pire
Trois mois de plus | au même rythme
Une fourchette | parce que rien n’est sûr
```

Un gros mouvement isolé, comme l’achat d’une voiture, change très peu ce rythme. Aurum ne connaît pas non plus tes projets : si tu pars en voyage dans un mois, l’estimation ne le sait pas.

Pour l’afficher, il faut au moins trente jours d’historique et trois dates différentes où tes soldes ont été mis à jour. Au début, il est donc normal de ne rien voir.

> [!TIP]
> Alex met de côté environ 600 € par mois. En trois mois, cela ferait à peu près 1 800 € de plus. L’estimation annonce à peu près la même hausse : elle suit bien son rythme.

## Un message sur les cours
Pour additionner des euros et des dollars, il faut un cours. Aurum va le chercher sur Internet. Si tu travailles sans connexion, il garde le dernier cours connu et te prévient quand il date de plus de deux jours. Connecte-toi, puis clique sur `Réessayer`. Si un cours manque tout à fait, Aurum le dit aussi : ton total est alors incomplet.

## En résumé
- Le total, c’est tes comptes. Le patrimoine y ajoute l’immobilier, crédits déduits.
- Un compte ajouté n’est pas un gain. Un cours qui bouge, si.
- La courbe est aussi précise que les soldes que tu lui donnes.
- L’estimation prolonge ton rythme habituel. Elle ne connaît pas tes projets.

Pour préparer une dépense à venir, passe aux [projets](projets.md).
