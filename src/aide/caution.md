# Rendre la caution

Combien rendre, combien garder, et avant quand ? Aurum part de l’état des lieux de sortie et fait le calcul avec toi, ligne par ligne.

## À qui est cet argent ?

La **caution**, que la loi appelle **dépôt de garantie**, est une somme versée au début du bail. Elle appartient toujours au locataire : tu la gardes au cas où. À la fin, tu rends tout, sauf ce que tu peux **justifier**.

Pour une résidence principale, elle ne dépasse pas un mois de loyer sans les charges dans un logement vide, et deux mois dans un meublé.

| Tu peux retenir | Tu ne peux pas retenir |
|---|---|
| Des loyers ou des charges pas payés | L’usure normale |
| La réparation d’une dégradation | Un défaut déjà noté à l’entrée |
| Un objet ou une clé qui manque | Une somme ronde sans preuve |
| Une autre somme due, si tu as la facture ou un devis | Le prix du neuf pour une vieille chose |

> [!IMPORTANT]
> Chaque somme a besoin d’une preuve : les deux états des lieux, des photos, et un devis ou une facture.

## Pourquoi l’âge compte

La peinture du salon a 4 ans. Le locataire l’a tachée. Doit-il payer une peinture neuve ? Non : même sans tache, elle aurait vieilli. Cette usure due au temps s’appelle la **vétusté**.

Aurum compte donc une part qui baisse avec l’âge. Il compare le temps déjà passé à la **durée de vie**, c’est-à-dire le nombre d’années qu’une chose est censée durer.

```schema
calcul
Devis du peintre | 700 €
Âge de la peinture à la sortie | 4 ans
Durée de vie choisie | 7 ans
Part déjà usée : 4 ÷ 7 | 57 %
Part qui reste : 1 − 4 ÷ 7 | 43 %
Le locataire paie : 700 × 3 ÷ 7 | 300 €
```

Aurum affiche 43 %, mais calcule avec le chiffre exact, au jour près. C’est pour cela que le résultat est 300 € et non 301 €.

Avec la même peinture vieille de 8 ans, la part tombe à zéro. Aurum écrit alors « trop vieux, rien à retenir ».

## Ouvrir l’estimation

Ouvre l’[état des lieux de sortie](sortie.md), puis touche `Estimer ce qu’il faut rendre de la caution`. Le bouton n’existe que pour une sortie.

![La page de la caution](images/caution-page.webp)

1. **Les quatre chiffres** : la caution versée, ce que tu penses retenir, ce qu’il faut rendre, et la date limite.
2. `Copier le détail` prépare le texte pour le locataire. Il apparaît dès qu’une ligne est comptée.
3. **Le crayon** : note le prix d’une ligne.
4. `Autre chose` ajoute ce qui n’est pas dans la liste, comme une facture de nettoyage, si tu peux la justifier.
5. `Ajouter les loyers en retard` apparaît si le [suivi des loyers](loyers.md) en trouve pour ce bail.

Aurum remplit la liste seul, avec tout ce qui a baissé depuis l’entrée. **Mais une ligne sans prix ne compte pas.** Ici, les quelques traces dans la chambre sont de l’usure : on laisse la ligne vide, et rien n’est retenu.

Si la caution versée affiche un tiret, elle n’est pas notée dans le bail : touche `Ouvrir le bail`. Si Aurum dit que le calcul est provisoire, il reste des choses à remplir dans l’état des lieux.

## Remplir une ligne

![Le détail d’une retenue](images/caution-retenue.webp)

1. **Prix du devis ou de la facture** : le prix entier. Ne retire pas l’âge toi-même, Aurum le fait.
2. **Neuf ou refait le** : la date de la dernière peinture, de la pose ou de l’achat. Si l’élément était « Neuf » à l’entrée, Aurum propose la date de l’entrée. Corrige-la si tu connais la vraie.
3. **Durée de vie, en années** : Aurum propose 7 ans pour les murs, plafonds et moquettes, 10 ans pour un sol sans précision, 20 ans pour un parquet ou du carrelage. Pour le reste, la case est vide et c’est à toi de choisir.
4. **Ne pas compter l’âge** : le locataire paie tout. À garder pour de rares cas, car c’est facile à contester.
5. **Remarque** : le numéro du devis, le nom de l’artisan.

