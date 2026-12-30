/**
 * Règles et calculs communs aux jeux de fléchettes.
 * Aucun état ici : uniquement des fonctions pures, testables facilement.
 */

/** Segments d'une cible, du 20 vers le 1 (ordre d'affichage naturel). */
export const SEGMENTS = Array.from({ length: 20 }, (_, i) => 20 - i)

/** Cibles du Cricket : 20 → 15 puis le Bull. */
export const CRICKET_TARGETS = [20, 19, 18, 17, 16, 15, 'BULL']

export const CRICKET_MARKS_TO_CLOSE = 3

/** Valeur faciale d'une cible de Cricket (le Bull vaut 25). */
export const targetValue = (target) => (target === 'BULL' ? 25 : Number(target))

/** Libellé d'une cible de Cricket. */
export const targetLabel = (target) => (target === 'BULL' ? 'Bull' : String(target))

/** Une fléchette est-elle un double valide (fermeture possible) ? */
export const isDouble = (value) => value === 50 || (value >= 2 && value <= 40 && value % 2 === 0)

/** Une fléchette est-elle un triple valide ? */
export const isTriple = (value) => value >= 3 && value <= 60 && value % 3 === 0

/** Libellé court d'une fléchette : S20, D16, T19, 25, Bull, Manqué. */
export function dartLabel(value) {
  if (value === 0) return 'Manqué'
  if (value === 50) return 'Bull'
  if (value === 25) return '25'
  if (value >= 1 && value <= 20) return `S${value}`
  if (isTriple(value)) return `T${value / 3}`
  if (value % 2 === 0 && value / 2 <= 20) return `D${value / 2}`
  return String(value)
}

/** Décrit une fléchette (valeur + libellé) si la valeur est atteignable d'un seul jet. */
function asDart(value) {
  if (value === 0) return { value: 0, label: 'Manqué' }
  if (value === 25) return { value: 25, label: '25' }
  if (value === 50) return { value: 50, label: 'Bull' }
  if (value >= 1 && value <= 20) return { value, label: `S${value}` }
  if (isTriple(value) && value / 3 <= 20) return { value, label: `T${value / 3}` }
  if (value % 2 === 0 && value / 2 <= 20) return { value, label: `D${value / 2}` }
  return null
}

const doubleDart = (value) =>
  value === 50 ? { value: 50, label: 'Bull' } : { value, label: `D${value / 2}` }

/**
 * Doubles par ordre de préférence tactique : on cherche d'abord à laisser
 * D20 (ou le Bull) pour rester sur la ligne haute de la cible.
 */
const PREFERRED_DOUBLES = [40, 32, 36, 24, 20, 16, 8, 4, 2, 38, 34, 30, 28, 26, 22, 18, 14, 12, 10, 6, 50]

/** Premiers jets examinés, triples d'abord (T20 → T7), puis simples, doubles, Bull. */
const FIRST_DARTS = [
  ...Array.from({ length: 14 }, (_, i) => 60 - 3 * i),
  ...Array.from({ length: 20 }, (_, i) => 20 - i),
  ...Array.from({ length: 20 }, (_, i) => 40 - 2 * i),
  25,
  50,
]

/** Combinaison de 1 ou 2 fléchettes terminant sur un double. */
function finishWithDouble(rest) {
  if (isDouble(rest)) return [doubleDart(rest)]

  for (const double of PREFERRED_DOUBLES) {
    if (double >= rest) continue
    const first = asDart(rest - double)
    if (first) return [first, doubleDart(double)]
  }
  return null
}

/**
 * Toutes les valeurs atteignables d'un seul jet, du plus payant au moins payant :
 * triples (T20 → T1), Bull, doubles (D20 → D1), puis simples (S20 → S1).
 */
const ALL_DART_VALUES = [
  ...new Set([
    ...Array.from({ length: 20 }, (_, i) => 60 - 3 * i), // 60, 57, … 3
    50,
    ...Array.from({ length: 10 }, (_, i) => 40 - 2 * i), // 40, 38, … 22
    25,
    ...Array.from({ length: 20 }, (_, i) => 20 - i), // 20, 19, … 1
  ]),
].sort((a, b) => b - a)

/**
 * Sortie sans obligation de finir sur un double.
 * Recherche exhaustive sur 3 fléchettes : le nombre de combinaisons reste
 * minuscule (~60² au pire) et évite les impasses d'une heuristique gloutonne.
 * Certains scores restent impossibles : 163, 166 et 169.
 */
function finishStraight(score) {
  const one = asDart(score)
  if (one) return [one]

  for (const first of ALL_DART_VALUES) {
    if (first >= score) continue
    const rest = asDart(score - first)
    if (rest) return [asDart(first), rest]
  }

  for (const first of ALL_DART_VALUES) {
    for (const second of ALL_DART_VALUES) {
      const rest = score - first - second
      if (rest <= 0) continue
      const last = asDart(rest)
      if (last) return [asDart(first), asDart(second), last]
    }
  }
  return null
}

/**
 * Meilleure sortie connue pour un score donné.
 * @returns {Array<{value:number,label:string}>|null} jusqu'à 3 fléchettes, ou null si impossible.
 */
export function checkout(score, { doubleOut = true } = {}) {
  if (!Number.isFinite(score) || score < 2 || score > 170) return null

  if (!doubleOut) return finishStraight(score)

  const two = finishWithDouble(score)
  if (two) return two

  for (const first of FIRST_DARTS) {
    const rest = score - first
    if (rest < 2) continue
    const finish = finishWithDouble(rest)
    if (finish) return [asDart(first), ...finish]
  }
  return null
}

/** "T20 · T20 · Bull" ou null. */
export function formatCheckout(score, options) {
  const path = checkout(score, options)
  return path ? path.map((d) => d.label).join(' · ') : null
}

/** Scores sans sortie possible en 3 fléchettes (les « bogey numbers »). */
export const BOGEY_NUMBERS = [169, 168, 166, 165, 163, 162, 159]

/**
 * Met à jour les marques d'un joueur au Cricket et calcule les points marqués.
 * Règle standard : les points ne comptent que si un adversaire n'a pas fermé la cible.
 */
export function applyCricketDart(player, target, marks, opponents) {
  const value = targetValue(target)
  const current = player.marks[target] ?? 0
  const openOpponents = opponents.filter((o) => (o.marks[target] ?? 0) < CRICKET_MARKS_TO_CLOSE)

  let scored = 0
  let overflow = 0

  if (current >= CRICKET_MARKS_TO_CLOSE) {
    // Déjà fermé : chaque marque supplémentaire vaut des points.
    if (openOpponents.length > 0) scored = value * marks
  } else {
    const total = current + marks
    player.marks[target] = Math.min(CRICKET_MARKS_TO_CLOSE, total)
    overflow = Math.max(0, total - CRICKET_MARKS_TO_CLOSE)
    if (overflow > 0 && openOpponents.length > 0) scored = value * overflow
  }

  player.score += scored
  return { scored, overflow, marks, closed: player.marks[target] >= CRICKET_MARKS_TO_CLOSE }
}

/**
 * Met à jour les marques au Cricket « Cut-throat » : les points vont aux
 * adversaires qui n'ont pas encore fermé la cible.
 */
export function applyCutThroatDart(player, target, marks, opponents) {
  const value = targetValue(target)
  const current = player.marks[target] ?? 0
  const openOpponents = opponents.filter((o) => (o.marks[target] ?? 0) < CRICKET_MARKS_TO_CLOSE)

  let scored = 0
  let overflow = 0

  if (current < CRICKET_MARKS_TO_CLOSE) {
    const total = current + marks
    player.marks[target] = Math.min(CRICKET_MARKS_TO_CLOSE, total)
    overflow = Math.max(0, total - CRICKET_MARKS_TO_CLOSE)
  } else {
    overflow = marks
  }

  if (overflow > 0 && openOpponents.length > 0) {
    const perOpponent = value * overflow
    for (const opponent of openOpponents) opponent.score += perOpponent
    scored = perOpponent * openOpponents.length
  }

  return { scored, overflow, marks, closed: player.marks[target] >= CRICKET_MARKS_TO_CLOSE }
}

/** Un joueur a-t-il fermé toutes les cibles ? */
export const hasClosedAll = (player) =>
  CRICKET_TARGETS.every((t) => (player.marks[t] ?? 0) >= CRICKET_MARKS_TO_CLOSE)

/** Nombre de cibles fermées (pour l'affichage « 4/7 »). */
export const closedCount = (player) =>
  CRICKET_TARGETS.filter((t) => (player.marks[t] ?? 0) >= CRICKET_MARKS_TO_CLOSE).length

/* ------------------------------------------------------------------ */
/* Conquête des 4 territoires                                          */
/* ------------------------------------------------------------------ */

/**
 * Les quatre quartiers cardinaux de la cible. Les numéros sont listés dans
 * l'ordre du pourtour de la cible : ceux d'un même quartier se suivent.
 * Les quatre quartiers couvrent les 20 numéros, chacun une seule fois.
 */
export const TERRITORIES = [
  { id: 'north', name: 'Nord', numbers: [5, 20, 1, 18, 4] },
  { id: 'east', name: 'Est', numbers: [13, 6, 10, 15, 2] },
  { id: 'south', name: 'Sud', numbers: [17, 3, 19, 7, 16] },
  { id: 'west', name: 'Ouest', numbers: [8, 11, 14, 9, 12] },
]

/** Points à cumuler dans un quartier pour le valider. */
export const TERRITORY_GOAL = 50

/** Objectifs proposés au lancement d'une partie (points par quartier). */
export const TERRITORY_GOALS = [50, 75, 100]

/** Quartier auquel appartient un numéro de la cible, ou null hors cible. */
export const territoryOf = (number) =>
  TERRITORIES.find((territory) => territory.numbers.includes(number)) ?? null

/** Points déjà cumulés par un joueur dans un quartier. */
export const territoryPoints = (player, territoryId) => player.territories[territoryId] ?? 0

/** Points qui manquent encore avant de valider un quartier (0 une fois validé). */
export const territoryRemaining = (player, territoryId, goal = TERRITORY_GOAL) =>
  Math.max(0, goal - territoryPoints(player, territoryId))

/**
 * Place des points (fléchette ou joker) dans un quartier.
 * Les points au-delà de l'objectif sont conservés : ils ne changent rien au
 * jeu mais gardent le total fidèle aux jets réellement lancés.
 * @returns {{territoryId:string, points:number, total:number, validated:boolean, justValidated:boolean}}
 */
export function captureTerritory(player, territoryId, points, goal = TERRITORY_GOAL) {
  const before = territoryPoints(player, territoryId)
  const total = before + points
  player.territories[territoryId] = total

  return {
    territoryId,
    points,
    total,
    validated: total >= goal,
    justValidated: before < goal && total >= goal,
  }
}

/** Nombre de quartiers validés (pour l'affichage « 2/4 »). */
export const territoriesValidated = (player, goal = TERRITORY_GOAL) =>
  TERRITORIES.filter((territory) => territoryPoints(player, territory.id) >= goal).length

/** Un joueur a-t-il conquis toute la cible ? */
export const hasConqueredAll = (player, goal = TERRITORY_GOAL) =>
  TERRITORIES.every((territory) => territoryPoints(player, territory.id) >= goal)

/* ------------------------------------------------------------------ */
/* Le Juste Palier                                                     */
/* ------------------------------------------------------------------ */

/** Manches d'une partie, et fléchettes de chaque volée. */
export const PALIER_ROUNDS = 5
export const PALIER_DARTS = 3

/** Points marqués par une volée : dans le palier, ou à 1-2 points près. */
export const PALIER_EXACT_POINTS = 2
export const PALIER_NEAR_POINTS = 1
export const PALIER_NEAR_TOLERANCE = 2

/**
 * Le palier de chaque manche : la fourchette que le total de la volée doit
 * atteindre. `max: null` = pas de limite haute (dernière manche).
 */
export const PALIERS = [
  { round: 1, min: 15, max: 25 },
  { round: 2, min: 26, max: 35 },
  { round: 3, min: 36, max: 45 },
  { round: 4, min: 46, max: 55 },
  { round: 5, min: 56, max: null },
]

/** Le palier d'une manche (1 à 5). */
export const palierOf = (round) => PALIERS[Math.min(Math.max(round, 1), PALIER_ROUNDS) - 1]

/** Libellé court d'un palier : « 36 → 45 », « plus de 55 ». */
export const palierLabel = (palier) =>
  palier.max === null ? `plus de ${palier.min - 1}` : `${palier.min} → ${palier.max}`

/** Le total de la volée est-il dans la fourchette ? */
export const inPalier = (total, palier) =>
  total >= palier.min && (palier.max === null || total <= palier.max)

/**
 * Classe une volée : 2 points si le total tombe dans le palier, 1 point s'il
 * rate d'un ou deux points, 0 au-delà. Une fléchette manquée (`missed`) annule
 * d'office le palier : aucun point, même si le total tombe juste.
 * @returns {{points:number, exact:boolean, gap:number, direction:'in'|'under'|'over'|'missed', missed:boolean}}
 *          `gap` : écart au palier, `direction` : de quel côté il est manqué.
 */
export function gradePalier(total, palier, missed = false) {
  if (missed) {
    return { points: 0, exact: false, gap: 0, direction: 'missed', missed: true }
  }

  if (inPalier(total, palier)) {
    return { points: PALIER_EXACT_POINTS, exact: true, gap: 0, direction: 'in', missed: false }
  }

  const direction = total < palier.min ? 'under' : 'over'
  const gap = direction === 'under' ? palier.min - total : total - palier.max

  return {
    points: gap <= PALIER_NEAR_TOLERANCE ? PALIER_NEAR_POINTS : 0,
    exact: false,
    gap,
    direction,
    missed: false,
  }
}

/* ------------------------------------------------------------------ */
/* Le Caméléon                                                         */
/* ------------------------------------------------------------------ */

/** Les deux couleurs de fond de la cible. Le « blanc » d'une cible est crème. */
export const BLACK = 'black'
export const CREAM = 'cream'

/**
 * Portions noires de la cible. Les vingt secteurs alternent strictement noir
 * et crème, le 20 posé sur du noir ; de proche en proche, les noirs sont
 * 20, 18, 13, 10, 2, 3, 7, 8, 14, 12, et tout le reste de la cible est crème.
 * Les anneaux (doubles, triples) et le centre, eux, portent du rouge ou du vert.
 */
export const BLACK_SEGMENTS = [20, 18, 13, 10, 2, 3, 7, 8, 14, 12]

/** Couleur de fond d'un numéro de la cible. */
export const segmentColor = (number) => (BLACK_SEGMENTS.includes(Number(number)) ? BLACK : CREAM)

/** Les numéros dont la portion est de cette couleur, du plus petit au plus grand. */
export const segmentsIn = (color) =>
  Array.from({ length: 20 }, (_, index) => index + 1).filter(
    (number) => segmentColor(number) === color,
  )

/** L'autre couleur. */
export const oppositeColor = (color) => (color === BLACK ? CREAM : BLACK)

/** Fléchettes d'un tour, et points à atteindre par défaut. */
export const CAMELEON_DARTS = 3
export const CAMELEON_TARGET = 20
export const CAMELEON_TARGETS = [10, 20, 30]

/** Barème : la position tenue, le bonus d'alternance, le bonus de joker. */
export const CAMELEON_POSITION_POINTS = 1
export const CAMELEON_SEQUENCE_BONUS = 1
export const CAMELEON_JOKER_POINTS = 2

/** Les trois couleurs attendues d'un tour : noir → blanc → noir, ou l'inverse. */
export const cameleonSequence = (startColor) => [
  startColor,
  oppositeColor(startColor),
  startColor,
]

/** Couleur attendue à la position `index` (0, 1, 2), ou null hors séquence. */
export const expectedColor = (sequence, index) => sequence?.[index] ?? null

/* -- Une fléchette, décrite telle que le pavé la saisit -- */

/** Fléchette dans un secteur : `factor` 1 = portion, 2 = double, 3 = triple. */
export const sectorDart = (number, factor = 1) => ({ kind: 'sector', number, factor })

/** Fléchette dans le centre : 25 (anneau extérieur) ou 50 (bullseye). */
export const bullDart = (value) => ({ kind: 'bull', value })

/** Fléchette hors cible. */
export const missDart = () => ({ kind: 'miss' })

/**
 * La fléchette est-elle dans un anneau (double, triple) ou dans le centre ?
 * Ces zones portent du rouge ou du vert : ce sont les jokers bicolores, qui
 * tiennent n'importe quelle position de la séquence.
 */
export const isJokerDart = (dart) =>
  dart.kind === 'bull' || (dart.kind === 'sector' && dart.factor > 1)

/**
 * Libellé d'une fléchette : S20, D16, T19, 25, Bull, Manqué.
 * Le pavé donne le numéro et la zone, pas la valeur : c'est la seule façon de
 * nommer D1, dont la valeur (2) se lirait sinon comme un simple 2.
 */
export const dartZoneLabel = (dart) => {
  if (dart.kind === 'miss') return 'Manqué'
  if (dart.kind === 'bull') return dart.value === 50 ? 'Bull' : '25'
  return `${['S', 'D', 'T'][dart.factor - 1] ?? 'S'}${dart.number}`
}

/**
 * Évalue une fléchette à la position `index` de la séquence.
 * Un joker bicolore tient la position quelle que soit la couleur attendue et
 * rapporte donc la position **et** le bonus de joker.
 * @returns {{points:number, joker:boolean, inColor:boolean, expected:string|null}}
 */
export function gradeCameleonDart(dart, sequence, index) {
  const expected = expectedColor(sequence, index)

  if (isJokerDart(dart)) {
    return {
      points: CAMELEON_POSITION_POINTS + CAMELEON_JOKER_POINTS,
      joker: true,
      inColor: true,
      expected,
    }
  }
  if (dart.kind === 'miss') return { points: 0, joker: false, inColor: false, expected }

  const inColor = segmentColor(dart.number) === expected
  return { points: inColor ? CAMELEON_POSITION_POINTS : 0, joker: false, inColor, expected }
}

