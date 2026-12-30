/**
 * Guerre des Couleurs.
 *
 * Un duel en huit volées : le joueur 1 (A) joue les zones rouges, le joueur 2
 * (B) les zones vertes. Les zones colorées d'une cible réelle sont ses anneaux :
 * rouges sur les numéros noirs (20, 18, 13, 10, 2, 3, 7, 8, 14, 12), verts sur
 * les crèmes (19, 17, 16, 15, 11, 9, 6, 5, 4, 1). Le Bull — bullseye rouge (50)
 * et bull extérieur vert (25) — est exclu des deux camps.
 *
 * À chaque volée de trois fléchettes, on additionne uniquement les touches
 * dans sa couleur : les Doubles et les Triples comptent double, c'est-à-dire
 * le numéro × 2 quel que soit l'anneau. Une portion simple, un anneau de
 * l'autre couleur, le Bull ou un jet hors cible valent 0.
 *
 * Après huit volées chacun, le score le plus élevé gagne ; à égalité, victoire
 * partagée.
 *
 * Disposition : le bandeau des joueurs, le panneau du joueur actif (score
 * vivant, dernier jet), la volée en trois cases, puis le pavé des vingt
 * segments. Simple / Double / Triple se choisit au-dessus du pavé ; chaque
 * touche annonce les points qu'elle rapportera avec l'anneau choisi, et les
 * anneaux de sa couleur s'allument à sa couleur.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  GREEN,
  GUERRE_DARTS,
  GUERRE_MULTIPLIER,
  GUERRE_ROUNDS,
  RED,
  SEGMENTS,
  dartZoneLabel,
  gradeGuerreDart,
  guerreColor,
  guerreLeaders,
  guerreNumbers,
  isGuerreDart,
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
  multiplierBar,
  playArea,
  playerStrip,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'
import { guerreCouleursRules } from '../rules/guerrecouleurs.js'

const app = $('#app')
const KEY = STORAGE_KEYS.guerreCouleurs

/** Le duel se joue à deux : un camp rouge, un camp vert. */
const DUEL_PLAYERS = 2

/** Nom des anneaux, dans l'ordre du pavé. */
const RING_LABELS = ['Simple', 'Double', 'Triple']

/** Habillage des deux camps du duel. */
const CAMPS = {
  [RED]: {
    label: 'Rouge',
    lower: 'rouge',
    letter: 'A',
    key: 'border-dart-red/50 bg-dart-red/15 text-dart-red',
    dim: 'border-dart-red/25 bg-dart-red/5 text-ink-500',
    slot: 'border-dart-red/50 bg-dart-red/10',
    text: 'text-dart-red',
    bg: 'bg-dart-red/10',
    swatch: 'rounded-full border-4 border-dart-red bg-transparent',
  },
  [GREEN]: {
    label: 'Vert',
    lower: 'vert',
    letter: 'B',
    key: 'border-dart-green/50 bg-dart-green/15 text-dart-green',
    dim: 'border-dart-green/25 bg-dart-green/5 text-ink-500',
    slot: 'border-dart-green/50 bg-dart-green/10',
    text: 'text-dart-green',
    bg: 'bg-dart-green/10',
    swatch: 'rounded-full border-4 border-dart-green bg-transparent',
  },
}

