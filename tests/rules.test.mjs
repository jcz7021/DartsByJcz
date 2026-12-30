/**
 * Tests des règles de fléchettes — aucune dépendance.
 *
 *   npm test
 *
 * Couvre le calcul des sorties (avec et sans obligation de double), le comptage
 * des marques/points au Cricket (variante Cut-throat incluse), la conquête des
 * quartiers, le verdict des paliers du Juste Palier, les couleurs de la cible
 * du Caméléon, les quatre couleurs du plateau de la Roulette-Couleur, les
 * serrures du Coffre-Fort, les feuilles de l'Arc-en-Ciel, les réservoirs du
 * Sablier Rouge & Vert, la chaîne du Domino des Couleurs, les paris de Noir ou
 * Blanc, les températures de Chaud & Froid, les parités de Pair ou Impair, les
 * objectifs de Trois Couleurs, les pas de La Traversée sur le pourtour, les
 * couloirs de L’Entre-Deux, les cibles, segments et modes d’Around the Clock,
 * les numéros, anneaux et Shanghais du jeu Shanghai, les territoires de
 * Conquête de cible, Marée montante et le filtre du catalogue.
 */

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import {
  AIMANT_DARTS,
  AIMANT_POINTS,
  AIMANT_TARGET,
  ANY_ORDER,
  ARC_COLORS,
  ARC_DARTS,
  ARC_GOAL,
  ARC_GOALS,
  BLACK,
  BLACK_SEGMENTS,
  CAMELEON_DARTS,
  CAMELEON_JOKER_POINTS,
  CAMELEON_POSITION_POINTS,
  CAMELEON_SEQUENCE_BONUS,
  CHAUD_FROID_DARTS,
  CHAUD_FROID_POINTS,
  CHAUD_FROID_TARGET,
  CHAUD_FROID_WARM_MAX,
  CHAUD_FROID_ZONE_LABELS,
  CIBLE_DARTS,
  CIBLE_EFFECTS,
  CIBLE_SCORINGS,
  CIBLE_SCORING_INFO,
  CIBLE_TERRITORIES,
  CLOCK_BULL,
  CLOCK_CCW_ORDER,
  CLOCK_DARTS,
  CLOCK_MISS,
  CLOCK_MODES,
  CLOCK_MODE_INFO,
  CLOCK_ORDERS,
  CLOCK_ORDER_LABELS,
  CLOCK_SEGMENTS,
  CLOCK_SEGMENT_LABELS,
  COFFRE_DARTS,
  COFFRE_LOCKS_MAX,
  COFFRE_LOCKS_MIN,
  CREAM,
  DOMINO_DARTS,
  DOMINO_ROUNDS,
  DOMINO_TOUR_POINTS,
  DOMINO_TRANSITION_POINTS,
  ECHIQUIER_BULL_STEAL,
  ECHIQUIER_COLORS,
  ECHIQUIER_DARTS,
  ECHIQUIER_MAX_STEAL,
  ECHIQUIER_MIN_DARTS,
  ECHIQUIER_ROUNDS,
  ENTRE_DEUX_DARTS,
  ENTRE_DEUX_GOAL,
  ENTRE_DEUX_GOALS,
  ENTRE_DEUX_HIGH,
  ENTRE_DEUX_LOW,
  EVEN,
  GRAND_CHELEM_DARTS,
  GRAND_CHELEM_OBJECTIVES,
  GUERRE_COLORS,
  GUERRE_DARTS,
  GUERRE_MULTIPLIER,
  GUERRE_ROUNDS,
  CRICKET_TARGETS,
  GREEN,
  HALVE_CHALLENGES,
  HALVE_DARTS,
  HALVE_EXACT_POOL,
  HALVE_OFFICIAL,
  HALVE_ROUNDS_MAX,
  HALVE_ROUNDS_MIN,
  HALVE_SECTIONS,
  HALVE_TARGETS,
  HALVE_TYPED_MAX,
  IN_ORDER,
  MAREE_DARTS,
  MAREE_ROUNDS,
  MAREE_SEGMENTS,
  MAREE_SHORE,
  MAREE_VALUES,
  MAREE_VARIANTS,
  MAREE_VARIANT_INFO,
  NOIR_BLANC_COLOR_POINTS,
  NOIR_BLANC_COLORS,
  NOIR_BLANC_DARTS,
  NOIR_BLANC_NUMBER_POINTS,
  NOIR_BLANC_PENALTY,
  NOIR_BLANC_TARGET,
  NOIR_BLANC_TARGETS,
  ODD,
  ONDE_DARTS,
  ONDE_MULTIPLIER,
  ONDE_TARGET,
  ONDE_TARGETS,
  PALIERS,
  PALIER_DARTS,
  PALIER_EXACT_POINTS,
  PALIER_NEAR_POINTS,
  PALIER_NEAR_TOLERANCE,
  PALIER_ROUNDS,
  PARITE_CHOICES,
  PARITE_CORRECT_POINTS,
  PARITE_DARTS,
  PARITE_TARGET,
  PARITE_TARGETS,
  PARITE_WRONG_POINTS,
  RED,
  RING_ORDER,
  ROULETTE_COLORS,
  ROULETTE_DARTS,
  ROULETTE_ROUNDS,
  SABLIER_DARTS,
  SABLIER_GOAL,
  SABLIER_START,
  SEGMENTS,
  SHANGHAI_DARTS,
  SHANGHAI_MODES,
  SHANGHAI_MODE_INFO,
  SHANGHAI_RINGS,
  SHANGHAI_RING_LABELS,
  TERRITORIES,
  TERRITORY_GOAL,
  TRAVERSEE_CCW,
  TRAVERSEE_CW,
  TRAVERSEE_DARTS,
  TRAVERSEE_GOAL,
  TRAVERSEE_START,
  TROIS_COULEURS_DARTS,
  TROIS_COULEURS_GOALS,
  TROIS_COULEURS_OBJECTIVES,
  aimantDart,
  aimantDartLabel,
  aimantPoints,
  aimantZone,
  anyRingTarget,
  applyCibleDart,
  applyCricketDart,
  applyCutThroatDart,
  applyGrandChelemDart,
  applyHalveRound,
  applySablierDart,
  applyTraverseeDart,
  applyTroisCouleursDart,
  arcCollect,
  arcCount,
  arcFull,
  arcHas,
  arcJokers,
  arcNumbers,
  arcTotal,
  arcWon,
  bullDart,
  bullRingTarget,
  bullTarget,
  cameleonSequence,
  captureTerritory,
  challengeTarget,
  chaudFroidDartLabel,
  chaudFroidPoints,
  chaudFroidWon,
  chaudFroidZone,
  checkout,
  cibleAllTaken,
  cibleBoard,
  cibleLockedCount,
  cibleNeutralCount,
  cibleOwnedCount,
  ciblePreview,
  cibleScore,
  cibleScoring,
  cibleStandings,
  cibleWinners,
  cleanTarget,
  clockBullRound,
  clockChoices,
  clockDecision,
  clockHitsOf,
  clockLeaders,
  clockMode,
  clockOrder,
  clockOrderLabel,
  clockSegmentLabel,
  clockSequence,
  clockTargetHint,
  clockTargetLabel,
  clockTurnDone,
  colorLabel,
  colorLock,
  colorTarget,
  combinationComplete,
  dartColor,
  dartLabel,
  dartValue,
  dartZoneLabel,
  dominoLap,
  dominoVerdict,
  drawCombination,
  drawExactTotal,
  drawLock,
  echiquierCanThrow,
  echiquierDartColor,
  echiquierDartKind,
  echiquierDartsAllowed,
  echiquierFaceValue,
  echiquierWinner,
  entreDeuxClose,
  entreDeuxCorridor,
  entreDeuxDartLabel,
  entreDeuxGain,
  entreDeuxNumber,
  entreDeuxVolley,
  entreDeuxWon,
  exactTarget,
  expectedColor,
  gradeAimantVolley,
  gradeEchiquierDart,
  gradeEchiquierVolley,
  gradeArcDart,
  gradeCameleonDart,
  gradeCameleonVolley,
  gradeChaudFroidDart,
  gradeChaudFroidVolley,
  gradeGuerreDart,
  gradeGuerreVolley,
  gradeNoirBlancDart,
  gradeOndeVolley,
  gradePalier,
  gradePariteDart,
  gradeRouletteDart,
  gradeRouletteVolley,
  gradeShanghaiDart,
  gradeShanghaiVolley,
  grandChelemLeads,
  guerreColor,
  guerreDartColor,
  guerreLeaders,
  guerreNumbers,
  grandChelemMatches,
  halveTargetCounts,
  halveTargetHint,
  halveTargetId,
  halveTargetLabel,
  halveTargetLeads,
  halveTargetShort,
  halveVerdict,
  halvedTotal,
  hasClosedAll,
  hasConqueredAll,
  hasWonGrandChelem,
  hasWonTroisCouleurs,
  inPalier,
  isCibleDart,
  isGuerreDart,
  isHalveTarget,
  isMareeDart,
  lockLabel,
  lockMatches,
  mareeCrestLabel,
  mareeCrests,
  mareeDartResult,
  mareeDartScore,
  mareeEmerged,
  mareeLeaders,
  mareeRangeLabel,
  mareeValue,
  mareeVariant,
  missDart,
  noirBlancBet,
  noirBlancDartColor,
  noirBlancNumbers,
  noirBlancWon,
  normalizeVariant,
  ondeActive,
  ondePoints,
  ondeProjection,
  ondeTrigger,
  openLock,
  openTarget,
  openedCount,
  oppositeNumber,
  palierLabel,
  palierOf,
  pariteDartsInTurn,
  pariteLabel,
  pariteNumbers,
  pariteOfDart,
  pariteOfNumber,
  pariteStake,
  pariteTurnComplete,
  pariteTurnOf,
  pariteTurnsPlayed,
  pariteWon,
  ringColor,
  ringIndexOf,
  ringStep,
  ringTarget,
  sablierEffect,
  sablierLevel,
  sablierProjection,
  safeOpened,
  scheduleHalveRounds,
  scoreHalveRound,
  sameDart,
  sectorDart,
  segmentColor,
  segmentTarget,
  segmentsIn,
  shanghaiClosing,
  shanghaiLast,
  shanghaiLeaders,
  shanghaiMode,
  shanghaiRingFactor,
  shanghaiRingLabel,
  shanghaiTargets,
  targetLocks,
  territoriesValidated,
  territoryOf,
  territoryPoints,
  territoryRemaining,
  traverseeBullDart,
  traverseeDartLabel,
  traverseeDistance,
  traverseeEffect,
  traverseeTargets,
  traverseeVolley,
  troisCouleursDone,
  troisCouleursLeads,
  troisCouleursObjective,
  troisCouleursObjectivesDone,
  troisCouleursProgress,
  troisCouleursSlot,
  typedTarget,
  zoneLock,
} from '../src/lib/darts.js'
import { GAMES, searchGames } from '../src/data/games.js'
import { RULES } from '../src/rules/index.js'

/** Une valeur atteignable d'un seul jet ? (S1-S20, D1-D20, T1-T20, 25, 50) */
const representable = (value) =>
  value === 0 ||
  value === 25 ||
  value === 50 ||
  (value >= 1 && value <= 20) ||
  (value % 3 === 0 && value >= 3 && value <= 60) ||
  (value % 2 === 0 && value >= 2 && value <= 40)

const newPlayer = (name = 'J') => ({
  name,
  marks: Object.fromEntries(CRICKET_TARGETS.map((target) => [target, 0])),
  score: 0,
})

describe('sorties en double', () => {
  const BOGEY = new Set([159, 162, 163, 165, 166, 168, 169])

  it('trouve une sortie valide pour tous les scores de 2 à 170, sauf les bogey numbers', () => {
    for (let score = 2; score <= 170; score++) {
      const path = checkout(score)

      if (BOGEY.has(score)) {
        assert.equal(path, null, `${score} ne devrait pas avoir de sortie`)
        continue
      }

      assert.ok(path, `aucune sortie trouvée pour ${score}`)
      assert.ok(path.length <= 3, `${score} : ${path.length} fléchettes`)

      const total = path.reduce((sum, dart) => sum + dart.value, 0)
      assert.equal(total, score, `${score} : la somme fait ${total}`)

      const last = path.at(-1)
      const doubleFinal =
        last.value === 50 || (last.value >= 2 && last.value <= 40 && last.value % 2 === 0)
      assert.ok(doubleFinal, `${score} : la sortie ne finit pas sur un double (${last.label})`)

      for (const dart of path) {
        assert.ok(representable(dart.value), `${score} : ${dart.label} n'est pas un jet réel`)
      }
    }
  })

  it('reconnaît exactement les bogey numbers', () => {
    const sansSortie = []
    for (let score = 2; score <= 170; score++) if (!checkout(score)) sansSortie.push(score)
    assert.deepEqual(sansSortie, [...BOGEY].sort((a, b) => a - b))
  })

  it('propose les sorties de référence', () => {
    const attendu = {
      170: 'T20 · T20 · Bull',
      167: 'T20 · T19 · Bull',
      164: 'T20 · T18 · Bull',
      161: 'T20 · T17 · Bull',
      160: 'T20 · T20 · D20',
      158: 'T20 · T20 · D19',
      110: 'T20 · Bull',
      101: 'T17 · Bull',
      100: 'T20 · D20',
      60: 'S20 · D20',
      50: 'Bull',
      40: 'D20',
      32: 'D16',
      3: 'S1 · D1',
      2: 'D1',
    }
    for (const [score, expected] of Object.entries(attendu)) {
      assert.equal(checkout(Number(score)).map((d) => d.label).join(' · '), expected, `score ${score}`)
    }
  })

  it('refuse les scores hors plage', () => {
    for (const score of [0, 1, 171, 180, -5, 1.5, null, undefined, NaN]) {
      assert.equal(checkout(score), null, `${score}`)
    }
  })
})

describe('sorties sans obligation de double', () => {
  // 163, 166 et 169 restent inatteignables même en 3 fléchettes sans contrainte.
  const IMPOSSIBLE = new Set([163, 166, 169])

  it('couvre tous les scores sauf 163, 166 et 169', () => {
    const sansSortie = []
    for (let score = 2; score <= 170; score++) {
      const path = checkout(score, { doubleOut: false })
      if (!path) {
        sansSortie.push(score)
        continue
      }
      assert.ok(path.length <= 3)
      assert.equal(
        path.reduce((sum, dart) => sum + dart.value, 0),
        score,
        `score ${score}`,
      )
    }
    assert.deepEqual(sansSortie, [...IMPOSSIBLE].sort((a, b) => a - b))
  })
})

describe('libellés de fléchettes', () => {
  it('nomme les jets correctement', () => {
    assert.equal(dartLabel(0), 'Manqué')
    assert.equal(dartLabel(20), 'S20')
    assert.equal(dartLabel(25), '25')
    assert.equal(dartLabel(50), 'Bull')
    assert.equal(dartLabel(60), 'T20')
    assert.equal(dartLabel(45), 'T15')
    assert.equal(dartLabel(40), 'D20')
    assert.equal(dartLabel(36), 'T12')
  })

  it('nomme la zone touchée, jamais la valeur — D18 n’est pas T12', () => {
    // Une même valeur se lit de plusieurs façons : c’est la zone qu’il faut
    // nommer, sinon l’écran annonce un triple que le joueur n’a pas lancé.
    assert.equal(dartValue(sectorDart(18, 2)), 36)
    assert.equal(dartLabel(dartValue(sectorDart(18, 2))), 'T12', 'la valeur, elle, se lit bien T12')
    assert.equal(dartZoneLabel(sectorDart(18, 2)), 'D18', 'mais le jet, lui, est un D18')
    assert.equal(dartZoneLabel(sectorDart(12, 3)), 'T12')
    assert.notEqual(dartZoneLabel(sectorDart(18, 2)), dartZoneLabel(sectorDart(12, 3)))

    assert.equal(dartZoneLabel(sectorDart(20)), 'S20')
    assert.equal(dartZoneLabel(bullDart(25)), '25')
    assert.equal(dartZoneLabel(bullDart(50)), 'Bull')
    assert.equal(dartZoneLabel(missDart()), 'Manqué')
  })
})

describe('cricket — marques', () => {
  it('ferme une cible en trois simples, sans marquer de points', () => {
    const joueur = newPlayer('A')
    const adversaire = newPlayer('B')

    applyCricketDart(joueur, 20, 1, [adversaire])
    applyCricketDart(joueur, 20, 1, [adversaire])
    const resultat = applyCricketDart(joueur, 20, 1, [adversaire])

    assert.equal(joueur.marks[20], 3)
    assert.equal(resultat.scored, 0)
    assert.equal(resultat.closed, true)
  })

  it('reporte les marques excédentaires en points', () => {
    const joueur = newPlayer('A')
    const adversaire = newPlayer('B')
    joueur.marks[20] = 2

    // 1 marque ferme, les 2 restantes valent 2 × 20 points
    const resultat = applyCricketDart(joueur, 20, 3, [adversaire])
    assert.equal(joueur.marks[20], 3)
    assert.equal(resultat.scored, 40)
  })

  it('ne marque pas de points si aucun adversaire n’est ouvert', () => {
    const joueur = newPlayer('A')
    const ferme = newPlayer('B')
    ferme.marks[20] = 3
    joueur.marks[20] = 3

    assert.equal(applyCricketDart(joueur, 20, 3, [ferme]).scored, 0)
  })

  it('marque dès qu’un seul adversaire reste ouvert', () => {
    const joueur = newPlayer('A')
    const ferme = newPlayer('B')
    const ouvert = newPlayer('C')
    ferme.marks[20] = 3
    joueur.marks[20] = 3

    assert.equal(applyCricketDart(joueur, 20, 1, [ferme, ouvert]).scored, 20)
  })

  it('gère le Bull : 25 pose 1 marque, 50 en pose 2', () => {
    const joueur = newPlayer('A')
    const adversaire = newPlayer('B')

    applyCricketDart(joueur, 'BULL', 2, [adversaire])
    assert.equal(joueur.marks.BULL, 2)
    applyCricketDart(joueur, 'BULL', 1, [adversaire])
    assert.equal(joueur.marks.BULL, 3)

    // Cible fermée : un bullseye (2 marques) vaut 50 points
    assert.equal(applyCricketDart(joueur, 'BULL', 2, [adversaire]).scored, 50)
  })

  it('détecte la fermeture complète', () => {
    const joueur = newPlayer('A')
    assert.equal(hasClosedAll(joueur), false)
    for (const target of CRICKET_TARGETS) joueur.marks[target] = 3
    assert.equal(hasClosedAll(joueur), true)
  })
})

describe('cricket cut-throat', () => {
  it('attribue les points aux adversaires encore ouverts', () => {
    const joueur = newPlayer('J')
    const ouvert = newPlayer('K')
    const ferme = newPlayer('L')
    joueur.marks[20] = 3
    ferme.marks[20] = 3

    const resultat = applyCutThroatDart(joueur, 20, 3, [ouvert, ferme])

    assert.equal(ouvert.score, 60, 'K doit recevoir 3 × 20 points')
    assert.equal(ferme.score, 0, 'L a fermé : rien pour lui')
    assert.equal(joueur.score, 0, 'J ne marque jamais en cut-throat')
    assert.equal(resultat.scored, 60)
  })

  it('répartit les points entre plusieurs adversaires ouverts', () => {
    const joueur = newPlayer('J')
    const k = newPlayer('K')
    const l = newPlayer('L')
    joueur.marks[19] = 3

    applyCutThroatDart(joueur, 19, 1, [k, l])

    assert.equal(k.score, 19)
    assert.equal(l.score, 19)
  })
})

describe('conquête des 4 territoires', () => {
  const newConqueror = (name = 'J') => ({
    name,
    territories: Object.fromEntries(TERRITORIES.map((territory) => [territory.id, 0])),
  })

  const conquer = (player, points = TERRITORY_GOAL) => {
    for (const territory of TERRITORIES) captureTerritory(player, territory.id, points)
    return player
  }

  it('partage les 20 numéros de la cible entre les quatre quartiers', () => {
    const numbers = TERRITORIES.flatMap((territory) => territory.numbers)

    assert.equal(numbers.length, 20)
    assert.deepEqual(
      [...numbers].sort((a, b) => a - b),
      Array.from({ length: 20 }, (_, index) => index + 1),
      'chaque numéro appartient à un quartier, et à un seul',
    )
  })

  it('range chaque numéro dans le bon quartier', () => {
    assert.equal(territoryOf(20).id, 'north')
    assert.equal(territoryOf(15).id, 'east')
    assert.equal(territoryOf(19).id, 'south')
    assert.equal(territoryOf(14).id, 'west')
    assert.equal(territoryOf(21), null)
  })

  it('cumule les points jusqu’à la validation du quartier', () => {
    const joueur = newConqueror()

    assert.equal(captureTerritory(joueur, 'north', 45).justValidated, false)
    const validation = captureTerritory(joueur, 'north', 15)

    assert.equal(validation.total, 60)
    assert.equal(validation.validated, true)
    assert.equal(validation.justValidated, true)

    // Les points au-delà de l'objectif sont conservés, sans nouvelle validation.
    const surplus = captureTerritory(joueur, 'north', 20)
    assert.equal(surplus.justValidated, false)
    assert.equal(territoryPoints(joueur, 'north'), 80)
    assert.equal(territoryRemaining(joueur, 'north'), 0)
  })

  it('signale le joker comme une validation dès qu’il fait passer l’objectif', () => {
    const joueur = newConqueror()
    captureTerritory(joueur, 'east', 30)

    const joker = captureTerritory(joueur, 'east', 25)
    assert.equal(joker.justValidated, true, '30 + 25 franchit les 50 points')
    assert.equal(territoriesValidated(joueur), 1)
  })

  it('respecte un objectif personnalisé', () => {
    const joueur = newConqueror()
    captureTerritory(joueur, 'south', 60, 75)

    assert.equal(territoriesValidated(joueur, 75), 0)
    assert.equal(territoriesValidated(joueur), 1, '60 points suffisent avec l’objectif par défaut')
  })

  it('ne conquiert la cible qu’avec les quatre quartiers', () => {
    const joueur = newConqueror()

    for (const territory of TERRITORIES.slice(0, 3)) {
      captureTerritory(joueur, territory.id, TERRITORY_GOAL)
    }
    assert.equal(territoriesValidated(joueur), 3)
    assert.equal(hasConqueredAll(joueur), false)

    captureTerritory(joueur, TERRITORIES[3].id, TERRITORY_GOAL)
    assert.equal(hasConqueredAll(joueur), true)
    assert.equal(hasConqueredAll(conquer(newConqueror(), 100), 75), true, 'l’objectif s’applique aux quatre')
  })
})

describe('le juste palier', () => {
  /** Toutes les valeurs atteignables d'un seul jet : 0, 1-20, 2-40 pairs, 3-60 multiples de 3, 25, 50. */
  const ONE_DART = [
    0,
    25,
    50,
    ...Array.from({ length: 20 }, (_, index) => index + 1),
    ...Array.from({ length: 20 }, (_, index) => (index + 1) * 2),
    ...Array.from({ length: 20 }, (_, index) => (index + 1) * 3),
  ]

  /** Totaux réalisables avec les trois fléchettes d'une volée. */
  const volleySums = () => {
    const sums = new Set()
    for (const first of ONE_DART)
      for (const second of ONE_DART)
        for (const third of ONE_DART) sums.add(first + second + third)
    return sums
  }

  it('enchaîne les cinq paliers sans trou ni recouvrement', () => {
    assert.equal(PALIERS.length, PALIER_ROUNDS)
    assert.equal(PALIERS[0].min, 15)
    assert.equal(PALIERS.at(-1).max, null, 'la dernière manche n’a pas de limite haute')

    PALIERS.forEach((palier, index) => {
      assert.equal(palier.round, index + 1)
      if (index === 0) return
      assert.equal(palier.min, PALIERS[index - 1].max + 1, `le palier ${palier.round} doit suivre le précédent`)
    })
  })

  it('atteint les bornes de chaque palier avec trois fléchettes', () => {
    const sums = volleySums()

    for (const palier of PALIERS) {
      const bornes = palier.max === null ? [palier.min] : [palier.min, palier.max]
      for (const borne of bornes) {
        assert.ok(sums.has(borne), `${borne} n’est pas réalisable en ${PALIER_DARTS} fléchettes`)
      }
    }
  })

  it('accorde les points pleins dans le palier', () => {
    for (const palier of PALIERS) {
      const dedans = [palier.min, palier.max === null ? 180 : palier.max].concat(
        palier.max === null ? [56, 100] : [palier.min + 1, palier.max - 1],
      )

      for (const total of dedans) {
        const grade = gradePalier(total, palier)
        assert.equal(grade.points, PALIER_EXACT_POINTS, `${total} dans le palier ${palier.round}`)
        assert.equal(grade.exact, true)
        assert.equal(grade.gap, 0)
        assert.equal(grade.direction, 'in')
      }
    }
  })

  it('console à un ou deux points du palier', () => {
    for (const palier of PALIERS) {
      for (const gap of [1, PALIER_NEAR_TOLERANCE]) {
        const dessous = gradePalier(palier.min - gap, palier)
        assert.equal(dessous.points, PALIER_NEAR_POINTS, `${palier.min - gap} vs palier ${palier.round}`)
        assert.equal(dessous.gap, gap)
        assert.equal(dessous.direction, 'under')

        if (palier.max !== null) {
          const dessus = gradePalier(palier.max + gap, palier)
          assert.equal(dessus.points, PALIER_NEAR_POINTS, `${palier.max + gap} vs palier ${palier.round}`)
          assert.equal(dessus.gap, gap)
          assert.equal(dessus.direction, 'over')
        }
      }
    }
  })

  it('ne marque rien au-delà de deux points d’écart', () => {
    for (const palier of PALIERS) {
      const tropBas = gradePalier(palier.min - PALIER_NEAR_TOLERANCE - 1, palier)
      assert.equal(tropBas.points, 0)
      assert.equal(tropBas.direction, 'under')

      if (palier.max !== null) {
        const tropHaut = gradePalier(palier.max + PALIER_NEAR_TOLERANCE + 1, palier)
        assert.equal(tropHaut.points, 0)
        assert.equal(tropHaut.direction, 'over')
      }
    }
  })

  it('annule d’office le palier dès qu’une fléchette est manquée', () => {
    for (const palier of PALIERS) {
      const dedans = gradePalier(palier.min, palier, true)
      assert.equal(dedans.points, 0, `${palier.min} dans le palier ${palier.round} mais manqué`)
      assert.equal(dedans.exact, false)
      assert.equal(dedans.missed, true)
      assert.equal(dedans.direction, 'missed')

      const presque = gradePalier(palier.min - 1, palier, true)
      assert.equal(presque.points, 0, 'pas de point de consolation avec une fléchette manquée')
    }

    const derniere = palierOf(PALIER_ROUNDS)
    assert.equal(gradePalier(180, derniere, true).points, 0, 'la manche sans limite haute non plus')

    assert.equal(gradePalier(palierOf(1).min, palierOf(1)).missed, false, 'sans manquée, rien ne change')
  })

  it('traite la dernière manche comme sans limite haute', () => {
    const derniere = palierOf(PALIER_ROUNDS)

    assert.equal(gradePalier(56, derniere).points, PALIER_EXACT_POINTS)
    assert.equal(gradePalier(180, derniere).points, PALIER_EXACT_POINTS)
    assert.equal(gradePalier(55, derniere).points, PALIER_NEAR_POINTS, 'à un point de la barre')
    assert.equal(gradePalier(53, derniere).points, 0)
  })

  it('résume chaque palier en trois mots', () => {
    assert.equal(palierLabel(palierOf(1)), '15 → 25')
    assert.equal(palierLabel(palierOf(3)), '36 → 45')
    assert.equal(palierLabel(palierOf(5)), 'plus de 55')
  })

  it('ramène une manche hors bornes sur un palier existant', () => {
    assert.equal(palierOf(0), PALIERS[0])
    assert.equal(palierOf(9), PALIERS.at(-1))
  })

  it('reconnaît l’appartenance au palier', () => {
    assert.equal(inPalier(25, palierOf(1)), true)
    assert.equal(inPalier(26, palierOf(1)), false)
    assert.equal(inPalier(180, palierOf(5)), true)
    assert.equal(inPalier(0, palierOf(1)), false)
  })
})

