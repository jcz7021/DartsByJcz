/**
 * Conquête des 4 Territoires.
 *
 * La cible est découpée en quatre quartiers cardinaux. Chaque fléchette
 * alimente le quartier du numéro touché ; un quartier est « validé » dès que
 * ses points cumulés atteignent l'objectif (50 points par défaut, cumulés sur
 * autant de tours que nécessaire). Le Bullseye ne compte pas pour lui-même :
 * c'est un joker dont les 25 ou 50 points se placent dans le quartier choisi.
 *
 * Disposition : les quatre quartiers sont repliés en carré dans l'ordre
 * horaire des points cardinaux — Nord en haut à gauche, Est en haut à droite,
 * Sud en bas à droite, Ouest en bas à gauche. Chaque quartier occupe ainsi la
 * moitié de l'écran qui correspond à sa direction réelle, tout en restant
 * lisible et tactile sur un téléphone.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  TERRITORIES,
  TERRITORY_GOALS,
  TERRITORY_GOAL,
  captureTerritory,
  hasConqueredAll,
  territoriesValidated,
  territoryOf,
  territoryPoints,
  territoryRemaining,
} from '../lib/darts.js'
import { load, save, remove, STORAGE_KEYS } from '../lib/storage.js'
import {
  actionBar,
  confirmDialog,
  dartsDots,
  iconButton,
  infoDialog,
  multiplierBar,
  playerStrip,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'

const app = $('#app')
const KEY = STORAGE_KEYS.conquete

/** Position de chaque quartier dans la grille 2 × 2 (cf. disposition en tête de fichier). */
const CELLS = {
  north: { gridRow: '1', gridColumn: '1' },
  east: { gridRow: '1', gridColumn: '2' },
  south: { gridRow: '2', gridColumn: '2' },
  west: { gridRow: '2', gridColumn: '1' },
}

/** Rotation du pictogramme directionnel : le Nord pointe en haut, puis on tourne. */
const COMPASS_ANGLE = { north: 0, east: 90, south: 180, west: 270 }

let state = null
let history = []
let multiplier = 1

/* ------------------------------------------------------------------ */
/* Cycle de vie                                                        */
/* ------------------------------------------------------------------ */

function rerender() {
  const scroll = window.scrollY
  render(app, state ? gameView() : setupView())
  window.scrollTo(0, scroll)
}

function persist() {
  if (state) save(KEY, state)
}

function snapshot() {
  history.push(JSON.stringify(state))
  if (history.length > 400) history.shift()
}

const activePlayer = () => state.players[state.activeIndex]
const goalOf = () => state.goal ?? TERRITORY_GOAL
const validatedCount = (player) => territoriesValidated(player, goalOf())

/** Points cumulés d'un joueur, tous quartiers confondus. */
const totalPoints = (player) =>
  TERRITORIES.reduce((sum, territory) => sum + territoryPoints(player, territory.id), 0)

/** Numéros d'un quartier, du plus petit au plus grand : on les trouve plus vite. */
const sortedNumbers = (territory) => [...territory.numbers].sort((a, b) => a - b)

function newGame(names, { goal }) {
  state = {
    goal,
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      territories: Object.fromEntries(TERRITORIES.map((territory) => [territory.id, 0])),
      darts: 0,
      misses: 0,
      bulls: 0,
    })),
    activeIndex: 0,
    turnDarts: [],
    lastDart: null,
    pendingBull: null,
    finished: false,
    winnerIndex: null,
    startedAt: Date.now(),
  }
  history = []
  multiplier = 1
  persist()
  rerender()
}

function abandon() {
  state = null
  history = []
  multiplier = 1
  remove(KEY)
  rerender()
}

/* ------------------------------------------------------------------ */
/* Déroulement d'un tour                                               */
/* ------------------------------------------------------------------ */

/** Libellé du jet réel : S20, D16, T19. */
const dartLabel = (number, factor) =>
  factor === 1 ? `S${number}` : factor === 2 ? `D${number}` : `T${number}`

/**
 * Enregistre une fléchette sur un numéro de la cible.
 * @param {number} number numéro touché (1 à 20)
 * @param {number} factor 1, 2 ou 3 selon la zone visée (simple, double, triple)
 */
