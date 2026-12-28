/**
 * L’Entre-Deux.
 *
 * Principe : ouvrir un couloir avec deux fléchettes, le refermer avec la
 * troisième.
 *
 * 1. Les deux premières fléchettes (chiffres 1 à 20, anneaux ignorés) ouvrent
 *    un couloir entre leurs deux numéros ; la troisième doit tomber
 *    strictement entre les bornes.
 * 2. Couloir refermé : il rapporte 21 points moins l'écart entre les bornes
 *    (1 et 5 → écart 4 → 17 points ; 17–19 → 19 points ; 1–20 → 2 points).
 *    Sinon 0. Deux chiffres identiques ou voisins n'ouvrent aucun couloir.
 * 3. Le Bull est un joker : en borne, il adopte 1 ou 20, la borne la plus
 *    payante avec l'autre chiffre ; en fermeture, il referme n'importe quel
 *    couloir. Deux Bulls en borne n'ouvrent aucun couloir.
 * 4. Trois fléchettes par tour ; le premier à atteindre ou dépasser
 *    l'objectif (30, 50 ou 70 points) gagne.
 *
 * Disposition : le bandeau des joueurs, la volée en trois cases et la bande du
 * couloir une fois les deux bornes posées, puis le pavé. Après la deuxième
 * fléchette, la bande s'affiche et s'allume sur le pavé : chaque touche
 * annonce son gain (S18 → +19). Un Bull en borne montre la borne qu'il adopte.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CREAM,
  ENTRE_DEUX_DARTS,
  ENTRE_DEUX_GOAL,
  ENTRE_DEUX_GOALS,
  SEGMENTS,
  bullDart,
  colorLabel,
  entreDeuxCorridor,
  entreDeuxDartLabel,
  entreDeuxGain,
  entreDeuxVolley,
  entreDeuxWon,
  missDart,
  sectorDart,
  segmentColor,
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
import { entreDeuxRules } from '../rules/entredeux.js'

const app = $('#app')
const KEY = STORAGE_KEYS.entreDeux

const MIN_PLAYERS = 2
const MAX_PLAYERS = 8

/** Habillage des touches au fond réel de la cible. */
const COLORS = {
  [BLACK]: { key: 'border-ink-600 bg-dart-onyx text-ink-100' },
  [CREAM]: { key: 'border-dart-cream bg-dart-cream text-ink-950' },
}

/** Habillage des verdicts. */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  hot: { icon: 'arrow', text: 'text-dart-amber', bg: 'bg-dart-amber/10' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
}

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

let state = null
let history = []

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
const thrown = () => state.volley.length
const padLocked = () => state.finished || thrown() >= ENTRE_DEUX_DARTS

function newGame(names, values = {}) {
  const requested = Number(values.goal)
  const goal = ENTRE_DEUX_GOALS.includes(requested) ? requested : ENTRE_DEUX_GOAL

  state = {
    goal,
    players: names.slice(0, MAX_PLAYERS).map((name, index) => ({
      id: `p${index}`,
      name,
      score: 0,
      turns: 0,
      darts: 0,
      closed: 0,
      best: 0,
      bulls: 0,
      misses: 0,
    })),
    round: 1,
    activeIndex: 0,
    volley: [],
    lastTurn: null,
    finished: false,
    winnerIndex: null,
    startedAt: Date.now(),
  }
  history = []
  persist()
  rerender()
}

function abandon() {
  state = null
  history = []
  remove(KEY)
  rerender()
}

/* ------------------------------------------------------------------ */
/* Déroulement d'un tour                                               */
/* ------------------------------------------------------------------ */

/**
 * Enregistre une fléchette. Les deux premières posent les bornes du couloir ;
 * la troisième le referme ou non, puis clôt la volée et passe la main. Point
 * marqué à la troisième fléchette : la partie s'arrête dès que l'objectif est
 * atteint ou dépassé.
 */
function throwDart(dart) {
  if (!state || state.finished) return
  if (thrown() >= ENTRE_DEUX_DARTS) return

  const player = activePlayer()
  snapshot()
  state.volley.push(dart)
  player.darts += 1
  if (dart.kind === 'bull') player.bulls += 1
  if (dart.kind === 'miss') player.misses += 1

  if (thrown() >= ENTRE_DEUX_DARTS) {
    settleVolley(player)
    return
  }

  persist()
  rerender()
}