describe('le caméléon', () => {
  /** Le pourtour de la cible, dans l’ordre, en partant du 20. */
  const RING_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]

  it('alterne les deux couleurs de fond tout autour de la cible', () => {
    assert.equal(RING_ORDER.length, 20)
    assert.equal(new Set(RING_ORDER).size, 20, 'les vingt numéros, chacun une fois')
    assert.equal(segmentColor(RING_ORDER[0]), BLACK, 'le 20 est posé sur du noir')

    RING_ORDER.forEach((number, index) => {
      assert.equal(segmentColor(number), index % 2 === 0 ? BLACK : CREAM, `couleur du ${number}`)
    })
  })

  it('partage la cible en dix portions de chaque couleur', () => {
    const tous = Array.from({ length: 20 }, (_, index) => index + 1)
    const noires = tous.filter((number) => segmentColor(number) === BLACK)

    assert.equal(BLACK_SEGMENTS.length, 10)
    assert.deepEqual(noires, [...BLACK_SEGMENTS].sort((a, b) => a - b))
    assert.equal(tous.filter((number) => segmentColor(number) === CREAM).length, 10)
    assert.equal(segmentColor(21), CREAM, 'hors cible, aucun secteur noir')
  })

  it('déduit la séquence de la couleur de départ', () => {
    assert.deepEqual(cameleonSequence(BLACK), [BLACK, CREAM, BLACK])
    assert.deepEqual(cameleonSequence(CREAM), [CREAM, BLACK, CREAM])

    assert.equal(expectedColor(cameleonSequence(CREAM), 0), CREAM)
    assert.equal(expectedColor(cameleonSequence(CREAM), 1), BLACK)
    assert.equal(expectedColor(cameleonSequence(CREAM), 2), CREAM)
    assert.equal(expectedColor(cameleonSequence(CREAM), 3), null, 'trois fléchettes, pas quatre')
  })

  it('marque un point par portion dans la couleur attendue', () => {
    // Départ noir : 20 (noir), 1 (blanc), 18 (noir).
    const volee = gradeCameleonVolley([sectorDart(20), sectorDart(1), sectorDart(18)], BLACK)

    assert.equal(volee.points, 4, 'trois positions + le bonus d’alternance')
    assert.equal(volee.complete, true)
    assert.equal(volee.broken, false)
    assert.equal(volee.bonus, CAMELEON_SEQUENCE_BONUS)
    assert.equal(volee.jokers, 0)
    assert.deepEqual(
      volee.graded.map((dart) => dart.points),
      [CAMELEON_POSITION_POINTS, CAMELEON_POSITION_POINTS, CAMELEON_POSITION_POINTS],
    )
  })

  it('rompt la séquence sur une portion de la mauvaise couleur', () => {
    // Départ noir, mais le 1 est blanc : la position est manquée, le bonus perdu.
    const volee = gradeCameleonVolley([sectorDart(1), sectorDart(1), sectorDart(1)], BLACK)

    assert.equal(volee.points, CAMELEON_POSITION_POINTS, 'seule la deuxième position est tenue')
    assert.equal(volee.complete, false)
    assert.equal(volee.broken, true)
    assert.equal(volee.bonus, 0)
  })

  it('tient la position avec un joker bicolore, même à contretemps', () => {
    const sequence = cameleonSequence(BLACK)

    // Un triple sur un secteur blanc tient pourtant la première position, noire.
    const joker = gradeCameleonDart(sectorDart(1, 3), sequence, 0)
    assert.equal(joker.joker, true)
    assert.equal(joker.inColor, true)
    assert.equal(joker.points, CAMELEON_POSITION_POINTS + CAMELEON_JOKER_POINTS)

    for (const dart of [sectorDart(20, 2), sectorDart(19, 3), bullDart(25), bullDart(50)]) {
      assert.equal(gradeCameleonDart(dart, sequence, 1).joker, true, dartZoneLabel(dart))
    }

    const volee = gradeCameleonVolley([sectorDart(20, 2), bullDart(25), sectorDart(1, 3)], BLACK)
    assert.equal(volee.jokers, 3)
    assert.equal(volee.complete, true)
    assert.equal(volee.points, 3 * 3 + CAMELEON_SEQUENCE_BONUS, 'trois jokers et l’alternance')
  })

  it('ne marque rien sur une fléchette manquée', () => {
    // Départ noir : le 1 est blanc et le 18 est noir, les deux positions suivantes tiennent.
    const volee = gradeCameleonVolley([missDart(), sectorDart(1), sectorDart(18)], BLACK)

    assert.equal(volee.graded[0].points, 0)
    assert.equal(volee.graded[0].inColor, false)
    assert.equal(volee.points, 2, 'les deux positions suivantes tiennent toujours')
    assert.equal(volee.complete, false)
  })

  it('n’accorde le bonus qu’à une volée de trois fléchettes tenues', () => {
    const deux = gradeCameleonVolley([sectorDart(20), sectorDart(1)], BLACK)
    assert.equal(deux.points, 2)
    assert.equal(deux.complete, false)
    assert.equal(deux.bonus, 0)

    const vide = gradeCameleonVolley([], BLACK)
    assert.equal(vide.points, 0)
    assert.equal(vide.complete, false)
    assert.equal(vide.broken, false)
  })

  it('compte la volée en cours sans avancer le bonus', () => {
    const volee = gradeCameleonVolley([sectorDart(20)], BLACK)

    assert.equal(volee.points, CAMELEON_POSITION_POINTS)
    assert.equal(volee.complete, false, 'il reste deux fléchettes')
    assert.equal(volee.graded.length, CAMELEON_DARTS - 2)
  })

  it('nomme les fléchettes du pavé', () => {
    assert.equal(dartZoneLabel(sectorDart(20)), 'S20')
    assert.equal(dartZoneLabel(sectorDart(16, 2)), 'D16')
    assert.equal(dartZoneLabel(sectorDart(19, 3)), 'T19')
    assert.equal(dartZoneLabel(bullDart(25)), '25')
    assert.equal(dartZoneLabel(bullDart(50)), 'Bull')
    assert.equal(dartZoneLabel(missDart()), 'Manqué')

    // La valeur ne suffit pas à nommer un jet : D1 vaut 2, comme un simple 2.
    assert.equal(dartZoneLabel(sectorDart(1, 2)), 'D1')
    assert.equal(dartZoneLabel(sectorDart(3, 3)), 'T3')
    assert.equal(dartZoneLabel(sectorDart(6, 2)), 'D6')
  })
})

describe('la roulette-couleur', () => {
  /** Toutes les zones de la cible : chaque secteur en simple, double et triple, puis les centres. */
  const everyZone = () => [
    ...Array.from({ length: 20 }, (_, index) => sectorDart(index + 1)),
    ...Array.from({ length: 20 }, (_, index) => sectorDart(index + 1, 2)),
    ...Array.from({ length: 20 }, (_, index) => sectorDart(index + 1, 3)),
    bullDart(25),
    bullDart(50),
  ]

  /** Les portions de la cible : les vingt secteurs, en simple. */
  const everyPortion = () => Array.from({ length: 20 }, (_, index) => sectorDart(index + 1))

  it('se joue en cinq tours de trois fléchettes', () => {
    assert.equal(ROULETTE_ROUNDS, 5)
    assert.equal(ROULETTE_DARTS, 3)
  })

  it('donne une couleur du plateau à chaque zone de la cible', () => {
    for (const dart of everyZone()) {
      const color = dartColor(dart)
      assert.ok(ROULETTE_COLORS.includes(color), `${dartZoneLabel(dart)} n’a pas de couleur`)
    }
    assert.equal(ROULETTE_COLORS.length, new Set(ROULETTE_COLORS).size, 'quatre couleurs distinctes')
  })

  it('superpose les anneaux aux portions en couleur opposée', () => {
    for (const dart of everyPortion()) {
      assert.notEqual(
        ringColor(dart.number),
        segmentColor(dart.number),
        `l’anneau du ${dart.number} reprend la couleur de sa portion`,
      )
    }

    // Comme sur une cible réelle : le triple 20 est rouge, le triple 19 vert.
    assert.equal(dartColor(sectorDart(20, 3)), RED)
    assert.equal(dartColor(sectorDart(20, 2)), RED)
    assert.equal(dartColor(sectorDart(19, 3)), GREEN)
    assert.equal(dartColor(sectorDart(16, 2)), GREEN)
  })

  it('colore le centre comme la cible : bullseye rouge, bull extérieur vert', () => {
    assert.equal(dartColor(bullDart(50)), RED)
    assert.equal(dartColor(bullDart(25)), GREEN)
  })

  it('laisse une fléchette hors cible sans couleur, et sans pénalité', () => {
    assert.equal(dartColor(missDart()), null)
    assert.equal(dartValue(missDart()), 0)

    for (const color of ROULETTE_COLORS) {
      const grade = gradeRouletteDart(missDart(), color)
      assert.equal(grade.penalty, false, `un manqué ne peut pas être dans le ${color}`)
      assert.equal(grade.points, 0)
    }
  })

  it('donne la valeur faciale de chaque fléchette', () => {
    assert.equal(dartValue(sectorDart(20)), 20)
    assert.equal(dartValue(sectorDart(16, 2)), 32)
    assert.equal(dartValue(sectorDart(19, 3)), 57)
    assert.equal(dartValue(bullDart(25)), 25)
    assert.equal(dartValue(bullDart(50)), 50)
  })

  it('paie la valeur dans les couleurs autorisées, et la retire dans la couleur interdite', () => {
    // Le 5 est une portion crème : son anneau est donc vert.
    assert.equal(gradeRouletteDart(sectorDart(5), GREEN).points, 5)
    assert.equal(gradeRouletteDart(sectorDart(5, 3), GREEN).points, -15)
    assert.equal(gradeRouletteDart(sectorDart(5, 3), GREEN).penalty, true)

    assert.equal(gradeRouletteDart(sectorDart(20, 3), RED).points, -60)
    assert.equal(gradeRouletteDart(sectorDart(20, 3), GREEN).points, 60)
  })

  it('additionne une volée, pénalités comprises', () => {
    // Rouge interdit : le T20 (rouge) coûte 60, le S5 (crème) rapporte 5, le bullseye (rouge) coûte 50.
    const volley = gradeRouletteVolley([sectorDart(20, 3), sectorDart(5), bullDart(50)], RED)

    assert.equal(volley.points, -105)
    assert.equal(volley.penalties, 2)
    assert.equal(volley.penaltyPoints, 110)
    assert.equal(volley.clean, false)
    assert.deepEqual(
      volley.graded.map((dart) => dart.points),
      [-60, 5, -50],
    )
  })

  it('tient une volée propre pour un total positif', () => {
    // Rouge interdit : le S20 (noir) rapporte 20, le T19 (anneau vert) 57, le S5 (crème) 5.
    const volley = gradeRouletteVolley([sectorDart(20), sectorDart(19, 3), sectorDart(5)], RED)

    assert.equal(volley.points, 82)
    assert.equal(volley.penalties, 0)
    assert.equal(volley.penaltyPoints, 0)
    assert.equal(volley.clean, true)
  })

  it('laisse toutes les portions ouvertes quand le rouge ou le vert est interdit', () => {
    for (const color of [RED, GREEN]) {
      for (const dart of everyPortion()) {
        assert.equal(
          gradeRouletteDart(dart, color).penalty,
          false,
          `${dartZoneLabel(dart)} face au ${color}`,
        )
      }
    }
  })

  it('ferme la moitié des portions quand le noir ou le blanc est interdit', () => {
    const open = (color) =>
      everyPortion().filter((dart) => !gradeRouletteDart(dart, color).penalty)

    assert.equal(open(BLACK).length, 10)
    assert.equal(open(CREAM).length, 10)
    assert.deepEqual(
      open(BLACK).map((dart) => dart.number),
      segmentsIn(CREAM),
      'interdire le noir laisse exactement les portions crème',
    )
  })

  it('nomme les numéros de chaque portion', () => {
    assert.deepEqual(segmentsIn(BLACK), [...BLACK_SEGMENTS].sort((a, b) => a - b))
    assert.deepEqual(
      [...segmentsIn(BLACK), ...segmentsIn(CREAM)].sort((a, b) => a - b),
      Array.from({ length: 20 }, (_, index) => index + 1),
      'les deux portions se partagent les vingt numéros',
    )
  })
})

describe('le coffre-fort', () => {
  /** Toutes les zones de la cible : chaque secteur en simple, double et triple, puis les centres. */
  const everyZone = () => [
    ...Array.from({ length: 20 }, (_, index) => sectorDart(index + 1)),
    ...Array.from({ length: 20 }, (_, index) => sectorDart(index + 1, 2)),
    ...Array.from({ length: 20 }, (_, index) => sectorDart(index + 1, 3)),
    bullDart(25),
    bullDart(50),
  ]

  /** Générateur déterministe : les mêmes combinaisons à chaque exécution. */
  const lcg = (seed) => () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }

  it('compte de trois à dix serrures, et trois fléchettes par volée', () => {
    assert.equal(COFFRE_LOCKS_MIN, 3)
    assert.equal(COFFRE_LOCKS_MAX, 10)
    assert.equal(COFFRE_DARTS, 3)
  })

  it('nomme les serrures', () => {
    assert.equal(lockLabel(colorLock(BLACK)), 'Noir')
    assert.equal(lockLabel(colorLock(CREAM)), 'Blanc')
    assert.equal(lockLabel(colorLock(RED)), 'Rouge')
    assert.equal(lockLabel(colorLock(GREEN)), 'Vert')
    assert.equal(lockLabel(zoneLock(sectorDart(20))), 'S20')
    assert.equal(lockLabel(zoneLock(sectorDart(16, 2))), 'D16')
    assert.equal(lockLabel(zoneLock(sectorDart(20, 3))), 'T20')
    assert.equal(lockLabel(zoneLock(bullDart(50))), 'Bull')
    assert.equal(colorLabel(RED), 'Rouge')
  })

  it('ouvre une serrure de couleur avec n’importe quelle zone de cette couleur', () => {
    // Le 5 est une portion crème : son anneau est donc vert, comme le bull extérieur.
    assert.equal(lockMatches(colorLock(GREEN), sectorDart(5, 3)), true)
    assert.equal(lockMatches(colorLock(GREEN), bullDart(25)), true)
    assert.equal(lockMatches(colorLock(GREEN), sectorDart(5)), false)
    assert.equal(lockMatches(colorLock(RED), sectorDart(20, 3)), true, 'le triple 20 est rouge')
    assert.equal(lockMatches(colorLock(BLACK), sectorDart(20)), true, 'la portion du 20 est noire')
  })

  it('exige le jet exact sur une serrure de zone', () => {
    const lock = zoneLock(sectorDart(16, 2))

    assert.equal(lockMatches(lock, sectorDart(16, 2)), true)
    assert.equal(lockMatches(lock, sectorDart(16)), false, 'la portion ne suffit pas')
    assert.equal(lockMatches(lock, sectorDart(16, 3)), false)
    assert.equal(lockMatches(lock, sectorDart(8, 2)), false)

    // D1 et S2 ont la même valeur : la zone, elle, les distingue.
    assert.equal(sameDart(sectorDart(1, 2), sectorDart(2)), false)
    assert.equal(lockMatches(zoneLock(sectorDart(1, 2)), sectorDart(1, 2)), true)
    assert.equal(lockMatches(zoneLock(sectorDart(2)), sectorDart(1, 2)), false)
  })

  it('n’ouvre rien avec une fléchette manquée', () => {
    for (const lock of [colorLock(BLACK), zoneLock(sectorDart(20))]) {
      assert.equal(lockMatches(lock, missDart()), false, lockLabel(lock))
      assert.equal(openLock([lock], [false], missDart()), null)
    }
  })

  it('respecte l’ordre de la combinaison', () => {
    const combination = [colorLock(BLACK), zoneLock(sectorDart(20, 3)), colorLock(RED)]
    const open = [false, false, false]

    // Le T20 est rouge, mais il ne peut pas ouvrir la troisième serrure tant
    // que les deux premières sont fermées.
    assert.equal(openLock(combination, open, sectorDart(20, 3)), null)
    assert.deepEqual(openLock(combination, open, sectorDart(20)), { index: 0, lock: combination[0] })

    open[0] = true
    assert.deepEqual(openLock(combination, open, sectorDart(20, 3)), { index: 1, lock: combination[1] })
  })

  it('laisse le choix des serrures en désordre', () => {
    const combination = [colorLock(BLACK), zoneLock(sectorDart(20, 3)), colorLock(RED)]
    const open = [false, false, false]

    assert.equal(openLock(combination, open, sectorDart(20, 3), false).index, 1)
    assert.equal(
      openLock(combination, open, sectorDart(18, 2), false).index,
      2,
      'le double 18 est un anneau rouge : il ouvre la troisième serrure, plus loin dans la combinaison',
    )
    assert.equal(openLock(combination, open, sectorDart(3), false).index, 0, 'le 3 est une portion noire')
  })

  it('donne la priorité à la serrure de zone visée', () => {
    // En désordre, viser T20 ouvre le T20 — pas la serrure rouge où il est tombé.
    const combination = [colorLock(RED), zoneLock(sectorDart(20, 3))]

    assert.equal(openLock(combination, [false, false], sectorDart(20, 3), false).index, 1)
    assert.equal(openLock(combination, [false, true], sectorDart(20, 3), false).index, 0)
  })

  it('n’ouvre qu’une serrure par fléchette', () => {
    const combination = [colorLock(BLACK), colorLock(BLACK)]
    const open = [false, false]

    const opened = openLock(combination, open, sectorDart(20))
    open[opened.index] = true

    assert.equal(opened.index, 0)
    assert.equal(openedCount(open), 1, 'la seconde serrure noire reste fermée')
  })

  it('compte les serrures ouvertes et signale le coffre ouvert', () => {
    assert.equal(openedCount([true, false, true]), 2)
    assert.equal(safeOpened([true, false]), false)
    assert.equal(safeOpened([true, true]), true)
    assert.equal(safeOpened([]), false, 'une combinaison vide n’est pas un coffre ouvert')
  })

  it('liste les serrures à ouvrir', () => {
    const combination = [colorLock(BLACK), zoneLock(sectorDart(20)), colorLock(RED)]

    assert.deepEqual(targetLocks(combination, [true, false, false]), [combination[1]])
    assert.deepEqual(targetLocks(combination, [true, false, false], false), [
      combination[1],
      combination[2],
    ])
    assert.deepEqual(targetLocks(combination, [true, true, true]), [])
  })

  it('ne tient une combinaison pour prête que si chaque serrure est définie', () => {
    assert.equal(combinationComplete([colorLock(RED), zoneLock(sectorDart(20))]), true)
    assert.equal(combinationComplete([colorLock(RED), null]), false)
    assert.equal(combinationComplete([]), false)
  })

  it('tire des combinaisons jouables', () => {
    const random = lcg(20260929)
    const zones = everyZone()

    for (const count of [COFFRE_LOCKS_MIN, 5, COFFRE_LOCKS_MAX]) {
      const combination = drawCombination(count, random)

      assert.equal(combination.length, count)

      combination.forEach((lock, index) => {
        assert.ok(['color', 'zone'].includes(lock.kind), `nature de la serrure ${index + 1}`)
        assert.ok(
          zones.some((dart) => lockMatches(lock, dart)),
          `la serrure ${index + 1} (${lockLabel(lock)}) n’est ouvrable par aucun jet`,
        )
        if (index > 0) {
          assert.notEqual(lockLabel(lock), lockLabel(combination[index - 1]), 'deux serrures identiques d’affilée')
        }
      })
    }
  })

  it('ne tire que des serrures de la cible', () => {
    const random = lcg(7)

    for (let draw = 0; draw < 300; draw += 1) {
      const lock = drawLock(random)

      if (lock.kind === 'color') {
        assert.ok(ROULETTE_COLORS.includes(lock.color), `couleur inconnue : ${lock.color}`)
      } else {
        assert.equal(lockMatches(lock, lock.dart), true, 'une serrure de zone ne s’ouvre pas elle-même')
      }
    }
  })

  it('n’a que deux ordres de jeu', () => {
    assert.notEqual(IN_ORDER, ANY_ORDER)
  })
})

describe('le filtre du catalogue', () => {
  const catalogue = [
    {
      id: 'cameleon',
      name: 'Le Caméléon',
      tagline: 'Alternez les couleurs de la cible',
      description: 'La cible alterne deux couleurs de fond, noir et crème.',
      features: ['Anneaux jokers'],
    },
    {
      id: 'cricket',
      name: 'Cricket',
      tagline: 'Fermez, puis marquez',
      description: 'Trois marques par cible, du 20 au Bull.',
      features: ['Cut-throat'],
    },
  ]

  const names = (games) => games.map((game) => game.name)

  it('rend tout le catalogue sans filtre', () => {
    assert.deepEqual(names(searchGames(catalogue, '')), names(catalogue))
    assert.deepEqual(names(searchGames(catalogue, '   ')), names(catalogue), 'des espaces ne filtrent rien')
  })

  it('ignore la casse et les accents', () => {
    assert.deepEqual(names(searchGames(catalogue, 'cameleon')), ['Le Caméléon'])
    assert.deepEqual(names(searchGames(catalogue, 'CAMÉLÉON')), ['Le Caméléon'])
    assert.deepEqual(names(searchGames(catalogue, 'crème')), ['Le Caméléon'], 'un mot accentué de la description')
  })

  it('cherche dans le nom, l’accroche, la description et les atouts', () => {
    assert.deepEqual(names(searchGames(catalogue, 'marquez')), ['Cricket'], 'accroche')
    assert.deepEqual(names(searchGames(catalogue, 'marques')), ['Cricket'], 'description')
    assert.deepEqual(names(searchGames(catalogue, 'jokers')), ['Le Caméléon'], 'atout')
    assert.deepEqual(names(searchGames(catalogue, 'cameleon jokers')), ['Le Caméléon'], 'nom et atout')
  })

  it('exige tous les mots cherchés', () => {
    assert.deepEqual(names(searchGames(catalogue, 'cricket cible')), ['Cricket'])
    assert.deepEqual(names(searchGames(catalogue, 'cricket cameleon')), [])
  })

  it('ne cherche pas dans les champs absents', () => {
    assert.deepEqual(searchGames([{ name: 'X' }], 'undefined'), [], 'un champ manquant ne se lit pas « undefined »')
    assert.deepEqual(names(searchGames([{ name: 'X' }], 'x')), ['X'])
  })

  it('retrouve les jeux du catalogue réel', () => {
    const hrefs = (query) => searchGames(GAMES, query).map((game) => game.href)

    assert.deepEqual(hrefs('coffre'), ['/coffrefort.html'])
    assert.deepEqual(hrefs('arc-en-ciel'), ['/arcenciel.html'])
    assert.deepEqual(hrefs('cameleon'), ['/cameleon.html'], 'sans accent')
    assert.ok(hrefs('couleur').includes('/roulettecouleur.html'))
    assert.ok(hrefs('bullseye').includes('/conquete.html'), 'un mot de la description')
    assert.deepEqual(hrefs('chaud'), ['/chaudfroid.html'])
    assert.deepEqual(hrefs('froid'), ['/chaudfroid.html'], 'sans accent ni esperluette')
    assert.deepEqual(hrefs('pair'), ['/pairouimpair.html'])
    assert.deepEqual(hrefs('impair'), ['/pairouimpair.html'])
    assert.deepEqual(hrefs('echiquier'), ['/echiquier.html'])
    assert.deepEqual(hrefs('echiquier bicolore'), ['/echiquier.html'])
    assert.deepEqual(hrefs('traversee'), ['/traversee.html'])
    assert.deepEqual(hrefs('la traversee'), ['/traversee.html'], 'sans accent')
    assert.deepEqual(hrefs('entre-deux'), ['/entredeux.html'])
    assert.deepEqual(hrefs('entre deux'), ['/entredeux.html'], 'sans tiret')
    assert.deepEqual(hrefs('couloir'), ['/entredeux.html'], 'un mot de la description')
    assert.deepEqual(hrefs('shanghai'), ['/shanghai.html'])
    assert.deepEqual(hrefs('zzz'), [])
  })

  it('retrouve un mot élidé sans que l’apostrophe soit tapée', () => {
    const hrefs = (query) => searchGames(GAMES, query).map((game) => game.href)

    // L'apostrophe typographique, l'apostrophe droite et l'absence d'apostrophe
    // mènent aux mêmes jeux — deux, maintenant, parlent de l'adversaire.
    for (const query of ['l’adversaire', "l'adversaire", 'ladversaire']) {
      assert.ok(hrefs(query).includes('/roulettecouleur.html'), `« ${query} » trouve la Roulette-Couleur`)
      assert.ok(hrefs(query).includes('/sablier.html'), `« ${query} » trouve le Sablier`)
    }
  })
})

