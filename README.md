# Darts by JCZ

Application de comptage de scores pour jeux de fléchettes, déclinée en **deux versions
issues du même code source** :

- **Version web** : site statique en **Vanilla JS + Vite + Tailwind CSS v4**, sans framework UI.
- **Version Android hors ligne** : APK autonome empaqueté avec **Capacitor 9** (WebView) —
  aucun réseau, aucun hébergement, 26 jeux et la police Inter embarqués dans l'APK. Voir
  [Application Android (APK hors ligne)](#application-android-apk-hors-ligne).

Interface sombre, sobre et **pensée pour le tactile** : grandes cibles (≥ 44 px), barre
d'actions fixée dans la zone du pouce, pas de zoom involontaire au double-tap. La mise en
page est avant tout dessinée pour la **tablette**, en paysage comme en portrait.

## Interface

- **Palette « ardoise, laiton & sisal »** : fonds en ardoise chaude désaturée (au lieu du bleu
  nuit), textes en blanc cassé tirant vers le sisal de la cible, accents en OKLCH à chroma
  modéré — brique, sauge, laiton, crème — pour cohabiter sans jamais crier. Tous les textes
  d'accent gardent un contraste ≥ 4,5:1 sur les surfaces (`src/style.css`, bloc `@theme`).
- **Un sens par couleur** : le **laiton** (ambre) marque ce qui est actif ou à faire — joueur
  dont c'est le tour, multiplicateur choisi, option sélectionnée, action principale ; la
  **sauge** (vert) marque ce qui est acquis ; la **brique** (rouge) ce qui est perdu ou
  interdit. Les pigments propres à chaque jeu (bleu des froids, violet des quartiers, crème
  des portions…) restent inchangés.
- **Deux colonnes en paysage tablette** (≥ 1024 px) : bandeau de joueurs en tête (une tuile
  par joueur, score à droite), panneaux de suivi à gauche, pavé à droite — toujours visible,
  et qui reste collé sous la barre d'actions quand la colonne de gauche défile. Les touches
  s'étirent selon la hauteur d'écran (`--spacing-key`, `--spacing-key-sm`). Sur téléphone
  et en portrait, tout s'empile dans l'ordre : bandeau, panneaux, pavé.
- **Accueil** : catalogue en grille (1, 2 ou 3 colonnes selon la largeur), filtre et marque
  épinglés ensemble en tête, cartes à tuile teintée (plus de halo), pastille « Partie en
  cours » en laiton.
- **Lisibilité** : plus aucun texte sous 11 px ; `ink-600`, trop sombre pour être lu, ne
  sert plus de couleur de texte — les mentions discrètes passent par `ink-500`, remonté à
  5,5:1 sur les cartes.

### Sens conseillé par jeu

Mesuré sur tablette Android (Chrome émulé, 4 joueurs) : **portrait 776×1019** et
**paysage 1163×632**. Un sens est conseillé quand lui seul garde **tout le pavé visible
au premier écran, sans défilement** ; « Les deux sens » quand les deux conviennent.

| Jeu | Sens conseillé | Ce que disent les mesures |
| --- | --- | --- |
| 501 | Les deux | tout tient dans les deux sens |
| Cricket | **Portrait** | grille plus large ; en paysage, cases à 46 px à 8 joueurs |
| Conquête des 4 Territoires | Les deux | tout tient dans les deux sens |
| Le Juste Palier | Les deux | tout tient dans les deux sens |
| Le Caméléon | **Paysage** | en portrait, le pavé dépasse de 37 px |
| La Roulette-Couleur | **Paysage** | en portrait, le pavé dépasse de 181 px |
| Le Coffre-Fort | **Paysage** | en portrait, le pavé dépasse de 67 px |
| Arc-en-Ciel | **Portrait** | en paysage, la rangée Manqué / Bulls dépasse de 29 px |
| Halve-It | **Portrait** | en paysage, l'astuce sous le pavé dépasse de 13 px |
| L'Onde de Choc | Les deux | pavé entier dans les deux sens |
| Le Sablier Rouge & Vert | **Paysage** | en portrait, le pavé ne tient qu'à 4 px près |
| Le Domino des Couleurs | **Paysage** | en portrait, le pavé dépasse de 55 px |
| Le Grand Chelem | **Paysage** | en portrait, le pavé dépasse de 179 px |
| L'Aimant Central | Les deux | zones sur une rangée : pavé entier dans les deux sens |
| Noir ou Blanc | **Paysage** | en portrait, le pavé dépasse de 15 px |
| Chaud & Froid | Les deux | tout tient dans les deux sens |
| Pair ou Impair | **Paysage** | en portrait, le pavé dépasse de 7 px |
| Trois Couleurs | **Paysage** | en portrait, le pavé dépasse de 69 px |
| L'Échiquier Bicolore | Les deux | tout tient dans les deux sens |
| La Traversée | **Paysage** | en portrait, le pavé dépasse de 221 px |
| L'Entre-Deux | Les deux | tout tient dans les deux sens |
| Around the Clock | Les deux | tout tient dans les deux sens |
| Shanghai | Les deux | tout tient dans les deux sens |
| Conquête de cible | Les deux | tout tient dans les deux sens |
| Marée montante | Les deux | tout tient dans les deux sens |
| Guerre des Couleurs | Les deux | tout tient dans les deux sens |

Cette recommandation (`orientation` dans `GAMES` : `landscape`, `portrait` ou `both`) est
affichée à trois endroits :

- **Fiche du jeu** (écran de configuration) : encart en laiton en tête, « Format conseillé :
  Paysage » ou « Portrait », avec « Vous êtes dans le bon sens » ou « Tablette à tourner »
  selon le sens courant ; mention neutre « Confortable dans les deux sens » sinon. Le sens
  courant est lu en CSS (`portrait:` / `landscape:`), donc l'encart suit la rotation sans
  re-rendu.
- **Accueil** : pastille « Paysage conseillé » / « Portrait conseillé » en laiton sur la
  carte du jeu, « Les deux sens » en neutre.
- **En jeu** : rappel compact « ⟳ Paysage » ou « ⟳ Portrait » dans la barre du haut quand
  la tablette est tenue dans l'autre sens (masqué sous 700 px de large).

En paysage, les jeux dont les deux panneaux de gauche étaient plus hauts que l'écran
(Traversée, Roulette-Couleur, Grand Chelem, Trois Couleurs, Domino, Caméléon, Noir ou
Blanc, Pair ou Impair, Coffre-Fort) les placent **côte à côte** (`panelsSplit: true` dans
`playArea`) : plus rien à faire défiler. Les astuces statiques sous le pavé s'effacent en
paysage tablette (`lg:hidden`) quand la volée dit déjà la même chose. Avec 5 joueurs ou
plus, le bandeau **ramène la tuile du joueur actif** au centre (`revealActivePlayer`).

## Démarrage

```bash
npm install
npm run dev      # http://localhost:5173
```

| Commande          | Rôle                                             |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Serveur de développement (rechargement à chaud)   |
| `npm run build`   | Build de production dans `dist/`                  |
| `npm run preview` | Sert le build de production                       |
| `npm test`        | Tests des règles de jeu (aucune dépendance)       |

### Application Android (APK hors ligne)

Le dossier `android/` est un projet **Capacitor 9** qui embarque `dist/` dans une
WebView : les 26 pages, la police Inter et les règles fonctionnent sans réseau.
Il faut Android Studio avec le SDK Android (API 37, `compileSdkVersion` de
`android/variables.gradle`).

| Commande                | Rôle                                                          |
| ----------------------- | ------------------------------------------------------------- |
| `npm run android:sync`  | Reconstruit `dist/` et le copie dans le projet Android        |
| `npm run android:open`  | Ouvre `android/` dans Android Studio                          |
| `npm run android:apk`   | Construit l'APK de debug (Windows, via `gradlew.bat`)          |
| `npm run android:assets`| Régénère icônes et écrans de démarrage depuis `assets/icon.svg` |

En ligne de commande, Gradle trouve le SDK via `android/local.properties`
(fichier local, ignoré par Git, créé par Android Studio) ou la variable
`ANDROID_HOME`.

APK produit : `android/app/build/outputs/apk/debug/app-debug.apk`. Le copier sur
la tablette (ou `adb install -r …`) puis autoriser l'installation depuis une
source inconnue. Il est signé avec la clé de debug : pour une mise à jour,
réinstaller par-dessus sans désinstaller, sinon les parties en cours sont
perdues. Changer `appId` dans `capacitor.config.json` après la première
installation crée une seconde application.

`cap sync android` (appelé par `android:sync` et `android:apk`) recopie `dist/`
dans `android/app/src/main/assets/public/` puis met à jour la liste des plugins
et les dépendances Gradle. Le dossier `assets/public/` est généré et ignoré par
Git : on ne l'édite jamais à la main.

#### Que refaire selon la modification

| Modification                                                       | À faire                                                                                                                                                                                                     |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Code d'un jeu, CSS, règle, écran existant                         | `npm run android:apk` (rebuild web + copie + APK). Rien à modifier dans `android/`.                                                                                                                         |
| Nouvelle page de jeu                                               | Déclarer le HTML dans `build.rollupOptions.input` de `vite.config.js` (comme les 26 pages existantes), puis `npm run android:apk`. Sans cette entrée, Vite ne produit pas le HTML : le lien du catalogue mène à une page introuvable dans l'APK. |
| `capacitor.config.json` (`appId`, `appName`, `SystemBars`…)        | `npm run android:sync`, puis reconstruire l'APK (`npm run android:apk` enchaîne déjà les deux).                                                                                                             |
| Nouveau plugin Capacitor (`@capacitor/…`)                         | `npm install`, puis `npm run android:sync` (met à jour Gradle et `capacitor.plugins.json`), puis reconstruire.                                                                                              |
| Icône ou écran de démarrage                                        | Remplacer `assets/icon.svg`, lancer `npm run android:assets`, puis reconstruire.                                                                                                                            |
| Code natif (Java, `AndroidManifest.xml`, thème, `strings.xml`)     | Éditer sous `android/app/src/main/`, puis reconstruire.                                                                                                                                                     |

Pour déboguer la WebView dans l'APK de debug, brancher la tablette en débogage
USB et ouvrir `chrome://inspect` sur le PC : pages, console et réseau sont
inspectables comme dans Chrome.

## Jeux disponibles

### 501 (301 / 701)

- Saisie **fléchette par fléchette** : Simple / Double / Triple, Bull extérieur (25) et Bullseye (50).
- Score du tour calculé en direct, validé en fin de tour.
- **Détection des busts** : score négatif, reste de 1, ou zéro atteint hors double.
  Le score est restauré et le clavier verrouillé jusqu'à validation.
- **Sortie suggérée** à chaque score (`T20 · T20 · Bull` pour 170), avec les
  bogey numbers (159, 162, 163, 165, 166, 168, 169) signalés comme sans solution.
- **Annulation illimitée** : chaque jet empile un instantané, l'annulation peut
  remonter au-delà du tour en cours.
- Statistiques de fin de partie : moyenne 3 fléchettes, meilleur tour, volées 100+, 180.

### Conquête des 4 Territoires

- La cible est découpée en quatre quartiers cardinaux — Nord `5 20 1 18 4`, Est `13 6 10 15 2`,
  Sud `17 3 19 7 16`, Ouest `8 11 14 9 12` — affichés en carré, chacun dans la moitié qui
  correspond à sa direction réelle.
- Une fléchette alimente le quartier de son numéro (simple, double ou triple).
  Un quartier est **validé** à 50 points, cumulés sur autant de tours que nécessaire
  (objectif réglable à 50, 75 ou 100 au lancement).
- Le **Bullseye est un joker** : ses 25 ou 50 points se placent dans le quartier de son
  choix, en touchant le quartier visé. Les quartiers déjà validés sortent du choix.
- Le premier joueur à valider les quatre quartiers remporte la partie.
- Le panneau indique en permanence le quartier le plus proche de la validation.

### Cricket

- Cibles 20 → 15 puis Bull, trois marques par cible (notation `/`, `X`, `⊗`).
- **Grille tactile** : une colonne par joueur, seule la colonne active est cliquable.
- Marques excédentaires converties en points tant qu'un adversaire n'a pas fermé la cible.
- Mode **Cut-throat** : les points vont aux adversaires encore ouverts.
- Le Bull extérieur (25) pose une marque, le Bullseye (50) en pose deux.

### Le Juste Palier

- Cinq manches, cinq fourchettes à atteindre en **trois fléchettes** :
  `15 → 25`, `26 → 35`, `36 → 45`, `46 → 55`, puis plus de 55.
- **Pile dans le palier : 2 points.** À un ou deux points près : 1 point de
  consolation. Au-delà : rien — le total ne redescend jamais, une volée trop
  forte est perdue.
- **Une fléchette manquée annule d'office le palier** : la volée s'arrête là
  (les fléchettes restantes ne sont pas lancées) et ne rapporte aucun point,
  même si le total tombe juste.
- **Jauge du palier** : la bande verte est la cible, le curseur suit le total de
  la volée en direct et prend la couleur du verdict (vert, ambre, neutre).
- **Total projeté sur chaque touche** : le pavé annonce le total qu'une
  fléchette produirait, et s'allume quand il entre dans le palier — de quoi
  doser sa force avant de lâcher.
- Détail manche par manche en fin de partie, avec le total de chaque volée.

### Le Caméléon

- La cible alterne deux couleurs de fond : **noir** — `20 18 13 10 2 3 7 8 14 12` — et **crème**
  pour tous les autres secteurs ; les anneaux et le centre portent, eux, du rouge ou du vert.
- À son tour, le joueur **choisit sa couleur de départ**, noir ou blanc, puis tient l'alternance
  sur ses trois fléchettes : `noir → blanc → noir`, ou `blanc → noir → blanc`.
- **1 point** par fléchette dans la couleur attendue, **+1** si l'alternance est tenue sur les trois.
- **Joker bicolore** : un double, un triple ou le centre tient la position quelle que soit la
  couleur attendue et ajoute **2 points bonus** — 3 points pour la fléchette.
- **Pavé aux couleurs de la cible** : chaque touche est teintée en noir ou en crème selon son
  numéro, et s'allume quand elle tient la position en cours ; en Double ou Triple, toutes prennent
  la couleur de leur anneau et le pavé devient un plateau de jokers.
- **Panneau de séquence** : trois cases — couleur attendue, jet reçu, points marqués. Le tour
  s'enchaîne dès la troisième fléchette, aussi le panneau rejoue-t-il la volée précédente tant que
  la couleur de départ n'est pas choisie.
- Premier à **20 points** (objectif réglable à 10, 20 ou 30 au lancement).

### La Roulette-Couleur

- Les quatre couleurs du plateau sont celles d'une cible réelle : les **portions** alternent noir et
  blanc, leurs **anneaux** portent l'autre couleur — rouge sur les numéros noirs, vert sur les crèmes,
  comme le triple 20 rouge et le triple 19 vert. Bullseye rouge, bull extérieur vert.
- Avant chaque tour, l'adversaire **annonce une couleur interdite** : d'une touche, ou tirée au sort
  par la **roulette**, qui fait défiler les couleurs en ralentissant avant de s'arrêter.
- Les trois fléchettes tombées dans les autres couleurs rapportent leur valeur faciale ; celles qui
  tombent dans la couleur interdite **ne rapportent rien et coûtent leur valeur**. Une fléchette hors
  cible n'a pas de couleur : elle ne coûte jamais rien.
- **Pavé aux couleurs de la cible** : chaque touche prend la couleur de sa portion en Simple, celle de
  son anneau en Double et Triple — la pastille du coin annonce l'anneau sans changer de mode. Les
  touches de la couleur interdite sont **hachurées**, et restent actives : c'est par elles qu'on
  enregistre le jet qui coûte.
- L'annonce reste modifiable jusqu'au premier jet, et le pavé n'ouvre qu'une fois la couleur connue.
- **Cinq tours par joueur** (réglable à 3 ou 7), le score cumulé le plus élevé l'emporte ; les ex æquo
  gagnent ensemble. Détail tour par tour en fin de partie, avec les volées sans faute et les
  fléchettes interdites.

### Le Coffre-Fort

- La combinaison se **compose à la main** avant la partie : de **3 à 10 serrures**, chacune une
  **couleur** de la cible — n'importe laquelle de ses zones l'ouvre — ou un **jet précis**, secteur
  en simple, double ou triple, ou centre. Elle est ensuite affichée en clair : ce n'est pas un code
  à deviner, c'est un parcours à reproduire sur la cible.
- Les serrures s'ouvrent **dans l'ordre** de la combinaison ou **en désordre**, au choix au
  lancement. En désordre, la serrure visée exactement l'emporte sur la couleur où la fléchette est
  simplement tombée : viser T20 ouvre le T20, même si un rouge traîne encore dans le code.
- Chaque joueur a **trois fléchettes par volée** et sa propre progression sur ce même code, qu'il
  garde d'une volée à l'autre. Le premier à avoir ouvert toutes ses serrures ouvre le coffre.
- **Coffre du joueur actif** : ses serrures, ouvertes ou visées — la serrure à ouvrir est cerclée
  d'ambre dans l'ordre, toutes les fermées le sont en désordre.
- **Pavé aux couleurs de la cible** : la portion en Simple, l'anneau en Double et Triple. Les
  touches qui ouvriraient une serrure sont **cerclées d'ambre**, si bien qu'une serrure en double
  ne s'allume qu'une fois Double choisi.
- Le composeur sait aussi **tirer le code au sort** d'un doigt, à retoucher ensuite serrure par
  serrure.

### Arc-en-Ciel

- Deux couleurs à réunir : **cinq chiffres blancs et cinq chiffres noirs**, tous différents. Ce sont
  les portions de la cible réelle — noirs `20 18 13 10 2 3 7 8 14 12`, crème pour les autres — et
  non les pairs et les impairs.
- La **feuille de score sert de pavé** : chaque couleur a sa grille de dix chiffres, on touche celui
  qui vient d'être atteint et sa case se coche. Un seul geste par fléchette, et l'anneau ne change
  rien — c'est le numéro qui compte, et sa couleur avec lui.
- Un chiffre **déjà coché**, ou une couleur **déjà complète**, ne rapporte plus rien : la fléchette
  est perdue, mais elle reste au compte de la volée (« Déjà coché », « Couleur pleine »).
- Le **Bull est un joker** : le 25 valide un chiffre au choix, le Bullseye 50 en valide deux, dans
  une couleur ou dans les deux. Les cases qu'il peut encore cocher sont cerclées d'ambre ; tant que
  ses cases ne sont pas posées, la fléchette n'est pas décomptée et le choix reste annulable.
- Trois fléchettes par volée, le premier à réunir ses deux couleurs gagne. Objectif réglable à 3, 5
  ou 7 chiffres par couleur au lancement (5 par défaut).

### Halve-It

- Une **suite de manches**, chacune avec sa cible. Les trois fléchettes qui ne rapportent
  rien et le total du joueur est **divisé par deux**, arrondi au supérieur : 25 devient 13,
  et un joueur tombé à zéro y reste.
- **Version officielle en 12 manches** — `20`, un double, `19`, un triple, `18`, trois couleurs,
  `17`, un score exact tiré au sort, `16`, même couleur, `15`, le Bull.
- **Variante composée à la main** : un catalogue de **98 cibles** rangées en sections, une
  recherche qui met de côté casse et accents, et des variantes nommées qu'on garde d'une
  partie à l'autre.
- Les **six défis** se lisent sur le pourtour de la cible : trois couleurs, même couleur,
  trois adjacents, La Ligne (`20 · Bull · 3`), Les Haies (`19 · 16 · 11`), La Suite
  (`20 · 1 · 18`). L'ordre des fléchettes y compte.
- Le **Bullseye est un double** et le Bull extérieur un vert : les deux comptent sur les
  manches à couleur, comme sur une vraie cible.
- **Pavé aux couleurs de la cible**, qui cercle d'ambre les touches marquantes — sur un défi
  qui réclame un jet précis, seules s'allument celles qui répondent à la question posée.
- La manche « Points libres » ouvre un **clavier numérique** (0 à 180) à la place du pavé ;
  zéro y est une manche perdue comme une autre.

### L’Onde de Choc

- Un jeu centrifuge : **la première fléchette de chaque volée doit viser le Bull**. C'est elle
  qui décide de tout, et le pavé le rappelle — sa case s'annonce « Bull requis » tant qu'elle
  n'est pas lancée.
- **Touché — Bull extérieur (25) ou Bullseye (50) —, elle crée une onde de choc : les deux
  fléchettes suivantes valent le double de leur valeur faciale.** Raté, elles ne comptent que
  leurs points normaux.
- **La première fléchette compte toujours sa valeur faciale** : elle propulse le score, elle
  n'en profite jamais. Un Bullseye en tête vaut donc 50, puis 100 de plus sur un T20 doublé —
  290 points pour la volée parfaite (`Bull 50 + T20 + T20`).
- **Le pavé annonce le gain réel de chaque touche** : `+60` sur un T20 en tête de volée, `+120`
  dès que l'onde est ouverte, et `+100` sur le Bullseye doublé. Le multiplicateur (Simple,
  Double, Triple) est remis à zéro à chaque fléchette, et le pavé suit.