/** Juge la volée complète, crédite ses points et passe la main. */
function settleVolley(player) {
  const outcome = entreDeuxVolley(state.volley)

  player.score += outcome.points
  player.turns += 1
  if (outcome.closed) {
    player.closed += 1
    player.best = Math.max(player.best ?? 0, outcome.points)
  }

  state.lastTurn = {
    playerName: player.name,
    darts: state.volley.slice(),
    points: outcome.points,
  }
  state.volley = []

  if (entreDeuxWon(player.score, state.goal)) {
    finishGame()
    return
  }

  const nextIndex = (state.activeIndex + 1) % state.players.length
  if (nextIndex === 0) state.round += 1
  state.activeIndex = nextIndex

  persist()
  rerender()
}

function finishGame() {
  if (!state || state.finished) return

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

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  infoDialog(entreDeuxRules({ goal: state?.goal ?? ENTRE_DEUX_GOAL }))
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    title: 'L’Entre-Deux',
    subtitle: 'Ouvrez un couloir avec deux fléchettes, refermez-le avec la troisième',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    options: [
      {
        key: 'goal',
        label: 'Objectif',
        value: ENTRE_DEUX_GOAL,
        choices: ENTRE_DEUX_GOALS.map((goal) => ({ value: goal, label: `${goal} pts` })),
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
      title: 'L’Entre-Deux',
      subtitle: `${player.name} · ${player.score}/${state.goal} pts · Tour ${state.round}`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-28' },
      playerStrip(state.players, state.activeIndex, (other) => `${other.score}/${state.goal}`, {
        subFor: remainingLabel,
      }),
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
        { type: 'button', class: 'btn btn-ghost btn-lg flex-1', onClick: showRules },
        icon('info', { size: 18 }),
        'Règles',
      ),
    ]),
  )
}

function remainingLabel(player) {
  const remaining = Math.max(0, state.goal - player.score)
  return remaining === 0 ? 'objectif atteint' : `reste ${remaining} pt${remaining > 1 ? 's' : ''}`
}

/* ------------------------------------------------------------------ */
/* La volée et la bande du couloir                                     */
/* ------------------------------------------------------------------ */

/** La volée en cours, ou celle du joueur précédent tant que la suivante n'a pas commencé. */
function volleyPanel() {
  const live = thrown() > 0 || !state.lastTurn
  const shown = live
    ? { playerName: activePlayer().name, darts: state.volley }
    : state.lastTurn
  const darts = shown.darts
  const outcome = entreDeuxVolley(darts)
  const progress = darts.length < ENTRE_DEUX_DARTS ? '' : outcome.closed ? `+${outcome.points} pts` : '0 pt'

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-center justify-between gap-3' },
      el('p', { class: 'label-xs' }, live || !state.lastTurn ? 'Volée du tour' : `Volée de ${shown.playerName}`),
      el(
        'div',
        { class: 'flex shrink-0 items-center gap-2' },
        live ? dartsDots(ENTRE_DEUX_DARTS - darts.length, ENTRE_DEUX_DARTS) : null,
        progress
          ? el(
              'p',
              {
                class: `text-sm font-extrabold tabular-nums ${
                  outcome.closed ? 'text-dart-green' : 'text-ink-500'
                }`,
              },
              progress,
            )
          : null,
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: ENTRE_DEUX_DARTS }, (_, index) =>
        slot(index, shown, outcome, live && index === darts.length),
      ),
    ),
    darts.length >= 2 ? corridorBand(outcome) : null,
    feedback(outcome, shown, live),
  )
}

