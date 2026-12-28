/**
 * Jeu 501 / 301 / 701.
 *
 * Saisie fléchette par fléchette : le score du tour est calculé en direct,
 * puis validé en fin de tour. Les busts sont détectés immédiatement et le
 * score est restauré. Chaque action empile un instantané : l'annulation peut
 * donc remonter au-delà du tour en cours.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import { SEGMENTS, checkout, dartLabel } from '../lib/darts.js'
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
import { rules501 } from '../rules/501.js'

const app = $('#app')
const KEY = STORAGE_KEYS.game501

let state = null // partie en cours ; null => écran de configuration
let history = [] // instantanés JSON pour l'annulation
let multiplier = 1 // 1 | 2 | 3 — remis à 1 après chaque fléchette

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
const turnTotal = () => state.turnDarts.reduce((sum, dart) => sum + dart.value, 0)

/** Score affiché : le tour en cours est déduit en direct, sauf en cas de bust. */
function liveScore(player, index) {
  if (index !== state.activeIndex || state.finished) return player.score
  return state.busted ? state.turnStart : state.turnStart - turnTotal()
}

function newGame(names, { startScore, doubleOut }) {
  state = {
    startScore,
    doubleOut,
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      score: startScore,
      darts: 0,
      turns: 0,
      scored: 0,
      bestTurn: 0,
      tons: 0,
      oneEighties: 0,
    })),
    activeIndex: 0,
    turnStart: startScore,
    turnDarts: [],
    busted: false,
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

function isBust(remaining, dartMultiplier) {
  if (remaining < 0) return true
  if (!state.doubleOut) return false
  if (remaining === 1) return true
  if (remaining === 0 && dartMultiplier !== 2) return true
  return false
}

/**
 * Enregistre une fléchette.
 *
 * `dartMultiplier` est indispensable : la seule valeur ne dit pas s'il s'agit
 * d'un simple ou d'un double (S20 et D10 valent tous deux 20). Une sortie
 * n'est valide que sur un vrai double — le Bull extérieur (25) n'en est pas un,
 * le Bullseye (50, soit D25) si.
 */
function throwDart(value, label, dartMultiplier = 1) {
  if (!state || state.finished || state.busted) return

  const player = activePlayer()
  snapshot()

  state.turnDarts.push({ value, label, multiplier: dartMultiplier })
  player.darts += 1
  multiplier = 1

  const remaining = state.turnStart - turnTotal()
  const doublesOut = dartMultiplier === 2

  if (remaining === 0 && (!state.doubleOut || doublesOut)) {
    finishGame()
    return
  }

  if (isBust(remaining, dartMultiplier)) {
    state.busted = true
    persist()
    rerender()
    return
  }

  if (state.turnDarts.length >= 3) endTurn()
  else {
    persist()
    rerender()
  }
}

/** Clôture le tour du joueur actif et passe la main. */
function endTurn({ skipped = false } = {}) {
  // Un tour passé sans avoir lancé de fléchette s'annule en tant que tel,
  // sinon l'annulation remonterait au dernier jet du joueur précédent.
  if (state.turnDarts.length === 0) snapshot()

  const player = activePlayer()
  const discarded = state.busted || skipped
  const total = discarded ? 0 : turnTotal()

  if (!discarded) player.score = state.turnStart - total

  player.turns += 1
  if (total > 0) {
    player.scored += total
    if (total > player.bestTurn) player.bestTurn = total
    if (total >= 100) player.tons += 1
    if (total === 180) player.oneEighties += 1
  }

  state.activeIndex = (state.activeIndex + 1) % state.players.length
  state.turnStart = activePlayer().score
  state.turnDarts = []
  state.busted = false
  multiplier = 1

  persist()
  rerender()
}

function finishGame() {
  const player = activePlayer()
  const total = turnTotal()

  player.score = 0
  player.turns += 1
  player.scored += total
  if (total > player.bestTurn) player.bestTurn = total
  if (total >= 100) player.tons += 1
  if (total === 180) player.oneEighties += 1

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
    { startScore: state.startScore, doubleOut: state.doubleOut },
  )
}

function showRules() {
  infoDialog(rules501())
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    title: '501',
    subtitle: 'Comptage automatique, sortie double',
    options: [
      {
        key: 'startScore',
        label: 'Score de départ',
        value: 501,
        choices: [
          { value: 301, label: '301' },
          { value: 501, label: '501' },
          { value: 701, label: '701' },
        ],
      },
      {
        key: 'doubleOut',
        label: 'Sortie',
        value: true,
        choices: [
          { value: true, label: 'Double' },
          { value: false, label: 'Simple' },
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
  const locked = state.busted

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: `${state.startScore}`,
      // Rappel permanent : le bandeau de joueurs défile hors écran.
      subtitle: `${player.name} · ${liveScore(player, state.activeIndex)} restants · sortie ${
        state.doubleOut ? 'double' : 'simple'
      }`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-44' },
      playerStrip(state.players, state.activeIndex, liveScore),
      scorePanel(player),
      keypad(locked),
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
        {
          type: 'button',
          class: `btn btn-lg flex-[1.4] ${state.busted ? 'btn-primary' : 'btn-ghost'}`,
          onClick: () => endTurn(state.busted ? {} : { skipped: true }),
        },
        state.busted ? 'Continuer' : 'Passer le tour',
        icon('forward', { size: 18 }),
      ),
    ]),
  )
}

function scorePanel(player) {
  const remaining = liveScore(player, state.activeIndex)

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
        el('p', { class: 'label-xs' }, 'Reste'),
        el(
          'p',
          {
            class: `text-6xl leading-none font-extrabold tabular-nums ${
              state.busted ? 'text-dart-red' : 'text-ink-100'
            }`,
          },
          remaining,
        ),
      ),
    ),
    state.busted ? bustRow() : null,
    turnRow(),
    state.busted ? null : checkoutRow(remaining),
  )
}

