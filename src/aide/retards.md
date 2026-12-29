# Un loyer qui n’arrive pas
Quoi faire, jour après jour, quand un loyer manque, et comment Aurum t’aide à écrire au bon moment sans accuser à tort.

Le 5 du mois est passé et le loyer de Camille n’est pas noté. Un oubli ? Un virement en route ? Un vrai problème ? Au début, tu n’en sais rien. La bonne méthode est toujours la même : **vérifier, puis parler, puis écrire**.

## Le chemin, jour après jour
Aurum compte les jours après la date limite de paiement notée dans le bail. Voici ses réglages de départ :

```schema
frise
1 jour | L’alerte | Le retard s’affiche. Tu regardes ton compte.
5 jours | Le rappel gentil | Aurum propose d’écrire. Un appel marche aussi très bien.
15 jours | La relance ferme | Tu demandes une réponse et une solution.
Si ça dure | Tu te fais aider | Le garant, Visale, un conseiller gratuit.
```

Ces nombres de jours sont des repères, pas des délais fixés par la loi. Tu peux les changer dans [Réglages](aurum:reglages), à `Loyers en retard`.

## Ce qu’Aurum te montre
Le retard apparaît sur le [tableau de bord](aurum:tableau) et dans la fiche du bien, avec le nom, la somme et le nombre de jours.

### Pourquoi il refuse parfois de préparer un message
Écrire « vous n’avez pas payé » à quelqu’un qui a payé, c’est gênant. Aurum veut donc d’abord être sûr. S’il lui manque un relevé, il ne propose pas de message :

![Aurum demande d’abord le relevé du compte](images/retards-releve.webp)

1. Qui, quel bien, combien, et depuis quand.
2. Ce qui manque pour savoir.
3. Le bouton pour importer le relevé tout de suite.

| Ce que tu lis | Quoi faire |
|---|---|
| « importe son relevé » | Le loyer n’a encore jamais été cherché dans ce compte. [Importe un relevé](releves.md). |
| « dernier relevé… trop vieux » | Le relevé s’arrête avant la fin du délai. Prends-en un plus récent. |
| « il manque celui d’avant » | Le relevé commence trop tard. Exporte à partir d’une date plus ancienne. |
| « Aucun compte pour vérifier » | [Ajoute le compte](comptes.md) qui reçoit le loyer. |
| « Un paiement trouvé attend ta confirmation » | Clique sur `Voir le paiement`. C’est peut-être le loyer. |

Un bon relevé commence au moins une semaine avant le mois en retard et contient une opération datée d’après la date limite. Si Aurum hésite entre plusieurs comptes, `Choisir le compte` ouvre le bail : remplis `Compte qui reçoit le loyer`.

