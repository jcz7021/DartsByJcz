# Dix nouveaux jeux pour Darts by JCZ

*Document de travail — propositions à relire avant toute mise en œuvre.*

## Contexte

Le catalogue compte aujourd'hui 19 jeux : classiques (501, Cricket), jeux de couleurs et de paris (Caméléon, Roulette-Couleur, Noir ou Blanc, Pair ou Impair, Chaud & Froid, Trois Couleurs, Échiquier Bicolore), objectifs et manches (Conquête, Juste Palier, Arc-en-Ciel, Coffre-Fort, Halve-It, Grand Chelem), duels (Sablier, Échiquier) et jeux de table partagée (Domino). Quatre classiques sont déjà inscrits dans `UPCOMING` (Around the Clock, Shanghai, Killer, Bob's 27) : ils ne sont pas comptés ici.

Il reste pourtant des familles de jeux entières inexplorées : se déplacer sur le pourtour réel de la cible, construire sa propre cible avec ses premiers jets, lire une main de trois fléchettes, décider de s'arrêter ou de relancer, occuper une grille, comparer une proximité, se disputer une cagnotte commune. Les dix propositions ci-dessous comblent ces manques, sans refaire un jeu existant.

**Objet de ce document** : proposer dix jeux, leurs règles et leur accroche tactile. Aucune ligne de code n'est écrite tant qu'un jeu n'a pas été retenu.

## Principes de conception

- **La cible réelle est la matière première** : ordre du pourtour (`RING_ORDER`, `ringStep`), couleurs des portions (`segmentColor`, `segmentsIn`), anneaux, Bull.
- **Le pavé est un professeur, pas un clavier** : chaque touche annonce ce qu'elle produirait (pas, total, figure, couloir, case).
- **Une règle qui tient en une phrase**, un écran, une partie de 3 à 10 minutes.
- **Pas de doublon** avec les 19 jeux existants ni avec les 4 classiques de `UPCOMING`.

## Vue d'ensemble

| # | Jeu | Joueurs | La mécanique neuve | Cousinage assumé | Coût |
|---|-----|---------|--------------------|------------------|------|
| 1 | La Traversée | 2 à 8 | Avancer sur le pourtour réel (S = 1, D = 2, T = 3 pas) | Conquête, Domino | Moyen |
| 2 | Le Morpion des Zones | 2 (duel) | Gagner des cases par le jet, aligner trois cases | Conquête | Moyen |
| 3 | L'Entre-Deux | 2 à 8 | Les deux premiers jets ouvrent le couloir que le troisième referme | Juste Palier | Faible-moyen |
| 4 | La Belle Main | 2 à 8 | Des mains de trois fléchettes classées et comparées | Arc-en-Ciel | Moyen |
| 5 | La Grille | 2 à 8 | Une feuille de figures : une case dépensée par volée | Arc-en-Ciel, La Belle Main | Élevé |
| 6 | Vingt-et-Un | 2 à 8 | Rester ou relancer, une fléchette à la fois | Juste Palier, 501 | Faible |
| 7 | Le Contrat | 2 à 8 | Choisir son seuil avant de lancer, le payer si on échoue | Juste Palier | Faible |
| 8 | Le Trône | 2 à 8 | La volée d'un joueur devient la cible des autres | Sablier, Échiquier | Faible |
| 9 | La Mouche | 2 (duel) | La fléchette la plus proche du centre marque, comme à la pétanque | Aimant Central | Faible-moyen |
| 10 | Le Magot | 2 à 8 | Une cagnotte commune que chaque échec fait grossir | Halve-It, Coffre-Fort | Moyen |

---

## 1. La Traversée

*« Faites le tour de la cible, un anneau à la fois. »* — 2 à 8 joueurs.