/** Habillage des verdicts : la couleur du camp pour une touche qui marque, neutre sinon. */
const TONE = {
  hit: { icon: 'check' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
}

const MISS_TONE = 'border-dart-red/45 bg-dart-red/10 text-dart-red active:bg-dart-red/20'

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`
const ringLabel = (factor) => RING_LABELS[factor - 1] ?? 'Simple'
const pointsLabel = (points) => (points === 0 ? '0 pt' : `${points} pt${points > 1 ? 's' : ''}`)
const signedPoints = (points) => (points === 0 ? '0 pt' : `+${points} pt${points > 1 ? 's' : ''}`)
const portionLabel = (number) => (segmentColor(number) === BLACK ? 'noire' : 'blanche')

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
const activeColor = () => guerreColor(state.activeIndex)
const campOf = (index) => CAMPS[guerreColor(index)]
const volleysOf = (index) => state.players[index].volleys.length

function newGame(names) {
  state = {
    round: 1,
    players: names.slice(0, DUEL_PLAYERS).map((name, index) => ({
      id: `p${index}`,
      name,
      score: 0,
      darts: 0,
      hits: 0,
      volleys: [],
    })),
    activeIndex: 0,
    volley: [],
    lastVolley: null,
    finished: false,
    winners: [],
    finishedAt: null,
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
 * Enregistre une fléchette sur un segment 1 à 20 : elle ne marque que si elle
 * tombe dans un anneau (Double ou Triple) de la couleur du joueur actif, et
 * vaut alors le numéro × 2. La troisième fléchette clôt la volée.
 */
function throwDart(number, factor) {
  if (!state || state.finished) return
  if (state.volley.length >= GUERRE_DARTS) return

  const player = activePlayer()
  const dart = sectorDart(number, factor)
  const { points } = gradeGuerreDart(dart, activeColor())

  snapshot()
  state.volley.push({ dart, points })
  player.darts += 1
  player.score += points
  if (points > 0) player.hits += 1
  multiplier = 1

  if (state.volley.length >= GUERRE_DARTS) {
    settleVolley()
    return
  }
  persist()
  rerender()
}

/** Enregistre une fléchette manquée ou dans le Bull : 0 pt, pour les deux camps. */
function throwMiss() {
  if (!state || state.finished) return
  if (state.volley.length >= GUERRE_DARTS) return

  const player = activePlayer()

  snapshot()
  state.volley.push({ dart: missDart(), points: 0 })
  player.darts += 1
  multiplier = 1

  if (state.volley.length >= GUERRE_DARTS) {
    settleVolley()
    return
  }
  persist()
  rerender()
}

/**
 * Clôt la volée et garde son récit ; le tour passe au joueur suivant — ou au
 * tour suivant quand le dernier joueur a lancé. Après la volée du joueur vert
 * au huitième tour, la partie s'arrête.
 */
function settleVolley() {
  const player = activePlayer()
  const total = state.volley.reduce((sum, entry) => sum + entry.points, 0)

  player.volleys.push(total)
  state.lastVolley = {
    playerIndex: state.activeIndex,
    playerName: player.name,
    entries: state.volley.slice(),
  }
  state.volley = []
  multiplier = 1

  if (state.activeIndex < state.players.length - 1) {
    state.activeIndex += 1
  } else if (state.round < GUERRE_ROUNDS) {
    state.round += 1
    state.activeIndex = 0
  } else {
    finishGame()
    return
  }
  persist()
  rerender()
}

/** Décompte final : le score le plus élevé, victoire partagée à égalité. */
function finishGame() {
  if (!state || state.finished) return
  state.finished = true
  state.winners = guerreLeaders(state.players)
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
  newGame(state.players.map((player) => player.name))
}

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  infoDialog(guerreCouleursRules())
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    id: 'guerrecouleurs',
    title: 'Guerre des Couleurs',
    subtitle: 'Joueur 1 : rouge · Joueur 2 : vert · 8 volées chacun',
    minPlayers: DUEL_PLAYERS,
    maxPlayers: DUEL_PLAYERS,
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
      title: 'Guerre des Couleurs',
      subtitle: subtitle(player),
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    playArea({
      header: playerStrip(state.players, state.activeIndex, stripValue, { subFor: stripSub }),
      panels: [statusPanel(player), volleyPanel()],
      controls: keypad(),
    }),
    bottomBar(),
  )
}

function bottomBar() {
  return actionBar([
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
  ])
}

function subtitle(player) {
  return `${player.name} · Volée ${state.round}/${GUERRE_ROUNDS} · ${player.score} pts`
}

function stripValue(player) {
  const index = state.players.indexOf(player)
  return String(state.players[index].score)
}

function stripSub(player) {
  const index = state.players.indexOf(player)
  return `${campOf(index).label} · ${volleysOf(index)}/${GUERRE_ROUNDS}`
}

/* ------------------------------------------------------------------ */
/* Le joueur au trait                                                  */
/* ------------------------------------------------------------------ */

function statusPanel(player) {
  const index = state.activeIndex
  const color = guerreColor(index)
  const camp = CAMPS[color]
  const last = state.volley.at(-1) ?? null

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'flex items-end justify-between gap-4' },
      el(
        'div',
        { class: 'min-w-0 pb-1' },
        el('p', { class: 'label-xs' }, `À jouer · Volée ${state.round} sur ${GUERRE_ROUNDS}`),
        el(
          'div',
          { class: 'mt-0.5 flex items-center gap-2' },
          swatch(camp.swatch, 14),
          el('p', { class: 'truncate text-xl font-bold text-ink-100' }, player.name),
        ),
        el('div', { class: 'mt-2' }, dartsDots(GUERRE_DARTS - state.volley.length)),
      ),
      el(
        'div',
        { class: 'shrink-0 text-right' },
        el('p', { class: 'label-xs' }, 'Points'),
        el(
          'p',
          { class: 'text-4xl leading-none font-extrabold tabular-nums text-ink-100' },
          String(player.score),
        ),
        el(
          'p',
          { class: `mt-1 text-xs font-semibold ${camp.text}` },
          `${camp.label} · ${volleysOf(index)}/${GUERRE_ROUNDS} volées`,
        ),
      ),
    ),
    last
      ? feedbackRow(last.points > 0 ? 'hit' : 'idle', lastDartText(last, color), color)
      : hintRow(color),
  )
}

/** Le récit du dernier jet de la volée en cours. */
function lastDartText(entry, color) {
  const label = dartZoneLabel(entry.dart)
  const grade = gradeGuerreDart(entry.dart, color)

  if (grade.own) {
    return `${label} : anneau ${CAMPS[grade.color].lower} — ${entry.dart.number} × ${GUERRE_MULTIPLIER} = ${pointsLabel(entry.points)}.`
  }
  if (grade.color !== null) {
    return `${label} : anneau ${CAMPS[grade.color].lower} (adversaire) — 0 pt.`
  }
  if (entry.dart.kind === 'sector') {
    return `${label} : portion ${portionLabel(entry.dart.number)} — 0 pt.`
  }
  return 'Manqué ou Bull : 0 pt.'
}

/** La consigne quand aucune fléchette n'est encore tombée dans la volée. */
function hintRow(color) {
  const camp = CAMPS[color]
  return feedbackRow(
    'idle',
    `Anneaux ${camp.lower}s : ${guerreNumbers(color).join(' · ')} — chaque touche vaut ${GUERRE_MULTIPLIER} × le numéro.`,
  )
}

/** Le ton du verdict : la couleur du camp pour une touche qui marque, neutre pour le reste. */
function feedbackRow(tone, text, color) {
  const camp = tone === 'hit' ? CAMPS[color] : null
  const style = camp ? { icon: TONE.hit.icon, text: camp.text, bg: camp.bg } : TONE.idle

  return el(
    'div',
    { class: `mt-2 flex items-center gap-2 rounded-xl px-3 py-2 ${style.bg}` },
    icon(style.icon, { size: 18, className: style.text }),
    el('p', { class: `min-w-0 flex-1 text-sm font-bold ${style.text}` }, text),
  )
}

/* ------------------------------------------------------------------ */
/* La volée                                                            */
/* ------------------------------------------------------------------ */

/** La volée en cours, ou celle du joueur précédent tant que la suivante n'a pas commencé. */
function volleyPanel() {
  const live = state.volley.length > 0 || !state.lastVolley
  const shown = live
    ? { playerIndex: state.activeIndex, playerName: activePlayer().name, entries: state.volley }
    : state.lastVolley
  const color = guerreColor(shown.playerIndex)
  const total = shown.entries.reduce((sum, entry) => sum + entry.points, 0)
  const heading = live
    ? `Volée en cours · ${shown.playerName}`
    : `Dernière volée · ${shown.playerName}`

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-2 flex items-baseline justify-between gap-3' },
      el('p', { class: 'label-xs truncate' }, heading),
      el(
        'p',
        {
          class: `shrink-0 text-base font-extrabold tabular-nums ${
            total > 0 ? CAMPS[color].text : 'text-ink-500'
          }`,
          dataset: { volleyTotal: String(total) },
        },
        pointsLabel(total),
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: GUERRE_DARTS }, (_, index) => slot(index, shown, live, color)),
    ),
  )
}

/** Une case de la volée : la fléchette tombée, son anneau et les points marqués. */
function slot(index, shown, live, color) {
  const entry = shown.entries[index] ?? null
  if (!entry) return emptySlot(index, live && index === shown.entries.length)

  const grade = gradeGuerreDart(entry.dart, color)
  const ring = grade.color
  const camp = grade.own ? CAMPS[ring] : null
  const textCls = camp ? camp.text : 'text-ink-500'
  const dartCls = camp ? camp.text : 'text-ink-300'
  const slotCls = camp ? camp.slot : 'border-ink-800 bg-ink-850'

  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-1.5 transition ${slotCls}`,
      'aria-label': `Fléchette ${index + 1} : ${dartZoneLabel(entry.dart)}, ${signedPoints(entry.points)}`,
    },
    el('p', { class: 'text-center text-xs font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    el(
      'div',
      { class: 'mt-1.5 flex items-center justify-center gap-1.5' },
      ring
        ? swatch(CAMPS[ring].swatch, 12)
        : el('span', { class: 'h-3 w-3 shrink-0 rounded-full border border-ink-700 bg-ink-800' }),
      el('span', { class: `truncate text-sm font-extrabold ${dartCls}` }, dartZoneLabel(entry.dart)),
    ),
    el(
      'p',
      { class: `mt-1 text-center text-xs font-bold tabular-nums ${textCls}` },
      signedPoints(entry.points),
    ),
  )
}

