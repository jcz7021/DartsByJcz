/**
 * Le Coffre-Fort.
 *
 * La combinaison se compose à la main avant la partie : une suite de trois à
 * dix serrures, chacune une couleur de la cible — n'importe laquelle de ses
 * zones l'ouvre — ou un jet précis, secteur en simple, double ou triple, ou
 * centre. Elle est ensuite affichée en clair : ce n'est pas un code à
 * deviner, c'est un parcours à reproduire sur la cible.
 *
 * Chaque joueur a trois fléchettes par volée et sa propre progression, qu'il
 * conserve d'une volée à l'autre. Selon le réglage choisi au lancement, les
 * serrures s'ouvrent dans l'ordre de la combinaison ou dans n'importe quel
 * ordre. Le premier qui a ouvert toutes ses serrures ouvre le coffre.
 *
 * Disposition du jeu : le tour se lit de haut en bas — le bandeau des joueurs,
 * le coffre du joueur actif avec ses serrures, la volée en trois cases, puis
 * le pavé. Les touches qui ouvriraient une serrure sont cerclées d'ambre ; le
 * pavé suivant le multiplicateur, une serrure en double ne s'allume qu'une
 * fois Double choisi.
 *
 * La composition a son propre écran : le composeur choisit le nombre de
 * serrures, puis les remplit une à une — d'une couleur ou d'un jet — ou les
 * fait tirer au sort. La partie ne s'ouvre que sur une combinaison complète.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  ANY_ORDER,
  BLACK,
  COFFRE_DARTS,
  COFFRE_LOCKS,
  COFFRE_LOCKS_MAX,
  COFFRE_LOCKS_MIN,
  CREAM,
  GREEN,
  IN_ORDER,
  RED,
  ROULETTE_COLORS,
  SEGMENTS,
  bullDart,
  colorLabel,
  colorLock,
  combinationComplete,
  dartColor,
  dartZoneLabel,
  drawCombination,
  lockLabel,
  missDart,
  openLock,
  openedCount,
  ringColor,
  safeOpened,
  sectorDart,
  segmentColor,
  targetLocks,
  zoneLock,
} from '../lib/darts.js'
import { load, remove, save, STORAGE_KEYS } from '../lib/storage.js'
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
const KEY = STORAGE_KEYS.coffreFort

/**
 * Habillage des quatre couleurs de la cible. Les portions noires ont besoin
 * d'un liseré pour se détacher du fond sombre ; leurs anneaux sont rouges.
 * Chaque couleur dit aussi ce qu'elle couvre : une serrure de couleur ne
 * s'ouvre pas avec n'importe quel jet.
 */
const COLORS = {
  [BLACK]: {
    key: 'border-ink-600 bg-dart-onyx text-ink-100',
    swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx',
    coverage: 'les portions des dix numéros noirs, en Simple',
    legend: 'Les portions simples des dix numéros noirs, et elles seules.',
  },
  [CREAM]: {
    key: 'border-dart-cream bg-dart-cream text-ink-950',
    swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream',
    coverage: 'les portions des dix numéros blancs, en Simple',
    legend: 'Les portions simples des dix numéros blancs, et elles seules.',
  },
  [RED]: {
    key: 'border-dart-red/50 bg-dart-red/15 text-dart-red',
    swatch: 'rounded-full border-4 border-dart-red bg-transparent',
    coverage: 'les anneaux des numéros noirs, en Double ou Triple, et le Bullseye',
    legend: 'Les doubles et triples des numéros noirs, plus le Bullseye 50.',
  },
  [GREEN]: {
    key: 'border-dart-green/50 bg-dart-green/15 text-dart-green',
    swatch: 'rounded-full border-4 border-dart-green bg-transparent',
    coverage: 'les anneaux des numéros blancs, en Double ou Triple, et le Bull extérieur',
    legend: 'Les doubles et triples des numéros blancs, plus le Bull extérieur 25.',
  },
}

/** Couleur du centre : le bullseye (50) est rouge, le bull extérieur (25) vert. */
const BULL_COLORS = { 25: GREEN, 50: RED }