describe('les règles du catalogue', () => {
  it('chaque jeu disponible a ses règles détaillées', () => {
    for (const game of GAMES) {
      assert.equal(typeof RULES[game.id], 'function', `règles manquantes pour ${game.id}`)
    }
  })

  it('aucune règle orpheline', () => {
    const ids = new Set(GAMES.map((game) => game.id))
    assert.deepEqual(
      Object.keys(RULES).filter((id) => !ids.has(id)),
      [],
    )
  })
})

describe('arc-en-ciel', () => {
  const newPlayer = () => ({ name: 'J', sheet: { [CREAM]: [], [BLACK]: [] } })

  /** Coche une liste de chiffres, en vérifiant au passage que chacun passe. */
  const collect = (player, color, numbers, goal = ARC_GOAL) => {
    for (const number of numbers) {
      assert.equal(arcCollect(player, color, number, goal).ok, true, `${number} devait être cochable`)
    }
  }

  it('partage les vingt numéros de la cible entre les deux couleurs', () => {
    assert.equal(ARC_DARTS, 3)
    assert.equal(ARC_GOAL, 5)
    assert.deepEqual(ARC_GOALS, [3, 5, 7])
    assert.deepEqual(ARC_COLORS, [CREAM, BLACK], 'le blanc d’abord')

    const whites = arcNumbers(CREAM)
    const blacks = arcNumbers(BLACK)
    assert.equal(whites.length, 10)
    assert.equal(blacks.length, 10)
    assert.deepEqual(blacks, [2, 3, 7, 8, 10, 12, 13, 14, 18, 20], 'les noirs de la cible réelle')
    assert.deepEqual(whites, [1, 4, 5, 6, 9, 11, 15, 16, 17, 19])
    assert.deepEqual(
      [...whites, ...blacks].sort((a, b) => a - b),
      Array.from({ length: 20 }, (_, index) => index + 1),
      'les deux couleurs se partagent les vingt numéros',
    )
  })

  it('lit une fléchette : le numéro et sa couleur, l’anneau ne change rien', () => {
    const player = newPlayer()

    assert.deepEqual(gradeArcDart(sectorDart(20), player), {
      kind: 'number',
      color: BLACK,
      number: 20,
      status: 'new',
    })
    assert.deepEqual(gradeArcDart(sectorDart(4), player), {
      kind: 'number',
      color: CREAM,
      number: 4,
      status: 'new',
    })
    assert.equal(gradeArcDart(sectorDart(20, 3), player).status, 'new', 'un triple coche le même numéro')
    assert.equal(
      gradeArcDart(sectorDart(4, 2), player).color,
      CREAM,
      'un double garde la couleur de sa portion',
    )

    assert.deepEqual(gradeArcDart(bullDart(25), player), { kind: 'joker', slots: 1 })
    assert.deepEqual(gradeArcDart(bullDart(50), player), { kind: 'joker', slots: 2 })
    assert.deepEqual(gradeArcDart(missDart(), player), { kind: 'none' })
  })

  it('ne coche un chiffre qu’une fois, et jamais au-delà de l’objectif', () => {
    const player = newPlayer()

    assert.deepEqual(arcCollect(player, BLACK, 20), { ok: true, reason: 'ok' })
    assert.deepEqual(arcCollect(player, BLACK, 20), { ok: false, reason: 'taken' })
    assert.equal(arcCount(player, BLACK), 1)
    assert.equal(gradeArcDart(sectorDart(20), player).status, 'taken')

    collect(player, CREAM, [1, 4, 5, 6, 9])
    assert.equal(arcFull(player, CREAM), true)
    assert.equal(arcCount(player, CREAM), 5)
    assert.deepEqual(arcCollect(player, CREAM, 11), { ok: false, reason: 'full' })
    assert.equal(gradeArcDart(sectorDart(11), player).status, 'full', 'une couleur pleine ne prend plus rien')
    assert.equal(arcHas(player, CREAM, 11), false)
  })

  it('gagne avec cinq blancs et cinq noirs', () => {
    const player = newPlayer()

    collect(player, CREAM, [1, 4, 5, 6, 9])
    assert.equal(arcWon(player), false, 'une seule couleur ne suffit pas')

    collect(player, BLACK, [2, 3, 7, 8, 10])
    assert.equal(arcWon(player), true)
    assert.equal(arcTotal(player), 10)
  })

  it('tient compte de l’objectif choisi au lancement', () => {
    const player = newPlayer()

    collect(player, CREAM, [1, 4, 5], 3)
    collect(player, BLACK, [2, 3, 7], 3)
    assert.equal(arcWon(player, 3), true, 'trois chiffres par couleur suffisent à objectif 3')
    assert.equal(arcFull(player, CREAM, 3), true)
    assert.equal(arcFull(player, CREAM, ARC_GOAL), false, 'sans remplir la couleur pour autant')
    assert.equal(arcWon(player), false)
  })

  it('n’offre au joker que les chiffres encore libres', () => {
    const player = newPlayer()

    collect(player, CREAM, [1, 4, 5, 6, 9])
    collect(player, BLACK, [2, 3])

    const choices = arcJokers(player)
    assert.equal(choices.length, 1, 'la couleur complète sort du choix')
    assert.equal(choices[0].color, BLACK)
    assert.equal(choices[0].numbers.includes(2), false, 'un chiffre déjà coché ne se reprend pas')
    assert.equal(choices[0].numbers.includes(7), true)
    assert.equal(choices[0].numbers.length, 8)

    collect(player, BLACK, [7, 8, 10])
    assert.equal(arcWon(player), true)
    assert.deepEqual(arcJokers(player), [], 'plus rien à cocher une fois les deux couleurs réunies')
  })
})

describe('halve-it', () => {
  /** Générateur déterministe : les mêmes tirages à chaque exécution. */
  const lcg = (seed) => () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }

  const S = sectorDart
  const B = bullDart

  const manche = (target, exact = null) => ({ target, exact })
  const cible = (id) => challengeTarget(id)

  /** Les points d'une manche pour une volée donnée. */
  const points = (target, darts, exact = null) =>
    scoreHalveRound(manche(target, exact), { darts }).points

  /** Le verdict d'une manche pour une volée donnée. */
  const verdict = (target, darts, exact = null) => halveVerdict(manche(target, exact), darts)

  /** Une volée qui réussit chaque défi, et une qui le rate. */
  const REUSSITE = {
    threeColors: [S(20), S(19, 2), B(50)],
    sameColor: [S(20), S(18), S(2)],
    adjacent: [S(1), S(20), S(5)],
    line: [S(20), B(50), S(3)],
    hurdles: [S(19), S(16), S(11)],
    straight: [S(20), S(1), S(18)],
  }
  const ECHEC = {
    threeColors: [S(20), S(18), S(2)],
    sameColor: [S(20), S(18), S(5)],
    adjacent: [S(1), S(20), S(19)],
    line: [S(20), B(50), S(4)],
    hurdles: [S(16), S(19), S(11)],
    straight: [S(20), S(18), S(1)],
  }

  it('joue trois fléchettes par manche, de une à vingt manches', () => {
    assert.equal(HALVE_DARTS, 3)
    assert.equal(HALVE_ROUNDS_MIN, 1)
    assert.equal(HALVE_ROUNDS_MAX, 20)
  })

  it('reconstitue le pourtour de la cible depuis les quartiers de la Conquête', () => {
    assert.equal(RING_ORDER.length, 20)
    assert.equal(new Set(RING_ORDER).size, 20, 'chaque numéro une seule fois')
    assert.equal(RING_ORDER[0], 20, 'le pourtour part du 20')

    const quarters = TERRITORIES.flatMap((territory) => territory.numbers)
    const start = quarters.indexOf(20)
    assert.deepEqual(RING_ORDER, [...quarters.slice(start), ...quarters.slice(0, start)])
  })

  it('avance sur le pourtour, et trouve l’opposé dix secteurs plus loin', () => {
    assert.equal(ringStep(20, 1), 1)
    assert.equal(ringStep(5, 1), 20, 'le pourtour boucle')
    assert.equal(ringStep(19, 2), 16, 'les haies sautent un numéro')
    assert.equal(oppositeNumber(20), 3)
    assert.equal(oppositeNumber(1), 19)
    assert.equal(ringIndexOf(99), -1, 'un numéro qui n’est pas sur la cible')

    for (const number of RING_ORDER) {
      assert.notEqual(oppositeNumber(number), number)
      assert.equal(oppositeNumber(oppositeNumber(number)), number, 'l’opposé de l’opposé')
    }
  })

  it('range les 98 cibles en sections, sans doublon de libellé ni d’identifiant', () => {
    assert.equal(HALVE_TARGETS.length, 98)
    assert.deepEqual(
      HALVE_SECTIONS.map((section) => section.targets.length),
      [21, 21, 21, 20, 2, 4, 6, 3],
      'Numéros, Simples, Doubles, Triples, Anneaux libres, Couleurs, Défis, Libres',
    )

    const ids = HALVE_TARGETS.map(halveTargetId)
    const labels = HALVE_TARGETS.map(halveTargetLabel)
    assert.equal(new Set(ids).size, ids.length, 'chaque cible a son identifiant')
    assert.equal(new Set(labels).size, labels.length, 'chaque cible a son libellé')
    assert.equal(HALVE_CHALLENGES.length, 6)
  })

  it('joue la manche officielle en douze manches', () => {
    assert.equal(HALVE_OFFICIAL.length, 12)
    assert.deepEqual(HALVE_OFFICIAL.map(halveTargetLabel), [
      '20',
      'N’importe quel double',
      '19',
      'N’importe quel triple',
      '18',
      'Trois couleurs',
      '17',
      'Score exact',
      '16',
      'Même couleur',
      '15',
      'Bull',
    ])
  })

  it('compte la valeur faciale sur un numéro, et un seul anneau sur une cible d’anneau', () => {
    assert.equal(points(segmentTarget(20), [S(20), S(20, 2), S(20, 3)]), 120, 'simple, double et triple')
    assert.equal(points(segmentTarget(20), [S(20), S(19, 3), S(1)]), 20, 'un seul jet dans le 20')
    assert.equal(points(segmentTarget(20), [S(19), S(18), S(5)]), 0)

    assert.equal(points(ringTarget(20, 3), [S(20, 3), S(20, 2), S(20)]), 60, 'seul le triple')
    assert.equal(points(ringTarget(20, 2), [S(20, 3), S(20, 2), S(20)]), 40, 'seul le double')
    assert.equal(points(ringTarget(20, 1), [S(20, 3), S(20, 2), S(20)]), 20, 'seule la portion')

    assert.equal(points(bullTarget(), [B(25), S(20), B(50)]), 75, 'les deux centres comptent')
    assert.equal(points(bullRingTarget(50), [B(25), B(50), S(20)]), 50, 'le Bullseye seul')
    assert.equal(points(bullRingTarget(25), [B(25), B(50), S(20)]), 25, 'le Bull extérieur seul')
  })

  it('tient le Bullseye pour un double, et pour rien d’autre', () => {
    assert.equal(points(anyRingTarget(2), [S(10), S(10, 2), S(15, 2)]), 50, 'l’exemple des règles')
    assert.equal(points(anyRingTarget(2), [S(10), B(50), S(15)]), 50, 'le Bullseye est un double')
    assert.equal(points(anyRingTarget(2), [S(10), B(25), S(15)]), 0, 'le Bull extérieur n’en est pas un')
    assert.equal(points(anyRingTarget(3), [S(20, 3), S(7, 2), S(5, 3)]), 75)
    assert.equal(points(anyRingTarget(3), [S(20, 3), B(50), S(5)]), 60, 'le Bullseye n’est pas un triple')
  })

  it('ne retient d’une couleur que ses zones', () => {
    // Le triple 20 est rouge, le double 19 vert, la portion du 18 noire.
    assert.equal(points(colorTarget(RED), [S(20, 3), S(19, 2), S(18)]), 60)
    assert.equal(points(colorTarget(GREEN), [S(20, 3), S(19, 2), S(18)]), 38)
    assert.equal(points(colorTarget(BLACK), [S(20), S(19), S(18)]), 38, 'le 19 est une portion blanche')
    assert.equal(points(colorTarget(CREAM), [S(19), S(17), S(20)]), 36)

    assert.equal(points(colorTarget(RED), [S(20), B(50), S(18, 3)]), 104, 'le Bullseye est rouge')
    assert.equal(points(colorTarget(BLACK), [B(25), S(20), S(18)]), 38, 'le Bull extérieur est vert')
  })

  it('réussit ou perd chacun des six défis', () => {
    const reussis = { threeColors: 108, sameColor: 40, adjacent: 26, line: 73, hurdles: 46, straight: 39 }

    for (const id of HALVE_CHALLENGES) {
      assert.equal(points(cible(id), REUSSITE[id]), reussis[id], `${id} devait rapporter ses trois fléchettes`)
      assert.equal(verdict(cible(id), REUSSITE[id]), 'met', `${id} devait être réussi`)
      assert.equal(points(cible(id), ECHEC[id]), 0, `${id} devait être perdu`)
      assert.equal(verdict(cible(id), ECHEC[id]), 'failed', `${id} devait être perdu`)
    }
  })

  it('perd un défi dès qu’une fléchette sort de la cible', () => {
    for (const id of HALVE_CHALLENGES) {
      const ratee = [...REUSSITE[id].slice(0, 2), missDart()]
      assert.equal(points(cible(id), ratee), 0, `${id} ne survit pas à une fléchette hors cible`)
    }

    // Trois manqués n'ont aucune couleur — et tombent pourtant d'accord sur
    // « aucune ». C'est le garde explicite, pas le compte des couleurs, qui
    // les arrête.
    for (const id of ['threeColors', 'sameColor']) {
      assert.equal(verdict(cible(id), [missDart(), missDart(), missDart()]), 'failed')
    }

    // Le Bull n'a pas de numéro : il ne peut servir aucun défi de numéros.
    for (const id of ['adjacent', 'hurdles', 'straight']) {
      assert.equal(points(cible(id), [B(50), S(20), S(5)]), 0, `${id} refuse le centre`)
    }
    assert.equal(points(cible('adjacent'), [B(50), B(25), B(50)]), 0, 'trois centres ne font pas une suite')

    // Il est en revanche un rouge ou un vert comme un autre.
    assert.equal(points(cible('threeColors'), [S(20), S(19, 2), B(50)]), 108)
    assert.equal(points(cible('sameColor'), [B(25), B(25), B(25)]), 75, 'trois Bull extérieurs, tous verts')
  })

  it('fait courir les défis sur le pourtour, en bouclant', () => {
    assert.equal(points(cible('adjacent'), [S(12), S(5), S(20)]), 37, 'la suite enjambe le 20')
    assert.equal(points(cible('hurdles'), [S(12), S(20), S(18)]), 50, '12 → 20 → 18')
    assert.equal(points(cible('straight'), [S(12), S(5), S(20)]), 37, '12 → 5 → 20')

    // Les six ordres d'une même suite de trois.
    for (const darts of [
      [S(1), S(20), S(5)],
      [S(1), S(5), S(20)],
      [S(20), S(1), S(5)],
      [S(20), S(5), S(1)],
      [S(5), S(1), S(20)],
      [S(5), S(20), S(1)],
    ]) {
      assert.equal(points(cible('adjacent'), darts), 26, 'les trois mêmes numéros, dans n’importe quel ordre')
    }

    assert.equal(points(cible('adjacent'), [S(20), S(20), S(1)]), 0, 'un doublon n’est pas une suite')
    assert.equal(points(cible('line'), [B(50), B(50), S(3)]), 0, 'un premier jet au centre n’a pas d’opposé')
  })

  it('juge un défi en cours de volée, pas seulement à la troisième fléchette', () => {
    assert.equal(verdict(cible('threeColors'), [S(20)]), 'pending', 'rien n’est joué au premier jet')
    assert.equal(verdict(cible('threeColors'), [S(20), S(19, 2)]), 'pending', 'deux couleurs différentes')
    assert.equal(verdict(cible('threeColors'), [S(20), S(18)]), 'failed', 'deux fois la même couleur')
    assert.equal(verdict(cible('sameColor'), [S(20), S(18)]), 'pending')
    assert.equal(verdict(cible('sameColor'), [S(20), S(5)]), 'failed', 'noir puis blanc')
    assert.equal(verdict(cible('line'), [S(20)]), 'pending')
    assert.equal(verdict(cible('line'), [S(20), S(5)]), 'failed', 'la deuxième fléchette doit être le Bull')
    assert.equal(verdict(cible('straight'), [S(20)]), 'pending')
  })

  it('divise par deux, arrondi au supérieur', () => {
    assert.equal(halvedTotal(0), 0, 'un joueur tombé à zéro y reste')
    assert.equal(halvedTotal(1), 1)
    assert.equal(halvedTotal(2), 1)
    assert.equal(halvedTotal(25), 13)
    assert.equal(halvedTotal(100), 50)
    assert.equal(halvedTotal(101), 51, 'l’arrondi est au supérieur, pas à l’inférieur')
    assert.equal(halvedTotal(179), 90)

    assert.deepEqual(applyHalveRound(84, 20), { total: 104, halved: false })
    assert.deepEqual(applyHalveRound(84, 0), { total: 42, halved: true })
    assert.deepEqual(applyHalveRound(1, 0), { total: 1, halved: true })
  })

  it('atteint un total exact en trois fléchettes, et jamais autrement', () => {
    assert.equal(points(exactTarget(), [S(20, 3), S(20, 3), S(1)], 121), 121)
    assert.equal(points(exactTarget(), [S(20, 3), S(20, 3), S(2)], 121), 0, 'un point de trop')
    assert.equal(points(exactTarget(), [S(20, 3), S(20, 3), B(50)], 170), 170)

    assert.equal(verdict(exactTarget(), [S(20, 3), S(20, 3)], 121), 'pending', 'il reste une fléchette')
    assert.equal(verdict(exactTarget(), [S(20, 3), S(20, 3), S(20, 3)], 121), 'failed', 'le total est dépassé')
    assert.equal(verdict(exactTarget(), [S(20, 3), S(20, 3)], 100), 'failed', 'dépassé avant la troisième')
  })

  it('ne tire au sort que des totaux réalisables en trois fléchettes', () => {
    assert.equal(HALVE_EXACT_POOL.length, 127)
    assert.equal(HALVE_EXACT_POOL[0], 41)
    assert.equal(HALVE_EXACT_POOL.at(-1), 170)
    assert.ok(HALVE_EXACT_POOL.includes(121), 'les grosses cibles sont du tirage')

    for (const impossible of [163, 166, 169]) {
      assert.equal(HALVE_EXACT_POOL.includes(impossible), false, `${impossible} est hors d’atteinte`)
    }
    for (const score of HALVE_EXACT_POOL) {
      assert.notEqual(checkout(score, { doubleOut: false }), null, `${score} doit être atteignable`)
    }

    const random = lcg(7)
    for (let draw = 0; draw < 20; draw += 1) {
      const score = drawExactTotal(random)
      assert.ok(HALVE_EXACT_POOL.includes(score), `${score} sort du pool`)
    }

    const rounds = scheduleHalveRounds(HALVE_OFFICIAL, lcg(3))
    assert.equal(rounds.length, 12)
    assert.equal(rounds[7].target.kind, 'exact')
    assert.ok(HALVE_EXACT_POOL.includes(rounds[7].exact), 'la manche 8 reçoit son total au lancement')
    assert.equal(rounds[0].exact, null, 'les autres manches n’en portent pas')
    assert.deepEqual(
      scheduleHalveRounds(HALVE_OFFICIAL, lcg(3)).map((round) => round.exact),
      rounds.map((round) => round.exact),
      'le même tirage rend les mêmes manches',
    )
  })

  it('laisse une manche libre tout compter, et une manche saisie se taper', () => {
    assert.equal(points(openTarget(), [S(20), S(1), missDart()]), 21)
    assert.equal(verdict(openTarget(), [S(20)]), 'met')
    assert.equal(points(openTarget(), [missDart(), missDart(), missDart()]), 0, 'trois manqués ne rapportent rien')
    assert.equal(verdict(openTarget(), [missDart(), missDart(), missDart()]), 'failed')

    const saisi = (value) => scoreHalveRound(manche(typedTarget()), { points: value })
    assert.deepEqual(saisi(40), { points: 40, status: 'met', graded: [] })
    assert.deepEqual(saisi(0), { points: 0, status: 'failed', graded: [] }, 'zéro est une manche perdue')
    assert.equal(saisi(999).points, HALVE_TYPED_MAX, 'on ne dépasse pas trois fléchettes')
    assert.equal(saisi(-5).points, 0)
    assert.equal(saisi(null).points, 0)
  })

  it('décrit chaque cible du catalogue, et aucune ne plante', () => {
    const manques = [missDart(), missDart(), missDart()]

    for (const target of HALVE_TARGETS) {
      assert.equal(isHalveTarget(target), true, `${halveTargetId(target)} doit être jouable`)
      assert.deepEqual(cleanTarget(target), target, 'nettoyer une cible la laisse telle quelle')
      assert.deepEqual(JSON.parse(JSON.stringify(target)), target, 'une cible survit à l’annulation')
      assert.ok(halveTargetLabel(target).length > 0)
      assert.ok(halveTargetHint(target).length > 0)
      assert.ok(halveTargetShort(target).length > 0)

      assert.equal(points(target, manques), 0, `${halveTargetLabel(target)} ne marque rien sur trois manqués`)
    }
  })

  it('relit une variante du stockage en la nettoyant', () => {
    assert.equal(normalizeVariant(null), null)
    assert.equal(normalizeVariant({ targets: [] }), null)
    assert.equal(normalizeVariant({ targets: [{ kind: 'bogus' }, { kind: 'color', color: 'purple' }] }), null)

    const variante = normalizeVariant({
      name: '  La courte  ',
      targets: [
        segmentTarget(20),
        { kind: 'ring', number: 5, factor: 9 },
        cible('line'),
        { kind: 'segment', number: 20, exact: 160 },
      ],
    })
    assert.equal(variante.name, 'La courte')
    assert.equal(variante.v, 1)
    assert.deepEqual(variante.targets, [segmentTarget(20), cible('line'), segmentTarget(20)])
    assert.deepEqual(Object.keys(variante.targets[2]), ['kind', 'number'], 'aucune valeur tirée ne survit')

    const longue = { name: 'X', targets: Array.from({ length: 30 }, () => segmentTarget(20)) }
    assert.equal(normalizeVariant(longue).targets.length, HALVE_ROUNDS_MAX)
  })
})

