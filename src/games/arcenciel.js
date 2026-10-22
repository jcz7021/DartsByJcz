/**
 * Arc-en-Ciel.
 *
 * Deux couleurs de portions à réunir : cinq chiffres blancs et cinq chiffres
 * noirs, tous différents. La feuille de score sert de pavé — chaque couleur a sa
 * grille de dix chiffres, on touche celui qui vient d'être atteint et sa case se
 * coche. L'anneau ne change rien : c'est le numéro qui compte, et sa couleur
 * avec lui. Un chiffre déjà coché, ou une couleur déjà complète, ne rapporte
 * plus rien — la fléchette est perdue, mais elle reste au compte de la volée.
 *
 * Le Bull est un joker : le 25 valide un chiffre au choix, le Bullseye 50 en
 * valide deux, dans une couleur ou dans les deux. Tant que ses cases ne sont pas
 * toutes posées, la fléchette n'est pas décomptée — le choix reste annulable.
 *
 * Disposition du jeu : le tour se lit de haut en bas — le bandeau des joueurs,
 * les deux feuilles, la volée en trois cases, puis le pavé réduit au Bull et au
 * tir manqué. Les cases qu'un joker peut encore cocher sont cerclées d'ambre.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  ARC_COLORS,
  ARC_DARTS,
  ARC_GOAL,
  ARC_GOALS,
  BLACK,
  CREAM,
  arcCollect,
  arcCollected,
  arcCount,
  arcFull,
  arcHas,
  arcJokerSlots,
  arcNumbers,
  arcTotal,
  arcWon,
  colorLabel,
  gradeArcDart,
  sectorDart,
  segmentColor,
} from '../lib/darts.js'
import { load, remove, save, STORAGE_KEYS } from '../lib/storage.js'
import {
  actionBar,
  confirmDialog,
  iconButton,
  infoDialog,
  playerStrip,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'

const app = $('#app')
const KEY = STORAGE_KEYS.arcEnCiel

/**
 * Habillage des deux couleurs de la feuille. Les portions noires ont besoin d'un
 * liseré pour se détacher du fond sombre ; les blanches portent le crème de la
 * cible, avec un texte sombre pour rester lisibles.
 */
const COLORS = {
  [CREAM]: {
    title: 'Blancs',
    key: 'border-dart-cream bg-dart-cream text-ink-950',
    dot: 'rounded-sm border border-ink-500/40 bg-dart-cream',
    swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream',
  },
  [BLACK]: {
    title: 'Noirs',
    key: 'border-ink-600 bg-dart-onyx text-ink-100',
    dot: 'rounded-sm border border-ink-500 bg-dart-onyx',
    swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx',
  },
}

/** Habillage des verdicts de volée. */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
}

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
const goalOf = () => state.goal ?? ARC_GOAL

/** Fléchettes déjà lancées dans la volée — donc aussi la position courante. */
const thrown = () => state.turnDarts.length

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

function newGame(names, { goal = ARC_GOAL } = {}) {
  state = {
    goal,
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      sheet: { [CREAM]: [], [BLACK]: [] },
      volleys: [],
      darts: 0,
      jokers: 0,
      best: 0,
    })),
    activeIndex: 0,
    turnDarts: [],
    pendingJoker: null,
    lastVolley: null,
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

/** Revanche : mêmes joueurs, même objectif. */
function rematch() {
  newGame(
    state.players.map((player) => player.name),
    { goal: state.goal },
  )
}

function setupView() {
  return createSetupScreen({
    title: 'Arc-en-Ciel',
    subtitle: 'Réunissez les deux couleurs de la cible',
    options: [
      {
        key: 'goal',
        label: 'Chiffres par couleur',
        value: ARC_GOAL,
        choices: ARC_GOALS.map((goal) => ({ value: goal, label: `${goal} chiffres` })),
      },
    ],
    onStart: (names, values) => newGame(names, values),
    onBack: () => {
      window.location.href = '/index.html'
    },
  })
}

/* ------------------------------------------------------------------ */
/* Déroulement d'une volée                                             */
/* ------------------------------------------------------------------ */

