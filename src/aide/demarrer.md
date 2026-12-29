# Installer Aurum et créer ton fichier
Ce qu’Aurum fait et ne fait pas, comment l’installer sur Windows, et comment créer le fichier qui gardera tout.

Tu as deux comptes en banque, un livret, peut-être un studio loué. Pour savoir où tu en es, il faut ouvrir trois applications et un tableur. Aurum rassemble tout au même endroit : ton argent, tes projets, tes logements et leurs papiers.

## Ce qu’Aurum est, et ce qu’il n’est pas
Aurum est un carnet, rangé dans un fichier qui t’appartient. Tu y notes, ou tu y importes, ce qui se passe à ta banque et dans tes logements. Il fait les additions, les courbes et les rappels.

| Aurum fait | Aurum ne fait pas |
| --- | --- |
| Additionner tes comptes, même en plusieurs monnaies | Se connecter à ta banque |
| Lire un relevé que tu as téléchargé | Faire un virement ou encaisser un loyer |
| Reconnaître un loyer dans ce relevé | Envoyer un message à ta place |
| Garder tes documents et tes états des lieux | Garder ton fichier chez une entreprise |

Aurum n’utilise Internet que pour trois choses : le cours des monnaies et des cryptos, le logo d’une banque si tu le demandes, et ses propres mises à jour. Pour les cours, il demande le prix d’une monnaie, jamais pour quel montant.

## Installer sur Windows
Aurum fonctionne sur un ordinateur ou une tablette **Windows**. Il ne s’installe pas sur un iPad ni sur une tablette Android.

1. Ouvre [la dernière version d’Aurum](https://github.com/VianneyDubourg/AURUM---finance-et-gestion/releases/latest) sur GitHub, le site où il est publié. Pas besoin de compte.
2. Sous « Assets » (les fichiers), télécharge le fichier qui commence par `Aurum-Installation` et finit par `.exe`. Laisse les autres fichiers : ils servent au logiciel.
3. Ouvre le fichier téléchargé. Aurum s’installe tout seul, sans demander le mot de passe administrateur, et pose une icône **Aurum**.

### « Windows a protégé votre ordinateur »
Windows affiche ce message bleu quand il ne connaît pas l’auteur d’un programme. L’installeur d’Aurum n’a pas de signature numérique, une sorte de carte d’identité payante pour les logiciels. Le message est donc normal ici.

```schema
choix
D’où vient le fichier ?
De la page officielle d’Aurum | Clique sur « Informations complémentaires », puis « Exécuter quand même »
D’un mail, d’un autre site, tu ne sais pas | N’ouvre pas le fichier et supprime-le
```

> [!WARNING]
> Sur certains ordinateurs Windows 11, une protection nommée « Contrôle intelligent des applications » peut bloquer tout à fait un programme non signé, sans bouton pour continuer. Dans ce cas, demande de l’aide avant de couper cette protection.

## Créer ton fichier
![Le premier écran d’Aurum](images/demarrer-bienvenue.webp)

1. `Commencer` : c’est ta première fois.
2. `J’ai déjà un fichier Aurum` : tu changes d’ordinateur, ou quelqu’un partage son fichier avec toi.

Clique sur `Commencer`. Windows te demande un dossier : c’est là que vivra ton fichier.

### Quel dossier choisir ?
Un disque dur peut tomber en panne. Le plus sûr est un dossier **synchronisé**, c’est-à-dire recopié automatiquement ailleurs par un service comme Nextcloud. Si Aurum trouve Nextcloud sur l’ordinateur, il ouvre directement ce dossier. Crée dedans un dossier « Aurum » et choisis-le.

```schema
choix
As-tu Nextcloud, ou un autre dossier synchronisé, sur cet ordinateur ?
Oui | Choisis un dossier dedans : tu auras une copie ailleurs, et tes autres ordinateurs pourront l’ouvrir
Non | Choisis Documents, puis copie de temps en temps le dossier entier sur une clé USB
```

Si le dossier contient déjà un fichier Aurum, il est ouvert, pas écrasé. Pour changer de dossier plus tard, va dans [les Réglages](tour.md#reglages-l-onglet-fichier).

### Remplir la page
![La création du fichier](images/demarrer-creation.webp)

1. Le dossier choisi. Pour en changer, clique sur `Retour`.
2. `Ton prénom` : il s’affiche à l’ouverture et à côté de tes changements.
3. `Mot de passe`, puis `Encore une fois` : au moins 4 caractères. Prends-en bien plus, par exemple quatre mots sans rapport entre eux.
4. `Monnaie principale` : celle de ton total et de tes courbes.
5. `Deuxième monnaie` : affichée à côté du total. Les deux se changent plus tard.
6. `Créer mon fichier`.

Deux choses naissent dans le dossier : le fichier `Aurum.aurum`, puis, au premier document ajouté, un dossier `Aurum documents`. Ne les renomme pas et garde-les ensemble.

> [!WARNING]
> Le fichier `Aurum.aurum` est **chiffré** : sans mot de passe, il est illisible. Le dossier des documents, lui, ne l’est pas. Une personne qui ouvre ce dossier peut lire tes PDF et voir tes photos. Plus de détails dans [La sécurité](securite.md).

## Noter la clé de secours
Juste après, Aurum montre une clé, une seule fois.

![La clé de secours, ici un exemple](images/demarrer-cle.webp)

1. La clé : cinq groupes de cinq caractères.
2. `Copier la clé` : pour la coller dans un gestionnaire de mots de passe.
3. `Je l’ai notée` : la fenêtre ne se ferme pas autrement.

Écris-la sur papier et range-la ailleurs que près de l’ordinateur. Personne n’a de double, pas même la personne qui a créé Aurum.

> [!IMPORTANT]
> Sans mot de passe **et** sans clé, ton fichier est perdu. Avec l’un des deux, tu peux toujours l’ouvrir.

## Ouvrir Aurum les fois suivantes
![L’écran de verrouillage](images/demarrer-verrou.webp)

1. Ton mot de passe.
2. `Ouvrir`. Après cinq erreurs, il faut attendre dix secondes.
3. `Mot de passe oublié` : tape ta clé de secours, choisis un nouveau mot de passe, puis `Ouvrir mon fichier`.
4. `Autre fichier` : pour ouvrir un fichier rangé ailleurs.

### Sur un deuxième ordinateur
1. Installe Nextcloud et attends que le dossier « Aurum » soit arrivé.
2. Installe Aurum, puis clique sur `J’ai déjà un fichier Aurum`.
3. Choisis ce dossier et tape ton mot de passe.

Aurum regarde régulièrement si le fichier a changé. Si les deux ordinateurs l’ont modifié chacun de leur côté, il réunit les deux versions et te le dit.

## Les mises à jour
Aurum cherche une nouvelle version à l’ouverture, puis toutes les six heures. Il te prévient : le bouton `Mettre à jour` est en bas des [Réglages](aurum:reglages). Pour ne plus y penser, active `Mises à jour automatiques` au même endroit, sur chaque ordinateur. Une mise à jour ne touche pas à ton fichier. Désinstaller Aurum non plus.

## En résumé
- Aurum est un carnet : il ne se connecte pas à ta banque et ne déplace pas d’argent.
- Télécharge seulement le `.exe` de la page officielle. Le message bleu de Windows est alors attendu.
- Mets ton fichier dans un dossier synchronisé si tu en as un.
- Note ta clé de secours sur papier : c’est le seul secours si tu oublies ton mot de passe.

La suite : [le tour de la fenêtre](tour.md).