/** Habillage des verdicts de volée. */
const TONE = {
  good: { icon: 'unlock', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  idle: { icon: 'lock', text: 'text-ink-300', bg: 'bg-ink-850' },
}

let state = null
let history = []
let multiplier = 1

/* -- Composition du code : état de l'écran, jamais enregistré -- */

/** Serrure en cours de composition. */
let cursor = 0

/** Nature de la serrure qu'on pose : une couleur, ou un numéro. */
let pick = 'color'

/* ------------------------------------------------------------------ */
/* Cycle de vie                                                        */
/* ------------------------------------------------------------------ */

function rerender() {
  const scroll = window.scrollY
  render(app, view())
  window.scrollTo(0, scroll)
}

function view() {
  if (!state) return setupView()
  return state.phase === 'compose' ? composeView() : gameView()
}

function persist() {
  if (state) save(KEY, state)
}

function snapshot() {
  history.push(JSON.stringify(state))
  if (history.length > 400) history.shift()
}

const activePlayer = () => state.players[state.activeIndex]

/** Fléchettes déjà lancées dans la volée — donc aussi la position courante. */
const thrown = () => state.turnDarts.length

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

/** Colonnes de la grille des serrures : la ligne se remplit jusqu'à cinq. */
const slotGrid = (count) => ({ 3: 'grid-cols-3', 4: 'grid-cols-4' })[count] ?? 'grid-cols-5'

/** « 3 serrures ouvertes ». */
const openedLabel = (count) => `${countLabel(count, 'serrure')} ouverte${count > 1 ? 's' : ''}`

/**
 * L'ordre de jeu, prêt pour les règles : un booléen, jamais la constante —
 * « any » est une chaîne, donc toujours vraie.
 */
const inOrder = () => state.ordered === IN_ORDER

/** Le coffre du joueur actif, tel qu'il se lit à l'écran. */
const chest = (player) => ({
  open: player.open,
  targets: targetLocks(state.combination, player.open, inOrder()),
  count: openedCount(player.open),
})

/* ------------------------------------------------------------------ */
/* Entrée dans la partie                                               */
/* ------------------------------------------------------------------ */

function startCompose(names, { ordered = IN_ORDER, count = COFFRE_LOCKS } = {}) {
  state = {
    phase: 'compose',
    ordered,
    combination: Array.from({ length: count }, () => null),
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      open: [],
      volleys: [],
      darts: 0,
      best: 0,
    })),
    activeIndex: 0,
    turnDarts: [],
    lastVolley: null,
    finished: false,
    startedAt: Date.now(),
  }
  history = []
  multiplier = 1
  cursor = 0
  pick = 'color'
  persist()
  rerender()
}

/**
 * Ouvre la partie : la composition devient la combinaison à reproduire, et
 * chaque joueur part avec ses serrures fermées.
 */
function startGame() {
  if (!state || state.phase !== 'compose' || !combinationComplete(state.combination)) return

  state.phase = 'play'
  state.players.forEach((player) => {
    player.open = state.combination.map(() => false)
    player.volleys = []
    player.darts = 0
    player.best = 0
  })
  state.activeIndex = 0
  state.turnDarts = []
  state.lastVolley = null
  state.finished = false
  state.startedAt = Date.now()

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

/** Retour à l'écran des joueurs : la combinaison en cours est abandonnée. */
async function requestComposeBack() {
  if (state?.combination.some(Boolean)) {
    const confirmed = await confirmDialog({
      title: 'Revenir aux joueurs ?',
      message: 'La combinaison en cours sera perdue.',
      confirmLabel: 'Revenir',
      tone: 'danger',
    })
    if (!confirmed) return
  }
  abandon()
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

/** Revanche : mêmes joueurs, mêmes réglages, un code neuf à composer. */
function rematch() {
  startCompose(
    state.players.map((player) => player.name),
    { ordered: state.ordered, count: state.combination.length },
  )
}

function setupView() {
  return createSetupScreen({
    title: 'Le Coffre-Fort',
    subtitle: 'Composez le code, ouvrez-le le premier',
    options: [
      {
        key: 'ordered',
        label: 'Ouverture des serrures',
        value: IN_ORDER,
        choices: [
          { value: IN_ORDER, label: 'Dans l’ordre' },
          { value: ANY_ORDER, label: 'En désordre' },
        ],
      },
    ],
    onStart: (names, values) => startCompose(names, values),
    onBack: () => {
      window.location.href = '/index.html'
    },
  })
}

/* ------------------------------------------------------------------ */
/* Composition du code                                                 */
/* ------------------------------------------------------------------ */

function composeView() {
  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Le Coffre-Fort',
      subtitle:
        state.ordered === IN_ORDER
          ? 'Code à composer · serrures dans l’ordre'
          : 'Code à composer · serrures en désordre',
      onBack: requestComposeBack,
      actions: [iconButton('info', 'Règles du jeu', showRules)],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-52' },
      codePanel(),
      lockEditor(),
    ),
    actionBar([
      el(
        'div',
        { class: 'flex w-full flex-col gap-2' },
        el(
          'div',
          { class: 'flex gap-2' },
          el(
            'button',
            {
              type: 'button',
              class: 'btn btn-ghost h-12 flex-1 text-sm',
              disabled: !state.combination.some(Boolean),
              onClick: clearCombination,
            },
            icon('trash', { size: 18 }),
            'Tout effacer',
          ),
          el(
            'button',
            { type: 'button', class: 'btn btn-ghost h-12 flex-1 text-sm', onClick: drawAll },
            icon('roulette', { size: 18 }),
            'Tirer au sort',
          ),
        ),
        el(
          'button',
          {
            type: 'button',
            class: 'btn btn-primary btn-lg w-full',
            disabled: !combinationComplete(state.combination),
            onClick: startGame,
          },
          icon('play', { size: 18 }),
          'Lancer la partie',
        ),
      ),
    ]),
  )
}

