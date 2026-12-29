# Aurum

Un logiciel Windows pour savoir combien tu as d'argent en tout. Tes données tiennent dans un seul fichier chiffré, rangé où tu veux : sur ton ordinateur, dans Nextcloud, dans Google Drive.

## Télécharger

Pour un ordinateur ou une tablette Windows. Pas besoin de compte GitHub.

1. Ouvre la [dernière version](https://github.com/VianneyDubourg/AURUM---finance-et-gestion/releases/latest).
2. Sous « Assets », clique sur le fichier `Aurum-Installation-….exe`. Les autres fichiers servent aux mises à jour, laisse-les.
3. Ouvre le fichier téléchargé. Si Windows affiche « Windows a protégé votre ordinateur », clique sur « Informations complémentaires », puis « Exécuter quand même » : le logiciel n'a pas de signature payante.
4. Si tu as déjà un fichier Aurum, choisis-le dans ton dossier Nextcloud. Sinon, crée-en un.

Ensuite, les mises à jour arrivent dans le logiciel, page Réglages. Le mode d'emploi est dans l'onglet Documentation.

Si Windows refuse toute installation hors du Microsoft Store, la tablette est en « mode S » : il se quitte dans Paramètres, Système, Activation. C'est gratuit et définitif.

## Pour développer

```bash
npm install
npm start
npm test
```

- `src/commun/calcul.js` : calculs purs (total, tendance, intérêts, taux de change).
- `src/principal/` : le programme. `coffre.js` chiffre le fichier, `donnees.js` contrôle, enregistre et réunit deux versions, `commandes.js` est le langage de la page Accès IA, `nuage.js` lit l'état de Nextcloud, `cours.js` va chercher les taux et les prix, `maj.js` les mises à jour.
- `src/ecran/` : l'interface.
- `src/aide/` : la documentation, un fichier par chapitre. Comment en écrire un : `construction/captures/REDIGER.md`. Refaire les captures : `xvfb-run -a node construction/captures.js`.
- `tests/ecran.js` : parcours complet dans le vrai logiciel. `tests/maj.js` : installation et mise à jour sur Windows.

## Sortir une version

1. Changer `version` dans `package.json` et ajouter une entrée en haut de `src/nouveautes.json`.
2. Envoyer sur la branche principale : après les essais Windows, la version est publiée toute seule dans les « Releases ». Sans nouveau numéro, rien n'est publié : la tâche l'écrit en avertissement.

Les logiciels installés lisent ces « Releases » sans compte GitHub : le dépôt doit être public pour que les mises à jour arrivent.

Un champ ou une collection en plus dans le fichier de données demande d'augmenter `FORMAT` dans `src/principal/coffre.js`. Un ordinateur resté sur l'ancienne version refuse alors le fichier : il faut le mettre à jour, pas reprendre une sauvegarde.

Aucune donnée personnelle ne doit entrer dans ce dépôt.
