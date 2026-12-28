# Sept nouveaux jeux pour Darts by JCZ

*Document de travail — propositions à relire avant toute mise en œuvre.*

## Contexte

Le catalogue compte aujourd'hui 21 jeux : classiques (501, Cricket), jeux de couleurs et de paris (Caméléon, Roulette-Couleur, Noir ou Blanc, Pair ou Impair, Chaud & Froid, Trois Couleurs), objectifs et manches (Conquête, Juste Palier, Arc-en-Ciel, Coffre-Fort, Halve-It, Grand Chelem, L'Onde de Choc), duels (Sablier, Échiquier Bicolore), jeux de table partagée (Domino), et jeux de précision, de parcours et de couloir (L'Aimant Central, La Traversée, L'Entre-Deux). Quatre classiques sont déjà inscrits dans `UPCOMING` (Around the Clock, Shanghai, Killer, Bob's 27) : ils ne sont pas comptés ici.

Il reste pourtant des familles de jeux entières inexplorées : lire une main de trois fléchettes, décider de s'arrêter ou de relancer, occuper une grille, fixer soi-même son contrat, prendre la volée d'un adversaire pour cible, comparer une proximité, se disputer une cagnotte commune. Les sept propositions ci-dessous comblent ces manques, sans refaire un jeu existant.

**Objet de ce document** : proposer sept jeux, leurs règles et leur accroche tactile. Aucune ligne de code n'est écrite tant qu'un jeu n'a pas été retenu.

## Principes de conception

- **La cible réelle est la matière première** : ordre du pourtour (`RING_ORDER`, `ringStep`), couleurs des portions (`segmentColor`, `segmentsIn`), anneaux, Bull.
- **Le pavé est un professeur, pas un clavier** : chaque touche annonce ce qu'elle produirait (total, figure, case).
- **Une règle qui tient en une phrase**, un écran, une partie de 3 à 10 minutes.
- **Pas de doublon** avec les 21 jeux existants ni avec les 4 classiques de `UPCOMING`.

## Vue d'ensemble

| # | Jeu | Joueurs | La mécanique neuve | Cousinage assumé | Coût |
|---|-----|---------|--------------------|------------------|------|
| 1 | La Belle Main | 2 à 8 | Des mains de trois fléchettes classées et comparées | Arc-en-Ciel | Moyen |
| 2 | La Grille | 2 à 8 | Une feuille de figures : une case dépensée par volée | Arc-en-Ciel, La Belle Main | Élevé |
| 3 | Vingt-et-Un | 2 à 8 | Rester ou relancer, une fléchette à la fois | Juste Palier, 501 | Faible |
| 4 | Le Contrat | 2 à 8 | Choisir son seuil avant de lancer, le payer si on échoue | Juste Palier | Faible |
| 5 | Le Trône | 2 à 8 | La volée d'un joueur devient la cible des autres | Sablier, Échiquier | Faible |
| 6 | La Mouche | 2 (duel) | La fléchette la plus proche du centre marque, comme à la pétanque | Aimant Central | Faible-moyen |
| 7 | Le Magot | 2 à 8 | Une cagnotte commune que chaque échec fait grossir | Halve-It, Coffre-Fort | Moyen |

---

## 1. La Belle Main

*« Trois fléchettes, une main à classer ; la plus belle empoche la donne. »* — 2 à 8 joueurs.

- Chaque **donne**, tous les joueurs lancent une volée de trois fléchettes et composent une main. Classement, du plus fort au plus faible : **Brelan > Suite > Couleur > Paire > Hauteur**.
- Les anneaux ne changent rien aux figures ; comptent les chiffres 1–20 et la couleur réelle de leur portion. **Suite** = trois chiffres consécutifs (ex. 17–18–19) ; **Couleur** = trois chiffres de la même couleur.
- Le **Bull** est un joker : un seul par main, il prend la valeur qui complète la meilleure figure possible.
- La meilleure main remporte la donne ; les ex æquo la remportent ensemble. Premier à **3 donnes** (réglable 3 / 5). L'ordre de jeu tourne à chaque donne.
- À rang égal, on départage par le chiffre de la figure, puis par le plus haut chiffre.

**Pavé & écran** : un seul mode (numéro + Bull joker), teinté aux couleurs de la cible ; chaque touche annonce la main qu'elle ferait (`S19 → Suite 18-19-20`). Le panneau « main en cours » se met à jour à chaque fléchette.

**Apport** : l'évaluation porte sur le **triplet** de fléchettes et non sur chaque jet isolé. Moteur commun avec La Grille : un seul évaluateur de main à écrire et à tester.

## 2. La Grille

*« Une feuille de figures à remplir, une case par volée. »* — 2 à 8 joueurs.

- Chaque joueur reçoit la même feuille de **huit cases** : Brelan (30), Suite (25), Bull (25), Couleur (20), Anneaux (20), Deux camps (15), Paire (10), Chance (total brut des trois fléchettes, anneaux compris).
- À chaque tour, une volée de trois fléchettes ; le joueur **coche une seule case encore vide** que sa volée valide et empoche ses points. Si aucune case ne convient, il barre une case (0).
- Les figures se lisent sur les chiffres (anneaux ignorés) et les couleurs réelles ; le Bull ne remplace personne dans les figures : il ne remplit que la case Bull et compte dans Chance.
- Définitions : **Anneaux** = un simple, un double et un triple ; **Deux camps** = au moins un chiffre noir et un chiffre blanc.
- Après huit volées, les huit cases sont pleines ; le total le plus élevé gagne (ex æquo = victoire partagée).

**Pavé & écran** : la feuille est l'écran principal ; après chaque fléchette, les cases encore atteignables s'allument, et à la fin de la volée on touche la case à remplir. Chaque touche peut annoncer la ou les cases qu'elle ouvrirait.

**Apport** : l'allocation stratégique des cases — brûler une Paire facile ou garder Brelan pour plus tard — est neuve. Cousin d'Arc-en-Ciel pour la feuille tactile, et de La Belle Main pour les figures.

## 3. Vingt-et-Un

*« Approchez-vous de 21 — mais sachez vous arrêter. »* — 2 à 8 joueurs.

- Chaque joueur construit sa main **une fléchette à la fois**, trois au maximum. Un chiffre vaut sa valeur faciale (l'anneau ne change rien) ; le **Bull vaut 10**.
- Après chaque fléchette, le joueur peut **rester** (arrêter) ou relancer. Dépasser 21 = main perdue. **21 exact = 2 points** ; à défaut, la meilleure main ≤ 21 marque **1 point** (les ex æquo marquent aussi). Premier à **5 points**.
- La troisième fléchette clôt la main d'office ; un 21 atteint l'arrête aussitôt. L'ordre de départ tourne à chaque manche.

**Pavé & écran** : un seul mode (numéro atteint) + Bull à 10, comme Pair ou Impair ; chaque touche affiche le **total projeté** et se teinte (vert à 21, rouge au-delà). Un bouton **Rester** accompagne les trois cases de la main.

**Apport** : première décision d'**arrêt** de l'application — le joueur choisit son risque au lieu de subir un barème fixe. Cousin de Juste Palier pour la projection, mais le seuil est 21 et c'est le joueur qui décide quand s'arrêter.

## 4. Le Contrat

*« Annoncez votre score, puis tenez parole. »* — 2 à 8 joueurs.

- Avant chaque volée, le joueur choisit un **contrat** parmi **40, 60, 80, 100, 120**.
- Il lance ses trois fléchettes (valeurs normales, anneaux compris). Dès que le total atteint le contrat, le tour s'arrête et le joueur **empoche le montant du contrat**.
- Si les trois fléchettes n'atteignent pas le contrat, il **perd** ce montant. Le score peut devenir négatif ; on n'est jamais éliminé.
- Premier à **150 points**.

**Pavé & écran** : une jauge de volée avec le seuil du contrat ; chaque touche affiche le total qu'elle produirait et si le contrat serait atteint (`+20 → 60, contrat rempli`).

**Apport** : le joueur fixe lui-même son seuil avant de lancer — prudent mais lent, ou ambitieux mais risqué. Cousin de Juste Palier (seuil) et de 501 (total de volée), avec une pénalité symétrique inédite.

## 5. Le Trône

*« Détrônez le roi, puis repoussez trois assauts. »* — 2 à 8 joueurs.

- Un **roi** siège avec une **cote** : le total de la volée qui l'a placé sur le trône (trois fléchettes, valeurs normales). Les autres sont **assaillants**, à tour de rôle.
- Chaque assaillant lance trois fléchettes et doit faire **strictement plus que la cote**. S'il y parvient, il devient roi et son total devient la nouvelle cote ; l'ancien roi rejoint la file des assaillants. S'il échoue ou égale, le roi marque une **défense**.
- Le premier roi fixe la cote par une volée inaugurale (hors défense). Le premier à **3 défenses** gagne ; chaque nouveau roi part à zéro.
- Les assaillants se succèdent dans l'ordre de la table après le roi en place.

**Pavé & écran** : la cote s'affiche en grand ; chaque fléchette montre le total courant et ce qu'il reste à faire (`+20 → 65, encore 12`). Le verdict tombe à la troisième fléchette.

**Apport** : la cible n'est pas un barème mais **la volée d'un adversaire** ; celui qui détrône avec un gros score se protège mieux. Cousin de Sablier et d'Échiquier pour la confrontation, mais sans points de vie ni manches.

## 6. La Mouche

*« La fléchette la plus proche du centre empoche la mène. »* — duel à 2 joueurs.

- Chaque **mène**, les deux joueurs lancent trois fléchettes. On classe chaque fléchette par proximité du centre de la cible : **Bullseye > Bull extérieur > Simple intérieur > Triple > Simple extérieur > Double > Manqué**.
- Le joueur dont la meilleure fléchette est plus proche que celle de l'adversaire marque **un point par fléchette à lui strictement plus proche que la meilleure de l'adversaire** (1 à 3 points). Si les deux meilleures sont dans la même zone, la mène est nulle.
- Premier à **5 points**. On alterne qui lance ses trois fléchettes en premier à chaque mène.
- Exemple : `Bullseye, Bull extérieur, Double` contre `Simple intérieur, Simple extérieur, Manqué` → 2 points (le Bullseye et le Bull extérieur passent devant le Simple intérieur adverse).

**Pavé & écran** : sélecteur **Simple intérieur / Simple extérieur** comme L'Aimant Central ; chaque touche affiche son rang de proximité (1 à 6). Un panneau classe les six fléchettes de la mène.

**Apport** : score **relatif** de type pétanque — on ne cumule pas des points fixes, on compare deux volées. Cousin de L'Aimant Central (même échelle de zones, lue à l'envers) et du Sablier (duel).

## 7. Le Magot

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

1. **Règles légères, effet immédiat** : Le Trône, Vingt-et-Un, Le Contrat.
2. **Widgets tactiles dédiés** : La Mouche (sélecteur simple intérieur/extérieur), Le Magot (pioche de contrats).
3. **Moteur de mains commun** : La Belle Main, puis La Grille (même évaluateur de figures, feuille en plus).

Pour chaque jeu, suivre le motif « Ajouter un jeu » du README : entrée dans `GAMES` et accent dans `src/data/games.js`, page `<jeu>.html`, module `src/games/<jeu>.js`, règles pures dans `src/lib/darts.js`, clé dans `src/lib/storage.js`, icône dans `src/lib/icons.js`, déclaration dans `vite.config.js`, `@source` dans `src/style.css`, `<meta>` de `index.html`, section dans `README.md`, tests dans `tests/rules.test.mjs`.

Mutualisations à prévoir :

- `evaluerMain(darts)` → La Belle Main et La Grille.
- `aimantZone` / l'ordre des zones de L'Aimant Central → La Mouche.
- `HALVE_TARGETS`, `halveTargetCounts`, `halveVerdict` → Le Magot.
- L'aperçu du total de volée (jauge + total projeté de Juste Palier / 501) → Le Contrat et Le Trône.

## Vérification

- **Maintenant** : relire les sept fiches et choisir les jeux à construire.
- **Pour chaque jeu implémenté** :
  - tests purs dans `tests/rules.test.mjs` (`npm test`) couvrant les exemples et cas limites de la fiche : comparaison de mains et joker (Belle Main) ; case barrée et feuille complète (Grille) ; bust, arrêt et 21 exact (Vingt-et-Un) ; contrat atteint au 2e jet et contrat manqué (Contrat) ; défense, détrônement et remise à zéro (Trône) ; égalité de zone et décompte 1–3 points (Mouche) ; cagnotte qui grossit, se vide et fait gagner (Magot) ;
  - `npm run build`, puis partie réelle via `npm run dev` pour le contrôle tactile (cibles ≥ 44 px, barre d'actions dans la zone du pouce) ;
  - partie complète sans navigateur avec le harnais DOM Node déjà utilisé pour le Sablier et le Domino (verdicts, annulation, reprise `localStorage`, écran de résultats).
- **Hors périmètre tant qu'aucun jeu n'est retenu** : ne rien ajouter dans `GAMES` ni modifier `UPCOMING`.