/** Une case encore vide : le jet attendu, ou un tiret pour une volée rejouée. */
function emptySlot(index, isNext) {
  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-1.5 transition ${
        isNext ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
      }`,
    },
    el('p', { class: 'text-center text-xs font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    el(
      'div',
      { class: 'mt-1.5 flex items-center justify-center gap-1.5' },
      el('span', {
        'aria-hidden': 'true',
        class: 'h-3 w-3 shrink-0 rounded-full border border-ink-700 bg-ink-800',
      }),
      el(
        'span',
        { class: `truncate text-sm font-extrabold ${isNext ? 'text-dart-amber' : 'text-ink-500'}` },
        isNext ? 'à lancer' : '—',
      ),
    ),
    el(
      'p',
      { class: `mt-1 text-center text-xs font-bold ${isNext ? 'text-dart-amber/60' : 'text-ink-500'}` },
      isNext ? '…' : '—',
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Pavé : les segments et leurs anneaux                                */
/* ------------------------------------------------------------------ */

function keypad() {
  const padLocked = state.finished || state.volley.length >= GUERRE_DARTS
  const nextSlot = Math.min(state.volley.length + 1, GUERRE_DARTS)
  const factor = multiplier
  const camp = CAMPS[activeColor()]

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-1.5 flex items-baseline justify-between gap-2' },
      el('p', { class: 'label-xs shrink-0' }, `Fléchette ${nextSlot} sur ${GUERRE_DARTS}`),
      el(
        'p',
        { class: 'hidden text-right text-xs font-semibold text-ink-400 min-[420px]:block' },
        `Volée ${state.round} sur ${GUERRE_ROUNDS} · ${camp.label} · ${ringLabel(factor)}`,
      ),
    ),
    multiplierBar(
      multiplier,
      (value) => {
        multiplier = value
        rerender()
      },
      { disabled: padLocked },
    ),
    el(
      'div',
      { class: 'mt-2 grid grid-cols-5 gap-1.5' },
      SEGMENTS.map((number) => segmentKey(number, padLocked)),
    ),
    el(
      'button',
      {
        type: 'button',
        disabled: padLocked,
        dataset: { action: 'miss' },
        'aria-label': 'Manqué ou Bull — 0 point',
        class: `mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border transition active:scale-[0.98] disabled:scale-100 disabled:opacity-25 ${MISS_TONE}`,
        onClick: throwMiss,
      },
      el('span', { class: 'text-xl leading-none font-extrabold' }, 'Manqué'),
      el('span', { class: 'text-xs font-bold opacity-80' }, 'ou Bull · 0 pt'),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, padHint(factor)),
  )
}

function padHint(factor) {
  const color = activeColor()
  const camp = CAMPS[color]
  if (factor === 1) {
    return 'Simple : rien ne marque. Choisissez Double ou Triple.'
  }
  return `${ringLabel(factor)} ${camp.lower} : ${GUERRE_MULTIPLIER} × le numéro. Les anneaux de l’autre couleur et le Bull : 0 pt.`
}

/**
 * Touche d'un segment : son numéro et les points qu'il rapportera avec
 * l'anneau choisi. Les anneaux de sa couleur s'allument à sa couleur ; ceux
 * de l'adversaire restent visibles, estompés, à 0 pt. Le multiplicateur est
 * capturé au rendu et remis à Simple après chaque jet.
 */
function segmentKey(number, padLocked) {
  const factor = multiplier
  const dart = sectorDart(number, factor)
  const color = activeColor()
  const { color: ring, own, points } = gradeGuerreDart(dart, color)
  const cls = own
    ? CAMPS[ring].key
    : ring
      ? CAMPS[ring].dim
      : 'border-ink-800 bg-ink-900 text-ink-500'
  const ringText =
    ring === null
      ? 'portion simple'
      : `anneau ${CAMPS[ring].lower}${own ? ', le vôtre' : ', adversaire'}`
  const aria = `Segment ${number} — ${dartZoneLabel(dart)}, ${ringText} : ${pointsLabel(points)}`

  return el(
    'button',
    {
      type: 'button',
      disabled: padLocked,
      dataset: { segment: String(number), mine: own ? 'true' : 'false', ring: ring ?? 'none' },
      'aria-label': aria,
      class: `flex h-12 flex-col items-center justify-center rounded-xl border px-1 leading-none transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${cls}`,
      onClick: () => throwDart(number, factor),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, String(number)),
    el(
      'span',
      { class: 'mt-1 text-[0.6875rem] leading-none font-bold tabular-nums' },
      pointsLabel(points),
    ),
  )
}

/** Pastille d'un camp : l'anneau coloré, évidé. */
function swatch(classes, size) {
  return el('span', {
    'aria-hidden': 'true',
    class: `inline-block shrink-0 ${classes}`,
    style: { width: `${size}px`, height: `${size}px` },
  })
}

/* ------------------------------------------------------------------ */
/* Fin de partie                                                       */
/* ------------------------------------------------------------------ */

const winnerNames = () => state.winners.map((index) => state.players[index].name)

/** « Alice gagne ! », ou « Égalité entre Alice et Bob ». */
function headline() {
  const names = winnerNames()
  if (names.length === 1) return `${names[0]} gagne !`
  if (names.length === 2) return `Égalité entre ${names[0]} et ${names[1]}`
  return `Égalité entre ${names.slice(0, -1).join(', ')} et ${names.at(-1)}`
}

function resultsSubtitle() {
  const top = state.players[state.winners[0]]
  if (state.winners.length > 1) return `${top.score} pts · même score : victoire partagée`
  return `${top.score} pts · ${countLabel(GUERRE_ROUNDS, 'volée')} par joueur`
}

function resultsView() {
  return resultView({
    eyebrow: `Guerre terminée · ${countLabel(GUERRE_ROUNDS, 'volée')} par joueur`,
    headline: headline(),
    subtitle: resultsSubtitle(),
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Camp', `${campOf(index).label} · joueur ${campOf(index).letter}`],
            ['Score final', `${player.score} pts`],
            ['Touches dans la couleur', player.hits],
            ['Fléchettes', player.darts],
            ['Volées jouées', player.volleys.length],
          ],
          { highlight: state.winners.includes(index) },
        ),
      ),
      detailCard(),
    ],
  })
}

/** Détail des volées : les points de chacune, teintés de la couleur du camp. */
function detailCard() {
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, 'Volée par volée'),
    el(
      'ul',
      { class: 'mt-3 flex flex-col gap-2' },
      state.players.map((player, index) => {
        const camp = campOf(index)
        return el(
          'li',
          { class: 'flex items-center gap-3' },
          el(
            'span',
            { class: 'min-w-0 flex-1 truncate text-sm font-semibold text-ink-300' },
            `${player.name} · ${camp.label}`,
          ),
          el(
            'div',
            { class: 'flex shrink-0 flex-wrap justify-end gap-1' },
            player.volleys.map((points, volleyIndex) =>
              el(
                'span',
                {
                  class: `flex h-7 min-w-8 items-center justify-center rounded-md px-1 text-xs font-bold tabular-nums ${
                    points > 0 ? `${camp.bg} ${camp.text}` : 'bg-ink-800 text-ink-500'
                  }`,
                  title: `Volée ${volleyIndex + 1} · ${pointsLabel(points)}`,
                },
                String(points),
              ),
            ),
          ),
        )
      }),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      `Chaque case donne les points de la volée : les anneaux de sa couleur, numéro × ${GUERRE_MULTIPLIER}.`,
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

/** Un joueur enregistré : des compteurs entiers, une liste de volées bornée. */
function isPlayer(player) {
  if (!player || typeof player.name !== 'string') return false
  if (!['score', 'darts', 'hits'].every((key) => Number.isInteger(player[key]) && player[key] >= 0)) {
    return false
  }
  if (!Array.isArray(player.volleys) || player.volleys.length > GUERRE_ROUNDS) return false
  if (!player.volleys.every((points) => Number.isInteger(points) && points >= 0)) return false
  return player.hits <= player.darts
}

/** Le score d'un joueur est la somme de ses volées closes, plus sa volée en cours s'il y est. */
function scoreMatches(saved, index) {
  const player = saved.players[index]
  const pending =
    index === saved.activeIndex && Array.isArray(saved.volley)
      ? saved.volley.reduce((sum, entry) => sum + entry.points, 0)
      : 0
  return player.score === player.volleys.reduce((sum, points) => sum + points, 0) + pending
}

/** Une fléchette enregistrée : une fléchette du jeu et les points qu'elle a marqués pour son camp. */
function isEntry(entry, color) {
  if (!entry || typeof entry !== 'object' || !isGuerreDart(entry.dart)) return false
  return Number.isInteger(entry.points) && entry.points === gradeGuerreDart(entry.dart, color).points
}

function isVolley(volley, color) {
  return Array.isArray(volley) && volley.length < GUERRE_DARTS && volley.every((entry) => isEntry(entry, color))
}

function isLastVolley(last) {
  if (last === null || last === undefined) return true
  if (!last || typeof last !== 'object' || typeof last.playerName !== 'string') return false
  if (last.playerIndex !== 0 && last.playerIndex !== 1) return false
  if (!Array.isArray(last.entries) || last.entries.length < 1 || last.entries.length > GUERRE_DARTS) return false
  const color = guerreColor(last.playerIndex)
  return last.entries.every((entry) => isEntry(entry, color))
}

function init() {
  const saved = load(KEY)
  const playerCount = Array.isArray(saved?.players) ? saved.players.length : 0
  const active = saved?.activeIndex === 0 || saved?.activeIndex === 1 ? guerreColor(saved.activeIndex) : RED

  const valid =
    saved &&
    Number.isInteger(saved.round) &&
    saved.round >= 1 &&
    saved.round <= GUERRE_ROUNDS &&
    Array.isArray(saved.players) &&
    saved.players.length === DUEL_PLAYERS &&
    saved.players.every(isPlayer) &&
    !saved.finished &&
    Number.isInteger(saved.activeIndex) &&
    saved.activeIndex >= 0 &&
    saved.activeIndex < playerCount &&
    isVolley(saved.volley, active) &&
    isLastVolley(saved.lastVolley) &&
    scoreMatches(saved, 0) &&
    scoreMatches(saved, 1)

  if (valid) {
    state = saved
    history = []
  }
  rerender()
}

init()
