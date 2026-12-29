# Les mots de la location
Bail, provision, IRL, garant : voici chaque mot que tu vas croiser, expliqué simplement et rangé par moment. Reviens ici dès qu’un terme te bloque.

Imagine : tu achètes un studio, et le même jour on te parle de dépôt de garantie, de caution, de diagnostics et de régularisation. Ce sont des mots courts, mais certains se ressemblent et ne veulent pas dire la même chose. Une seule confusion peut te coûter de l’argent.

Dans tout ce chapitre, un même exemple : tu loues le **Studio des Lilas** à **Camille Durand**, pour 500 € de loyer et 60 € de charges par mois.

## Les personnes
- **Le bailleur** : c’est toi, la personne qui loue son logement. On dit aussi « propriétaire ». Si le logement appartient à une société, le bailleur est cette société.
- **Le locataire** : la personne qui habite le logement et paie le loyer. Ici, Camille.
- **Le garant**, aussi appelé **la caution** : une personne qui s’engage à payer si le locataire ne paie pas. Ici, Dominique.
- **Le syndic** : la personne ou l’entreprise qui gère les parties communes d’un immeuble, comme l’escalier ou le toit.
- **La CAF** : l’organisme qui verse les aides au logement. L’aide arrive soit au locataire, soit directement sur ton compte. Dans le second cas, tu reçois ton loyer en deux morceaux.
- **La SCI** : une société créée pour posséder un bien à plusieurs. Chaque personne en possède une part, par exemple 20 %.

> [!WARNING]
> « La caution » désigne une **personne**. Dans la vie courante, on dit aussi « caution » pour la **somme d’argent** versée au départ. Le vrai nom de cette somme est **dépôt de garantie**. Aurum l’utilise dans le bail, mais garde le mot courant, « caution », pour le calcul de fin de location.

## Le contrat
- **Le bail** : le contrat écrit entre toi et ton locataire. Il dit qui loue quoi, à quel prix et pour combien de temps.
- **Location vide** : le logement est loué sans meubles.
- **Location meublée** : il contient au moins les meubles d’une liste officielle, assez pour y vivre avec ses seules affaires. Cette liste est dans [Les meubles](meubles.md).
- **Résidence principale** : le logement où la personne vit la plus grande partie de l’année. Les règles de cette documentation parlent de ce cas.
- **Reconduction tacite** : à la fin du bail, si personne ne dit rien, il repart tout seul.
- **Congé** : la lettre par laquelle le locataire ou toi annoncez la fin de la location.
- **Préavis** : le délai entre cette annonce et le départ.
- **Zone tendue** : une ville où il y a plus de demandes que de logements. Certaines règles y changent, comme la durée du préavis.

```schema
choix
Le logement est-il loué avec ses meubles ?
Non, vide | Bail de 3 ans au moins si tu es un particulier, dépôt d’un mois de loyer au plus
Oui, meublé | Bail d’un an, dépôt de deux mois de loyer au plus
```

Un bail meublé peut durer 9 mois pour un étudiant : dans ce cas, il ne repart pas tout seul. Une société qui loue vide doit en général proposer 6 ans, sauf une SCI familiale : 3 ans.

## L’argent de chaque mois
- **Loyer hors charges** : le prix du logement seul. Pour Camille : 500 €.
- **Charges** : des dépenses que tu paies d’abord et que le locataire te rembourse, par exemple l’eau froide ou l’entretien de l’escalier. On dit **charges récupérables**. La loi fixe lesquelles : tu ne peux pas y mettre ce que tu veux.
- **Loyer charges comprises** : les deux ensemble.

```schema
calcul
Loyer hors charges | 500 €
Charges | 60 €
Total à payer chaque mois | 560 €
```