- Tous les pions partent du **20** ; il faut atterrir exactement sur le **3**, son opposé sur la cible.
- Une fléchette ne déplace le pion que si son secteur se trouve à exactement **1, 2 ou 3 pas** du pion sur le pourtour : **Simple = 1 pas, Double = 2 pas, Triple = 3 pas**. Le secteur touché fixe la destination, dans un sens ou dans l'autre.
- Le **Bull** (25 ou 50) est un joker : **+1 pas** dans le sens du choix.
- Trois fléchettes par tour ; le premier à tomber pile sur le 3 gagne. Les pions peuvent se partager un secteur.
- Exemple depuis le 20 : `S1` ou `S5` → +1 ; `D18` ou `D12` → +2 ; `T4` ou `T9` → +3.

**Pavé & écran** : un anneau de 20 secteurs montre les pions ; les six secteurs utiles s'allument avec leur pas (`S → +1`, `D → +2`, `T → +3`), le Bull affiche `+1`. Les autres touches restent actives pour enregistrer un jet sans effet.

**Apport** : le pourtour réel devient un plateau de jeu. Réutilise `RING_ORDER`, `ringStep` et `oppositeNumber` de `src/lib/darts.js`, aujourd'hui exploités seulement par Halve-It.

## 2. Le Morpion des Zones

*« Trois cases alignées, et la grille est à vous. »* — duel à 2 joueurs.

- Une grille **3 × 3** : en colonnes **Simple / Double / Triple**, en lignes **Bas (1–7) / Milieu (8–14) / Haut (15–20)**.
- **Un seul jet par tour.** La fléchette prend la case libre où elle tombe (simple intérieur et extérieur comptent comme Simple). Case déjà prise ou hors grille : le tour passe.
- Le **Bull** est un joker : il prend n'importe quelle case libre, au choix.
- Trois cases alignées (ligne, colonne, diagonale) gagnent la grille ; grille pleine = nulle. On joue en **deux grilles gagnantes**.

**Pavé & écran** : la grille est le plan de jeu principal ; chaque touche est reliée à sa case, les cases libres s'allument. Le joueur voit immédiatement quelle case il vise et laquelle il offrirait en se ratant.

**Apport** : premier jeu de stratégie où le jet *est* le placement ; on vise autant pour occuper que pour bloquer. Seul jeu de la sélection à un jet par tour — à valider. Point à trancher : un jet dans une case libre non voulue la prend (proposé) ou peut être refusé.

## 3. L'Entre-Deux

*« Ouvrez un couloir avec deux fléchettes, refermez-le avec la troisième. »* — 2 à 8 joueurs.

- Dans chaque volée, les **deux premières fléchettes** (chiffres 1 à 20, anneaux ignorés) ouvrent un couloir entre leurs deux numéros. La **troisième** doit tomber strictement entre eux.
- Couloir refermé : il rapporte **21 − l'écart** entre les bornes — 19 points pour un couloir de deux chiffres (17–19 → 18), 10 points pour un écart de 11, 2 points pour 1–20. Sinon 0. Deux chiffres identiques ou voisins n'ouvrent aucun couloir.
- Le **Bull** est un joker : en borne, il prend la valeur 1 ou 20 la plus payante ; en fermeture, il referme n'importe quel couloir.
- Trois fléchettes par tour, premier à **50 points** (objectif réglable 30 / 50 / 70).

**Pavé & écran** : après la deuxième fléchette, la bande du couloir s'affiche et s'allume sur le pavé ; chaque touche annonce le gain (`S18 → +19`). Un Bull en borne montre la borne qu'il adoptera.

**Apport** : la cible n'est plus donnée par le barème, elle est construite par les deux premiers jets. Le joueur choisit entre un couloir large qui rapporte peu et un couloir étroit qui rapporte gros.

## 4. La Belle Main

*« Trois fléchettes, une main à classer ; la plus belle empoche la donne. »* — 2 à 8 joueurs.