function throwDart(number, factor) {
  if (!state || state.finished || state.pendingBull) return

  const territory = territoryOf(number)
  if (!territory) return

  const player = activePlayer()
  const points = number * factor
  const label = dartLabel(number, factor)

  snapshot()
  player.darts += 1

  const result = captureTerritory(player, territory.id, points, goalOf())
  state.turnDarts.push({ label, points, territoryId: territory.id })
  state.lastDart = {
    label,
    points,
    territoryName: territory.name,
    validated: result.justValidated,
  }

  if (hasConqueredAll(player, goalOf())) {
    finishGame()
    return
  }
  afterDart()
}

/** Enregistre une fléchette manquée : elle consomme un jet sans rien alimenter. */
function throwMiss() {
  if (!state || state.finished || state.pendingBull) return

  const player = activePlayer()
  snapshot()
  player.darts += 1
  player.misses += 1
  state.turnDarts.push({ label: 'Manqué', points: 0, territoryId: null })
  state.lastDart = { label: 'Manqué', points: 0, territoryName: null, validated: false }

  afterDart()
}

/** Remise à zéro du multiplicateur et fin de tour au besoin. */
function afterDart() {
  multiplier = 1
  if (state.turnDarts.length >= 3) endTurn()
  else {
    persist()
    rerender()
  }
}

/**
 * Arme le joker : les points du Bull ne sont pas encore attribués, le joueur
 * choisit le quartier qui les reçoit. La fléchette n'est décomptée qu'au
 * placement, ce qui rend l'action annulable en cours de route.
 */
function armBull(points) {
  if (!state || state.finished || state.pendingBull) return
  state.pendingBull = { points }
  rerender()
}

function cancelBull() {
  if (!state?.pendingBull) return
  state.pendingBull = null
  rerender()
}

/** Place les points du joker dans un quartier. */
function placeBull(territoryId) {
  if (!state || state.finished || !state.pendingBull) return

  const territory = TERRITORIES.find((item) => item.id === territoryId)
  const { points } = state.pendingBull
  const player = activePlayer()
  const label = points === 50 ? 'Bull 50' : 'Bull 25'

  snapshot()
  state.pendingBull = null
  player.darts += 1
  player.bulls += 1

  const result = captureTerritory(player, territoryId, points, goalOf())
  state.turnDarts.push({ label, points, territoryId, joker: true })
  state.lastDart = {
    label,
    points,
    territoryName: territory.name,
    validated: result.justValidated,
    joker: true,
  }

  if (hasConqueredAll(player, goalOf())) {
    finishGame()
    return
  }
  afterDart()
}

function endTurn() {
  // Un tour passé sans avoir lancé de fléchette s'annule en tant que tel.
  if (state.turnDarts.length === 0) snapshot()

  state.activeIndex = (state.activeIndex + 1) % state.players.length
  state.turnDarts = []
  state.lastDart = null
  state.pendingBull = null
  multiplier = 1
  persist()
  rerender()
}

function finishGame() {
  state.finished = true
  state.winnerIndex = state.activeIndex
  state.finishedAt = Date.now()
  persist()
  rerender()
}

function undo() {
  const previous = history.pop()
  if (!previous) return
  state = JSON.parse(previous)
  multiplier = 1
  persist()
  rerender()
}

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

async function requestLeave() {
  if (state && !state.finished) {
    const confirmed = await confirmDialog({
      title: 'Quitter la partie ?',
      message: 'La partie en cours sera perdue. Vous pouvez aussi la laisser en pause et la reprendre plus tard.',
      confirmLabel: 'Quitter',
      tone: 'danger',
    })
    if (!confirmed) return
    remove(KEY)
  }
  window.location.href = '/index.html'
}

async function requestReset() {
  if (state && !state.finished) {
    const confirmed = await confirmDialog({
      title: 'Nouvelle partie ?',
      message: 'La partie en cours sera perdue.',
      confirmLabel: 'Recommencer',
      tone: 'danger',
    })
    if (!confirmed) return
  }
  abandon()
}

function rematch() {
  newGame(
    state.players.map((player) => player.name),
    { goal: state.goal },
  )
}