/**
 * Évalue une volée : les positions tenues, le bonus si les trois le sont
 * (l'alternance parfaite), et le total. Appelable en cours de volée — le bonus
 * n'est acquis qu'à la troisième fléchette.
 * @returns {{sequence:string[], graded:object[], complete:boolean, broken:boolean,
 *            bonus:number, jokers:number, points:number}}
 */
export function gradeCameleonVolley(darts, startColor) {
  const sequence = cameleonSequence(startColor)
  const graded = darts.map((dart, index) => ({
    ...gradeCameleonDart(dart, sequence, index),
    dart,
  }))
  const complete = graded.length === CAMELEON_DARTS && graded.every((dart) => dart.inColor)
  const bonus = complete ? CAMELEON_SEQUENCE_BONUS : 0

  return {
    sequence,
    graded,
    complete,
    broken: graded.some((dart) => !dart.inColor),
    bonus,
    jokers: graded.filter((dart) => dart.joker).length,
    points: graded.reduce((sum, dart) => sum + dart.points, 0) + bonus,
  }
}

/* ------------------------------------------------------------------ */
/* La Roulette-Couleur                                                 */
/* ------------------------------------------------------------------ */

/** Les deux couleurs d'anneau. Le bullseye est rouge, le bull extérieur vert. */
export const RED = 'red'
export const GREEN = 'green'

/** Les quatre couleurs du plateau, dans l'ordre où le jeu les présente. */
export const ROULETTE_COLORS = [BLACK, CREAM, RED, GREEN]

/** Fléchettes d'une volée, et tours joués par chaque joueur. */
export const ROULETTE_DARTS = 3
export const ROULETTE_ROUNDS = 5

/** Longueurs de partie proposées au lancement (tours par joueur). */
export const ROULETTE_ROUNDS_CHOICES = [3, 5, 7]

/**
 * Les deux couleurs ne se partagent pas la cible : les portions sont noires ou
 * crème, et les anneaux qui les surmontent prennent l'autre couleur — rouges
 * sur les portions noires, verts sur les crèmes. Une cible réelle suit
 * exactement cette règle : le triple 20 est rouge, le triple 19 vert.
 */
export const ringColor = (number) => (segmentColor(number) === BLACK ? RED : GREEN)

/**
 * Couleur de la zone touchée : la portion en simple, l'anneau en double ou en
 * triple. Une fléchette hors cible n'appartient à aucune couleur — elle ne peut
 * donc jamais tomber dans la couleur interdite.
 * @returns {'black'|'cream'|'red'|'green'|null}
 */
export function dartColor(dart) {
  if (dart.kind === 'miss') return null
  if (dart.kind === 'bull') return dart.value === 50 ? RED : GREEN
  return dart.factor > 1 ? ringColor(dart.number) : segmentColor(dart.number)
}

/** Valeur faciale d'une fléchette : 0 hors cible, 25 ou 50 au centre. */
export function dartValue(dart) {
  if (dart.kind === 'miss') return 0
  if (dart.kind === 'bull') return dart.value
  return dart.number * dart.factor
}

/**
 * Évalue une fléchette face à la couleur interdite : elle rapporte sa valeur
 * dans une couleur autorisée, et la coûte dans la couleur interdite.
 * @returns {{dart:object, color:string|null, value:number, penalty:boolean, points:number}}
 */
export function gradeRouletteDart(dart, forbidden) {
  const color = dartColor(dart)
  const value = dartValue(dart)
  const penalty = color !== null && color === forbidden

  return { dart, color, value, penalty, points: penalty ? -value : value }
}

/**
 * Évalue une volée : le détail de chaque fléchette, les points du tour, et ce
 * que la couleur interdite a coûté. Appelable en cours de volée.
 * @returns {{forbidden:string|null, graded:object[], points:number, clean:boolean,
 *            penalties:number, penaltyPoints:number}}
 */
export function gradeRouletteVolley(darts, forbidden) {
  const graded = darts.map((dart) => gradeRouletteDart(dart, forbidden))
  const penalties = graded.filter((dart) => dart.penalty)

  return {
    forbidden,
    graded,
    points: graded.reduce((sum, dart) => sum + dart.points, 0),
    clean: penalties.length === 0,
    penalties: penalties.length,
    penaltyPoints: penalties.reduce((sum, dart) => sum + dart.value, 0),
  }
}

/* ------------------------------------------------------------------ */
/* Le Coffre-Fort                                                      */
/* ------------------------------------------------------------------ */

/** Une combinaison compte de trois à dix serrures, au choix du composeur. */
export const COFFRE_LOCKS_MIN = 3
export const COFFRE_LOCKS_MAX = 10

/** Nombre de serrures proposé par défaut à la composition. */
export const COFFRE_LOCKS = 5

/** Fléchettes d'une volée. */
export const COFFRE_DARTS = 3

/** Ordre de jeu : les serrures s'ouvrent dans l'ordre de la combinaison, ou librement. */
export const IN_ORDER = 'order'
export const ANY_ORDER = 'any'

/** Libellé d'une des quatre couleurs du plateau. */
export const COLOR_LABELS = {
  [BLACK]: 'Noir',
  [CREAM]: 'Blanc',
  [RED]: 'Rouge',
  [GREEN]: 'Vert',
}

export const colorLabel = (color) => COLOR_LABELS[color] ?? '—'

/** Une serrure de couleur : n'importe quelle zone de cette couleur l'ouvre. */
export const colorLock = (color) => ({ kind: 'color', color })

/** Une serrure de zone : seul le jet exact — secteur et anneau, ou centre — l'ouvre. */
export const zoneLock = (dart) => ({ kind: 'zone', dart })

/** Libellé d'une serrure : « Rouge », « T20 », « Bull ». */
export const lockLabel = (lock) =>
  lock.kind === 'color' ? colorLabel(lock.color) : dartZoneLabel(lock.dart)

/** Deux fléchettes visent-elles la même zone ? La valeur ne suffit pas : D1 vaut S2. */
export const sameDart = (a, b) =>
  a.kind === b.kind &&
  (a.kind === 'sector' ? a.number === b.number && a.factor === b.factor : a.value === b.value)

/** Une fléchette ouvre-t-elle cette serrure ? */
export const lockMatches = (lock, dart) =>
  lock.kind === 'color' ? dartColor(dart) === lock.color : sameDart(lock.dart, dart)

/** La combinaison est-elle complète ? Chaque serrure doit être définie. */
export const combinationComplete = (locks) => locks.length > 0 && locks.every(Boolean)

/** Nombre de serrures ouvertes. */
export const openedCount = (open) => open.filter(Boolean).length

/** Toutes les serrures sont-elles ouvertes ? */
export const safeOpened = (open) => open.length > 0 && open.every(Boolean)

/** Les serrures encore fermées, dans l'ordre de la combinaison. */
const closedLocks = (combination, open) => combination.filter((_, index) => !open[index])

/**
 * Les serrures que le prochain jet peut ouvrir : la première encore fermée
 * quand la combinaison se joue dans l'ordre, toutes les fermées en désordre.
 */
export const targetLocks = (combination, open, ordered = true) => {
  const closed = closedLocks(combination, open)
  return ordered ? closed.slice(0, 1) : closed
}

/**
 * Ouvre la serrure que ce jet valide — une fléchette n'en ouvre jamais plus
 * d'une. Dans l'ordre, seule la première serrure fermée peut s'ouvrir. En
 * désordre, la serrure de zone visée exactement l'emporte sur la serrure de
 * couleur où la fléchette est simplement tombée : viser T20 ouvre le T20 même
 * s'il traîne encore un rouge dans la combinaison.
 * @returns {{index:number, lock:object}|null} la serrure ouverte, ou null.
 */
export function openLock(combination, open, dart, ordered = true) {
  if (ordered) {
    const index = open.indexOf(false)
    if (index < 0 || !lockMatches(combination[index], dart)) return null
    return { index, lock: combination[index] }
  }

  const closed = combination.map((_, index) => (open[index] ? -1 : index)).filter((i) => i >= 0)
  const exact = closed.find(
    (index) => combination[index].kind === 'zone' && lockMatches(combination[index], dart),
  )
  const index = exact ?? closed.find((candidate) => lockMatches(combination[candidate], dart))

  return index === undefined ? null : { index, lock: combination[index] }
}

/**
 * Tire une serrure au sort. Les portions sortent plus souvent que les anneaux
 * et les triples : une combinaison entièrement faite de triples serait
 * injouable, une combinaison de portions se joue d'un coup d'œil.
 */
export function drawLock(random = Math.random) {
  if (random() < 0.4) return colorLock(ROULETTE_COLORS[Math.floor(random() * ROULETTE_COLORS.length)])

  const number = () => SEGMENTS[Math.floor(random() * SEGMENTS.length)]
  const roll = random()
  if (roll < 0.5) return zoneLock(sectorDart(number()))
  if (roll < 0.78) return zoneLock(sectorDart(number(), 2))
  if (roll < 0.94) return zoneLock(sectorDart(number(), 3))
  return zoneLock(bullDart(random() < 0.5 ? 25 : 50))
}

/** Tire une combinaison complète : deux serrures identiques qui se suivent n'apportent rien. */
export function drawCombination(count, random = Math.random) {
  const combination = []

  for (let index = 0; index < count; index += 1) {
    let lock = drawLock(random)

    for (let retry = 0; retry < 4; retry += 1) {
      const previous = combination.at(-1)
      if (!previous || lockLabel(previous) !== lockLabel(lock)) break
      lock = drawLock(random)
    }

    combination.push(lock)
  }

  return combination
}

/* ------------------------------------------------------------------ */
/* L'Onde de Choc                                                      */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée : la première ouvre l'onde (ou non), les deux autres la subissent. */
export const ONDE_DARTS = 3

/** Points à atteindre par défaut, et objectifs proposés au lancement. */
export const ONDE_TARGET = 150
export const ONDE_TARGETS = [100, 150, 200]

/** Ce que l'onde fait aux deux fléchettes qui la suivent. */
export const ONDE_MULTIPLIER = 2

/** Une fléchette est-elle au centre de la cible ? */
const isBullDart = (dart) => dart?.kind === 'bull'

/**
 * La fléchette qui ouvre le centre déclenche-t-elle l'onde de choc ? Le Bull
 * extérieur (25) comme le Bullseye (50) touchent le Bull : c'est le vert ou le
 * rouge, exactement comme la règle le demande.
 */
export const ondeTrigger = (dart) => isBullDart(dart)

/**
 * La fléchette à la position `index` de la volée subit-elle l'onde ? Seules les
 * deux fléchettes qui suivent une première fléchette au Bull en profitent — un
 * Bull lancé en deuxième ou en troisième position ne relance rien.
 */
export const ondeActive = (darts, index) =>
  index > 0 && index < ONDE_DARTS && ondeTrigger(darts?.[0])

/** Ce que rapporte une fléchette de la volée, onde comprise. */
export const ondePoints = (darts, index) =>
  dartValue(darts?.[index] ?? missDart()) * (ondeActive(darts, index) ? ONDE_MULTIPLIER : 1)

/**
 * Évalue une volée à l'instant du jet : les points de chacune de ses fléchettes,
 * le total, et le sort de l'onde. Appelable en cours de volée.
 *
 * La première fléchette compte toujours sa valeur faciale : c'est elle qui
 * propulse le score, elle n'en profite jamais. Un Bull en tête vaut donc ses 25
 * ou 50 points, puis double tout ce qui suit.
 *
 * @returns {{darts:Array, graded:Array<{dart:object, points:number, onde:boolean}>,
 *            points:number, volley:number, onde:boolean, thrown:number,
 *            complete:boolean, total:number}}
 *          `onde` : l'onde est-elle déclenchée ; `volley` : points de la volée
 *          seule ; `total` : points du joueur une fois la volée acquise.
 */
export function gradeOndeVolley(darts = [], score = 0) {
  const graded = darts.map((dart, index) => ({
    dart,
    points: ondePoints(darts, index),
    onde: ondeActive(darts, index),
  }))
  const points = graded.reduce((sum, entry) => sum + entry.points, 0)

  return {
    darts,
    graded,
    points,
    volley: points,
    onde: ondeTrigger(darts[0]),
    thrown: graded.length,
    complete: graded.length >= ONDE_DARTS,
    total: score + points,
  }
}

/**
 * Ce qu'un jet produirait à la position courante : sa valeur faciale, l'onde
 * qu'il subirait, et les points qu'il rapporterait. C'est ce que le pavé annonce
 * sur chaque touche — de quoi voir le double avant de lâcher la fléchette.
 *
 * Un jet hors cible vaut 0 et ne déclenche rien : `trigger` est faux pour lui.
 *
 * @returns {{points:number, base:number, onde:boolean, multiplier:number,
 *            trigger:boolean, critical:boolean}}
 *          `trigger` : ce jet ouvrirait l'onde en tête de volée ;
 *          `critical` : c'est la première fléchette, celle qui doit viser le Bull.
 */
export function ondeProjection(darts = [], dart) {
  const index = darts.length
  const base = dartValue(dart)
  const onde = ondeActive(darts, index)

  return {
    points: base * (onde ? ONDE_MULTIPLIER : 1),
    base,
    onde,
    multiplier: onde ? ONDE_MULTIPLIER : 1,
    trigger: ondeTrigger(dart),
    critical: index === 0 && index < ONDE_DARTS,
  }
}

/* ------------------------------------------------------------------ */
/* Arc-en-Ciel                                                         */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée. */
export const ARC_DARTS = 3

/** Chiffres à réunir dans chacune des deux couleurs. */
export const ARC_GOAL = 5

/** Objectifs proposés au lancement (chiffres par couleur). */
export const ARC_GOALS = [3, 5, 7]

/** Les deux couleurs de portion que le jeu collecte, blanc d'abord. */
export const ARC_COLORS = [CREAM, BLACK]

/**
 * Le Bull est un joker : le bull extérieur valide un chiffre au choix, le
 * bullseye deux — dans une couleur ou dans les deux. Ce qu'il remplit n'est pas
 * une couleur de la cible mais un nombre de cases.
 */
export const arcJokerSlots = (value) => (value === 50 ? 2 : 1)

/** Les dix chiffres d'une couleur, du plus petit au plus grand. */
export const arcNumbers = (color) => segmentsIn(color)

/** Les chiffres déjà cochés par un joueur dans une couleur. */
export const arcCollected = (player, color) => player.sheet?.[color] ?? []

/** Nombre de chiffres cochés dans une couleur (pour l'affichage « 3/5 »). */
export const arcCount = (player, color) => arcCollected(player, color).length

/** Ce chiffre est-il déjà coché dans sa couleur ? */
export const arcHas = (player, color, number) => arcCollected(player, color).includes(number)

/** La couleur a-t-elle réuni tous ses chiffres ? */
export const arcFull = (player, color, goal = ARC_GOAL) => arcCount(player, color) >= goal

/** Chiffres cochés, toutes couleurs confondues (pour l'affichage « 7/10 »). */
export const arcTotal = (player) =>
  ARC_COLORS.reduce((sum, color) => sum + arcCount(player, color), 0)

/** Un joueur a-t-il réuni ses deux couleurs ? */
export const arcWon = (player, goal = ARC_GOAL) =>
  ARC_COLORS.every((color) => arcFull(player, color, goal))

/**
 * Coche un chiffre dans sa couleur.
 * @returns {{ok:boolean, reason:'ok'|'taken'|'full'}} 'taken' : le chiffre était
 *          déjà coché ; 'full' : la couleur a déjà réuni tous ses chiffres.
 */
export function arcCollect(player, color, number, goal = ARC_GOAL) {
  if (arcFull(player, color, goal)) return { ok: false, reason: 'full' }
  if (arcHas(player, color, number)) return { ok: false, reason: 'taken' }

  player.sheet[color].push(number)
  return { ok: true, reason: 'ok' }
}

/**
 * Les chiffres qu'un joker peut encore cocher, par couleur : ceux qui restent
 * libres dans une couleur qui n'a pas atteint son objectif.
 */
export const arcJokers = (player, goal = ARC_GOAL) =>
  ARC_COLORS.filter((color) => !arcFull(player, color, goal)).map((color) => ({
    color,
    numbers: arcNumbers(color).filter((number) => !arcHas(player, color, number)),
  }))

/**
 * Le sort d'une fléchette : un chiffre de la cible, le joker du centre, ou
 * rien. L'anneau ne change rien — seul le numéro compte, et sa couleur avec lui.
 * @returns {{kind:'number', color:string, number:number, status:'new'|'taken'|'full'}
 *          |{kind:'joker', slots:number}|{kind:'none'}}
 */
export function gradeArcDart(dart, player, goal = ARC_GOAL) {
  if (dart.kind === 'bull') return { kind: 'joker', slots: arcJokerSlots(dart.value) }
  if (dart.kind !== 'sector') return { kind: 'none' }

  const color = segmentColor(dart.number)
  const status = arcFull(player, color, goal)
    ? 'full'
    : arcHas(player, color, dart.number)
      ? 'taken'
      : 'new'

  return { kind: 'number', color, number: dart.number, status }
}

/* ------------------------------------------------------------------ */
/* Halve-It                                                            */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une manche. */
export const HALVE_DARTS = 3

/** Bornes d'une variante composée à la main. */
export const HALVE_ROUNDS_MIN = 1
export const HALVE_ROUNDS_MAX = 20

/** Plafond d'une manche « Points libres » : trois fléchettes ne font pas plus. */
export const HALVE_TYPED_MAX = 180

/**
 * Le pourtour de la cible, dans le sens du jeu, en partant du 20. C'est l'ordre
 * qui donne son sens à « adjacents », « haies », « suite » et « opposé » — et
 * il se reconstitue exactement en enchaînant les quatre quartiers de la Conquête.
 */
export const RING_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]