- Chaque **donne**, tous les joueurs lancent une volée de trois fléchettes et composent une main. Classement, du plus fort au plus faible : **Brelan > Suite > Couleur > Paire > Hauteur**.
- Les anneaux ne changent rien aux figures ; comptent les chiffres 1–20 et la couleur réelle de leur portion. **Suite** = trois chiffres consécutifs (ex. 17–18–19) ; **Couleur** = trois chiffres de la même couleur.
- Le **Bull** est un joker : un seul par main, il prend la valeur qui complète la meilleure figure possible.
- La meilleure main remporte la donne ; les ex æquo la remportent ensemble. Premier à **3 donnes** (réglable 3 / 5). L'ordre de jeu tourne à chaque donne.
- À rang égal, on départage par le chiffre de la figure, puis par le plus haut chiffre.

**Pavé & écran** : un seul mode (numéro + Bull joker), teinté aux couleurs de la cible ; chaque touche annonce la main qu'elle ferait (`S19 → Suite 18-19-20`). Le panneau « main en cours » se met à jour à chaque fléchette.

**Apport** : l'évaluation porte sur le **triplet** de fléchettes et non sur chaque jet isolé. Moteur commun avec La Grille : un seul évaluateur de main à écrire et à tester.

## 5. La Grille

*« Une feuille de figures à remplir, une case par volée. »* — 2 à 8 joueurs.

- Chaque joueur reçoit la même feuille de **huit cases** : Brelan (30), Suite (25), Bull (25), Couleur (20), Anneaux (20), Deux camps (15), Paire (10), Chance (total brut des trois fléchettes, anneaux compris).
- À chaque tour, une volée de trois fléchettes ; le joueur **coche une seule case encore vide** que sa volée valide et empoche ses points. Si aucune case ne convient, il barre une case (0).
- Les figures se lisent sur les chiffres (anneaux ignorés) et les couleurs réelles ; le Bull ne remplace personne dans les figures : il ne remplit que la case Bull et compte dans Chance.
- Définitions : **Anneaux** = un simple, un double et un triple ; **Deux camps** = au moins un chiffre noir et un chiffre blanc.
- Après huit volées, les huit cases sont pleines ; le total le plus élevé gagne (ex æquo = victoire partagée).

**Pavé & écran** : la feuille est l'écran principal ; après chaque fléchette, les cases encore atteignables s'allument, et à la fin de la volée on touche la case à remplir. Chaque touche peut annoncer la ou les cases qu'elle ouvrirait.

**Apport** : l'allocation stratégique des cases — brûler une Paire facile ou garder Brelan pour plus tard — est neuve. Cousin d'Arc-en-Ciel pour la feuille tactile, et de La Belle Main pour les figures.

## 6. Vingt-et-Un

*« Approchez-vous de 21 — mais sachez vous arrêter. »* — 2 à 8 joueurs.