/** Le code en cours de composition : une case par serrure, plus le compte. */
function codePanel() {
  const set = state.combination.filter(Boolean).length

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-end justify-between gap-3' },
      el(
        'div',
        { class: 'min-w-0' },
        el('p', { class: 'label-xs' }, 'Code du coffre'),
        el('p', { class: 'mt-1 text-xs font-semibold text-ink-400' }, 'Touchez une serrure pour la refaire.'),
      ),
      el(
        'p',
        { class: 'text-lg font-extrabold tabular-nums text-ink-100' },
        `${set}/${state.combination.length}`,
      ),
    ),
    el(
      'div',
      { class: `grid gap-2 ${slotGrid(state.combination.length)}` },
      state.combination.map((lock, index) => composeSlot(lock, index)),
    ),
    lockCountRow(),
  )
}

/** Une case du code : la serrure posée, ou le tiret de celle qui reste à définir. */
function composeSlot(lock, index) {
  const current = index === cursor

  return el(
    'button',
    {
      type: 'button',
      dataset: { slot: String(index) },
      'aria-label': `Serrure ${index + 1}${lock ? ` : ${lockLabel(lock)}` : ' : à définir'}`,
      class: `relative flex h-16 flex-col items-center justify-center rounded-xl border px-1 transition active:scale-95 ${
        current
          ? 'border-dart-amber bg-dart-amber/10'
          : lock
            ? 'border-ink-700 bg-ink-850'
            : 'border-dashed border-ink-700 bg-ink-900/40'
      }`,
      onClick: () => selectSlot(index),
    },
    el(
      'span',
      {
        class: `absolute top-1 left-1.5 text-[0.5625rem] leading-none font-bold tabular-nums ${
          current ? 'text-dart-amber' : 'text-ink-600'
        }`,
      },
      index + 1,
    ),
    lockFigures(lock),
  )
}

/** Le dessin d'une serrure : pastille et nom de couleur, ou libellé du jet. */
function lockFigures(lock) {
  if (!lock) return el('span', { class: 'text-xs font-bold text-ink-600' }, '—')

  if (lock.kind === 'color') {
    return el(
      'span',
      { class: 'flex flex-col items-center gap-1' },
      swatch(lock.color, 14),
      el('span', { class: 'text-[0.625rem] leading-none font-bold text-ink-200' }, lockLabel(lock)),
    )
  }

  return el('span', { class: 'text-sm font-extrabold tabular-nums text-ink-100' }, lockLabel(lock))
}

/** Nombre de serrures : de trois à dix, au pas d'une serrure. */
function lockCountRow() {
  const { length } = state.combination

  return el(
    'div',
    { class: 'mt-3 flex items-center gap-2 border-t border-ink-800 pt-3' },
    el(
      'button',
      {
        type: 'button',
        class: 'btn btn-ghost h-11 w-11',
        'aria-label': 'Une serrure de moins',
        disabled: length <= COFFRE_LOCKS_MIN,
        onClick: () => setLockCount(length - 1),
      },
      icon('minus', { size: 18 }),
    ),
    el(
      'p',
      { class: 'flex-1 text-center text-sm font-semibold text-ink-300' },
      countLabel(length, 'serrure'),
    ),
    el(
      'button',
      {
        type: 'button',
        class: 'btn btn-ghost h-11 w-11',
        'aria-label': 'Une serrure de plus',
        disabled: length >= COFFRE_LOCKS_MAX,
        onClick: () => setLockCount(length + 1),
      },
      icon('plus', { size: 18 }),
    ),
  )
}

/** Ce qu'on pose sur la serrure en cours : une couleur, ou un numéro. */
function lockEditor() {
  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el('p', { class: 'label-xs' }, `Serrure ${cursor + 1}`),
      el(
        'p',
        { class: 'truncate text-xs font-semibold text-ink-400' },
        state.combination[cursor] ? lockLabel(state.combination[cursor]) : 'à définir',
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-2 gap-2' },
      kindButton('color', 'Couleur'),
      kindButton('zone', 'Numéro'),
    ),
    pick === 'color' ? colorKeys() : numberKeys(),
  )
}

