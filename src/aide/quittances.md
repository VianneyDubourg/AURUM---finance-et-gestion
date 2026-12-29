# Les quittances et les reçus
Le papier qui prouve qu’un loyer est payé : à quoi il sert, quand le donner, et comment Aurum le fabrique.

Camille cherche un nouveau logement et on lui demande ses trois dernières quittances. Tu as reçu l’argent, mais il faut maintenant le prouver sur papier. Avec Aurum, il suffit de quelques clics par mois.

## Quittance ou reçu ?
Une **quittance** est un document où tu écris : « j’ai reçu tout le loyer et toutes les charges de ce mois ». Un **reçu** dit seulement : « j’ai reçu cette somme », alors qu’il en manque encore.

```schema
choix
Le mois est-il payé en entier ?
Oui | Aurum prépare une quittance de loyer.
Non, une partie seulement | Aurum prépare un reçu de paiement partiel, avec le reste à payer.
Rien n’est arrivé | Il n’y a rien à donner.
```

Tu n’as pas à choisir : Aurum regarde ce qui est noté pour ce mois. C’est pourquoi il faut d’abord [noter le loyer](loyers.md).

## Ce que dit la règle
- Tu dois donner une quittance quand ton locataire la **demande**. Elle est **gratuite**, même l’envoi.
- Elle sépare le **loyer** et les **charges**.
- Si une partie seulement est payée, tu dois donner un **reçu**.
- Tu peux l’envoyer par mail seulement si ton locataire a donné son **accord**.

Ces règles sont celles d’une résidence principale, c’est-à-dire le logement où la personne vit la plus grande partie de l’année, en France en 2026. Elles peuvent changer.

> [!WARNING]
> Ne donne jamais une quittance « pour rendre service » avant d’avoir reçu tout l’argent. Elle dit que le mois est payé en entier.

## Faire le document
1. Ouvre ton bien dans [Immobilier](aurum:immobilier) et descends à **Loyers**.
2. Sur la ligne du mois, clique sur la petite feuille. Elle apparaît dès qu’un paiement est noté.
3. Vérifie les montants, ton nom et ton adresse.
4. Clique sur `Faire la quittance`, ou `Faire le reçu`.

![Avant de faire la quittance](images/quittances-faire.webp)

1. Le bailleur : c’est toi, la personne qui loue. Si le logement appartient à une société, comme une SCI, écris son nom.
2. Ton adresse, pas celle du logement.
3. Le document n’existe pas avant ce clic.

La première fois, Aurum te demande ce qui manque : ton nom, ton adresse, le nom du locataire ou l’adresse du logement. Il s’en souvient ensuite.

Voici ce qu’il fabrique :

![Le document : qui, quel logement, quel mois, combien, et quand l’argent est arrivé](images/quittances-document.webp)

Tout se passe sur ton ordinateur. Le PDF est rangé avec les documents du bien, et tu le retrouves dans le [coffre-fort](coffre-fort.md) avec le filtre `Quittances`. Dans la liste des mois, la petite feuille devient bleue : tu vois d’un coup d’œil ce qui est déjà fait.

## Noter l’accord pour le mail
Demande son accord à ton locataire par écrit, un simple mail suffit pour en garder la trace. Puis note-le dans son bail.

![L’accord noté dans la fiche du locataire](images/quittances-accord.webp)

1. Le crayon ouvre le bail.
2. L’accord et sa date. Sans accord, Aurum écrit « pas d’accord noté ».

Dans le bail, remplis `Mail du locataire`, puis `D’accord pour les quittances par mail, le`, avec la date de sa réponse. Laisse cette date vide tant que tu n’as pas son accord.

## Ouvrir et envoyer
Une fois le document fait, la fenêtre change :

![La quittance est prête](images/quittances-faite.webp)

1. `Ouvrir` montre le PDF. Tu peux le relire et l’imprimer.
2. `Préparer le mail` apparaît seulement si l’adresse et l’accord sont notés.

Que se passe-t-il quand tu cliques sur `Préparer le mail` ?

```schema
flux
Aurum ouvre deux fenêtres | Le dossier du PDF et ton logiciel de mail, avec le texte déjà écrit.
Tu glisses le PDF | Dans le message, comme n’importe quelle pièce jointe.
Tu relis et tu envoies | C’est toi qui appuies sur « Envoyer ».
```

> [!IMPORTANT]
> Aurum n’envoie rien tout seul et ne sait pas si ton mail est parti. Il ne peut pas non plus joindre le PDF à ta place. Vérifie que la pièce jointe est bien là avant d’envoyer.

Sans accord pour le mail, ouvre le PDF, imprime-le, puis donne-le en main propre ou par courrier.

## Et si je corrige le loyer après ?
Aurum compare le document avec ce qui est noté aujourd’hui.

| Ce qui a changé | Ce que fait Aurum |
|---|---|
| Une date, un montant ou un nom, et le mois reste payé en entier | Il te prévient et propose `Refaire`. Le nouveau PDF remplace l’ancien. |
| Le mois n’est plus payé en entier | Il écrit en rouge qu’une quittance existe et propose `Supprimer la quittance`. |
| Le reste d’un paiement partiel arrive | La petite feuille propose maintenant une quittance. Elle annule les reçus donnés avant pour ce mois. |

Refaire le document dans Aurum ne change pas celui que tu as déjà envoyé. Si l’ancien contenait une erreur, donne le nouveau à ton locataire et dis-lui ce qui a changé.

> [!TIP]
> Tu as confirmé 560 € par erreur, alors que Camille n’a payé que 400 €. Tu corriges le paiement. Aurum t’avertit que la quittance est fausse. Tu la supprimes, puis la petite feuille prépare un reçu de 400 €, avec 160 € qui restent à payer.

Aurum peut aussi écrire que le mois est noté à un montant plus bas que le loyer normal. Si tu l’as voulu, par exemple pour une remise, continue. Sinon, ferme et corrige d’abord le [montant du mois](loyers.md#un-mois-a-un-autre-montant), car la quittance dirait que tout est payé.

## En résumé
- Mois payé en entier : quittance. Payé en partie : reçu.
- C’est gratuit, et tu dois donner la quittance quand on te la demande.
- Par mail, il faut l’accord du locataire, noté dans son bail.
- Aurum fabrique le PDF et prépare le texte. Tu ajoutes la pièce jointe et tu envoies.
- Après une correction, refais ou supprime le document.

## Sources
- [Service-public : quittance de loyer, comment l’obtenir ?](https://www.service-public.gouv.fr/particuliers/vosdroits/F35247)
- [Service-public : le paiement du loyer par le locataire](https://www.service-public.gouv.fr/particuliers/vosdroits/F1214)
- [Légifrance : article 21 de la loi du 6 juillet 1989](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000028806698/)
