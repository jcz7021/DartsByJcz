/**
 * La Traversée.
 *
 * Le pourtour de la cible devient un plateau de jeu : tous les pions partent
 * du 20 et doivent atterrir pile sur le 3, son opposé. Une fléchette ne déplace
 * le pion que si son secteur se trouve à exactement 1, 2 ou 3 pas du pion sur
 * le pourtour : Simple = 1 pas, Double = 2 pas, Triple = 3 pas. Le secteur
 * touché fixe la destination, dans un sens ou dans l'autre. Le Bull (25 ou 50)
 * est un joker : +1 pas dans le sens du choix. Trois fléchettes par tour ; le
 * premier à tomber pile sur le 3 gagne, même au milieu de sa volée.
 *
 * Règles :
 * 1. Tous les pions partent du 20 ; le but est le 3, son opposé.
 * 2. Simple = 1 pas, Double = 2 pas, Triple = 3 pas ; un mauvais anneau ou un
 *    secteur trop loin ne déplace pas le pion, mais le jet est enregistré.
 * 3. Le Bull (25 ou 50) avance d'un pas dans le sens choisi (↺ ou ↻).
 * 4. Trois fléchettes par tour, le pion avance après chacune.
 * 5. Les pions peuvent se partager un secteur.
 * 6. Seul l'atterrissage sur le 3 gagne : sauter par-dessus ne compte pas.
 *
 * Disposition : l'anneau des vingt secteurs en haut, avec les pions, le but en
 * ambre et les six secteurs utiles allumés ; le bandeau des joueurs ; la volée
 * en trois cases ; puis le pavé. Les six secteurs utiles affichent leur pas
 * (S +1, D +2, T +3) et les deux touches Bull annoncent leur destination
 * réelle depuis le pion.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CREAM,
  GREEN,
  RED,
  RING_ORDER,
  SEGMENTS,
  TRAVERSEE_CCW,
  TRAVERSEE_CW,
  TRAVERSEE_DARTS,
  TRAVERSEE_GOAL,
  TRAVERSEE_START,
  colorLabel,
  missDart,
  ringColor,
  ringStep,
  sectorDart,
  segmentColor,
  traverseeBullDart,
  traverseeDartLabel,
  traverseeDistance,
  traverseeEffect,
  traverseeTargets,
} from '../lib/darts.js'
import { load, remove, save, STORAGE_KEYS } from '../lib/storage.js'
import {
  actionBar,
  confirmDialog,
  dartsDots,
  iconButton,
  infoDialog,
  multiplierBar,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'
import { traverseeRules } from '../rules/traversee.js'

const app = $('#app')
const KEY = STORAGE_KEYS.traversee

const MIN_PLAYERS = 2
const MAX_PLAYERS = 8

/** Rayon de l'anneau, en pourcentage du carré qui le contient. */
const RING_RADIUS = 42

/** Les huit couleurs de pions — une par joueur au plus. Classes littérales. */
const PAWN_COLORS = ['green', 'sky', 'amber', 'violet', 'pink', 'teal', 'lime', 'orange']

const PAWN_DOTS = {
  green: 'bg-dart-green',
  sky: 'bg-dart-sky',
  amber: 'bg-dart-amber',
  violet: 'bg-dart-violet',
  pink: 'bg-dart-pink',
  teal: 'bg-dart-teal',
  lime: 'bg-dart-lime',
  orange: 'bg-dart-orange',
}

/** Habillage des quatre couleurs de la cible, pour le pavé. */
const COLORS = {
  [BLACK]: { key: 'border-ink-600 bg-dart-onyx text-ink-100' },
  [CREAM]: { key: 'border-dart-cream bg-dart-cream text-ink-950' },
  [RED]: { key: 'border-dart-red/50 bg-dart-red/15 text-dart-red' },
  [GREEN]: { key: 'border-dart-green/50 bg-dart-green/15 text-dart-green' },
}

/** Habillage des secteurs de l'anneau, au fond réel de la cible. */
const RING_CELLS = {
  [BLACK]: 'border-ink-600 bg-dart-onyx text-ink-100',
  [CREAM]: 'border-dart-cream/70 bg-dart-cream text-ink-950',
}