/** Ce qu'une fléchette a rapporté : le nombre de cases qu'elle a cochées. */
const entryValue = (entry) =>
  entry.kind === 'number'
    ? entry.status === 'new'
      ? 1
      : 0
    : entry.kind === 'joker'
      ? entry.filled.length
      : 0

/**
 * Enregistre une fléchette sur un chiffre. Un joker armé la détourne : c'est le
 * chiffre touché qui reçoit sa case.
 */
function hitNumber(number) {
  if (!state || state.finished) return
  if (state.pendingJoker) return placeJoker(number)
  if (thrown() >= ARC_DARTS) return

  const player = activePlayer()
  const goal = goalOf()
  const grade = gradeArcDart(sectorDart(number), player, goal)

  snapshot()
  if (grade.status === 'new') arcCollect(player, grade.color, number, goal)
  player.darts += 1
  state.turnDarts.push({ kind: 'number', color: grade.color, number, status: grade.status })

  if (arcWon(player, goal)) finishGame()
  else afterDart()
}

/** Enregistre une fléchette hors cible : elle consomme un jet sans rien cocher. */
function throwMiss() {
  if (!state || state.finished || state.pendingJoker || thrown() >= ARC_DARTS) return

  snapshot()
  activePlayer().darts += 1
  state.turnDarts.push({ kind: 'miss' })

  afterDart()
}

/**
 * Arme le joker du Bull : ses cases se cochent une à une sur la feuille, et le
 * choix reste annulable tant que la dernière n'est pas posée.
 */
function armJoker(value) {
  if (!state || state.finished || state.pendingJoker || thrown() >= ARC_DARTS) return

  state.pendingJoker = { value, slots: arcJokerSlots(value), filled: [] }
  persist()
  rerender()
}

/** Défait le joker armé : les cases déjà cochées sont rendues. */
function cancelJoker() {
  if (!state?.pendingJoker) return

  const player = activePlayer()
  for (const { color, number } of state.pendingJoker.filled) {
    const index = player.sheet[color].indexOf(number)
    if (index >= 0) player.sheet[color].splice(index, 1)
  }

  state.pendingJoker = null
  persist()
  rerender()
}

/**
 * Coche une case avec le joker. Le Bullseye en coche deux : la fléchette n'est
 * décomptée qu'une fois la dernière posée — sauf si la première suffit à réunir
 * les deux couleurs, auquel cas la partie s'arrête là.
 */
function placeJoker(number) {
  const pending = state.pendingJoker
  const player = activePlayer()
  const goal = goalOf()
  const color = segmentColor(number)

  // Ni une case déjà cochée, ni une couleur complète ne reçoivent de joker.
  if (arcFull(player, color, goal) || arcHas(player, color, number)) return

  if (pending.filled.length === 0) snapshot()

  arcCollect(player, color, number, goal)
  pending.filled.push({ color, number })

  if (pending.filled.length < pending.slots && !arcWon(player, goal)) {
    persist()
    rerender()
    return
  }

  commitJoker()
  if (arcWon(player, goal)) finishGame()
  else afterDart()
}

/** Le joker a reçu ses cases : la fléchette entre au compte de la volée. */
function commitJoker() {
  const player = activePlayer()
  const pending = state.pendingJoker

  player.darts += 1
  player.jokers += 1
  state.turnDarts.push({
    kind: 'joker',
    value: pending.value,
    slots: pending.slots,
    filled: pending.filled,
  })
  state.pendingJoker = null
}

/** Fin de volée au besoin, simple rafraîchissement sinon. */
function afterDart() {
  if (thrown() >= ARC_DARTS) endTurn()
  else {
    persist()
    rerender()
  }
}

/** Clôt la volée : les chiffres cochés sont acquis, et le tour passe. */
function endTurn() {
  if (!state || state.finished || state.pendingJoker) return

  recordVolley()
  state.turnDarts = []
  state.activeIndex = (state.activeIndex + 1) % state.players.length

  persist()
  rerender()
}

/**
 * Inscrit la volée au compte du joueur. Conservée telle quelle : le panneau
 * rejoue la volée précédente tant que la suivante n'a pas commencé.
 */
function recordVolley() {
  const player = activePlayer()
  const gained = state.turnDarts.reduce((sum, entry) => sum + entryValue(entry), 0)

  player.volleys.push(gained)
  if (gained > player.best) player.best = gained
  state.lastVolley = { playerName: player.name, entries: state.turnDarts }
}