Pour une clé ou un ajout avec `Autre chose`, Aurum demande seulement le prix : il est compté en entier, sans l’âge.

> [!NOTE]
> Ces durées sont des repères, pas des règles : aucune n’est imposée par la loi. Si une **grille de vétusté** est jointe à ton bail, c’est elle qu’il faut suivre. Si elle calcule autrement qu’Aurum, fais son calcul, écris le montant final comme prix et coche `Ne pas compter l’âge`.

La caution ne compte ni dans le rendement, ni dans [le bilan de l’année](annee.md#le-bilan-de-l-annee) : cet argent n’est pas à toi.

## Avec un loyer en retard

Touche `Ajouter les loyers en retard` : la somme devient une ligne, comptée en entier. Dans l’exemple :

```schema
calcul
Caution versée | 700 €
Peinture du salon | − 300 €
Une clé | − 25 €
Loyer en retard | − 120 €
À rendre | 255 €
```

Aurum prend le montant du retard à cet instant, puis ne le change plus. Si le locataire paie ensuite, corrige ou enlève la ligne. Et si les retenues dépassent la caution, Aurum écrit combien il manque : cette somme se réclame à part, voir [Les retards](retards.md).

## Avant quand la rendre

```schema
choix
La sortie est-elle conforme à l’entrée ?
Oui, rien n’a changé | Un mois au plus
Non, il y a des différences | Deux mois au plus
```

Le délai de la loi part du jour où les **clés sont rendues**. Aurum, lui, compte depuis la date de l’état des lieux. C’est le même jour si tu suis le conseil de [Préparer un état des lieux](preparer.md). Sinon, refais le compte.

Aurum affiche deux mois dès qu’il trouve une différence, même une simple usure que tu ne comptes pas. Si tu ne retiens rien, n’attends pas : rends la caution dans le mois.

**En cas de retard**, tu dois en plus 10 % du loyer sans charges pour chaque mois commencé. Avec un loyer de 700 € sans les charges, c’est 70 € par mois. Cette pénalité n’est pas due si le retard vient de ce que le locataire ne t’a pas donné sa nouvelle adresse.

> [!NOTE]
> Dans un immeuble en copropriété, tu peux garder jusqu’à 20 % de la caution en attendant les comptes de l’année, si c’est justifié. Aurum ne calcule pas cette part : note-toi un rappel pour la rendre ensuite, car les [échéances d’Aurum](annee.md#ce-qu-aurum-te-rappelle) ne la comptent pas.

## Prévenir le locataire

Touche `Copier le détail`, puis colle le texte dans un mail ou une lettre. Il ressemble à ceci :

```
Dépôt de garantie, 4 quai du Port, 00000 Exempleville
Sortie du 27 décembre 2026

Dépôt versé : 700,00 €
- Clés et badges, Porte d’entrée : 25,00 €
- Salon, Murs : 300,00 € (devis 700,00 €, 4 ans d’usage sur 7 ans)
Total retenu : 325,00 €
Reste à rendre : 375,00 €
```

Joins les devis et les factures : ils ne sont pas dans le texte copié. Aurum ne fait ni l’envoi ni le virement, c’est toi qui t’en charges.

Le locataire n’est pas d’accord ? Relis [la partie sur le désaccord](sortie.md#si-vous-n-etes-pas-d-accord) : la conciliation est gratuite.

## En résumé

- La caution appartient au locataire. Tu ne gardes que ce que tu prouves.
- La part à payer baisse avec l’âge, jusqu’à zéro.
- Une ligne sans prix ne compte pas : laisse vide ce qui est de l’usure.
- Un mois si tout est conforme, deux sinon, à partir de la remise des clés.
- Le résultat d’Aurum est une estimation, pas un barème officiel.

## Sources

Ces règles concernent une résidence principale louée en France, en 2026. Elles peuvent changer.

- [Le dépôt de garantie, service-public.gouv.fr](https://www.service-public.gouv.fr/particuliers/vosdroits/F31269)
- [Article 22 de la loi du 6 juillet 1989](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000028806696/)
- [La vétusté, article 4 du décret du 30 mars 2016](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000032324427)
- [Rendre le dépôt de garantie, par l’ANIL](https://www.anil.org/parole-expert-logement-location-restitution-depot-garantie/)