describe('l’onde de choc', () => {
  const T20 = () => sectorDart(20, 3)
  const S1 = () => sectorDart(1)
  const bull = (value = 50) => bullDart(value)

  it('n’ouvre l’onde que sur le Bull, lancé en tête de volée', () => {
    assert.equal(ondeTrigger(bull(25)), true, 'le Bull extérieur est un Bull')
    assert.equal(ondeTrigger(bull(50)), true, 'le Bullseye aussi')
    assert.equal(ondeTrigger(T20()), false, 'un triple 20 n’est pas le centre')
    assert.equal(ondeTrigger(missDart()), false)
    assert.equal(ondeTrigger(undefined), false, 'aucun jet ne déclenche rien')

    assert.equal(ondeActive([bull(50)], 1), true)
    assert.equal(ondeActive([bull(25)], 2), true)
    assert.equal(ondeActive([bull(50)], 0), false, 'la première fléchette ne profite pas de sa propre onde')
    assert.equal(ondeActive([missDart()], 1), false, 'un Bull raté n’ouvre rien')
    assert.equal(ondeActive([T20()], 1), false, 'un 180 ne remplace pas le Bull')
    assert.equal(ondeActive([S1(), bull(50)], 2), false, 'un Bull en deuxième position ne relance rien')
    assert.equal(ondeActive([bull(50)], 3), false, 'hors volée')
  })

  it('paie la première fléchette au tarif facial, les deux suivantes au double', () => {
    assert.equal(ondePoints([bull(50), T20(), T20()], 0), 50, 'le Bullseye ouvre l’onde sans en profiter')
    assert.equal(ondePoints([bull(50), T20(), T20()], 1), 120)
    assert.equal(ondePoints([bull(50), T20(), T20()], 2), 120)
    assert.equal(ondePoints([bull(25), S1(), S1()], 1), 2, 'un simple 1 doublé vaut 2')
    assert.equal(ondePoints([T20(), bull(50), T20()], 1), 50, 'sans onde, tout compte normalement')
    assert.equal(ondePoints([bull(50), missDart(), T20()], 1), 0, 'un manqué reste un manqué, même doublé')
  })

  it('évalue une volée complète, onde comprise', () => {
    const onde = gradeOndeVolley([bull(50), T20(), T20()], 20)

    assert.equal(onde.points, 290, '50 + 120 + 120 : la volée parfaite')
    assert.equal(onde.volley, 290)
    assert.equal(onde.total, 310, 'les points du joueur une fois la volée acquise')
    assert.equal(onde.onde, true)
    assert.equal(onde.thrown, 3)
    assert.equal(onde.complete, true)
    assert.deepEqual(
      onde.graded.map((entry) => entry.onde),
      [false, true, true],
      'la première fléchette ouvre l’onde, les deux autres la subissent',
    )
    assert.deepEqual(
      onde.graded.map((entry) => entry.points),
      [50, 120, 120],
    )
  })

  it('laisse la volée au tarif normal quand le Bull est raté', () => {
    const ratee = gradeOndeVolley([T20(), T20(), T20()])

    assert.equal(ratee.onde, false)
    assert.equal(ratee.points, 180, 'un 180 reste un 180')
    assert.deepEqual(
      ratee.graded.map((entry) => entry.onde),
      [false, false, false],
    )
  })

  it('suit la volée en cours, sans jamais la dépasser', () => {
    const partielle = gradeOndeVolley([bull(25)], 100)

    assert.equal(partielle.points, 25, 'le Bull extérieur vaut ses 25 points, sans bonus')
    assert.equal(partielle.total, 125)
    assert.equal(partielle.complete, false)
    assert.equal(partielle.thrown, 1)

    const vide = gradeOndeVolley()
    assert.equal(vide.points, 0)
    assert.equal(vide.onde, false, 'une volée vide n’a pas d’onde')
    assert.equal(vide.complete, false)

    // Les objets de fléchette survivent à l'annulation, onde comprise.
    assert.deepEqual(JSON.parse(JSON.stringify(partielle.darts)), [bull(25)])
  })

  it('projette ce qu’un jet rapporterait à la position courante', () => {
    const premier = ondeProjection([], T20())
    assert.equal(premier.base, 60)
    assert.equal(premier.points, 60, 'en tête de volée, le triple 20 compte simple')
    assert.equal(premier.onde, false)
    assert.equal(premier.trigger, false)
    assert.equal(premier.critical, true, 'c’est la fléchette qui doit viser le Bull')

    const bullseye = ondeProjection([], bull(50))
    assert.equal(bullseye.trigger, true)
    assert.equal(bullseye.points, 50, 'le Bullseye ouvre l’onde et vaut 50')

    const sousOnde = ondeProjection([bull(50)], sectorDart(20, 2))
    assert.equal(sousOnde.base, 40)
    assert.equal(sousOnde.points, 80, 'un D20 doublé vaut 80')
    assert.equal(sousOnde.onde, true)
    assert.equal(sousOnde.multiplier, ONDE_MULTIPLIER)
    assert.equal(sousOnde.critical, false)

    const sansOnde = ondeProjection([missDart()], T20())
    assert.equal(sansOnde.points, 60, 'sans onde, le tarif facial')
    assert.deepEqual(sansOnde, {
      points: 60,
      base: 60,
      onde: false,
      multiplier: 1,
      trigger: false,
      critical: false,
    })

    const horsCible = ondeProjection([], missDart())
    assert.equal(horsCible.points, 0)
    assert.equal(horsCible.trigger, false, 'un manqué n’ouvre jamais l’onde')
  })

  it('propose un objectif de 150 points par défaut', () => {
    assert.equal(ONDE_TARGET, 150)
    assert.ok(ONDE_TARGETS.includes(ONDE_TARGET), 'l’objectif par défaut est proposé au lancement')
    assert.equal(ONDE_DARTS, 3)
    assert.equal(ONDE_MULTIPLIER, 2)
  })
})

describe('le sablier rouge & vert', () => {
  /** Les deux camps d'un duel, à leur réservoir de départ. */
  const duel = () => [
    { name: 'A', reservoir: SABLIER_START },
    { name: 'B', reservoir: SABLIER_START },
  ]

  /** Le triple 20 : numéro noir, donc anneau rouge. */
  const T20 = () => sectorDart(20, 3)

  /** Le double 16 : numéro crème, donc anneau vert. */
  const D16 = () => sectorDart(16, 2)

  it('part d’un réservoir de dix points et vise vingt, en trois fléchettes', () => {
    assert.equal(SABLIER_START, 10)
    assert.equal(SABLIER_GOAL, 20)
    assert.equal(SABLIER_START * 2, SABLIER_GOAL, 'le but est deux fois le réservoir de départ')
    assert.equal(SABLIER_DARTS, 3)
  })

  it('n’a aucun effet sur les portions, noires ou blanches, ni hors cible', () => {
    const none = { kind: 'none', gain: 0, take: 0 }

    for (const number of [20, 1, 16, 19]) {
      assert.deepEqual(sablierEffect(sectorDart(number)), none, `portion du ${number}`)
    }
    assert.deepEqual(sablierEffect(missDart()), none)
    assert.deepEqual(sablierEffect(undefined), none, 'aucun jet ne fait rien')

    // Et sur les deux réservoirs, une portion ne bouge rien du tout.
    const [you, other] = duel()
    applySablierDart(you, other, sectorDart(20))
    assert.equal(you.reservoir, SABLIER_START)
    assert.equal(other.reservoir, SABLIER_START)
  })

  it('rend un point à l’anneau rouge et en prend un à l’adversaire', () => {
    // Les anneaux rouges sont ceux des numéros noirs de la cible.
    for (const number of segmentsIn(BLACK)) {
      assert.equal(sablierEffect(sectorDart(number, 2)).kind, 'red', `double ${number}`)
      assert.equal(sablierEffect(sectorDart(number, 3)).kind, 'red', `triple ${number}`)
    }

    const [you, other] = duel()
    applySablierDart(you, other, T20())
    assert.equal(you.reservoir, 11, '+1 au tireur')
    assert.equal(other.reservoir, 9, '−1 à l’adversaire')
  })

  it('rend deux points à l’anneau vert sans rien retirer', () => {
    // Les anneaux verts sont ceux des numéros crème de la cible.
    for (const number of segmentsIn(CREAM)) {
      assert.equal(sablierEffect(sectorDart(number, 2)).kind, 'green', `double ${number}`)
      assert.equal(sablierEffect(sectorDart(number, 3)).kind, 'green', `triple ${number}`)
    }

    const [you, other] = duel()
    applySablierDart(you, other, D16())
    assert.equal(you.reservoir, 12, '+2 au tireur')
    assert.equal(other.reservoir, SABLIER_START, 'le vert ne prend rien')
  })

  it('vole trois points au Bull, des deux côtés du centre', () => {
    for (const value of [25, 50]) {
      assert.deepEqual(sablierEffect(bullDart(value)), { kind: 'bull', gain: 0, take: 3 })
    }

    const [you, other] = duel()
    applySablierDart(you, other, bullDart(50))
    assert.equal(you.reservoir, SABLIER_START, 'le Bull ne remplit pas le tireur')
    assert.equal(other.reservoir, 7, 'il ne prend qu’à l’adversaire')
  })

  it('peut vider un réservoir quand aucun anneau ne le pourrait', () => {
    const [you, other] = duel()
    let finish = null

    // Quatre Bulls depuis dix points : le tireur n'a pas bougé d'un point,
    // et le réservoir d'en face est à sec.
    for (let index = 0; index < 4; index += 1) {
      finish = applySablierDart(you, other, bullDart(25)).finish
    }

    assert.equal(finish, 'empty', 'le quatrième Bull vide le réservoir de dix points')
    assert.equal(other.reservoir, 0)
    assert.equal(you.reservoir, SABLIER_START, 'la victoire par le zéro ne remplit pas le sablier du vainqueur')
  })

  it('conclut à vingt points ou réservoir vidé', () => {
    const [you, other] = duel()
    you.reservoir = SABLIER_GOAL - 1
    assert.equal(applySablierDart(you, other, T20()).finish, 'goal')
    assert.equal(you.reservoir, SABLIER_GOAL)

    const [a, b] = duel()
    b.reservoir = 3
    assert.equal(applySablierDart(a, b, bullDart(25)).finish, 'empty', 'un Bull vide un réservoir de trois')
    assert.equal(b.reservoir, 0)

    const [c, d] = duel()
    d.reservoir = 1
    assert.equal(applySablierDart(c, d, D16()).finish, null, 'le vert laisse le réservoir d’en face tranquille')
    assert.equal(applySablierDart(c, d, T20()).finish, 'empty')
    assert.equal(d.reservoir, 0, 'jamais sous zéro')
  })

  it('donne la priorité au but quand le même jet remplit et vide', () => {
    const [you, other] = duel()
    you.reservoir = 19
    other.reservoir = 1

    const { finish } = applySablierDart(you, other, T20())
    assert.equal(finish, 'goal', 'le but garde la priorité pour le récit de fin')
    assert.equal(you.reservoir, SABLIER_GOAL)
    assert.equal(other.reservoir, 0)
  })

  it('borne les réservoirs à leurs deux bords', () => {
    assert.equal(sablierLevel(-2), 0)
    assert.equal(sablierLevel(25), SABLIER_GOAL)
    assert.equal(sablierLevel(13), 13)

    // Un jet qui dépasse le but s’arrête dessus, même s’il ne conclut qu’au tour suivant.
    const [you, other] = duel()
    you.reservoir = 19
    applySablierDart(you, other, D16())
    assert.equal(you.reservoir, SABLIER_GOAL, '19 + 2 ne fait pas 21')
  })

  it('projette la fléchette qui conclurait le duel', () => {
    const [you, other] = duel()
    assert.deepEqual(sablierProjection(you, other, T20()), {
      effect: { kind: 'red', gain: 1, take: 1 },
      gain: 1,
      take: 1,
      you: 11,
      other: 9,
      win: false,
    })

    you.reservoir = 19
    assert.equal(sablierProjection(you, other, T20()).win, true, 'à 19, un anneau rouge conclut')
    assert.equal(sablierProjection(you, other, D16()).win, true, 'un anneau vert aussi')
    assert.equal(sablierProjection(you, other, sectorDart(15)).win, false, 'une portion ne conclut jamais')

    you.reservoir = 18
    assert.equal(sablierProjection(you, other, T20()).win, false, '19 + 1 ne suffit plus')
    assert.equal(sablierProjection(you, other, D16()).win, true, '+2 remplit à 20')

    you.reservoir = 17
    assert.equal(sablierProjection(you, other, D16()).win, false, '18, pas encore')
    assert.equal(
      sablierProjection(you, other, bullDart(25)).win,
      false,
      'le Bull ne remplit pas le tireur : à 17, il ne conclut pas',
    )

    other.reservoir = 3
    assert.equal(sablierProjection(you, other, bullDart(50)).win, true, 'le Bull vide un réservoir de trois')
    assert.equal(sablierProjection(you, other, T20()).win, false, 'un anneau rouge n’en prend qu’un')

    other.reservoir = 1
    assert.equal(sablierProjection(you, other, T20()).win, true, 'à 1, un anneau rouge vide')
  })
})

describe('le domino des couleurs', () => {
  /** La portion du 20 : noire. */
  const S20 = () => sectorDart(20)
  /** La portion du 15 : blanche. */
  const S15 = () => sectorDart(15)
  /** Le triple 20 : anneau rouge, comme sur la cible. */
  const T20 = () => sectorDart(20, 3)
  /** Le double 16 : anneau vert. */
  const D16 = () => sectorDart(16, 2)

  it('se joue en cinq volées de trois fléchettes', () => {
    assert.equal(DOMINO_ROUNDS, 5)
    assert.equal(DOMINO_DARTS, 3)
    assert.equal(DOMINO_TRANSITION_POINTS, 5)
    assert.equal(DOMINO_TOUR_POINTS, 20)
  })

  it('lit la couleur d’une fléchette, anneaux et centre compris', () => {
    assert.equal(dominoVerdict(S20(), null).color, BLACK)
    assert.equal(dominoVerdict(S15(), null).color, CREAM)
    assert.equal(dominoVerdict(T20(), null).color, RED, 'un numéro noir porte un anneau rouge')
    assert.equal(dominoVerdict(D16(), null).color, GREEN, 'un numéro blanc porte un anneau vert')
    assert.equal(dominoVerdict(bullDart(50), null).color, RED)
    assert.equal(dominoVerdict(bullDart(25), null).color, GREEN)
    assert.equal(dominoVerdict(missDart(), null).color, null, 'hors cible, aucune couleur')
  })

  it('ouvre la chaîne sans marquer, puis paie chaque transition', () => {
    const ouverture = dominoVerdict(T20(), null)
    assert.equal(ouverture.kind, 'opening')
    assert.equal(ouverture.points, 0, 'le jet de départ n’est pas une transition')

    const transition = dominoVerdict(S20(), RED)
    assert.equal(transition.kind, 'transition')
    assert.equal(transition.points, DOMINO_TRANSITION_POINTS)

    const redoublee = dominoVerdict(S20(), BLACK)
    assert.equal(redoublee.kind, 'same')
    assert.equal(redoublee.points, 0, 'même couleur, rien à marquer')

    const manquee = dominoVerdict(missDart(), BLACK)
    assert.equal(manquee.kind, 'miss')
    assert.equal(manquee.points, 0)

    // Un manqué n'a pas de couleur : la chaîne reste sur la précédente, et le
    // jet suivant doit toujours l'éviter.
    assert.equal(dominoVerdict(S20(), CREAM).kind, 'transition', 'le manqué n’a pas changé la couleur précédente')
  })

  it('réunit les quatre couleurs et remet le tour à zéro', () => {
    let lap = dominoLap([], BLACK)
    assert.deepEqual(lap, { seen: [BLACK], bonus: 0 })

    lap = dominoLap(lap.seen, CREAM)
    assert.deepEqual(lap, { seen: [BLACK, CREAM], bonus: 0 })

    lap = dominoLap(lap.seen, CREAM)
    assert.deepEqual(lap.seen, [BLACK, CREAM], 'une couleur déjà vue n’avance à rien')

    lap = dominoLap(lap.seen, RED)
    assert.equal(lap.bonus, 0, 'trois couleurs ne suffisent pas')

    lap = dominoLap(lap.seen, GREEN)
    assert.equal(lap.bonus, DOMINO_TOUR_POINTS, 'la quatrième complète le tour')
    assert.deepEqual(lap.seen, [], 'et le compte des couleurs repart de zéro')
  })

  it('recompte un tour complet chaque fois que la chaîne refait le tour', () => {
    // Une chaîne qui tourne : noir, blanc, rouge, vert, et on recommence.
    let seen = []
    let previous = null
    let points = 0
    let bonus = 0

    for (const dart of [S20(), S15(), T20(), D16(), S20(), S15(), T20(), D16()]) {
      const verdict = dominoVerdict(dart, previous)
      previous = verdict.color
      points += verdict.points

      const lap = dominoLap(seen, verdict.color)
      seen = lap.seen
      bonus += lap.bonus
    }

    assert.equal(points, 7 * DOMINO_TRANSITION_POINTS, 'sept transitions sur huit fléchettes')
    assert.equal(bonus, 2 * DOMINO_TOUR_POINTS, 'deux tours complets, un toutes les quatre couleurs')
  })
})

describe('le grand chelem', () => {
  const S20 = () => sectorDart(20)
  const D20 = () => sectorDart(20, 2)
  const T20 = () => sectorDart(20, 3)
  const S1 = () => sectorDart(1)
  const D16 = () => sectorDart(16, 2)
  const T19 = () => sectorDart(19, 3)
  const B25 = () => bullDart(25)
  const B50 = () => bullDart(50)
  const miss = () => missDart()

  it('définit cinq objectifs dans l’ordre et trois fléchettes par tour', () => {
    assert.equal(GRAND_CHELEM_DARTS, 3)
    assert.equal(GRAND_CHELEM_OBJECTIVES.length, 5)
    assert.deepEqual(
      GRAND_CHELEM_OBJECTIVES.map((o) => o.id),
      ['black', 'white', 'bull', 'double', 'triple'],
    )
  })

  it('valide l’objectif 1 : 1 chiffre noir', () => {
    // Les 10 numéros noirs en simple, double ou triple
    assert.equal(grandChelemMatches('black', S20()), true)
    assert.equal(grandChelemMatches('black', D20()), true)
    assert.equal(grandChelemMatches('black', T20()), true)
    assert.equal(grandChelemMatches('black', sectorDart(18)), true)
    assert.equal(grandChelemMatches('black', sectorDart(2)), true)

    // Les numéros blancs ne valident pas
    assert.equal(grandChelemMatches('black', S1()), false)
    assert.equal(grandChelemMatches('black', D16()), false)
    assert.equal(grandChelemMatches('black', T19()), false)

    // Le centre et le tir manqué ne valident pas
    assert.equal(grandChelemMatches('black', B25()), false)
    assert.equal(grandChelemMatches('black', B50()), false)
    assert.equal(grandChelemMatches('black', miss()), false)
  })

  it('valide l’objectif 2 : 1 chiffre blanc', () => {
    // Les numéros blancs en simple, double ou triple
    assert.equal(grandChelemMatches('white', S1()), true)
    assert.equal(grandChelemMatches('white', D16()), true)
    assert.equal(grandChelemMatches('white', T19()), true)
    assert.equal(grandChelemMatches('white', sectorDart(5)), true)

    // Les numéros noirs ne valident pas
    assert.equal(grandChelemMatches('white', S20()), false)
    assert.equal(grandChelemMatches('white', D20()), false)
    assert.equal(grandChelemMatches('white', sectorDart(13)), false)

    // Le centre et le tir manqué ne valident pas
    assert.equal(grandChelemMatches('white', B25()), false)
    assert.equal(grandChelemMatches('white', B50()), false)
    assert.equal(grandChelemMatches('white', miss()), false)
  })

  it('valide l’objectif 3 : le bull (25 ou 50)', () => {
    assert.equal(grandChelemMatches('bull', B25()), true)
    assert.equal(grandChelemMatches('bull', B50()), true)

    assert.equal(grandChelemMatches('bull', S20()), false)
    assert.equal(grandChelemMatches('bull', D20()), false)
    assert.equal(grandChelemMatches('bull', T20()), false)
    assert.equal(grandChelemMatches('bull', miss()), false)
  })

  it('valide l’objectif 4 : un double (secteur double ou bullseye 50)', () => {
    assert.equal(grandChelemMatches('double', D20()), true)
    assert.equal(grandChelemMatches('double', D16()), true)
    assert.equal(grandChelemMatches('double', sectorDart(1, 2)), true)
    assert.equal(grandChelemMatches('double', B50()), true, 'le Bullseye 50 est un double')

    // Le bull extérieur 25 n'est pas un double
    assert.equal(grandChelemMatches('double', B25()), false)
    // Simples et triples ne valident pas
    assert.equal(grandChelemMatches('double', S20()), false)
    assert.equal(grandChelemMatches('double', T20()), false)
    assert.equal(grandChelemMatches('double', miss()), false)
  })

  it('valide l’objectif 5 : un triple', () => {
    assert.equal(grandChelemMatches('triple', T20()), true)
    assert.equal(grandChelemMatches('triple', T19()), true)
    assert.equal(grandChelemMatches('triple', sectorDart(7, 3)), true)

    assert.equal(grandChelemMatches('triple', S20()), false)
    assert.equal(grandChelemMatches('triple', D20()), false)
    assert.equal(grandChelemMatches('triple', B50()), false)
    assert.equal(grandChelemMatches('triple', B25()), false)
    assert.equal(grandChelemMatches('triple', miss()), false)
  })

  it('enchaîne les 5 étapes dans l’ordre strict', () => {
    const player = { name: 'Alice', step: 0 }

    // Étape 0 : attend un chiffre noir
    // Fléchette 1 : rate avec un blanc (S1)
    let res = applyGrandChelemDart(player, S1())
    assert.equal(res.hit, false)
    assert.equal(player.step, 0)
    assert.equal(hasWonGrandChelem(player), false)

    // Fléchette 2 : touche un noir (S20) -> valide étape 1
    res = applyGrandChelemDart(player, S20())
    assert.equal(res.hit, true)
    assert.equal(res.validated.id, 'black')
    assert.equal(player.step, 1)

    // Étape 1 : attend un chiffre blanc
    // Fléchette 3 : touche un blanc (S1) -> valide étape 2
    res = applyGrandChelemDart(player, S1())
    assert.equal(res.hit, true)
    assert.equal(res.validated.id, 'white')
    assert.equal(player.step, 2)

    // Étape 2 : attend le bull
    // Jet rate avec D20 (qui est un double, mais on est à l'étape du bull !)
    res = applyGrandChelemDart(player, D20())
    assert.equal(res.hit, false, 'un double ne saute pas l’étape du bull')
    assert.equal(player.step, 2)

    // Touche le bull (25)
    res = applyGrandChelemDart(player, B25())
    assert.equal(res.hit, true)
    assert.equal(res.validated.id, 'bull')
    assert.equal(player.step, 3)

    // Étape 3 : attend un double
    res = applyGrandChelemDart(player, D16())
    assert.equal(res.hit, true)
    assert.equal(res.validated.id, 'double')
    assert.equal(player.step, 4)

    // Étape 4 : attend un triple
    res = applyGrandChelemDart(player, T20())
    assert.equal(res.hit, true)
    assert.equal(res.validated.id, 'triple')
    assert.equal(player.step, 5)
    assert.equal(res.won, true)
    assert.equal(hasWonGrandChelem(player), true, 'Grand Chelem terminé !')
  })

  it('indique les cibles qui avancent l’étape courante', () => {
    // Étape 0 : noir
    assert.equal(grandChelemLeads(0, S20()), true)
    assert.equal(grandChelemLeads(0, S1()), false)

    // Étape 1 : blanc
    assert.equal(grandChelemLeads(1, S1()), true)
    assert.equal(grandChelemLeads(1, S20()), false)

    // Étape 2 : bull
    assert.equal(grandChelemLeads(2, B25()), true)
    assert.equal(grandChelemLeads(2, B50()), true)
    assert.equal(grandChelemLeads(2, S20()), false)

    // Étape 3 : double
    assert.equal(grandChelemLeads(3, D20()), true)
    assert.equal(grandChelemLeads(3, B50()), true)
    assert.equal(grandChelemLeads(3, S20()), false)

    // Étape 4 : triple
    assert.equal(grandChelemLeads(4, T20()), true)
    assert.equal(grandChelemLeads(4, D20()), false)

    // Hors bornes
    assert.equal(grandChelemLeads(5, T20()), false)
  })
})

describe('l’aimant central', () => {
  it('se joue en trois fléchettes et vise 50 points', () => {
    assert.equal(AIMANT_DARTS, 3)
    assert.equal(AIMANT_TARGET, 50)
  })

  it('applique le barème de chaque zone', () => {
    assert.equal(aimantPoints(aimantDart(20, 'inner')), 1)
    assert.equal(aimantPoints(aimantDart(20, 'triple')), 2)
    assert.equal(aimantPoints(aimantDart(20, 'outer')), 3)
    assert.equal(aimantPoints(aimantDart(20, 'double')), 4)
    assert.equal(aimantPoints(bullDart(25)), 6)
    assert.equal(aimantPoints(bullDart(50)), 10)
    assert.equal(aimantPoints(missDart()), 0)
    assert.equal(aimantPoints(undefined), 0)
  })

  it('ignore totalement les numéros du bord', () => {
    for (const zone of ['inner', 'outer', 'double', 'triple']) {
      const expected = aimantPoints(aimantDart(1, zone))
      for (let number = 1; number <= 20; number += 1) {
        assert.equal(aimantPoints(aimantDart(number, zone)), expected, `${zone} ${number}`)
      }
    }
  })

  it('distingue les deux portions simples et les anneaux', () => {
    assert.equal(aimantZone(aimantDart(20)), 'inner')
    assert.equal(aimantZone(aimantDart(20, 'outer')), 'outer')
    assert.equal(aimantZone(aimantDart(20, 'double')), 'double')
    assert.equal(aimantZone(aimantDart(20, 'triple')), 'triple')
    assert.equal(aimantZone(bullDart(25)), 'green')
    assert.equal(aimantZone(bullDart(50)), 'red')
    assert.equal(aimantZone(missDart()), 'miss')
  })

  it('nomme le simple extérieur sans le confondre avec le simple intérieur', () => {
    assert.equal(aimantDartLabel(aimantDart(20)), 'S20')
    assert.equal(aimantDartLabel(aimantDart(20, 'outer')), 'S20 ext.')
    assert.equal(aimantDartLabel(aimantDart(16, 'double')), 'D16')
    assert.equal(aimantDartLabel(bullDart(50)), 'Bull')
  })

  it('additionne une volée complète ou en cours', () => {
    const volley = gradeAimantVolley([
      aimantDart(20, 'inner'),
      aimantDart(1, 'outer'),
      bullDart(50),
    ])
    assert.equal(volley.points, 14)
    assert.deepEqual(volley.graded.map((entry) => entry.zone), ['inner', 'outer', 'red'])
    assert.equal(gradeAimantVolley([bullDart(25)]).points, 6)
    assert.equal(gradeAimantVolley([]).points, 0)
  })

  it('expose chaque valeur du barème une seule fois', () => {
    assert.deepEqual(AIMANT_POINTS, {
      miss: 0,
      inner: 1,
      triple: 2,
      outer: 3,
      double: 4,
      green: 6,
      red: 10,
    })
  })
})

