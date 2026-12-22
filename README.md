# Aurum

Plateforme privée de gestion de patrimoine, publiée comme artifact Claude privé avec base de données. Aucun vrai chiffre dans ce dépôt.

- `app/calcul.js` : calculs purs (intérêts, prévisions, bonus Westpac Life, prêts, parts immobilières, projets).
- `app/donnees.js` : lecture en direct, contrôle, écriture avec historique.
- `app/aurum.js`, `courbe.js`, `ville.js`, `aurum.css` : l'interface.
- `app/exemple.js` : chiffres fictifs, affichés tant que la base n'a aucun compte.
- `app/mode-emploi.json` : mode d'emploi pour Claude, copié dans la base sous `guide/claude`. Il n'est pas publié avec la page.

Tests : `node --test tests/*.test.js`


## Règles

- Toute fonction ajoutée, changée ou retirée est décrite dans `app/documentation.js` dans la même version, avec une ligne dans « Nouveautés ».
- `outils/rapport.js` prépare le mail du dimanche, avec le même moteur que la page.
