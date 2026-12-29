# Que faire si…
Un message inquiétant, un fichier introuvable, une bêtise ? Trouve ta situation dans la liste. Tes données sont presque toujours récupérables.

Le premier réflexe : ne supprime rien, et ne recrée pas un fichier par-dessus l’ancien. Lis le message en entier, puis cherche-le ici. Chaque partie donne la phrase exacte d’Aurum.

```schema
choix
Que se passe-t-il ?
Aurum ne s’ouvre pas | mot de passe, fichier introuvable, abîmé ou trop récent
J’ai fait une erreur | mauvais import, suppression
Une photo ne passe pas | caméra, iPhone, PDF
Deux ordinateurs ne sont pas d’accord | synchronisation, version
```

## J’ai oublié mon mot de passe

**Aurum dit :** Ce n’est pas le bon mot de passe.

Vérifie d’abord la touche Majuscule et, s’il y a plusieurs accès, le nom choisi. Après plusieurs erreurs, tu peux lire « Trop d’essais. Attends quelques secondes. » Attends dix secondes et recommence.

Si rien n’y fait, clique sur `Mot de passe oublié`.

![L’écran pour repartir avec la clé de secours](images/pannes-oubli.webp)

1. **La clé de secours**, notée à la création du fichier.
2. **Un nouveau mot de passe**, d’au moins 4 caractères.

Si tu lis « Cette clé n’ouvre pas ce fichier. », relis-la caractère par caractère. Une clé plus récente l’a peut-être remplacée.

La clé rend l’accès d’un administrateur. Si tu as un accès plus limité, demande plutôt à l’administrateur : il te donne un nouveau mot de passe dans Réglages, `Accès`.

Sans mot de passe et sans clé, personne ne peut ouvrir le fichier. S’il reste un ordinateur où Windows Hello est activé, ouvre Aurum avec, puis va dans Réglages, `Fichier`, `Créer une nouvelle clé`. Elle te permettra ensuite de passer par `Mot de passe oublié`.

## Aurum ne trouve plus mon fichier

**Aurum dit :** Le fichier n’est plus à cet endroit.

Il a été déplacé, renommé ou supprimé, ou bien le disque est débranché.

1. Rebranche le disque, ou ouvre Nextcloud, puis clique sur `Réessayer`.
2. Cherche « .aurum » dans l’explorateur Windows, et regarde dans la corbeille.
3. S’il est ailleurs, clique sur `Choisir un autre fichier`, puis `J’ai déjà un fichier Aurum`.
4. S’il a vraiment disparu, reprends une sauvegarde, comme dans la partie suivante.

**Aurum dit :** Il a été déplacé depuis un autre ordinateur. Choisis son nouvel emplacement.

C’est normal : montre à Aurum le nouvel endroit, avec le même bouton.

**Aurum dit :** Le fichier ne se laisse pas lire. Si Nextcloud ne l’a pas encore téléchargé, reconnecte-toi à Internet.

Le fichier existe, mais il n’est pas encore sur cet ordinateur. Attends la fin du téléchargement, puis `Réessayer`.

## Mon fichier est abîmé

**Aurum dit :** Ce fichier est abîmé ou n’est pas un fichier Aurum.

![Un fichier abîmé, avec les sauvegardes proposées](images/pannes-abime.webp)

1. **Réessayer** : à faire en premier, au cas où Nextcloud finissait son travail.
2. **Choisir un autre fichier** : si tu as une bonne copie ailleurs.
3. **Une sauvegarde** : choisis la date la plus récente, puis clique sur `Reprendre`.

Tu retrouves ton fichier tel qu’il était à cette date. L’abîmé n’est pas perdu : il reste à côté, avec « (abîmé) » dans son nom. Les sauvegardes sont sur l’ordinateur qui les a faites. Si la liste est vide, essaie depuis ton autre ordinateur.

> [!NOTE]
> Tu peux aussi lire « Le contenu de ce fichier est abîmé. » après avoir écrit ton mot de passe. Aurum ne propose alors pas de sauvegarde. Renomme le fichier dans son dossier, par exemple « Aurum abîmé.aurum », puis rouvre Aurum : il dira que le fichier n’est plus là et proposera les sauvegardes.

## L’autre ordinateur refuse mon fichier

**Aurum dit :** Aurum doit être mis à jour.

Rien n’est cassé. Un de tes ordinateurs a une version d’Aurum plus récente que l’autre.

Sur l’ordinateur en retard, clique sur `Mettre à jour Aurum`. Aurum télécharge la nouvelle version, l’installe et se rouvre. Si ça ne marche pas, clique sur `La télécharger à la main` et installe-la par-dessus. Tes données ne bougent pas.