describe('noir ou blanc', () => {
  it('se joue en trois fléchettes, sur trois objectifs possibles', () => {
    assert.equal(NOIR_BLANC_DARTS, 3)
    assert.equal(NOIR_BLANC_TARGET, 7)
    assert.deepEqual(NOIR_BLANC_TARGETS, [5, 7, 10])
    assert.deepEqual(NOIR_BLANC_COLORS, [BLACK, CREAM])
  })

  it('paie un point la couleur tenue, et en coûte un dans l’autre', () => {
    assert.equal(NOIR_BLANC_COLOR_POINTS, 1)
    assert.equal(NOIR_BLANC_PENALTY, -1)

    const bet = noirBlancBet(BLACK)
    assert.deepEqual(bet, { color: BLACK, number: null })

    const held = gradeNoirBlancDart(sectorDart(20), bet)
    assert.equal(held.kind, 'color')
    assert.equal(held.inColor, true)
    assert.equal(held.points, 1)

    const missed = gradeNoirBlancDart(sectorDart(19), bet)
    assert.equal(missed.kind, 'wrong')
    assert.equal(missed.inColor, false)
    assert.equal(missed.points, -1)
  })

  it('porte le gain à trois quand le chiffre annoncé est touché', () => {
    assert.equal(NOIR_BLANC_NUMBER_POINTS, 3)

    const bet = noirBlancBet(BLACK, 20)
    assert.deepEqual(bet, { color: BLACK, number: 20 })

    for (const dart of [sectorDart(20), sectorDart(20, 2), sectorDart(20, 3)]) {
      const exact = gradeNoirBlancDart(dart, bet)
      assert.equal(exact.kind, 'exact', dartZoneLabel(dart))
      assert.equal(exact.exact, true)
      assert.equal(exact.points, 3)
    }
  })

  it('laisse un point à un autre chiffre de la couleur annoncée', () => {
    const bet = noirBlancBet(BLACK, 20)
    const other = gradeNoirBlancDart(sectorDart(18, 2), bet)

    assert.equal(other.kind, 'color')
    assert.equal(other.exact, false)
    assert.equal(other.points, 1)
  })

  it('coûte un point hors cible ou au centre, comme une couleur manquée', () => {
    for (const bet of [noirBlancBet(CREAM), noirBlancBet(BLACK), noirBlancBet(BLACK, 20)]) {
      for (const dart of [missDart(), bullDart(25), bullDart(50)]) {
        const verdict = gradeNoirBlancDart(dart, bet)
        assert.equal(verdict.kind, 'none', dartZoneLabel(dart))
        assert.equal(verdict.points, NOIR_BLANC_PENALTY, dartZoneLabel(dart))
        assert.equal(verdict.points, -1)
        assert.equal(verdict.color, null)
      }
    }

    // Sans annonce, rien n'est en jeu : la fléchette ne peut ni gagner ni coûter.
    assert.equal(gradeNoirBlancDart(sectorDart(20), { color: null, number: null }).points, 0)
    assert.equal(gradeNoirBlancDart(missDart(), { color: null, number: null }).points, 0)
    assert.equal(gradeNoirBlancDart(bullDart(50), { color: null, number: null }).points, 0)
  })

  it('lit la couleur d’une fléchette, anneau compris', () => {
    assert.equal(noirBlancDartColor(sectorDart(20)), BLACK)
    assert.equal(noirBlancDartColor(sectorDart(20, 3)), BLACK)
    assert.equal(noirBlancDartColor(sectorDart(19, 2)), CREAM)
    assert.equal(noirBlancDartColor(missDart()), null)
    assert.equal(noirBlancDartColor(bullDart(50)), null)
  })

  it('partage les vingt numéros de la cible entre les deux couleurs', () => {
    const black = noirBlancNumbers(BLACK)
    const cream = noirBlancNumbers(CREAM)

    assert.equal(black.length, 10)
    assert.equal(cream.length, 10)
    assert.deepEqual(black, SEGMENTS.filter((number) => BLACK_SEGMENTS.includes(number)))
    assert.deepEqual([...black, ...cream].sort((a, b) => a - b), [...SEGMENTS].sort((a, b) => a - b))
  })

  it('ne retient qu’un chiffre de la couleur annoncée', () => {
    assert.deepEqual(noirBlancBet(BLACK, 19), { color: BLACK, number: null })
    assert.deepEqual(noirBlancBet(CREAM, 19), { color: CREAM, number: 19 })
    assert.deepEqual(noirBlancBet(BLACK, 21), { color: BLACK, number: null })
    assert.deepEqual(noirBlancBet(RED, 20), { color: null, number: null })
  })

  it('gagne à l’objectif, et pas avant', () => {
    assert.equal(noirBlancWon({ score: 6 }), false)
    assert.equal(noirBlancWon({ score: 7 }), true)
    assert.equal(noirBlancWon({ score: 7 }, 10), false)
    assert.equal(noirBlancWon({}), false)
  })
})

describe('chaud & froid', () => {
  it('se joue en trois fléchettes et vise 15 points', () => {
    assert.equal(CHAUD_FROID_DARTS, 3)
    assert.equal(CHAUD_FROID_TARGET, 15)
    assert.equal(CHAUD_FROID_WARM_MAX, 10)
    assert.deepEqual(CHAUD_FROID_POINTS, { hot: 3, warm: 1, cold: -1, miss: 0 })
  })

  it('donne sa température au Bull et aux deux moitiés de la cible', () => {
    assert.equal(chaudFroidZone(bullDart(25)), 'hot')
    assert.equal(chaudFroidZone(bullDart(50)), 'hot')

    for (let number = 1; number <= 10; number += 1) {
      assert.equal(chaudFroidZone(sectorDart(number)), 'warm', `le ${number} est tiède`)
    }
    for (let number = 11; number <= 20; number += 1) {
      assert.equal(chaudFroidZone(sectorDart(number)), 'cold', `le ${number} est froid`)
    }

    assert.equal(chaudFroidZone(missDart()), 'miss')
    assert.equal(chaudFroidZone(undefined), 'miss', 'aucun jet ne compte')
  })

  it('ignore l’anneau : seul le numéro donne la température', () => {
    for (let number = 1; number <= 20; number += 1) {
      const expected = number <= CHAUD_FROID_WARM_MAX ? 'warm' : 'cold'
      for (const factor of [1, 2, 3]) {
        assert.equal(
          chaudFroidZone(sectorDart(number, factor)),
          expected,
          `${'SDT'[factor - 1]}${number}`,
        )
      }
    }

    assert.equal(chaudFroidPoints(sectorDart(10, 3)), 1, 'un triple 10 reste tiède')
    assert.equal(chaudFroidPoints(sectorDart(20, 2)), -1, 'un double 20 reste froid')
    assert.equal(chaudFroidPoints(bullDart(25)), 3)
    assert.equal(chaudFroidPoints(bullDart(50)), 3, 'les deux Bulls rapportent autant')
    assert.equal(chaudFroidPoints(missDart()), 0)
  })

  it('nomme les fléchettes et les températures', () => {
    assert.equal(chaudFroidDartLabel(sectorDart(7)), '7')
    assert.equal(chaudFroidDartLabel(sectorDart(20, 3)), '20', 'la zone ne change pas le libellé')
    assert.equal(chaudFroidDartLabel(bullDart(25)), '25')
    assert.equal(chaudFroidDartLabel(bullDart(50)), 'Bull')
    assert.equal(chaudFroidDartLabel(missDart()), 'Manqué')

    assert.deepEqual(CHAUD_FROID_ZONE_LABELS, {
      hot: 'Chaud',
      warm: 'Tiède',
      cold: 'Froid',
      miss: 'Hors cible',
    })
  })

  it('évalue chaque fléchette à sa température', () => {
    assert.deepEqual(gradeChaudFroidDart(sectorDart(1)), {
      dart: sectorDart(1),
      zone: 'warm',
      points: 1,
    })
    assert.equal(gradeChaudFroidDart(sectorDart(15, 3)).points, -1)
    assert.equal(gradeChaudFroidDart(bullDart(50)).points, 3)
    assert.equal(gradeChaudFroidDart(missDart()).points, 0)
  })

  it('additionne une volée, qui peut être négative', () => {
    const chaude = gradeChaudFroidVolley([bullDart(50), sectorDart(4), sectorDart(9)])
    assert.equal(chaude.points, 5, '3 + 1 + 1')
    assert.equal(chaude.thrown, 3)
    assert.equal(chaude.complete, true)
    assert.deepEqual(
      chaude.graded.map((entry) => entry.points),
      [3, 1, 1],
    )

    const froide = gradeChaudFroidVolley([sectorDart(20), sectorDart(11), sectorDart(19)])
    assert.equal(froide.points, -3, 'trois numéros froids')
    assert.deepEqual(
      froide.graded.map((entry) => entry.zone),
      ['cold', 'cold', 'cold'],
    )

    assert.equal(gradeChaudFroidVolley([]).points, 0)
    assert.equal(gradeChaudFroidVolley([]).complete, false)
    assert.equal(gradeChaudFroidVolley([bullDart(25), missDart()]).complete, false)
  })

  it('gagne à 15 points, et pas avant', () => {
    assert.equal(chaudFroidWon({ points: 14 }), false)
    assert.equal(chaudFroidWon({ points: 15 }), true)
    assert.equal(chaudFroidWon({ points: 18 }), true)
    assert.equal(chaudFroidWon({ points: 15 }, 20), false)
    assert.equal(chaudFroidWon({ points: -3 }), false, 'un score négatif ne gagne pas')
    assert.equal(chaudFroidWon({}), false)
  })
})

describe('pair ou impair', () => {
  it('se joue en trois fléchettes par tour, et vise 10 points', () => {
    assert.equal(PARITE_DARTS, 3)
    assert.equal(PARITE_TARGET, 10)
    assert.deepEqual(PARITE_TARGETS, [5, 10, 15])
    assert.equal(PARITE_CORRECT_POINTS, 2)
    assert.equal(PARITE_WRONG_POINTS, -1)
    assert.deepEqual(PARITE_CHOICES, [EVEN, ODD])
  })

  it('lit la parité d’un numéro et du centre', () => {
    assert.equal(pariteOfNumber(2), EVEN)
    assert.equal(pariteOfNumber(20), EVEN)
    assert.equal(pariteOfNumber(1), ODD)
    assert.equal(pariteOfNumber(19), ODD)

    assert.equal(pariteOfDart(sectorDart(20)), EVEN)
    assert.equal(pariteOfDart(sectorDart(19)), ODD)
    assert.equal(pariteOfDart(sectorDart(20, 3)), EVEN, 'un triple 20 reste pair')
    assert.equal(pariteOfDart(sectorDart(19, 2)), ODD, 'un double 19 reste impair')
    assert.equal(pariteOfDart(bullDart(50)), EVEN, 'le bullseye 50 est pair')
    assert.equal(pariteOfDart(bullDart(25)), ODD, 'le bull extérieur 25 est impair')
    assert.equal(pariteOfDart(missDart()), null)
    assert.equal(pariteOfDart(undefined), null)
  })

  it('partage les vingt numéros de la cible entre les deux parités', () => {
    const pairs = pariteNumbers(EVEN)
    const impairs = pariteNumbers(ODD)

    assert.equal(pairs.length, 10)
    assert.equal(impairs.length, 10)
    assert.deepEqual([...pairs].sort((a, b) => a - b), [2, 4, 6, 8, 10, 12, 14, 16, 18, 20])
    assert.deepEqual([...impairs].sort((a, b) => a - b), [1, 3, 5, 7, 9, 11, 13, 15, 17, 19])
    assert.deepEqual(
      [...pairs, ...impairs].sort((a, b) => a - b),
      Array.from({ length: 20 }, (_, index) => index + 1),
      'les deux parités se partagent les vingt numéros',
    )
  })

  it('paie la bonne prédiction et coûte la mauvaise', () => {
    assert.deepEqual(gradePariteDart(sectorDart(20), EVEN), {
      dart: sectorDart(20),
      parity: EVEN,
      bet: EVEN,
      correct: true,
      kind: 'right',
      points: PARITE_CORRECT_POINTS,
    })

    const ratee = gradePariteDart(sectorDart(20), ODD)
    assert.equal(ratee.kind, 'wrong')
    assert.equal(ratee.correct, false)
    assert.equal(ratee.points, PARITE_WRONG_POINTS)

    assert.equal(gradePariteDart(sectorDart(19), ODD).points, 2)
    assert.equal(gradePariteDart(sectorDart(19), EVEN).points, -1)
    assert.equal(gradePariteDart(bullDart(50), EVEN).points, 2)
    assert.equal(gradePariteDart(bullDart(50), ODD).points, -1)
    assert.equal(gradePariteDart(bullDart(25), ODD).points, 2)
    assert.equal(gradePariteDart(bullDart(25), EVEN).points, -1)
  })

  it('affiche l’enjeu de chaque parité : +2 ou −1', () => {
    assert.equal(pariteStake(EVEN, EVEN), PARITE_CORRECT_POINTS)
    assert.equal(pariteStake(EVEN, ODD), PARITE_WRONG_POINTS)
    assert.equal(pariteStake(ODD, ODD), PARITE_CORRECT_POINTS)
    assert.equal(pariteStake(ODD, EVEN), PARITE_WRONG_POINTS)
    assert.equal(pariteStake(null, EVEN), 0, 'sans annonce, rien n’est en jeu')
    assert.equal(pariteStake('pair', EVEN), 0, 'une annonce inconnue ne compte pas')
    assert.equal(pariteStake(EVEN, null), 0)
  })

  it('compte trois fléchettes par tour', () => {
    const player = { throws: [] }
    const lancer = (count) => {
      for (let index = 0; index < count; index += 1) player.throws.push({})
    }

    assert.equal(pariteDartsInTurn(player), 0)
    assert.equal(pariteTurnOf(player), 1)
    assert.equal(pariteTurnsPlayed(player), 0)
    assert.equal(pariteTurnComplete(player), false)

    lancer(1)
    assert.equal(pariteDartsInTurn(player), 1)
    assert.equal(pariteTurnOf(player), 1)
    assert.equal(pariteTurnsPlayed(player), 1)
    assert.equal(pariteTurnComplete(player), false)

    lancer(2)
    assert.equal(pariteDartsInTurn(player), 0, 'trois fléchettes bouclent le tour')
    assert.equal(pariteTurnOf(player), 2)
    assert.equal(pariteTurnsPlayed(player), 1)
    assert.equal(pariteTurnComplete(player), true)

    lancer(2)
    assert.equal(pariteDartsInTurn(player), 2)
    assert.equal(pariteTurnOf(player), 2)
    assert.equal(pariteTurnsPlayed(player), 2, 'un tour partiel compte comme joué')
    assert.equal(pariteTurnComplete(player), false)
  })

  it('ne paie rien hors cible, ni sans annonce', () => {
    for (const bet of PARITE_CHOICES) {
      const ratee = gradePariteDart(missDart(), bet)
      assert.equal(ratee.kind, 'none')
      assert.equal(ratee.points, 0)
      assert.equal(ratee.parity, null)
    }

    for (const dart of [sectorDart(20), bullDart(50), missDart()]) {
      const sansAnnonce = gradePariteDart(dart, null)
      assert.equal(sansAnnonce.kind, 'none')
      assert.equal(sansAnnonce.points, 0)
    }

    assert.equal(gradePariteDart(sectorDart(20), 'pair').points, 0, 'une annonce inconnue ne compte pas')
  })

  it('nomme les deux parités', () => {
    assert.equal(pariteLabel(EVEN), 'Pair')
    assert.equal(pariteLabel(ODD), 'Impair')
    assert.equal(pariteLabel(null), '—')
  })

  it('gagne à l’objectif, et pas avant', () => {
    assert.equal(pariteWon({ score: 9 }), false)
    assert.equal(pariteWon({ score: 10 }), true)
    assert.equal(pariteWon({ score: 12 }), true)
    assert.equal(pariteWon({ score: 10 }, 15), false)
    assert.equal(pariteWon({ score: -1 }), false)
    assert.equal(pariteWon({}), false)
  })
})

describe('trois couleurs', () => {
  const S20 = () => sectorDart(20)
  const D20 = () => sectorDart(20, 2)
  const T20 = () => sectorDart(20, 3)
  const S1 = () => sectorDart(1)
  const D16 = () => sectorDart(16, 2)
  const S19 = () => sectorDart(19)
  const B25 = () => bullDart(25)
  const B50 = () => bullDart(50)
  const miss = () => missDart()
  const player = () => ({ name: 'Alice', blacks: [], whites: [], bulls: [] })

  it('se joue en trois fléchettes et fixe les trois objectifs', () => {
    assert.equal(TROIS_COULEURS_DARTS, 3)
    assert.deepEqual(TROIS_COULEURS_GOALS, { black: 3, white: 3, bull: 2 })
    assert.deepEqual(
      TROIS_COULEURS_OBJECTIVES.map((objective) => objective.id),
      ['black', 'white', 'bull'],
    )
    assert.deepEqual(
      TROIS_COULEURS_OBJECTIVES.map((objective) => objective.target),
      [3, 3, 2],
    )
    assert.equal(troisCouleursObjective('bull'), TROIS_COULEURS_OBJECTIVES[2])
    assert.equal(troisCouleursObjective('inconnu'), null)
  })

  it('range chaque fléchette dans son camp, quel que soit l’anneau', () => {
    assert.equal(troisCouleursSlot(S20()), 'black')
    assert.equal(troisCouleursSlot(D20()), 'black')
    assert.equal(troisCouleursSlot(T20()), 'black')
    assert.equal(troisCouleursSlot(sectorDart(18)), 'black')

    assert.equal(troisCouleursSlot(S1()), 'white')
    assert.equal(troisCouleursSlot(D16()), 'white')
    assert.equal(troisCouleursSlot(sectorDart(19, 3)), 'white')

    assert.equal(troisCouleursSlot(B25()), 'bull')
    assert.equal(troisCouleursSlot(B50()), 'bull')

    assert.equal(troisCouleursSlot(miss()), null)
    assert.equal(troisCouleursSlot(undefined), null)
  })

  it('compte trois chiffres différents par couleur', () => {
    const alice = player()

    let res = applyTroisCouleursDart(alice, S20())
    assert.equal(res.status, 'marked')
    assert.equal(res.hit, true)
    assert.equal(res.slot, 'black')
    assert.equal(res.number, 20)
    assert.equal(res.progress.black, 1)
    assert.equal(res.progress.white, 0)
    assert.equal(res.progress.bull, 0)

    // Un double 20 est toujours le 20 : déjà coché.
    res = applyTroisCouleursDart(alice, D20())
    assert.equal(res.status, 'duplicate')
    assert.equal(res.duplicate, true)
    assert.equal(res.hit, false)
    assert.equal(res.progress.black, 1)
    assert.deepEqual(alice.blacks, [20])

    res = applyTroisCouleursDart(alice, T20())
    assert.equal(res.status, 'duplicate')
    assert.deepEqual(alice.blacks, [20])

    res = applyTroisCouleursDart(alice, sectorDart(18))
    assert.equal(res.status, 'marked')
    assert.equal(res.progress.black, 2)
    assert.equal(res.completed, null)

    res = applyTroisCouleursDart(alice, sectorDart(13))
    assert.equal(res.status, 'marked')
    assert.equal(res.progress.black, 3)
    assert.equal(res.completed.id, 'black')
    assert.equal(res.won, false, 'les blancs et le bull restent à valider')
    assert.equal(troisCouleursDone(alice, 'black'), true)
    assert.equal(troisCouleursObjectivesDone(alice), 1)

    // Une quatrième touche noire ne fait pas déborder l'objectif.
    res = applyTroisCouleursDart(alice, sectorDart(10))
    assert.equal(res.status, 'full')
    assert.equal(res.hit, false)
    assert.equal(res.progress.black, 3)
    assert.deepEqual(alice.blacks, [20, 18, 13])
  })

  it('demande deux fléchettes distinctes pour le bull', () => {
    const alice = player()

    let res = applyTroisCouleursDart(alice, B25())
    assert.equal(res.status, 'marked')
    assert.equal(res.slot, 'bull')
    assert.equal(res.number, 25)
    assert.equal(res.progress.bull, 1)
    assert.equal(res.completed, null)

    res = applyTroisCouleursDart(alice, B50())
    assert.equal(res.status, 'marked')
    assert.equal(res.number, 50)
    assert.equal(res.progress.bull, 2)
    assert.equal(res.completed.id, 'bull')
    assert.deepEqual(alice.bulls, [25, 50])

    // Un troisième bull ne compte plus.
    res = applyTroisCouleursDart(alice, B25())
    assert.equal(res.status, 'full')
    assert.equal(res.progress.bull, 2)
    assert.deepEqual(alice.bulls, [25, 50])
  })

  it('valide les trois objectifs dans n’importe quel ordre et gagne', () => {
    const alice = player()

    // Le bull d'abord, puis les blancs, puis les noirs.
    applyTroisCouleursDart(alice, B25())
    applyTroisCouleursDart(alice, B50())

    applyTroisCouleursDart(alice, S1())
    applyTroisCouleursDart(alice, D16())
    let res = applyTroisCouleursDart(alice, S19())
    assert.equal(res.completed.id, 'white')
    assert.equal(res.won, false)
    assert.equal(troisCouleursObjectivesDone(alice), 2)

    applyTroisCouleursDart(alice, S20())
    applyTroisCouleursDart(alice, sectorDart(18))
    res = applyTroisCouleursDart(alice, sectorDart(13))
    assert.equal(res.completed.id, 'black')
    assert.equal(res.won, true)
    assert.equal(hasWonTroisCouleurs(alice), true)
    assert.equal(troisCouleursObjectivesDone(alice), 3)

    // Une fois les trois camps validés, plus rien ne bouge.
    res = applyTroisCouleursDart(alice, sectorDart(10))
    assert.equal(res.status, 'won')
    assert.equal(res.hit, false)
    assert.equal(alice.blacks.length, 3)
  })

  it('ne gagne pas tant qu’un camp manque', () => {
    const alice = player()
    for (const dart of [S20(), sectorDart(18), sectorDart(13), S1(), D16(), S19(), B25()]) {
      applyTroisCouleursDart(alice, dart)
    }

    assert.equal(troisCouleursDone(alice, 'black'), true)
    assert.equal(troisCouleursDone(alice, 'white'), true)
    assert.equal(troisCouleursDone(alice, 'bull'), false)
    assert.equal(hasWonTroisCouleurs(alice), false)
    assert.equal(troisCouleursObjectivesDone(alice), 2)
  })

  it('ignore une fléchette hors cible', () => {
    const alice = player()
    const res = applyTroisCouleursDart(alice, miss())

    assert.equal(res.status, 'miss')
    assert.equal(res.slot, null)
    assert.equal(res.number, null)
    assert.equal(res.hit, false)
    assert.deepEqual(res.progress, { black: 0, white: 0, bull: 0 })
    assert.equal(res.won, false)
    assert.deepEqual(alice.blacks, [])
    assert.deepEqual(alice.whites, [])
    assert.deepEqual(alice.bulls, [])
  })

  it('indique les touches qui font encore avancer un objectif', () => {
    const alice = player()

    assert.equal(troisCouleursLeads(alice, S20()), true)
    assert.equal(troisCouleursLeads(alice, S1()), true)
    assert.equal(troisCouleursLeads(alice, B25()), true)
    assert.equal(troisCouleursLeads(alice, miss()), false)

    applyTroisCouleursDart(alice, S20())
    assert.equal(troisCouleursLeads(alice, D20()), false, 'un 20 déjà coché ne fait rien')
    assert.equal(troisCouleursLeads(alice, sectorDart(18)), true)

    alice.blacks = [20, 18, 13]
    assert.equal(troisCouleursLeads(alice, sectorDart(10)), false)
    assert.equal(troisCouleursLeads(alice, S1()), true, 'les blancs restent ouverts')

    alice.bulls = [25]
    assert.equal(troisCouleursLeads(alice, B50()), true)
    alice.bulls = [25, 50]
    assert.equal(troisCouleursLeads(alice, B25()), false)

    const done = { blacks: [20, 18, 13], whites: [1, 16, 19], bulls: [25, 50] }
    assert.equal(troisCouleursLeads(done, sectorDart(10)), false)
  })

  it('initialise les comptes d’un joueur vierge', () => {
    const alice = {}

    assert.equal(troisCouleursProgress(alice, 'black'), 0)
    assert.equal(troisCouleursProgress(alice, 'white'), 0)
    assert.equal(troisCouleursProgress(alice, 'bull'), 0)
    assert.equal(troisCouleursProgress(alice, 'inconnu'), 0)
    assert.equal(troisCouleursDone(alice, 'black'), false)
    assert.equal(troisCouleursDone(alice, 'inconnu'), false)
    assert.equal(hasWonTroisCouleurs(alice), false)

    applyTroisCouleursDart(alice, S20())
    applyTroisCouleursDart(alice, S1())
    applyTroisCouleursDart(alice, B25())

    assert.deepEqual(alice.blacks, [20])
    assert.deepEqual(alice.whites, [1])
    assert.deepEqual(alice.bulls, [25])
  })
})