function turnRow() {
  if (state.turnDarts.length === 0) return null

  return el(
    'div',
    { class: 'mt-3 flex items-center gap-2 border-t border-ink-800 pt-3' },
    el('span', { class: 'label-xs' }, 'Tour'),
    el(
      'div',
      { class: 'flex flex-1 flex-wrap gap-1.5' },
      state.turnDarts.map((dart) =>
        el(
          'span',
          { class: 'rounded-lg bg-ink-800 px-2 py-1 text-sm font-bold tabular-nums text-ink-100' },
          dart.label,
        ),
      ),
    ),
    el('span', { class: 'text-lg font-bold tabular-nums text-ink-300' }, `−${turnTotal()}`),
  )
}

function bustRow() {
  return el(
    'div',
    { class: 'mt-3 flex items-center gap-2 rounded-xl bg-dart-red/15 px-3 py-2.5 text-dart-red' },
    icon('info', { size: 18 }),
    el('p', { class: 'text-sm font-bold' }, `BUST ! Score restauré à ${state.turnStart}`),
  )
}

function checkoutRow(remaining) {
  const path = state.doubleOut ? checkout(remaining) : checkout(remaining, { doubleOut: false })
  const impossible = state.doubleOut && remaining > 1 && remaining <= 170 && !path

  let body
  if (remaining <= 1) {
    body = el('span', { class: 'text-sm text-ink-400' }, 'Plus qu’un double à trouver.')
  } else if (path) {
    body = el(
      'div',
      { class: 'flex flex-wrap gap-1.5' },
      path.map((dart) =>
        el(
          'span',
          { class: 'rounded-lg bg-dart-green/15 px-2 py-1 text-sm font-bold text-dart-green' },
          dart.label,
        ),
      ),
    )
  } else if (impossible) {
    body = el('span', { class: 'text-sm text-ink-400' }, 'Pas de sortie en 3 fléchettes — réduisez le score.')
  } else if (remaining > 170) {
    body = el('span', { class: 'text-sm text-ink-400' }, 'Au-dessus de 170, jouez la réduction.')
  } else {
    body = el('span', { class: 'text-sm text-ink-400' }, '—')
  }

  return el(
    'div',
    { class: 'mt-3 flex items-center gap-2 border-t border-ink-800 pt-3' },
    el('span', { class: 'label-xs shrink-0' }, 'Sortie'),
    body,
  )
}

function keypad(locked) {
  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-3' },
      el(
        'div',
        { class: 'grid grid-cols-3 gap-2' },
        [1, 2, 3].map((value) =>
          el(
            'button',
            {
              type: 'button',
              disabled: locked,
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
    ),

    el(
      'div',
      { class: 'grid grid-cols-5 gap-2' },
      SEGMENTS.map((segment) => numberKey(segment, locked)),
    ),

    el(
      'div',
      { class: 'mt-2 grid grid-cols-3 gap-2' },
      el(
        'button',
        {
          type: 'button',
          disabled: locked,
          dataset: { action: 'miss' },
          class: 'key key-sm',
          onClick: () => throwDart(0, 'Manqué', 1),
        },
        'Manqué',
      ),
      el(
        'button',
        {
          type: 'button',
          disabled: locked,
          dataset: { action: 'bull25' },
          class: 'key key-sm',
          onClick: () => throwDart(25, '25', 1),
        },
        '25',
      ),
      el(
        'button',
        {
          type: 'button',
          disabled: locked,
          dataset: { action: 'bull50' },
          class: 'key key-sm',
          onClick: () => throwDart(50, 'Bull', 2),
        },
        'Bull',
      ),
    ),
  )
}

function numberKey(segment, locked) {
  const value = segment * multiplier
  const dartMultiplier = multiplier // capturé au rendu : le multiplicateur est remis à 1 après le jet

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(segment) },
      // Le libellé annoncé décrit le jet réel (S20 / D20 / T20), pas le numéro brut.
      'aria-label': dartLabel(value),
      class: `key ${multiplier > 1 ? 'key-selected' : ''}`,
      onClick: () => throwDart(value, dartLabel(value), dartMultiplier),
    },
    segment,
    multiplier > 1
      ? el(
          'span',
          {
            'aria-hidden': 'true',
            class: 'absolute right-1 bottom-1 text-[0.6875rem] font-semibold opacity-80',
          },
          value,
        )
      : null,
  )
}

function resultsView() {
  const winner = state.players[state.winnerIndex]

  return resultView({
    eyebrow: `${state.startScore} terminé`,
    headline: `${winner.name} gagne !`,
    subtitle: `${winner.turns} tour(s) · ${winner.darts} fléchette(s)`,
    onRestart: rematch,
    children: state.players.map((player, index) => {
      // Moyenne de référence : points marqués ramenés à 3 fléchettes.
      // Les fléchettes d'un tour « bust » comptent au dénominateur, comme en compétition.
      const averagePerDart = player.darts ? player.scored / player.darts : 0
      const averageThreeDarts = averagePerDart * 3

      return statCard(
        player.name,
        [
          ['Fléchettes', player.darts],
          ['Tours joués', player.turns],
          ['Moyenne 3 fléchettes', averageThreeDarts.toFixed(1)],
          ['Moyenne / fléchette', averagePerDart.toFixed(1)],
          ['Meilleur tour', player.bestTurn],
          ['Volées 100+', player.tons],
          ['180', player.oneEighties],
        ],
        { highlight: index === state.winnerIndex },
      )
    }),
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