Pour que ça n’arrive plus, active `Mises à jour automatiques` dans les [Réglages](aurum:reglages) de chaque ordinateur.

> [!NOTE]
> Jusqu’à la version 1.9.0, le bouton des Réglages ne marche pas dans ce cas précis. Ferme Aurum et rouvre-le : `Mettre à jour Aurum` apparaît à partir de la 1.8.0. Avant, télécharge [la dernière version](https://github.com/VianneyDubourg/AURUM---finance-et-gestion/releases/latest).

## Deux ordinateurs ont changé la même chose

**Aurum dit :** Deux versions du fichier ont été réunies.

Nextcloud avait gardé deux copies. Aurum les a rassemblées tout seul, tu n’as rien à faire.

**Aurum dit :** À vérifier, « Compte courant » a changé sur deux ordinateurs.

La suite du message donne la valeur gardée et l’autre. Si la mauvaise est restée, corrige-la à la main. Tu retrouves ce message dans Réglages, `Fichier`, « Derniers changements ».

**Aurum dit :** « Studio des Lilas » avait été supprimé, mais quelque chose y a été ajouté sur un autre ordinateur : il est revenu.

Aurum préfère garder. S’il fallait vraiment le supprimer, fais-le encore une fois.

**Aurum dit :** Un autre ordinateur vient de changer la même chose. Ferme cette fenêtre et rouvre-la.

Copie ce que tu venais d’écrire si c’est long, ferme la boîte, rouvre-la et recommence.

## Mes changements ne partent pas sur Nextcloud

En bas du menu, tu lis `Pas envoyé`. Tes changements sont bien enregistrés ici. Vérifie Internet et regarde si l’icône de Nextcloud est là, près de l’heure. Avec `Erreur d’envoi`, ouvre Nextcloud : il explique le problème, souvent un manque de place.

## La caméra reste noire

![Le guide, quand Windows bloque la caméra](images/pannes-camera.webp)

1. **Réessayer**, après avoir changé le réglage dans Windows.
2. **Choisir un fichier**, pour continuer sans attendre avec une photo de ton téléphone.

| Aurum dit | Fais ceci |
|---|---|
| Windows bloque la caméra. | Dans Windows : Paramètres, Confidentialité et sécurité, Caméra. Autorise les applications de bureau. |
| Aucune caméra sur cet ordinateur. | Branche-en une, ou utilise `Choisir un fichier`. |
| La caméra est prise par une autre application, ou bloquée par Windows. | Ferme Teams, Zoom ou l’appareil photo de Windows. |
| La caméra ne répond pas. | Débranche-la, rebranche-la, puis `Réessayer`. |
| La caméra n’est pas encore prête. | Attends deux secondes et reprends la photo. |

Si l’image est noire sans message, vérifie le petit cache devant la caméra, puis essaie `Changer de caméra`.

## Une photo de mon iPhone est refusée

**Aurum dit :** salon.heic ne peut pas s’afficher comme photo. Enregistre-la en JPEG, ou range-la avec les documents.

L’iPhone utilise un format qu’Aurum ne sait pas montrer. Pour les prochaines, sur l’iPhone : Réglages, Appareil photo, Formats, « Le plus compatible ». Pour celle-ci, ouvre-la sur l’ordinateur et enregistre-la en JPEG.

**Aurum dit :** salon.jpg n’est pas une vraie photo JPEG ou PNG, ou elle est abîmée.

Changer la fin du nom ne change pas le format. Refais ou renvoie la photo.

## Le PDF ne se fait pas

| Aurum dit | Fais ceci |
|---|---|
| La photo « n’est pas encore sur cet ordinateur ». | Attends la fin de la synchronisation, puis réessaie. |
| La photo « est illisible ». | Rouvre l’état des lieux et remplace-la. |
| Le document est ouvert dans un autre logiciel. | Ferme le PDF, puis réessaie. |
| Le fichier n’est plus dans le dossier. | Regarde dans la corbeille de Windows ou de Nextcloud. |

Tes réponses de l’état des lieux ne sont pas perdues : seul le PDF attend.

## Mon bilan ou mes échéances n’apparaissent pas

**Aurum dit :** Rien n’est encore noté pour ce bien : ni bail, ni recette, ni frais daté.

Un bilan se fait avec ce que tu as noté. Ajoute les loyers reçus et la date de tes frais, puis recommence. Le message d’ouverture, lui, ne parle que de l’année passée. S’il ne vient plus, tu as peut-être coché `Ne plus afficher ce message` : tes bilans sont toujours dans le coffre-fort, sous `Bilans`.

Il manque une échéance ? Vérifie que la date est notée dans le bail ou avec le diagnostic. Elle a peut-être aussi été enlevée avec `C’est vu` : « Derniers changements » permet de la faire revenir. Le détail est dans [ce qu’Aurum te rappelle](annee.md#ce-qu-aurum-te-rappelle).

## Il manque un taux de change

**Aurum dit :** Un compte n’est pas compté : il manque un taux de change. Il arrivera dès que tu seras connecté à Internet.

Ton total est donc trop bas pour l’instant. Connecte-toi, puis ferme et rouvre Aurum : il redemande les taux à l’ouverture, et ensuite toutes les heures.

**Aurum dit :** Taux de change du 3 mars 2026 : les nouveaux n’ont pas pu être lus.

Aurum compte avec l’ancien taux, dont il te donne la date. Connecte-toi et clique sur `Réessayer`, à côté du message. Si tu lis « Pas de réponse. Vérifie ta connexion Internet. », attends un peu.

## J’ai importé le mauvais relevé

Clique sur `Annuler` dans le message, ou fais `Ctrl+Z`. Plus tard, va dans Réglages, `Fichier`, « Derniers changements », et clique sur `Annuler` à côté de l’import.

**Aurum dit :** Un PDF ne se lit pas ici.

Demande un fichier CSV ou OFX à ta banque. Si elle n’en donne pas, il reste [l’accès IA](ia.md).

**Aurum dit :** Cet ancien format Excel (.xls) ne se lit pas ici.

Ouvre-le dans ton tableur et enregistre-le en .xlsx ou en CSV.

**Aurum dit :** Ce relevé est en USD, ce compte est en EUR.

Tu n’as pas choisi le bon compte. Change-le dans la boîte. Voir [les relevés](releves.md).

## J’ai supprimé quelque chose par erreur

| Tu as supprimé | Pour le retrouver |
|---|---|
| Un compte, un frais, un loyer, un bail | `Ctrl+Z` tout de suite, sinon « Derniers changements » |
| Une photo ou un document | Corbeille de Windows, `Restaurer`, puis ajoute-le de nouveau dans Aurum |
| Un bien, un projet ou un dossier de location | `Ctrl+Z` ramène la fiche, mais pas ses fichiers. Restaure-les de la même façon |
| Un contact | `Ctrl+Z`, ou « Derniers changements ». Supprimer un bien ne supprime pas ses contacts : cherche d’abord dans [Contacts](aurum:contacts) |
| Une pièce ou un état des lieux | Le texte peut revenir, les photos non : elles sont dans la corbeille |
| Tu ne sais plus | Reviens à une date |

**Aurum dit :** Rien à annuler depuis l’ouverture. Les changements plus anciens sont dans Réglages, Fichier.

`Ctrl+Z` ne remonte que jusqu’à l’ouverture d’Aurum. La liste va plus loin.

**Aurum dit :** Cet élément a été modifié depuis : annule d’abord le changement le plus récent.

Annule les lignes une par une, en commençant par celle du haut.

Si la liste ne suffit pas, choisis une sauvegarde et clique sur `Revenir à cette date`. Tout ce que tu as noté depuis sera remplacé : c’est le dernier recours. Voir [la sécurité](securite.md).

## La mise à jour n’arrive pas

Va tout en bas des [Réglages](aurum:reglages) et clique sur `Chercher une mise à jour`.

| Aurum dit | Ce que ça veut dire |
|---|---|
| Tu as la dernière version | Tout va bien. |
| Pas de réponse : vérifie ta connexion à Internet | Reconnecte-toi, puis recommence. |
| Les mises à jour ne sont pas accessibles | Aucune version n’est publiée pour l’instant. Réessaie plus tard. |
| Le téléchargement a échoué. Réessaie. | Clique encore sur `Mettre à jour`. |

## Rien ne s’enregistre

**Aurum dit :** Le disque est plein : rien n’a été enregistré.

Libère de la place, puis refais ton dernier changement.

**Aurum dit :** Le fichier ne se laisse pas écrire ou lire. Rien n’a été perdu, réessaie.

Un code entre parenthèses suit parfois ce message : tu n’as pas besoin de le comprendre. Un autre programme tient le fichier, souvent Nextcloud ou l’antivirus. Attends quelques secondes et recommence.

## En résumé

- Lis le message en entier et ne supprime rien.
- Une petite erreur : `Ctrl+Z`, puis « Derniers changements ».
- Un fichier perdu ou abîmé : une sauvegarde de chaque jour t’attend sur l’ordinateur.
- Une photo ou un document supprimé : la corbeille de Windows.
- Un fichier « plus récent » : mets simplement Aurum à jour.
