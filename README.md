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
2. Lancer l'action GitHub « Logiciel » avec « Sortir cette version » coché.

Aucune donnée personnelle ne doit entrer dans ce dépôt.