/** Une case de la volée : le jet reçu, son rôle de borne ou de fermeture et son gain. */
function slot(index, shown, outcome, isNext) {
  const dart = shown.darts[index] ?? null
  if (!dart) return emptySlot(index, isNext)

  const { corridor, closing } = outcome
  const isCloser = index === ENTRE_DEUX_DARTS - 1
  const isMiss = dart.kind === 'miss'
  const isBull = dart.kind === 'bull'
  const label = entreDeuxDartLabel(dart)

  let headline = ''
  let detail = ''
  let tone = 'text-ink-500'

  if (isCloser) {
    if (closing?.closed) {
      headline = `→ +${closing.points}`
      detail = closing.via === 'bull' ? 'Bull referme' : 'refermé'
      tone = 'text-dart-green'
    } else {
      headline = '0 pt'
      detail =
        closing?.verdict === 'bound'
          ? 'sur la borne'
          : closing?.verdict === 'outside'
            ? 'hors du couloir'
            : closing?.verdict === 'miss'
              ? 'manqué'
              : 'aucun couloir'
    }
  } else if (isMiss) {
    headline = '0 pt'
    detail = 'hors cible'
  } else if (isBull) {
    if (corridor.bullValue != null) {
      headline = `→ ${corridor.bullValue}`
      detail = `couloir ${corridor.low}–${corridor.high}`
      tone = 'text-dart-amber'
    } else if (corridor.reason === 'incomplete') {
      headline = '1 ou 20'
      detail = 'joker · borne'
      tone = 'text-dart-amber'
    } else {
      headline = '—'
      detail = 'aucun couloir'
    }
  } else {
    headline = 'borne'
    detail =
      corridor.open
        ? `couloir ${corridor.low}–${corridor.high}`
        : corridor.reason === 'incomplete'
          ? 'en attente'
          : 'aucun couloir'
  }

  const closed = isCloser && closing?.closed

  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-2 transition ${
        isNext
          ? 'border-dart-amber/60 bg-dart-amber/5'
          : closed
            ? 'border-dart-green/60 bg-dart-green/5'
            : 'border-ink-800 bg-ink-850'
      }`,
    },
    el('p', { class: 'text-center text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    el(
      'p',
      {
        class: `mt-1.5 truncate text-center text-sm font-extrabold ${
          isMiss ? 'text-ink-500' : isBull ? 'text-dart-amber' : closed ? 'text-dart-green' : 'text-ink-100'
        }`,
      },
      label,
    ),
    el('p', { class: `mt-1 truncate text-center text-xs font-bold tabular-nums ${tone}` }, headline),
    el('p', { class: 'mt-0.5 truncate text-center text-[0.625rem] font-semibold text-ink-500' }, detail),
  )
}

/** Une case encore vide : le jet attendu, ou un tiret pour une volée rejouée. */
function emptySlot(index, isNext) {
  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-2 transition ${
        isNext ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
      }`,
    },
    el('p', { class: 'text-center text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    el(
      'div',
      { class: 'mt-1.5 flex items-center justify-center gap-1.5' },
      el('span', {
        'aria-hidden': 'true',
        class: 'h-3 w-3 shrink-0 rounded-full border border-ink-700 bg-ink-800',
      }),
      el(
        'span',
        { class: `truncate text-sm font-extrabold ${isNext ? 'text-dart-amber' : 'text-ink-600'}` },
        isNext ? 'à lancer' : '—',
      ),
    ),
    el(
      'p',
      { class: `mt-1 text-center text-xs font-bold ${isNext ? 'text-dart-amber/60' : 'text-ink-700'}` },
      isNext ? '…' : '—',
    ),
    el('p', { class: 'mt-0.5 truncate text-center text-[0.625rem] font-semibold text-ink-500' }, '—'),
  )
}

/**
 * La bande du couloir : ses deux bornes et les chiffres strictement entre
 * elles, ou la raison pour laquelle aucun couloir ne s'ouvre.
 */
function corridorBand(outcome) {
  const { corridor } = outcome

  if (!corridor.open) {
    return el(
      'div',
      {
        class: 'mt-3 flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-850 px-3 py-2.5',
        dataset: { corridor: 'none' },
      },
      el('span', { class: 'min-w-0 flex-1 text-xs font-semibold text-ink-400' }, noCorridorSentence(corridor)),
      el('span', { class: 'shrink-0 text-xs font-extrabold tabular-nums text-ink-500' }, '0 pt'),
    )
  }

  const { low, high, points, bullValue } = corridor
  const inside = Array.from({ length: high - low - 1 }, (_, index) => low + index + 1)

  return el(
    'div',
    {
      class: 'mt-3 rounded-xl border border-dart-green/40 bg-dart-green/10 p-3',
      dataset: { corridor: `${low}-${high}` },
    },
    el(
      'div',
      { class: 'flex items-start justify-between gap-3' },
      el('p', { class: 'label-xs text-dart-green' }, `Couloir ${low}–${high}`),
      el(
        'div',
        { class: 'flex shrink-0 flex-col items-end' },
        el('p', { class: 'text-sm leading-none font-extrabold tabular-nums text-dart-green' }, `+${points} pts`),
        el(
          'p',
          { class: 'mt-0.5 text-[0.625rem] leading-none font-semibold tabular-nums text-dart-green/80' },
          `21 moins ${corridor.gap}`,
        ),
      ),
    ),
    el(
      'div',
      { class: 'mt-2 flex items-stretch gap-2' },
      boundChip(low, bullValue === low),
      el(
        'div',
        {
          class:
            'flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 rounded-lg border border-dart-green/30 bg-ink-950/40 px-2 py-1.5 text-center text-xs font-bold tabular-nums text-dart-green',
        },
        ...inside.map((number) => el('span', {}, String(number))),
      ),
      boundChip(high, bullValue === high),
    ),
  )
}

