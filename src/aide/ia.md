# Se faire aider par une IA
La page Accès IA te permet de confier la saisie à une IA, comme ChatGPT ou Claude. Elle écrit des commandes, tu les colles, Aurum les vérifie, et toi tu décides.

Tu as dix dépenses à noter, écrites en vrac dans un message. Les saisir une par une prend du temps. Une **IA conversationnelle**, c’est un site où tu écris une demande et qui te répond en texte. Elle peut transformer ton vrac en lignes qu’Aurum comprend.

## Comment ça marche

Aurum ne parle à aucune IA. Il n’envoie rien tout seul. C’est toi qui copies d’un côté et qui colles de l’autre.

```schema
flux
Tu copies | le guide et l’état, depuis Aurum
L’IA écrit | des commandes, une par ligne
Tu vérifies | Aurum relit sans rien changer
Tu appliques | tout est noté d’un coup
```

Tu n’es pas obligé d’utiliser cette page. Tu peux noter les mêmes choses avec les boutons, à la main.

## La page

Elle est en bas du menu, ou [ici](aurum:ia).

![La page Accès IA](images/ia-page.webp)

1. **Copier le guide et l’état pour une IA** : copie tout ce que l’IA doit savoir.
2. **État actuel** : tes données, écrites en texte.
3. **Commandes** : l’endroit où tu colles la réponse de l’IA.
4. **Vérifier** : Aurum relit, sans rien changer.
5. **Appliquer** : Aurum note tout. Ce bouton s’allume après une vérification sans erreur.

Dessous, « Mode d’emploi » liste toutes les commandes possibles, et « Derniers changements » permet d’annuler.

## Avant de copier : ce que tu envoies

> [!WARNING]
> Le bouton copie **tout ton état** : tes comptes et leurs soldes, tes biens et leurs adresses, le nom, le mail et le téléphone de tes contacts, et la liste des papiers de chaque dossier de location. Les fichiers, eux, ne sont pas copiés. En le collant dans une IA en ligne, tu l’envoies à l’entreprise qui la fait marcher.

Tu as deux autres façons de faire :

- coller seulement le « Mode d’emploi », puis écrire toi-même le nom du compte ou du bien concerné ;
- coller l’état dans un document, enlever ce qui ne sert pas, puis copier le reste.

Dans tous les cas, n’écris jamais à une IA :

- ton mot de passe Aurum ou ta clé de secours ;
- un code de banque, un numéro de carte ou un IBAN ;
- la clé d’un portefeuille de cryptomonnaies ;
- une pièce d’identité ou un dossier de locataire.

## Un exemple du début à la fin

Alex veut noter trois choses : le nouveau solde du compte courant, l’assurance du studio, et une tâche pour son voyage.

### 1. Demander

Alex clique sur `Copier le guide et l’état pour une IA`. Aurum répond « Copié. Colle-le dans ta conversation avec l’IA. » Alex colle, puis ajoute sa demande avec des mots simples :

> [!TIP]
> Mon compte courant N26 est à 2612,80. J’ai payé l’assurance du Studio des Roses 126,40 le 18 novembre. Ajoute au voyage au Japon : acheter un adaptateur de prise.

L’IA répond par des commandes, avec une chose par ligne et une barre entre chaque information :

```
solde | N26 | Compte courant | 2612,80
frais | Studio des Roses | Assurance du logement | 126,40 | 2026-11-18 | assurance
tache | Voyage au Japon | Acheter un adaptateur de prise | a faire
```

### 2. Vérifier

Alex colle ces lignes dans « Commandes » et clique sur `Vérifier`.

![Une erreur, trouvée avant d’être enregistrée](images/ia-erreur.webp)

1. **Vérifier** : à cliquer après chaque correction.
2. **La ligne en erreur**, avec la raison. Ici, le bien s’appelle « Studio des Lilas », pas « Studio des Roses ».

Aucune ligne n’est enregistrée tant qu’il reste une erreur, même les bonnes. Alex corrige le nom et vérifie encore. Pour une longue réponse, tu peux aussi copier le message d’erreur et le donner à l’IA : elle corrigera ses lignes.

### 3. Relire, puis appliquer

![Trois lignes justes, prêtes à être appliquées](images/ia-verifie.webp)

