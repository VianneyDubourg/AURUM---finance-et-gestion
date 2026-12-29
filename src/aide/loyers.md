# Le loyer, du virement au « Payé »
Ce qui se passe vraiment quand le loyer est payé, comment Aurum le retrouve dans ton relevé de banque, et comment le noter à la main.

Nous sommes le 3 du mois. Camille fait un virement pour payer son loyer. Dans Aurum, rien ne bouge. Est-ce normal ? Oui, et ce chapitre t’explique pourquoi.

## L’argent va à ta banque, pas dans Aurum
Le loyer arrive sur ton compte en banque. Aurum n’est relié à aucune banque : il ne voit pas ton compte, ne reçoit pas d’argent et ne peut pas en réclamer.

Tu as deux façons de lui dire que le loyer est arrivé : importer ton relevé, ou l’écrire toi-même.

```schema
flux
Ton locataire paie | L’argent arrive sur ton compte en banque.
Tu importes ton relevé | Aurum lit le fichier sur ton ordinateur.
Aurum propose | « Ce virement ressemble au loyer. »
Tu confirmes | Le mois passe à « Payé ».
```

> [!IMPORTANT]
> Aurum n’inscrit jamais un loyer sans ton accord. Tant que tu n’as pas confirmé, le mois n’est pas payé pour lui.

## Avant de commencer : un bail bien rempli
Pour reconnaître un loyer, Aurum compare le relevé au bail. Vérifie quatre choses dans la fiche du bien :
- le **nom du locataire**, écrit comme à la banque ;
- le **loyer** et les **charges** (les dépenses du logement que le locataire rembourse) ;
- le **début du bail** ;
- le **jour limite de paiement**, par exemple le 5. S’il est vide, le mois entier est laissé pour payer.

Tout cela se remplit dans [Ton locataire et son bail](locataire.md).

## Importer le relevé
Un relevé est le fichier que ta banque te laisse télécharger, avec la liste des opérations. [Le chapitre sur les relevés](releves.md) montre comment l’obtenir.

1. Ouvre [Comptes](aurum:comptes) et clique sur `Importer un relevé`.
2. Choisis le fichier. Une fenêtre montre ce qu’il contient.
3. Vérifie, puis clique sur `Importer`.

![La fenêtre d’import annonce qu’elle a vu des virements qui ressemblent à un loyer](images/loyers-import.webp)

1. Le compte où ranger ce relevé. Prends bien celui qui reçoit le loyer.
2. Le solde au dernier jour du fichier.
3. Aurum a trouvé des virements qui ressemblent à un loyer.
4. Rien n’est enregistré avant ce clic.

## Comment Aurum reconnaît un loyer
Il ne regarde que l’argent qui **entre**, dans la même monnaie que le bien, à des dates proches du bail : à partir de 45 jours avant son début et jusqu’à 120 jours après sa fin. Ensuite, il cherche des indices.

| Indice | Exemple |
|---|---|
| Le nom | « VIR INST DE CAMILLE DURAND » contient le prénom et le nom du bail. |
| Un nom déjà confirmé | Un parent paie à sa place : tu l’as confirmé une fois, il est reconnu ensuite. |
| Le montant exact | Le virement est égal à ce qui reste dû, ou au loyer avec ou sans charges. |
| La CAF ou la MSA (la CAF du monde agricole) | Un virement plus petit que le loyer, qui peut être l’aide au logement. |

Un seul indice peut suffire. C’est pour cela qu’Aurum te demande toujours ton avis : un ami peut te rembourser exactement le montant du loyer.

Si le mois est payé en plusieurs fois, les virements **s’additionnent**. L’aide de la CAF, quand elle t’est versée directement, est rangée d’abord dans le mois d’avant, car elle arrive en général le mois suivant. Un virement reçu à partir du 20 peut être rangé dans le mois qui vient, si le mois en cours est déjà payé.

> [!NOTE]
> D’un virement qui ressemble à un loyer, Aurum garde la date, le montant, le compte et le nom de la personne. Il ne garde ni le numéro de compte, ni la référence.

## Confirmer les paiements trouvés
Juste après l’import, cette fenêtre s’ouvre. Ici, Camille a payé en deux fois : 400 €, puis 160 €.

![Deux virements trouvés, qui complètent le même mois](images/loyers-confirmer.webp)

1. Le montant, la date et le nom lu dans le relevé.
2. Le loyer proposé. Ouvre la liste si ce virement est pour un autre mois ou un autre locataire.
3. Ce que cela change : ici, il restera 160 € à payer.
4. `Confirmer` note seulement ce virement.
5. `Ce n’est pas un loyer` le met de côté : il ne sera plus proposé.
6. `Tout confirmer` note toute la liste d’un coup. Si un dépôt de garantie possible est dans la liste, le bouton dit `Confirmer les … loyers sûrs` et le laisse de côté.

Tu hésites ? Clique sur `Plus tard`. Dans la fiche du bien, le bouton `Confirmer un paiement trouvé` rouvrira cette fenêtre.