- Chaque joueur construit sa main **une fléchette à la fois**, trois au maximum. Un chiffre vaut sa valeur faciale (l'anneau ne change rien) ; le **Bull vaut 10**.
- Après chaque fléchette, le joueur peut **rester** (arrêter) ou relancer. Dépasser 21 = main perdue. **21 exact = 2 points** ; à défaut, la meilleure main ≤ 21 marque **1 point** (les ex æquo marquent aussi). Premier à **5 points**.
- La troisième fléchette clôt la main d'office ; un 21 atteint l'arrête aussitôt. L'ordre de départ tourne à chaque manche.

**Pavé & écran** : un seul mode (numéro atteint) + Bull à 10, comme Pair ou Impair ; chaque touche affiche le **total projeté** et se teinte (vert à 21, rouge au-delà). Un bouton **Rester** accompagne les trois cases de la main.

**Apport** : première décision d'**arrêt** de l'application — le joueur choisit son risque au lieu de subir un barème fixe. Cousin de Juste Palier pour la projection, mais le seuil est 21 et c'est le joueur qui décide quand s'arrêter.

## 7. Le Contrat

*« Annoncez votre score, puis tenez parole. »* — 2 à 8 joueurs.

- Avant chaque volée, le joueur choisit un **contrat** parmi **40, 60, 80, 100, 120**.
- Il lance ses trois fléchettes (valeurs normales, anneaux compris). Dès que le total atteint le contrat, le tour s'arrête et le joueur **empoche le montant du contrat**.
- Si les trois fléchettes n'atteignent pas le contrat, il **perd** ce montant. Le score peut devenir négatif ; on n'est jamais éliminé.
- Premier à **150 points**.

**Pavé & écran** : une jauge de volée avec le seuil du contrat ; chaque touche affiche le total qu'elle produirait et si le contrat serait atteint (`+20 → 60, contrat rempli`).

**Apport** : le joueur fixe lui-même son seuil avant de lancer — prudent mais lent, ou ambitieux mais risqué. Cousin de Juste Palier (seuil) et de 501 (total de volée), avec une pénalité symétrique inédite.

## 8. Le Trône

*« Détrônez le roi, puis repoussez trois assauts. »* — 2 à 8 joueurs.

- Un **roi** siège avec une **cote** : le total de la volée qui l'a placé sur le trône (trois fléchettes, valeurs normales). Les autres sont **assaillants**, à tour de rôle.
- Chaque assaillant lance trois fléchettes et doit faire **strictement plus que la cote**. S'il y parvient, il devient roi et son total devient la nouvelle cote ; l'ancien roi rejoint la file des assaillants. S'il échoue ou égale, le roi marque une **défense**.
- Le premier roi fixe la cote par une volée inaugurale (hors défense). Le premier à **3 défenses** gagne ; chaque nouveau roi part à zéro.
- Les assaillants se succèdent dans l'ordre de la table après le roi en place.

**Pavé & écran** : la cote s'affiche en grand ; chaque fléchette montre le total courant et ce qu'il reste à faire (`+20 → 65, encore 12`). Le verdict tombe à la troisième fléchette.

**Apport** : la cible n'est pas un barème mais **la volée d'un adversaire** ; celui qui détrône avec un gros score se protège mieux. Cousin de Sablier et d'Échiquier pour la confrontation, mais sans points de vie ni manches.

## 9. La Mouche

*« La fléchette la plus proche du centre empoche la mène. »* — duel à 2 joueurs.

- Chaque **mène**, les deux joueurs lancent trois fléchettes. On classe chaque fléchette par proximité du centre de la cible : **Bullseye > Bull extérieur > Simple intérieur > Triple > Simple extérieur > Double > Manqué**.
- Le joueur dont la meilleure fléchette est plus proche que celle de l'adversaire marque **un point par fléchette à lui strictement plus proche que la meilleure de l'adversaire** (1 à 3 points). Si les deux meilleures sont dans la même zone, la mène est nulle.
- Premier à **5 points**. On alterne qui lance ses trois fléchettes en premier à chaque mène.
- Exemple : `Bullseye, Bull extérieur, Double` contre `Simple intérieur, Simple extérieur, Manqué` → 2 points (le Bullseye et le Bull extérieur passent devant le Simple intérieur adverse).

**Pavé & écran** : sélecteur **Simple intérieur / Simple extérieur** comme L'Aimant Central ; chaque touche affiche son rang de proximité (1 à 6). Un panneau classe les six fléchettes de la mène.

**Apport** : score **relatif** de type pétanque — on ne cumule pas des points fixes, on compare deux volées. Cousin de L'Aimant Central (même échelle de zones, lue à l'envers) et du Sablier (duel).

## 10. Le Magot

*« Faites grossir la cagnotte, puis empochez-la. »* — 2 à 8 joueurs.

