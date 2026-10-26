/**
 * L'Aimant Central.
 *
 * Les chiffres du pourtour sont ignorés : seule la zone touchée rapporte des
 * points. Les deux portions simples sont donc saisies séparément, et le centre
 * est la zone la plus lucrative. Premier à 50 points.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  AIMANT_DARTS,
  AIMANT_POINTS,
  AIMANT_TARGET,
  SEGMENTS,
  aimantDart,
  aimantDartLabel,
  bullDart,
  gradeAimantVolley,
  missDart,
} from '../lib/darts.js'
import { load, remove, save, STORAGE_KEYS } from '../lib/storage.js'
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

const app = $('#app')
const KEY = STORAGE_KEYS.aimantCentral

const ZONES = [
  { id: 'inner', label: 'Simple intérieur', short: 'Simple int.', points: AIMANT_POINTS.inner },
  { id: 'outer', label: 'Simple extérieur', short: 'Simple ext.', points: AIMANT_POINTS.outer },
  { id: 'double', label: 'Double', short: 'Double', points: AIMANT_POINTS.double },
  { id: 'triple', label: 'Triple', short: 'Triple', points: AIMANT_POINTS.triple },
]

let state = null
let history = []
let selectedZone = 'inner'

const activePlayer = () => state.players[state.activeIndex]
const thrown = () => state.turnDarts.length
const currentVolley = () => gradeAimantVolley(state.turnDarts)
const points = (count) => `${count} point${count > 1 ? 's' : ''}`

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

function newGame(names) {
  state = {
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      points: 0,
      darts: 0,
      best: 0,
      greens: 0,
      reds: 0,
      volleys: [],
    })),
    activeIndex: 0,
    turnDarts: [],
    lastVolley: null,
    finished: false,
    winnerIndex: null,
    startedAt: Date.now(),
  }
  history = []
  selectedZone = 'inner'
  persist()
  rerender()
}

function abandon() {
  state = null
  history = []
  selectedZone = 'inner'
  remove(KEY)
  rerender()
}

/** Enregistre le jet ; la troisième fléchette clôt automatiquement la volée. */
function throwDart(dart) {
  if (!state || state.finished || thrown() >= AIMANT_DARTS) return

  snapshot()
  state.turnDarts.push(dart)
  selectedZone = 'inner'

  if (thrown() >= AIMANT_DARTS) endTurn()
  else {
    persist()
    rerender()
  }
}

function endTurn({ skipped = false } = {}) {
  if (!state || state.finished) return

  const player = activePlayer()
  const graded = currentVolley()
  const gained = skipped ? 0 : graded.points

  if (state.turnDarts.length === 0) snapshot()

  player.points += gained
  player.darts += state.turnDarts.length
  player.best = Math.max(player.best, gained)
  player.greens += state.turnDarts.filter((dart) => dart.kind === 'bull' && dart.value === 25).length
  player.reds += state.turnDarts.filter((dart) => dart.kind === 'bull' && dart.value === 50).length

  if (state.turnDarts.length > 0) {
    player.volleys.push({ points: gained, skipped })
    state.lastVolley = {
      playerName: player.name,
      graded: graded.graded,
      points: gained,
      skipped,
    }
  }

  state.turnDarts = []
  selectedZone = 'inner'

  if (player.points >= AIMANT_TARGET) {
    state.finished = true
    state.winnerIndex = state.activeIndex
    state.finishedAt = Date.now()
  } else {
    state.activeIndex = (state.activeIndex + 1) % state.players.length
  }

  persist()
  rerender()
}

function undo() {
  const previous = history.pop()
  if (!previous) return
  state = JSON.parse(previous)
  selectedZone = 'inner'
  persist()
  rerender()
}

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
  newGame(state.players.map((player) => player.name))
}

function scaleLegend() {
  const rows = [
    ['Simple intérieur', AIMANT_POINTS.inner],
    ['Triple', AIMANT_POINTS.triple],
    ['Simple extérieur', AIMANT_POINTS.outer],
    ['Double', AIMANT_POINTS.double],
    ['Bull vert (25)', AIMANT_POINTS.green],
    ['Bull rouge (50)', AIMANT_POINTS.red],
  ]

  return el(
    'div',
    { class: 'grid grid-cols-2 gap-2' },
    rows.map(([label, value]) =>
      el(
        'div',
        { class: 'flex items-center justify-between gap-2 rounded-lg bg-ink-850 px-3 py-2' },
        el('span', { class: 'text-xs font-semibold text-ink-300' }, label),
        el('span', { class: 'shrink-0 text-sm font-extrabold tabular-nums text-dart-amber' }, `+${value}`),
      ),
    ),
  )
}

