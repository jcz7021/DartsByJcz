/**
 * Catalogue des jeux.
 * Ajouter un jeu = ajouter une entrée ici + sa page HTML et son module.
 */

export const GAMES = [
  {
    id: '501',
    name: '501',
    tagline: 'Le classique des tournois',
    description:
      'Partez de 301, 501 ou 701 et descendez à zéro en terminant sur un double. Comptage fléchette par fléchette, détection immédiate des busts et sortie suggérée à chaque score.',
    href: '/501.html',
    players: '2 à 8 joueurs',
    features: ['Sortie suggérée', 'Détection des busts', 'Statistiques de fin de partie'],
    accent: 'green',
    storageKey: 'game:501',
    orientation: 'both',
    available: true,
  },
  {
    id: 'cricket',
    name: 'Cricket',
    tagline: 'Fermez, puis marquez',
    description:
      'Fermez le 20 jusqu’au 15 puis le Bull, trois marques par cible. Tant qu’un adversaire ne les a pas fermées, chaque fléchette marque des points. Mode Cut-throat inclus.',
    href: '/cricket.html',
    players: '2 à 8 joueurs',
    features: ['Grille tactile', 'Standard ou Cut-throat', 'Marques ½ ⅓'],
    accent: 'amber',
    storageKey: 'game:cricket',
    orientation: 'portrait',
    available: true,
  },
  {
    id: 'conquete',
    name: 'Conquête des 4 Territoires',
    tagline: 'Sécurisez les quatre quartiers',
    description:
      'La cible est découpée en quatre quartiers cardinaux. Cumulez 50 points dans chacun d’eux, à votre rythme : le Bullseye est un joker à placer où vous voulez. Le premier à valider les quatre quartiers gagne.',
    href: '/conquete.html',
    players: '2 à 8 joueurs',
    features: ['4 quartiers cardinaux', 'Bullseye joker', 'Objectif réglable'],
    accent: 'violet',
    storageKey: 'game:conquete',
    orientation: 'both',
    available: true,
  },
  {
    id: 'justepalier',
    name: 'Le Juste Palier',
    tagline: 'Dosez la force de vos volées',
    description:
      'Cinq manches, cinq fourchettes à atteindre en trois fléchettes. Pile dans le palier : 2 points. À un ou deux points près : 1 point de consolation. Une fléchette manquée annule le palier, et une volée trop forte ne se rattrape pas.',
    href: '/justepalier.html',
    players: '2 à 8 joueurs',
    features: ['5 paliers progressifs', 'Jauge en direct', 'Total projeté sur chaque touche'],
    accent: 'sky',
    icon: 'gauge',
    storageKey: 'game:justepalier',
    orientation: 'both',
    available: true,
  },
  {
    id: 'cameleon',
    name: 'Le Caméléon',
    tagline: 'Alternez les couleurs de la cible',
    description:
      'La cible alterne deux couleurs de fond, noir et crème. Choisissez votre couleur de départ, puis tenez l’alternance sur vos trois fléchettes : 1 point par fléchette dans la bonne couleur, 1 point de plus si la séquence est parfaite. Les anneaux rouges et verts sont des jokers bicolores. Premier à 20 points.',
    href: '/cameleon.html',
    players: '2 à 8 joueurs',
    features: ['Noir et crème en alternance', 'Anneaux jokers', 'Course à 20 points'],
    accent: 'red',
    icon: 'palette',
    storageKey: 'game:cameleon',
    orientation: 'landscape',
    available: true,
  },
  {
    id: 'roulettecouleur',
    name: 'La Roulette-Couleur',
    tagline: 'Évitez la couleur interdite',
    description:
      'Avant chaque tour, l’adversaire annonce une couleur interdite — ou la fait tirer par la roulette. Les fléchettes dans les autres couleurs rapportent leur valeur faciale, celles qui tombent dans la couleur interdite la coûtent. Cinq tours chacun, le score cumulé le plus élevé l’emporte.',
    href: '/roulettecouleur.html',
    players: '2 à 8 joueurs',
    features: ['Couleur tirée à la roulette', 'Pénalités en direct', '5 tours chacun'],
    accent: 'pink',
    icon: 'roulette',
    storageKey: 'game:roulettecouleur',
    orientation: 'landscape',
    available: true,
  },
  {
    id: 'coffrefort',
    name: 'Le Coffre-Fort',
    tagline: 'Composez le code, ouvrez-le le premier',
    description:
      'Composez à la main le code du coffre — de trois à dix serrures, chacune une couleur de la cible ou un jet précis. Chacun vise les serrures, dans l’ordre ou en désordre, et garde sa progression d’une volée à l’autre. Le premier à tout ouvrir ouvre le coffre.',
    href: '/coffrefort.html',
    players: '2 à 8 joueurs',
    features: ['Code composé à la main', '3 à 10 serrures', 'Ordre libre ou imposé'],
    accent: 'teal',
    icon: 'vault',
    storageKey: 'game:coffrefort',
    orientation: 'landscape',
    available: true,
  },
  {
    id: 'arcenciel',
    name: 'Arc-en-Ciel',
    tagline: 'Réunissez les deux moitiés de la cible',
    description:
      'Cochez cinq chiffres blancs et cinq chiffres noirs, tous différents. La feuille de score sert de pavé : touchez le chiffre atteint et sa case se coche. Le Bull est un joker — le 50 en valide même deux d’un coup. Le premier à réunir ses deux couleurs gagne.',
    href: '/arcenciel.html',
    players: '2 à 8 joueurs',
    features: ['Feuille de score tactile', 'Bull joker', 'Objectif réglable'],
    accent: 'lime',
    icon: 'rainbow',
    storageKey: 'game:arcenciel',
    orientation: 'portrait',
    available: true,
  },
  {
    id: 'halveit',
    name: 'Halve-It',
    tagline: 'Réussissez la manche, ou perdez-en la moitié',
    description:
      'Douze manches officielles, chacune avec sa cible : un numéro, un anneau, une couleur, ou un défi à mener sur le pourtour de la cible. Trois fléchettes qui ne rapportent rien et votre total est divisé par deux. Composez aussi votre propre suite de manches, nommée et gardée pour la prochaine fois.',
    href: '/halveit.html',
    players: '2 à 8 joueurs',
    features: ['12 manches officielles', 'Variante composée à la main', '98 cibles au catalogue'],
    accent: 'orange',
    icon: 'half',
    storageKey: 'game:halveit',
    orientation: 'portrait',
    available: true,
  },
  {
    id: 'ondedechoc',
    name: 'L’Onde de Choc',
    tagline: 'Le Bull propulse votre score',
    description:
      'La première fléchette de chaque volée doit viser le Bull. Touché, elle déclenche une onde de choc : les deux fléchettes suivantes valent le double de leur valeur faciale. Raté, elles ne comptent que leurs points normaux. Premier à 150 points.',
    href: '/ondedechoc.html',
    players: '2 à 8 joueurs',
    features: ['Bull obligatoire en tête de volée', 'Deux fléchettes doublées', 'Course à 150 points'],
    accent: 'violet',
    icon: 'onde',
    storageKey: 'game:ondedechoc',
    orientation: 'both',
    available: true,
  },
  {
    id: 'sablier',
    name: 'Le Sablier Rouge & Vert',
    tagline: 'Videz le réservoir adverse',
    description:
      'Un duel à dix points : chacun part avec un réservoir de 10 points et vise 20. Les anneaux rouges attaquent — un point pour soi, un point pris à l’adversaire —, les anneaux verts remplissent de deux, et le Bull vole trois points à l’adversaire. Le premier à remplir son sablier, ou à vider celui d’en face, gagne.',
    href: '/sablier.html',
    players: 'Duel à 2 joueurs',
    features: ['Anneaux rouges ou verts', 'Réservoirs de 10 à 20 points', 'Le Bull vole 3 points'],
    accent: 'sablier',
    icon: 'hourglass',
    storageKey: 'game:sablier',
    orientation: 'landscape',
    available: true,
  },
  {
    id: 'domino',
    name: 'Le Domino des Couleurs',
    tagline: 'Enchaînez sans jamais redoubler',
    description:
      'Un domino partagé par toute la table : la première fléchette colorée ouvre la chaîne, puis chacune doit tomber sur une couleur différente du secteur précédent — sinon elle ne marque rien, et c’est elle qu’il faudra éviter. La fléchette qui fait voir les quatre couleurs à la chaîne rapporte 20 points de plus. Cinq volées chacun, meilleur total.',
    href: '/domino.html',
    players: '2 à 8 joueurs',
    features: ['Chaîne partagée', '5 points par transition', 'Tour complet : +20'],
    accent: 'domino',
    icon: 'domino',
    storageKey: 'game:domino',
    orientation: 'landscape',
    available: true,
  },
  {
    id: 'grandchelem',
    name: 'Le Grand Chelem',
    tagline: 'Bull, couleurs et chiffres en un seul défi',
    description:
      'Cinq objectifs à valider dans l’ordre : un chiffre noir, un chiffre blanc, le bull, un double puis un triple. Trois fléchettes par tour. Le premier à boucler le Grand Chelem l’emporte.',
    href: '/grandchelem.html',
    players: '2 à 8 joueurs',
    features: ['5 objectifs dans l’ordre', 'Bull, couleurs et anneaux', 'Course au Grand Chelem'],
    accent: 'amber',
    icon: 'trophy',
    storageKey: 'game:grandchelem',
    orientation: 'landscape',
    available: true,
  },
  {
    id: 'aimantcentral',
    name: 'L’Aimant Central',
    tagline: 'Visez juste, peu importe le chiffre',
    description:
      'Un jeu de précision relative : seules les zones comptent. Simple intérieur 1 point, triple 2, simple extérieur 3, double 4, bull vert 6 et bull rouge 10. Premier à 50 points.',
    href: '/aimantcentral.html',
    players: '2 à 8 joueurs',
    features: ['6 zones de score', 'Précision relative', 'Course à 50 points'],
    accent: 'red',
    icon: 'target',
    storageKey: 'game:aimantcentral',
    orientation: 'both',
    available: true,
  },
  {
    id: 'noiroublanc',
    name: 'Noir ou Blanc',
    tagline: 'Misez sur la couleur avant de lancer',
    description:
      'Annoncez une couleur — noir ou blanc — avant chacune de vos trois fléchettes. Dans la couleur annoncée la fléchette rapporte un point ; dans l’autre couleur, hors cible ou dans le Bull, elle en coûte un. Annoncez aussi le chiffre pour porter le gain à trois points. Premier à sept points.',
    href: '/noiroublanc.html',
    players: '2 à 8 joueurs',
    features: ['Trois fléchettes par volée', 'Chiffre annoncé à 3 points', 'Course à 7 points'],
    accent: 'noirblanc',
    icon: 'contrast',
    storageKey: 'game:noiroublanc',
    orientation: 'landscape',
    available: true,
  },
  {
    id: 'chaudfroid',
    name: 'Chaud & Froid',
    tagline: 'Le Bull réchauffe, les grands chiffres refroidissent',
    description:
      'Le centre de la cible est brûlant : un Bull — 25 ou 50 — rapporte 3 points. Les chiffres 1 à 10 sont tièdes (+1), les 11 à 20 glacés (−1). Trois fléchettes par volée, et le premier à 15 points gagne.',
    href: '/chaudfroid.html',
    players: '2 à 8 joueurs',
    features: ['Bull à +3', 'Tiède de 1 à 10', 'Froid de 11 à 20'],
    accent: 'temperature',
    icon: 'thermometer',
    storageKey: 'game:chaudfroid',
    orientation: 'both',
    available: true,
  },
  {
    id: 'pairouimpair',
    name: 'Pair ou Impair',
    tagline: 'Misez sur la parité avant de lancer',
    description:
      'Annoncez « pair » ou « impair » avant chaque lancer, puis lancez trois fléchettes par tour sur un chiffre de 1 à 20. Bonne prédiction : +2 points. Mauvaise : −1 point. Le Bull compte sa valeur — 50 est pair, 25 impair — et une fléchette hors cible ne change rien. Premier à 10 points.',
    href: '/pairouimpair.html',
    players: '2 à 8 joueurs',
    features: ['Trois fléchettes par tour', 'Enjeu affiché +2 / −1', 'Bull pair ou impair'],
    accent: 'parite',
    icon: 'parity',
    storageKey: 'game:pairouimpair',
    orientation: 'landscape',
    available: true,
  },
  {
    id: 'troiscouleurs',
    name: 'Trois Couleurs',
    tagline: 'Noir, blanc et bull : trois camps à valider',
    description:
      'Trois objectifs indépendants à cocher : 3 chiffres noirs différents, 3 chiffres blancs différents, puis le bull 2 fois. Un chiffre ne compte qu’une seule fois par couleur, et l’anneau ne change rien. Trois fléchettes par tour, le premier à tout valider gagne.',
    href: '/troiscouleurs.html',
    players: '2 à 8 joueurs',
    features: ['3 objectifs indépendants', 'Chiffres tous différents', 'Trois fléchettes par tour'],
    accent: 'troiscouleurs',
    icon: 'triad',
    storageKey: 'game:troiscouleurs',
    orientation: 'landscape',
    available: true,
  },
  {
    id: 'echiquier',
    name: 'L’Échiquier Bicolore',
    tagline: 'Tout ou rien, dans votre couleur',
    description:
      'Un duel en quatre manches où les chiffres n’ont d’importance que par leur fond. Choisissez votre camp, noir ou blanc, et plantez toutes vos fléchettes dans votre couleur pour marquer. Une fléchette dans la couleur adverse donne sa valeur à l’adversaire ; le Bull, neutre, casse la volée mais retire une fléchette à l’adversaire pour son prochain tour.',
    href: '/echiquier.html',
    players: 'Duel à 2 joueurs',
    features: ['Tout ou rien', '4 manches', 'Le Bull vole une fléchette'],
    accent: 'echiquier',
    icon: 'checker',
    storageKey: 'game:echiquier',
    orientation: 'both',
    available: true,
  },
  {
    id: 'traversee',
    name: 'La Traversée',
    tagline: 'Faites le tour de la cible, un anneau à la fois',
    description:
      'Tous les pions partent du 20 et visent le 3, son opposé. Une fléchette ne déplace le pion que si son secteur est à exactement 1, 2 ou 3 pas : Simple = 1 pas, Double = 2 pas, Triple = 3 pas. Le Bull est un joker à +1 pas dans le sens choisi. Trois fléchettes par tour, le premier à atterrir exactement sur le 3 gagne.',
    href: '/traversee.html',
    players: '2 à 8 joueurs',
    features: ['Anneau des 20 secteurs', 'S = 1, D = 2, T = 3 pas', 'Bull +1 au choix'],
    accent: 'traversee',
    icon: 'ring',
    storageKey: 'game:traversee',
    orientation: 'landscape',
    available: true,
  },
  {
    id: 'entredeux',
    name: 'L’Entre-Deux',
    tagline: 'Ouvrez un couloir, refermez-le',
    description:
      'Les deux premières fléchettes d’une volée ouvrent un couloir entre leurs numéros ; la troisième doit tomber strictement entre eux. Le gain est de 21 points moins l’écart entre les deux bornes : 1 et 5 (écart 4) rapportent 17 points, 17 et 19 (écart 2) rapportent 19 points, 1 et 20 (écart 19) seulement 2. Le Bull est un joker en borne comme en fermeture. Trois fléchettes par tour, premier à 50 points.',
    href: '/entredeux.html',
    players: '2 à 8 joueurs',
    features: ['Couloir ouvert puis refermé', 'Bull joker', 'Objectif 30 / 50 / 70'],
    accent: 'entredeux',
    icon: 'between',
    storageKey: 'game:entredeux',
    orientation: 'both',
    available: true,
  },
  {
    id: 'aroundtheclock',
    name: 'Around the Clock',
    tagline: 'Faites le tour de la cible, cible après cible',
    description:
      'Touchez les vingt numéros dans l’ordre choisi — du 1 au 20, du 20 au 1, horaire, anti-horaire ou tiré au sort pour chaque joueur — puis le Bull final. Cinq segments visés et trois modes : 1 fléchette par cible (une volée de 3 fléchettes enchaîne 3 cibles), 3 fléchettes par cible (1 / 2 / 3 / MISS) au comptage des hits avec départage au Bull en cas d’égalité, ou la course « Jusqu’à toucher » (une volée de 3 fléchettes : HIT avance, MISS reste) où le premier à toucher toutes ses cibles gagne.',
    href: '/aroundtheclock.html',
    players: '2 à 8 joueurs',
    features: ['Simple, double ou triple', 'HIT / MISS ou 1 / 2 / 3', 'Départage au Bull'],
    accent: 'horloge',
    icon: 'clock',
    storageKey: 'game:aroundtheclock',
    orientation: 'both',
    available: true,
  },
  {
    id: 'shanghai',
    name: 'Shanghai',
    tagline: 'Simple, double et triple sur chaque numéro',
    description:
      'Jouez les numéros dans l’ordre, du 1 au 7 ou du 1 au 20 : seul le numéro de la manche compte, en simple, double ou triple. Réunissez un Simple, un Double et un Triple du même numéro dans une volée pour signer un Shanghai — victoire immédiate, ou meilleur score à la fin des manches selon l’option.',
    href: '/shanghai.html',
    players: '2 à 8 joueurs',
    features: ['Classic 1 à 7 ou 1 à 20', 'Shanghai : Simple + Double + Triple', 'Victoire immédiate ou au score'],
    accent: 'shanghai',
    icon: 'shanghai',
    storageKey: 'game:shanghai',
    orientation: 'both',
    available: true,
  },
  {
    id: 'conquetecible',
    name: 'Conquête de cible',
    tagline: 'Prenez les territoires, verrouillez-les',
    description:
      'Chaque segment de 1 à 20 est un territoire neutre : le premier à le toucher le conquiert. En Simple il reste ouvert et peut être volé ; en Double ou Triple il est verrouillé d’emblée et ne se reprend plus. Quand les vingt territoires sont pris, le joueur qui en contrôle le plus de points gagne — en valeur faciale ou 1 pt / 2 pts verrouillé.',
    href: '/conquetecible.html',
    players: '2 à 8 joueurs',
    features: ['20 territoires à conquérir', 'Simple prend, Double/Triple verrouille', 'Comptage facial ou 1 / 2 pts'],
    accent: 'conquetecible',
    icon: 'flag',
    storageKey: 'game:conquetecible',
    orientation: 'both',
    available: true,
  },
  {
    id: 'mareemontante',
    name: 'Marée montante',
    tagline: 'Visez la crête avant que la mer ne monte',
    description:
      'Six volées par joueur sur les segments 1 à 20. Les 1 à 10 sont immergés (0 pt), les 11 à 20 émergés (1 pt). À la fin de chaque tour complet, la marée monte : le plus petit segment encore à 1 pt passe à 3 pts — 11, puis 12, 13, 14, 15. Simple, Double ou Triple multiplient la case. Variante : un seul segment en crête à 3 pts, qui se déplace à chaque tour.',
    href: '/mareemontante.html',
    players: '2 à 8 joueurs',
    features: ['6 tours, marée montante', 'Crêtes cumulées ou crête unique', 'Simple, Double, Triple'],
    accent: 'maree',
    icon: 'tide',
    storageKey: 'game:mareemontante',
    orientation: 'both',
    available: true,
  },
  {
    id: 'guerrecouleurs',
    name: 'Guerre des Couleurs',
    tagline: 'Rouge contre Vert : chaque anneau compte double',
    description:
      'Un duel en huit volées : le joueur rouge ne marque que sur les anneaux rouges (hors bullseye), le joueur vert sur les anneaux verts (hors bull). Chaque Double comme chaque Triple compte le numéro deux fois ; tout le reste vaut zéro. Le meilleur score après huit volées l’emporte.',
    href: '/guerrecouleurs.html',
    players: 'Duel à 2 joueurs',
    features: ['8 volées chacun', 'Double et Triple ×2', 'Rouge contre Vert'],
    accent: 'guerre',
    icon: 'guerre',
    storageKey: 'game:guerrecouleurs',
    orientation: 'both',
    available: true,
  },
]

