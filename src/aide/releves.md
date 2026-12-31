# Importer un relevé
Télécharger le bon fichier à la banque, le donner à Aurum, et recommencer chaque mois sans jamais compter deux fois.

Tu verses 200 € par mois sur ton livret et la banque ajoute quelques euros d’intérêts. En fin d’année, combien vient de toi, et combien de la banque ? Pour le savoir à la main, il faudrait relire toutes les lignes. Un **relevé** contient ces lignes : la date, le nom et le montant de chaque opération. Aurum les lit pour toi.

## Le trajet du fichier
```schema
flux
Ta banque | tu télécharges un fichier
Aurum | il le lit sur ton ordinateur
Toi | tu vérifies et tu valides
Tes comptes | soldes, intérêts et loyers
```

Le fichier ne part pas sur Internet. Aurum n’a pas le mot de passe de ta banque. C’est toi qui apportes le relevé, ou tu [relies ta banque](banques.md) pour qu’il arrive seul.

## 1. Télécharger le fichier à la banque
1. Connecte-toi au **site** de ta banque, plutôt qu’à son application : le téléchargement y est souvent plus facile à trouver.
2. Ouvre le compte voulu.
3. Cherche un bouton du genre « Télécharger », « Exporter » ou « Mes opérations ».
4. Choisis la période, la plus longue possible la première fois.
5. Choisis le format, puis enregistre le fichier.

| Format proposé | Aurum le lit ? |
| --- | --- |
| CSV, TXT, TSV | Oui. Prends le CSV s’il y a le choix avec un solde. |
| OFX, QFX, QBO (« Money », « Quicken ») | Oui, très bien : le solde est souvent dedans |
| QIF | Oui |
| Excel récent (.xlsx) | Oui |
| Ancien Excel (.xls) | Non. Ouvre-le, puis enregistre-le en .xlsx ou en CSV |
| PDF | Non. Cherche un autre format sur le site |

> [!NOTE]
> Ta banque n’offre que le PDF ? Tu peux le donner à une intelligence artificielle, en suivant [Accès IA](ia.md), ou noter le solde [à la main](comptes.md#noter-un-nouveau-solde).

## 2. Donner le fichier à Aurum
Le compte doit déjà exister dans Aurum. S’il manque, [ajoute-le](comptes.md#ajouter-un-compte) d’abord.

1. Ouvre [Comptes](aurum:comptes).
2. Clique sur `Importer un relevé` et choisis le fichier. Tu peux aussi le glisser sur la page, et en prendre plusieurs à la fois.
3. Une fenêtre montre ce qu’Aurum a compris. **Rien n’est encore enregistré.**

![La fenêtre d’import](images/releves-fenetre.webp)

1. Le nom du fichier, le nombre d’opérations et la période.
2. `Compte` : là où ranger ce relevé. Au prochain import, Aurum le reconnaîtra si le fichier contient le numéro du compte. Le numéro lui-même n’est pas gardé.
3. `Solde` : l’argent sur le compte au dernier jour du fichier.
4. D’où vient ce solde. Ici, il est écrit dans le fichier et chaque ligne tombe juste.
5. Ce qui va s’ajouter : des jours dans la courbe, des intérêts, parfois des loyers.
6. `Importer` : c’est seulement maintenant que tout est enregistré.

### Le solde manque dans le fichier
Certains fichiers donnent les opérations, mais pas le solde. Aurum le calcule alors à partir de ton dernier import ou d’un solde que tu avais noté, et il l’écrit sous le champ. S’il ne peut pas, il te le demande : lis-le sur le site de ta banque, **à la date indiquée**, pas celui d’aujourd’hui. Aurum peut aussi te demander de cocher une case pour confirmer un solde.

## 3. Recommencer chaque mois
Tu ne sais plus où finissait le dernier fichier ? Prends large. Les fichiers peuvent se chevaucher.

![Le deuxième relevé contient des lignes déjà connues](images/releves-encore.webp)

1. Aurum sait jusqu’où il avait lu. Ici, le fichier a six opérations, mais seulement quatre sont nouvelles.

Tu importes le même fichier deux fois ? Aurum répond « Tout est déjà dans Aurum. » et ne change rien.

> [!WARNING]
> Le danger n’est pas de prendre trop, mais trop peu. S’il y a un trou entre deux relevés, Aurum te prévient qu’il manque sans doute des opérations. Reprends alors un fichier qui part de la date du dernier import.

## Les intérêts, séparés de tes versements
Après l’import, la page du livret répond à la question du début.

![Le livret après deux imports](images/releves-interets.webp)

1. `Argent mis` : ce qui vient de toi.
2. `Intérêts reçus` : ce que la banque a ajouté, depuis le premier relevé importé.
3. La date du dernier relevé, donc le point de départ du prochain.
4. Les soldes lus dans le fichier, un par jour où quelque chose a bougé.

Le calcul est simple :

```schema
calcul
Solde du livret | 4 232,10 €
Intérêts reçus | - 32,10 €
Argent mis | 4 200,00 €
```

Pour trouver les intérêts, Aurum cherche les entrées d’argent dont le nom contient « intérêt », « intérêts » ou « interest ». Les intérêts débiteurs, que **tu** paies à la banque, ne comptent pas.

> [!NOTE]
> Aurum ne connaît que ce qu’il a lu. Les intérêts reçus avant ton premier relevé comptent dans `Argent mis`. Importe un historique plus long si tu veux un chiffre plus juste. Ce calcul existe pour les comptes courants et l’épargne.

## Quand le relevé n’est pas d’accord avec toi
Tu avais noté 2 790 € un jour, et le relevé dit 2 740 €.

![Un solde noté à la main est différent](images/releves-ecart.webp)

1. Aurum signale la différence, avec la date et les deux montants.
2. `Prendre ceux du relevé` : coche si le relevé a raison. Sans la coche, ton solde reste.

Aurum ne remplace jamais dans ton dos un montant que tu as écrit.

Sur cette image, une ligne dit aussi « 1 virement ressemble à un loyer ». Après l’import, Aurum te demandera de confirmer. Toute cette histoire est dans [Les loyers](loyers.md).

## Ce qu’Aurum garde, et ce qu’il laisse
- Il **garde** le solde de chaque jour qui a bougé, le total des intérêts et les loyers que tu confirmes.
- Il **ne garde pas** la liste de tes courses et de tes abonnements. Ce n’est pas un outil de budget. Conserve les fichiers de la banque si tu veux relire le détail.
- Il **laisse de côté** les opérations refusées ou encore en attente.

## Si l’import est refusé
| Message ou problème | Que faire |
| --- | --- |
| Le fichier est un PDF | Reprends-le en CSV ou en OFX |
| La monnaie n’est pas la même | Tu as choisi le mauvais compte, ou le compte a la mauvaise monnaie |
| Le compte est fermé | Rouvre-le depuis sa page |
| Une ligne est illisible | Télécharge à nouveau le fichier, sans l’ouvrir ni le modifier avec Excel |

Quand une seule ligne est illisible, tout le fichier est refusé. C’est voulu : un import à moitié fait donnerait un solde faux sans que tu le voies.

Tu as importé dans le mauvais compte ? Clique sur `Annuler` dans le message : tout l’import est retiré d’un coup.

## En résumé
- Télécharge en CSV ou en OFX depuis le site de la banque, jamais en PDF.
- Rien n’est enregistré avant `Importer`.
- Des fichiers qui se chevauchent ne posent pas de problème. Un trou, si.
- Argent mis = solde moins intérêts reçus depuis le premier relevé.
- Un montant noté à la main n’est remplacé que si tu coches la case.