> [!NOTE]
> Tu as reçu un chèque ou des espèces ? Aucun relevé à chercher : [note le paiement à la main](loyers.md#ecrire-un-loyer-a-la-main) et le retard disparaît.

## Préparer le message
Quand le relevé est importé et qu’aucun paiement n’y est trouvé, Aurum change de conseil :

![Le relevé est vérifié, le message peut être préparé](images/retards-rappel.webp)

1. Ce qu’il propose aujourd’hui.
2. Ouvrir le message.
3. Arrêter les relances un moment.

Au-delà de 15 jours sans relance ferme notée, il propose directement le ton plus ferme. Si c’est ton premier message, tu peux choisir le rappel gentil.

![Le message est écrit, tu peux tout changer](images/retards-message.webp)

1. Le ton : `Rappel gentil` ou `Plus ferme`. Le texte change avec lui, sauf si tu l’as déjà modifié.
2. Le jour où tu l’envoies.
3. Le texte, à relire et à corriger comme tu veux.
4. Ouvrir le message dans ton logiciel de mail. Ce bouton demande le mail du locataire dans son bail.
5. Copier le texte, pour l’envoyer autrement.
6. À cliquer seulement **après** l’envoi : Aurum le garde dans l’historique.

> [!IMPORTANT]
> Rien ne part tout seul. Aurum prépare, tu envoies. Si tu fermes sans cliquer sur `Je l’ai envoyé`, il pensera que tu n’as pas écrit.

Tes messages sont ensuite rangés dans `Relances`, sous la liste des loyers. Garde aussi les vrais mails : cette liste est un aide-mémoire, pas la copie de ce que tu as envoyé.

## Parler avant de se fâcher
Le plus utile est souvent une question simple : « Est-ce que tout va bien ? » Une perte d’emploi ou une aide au logement en retard se règle mieux au début, quand la dette est petite.

Tu peux proposer un **plan d’apurement** : un accord amiable, écrit, qui étale la dette sur quelques mois, en plus du loyer courant. Notez ensemble les dates et les montants. Pour une dette de 560 €, cela peut donner :

```schema
calcul
Premier mois, en plus du loyer | 200 €
Deuxième mois, en plus du loyer | 200 €
Troisième mois, en plus du loyer | 160 €
Dette remboursée | 560 €
```

Quand un remboursement arrive, note-le pour **le mois en retard**, pas pour le mois où tu le reçois.

### Mettre en pause
Vous avez trouvé un accord ? Dans la fiche du bien, clique sur `Pause` et choisis une date, ou laisse vide. Le retard reste noté dans la fiche du bien, mais Aurum ne propose plus de message. `Reprendre` arrête la pause. L’alerte Visale, elle, continue.

## Prévenir le garant
Un **garant** est une personne qui a promis de payer si le locataire ne paie pas. On l’appelle aussi « caution ». L’Agence nationale pour l’information sur le logement (ANIL) conseille de l’informer **dès le premier impayé**. Son nom est dans la fiche du locataire, si tu l’as noté. Aurum ne lui écrit pas : c’est à toi de le faire.

Tu as une assurance contre les loyers impayés ? Lis ton contrat le jour même : il fixe un délai pour déclarer.

## Visale : attention au délai
**Visale** est une garantie gratuite d’Action Logement, qui peut payer le loyer à la place du locataire. Mais il faut déclarer l’impayé sur le site de Visale dans un délai précis. Trop tard, le paiement peut être refusé.

![L’alerte Visale, sous le retard](images/retards-visale.webp)

1. `Noter le délai` ouvre le bail. Lis le nombre de jours dans **ton contrat** et écris-le dans `Impayé à déclarer sous`.
2. `C’est déclaré` arrête l’alerte pour les mois que tu coches.

Une fois le délai noté, Aurum affiche la date à ne pas dépasser et les jours qui restent. Il les compte à partir de la date limite de paiement. Compare avec ton contrat, car le point de départ peut y être écrit autrement.

> [!WARNING]
> Aurum ne déclare rien à Visale. Le bouton `C’est déclaré` sert seulement à t’en souvenir. La déclaration se fait dans ton espace, sur [visale.fr](https://www.visale.fr/).

## Quand demander de l’aide
N’attends pas plusieurs mois. Tu peux appeler dès le premier impayé :
- **SOS loyers impayés : 0 805 16 00 75**, un numéro gratuit pour les propriétaires et les locataires, du lundi au vendredi. Un juriste de l’ADIL, l’agence d’information sur le logement de ton département, te répond.
- **Un conciliateur de justice**, gratuit, aide à trouver un accord amiable.
- **La CAF** (ou la MSA, son équivalent agricole), si ton locataire touche une aide au logement. Tu dois alors leur signaler l’impayé. À partir du 1er janvier 2027, c’est à faire dans les deux mois qui suivent le jour où la dette dépasse 450 €, ou trois mois après le premier loyer manqué si elle reste plus petite. L’oublier peut te coûter une amende.

Si rien ne marche, la suite passe par un commissaire de justice (le nouveau nom de l’huissier), puis par un juge. Avant cette étape, prends conseil auprès de l’ADIL.

> [!WARNING]
> Ne change jamais la serrure et ne sors jamais les affaires toi-même. Mettre quelqu’un dehors sans décision de justice est puni par la loi : jusqu’à trois ans de prison et 30 000 € d’amende.

Ces informations valent pour une résidence principale en France, fin 2026 et début 2027. Elles peuvent changer.

## Ta liste pour un retard
- [ ] J’ai importé un relevé récent du bon compte.
- [ ] J’ai cherché un paiement sous un autre nom ou un autre montant.
- [ ] J’ai parlé avec mon locataire.
- [ ] J’ai envoyé le message et cliqué sur `Je l’ai envoyé`.
- [ ] J’ai prévenu le garant, l’assurance ou Visale dans les délais.

## En résumé
- Vérifie d’abord ton compte. Aurum refuse d’écrire tant qu’il n’est pas sûr.
- Commence par un mot gentil, puis écris plus fermement.
- Rien ne part tout seul : tu envoies, puis tu le notes.
- Préviens vite le garant, et surveille le délai de Visale.
- Au moindre doute, appelle le numéro gratuit.

## Sources
- [ANIL : impayés de loyer, cautions, assurances et garanties](https://www.anil.org/votre-besoin/gerer-un-bien/bailleur/impayes-de-loyer/)
- [ANIL : réagir dès le premier impayé](https://www.anil.org/votre-besoin/faire-face-aux-difficultes/locataire-en-difficulte/reagissez-des-le-premier-impaye/)
- [Légifrance : la notice jointe aux baux](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000054998002)
- [Service-public : loyers impayés et expulsion du locataire](https://www.service-public.gouv.fr/particuliers/vosdroits/F31272)
- [Service-public : impayés et aides au logement, les règles de 2027](https://www.service-public.gouv.fr/particuliers/actualites/A18832)
- [Visale : 5 réflexes pour sécuriser ton indemnisation](https://www.visale.fr/5-reflexes-indemnisation-visale/)
- [Visale : la gestion des impayés de loyer](https://www.visale.fr/vos-questions/faq-bailleurs/la-gestion-des-impayes-de-loyer/)