- **Provision** : une avance sur les charges. Une fois par an, tu la compares aux vraies dépenses.
- **Régularisation** : cette comparaison annuelle. Soit le locataire ajoute la différence, soit tu lui rends le trop-payé.
- **Forfait** : un montant de charges fixe, possible en meublé. Il n’y a alors pas de régularisation.
- **Quittance** : le papier qui prouve qu’un mois a été payé **en entier**.
- **Reçu** : le papier donné quand seule une partie est payée. Voir [Les quittances](quittances.md).
- **Impayé** : un loyer, ou un morceau de loyer, qui n’est pas arrivé à temps.

## Les protections
- **Dépôt de garantie** : une somme versée au départ et rendue à la fin, moins ce qui est vraiment dû. Ce n’est **pas un revenu** : cet argent n’est pas à toi.
- **Caution simple** : tu dois d’abord te tourner vers le locataire avant le garant.
- **Caution solidaire** : dès le premier impayé, tu peux choisir de t’adresser au garant.
- **Visale** : une garantie proposée par Action Logement. À la place d’une personne, c’est cet organisme qui couvre les impayés, sous conditions.
- **Assurance loyers impayés** : un contrat que toi, bailleur, tu paies pour être couvert.
- **État des lieux** : la description du logement, pièce par pièce, à l’entrée puis à la sortie. Comparer les deux montre ce qui a changé. Voir [Préparer l’état des lieux](preparer.md).
- **Vétusté** : l’usure normale avec le temps. Le locataire ne la paie pas. Voir [Rendre la caution](caution.md).

## Les papiers et les taxes
- **Diagnostics** : des contrôles du logement par un professionnel, joints au bail.
- **ADIL** : l’agence d’information sur le logement de ton département. Ses conseils sont gratuits.
- **DPE** : le diagnostic qui donne une lettre de A à G selon l’énergie consommée.
- **Taxe foncière** : l’impôt annuel de la personne propriétaire au 1er janvier.
- **IRL** : l’indice de référence des loyers, un nombre publié chaque trimestre par l’Insee. Il fixe la hausse maximale du loyer en cours de bail. Voir [L’année d’un bailleur](annee.md).

## Les mêmes mots dans Aurum
Ouvre un bien loué : la partie `Locataire` rassemble presque tout ce vocabulaire.

![La carte d’un locataire dans la fiche du bien](images/mots-carte.webp)

1. `Loyer` : hors charges, puis les charges à côté.
2. `Bail` : le jour où il commence et la fin que tu as notée.
3. `À payer au plus tard le` : le jour limite du mois. Après, Aurum affiche `En retard`.
4. `Dépôt de garantie, à rendre` : Aurum ne le compte jamais dans ce que le bien te rapporte.
5. `Garantie` : le nom du garant, ou Visale.
6. `Quittances par mail` : la date où le locataire a accepté d’en recevoir par mail.

Trois autres mots sont propres à Aurum :

- **Recette** : tout argent reçu grâce au bien, loyer ou autre.
- **Frais** : tout ce que le bien te coûte en plus de son prix.
- **Rendement** : ce que le bien a rendu, comparé à ce qu’il a coûté. Le calcul est détaillé dans [La fiche d’un bien](bien.md).

> [!NOTE]
> Ces définitions simplifient volontairement. Elles parlent d’une résidence principale en France en 2026, et les règles peuvent changer. En cas de doute, demande à l’ADIL.

## En résumé
- Le bailleur loue, le locataire habite, le garant paie si le locataire ne paie pas.
- Le dépôt de garantie est une somme à rendre ; la caution est une personne.
- Loyer hors charges plus charges : c’est le total à payer chaque mois.
- Quittance pour un mois payé en entier, reçu pour un mois payé en partie.
- Vide ou meublé : ce choix change la durée du bail, le dépôt et le préavis.

## Sources
- [Dépôt de garantie, Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F31269)
- [Location vide ou meublée : les différences, ANIL](https://www.anil.org/parole-expert-logement-location-bail-meublee-vide/)
- [Caution et garanties, ANIL](https://www.anil.org/votre-besoin/louer/trouver-un-logement/caution-et-garanties/)
- [Charges payées par le locataire, Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F947)