function finishGame() {
  recordVolley()
  state.turnDarts = []
  state.pendingJoker = null
  state.lastVolley = null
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
/* Vue de jeu                                                          */
/* ------------------------------------------------------------------ */

function gameView() {
  if (state.finished) return resultsView()

  const player = activePlayer()
  const goal = goalOf()

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Arc-en-Ciel',
      // Rappel permanent : le bandeau de joueurs défile hors écran.
      subtitle: `${player.name} · ${arcCount(player, CREAM)}/${goal} blancs · ${arcCount(
        player,
        BLACK,
      )}/${goal} noirs`,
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
        (other) => `${arcTotal(other)}/${goal * 2}`,
        {
          subFor: (other) =>
            `${countLabel(arcCount(other, CREAM), 'blanc')} · ${countLabel(arcCount(other, BLACK), 'noir')}`,
        },
      ),
      ...ARC_COLORS.map(sheet),
      volleyPanel(),
      pad(),
    ),
    actionBar([
      el(
        'button',
        {
          type: 'button',
          class: 'btn btn-ghost btn-lg flex-1',
          disabled: history.length === 0,
          onClick: undo,
        },
        icon('undo', { size: 18 }),
        'Annuler',
      ),
      el(
        'button',
        {
          type: 'button',
          class: 'btn btn-primary btn-lg flex-1',
          disabled: thrown() === 0 || Boolean(state.pendingJoker),
          onClick: () => endTurn(),
        },
        'Terminer la volée',
        icon('forward', { size: 18 }),
      ),
    ]),
  )
}

/**
 * Une feuille de score : les dix chiffres de la couleur, en grille. Elle sert
 * aussi de pavé — chaque case touchée enregistre la fléchette qui l'a atteinte.
 */
function sheet(color) {
  const player = activePlayer()
  const goal = goalOf()
  const count = arcCount(player, color)
  const full = arcFull(player, color, goal)

  return el(
    'section',
    { class: 'card p-3', dataset: { sheet: color } },
    el(
      'div',
      { class: 'mb-2 flex items-center gap-2' },
      swatch(color, 14),
      el(
        'p',
        { class: 'flex-1 text-sm font-extrabold tracking-wide text-ink-100 uppercase' },
        COLORS[color].title,
      ),
      full
        ? el(
            'span',
            { class: 'chip border-dart-green/50 bg-dart-green/10 text-dart-green' },
            icon('check', { size: 12 }),
            'Complet',
          )
        : null,
      el(
        'p',
        { class: `text-sm font-bold tabular-nums ${full ? 'text-dart-green' : 'text-ink-300'}` },
        `${count}/${goal}`,
      ),
    ),
    progressBar(count / goal, full),
    el(
      'div',
      { class: 'mt-2 grid grid-cols-5 gap-1.5' },
      arcNumbers(color).map((number) => numberKey(color, number)),
    ),
  )
}

/** Barre de progression d'une couleur : un chiffre coché, un cran de vert. */
function progressBar(ratio, full) {
  return el(
    'div',
    { class: 'h-1.5 overflow-hidden rounded-full bg-ink-800' },
    el('div', {
      class: `h-full rounded-full transition-all ${full ? 'bg-dart-green' : 'bg-dart-lime'}`,
      style: { width: `${Math.round(Math.min(1, ratio) * 100)}%` },
    }),
  )
}

/**
 * Une case de la feuille : le chiffre, coché ou non. Un joker armé n'allume que
 * les cases qu'il peut encore recevoir — les autres s'éteignent.
 */