/** Rang d'un numéro sur le pourtour, ou -1 s'il n'y est pas. */
export const ringIndexOf = (number) => RING_ORDER.indexOf(Number(number))

/** Le numéro atteint en avançant de `step` secteurs — 0 ou 1 pour les voisins. */
export function ringStep(number, step) {
  const index = ringIndexOf(number)
  if (index < 0) return null
  return RING_ORDER[(index + step + RING_ORDER.length) % RING_ORDER.length]
}

/** Le numéro à l'opposé sur la cible : dix secteurs plus loin. */
export const oppositeNumber = (number) => ringStep(number, 10)

/* -- Les cibles d'une manche -- */

export const segmentTarget = (number) => ({ kind: 'segment', number })
/** Un anneau précis : `factor` 1 = portion, 2 = double, 3 = triple. */
export const ringTarget = (number, factor) => ({ kind: 'ring', number, factor })
/** Le centre : le Bull extérieur (25) et le Bullseye (50) comptent tous les deux. */
export const bullTarget = () => ({ kind: 'bull' })
/** Un seul des deux centres. */
export const bullRingTarget = (value) => ({ kind: 'bullRing', value })
/** N'importe quel double, ou n'importe quel triple. */
export const anyRingTarget = (factor) => ({ kind: 'anyRing', factor })
export const colorTarget = (color) => ({ kind: 'color', color })

/**
 * Les six défis. Le Bull est un rouge ou un vert comme un autre pour les deux
 * défis de couleur ; il n'a en revanche pas de numéro, donc il ne peut jamais
 * servir un défi de numéros.
 */
export const HALVE_CHALLENGES = ['threeColors', 'sameColor', 'adjacent', 'line', 'hurdles', 'straight']
export const challengeTarget = (id) => ({ kind: 'challenge', id })

/** Le total à atteindre pile, tiré au sort au lancement de la partie. */
export const exactTarget = () => ({ kind: 'exact' })

/**
 * « Sans contrainte » : les trois fléchettes comptent leur valeur, sans
 * condition à remplir. Rien à voir avec « Points libres », où l'on tape un
 * nombre au lieu de saisir ses fléchettes — d'où deux noms distincts, `open`
 * et `typed`, plutôt que les `free`/`custom` qui se confondaient.
 */
export const openTarget = () => ({ kind: 'open' })
export const typedTarget = () => ({ kind: 'typed' })

/* -- Ce que chaque cible demande -- */

const RING_NAMES = ['simple', 'double', 'triple']

const CHALLENGE_INFO = {
  threeColors: {
    label: 'Trois couleurs',
    short: '3 couleurs',
    hint: 'les trois fléchettes dans trois couleurs différentes',
  },
  sameColor: {
    label: 'Même couleur',
    short: 'Même couleur',
    hint: 'les trois fléchettes dans la même couleur',
  },
  adjacent: {
    label: 'Trois adjacents',
    short: '3 adjacents',
    hint: 'trois numéros qui se suivent sur la cible, dans n’importe quel ordre',
  },
  line: {
    label: 'La Ligne',
    short: 'Ligne',
    hint: 'n’importe où, puis le Bull, puis le numéro opposé au premier jet',
  },
  hurdles: {
    label: 'Les Haies',
    short: 'Haies',
    hint: 'n’importe où, puis un numéro sauté à chaque fléchette',
  },
  straight: {
    label: 'La Suite',
    short: 'Suite',
    hint: 'n’importe où, puis les deux numéros suivants sur la cible',
  },
}

/** Ce que chaque couleur couvre réellement sur la cible. */
const COLOR_HINTS = {
  [BLACK]: 'Les portions des dix numéros noirs, en simple.',
  [CREAM]: 'Les portions des dix numéros blancs, en simple.',
  [RED]: 'Les doubles et triples des numéros noirs, plus le Bullseye.',
  [GREEN]: 'Les doubles et triples des numéros blancs, plus le Bull extérieur.',
}

/** Libellé d'une cible de manche. */
export function halveTargetLabel(target) {
  if (!target) return '—'

  switch (target.kind) {
    case 'segment':
      return String(target.number)
    case 'ring':
      return `${['Simple', 'Double', 'Triple'][target.factor - 1]} ${target.number}`
    case 'bull':
      return 'Bull'
    case 'bullRing':
      return target.value === 50 ? 'Bullseye' : 'Bull extérieur'
    case 'anyRing':
      return `N’importe quel ${RING_NAMES[target.factor - 1]}`
    case 'color':
      return colorLabel(target.color)
    case 'challenge':
      return CHALLENGE_INFO[target.id]?.label ?? '—'
    case 'exact':
      return 'Score exact'
    case 'open':
      return 'Sans contrainte'
    case 'typed':
      return 'Points libres'
    default:
      return '—'
  }
}

/** Libellé court, pour les pastilles et le tableau de fin de partie. */
export function halveTargetShort(target) {
  if (!target) return '—'
  if (target.kind === 'ring') return `${'SDT'[target.factor - 1]}${target.number}`
  if (target.kind === 'bullRing') return target.value === 50 ? 'Bull' : '25'
  if (target.kind === 'anyRing') return `Un ${RING_NAMES[target.factor - 1]}`
  if (target.kind === 'challenge') return CHALLENGE_INFO[target.id]?.short ?? '—'
  if (target.kind === 'exact') return 'Exact'
  if (target.kind === 'open') return 'Libre'
  if (target.kind === 'typed') return 'Saisi'
  return halveTargetLabel(target)
}

/** Ce que la cible demande, en une phrase — au composeur comme en tête de manche. */
export function halveTargetHint(target) {
  if (!target) return ''

  switch (target.kind) {
    case 'segment':
      return 'Simple, double et triple comptent leur valeur.'
    case 'ring':
      return `Seule la zone en ${RING_NAMES[target.factor - 1]} compte.`
    case 'bull':
      return 'Le Bull extérieur (25) et le Bullseye (50) comptent tous les deux.'
    case 'bullRing':
      return target.value === 50 ? 'Seul le Bullseye, à 50 points.' : 'Seul le Bull extérieur, à 25 points.'
    case 'anyRing':
      return target.factor === 2
        ? 'Chaque double compte sa valeur — le Bullseye en est un.'
        : 'Chaque triple compte sa valeur.'
    case 'color':
      return COLOR_HINTS[target.color] ?? ''
    case 'challenge':
      return `${CHALLENGE_INFO[target.id]?.hint ?? ''} ; les trois fléchettes comptent alors leur valeur.`
    case 'exact':
      return 'Atteindre pile ce total avec les trois fléchettes.'
    case 'open':
      return 'Les trois fléchettes comptent leur valeur, sans condition.'
    case 'typed':
      return 'On tape le total de la volée au clavier ; 0 divise le total par deux.'
    default:
      return ''
  }
}

/** Identifiant stable d'une cible — pour les tests et les clés d'interface. */
export function halveTargetId(target) {
  if (!target) return ''
  switch (target.kind) {
    case 'segment':
      return `seg${target.number}`
    case 'ring':
      return `${'sdt'[target.factor - 1]}${target.number}`
    case 'bull':
      return 'bull'
    case 'bullRing':
      return `bull${target.value}`
    case 'anyRing':
      return `any${target.factor}`
    case 'color':
      return `color:${target.color}`
    case 'challenge':
      return target.id
    default:
      return target.kind
  }
}

/* -- Le catalogue des manches composables -- */

const RING_NUMBERS = SEGMENTS

/** Les cibles d'une variante, rangées en sections pour le sélecteur. */
export const HALVE_SECTIONS = [
  {
    title: 'Numéros',
    hint: 'Simple, double et triple comptent leur valeur.',
    targets: [...RING_NUMBERS.map(segmentTarget), bullTarget()],
  },
  {
    title: 'Simples',
    hint: 'La portion du numéro, et elle seule.',
    targets: [...RING_NUMBERS.map((number) => ringTarget(number, 1)), bullRingTarget(25)],
  },
  {
    title: 'Doubles',
    hint: 'L’anneau extérieur, et lui seul.',
    targets: [...RING_NUMBERS.map((number) => ringTarget(number, 2)), bullRingTarget(50)],
  },
  {
    title: 'Triples',
    hint: 'L’anneau intérieur, et lui seul.',
    targets: RING_NUMBERS.map((number) => ringTarget(number, 3)),
  },
  {
    title: 'Anneaux libres',
    hint: 'N’importe quel anneau de ce type compte.',
    targets: [anyRingTarget(2), anyRingTarget(3)],
  },
  {
    title: 'Couleurs',
    hint: 'Seules les zones de cette couleur comptent.',
    targets: [colorTarget(RED), colorTarget(GREEN), colorTarget(CREAM), colorTarget(BLACK)],
  },
  {
    title: 'Défis',
    hint: 'Les trois fléchettes comptent si la condition est remplie.',
    targets: HALVE_CHALLENGES.map(challengeTarget),
  },
  {
    title: 'Libres',
    hint: 'Score tiré au sort, ou manche sans condition.',
    targets: [exactTarget(), openTarget(), typedTarget()],
  },
]

/** Toutes les cibles composables, à plat — 98. */
export const HALVE_TARGETS = HALVE_SECTIONS.flatMap((section) => section.targets)

/** La manche officielle, dans l'ordre. La 8 tirera son total au lancement. */
export const HALVE_OFFICIAL = [
  segmentTarget(20),
  anyRingTarget(2),
  segmentTarget(19),
  anyRingTarget(3),
  segmentTarget(18),
  challengeTarget('threeColors'),
  segmentTarget(17),
  exactTarget(),
  segmentTarget(16),
  challengeTarget('sameColor'),
  segmentTarget(15),
  bullTarget(),
]

/* -- Les totaux atteignables en trois fléchettes -- */

export const HALVE_EXACT_MIN = 41
export const HALVE_EXACT_MAX = 170

/**
 * Les totaux qu'un joueur peut réellement atteindre en trois fléchettes.
 * Dérivé de `checkout`, jamais figé : si un jour la table des fléchettes change,
 * le tirage suit au lieu de proposer un score impossible (163, 166 et 169).
 */
export const HALVE_EXACT_POOL = Array.from(
  { length: HALVE_EXACT_MAX - HALVE_EXACT_MIN + 1 },
  (_, index) => HALVE_EXACT_MIN + index,
).filter((score) => checkout(score, { doubleOut: false }) !== null)

export const drawExactTotal = (random = Math.random) =>
  HALVE_EXACT_POOL[Math.floor(random() * HALVE_EXACT_POOL.length)]

/**
 * Fige une suite de cibles en manches jouables : chaque « Score exact » reçoit
 * son total **au lancement**, une fois pour toutes. Toute la suite est tirée
 * d'un coup, jamais à l'entrée dans la manche — sinon l'annulation et la
 * reprise après rechargement changeraient le total sous les yeux du joueur.
 */
export const scheduleHalveRounds = (targets, random = Math.random) =>
  targets.map((target) => ({
    target,
    exact: target?.kind === 'exact' ? drawExactTotal(random) : null,
  }))

/* -- Le verdict d'une volée -- */

/** Le numéro d'une fléchette, ou null si elle n'est pas dans un secteur. */
const sectorNumber = (dart) => (dart?.kind === 'sector' ? dart.number : null)

/** Trois numéros distincts forment-ils une suite de trois sur le pourtour ? */
const formsRun = (numbers) => {
  const set = new Set(numbers)
  return numbers.some((number) => set.has(ringStep(number, 1)) && set.has(ringStep(number, 2)))
}

/**
 * Le verdict d'un défi à l'instant de la volée. Un défi se perd en cours de
 * route — deux fléchettes de la même couleur condamnent « Trois couleurs » —
 * et l'interface doit le dire tout de suite, pas à la troisième fléchette.
 *
 * Toute fléchette hors cible fait échouer le défi : elle n'a ni numéro ni
 * couleur, et `dartColor` renvoie null pour elle (attention, trois manqués
 * tombent d'accord sur null : c'est le garde explicite qui les arrête).
 */
function challengeVerdict(id, darts) {
  const complete = darts.length === HALVE_DARTS
  const numbers = darts.map(sectorNumber)
  const colors = darts.map((dart) => dartColor(dart))

  const offBoard = colors.some((color) => color === null)
  const twice = (list) => new Set(list).size !== list.length

  switch (id) {
    case 'threeColors':
      if (offBoard || twice(colors)) return 'failed'
      return complete ? 'met' : 'pending'

    case 'sameColor':
      if (offBoard || !colors.every((color) => color === colors[0])) return 'failed'
      return complete ? 'met' : 'pending'

    case 'adjacent':
      if (numbers.some((number) => number === null) || twice(numbers)) return 'failed'
      if (!complete) return 'pending'
      return formsRun(numbers) ? 'met' : 'failed'

    case 'line':
      if (numbers[0] === null) return 'failed'
      if (darts[1] && !isBullDart(darts[1])) return 'failed'
      if (darts[2] && numbers[2] !== oppositeNumber(numbers[0])) return 'failed'
      return complete ? 'met' : 'pending'

    case 'hurdles':
      if (numbers[0] === null) return 'failed'
      if (darts[1] && numbers[1] === null) return 'failed'
      if (darts[1] && numbers[1] !== ringStep(numbers[0], 2)) return 'failed'
      if (darts[2] && numbers[2] !== ringStep(numbers[1], 2)) return 'failed'
      return complete ? 'met' : 'pending'

    case 'straight':
      if (numbers[0] === null) return 'failed'
      if (darts[1] && numbers[1] !== ringStep(numbers[0], 1)) return 'failed'
      if (darts[2] && numbers[2] !== ringStep(numbers[0], 2)) return 'failed'
      return complete ? 'met' : 'pending'

    default:
      return 'failed'
  }
}

/** Le reste à faire sur un « Score exact » après une volée partielle. */
const exactRemaining = (round, darts) =>
  (round.exact ?? 0) - darts.reduce((total, dart) => total + dartValue(dart), 0)

/**
 * Le verdict d'une manche à l'instant de la volée.
 * @returns {'pending'|'met'|'failed'} `pending` : la volée n'est pas finie et
 *          rien n'est joué ; `failed` : c'est perdu, même en cours de volée.
 */
export function halveVerdict(round, darts = []) {
  const target = round?.target
  if (!target || darts.length === 0) return 'pending'

  // « Points libres » ne se juge pas sur une volée : c'est le nombre tapé qui
  // décide, et c'est `scoreHalveRound` qui en juge.
  if (target.kind === 'typed') return 'pending'
  if (target.kind === 'challenge') return challengeVerdict(target.id, darts)

  if (target.kind === 'exact') {
    const remaining = exactRemaining(round, darts)
    if (remaining < 0) return 'failed'
    if (darts.length < HALVE_DARTS) return 'pending'
    return remaining === 0 ? 'met' : 'failed'
  }

  // Cibles simples : une seule fléchette qui compte suffit, et la manche n'est
  // perdue qu'une fois la troisième fléchette lancée.
  if (darts.some((dart) => halveTargetCounts(target, dart))) return 'met'
  return darts.length >= HALVE_DARTS ? 'failed' : 'pending'
}

/**
 * Cette fléchette compte-t-elle sur cette cible ? Vrai pour les cibles à
 * valeur faciale ; les défis se jugent sur la volée entière, pas fléchette par
 * fléchette, et « Points libres » ne se juge pas au pavé du tout.
 */
export function halveTargetCounts(target, dart) {
  if (!target || !dart) return false

  switch (target.kind) {
    case 'segment':
      return dart.kind === 'sector' && dart.number === target.number
    case 'ring':
      return dart.kind === 'sector' && dart.number === target.number && dart.factor === target.factor
    case 'bull':
      return isBullDart(dart)
    case 'bullRing':
      return isBullDart(dart) && dart.value === target.value
    case 'anyRing':
      // Le Bullseye est un double au sens des règles — `isDouble(50)` le dit
      // déjà — mais il n'est évidemment pas un triple.
      return dart.kind === 'sector' && dart.factor === target.factor
        ? true
        : target.factor === 2 && isBullDart(dart) && dart.value === 50
    case 'color':
      return dartColor(dart) === target.color
    case 'open':
      return dartValue(dart) > 0
    default:
      return false
  }
}

/**
 * Cette touche servirait-elle sur la manche en cours ? C'est l'affordance du
 * pavé : sur « La Ligne », une fois le premier jet posé, seuls les deux centres
 * s'allument. Renvoie false quand il n'y a rien à annoncer — « Points libres »
 * se tape, « Sans contrainte » accepte tout, et tout allumer n'apprend rien.
 */
export function halveTargetLeads(target, darts, dart) {
  if (!target || !dart || target.kind === 'typed' || target.kind === 'open') return false
  if (target.kind !== 'challenge') return halveTargetCounts(target, dart)

  const numbers = darts.map(sectorNumber)
  const color = dartColor(dart)

  switch (target.id) {
    case 'threeColors':
      return color !== null && !darts.some((thrown) => dartColor(thrown) === color)
    case 'sameColor':
      return darts.length === 0 ? color !== null : color === dartColor(darts[0])
    case 'adjacent':
      return dart.kind === 'sector' && !numbers.includes(dart.number)
    case 'line':
      if (numbers.length === 0) return dart.kind === 'sector'
      if (numbers[0] === null) return false
      if (darts.length === 1) return isBullDart(dart)
      return dart.kind === 'sector' && dart.number === oppositeNumber(numbers[0])
    case 'hurdles': {
      const last = numbers.at(-1)
      if (numbers.length === 0) return dart.kind === 'sector'
      return last !== null && dart.kind === 'sector' && dart.number === ringStep(last, 2)
    }
    case 'straight':
      if (numbers.length === 0) return dart.kind === 'sector'
      return (
        numbers[0] !== null &&
        dart.kind === 'sector' &&
        dart.number === ringStep(numbers[0], numbers.length)
      )
    default:
      return false
  }
}