describe('l’échiquier bicolore', () => {
  const S20 = () => sectorDart(20)
  const S18 = () => sectorDart(18)
  const S13 = () => sectorDart(13)
  const S1 = () => sectorDart(1)
  const S19 = () => sectorDart(19)
  const B25 = () => bullDart(25)
  const B50 = () => bullDart(50)
  const miss = () => missDart()

  it('se joue en quatre manches de trois fléchettes', () => {
    assert.equal(ECHIQUIER_DARTS, 3)
    assert.equal(ECHIQUIER_ROUNDS, 4)
    assert.deepEqual(ECHIQUIER_COLORS, [BLACK, CREAM])
    assert.equal(ECHIQUIER_BULL_STEAL, 1)
    assert.equal(ECHIQUIER_MIN_DARTS, 1)
    assert.equal(ECHIQUIER_MAX_STEAL, 2, 'un Bull ne peut pas retirer plus de deux fléchettes')
  })

  it('lit le fond du chiffre, jamais l’anneau', () => {
    assert.equal(echiquierDartColor(S20()), BLACK)
    assert.equal(echiquierDartColor(sectorDart(20, 3)), BLACK, 'un triple 20 reste noir')
    assert.equal(echiquierDartColor(S1()), CREAM)
    assert.equal(echiquierDartColor(sectorDart(19, 2)), CREAM, 'un double 19 reste blanc')
    assert.equal(echiquierDartColor(B25()), null)
    assert.equal(echiquierDartColor(B50()), null)
    assert.equal(echiquierDartColor(miss()), null)
  })

  it('ne retient que la valeur du chiffre', () => {
    assert.equal(echiquierFaceValue(S20()), 20)
    assert.equal(echiquierFaceValue(sectorDart(20, 2)), 20, 'le double ne vaut pas 40')
    assert.equal(echiquierFaceValue(sectorDart(20, 3)), 20, 'le triple ne vaut pas 60')
    assert.equal(echiquierFaceValue(S1()), 1)
    assert.equal(echiquierFaceValue(B50()), 0)
    assert.equal(echiquierFaceValue(miss()), 0)
  })

  it('range chaque fléchette dans son camp, ou dans le neutre', () => {
    assert.equal(echiquierDartKind(S20(), BLACK), 'own')
    assert.equal(echiquierDartKind(S1(), BLACK), 'opponent')
    assert.equal(echiquierDartKind(S1(), CREAM), 'own')
    assert.equal(echiquierDartKind(S20(), CREAM), 'opponent')
    assert.equal(echiquierDartKind(B25(), BLACK), 'bull')
    assert.equal(echiquierDartKind(B50(), CREAM), 'bull')
    assert.equal(echiquierDartKind(miss(), BLACK), 'miss')
  })

  it('marque une volée parfaite, tout ou rien', () => {
    const volee = gradeEchiquierVolley([S20(), S18(), S13()], BLACK)

    assert.equal(volee.clean, true)
    assert.equal(volee.resolved, true)
    assert.equal(volee.perfect, true)
    assert.equal(volee.ownPoints, 51)
    assert.equal(volee.points, 51)
    assert.equal(volee.givenPoints, 0)
    assert.equal(volee.steals, 0)
    assert.equal(volee.misses, 0)
    assert.equal(volee.opponentDarts, 0)
    assert.deepEqual(volee.entries.map((entry) => entry.kind), ['own', 'own', 'own'])
  })

  it('ne paie qu’une volée complète', () => {
    const partielle = gradeEchiquierVolley([S20(), S18()], BLACK)

    assert.equal(partielle.clean, true, 'les deux fléchettes sont dans la bonne couleur')
    assert.equal(partielle.resolved, false, 'il reste une fléchette')
    assert.equal(partielle.perfect, false)
    assert.equal(partielle.ownPoints, 38, 'le total est en attente')
    assert.equal(partielle.points, 0, 'rien n’est acquis avant la troisième fléchette')

    const complete = gradeEchiquierVolley([S20(), S18(), S13()], BLACK)
    assert.equal(complete.perfect, true)
    assert.equal(complete.points, 51)
  })

  it('casse la volée sur une fléchette adverse, et lui donne son chiffre', () => {
    const volee = gradeEchiquierVolley([S20(), S1(), S18()], BLACK)

    assert.equal(volee.clean, false)
    assert.equal(volee.perfect, false)
    assert.equal(volee.ownPoints, 0, 'les 20 et 18 ne rapportent plus rien')
    assert.equal(volee.givenPoints, 1, 'le 1 blanc va à l’adversaire')
    assert.equal(volee.opponentDarts, 1)
    assert.equal(volee.points, 0)
  })

  it('additionne toutes les fléchettes adverses d’une volée cassée', () => {
    const volee = gradeEchiquierVolley([S1(), S19(), S20()], BLACK)

    assert.equal(volee.givenPoints, 20, '1 + 19 pour l’adversaire')
    assert.equal(volee.ownPoints, 0)
    assert.equal(volee.opponentDarts, 2)
    assert.equal(volee.points, 0)
  })

  it('casse la volée sur le Bull, mais lui fait voler une fléchette', () => {
    const volee = gradeEchiquierVolley([S20(), B50(), S18()], BLACK)

    assert.equal(volee.clean, false, 'le Bull n’est pas de la couleur du tireur')
    assert.equal(volee.perfect, false)
    assert.equal(volee.ownPoints, 0, 'les 20 et 18 ne rapportent rien')
    assert.equal(volee.points, 0)
    assert.equal(volee.steals, ECHIQUIER_BULL_STEAL)
    assert.deepEqual(volee.entries.map((entry) => entry.kind), ['own', 'bull', 'own'])

    const bullSeul = gradeEchiquierVolley([B25(), B50()], BLACK)
    assert.equal(bullSeul.clean, false, 'sans fléchette dans sa couleur, rien ne marque')
    assert.equal(bullSeul.points, 0)
    assert.equal(bullSeul.steals, 2)

    const troisBulls = gradeEchiquierVolley([B25(), B50(), B25()], BLACK)
    assert.equal(troisBulls.steals, ECHIQUIER_MAX_STEAL, 'le vol est plafonné à deux fléchettes')
  })

  it('casse la volée sur un manqué', () => {
    const volee = gradeEchiquierVolley([S20(), miss(), S18()], BLACK)

    assert.equal(volee.clean, false)
    assert.equal(volee.perfect, false)
    assert.equal(volee.ownPoints, 0)
    assert.equal(volee.misses, 1)
    assert.equal(volee.points, 0)
  })

  it('borne les fléchettes volées entre une et trois', () => {
    assert.equal(echiquierDartsAllowed({ pendingSteal: 0 }), 3)
    assert.equal(echiquierDartsAllowed({ pendingSteal: 1 }), 2)
    assert.equal(echiquierDartsAllowed({ pendingSteal: 2 }), 1)
    assert.equal(echiquierDartsAllowed({ pendingSteal: 9 }), 1, 'jamais zéro fléchette')
    assert.equal(echiquierDartsAllowed({ pendingSteal: -2 }), 3, 'jamais plus de trois fléchettes')
    assert.equal(echiquierDartsAllowed({}), 3)
    assert.equal(echiquierDartsAllowed(), 3)

    assert.equal(echiquierCanThrow([], { pendingSteal: 1 }), true)
    assert.equal(echiquierCanThrow([S20()], { pendingSteal: 1 }), true)
    assert.equal(echiquierCanThrow([S20(), S18()], { pendingSteal: 1 }), false)
  })

  it('désigne le vainqueur, ou l’égalité', () => {
    assert.equal(echiquierWinner([{ score: 42 }, { score: 37 }]), 0)
    assert.equal(echiquierWinner([{ score: 37 }, { score: 42 }]), 1)
    assert.equal(echiquierWinner([{ score: 40 }, { score: 40 }]), null, 'égalité')
    assert.equal(echiquierWinner([{ score: 10 }]), null)
    assert.equal(echiquierWinner([]), null)
  })
})

describe('La Traversée', () => {
  const S = (number) => sectorDart(number, 1)
  const D = (number) => sectorDart(number, 2)
  const T = (number) => sectorDart(number, 3)
  const bull = (direction) => traverseeBullDart(direction)

  it('part du 20 et vise le 3, son opposé', () => {
    assert.equal(TRAVERSEE_START, 20)
    assert.equal(TRAVERSEE_GOAL, 3)
    assert.equal(oppositeNumber(TRAVERSEE_START), TRAVERSEE_GOAL)
    assert.equal(ringIndexOf(TRAVERSEE_START), 0, 'le 20 ouvre RING_ORDER')
    assert.equal(ringIndexOf(TRAVERSEE_GOAL), 10, 'le 3 est dix secteurs plus loin')
    assert.equal(TRAVERSEE_DARTS, 3)
  })

  it('suit l’exemple de la règle depuis le 20', () => {
    const examples = [
      [S(1), 1, 1, TRAVERSEE_CW],
      [S(5), 5, -1, TRAVERSEE_CCW],
      [D(18), 18, 2, TRAVERSEE_CW],
      [D(12), 12, -2, TRAVERSEE_CCW],
      [T(4), 4, 3, TRAVERSEE_CW],
      [T(9), 9, -3, TRAVERSEE_CCW],
    ]

    for (const [dart, destination, steps, direction] of examples) {
      const effect = traverseeEffect(20, dart)
      assert.equal(effect.moved, true, `${dartZoneLabel(dart)} déplace le pion`)
      assert.equal(effect.from, 20)
      assert.equal(effect.to, destination)
      assert.equal(effect.steps, steps)
      assert.equal(effect.direction, direction)
      assert.equal(effect.kind, 'sector')
      assert.equal(effect.win, false)
    }
  })

  it('ne bouge pas quand le secteur n’est pas à la distance de l’anneau', () => {
    const wrongRing = [
      S(18), // à 2 pas, un simple n'en fait qu'un
      S(4), // à 3 pas
      D(1), // à 1 pas, un double en fait deux
      D(4), // à 3 pas
      T(1), // à 1 pas
      T(18), // à 2 pas
      S(20), // sur place
      S(13), // trop loin
    ]

    for (const dart of wrongRing) {
      const effect = traverseeEffect(20, dart)
      assert.equal(effect.moved, false, `${dartZoneLabel(dart)} ne doit pas déplacer le pion`)
      assert.equal(effect.to, 20)
      assert.equal(effect.steps, 0)
      assert.equal(effect.win, false)
    }

    const miss = traverseeEffect(20, missDart())
    assert.equal(miss.moved, false)
    assert.equal(miss.to, 20)
    assert.equal(miss.steps, 0)

    const wrongFactor = traverseeEffect(20, S(18))
    assert.equal(wrongFactor.distance, 2, 'le secteur 18 est à 2 pas du 20')
    assert.equal(wrongFactor.requiredFactor, 2, 'il fallait un Double')

    const tooFar = traverseeEffect(20, S(13))
    assert.equal(tooFar.distance, 4, 'le 13 est à 4 pas du 20')
    assert.equal(tooFar.requiredFactor, null)

    assert.equal(traverseeEffect(20, S(20)).distance, 0, 'le secteur du pion lui-même')
  })

  it('avance d’un pas avec le Bull, dans le sens choisi', () => {
    const cw = traverseeEffect(20, bull(TRAVERSEE_CW))
    assert.equal(cw.moved, true)
    assert.equal(cw.kind, 'bull')
    assert.equal(cw.to, 1)
    assert.equal(cw.steps, 1)
    assert.equal(cw.direction, TRAVERSEE_CW)

    const ccw = traverseeEffect(20, bull(TRAVERSEE_CCW))
    assert.equal(ccw.to, 5)
    assert.equal(ccw.steps, -1)
    assert.equal(ccw.direction, TRAVERSEE_CCW)

    assert.equal(traverseeEffect(20, traverseeBullDart(TRAVERSEE_CW, 50)).to, 1, 'le Bullseye est le même joker')
    assert.equal(traverseeEffect(20, bullDart(25)).to, 1, 'sans sens, le Bull va dans le sens horaire')
    assert.equal(traverseeDartLabel(bull(TRAVERSEE_CW)), 'Bull ↻')
    assert.equal(traverseeDartLabel(bull(TRAVERSEE_CCW)), 'Bull ↺')
  })

  it('gagne seulement en atterrissant pile sur le 3', () => {
    assert.equal(traverseeEffect(19, S(3)).to, 3)
    assert.equal(traverseeEffect(19, S(3)).win, true)
    assert.equal(traverseeEffect(17, S(3)).win, true, 'S3 depuis le 17')
    assert.equal(traverseeEffect(7, D(3)).win, true, 'D3 depuis le 7 : 2 pas')
    assert.equal(traverseeEffect(2, D(3)).win, true, 'D3 depuis le 2 : 2 pas')
    assert.equal(traverseeEffect(19, bull(TRAVERSEE_CCW)).win, true, 'Bull ↺ depuis le 19')
    assert.equal(traverseeEffect(20, S(1)).win, false)

    // Depuis le 17, T7 saute par-dessus le 3 et le 19 : autorisé, mais sans victoire.
    const saut = traverseeEffect(17, T(7))
    assert.equal(saut.moved, true)
    assert.equal(saut.to, 7)
    assert.equal(saut.win, false)

    assert.equal(traverseeEffect(17, D(7)).moved, false, 'le 7 est à 3 pas du 17, pas à 2')
    assert.equal(traverseeEffect(19, D(3)).moved, false, 'le 3 est à 1 pas du 19 : D3 ne l’atteint pas')
  })

  it('dresse les six secteurs utiles d’une position', () => {
    assert.deepEqual(traverseeTargets(20), [
      { number: 1, steps: 1, factor: 1, direction: TRAVERSEE_CW },
      { number: 5, steps: 1, factor: 1, direction: TRAVERSEE_CCW },
      { number: 18, steps: 2, factor: 2, direction: TRAVERSEE_CW },
      { number: 12, steps: 2, factor: 2, direction: TRAVERSEE_CCW },
      { number: 4, steps: 3, factor: 3, direction: TRAVERSEE_CW },
      { number: 9, steps: 3, factor: 3, direction: TRAVERSEE_CCW },
    ])

    const depuis17 = traverseeTargets(17)
    assert.equal(depuis17.length, 6)
    assert.equal(depuis17.find((target) => target.number === 3).factor, 1, 'le 3 est le Simple voisin du 17')
    assert.equal(depuis17.find((target) => target.number === 19).factor, 2, 'le 19 est le Double voisin du 17')

    const depuis11 = traverseeTargets(11)
    assert.equal(new Set(depuis11.map((target) => target.number)).size, 6, 'six numéros distincts')
    assert.deepEqual(traverseeTargets('x'), [])
  })

  it('enchaîne les fléchettes d’une volée sur la position courante', () => {
    const volley = traverseeVolley(20, [S(1), D(4), T(10)])

    assert.deepEqual(volley.entries.map((entry) => entry.effect.to), [1, 4, 10])
    assert.deepEqual(volley.entries.map((entry) => entry.effect.steps), [1, 2, 3])
    assert.equal(volley.from, 20)
    assert.equal(volley.to, 10)
    assert.equal(volley.moved, 3)
    assert.equal(volley.bulls, 0)
    assert.equal(volley.win, false)

    const gagnante = traverseeVolley(17, [S(3), T(7)])
    assert.equal(gagnante.entries.length, 1, 'la volée s’arrête au jet qui tombe sur le 3')
    assert.equal(gagnante.win, true)
    assert.equal(gagnante.wonAt, 0)
    assert.equal(gagnante.to, 3)
  })

  it('applique la fléchette au pion du joueur', () => {
    const player = { position: 20 }

    const effect = applyTraverseeDart(player, S(1))
    assert.equal(player.position, 1)
    assert.equal(effect.moved, true)

    applyTraverseeDart(player, S(13)) // 13 est à 3 pas du 1 : un simple ne suffit pas
    assert.equal(player.position, 1, 'un jet sans effet laisse le pion sur place')
  })

  it('mesure la distance au 3 sur le pourtour', () => {
    assert.equal(traverseeDistance(20), 10)
    assert.equal(traverseeDistance(3), 0)
    assert.equal(traverseeDistance(19), 1)
    assert.equal(traverseeDistance(17), 1)
    assert.equal(traverseeDistance(7), 2)
    assert.equal(traverseeDistance(2), 2)
    assert.equal(traverseeDistance('x'), null)
  })
})

describe('L’Entre-Deux', () => {
  const S = (number) => sectorDart(number)
  const D = (number) => sectorDart(number, 2)
  const T = (number) => sectorDart(number, 3)
  const bull = (value = 25) => bullDart(value)

  it('fixe le cadre : trois fléchettes, objectif 50 réglable à 30, 50 ou 70', () => {
    assert.equal(ENTRE_DEUX_DARTS, 3)
    assert.equal(ENTRE_DEUX_GOAL, 50)
    assert.deepEqual(ENTRE_DEUX_GOALS, [30, 50, 70])
    assert.equal(ENTRE_DEUX_LOW, 1)
    assert.equal(ENTRE_DEUX_HIGH, 20)

    assert.equal(entreDeuxWon(49), false)
    assert.equal(entreDeuxWon(50), true)
    assert.equal(entreDeuxWon(64), true, 'dépasser l’objectif suffit')
    assert.equal(entreDeuxWon(50, 30), true)
    assert.equal(entreDeuxWon(70, 70), true)
    assert.equal(entreDeuxWon(29, 30), false)
  })

  it('suit les exemples de la fiche', () => {
    const dixSeptDixNeuf = entreDeuxCorridor(S(17), S(19))
    assert.equal(dixSeptDixNeuf.open, true)
    assert.equal(dixSeptDixNeuf.low, 17)
    assert.equal(dixSeptDixNeuf.high, 19)
    assert.equal(dixSeptDixNeuf.gap, 2)
    assert.equal(dixSeptDixNeuf.points, 19)
    assert.equal(dixSeptDixNeuf.reason, 'open')
    assert.equal(dixSeptDixNeuf.bullValue, null)
    assert.equal(entreDeuxGain(dixSeptDixNeuf, S(18)), 19)
    assert.equal(entreDeuxGain(dixSeptDixNeuf, S(16)), 0)
    assert.equal(entreDeuxGain(dixSeptDixNeuf, S(20)), 0)
    assert.equal(entreDeuxGain(dixSeptDixNeuf, S(17)), 0, 'la borne elle-même ne referme pas')
    assert.equal(entreDeuxGain(dixSeptDixNeuf, S(19)), 0)

    const ecartOnze = entreDeuxCorridor(S(5), S(16))
    assert.equal(ecartOnze.gap, 11)
    assert.equal(ecartOnze.points, 10)

    const extremes = entreDeuxCorridor(S(1), S(20))
    assert.equal(extremes.gap, 19)
    assert.equal(extremes.open, true)
    assert.equal(extremes.points, 2)

    assert.equal(entreDeuxCorridor(S(2), S(20)).points, 3)
    assert.equal(entreDeuxCorridor(S(1), S(3)).points, 19)
  })

  it('ignore l’ordre des bornes et les anneaux', () => {
    const inverse = entreDeuxCorridor(S(19), S(17))
    assert.equal(inverse.open, true)
    assert.equal(inverse.low, 17)
    assert.equal(inverse.high, 19)
    assert.equal(inverse.points, 19)

    const anneaux = entreDeuxCorridor(D(17), T(19))
    assert.equal(anneaux.open, true)
    assert.equal(anneaux.low, 17)
    assert.equal(anneaux.high, 19)
    assert.equal(anneaux.points, 19)
    assert.equal(entreDeuxNumber(T(18)), 18)
    assert.equal(entreDeuxGain(anneaux, D(18)), 19, 'D18 referme comme S18')
  })

  it('n’ouvre aucun couloir pour deux chiffres identiques ou voisins', () => {
    const identiques = entreDeuxCorridor(S(8), S(8))
    assert.equal(identiques.open, false)
    assert.equal(identiques.reason, 'same')
    assert.equal(identiques.points, 0)
    assert.equal(identiques.gap, 0)

    const voisins = entreDeuxCorridor(S(8), S(9))
    assert.equal(voisins.open, false)
    assert.equal(voisins.reason, 'adjacent')
    assert.equal(voisins.points, 0)
    assert.equal(voisins.gap, 1)

    assert.equal(entreDeuxCorridor(S(1), S(2)).reason, 'adjacent')
    assert.equal(entreDeuxCorridor(S(19), S(20)).reason, 'adjacent')
  })

  it('laisse le Bull en borne adopter la borne la plus payante', () => {
    const avec18 = entreDeuxCorridor(S(18), bull())
    assert.equal(avec18.open, true)
    assert.equal(avec18.bullValue, 20)
    assert.equal(avec18.low, 18)
    assert.equal(avec18.high, 20)
    assert.equal(avec18.points, 19, 'Bull = 20 : écart 2, +19 points')

    const avec3 = entreDeuxCorridor(bull(50), S(3))
    assert.equal(avec3.bullValue, 1)
    assert.equal(avec3.low, 1)
    assert.equal(avec3.high, 3)
    assert.equal(avec3.points, 19, 'Bull = 1 : écart 2, +19 points')

    const avec10 = entreDeuxCorridor(S(10), bull())
    assert.equal(avec10.bullValue, 1, '10 est plus près de 1 (écart 9) que de 20 (écart 10)')
    assert.equal(avec10.points, 12)

    const avec11 = entreDeuxCorridor(S(11), bull())
    assert.equal(avec11.bullValue, 20, '11 est plus près de 20 (écart 9) que de 1 (écart 10)')
    assert.equal(avec11.points, 12)

    const avec1 = entreDeuxCorridor(S(1), bull())
    assert.equal(avec1.bullValue, 20)
    assert.equal(avec1.low, 1)
    assert.equal(avec1.high, 20)
    assert.equal(avec1.points, 2)

    const avec20 = entreDeuxCorridor(bull(), S(20))
    assert.equal(avec20.bullValue, 1)
    assert.equal(avec20.points, 2)

    const avec2 = entreDeuxCorridor(S(2), bull())
    assert.equal(avec2.bullValue, 20, 'avec 1, le 2 serait voisin et ne vaudrait rien')
    assert.equal(avec2.points, 3)

    const avec19 = entreDeuxCorridor(bull(), S(19))
    assert.equal(avec19.bullValue, 1)
    assert.equal(avec19.points, 3)
  })

  it('choisit toujours la borne gagnante pour chaque chiffre de 1 à 20', () => {
    for (let number = 1; number <= 20; number += 1) {
      const corridor = entreDeuxCorridor(S(number), bull())
      assert.equal(corridor.open, true, `${number} + Bull ouvre un couloir`)
      assert.ok([1, 20].includes(corridor.bullValue), `${number} : borne adoptée valide`)
      assert.ok([corridor.low, corridor.high].includes(number), `${number} : le chiffre touché est une borne`)
      assert.ok([corridor.low, corridor.high].includes(corridor.bullValue), `${number} : le Bull est l’autre borne`)
      assert.notEqual(corridor.bullValue, number)

      const gap = Math.abs(number - corridor.bullValue)
      assert.equal(corridor.gap, gap)
      assert.equal(corridor.points, 21 - gap)

      // L'autre borne possible ne pouvait pas rapporter davantage.
      const alternative = Math.abs(number - (corridor.bullValue === 1 ? 20 : 1))
      const alternativePoints = alternative >= 2 ? 21 - alternative : 0
      assert.ok(corridor.points >= alternativePoints, `${number} : la borne choisie est la plus payante`)
    }
  })

  it('décide que deux Bulls en borne n’ouvrent aucun couloir', () => {
    const deuxBulls = entreDeuxCorridor(bull(), bull(50))
    assert.equal(deuxBulls.open, false)
    assert.equal(deuxBulls.reason, 'two-bulls')
    assert.equal(deuxBulls.bulls, 2)
    assert.equal(deuxBulls.bullValue, null)
    assert.equal(deuxBulls.points, 0)
    assert.equal(entreDeuxClose(deuxBulls, S(10)).verdict, 'no-corridor')
    assert.equal(entreDeuxGain(deuxBulls, bull()), 0, 'un Bull en fermeture ne crée pas de couloir')
  })

  it('ne laisse pas un manqué ouvrir un couloir', () => {
    for (const corridor of [
      entreDeuxCorridor(missDart(), S(12)),
      entreDeuxCorridor(S(12), missDart()),
      entreDeuxCorridor(missDart(), bull()),
      entreDeuxCorridor(bull(), missDart()),
    ]) {
      assert.equal(corridor.open, false)
      assert.equal(corridor.reason, 'no-bound')
      assert.equal(corridor.points, 0)
    }

    assert.equal(entreDeuxCorridor(undefined, S(12)).reason, 'incomplete')
    assert.equal(entreDeuxCorridor(S(12), undefined).reason, 'incomplete')
  })

  it('referme le couloir avec un chiffre strictement entre les bornes, ou le Bull', () => {
    const corridor = entreDeuxCorridor(S(17), S(19))

    const dedans = entreDeuxClose(corridor, S(18))
    assert.equal(dedans.closed, true)
    assert.equal(dedans.points, 19)
    assert.equal(dedans.via, 'number')
    assert.equal(dedans.verdict, 'closed')
    assert.equal(dedans.number, 18)

    assert.equal(entreDeuxClose(corridor, S(17)).verdict, 'bound')
    assert.equal(entreDeuxClose(corridor, S(19)).verdict, 'bound')
    assert.equal(entreDeuxClose(corridor, S(16)).verdict, 'outside')
    assert.equal(entreDeuxClose(corridor, S(20)).verdict, 'outside')
    assert.equal(entreDeuxClose(corridor, missDart()).verdict, 'miss')
    assert.equal(entreDeuxClose(corridor, missDart()).closed, false)

    for (const dart of [bull(25), bull(50)]) {
      const bullClose = entreDeuxClose(corridor, dart)
      assert.equal(bullClose.closed, true)
      assert.equal(bullClose.points, 19)
      assert.equal(bullClose.via, 'bull')
      assert.equal(bullClose.verdict, 'bull')
    }

    const large = entreDeuxCorridor(S(1), S(20))
    assert.equal(entreDeuxClose(large, S(2)).closed, true)
    assert.equal(entreDeuxClose(large, S(19)).closed, true)
    assert.equal(entreDeuxClose(large, S(2)).points, 2)

    assert.equal(entreDeuxClose({ open: false }, S(10)).closed, false)
  })

  it('libelle les jets sans distinguer les anneaux', () => {
    assert.equal(entreDeuxDartLabel(S(18)), 'S18')
    assert.equal(entreDeuxDartLabel(D(18)), 'S18')
    assert.equal(entreDeuxDartLabel(T(18)), 'S18')
    assert.equal(entreDeuxDartLabel(bull(25)), 'Bull')
    assert.equal(entreDeuxDartLabel(bull(50)), 'Bull')
    assert.equal(entreDeuxDartLabel(missDart()), 'Manqué')
  })

  it('juge une volée complète, ou partielle', () => {
    const reussie = entreDeuxVolley([S(17), S(19), S(18)])
    assert.equal(reussie.corridor.open, true)
    assert.equal(reussie.closed, true)
    assert.equal(reussie.points, 19)
    assert.equal(reussie.closing.verdict, 'closed')

    const bullFermeture = entreDeuxVolley([S(17), S(19), bull()])
    assert.equal(bullFermeture.closed, true)
    assert.equal(bullFermeture.points, 19)
    assert.equal(bullFermeture.closing.via, 'bull')

    const bullBorne = entreDeuxVolley([bull(), S(3), S(2)])
    assert.equal(bullBorne.corridor.low, 1)
    assert.equal(bullBorne.corridor.high, 3)
    assert.equal(bullBorne.points, 19)

    const ratee = entreDeuxVolley([S(17), S(19), S(17)])
    assert.equal(ratee.corridor.open, true)
    assert.equal(ratee.closed, false)
    assert.equal(ratee.points, 0)

    const sansCouloir = entreDeuxVolley([S(8), S(8), S(9)])
    assert.equal(sansCouloir.closed, false)
    assert.equal(sansCouloir.points, 0)

    const deuxBulls = entreDeuxVolley([bull(), bull(), S(10)])
    assert.equal(deuxBulls.corridor.reason, 'two-bulls')
    assert.equal(deuxBulls.points, 0)

    const manquee = entreDeuxVolley([S(10), S(15), missDart()])
    assert.equal(manquee.points, 0)

    const partielle = entreDeuxVolley([S(17), S(19)])
    assert.equal(partielle.corridor.open, true)
    assert.equal(partielle.closing, null)
    assert.equal(partielle.closed, false)
    assert.equal(partielle.points, 0)

    assert.equal(entreDeuxVolley([]).corridor.reason, 'incomplete')
    assert.equal(entreDeuxVolley([]).points, 0)
  })
})