export const UPCOMING = [
  { name: 'Killer', description: 'Chacun pour soi, élimination directe.' },
  { name: 'Bob’s 27', description: 'Défi de précision sur les doubles, à partir de 27 points.' },
]

/**
 * Sens de la tablette conseillé pour chaque jeu, mesuré sur tablette Android
 * (776×1019 en portrait, 1163×632 en paysage) : 'landscape' ou 'portrait'
 * quand un seul sens garde tout le pavé à l'écran, 'both' quand les deux
 * conviennent. Affiché dans la fiche du jeu, sur l'accueil et rappelé dans la
 * barre du haut quand l'appareil est tenu dans l'autre sens.
 */
export const ORIENTATIONS = {
  landscape: {
    label: 'Paysage',
    icon: 'tablet-landscape',
    advice: 'Tournez la tablette à l’horizontale : le pavé restera entièrement visible à droite.',
  },
  portrait: {
    label: 'Portrait',
    icon: 'tablet-portrait',
    advice: 'Tenez la tablette à la verticale : c’est dans ce sens que le jeu profite le mieux de l’écran.',
  },
  both: {
    label: 'Les deux sens',
    icon: 'rotate',
    advice: 'Paysage ou portrait : le jeu tient entièrement dans les deux orientations.',
  },
}