function showRules() {
  infoDialog({
    title: 'L’Aimant Central',
    subtitle: 'Un jeu de précision relative. Premier à 50 points.',
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Les chiffres inscrits sur le bord de la cible sont totalement ignorés.',
          'Chaque volée comporte trois fléchettes et chaque zone rapporte un nombre fixe de points.',
          'Le bull vert (25) rapporte 6 points et le bull rouge (50) en rapporte 10.',
          'Une fléchette hors cible ne rapporte rien.',
          'Le premier joueur à atteindre au moins 50 points remporte la partie.',
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-red' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      scaleLegend(),
    ],
  })
}

function setupView() {
  return createSetupScreen({
    title: 'L’Aimant Central',
    subtitle: 'La précision avant les chiffres · Premier à 50',
    onStart: (names) => newGame(names),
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
      title: 'L’Aimant Central',
      subtitle: `${player.name} · ${player.points}/${AIMANT_TARGET} pts`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-44' },
      playerStrip(state.players, state.activeIndex, (other) => `${other.points}/${AIMANT_TARGET}`, {
        subFor: (other) => `${Math.max(0, AIMANT_TARGET - other.points)} restants`,
      }),
      statusPanel(player),
      volleyPanel(),
      keypad(),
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
        { type: 'button', class: 'btn btn-ghost btn-lg flex-1', onClick: () => endTurn({ skipped: true }) },
        'Passer la volée',
        icon('forward', { size: 18 }),
      ),
    ]),
  )
}

function statusPanel(player) {
  const live = currentVolley()
  const projected = player.points + live.points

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
        el('div', { class: 'mt-2' }, dartsDots(AIMANT_DARTS - thrown())),
      ),
      el(
        'div',
        { class: 'text-right' },
        el('p', { class: 'label-xs' }, `sur ${AIMANT_TARGET}`),
        el('p', { class: 'text-5xl leading-none font-extrabold tabular-nums text-ink-100' }, player.points),
        thrown() > 0
          ? el('p', { class: 'mt-1 text-xs font-bold tabular-nums text-dart-green' }, `+${live.points} → ${projected}`)
          : null,
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs font-semibold tabular-nums text-ink-400' },
      projected >= AIMANT_TARGET
        ? 'Cette volée peut vous faire gagner !'
        : `Encore ${points(AIMANT_TARGET - projected)} pour l’emporter`,
    ),
  )
}

function volleyPanel() {
  const live = thrown() > 0
  const shown = live
    ? { playerName: activePlayer().name, ...currentVolley() }
    : state.lastVolley
  const entries = shown?.graded ?? []

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el('p', { class: 'label-xs' }, live || !shown ? 'Volée en cours' : `Volée de ${shown.playerName}`),
      shown
        ? el('p', { class: 'text-lg font-extrabold tabular-nums text-dart-green' }, `+${points(shown.points)}`)
        : null,
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: AIMANT_DARTS }, (_, index) => {
        const entry = entries[index]
        const next = (live || !shown) && index === thrown()
        return el(
          'div',
          { class: `rounded-xl border px-2 py-2 ${next ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'}` },
          el('p', { class: 'text-center text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
          el(
            'p',
            { class: `mt-1.5 truncate text-center text-sm font-extrabold ${entry ? 'text-ink-100' : next ? 'text-dart-amber' : 'text-ink-600'}` },
            entry ? aimantDartLabel(entry.dart) : next ? 'à jouer' : '—',
          ),
          el(
            'p',
            { class: `mt-1 text-center text-[0.6875rem] font-bold tabular-nums ${entry?.points ? 'text-dart-green' : 'text-ink-500'}` },
            entry ? (entry.points > 0 ? `+${entry.points}` : 'Rien') : '—',
          ),
        )
      }),
    ),
    el(
      'div',
      { class: 'mt-3 flex items-center gap-2 rounded-xl bg-ink-850 px-3 py-2.5' },
      icon('target', { size: 18, className: 'text-dart-red' }),
      el('p', { class: 'text-sm font-bold text-ink-300' }, 'La zone compte, jamais le chiffre.'),
    ),
  )
}

