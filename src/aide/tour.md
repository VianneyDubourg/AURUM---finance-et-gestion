# Le tour de la fenêtre
À quoi sert chaque partie de la fenêtre, comment annuler une erreur, et ce que fait chaque bouton des Réglages.

Tu viens d’ouvrir Aurum et tu as peur de casser quelque chose en cliquant. Bonne nouvelle : presque tout s’annule. Commence par repérer les lieux.

## Les trois zones
![La fenêtre d’Aurum, ouverte sur la page Comptes](images/tour-fenetre.webp)

1. Le **menu**, à gauche. La page ouverte est en bleu.
2. La **page**, avec son titre et ses boutons.
3. `Aide sur cette page` : ouvre le chapitre qui explique ce que tu as sous les yeux. La touche `F1` fait pareil. Pour repartir, clique sur `Revenir où j’étais`.

## Le menu, ligne par ligne
![Le menu](images/tour-menu.webp)

1. `Tableau de bord` : ton argent en un coup d’œil. [Le chapitre](tableau.md).
2. `Comptes` : chaque banque et chaque compte. [Le chapitre](comptes.md).
3. `Projets` : un voyage, un achat, avec un objectif. [Le chapitre](projets.md).
4. `Immobilier` : tes logements, loyers et états des lieux. [Le chapitre](bien.md).
5. `Rappels` : ce que tu dois penser à faire. [Le chapitre](rappels.md).
6. `Contacts` : plombier, syndic, notaire, locataires. [Le chapitre](contacts.md).
7. `Coffre-fort` : tous les documents et photos, avec une recherche. [Le chapitre](coffre-fort.md).
8. `Documentation` : ce que tu lis. Tu peux y chercher un mot, et `J’ai compris, suite` coche le chapitre.
9. `Réglages` : expliqués plus bas. Un point bleu signale une mise à jour.
10. `Accès IA` : faire remplir Aurum par une intelligence artificielle. [Le chapitre](ia.md).
11. `Verrouiller` : ferme ton fichier et redemande le mot de passe. Touches : `Ctrl+L`.
12. L’**état de ton fichier**, juste en dessous.

Si une ligne manque, c’est que ton accès n’y donne pas droit. Voir [Partager](partager.md).

### L’état de ton fichier
| Tu lis | Ce que ça veut dire | Que faire |
| --- | --- | --- |
| À jour | Ton fichier est bien sur Nextcloud | Rien |
| Envoi en cours | Nextcloud est en train de l’envoyer | Attends avant d’éteindre |
| Pas envoyé | Tes changements sont sur cet ordinateur, pas encore sur Nextcloud | Vérifie Internet et que Nextcloud est ouvert |
| Erreur d’envoi | Nextcloud n’a pas réussi | Ouvre Nextcloud pour lire son message |
| Enregistré | Ton fichier est sur cet ordinateur | Rien |

Aurum enregistre tout seul : il n’y a pas de bouton « Sauvegarder ». Il ne sait lire que l’état de Nextcloud. Avec un autre service, il affiche `Enregistré`, même si la copie en ligne se fait bien.