function kindButton(kind, label) {
  const selected = pick === kind

  return el(
    'button',
    {
      type: 'button',
      dataset: { kind },
      'aria-pressed': selected ? 'true' : 'false',
      class: `btn h-12 border text-sm font-bold ${
        selected
          ? 'border-dart-amber bg-dart-amber/15 text-dart-amber'
          : 'border-ink-700 bg-ink-900/60 text-ink-300'
      }`,
      onClick: () => {
        pick = kind
        rerender()
      },
    },
    label,
  )
}

/** Les quatre couleurs du plateau, avec ce que chacune couvre. */
function colorKeys() {
  return el(
    'div',
    { class: 'mt-2' },
    el(
      'div',
      { class: 'grid grid-cols-2 gap-2' },
      ROULETTE_COLORS.map((color) =>
        el(
          'button',
          {
            type: 'button',
            dataset: { color },
            'aria-label': `${colorLabel(color)} — ${COLORS[color].coverage}`,
            class: `btn btn-lg border text-base font-bold ${COLORS[color].key}`,
            onClick: () => setLock(colorLock(color)),
          },
          swatch(color, 18),
          colorLabel(color),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-2 text-center text-xs text-ink-500' },
      'Noir et blanc : les portions, en Simple. Rouge et vert : les anneaux, en Double ou Triple, et le centre.',
    ),
  )
}

/** Le pavé de composition : secteurs aux couleurs de la cible, puis le centre. */
function numberKeys() {
  return el(
    'div',
    { class: 'mt-2' },
    el(
      'div',
      { class: 'mb-3' },
      multiplierBar(multiplier, (value) => {
        multiplier = value
        rerender()
      }),
    ),
    el(
      'div',
      { class: 'grid grid-cols-5 gap-2' },
      SEGMENTS.map((number) => composeNumberKey(number)),
    ),
    el(
      'div',
      { class: 'mt-2 grid grid-cols-3 gap-2' },
      el('div', { class: 'col-span-1' }),
      composeBullKey(25),
      composeBullKey(50),
    ),
  )
}

/** Touche d'un secteur : la couleur de la portion en Simple, celle de l'anneau sinon. */
function composeNumberKey(number) {
  const factor = multiplier
  const color = factor > 1 ? ringColor(number) : segmentColor(number)

  return el(
    'button',
    {
      type: 'button',
      dataset: { segment: String(number) },
      'aria-label': `${number}${factor > 1 ? (factor === 2 ? ' double' : ' triple') : ''}, ${colorLabel(
        color,
      ).toLowerCase()}`,
      class: `relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 ${
        COLORS[color].key
      }`,
      onClick: () => setLock(zoneLock(sectorDart(number, factor))),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
    factor === 1 ? ringDot(ringColor(number)) : null,
  )
}

function composeBullKey(value) {
  const color = BULL_COLORS[value]

  return el(
    'button',
    {
      type: 'button',
      dataset: { action: value === 25 ? 'bull25' : 'bull50' },
      'aria-label': `${value === 25 ? 'Bull extérieur 25' : 'Bullseye 50'}, ${colorLabel(color).toLowerCase()}`,
      class: `flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 ${
        COLORS[color].key
      }`,
      onClick: () => setLock(zoneLock(bullDart(value))),
    },
    el('span', { class: 'text-lg leading-none font-extrabold tabular-nums' }, value === 25 ? '25' : 'Bull'),
    el(
      'span',
      { class: 'text-[0.5625rem] leading-none font-bold opacity-80' },
      value === 25 ? 'vert' : 'rouge',
    ),
  )
}

/** Pose une serrure sur la case en cours, puis passe à la suivante. */
function setLock(lock) {
  if (!state || state.phase !== 'compose') return

  state.combination[cursor] = lock
  multiplier = 1
  cursor = nextSlot(cursor)
  persist()
  rerender()
}

/** Serrure suivante : la prochaine encore vide, sinon la suivante tout court. */
function nextSlot(index) {
  const count = state.combination.length

  for (let step = 1; step <= count; step += 1) {
    const candidate = (index + step) % count
    if (!state.combination[candidate]) return candidate
  }
  return (index + 1) % count
}

function selectSlot(index) {
  if (!state || state.phase !== 'compose') return

  cursor = index
  const lock = state.combination[index]
  if (lock) pick = lock.kind === 'color' ? 'color' : 'zone'
  rerender()
}

function setLockCount(count) {
  if (!state || state.phase !== 'compose') return

  const size = Math.min(Math.max(count, COFFRE_LOCKS_MIN), COFFRE_LOCKS_MAX)
  if (size === state.combination.length) return

  const previous = state.combination
  state.combination = Array.from({ length: size }, (_, index) => previous[index] ?? null)
  cursor = Math.min(cursor, size - 1)
  persist()
  rerender()
}

async function clearCombination() {
  if (!state || state.phase !== 'compose' || !state.combination.some(Boolean)) return

  const confirmed = await confirmDialog({
    title: 'Tout effacer ?',
    message: 'Les serrures déjà posées seront perdues.',
    confirmLabel: 'Effacer',
    tone: 'danger',
  })
  if (!confirmed) return

  state.combination = state.combination.map(() => null)
  cursor = 0
  persist()
  rerender()
}

/** Remplit le code au sort : à retoucher ensuite, serrure par serrure. */
function drawAll() {
  if (!state || state.phase !== 'compose') return

  state.combination = drawCombination(state.combination.length)
  cursor = 0
  multiplier = 1
  persist()
  rerender()
}

/* ------------------------------------------------------------------ */
/* Déroulement d'une volée                                             */
/* ------------------------------------------------------------------ */

/** Ce jet ouvrirait-il une serrure visée ? De quoi allumer la touche du pavé. */
const opensLock = (dart) =>
  Boolean(state && state.phase === 'play' && !state.finished) &&
  openLock(state.combination, activePlayer().open, dart, inOrder()) !== null

/**
 * Enregistre une fléchette : elle ouvre la serrure qu'elle vise, s'il y en a
 * une. Le coffre ouvert arrête la partie ; sinon la volée se clôt à la
 * troisième fléchette.
 */
function throwDart(dart) {
  if (!state || state.phase !== 'play' || state.finished) return
  if (thrown() >= COFFRE_DARTS) return

  const player = activePlayer()
  snapshot()

  const opened = openLock(state.combination, player.open, dart, inOrder())
  if (opened) player.open[opened.index] = true
  state.turnDarts.push({ dart, opened: opened ? opened.index : null })

  multiplier = 1

  if (safeOpened(player.open)) finishGame()
  else afterDart()
}

/** Fin de volée au besoin, simple rafraîchissement sinon. */
function afterDart() {
  if (thrown() >= COFFRE_DARTS) endTurn()
  else {
    persist()
    rerender()
  }
}

/** Clôt la volée : les serrures ouvertes sont acquises, et le tour passe. */
function endTurn() {
  if (!state || state.phase !== 'play' || state.finished) return

  recordVolley()

  state.turnDarts = []
  multiplier = 1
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
  const opened = state.turnDarts.filter((entry) => entry.opened !== null).length

  player.darts += state.turnDarts.length
  player.volleys.push(opened)
  if (opened > player.best) player.best = opened

  state.lastVolley = { playerName: player.name, entries: state.turnDarts }
}

function finishGame() {
  recordVolley()
  state.turnDarts = []
  state.lastVolley = null
  multiplier = 1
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
/* Vue de jeu                                                          */
/* ------------------------------------------------------------------ */

function gameView() {
  if (state.finished) return resultsView()

  const player = activePlayer()

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Le Coffre-Fort',
      // Rappel permanent : le bandeau de joueurs défile hors écran.
      subtitle: `${player.name} · ${openedCount(player.open)}/${state.combination.length} serrures`,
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
        (other) => `${openedCount(other.open)}/${state.combination.length}`,
        { subFor: (other) => `volée ${other.volleys.length + 1}` },
      ),
      chestPanel(player),
      volleyPanel(),
      keypad(),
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
          disabled: thrown() === 0,
          onClick: () => endTurn(),
        },
        'Terminer la volée',
        icon('forward', { size: 18 }),
      ),
    ]),
  )
}