/** Une borne du couloir ; ambre quand le Bull l'a adoptée. */
function boundChip(number, fromBull) {
  return el(
    'span',
    {
      class: `flex shrink-0 flex-col items-center justify-center rounded-lg border px-2.5 py-1 ${
        fromBull
          ? 'border-dart-amber/60 bg-dart-amber/15 text-dart-amber'
          : 'border-ink-700 bg-ink-950/60 text-ink-100'
      }`,
    },
    el('span', { class: 'text-lg leading-none font-extrabold tabular-nums' }, String(number)),
    fromBull ? el('span', { class: 'mt-0.5 text-[0.5625rem] leading-none font-bold' }, 'Bull') : null,
  )
}

function noCorridorSentence(corridor) {
  switch (corridor.reason) {
    case 'same':
      return `${corridor.low} et ${corridor.high} : deux chiffres identiques n’ouvrent aucun couloir.`
    case 'adjacent':
      return `${corridor.low} et ${corridor.high} : deux chiffres voisins n’ouvrent aucun couloir.`
    case 'two-bulls':
      return 'Deux Bulls : aucun couloir ne s’ouvre.'
    case 'no-bound':
      return 'Manqué : aucun couloir ne s’ouvre.'
    default:
      return 'Aucun couloir ouvert.'
  }
}

function noCorridorShort(corridor) {
  switch (corridor.reason) {
    case 'same':
      return `${corridor.low} et ${corridor.high} sont identiques — aucun couloir`
    case 'adjacent':
      return `${corridor.low} et ${corridor.high} sont voisins — aucun couloir`
    case 'two-bulls':
      return 'deux Bulls — aucun couloir'
    case 'no-bound':
      return 'un manqué — aucun couloir'
    default:
      return 'aucun couloir'
  }
}

/* ------------------------------------------------------------------ */
/* Verdicts                                                            */
/* ------------------------------------------------------------------ */

/** L'instruction du moment, ou le résumé de la volée rejouée. */
function feedback(outcome, shown, live) {
  const darts = shown.darts
  const { corridor } = outcome

  if (!live) return feedbackRow(outcome.closed ? 'good' : 'idle', summaryOf(outcome, shown))

  if (darts.length === 0) {
    return feedbackRow('idle', 'Ouvrez un couloir avec deux fléchettes, puis refermez-le avec la troisième.')
  }

  if (darts.length === 1) {
    const dart = darts[0]
    if (dart.kind === 'miss') {
      return feedbackRow('idle', 'Manqué : cette volée ne peut plus ouvrir de couloir.')
    }
    if (dart.kind === 'bull') {
      return feedbackRow(
        'hot',
        'Bull en borne : il adoptera 1 ou 20, la borne la plus payante avec la deuxième fléchette.',
      )
    }
    return feedbackRow(
      'idle',
      `${entreDeuxDartLabel(dart)} est la première borne : choisissez la deuxième pour ouvrir le couloir.`,
    )
  }

  if (!corridor.open) {
    return feedbackRow('idle', 'Aucun couloir ouvert : la troisième fléchette ne rapportera rien.')
  }

  const count = corridor.high - corridor.low - 1
  const target =
    count === 1 ? `le ${corridor.low + 1}` : `un chiffre entre ${corridor.low} et ${corridor.high}`
  return feedbackRow(
    'good',
    `Couloir ${corridor.low}–${corridor.high} ouvert : touchez ${target} — ou le Bull — pour +${corridor.points} points.`,
  )
}