/**
 * Le score d'une manche et le détail de sa volée.
 *
 * `points` vaut toujours 0 quand le verdict n'est pas `met` : c'est la règle du
 * jeu, et c'est ce 0 qui déclenche la moitié. Une manche « Points libres »
 * saisie à 0 est donc un échec comme un autre — la saisie, elle, est valide.
 *
 * @param {{target:object, exact?:number}} round la manche jouée
 * @param {{darts?:Array, points?:number}} input les fléchettes lancées, ou le
 *        nombre tapé pour une manche « Points libres ».
 * @returns {{points:number, status:'pending'|'met'|'failed', graded:Array}}
 */
export function scoreHalveRound(round, { darts = [], points = null } = {}) {
  const target = round?.target
  if (!target) return { points: 0, status: 'failed', graded: [] }

  if (target.kind === 'typed') {
    const typed = Math.max(0, Math.min(HALVE_TYPED_MAX, Math.round(Number(points) || 0)))
    return { points: typed, status: typed > 0 ? 'met' : 'failed', graded: [] }
  }

  const status = halveVerdict(round, darts)
  const met = status === 'met'

  // Un défi se joue à la volée entière : les trois fléchettes comptent, ou
  // aucune — un total à atteindre pile se juge de même. Les autres cibles
  // comptent fléchette par fléchette : sur un « N'importe quel double », un
  // simple 10 posé à côté ne rapporte rien.
  const wholeVolley = target.kind === 'challenge' || target.kind === 'exact'
  const graded = darts.map((dart) => {
    const counted = wholeVolley ? met : halveTargetCounts(target, dart)
    return { dart, counted, points: counted ? dartValue(dart) : 0 }
  })

  return { points: graded.reduce((total, entry) => total + entry.points, 0), status, graded }
}

/**
 * Applique une manche au total : les points marqués, ou la moitié du total
 * quand la manche n'a rien rapporté. Arrondi au supérieur — 25 devient 13, et
 * un joueur tombé à 0 y reste.
 */
export const halvedTotal = (total) => Math.ceil(total / 2)

/** @returns {{total:number, halved:boolean}} */
export function applyHalveRound(total, points) {
  return points > 0 ? { total: total + points, halved: false } : { total: halvedTotal(total), halved: true }
}

/* -- Variantes enregistrées -- */

const TARGET_KINDS = new Set([
  'segment',
  'ring',
  'bull',
  'bullRing',
  'anyRing',
  'color',
  'challenge',
  'exact',
  'open',
  'typed',
])

/** Cette cible relue du stockage est-elle jouable ? */
export function isHalveTarget(target) {
  if (!target || !TARGET_KINDS.has(target.kind)) return false

  switch (target.kind) {
    case 'segment':
      return SEGMENTS.includes(target.number)
    case 'ring':
      return SEGMENTS.includes(target.number) && [1, 2, 3].includes(target.factor)
    case 'bullRing':
      return [25, 50].includes(target.value)
    case 'anyRing':
      return [2, 3].includes(target.factor)
    case 'color':
      return ROULETTE_COLORS.includes(target.color)
    case 'challenge':
      return HALVE_CHALLENGES.includes(target.id)
    default:
      return true
  }
}

/** La même cible, réduite à ses seuls champs connus. */
export function cleanTarget(target) {
  switch (target?.kind) {
    case 'segment':
      return segmentTarget(target.number)
    case 'ring':
      return ringTarget(target.number, target.factor)
    case 'bull':
      return bullTarget()
    case 'bullRing':
      return bullRingTarget(target.value)
    case 'anyRing':
      return anyRingTarget(target.factor)
    case 'color':
      return colorTarget(target.color)
    case 'challenge':
      return challengeTarget(target.id)
    case 'exact':
      return exactTarget()
    case 'open':
      return openTarget()
    case 'typed':
      return typedTarget()
    default:
      return null
  }
}

/**
 * Une variante relue du stockage, remise en état : cibles inconnues écartées,
 * nombre de manches borné, nom taillé court. Renvoie null si rien de jouable
 * n'en sort — un `localStorage` d'une version antérieure ne doit pas casser
 * le composeur.
 */
export function normalizeVariant(raw) {
  const targets = (Array.isArray(raw?.targets) ? raw.targets : [])
    .filter(isHalveTarget)
    .slice(0, HALVE_ROUNDS_MAX)
    .map(cleanTarget)

  if (targets.length < HALVE_ROUNDS_MIN) return null

  return {
    v: 1,
    name: String(raw?.name ?? '').trim().slice(0, 24),
    targets,
    updatedAt: Number(raw?.updatedAt) || 0,
  }
}

/* ------------------------------------------------------------------ */
/* Le Sablier Rouge & Vert                                             */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée. */
export const SABLIER_DARTS = 3

/** Le réservoir de départ, et les deux bords qui concluent le duel. */
export const SABLIER_START = 10
export const SABLIER_GOAL = 20

/**
 * Barème. L'anneau prend sa couleur à la portion qu'il surmonte — rouge sur un
 * numéro noir, vert sur un numéro crème, comme le triple 20 rouge et le triple
 * 19 vert. Le rouge attaque, le vert remplit, et le Bull vide : ses trois
 * points sont pris à l'adversaire sans être reversés au tireur.
 *
 * Le Bull ne rend rien au tireur à dessein : une fléchette qui rendrait autant
 * qu'elle prend ne pourrait jamais vider un réservoir avant que l'un des deux
 * camps n'atteigne vingt points, et la victoire par le zéro resterait lettre
 * morte. C'est la seule arme qui conclut sans remplir.
 */
export const SABLIER_RED_GAIN = 1
export const SABLIER_RED_TAKE = 1
export const SABLIER_GREEN_GAIN = 2
export const SABLIER_BULL_STEAL = 3

/**
 * L'effet d'une fléchette : ce qu'elle donne au tireur, ce qu'elle retire à
 * l'adversaire. Seuls les anneaux (doubles, triples) et le centre comptent —
 * une portion, noire ou blanche, n'a aucun effet, pas plus qu'un jet hors cible.
 * @returns {{kind:'red'|'green'|'bull'|'none', gain:number, take:number}}
 */
export function sablierEffect(dart) {
  if (dart?.kind === 'bull') {
    return { kind: 'bull', gain: 0, take: SABLIER_BULL_STEAL }
  }
  if (dart?.kind === 'sector' && dart.factor > 1) {
    return ringColor(dart.number) === RED
      ? { kind: 'red', gain: SABLIER_RED_GAIN, take: SABLIER_RED_TAKE }
      : { kind: 'green', gain: SABLIER_GREEN_GAIN, take: 0 }
  }
  return { kind: 'none', gain: 0, take: 0 }
}

/** Un réservoir ne sort jamais de ses bornes : 0 et 20 concluent la partie. */
export const sablierLevel = (value) => Math.max(0, Math.min(SABLIER_GOAL, value))

/**
 * Ce qu'un jet produirait à l'instant : les deux réservoirs après coup, et s'il
 * conclut le duel. C'est ce que le pavé annonce sur chaque touche — de quoi
 * voir la fléchette qui gagne avant de la lâcher.
 * @returns {{effect:object, gain:number, take:number, you:number, other:number, win:boolean}}
 */
export function sablierProjection(thrower, opponent, dart) {
  const effect = sablierEffect(dart)
  const you = sablierLevel((thrower.reservoir ?? SABLIER_START) + effect.gain)
  const other = sablierLevel((opponent.reservoir ?? SABLIER_START) - effect.take)

  return {
    effect,
    gain: effect.gain,
    take: effect.take,
    you,
    other,
    win: you >= SABLIER_GOAL || other <= 0,
  }
}

/**
 * Applique une fléchette de duel : le tireur se remplit, l'adversaire se vide.
 * Les deux réservoirs sont modifiés sur place, comme les quartiers d'une
 * conquête, et l'effet est acquis jet par jet — le sable coule en direct et la
 * partie s'arrête au jet qui la conclut.
 * @returns {{effect:object, gain:number, take:number, finish:'goal'|'empty'|null}}
 *          `finish` : ce qui a conclu la partie, toujours au profit du tireur.
 */
export function applySablierDart(thrower, opponent, dart) {
  const effect = sablierEffect(dart)
  thrower.reservoir = sablierLevel(thrower.reservoir + effect.gain)
  opponent.reservoir = sablierLevel(opponent.reservoir - effect.take)

  return {
    effect,
    gain: effect.gain,
    take: effect.take,
    // Les deux bords peuvent tomber du même jet — un anneau rouge lancé à 19
    // contre 1 remplit un réservoir et vide l'autre. Le but garde la priorité :
    // c'est la course qui donne son nom au jeu.
    finish: thrower.reservoir >= SABLIER_GOAL ? 'goal' : opponent.reservoir <= 0 ? 'empty' : null,
  }
}

/* ------------------------------------------------------------------ */
/* Le Domino des Couleurs                                              */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée, et volées jouées par chaque joueur. */
export const DOMINO_DARTS = 3
export const DOMINO_ROUNDS = 5

/** Barème : chaque transition réussie, et le tour complet des quatre couleurs. */
export const DOMINO_TRANSITION_POINTS = 5
export const DOMINO_TOUR_POINTS = 20

/**
 * Le verdict d'une fléchette face à la couleur du secteur précédent. La
 * première fléchette colorée ouvre la chaîne sans marquer — c'est un départ,
 * pas une transition —, une fléchette sur la même couleur ne marque rien, et
 * une fléchette hors cible n'a pas de couleur : la chaîne l'ignore purement et
 * simplement.
 * @param {object} dart
 * @param {string|null} previous la couleur du dernier secteur coloré
 * @returns {{kind:'opening'|'transition'|'same'|'miss', color:string|null, points:number}}
 */
export function dominoVerdict(dart, previous = null) {
  const color = dartColor(dart)

  if (color === null) return { kind: 'miss', color: null, points: 0 }
  if (previous === null) return { kind: 'opening', color, points: 0 }
  if (color === previous) return { kind: 'same', color, points: 0 }

  return { kind: 'transition', color, points: DOMINO_TRANSITION_POINTS }
}

/**
 * Le tour des quatre couleurs : les couleurs traversées depuis le dernier
 * bonus. La fléchette qui complète le tour rapporte 20 points, et le compte
 * repart à zéro — la chaîne peut refaire le tour autant de fois que la partie
 * le permet.
 * @param {string[]} seen les couleurs vues depuis le dernier tour complet
 * @param {string} color la couleur de la fléchette qui vient de tomber
 * @returns {{seen:string[], bonus:number}}
 */
export function dominoLap(seen, color) {
  const next = seen.includes(color) ? seen : [...seen, color]
  if (next.length < ROULETTE_COLORS.length) return { seen: next, bonus: 0 }

  return { seen: [], bonus: DOMINO_TOUR_POINTS }
}

/* ------------------------------------------------------------------ */
/* Le Grand Chelem                                                     */
/* ------------------------------------------------------------------ */

/** Fléchettes par tour. */
export const GRAND_CHELEM_DARTS = 3

/**
 * Les cinq objectifs du Grand Chelem, à valider strictement dans l'ordre :
 * 1. 1 chiffre noir
 * 2. 1 chiffre blanc
 * 3. Le bull (25 ou 50)
 * 4. Un double (D1 à D20 ou Bullseye 50)
 * 5. Un triple (T1 à T20)
 */
export const GRAND_CHELEM_OBJECTIVES = [
  {
    id: 'black',
    step: 1,
    title: '1 chiffre noir',
    short: 'Noir',
    hint: 'Secteurs noirs (20, 18, 13, 10, 2, 3, 7, 8, 14, 12)',
  },
  {
    id: 'white',
    step: 2,
    title: '1 chiffre blanc',
    short: 'Blanc',
    hint: 'Secteurs blancs (1, 4, 5, 6, 9, 11, 15, 16, 17, 19)',
  },
  {
    id: 'bull',
    step: 3,
    title: 'Le bull',
    short: 'Bull',
    hint: 'Centre de la cible (25 ou 50)',
  },
  {
    id: 'double',
    step: 4,
    title: 'Un double',
    short: 'Double',
    hint: 'N’importe quel double (D1 à D20 ou Bullseye 50)',
  },
  {
    id: 'triple',
    step: 5,
    title: 'Un triple',
    short: 'Triple',
    hint: 'N’importe quel triple (T1 à T20)',
  },
]

/**
 * Vérifie si une fléchette valide un objectif donné du Grand Chelem.
 * @param {object|string|number} objective l'objectif, son identifiant ou son index (0..4)
 * @param {object} dart la fléchette lancée
 * @returns {boolean}
 */
export function grandChelemMatches(objective, dart) {
  if (!dart || dart.kind === 'miss') return false

  const id =
    typeof objective === 'number'
      ? GRAND_CHELEM_OBJECTIVES[objective]?.id
      : typeof objective === 'string'
        ? objective
        : objective?.id

  switch (id) {
    case 'black':
      return dart.kind === 'sector' && segmentColor(dart.number) === BLACK
    case 'white':
      return dart.kind === 'sector' && segmentColor(dart.number) === CREAM
    case 'bull':
      return dart.kind === 'bull'
    case 'double':
      return (dart.kind === 'sector' && dart.factor === 2) || (dart.kind === 'bull' && dart.value === 50)
    case 'triple':
      return dart.kind === 'sector' && dart.factor === 3
    default:
      return false
  }
}

/**
 * Indique si un jet permettrait d'avancer sur l'étape courante (affordance du pavé).
 * @param {number} stepIndex index de l'objectif courant (0..4)
 * @param {object} dart la fléchette
 * @returns {boolean}
 */
export function grandChelemLeads(stepIndex, dart) {
  if (stepIndex < 0 || stepIndex >= GRAND_CHELEM_OBJECTIVES.length) return false
  return grandChelemMatches(stepIndex, dart)
}

/**
 * Un joueur a-t-il validé l'ensemble des 5 objectifs ?
 * @param {object} player
 * @returns {boolean}
 */
export const hasWonGrandChelem = (player) => (player?.step ?? 0) >= GRAND_CHELEM_OBJECTIVES.length

/**
 * Applique une fléchette à un joueur dans Le Grand Chelem.
 * L'objectif actif est évalué ; s'il est touché, le joueur passe à l'objectif suivant.
 * @param {object} player joueur avec sa propriété `step` (0..5)
 * @param {object} dart la fléchette lancée
 * @returns {{hit:boolean, step:number, validated:object|null, won:boolean}}
 */
export function applyGrandChelemDart(player, dart) {
  if (hasWonGrandChelem(player)) {
    return {
      hit: false,
      step: player.step,
      validated: null,
      won: true,
    }
  }

  const currentObjective = GRAND_CHELEM_OBJECTIVES[player.step]
  const hit = grandChelemMatches(currentObjective, dart)

  if (hit) {
    const validated = currentObjective
    player.step += 1
    const won = hasWonGrandChelem(player)
    return {
      hit: true,
      step: player.step,
      validated,
      won,
    }
  }

  return {
    hit: false,
    step: player.step,
    validated: null,
    won: false,
  }
}

/* ------------------------------------------------------------------ */
/* L'Aimant Central                                                    */
/* ------------------------------------------------------------------ */

export const AIMANT_DARTS = 3
export const AIMANT_TARGET = 50

/** Barème par zone ; les numéros du pourtour n'entrent jamais en compte. */
export const AIMANT_POINTS = Object.freeze({
  miss: 0,
  inner: 1,
  triple: 2,
  outer: 3,
  double: 4,
  green: 6,
  red: 10,
})

/**
 * Crée un jet de l'Aimant Central. Les deux portions simples sont distinguées,
 * contrairement aux jeux où seul le numéro compte.
 */
export function aimantDart(number, zone = 'inner') {
  if (zone === 'double') return sectorDart(number, 2)
  if (zone === 'triple') return sectorDart(number, 3)
  const dart = sectorDart(number)
  return zone === 'outer' ? { ...dart, single: 'outer' } : dart
}

/** Zone de la cible touchée, indépendamment du numéro inscrit au bord. */
export function aimantZone(dart) {
  if (!dart || dart.kind === 'miss') return 'miss'
  if (dart.kind === 'bull') return dart.value === 50 ? 'red' : 'green'
  if (dart.factor === 2) return 'double'
  if (dart.factor === 3) return 'triple'
  return dart.single === 'outer' ? 'outer' : 'inner'
}

/** Points rapportés par une fléchette selon sa seule zone. */
export const aimantPoints = (dart) => AIMANT_POINTS[aimantZone(dart)]

/** Libellé de la zone touchée, y compris la distinction des deux simples. */
export function aimantDartLabel(dart) {
  if (aimantZone(dart) === 'inner') return dartZoneLabel(dart)
  if (aimantZone(dart) === 'outer') return `S${dart.number} ext.`
  return dartZoneLabel(dart)
}

/** Évalue une volée complète ou en cours. */
export function gradeAimantVolley(darts) {
  const graded = darts.map((dart) => ({ dart, zone: aimantZone(dart), points: aimantPoints(dart) }))
  return { graded, points: graded.reduce((sum, entry) => sum + entry.points, 0) }
}

/* ------------------------------------------------------------------ */
/* Noir ou Blanc                                                       */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée : l'annonce se refait avant chacune. */
export const NOIR_BLANC_DARTS = 3

/** Points à atteindre par défaut, et objectifs proposés au lancement. */
export const NOIR_BLANC_TARGET = 7
export const NOIR_BLANC_TARGETS = [5, 7, 10]

/**
 * Barème. La couleur tenue paie un point, la couleur manquée en coûte un, et
 * le chiffre annoncé porte le gain à trois. Hors cible ou dans le centre —
 * sans couleur —, la fléchette coûte le même prix qu'une couleur manquée.
 */
export const NOIR_BLANC_COLOR_POINTS = 1
export const NOIR_BLANC_NUMBER_POINTS = 3
export const NOIR_BLANC_PENALTY = -1

/** Les deux couleurs de fond que le jeu met en jeu, noir d'abord. */
export const NOIR_BLANC_COLORS = [BLACK, CREAM]