function showRules() {
  infoDialog({
    title: 'Conquête des 4 Territoires',
    subtitle: `Validez les quatre quartiers avec ${goalOf()} points chacun.`,
    children: [
      el('div', { class: 'grid grid-cols-2 gap-2' }, TERRITORIES.map(rulesTerritory)),
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Chaque fléchette alimente le quartier du numéro touché : un simple vaut son numéro, un double le double, un triple le triple.',
          `Un quartier est validé dès qu’il atteint ${goalOf()} points, cumulés sur autant de tours que nécessaire.`,
          'Le Bullseye est un joker : ses 25 ou 50 points vont dans le quartier de votre choix.',
          'Le premier joueur qui valide les quatre quartiers remporte la partie.',
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-violet' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
    ],
  })
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    title: 'Conquête des 4 Territoires',
    subtitle: 'Sécurisez les quatre quartiers',
    options: [
      {
        key: 'goal',
        label: 'Objectif par quartier',
        value: TERRITORY_GOAL,
        choices: TERRITORY_GOALS.map((goal) => ({ value: goal, label: `${goal} pts` })),
      },
    ],
    onStart: (names, values) => newGame(names, values),
    onBack: () => {
      window.location.href = '/index.html'
    },
  })
}

function gameView() {
  if (state.finished) return resultsView()

  const player = activePlayer()

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Conquête des 4 Territoires',
      // Rappel permanent : le bandeau de joueurs défile hors écran.
      subtitle: `${player.name} · ${validatedCount(player)}/${TERRITORIES.length} quartiers`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-44' },
      playerStrip(
        state.players,
        state.activeIndex,
        (other) => `${validatedCount(other)}/${TERRITORIES.length}`,
        { subFor: (other) => `${totalPoints(other)} pts` },
      ),
      statusPanel(player),
      board(),
      controlPanel(),
    ),
    actionBar([
      el(
        'button',
        { type: 'button', class: 'btn btn-ghost btn-lg flex-1', disabled: history.length === 0, onClick: undo },
        icon('undo', { size: 18 }),
        'Annuler',
      ),
      el(
        'button',
        { type: 'button', class: 'btn btn-ghost btn-lg flex-1', onClick: () => endTurn() },
        'Passer le tour',
        icon('forward', { size: 18 }),
      ),
    ]),
  )
}

function statusPanel(player) {
  const joker = state.pendingBull

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'flex items-end justify-between gap-4' },
      el(
        'div',
        { class: 'min-w-0 pb-1' },
        el('p', { class: 'label-xs' }, 'À jouer'),
        el('p', { class: 'truncate text-xl font-bold text-ink-100' }, player.name),
        el('div', { class: 'mt-2' }, dartsDots(3 - state.turnDarts.length)),
      ),
      el(
        'div',
        { class: 'text-right' },
        el('p', { class: 'label-xs' }, 'Quartiers'),
        el(
          'p',
          { class: 'text-5xl leading-none font-extrabold tabular-nums text-ink-100' },
          `${validatedCount(player)}/${TERRITORIES.length}`,
        ),
      ),
    ),
    joker ? jokerRow(joker) : lastDartRow(player),
  )
}

function jokerRow({ points }) {
  return el(
    'div',
    { class: 'mt-3 flex items-center gap-2 rounded-xl bg-dart-amber/15 px-3 py-2' },
    icon('info', { size: 18, className: 'text-dart-amber' }),
    el('p', { class: 'min-w-0 flex-1 text-sm font-bold text-dart-amber' }, `Joker ${points} pts — quartier ?`),
    el(
      'button',
      { type: 'button', class: 'btn btn-ghost h-9 shrink-0 px-3 text-sm', onClick: cancelBull },
      'Annuler',
    ),
  )
}

function lastDartRow(player) {
  const last = state.lastDart

  if (!last) {
    return el(
      'p',
      { class: 'mt-3 border-t border-ink-800 pt-3 text-sm text-ink-500' },
      closestHint(player),
    )
  }

  return el(
    'div',
    { class: 'mt-3 flex flex-wrap items-center gap-2 border-t border-ink-800 pt-3' },
    el('span', { class: 'label-xs' }, 'Dernier jet'),
    el('span', { class: 'rounded-lg bg-ink-800 px-2 py-1 text-sm font-bold tabular-nums text-ink-100' }, last.label),
    last.points > 0
      ? el('span', { class: 'text-sm font-bold tabular-nums text-dart-violet' }, `+${last.points}`)
      : null,
    last.territoryName ? el('span', { class: 'text-sm font-semibold text-ink-400' }, last.territoryName) : null,
    last.validated
      ? el(
          'span',
          { class: 'chip border-dart-green/50 bg-dart-green/10 text-dart-green' },
          icon('check', { size: 14 }),
          'Quartier validé',
        )
      : null,
  )
}

