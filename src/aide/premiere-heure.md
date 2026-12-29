# Ta première heure avec Aurum
La liste des choses à faire, dans le bon ordre, pour qu’Aurum te soit utile dès aujourd’hui.

Au début, Aurum est vide et ne sait rien. Si tu commences au hasard, tu vas revenir plusieurs fois en arrière. Par exemple, un loyer se cherche dans un relevé, un relevé s’importe dans un compte, et un locataire se note dans un bien. D’où cet ordre :

```schema
flux
Comptes | où est ton argent
Relevés | ce qui s’est passé
Bien et locataire | ce qui doit arriver
Loyers | Aurum compare les deux
```

Tu n’as pas de logement en location ? Fais les étapes 1, 2 et 7. Rien n’oblige à tout finir d’un coup : Aurum enregistre au fur et à mesure.

## Avant de commencer
Garde ces choses à portée de main :

- [ ] l’accès au site de ta banque, pour lire tes soldes et télécharger un relevé ;
- [ ] le bail et l’acte d’achat, si tu loues un logement ;
- [ ] ta clé de secours, notée sur papier. Si ce n’est pas fait, lis [comment en avoir une nouvelle](tour.md#reglages-l-onglet-fichier).

## 1. Ajoute tes comptes
[Ouvrir Comptes](aurum:comptes)

![Les boutons de la page Comptes](images/premiere-heure-comptes.webp)

1. `Importer un relevé` : pour l’étape suivante.
2. `Ajouter un compte` : commence ici.

- [ ] Ajoute ton compte courant : la banque, le nom, le type, la monnaie, le solde d’aujourd’hui.
- [ ] Ajoute ton épargne, puis tes placements et tes cryptos.
- [ ] Vérifie que le total ressemble à ce que tu imaginais.

Un compte t’embête ? Laisse-le pour demain. Le détail de chaque champ est dans [Les comptes](comptes.md).

> [!TIP]
> Alex ajoute son compte courant N26 (2 540 €), son livret Revolut (8 600 €) et ses parts Bricks (2 100 €). Trois comptes, trois minutes, et le tableau de bord affiche déjà 13 240 €.

## 2. Importe tes relevés
Un solde seul donne un point. Un relevé donne toute la courbe, et contient les loyers reçus.

- [ ] Sur le site de ta banque, télécharge les derniers mois en **CSV** ou en **OFX**, pas en PDF.
- [ ] Dans [Comptes](aurum:comptes), clique sur `Importer un relevé` et choisis le fichier.
- [ ] Vérifie le compte et le solde, puis clique sur `Importer`.

Ta banque ne propose que le PDF, ou Aurum refuse le fichier ? Regarde [Importer un relevé](releves.md).

## 3. Crée ton bien
[Ouvrir Immobilier](aurum:immobilier)

Un **bien**, c’est un logement, un parking, un terrain.

- [ ] Clique sur `Nouveau bien`. Seul le nom est obligatoire.
- [ ] Note le prix d’achat et la date, pour connaître plus tard ton rendement.
- [ ] Note la valeur d’aujourd’hui et le crédit restant, pour ton patrimoine.

Chaque chiffre est expliqué dans [La fiche d’un bien](bien.md).

## 4. Note ton locataire
- [ ] Dans la fiche du bien, clique sur `Mettre en location`. Si le bien a déjà eu un locataire, le bouton s’appelle `Nouveau locataire`.
- [ ] Recopie le bail : le nom, le loyer, les charges, la date de début, la date de fin, le jour limite.
- [ ] Choisis le `Compte qui reçoit le loyer`. Aurum cherchera les virements au bon endroit.

> [!NOTE]
> Personne n’habite encore le logement ? Lis d’abord [Accueillir un locataire](locataire.md), puis crée [son dossier](dossier.md) : Aurum te donne la liste des papiers à réunir avant de donner les clés.

## 5. Vérifie les loyers reçus
Aurum connaît maintenant le loyer attendu et ce qui est arrivé sur ton compte.

- [ ] Importe à nouveau le relevé du compte qui reçoit le loyer. Rien ne sera compté deux fois.
- [ ] Aurum propose les virements qui ressemblent à un loyer. Confirme ceux qui sont justes.
- [ ] Un mois a été payé en espèces, ou avant ton premier relevé ? Note-le à la main.

Pourquoi importer une deuxième fois ? Parce qu’au premier import, ton locataire n’était pas encore noté. Tout le mécanisme est raconté dans [Les loyers](loyers.md).

## 6. Prépare l’état des lieux d’entrée
Un **état des lieux** décrit le logement, pièce par pièce, le jour où le locataire arrive. C’est lui que tu compareras avec celui du départ.

- [ ] Le locataire arrive bientôt : lis [Préparer l’état des lieux](preparer.md), puis [Le jour J](jour-j.md).
- [ ] Le locataire est déjà là : range le document signé dans la partie `Coffre-fort` de la fiche du bien.
- [ ] Note la date de tes diagnostics dans `Dossiers de location`. Aurum te préviendra avant leur fin.

## 7. Mets ton travail à l’abri
- [ ] Regarde en bas du menu : `À jour` veut dire que ton fichier est aussi sur Nextcloud. Avec `Enregistré`, il est au moins sur cet ordinateur.
- [ ] Si ton fichier n’est pas dans un dossier synchronisé, copie le dossier entier, documents compris, sur une clé USB. Tu le trouves avec `Ouvrir le dossier`, dans [les Réglages](aurum:reglages), onglet `Fichier`.
- [ ] Verrouille avec `Ctrl+L`, puis ouvre à nouveau : c’est le bon moment pour vérifier que tu connais ton mot de passe.

## Ce que tu dois voir à la fin
[Ouvrir le tableau de bord](aurum:tableau)

![Le tableau de bord d’Alex, une fois rempli](images/premiere-heure-arrivee.webp)

1. Le total de tes comptes.
2. Ton patrimoine : les comptes, plus la valeur de tes biens, moins les crédits.
3. Les loyers en retard, s’il y en a. Importer le dernier relevé suffit souvent à les faire disparaître.
4. Les échéances qui approchent, comme une fin de bail.
5. De combien tes comptes ont monté ou baissé, puis la courbe.

Si tu n’as noté que les soldes du jour, la courbe est encore plate ou absente. C’est normal : elle se construit avec les relevés et le temps.

## Et après ?
Une fois l’installation faite, Aurum demande peu de travail :

```schema
frise
Chaque mois | Importer les relevés | Les soldes, les intérêts et les loyers se mettent à jour
Chaque mois | Confirmer les loyers | Puis préparer la quittance si on te la demande
Deux fois par an | Revoir la valeur des biens | Et le crédit restant
Chaque année | Faire le point | Bilan, régularisation, révision, impôts
```

Les rendez-vous de l’année sont dans [L’année d’un bailleur](annee.md).

## En résumé
- D’abord les comptes, ensuite les relevés, puis le bien, le locataire et les loyers.
- Importe le relevé une deuxième fois après avoir noté le locataire.
- Finis toujours par une copie ailleurs que sur l’ordinateur.
- Ensuite, un import par mois suffit.
