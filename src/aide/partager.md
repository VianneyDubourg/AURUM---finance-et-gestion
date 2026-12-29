# Partager Aurum avec quelqu’un
Tu peux donner un accès à une autre personne, avec son mot de passe et ses droits. Tu verras aussi les limites de ce partage, et quand il vaut mieux deux fichiers séparés.

Trois situations reviennent souvent. Une personne t’aide pour les comptes et doit tout voir sans rien changer. Tu gères un appartement avec quelqu’un, qui n’a pas à connaître tes économies. Ou bien un proche prend le relais pendant ton absence. Aurum ne répond pas de la même façon aux trois.

## Quel partage choisir ?

```schema
choix
Que doit faire cette personne ?
Lire ou tenir tes comptes | un accès dans ton fichier, avec le bon rôle
S’occuper d’un seul de tes biens | un accès limité à ce bien, si tu lui fais confiance
Gérer ses propres biens | son propre Aurum, avec son propre fichier
Ne rien voir du reste, c’est important | son propre Aurum aussi, c’est la seule vraie séparation
```

## Ce qu’est un accès

Un **accès**, c’est un nom, un mot de passe et des droits. Tout le monde ouvre le même fichier, mais Aurum ne montre pas la même chose à chacun. Seul un administrateur peut les gérer, dans Réglages, `Accès`.

![La liste des accès, dans les Réglages](images/partager-liste.webp)

1. **Nouvel accès** : pour ajouter quelqu’un.
2. **Chaque personne**, avec son rôle et ce qu’elle peut voir.
3. **Le crayon** : pour changer ses droits, son mot de passe, ou supprimer son accès.

## Créer un accès

1. Ouvre [les Réglages](aurum:reglages), puis `Accès`.
2. Clique sur `Nouvel accès`.
3. Remplis la boîte et clique sur `Enregistrer`.

![Un accès pour Inès, avec le rôle Comptable](images/partager-nouveau.webp)

1. **Nom** : il s’affichera à l’ouverture d’Aurum.
2. **Rôle** : il coche les droits à ta place.
3. **Mot de passe** : au moins 4 caractères, mais prends-en un vrai.
4. **Les droits**, page par page : `Rien`, `Voir` ou `Voir et modifier`.

### Les rôles, un par un

| Rôle | Ce que la personne peut faire |
|---|---|
| Administrateur | Tout, y compris gérer les accès, les sauvegardes et la clé de secours. |
| Comptable | Voir le tableau de bord, les comptes, les projets et l’immobilier. Ne rien changer. |
| IA | Voir le tableau de bord, modifier le reste et utiliser la page Accès IA. |
| Lecture seule | Voir le tableau de bord et les comptes, rien d’autre. |
| Certains biens seulement | Voir ou modifier les biens que tu coches. Ni comptes, ni total, ni projets. |
| Sur mesure | Ce que tu coches toi-même. Aurum passe à ce rôle dès que tu changes une case. |

Une page à `Rien` disparaît du menu de cette personne.

> [!NOTE]
> Donne le moins possible au début. Tu pourras toujours ajouter un droit plus tard avec le crayon.

## Limiter à certains biens

Avec le rôle `Certains biens seulement`, la grille est remplacée par la liste de tes biens.

![Sami ne verra que l’Appartement du Port](images/partager-biens.webp)

1. **Le rôle** `Certains biens seulement`.
2. **Ses biens** : coche ceux que la personne doit voir.
3. **Ses droits** : `Voir et modifier` ou `Voir seulement`.

Voici ce que Sami trouve ensuite en ouvrant Aurum.

![Aurum vu par Sami](images/partager-vue.webp)

1. **Le menu** n’a ni tableau de bord, ni comptes, ni projets. Dans `Contacts`, Sami voit seulement les gens de ses biens.
2. **Un seul bien**, celui que tu as coché.

Les échéances s’affichent en haut de la fiche du bien, car Sami n’a pas de tableau de bord. Les dossiers de location et les bilans suivent la même règle : seulement ceux de ses biens. Avec `Voir et modifier`, le message du bilan s’affiche aussi chez Sami. Chaque personne coche sa propre case `Ne plus afficher ce message`.

Tes [contacts](contacts.md) sans bien restent cachés. Si le numéro du plombier doit servir à Sami, relie-le à son bien.