/**
 * Le pari d'un lancer : une couleur, et le chiffre annoncé s'il y en a un.
 * Le chiffre doit appartenir à la couleur annoncée — un numéro n'a qu'une
 * couleur —, d'où le garde plutôt que la confiance.
 * @returns {{color:string|null, number:number|null}}
 */
export function noirBlancBet(color, number = null) {
  const valid = NOIR_BLANC_COLORS.includes(color)
  const inColor =
    number !== null && SEGMENTS.includes(Number(number)) && segmentColor(number) === color
  const stake = valid && inColor ? Number(number) : null

  return { color: valid ? color : null, number: stake }
}

/** Les dix numéros d'une couleur, dans l'ordre du pavé (20 → 1). */
export const noirBlancNumbers = (color) =>
  SEGMENTS.filter((number) => segmentColor(number) === color)

/**
 * La couleur d'une fléchette : celle de sa portion, quel que soit l'anneau —
 * comme pour le Grand Chelem, un double 20 reste un chiffre noir. Le centre
 * n'a pas de numéro, donc pas de couleur : hors cible et Bull coûtent comme
 * une couleur manquée.
 * @returns {'black'|'cream'|null}
 */
export const noirBlancDartColor = (dart) =>
  dart?.kind === 'sector' ? segmentColor(dart.number) : null

/**
 * Juge une fléchette face au pari du lancer.
 *
 * `exact` : le chiffre annoncé est touché, +3. `color` : un autre chiffre de la
 * couleur annoncée, +1 — annoncer un chiffre ne retire rien au pari de couleur.
 * `wrong` : l'autre couleur, −1. `none` : hors cible ou centre (Bull), −1 comme
 * une couleur manquée — sauf sans annonce, où rien n'est en jeu.
 *
 * @returns {{dart:object, color:string|null, betColor:string|null, betNumber:number|null,
 *            exact:boolean, inColor:boolean, kind:'exact'|'color'|'wrong'|'none', points:number}}
 */
export function gradeNoirBlancDart(dart, bet) {
  const color = noirBlancDartColor(dart)
  const betColor = bet?.color ?? null
  const betNumber = bet?.number ?? null

  // Sans annonce, rien n'est en jeu : la fléchette ne peut ni gagner ni coûter.
  if (betColor === null) {
    return { dart, color, betColor, betNumber, exact: false, inColor: false, kind: 'none', points: 0 }
  }

  const inColor = color === betColor
  const exact = inColor && dart?.kind === 'sector' && betNumber !== null && dart.number === betNumber

  const kind = color === null ? 'none' : exact ? 'exact' : inColor ? 'color' : 'wrong'
  // Après une annonce, tout ce qui n'est ni le chiffre ni la couleur coûte :
  // l'autre couleur comme le hors cible ou le centre, qui n'ont pas de couleur.
  const points =
    kind === 'exact'
      ? NOIR_BLANC_NUMBER_POINTS
      : kind === 'color'
        ? NOIR_BLANC_COLOR_POINTS
        : NOIR_BLANC_PENALTY

  return { dart, color, betColor, betNumber, exact, inColor, kind, points }
}

/** Un joueur a-t-il atteint l’objectif ? */
export const noirBlancWon = (player, target = NOIR_BLANC_TARGET) =>
  (player?.score ?? 0) >= target

/* ------------------------------------------------------------------ */
/* Chaud & Froid                                                       */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée, et points à atteindre. */
export const CHAUD_FROID_DARTS = 3
export const CHAUD_FROID_TARGET = 15

/**
 * Barème. Le centre de la cible est chaud, les dix petits numéros sont tièdes,
 * les dix grands sont froids. L'anneau ne change rien : c'est le numéro touché
 * qui donne sa température — un double 20 reste un 20, donc froid.
 */
export const CHAUD_FROID_POINTS = Object.freeze({
  hot: 3,
  warm: 1,
  cold: -1,
  miss: 0,
})

/** Dernier numéro tiède : au-delà, le secteur est froid. */
export const CHAUD_FROID_WARM_MAX = 10

/** Libellé de chaque température. */
export const CHAUD_FROID_ZONE_LABELS = Object.freeze({
  hot: 'Chaud',
  warm: 'Tiède',
  cold: 'Froid',
  miss: 'Hors cible',
})

/**
 * Température d'une fléchette : `hot` au centre (25 ou 50), `warm` de 1 à 10,
 * `cold` de 11 à 20, `miss` hors cible. Les anneaux ne changent rien.
 * @returns {'hot'|'warm'|'cold'|'miss'}
 */
export function chaudFroidZone(dart) {
  if (!dart || dart.kind === 'miss') return 'miss'
  if (dart.kind === 'bull') return 'hot'
  if (dart.kind !== 'sector' || !SEGMENTS.includes(Number(dart.number))) return 'miss'
  return Number(dart.number) <= CHAUD_FROID_WARM_MAX ? 'warm' : 'cold'
}

/** Points rapportés par une fléchette, selon sa seule température. */
export const chaudFroidPoints = (dart) => CHAUD_FROID_POINTS[chaudFroidZone(dart)]

/** Libellé d'une fléchette : le numéro touché, ou le centre. */
export function chaudFroidDartLabel(dart) {
  if (!dart || dart.kind === 'miss') return 'Manqué'
  if (dart.kind === 'bull') return dart.value === 50 ? 'Bull' : '25'
  return String(dart.number)
}

/**
 * Évalue une fléchette à l'instant du jet.
 * @returns {{dart:object, zone:'hot'|'warm'|'cold'|'miss', points:number}}
 */
export function gradeChaudFroidDart(dart) {
  const zone = chaudFroidZone(dart)
  return { dart, zone, points: CHAUD_FROID_POINTS[zone] }
}

/**
 * Évalue une volée complète ou en cours : le détail de chaque fléchette et le
 * total, qui peut être négatif.
 * @returns {{graded:Array, points:number, thrown:number, complete:boolean}}
 */
export function gradeChaudFroidVolley(darts = []) {
  const graded = darts.map(gradeChaudFroidDart)
  return {
    graded,
    points: graded.reduce((sum, entry) => sum + entry.points, 0),
    thrown: graded.length,
    complete: graded.length >= CHAUD_FROID_DARTS,
  }
}

/** Un joueur a-t-il atteint l'objectif ? */
export const chaudFroidWon = (player, target = CHAUD_FROID_TARGET) =>
  (player?.points ?? 0) >= target

/* ------------------------------------------------------------------ */
/* Pair ou Impair                                                      */
/* ------------------------------------------------------------------ */

/** Trois fléchettes par tour : l'annonce précède chaque lancer. */
export const PARITE_DARTS = 3

/** Points à atteindre par défaut, et objectifs proposés au lancement. */
export const PARITE_TARGET = 10
export const PARITE_TARGETS = [5, 10, 15]

/**
 * Barème. La parité annoncée tenue paie deux points, la parité manquée en
 * coûte un. Une fléchette hors cible ne fait rien.
 */
export const PARITE_CORRECT_POINTS = 2
export const PARITE_WRONG_POINTS = -1

/** Les deux parités, dans l'ordre où le jeu les présente. */
export const EVEN = 'even'
export const ODD = 'odd'
export const PARITE_CHOICES = [EVEN, ODD]

/** Libellés des deux parités. */
export const PARITE_LABELS = Object.freeze({
  [EVEN]: 'Pair',
  [ODD]: 'Impair',
})

export const pariteLabel = (parity) => PARITE_LABELS[parity] ?? '—'

/**
 * Points qu'engage une parité face à l'annonce : +2 si c'est la parité
 * annoncée, −1 sinon. Sans annonce valide, rien n'est en jeu.
 */
export const pariteStake = (bet, parity) =>
  PARITE_CHOICES.includes(bet) && PARITE_CHOICES.includes(parity)
    ? parity === bet
      ? PARITE_CORRECT_POINTS
      : PARITE_WRONG_POINTS
    : 0

/** Parité d'un numéro de la cible : pair ou impair, sans autre distinction. */
export const pariteOfNumber = (number) => (Number(number) % 2 === 0 ? EVEN : ODD)

/** Les dix numéros d'une parité, dans l'ordre du pavé (20 → 1). */
export const pariteNumbers = (parity) =>
  SEGMENTS.filter((number) => pariteOfNumber(number) === parity)

/**
 * Parité d'une fléchette. Les secteurs comptent leur numéro, quel que soit
 * l'anneau — un double 20 reste un 20, donc pair. Le centre suit sa valeur :
 * le bullseye (50) est pair, le bull extérieur (25) impair. Une fléchette hors
 * cible n'a pas de parité : elle ne peut ni gagner ni coûter.
 * @returns {'even'|'odd'|null}
 */
export function pariteOfDart(dart) {
  if (!dart || dart.kind === 'miss') return null
  if (dart.kind === 'bull') return pariteOfNumber(dart.value)
  if (dart.kind !== 'sector' || !SEGMENTS.includes(Number(dart.number))) return null
  return pariteOfNumber(dart.number)
}

/**
 * Juge une fléchette face à l'annonce du lancer.
 *
 * `right` : la parité annoncée est tenue, +2. `wrong` : l'autre parité, −1.
 * `none` : hors cible, ou pas d'annonce — rien n'est en jeu.
 *
 * @returns {{dart:object, parity:string|null, bet:string|null, correct:boolean,
 *            kind:'right'|'wrong'|'none', points:number}}
 */
export function gradePariteDart(dart, bet) {
  const parity = pariteOfDart(dart)
  const announced = PARITE_CHOICES.includes(bet) ? bet : null

  if (announced === null || parity === null) {
    return { dart, parity, bet: announced, correct: false, kind: 'none', points: 0 }
  }

  const correct = parity === announced

  return {
    dart,
    parity,
    bet: announced,
    correct,
    kind: correct ? 'right' : 'wrong',
    points: correct ? PARITE_CORRECT_POINTS : PARITE_WRONG_POINTS,
  }
}

/** Fléchettes déjà lancées dans le tour en cours (de 0 à 2). */
export const pariteDartsInTurn = (player) => (player?.throws?.length ?? 0) % PARITE_DARTS

/** Numéro du tour en cours ou à venir, à partir de 1. */
export const pariteTurnOf = (player) =>
  Math.floor((player?.throws?.length ?? 0) / PARITE_DARTS) + 1

/** Nombre de tours entamés, tour partiel compris. */
export const pariteTurnsPlayed = (player) =>
  Math.ceil((player?.throws?.length ?? 0) / PARITE_DARTS)

/** Le tour est-il complet ? Faux tant qu'aucune fléchette n'est partie. */
export const pariteTurnComplete = (player) =>
  (player?.throws?.length ?? 0) > 0 && pariteDartsInTurn(player) === 0

/** Un joueur a-t-il atteint l'objectif ? */
export const pariteWon = (player, target = PARITE_TARGET) =>
  (player?.score ?? 0) >= target

/* ------------------------------------------------------------------ */
/* Trois Couleurs                                                      */
/* ------------------------------------------------------------------ */

/** Trois fléchettes par tour, comme au Grand Chelem. */
export const TROIS_COULEURS_DARTS = 3

/**
 * Trois objectifs indépendants, chacun avec son compte à atteindre :
 * 3 chiffres noirs différents, 3 chiffres blancs différents, 2 bulls.
 */
export const TROIS_COULEURS_GOALS = Object.freeze({
  black: 3,
  white: 3,
  bull: 2,
})

export const TROIS_COULEURS_OBJECTIVES = [
  {
    id: 'black',
    title: '3 chiffres noirs différents',
    short: 'Noirs',
    target: TROIS_COULEURS_GOALS.black,
    hint: 'Secteurs noirs (20, 18, 13, 10, 2, 3, 7, 8, 14, 12)',
  },
  {
    id: 'white',
    title: '3 chiffres blancs différents',
    short: 'Blancs',
    target: TROIS_COULEURS_GOALS.white,
    hint: 'Secteurs blancs (1, 4, 5, 6, 9, 11, 15, 16, 17, 19)',
  },
  {
    id: 'bull',
    title: 'Le bull 2 fois',
    short: 'Bull',
    target: TROIS_COULEURS_GOALS.bull,
    hint: 'Centre de la cible, 25 ou 50 — deux fléchettes distinctes',
  },
]

const TROIS_COULEURS_BY_ID = Object.fromEntries(
  TROIS_COULEURS_OBJECTIVES.map((objective) => [objective.id, objective]),
)

/**
 * Le camp d'une fléchette : noir, blanc ou bull. L'anneau ne change rien, un
 * double 20 reste un chiffre noir. Une fléchette hors cible n'a pas de camp.
 * @returns {'black'|'white'|'bull'|null}
 */
export function troisCouleursSlot(dart) {
  if (!dart || dart.kind === 'miss') return null
  if (dart.kind === 'bull') return 'bull'
  if (dart.kind !== 'sector' || !SEGMENTS.includes(Number(dart.number))) return null
  return segmentColor(dart.number) === BLACK ? 'black' : 'white'
}

/** Compte acquis sur un objectif : chiffres différents, ou bulls touchés. */
export function troisCouleursProgress(player, id) {
  if (id === 'black') return player?.blacks?.length ?? 0
  if (id === 'white') return player?.whites?.length ?? 0
  if (id === 'bull') return player?.bulls?.length ?? 0
  return 0
}

/** L'objectif est-il validé ? */
export function troisCouleursDone(player, id) {
  const target = TROIS_COULEURS_GOALS[id]
  return target !== undefined && troisCouleursProgress(player, id) >= target
}

/** Nombre d'objectifs validés (0 à 3). */
export const troisCouleursObjectivesDone = (player) =>
  TROIS_COULEURS_OBJECTIVES.filter((objective) => troisCouleursDone(player, objective.id)).length

/** Le joueur a-t-il validé ses trois objectifs ? */
export const hasWonTroisCouleurs = (player) =>
  TROIS_COULEURS_OBJECTIVES.every((objective) => troisCouleursDone(player, objective.id))

/** Les numéros déjà cochés d'une couleur. */
const troisCouleursNumbers = (player, id) =>
  id === 'black' ? (player?.blacks ?? []) : (player?.whites ?? [])

/** Les bulls déjà touchés. */
const troisCouleursBulls = (player) => player?.bulls ?? []

/**
 * L'objectif visé par une fléchette est-il encore ouvert, et cette touche
 * ferait-elle avancer le compte ? Un chiffre déjà coché ne fait rien.
 */
export function troisCouleursLeads(player, dart) {
  if (hasWonTroisCouleurs(player)) return false

  const slot = troisCouleursSlot(dart)
  if (slot === null) return false
  if (slot === 'bull') return troisCouleursBulls(player).length < TROIS_COULEURS_GOALS.bull

  const numbers = troisCouleursNumbers(player, slot)
  return numbers.length < TROIS_COULEURS_GOALS[slot] && !numbers.includes(Number(dart.number))
}

/** L'objectif d'un camp, pour l'affichage. */
export const troisCouleursObjective = (id) => TROIS_COULEURS_BY_ID[id] ?? null

/**
 * Applique une fléchette à un joueur dans Trois Couleurs.
 *
 * Chaque camp garde sa progression d'un tour à l'autre. Un chiffre ne compte
 * qu'une fois par couleur, quel que soit l'anneau ; un bull compte à chaque
 * fléchette, mais deux bulls suffisent. Les trois objectifs peuvent être
 * validés dans n'importe quel ordre.
 *
 * @param {object} player joueur avec `blacks`, `whites` et `bulls`
 * @param {object} dart la fléchette lancée
 * @returns {{dart:object, slot:string|null, number:number|null, hit:boolean,
 *            duplicate:boolean, status:string, completed:object|null,
 *            progress:{black:number, white:number, bull:number}, won:boolean}}
 */
export function applyTroisCouleursDart(player, dart) {
  if (!Array.isArray(player.blacks)) player.blacks = []
  if (!Array.isArray(player.whites)) player.whites = []
  if (!Array.isArray(player.bulls)) player.bulls = []

  const slot = troisCouleursSlot(dart)
  const number = slot === 'bull' ? dart.value : slot ? Number(dart.number) : null

  const result = (status, extra = {}) => ({
    dart,
    slot,
    number,
    hit: status === 'marked',
    duplicate: status === 'duplicate',
    status,
    completed: null,
    progress: {
      black: player.blacks.length,
      white: player.whites.length,
      bull: player.bulls.length,
    },
    won: hasWonTroisCouleurs(player),
    ...extra,
  })

  if (hasWonTroisCouleurs(player)) return result('won')
  if (slot === null) return result('miss')

  if (slot === 'bull') {
    if (player.bulls.length >= TROIS_COULEURS_GOALS.bull) return result('full')

    player.bulls.push(dart.value)
    const completed =
      player.bulls.length >= TROIS_COULEURS_GOALS.bull ? TROIS_COULEURS_BY_ID.bull : null
    return result('marked', { completed })
  }

  const numbers = slot === 'black' ? player.blacks : player.whites
  if (numbers.includes(number)) return result('duplicate')
  if (numbers.length >= TROIS_COULEURS_GOALS[slot]) return result('full')

  numbers.push(number)
  const completed =
    numbers.length >= TROIS_COULEURS_GOALS[slot] ? TROIS_COULEURS_BY_ID[slot] : null
  return result('marked', { completed })
}

/* ------------------------------------------------------------------ */
/* L'Échiquier Bicolore                                                */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée, et manches d'une partie. */
export const ECHIQUIER_DARTS = 3
export const ECHIQUIER_ROUNDS = 4

/** Les deux camps du duel. Le joueur 1 choisit, l'autre prend l'opposé. */
export const ECHIQUIER_COLORS = [BLACK, CREAM]

/** Un Bull retire une fléchette à l'adversaire, sans jamais descendre sous une. */
export const ECHIQUIER_BULL_STEAL = 1
export const ECHIQUIER_MIN_DARTS = 1
export const ECHIQUIER_MAX_STEAL = ECHIQUIER_DARTS - ECHIQUIER_MIN_DARTS