function numberKey(color, number) {
  const player = activePlayer()
  const goal = goalOf()
  const taken = arcHas(player, color, number)
  const receives = !taken && !arcFull(player, color, goal)
  const joker = state.pendingJoker
  const armed = Boolean(joker) && receives
  const off = Boolean(joker) && !receives

  return el(
    'button',
    {
      type: 'button',
      disabled: off,
      dataset: { segment: String(number), color },
      'aria-label': `${number}, ${colorLabel(color).toLowerCase()}${taken ? ', déjà coché' : ''}${
        armed ? ' — un joker peut le valider' : ''
      }`,
      class: `relative flex h-14 items-center justify-center rounded-xl border text-xl font-extrabold tabular-nums transition active:scale-95 disabled:scale-100 disabled:opacity-30 ${
        COLORS[color].key
      }${taken ? ' ring-2 ring-dart-green ring-inset' : ''}${
        armed ? ' ring-2 ring-dart-amber ring-inset' : ''
      }`,
      onClick: () => hitNumber(number),
    },
    number,
    taken
      ? el(
          'span',
          { class: 'absolute top-0.5 right-0.5 text-dart-green' },
          icon('check', { size: 12 }),
        )
      : null,
  )
}

/** Pastille d'une couleur : portion carrée, à la manière de la cible. */
function swatch(color, size) {
  return el('span', {
    'aria-hidden': 'true',
    class: `inline-block shrink-0 ${COLORS[color].swatch}`,
    style: { width: `${size}px`, height: `${size}px` },
  })
}

/**
 * La volée en trois cases : le chiffre touché, ce qu'il a coché. Le tour
 * s'enchaîne dès la troisième fléchette, aussi le panneau rejoue-t-il la volée
 * précédente tant que la suivante n'a pas commencé.
 */
function volleyPanel() {
  const live = thrown() > 0
  const shown = live ? { playerName: activePlayer().name, entries: state.turnDarts } : state.lastVolley
  const entries = shown?.entries ?? []
  const gained = entries.reduce((sum, entry) => sum + entryValue(entry), 0)

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-2 flex items-baseline justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live || !shown ? 'Volée en cours' : `Volée de ${shown.playerName}`,
      ),
      gained > 0
        ? el('p', { class: 'text-lg font-extrabold tabular-nums text-dart-green' }, `+${gained}`)
        : null,
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: ARC_DARTS }, (_, index) =>
        dartSlot(entries[index] ?? null, index, live && index === entries.length),
      ),
    ),
    state.pendingJoker ? jokerRow() : feedback(entries, live, shown?.playerName),
  )
}

/** Une fléchette de la volée : son chiffre, et ce qu'elle a coché. */
function dartSlot(entry, index, next) {
  const value = entry ? entryValue(entry) : 0

  return el(
    'div',
    {
      class: `rounded-xl border px-1.5 py-2 ${
        next ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
      }`,
    },
    el(
      'p',
      { class: 'text-center text-[0.625rem] font-semibold text-ink-500' },
      `Fléchette ${index + 1}`,
    ),
    el(
      'div',
      { class: 'mt-1.5 flex items-center justify-center gap-1.5' },
      entry ? dartDot(entry) : null,
      el(
        'span',
        {
          class: `truncate text-sm font-extrabold tabular-nums ${
            !entry ? 'text-ink-600' : value > 0 ? 'text-ink-100' : 'text-ink-400'
          }`,
        },
        entryLabel(entry, next),
      ),
    ),
    el(
      'p',
      {
        class: `mt-1 text-center text-[0.6875rem] font-bold ${
          value > 0 ? 'text-dart-green' : 'text-ink-500'
        }`,
      },
      entryVerdict(entry),
    ),
  )
}

const entryLabel = (entry, next) => {
  if (!entry) return next ? 'à jouer' : '—'
  if (entry.kind === 'miss') return 'Manqué'
  if (entry.kind === 'joker') return `Bull ${entry.value}`
  return String(entry.number)
}

/** Ce que la fléchette a rapporté, ou pourquoi elle n'a rien rapporté. */
function entryVerdict(entry) {
  if (!entry) return '—'
  if (entry.kind === 'number') {
    if (entry.status === 'taken') return 'Déjà coché'
    if (entry.status === 'full') return 'Couleur pleine'
  }

  const value = entryValue(entry)
  return value > 0 ? `+${value}` : 'Rien'
}

/** Pastille de la case touchée : portion crème ou noire, ambre pour un joker. */
function dartDot(entry) {
  if (entry.kind === 'joker') {
    return el('span', {
      'aria-hidden': 'true',
      class: 'h-2.5 w-2.5 shrink-0 rounded-sm border border-dart-amber bg-dart-amber/40',
    })
  }
  if (entry.kind !== 'number') return null

  return el('span', {
    'aria-hidden': 'true',
    class: `h-2.5 w-2.5 shrink-0 ${COLORS[entry.color].dot}`,
  })
}