/** Le résumé d'une volée rejouée : ce que la troisième fléchette a fait du couloir. */
function summaryOf(outcome, shown) {
  const { corridor, closing } = outcome
  const prefix = `Volée de ${shown.playerName} : `

  if (outcome.closed) {
    const closer = closing.via === 'bull' ? 'Bull' : `S${closing.number}`
    return `${prefix}${closer} referme le couloir ${corridor.low}–${corridor.high} — +${outcome.points} points.`
  }

  if (corridor.open) {
    const closer = entreDeuxDartLabel(shown.darts[2])
    if (closing?.verdict === 'bound') {
      return `${prefix}${closer} tombe sur la borne : le couloir ${corridor.low}–${corridor.high} n’est pas refermé — 0 point.`
    }
    if (closing?.verdict === 'outside') {
      return `${prefix}${closer} tombe hors du couloir ${corridor.low}–${corridor.high} — 0 point.`
    }
    if (closing?.verdict === 'miss') {
      return `${prefix}manqué : le couloir ${corridor.low}–${corridor.high} n’est pas refermé — 0 point.`
    }
    return `${prefix}le couloir ${corridor.low}–${corridor.high} n’est pas refermé — 0 point.`
  }

  return `${prefix}${noCorridorShort(corridor)}, 0 point.`
}

function feedbackRow(tone, text) {
  const style = TONE[tone] ?? TONE.idle

  return el(
    'div',
    { class: `mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 ${style.bg}` },
    icon(style.icon, { size: 18, className: style.text }),
    el('p', { class: `min-w-0 flex-1 text-sm font-bold ${style.text}` }, text),
  )
}

/* ------------------------------------------------------------------ */
/* Pavé                                                                */
/* ------------------------------------------------------------------ */

function keypad() {
  const locked = padLocked()
  const player = activePlayer()
  const darts = state.volley
  const corridor = entreDeuxCorridor(darts[0], darts[1])
  const announce = darts.length === 2
  const canWin = corridor.open && entreDeuxWon(player.score + corridor.points, state.goal)

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'grid grid-cols-5 gap-2' },
      SEGMENTS.map((number) => numberKey(number, locked, corridor, announce, canWin)),
    ),
    el(
      'div',
      { class: 'mt-2 grid grid-cols-2 gap-2' },
      el(
        'button',
        {
          type: 'button',
          disabled: locked,
          dataset: { action: 'miss' },
          class: 'key key-sm flex-col gap-0.5',
          onClick: () => throwDart(missDart()),
        },
        el('span', { class: 'leading-none' }, 'Manqué'),
        el(
          'span',
          { class: 'text-[0.5625rem] leading-none font-bold text-ink-500' },
          announce ? '0 pt' : 'hors cible',
        ),
      ),
      bullKey(locked, corridor, announce, canWin),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, padHint(corridor, darts)),
  )
}

/**
 * Touche d'un chiffre, au fond réel de la cible. Avant la deuxième borne, elle
 * n'annonce que son numéro ; après, elle s'allume dans le couloir et affiche
 * son gain (+19 ou 0). La touche qui atteint l'objectif passe à l'ambre.
 */
function numberKey(number, locked, corridor, announce, canWin) {
  const color = segmentColor(number)
  const dart = sectorDart(number)
  const gain = announce ? entreDeuxGain(corridor, dart) : null
  const hits = gain > 0
  const wins = hits && canWin

  const highlight = hits
    ? wins
      ? 'ring-2 ring-inset ring-dart-amber'
      : 'ring-2 ring-inset ring-dart-green'
    : ''

  const badge = announce ? (hits ? `+${gain}` : '0') : null
  const badgeClass = hits
    ? wins
      ? 'bg-dart-amber text-ink-950'
      : 'bg-dart-green text-ink-950'
    : 'bg-ink-950/60 text-ink-300'

  const aria = `${number}, ${colorLabel(color)}${
    announce
      ? hits
        ? ` — referme le couloir ${corridor.low}–${corridor.high}, +${gain} points${wins ? ', gagne la partie' : ''}`
        : ` — ${corridor.open ? 'hors du couloir' : 'aucun couloir'}, 0 point`
      : ''
  }`

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      'aria-label': aria,
      class: `relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      } ${highlight}`,
      onClick: () => throwDart(dart),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, String(number)),
    badge
      ? el(
          'span',
          {
            class: `rounded-full px-1.5 py-0.5 text-[0.5625rem] leading-none font-bold tabular-nums ${badgeClass}`,
          },
          badge,
        )
      : null,
  )
}