/**
 * Couleur de fond d'une fléchette : celle de sa portion. L'anneau ne change
 * rien — un double 20 reste un chiffre noir, comme au Grand Chelem. Le centre
 * et le hors-cible n'ont pas de couleur.
 * @returns {'black'|'cream'|null}
 */
export const echiquierDartColor = (dart) =>
  dart?.kind === 'sector' ? segmentColor(dart.number) : null

/**
 * Valeur d'une fléchette : le chiffre touché, jamais le double ni le triple.
 * Le jeu ne regarde que le fond des chiffres ; les anneaux ne multiplient rien.
 */
export const echiquierFaceValue = (dart) =>
  dart?.kind === 'sector' && SEGMENTS.includes(Number(dart.number)) ? Number(dart.number) : 0

/**
 * Le camp d'une fléchette face à la couleur du tireur.
 * Le Bull est neutre ; un manqué casse la volée sans appartenir à un camp.
 * @returns {'own'|'opponent'|'bull'|'miss'}
 */
export function echiquierDartKind(dart, color) {
  if (dart?.kind === 'bull') return 'bull'
  if (dart?.kind !== 'sector' || !SEGMENTS.includes(Number(dart.number))) return 'miss'
  return segmentColor(dart.number) === color ? 'own' : 'opponent'
}

/** Décrit une fléchette : son camp, sa couleur, sa valeur et le vol du Bull. */
export function gradeEchiquierDart(dart, color) {
  const kind = echiquierDartKind(dart, color)

  return {
    dart,
    kind,
    color: echiquierDartColor(dart),
    value: echiquierFaceValue(dart),
    steal: kind === 'bull' ? ECHIQUIER_BULL_STEAL : 0,
  }
}

/**
 * Juge une volée « tout ou rien ».
 *
 * La volée est propre quand **toutes** ses fléchettes sont dans la couleur du
 * tireur. Le Bull est neutre pour les points : il ne rapporte rien et ne donne
 * rien à l'adversaire, mais il n'est pas de la couleur du tireur — une volée
 * qui en contient n'est donc pas parfaite. En revanche, il retire une fléchette
 * à l'adversaire, sans jamais descendre celui-ci sous une seule fléchette, d'où
 * le plafond de `ECHIQUIER_MAX_STEAL`. Un manqué casse aussi la volée.
 *
 * Une volée propre ne marque qu'une fois complète — chaque fléchette y rapporte
 * alors la valeur de son chiffre. Si elle est cassée, les fléchettes de la
 * couleur du tireur ne rapportent rien, et chaque fléchette de la couleur
 * adverse donne sa valeur à l'adversaire.
 *
 * @param {Array} darts fléchettes lancées
 * @param {'black'|'cream'} color couleur du tireur
 * @param {number} allowed fléchettes autorisées pour ce tour
 * @returns {{entries:Array, clean:boolean, resolved:boolean, perfect:boolean,
 *            ownPoints:number, givenPoints:number, steals:number, misses:number,
 *            opponentDarts:number, points:number}}
 */
export function gradeEchiquierVolley(darts = [], color, allowed = ECHIQUIER_DARTS) {
  const entries = darts.map((dart) => gradeEchiquierDart(dart, color))
  const own = entries.filter((entry) => entry.kind === 'own')
  const clean = entries.length > 0 && entries.every((entry) => entry.kind === 'own')
  const resolved = entries.length >= allowed
  const perfect = clean && resolved
  const ownPoints = clean ? own.reduce((sum, entry) => sum + entry.value, 0) : 0
  const givenPoints = entries
    .filter((entry) => entry.kind === 'opponent')
    .reduce((sum, entry) => sum + entry.value, 0)
  const steals = Math.min(
    ECHIQUIER_MAX_STEAL,
    entries
      .filter((entry) => entry.kind === 'bull')
      .reduce((sum, entry) => sum + entry.steal, 0),
  )

  return {
    entries,
    clean,
    resolved,
    perfect,
    ownPoints,
    givenPoints,
    steals,
    misses: entries.filter((entry) => entry.kind === 'miss').length,
    opponentDarts: entries.filter((entry) => entry.kind === 'opponent').length,
    points: perfect ? ownPoints : 0,
  }
}

/** Fléchettes autorisées au prochain tour, jamais moins d'une ni plus de trois. */
export const echiquierDartsAllowed = (player) =>
  Math.min(
    ECHIQUIER_DARTS,
    Math.max(ECHIQUIER_MIN_DARTS, ECHIQUIER_DARTS - (player?.pendingSteal ?? 0)),
  )

/** Le joueur peut-il encore lancer dans ce tour ? */
export const echiquierCanThrow = (darts = [], player) =>
  darts.length < echiquierDartsAllowed(player)

/**
 * Le vainqueur d'un duel, ou null en cas d'égalité (ou de joueurs manquants).
 * @returns {0|1|null}
 */
export function echiquierWinner(players = []) {
  const [first, second] = players
  if (!first || !second) return null
  if (first.score === second.score) return null
  return first.score > second.score ? 0 : 1
}

/* ------------------------------------------------------------------ */
/* La Traversée                                                        */
/* ------------------------------------------------------------------ */

/** Fléchettes d'un tour. */
export const TRAVERSEE_DARTS = 3

/** Départ et arrivée : le 20, et son opposé sur la cible. */
export const TRAVERSEE_START = 20
export const TRAVERSEE_GOAL = oppositeNumber(TRAVERSEE_START)

/** Le Bull avance d'un pas, dans le sens choisi. */
export const TRAVERSEE_BULL_STEP = 1

/**
 * Les deux sens de l'anneau. `cw` suit RING_ORDER — du 20 vers le 1, dans le
 * sens des aiguilles d'une montre sur une cible réelle ; `ccw` va à rebours,
 * du 20 vers le 5.
 */
export const TRAVERSEE_CW = 'cw'
export const TRAVERSEE_CCW = 'ccw'

/** Signe du pas dans l'ordre du pourtour. */
export const traverseeSign = (direction) =>
  direction === TRAVERSEE_CCW ? -TRAVERSEE_BULL_STEP : TRAVERSEE_BULL_STEP

/** Fléchette Bull orientée : le joker avance d'un pas dans ce sens. */
export const traverseeBullDart = (direction, value = 25) => ({
  ...bullDart(value),
  direction: direction === TRAVERSEE_CCW ? TRAVERSEE_CCW : TRAVERSEE_CW,
})

/** Sens choisi pour un Bull — le sens horaire si la fléchette n'en porte pas. */
export const traverseeDirection = (dart) =>
  dart?.direction === TRAVERSEE_CCW ? TRAVERSEE_CCW : TRAVERSEE_CW

/** Libellé d'un jet de La Traversée : « Bull ↻ », « Bull ↺ », S20, Manqué… */
export function traverseeDartLabel(dart) {
  if (dart?.kind === 'bull') {
    return traverseeDirection(dart) === TRAVERSEE_CW ? 'Bull ↻' : 'Bull ↺'
  }
  return dartZoneLabel(dart)
}

/**
 * Les six secteurs utiles depuis une position, chacun avec le pas et la zone
 * à toucher : les deux voisins en Simple (+1), les deux suivants en Double
 * (+2), les deux derniers en Triple (+3). Sur vingt secteurs, ±1, ±2 et ±3
 * désignent six numéros distincts — aucun secteur n'est utile deux fois.
 * @returns {Array<{number:number, steps:number, factor:number, direction:string}>}
 */
export function traverseeTargets(position) {
  const origin = Number(position)
  if (ringIndexOf(origin) < 0) return []

  return [1, 2, 3].flatMap((steps) =>
    [TRAVERSEE_CW, TRAVERSEE_CCW].map((direction) => ({
      number: ringStep(origin, traverseeSign(direction) * steps),
      steps,
      factor: steps,
      direction,
    })),
  )
}

/** Distance la plus courte, en pas, entre deux secteurs (0 à 10), ou null hors pourtour. */
export function ringDistance(a, b) {
  const from = ringIndexOf(a)
  const to = ringIndexOf(b)
  if (from < 0 || to < 0) return null

  const forward = (to - from + RING_ORDER.length) % RING_ORDER.length
  return Math.min(forward, RING_ORDER.length - forward)
}

/** Pas restants jusqu'au 3, au plus court sur le pourtour (0 une fois arrivé). */
export const traverseeDistance = (position) => ringDistance(position, TRAVERSEE_GOAL)

/**
 * Effet d'une fléchette sur le pion.
 *
 * Une fléchette ne déplace le pion que si son secteur se trouve à exactement
 * 1, 2 ou 3 pas du pion : Simple = 1 pas, Double = 2 pas, Triple = 3 pas. Le
 * secteur touché fixe la destination, dans un sens ou dans l'autre — le joueur
 * ne choisit pas de sauter un mouvement valide. Le Bull (25 ou 50) est un
 * joker : +1 pas dans le sens qu'il porte (`cw` ou `ccw`). Tout autre jet est
 * enregistré sans effet.
 *
 * Seul l'atterrissage sur le 3 gagne : un triple peut sauter par-dessus le 3
 * sans l'emporter, puisque seule la destination compte.
 *
 * @returns {{dart:object, from:number|null, to:number|null, moved:boolean,
 *            steps:number, direction:string|null, kind:'sector'|'bull'|'none',
 *            win:boolean, requiredFactor:number|null, distance:number|null}}
 *          `steps` : pas signés (+ vers le 1 depuis le 20, − vers le 5) ;
 *          `requiredFactor` : l'anneau qu'il fallait toucher quand le secteur
 *          est à 1, 2 ou 3 pas mais avec le mauvais multiplicateur ;
 *          `distance` : distance du secteur touché au pion, pour expliquer un
 *          jet sans effet (« 18 est à 2 pas : il faut un Double »).
 */
export function traverseeEffect(position, dart) {
  const from = Number(position)
  const valid = ringIndexOf(from) >= 0

  const stay = (extra = {}) => ({
    dart,
    from: valid ? from : null,
    to: valid ? from : null,
    moved: false,
    steps: 0,
    direction: null,
    kind: 'none',
    win: false,
    requiredFactor: null,
    distance: null,
    ...extra,
  })

  if (!valid || !dart) return stay()

  if (dart.kind === 'bull') {
    const direction = traverseeDirection(dart)
    const steps = traverseeSign(direction)
    const to = ringStep(from, steps)

    return {
      dart,
      from,
      to,
      moved: true,
      steps,
      direction,
      kind: 'bull',
      win: to === TRAVERSEE_GOAL,
      requiredFactor: null,
      distance: null,
    }
  }

  if (dart.kind !== 'sector') return stay()

  const target = Number(dart.number)
  const targetIndex = ringIndexOf(target)
  if (targetIndex < 0) return stay()

  const raw = (targetIndex - ringIndexOf(from) + RING_ORDER.length) % RING_ORDER.length
  const signed = raw > RING_ORDER.length / 2 ? raw - RING_ORDER.length : raw
  const distance = Math.abs(signed)

  // Le long chemin, au-delà de 3 pas, n'est jamais à la portée d'un jet.
  const inReach = distance >= 1 && distance <= 3
  const factor = Number(dart.factor)

  if (!inReach || factor !== distance) {
    return stay({ distance, requiredFactor: inReach ? distance : null })
  }

  const direction = signed > 0 ? TRAVERSEE_CW : TRAVERSEE_CCW

  return {
    dart,
    from,
    to: target,
    moved: true,
    steps: signed,
    direction,
    kind: 'sector',
    win: target === TRAVERSEE_GOAL,
    requiredFactor: null,
    distance,
  }
}

/** Applique une fléchette au pion d'un joueur (modifie `player.position`). */
export function applyTraverseeDart(player, dart) {
  const effect = traverseeEffect(player.position, dart)
  player.position = effect.to
  return effect
}

/**
 * Une volée, fléchette après fléchette : chaque jet part de la position
 * laissée par le précédent. La volée s'arrête au jet qui tombe sur le 3.
 * @returns {{from:number, to:number, entries:Array<{dart:object, effect:object}>,
 *            moved:number, bulls:number, misses:number, win:boolean,
 *            wonAt:number|null}}
 */
export function traverseeVolley(start, darts = []) {
  let position = Number(start)
  const entries = []
  let wonAt = null

  for (const dart of darts) {
    if (wonAt !== null) break
    const effect = traverseeEffect(position, dart)
    entries.push({ dart, effect })
    position = effect.to
    if (effect.win) wonAt = entries.length - 1
  }

  return {
    from: Number(start),
    to: position,
    entries,
    moved: entries.filter((entry) => entry.effect.moved).length,
    bulls: entries.filter((entry) => entry.dart?.kind === 'bull').length,
    misses: entries.filter((entry) => entry.dart?.kind === 'miss').length,
    win: wonAt !== null,
    wonAt,
  }
}

/* ------------------------------------------------------------------ */
/* L'Entre-Deux                                                        */
/* ------------------------------------------------------------------ */

/** Trois fléchettes par volée : deux bornes, puis la fermeture. */
export const ENTRE_DEUX_DARTS = 3

/** Objectif par défaut, et objectifs proposés au lancement. */
export const ENTRE_DEUX_GOAL = 50
export const ENTRE_DEUX_GOALS = [30, 50, 70]

/** Bornes extrêmes entre lesquelles le Bull en borne choisit. */
export const ENTRE_DEUX_LOW = 1
export const ENTRE_DEUX_HIGH = 20

/**
 * Numéro d'un chiffre de la cible, anneaux ignorés ; null pour un Bull, un
 * manqué ou un numéro hors cible.
 */
export function entreDeuxNumber(dart) {
  if (dart?.kind !== 'sector') return null
  const number = Number(dart.number)
  return Number.isInteger(number) && number >= ENTRE_DEUX_LOW && number <= ENTRE_DEUX_HIGH ? number : null
}

/** Libellé d'un jet de L'Entre-Deux : S18 (anneau ignoré), Bull ou Manqué. */
export function entreDeuxDartLabel(dart) {
  if (dart?.kind === 'bull') return 'Bull'
  if (dart?.kind === 'miss') return 'Manqué'
  const number = entreDeuxNumber(dart)
  return number === null ? '—' : `S${number}`
}

/** Points d'un couloir entre deux bornes : 21 points moins l'écart, ou 0 sans couloir. */
function corridorBetween(a, b) {
  const low = Math.min(a, b)
  const high = Math.max(a, b)
  const gap = high - low
  const open = gap >= 2
  return { open, low, high, gap, points: open ? 21 - gap : 0 }
}

/**
 * Couloir ouvert par les deux premières fléchettes d'une volée.
 *
 * Les anneaux ne comptent pas : seul le numéro touché est une borne. Deux
 * chiffres identiques ou voisins n'ouvrent aucun couloir. Le Bull en borne
 * adopte 1 ou 20, la borne qui rapporte le plus avec l'autre chiffre ; deux
 * Bulls adoptent la même borne et n'ouvrent donc aucun couloir. Un manqué
 * empêche le couloir de s'ouvrir.
 *
 * @returns {{open:boolean, low:number|null, high:number|null, gap:number|null,
 *            points:number, bulls:number, bullValue:1|20|null,
 *            reason:'open'|'same'|'adjacent'|'two-bulls'|'no-bound'|'incomplete'}}
 *          `bullValue` : la borne adoptée lorsque les deux premières
 *          fléchettes comptent un seul Bull ; `points` : le gain si la
 *          troisième fléchette referme le couloir (0 sans couloir).
 */
export function entreDeuxCorridor(first, second) {
  const closed = (reason, extra = {}) => ({
    open: false,
    low: null,
    high: null,
    gap: null,
    points: 0,
    bulls: 0,
    bullValue: null,
    reason,
    ...extra,
  })

  if (first == null || second == null) return closed('incomplete')

  const firstBull = first?.kind === 'bull'
  const secondBull = second?.kind === 'bull'
  const a = entreDeuxNumber(first)
  const b = entreDeuxNumber(second)
  const bulls = Number(firstBull) + Number(secondBull)

  if (firstBull && secondBull) return closed('two-bulls', { bulls: 2 })

  if (firstBull || secondBull) {
    const other = firstBull ? b : a
    if (other === null) return closed('no-bound', { bulls: 1 })

    // Le Bull compare les deux bornes possibles : la plus payante l'emporte.
    // Pour un entier de 1 à 20, il n'y a jamais d'égalité entre 1 et 20.
    const withOne = corridorBetween(other, ENTRE_DEUX_LOW)
    const withTwenty = corridorBetween(other, ENTRE_DEUX_HIGH)
    const chooseTwenty = withTwenty.points > withOne.points
    const chosen = chooseTwenty ? withTwenty : withOne

    return {
      open: true,
      low: chosen.low,
      high: chosen.high,
      gap: chosen.gap,
      points: chosen.points,
      bulls: 1,
      bullValue: chooseTwenty ? ENTRE_DEUX_HIGH : ENTRE_DEUX_LOW,
      reason: 'open',
    }
  }

  if (a === null || b === null) return closed('no-bound')

  const between = corridorBetween(a, b)
  if (!between.open) {
    return closed(a === b ? 'same' : 'adjacent', {
      low: between.low,
      high: between.high,
      gap: between.gap,
    })
  }

  return { ...between, bulls: 0, bullValue: null, reason: 'open' }
}

/**
 * Verdict de la troisième fléchette sur le couloir ouvert.
 *
 * Un chiffre strictement entre les bornes referme le couloir ; le Bull le
 * referme quel que soit le couloir. Un chiffre sur la borne ou hors du
 * couloir, un manqué, ou l'absence de couloir ne rapportent rien.
 *
 * @returns {{closed:boolean, points:number, via:'number'|'bull'|null,
 *            verdict:'closed'|'bull'|'bound'|'outside'|'miss'|'no-corridor',
 *            number:number|null}}
 */
