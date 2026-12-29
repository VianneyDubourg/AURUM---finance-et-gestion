# Écrire un chapitre de la documentation

Un chapitre = `src/aide/<id>.md`, sa ligne dans `src/aide/sommaire.json`, et ses captures dans `construction/captures/<id>.js`.
`pages` dans le sommaire : les pages d'Aurum dont le bouton « Aide sur cette page » ouvre ce chapitre.

## Pour qui, comment
Quelqu'un qui n'a jamais loué un logement et qui découvre Aurum. À la manière d'un bon cours en ligne :
1. commencer par le pourquoi, avec une situation concrète ;
2. une idée par partie, des phrases courtes, « tu » ; chaque mot technique est expliqué la première fois ;
3. montrer (capture ou schéma), puis faire pas à pas, avec le nom exact des boutons ;
4. dire ce qui se passe vraiment derrière, et ce qu'Aurum ne fait pas ;
5. finir par `## En résumé` (3 à 5 points). Pas de quiz.
Ne supposer ni le genre de la personne qui lit, ni celui du locataire. Pas d'emoji, pas de tiret long, pas de superlatifs. Montants et noms d'exemple inventés, comme dans les captures.

## Formes reconnues
- `# Titre`, puis tout de suite un paragraphe : le résumé (une ou deux phrases). Ensuite `##` et `###`.
- `**gras**`, `` `Nom d'un bouton ou d'une touche` ``, `[texte](loyers.md)`, `[texte](loyers.md#titre-de-partie)`, `[ouvrir Comptes](aurum:comptes)`.
- Liens dehors : seulement service-public.gouv.fr, service-public.fr, legifrance.gouv.fr, anil.org, visale.fr, avec `https://www.`.
- Listes `- `, étapes `1. `, à cocher `- [ ] `, tableaux `| a | b |`.
- Encadrés : `> [!NOTE]` Bon à savoir, `> [!IMPORTANT]` À retenir, `> [!WARNING]` Attention, `> [!TIP]` Exemple ; le texte commence à la ligne suivante, avec `> `.
- Image seule sur sa ligne : `![Légende utile](images/<id>-<nom>.webp)`. Les pastilles 1, 2, 3 sont expliquées par la liste numérotée qui suit.
- Schémas, un bloc de code `schema` dont la première ligne dit la sorte :
  - `flux` : une étape par ligne, `titre | détail` (4 au plus pour rester sur une ligne) ;
  - `frise` : `quand | titre | détail` ;
  - `choix` : une question, puis `réponse | quoi faire` ;
  - `calcul` : `ligne | montant`, la dernière est le résultat.

## Captures
`module.exports = async ({ p, aller, photo, ids, ia, taille, choisir, fichiers, m, mois, auj, K }) => { … }` : `p` est la page Playwright du vrai logiciel, déjà remplie avec le patrimoine d'exemple de `construction/captures.js`. `module.exports.vide = true` part d'un logiciel jamais ouvert (alors `creer()` crée le fichier).
`await photo('<id>-<nom>', { cadre: 'sélecteur à montrer', marge: 16, points: ['sélecteur 1', …] })`. Préférer un cadre serré : une fenêtre entière devient petite dans la page.
Refaire : `xvfb-run -a node construction/captures.js <id>`.