/** Touche Bull : joker en borne comme en fermeture. */
function bullKey(locked, corridor, announce, canWin) {
  const gain = announce ? entreDeuxGain(corridor, bullDart(25)) : null
  const hits = gain > 0
  const wins = hits && canWin

  const subtitle = announce ? (hits ? `+${gain}` : '0') : 'joker'
  const highlight = hits
    ? wins
      ? 'ring-2 ring-inset ring-dart-amber'
      : 'ring-2 ring-inset ring-dart-green'
    : ''

  const aria = `Bull, joker${
    announce
      ? hits
        ? ` — referme le couloir ${corridor.low}–${corridor.high}, +${gain} points${wins ? ', gagne la partie' : ''}`
        : ' — aucun couloir à refermer, 0 point'
      : ' — en borne, il adopte 1 ou 20 ; en fermeture, il referme le couloir'
  }`

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: 'bull' },
      'aria-label': aria,
      class: `key key-sm flex-col gap-0.5 border-dart-amber/40 bg-dart-amber/10 text-dart-amber ${highlight}`,
      onClick: () => throwDart(bullDart(25)),
    },
    el('span', { class: 'text-lg leading-none font-extrabold' }, 'Bull'),
    el(
      'span',
      {
        class: `text-[0.625rem] leading-none font-bold tabular-nums ${
          announce
            ? hits
              ? wins
                ? 'text-dart-amber'
                : 'text-dart-green'
              : 'text-ink-500'
            : 'text-dart-amber/80'
        }`,
      },
      subtitle,
    ),
  )
}

function padHint(corridor, darts) {
  if (darts.length === 0) {
    return 'Deux chiffres ouvrent un couloir, la troisième fléchette doit tomber strictement entre eux.'
  }
  if (darts.length === 1) {
    const dart = darts[0]
    if (dart.kind === 'miss') return 'Manqué : cette volée ne peut plus ouvrir de couloir.'
    if (dart.kind === 'bull') return 'Le Bull adoptera 1 ou 20 selon la deuxième fléchette.'
    return 'Choisissez la deuxième borne : les anneaux ne comptent pas, seul le numéro compte.'
  }
  if (!corridor.open) return 'Aucun couloir : cette volée ne rapportera rien.'

  const count = corridor.high - corridor.low - 1
  const target =
    count === 1 ? `le ${corridor.low + 1}` : `un chiffre entre ${corridor.low} et ${corridor.high}`
  return `Couloir ${corridor.low}–${corridor.high} : touchez ${target} ou le Bull — +${corridor.points} points.`
}

/* ------------------------------------------------------------------ */
/* Fin de partie                                                       */
/* ------------------------------------------------------------------ */

function resultsView() {
  const winner = state.players[state.winnerIndex]

  return resultView({
    eyebrow: `Objectif ${state.goal} points · ${state.players.length} joueurs`,
    headline: `${winner.name} gagne !`,
    subtitle: `${winner.score} points · ${countLabel(winner.turns, 'tour')} · ${countLabel(winner.darts, 'fléchette')}`,
    onRestart: rematch,
    children: state.players.map((player, index) =>
      statCard(
        player.name,
        [
          ['Score final', `${player.score} / ${state.goal}`],
          ['Couloirs refermés', player.closed],
          ['Meilleur couloir', player.best > 0 ? `+${player.best} pts` : '—'],
          ['Bulls joués', player.bulls],
          ['Tours joués', player.turns],
          ['Fléchettes lancées', player.darts],
          ['Manqués', player.misses],
        ],
        { highlight: index === state.winnerIndex },
      ),
    ),
  })
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

const isDart = (dart) =>
  dart &&
  (dart.kind === 'miss' ||
    dart.kind === 'bull' ||
    (dart.kind === 'sector' &&
      Number.isInteger(Number(dart.number)) &&
      Number(dart.number) >= 1 &&
      Number(dart.number) <= 20))

function init() {
  const saved = load(KEY)

  if (
    saved &&
    Array.isArray(saved.players) &&
    saved.players.length >= MIN_PLAYERS &&
    saved.players.length <= MAX_PLAYERS &&
    ENTRE_DEUX_GOALS.includes(saved.goal) &&
    !saved.finished &&
    Array.isArray(saved.volley) &&
    saved.volley.length < ENTRE_DEUX_DARTS &&
    saved.volley.every(isDart) &&
    Number.isInteger(saved.activeIndex) &&
    saved.activeIndex >= 0 &&
    saved.activeIndex < saved.players.length &&
    saved.players.every((player) => Number.isFinite(player.score))
  ) {
    state = saved
    history = []
  }

  rerender()
}

init()
