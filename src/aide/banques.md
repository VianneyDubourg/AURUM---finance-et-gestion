# Relier tes banques
Faire arriver tes soldes et tes opérations tout seuls, sans donner ton mot de passe à personne.

Chaque mois, télécharger un relevé, l’ouvrir, l’importer : c’est vite oublié. En Europe, la loi oblige les banques à offrir une autre porte, en **lecture seule**. Aurum passe par celle-là, sur ton ordinateur.

## Qui voit quoi
```schema
flux
Ta banque | tu te connectes sur son site
Enable Banking | un service européen agréé, qui transmet
Aurum | il lit les soldes et les opérations
```

- Aurum ne peut ni payer, ni virer, ni changer quoi que ce soit à ta banque.
- Ton mot de passe de banque n’est tapé que sur le site de ta banque, dans ton navigateur.
- Enable Banking transmet tes soldes et tes opérations : il les voit passer. C’est gratuit pour lire ses propres comptes.
- Ta clé reste sur cet ordinateur, chiffrée. Elle n’est ni dans ton Nextcloud, ni sur ton téléphone.

> [!NOTE]
> Tu ne veux pas d’intermédiaire ? Continue avec [un relevé](releves.md) : rien ne part sur Internet.

## Est-ce que ma banque y est ?
La plupart des banques françaises et européennes y sont : BoursoBank, Fortuneo, Crédit Agricole, Banque Populaire, Caisse d’Epargne, LCL et bien d’autres. La liste exacte s’affiche dans Aurum.

| Ce que tu as | Que faire |
| --- | --- |
| Un compte courant en Europe | Relie ta banque |
| Un livret, un PEA, une assurance vie | Souvent absents : note le solde [à la main](comptes.md#noter-un-nouveau-solde) |
| Une carte à débit différé | Pas suivie à part : le débit apparaît dans le compte |
| Une banque en Australie | Absente : [importe un relevé](releves.md) |

## La première fois
Compte un quart d’heure. Aurum te guide dans [Réglages](aurum:reglages), onglet `Banques`.

1. Crée un compte sur Enable Banking, avec ton adresse mail.
2. Crée une application, en « Production ». Aurum te donne les textes à copier.
3. Un fichier qui finit par .pem se télécharge. C’est ta **clé** : ne l’envoie à personne.
4. Sur la page de ton application, relie tes comptes avec « Link accounts ».
5. Dans Aurum, clique sur `Choisir le fichier .pem`.

## Relier une banque
Ajoute d’abord tes comptes [dans Aurum](comptes.md#ajouter-un-compte) s’ils n’y sont pas.

1. Clique sur `Relier une banque`, puis choisis la tienne. BoursoBank s’y appelle encore Boursorama Banque.
2. Ton navigateur s’ouvre : connecte-toi et accepte.
3. À la fin, il affiche une page inaccessible. C’est normal : copie toute son adresse, en haut.
4. Reviens dans Aurum. Il reconnaît l’adresse et continue seul.
5. Vérifie les comptes et les soldes proposés, puis importe.

## Ensuite
À l’ouverture, Aurum lit tes banques, au plus toutes les six heures. Ce qui tombe juste est enregistré, et tu peux l’annuler. Un solde que tu as écrit toi-même n’est jamais remplacé sans te demander. Si quelque chose ne va pas, l’onglet `Banques` dit quoi.

> [!IMPORTANT]
> Ton accord dure six mois au plus. Aurum propose de reconnecter la banque quand la fin approche.

## Arrêter
`Retirer` coupe une banque. `Tout retirer` efface aussi ta clé. Tes comptes et tes soldes restent dans Aurum.

## En résumé
- Lecture seule : aucun paiement possible.
- Ton mot de passe reste entre toi et ta banque.
- Ta clé reste sur cet ordinateur.
- Les livrets et les banques hors d’Europe se notent à la main ou avec un relevé.