/** Le coffre du joueur au trait : ses serrures, et celles qu'il a ouvertes. */
function chestPanel(player) {
  const { open, targets, count } = chest(player)

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'flex items-end justify-between gap-4' },
      el(
        'div',
        { class: 'min-w-0 pb-1' },
        el('p', { class: 'label-xs' }, 'Coffre'),
        el('p', { class: 'truncate text-xl font-bold text-ink-100' }, player.name),
        el('div', { class: 'mt-2' }, dartsDots(COFFRE_DARTS - thrown())),
      ),
      el(
        'div',
        { class: 'text-right' },
        el('p', { class: 'label-xs' }, 'Serrures'),
        el(
          'p',
          { class: 'text-5xl leading-none font-extrabold tabular-nums text-ink-100' },
          `${count}/${state.combination.length}`,
        ),
      ),
    ),
    progressBar(count, state.combination.length),
    el(
      'div',
      { class: `mt-3 grid gap-2 ${slotGrid(state.combination.length)}` },
      state.combination.map((lock, index) => lockTile(lock, index, open[index], targets)),
    ),
    orderLine(),
  )
}

/** Barre de progression du coffre : une serrure ouverte, un cran de vert. */
function progressBar(count, total) {
  return el(
    'div',
    { class: 'mt-3 h-1.5 overflow-hidden rounded-full bg-ink-800' },
    el('div', {
      class: 'h-full rounded-full bg-dart-green transition-all',
      style: { width: `${total ? (count / total) * 100 : 0}%` },
    }),
  )
}