describe('Around the Clock', () => {
  it('fixe le cadre : segments, trois modes et ordres', () => {
    assert.equal(CLOCK_DARTS, 3)
    assert.equal(CLOCK_BULL, 'BULL')
    assert.equal(CLOCK_MISS, 'miss')
    assert.deepEqual(CLOCK_SEGMENTS, ['single', 'singleSmall', 'singleBig', 'double', 'triple'])
    assert.deepEqual(CLOCK_MODES, ['one', 'three', 'until'])
    assert.deepEqual(CLOCK_ORDERS, ['asc', 'desc', 'cw', 'ccw', 'random'])

    const byKind = (kind) => CLOCK_MODES.filter((id) => CLOCK_MODE_INFO[id].kind === kind)
    assert.deepEqual(byKind('score'), ['one', 'three'])
    assert.deepEqual(byKind('race'), ['until'])
    assert.deepEqual(CLOCK_MODES.map((id) => CLOCK_MODE_INFO[id].maxHits), [1, 3, 1])
    assert.deepEqual(CLOCK_MODES.map((id) => CLOCK_MODE_INFO[id].turnSteps), [3, 1, 3])
    assert.equal(clockMode('inconnu').id, 'one')
    assert.equal(clockSegmentLabel('singleBig'), 'Grand simple')
    assert.equal(clockOrderLabel('cw'), 'Horaire')
    assert.equal(CLOCK_ORDER_LABELS.random, 'Aléatoire')
    assert.equal(CLOCK_SEGMENT_LABELS.double, 'Double')
    assert.deepEqual(
      CLOCK_MODES.map((id) => CLOCK_MODE_INFO[id].label),
      ['1 fléchette par cible', '3 fléchettes par cible', 'Jusqu’à toucher la cible'],
    )
  })

  it('construit les cinq ordres, et le Bull final en dernier', () => {
    const asc = Array.from({ length: 20 }, (_, index) => index + 1)
    assert.deepEqual(clockOrder('asc'), asc)
    assert.deepEqual(clockOrder('desc'), Array.from({ length: 20 }, (_, index) => 20 - index))
    assert.deepEqual(clockOrder('cw'), RING_ORDER)
    assert.deepEqual(
      clockOrder('ccw'),
      [20, 5, 12, 9, 14, 11, 8, 16, 7, 19, 3, 17, 2, 15, 10, 6, 13, 4, 18, 1],
    )
    assert.equal(CLOCK_CCW_ORDER[0], RING_ORDER[0], 'anti-horaire : le 20 en tête')
    assert.equal(CLOCK_CCW_ORDER[1], 5)

    for (const order of ['asc', 'desc', 'cw', 'ccw']) {
      for (const list of [clockOrder(order), clockSequence(order), clockSequence(order, { bull: false })]) {
        const numbers = list.filter((target) => target !== CLOCK_BULL)
        assert.deepEqual([...numbers].sort((a, b) => a - b), asc, `${order} : les 20 numéros, sans doublon`)
      }
      assert.equal(clockSequence(order).at(-1), CLOCK_BULL, `${order} : Bull final en dernier`)
      assert.equal(clockSequence(order).length, 21)
      assert.equal(clockSequence(order, { bull: false }).length, 20)
      assert.ok(!clockSequence(order, { bull: false }).includes(CLOCK_BULL))
    }
  })

  it('tire un ordre aléatoire reproductible avec la graine fournie', () => {
    const seeded = (initial) => {
      let seed = initial
      return () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296
        return seed / 4294967296
      }
    }
    const a = clockOrder('random', seeded(7))
    const b = clockOrder('random', seeded(7))
    const c = clockOrder('random', seeded(99))
    assert.deepEqual(a, b, 'même graine, même ordre')
    assert.notDeepEqual(a, c, 'graine différente, ordre différent')
    assert.deepEqual([...a].sort((x, y) => x - y), Array.from({ length: 20 }, (_, index) => index + 1))

    const sequence = clockSequence('random', { random: seeded(3) })
    assert.equal(sequence.length, 21)
    assert.equal(sequence.at(-1), CLOCK_BULL, 'le Bull final reste en dernier')
    assert.equal(new Set(sequence.slice(0, 20)).size, 20)
  })

  it('libelle les cibles et rappelle que le Bull final accepte 25 comme 50', () => {
    assert.equal(clockTargetLabel('single', 7), 'Simple 7')
    assert.equal(clockTargetLabel('singleSmall', 7), 'Petit simple 7')
    assert.equal(clockTargetLabel('singleBig', 7), 'Grand simple 7')
    assert.equal(clockTargetLabel('double', 7), 'Double 7')
    assert.equal(clockTargetLabel('triple', 20), 'Triple 20')
    assert.ok(clockTargetHint('singleSmall', 7).includes('intérieure'))
    assert.ok(clockTargetHint('singleBig', 7).includes('extérieure'))

    for (const segment of CLOCK_SEGMENTS) {
      assert.equal(clockTargetLabel(segment, CLOCK_BULL), 'Bull')
      const hint = clockTargetHint(segment, CLOCK_BULL)
      assert.ok(hint.includes('25'), `${segment} : le Bull extérieur (25) compte`)
      assert.ok(hint.includes('50'), `${segment} : le Bullseye (50) compte`)
    }
  })

  it('propose HIT / MISS, ou 1 / 2 / 3 / MISS en « 3 fléchettes par cible »', () => {
    assert.deepEqual(
      clockChoices('one').map((choice) => choice.label),
      ['HIT', 'MISS'],
    )
    assert.deepEqual(
      clockChoices('until').map((choice) => choice.label),
      ['HIT', 'MISS'],
    )
    assert.deepEqual(
      clockChoices('three').map((choice) => choice.label),
      ['1', '2', '3', 'MISS'],
    )
    assert.deepEqual(
      clockChoices('three').map((choice) => choice.hits),
      [1, 2, 3, 0],
    )
    assert.deepEqual(
      clockChoices('one').map((choice) => choice.value),
      ['1', CLOCK_MISS],
    )
    assert.equal(clockChoices('three')[3].value, CLOCK_MISS)

    assert.equal(clockHitsOf('one', '1'), 1)
    assert.equal(clockHitsOf('one', CLOCK_MISS), 0)
    assert.equal(clockHitsOf('one', '2'), 0, 'un seul hit possible en « 1 fléchette »')
    assert.equal(clockHitsOf('three', '2'), 2)
    assert.equal(clockHitsOf('three', '3'), 3)
    assert.equal(clockHitsOf('three', '4'), 0)
    assert.equal(clockHitsOf('three', CLOCK_MISS), 0)
  })

  it('juge un appui : les modes au score avancent toujours, la course suit HIT / MISS', () => {
    // 1 fléchette / cible : HIT = 1 hit, MISS = 0 hit, la cible avance dans les deux cas.
    assert.deepEqual(clockDecision('one', '1'), { hits: 1, advance: true, validated: true })
    assert.deepEqual(clockDecision('one', CLOCK_MISS), { hits: 0, advance: true, validated: false })

    // 3 fléchettes / cible : 1, 2 ou 3 hits, MISS = 0 ; la cible avance toujours.
    for (const [value, expected] of [['1', 1], ['2', 2], ['3', 3]]) {
      assert.deepEqual(clockDecision('three', value), { hits: expected, advance: true, validated: true })
    }
    assert.deepEqual(clockDecision('three', CLOCK_MISS), { hits: 0, advance: true, validated: false })
    assert.deepEqual(clockDecision('three', '9'), { hits: 0, advance: true, validated: false })

    // Jusqu’à toucher : HIT valide et avance ; MISS ne fait rien avancer.
    assert.deepEqual(clockDecision('until', '1'), { hits: 1, advance: true, validated: true })
    assert.deepEqual(clockDecision('until', CLOCK_MISS), { hits: 0, advance: false, validated: false })
  })

  it('enchaîne 3 appuis par volée en « 1 fléchette / cible » et « Jusqu’à toucher », un seul en « 3 fléchettes / cible »', () => {
    for (const mode of ['one', 'until']) {
      assert.equal(clockTurnDone(mode, { darts: 1 }), false, `${mode} : la volée continue après la 1re fléchette`)
      assert.equal(clockTurnDone(mode, { darts: 2 }), false, `${mode} : la volée continue après la 2e fléchette`)
      assert.equal(clockTurnDone(mode, { darts: 3 }), true, `${mode} : 3 fléchettes, puis la main passe`)
      assert.equal(
        clockTurnDone(mode, { darts: 1, sequenceDone: true }),
        true,
        `${mode} : séquence épuisée avant la fin de la volée`,
      )
    }
    assert.equal(clockTurnDone('three', { darts: 1 }), true, '3 fléchettes / cible : un appui par tour')
  })

  it('désigne les meneurs des modes au score', () => {
    const players = (...scores) => scores.map((score) => ({ score }))
    assert.deepEqual(clockLeaders(players(5, 5, 3)), [0, 1], 'égalité en tête')
    assert.deepEqual(clockLeaders(players(2, 4, 4)), [1, 2])
    assert.deepEqual(clockLeaders(players(7)), [0])
    assert.deepEqual(clockLeaders(players(0, 0)), [0, 1], 'égalité à zéro comprise')
    assert.deepEqual(clockLeaders([]), [])
  })

  it('départage au Bull : un seul touche gagne, sinon on rejoue ou on resserre', () => {
    // Deux joueurs : un seul touche → il gagne.
    assert.deepEqual(clockBullRound([0, 1], [true, false]), { winner: 0, survivors: [] })
    assert.deepEqual(clockBullRound([0, 1], [false, true]), { winner: 1, survivors: [] })
    // Tous touchent ou tous manquent → nouveau tour, mêmes joueurs.
    assert.deepEqual(clockBullRound([0, 1], [true, true]), { winner: null, survivors: [0, 1] })
    assert.deepEqual(clockBullRound([0, 1], [false, false]), { winner: null, survivors: [0, 1] })
    // Trois joueurs : seuls ceux qui touchent restent en lice.
    assert.deepEqual(clockBullRound([0, 1, 2], [true, true, false]), { winner: null, survivors: [0, 1] })
    assert.deepEqual(clockBullRound([0, 1, 2], [true, true, true]), { winner: null, survivors: [0, 1, 2] })
    // Le tour suivant entre les rescapés peut conclure.
    assert.deepEqual(clockBullRound([0, 1], [false, true]), { winner: 1, survivors: [] })
    // Un seul joueur en lice qui touche : il gagne.
    assert.deepEqual(clockBullRound([2], [true]), { winner: 2, survivors: [] })
  })
})

describe('Shanghai', () => {
  it('fixe le cadre : deux modes, trois anneaux et trois fléchettes par volée', () => {
    assert.equal(SHANGHAI_DARTS, 3)
    assert.deepEqual(SHANGHAI_MODES, ['1-7', '1-20'])
    assert.deepEqual(SHANGHAI_RINGS, ['single', 'double', 'triple'])
    assert.deepEqual(SHANGHAI_RING_LABELS, { single: 'Simple', double: 'Double', triple: 'Triple' })
    assert.equal(SHANGHAI_MODE_INFO['1-7'].label, 'Classic 1 à 7')
    assert.equal(SHANGHAI_MODE_INFO['1-20'].label, 'Classic 1 à 20')
    assert.equal(shanghaiLast('1-7'), 7)
    assert.equal(shanghaiLast('1-20'), 20)
    assert.deepEqual(shanghaiTargets('1-7'), [1, 2, 3, 4, 5, 6, 7])
    assert.deepEqual(
      shanghaiTargets('1-20'),
      Array.from({ length: 20 }, (_, index) => index + 1),
    )
    assert.equal(shanghaiMode('inconnu').id, '1-7', 'un mode inconnu retombe sur Classic 1 à 7')
    assert.equal(shanghaiRingLabel('double'), 'Double')
    assert.equal(shanghaiRingLabel('inconnu'), '—')
    assert.deepEqual(SHANGHAI_RINGS.map(shanghaiRingFactor), [1, 2, 3])
  })

  it('ne compte que le numéro visé : simple = n, double = 2n, triple = 3n', () => {
    assert.deepEqual(gradeShanghaiDart(3, sectorDart(3)), { points: 3, hit: true, ring: 'single' })
    assert.deepEqual(gradeShanghaiDart(3, sectorDart(3, 2)), { points: 6, hit: true, ring: 'double' })
    assert.deepEqual(gradeShanghaiDart(3, sectorDart(3, 3)), { points: 9, hit: true, ring: 'triple' })
    assert.deepEqual(gradeShanghaiDart(20, sectorDart(20, 3)), { points: 60, hit: true, ring: 'triple' })

    // Un autre numéro, le Bull et un manqué ne rapportent rien.
    assert.deepEqual(gradeShanghaiDart(3, sectorDart(4)), { points: 0, hit: false, ring: null })
    assert.deepEqual(gradeShanghaiDart(3, sectorDart(20, 3)), { points: 0, hit: false, ring: null })
    assert.deepEqual(gradeShanghaiDart(3, bullDart(25)), { points: 0, hit: false, ring: null })
    assert.deepEqual(gradeShanghaiDart(3, bullDart(50)), { points: 0, hit: false, ring: null })
    assert.deepEqual(gradeShanghaiDart(3, missDart()), { points: 0, hit: false, ring: null })
    assert.equal(gradeShanghaiDart(3, sectorDart(3, 4)).hit, false, 'un anneau inconnu ne compte pas')
  })

  it('additionne une volée et reconnaît un Shanghai dans n’importe quel ordre', () => {
    const s = sectorDart(3)
    const d = sectorDart(3, 2)
    const t = sectorDart(3, 3)
    const orders = [
      [s, d, t],
      [s, t, d],
      [d, s, t],
      [d, t, s],
      [t, s, d],
      [t, d, s],
    ]

    for (const darts of orders) {
      const volley = gradeShanghaiVolley(3, darts)
      assert.equal(volley.points, 18, '3 + 6 + 9 = 18')
      assert.equal(volley.complete, true)
      assert.equal(volley.shanghai, true)
      assert.deepEqual(volley.rings, ['single', 'double', 'triple'])
    }
  })

  it('ne confond pas une volée ordinaire avec un Shanghai', () => {
    // Deux simples et un double : 12 points, pas de Shanghai.
    const twoSingles = gradeShanghaiVolley(3, [sectorDart(3), sectorDart(3), sectorDart(3, 2)])
    assert.equal(twoSingles.points, 12)
    assert.equal(twoSingles.shanghai, false)
    assert.equal(twoSingles.complete, true)
    assert.deepEqual(twoSingles.rings, ['single', 'double'])

    // Un manqué ou un autre numéro casse le Shanghai.
    const missed = gradeShanghaiVolley(3, [sectorDart(3), sectorDart(3, 2), missDart()])
    assert.equal(missed.points, 9)
    assert.equal(missed.shanghai, false)
    assert.deepEqual(missed.rings, ['single', 'double'])

    const wrongNumber = gradeShanghaiVolley(3, [sectorDart(3), sectorDart(3, 2), sectorDart(4, 3)])
    assert.equal(wrongNumber.points, 9)
    assert.equal(wrongNumber.shanghai, false)

    // Volée incomplète : les points sont déjà là, pas le Shanghai.
    const partial = gradeShanghaiVolley(3, [sectorDart(3), sectorDart(3, 2)])
    assert.equal(partial.points, 9)
    assert.equal(partial.complete, false)
    assert.equal(partial.shanghai, false)

    const empty = gradeShanghaiVolley(3, [])
    assert.equal(empty.points, 0)
    assert.equal(empty.complete, false)
    assert.equal(empty.shanghai, false)
    assert.deepEqual(empty.rings, [])
  })

  it('désigne l’anneau qui compléterait un Shanghai', () => {
    assert.equal(shanghaiClosing(3, [sectorDart(3), sectorDart(3, 2)]), 'triple')
    assert.equal(shanghaiClosing(3, [sectorDart(3), sectorDart(3, 3)]), 'double')
    assert.equal(shanghaiClosing(3, [sectorDart(3, 2), sectorDart(3, 3)]), 'single')
    assert.equal(shanghaiClosing(3, [sectorDart(3)]), null, 'un seul anneau ne suffit pas')
    assert.equal(
      shanghaiClosing(3, [sectorDart(3), sectorDart(3)]),
      null,
      'deux fois le même anneau',
    )
    assert.equal(
      shanghaiClosing(3, [sectorDart(3), sectorDart(3, 2), sectorDart(3, 3)]),
      null,
      'Shanghai déjà fait',
    )
    assert.equal(shanghaiClosing(3, []), null)
  })

  it('désigne les joueurs à égalité en tête du score', () => {
    const players = (...scores) => scores.map((score) => ({ score }))
    assert.deepEqual(shanghaiLeaders(players(5, 5, 3)), [0, 1])
    assert.deepEqual(shanghaiLeaders(players(2, 4, 4)), [1, 2])
    assert.deepEqual(shanghaiLeaders(players(7)), [0])
    assert.deepEqual(shanghaiLeaders(players(0, 0)), [0, 1])
    assert.deepEqual(shanghaiLeaders([]), [])
  })
})

