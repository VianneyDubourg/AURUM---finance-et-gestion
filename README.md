# Aurum

Un logiciel Windows pour savoir combien tu as d'argent en tout. Tes données tiennent dans un seul fichier chiffré, rangé où tu veux : sur ton ordinateur, dans Nextcloud, dans Google Drive.

## Pour développer

```bash
npm install
npm start
npm test
```

- `src/commun/calcul.js` : calculs purs (total, tendance, intérêts, taux de change).
- `src/principal/` : le programme. `coffre.js` chiffre le fichier, `donnees.js` contrôle, enregistre et réunit deux versions, `commandes.js` est le langage de la page Accès IA, `nuage.js` lit l'état de Nextcloud, `cours.js` va chercher les taux et les prix, `maj.js` les mises à jour.
- `src/ecran/` : l'interface.
- `tests/ecran.js` : parcours complet dans le vrai logiciel. `tests/maj.js` : installation et mise à jour sur Windows.

## Sortir une version

1. Changer `version` dans `package.json` et ajouter une entrée en haut de `src/nouveautes.json`.
2. Envoyer sur la branche principale : après les essais Windows, la version est publiée toute seule dans les « Releases ». Sans nouveau numéro, rien n'est publié : la tâche l'écrit en avertissement.

Les logiciels installés lisent ces « Releases » sans compte GitHub : le dépôt doit être public pour que les mises à jour arrivent.

Un champ ou une collection en plus dans le fichier de données demande d'augmenter `FORMAT` dans `src/principal/coffre.js`. Un ordinateur resté sur l'ancienne version refuse alors le fichier : il faut le mettre à jour, pas reprendre une sauvegarde.

Aucune donnée personnelle ne doit entrer dans ce dépôt.