/**
 * Une serrure du coffre : ouverte, visée — cerclée d'ambre — ou en attente.
 * En désordre, toutes les serrures fermées sont visées à la fois.
 */
function lockTile(lock, index, open, targets) {
  const target = !open && targets.includes(lock)

  return el(
    'div',
    {
      'aria-label': `Serrure ${index + 1} : ${lockLabel(lock)}${open ? ', ouverte' : ''}`,
      class: `flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 ${
        open
          ? 'border-dart-green/50 bg-dart-green/10'
          : target
            ? 'border-dart-amber bg-dart-amber/10'
            : 'border-ink-800 bg-ink-850'
      }`,
    },
    el(
      'span',
      {
        class: `text-[0.5625rem] leading-none font-bold tabular-nums ${
          open ? 'text-dart-green' : target ? 'text-dart-amber' : 'text-ink-600'
        }`,
      },
      index + 1,
    ),
    open
      ? el(
          'span',
          { class: 'flex flex-col items-center gap-1' },
          icon('unlock', { size: 16, className: 'text-dart-green' }),
          el('span', { class: 'text-[0.625rem] leading-none font-bold text-ink-500' }, lockLabel(lock)),
        )
      : lockFigures(lock),
  )
}

/** Rappel de l'ordre de jeu : le sel de la combinaison. */
function orderLine() {
  const ordered = state.ordered === IN_ORDER

  return el(
    'div',
    { class: 'mt-3 flex items-center gap-2' },
    el(
      'span',
      { class: 'chip' },
      icon(ordered ? 'lock' : 'unlock', { size: 14 }),
      ordered ? 'Dans l’ordre' : 'En désordre',
    ),
    el(
      'p',
      { class: 'min-w-0 flex-1 text-xs text-ink-500' },
      ordered
        ? 'La serrure cerclée d’ambre ouvre la suite.'
        : 'Chaque serrure fermée peut s’ouvrir à tout moment.',
    ),
  )
}

/**
 * La volée en trois cases : le jet reçu, la serrure qu'il a ouverte.
 *
 * Le tour s'enchaîne dès la troisième fléchette, trop vite pour qu'on ait vu
 * sa volée : tant que la suivante n'a pas commencé, le panneau rejoue donc
 * celle du joueur précédent.
 */
function volleyPanel() {
  const live = thrown() > 0
  const shown = live ? { playerName: activePlayer().name, entries: state.turnDarts } : state.lastVolley
  const entries = shown?.entries ?? []
  const opened = entries.filter((entry) => entry.opened !== null).length

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live || !shown ? 'Volée en cours' : `Volée de ${shown.playerName}`,
      ),
      opened > 0
        ? el('p', { class: 'text-lg font-extrabold tabular-nums text-dart-green' }, `+${opened}`)
        : null,
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: COFFRE_DARTS }, (_, index) =>
        dartSlot(entries[index] ?? null, index, live && index === entries.length),
      ),
    ),
    feedback(entries, live, shown?.playerName),
  )
}

/** Une fléchette de la volée : son libellé, et la serrure qu'elle a ouverte. */
function dartSlot(entry, index, next) {
  const label = entry ? dartZoneLabel(entry.dart) : next ? 'à jouer' : '—'
  const opened = entry?.opened ?? null

  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-2 ${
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
      entry ? dartDot(entry.dart) : null,
      el(
        'span',
        {
          class: `truncate text-sm font-extrabold tabular-nums ${
            entry ? (opened === null ? 'text-ink-400' : 'text-ink-100') : 'text-ink-600'
          }`,
        },
        label,
      ),
    ),
    el(
      'p',
      {
        class: `mt-1.5 text-center text-xs font-bold ${
          opened === null ? 'text-ink-500' : 'text-dart-green'
        }`,
      },
      opened === null ? (entry ? 'Rien' : '—') : `Serrure ${opened + 1}`,
    ),
  )
}

/** Pastille de la zone touchée : portion carrée, anneau et centre circulaires. */
function dartDot(dart) {
  const color = dartColor(dart)
  if (!color) return null

  const ring = dart.kind === 'bull' || dart.factor > 1

  return el('span', {
    'aria-hidden': 'true',
    class: `h-2.5 w-2.5 shrink-0 ${
      ring
        ? `rounded-full border-2 ${color === RED ? 'border-dart-red' : 'border-dart-green'}`
        : `rounded-sm border ${color === BLACK ? 'border-ink-500 bg-dart-onyx' : 'border-ink-500/40 bg-dart-cream'}`
    }`,
  })
}