1. **Appliquer** est maintenant allumé.
2. **Le résultat, ligne par ligne.** Pour un solde, Aurum rappelle l’ancien montant.

Relis les montants et les dates. Aurum voit qu’un nom n’existe pas, mais il ne peut pas deviner qu’une dépense était de 126,40 et non de 162,40. Clique ensuite sur `Appliquer`.

Au clavier, `Ctrl+Entrée` vérifie, et une deuxième fois applique.

### 4. Annuler si besoin

Le message qui s’affiche a un bouton `Annuler`. Plus tard, passe par « Derniers changements ».

![Les derniers changements, avec les commandes en premier](images/ia-annuler.webp)

1. **Annuler** : enlève d’un coup toutes les lignes appliquées ensemble.

Si une des choses a été modifiée depuis, Aurum refuse et te demande d’annuler d’abord le changement le plus récent.

## Contacts, dossiers et révision

Quatre commandes concernent la location. L’IA les connaît par le guide.

| Commande | Ce qu’elle note |
|---|---|
| `contact` | Une personne, avec ou sans bien. |
| `dossier` | Une personne qui veut louer un bien, et sa garantie. Son contact est créé s’il n’existe pas. |
| `papier` | Un papier reçu, sa date, ou « pas concerné ». |
| `revision` | Si le bail prévoit une révision du loyer, avec le dernier indice et son trimestre. |

Par exemple :

```
contact | | Claude Bernin | Notaire | 00 00 00 00 03
dossier | Appartement du Port | Lou Petit | visale
papier | Appartement du Port | Lou Petit | identite
```

Dans la première ligne, le bien est vide : ce notaire n’est relié à aucun logement. `papier` coche seulement la ligne. Le fichier, lui, se range dans [le dossier](dossier.md).

> [!IMPORTANT]
> Ne laisse pas l’IA inventer la date d’un diagnostic ou un indice IRL. Recopie-les du document. La commande `revision` ne change pas le loyer : pour cela, utilise `Calculer le loyer`, expliqué dans [l’année d’un bailleur](annee.md#le-noter-dans-aurum).

`supprimer` avec `dossier` garde le contact. Un dossier qui contient des fichiers se supprime seulement depuis sa page.

## Donner un relevé en PDF

Aurum lit les relevés en CSV, en OFX ou en Excel, pas en PDF. Si ta banque ne donne qu’un PDF, une IA peut le recopier en commandes. Elle écrit le compte, les dates, le solde de début, chaque opération et le solde de fin.

Aurum refait alors l’addition. S’il manque un centime, tout est refusé : « Le compte n’y est pas », avec l’écart. Une ligne oubliée ne passe donc pas inaperçue.

> [!NOTE]
> Un relevé contient beaucoup de choses privées. Si ta banque propose un autre format, préfère-le : voir [les relevés](releves.md). Rien ne sort alors de ton ordinateur.

## Ce que cette page ne fait pas

- Ajouter une photo ou un document.
- Fabriquer une quittance, un bilan, le PDF d’un bail ou le PDF d’un état des lieux.
- Calculer un nouveau loyer avec l’IRL.
- Envoyer un message à un locataire.
- Confirmer un loyer trouvé dans un relevé : ce choix reste le tien.
- Répondre à ta place : si une demande est floue, l’IA peut se tromper.

> [!WARNING]
> N’applique pas deux fois la même réponse. Certaines commandes, comme `achat`, compteraient double.

Quelques conseils pour de bonnes réponses : donne les montants complets, écris les dates avec l’année, et demande peu de choses à la fois. Un nombre comme « 11,240 » est refusé, car on peut le lire de deux façons.

## Et les droits ?

La page n’apparaît que si ton accès le permet, et elle suit tes droits. Quelqu’un qui peut seulement voir les comptes ne peut pas les changer par des commandes. Le réglage est dans [partager](partager.md).

## En résumé

- Aurum n’envoie rien : tu copies et tu colles toi-même.
- Le bouton copie toutes tes données. Réfléchis avant de les coller en ligne.
- `Vérifier` ne change rien. `Appliquer` note tout, ou rien s’il y a une erreur.
- Relis toujours les montants et les dates.
- `Annuler` enlève tout ce qui a été appliqué ensemble.