Si Sami ajoute un bien, il rejoint sa liste, et toi tu le vois aussi. En revanche, Sami ne peut pas importer de relevé bancaire : les loyers se notent à la main, comme dans [recevoir un loyer](loyers.md).

## Lui donner le fichier

Créer l’accès ne suffit pas : la personne doit aussi avoir ton fichier sur son ordinateur. Le plus simple est un dossier Nextcloud partagé.

1. Partage avec elle le dossier où se trouve ton fichier Aurum. Pour le trouver : Réglages, `Fichier`, `Ouvrir le dossier`.
2. Elle installe Nextcloud et attend que le dossier soit téléchargé.
3. Elle installe Aurum et clique sur `J’ai déjà un fichier Aurum`.
4. Elle choisit ton fichier.
5. Elle choisit son nom, puis écrit son mot de passe.

![L’écran d’ouverture, quand il y a plusieurs accès](images/partager-porte.webp)

1. **Qui es-tu ?** Chacun choisit son nom.
2. **Le mot de passe** de cet accès.

Une fois dedans, elle peut choisir son propre mot de passe : Réglages, `Général`, `Changer mon mot de passe`. Donne-lui le premier de vive voix ou par téléphone, pas dans le dossier partagé.

Vous pouvez travailler chacun de votre côté. Aurum réunit les changements, comme expliqué dans [la sécurité](securite.md).

## Les limites à connaître

Les droits valent **dans Aurum**. Ils évitent les erreurs et la curiosité, mais ce ne sont pas des murs.

- **Les documents se lisent sans mot de passe.** Les photos, baux, quittances et papiers des locataires, pièces d’identité comprises, sont dans le dossier partagé. Quelqu’un qui l’ouvre avec Windows les voit tous, même avec un accès limité.
- **Les noms des accès sont visibles** à l’écran d’ouverture.
- **Une copie reste une copie.** Si tu supprimes un accès, la personne ne peut plus ouvrir ton fichier à jour. Une ancienne copie, avec son ancien mot de passe, s’ouvre toujours.
- **Un même contenu chiffré.** Chaque mot de passe ouvre le même fichier, et c’est Aurum qui cache le reste. Une personne très technique et mal intentionnée pourrait contourner cet affichage.

> [!IMPORTANT]
> Donne ton fichier seulement à des gens de confiance. S’il y a un doute, chacun son fichier.

Pour arrêter un partage, fais les deux : supprime l’accès dans Aurum **et** arrête le partage du dossier dans Nextcloud.

## Ou chacun son Aurum

Un ami veut gérer ses propres locations ? Il installe Aurum chez lui, clique sur `Commencer` et crée son fichier. Vos données ne se croisent jamais. Il n’y a ni dossier partagé, ni droits à régler. Le chapitre [bien démarrer](demarrer.md) suffit pour l’aider.

## Passer le relais : la liste

Quelqu’un s’occupe de tes biens pendant deux mois ? Avant de partir :

- [ ] Créer son accès, avec `Voir et modifier` sur les biens concernés
- [ ] Partager le dossier, puis vérifier avec la personne qu’elle arrive à ouvrir Aurum
- [ ] Mettre à jour les loyers et confirmer les paiements trouvés
- [ ] Remplir les contacts de chaque bien : plombier, syndic, voisin qui a les clés
- [ ] Ranger dans [le dossier du locataire](dossier.md) le bail, l’assurance et les diagnostics
- [ ] Regarder les échéances des prochains mois, et dire qui s’en occupe
- [ ] Dire sur quel compte arrive chaque loyer, et qui le vérifie
- [ ] Noter dans la description du bien ce qui ne s’invente pas : code de la porte, vanne d’eau
- [ ] Lui montrer cette documentation, et [les loyers](loyers.md) en premier

Garde ta clé de secours pour toi : elle donne tous les droits.

Au retour, regarde Réglages, `Fichier`, « Derniers changements ». Chaque ligne dit qui a fait quoi, et quand.

## En résumé

- Un accès, c’est un nom, un mot de passe et des droits dans ton fichier.
- Le rôle `Certains biens seulement` cache tes comptes et tes autres biens.
- Les documents du dossier partagé restent lisibles par tous ceux qui ont le dossier.
- Pour une vraie séparation, chacun installe Aurum avec son propre fichier.
- Pour arrêter : supprime l’accès et arrête le partage du dossier.