/** Le verdict de la volée, ou le rappel de ce qu'elle attend. */
function feedback(entries, live, playerName) {
  const opened = entries.filter((entry) => entry.opened !== null).length

  if (entries.length === 0) {
    const targets = chest(activePlayer()).targets

    if (targets.length === 0) return feedbackRow('good', 'Toutes les serrures sont ouvertes.')
    return feedbackRow(
      'idle',
      inOrder()
        ? `Serrure visée : ${lockLabel(targets[0])}.`
        : `${countLabel(targets.length, 'serrure')} fermée${targets.length > 1 ? 's' : ''} : ouvrez-les dans l’ordre que vous voulez.`,
    )
  }

  if (opened === 0) {
    return feedbackRow(
      'idle',
      live ? 'Aucune serrure ouverte. Encore un essai.' : `Aucune serrure ouverte sur la volée de ${playerName}.`,
    )
  }

  return feedbackRow(
    'good',
    live
      ? `${openedLabel(opened)} — la volée continue.`
      : `${openedLabel(opened)} sur la volée de ${playerName}.`,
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

function keypad() {
  const locked = state.finished || thrown() >= COFFRE_DARTS

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-3' },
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
      { class: 'grid grid-cols-5 gap-2' },
      SEGMENTS.map((number) => numberKey(number, locked)),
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
          onClick: () => throwDart(missDart()),
        },
        'Manqué',
      ),
      bullKey(25, locked),
      bullKey(50, locked),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, padHint()),
  )
}

/**
 * Touche d'un secteur. Le pavé porte les couleurs réelles de la cible — la
 * portion en Simple, l'anneau en Double et en Triple — et cercle d'ambre les
 * touches qui ouvriraient une serrure.
 *
 * Le multiplicateur est capturé au rendu : il est remis à 1 après chaque
 * fléchette, or le libellé annoncé doit décrire le jet réel.
 */
function numberKey(number, locked) {
  const factor = multiplier
  const color = factor > 1 ? ringColor(number) : segmentColor(number)
  const opens = !locked && opensLock(sectorDart(number, factor))

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      'aria-label': `${number}${factor > 1 ? (factor === 2 ? ' double' : ' triple') : ''}, ${colorLabel(
        color,
      ).toLowerCase()}${opens ? ' — ouvre une serrure' : ''}`,
      class: `relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${opens ? ' ring-2 ring-dart-amber ring-inset' : ''}`,
      onClick: () => throwDart(sectorDart(number, factor)),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
    factor === 1 ? ringDot(ringColor(number)) : null,
  )
}

/**
 * Touche du centre. Le bull extérieur (25) est vert, le bullseye (50) rouge :
 * comme sur la cible, ils portent la couleur des anneaux.
 */
function bullKey(value, locked) {
  const color = BULL_COLORS[value]
  const opens = !locked && opensLock(bullDart(value))

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 25 ? 'bull25' : 'bull50' },
      'aria-label': `${value === 25 ? 'Bull extérieur 25' : 'Bullseye 50'}, ${colorLabel(
        color,
      ).toLowerCase()}${opens ? ' — ouvre une serrure' : ''}`,
      class: `flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${opens ? ' ring-2 ring-dart-amber ring-inset' : ''}`,
      onClick: () => throwDart(bullDart(value)),
    },
    el('span', { class: 'text-lg leading-none font-extrabold tabular-nums' }, value === 25 ? '25' : 'Bull'),
    el(
      'span',
      { class: 'text-[0.5625rem] leading-none font-bold opacity-80' },
      value === 25 ? 'vert' : 'rouge',
    ),
  )
}

/** Pastille de la couleur d'anneau d'un numéro, dans le coin de sa touche. */
function ringDot(color) {
  return el('span', {
    'aria-hidden': 'true',
    class: `absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${
      color === RED ? 'bg-dart-red' : 'bg-dart-green'
    }`,
  })
}

/** Pastille d'une couleur : portion carrée, anneau circulaire et évidé. */
function swatch(color, size) {
  return el('span', {
    'aria-hidden': 'true',
    class: `inline-block shrink-0 ${COLORS[color].swatch}`,
    style: { width: `${size}px`, height: `${size}px` },
  })
}

/** Ce qu'il reste à viser, dit au pied du pavé. */
function padHint() {
  const { targets, open } = chest(activePlayer())

  if (targets.length === 0) return 'Coffre ouvert.'

  if (!inOrder()) {
    return 'Visez la serrure que vous voulez : les touches cerclées d’ambre en ouvrent une.'
  }

  const index = open.indexOf(false)
  const lock = state.combination[index]

  if (lock.kind === 'color') {
    return `Serrure ${index + 1} : ${colorLabel(lock.color)} — ${COLORS[lock.color].coverage}.`
  }
  return `Serrure ${index + 1} : ${lockLabel(lock)}. ${dartHint(lock.dart)}`
}