/** Le joker attend ses cases : on dit combien il en reste, et où les poser. */
function jokerRow() {
  const { value, slots, filled } = state.pendingJoker
  const left = slots - filled.length

  return el(
    'div',
    { class: 'mt-3 flex items-center gap-2 rounded-xl bg-dart-amber/15 px-3 py-2.5' },
    icon('target', { size: 18, className: 'text-dart-amber' }),
    el(
      'p',
      { class: 'min-w-0 flex-1 text-sm font-bold text-dart-amber' },
      `Joker ${value} — ${left > 1 ? 'encore deux chiffres' : 'encore un chiffre'} à toucher sur la feuille`,
    ),
    el(
      'button',
      { type: 'button', class: 'btn btn-ghost h-9 shrink-0 px-3 text-sm', onClick: cancelJoker },
      'Annuler',
    ),
  )
}

/** Le verdict de la volée, ou le rappel de ce qu'elle attend. */
function feedback(entries, live, playerName) {
  const gained = entries.reduce((sum, entry) => sum + entryValue(entry), 0)

  if (entries.length === 0) {
    const player = activePlayer()
    const goal = goalOf()
    const missing = ARC_COLORS.map((color) => ({
      color,
      rest: goal - arcCount(player, color),
    })).filter((entry) => entry.rest > 0)

    return feedbackRow(
      'idle',
      `Touchez le chiffre atteint sur sa feuille. Encore ${missing
        .map((entry) => countLabel(entry.rest, entry.color === CREAM ? 'blanc' : 'noir'))
        .join(' et ')}.`,
    )
  }

  if (gained === 0) {
    return feedbackRow(
      'idle',
      live ? 'Aucun chiffre coché sur cette volée.' : `Aucun chiffre coché sur la volée de ${playerName}.`,
    )
  }

  return feedbackRow(
    'good',
    live
      ? `${countLabel(gained, 'chiffre')} coché${gained > 1 ? 's' : ''} — la volée continue.`
      : `${countLabel(gained, 'chiffre')} coché${gained > 1 ? 's' : ''} sur la volée de ${playerName}.`,
  )
}

function feedbackRow(tone, text) {
  const style = TONE[tone]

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

/**
 * Le pavé du bas se réduit à ce que la feuille ne peut pas dire : le tir manqué
 * et les deux Bulls. Le 25 vaut un chiffre au choix, le 50 en vaut deux.
 */
function pad() {
  const locked = state.finished || Boolean(state.pendingJoker)

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      el(
        'button',
        {
          type: 'button',
          disabled: locked,
          dataset: { action: 'miss' },
          class: 'key key-sm',
          onClick: throwMiss,
        },
        'Manqué',
      ),
      jokerKey(25, locked),
      jokerKey(50, locked),
    ),
    el(
      'p',
      { class: 'mt-2 text-center text-xs text-ink-500' },
      state.pendingJoker
        ? 'Le joker se pose sur la feuille : touchez les chiffres à cocher.'
        : 'L’anneau ne change rien : c’est le numéro qui compte. Le Bull est un joker.',
    ),
  )
}

/** Touche du Bull : un joker, avec le nombre de chiffres qu'il valide. */
function jokerKey(value, locked) {
  const slots = arcJokerSlots(value)

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 25 ? 'bull25' : 'bull50' },
      'aria-label': `Bull ${value} — joker, ${slots} chiffre${slots > 1 ? 's' : ''} au choix`,
      class:
        'key key-sm flex-col gap-0.5 border-dart-amber/50 bg-dart-amber/10 text-dart-amber active:border-dart-amber/60 active:bg-dart-amber/20',
      onClick: () => armJoker(value),
    },
    el('span', { class: 'leading-none' }, value === 25 ? 'Bull 25' : 'Bull 50'),
    el(
      'span',
      { class: 'text-[0.625rem] leading-none font-bold opacity-80' },
      slots > 1 ? 'joker · 2 chiffres' : 'joker · 1 chiffre',
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  const goal = goalOf()

  infoDialog({
    title: 'Arc-en-Ciel',
    subtitle: `${goal} chiffres blancs et ${goal} chiffres noirs, tous différents.`,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          `Réunissez ${goal} chiffres blancs et ${goal} chiffres noirs, tous différents, sur la même feuille.`,
          'Touchez le chiffre atteint sur sa feuille : la case se coche. L’anneau ne change rien — c’est le numéro qui compte, et sa couleur avec lui.',
          'Un chiffre déjà coché, ou une couleur déjà complète, ne rapporte plus rien : la fléchette est perdue.',
          'Le Bull est un joker : le 25 valide un chiffre au choix, le Bullseye 50 en valide deux, dans une couleur ou dans les deux.',
          'Trois fléchettes par volée ; le premier à réunir ses deux couleurs gagne la partie.',
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-lime' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      colorLegend(),
    ],
  })
}

