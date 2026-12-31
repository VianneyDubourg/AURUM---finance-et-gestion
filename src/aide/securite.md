# Protéger et sauvegarder tes données
Tu apprends ici où vivent tes données, ce qui les protège, et comment revenir en arrière. La liste à la fin résume ce qu’il faut faire une fois.

Aurum connaît tes soldes, tes loyers et le nom de tes locataires. Deux questions se posent donc. Quelqu’un d’autre peut-il les lire ? Et si ton ordinateur tombe en panne, que reste-t-il ?

## Tout tient dans un fichier

Tes données sont dans un seul fichier, « Aurum.aurum ». Il est là où tu l’as rangé au premier jour. Aurum n’a pas de compte en ligne et n’envoie pas tes montants quelque part.

Ce fichier est **chiffré**. Cela veut dire que son contenu est mélangé à l’aide d’une clé secrète. Sans la clé, il ne ressemble à rien. Ton mot de passe sert à retrouver cette clé.

```schema
flux
Ton mot de passe | tu l’écris à l’ouverture
Il libère la clé | rangée dans le fichier, sous cadenas
La clé déchiffre | tes comptes redeviennent lisibles
Tu verrouilles | Aurum oublie la clé
```

> [!IMPORTANT]
> Les documents et les photos ne sont pas chiffrés. Ils sont dans un dossier, à côté du fichier. Cela vaut aussi pour les papiers d’un [dossier de location](dossier.md) : pièce d’identité, bulletins de salaire. Supprime ceux dont tu n’as plus besoin. Voir [le coffre-fort](coffre-fort.md).

Quand tu quittes ton bureau, clique sur `Verrouiller` ou fais `Ctrl+L`. Aurum ne se verrouille pas tout seul après un moment.

### Ce qui passe par Internet

Aurum va chercher les taux de change, les logos des banques et ses propres mises à jour. Il demande par exemple « combien vaut l’euro en dollar australien ». Il n’envoie ni tes montants, ni tes noms.

## La clé de secours

Si tu oublies ton mot de passe, personne ne peut te le redonner. La **clé de secours** est ta seule deuxième chance. Aurum te la montre à la création du fichier.

![La clé de secours, montrée une seule fois](images/securite-cle.webp)

1. **La clé** : cinq groupes de cinq caractères.
2. **Copier la clé** : pratique pour un gestionnaire de mots de passe.
3. **Je l’ai notée** : à cliquer seulement quand c’est vrai. Elle ne sera plus affichée.

Écris-la sur papier et range-la ailleurs que près de l’ordinateur. Ne la mets pas dans le dossier de ton fichier : ce serait laisser la clé sur la porte.

Perdue ? Tant que tu ouvres Aurum, va dans Réglages, `Fichier`, `Créer une nouvelle clé`. L’ancienne ne marche plus sur ton fichier actuel.

> [!WARNING]
> Mot de passe et clé de secours perdus tous les deux : le fichier est illisible pour toujours. Il n’y a pas de porte cachée.

## Windows Hello

Windows Hello, c’est l’ouverture avec ton visage, ton empreinte ou ton code Windows. Si ton ordinateur le permet, tu trouves `Activer` dans Réglages, `Général`.

C’est réglé pour cet ordinateur et pour ton accès seulement. Ton mot de passe marche toujours, alors ne l’oublie pas : tu en auras besoin sur un autre ordinateur.

## Les sauvegardes de chaque jour

Aurum garde une copie de ton fichier par jour, pendant 30 jours, sur ton ordinateur. Tu n’as rien à faire.

![L’onglet Fichier des Réglages](images/securite-fichier.webp)

1. **Ouvrir le dossier** : pour voir ton fichier dans Windows.
2. **Choisir un autre dossier** : pour déplacer le fichier et ses documents.
3. **Revenir à cette date** : pour reprendre la copie choisie à gauche.
4. **Créer une nouvelle clé** : si tu as perdu l’ancienne.

### Revenir à une date

1. Ouvre [les Réglages](aurum:reglages), puis `Fichier`.
2. Choisis une date sous « Sauvegardes ».
3. Clique sur `Revenir à cette date`, puis confirme.

Tes comptes, projets et biens reprennent leur état de ce jour-là. Tout ce que tu as noté depuis disparaît de l’écran. Tu peux annuler. Les documents et les accès, eux, ne changent pas.

Pour une petite erreur, il y a plus doux : la liste « Derniers changements », dans le même onglet. Chaque ligne a son bouton `Annuler`.