> [!WARNING]
> Quand un virement ressemble au **dépôt de garantie** (la somme gardée jusqu’au départ, souvent appelée caution), Aurum le dit en rouge et ne le met pas dans la confirmation groupée. Ce n’est pas un loyer : il faudra le rendre. Clique sur `Ce n’est pas un loyer`. S’il est arrivé avec le premier loyer dans un seul virement, note ensuite le loyer à la main.

Aurum retient le nom de la personne qui a payé, pour reconnaître le virement suivant. Si un nom est faux, clique sur le crayon du locataire et efface-le dans `Reconnu dans tes relevés sous le nom`.

Un clic de trop ? Un petit message propose `Annuler` pendant quelques secondes. Tu retrouves aussi tes derniers changements dans [Réglages](aurum:reglages).

## Lire la liste des mois
Ouvre ton bien dans [Immobilier](aurum:immobilier) et descends à la partie **Loyers**.

![La partie Loyers : un mois payé à moitié, les autres en entier](images/loyers-mois.webp)

1. Un virement trouvé attend ta réponse.
2. Le nom du mois est un bouton : il ouvre le détail de ce mois.
3. L’état du mois.
4. Le `+` ajoute un paiement à ce mois.
5. La petite feuille prépare la [quittance ou le reçu](quittances.md).
6. `Recette` note n’importe quel argent reçu pour ce bien.

| État | Ce que cela veut dire |
|---|---|
| **À venir** | Rien n’est noté, mais la date limite n’est pas passée. |
| **Partiel** | Une partie est notée, il reste encore du temps. |
| **Partiel, en retard** | Une partie est notée, la date limite est passée. |
| **En retard** | Rien n’est noté et la date limite est passée. |
| **Payé** | Tout ce qui était attendu est noté, ou même plus. |
| **Sans loyer** | Tu as dit qu’aucun loyer n’était attendu ce mois-là. |

« En retard » veut dire « pas noté dans Aurum ». L’argent est peut-être déjà à la banque : importe ton relevé avant de t’inquiéter. La suite est dans [Un loyer qui n’arrive pas](retards.md).

## Écrire un loyer à la main
C’est utile pour un chèque, des espèces, ou si tu n’importes pas de relevé.

1. Dans la liste des mois, clique sur le `+` du mois payé.
2. Corrige le montant et la date.
3. Clique sur `Enregistrer`.

![Ajouter un paiement à la main](images/loyers-main.webp)

1. Le mois payé.
2. Le nom de la ligne. Une aide de la CAF se choisit dans la liste proposée.
3. Aurum écrit ce qui reste à payer. Change-le si tu as reçu moins.
4. Le jour où l’argent est arrivé, jamais dans le futur.

Plusieurs mois à rattraper ? Le bouton bleu `Noter le loyer…` ou `Noter … loyers` les montre tous. Coche seulement ce que tu as vraiment reçu.

Tu importes ensuite le relevé ? Aurum ne propose pas le même montant une deuxième fois s’il est daté à dix jours près. Si un doute reste, il écrit que le paiement est noté à la main et trouvé dans un relevé : à toi de supprimer la note en trop.

## Les cas particuliers
### Une partie seulement est payée
Note le vrai montant reçu. Le mois devient « Partiel » et Aurum calcule le reste :

```schema
calcul
Loyer du mois, charges comprises | 560 €
Premier virement | − 400 €
Reste à payer | 160 €
```

Le deuxième paiement s’ajoute de la même façon. Ne change pas le loyer attendu pour faire disparaître le reste : la dette disparaîtrait aussi.

### Un mois à un autre montant
Pour un loyer réduit après une panne, ou une arrivée en milieu de mois, clique sur le nom du mois.

![Le détail d’un mois](images/loyers-montant.webp)

1. Les paiements déjà notés. Le crayon les corrige ou les supprime.
2. Ajouter un autre paiement.
3. Le loyer attendu, hors charges, pour ce mois seulement.
4. Les charges de ce mois.

Pour un mois commencé ou fini en cours de route, un lien `Calculer au prorata` apparaît : il compte seulement les jours loués. Si aucun paiement n’est noté, tu peux aussi cocher `Pas de loyer attendu ce mois-ci` pour un loyer offert. Un impayé, lui, ne se coche pas : il reste dû.

Si le loyer change pour de bon, modifie plutôt [le bail](locataire.md).

### Un loyer payé d’avance
Clique sur `Recette`, puis choisis le mois suivant dans `Pour`. Pour plusieurs mois, note-les l’un après l’autre : le suivant apparaît à chaque fois, jusqu’à un an d’avance. Dans la fenêtre de confirmation, choisis de la même façon le mois suivant dans la liste.

## En résumé
- L’argent va à ta banque. Aurum l’apprend par ton relevé ou par toi.
- Aurum propose, tu confirmes : rien n’est noté tout seul.
- Le nom, le montant, les dates et la CAF l’aident à reconnaître un loyer.
- Plusieurs paiements s’additionnent jusqu’à « Payé ».
- « En retard » veut d’abord dire « pas encore noté ».