## Le message sur ton bilan
À l’ouverture, Aurum peut afficher « Ton bilan 2025 est prêt ». C’est un PDF par bien, rangé dans ton coffre-fort. Le message revient à chaque ouverture, jusqu’à ce que tu coches `Ne plus afficher ce message`. Voir [le bilan de l’année](annee.md#le-bilan-de-l-annee).

## Annuler une erreur
Après chaque changement, un message apparaît en bas pendant huit secondes.

![Le message après un changement](images/tour-annuler.webp)

```schema
choix
De quand date l’erreur ?
À l’instant | Clique sur « Annuler » dans le message, ou appuie sur Ctrl+Z
Depuis que tu as ouvert Aurum | Appuie sur Ctrl+Z plusieurs fois
Un autre jour | Réglages, onglet Fichier, Derniers changements
Tout est à refaire | Réglages, onglet Fichier, Sauvegardes
```

`Ctrl+Z` ne touche qu’à **tes** changements. Pendant que tu écris dans un champ, il efface seulement ta frappe, comme partout. Si un élément a encore été modifié depuis, Aurum refuse d’annuler l’ancien changement, pour ne pas perdre le plus récent.

Supprimer demande toujours une confirmation. Le plus souvent, le bouton devient `Confirmer la suppression` et attend un deuxième clic.

> [!NOTE]
> Un document ajouté ou supprimé ne passe pas par `Annuler`. Son nom et sa date, corrigés dans le Coffre-fort, oui. Un fichier supprimé part dans la corbeille de l’ordinateur.

## Les touches utiles
| Touche | Effet |
| --- | --- |
| `F1` | Aide sur cette page |
| `Ctrl+Z` | Annuler ton dernier changement |
| `Ctrl+L` | Verrouiller |
| `Entrée` | Valider la fenêtre ouverte |
| `Échap` | Fermer sans enregistrer |

## Réglages : l’onglet Général
Ouvre [les Réglages](aurum:reglages).

![L’onglet Général](images/tour-general.webp)

1. La **monnaie principale**, celle du total et des courbes.
2. La **deuxième monnaie**, affichée à côté du total.
3. `Alerte` : nombre de jours après la date limite avant qu’un loyer apparaisse en retard.
4. `Rappel gentil` : quand Aurum propose un premier message.
5. `Relance ferme` : quand il propose un message plus sérieux. Voir [Les retards](retards.md).
6. `Changer mon mot de passe` : pour ton accès seulement.
7. `Nouveautés` : ce qui a changé dans chaque version. `En savoir plus` ouvre le détail.

La partie des retards n’apparaît qu’après avoir noté un premier bail. Si l’ordinateur a Windows Hello (visage, empreinte ou code), une ligne permet aussi de l’`Activer` pour ouvrir Aurum sans taper le mot de passe.

En bas, à côté du numéro de version, un bouton sert à chercher ou à installer une mise à jour. L’interrupteur `Mises à jour automatiques` s’en charge à ta place.

## Réglages : l’onglet Fichier
Il est réservé à l’administrateur, c’est-à-dire à la personne qui a créé le fichier ou qui a reçu ce rôle.

![L’onglet Fichier](images/tour-fichier.webp)

1. `Ouvrir le dossier` : montre ton fichier dans Windows.
2. `Choisir un autre dossier` : copie ton fichier et ses documents au nouvel endroit, puis travaille là-bas. L’ancien fichier reste, avec « déplacé » dans son nom.
3. La date d’une **sauvegarde**. Aurum garde une copie par jour, trente au plus, sur cet ordinateur.
4. `Revenir à cette date` : remet les informations de ce jour-là. Les documents et les accès ne bougent pas, et ce retour s’annule aussi.
5. `Créer une nouvelle clé` : si tu as perdu la clé de secours, ou si quelqu’un l’a vue. L’ancienne ne marche plus sur ton fichier.
6. `Annuler` : dans la liste des derniers changements, avec leur date et leur auteur.

> [!WARNING]
> Ces sauvegardes sont sur le même ordinateur que ton fichier. Elles réparent une erreur, pas un vol ni une panne. Pour cela, il faut une copie ailleurs : [La sécurité](securite.md).

## Réglages : l’onglet Accès
Ici, l’administrateur donne un accès à une autre personne, avec `Nouvel accès`. Chaque accès a un nom, un mot de passe et un rôle, qui décide de ce que la personne peut voir ou modifier. Tout est expliqué dans [Partager](partager.md).

## En résumé
- Le menu change de page, et `F1` explique la page ouverte.
- Aurum enregistre tout seul.
- `Annuler`, `Ctrl+Z`, les derniers changements, puis les sauvegardes : du plus simple au plus fort.
- L’état en bas du menu dit si ton fichier est aussi sur Nextcloud.

La suite : [ta première heure](premiere-heure.md).