/** Où frapper une serrure de zone : la touche, et l'anneau à sélectionner. */
function dartHint(dart) {
  if (dart.kind === 'bull') {
    return dart.value === 50
      ? 'Touche « Bull », au centre de la cible.'
      : 'Touche « 25 », sur l’anneau extérieur du centre.'
  }

  return `Touche ${dart.number}, en ${['Simple', 'Double', 'Triple'][dart.factor - 1]}.`
}

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  const composing = state?.phase === 'compose'
  const subtitle = composing
    ? 'Composez le code, puis ouvrez-le le premier.'
    : `${countLabel(state.combination.length, 'serrure')} · ${
        state.ordered === IN_ORDER ? 'dans l’ordre' : 'en désordre'
      }`

  infoDialog({
    title: 'Le Coffre-Fort',
    subtitle,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Le code se compose à la main avant la partie : de trois à dix serrures, chacune une couleur ou un jet précis.',
          'Une serrure de couleur s’ouvre avec n’importe quelle zone de cette couleur ; une serrure de jet exige le secteur et l’anneau exacts.',
          'Chaque joueur dispose de trois fléchettes par volée, et garde sa progression d’une volée à l’autre.',
          state?.ordered === ANY_ORDER
            ? 'Les serrures s’ouvrent dans n’importe quel ordre ; le jet qui vise exactement une serrure l’emporte sur la couleur où il est tombé.'
            : 'Les serrures s’ouvrent dans l’ordre de la combinaison : une fléchette ne peut ouvrir que la première serrure fermée.',
          'Le premier à ouvrir toutes ses serrures ouvre le coffre.',
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-green' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      colorLegend(),
    ],
  })
}

/** Les quatre couleurs de la cible, et ce que chacune couvre. */
function colorLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    ROULETTE_COLORS.map((color) =>
      el(
        'div',
        { class: 'flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        swatch(color, 16),
        el(
          'div',
          { class: 'min-w-0' },
          el('p', { class: 'text-xs font-bold text-ink-200' }, colorLabel(color)),
          el('p', { class: 'mt-0.5 text-xs font-semibold text-ink-400' }, COLORS[color].legend),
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
  const total = state.combination.length

  return resultView({
    eyebrow: `Code de ${countLabel(total, 'serrure')}`,
    headline: `${winner.name} ouvre le coffre !`,
    subtitle: `${countLabel(winner.volleys.length, 'volée')} · ${countLabel(winner.darts, 'fléchette')} lancées`,
    onRestart: rematch,
    restartLabel: 'Nouveau code',
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Serrures ouvertes', `${openedCount(player.open)} / ${total}`],
            ['Meilleure volée', openedLabel(player.best)],
            ['Volées jouées', player.volleys.length],
            ['Fléchettes lancées', player.darts],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      codeCard(),
      volleysCard(),
    ],
  })
}

/** Le code du coffre, tel qu'il a été composé. */
function codeCard() {
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, 'Le code du coffre'),
    el(
      'div',
      { class: `mt-3 grid gap-2 ${slotGrid(state.combination.length)}` },
      state.combination.map((lock) =>
        el(
          'div',
          {
            class:
              'flex h-14 flex-col items-center justify-center rounded-xl border border-ink-800 bg-ink-850 px-1',
          },
          lockFigures(lock),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      state.ordered === IN_ORDER
        ? 'Les serrures s’ouvraient dans l’ordre.'
        : 'Les serrures s’ouvraient dans n’importe quel ordre.',
    ),
  )
}

/** Détail des volées : le nombre de serrures ouvertes à chacune. */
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
            player.volleys.map((opened, index) =>
              el(
                'span',
                {
                  class: `flex h-7 w-9 items-center justify-center rounded-md text-xs font-bold tabular-nums ${
                    opened > 0 ? 'bg-dart-green/15 text-dart-green' : 'bg-ink-800 text-ink-400'
                  }`,
                  title: `Volée ${index + 1} · ${openedLabel(opened)}`,
                },
                opened > 0 ? `+${opened}` : '0',
              ),
            ),
          ),
        ),
      ),
    ),
    el('p', { class: 'mt-3 text-xs text-ink-500' }, 'Le nombre de serrures ouvertes à chaque volée.'),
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

    if (state.phase === 'compose') {
      const empty = state.combination.findIndex((lock) => !lock)
      cursor = empty < 0 ? 0 : empty
      pick = state.combination[cursor]?.kind === 'zone' ? 'zone' : 'color'
    }
  }
  rerender()
}

init()