describe('Conquête de cible', () => {
  /** Plateau de départ à 20 territoires neutres. */
  const board = () => cibleBoard()
  /** Applique une suite de jets `[playerIndex, dart]` et rend le plateau. */
  const play = (moves, start = board()) =>
    moves.reduce(
      (territories, [player, dart]) => applyCibleDart(territories, player, dart).territories,
      start,
    )

  it('fixe le cadre : vingt territoires, deux comptages, trois fléchettes', () => {
    assert.equal(CIBLE_DARTS, 3)
    assert.deepEqual(CIBLE_TERRITORIES, Array.from({ length: 20 }, (_, index) => index + 1))
    assert.deepEqual(CIBLE_SCORINGS, ['face', 'points'])
    assert.equal(CIBLE_SCORING_INFO.face.label, 'Valeur faciale')
    assert.equal(CIBLE_SCORING_INFO.points.label, '1 pt / 2 pts verrouillé')
    assert.equal(cibleScoring('inconnu').id, 'face', 'un comptage inconnu retombe sur la valeur faciale')
    assert.deepEqual(CIBLE_EFFECTS, [
      'miss',
      'capture',
      'capture-lock',
      'lock',
      'steal',
      'steal-lock',
      'owned',
      'protected',
    ])

    const start = board()
    assert.equal(start.length, 20)
    assert.ok(start.every((cell) => cell.owner === null && cell.locked === false))
  })

  it('reconnaît les fléchettes du jeu', () => {
    assert.equal(isCibleDart(sectorDart(1)), true)
    assert.equal(isCibleDart(sectorDart(20, 3)), true)
    assert.equal(isCibleDart(missDart()), true)
    assert.equal(isCibleDart(bullDart(25)), false)
    assert.equal(isCibleDart(bullDart(50)), false)
    assert.equal(isCibleDart(sectorDart(21)), false)
    assert.equal(isCibleDart(sectorDart(0)), false)
    assert.equal(isCibleDart(sectorDart(5, 4)), false)
    assert.equal(isCibleDart(sectorDart(5, 0)), false)
    assert.equal(isCibleDart(null), false)
  })

  it('un Simple capture un territoire neutre et le laisse ouvert', () => {
    const start = board()
    const result = applyCibleDart(start, 0, sectorDart(5))
    assert.equal(result.effect, 'capture')
    assert.equal(result.number, 5)
    assert.equal(result.victim, null)
    assert.deepEqual(result.territories[4], { owner: 0, locked: false })
    assert.deepEqual(result.territories[3], { owner: null, locked: false }, 'les voisins restent neutres')
    assert.deepEqual(start[4], { owner: null, locked: false }, 'le plateau de départ n’est pas modifié')
  })

  it('un Double ou un Triple capture et verrouille d’emblée un territoire neutre', () => {
    for (const factor of [2, 3]) {
      const result = applyCibleDart(board(), 1, sectorDart(20, factor))
      assert.equal(result.effect, 'capture-lock')
      assert.equal(result.number, 20)
      assert.equal(result.victim, null)
      assert.deepEqual(result.territories[19], { owner: 1, locked: true })
    }
  })

  it('un Simple adverse vole un territoire ouvert ; un Double/Triple le vole et le verrouille', () => {
    const owned = play([[0, sectorDart(7)]])
    const stolen = applyCibleDart(owned, 1, sectorDart(7))
    assert.equal(stolen.effect, 'steal')
    assert.equal(stolen.victim, 0)
    assert.deepEqual(stolen.territories[6], { owner: 1, locked: false })

    const locked = applyCibleDart(stolen.territories, 0, sectorDart(7, 3))
    assert.equal(locked.effect, 'steal-lock')
    assert.equal(locked.victim, 1)
    assert.deepEqual(locked.territories[6], { owner: 0, locked: true })
  })

  it('le propriétaire verrouille son propre territoire ouvert en Double ou Triple', () => {
    const owned = play([[0, sectorDart(12)]])
    const simple = applyCibleDart(owned, 0, sectorDart(12))
    assert.equal(simple.effect, 'owned', 'un Simple sur son propre territoire ne fait rien')
    assert.deepEqual(simple.territories[11], { owner: 0, locked: false })

    for (const factor of [2, 3]) {
      const locked = applyCibleDart(owned, 0, sectorDart(12, factor))
      assert.equal(locked.effect, 'lock')
      assert.equal(locked.victim, null)
      assert.deepEqual(locked.territories[11], { owner: 0, locked: true })
    }
  })

  it('un territoire verrouillé ne se reprend plus, quel que soit le tireur', () => {
    const lockedByZero = play([[0, sectorDart(9, 2)]])
    for (const [player, dart] of [
      [1, sectorDart(9)],
      [1, sectorDart(9, 2)],
      [1, sectorDart(9, 3)],
      [0, sectorDart(9)],
      [0, sectorDart(9, 3)],
    ]) {
      const result = applyCibleDart(lockedByZero, player, dart)
      assert.equal(result.effect, 'protected')
      assert.equal(result.number, 9)
      assert.equal(result.victim, null)
      assert.deepEqual(result.territories[8], { owner: 0, locked: true })
    }
  })

  it('le Bull, le manqué et un secteur invalide n’ont aucun effet', () => {
    const owned = play([[0, sectorDart(5)]])
    for (const dart of [missDart(), bullDart(25), bullDart(50), sectorDart(21), sectorDart(5, 4)]) {
      const result = applyCibleDart(owned, 1, dart)
      assert.equal(result.effect, 'miss')
      assert.equal(result.number, null)
      assert.equal(result.victim, null)
      assert.deepEqual(result.territories, owned)
    }
  })

  it('annonce l’effet d’un jet sans toucher au plateau', () => {
    const start = board()
    const ownedOpen = play([[0, sectorDart(4)]])
    const ownedLocked = play([[0, sectorDart(4, 2)]])

    assert.equal(ciblePreview(start, 0, 4, 1), 'capture')
    assert.equal(ciblePreview(start, 0, 4, 2), 'capture-lock')
    assert.equal(ciblePreview(start, 0, 4, 3), 'capture-lock')
    assert.equal(ciblePreview(ownedOpen, 0, 4, 1), 'owned')
    assert.equal(ciblePreview(ownedOpen, 0, 4, 2), 'lock')
    assert.equal(ciblePreview(ownedOpen, 1, 4, 1), 'steal')
    assert.equal(ciblePreview(ownedOpen, 1, 4, 2), 'steal-lock')
    assert.equal(ciblePreview(ownedLocked, 0, 4, 3), 'protected')
    assert.equal(ciblePreview(ownedLocked, 1, 4, 3), 'protected')
    assert.equal(ciblePreview(start, 0, 99, 1), 'miss')
  })

  it('compte les territoires neutres, contrôlés et verrouillés', () => {
    const taken = play([
      [0, sectorDart(5)],
      [0, sectorDart(6, 2)],
      [1, sectorDart(7)],
      [1, sectorDart(8)],
      [1, sectorDart(8, 3)],
    ])

    assert.equal(cibleNeutralCount(taken), 16)
    assert.equal(cibleAllTaken(taken), false)
    assert.equal(cibleOwnedCount(taken, 0), 2)
    assert.equal(cibleLockedCount(taken, 0), 1)
    assert.equal(cibleOwnedCount(taken, 1), 2)
    assert.equal(cibleLockedCount(taken, 1), 1)
    assert.equal(cibleOwnedCount(taken, 2), 0)
    assert.equal(cibleLockedCount(taken, 2), 0)

    const full = play(CIBLE_TERRITORIES.map((number) => [0, sectorDart(number)]))
    assert.equal(cibleNeutralCount(full), 0)
    assert.equal(cibleAllTaken(full), true)
    assert.equal(cibleOwnedCount(full, 0), 20)
    assert.equal(cibleLockedCount(full, 0), 0)
  })

  it('décompte en valeur faciale, verrouillé ou non', () => {
    // Joueur 0 : 18 ouvert + 3 verrouillé + 5 ouvert = 26 ; joueur 1 : 20 ouvert = 20.
    const taken = play([
      [0, sectorDart(18)],
      [0, sectorDart(3, 2)],
      [0, sectorDart(5)],
      [1, sectorDart(20)],
    ])
    assert.equal(cibleScore(taken, 0, 'face'), 26)
    assert.equal(cibleScore(taken, 1, 'face'), 20)
    assert.equal(cibleScore(taken, 2, 'face'), 0)
    assert.equal(cibleScore(taken, 0), 26, 'valeur faciale par défaut')

    // Le verrou ne change pas le prix facial : 3 verrouillé reste 3.
    const lockedBoard = play([
      [0, sectorDart(18)],
      [0, sectorDart(3, 3)],
      [0, sectorDart(5, 2)],
    ])
    assert.equal(cibleScore(lockedBoard, 0, 'face'), 26)
  })

  it('décompte en 1 pt / 2 pts verrouillé', () => {
    const taken = play([
      [0, sectorDart(18)],
      [0, sectorDart(3, 2)],
      [0, sectorDart(5, 3)],
      [1, sectorDart(20)],
    ])
    assert.equal(cibleScore(taken, 0, 'points'), 5, 'un ouvert + deux verrouillés = 1 + 2 + 2')
    assert.equal(cibleScore(taken, 1, 'points'), 1, 'un ouvert = 1')
    assert.equal(cibleScore(taken, 2, 'points'), 0)
  })

  it('désigne les vainqueurs : plus de points, puis plus de verrouillés, puis égalité partagée', () => {
    // Joueur 0 : 1 et 2 ouverts ; joueur 1 : le 3 verrouillé. Même score dans
    // les deux comptages, le joueur 1 l'emporte au nombre de verrouillés.
    const tieOnLocked = board()
    tieOnLocked[0] = { owner: 0, locked: false }
    tieOnLocked[1] = { owner: 0, locked: false }
    tieOnLocked[2] = { owner: 1, locked: true }

    const face = cibleStandings(tieOnLocked, 2, 'face')
    assert.deepEqual(face.map((entry) => entry.score), [3, 3])
    assert.deepEqual(cibleWinners(face), [1], 'valeur faciale : départagé aux verrouillés')
    assert.deepEqual(face[1], { index: 1, score: 3, owned: 1, locked: 1 })

    const points = cibleStandings(tieOnLocked, 2, 'points')
    assert.deepEqual(points.map((entry) => entry.score), [2, 2])
    assert.deepEqual(cibleWinners(points), [1], '1 / 2 pts : départagé aux verrouillés')

    // Égalité parfaite en valeur faciale : 1 + 2 = 3 chacun, aucun verrou.
    const perfectTie = board()
    perfectTie[0] = { owner: 0, locked: false }
    perfectTie[1] = { owner: 0, locked: false }
    perfectTie[2] = { owner: 1, locked: false }
    assert.deepEqual(cibleWinners(cibleStandings(perfectTie, 2, 'face')), [0, 1])

    // Égalité parfaite en 1 / 2 pts : 1 ouvert + 1 verrouillé = 3 chacun.
    const pointsTie = board()
    pointsTie[0] = { owner: 0, locked: false }
    pointsTie[1] = { owner: 0, locked: true }
    pointsTie[2] = { owner: 1, locked: false }
    pointsTie[3] = { owner: 1, locked: true }
    assert.deepEqual(cibleWinners(cibleStandings(pointsTie, 2, 'points')), [0, 1])

    // Trois joueurs à égalité de score : seuls ceux qui ont le plus de verrous restent.
    const threeWay = [
      { index: 0, score: 5, owned: 2, locked: 1 },
      { index: 1, score: 5, owned: 2, locked: 1 },
      { index: 2, score: 5, owned: 3, locked: 0 },
      { index: 3, score: 4, owned: 1, locked: 1 },
    ]
    assert.deepEqual(cibleWinners(threeWay), [0, 1])

    // Un seul joueur en tête, et cas vide.
    assert.deepEqual(
      cibleWinners([
        { index: 0, score: 10, owned: 1, locked: 0 },
        { index: 1, score: 12, owned: 2, locked: 1 },
      ]),
      [1],
    )
    assert.deepEqual(cibleWinners([]), [])
    assert.deepEqual(cibleStandings(board(), 0, 'face'), [])
  })
})

describe('Marée montante', () => {
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => from + index)

  it('fixe le cadre : six tours de trois fléchettes, vingt segments, deux variantes', () => {
    assert.equal(MAREE_DARTS, 3)
    assert.equal(MAREE_ROUNDS, 6)
    assert.equal(MAREE_SHORE, 11)
    assert.deepEqual(MAREE_SEGMENTS, range(1, 20))
    assert.deepEqual(MAREE_VALUES, [0, 1, 3])
    assert.deepEqual(MAREE_VARIANTS, ['accumule', 'unique'])
    assert.equal(MAREE_VARIANT_INFO.accumule.label, 'Crêtes cumulées')
    assert.equal(MAREE_VARIANT_INFO.unique.label, '1 seul segment à 3 pts')
    assert.equal(mareeVariant('inconnue').id, 'accumule', 'une variante inconnue retombe sur les crêtes cumulées')
  })

  it('reconnaît les fléchettes du jeu', () => {
    assert.equal(isMareeDart(sectorDart(1)), true)
    assert.equal(isMareeDart(sectorDart(20, 3)), true)
    assert.equal(isMareeDart(missDart()), true)
    assert.equal(isMareeDart(bullDart(25)), false)
    assert.equal(isMareeDart(bullDart(50)), false)
    assert.equal(isMareeDart(sectorDart(21)), false)
    assert.equal(isMareeDart(sectorDart(0)), false)
    assert.equal(isMareeDart(sectorDart(5, 4)), false)
    assert.equal(isMareeDart(sectorDart(5, 0)), false)
    assert.equal(isMareeDart(null), false)
  })

  it('aucune crête au tour 1, puis les crêtes cumulées montent 11, 12, 13, 14, 15', () => {
    assert.deepEqual(mareeCrests(1), [])
    assert.deepEqual(mareeCrests(2), [11])
    assert.deepEqual(mareeCrests(3), [11, 12])
    assert.deepEqual(mareeCrests(4), [11, 12, 13])
    assert.deepEqual(mareeCrests(5), [11, 12, 13, 14])
    assert.deepEqual(mareeCrests(6), [11, 12, 13, 14, 15])
    assert.deepEqual(mareeCrests(2, 'accumule'), [11])
  })

  it('en variante « 1 seul segment à 3 pts », la crête mobile se déplace chaque tour', () => {
    assert.deepEqual(mareeCrests(1, 'unique'), [])
    assert.deepEqual(mareeCrests(2, 'unique'), [11])
    assert.deepEqual(mareeCrests(3, 'unique'), [12])
    assert.deepEqual(mareeCrests(4, 'unique'), [13])
    assert.deepEqual(mareeCrests(5, 'unique'), [14])
    assert.deepEqual(mareeCrests(6, 'unique'), [15])
  })

  it('borne le tour entre 1 et 6', () => {
    assert.deepEqual(mareeCrests(0), [], 'avant le tour 1, aucune crête')
    assert.deepEqual(mareeCrests(-3), [])
    assert.deepEqual(mareeCrests(99), range(11, 15), 'après le tour 6, la marée ne monte plus')
    assert.deepEqual(mareeCrests(99, 'unique'), [15])
  })

  it('vaut 0 pour 1 à 10, 1 pour l’émergée et 3 pour la crête', () => {
    for (const number of range(1, 10)) {
      for (let round = 1; round <= 6; round += 1) {
        assert.equal(mareeValue(number, round), 0, `le ${number} reste immergé au tour ${round}`)
        assert.equal(mareeValue(number, round, 'unique'), 0)
      }
    }
    for (const number of range(11, 20)) assert.equal(mareeValue(number, 1), 1, `tour 1 : le ${number} émerge à 1 pt`)

    assert.equal(mareeValue(11, 2), 3)
    assert.equal(mareeValue(12, 2), 1, 'au tour 2, le 12 reste à 1 pt')
    assert.equal(mareeValue(11, 6), 3)
    assert.equal(mareeValue(15, 6), 3)
    assert.equal(mareeValue(16, 6), 1)

    // Variante crête unique : le numéro précédent retombe à 1 pt.
    assert.equal(mareeValue(11, 3, 'unique'), 1)
    assert.equal(mareeValue(12, 3, 'unique'), 3)
    assert.equal(mareeValue(13, 3, 'unique'), 1)
    assert.equal(mareeValue(15, 6, 'unique'), 3)
    assert.equal(mareeValue(14, 6, 'unique'), 1)

    // Hors cible, un numéro invalide ne vaut rien.
    assert.equal(mareeValue(0, 3), 0)
    assert.equal(mareeValue(21, 3), 0)
    assert.equal(mareeValue(11.5, 3), 0)
    assert.equal(mareeValue(undefined, 3), 0)
  })

  it('liste les segments encore émergés à 1 pt', () => {
    assert.deepEqual(mareeEmerged(1), range(11, 20))
    assert.deepEqual(mareeEmerged(2), range(12, 20))
    assert.deepEqual(mareeEmerged(6), range(16, 20))
    assert.deepEqual(mareeEmerged(3, 'unique'), [11, ...range(13, 20)])
    assert.deepEqual(mareeEmerged(6, 'unique'), [...range(11, 14), ...range(16, 20)])
  })

  it('applique les multiplicateurs : Simple ×1, Double ×2, Triple ×3, jamais sous zéro', () => {
    // Tour 1 : le 11 émerge (1 pt), le 20 aussi, le 5 est immergé.
    assert.deepEqual(mareeDartResult(sectorDart(11), 1), { base: 1, points: 1 })
    assert.deepEqual(mareeDartResult(sectorDart(11, 2), 1), { base: 1, points: 2 })
    assert.deepEqual(mareeDartResult(sectorDart(20, 3), 1), { base: 1, points: 3 })
    assert.deepEqual(mareeDartResult(sectorDart(5, 3), 1), { base: 0, points: 0 }, 'un Triple sur 0 pt reste à 0 pt')
    assert.deepEqual(mareeDartResult(sectorDart(10, 2), 1), { base: 0, points: 0 }, 'un Double sur 0 pt reste à 0 pt')

    // Tour 2 : le 11 est en crête (3 pts) — S11 = 3, D11 = 6, T11 = 9.
    assert.equal(mareeDartScore(sectorDart(11), 2), 3)
    assert.equal(mareeDartScore(sectorDart(11, 2), 2), 6)
    assert.equal(mareeDartScore(sectorDart(11, 3), 2), 9)
    assert.equal(mareeDartScore(sectorDart(12, 3), 2), 3, 'le 12 émergé en Triple vaut 3 × 1')
    assert.equal(mareeDartScore(sectorDart(10, 3), 2), 0)

    // Tour 6, crêtes cumulées : 11 à 15 à 3 pts, 16 à 20 à 1 pt.
    assert.equal(mareeDartScore(sectorDart(15, 3), 6), 9)
    assert.equal(mareeDartScore(sectorDart(16, 3), 6), 3)
    assert.equal(mareeDartScore(sectorDart(11), 6), 3)

    // Variante crête unique au tour 3 : le 12 à 3 pts, le 11 retombé à 1 pt.
    assert.equal(mareeDartScore(sectorDart(12, 3), 3, 'unique'), 9)
    assert.equal(mareeDartScore(sectorDart(11, 3), 3, 'unique'), 3)
    assert.equal(mareeDartScore(sectorDart(11, 3), 3), 9, 'en crêtes cumulées, le 11 reste à 3 pts')

    // Bull, manqué et jet invalide : 0 pt.
    assert.deepEqual(mareeDartResult(missDart(), 4), { base: 0, points: 0 })
    assert.equal(mareeDartScore(bullDart(50), 4), 0)
    assert.equal(mareeDartScore(bullDart(25), 4), 0)
    assert.equal(mareeDartScore(null, 4), 0)
  })

  it('résume les crêtes et les plages de numéros', () => {
    assert.deepEqual([1, 2, 3, 4, 5].map((round) => mareeCrestLabel(round)), ['—', '11', '11–12', '11–13', '11–14'])
    assert.equal(mareeCrestLabel(6), '11–15')
    assert.equal(mareeCrestLabel(4, 'unique'), '13')
    assert.equal(mareeRangeLabel([11, 12, 13, 15]), '11–13, 15')
    assert.equal(mareeRangeLabel([15, 13]), '13, 15')
    assert.equal(mareeRangeLabel([20]), '20')
    assert.equal(mareeRangeLabel([]), '')
  })

  it('désigne les joueurs à égalité en tête du score', () => {
    assert.deepEqual(mareeLeaders([{ score: 10 }, { score: 12 }, { score: 12 }]), [1, 2])
    assert.deepEqual(mareeLeaders([{ score: 4 }, { score: 9 }]), [1])
    assert.deepEqual(mareeLeaders([{ score: 0 }, { score: 0 }]), [0, 1], 'aucun point : victoire partagée')
    assert.deepEqual(mareeLeaders([]), [])
  })

  it('une partie de deux joueurs : la marée monte après chaque tour complet', () => {
    // Volée simulée : chaque joueur tire trois fois, la marée monte après le dernier.
    const players = [{ score: 0 }, { score: 0 }]
    let round = 1
    const throwVolley = (playerIndex, darts) => {
      for (const dart of darts) players[playerIndex].score += mareeDartScore(dart, round)
      if (playerIndex === 1 && round < MAREE_ROUNDS) round += 1
    }

    // Tour 1 : J1 T11 (3), J2 T11 (3) ; tour 2 : le 11 passe à 3 pts.
    throwVolley(0, [sectorDart(11, 3), sectorDart(20), sectorDart(5, 3)])
    throwVolley(1, [sectorDart(11, 3), sectorDart(12, 2), missDart()])
    assert.equal(round, 2)
    assert.equal(players[0].score, 4)
    assert.equal(players[1].score, 5)

    // Tour 2 : J1 T11 (9) ; J2 D12 (2) puis S12 (1) — le 12 n'est encore qu'à 1 pt.
    throwVolley(0, [sectorDart(11, 3), missDart(), missDart()])
    throwVolley(1, [sectorDart(12, 2), sectorDart(12), missDart()])
    assert.equal(round, 3)
    assert.equal(players[0].score, 13)
    assert.equal(players[1].score, 8)

    assert.deepEqual(mareeLeaders(players), [0])
  })
})

describe('Guerre des Couleurs', () => {
  // Anneaux rouges : les numéros noirs de la cible ; anneaux verts : les crèmes.
  const ROUGES = [2, 3, 7, 8, 10, 12, 13, 14, 18, 20]
  const VERTS = [1, 4, 5, 6, 9, 11, 15, 16, 17, 19]

  it('fixe le cadre : duel en huit volées de trois fléchettes, rouge contre vert', () => {
    assert.equal(GUERRE_DARTS, 3)
    assert.equal(GUERRE_ROUNDS, 8)
    assert.equal(GUERRE_MULTIPLIER, 2)
    assert.deepEqual(GUERRE_COLORS, [RED, GREEN])
  })

  it('attribue le rouge au joueur 1 (A) et le vert au joueur 2 (B)', () => {
    assert.equal(guerreColor(0), RED)
    assert.equal(guerreColor(1), GREEN)
    assert.equal(guerreColor('1'), GREEN, 'un index relu du stockage en texte reste vert')
    assert.equal(guerreColor(2), RED, 'tout autre index retombe sur le rouge')
    assert.equal(guerreColor(undefined), RED)
  })

  it('donne à chaque camp les dix numéros de sa couleur, et eux seuls', () => {
    assert.deepEqual(guerreNumbers(RED), ROUGES)
    assert.deepEqual(guerreNumbers(GREEN), VERTS)
    assert.deepEqual([...ROUGES, ...VERTS].sort((a, b) => a - b), SEGMENTS.slice().sort((a, b) => a - b))
    for (const number of ROUGES) assert.equal(ringColor(number), RED, `le ${number} porte un anneau rouge`)
    for (const number of VERTS) assert.equal(ringColor(number), GREEN, `le ${number} porte un anneau vert`)
  })

  it('ne donne une couleur qu’aux anneaux : portions simples et Bull exclus', () => {
    assert.equal(guerreDartColor(sectorDart(20, 2)), RED)
    assert.equal(guerreDartColor(sectorDart(20, 3)), RED)
    assert.equal(guerreDartColor(sectorDart(19, 2)), GREEN)
    assert.equal(guerreDartColor(sectorDart(19, 3)), GREEN)
    assert.equal(guerreDartColor(sectorDart(20)), null, 'la portion simple du 20 est noire, pas rouge')
    assert.equal(guerreDartColor(sectorDart(19)), null)
    assert.equal(guerreDartColor(bullDart(50)), null, 'le bullseye rouge est exclu')
    assert.equal(guerreDartColor(bullDart(25)), null, 'le bull extérieur vert est exclu')
    assert.equal(guerreDartColor(missDart()), null)
    assert.equal(guerreDartColor(null), null)
  })

  it('compte le numéro × 2 pour un Double comme pour un Triple de sa couleur', () => {
    // Camp rouge : le Double 20 et le Triple 20 valent tous deux 40.
    assert.deepEqual(gradeGuerreDart(sectorDart(20, 2), RED), {
      dart: sectorDart(20, 2),
      color: RED,
      own: true,
      points: 40,
    })
    assert.equal(gradeGuerreDart(sectorDart(20, 3), RED).points, 40)
    assert.equal(gradeGuerreDart(sectorDart(18, 3), RED).points, 36)
    assert.equal(gradeGuerreDart(sectorDart(2, 2), RED).points, 4)

    // Camp vert : le Double 19 et le Triple 19 valent 38 ; le 1 vaut 2.
    assert.equal(gradeGuerreDart(sectorDart(19, 2), GREEN).points, 38)
    assert.equal(gradeGuerreDart(sectorDart(19, 3), GREEN).points, 38)
    assert.equal(gradeGuerreDart(sectorDart(1, 2), GREEN).points, 2)
    assert.equal(gradeGuerreDart(sectorDart(1, 3), GREEN).points, 2)
  })

  it('ne marque rien hors de sa couleur, en simple, au Bull ou hors cible', () => {
    // Anneaux de l'autre camp.
    for (const number of VERTS) {
      for (const factor of [2, 3]) {
        const grade = gradeGuerreDart(sectorDart(number, factor), RED)
        assert.equal(grade.own, false)
        assert.equal(grade.points, 0)
        assert.equal(grade.color, GREEN, 'la couleur réelle de l’anneau reste lisible')
      }
    }
    for (const number of ROUGES) {
      for (const factor of [2, 3]) {
        assert.equal(gradeGuerreDart(sectorDart(number, factor), GREEN).points, 0)
      }
    }

    // Portions simples des numéros de sa couleur.
    for (const color of [RED, GREEN]) {
      for (const number of SEGMENTS) {
        const grade = gradeGuerreDart(sectorDart(number), color)
        assert.equal(grade.own, false)
        assert.equal(grade.color, null)
        assert.equal(grade.points, 0)
      }
      // Bull et manqué : 0 pt.
      assert.equal(gradeGuerreDart(bullDart(50), color).points, 0, 'bullseye exclu')
      assert.equal(gradeGuerreDart(bullDart(25), color).points, 0, 'bull extérieur exclu')
      assert.equal(gradeGuerreDart(missDart(), color).points, 0)
      assert.equal(gradeGuerreDart(null, color).points, 0)
    }
  })

  it('additionne une volée : seules les touches dans la couleur comptent', () => {
    // Rouge : T20 (40) + D19 vert (0) + D20 (40) = 80.
    const rouge = gradeGuerreVolley([sectorDart(20, 3), sectorDart(19, 2), sectorDart(20, 2)], RED)
    assert.equal(rouge.points, 80)
    assert.deepEqual(rouge.graded.map((entry) => entry.own), [true, false, true])
    assert.deepEqual(rouge.graded.map((entry) => entry.points), [40, 0, 40])

    // Vert : D19 (38) + T20 rouge (0) + S1 (0) + manqué = 38.
    const vert = gradeGuerreVolley([sectorDart(19, 2), sectorDart(20, 3), sectorDart(1), missDart()], GREEN)
    assert.equal(vert.points, 38)
    assert.deepEqual(vert.graded.map((entry) => entry.own), [true, false, false, false])

    assert.equal(gradeGuerreVolley([], RED).points, 0)
  })

  it('reconnaît les fléchettes du jeu et ignore le Bull comme un manqué', () => {
    assert.equal(isGuerreDart(sectorDart(1)), true)
    assert.equal(isGuerreDart(sectorDart(20, 3)), true)
    assert.equal(isGuerreDart(missDart()), true)
    assert.equal(isGuerreDart(bullDart(25)), false)
    assert.equal(isGuerreDart(bullDart(50)), false)
    assert.equal(isGuerreDart(sectorDart(21)), false)
    assert.equal(isGuerreDart(sectorDart(0)), false)
    assert.equal(isGuerreDart(sectorDart(5, 4)), false)
    assert.equal(isGuerreDart(sectorDart(5, 0)), false)
    assert.equal(isGuerreDart(null), false)
  })

  it('désigne le meilleur score, et partage la victoire à égalité', () => {
    assert.deepEqual(guerreLeaders([{ score: 80 }, { score: 76 }]), [0])
    assert.deepEqual(guerreLeaders([{ score: 76 }, { score: 80 }]), [1])
    assert.deepEqual(guerreLeaders([{ score: 64 }, { score: 64 }]), [0, 1], 'égalité : victoire partagée')
    assert.deepEqual(guerreLeaders([{ score: 0 }, { score: 0 }]), [0, 1])
    assert.deepEqual(guerreLeaders([]), [])
  })

  it('huit volées chacun : le camp rouge puis le camp vert, puis le décompte', () => {
    // Une partie simulée : chaque camp ne marque que dans sa couleur, à chaque volée.
    const players = [{ score: 0 }, { score: 0 }]
    const colors = [RED, GREEN]
    const volleys = [
      // 8 volées par joueur ; les fléchettes de l'autre couleur ou simples valent 0.
      [[20, 3], [20, 2], [19, 2]], // rouge : 40 + 40 + 0 = 80
      [[19, 2], [19, 3], [20, 3]], // vert : 38 + 38 + 0 = 76
    ]
    const other = [
      [[18, 3], [18, 2], [17, 3]], // rouge : 36 + 36 + 0 = 72
      [[17, 2], [17, 3], [18, 2]], // vert : 34 + 34 + 0 = 68
    ]

    for (let round = 0; round < GUERRE_ROUNDS; round += 1) {
      for (let playerIndex = 0; playerIndex < 2; playerIndex += 1) {
        const throws = round === 0 ? volleys[playerIndex] : other[playerIndex]
        const darts = throws.map(([number, factor]) => sectorDart(number, factor))
        players[playerIndex].score += gradeGuerreVolley(darts, colors[playerIndex]).points
      }
    }

    assert.equal(players[0].score, 80 + 72 * 7)
    assert.equal(players[1].score, 76 + 68 * 7)
    assert.deepEqual(guerreLeaders(players), [0])
  })
})