/** Quartier le plus proche de la validation : de quoi savoir quoi viser. */
function closestHint(player) {
  const remaining = TERRITORIES.map((territory) => ({
    territory,
    rest: territoryRemaining(player, territory.id, goalOf()),
  }))
    .filter((entry) => entry.rest > 0)
    .sort((a, b) => a.rest - b.rest)

  if (remaining.length === 0) return 'Cible entièrement conquise.'

  const { territory, rest } = remaining[0]
  return `Le plus proche : ${territory.name}, encore ${rest} point${rest > 1 ? 's' : ''}.`
}

/**
 * Plateau : un carré par quartier. Quand le joker est armé, chaque carré
 * devient la cible de placement — le choix du quartier est le geste.
 */
function board() {
  const joker = state.pendingBull

  return el(
    'section',
    { class: 'grid grid-cols-2 gap-2' },
    TERRITORIES.map((territory) => (joker ? jokerCell(territory, joker) : territoryCell(territory))),
  )
}

function territoryCell(territory) {
  const player = activePlayer()
  const points = territoryPoints(player, territory.id)
  const goal = goalOf()
  const validated = points >= goal

  return el(
    'section',
    {
      class: `card flex flex-col gap-2 p-2 transition ${
        validated ? 'border-dart-green/50 bg-dart-green/5' : ''
      }`,
      style: CELLS[territory.id],
    },
    territoryHeader(territory, points, goal, validated),
    progressBar(points / goal, validated),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-1.5' },
      sortedNumbers(territory).map((number) => numberKey(territory, number, validated)),
    ),
  )
}

/**
 * Cible de placement du joker : tout le carré devient cliquable, mais l'en-tête
 * et la jauge restent affichés — c'est le score courant qui guide le choix.
 */
function jokerCell(territory, { points }) {
  const player = activePlayer()
  const current = territoryPoints(player, territory.id)
  const goal = goalOf()
  const validated = current >= goal
  const captures = current + points >= goal

  return el(
    'button',
    {
      type: 'button',
      disabled: validated,
      dataset: { territory: territory.id },
      'aria-label': validated
        ? `${territory.name} — quartier déjà validé`
        : `Placer le joker de ${points} points dans le quartier ${territory.name}`,
      class: `card flex flex-col gap-2 p-2 text-left transition ${
        validated ? 'opacity-40' : 'border-dart-amber/60 bg-dart-amber/5 active:scale-[0.97]'
      }`,
      style: CELLS[territory.id],
      onClick: () => placeBull(territory.id),
    },
    territoryHeader(territory, current, goal, validated),
    progressBar(current / goal, validated),
    el(
      'div',
      { class: 'flex flex-1 flex-col items-center justify-center gap-1 py-3' },
      validated
        ? el('p', { class: 'text-xs font-semibold text-ink-400' }, 'Déjà validé')
        : el('p', { class: 'text-sm font-extrabold tabular-nums text-dart-amber' }, `+${points} pts`),
      !validated && captures
        ? el('p', { class: 'text-xs font-bold text-dart-green' }, 'Validation !')
        : null,
    ),
  )
}

/** En-tête d'un quartier : direction, nom et score courant sur l'objectif. */
function territoryHeader(territory, points, goal, validated) {
  return el(
    'div',
    { class: 'flex items-center gap-1.5 px-1 pt-1' },
    compass(territory, validated),
    el(
      'p',
      { class: 'min-w-0 flex-1 truncate text-sm font-extrabold tracking-wide text-ink-100 uppercase' },
      territory.name,
    ),
    el(
      'p',
      { class: `text-xs font-bold tabular-nums ${validated ? 'text-dart-green' : 'text-ink-400'}` },
      `${points}/${goal}`,
    ),
  )
}

/** Pastille directionnelle : le pictogramme pointe vers le quartier réel. */
function compass(territory, validated) {
  return el(
    'span',
    {
      class: `flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
        validated ? 'bg-dart-green/15 text-dart-green' : 'bg-dart-violet/15 text-dart-violet'
      }`,
    },
    el(
      'span',
      { class: 'flex', style: { transform: `rotate(${COMPASS_ANGLE[territory.id]}deg)` } },
      icon('arrow', { size: 16 }),
    ),
  )
}

