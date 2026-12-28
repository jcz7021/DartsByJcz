/**
 * Jeu Cricket (et variante Cut-throat).
 *
 * Grille tactile : chaque colonne est un joueur, chaque ligne une cible.
 * Un appui pose le nombre de marques sélectionné (Simple / Double / Triple).
 * Trois marques ferment la cible ; au-delà, les fléchettes marquent des points
 * tant qu'un adversaire n'a pas fermé la cible.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  CRICKET_MARKS_TO_CLOSE,
  CRICKET_TARGETS,
  applyCricketDart,
  applyCutThroatDart,
  closedCount,
  hasClosedAll,
  targetLabel,
} from '../lib/darts.js'
import { load, save, remove, STORAGE_KEYS } from '../lib/storage.js'
import {
  actionBar,
  confirmDialog,
  dartsDots,
  iconButton,
  infoDialog,
  playerStrip,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'
import { cricketRules } from '../rules/cricket.js'

const app = $('#app')
const KEY = STORAGE_KEYS.cricket

/** Notation sportive des marques : 1 = /, 2 = X, 3 = ⊗ (fermé). */
const MARKS_GLYPH = ['–', '/', 'X', '⊗']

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
const opponentsOf = (player) => state.players.filter((other) => other !== player)

function newGame(names, { cutThroat }) {
  state = {
    cutThroat,
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      marks: Object.fromEntries(CRICKET_TARGETS.map((target) => [target, 0])),
      score: 0,
      darts: 0,
    })),
    activeIndex: 0,
    turnDarts: [],
    lastDart: null,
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

/**
 * Enregistre un jet sur une cible.
 * @param {number|'BULL'} target
 * @param {number} marks nombre de marques posées (le Bull : 1 pour le 25, 2 pour le 50)
 * @param {string} label libellé affiché (T20, D16, Bull 50…)
 */
function throwDart(target, marks, label) {
  if (!state || state.finished) return

  const player = activePlayer()
  const opponents = opponentsOf(player)
  snapshot()

  const result = state.cutThroat
    ? applyCutThroatDart(player, target, marks, opponents)
    : applyCricketDart(player, target, marks, opponents)

  player.darts += 1
  state.turnDarts.push({ label, marks, scored: result.scored })
  state.lastDart = { label, scored: result.scored, closed: result.closed, target }

  if (hasWon(player)) {
    finishGame()
    return
  }

  if (state.turnDarts.length >= 3) endTurn()
  else {
    persist()
    rerender()
  }
}

/** Un joueur gagne en fermant tout avec un score au moins égal aux adversaires. */
function hasWon(player) {
  if (!hasClosedAll(player)) return false
  const bestOpponent = Math.max(...opponentsOf(player).map((other) => other.score))
  return player.score >= bestOpponent
}

function endTurn() {
  // Un tour passé sans avoir lancé de fléchette s'annule en tant que tel.
  if (state.turnDarts.length === 0) snapshot()

  state.activeIndex = (state.activeIndex + 1) % state.players.length
  state.turnDarts = []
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

/** Enregistre une fléchette manquée : elle consomme un jet sans toucher aux marques. */
function throwMiss() {
  if (!state || state.finished) return

  snapshot()
  activePlayer().darts += 1
  multiplier = 1
  state.turnDarts.push({ label: 'Manqué', marks: 0, scored: 0 })
  state.lastDart = { label: 'Manqué', scored: 0, closed: false, target: null }

  if (state.turnDarts.length >= 3) endTurn()
  else {
    persist()
    rerender()
  }
}

/**
 * Convertit un appui sur la grille (ou sur la touche Bull) en jet.
 * @param {number|'BULL'} target
 * @param {number} marks marques posées ; par défaut le multiplicateur courant.
 */
function tapTarget(target, marks = multiplier) {
  multiplier = 1

  if (target === 'BULL') {
    // Au Bull : le 25 pose 1 marque, le 50 (bullseye) en pose 2.
    const bullMarks = marks >= 2 ? 2 : 1
    throwDart('BULL', bullMarks, bullMarks === 2 ? 'Bull 50' : 'Bull 25')
    return
  }

  const label = marks === 1 ? `S${target}` : marks === 2 ? `D${target}` : `T${target}`
  throwDart(target, marks, label)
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
    { cutThroat: state.cutThroat },
  )
}