/** Orientation conseillée d'un jeu ('both' par défaut, pour un jeu inconnu). */
export const orientationOf = (id) => GAMES.find((game) => game.id === id)?.orientation ?? 'both'

/** Classes Tailwind littérales par accent (nécessaire pour la détection du scanner) :\n *  la bordure au survol et la tuile du pictogramme, teintée du pigment du jeu. */
export const ACCENTS = {
  green: {
    border: 'hover:border-dart-green/50',
    tile: 'bg-dart-green/15 text-dart-green',
  },
  amber: {
    border: 'hover:border-dart-amber/50',
    tile: 'bg-dart-amber/15 text-dart-amber',
  },
  violet: {
    border: 'hover:border-dart-violet/50',
    tile: 'bg-dart-violet/15 text-dart-violet',
  },
  sky: {
    border: 'hover:border-dart-sky/50',
    tile: 'bg-dart-sky/15 text-dart-sky',
  },
  red: {
    border: 'hover:border-dart-red/50',
    tile: 'bg-dart-red/15 text-dart-red',
  },
  pink: {
    border: 'hover:border-dart-pink/50',
    tile: 'bg-dart-pink/15 text-dart-pink',
  },
  teal: {
    border: 'hover:border-dart-teal/50',
    tile: 'bg-dart-teal/15 text-dart-teal',
  },
  lime: {
    border: 'hover:border-dart-lime/50',
    tile: 'bg-dart-lime/15 text-dart-lime',
  },
  orange: {
    border: 'hover:border-dart-orange/50',
    tile: 'bg-dart-orange/15 text-dart-orange',
  },
  // L'accent du Sablier mêle les deux couleurs du jeu : le rouge du sablier,
  // le vert des anneaux qui remplissent.
  sablier: {
    border: 'hover:border-dart-red/50',
    tile: 'bg-dart-red/15 text-dart-red',
  },
  // L'accent du Domino est celui de ses tuiles : le crème de la cible.
  domino: {
    border: 'hover:border-dart-cream/50',
    tile: 'bg-dart-cream/15 text-dart-cream',
  },
  // L'accent de Noir ou Blanc est le crème de la cible — sa moitié claire —,
  // l'autre moitié restant le noir des surfaces.
  noirblanc: {
    border: 'hover:border-dart-cream/50',
    tile: 'bg-dart-cream/15 text-dart-cream',
  },
  // L'accent de Chaud & Froid traverse le barème : le rouge du Bull, l'ambre
  // des numéros tièdes et le bleu des froids.
  temperature: {
    border: 'hover:border-dart-orange/50',
    tile: 'bg-dart-orange/15 text-dart-orange',
  },
  // L'accent de Pair ou Impair reprend les deux parités du pavé : le bleu des
  // pairs et le violet des impairs.
  parite: {
    border: 'hover:border-dart-sky/50',
    tile: 'bg-dart-sky/15 text-dart-sky',
  },
  // L'accent de Trois Couleurs reprend les trois camps du jeu : le crème de la
  // cible, le noir des surfaces et le rouge du bull.
  troiscouleurs: {
    border: 'hover:border-dart-cream/50',
    tile: 'bg-dart-cream/15 text-dart-cream',
  },
  // L'accent de L'Échiquier Bicolore oppose le crème de la cible à l'ambre du
  // Bull, seule zone neutre du jeu.
  echiquier: {
    border: 'hover:border-dart-cream/50',
    tile: 'bg-dart-cream/15 text-dart-cream',
  },
  // L'accent de La Traversée est celui de l'anneau qui porte le jeu : le teal
  // des secteurs utiles, sur le fond sombre de la cible.
  traversee: {
    border: 'hover:border-dart-teal/50',
    tile: 'bg-dart-teal/15 text-dart-teal',
  },
  // L'accent de L'Entre-Deux est le vert du couloir refermé, entre ses deux
  // bornes.
  entredeux: {
    border: 'hover:border-dart-green/50',
    tile: 'bg-dart-green/15 text-dart-green',
  },
  // L'accent d'Around the Clock est le bleu du cadran qui fait le tour de la
  // cible, cible après cible.
  horloge: {
    border: 'hover:border-dart-sky/50',
    tile: 'bg-dart-sky/15 text-dart-sky',
  },
  // L'accent de Shanghai est le rose de ses trois anneaux — Simple, Double et
  // Triple — réunis dans la même volée.
  shanghai: {
    border: 'hover:border-dart-pink/50',
    tile: 'bg-dart-pink/15 text-dart-pink',
  },
  // L'accent de Conquête de cible est l'orange des territoires conquis — le
  // seul jeu où chaque segment de la cible se dispute comme une terre.
  conquetecible: {
    border: 'hover:border-dart-orange/50',
    tile: 'bg-dart-orange/15 text-dart-orange',
  },
  // L'accent de Marée montante est le bleu de l'eau qui monte et du pavé
  // émergé.
  maree: {
    border: 'hover:border-dart-sky/50',
    tile: 'bg-dart-sky/15 text-dart-sky',
  },
  // L'accent de Guerre des Couleurs mêle les deux camps du duel : le rouge et
  // le vert des anneaux de la cible.
  guerre: {
    border: 'hover:border-dart-red/50',
    tile: 'bg-linear-to-br from-dart-red/20 to-dart-green/20 text-ink-100',
  },
}

/**
 * Minuscules sans accents ni apostrophes : « Caméléon » se retrouve en tapant
 * « cameleon », et « N’importe quel double » en tapant « nimporte quel double »,
 * sans que le clavier ait à sortir l’apostrophe typographique.
 */
export const fold = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/['’]/g, '')
    .toLowerCase()

/** Tout ce qu'un jeu donne à lire : nom, accroche, description, atouts. */
const gameText = (game) =>
  [game.name, game.tagline, game.description, ...(game.features ?? [])].filter(Boolean).join(' ')

/**
 * Filtre un catalogue : chaque mot cherché doit se retrouver dans le texte d'un
 * jeu. Une recherche vide rend la liste entière.
 * @returns {Array} les jeux qui correspondent, dans l'ordre du catalogue.
 */
export function searchGames(games, query) {
  const terms = fold(query).split(/\s+/).filter(Boolean)
  if (terms.length === 0) return games

  return games.filter((game) => {
    const haystack = fold(gameText(game))
    return terms.every((term) => haystack.includes(term))
  })
}
