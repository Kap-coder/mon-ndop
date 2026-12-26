# Mon Ndop : ton prénom devient un tissu

**▶ Essaie-le en ligne : https://kap-coder.github.io/mon-ndop/**

![Mon Ndop](apercu.jpg)

Exemple de projet pour le hackathon **« Art & Code »** du Club STEAM (Université de Bertoua).
C'est le projet montré dans la vidéo de présentation. Il sert à donner une idée de ce que le thème veut dire, **ce n'est pas un modèle à copier** : le sujet du hackathon est libre.

Inscriptions au hackathon : du lundi 4 au dimanche 17 janvier 2027. Le lien du formulaire sera partagé sur les chaînes du Club STEAM.

## L'idée

Le **ndop** est un tissu royal du Cameroun : des motifs blancs (araignée, lézard, soleil, double gong…) sur un fond teint à l'indigo, rangés dans une grille.

Ici, chacun a son ndop à lui, créé à partir de son prénom :

1. tu écris ton prénom ;
2. le code tisse ton ndop, case par case ;
3. un autre prénom donne un tout autre tissu, mais le même prénom redonne toujours le même ;
4. « Fais-le danser » : le tissu bouge au rythme de la musique (le micro écoute, ou un rythme intégré si le micro est refusé) ;
5. « Le porter » : ton ndop sur un sac et en fond d'écran de téléphone. « Télécharger » l'enregistre en image 1080 × 1920, prête à devenir ton fond d'écran.

On y trouve les quatre côtés d'Art & Code : du **dessin**, de l'**animation**, du **son** et un **objet** qu'on peut utiliser.

## L'ouvrir

- **En ligne**, sur ton téléphone ou ton ordinateur : https://kap-coder.github.io/mon-ndop/
- **Sur ton ordinateur** : bouton vert **Code** → **Download ZIP**, décompresse le dossier, puis double-clique sur `index.html`. La page s'ouvre dans ton navigateur (Chrome, Firefox, Edge…), sans rien installer. Sans connexion internet, les polices changent un peu, mais tout fonctionne.
- Avec git : `git clone https://github.com/Kap-coder/mon-ndop.git`

Pour le micro, le navigateur te demandera l'autorisation. Si tu refuses, le tissu danse quand même sur un rythme intégré.

## Comment le code marche

| Fichier | Rôle |
|---|---|
| `ndop.js` | Le moteur : prénom → nombre → hasard → grille de motifs → dessin. Il ne touche pas à la page. |
| `app.js` | La page : le formulaire, le tissage animé, la danse, la vue « porter », le téléchargement. |
| `index.html`, `style.css` | La mise en page. |

Le cœur du code tient en quelques lignes (version simplifiée de `ndop.js`) :

```js
const graine = nombre("Malika");          // le prénom devient un nombre
const hasard = generateur(graine);        // ce nombre règle un hasard
for (const cellule of grille) {
  cellule.motif = choisir(MOTIFS, hasard); // pour chaque case, on choisit un motif
  dessiner(cellule);                       // et on le dessine en blanc sur l'indigo
}
```

- **`nombre(prenom)`** transforme le texte en un grand nombre (hachage FNV-1a). « Malika » et « malika » donnent le même nombre.
- **`generateur(graine)`** fabrique un hasard *reproductible* (mulberry32) : la même graine donne toujours la même suite de nombres, donc le même tissu.
- **`MOTIFS`** est la liste des motifs : chacun est une petite fonction de dessin sur un canvas, dans un carré de -1 à 1.
- **`composer(prenom, largeur, hauteur)`** prépare tout le tissu : la grille, les motifs (en miroir gauche/droite, comme sur les vrais tissus), leurs rotations, la bordure et le fond indigo.
- **`peindre(ctx, plan, temps, danse)`** dessine le tissu à un instant donné : les cases apparaissent l'une après l'autre (le tissage), puis bougent si on danse.

## À essayer pour aller plus loin

- Ajouter tes propres motifs dans `MOTIFS` (un masque, un tambour, une calebasse…).
- Changer les couleurs : un fond ocre, des motifs noirs, etc.
- Remplacer le prénom par autre chose : une date de naissance, un proverbe, un nom de village…

Ce n'est qu'un exemple : à toi d'inventer ton propre projet !

## Licence

Code sous licence [MIT](LICENSE) : tu peux le reprendre, le modifier et le partager librement, à condition de garder la mention de la licence.