function showRules() {
  infoDialog(cricketRules())
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    title: 'Cricket',
    subtitle: 'Fermez les cibles, puis marquez',
    options: [
      {
        key: 'cutThroat',
        label: 'Mode de jeu',
        value: false,
        choices: [
          { value: false, label: 'Standard' },
          { value: true, label: 'Cut-throat' },
        ],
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
      title: 'Cricket',
      // Rappel permanent : l'en-tête de la grille défile hors écran.
      subtitle: `${player.name} · ${player.score} pts · ${closedCount(player)}/${CRICKET_TARGETS.length} fermées`,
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
        (player) => player.score,
        { subFor: (player) => `${closedCount(player)}/${CRICKET_TARGETS.length} fermées` },
      ),
      statusPanel(),
      marksGrid(),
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

function statusPanel() {
  const player = activePlayer()
  const last = state.lastDart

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
        el('p', { class: 'label-xs' }, 'Points'),
        el('p', { class: 'text-5xl leading-none font-extrabold tabular-nums text-ink-100' }, player.score),
      ),
    ),
    el(
      'div',
      { class: 'mt-3 flex flex-wrap items-center gap-2 border-t border-ink-800 pt-3' },
      el('span', { class: 'label-xs' }, 'Dernier jet'),
      el(
        'span',
        { class: 'rounded-lg bg-ink-800 px-2 py-1 text-sm font-bold tabular-nums text-ink-100' },
        last ? last.label : '—',
      ),
      last && last.closed
        ? el('span', { class: 'text-sm font-bold text-dart-green' }, 'Cible fermée')
        : null,
      last && last.scored > 0
        ? el(
            'span',
            { class: 'text-sm font-bold text-dart-green' },
            state.cutThroat ? `+${last.scored} pts aux adversaires` : `+${last.scored} pts`,
          )
        : null,
    ),
  )
}

function marksGrid() {
  const { players } = state

  return el(
    'section',
    { class: 'card p-2' },
    el(
      'div',
      {
        class: 'grid gap-1.5',
        style: { gridTemplateColumns: `3rem repeat(${players.length}, minmax(0, 1fr))` },
      },
      // En-tête : numéro de colonne par joueur
      el('div'),
      ...players.map((player, index) =>
        el(
          'div',
          {
            class: `truncate px-0.5 pb-1 text-center text-xs font-bold ${
              index === state.activeIndex ? 'text-dart-green' : 'text-ink-400'
            }`,
          },
          player.name,
        ),
      ),
      // Une ligne par cible
      ...CRICKET_TARGETS.flatMap((target) => [
        el(
          'div',
          { class: 'flex items-center justify-center text-lg font-bold text-ink-300' },
          targetLabel(target),
        ),
        ...players.map((player, index) => markCell(target, player, index)),
      ]),
    ),
  )
}

function markCell(target, player, index) {
  const marks = player.marks[target] ?? 0
  const isActive = index === state.activeIndex && !state.finished
  const closed = marks >= CRICKET_MARKS_TO_CLOSE

  return el(
    'button',
    {
      type: 'button',
      disabled: !isActive,
      dataset: { target: String(target), player: player.id },
      'aria-label': `${player.name} — ${targetLabel(target)} — ${marks} marque(s)`,
      class: `flex h-14 items-center justify-center rounded-lg border text-2xl font-black transition ${
        closed
          ? 'border-dart-green/50 bg-dart-green/10 text-dart-green'
          : marks === 0
            ? 'border-ink-700 bg-ink-850 text-ink-600'
            : 'border-ink-700 bg-ink-850 text-ink-100'
      } ${isActive ? 'active:scale-95 active:border-dart-amber' : 'opacity-40'}`,
      onClick: () => tapTarget(target),
    },
    MARKS_GLYPH[marks],
  )
}

function controlPanel() {
  const bullLabel = multiplier >= 2 ? 'Bull 50' : 'Bull 25'

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-2 grid grid-cols-3 gap-2' },
      [1, 2, 3].map((value) =>
        el(
          'button',
          {
            type: 'button',
            dataset: { multiplier: String(value) },
            'aria-pressed': multiplier === value ? 'true' : 'false',
            class: `btn h-12 border text-sm font-bold ${
              multiplier === value
                ? 'border-dart-amber bg-dart-amber/20 text-dart-amber'
                : 'border-ink-700 bg-ink-900/60 text-ink-300'
            }`,
            onClick: () => {
              multiplier = value
              rerender()
            },
          },
          value === 1 ? 'Simple' : value === 2 ? 'Double' : 'Triple',
        ),
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-2 gap-2' },
      el(
        'button',
        { type: 'button', dataset: { action: 'miss' }, class: 'key key-sm', onClick: throwMiss },
        'Manqué',
      ),
      el(
        'button',
        {
          type: 'button',
          dataset: { action: 'bull' },
          class: 'key key-sm',
          onClick: () => tapTarget('BULL'),
        },
        bullLabel,
      ),
    ),
    el(
      'p',
      { class: 'mt-2 text-center text-xs text-ink-500' },
      'Touchez une case de votre colonne pour poser le nombre de marques sélectionné.',
    ),
  )
}

function resultsView() {
  const winner = state.players[state.winnerIndex]
  const totalDarts = state.players.reduce((sum, player) => sum + player.darts, 0)

  return resultView({
    eyebrow: `Cricket ${state.cutThroat ? 'cut-throat' : 'standard'}`,
    headline: `${winner.name} gagne !`,
    subtitle: `${winner.score} points · ${closedCount(winner)}/${CRICKET_TARGETS.length} cibles fermées`,
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Points', player.score],
            ['Cibles fermées', `${closedCount(player)}/${CRICKET_TARGETS.length}`],
            ['Fléchettes', player.darts],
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