export function entreDeuxClose(corridor, dart) {
  if (!corridor?.open) {
    return { closed: false, points: 0, via: null, verdict: 'no-corridor', number: null }
  }

  if (dart?.kind === 'bull') {
    return { closed: true, points: corridor.points, via: 'bull', verdict: 'bull', number: null }
  }

  const number = entreDeuxNumber(dart)
  if (number === null) {
    return { closed: false, points: 0, via: null, verdict: 'miss', number: null }
  }

  if (number > corridor.low && number < corridor.high) {
    return { closed: true, points: corridor.points, via: 'number', verdict: 'closed', number }
  }

  return {
    closed: false,
    points: 0,
    via: null,
    verdict: number === corridor.low || number === corridor.high ? 'bound' : 'outside',
    number,
  }
}

/** Gain d'une fléchette qui refermerait le couloir : son barème, ou 0. */
export const entreDeuxGain = (corridor, dart) => entreDeuxClose(corridor, dart).points

/**
 * Une volée de L'Entre-Deux : le couloir ouvert par les deux premières
 * fléchettes, le verdict de la troisième et les points de la volée.
 * @returns {{darts:Array, corridor:object, closing:object|null,
 *            closed:boolean, points:number}}
 */
export function entreDeuxVolley(darts = []) {
  const list = Array.isArray(darts) ? darts.slice(0, ENTRE_DEUX_DARTS) : []
  const corridor = entreDeuxCorridor(list[0], list[1])
  const closing = list.length >= ENTRE_DEUX_DARTS ? entreDeuxClose(corridor, list[ENTRE_DEUX_DARTS - 1]) : null

  return {
    darts: list,
    corridor,
    closing,
    closed: Boolean(closing?.closed),
    points: closing?.points ?? 0,
  }
}

/** Un score a-t-il atteint ou dépassé l'objectif ? Pas de bust. */
export const entreDeuxWon = (score, goal = ENTRE_DEUX_GOAL) => Number(score) >= Number(goal)

/* ------------------------------------------------------------------ */
/* Around the Clock                                                    */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée : les 3 fléchettes d'un tour. */
export const CLOCK_DARTS = 3

/** Cible du Bull final : le Bull extérieur (25) comme le Bullseye (50) la valident. */
export const CLOCK_BULL = 'BULL'

/** Le bouton MISS : aucun hit sur la cible. */
export const CLOCK_MISS = 'miss'

/** Les cinq types de segments visés, dans l'ordre du sélecteur. */
export const CLOCK_SEGMENTS = ['single', 'singleSmall', 'singleBig', 'double', 'triple']

/** Libellé d'un type de segment. */
export const CLOCK_SEGMENT_LABELS = Object.freeze({
  single: 'Simple',
  singleSmall: 'Petit simple',
  singleBig: 'Grand simple',
  double: 'Double',
  triple: 'Triple',
})

/** Ce que chaque type de segment demande, en une phrase (sans le numéro). */
export const CLOCK_SEGMENT_HINTS = Object.freeze({
  single: 'N’importe quelle portion simple, petite ou grande.',
  singleSmall: 'La portion simple intérieure, entre l’anneau du triple et le Bull.',
  singleBig: 'La portion simple extérieure, entre l’anneau du double et celui du triple.',
  double: 'L’anneau extérieur, celui des doubles.',
  triple: 'L’anneau intérieur, celui des triples.',
})

export const clockSegmentLabel = (segment) => CLOCK_SEGMENT_LABELS[segment] ?? '—'
export const clockSegmentHint = (segment) => CLOCK_SEGMENT_HINTS[segment] ?? ''

/** Les trois modes de jeu, dans l'ordre du sélecteur. */
export const CLOCK_MODES = ['one', 'three', 'until']

/**
 * Ce que chaque mode demande.
 *
 * - `kind: 'score'` : partie à longueur fixe. Chaque appui fait avancer la
 *   cible, touchée ou non ; les hits s'additionnent et le plus de hits gagne
 *   à la fin du tour complet. En cas d'égalité, on propose de jouer le Bull
 *   pour départager le vainqueur.
 * - `kind: 'race'` : course. HIT valide la cible et passe à la suivante ;
 *   MISS laisse le joueur sur la cible. Le premier à toucher toutes les
 *   cibles gagne sur-le-champ ; aucune égalité n'est possible.
 * - `maxHits` : hits qu'un appui peut rapporter (1 pour HIT / MISS, 3 pour
 *   les boutons 1 / 2 / 3 du mode « 3 fléchettes par cible »).
 * - `turnSteps` : appuis à enchaîner dans un même tour. En « 1 fléchette /
 *   cible » et en « Jusqu’à toucher la cible », une volée de 3 fléchettes
 *   enchaîne 3 appuis (une fléchette par cible : en « Jusqu’à toucher », HIT
 *   avance à la cible suivante et MISS laisse sur la cible) avant de passer
 *   la main. En « 3 fléchettes / cible », un seul appui clôt le tour.
 */
export const CLOCK_MODE_INFO = Object.freeze({
  one: {
    id: 'one',
    label: '1 fléchette par cible',
    short: '1 fléchette / cible',
    hint: 'Deux boutons, HIT ou MISS : chaque fléchette de la volée vise la cible suivante, donc une volée de 3 fléchettes traverse 3 cibles avant de passer la main. HIT rapporte 1 hit, MISS 0. Le plus de hits gagne ; en cas d’égalité, on propose de jouer le Bull.',
    rule: 'Un bouton HIT ou MISS par fléchette : chaque fléchette vise la cible suivante et fait avancer d’une cible, touchée ou non. Une volée de 3 fléchettes traverse donc 3 cibles, puis la main passe. HIT rapporte 1 hit, MISS 0.',
    kind: 'score',
    maxHits: 1,
    turnSteps: CLOCK_DARTS,
  },
  three: {
    id: 'three',
    label: '3 fléchettes par cible',
    short: '3 fléchettes / cible',
    hint: 'Quatre boutons — 1, 2, 3 ou MISS — sur chaque cible : le nombre de vos 3 fléchettes qui l’ont touchée. Chaque touche rapporte 1 hit, et la cible suivante arrive tout de suite. Le plus de hits gagne ; en cas d’égalité, on propose de jouer le Bull.',
    rule: 'Quatre boutons — 1, 2, 3 ou MISS — sur chaque cible : le nombre de vos 3 fléchettes qui l’ont touchée (MISS = aucune). Chaque touche rapporte 1 hit, puis la cible suivante arrive tout de suite.',
    kind: 'score',
    maxHits: CLOCK_DARTS,
    turnSteps: 1,
  },
  until: {
    id: 'until',
    label: 'Jusqu’à toucher la cible',
    short: 'Jusqu’à toucher',
    hint: 'Deux boutons, HIT ou MISS : chaque fléchette de la volée de 3 vise la cible courante — HIT valide la cible et la fléchette suivante vise la suivante, MISS laisse le joueur sur la cible ; la main passe après les 3 fléchettes. Le premier à toucher toutes ses cibles gagne ; pas d’égalité possible.',
    rule: 'Une volée de 3 fléchettes, une fléchette par cible : HIT valide la cible et passe à la suivante, MISS laisse le joueur sur la cible active ; la main passe après les 3 fléchettes. Le premier à toucher toutes ses cibles gagne ; aucune égalité n’est possible.',
    kind: 'race',
    maxHits: 1,
    turnSteps: CLOCK_DARTS,
  },
})

/** La fiche d'un mode ; « 1 fléchette par cible » si l'identifiant est inconnu. */
export const clockMode = (mode) =>
  Object.hasOwn(CLOCK_MODE_INFO, mode) ? CLOCK_MODE_INFO[mode] : CLOCK_MODE_INFO.one

/** Les ordres proposés, dans l'ordre du sélecteur. */
export const CLOCK_ORDERS = ['asc', 'desc', 'cw', 'ccw', 'random']

export const CLOCK_ORDER_LABELS = Object.freeze({
  asc: 'Du 1 au 20',
  desc: 'Du 20 au 1',
  cw: 'Horaire',
  ccw: 'Anti-horaire',
  random: 'Aléatoire',
})

export const CLOCK_ORDER_HINTS = Object.freeze({
  asc: 'Les vingt numéros dans l’ordre croissant, puis le Bull final.',
  desc: 'Les vingt numéros dans l’ordre décroissant, puis le Bull final.',
  cw: 'Dans le sens des aiguilles d’une montre sur la cible réelle, depuis le 20 : 20, 1, 18, 4…',
  ccw: 'À rebours du sens horaire, depuis le 20 : 20, 5, 12, 9…',
  random: 'Chaque joueur tire son propre ordre au lancement ; le Bull final reste en dernier.',
})

export const clockOrderLabel = (order) => CLOCK_ORDER_LABELS[order] ?? '—'
export const clockOrderHint = (order) => CLOCK_ORDER_HINTS[order] ?? ''

/** L'ordre anti-horaire : le 20 en tête, puis le pourtour réel à rebours. */
export const CLOCK_CCW_ORDER = [RING_ORDER[0], ...RING_ORDER.slice(1).reverse()]

/** Mélange de Fisher–Yates, reproductible quand `random` est fourni. */
function clockShuffle(list, random = Math.random) {
  const out = list.slice()
  for (let index = out.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1))
    ;[out[index], out[swap]] = [out[swap], out[index]]
  }
  return out
}

/** Les vingt numéros de l'ordre choisi, sans le Bull. */
export function clockOrder(order = 'asc', random = Math.random) {
  switch (order) {
    case 'desc':
      return Array.from({ length: 20 }, (_, index) => 20 - index)
    case 'cw':
      return RING_ORDER.slice()
    case 'ccw':
      return CLOCK_CCW_ORDER.slice()
    case 'random':
      return clockShuffle(Array.from({ length: 20 }, (_, index) => index + 1), random)
    case 'asc':
    default:
      return Array.from({ length: 20 }, (_, index) => index + 1)
  }
}

/**
 * La séquence complète d'un joueur : ses vingt numéros, puis le Bull final
 * (`CLOCK_BULL`) quand le Bull est joué. Un ordre aléatoire est tiré ici : la
 * partie le fige ensuite dans l'état du joueur, si bien que l'annulation et
 * la reprise après rechargement ne changent pas la donne.
 */
export function clockSequence(order = 'asc', { bull = true, random = Math.random } = {}) {
  const numbers = clockOrder(order, random)
  return bull ? [...numbers, CLOCK_BULL] : numbers
}

/** Libellé d'une cible : « Double 7 », « Petit simple 5 », « Bull ». */
export function clockTargetLabel(segment, target) {
  if (target === CLOCK_BULL) return 'Bull'
  switch (segment) {
    case 'single':
      return `Simple ${target}`
    case 'singleSmall':
      return `Petit simple ${target}`
    case 'singleBig':
      return `Grand simple ${target}`
    case 'double':
      return `Double ${target}`
    case 'triple':
      return `Triple ${target}`
    default:
      return String(target)
  }
}

/** Ce qu'il faut toucher pour la cible, en une phrase. */
export function clockTargetHint(segment, target) {
  if (target === CLOCK_BULL) {
    return 'Le Bull final : le Bull extérieur (25) comme le Bullseye (50) comptent.'
  }
  switch (segment) {
    case 'single':
      return `N’importe quelle portion simple du ${target}, petite ou grande.`
    case 'singleSmall':
      return `La portion simple intérieure du ${target}, entre l’anneau du triple et le Bull.`
    case 'singleBig':
      return `La portion simple extérieure du ${target}, entre l’anneau du double et celui du triple.`
    case 'double':
      return `L’anneau extérieur du ${target} : le double.`
    case 'triple':
      return `L’anneau intérieur du ${target} : le triple.`
    default:
      return ''
  }
}

/**
 * Les boutons de saisie d'une cible, dans l'ordre d'affichage.
 * « 3 fléchettes par cible » : 1, 2, 3 puis MISS ; les autres modes : HIT
 * puis MISS. La valeur d'un bouton est '1', '2', '3' ou `CLOCK_MISS`.
 */
export function clockChoices(mode) {
  const info = clockMode(mode)
  if (info.id === 'three') {
    return [
      { value: '1', label: '1', hits: 1 },
      { value: '2', label: '2', hits: 2 },
      { value: '3', label: '3', hits: 3 },
      { value: CLOCK_MISS, label: 'MISS', hits: 0 },
    ]
  }
  return [
    { value: '1', label: 'HIT', hits: 1 },
    { value: CLOCK_MISS, label: 'MISS', hits: 0 },
  ]
}

/** Hits d'un appui : 1 à `maxHits`, ou 0 pour MISS et toute valeur invalide. */
export function clockHitsOf(mode, value) {
  if (value === CLOCK_MISS || value === null || value === undefined) return 0
  const hits = Number(value)
  const info = clockMode(mode)
  return Number.isInteger(hits) && hits >= 1 && hits <= info.maxHits ? hits : 0
}

/**
 * Ce que fait un appui sur le bouton `value`.
 * @returns {{hits:number, advance:boolean, validated:boolean}}
 *   `hits` : hits marqués ; `advance` : la cible suivante devient la cible
 *   courante (toujours vrai en modes au score ; en course, seulement sur
 *   HIT) ; `validated` : la cible a été touchée au moins une fois.
 */
export function clockDecision(mode, value) {
  const info = clockMode(mode)
  const hits = clockHitsOf(mode, value)
  if (info.kind === 'score') return { hits, advance: true, validated: hits > 0 }

  const hit = value !== CLOCK_MISS && hits > 0
  return { hits: hit ? 1 : 0, advance: hit, validated: hit }
}

/**
 * Le tour du joueur est-il terminé après cet appui ?
 * - « 1 fléchette / cible » et « Jusqu’à toucher la cible » : après 3
 *   fléchettes — une volée — ou dès que la séquence du joueur est épuisée ;
 * - « 3 fléchettes / cible » : à chaque appui.
 */
export function clockTurnDone(mode, { darts = 0, sequenceDone = false } = {}) {
  const info = clockMode(mode)
  return sequenceDone || darts >= info.turnSteps
}

/** Les indices des joueurs à égalité en tête du score d'un tableau `{ score }`. */
function scoreLeaders(players = []) {
  if (players.length === 0) return []
  const best = Math.max(...players.map((player) => Number(player.score) || 0))
  return players.flatMap((player, index) => ((Number(player.score) || 0) === best ? [index] : []))
}

/** Les indices des joueurs à égalité en tête des hits (modes au score). */
export const clockLeaders = (players = []) => scoreLeaders(players)

/**
 * Un tour de départage au Bull. Les joueurs encore en lice (`shooters`)
 * tirent chacun une fois, dans l'ordre ; `shots` dit pour chacun s'il a touché
 * le Bull (true) ou non (false). Le Bull extérieur (25) comme le Bullseye (50)
 * comptent.
 *
 * - Un seul joueur touche : il gagne.
 * - Plusieurs joueurs touchent : seuls ceux qui ont touché restent en lice.
 * - Aucun ne touche, ou tous touchent : tout le monde rejoue un tour.
 *
 * @returns {{winner:number|null, survivors:number[]}}
 */
export function clockBullRound(shooters = [], shots = []) {
  const hitters = shooters.filter((_, index) => shots[index] === true)
  if (hitters.length === 1) return { winner: hitters[0], survivors: [] }
  if (hitters.length === 0) return { winner: null, survivors: shooters.slice() }
  return { winner: null, survivors: hitters }
}

/* ------------------------------------------------------------------ */
/* Shanghai                                                            */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée : les trois fléchettes d'un tour. */
export const SHANGHAI_DARTS = 3

/** Les deux modes du jeu : les numéros de 1 à 7, ou de 1 à 20. */
export const SHANGHAI_MODES = ['1-7', '1-20']

/**
 * Ce que chaque mode demande. `last` : le dernier numéro joué — la partie
 * traverse les numéros dans l'ordre, du 1 jusqu'à `last`.
 */
export const SHANGHAI_MODE_INFO = Object.freeze({
  '1-7': {
    id: '1-7',
    label: 'Classic 1 à 7',
    short: '1 à 7',
    hint: 'Les sept premiers numéros, du 1 au 7 : une partie courte.',
    last: 7,
  },
  '1-20': {
    id: '1-20',
    label: 'Classic 1 à 20',
    short: '1 à 20',
    hint: 'Les vingt numéros de la cible, du 1 au 20 : la partie complète.',
    last: 20,
  },
})

/** La fiche d'un mode ; « Classic 1 à 7 » si l'identifiant est inconnu. */
export const shanghaiMode = (mode) =>
  Object.hasOwn(SHANGHAI_MODE_INFO, mode) ? SHANGHAI_MODE_INFO[mode] : SHANGHAI_MODE_INFO['1-7']

/** Le dernier numéro joué dans ce mode (7 ou 20). */
export const shanghaiLast = (mode) => shanghaiMode(mode).last

/** Les numéros de la partie, du 1 au dernier. */
export const shanghaiTargets = (mode) =>
  Array.from({ length: shanghaiLast(mode) }, (_, index) => index + 1)

/** Les trois anneaux d'un Shanghai, dans l'ordre du pavé. */
export const SHANGHAI_RINGS = ['single', 'double', 'triple']

/** Libellé d'un anneau. */
export const SHANGHAI_RING_LABELS = Object.freeze({
  single: 'Simple',
  double: 'Double',
  triple: 'Triple',
})

export const shanghaiRingLabel = (ring) => SHANGHAI_RING_LABELS[ring] ?? '—'

/** Multiplicateur d'un anneau : 1 en simple, 2 en double, 3 en triple. */
export const shanghaiRingFactor = (ring) => (ring === 'triple' ? 3 : ring === 'double' ? 2 : 1)

/**
 * Ce que rapporte une fléchette sur le numéro visé : seule la zone de ce
 * numéro compte. Simple = n, double = 2n, triple = 3n ; un autre numéro, le
 * Bull et un manqué valent 0.
 * @returns {{points:number, hit:boolean, ring:'single'|'double'|'triple'|null}}
 */