function progressBar(ratio, validated) {
  return el(
    'div',
    { class: 'h-1.5 overflow-hidden rounded-full bg-ink-800' },
    el('div', {
      class: `h-full rounded-full transition-all ${validated ? 'bg-dart-green' : 'bg-dart-violet'}`,
      style: { width: `${Math.round(Math.min(1, ratio) * 100)}%` },
    }),
  )
}

/**
 * Touche d'un numéro. Le multiplicateur est capturé au rendu : il est remis à 1
 * après chaque fléchette, or le libellé annoncé doit décrire le jet réel.
 */
function numberKey(territory, number, validated) {
  const factor = multiplier
  const points = number * factor

  return el(
    'button',
    {
      type: 'button',
      disabled: validated,
      dataset: { segment: String(number), territory: territory.id },
      'aria-label': validated
        ? `${territory.name} — ${number} — quartier validé`
        : `${territory.name} — ${dartLabel(number, factor)} — ${points} points`,
      class: `flex h-14 flex-col items-center justify-center rounded-lg border leading-none transition ${
        validated
          ? 'border-ink-700 bg-ink-850 opacity-40'
          : factor > 1
            ? 'border-dart-amber/60 bg-dart-amber/10 text-dart-amber active:scale-95'
            : 'border-ink-700 bg-ink-850 text-ink-100 active:scale-95 active:border-dart-violet/60'
      }`,
      onClick: () => throwDart(number, factor),
    },
    el('span', { class: 'text-xl font-extrabold tabular-nums' }, number),
    factor > 1
      ? el('span', { class: 'mt-1 text-[0.6875rem] font-bold tabular-nums' }, points)
      : null,
  )
}

function controlPanel() {
  const locked = Boolean(state.pendingBull)

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-2' },
      multiplierBar(
        multiplier,
        (value) => {
          multiplier = value
          rerender()
        },
        { disabled: locked },
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      el(
        'button',
        { type: 'button', disabled: locked, dataset: { action: 'miss' }, class: 'key key-sm', onClick: throwMiss },
        'Manqué',
      ),
      el(
        'button',
        { type: 'button', disabled: locked, dataset: { action: 'bull25' }, class: 'key key-sm', onClick: () => armBull(25) },
        'Bull 25',
      ),
      el(
        'button',
        { type: 'button', disabled: locked, dataset: { action: 'bull50' }, class: 'key key-sm', onClick: () => armBull(50) },
        'Bull 50',
      ),
    ),
    el(
      'p',
      { class: 'mt-2 text-center text-xs text-ink-500' },
      'Le Bull est un joker : ses points vont au quartier de votre choix.',
    ),
  )
}

function rulesTerritory(territory) {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-2', style: CELLS[territory.id] },
    el(
      'div',
      { class: 'flex items-center gap-1.5' },
      compass(territory, false),
      el(
        'p',
        { class: 'min-w-0 flex-1 truncate text-xs font-extrabold tracking-wide text-ink-100 uppercase' },
        territory.name,
      ),
    ),
    el(
      'p',
      { class: 'mt-1.5 text-sm font-semibold tabular-nums text-ink-300' },
      sortedNumbers(territory).join(' · '),
    ),
  )
}

function resultsView() {
  const winner = state.players[state.winnerIndex]
  const totalDarts = state.players.reduce((sum, player) => sum + player.darts, 0)

  return resultView({
    eyebrow: 'Conquête terminée',
    headline: `${winner.name} conquiert la cible !`,
    subtitle: `${goalOf()} points par quartier · ${winner.darts} fléchette(s)`,
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Quartiers', `${validatedCount(player)}/${TERRITORIES.length}`],
            ['Fléchettes', player.darts],
            ['Points cumulés', totalPoints(player)],
            ['Jokers (Bull)', player.bulls],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      el(
        'p',
        { class: 'pt-1 text-center text-xs text-ink-500' },
        `${totalDarts} fléchette(s) lancée(s) au total.`,
      ),
    ],
  })
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

function init() {
  const saved = load(KEY)
  if (saved?.players?.length && !saved.finished) {
    state = saved
    history = []
  }
  rerender()
}

init()