function keypad() {
  const locked = thrown() >= AIMANT_DARTS || state.finished

  return el(
    'section',
    { class: 'card p-3' },
    el('p', { class: 'label-xs mb-2' }, 'Zone touchée'),
    el(
      'div',
      { class: 'mb-3 grid grid-cols-2 gap-2' },
      ZONES.map((zone) =>
        el(
          'button',
          {
            type: 'button',
            disabled: locked,
            class: `btn h-11 border px-2 text-xs font-bold ${
              selectedZone === zone.id
                ? 'border-dart-amber bg-dart-amber/15 text-dart-amber'
                : 'border-ink-700 bg-ink-900/60 text-ink-300'
            }`,
            onClick: () => {
              selectedZone = zone.id
              rerender()
            },
          },
          `${zone.short} · +${zone.points}`,
        ),
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-5 gap-2' },
      SEGMENTS.map((number) => {
        const dart = aimantDart(number, selectedZone)
        const value = AIMANT_POINTS[selectedZone]
        return el(
          'button',
          {
            type: 'button',
            disabled: locked,
            dataset: { segment: String(number), zone: selectedZone },
            'aria-label': `${aimantDartLabel(dart)}, ${points(value)}`,
            class: 'key flex-col gap-0.5',
            onClick: () => throwDart(dart),
          },
          el('span', { class: 'leading-none' }, number),
          el('span', { class: 'text-[0.625rem] leading-none font-bold tabular-nums opacity-80' }, `+${value}`),
        )
      }),
    ),
    el(
      'div',
      { class: 'mt-2 grid grid-cols-3 gap-2' },
      el(
        'button',
        { type: 'button', disabled: locked, class: 'key key-sm', onClick: () => throwDart(missDart()) },
        'Manqué',
      ),
      bullKey(25, locked),
      bullKey(50, locked),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, 'Choisissez la zone, puis le secteur touché.'),
  )
}

function bullKey(value, locked) {
  const green = value === 25
  const gained = green ? AIMANT_POINTS.green : AIMANT_POINTS.red
  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: green ? 'bull25' : 'bull50' },
      'aria-label': `${green ? 'Bull vert 25' : 'Bull rouge 50'}, ${points(gained)}`,
      class: `key key-sm flex-col gap-0.5 border ${
        green
          ? 'border-dart-green/60 bg-dart-green/10 text-dart-green'
          : 'border-dart-red/60 bg-dart-red/10 text-dart-red'
      }`,
      onClick: () => throwDart(bullDart(value)),
    },
    el('span', { class: 'leading-none' }, green ? '25' : 'Bull'),
    el('span', { class: 'text-[0.625rem] leading-none font-bold tabular-nums opacity-80' }, `+${gained}`),
  )
}

function resultsView() {
  const winner = state.players[state.winnerIndex]

  return resultView({
    eyebrow: 'Objectif de 50 points atteint',
    headline: `${winner.name} gagne !`,
    subtitle: `${points(winner.points)} · ${winner.reds + winner.greens} Bull${winner.reds + winner.greens > 1 ? 's' : ''}`,
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Points', `${player.points} / ${AIMANT_TARGET}`],
            ['Bulls verts', player.greens],
            ['Bulls rouges', player.reds],
            ['Fléchettes', player.darts],
            ['Meilleure volée', points(player.best)],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      detailCard(),
    ],
  })
}

function detailCard() {
  const longest = Math.max(...state.players.map((player) => player.volleys.length))
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, 'Volée par volée'),
    el(
      'ul',
      { class: 'mt-3 flex flex-col gap-2' },
      state.players.map((player) =>
        el(
          'li',
          { class: 'flex items-center gap-3' },
          el('span', { class: 'min-w-0 flex-1 truncate text-sm font-semibold text-ink-300' }, player.name),
          el(
            'div',
            { class: 'flex shrink-0 gap-1' },
            player.volleys.map((volley, index) =>
              el(
                'span',
                {
                  class: `flex h-7 w-9 items-center justify-center rounded-md text-xs font-bold tabular-nums ${
                    volley.points > 0 ? 'bg-dart-green/15 text-dart-green' : 'bg-ink-850 text-ink-500'
                  }`,
                  title: `Volée ${index + 1} · ${points(volley.points)}${volley.skipped ? ' · volée passée' : ''}`,
                },
                volley.points,
              ),
            ),
            Array.from({ length: longest - player.volleys.length }, () => el('span', { class: 'h-7 w-9 rounded-md bg-ink-850' })),
          ),
        ),
      ),
    ),
  )
}

function init() {
  const saved = load(KEY)
  if (saved?.players?.length && !saved.finished) {
    state = saved
    history = []
  }
  rerender()
}

init()