/** Habillage des verdicts. */
const TONE = {
  win: { icon: 'trophy', text: 'text-dart-amber', bg: 'bg-dart-amber/15' },
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
}

const RING_WORD = ['Simple', 'Double', 'Triple']

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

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
const thrown = () => state.volley.length
const padLocked = () => state.finished || thrown() >= TRAVERSEE_DARTS

function newGame(names) {
  state = {
    players: names.slice(0, MAX_PLAYERS).map((name, index) => ({
      id: `p${index}`,
      name,
      color: PAWN_COLORS[index % PAWN_COLORS.length],
      position: TRAVERSEE_START,
      closest: traverseeDistance(TRAVERSEE_START),
      turns: 0,
      darts: 0,
      moves: 0,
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
  multiplier = 1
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
 * Enregistre une fléchette. Le pion avance après chaque jet, y compris en
 * cours de volée : une fléchette se juge depuis la position laissée par la
 * précédente. Tomber pile sur le 3 conclut la partie sur-le-champ.
 */
function throwDart(dart) {
  if (!state || state.finished) return
  if (thrown() >= TRAVERSEE_DARTS) return

  const player = activePlayer()
  const effect = traverseeEffect(player.position, dart)

  snapshot()
  state.volley.push({ dart, effect })
  player.darts += 1
  player.position = effect.to
  if (effect.moved) player.moves += 1
  if (dart.kind === 'bull') player.bulls += 1
  if (dart.kind === 'miss') player.misses += 1
  player.closest = Math.min(player.closest ?? 10, traverseeDistance(player.position))

  if (effect.win) {
    player.turns += 1
    finishGame()
    return
  }

  if (thrown() >= TRAVERSEE_DARTS) {
    endTurn()
    return
  }

  persist()
  rerender()
}

/** Clôt la volée, garde son récit et passe la main au joueur suivant. */
function endTurn() {
  if (!state || state.finished || state.volley.length === 0) return

  const player = activePlayer()
  player.turns += 1
  state.lastTurn = {
    playerName: player.name,
    playerColor: player.color,
    entries: state.volley.slice(),
  }
  state.volley = []

  const nextIndex = (state.activeIndex + 1) % state.players.length
  if (nextIndex === 0) state.round += 1
  state.activeIndex = nextIndex
  multiplier = 1

  persist()
  rerender()
}

function finishGame() {
  if (!state || state.finished) return

  const player = activePlayer()
  state.lastTurn = {
    playerName: player.name,
    playerColor: player.color,
    entries: state.volley.slice(),
  }
  state.finished = true
  state.winnerIndex = state.activeIndex
  state.finishedAt = Date.now()
  state.volley = []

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
  newGame(state.players.map((player) => player.name))
}

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  infoDialog(traverseeRules())
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    title: 'La Traversée',
    subtitle: `De ${TRAVERSEE_START} à ${TRAVERSEE_GOAL} · S = 1 pas, D = 2 pas, T = 3 pas`,
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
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
      title: 'La Traversée',
      subtitle: `${player.name} · Tour ${state.round} · ${player.position} → ${TRAVERSEE_GOAL}`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-28' },
      ringPanel(),
      playersStrip(),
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

/* ------------------------------------------------------------------ */
/* L'anneau des vingt secteurs                                         */
/* ------------------------------------------------------------------ */

function ringLabel(player) {
  const positions = state.players.map((member) => `${member.name} sur le ${member.position}`).join(', ')
  return `Anneau de la cible. ${positions}. But : le ${TRAVERSEE_GOAL}.`
}

/**
 * L'anneau montre les pions et les secteurs utiles depuis le pion du joueur
 * actif. Le 20 est en haut et l'ordre du pourtour suit RING_ORDER, sens
 * horaire : le 3 se retrouve en bas, à l'opposé.
 */
function ringPanel() {
  const player = activePlayer()
  const targets = new Map(traverseeTargets(player.position).map((target) => [target.number, target]))

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      {
        class: 'relative mx-auto aspect-square w-full max-w-[340px]',
        role: 'group',
        'aria-label': ringLabel(player),
      },
      ...RING_ORDER.map((number, index) => ringCell(number, index, targets.get(number) ?? null, player)),
      ringCenter(player),
    ),
    ringLegend(),
  )
}

function ringCell(number, index, target, active) {
  const angle = (index * 18 * Math.PI) / 180
  const left = 50 + RING_RADIUS * Math.sin(angle)
  const top = 50 - RING_RADIUS * Math.cos(angle)
  const color = segmentColor(number)
  const isGoal = number === TRAVERSEE_GOAL
  const pawns = state.players.filter((member) => member.position === number)
  const holdsActive = active.position === number

  let highlight = ''
  if (isGoal) highlight = 'ring-2 ring-inset ring-dart-amber'
  else if (target && target.factor === multiplier) highlight = 'ring-2 ring-inset ring-dart-green'
  else if (target) highlight = 'ring-1 ring-inset ring-dart-green/50'

  return el(
    'div',
    {
      class: `absolute flex flex-col items-center justify-center rounded-full border text-[0.6875rem] leading-none font-extrabold tabular-nums transition ${
        RING_CELLS[color]
      } ${highlight} ${holdsActive ? 'z-10' : ''}`,
      style: {
        left: `${left}%`,
        top: `${top}%`,
        width: '12%',
        height: '12%',
        transform: 'translate(-50%, -50%)',
      },
      dataset: { ringSector: String(number) },
    },
    el('span', { class: 'leading-none' }, String(number)),
    pawns.length
      ? el(
          'span',
          { class: 'mt-[1px] flex max-w-[88%] flex-wrap items-center justify-center gap-[1px]' },
          pawns.map((member) =>
            el('span', {
              'aria-hidden': 'true',
              class: `h-[7px] w-[7px] rounded-full border border-ink-950 ${PAWN_DOTS[member.color]}${
                member.id === active.id ? ' ring-1 ring-ink-100' : ''
              }`,
            }),
          ),
        )
      : null,
  )
}

/** Au centre de l'anneau : le pion à déplacer et le but à atteindre. */
function ringCenter(player) {
  return el(
    'div',
    {
      class:
        'pointer-events-none absolute inset-[25%] flex flex-col items-center justify-center rounded-full border border-ink-800 bg-ink-950/75 text-center',
    },
    el(
      'p',
      { class: 'max-w-[86%] truncate text-[0.5625rem] font-bold tracking-wider text-ink-400 uppercase' },
      player.name,
    ),
    el('p', { class: 'text-3xl leading-none font-extrabold tabular-nums text-ink-100' }, String(player.position)),
    el('p', { class: 'mt-0.5 text-[0.625rem] font-bold text-dart-amber' }, `but : ${TRAVERSEE_GOAL}`),
  )
}

function ringLegend() {
  return el(
    'div',
    {
      class:
        'mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[0.625rem] font-semibold text-ink-400',
    },
    el(
      'span',
      { class: 'flex items-center gap-1.5' },
      el('span', { 'aria-hidden': 'true', class: 'h-2.5 w-2.5 rounded-full border-2 border-dart-amber' }),
      `Le ${TRAVERSEE_GOAL}, but du jeu`,
    ),
    el(
      'span',
      { class: 'flex items-center gap-1.5' },
      el('span', { 'aria-hidden': 'true', class: 'h-2.5 w-2.5 rounded-full border-2 border-dart-green' }),
      'Secteurs utiles (S +1 · D +2 · T +3)',
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Bandeau des joueurs                                                 */
/* ------------------------------------------------------------------ */

function pawnDot(color, size) {
  return el('span', {
    'aria-hidden': 'true',
    class: `inline-block shrink-0 rounded-full border border-ink-950 ${PAWN_DOTS[color]}`,
    style: { width: `${size}px`, height: `${size}px` },
  })
}

function playersStrip() {
  return el(
    'div',
    { class: '-mx-3 flex gap-2 overflow-x-auto px-3 pb-1' },
    state.players.map((player, index) => {
      const active = index === state.activeIndex
      const distance = traverseeDistance(player.position)

      return el(
        'div',
        {
          class: `flex min-w-[6.75rem] shrink-0 flex-col rounded-xl border px-3 py-2 transition ${
            active ? 'border-dart-green bg-dart-green/10' : 'border-ink-800 bg-ink-900/60'
          }`,
        },
        el(
          'span',
          { class: 'flex items-center gap-1.5' },
          pawnDot(player.color, 10),
          el(
            'span',
            { class: `truncate text-xs font-semibold ${active ? 'text-dart-green' : 'text-ink-400'}` },
            player.name,
          ),
        ),
        el(
          'span',
          {
            class: `mt-1 text-2xl leading-none font-extrabold tabular-nums ${
              active ? 'text-dart-green' : 'text-ink-200'
            }`,
          },
          String(player.position),
        ),
        el(
          'span',
          { class: 'mt-1 text-[0.6875rem] tabular-nums text-ink-400' },
          distance === 0 ? `sur le ${TRAVERSEE_GOAL}` : `à ${distance} pas du ${TRAVERSEE_GOAL}`,
        ),
      )
    }),
  )
}

/* ------------------------------------------------------------------ */
/* La volée                                                            */
/* ------------------------------------------------------------------ */

/**
 * La volée en cours, ou celle du joueur précédent tant que la suivante n'a
 * pas commencé. Chaque case montre le jet, sa destination et ses pas.
 */
function volleyPanel() {
  const live = thrown() > 0 || !state.lastTurn
  const shown = live
    ? { playerName: activePlayer().name, playerColor: activePlayer().color, entries: state.volley }
    : state.lastTurn
  const entries = shown.entries
  const progress = entries.length ? `${entries[0].effect.from} → ${entries.at(-1).effect.to}` : ''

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
        live ? dartsDots(TRAVERSEE_DARTS - entries.length, TRAVERSEE_DARTS) : null,
        progress
          ? el('p', { class: 'text-sm font-extrabold tabular-nums text-ink-300' }, progress)
          : null,
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: TRAVERSEE_DARTS }, (_, index) => slot(index, shown, live && index === entries.length)),
    ),
    feedback(shown, live),
  )
}

/** Une case de la volée : le jet reçu, sa destination et ses pas. */
function slot(index, shown, isNext) {
  const entry = shown.entries[index] ?? null
  if (!entry) return emptySlot(index, isNext)

  const { dart, effect } = entry
  const tone = effect.win || effect.moved ? 'text-dart-green' : 'text-ink-500'
  const headline = effect.win ? `→ ${effect.to} · gagne` : effect.moved ? `→ ${effect.to}` : 'sans effet'
  const detail = effect.moved
    ? `${effect.steps > 0 ? '+' : '−'}${Math.abs(effect.steps)} pas`
    : entryMeta(effect, dart)

  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-2 transition ${
        isNext
          ? 'border-dart-amber/60 bg-dart-amber/5'
          : effect.win
            ? 'border-dart-green/60 bg-dart-green/5'
            : 'border-ink-800 bg-ink-850'
      }`,
    },
    el('p', { class: 'text-center text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    el(
      'div',
      { class: 'mt-1.5 flex items-center justify-center gap-1.5' },
      el(
        'span',
        {
          class: `truncate text-sm font-extrabold ${
            dart.kind === 'miss' ? 'text-ink-500' : effect.win ? 'text-dart-amber' : 'text-ink-100'
          }`,
        },
        traverseeDartLabel(dart),
      ),
    ),
    el(
      'p',
      { class: `mt-1 truncate text-center text-xs font-bold tabular-nums ${effect.win ? 'text-dart-amber' : tone}` },
      headline,
    ),
    el(
      'p',
      { class: 'mt-0.5 truncate text-center text-[0.625rem] font-semibold text-ink-500' },
      detail,
    ),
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

/** Ce qui explique un jet sans effet, en deux mots. */
function entryMeta(effect, dart) {
  if (dart.kind === 'miss') return 'hors cible'
  if (dart.kind === 'sector' && effect.distance !== null) {
    if (effect.distance === 0) return 'déjà là'
    if (effect.requiredFactor) return `${'SDT'[effect.requiredFactor - 1]} requis`
    return `${effect.distance} pas · trop loin`
  }
  return 'sans mouvement'
}

/**
 * Le verdict de la volée : la dernière fléchette raconte ce qu'elle a fait,
 * ou la volée rejouée se résume en une ligne.
 */
function feedback(shown, live) {
  const entries = shown.entries
  const last = entries.at(-1)

  if (live && last) return feedbackRow(toneOfEntry(last.effect), storyOf(last, shown))

  if (!live && entries.length > 0) return feedbackRow('idle', summaryOf(shown))

  return feedbackRow('idle', openingLine(shown))
}

function toneOfEntry(effect) {
  if (effect.win) return 'win'
  if (effect.moved) return 'good'
  return 'idle'
}

function storyOf(entry, shown) {
  const { dart, effect } = entry
  const label = traverseeDartLabel(dart)
  const pas = Math.abs(effect.steps)

  if (effect.win) {
    return `${label} : +${pas} pas — le pion tombe pile sur le ${TRAVERSEE_GOAL}, ${shown.playerName} gagne !`
  }

  if (effect.moved) {
    const left = traverseeDistance(effect.to)
    return `${label} : +${pas} pas, le pion passe de ${effect.from} à ${effect.to} — encore ${left} pas jusqu’au ${TRAVERSEE_GOAL}.`
  }

  if (dart.kind === 'miss') {
    return `Manqué : le pion reste sur le ${effect.from}.`
  }

  if (dart.kind === 'sector' && effect.requiredFactor) {
    return `${label} : le ${dart.number} est à ${effect.distance} pas — il faut un ${RING_WORD[effect.requiredFactor - 1]} pour y aller. Le pion reste sur le ${effect.from}.`
  }

  if (dart.kind === 'sector' && effect.distance === 0) {
    return `${label} : le pion est déjà sur le ${dart.number}, il ne bouge pas.`
  }

  if (dart.kind === 'sector' && effect.distance !== null) {
    return `${label} : le ${dart.number} est trop loin (${effect.distance} pas). Le pion reste sur le ${effect.from}.`
  }

  return `${label} : sans effet, le pion reste sur le ${effect.from}.`
}

/** Le résumé d'une volée rejouée. */
function summaryOf(shown) {
  const entries = shown.entries
  const labels = entries.map((entry) => traverseeDartLabel(entry.dart)).join(' · ')
  const first = entries[0].effect.from
  const last = entries.at(-1).effect.to
  const moved = entries.some((entry) => entry.effect.moved)

  if (!moved) {
    return `Volée de ${shown.playerName} : ${labels} — aucun déplacement, le pion reste sur le ${last}.`
  }
  return `Volée de ${shown.playerName} : ${labels} — le pion passe de ${first} à ${last}.`
}

function openingLine(shown) {
  return `À ${shown.playerName} : depuis le ${activePlayer().position}, Simple = 1 pas, Double = 2 pas, Triple = 3 pas.`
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
  const position = player.position
  const targets = new Map(traverseeTargets(position).map((target) => [target.number, target]))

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
      SEGMENTS.map((number) => numberKey(number, locked, targets.get(number) ?? null)),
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
          class: 'key key-sm flex-col gap-0.5',
          onClick: () => throwDart(missDart()),
        },
        el('span', { class: 'leading-none' }, 'Manqué'),
        el('span', { class: 'text-[0.5625rem] leading-none font-bold text-ink-500' }, 'sans effet'),
      ),
      bullKey(TRAVERSEE_CCW, locked, position),
      bullKey(TRAVERSEE_CW, locked, position),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, padHint(player)),
  )
}

/**
 * Touche d'un secteur, au fond réel de la cible selon le multiplicateur
 * choisi. Les six secteurs utiles depuis le pion s'allument et annoncent leur
 * pas ; ceux qui correspondent au multiplicateur choisi passent au vert —
 * d'ambre s'ils tombent sur le 3.
 */
function numberKey(number, locked, target) {
  const factor = multiplier
  const color = factor > 1 ? ringColor(number) : segmentColor(number)
  const dart = sectorDart(number, factor)
  const matches = Boolean(target && target.factor === factor)
  const wins = matches && number === TRAVERSEE_GOAL

  const highlight = matches
    ? wins
      ? 'ring-2 ring-inset ring-dart-amber'
      : 'ring-2 ring-inset ring-dart-green'
    : target
      ? 'ring-1 ring-inset ring-dart-amber/60'
      : ''

  const badge = target ? `${'SDT'[target.factor - 1]} +${target.steps}` : null
  const badgeClass = matches
    ? wins
      ? 'bg-dart-amber text-ink-950'
      : 'bg-dart-green text-ink-950'
    : 'bg-ink-950/70 text-ink-100'

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      'aria-label': `${number}${factor > 1 ? (factor === 2 ? ' double' : ' triple') : ''}, ${colorLabel(color)}${
        target
          ? ` — à ${target.steps} pas, ${RING_WORD[target.factor - 1].toLowerCase()} pour y aller`
          : ''
      }${wins ? ', tombe sur le 3 et gagne' : ''}`,
      class: `relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      } ${highlight}`,
      onClick: () => throwDart(dart),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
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

/** Touche Bull directionnelle : un pas vers le voisin indiqué. */
function bullKey(direction, locked, position) {
  const cw = direction === TRAVERSEE_CW
  const destination = ringStep(position, cw ? 1 : -1)
  const wins = destination === TRAVERSEE_GOAL
  const arrow = cw ? '↻' : '↺'
  const dart = traverseeBullDart(direction)

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: cw ? 'bull-cw' : 'bull-ccw' },
      'aria-label': `Bull ${cw ? 'dans le sens horaire' : 'dans le sens antihoraire'} : un pas vers ${destination}${
        wins ? ', tombe sur le 3 et gagne' : ''
      }`,
      class: `key key-sm flex-col gap-0.5 border-dart-amber/40 bg-dart-amber/10 text-dart-amber ${
        wins ? 'ring-2 ring-inset ring-dart-green' : ''
      }`,
      onClick: () => throwDart(dart),
    },
    el(
      'span',
      { class: 'text-base leading-none font-extrabold tabular-nums' },
      `${arrow} vers ${destination}`,
    ),
    el(
      'span',
      { class: `text-[0.5625rem] leading-none font-bold ${wins ? 'text-dart-green' : 'opacity-80'}` },
      wins ? 'Bull +1 · gagne' : 'Bull +1',
    ),
  )
}

function padHint(player) {
  return `Depuis le ${player.position} : S = 1 pas, D = 2 pas, T = 3 pas. Le Bull avance d’un pas au choix (↺ ou ↻).`
}

/* ------------------------------------------------------------------ */
/* Fin de partie                                                       */
/* ------------------------------------------------------------------ */

function resultsView() {
  const winner = state.players[state.winnerIndex]

  return resultView({
    eyebrow: `De ${TRAVERSEE_START} à ${TRAVERSEE_GOAL} · ${state.players.length} joueurs`,
    headline: `${winner.name} gagne !`,
    subtitle: `Pile sur le ${TRAVERSEE_GOAL} · ${countLabel(winner.turns, 'tour')} · ${countLabel(
      winner.darts,
      'fléchette',
    )}`,
    onRestart: rematch,
    children: state.players.map((player, index) =>
      statCard(
        player.name,
        [
          ['Secteur final', player.position],
          ['Plus près du 3', `${player.closest ?? traverseeDistance(player.position)} pas`],
          ['Tours joués', player.turns],
          ['Fléchettes lancées', player.darts],
          ['Déplacements', player.moves],
          ['Bulls joués', player.bulls],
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

function init() {
  const saved = load(KEY)

  if (
    saved &&
    Array.isArray(saved.players) &&
    saved.players.length >= MIN_PLAYERS &&
    saved.players.length <= MAX_PLAYERS &&
    !saved.finished &&
    Array.isArray(saved.volley) &&
    Number.isInteger(saved.activeIndex) &&
    saved.activeIndex >= 0 &&
    saved.activeIndex < saved.players.length &&
    saved.players.every((player) => RING_ORDER.includes(player.position))
  ) {
    state = saved
    history = []
  }

  rerender()
}

init()
