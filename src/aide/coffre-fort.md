# Le coffre-fort : tous tes documents
Le coffre-fort rassemble les photos et les papiers de tous tes biens et projets. Tu apprends ici à retrouver un document, à en ajouter un et à savoir où il se trouve sur ton ordinateur.

Imagine : ton assurance te demande la facture de la peinture, faite il y a deux ans. Elle est dans un mail, dans un tiroir ou sur ton téléphone ? Si tu l’as rangée dans Aurum, tu ouvres le coffre-fort, tu écris « peinture » et elle est là.

## D’où viennent les documents ?

Tu n’as pas besoin de ranger deux fois. Le coffre-fort montre ce qui a déjà été ajouté ailleurs dans Aurum.

```schema
flux
Tu ajoutes | une photo, une facture, un bail
Aurum copie | le fichier va dans son dossier
Il le relie | à un bien ou à un projet
Tu le retrouves | sur la fiche et dans le coffre-fort
```

Tu y trouves donc :

- les photos et les documents des fiches de tes biens et de tes projets ;
- les factures jointes à un frais ;
- les photos prises pendant un état des lieux, et son PDF ;
- les fichiers rangés dans un [dossier de location](dossier.md) ou avec un diagnostic ;
- les quittances et les reçus faits par Aurum ;
- le [bilan de chaque année](annee.md#le-bilan-de-l-annee), un PDF par bien ;
- le [bail à imprimer](bail.md), avant sa signature.

> [!NOTE]
> Tes relevés bancaires n’y sont pas. Quand tu en importes un, Aurum le lit, note ce qu’il faut (les soldes et les paiements qui ressemblent à un loyer), puis l’oublie. Le fichier d’origine reste là où tu l’avais, sans copie dans le coffre-fort. Tout est expliqué dans [les relevés](releves.md).

## Lire la page

Clique sur `Coffre-fort` dans le menu, ou [ouvre-le d’ici](aurum:coffre).

![La page Coffre-fort, triée du plus récent au plus ancien](images/coffre-fort-page.webp)

1. **La recherche.** Elle trie pendant que tu écris.
2. **Les sortes.** Le petit nombre dit combien il y en a. Seules les sortes que tu possèdes sont affichées.
3. **Le bien ou le projet.** Choisis-en un pour ne voir que ses documents.
4. **L’ordre** : `Plus récents`, `Plus anciens`, `Par nom` ou `Plus lourds`.
5. **Le document.** Clique dessus pour le voir.
6. **Sa fiche.** Clique sur le nom du bien pour y aller.

Que se passe-t-il au clic ? Une photo s’ouvre en grand dans Aurum. Un PDF s’ouvre dans ton logiciel habituel. Si le type de fichier n’est pas connu, Aurum te le montre dans son dossier.

Les sortes possibles sont `Tout`, `Photos`, `Factures`, `Quittances`, `États des lieux`, `Dossiers de location`, `Bilans` et `Autres documents`. `Dossiers de location` réunit les papiers d’un locataire et les diagnostics. `Factures` réunit les fichiers joints à un frais. Une facture ajoutée sans frais est donc dans `Autres documents`.

Aurum affiche 60 documents à la fois. S’il en reste, un bouton `Voir la suite` apparaît en bas.

## Chercher

Tu peux chercher par nom, mais aussi par bien, par pièce, par frais, par mois, ou par le nom de la personne pour un dossier de location. Les accents et les majuscules ne comptent pas.

![La recherche « peinture » ne laisse qu’une facture](images/coffre-fort-recherche.webp)

Si tu écris plusieurs mots, le document doit tous les avoir. Par exemple :

| Tu écris | Tu trouves |
|---|---|
| peinture | la facture reliée au frais « Peinture du salon » |
| lilas séjour | les photos du séjour, au Studio des Lilas |
| lilas décembre | ce qui est daté de décembre, pour ce studio |

Aurum cherche dans le nom et le rangement, pas dans le texte des PDF. Un nom clair vaut donc mieux que « scan0042 ». Si rien ne correspond, `Tout afficher` enlève la recherche et les filtres.

## Ajouter un document

1. Clique sur `Ajouter un document`.
2. Choisis le bien ou le projet.
3. Clique sur `Choisir les fichiers` et prends-en un ou plusieurs.

![La boîte qui demande où ranger le document](images/coffre-fort-ajouter.webp)

Tu peux aussi **glisser** : prends le fichier dans un dossier Windows, garde le bouton de la souris appuyé, et lâche-le sur la page. Aurum demande où le ranger, puis tu cliques sur `Ranger`.

Un document appartient toujours à un bien ou à un projet. Si tu n’en as pas encore, crée d’abord [ton bien](bien.md) ou [ton projet](projets.md). Un fichier peut peser jusqu’à 200 Mo, et un dossier entier est refusé.

> [!NOTE]
> Pour un papier du locataire ou un diagnostic, passe par le trombone dans [son dossier](dossier.md) : la ligne se coche en même temps.
>
> Pour une facture, passe plutôt par le frais : sur la fiche du bien, `Ajouter` dans « Frais », puis `Ajouter une photo ou un fichier`. Elle sera reliée à la dépense, avec son montant.

## Corriger un nom ou une date

Aurum donne au document la date du jour où tu l’ajoutes. Pour une facture d’il y a six mois, corrige-la : elle sera au bon endroit dans la liste.

![La boîte ouverte par le crayon](images/coffre-fort-modifier.webp)

1. **Nom** : celui affiché dans Aurum. Le fichier sur ton disque garde le sien.
2. **Date** : celle du document, pour le retrouver au bon mois.
3. **Mettre à la corbeille** : Aurum demande un deuxième clic, `Confirmer`.

Tu ne peux pas changer ici le bien, ni le frais auquel une facture est reliée. Si tu t’es trompé de bien, mets le document à la corbeille et ajoute-le au bon endroit.

> [!WARNING]
> `Ctrl+Z` ne ramène pas un document supprimé. Il est dans la corbeille de Windows : restaure-le, puis ajoute-le de nouveau dans Aurum.

### Pourquoi certains n’ont pas de crayon

Les photos d’un état des lieux, son PDF, les quittances et les bilans d’Aurum n’ont pas de crayon : ils se gèrent là où ils ont été faits. Un bilan se refait depuis la partie `Rendement` du bien. Une quittance se refait depuis [les quittances](quittances.md). Pour une photo, ouvre l’état des lieux ; s’il est terminé, il faut d’abord le rouvrir.

## Où sont vraiment les fichiers ?

Aurum fait une **copie**. L’original reste où il était, et tu peux le garder ou l’effacer. Les copies vont dans un dossier, juste à côté de ton fichier Aurum. S’il s’appelle « Aurum.aurum », le dossier s’appelle « Aurum documents », avec un dossier par bien ou projet.

Pour le voir : Réglages, `Fichier`, `Ouvrir le dossier`.

> [!IMPORTANT]
> Ces documents ne sont pas chiffrés. Tes comptes et tes loyers sont illisibles sans mot de passe, mais une photo, un bail ou la pièce d’identité d’un locataire s’ouvre par n’importe qui ayant accès au dossier. Supprime les dossiers des personnes que tu n’as pas retenues. Fais-y attention si tu [partages ton fichier](partager.md).

Ne renomme pas et ne déplace pas ces copies à la main : Aurum ne les retrouverait plus. Et les sauvegardes de chaque jour ne contiennent pas les documents. Range donc le tout dans un dossier Nextcloud, ou copie-le de temps en temps sur un disque. Voir [la sécurité](securite.md).

## En résumé

- Le coffre-fort montre tout ce que tu as ajouté à un bien ou à un projet, sauf les relevés bancaires, qui ne sont pas gardés.
- Cherche par nom, bien, pièce, frais ou mois.
- Ajoute avec le bouton ou en glissant le fichier. Aurum en fait une copie.
- Le crayon change le nom et la date. Ce qu’Aurum a fabriqué n’a pas de crayon.
- Les documents sont à côté de ton fichier Aurum, et ils ne sont pas chiffrés.