/** Les deux couleurs de la cible, et les chiffres que chacune couvre. */
function colorLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    ARC_COLORS.map((color) =>
      el(
        'div',
        { class: 'flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        swatch(color, 16),
        el(
          'div',
          { class: 'min-w-0' },
          el('p', { class: 'text-xs font-bold text-ink-200' }, COLORS[color].title),
          el(
            'p',
            { class: 'mt-0.5 text-xs font-semibold tabular-nums text-ink-400' },
            arcNumbers(color).join(' · '),
          ),
        ),
      ),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Fin de partie                                                       */
/* ------------------------------------------------------------------ */

function resultsView() {
  const winner = state.players[state.winnerIndex]
  const goal = goalOf()

  return resultView({
    eyebrow: `${goal} blancs + ${goal} noirs`,
    headline: `${winner.name} réunit les deux couleurs !`,
    subtitle: `${countLabel(winner.volleys.length, 'volée')} · ${countLabel(winner.darts, 'fléchette')} lancées`,
    onRestart: rematch,
    restartLabel: 'Revanche',
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Chiffres cochés', `${arcTotal(player)} / ${goal * 2}`],
            ['Blancs', `${arcCount(player, CREAM)} / ${goal}`],
            ['Noirs', `${arcCount(player, BLACK)} / ${goal}`],
            ['Meilleure volée', countLabel(player.best, 'chiffre')],
            ['Jokers (Bull)', player.jokers],
            ['Fléchettes lancées', player.darts],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      sheetCard(),
      volleysCard(),
    ],
  })
}

/** Les feuilles de score telles qu'elles ont été remplies. */
function sheetCard() {
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, 'Feuille de score'),
    el(
      'ul',
      { class: 'mt-3 flex flex-col gap-3' },
      state.players.map((player) =>
        el(
          'li',
          {},
          el('p', { class: 'text-sm font-bold text-ink-200' }, player.name),
          ...ARC_COLORS.map((color) =>
            el(
              'div',
              { class: 'mt-1 flex items-center gap-2' },
              swatch(color, 12),
              el(
                'p',
                { class: 'min-w-0 flex-1 text-xs font-semibold tabular-nums text-ink-400' },
                sortedNumbers(player, color).join(' · '),
              ),
            ),
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      `Objectif : ${goalOf()} chiffres par couleur.`,
    ),
  )
}

/** Les chiffres cochés d'une couleur, du plus petit au plus grand. */
const sortedNumbers = (player, color) =>
  [...arcCollected(player, color)].sort((a, b) => a - b)

/** Détail des volées : le nombre de chiffres cochés à chacune. */
function volleysCard() {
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
            player.volleys.map((gained, index) =>
              el(
                'span',
                {
                  class: `flex h-7 w-9 items-center justify-center rounded-md text-xs font-bold tabular-nums ${
                    gained > 0 ? 'bg-dart-green/15 text-dart-green' : 'bg-ink-800 text-ink-400'
                  }`,
                  title: `Volée ${index + 1} · ${countLabel(gained, 'chiffre')} coché${gained > 1 ? 's' : ''}`,
                },
                gained > 0 ? `+${gained}` : '0',
              ),
            ),
          ),
        ),
      ),
    ),
    el('p', { class: 'mt-3 text-xs text-ink-500' }, 'Le nombre de chiffres cochés à chaque volée.'),
  )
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