- Une **cagnotte commune** démarre à 10 points ; un **contrat** est affiché, tiré au sort parmi les cibles simples du catalogue Halve-It (« un Bull », « un double », « un triple », « trois couleurs », « même couleur », « 60 points ou plus »…).
- Les joueurs tentent le contrat à tour de rôle, une volée de trois fléchettes chacun. Chaque **échec verse 10 points** dans la cagnotte, sans toucher au score du joueur.
- Le **premier qui remplit le contrat empoche la cagnotte** : la manche s'arrête, la cagnotte repart à 10, un nouveau contrat est tiré et le premier joueur tourne. Si personne ne réussit, la cagnotte reste acquise pour le contrat suivant.
- Premier à **100 points**. Les scores ne baissent jamais.

**Pavé & écran** : le contrat est surligné sur le pavé (les touches qui le valident s'allument) ; la cagnotte et les scores restent visibles en permanence.

**Apport** : une récompense **commune** que l'on se dispute — les échecs des uns font la fortune du suivant. Réutilise `halveTargetCounts`, `halveVerdict` et le catalogue `HALVE_TARGETS` de `src/lib/darts.js` pour les contrats ; cousin de Coffre-Fort et du Domino pour l'état partagé par la table.

---

## Si tu veux les construire ensuite

Ordre suggéré, par lot, une fois les jeux retenus :

1. **Règles légères, effet immédiat** : Le Trône, Vingt-et-Un, L'Entre-Deux, Le Contrat.
2. **Widgets tactiles dédiés** : La Traversée (anneau des 20 secteurs), La Mouche (sélecteur simple intérieur/extérieur), Le Morpion des Zones (grille et correspondance touches → cases), Le Magot (pioche de contrats).
3. **Moteur de mains commun** : La Belle Main, puis La Grille (même évaluateur de figures, feuille en plus).

Pour chaque jeu, suivre le motif « Ajouter un jeu » du README : entrée dans `GAMES` et accent dans `src/data/games.js`, page `<jeu>.html`, module `src/games/<jeu>.js`, règles pures dans `src/lib/darts.js`, clé dans `src/lib/storage.js`, icône dans `src/lib/icons.js`, déclaration dans `vite.config.js`, `@source` dans `src/style.css`, `<meta>` de `index.html`, section dans `README.md`, tests dans `tests/rules.test.mjs`.

Mutualisations à prévoir :

- `evaluerMain(darts)` → La Belle Main et La Grille.
- `RING_ORDER`, `ringStep`, `oppositeNumber` → La Traversée.
- `aimantZone` / l'ordre des zones de L'Aimant Central → La Mouche.
- `HALVE_TARGETS`, `halveTargetCounts`, `halveVerdict` → Le Magot.
- L'aperçu du total de volée (jauge + total projeté de Juste Palier / 501) → Le Contrat et Le Trône.

## Vérification

- **Maintenant** : relire les dix fiches, trancher les deux points ouverts (un jet par tour au Morpion ; prise obligatoire de la case atteinte) et choisir les jeux à construire.
- **Pour chaque jeu implémenté** :
  - tests purs dans `tests/rules.test.mjs` (`npm test`) couvrant les exemples et cas limites de la fiche : pas de déplacement hors distance et Bull +1 (Traversée) ; prise de case, joker Bull, alignement (Morpion) ; Bull joker en borne et en fermeture (Entre-Deux) ; comparaison de mains et joker (Belle Main) ; case barrée et feuille complète (Grille) ; bust, arrêt et 21 exact (Vingt-et-Un) ; contrat atteint au 2e jet et contrat manqué (Contrat) ; défense, détrônement et remise à zéro (Trône) ; égalité de zone et décompte 1–3 points (Mouche) ; cagnotte qui grossit, se vide et fait gagner (Magot) ;
  - `npm run build`, puis partie réelle via `npm run dev` pour le contrôle tactile (cibles ≥ 44 px, barre d'actions dans la zone du pouce) ;
  - partie complète sans navigateur avec le harnais DOM Node déjà utilisé pour le Sablier et le Domino (verdicts, annulation, reprise `localStorage`, écran de résultats).
- **Hors périmètre tant qu'aucun jeu n'est retenu** : ne rien ajouter dans `GAMES` ni modifier `UPCOMING`.