- **Panneau de volée** : trois cases — le jet, les points rapportés, et le doublement subi. La
  volée se clôt à la troisième fléchette ; le panneau rejoue alors celle du joueur précédent
  tant que la suivante n'a pas commencé.
- Premier à **150 points** (objectif réglable à 100, 150 ou 200 au lancement). Détail volée par
  volée en fin de partie, les ondes de choc en ambre.

### Le Sablier Rouge & Vert

- Un **duel** : chacun part avec un **réservoir de 10 points**, et le premier à **20 points** —
  ou celui qui **vide le réservoir d'en face** — gagne.
- **Anneau rouge** (double ou triple d'un numéro noir) : +1 au tireur et −1 à l'adversaire.
  **Anneau vert** : +2 au tireur, sans rien retirer. **Bull** (25 ou 50) : 3 points volés à
  l'adversaire, sans rien rapporter au tireur — c'est la seule arme qui puisse conclure par le
  zéro : quatre Bulls suffisent depuis dix points.
- Les portions noires et blanches n'ont aucun effet : les points se jouent sur les anneaux et le
  centre.
- **Le sablier** : deux colonnes de sable face à face, graduées de cinq en cinq, la ligne de
  départ (10) en pointillés. Le sable coule **jet par jet**, des deux côtés à la fois — la partie
  s'arrête au jet qui la conclut, volée pleine ou non.
- **Pavé aux couleurs de la cible** : la portion en Simple — où rien ne marque —, l'anneau en
  Double et Triple, chaque touche annonçant son barème. Celles qui **concluraient le duel**
  s'entourent d'ambre, et le tour annonce le raccourci ou la menace quand ils existent.
- Fin de partie en détail : points gagnés, points volés, anneaux rouges, anneaux verts, Bulls.

### Le Domino des Couleurs

- Un **domino partagé par toute la table** : la première fléchette colorée ouvre la chaîne —
  n'importe où, et sans marquer, c'est un départ et pas une transition —, puis chaque fléchette,
  de n'importe quel joueur, doit tomber sur une **couleur différente** de celle du secteur
  précédent : **5 points** par transition réussie.
- Une fléchette sur la couleur précédente ne marque rien — et **devient à son tour** la couleur
  à éviter ; une fléchette hors cible n'a pas de couleur, la chaîne l'ignore.
- **Le tour des quatre couleurs** : quand la chaîne les a toutes vues, la fléchette qui complète
  le tour rapporte **20 points de plus**, et le compte des couleurs repart à zéro — la chaîne
  peut refaire le tour, et le joueur qui complète empoche.
- Les quatre couleurs sont celles d'une cible réelle : les portions noires et crèmes, leurs
  anneaux — rouges sur les numéros noirs, verts sur les crèmes —, le bullseye rouge (50) et le
  bull extérieur vert (25).
- **Le domino à l'écran** : la queue de la chaîne, tuile par tuile, la plus récente cerclée
  d'ambre — c'est le secteur précédent, celui qu'il faut éviter —, et les quatre couleurs du tour
  en cours, allumées quand la chaîne les a vues.
- **Pavé aux couleurs de la cible** : la portion en Simple, l'anneau en Double et Triple, les
  touches de la couleur précédente **hachurées** — elles ne marqueront rien —, et un liseré ambre
  sur celles qui compléteraient le tour.
- **Cinq volées de trois fléchettes** par joueur, le score cumulé le plus élevé l'emporte ; la
  chaîne de la partie est rejouée en fin de partie, tuile par tuile.

### L’Aimant Central

- Un jeu de **précision relative** : les chiffres inscrits sur le bord sont ignorés, seule la zone touchée compte.
- **Simple intérieur : 1 point**, triple : 2, simple extérieur : 3, double : 4. Le bull vert (25) rapporte 6 points et le bull rouge (50) en rapporte 10.
- Le pavé distingue explicitement les deux portions simples et annonce le gain fixe de chaque touche, quel que soit le numéro choisi.
- Trois fléchettes par volée. Le premier à **50 points** gagne. Détail des volées et statistiques des Bulls en fin de partie.

### Noir ou Blanc

- **Trois fléchettes par volée**, et un pari avant chacune : le joueur annonce **noir** ou
  **blanc**, puis lance sa fléchette sur un chiffre de 1 à 20.
- **Dans la couleur annoncée : +1 point.** Dans l'autre couleur : **−1 point**. Une fléchette
  hors cible coûte aussi −1 point, et le centre (25 et 50) de même : il n'a ni noir ni blanc,
  il coûte comme une couleur manquée.
- **Variante : annoncer aussi un chiffre.** Touché, il porte le gain à **3 points** ; un autre
  chiffre de la couleur en rapporte toujours un. Une seconde touche sur le chiffre annoncé le
  retire : l'annonce de couleur seule reste toujours à portée.
- Les couleurs sont celles du plateau : les vingt portions alternent noir et crème, le 20 posé sur
  du noir (`20 18 13 10 2 3 7 8 14 12`). **L'anneau ne compte pas** — un double 20 reste un chiffre
  noir, comme au Grand Chelem —, si bien que le pavé n'a qu'un mode : le numéro touché, et sa
  couleur avec lui.
- **Pavé aux couleurs de la cible** : les touches de la couleur annoncée sont cerclées d'ambre, et le
  chiffre annoncé porte son étiquette. Le pavé reste fermé tant que la couleur de la fléchette
  suivante n'est pas annoncée.
- **Panneau de la volée** : trois cases, l'annonce, la fléchette reçue et son compte pour chacune, et
  le total de la volée en tête. La volée se clôt à la troisième fléchette, aussi le panneau rejoue-t-il
  celle du joueur précédent tant que la première annonce suivante n'est pas faite.
- Premier à **7 points** (objectif réglable à 5, 7 ou 10), **même au milieu d'une volée**. Détail
  fléchette par fléchette en fin de partie, chiffres annoncés touchés et couleurs manquées compris.

### Chaud & Froid

- Le centre de la cible est **chaud** : un **Bull (25 ou 50)** rapporte **+3 points**.
- Les chiffres **1 à 10** sont **tièdes** : **+1 point**. Les chiffres **11 à 20** sont **froids** :
  **−1 point**. Une fléchette hors cible ne change rien.
- **L'anneau ne change rien** : c'est le numéro touché qui donne sa température — un double 20 reste
  un 20, donc froid. Le pavé n'a qu'un mode : le numéro atteint, et sa température avec lui.
- **Trois fléchettes par volée**, et le score peut descendre sous zéro : la course à l'objectif
  repart de zéro, elle ne recule pas.
- **Pavé rangé par température** : les tièdes d'abord, les froids ensuite, le centre à part, chaque
  touche annonçant son barème. La jauge du score va du bleu au rouge jusqu'aux 15 points.
- Premier à **15 points** gagne. Détail fléchette par fléchette en fin de partie, Bulls chauds,
  numéros tièdes, numéros froids et jets hors cible compris.

### Pair ou Impair

- **Trois fléchettes par tour**, et un pari avant chacune : le joueur annonce **pair** ou **impair**.
- **Bonne prédiction : +2 points. Mauvaise : −1 point.** Une fléchette hors cible ne change rien.
- Le **Bull compte sa valeur** : le bullseye (50) est **pair**, le bull extérieur (25) est **impair**.
- **L'anneau ne compte pas** : c'est le numéro touché qui donne sa parité — un double 20 reste un 20,
  donc pair. Le pavé n'a qu'un mode : le numéro atteint, et sa parité avec lui.
- **Pavé teinté par parité** : les pairs en bleu, les impairs en violet, et les touches de la parité
  annoncée cerclées d'ambre. Une fois le pari posé, chaque touche affiche **+2** ou **−1** sous son
  numéro. Le pavé reste fermé tant que la parité de la fléchette suivante n'est pas annoncée.
- Premier à **10 points** (objectif réglable à 5, 10 ou 15). Détail fléchette par fléchette en fin
  de partie, prédictions justes et manquées comprises.

### Trois Couleurs

- **Trois camps à valider**, dans n'importe quel ordre : **3 chiffres noirs différents**,
  **3 chiffres blancs différents** et **le bull 2 fois**.
- Les couleurs sont celles de la cible réelle : portions noires
  `20 18 13 10 2 3 7 8 14 12`, portions crème pour les autres. **L'anneau ne change rien** :
  un double 20 reste un 20, donc un chiffre noir — et il ne compte qu'une fois.
- Le **bull** se joue sur le centre : **25 ou 50**, mais il faut **deux fléchettes distinctes**
  pour valider son objectif.
- **Trois fléchettes par tour.** Les objectifs sont indépendants : un bull peut être marqué avant
  les chiffres, et chaque camp garde sa progression d'une volée à l'autre.
- **Les trois objectifs sous les yeux** : chaque camp affiche ses chiffres déjà cochés et ses bulls.
  Le pavé cercle d'ambre les touches qui feraient encore avancer un objectif ; les numéros déjà
  cochés s'annoncent « coché ».
- Le premier à valider les trois objectifs gagne. Détail des trois camps en fin de partie.

### L’Échiquier Bicolore

- Un **duel en quatre manches** où les chiffres n’ont d’importance que par leur fond. Le joueur 1
  choisit son camp — **Noir** ou **Blanc** —, le joueur 2 prend le camp opposé.
- **Tout ou rien** : pour marquer, toutes les fléchettes de la volée doivent tomber dans la couleur
  du tireur. Chacune rapporte alors la **valeur de son chiffre** — l’anneau ne change rien, un
  double 20 reste un 20.
- Une fléchette dans la **couleur adverse** donne sa valeur à l’adversaire, et les fléchettes de la
  couleur du tireur ne rapportent rien sur cette volée. Un **manqué** ou un **Bull** cassent aussi
  la volée.
- Le **Bull (25 ou 50)** est neutre pour les points : il ne rapporte rien, mais il n’est pas de la
  couleur du tireur et **casse donc la volée**. En revanche, il **retire une fléchette** à
  l’adversaire pour son prochain tour. Plusieurs Bulls peuvent ainsi réduire un tour à un seul jet,
  jamais à zéro.
- **Quatre manches**, une volée de trois fléchettes par joueur et par manche. Le score cumulé le
  plus élevé l’emporte ; en cas d’égalité, la partie est nulle.
- Le panneau de volée montre le total **en attente** tant que la volée reste propre, puis le
  verdict : points acquis, points donnés à l’adversaire, ou fléchette barrée par le Bull.

### La Traversée

- Tous les pions partent du **20** ; il faut atterrir pile sur le **3**, son opposé sur la cible.
- Une fléchette ne déplace le pion que si son secteur se trouve à exactement **1, 2 ou 3 pas**
  du pion sur le pourtour : **Simple = 1 pas, Double = 2 pas, Triple = 3 pas**. Le secteur
  touché fixe la destination, dans un sens ou dans l’autre — un mauvais anneau ou un secteur
  trop loin est enregistré sans effet.
- Le **Bull (25 ou 50)** est un joker : **+1 pas** dans le sens choisi. Deux touches
  directionnelles ↺ et ↻ affichent leur destination réelle depuis le pion ; un seul appui
  déplace le pion.
- **Trois fléchettes par tour** ; le pion avance après chaque fléchette. Le premier à tomber
  pile sur le 3 gagne **sur-le-champ**, même au milieu de sa volée. Sauter par-dessus le 3 ne
  gagne pas, et les pions peuvent se partager un secteur.
- **L’anneau des vingt secteurs** montre les pions, le but en ambre et les six secteurs utiles
  depuis le pion ; le **pavé** les allume avec leur pas (`S +1`, `D +2`, `T +3`), au fond réel
  de la cible. Détail des déplacements et statistiques en fin de partie.

### L’Entre-Deux

- Dans chaque volée, les **deux premières fléchettes** — chiffres 1 à 20, **anneaux ignorés** —
  ouvrent un **couloir** entre leurs deux numéros. La **troisième** doit tomber strictement
  entre les bornes pour refermer le couloir.
- Couloir refermé : le gain est de **21 points moins l’écart** entre les bornes. L’écart est la
  différence entre les deux numéros, pas le nombre de chiffres à l’intérieur : 1 et 5 donnent un
  écart de 4, donc 21 moins 4 = 17 points ; 17 et 19 donnent un écart de 2, donc 21 moins 2 = 19
  points ; 1 et 20 donnent un écart de 19, donc 21 moins 19 = 2 points. Sinon 0. N’importe quel
  chiffre strictement entre les bornes referme le couloir pour le même gain : pour 1–5, 2, 3 ou 4
  rapportent 17 points. Deux chiffres identiques ou voisins n’ouvrent aucun couloir.
- Le **Bull est un joker** : en borne, il adopte **1 ou 20**, la borne la plus payante avec
  l’autre chiffre ; en fermeture, il referme n’importe quel couloir. Deux Bulls en borne
  n’ouvrent aucun couloir, et un manqué ne rapporte rien.
- **Trois fléchettes par tour** ; le premier à atteindre ou dépasser l’objectif
  (**30 / 50 / 70 points**, 50 par défaut) gagne.
- **La bande du couloir** s’affiche après la deuxième fléchette et s’allume sur le **pavé** :
  chaque touche annonce son gain (`S18 → +19`), la touche qui atteint l’objectif passe à
  l’ambre. Un Bull en borne montre la borne qu’il adopte. Détail des couloirs et statistiques
  en fin de partie.

### Around the Clock

- **Faites le tour de la cible** : les vingt numéros dans l’ordre choisi, puis le **Bull
  final** (sauf « Sans le Bull »). Cinq ordres : **Du 1 au 20**, **Du 20 au 1**, **Horaire**
  (`20, 1, 18, 4…`), **Anti-horaire** (`20, 5, 12, 9…`) et **Aléatoire** — chaque joueur
  tire alors son propre ordre au lancement, figé pour la partie.
- **Segments visés** : **Simple** (n’importe quelle portion simple, petite ou grande),
  **Petit simple** (portion intérieure, entre le triple et le Bull), **Grand simple**
  (portion extérieure, entre le double et le triple), **Double** ou **Triple**. Le **Bull
  final** accepte le **25 comme le 50**, sans distinction de segment.
- **Trois modes**, en deux familles :
  - **Au score** — « 1 fléchette par cible » (boutons **HIT** / **MISS**) : chaque fléchette
    de la volée de 3 vise la cible suivante — HIT ou MISS fait avancer d’une cible, donc
    une volée traverse 3 cibles avant de passer la main. « 3 fléchettes par cible »
    (boutons **1** / **2** / **3** / **MISS** : le nombre de fléchettes qui ont touché la
    cible) : un seul appui par tour, puis la main passe. Chaque touche rapporte 1 hit ;
    tout le monde fait le tour complet, le plus de hits gagne ; en cas d’égalité, on
    propose de **jouer le Bull** pour départager le vainqueur.
  - **Course** — « Jusqu’à toucher la cible » (boutons **HIT** / **MISS**) : une volée de
    3 fléchettes, une fléchette par cible — HIT valide la cible et la fléchette suivante
    vise la suivante, MISS laisse le joueur sur la cible ; la main passe après les
    3 fléchettes. Le premier à toucher toutes ses cibles gagne sur-le-champ, même au
    milieu de sa volée ; aucune égalité n’est possible.
- **Départage au Bull** (égalité de hits) : les joueurs à égalité tirent chacun une fois au
  Bull par tour (HIT / MISS, 25 ou 50 comptent). Un seul touche : il gagne ; plusieurs
  touchent : eux seuls continuent ; personne ou tout le monde : on rejoue un tour.
- **Le cadran** montre la séquence du joueur actif : cible courante en ambre, cibles passées
  en vert avec leurs hits (au score) ou une coche (course).
- **2 à 8 joueurs**, annulation illimitée, reprise de la partie en cours.

### Shanghai

- **Les numéros dans l’ordre**, du 1 au 7 (**Classic 1 à 7**) ou du 1 au 20
  (**Classic 1 à 20**), à tour de rôle : tous les joueurs jouent le même numéro,
  trois fléchettes par volée.
- **Seul le numéro de la manche compte** : Simple = n points, Double = 2n, Triple = 3n.
  Un autre numéro, le Bull et un manqué valent 0 et comptent comme manqués.
- **Un Shanghai** : les trois fléchettes d’une même volée touchent le numéro visé en
  simple, en double et en triple, dans n’importe quel ordre — sur le 3, S3 + D3 + T3
  = 18 points. Trois fléchettes dans le même anneau ne font pas un Shanghai.
- **Le jeu finit après un Shanghai** : sur **Oui**, le premier à réaliser un Shanghai
  gagne sur-le-champ ; sur **Non**, la partie va au bout des manches et le score le
  plus élevé l’emporte (ex æquo : victoire partagée).
- **Le pavé** propose les trois anneaux du numéro visé — Simple au fond réel de la
  portion, Double et Triple à la couleur de l’anneau — et **Manqué** ; chaque touche
  annonce ses points (`Simple 3 · +3`), et celle qui compléterait un Shanghai
  s’encercle d’ambre et affiche « Shanghai ! ».
- **Le cadran** montre les numéros de la partie : joués en vert, numéro en cours en
  ambre. La volée en trois cases détaille chaque fléchette, sa zone et ses points.
- **2 à 8 joueurs**, annulation illimitée, reprise de la partie en cours.

### Conquête de cible

- **Vingt territoires** : chaque segment de la cible, du 1 au 20, est un territoire
  neutre au départ. Trois fléchettes par volée, à tour de rôle.
- **Simple prend, Double/Triple verrouille** : le premier joueur à toucher un territoire
  neutre le conquiert. En Simple il reste ouvert ; en Double ou Triple il est verrouillé
  d’emblée, sans avoir à le posséder d’abord.
- **Vol et défense** : un territoire ouvert peut être volé par un adversaire qui le
  touche — Simple le vole et le laisse ouvert, Double ou Triple le vole et le verrouille
  dans le même geste. Son propriétaire le verrouille aussi en Double ou Triple.
- **Verrouillé, plus rien ne bouge** : un territoire verrouillé ne se reprend plus
  jusqu’à la fin de la partie ; les fléchettes qui l’atteignent n’ont aucun effet. Le
  Bull (25 ou 50) et les fléchettes hors cible non plus (touche « Manqué »).
- **Comptage final** choisi au lancement : **valeur faciale** (chaque territoire vaut son
  numéro — le 18 vaut 18 pts, le 3 vaut 3 pts —, verrouillé ou non) ou **1 pt / 2 pts
  verrouillé** (chaque territoire vaut 1 pt, 2 s’il est verrouillé).
- **Fin de partie** : quand le 20e et dernier territoire neutre est pris, la volée en
  cours va à son terme — ses dernières fléchettes peuvent encore voler ou verrouiller —,
  puis la partie s’arrête. Le joueur qui contrôle le plus de points de territoire gagne ;
  à égalité de points, le plus de territoires verrouillés départage, et si l’égalité
  demeure, les joueurs concernés gagnent ensemble.
- **La carte est le pavé** : les vingt territoires s’affichent en grille, teintés à la
  couleur de leur propriétaire, le cadenas marquant les verrouillés ; chaque touche
  annonce son état, et celles que le jet choisi changerait s’encerclent d’ambre. Simple,
  Double ou Triple se choisit avant chaque fléchette ; la volée en trois cases raconte
  chaque jet (pris, volé, verrouillé, sans effet).
- **2 à 8 joueurs**, annulation illimitée, reprise de la partie en cours.

### Marée montante

- **Six volées par joueur**, trois fléchettes par volée, à tour de rôle. Un **tour
  complet** = une volée de chaque joueur (en duel : Joueur A puis Joueur B).
- **Zones de départ (tour 1)** : les segments **1 à 10** sont immergés (0 pt), les
  segments **11 à 20** émergés (1 pt). Le Bull (25 ou 50) et les fléchettes hors cible
  valent 0 pt, pour garder la lecture centrée sur les segments.
- **La marée monte** à la fin de chaque tour complet : le plus petit segment encore à
  1 pt passe à 3 pts, dans l’ordre croissant — le 11 après le tour 1, puis 12, 13, 14 et
  15. Au tour 6, les crêtes sont donc 11 à 15, et 16 à 20 restent à 1 pt ; la partie
  s’arrête à la fin du tour 6, sans nouvelle montée.
- **Variante « 1 seul segment à 3 pts »** : au lieu d’accumuler les crêtes, seule la
  crête mobile vaut 3 pts et le numéro précédent retombe à 1 pt — le 11 au tour 2, le 12
  au tour 3… jusqu’au 15 au tour 6. Il faut bouger à chaque tour.
- **Multiplicateurs** : Simple = valeur de la case (0, 1 ou 3) ; Double = valeur × 2 ;
  Triple = valeur × 3. Un Double ou un Triple sur une case à 0 pt reste à 0 pt.
- **Le pavé** est la grille des vingt segments, teintée par zone — ardoise pour
  l’immergé, bleu pour l’émergé, laiton pour la crête — et chaque touche affiche les
  points qu’elle rapportera avec l’anneau choisi. La **jauge de la marée** montre la
  crête de chaque tour, le tour en cours en ambre. Le joueur qui totalise le plus de
  points gagne ; à égalité, victoire partagée.
- **2 à 8 joueurs**, annulation illimitée, reprise de la partie en cours.

### Guerre des Couleurs

- **Un duel à 2 joueurs en 8 volées** de 3 fléchettes : le joueur 1 (A) joue les zones
  **rouges** — les anneaux des numéros 20, 18, 13, 10, 2, 3, 7, 8, 14, 12 —, le joueur 2 (B)
  les zones **vertes** — les anneaux des numéros 19, 17, 16, 15, 11, 9, 6, 5, 4, 1. Le Bull
  est exclu des deux camps : bullseye (50) pour le rouge, bull extérieur (25) pour le vert.
- **Barème** : à chaque volée, on additionne uniquement les touches dans sa couleur ; les
  Doubles et les Triples comptent double — le numéro × 2, quel que soit l’anneau (un D20
  comme un T20 valent 40 pts pour le rouge, un D19 comme un T19 valent 38 pts pour le vert).
  Une portion simple, un anneau de l’autre couleur, le Bull ou un jet hors cible valent 0 pt.
- **Déroulement** : le rouge puis le vert à chaque tour, huit tours ; le joueur qui a le
  meilleur score après 8 volées chacun gagne, et à égalité la victoire est partagée.
- **Le pavé** montre les vingt segments avec Simple / Double / Triple : les anneaux de sa
  couleur s’allument à sa couleur et annoncent leurs points, ceux de l’adversaire restent
  estompés à 0 pt ; la touche « Manqué ou Bull · 0 pt » enregistre les deux centres et le
  hors cible. La volée en trois cases, le score vivant et le détail volée par volée en fin
  de partie complètent l’écran.
- **2 joueurs**, annulation illimitée, reprise de la partie en cours.

## Structure

```
index.html           Accueil : catalogue des jeux
501.html             Page du 501
cricket.html         Page du Cricket
conquete.html        Page de la Conquête des 4 Territoires
justepalier.html     Page du Juste Palier
cameleon.html        Page du Caméléon
roulettecouleur.html Page de la Roulette-Couleur
coffrefort.html      Page du Coffre-Fort
arcenciel.html       Page de l'Arc-en-Ciel
halveit.html         Page de Halve-It
ondedechoc.html      Page de L'Onde de Choc
sablier.html         Page du Sablier Rouge & Vert
domino.html          Page du Domino des Couleurs
grandchelem.html     Page du Grand Chelem
aimantcentral.html   Page de L'Aimant Central
noiroublanc.html     Page de Noir ou Blanc
chaudfroid.html      Page de Chaud & Froid
pairouimpair.html    Page de Pair ou Impair
troiscouleurs.html   Page de Trois Couleurs
echiquier.html       Page de L’Échiquier Bicolore
traversee.html       Page de La Traversée
entredeux.html       Page de L’Entre-Deux
aroundtheclock.html  Page d'Around the Clock
shanghai.html        Page du Shanghai
conquetecible.html   Page de Conquête de cible
mareemontante.html   Page de Marée montante
guerrecouleurs.html  Page de Guerre des Couleurs
public/favicon.svg
src/
  style.css          Thème Tailwind v4 (@theme, palette ardoise/laiton) + composants
                     (.key, .btn, .card, .play-area, .player-strip, .dialog-card…)
  data/games.js      Catalogue des jeux + jeux à venir + accents (tuile, bordure)
                     + sens conseillé (orientation, ORIENTATIONS, orientationOf)
  pages/home.js      Rendu de l'accueil : catalogue filtrable en grille + pastille de sens
  games/
    501.js           Moteur et vue du 501
    cricket.js       Moteur et vue du Cricket
    conquete.js      Moteur et vue de la Conquête des 4 Territoires
    justepalier.js   Moteur et vue du Juste Palier
    cameleon.js      Moteur et vue du Caméléon
    roulettecouleur.js  Moteur et vue de la Roulette-Couleur
    coffrefort.js    Moteur et vue du Coffre-Fort
    arcenciel.js     Moteur et vue de l'Arc-en-Ciel
    halveit.js       Moteur et vue de Halve-It
    ondedechoc.js    Moteur et vue de L'Onde de Choc
    sablier.js       Moteur et vue du Sablier Rouge & Vert
    domino.js        Moteur et vue du Domino des Couleurs
    grandchelem.js   Moteur et vue du Grand Chelem
    aimantcentral.js Moteur et vue de L'Aimant Central
    noiroublanc.js   Moteur et vue de Noir ou Blanc
    chaudfroid.js    Moteur et vue de Chaud & Froid
    pairouimpair.js  Moteur et vue de Pair ou Impair
    troiscouleurs.js Moteur et vue de Trois Couleurs
    echiquier.js     Moteur et vue de L’Échiquier Bicolore
    traversee.js     Moteur et vue de La Traversée
    entredeux.js     Moteur et vue de L’Entre-Deux
    aroundtheclock.js  Moteur et vue d'Around the Clock
    shanghai.js      Moteur et vue du Shanghai
    conquetecible.js Moteur et vue de Conquête de cible
    mareemontante.js Moteur et vue de Marée montante
    guerrecouleurs.js Moteur et vue de Guerre des Couleurs
  lib/
    darts.js         Règles pures : sorties, marques, quartiers, paliers, couleurs,
                     serrures, feuilles de l'Arc-en-Ciel, manches de Halve-It,
                     ondes de choc, réservoirs du Sablier, chaîne du Domino,
                     zones de L'Aimant Central, règles de Noir ou Blanc,
                     températures de Chaud & Froid, parités de Pair ou Impair,
                     objectifs de Trois Couleurs, volées de L’Échiquier Bicolore,
                     pas de La Traversée, couloirs de L’Entre-Deux, cibles,
                     segments et modes d’Around the Clock, numéros, anneaux
                     et Shanghais de Shanghai, territoires de Conquête de cible,
                     crêtes et valeurs de Marée montante, anneaux rouges et
                     verts de Guerre des Couleurs (testé)
    dom.js           Micro-helpers DOM (el, render)
    icons.js         Icônes SVG inline
    storage.js       Persistance localStorage
    ui.js            Composants partagés (barre + rappel de sens, bandeau des joueurs
                     avec recentrage, zone de jeu playArea, dialogues, résultats)
    setup.js         Écran de configuration d'une partie (deux colonnes en paysage,
                     encart de sens conseillé en tête de fiche)
  rules/
    index.js         Règles détaillées de chaque jeu (RULES, par identifiant)
    commun.js        Utilitaires des écrans de règles (signes, pastilles)
    <jeu>.js         Contenu de la modale de règles d'un jeu
tests/
  rules.test.mjs     Tests des règles (node --test)
  catalogue.test.mjs Complétude du catalogue et sens conseillé par jeu
```

### Ajouter un jeu

1. Ajouter une entrée dans `GAMES` (`src/data/games.js`) — `players` et `features` sont lus
   sans valeur de repli par l'accueil ; `orientation` vaut `landscape`, `portrait` ou
   `both` (mesurer le jeu sur les deux formats de tablette avant de trancher, et mettre à
   jour `EXPECTED_ORIENTATIONS` dans `tests/catalogue.test.mjs`).
2. Créer `monjeu.html` sur le modèle de `501.html`.
3. Créer `src/games/monjeu.js` — son `setupView` passe `id: 'monjeu'` à `createSetupScreen`
   pour que la fiche affiche le bon encart de sens conseillé.
4. Créer `src/rules/monjeu.js` — les options d'un `infoDialog` (titre, sous-titre, contenu) —
   et l'inscrire dans `RULES` (`src/rules/index.js`) : la partie et le bouton « Règles » de
   l'accueil partagent ainsi la même modale.
5. Déclarer la page dans `build.rollupOptions.input` (`vite.config.js`).
6. Ajouter la page à `@source` (`src/style.css`) et le jeu à la description `<meta>` de
   `index.html` — Tailwind ne scanne que les sources déclarées.
7. Déclarer la clé de la partie dans `STORAGE_KEYS` (`src/lib/storage.js`) : c'est elle que
   l'accueil lit pour signaler une partie en cours.

## Conception

- **Rendu** : chaque changement d'état provoque un re-rendu complet de la vue
  (`render(app, view())`), avec restauration de la position de défilement. Le DOM
  est petit, la logique reste lisible et sans état caché.
- **Annulation** : instantanés JSON de l'état complet — l'annulation est exacte
  par construction, sans logique inverse à maintenir.
- **Persistance** : la partie en cours est enregistrée dans `localStorage` et
  reprise automatiquement à l'ouverture de la page. L'accueil signale les parties
  en cours par un badge « Reprendre la partie ».
- **Filtre du catalogue** : le champ de l'accueil cherche dans le nom, l'accroche, la
  description et les atouts, casse et accents mis de côté, et exige tous les mots tapés
  (`searchGames`). La barre reste épinglée en haut de la liste ; seule la liste est
  re-rendue pendant la frappe, jamais le champ — le curseur y reste.
- **Règles détaillées** : chaque jeu déclare sa modale dans `src/rules/<jeu>.js`
  (options d'`infoDialog`), partagée par le bouton « Règles du jeu » en partie et par
  le bouton « Règles » de sa carte sur l'accueil. Depuis l'accueil, la modale s'ouvre
  sans lancer de partie, avec les réglages par défaut ; en partie, le sous-titre et les
  valeurs suivent les réglages en cours (objectif, tours, ordre des serrures…).
- **Règles pures** : `src/lib/darts.js` ne contient que des fonctions pures, testées
  sans navigateur.
- **Zone de jeu commune** : chaque vue de jeu passe par
  `playArea({ header, panels, controls, panelsSplit })` (`src/lib/ui.js`), qui place
  bandeau, panneaux et pavé dans la grille `.play-area` de `src/style.css`. La disposition
  paysage / portrait ne tient qu'à cette grille et à une requête de conteneur sur le
  bandeau : aucun jeu ne gère sa propre mise en page large. `panelsSplit: true` fait passer
  les deux panneaux côte à côte en paysage (classe `.play-area-split`). La marge basse de
  `.play-area` ne déborde que de 4 px sous la barre d'actions, pour éviter les faux
  défilements.
- **Boutons de choix** : les segments sélectionnés (multiplicateur, options, nombre de
  joueurs) partagent la même teinte laiton ; toute nouvelle option doit réutiliser
  `border-dart-amber bg-dart-amber/15 text-dart-amber`.

## Limites connues

- Une partie repérée dans `localStorage` après un changement de format de données
  n'est pas migrée : repartir d'une nouvelle partie.
- Les statistiques sont locales à une partie (pas d'historique multi-parties).

## Licence

Le code de Darts by JCZ est distribué sous **GNU Affero General Public License v3.0**
(`AGPL-3.0-only`) — voir [LICENSE](LICENSE). Toute version modifiée distribuée ou mise
en ligne doit rester sous cette licence et publier son code source.

Dépendances : Vite, Tailwind CSS et Capacitor sont sous licence MIT. La police
**Inter** est embarquée sous SIL Open Font License 1.1 (texte dans
[`public/LICENCE-Inter-OFL-1.1.txt`](public/LICENCE-Inter-OFL-1.1.txt)).