export function gradeShanghaiDart(target, dart) {
  if (
    dart?.kind === 'sector' &&
    dart.number === target &&
    Number.isInteger(dart.factor) &&
    dart.factor >= 1 &&
    dart.factor <= 3
  ) {
    return { points: target * dart.factor, hit: true, ring: SHANGHAI_RINGS[dart.factor - 1] }
  }
  return { points: 0, hit: false, ring: null }
}

/**
 * Évalue une volée sur le numéro visé : le détail de chaque fléchette, les
 * points de la volée — comptés en direct —, les anneaux touchés et le Shanghai.
 * Une volée est un Shanghai quand elle touche le numéro visé en simple, en
 * double et en triple, dans n'importe quel ordre : chacune des trois
 * fléchettes doit tomber dans un anneau différent.
 * @returns {{target:number, darts:Array, graded:Array, points:number,
 *            rings:string[], complete:boolean, shanghai:boolean}}
 */
export function gradeShanghaiVolley(target, darts = []) {
  const list = Array.isArray(darts) ? darts.slice(0, SHANGHAI_DARTS) : []
  const graded = list.map((dart) => ({ dart, ...gradeShanghaiDart(target, dart) }))
  const rings = SHANGHAI_RINGS.filter((ring) => graded.some((entry) => entry.ring === ring))
  const points = graded.reduce((sum, entry) => sum + entry.points, 0)
  const complete = graded.length >= SHANGHAI_DARTS

  return {
    target,
    darts: list,
    graded,
    points,
    rings,
    complete,
    shanghai: complete && rings.length === SHANGHAI_RINGS.length,
  }
}

/**
 * L'anneau qu'une fléchette doit encore toucher pour compléter un Shanghai,
 * ou null : il faut déjà deux anneaux différents dans la volée. C'est
 * l'affordance du pavé — la touche de cet anneau s'encercle d'ambre.
 */
export function shanghaiClosing(target, darts = []) {
  const volley = gradeShanghaiVolley(target, darts)
  if (volley.complete || volley.rings.length !== SHANGHAI_RINGS.length - 1) return null
  return SHANGHAI_RINGS.find((ring) => !volley.rings.includes(ring)) ?? null
}

/** Les indices des joueurs à égalité en tête du score de Shanghai. */
export const shanghaiLeaders = (players = []) => scoreLeaders(players)

/* ------------------------------------------------------------------ */
/* Conquête de cible                                                   */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée : les trois fléchettes d'un tour. */
export const CIBLE_DARTS = 3

/** Les vingt territoires : les segments de la cible, du 1 au 20. */
export const CIBLE_TERRITORIES = Array.from({ length: 20 }, (_, index) => index + 1)

/** Les deux comptages finaux proposés au lancement. */
export const CIBLE_SCORINGS = ['face', 'points']

/**
 * Ce que vaut chaque territoire au décompte final :
 * - « face » : sa valeur faciale (le 18 vaut 18 pts, le 3 vaut 3 pts), verrouillé ou non ;
 * - « points » : 1 pt par territoire, 2 pts s'il est verrouillé.
 */
export const CIBLE_SCORING_INFO = Object.freeze({
  face: {
    id: 'face',
    label: 'Valeur faciale',
    hint: 'Chaque territoire vaut son numéro : le 18 vaut 18 pts, le 3 vaut 3 pts. Le verrou protège le territoire sans changer son prix.',
  },
  points: {
    id: 'points',
    label: '1 pt / 2 pts verrouillé',
    hint: 'Chaque territoire vaut 1 pt, et 2 pts s’il est verrouillé : verrouiller rapporte donc un point de plus.',
  },
})

/** La fiche d'un comptage ; « Valeur faciale » si l'identifiant est inconnu. */
export const cibleScoring = (scoring) =>
  Object.hasOwn(CIBLE_SCORING_INFO, scoring) ? CIBLE_SCORING_INFO[scoring] : CIBLE_SCORING_INFO.face

/** Effets possibles d'une fléchette sur le plateau. */
export const CIBLE_EFFECTS = Object.freeze([
  'miss',
  'capture',
  'capture-lock',
  'lock',
  'steal',
  'steal-lock',
  'owned',
  'protected',
])

/**
 * Plateau neuf : vingt territoires neutres et ouverts. Le territoire `n`
 * occupe l'indice `n - 1` ; `owner` est l'indice du joueur propriétaire (ou
 * null tant que le territoire est neutre), `locked` dit s'il est verrouillé.
 * @returns {Array<{owner:number|null, locked:boolean}>}
 */
export const cibleBoard = () =>
  CIBLE_TERRITORIES.map(() => ({ owner: null, locked: false }))

/** Fléchette d'un jeu de segments : un secteur 1 à 20 en Simple, Double ou Triple, ou un manqué. */
function isSegmentOrMissDart(dart) {
  if (dart?.kind === 'miss') return true
  return (
    dart?.kind === 'sector' &&
    Number.isInteger(dart.number) &&
    dart.number >= 1 &&
    dart.number <= 20 &&
    Number.isInteger(dart.factor) &&
    dart.factor >= 1 &&
    dart.factor <= 3
  )
}

/** Fléchette du jeu : un secteur 1 à 20 en Simple, Double ou Triple, ou un manqué. */
export function isCibleDart(dart) {
  return isSegmentOrMissDart(dart)
}

/**
 * Ce que ferait une fléchette sur un territoire, sans toucher au plateau :
 * - neutre : Simple = « capture », Double/Triple = « capture-lock » ;
 * - à soi, ouvert : Simple = « owned » (sans effet), Double/Triple = « lock » ;
 * - à un adversaire, ouvert : Simple = « steal », Double/Triple = « steal-lock » ;
 * - verrouillé : « protected », quoi qu'on lance.
 */
export function ciblePreview(territories, playerIndex, number, factor = 1) {
  const cell = territories[number - 1]
  if (!cell) return 'miss'
  if (cell.locked) return 'protected'
  const lock = factor > 1
  if (cell.owner === null) return lock ? 'capture-lock' : 'capture'
  if (cell.owner === playerIndex) return lock ? 'lock' : 'owned'
  return lock ? 'steal-lock' : 'steal'
}

/**
 * Applique une fléchette au plateau et rend le plateau suivant sans modifier
 * l'ancien. Une fléchette hors 1 à 20 — Bull ou manqué — n'a aucun effet.
 * @returns {{territories:Array, effect:string, number:number|null, victim:number|null}}
 *   `victim` : l'ancien propriétaire, quand un territoire lui a été volé.
 */
export function applyCibleDart(territories, playerIndex, dart) {
  const next = territories.map((cell) => ({ ...cell }))
  if (!isCibleDart(dart) || dart.kind !== 'sector') {
    return { territories: next, effect: 'miss', number: null, victim: null }
  }

  const number = dart.number
  const effect = ciblePreview(territories, playerIndex, number, dart.factor)
  const cell = next[number - 1]
  let victim = null

  if (effect === 'capture' || effect === 'capture-lock') {
    cell.owner = playerIndex
    cell.locked = effect === 'capture-lock'
  } else if (effect === 'lock') {
    cell.locked = true
  } else if (effect === 'steal' || effect === 'steal-lock') {
    victim = cell.owner
    cell.owner = playerIndex
    cell.locked = effect === 'steal-lock'
  }

  return { territories: next, effect, number, victim }
}

/** Nombre de territoires encore neutres. */
export const cibleNeutralCount = (territories) =>
  territories.filter((cell) => cell.owner === null).length

/** Tous les territoires sont-ils pris (plus aucun neutre) ? */
export const cibleAllTaken = (territories) => territories.every((cell) => cell.owner !== null)

/** Territoires contrôlés par un joueur, ouverts ou verrouillés. */
export const cibleOwnedCount = (territories, playerIndex) =>
  territories.filter((cell) => cell.owner === playerIndex).length

/** Territoires verrouillés contrôlés par un joueur. */
export const cibleLockedCount = (territories, playerIndex) =>
  territories.filter((cell) => cell.owner === playerIndex && cell.locked).length

/**
 * Points de territoire d'un joueur au décompte final.
 * - « face » : chaque territoire vaut son numéro, verrouillé ou non ;
 * - « points » : 1 point par territoire, 2 s'il est verrouillé.
 */
export function cibleScore(territories, playerIndex, scoring = 'face') {
  const mode = cibleScoring(scoring).id
  let total = 0
  territories.forEach((cell, index) => {
    if (cell.owner !== playerIndex) return
    total += mode === 'points' ? (cell.locked ? 2 : 1) : index + 1
  })
  return total
}

/** Classement final : points, territoires contrôlés et verrouillés de chaque joueur. */
export function cibleStandings(territories, playerCount, scoring = 'face') {
  return Array.from({ length: playerCount }, (_, index) => ({
    index,
    score: cibleScore(territories, index, scoring),
    owned: cibleOwnedCount(territories, index),
    locked: cibleLockedCount(territories, index),
  }))
}

/**
 * Vainqueurs au décompte final : le plus de points de territoire. À égalité de
 * points, le plus de territoires verrouillés départage ; si l'égalité demeure,
 * tous les joueurs à égalité gagnent ensemble.
 * @returns {number[]} indices des joueurs vainqueurs
 */
export function cibleWinners(standings = []) {
  if (standings.length === 0) return []
  const best = Math.max(...standings.map((entry) => entry.score))
  const leaders = standings.filter((entry) => entry.score === best)
  const mostLocked = Math.max(...leaders.map((entry) => entry.locked))
  return leaders.filter((entry) => entry.locked === mostLocked).map((entry) => entry.index)
}

/* ------------------------------------------------------------------ */
/* Marée montante                                                      */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée : les trois fléchettes d'un même tour. */
export const MAREE_DARTS = 3

/** Six volées par joueur : un tour complet = une volée de chaque joueur. */
export const MAREE_ROUNDS = 6

/** Les vingt segments de la cible, du 1 au 20. */
export const MAREE_SEGMENTS = Array.from({ length: 20 }, (_, index) => index + 1)

/** Premier segment émergé : 1 à 10 sont immergés (0 pt), 11 à 20 émergent (1 pt). */
export const MAREE_SHORE = 11

/** Valeurs possibles d'une case : immergée 0, émergée 1, crête 3. */
export const MAREE_VALUES = [0, 1, 3]

/** Les deux façons de faire monter la marée, choisies au lancement. */
export const MAREE_VARIANTS = ['accumule', 'unique']

export const MAREE_VARIANT_INFO = Object.freeze({
  accumule: {
    id: 'accumule',
    label: 'Crêtes cumulées',
    hint: 'Chaque tour complet, le plus petit segment encore à 1 pt passe à 3 pts : le 11 au tour 2, puis 11 et 12 au tour 3, jusqu’à 11 à 15 au tour 6.',
  },
  unique: {
    id: 'unique',
    label: '1 seul segment à 3 pts',
    hint: 'Seule la crête mobile vaut 3 pts ; le numéro précédent retombe à 1 pt : le 11 au tour 2, le 12 au tour 3… jusqu’au 15 au tour 6. Il faut bouger à chaque tour.',
  },
})

/** La fiche d'une variante ; « Crêtes cumulées » si l'identifiant est inconnu. */
export const mareeVariant = (variant) =>
  Object.hasOwn(MAREE_VARIANT_INFO, variant) ? MAREE_VARIANT_INFO[variant] : MAREE_VARIANT_INFO.accumule

/** Tour borné à 1..MAREE_ROUNDS. */
const clampedRound = (round) =>
  Math.min(Math.max(Math.trunc(Number(round) || 1), 1), MAREE_ROUNDS)

/**
 * Les segments en crête (3 pts) pendant un tour donné. Au tour 1, aucune
 * crête : la marée n'est encore montée qu'à la fin du tour 1. Ensuite, le tour
 * `r` élève le segment `9 + r` (le 11 au tour 2 … le 15 au tour 6) :
 * - crêtes cumulées : de 11 jusqu'à `9 + r` ;
 * - crête unique : le seul `9 + r`, le précédent étant retombé à 1 pt.
 * @returns {number[]} segments en crête, dans l'ordre croissant
 */
export function mareeCrests(round, variant = 'accumule') {
  const r = clampedRound(round)
  if (r <= 1) return []
  const last = MAREE_SHORE - 2 + r
  if (mareeVariant(variant).id === 'unique') return [last]
  return Array.from({ length: last - MAREE_SHORE + 1 }, (_, index) => MAREE_SHORE + index)
}

/** Valeur d'une case pendant un tour : 0 immergée, 1 émergée, 3 en crête. */
export function mareeValue(number, round, variant = 'accumule') {
  if (!Number.isInteger(number) || number < 1 || number > 20) return 0
  if (number < MAREE_SHORE) return 0
  return mareeCrests(round, variant).includes(number) ? 3 : 1
}

/** Les segments émergés encore à 1 pt pendant un tour (hors crête). */
export function mareeEmerged(round, variant = 'accumule') {
  return Array.from({ length: 20 - MAREE_SHORE + 1 }, (_, index) => MAREE_SHORE + index).filter(
    (number) => mareeValue(number, round, variant) === 1,
  )
}

/** Fléchette du jeu : un secteur 1 à 20 en Simple, Double ou Triple, ou un manqué. */
export function isMareeDart(dart) {
  return isSegmentOrMissDart(dart)
}

/**
 * Détail d'une fléchette à un tour donné : la valeur de sa case (0, 1 ou 3) et
 * les points marqués = valeur × anneau (Simple ×1, Double ×2, Triple ×3). Un
 * Double ou un Triple sur une case à 0 pt reste à 0 pt ; le Bull et un manqué
 * valent 0.
 * @returns {{base:number, points:number}}
 */
export function mareeDartResult(dart, round, variant = 'accumule') {
  if (!isMareeDart(dart) || dart.kind !== 'sector') return { base: 0, points: 0 }
  const base = mareeValue(dart.number, round, variant)
  return { base, points: base * dart.factor }
}

/** Points marqués par une fléchette : la valeur de sa case multipliée par l'anneau. */
export function mareeDartScore(dart, round, variant = 'accumule') {
  return mareeDartResult(dart, round, variant).points
}

/** Compacte une liste de numéros en plages : `[11, 12, 13, 15]` → « 11–13, 15 ». */
export function mareeRangeLabel(numbers = []) {
  const sorted = [...numbers].sort((a, b) => a - b)
  const parts = []
  let index = 0
  while (index < sorted.length) {
    let end = index
    while (end + 1 < sorted.length && sorted[end + 1] === sorted[end] + 1) end += 1
    parts.push(end > index ? `${sorted[index]}–${sorted[end]}` : String(sorted[index]))
    index = end + 1
  }
  return parts.join(', ')
}

/** Résumé court des crêtes d'un tour pour la jauge : « — », « 11 », « 11–12 »… */
export function mareeCrestLabel(round, variant = 'accumule') {
  const crests = mareeCrests(round, variant)
  return crests.length === 0 ? '—' : mareeRangeLabel(crests)
}

/** Les indices des joueurs à égalité en tête du score de Marée montante. */
export const mareeLeaders = (players = []) => scoreLeaders(players)

/* ------------------------------------------------------------------ */
/* Guerre des Couleurs                                                 */
/* ------------------------------------------------------------------ */

/** Fléchettes d'une volée : trois fléchettes par tour. */
export const GUERRE_DARTS = 3

/** Huit volées par joueur : le meilleur score après huit volées chacun gagne. */
export const GUERRE_ROUNDS = 8

/** Les deux camps du duel, dans l'ordre des joueurs : le premier joue rouge, le second vert. */
export const GUERRE_COLORS = [RED, GREEN]

/**
 * Barème : toute fléchette dans sa couleur — le double ou le triple d'un
 * numéro de sa couleur — compte le numéro deux fois. Le Double comme le
 * Triple valent donc × 2. Le Bull (25 ou 50) est exclu des deux camps.
 */
export const GUERRE_MULTIPLIER = 2

/** La couleur d'un joueur : rouge pour le joueur 1 (A), vert pour le joueur 2 (B). */
export const guerreColor = (playerIndex) => GUERRE_COLORS[Number(playerIndex) === 1 ? 1 : 0]

/** Les dix numéros dont l'anneau porte cette couleur, du plus petit au plus grand. */
export const guerreNumbers = (color) => segmentsIn(color === RED ? BLACK : CREAM)

/**
 * La couleur de l'anneau touché, ou null : seuls les anneaux (doubles et
 * triples) de la cible portent du rouge ou du vert. La portion simple reste
 * noire ou crème, et le Bull — rouge au centre, vert autour — est exclu des
 * deux camps.
 * @returns {'red'|'green'|null}
 */
export function guerreDartColor(dart) {
  if (dart?.kind !== 'sector' || dart.factor < 2) return null
  return ringColor(dart.number)
}

/**
 * Juge une fléchette pour le camp `color` : seule une fléchette tombée dans un
 * anneau de sa couleur marque, et elle vaut le numéro × 2 — Double comme
 * Triple. Le Bull, les portions simples, les anneaux de l'autre couleur, hors
 * cible et manqué valent 0.
 * @returns {{dart:object, color:string|null, own:boolean, points:number}}
 */
export function gradeGuerreDart(dart, color) {
  const ring = guerreDartColor(dart)
  const own = ring !== null && ring === color

  return { dart, color: ring, own, points: own ? dart.number * GUERRE_MULTIPLIER : 0 }
}

/**
 * Évalue une volée : le détail de chaque fléchette et le total du camp.
 * Appelable en cours de volée.
 * @returns {{graded:Array, points:number}}
 */
export function gradeGuerreVolley(darts, color) {
  const graded = darts.map((dart) => gradeGuerreDart(dart, color))
  return { graded, points: graded.reduce((sum, entry) => sum + entry.points, 0) }
}

/** Fléchette du jeu : un secteur 1 à 20 en Simple, Double ou Triple, ou un manqué. */
export function isGuerreDart(dart) {
  return isSegmentOrMissDart(dart)
}

/** Les indices des joueurs à égalité en tête du score ; à égalité, victoire partagée. */
export const guerreLeaders = (players = []) => scoreLeaders(players)