> [!NOTE]
> Ces copies sont sur le même ordinateur. Elles réparent une erreur, pas un vol ni une panne de disque. Et elles ne contiennent pas les documents.

## Une copie ailleurs : Nextcloud

Nextcloud est un dossier de ton ordinateur, recopié sur un serveur en ligne. Si tu ranges ton fichier dedans, tu le retrouves même si l’ordinateur est cassé. Pour le déplacer, clique sur `Choisir un autre dossier`. Les documents suivent. Une copie de l’ancien fichier reste sur place, marquée « (déplacé) ».

En bas du menu, Aurum te dit où en est l’envoi.

![Le bas du menu, avec un fichier bien envoyé](images/securite-nuage.webp)

1. **Verrouiller** : ferme ton fichier sans fermer Aurum.
2. **L’état de l’envoi.** Laisse la souris dessus pour lire l’explication.

| Tu lis | Ce que ça veut dire |
|---|---|
| À jour | Ton fichier est bien sur Nextcloud. |
| Envoi en cours | Attends un peu avant d’éteindre. |
| Pas envoyé | Tes changements sont ici, mais pas encore en ligne. Vérifie Internet, et que Nextcloud est ouvert. |
| Erreur d’envoi | Nextcloud signale un problème. Ouvre-le pour voir le détail. |
| Enregistré | Le fichier est sur cet ordinateur. Il n’est pas dans un dossier Nextcloud. |

Avec Google Drive, Aurum fonctionne aussi, mais il ne sait pas suivre l’envoi : tu lis simplement `Enregistré`.

## Plusieurs ordinateurs

Sur le deuxième ordinateur, installe Nextcloud et attends que le dossier soit téléchargé. Installe ensuite Aurum, clique sur `J’ai déjà un fichier Aurum` et choisis ton fichier.

Si les deux sont ouverts en même temps, Aurum relit le fichier régulièrement et réunit les changements. Tu lis alors « Aurum a été mis à jour depuis un autre ordinateur. »

Et si vous changez la même chose des deux côtés ? Le changement le plus récent gagne. Pour un point important, Aurum le dit : « À vérifier », avec la valeur gardée et l’autre. Un coup d’œil suffit.

> [!NOTE]
> Avant de changer d’ordinateur, attends de lire `À jour` en bas du menu.

## Les mises à jour

Aurum cherche lui-même une nouvelle version, au démarrage puis plusieurs fois par jour. S’il y en a une, un message le dit, et un point apparaît à côté de `Réglages`. Rien ne s’installe sans toi, sauf si tu actives `Mises à jour automatiques` dans les [Réglages](aurum:reglages).

![Le bas des Réglages, quand une version est prête](images/securite-maj.webp)

1. **Mettre à jour** : Aurum télécharge, enregistre, s’installe et se rouvre.
2. **Nouveautés** : ce qui a changé, version par version.

**Mises à jour automatiques** : Aurum télécharge la nouvelle version pendant que tu travailles, puis l’installe quand tu le fermes. Attends une minute avant de le rouvrir. Ce réglage vaut pour un seul ordinateur : active-le sur chacun.

Tes données ne bougent pas. Avec plusieurs ordinateurs, mets-les tous à jour : une vieille version peut refuser un fichier ouvert par une plus récente. Le cas est traité dans [que faire si](pannes.md).

## Ta liste, une fois pour toutes

- [ ] Un vrai mot de passe, que tu n’utilises pas ailleurs
- [ ] La clé de secours sur papier, loin de l’ordinateur
- [ ] Le fichier dans un dossier Nextcloud, ou une copie régulière sur un disque
- [ ] Le dossier des documents copié avec lui
- [ ] Les dossiers des personnes non retenues supprimés, puis la corbeille vidée

## Les yeux indiscrets

À chaque ouverture, tes montants sont cachés par des points. L’œil, dans le menu, les montre ou les cache. Tu préfères les voir tout de suite ? Change-le dans [Réglages](aurum:reglages). Les champs que tu remplis, tes fichiers et tes PDF gardent toujours les vrais chiffres.

## En résumé

- Ton fichier Aurum est chiffré, tes documents ne le sont pas.
- Mot de passe perdu : la clé de secours. Les deux perdus : plus rien à faire.
- Une copie par jour est gardée 30 jours, sur cet ordinateur.
- Pour une panne ou un vol, il faut une copie ailleurs, comme Nextcloud.
- Les mises à jour te sont proposées, tu décides quand les installer.
