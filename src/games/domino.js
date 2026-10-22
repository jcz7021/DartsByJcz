/**
 * Le Domino des Couleurs.
 *
 * Un enchaînement partagé par toute la table : la première fléchette colorée
 * ouvre la chaîne, puis chaque fléchette — de n'importe quel joueur — doit
 * tomber sur une couleur différente de celle du secteur précédent. Chaque
 * transition réussie rapporte 5 points ; la fléchette qui fait voir au domino
 * les quatre couleurs du plateau empoche 20 points de plus, et le compte des
 * couleurs repart à zéro — la chaîne peut refaire le tour.
 *
 * Les couleurs sont celles d'une cible réelle : les portions noires et crèmes,
 * et leurs anneaux — rouges sur les numéros noirs, verts sur les crèmes —, le
 * bullseye rouge (50) et le bull extérieur vert (25). Une fléchette hors cible
 * n'a pas de couleur : la chaîne l'ignore purement et simplement.
 *
 * Disposition : le domino d'abord — les dernières tuiles de la chaîne, la plus
 * récente cerclée d'ambre, et les quatre couleurs du tour en cours —, puis la
 * volée en trois cases, puis le pavé. Le pavé porte les couleurs réelles de la
 * cible et hache les touches de la couleur du secteur précédent : celles qui ne
 * marqueront rien. Cinq volées par joueur, le meilleur total l'emporte.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CREAM,
  DOMINO_DARTS,
  DOMINO_ROUNDS,
  DOMINO_TOUR_POINTS,
  DOMINO_TRANSITION_POINTS,
  GREEN,
  RED,
  ROULETTE_COLORS,
  SEGMENTS,
  bullDart,
  dartColor,
  dartZoneLabel,
  dominoLap,
  dominoVerdict,
  missDart,
  ringColor,
  sectorDart,
  segmentColor,
  segmentsIn,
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
const KEY = STORAGE_KEYS.domino

/** Tuiles de la chaîne montrées à l'écran : la queue du domino. */
const CHAIN_SHOWN = 6

/**
 * Habillage des quatre couleurs du plateau, celles de la Roulette-Couleur. La
 * portion noire a besoin d'un liseré pour se détacher du fond sombre, et son
 * anneau est rouge ; l'inverse vaut pour la crème.
 */
const COLORS = {
  [BLACK]: {
    label: 'Noir',
    portion: 'noire',
    key: 'border-ink-600 bg-dart-onyx text-ink-100',
    tile: 'border-ink-600 bg-dart-onyx text-ink-200',
    swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx',
  },
  [CREAM]: {
    label: 'Blanc',
    portion: 'blanche',
    key: 'border-dart-cream bg-dart-cream text-ink-950',
    tile: 'border-dart-cream bg-dart-cream text-ink-950',
    swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream',
  },
  [RED]: {
    label: 'Rouge',
    key: 'border-dart-red/50 bg-dart-red/15 text-dart-red',
    tile: 'border-dart-red/60 bg-dart-red/15 text-dart-red',
    swatch: 'rounded-full border-4 border-dart-red bg-transparent',
  },
  [GREEN]: {
    label: 'Vert',
    key: 'border-dart-green/50 bg-dart-green/15 text-dart-green',
    tile: 'border-dart-green/60 bg-dart-green/15 text-dart-green',
    swatch: 'rounded-full border-4 border-dart-green bg-transparent',
  },
}

/**
 * Habillage des verdicts. Le vert dit la transition, l'ambre le tour complet,
 * le rouge la couleur redoublée, et le neutre la fléchette qui n'a rien fait.
 */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  bonus: { icon: 'check', text: 'text-dart-amber', bg: 'bg-dart-amber/15' },
  bad: { icon: 'close', text: 'text-dart-red', bg: 'bg-dart-red/15' },
  hot: { icon: 'target', text: 'text-dart-amber', bg: 'bg-dart-amber/15' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
}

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

/** Fléchettes déjà lancées dans la volée — donc aussi la position courante. */
const thrown = () => state.volley.length

/** La couleur du secteur précédent — celle que la prochaine fléchette doit éviter. */
const chainColor = () => state.chain.at(-1)?.color ?? null

/** Les couleurs qui manquent encore au tour en cours. */
const missingColors = () => ROULETTE_COLORS.filter((color) => !state.seen.includes(color))

/** Les tours complets déjà tombés dans la partie, toutes mains confondues. */
const toursDone = () => state.players.reduce((sum, player) => sum + player.tours, 0)

/** « +3 », « −1 » : le signe collé au chiffre. */
const plus = (value) => `+${value}`

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

function newGame(names) {
  state = {
    rounds: DOMINO_ROUNDS,
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      score: 0,
      darts: 0,
      transitions: 0,
      faults: 0,
      tours: 0,
      best: 0,
      volleys: [],
    })),
    activeIndex: 0,
    round: 1,
    chain: [],
    seen: [],
    volley: [],
    lastVolley: null,
    finished: false,
    winners: [],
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
/* Déroulement d'une volée                                             */
/* ------------------------------------------------------------------ */

/**
 * Enregistre une fléchette. Son verdict est acquis aussitôt : une transition
 * marque 5 points, la quatrième couleur du tour en marque 20 de plus, et une
 * fléchette sur la couleur précédente ne marque rien — mais elle devient la
 * nouvelle couleur de la chaîne : c'est elle, désormais, qu'il faudra éviter.
 */
function throwDart(dart) {
  if (!state || state.finished || thrown() >= DOMINO_DARTS) return

  snapshot()
  const player = activePlayer()
  const from = chainColor()
  const verdict = dominoVerdict(dart, from)

  let bonus = 0
  if (verdict.color !== null) {
    state.chain.push({ color: verdict.color, label: dartZoneLabel(dart), player: player.name })
    const lap = dominoLap(state.seen, verdict.color)
    state.seen = lap.seen
    bonus = lap.bonus
  }

  const points = verdict.points + bonus
  player.score += points
  player.darts += 1
  if (verdict.kind === 'transition') player.transitions += 1
  if (verdict.kind === 'same') player.faults += 1
  if (bonus > 0) player.tours += 1

  state.volley.push({ dart, kind: verdict.kind, color: verdict.color, from, points: verdict.points, bonus })
  multiplier = 1

  if (thrown() >= DOMINO_DARTS) endTurn()
  else {
    persist()
    rerender()
  }
}

/** Clôt la volée : elle est tracée, et le tour passe au joueur suivant. */
function endTurn() {
  if (!state || state.finished) return

  recordVolley()
  state.volley = []
  multiplier = 1

  state.activeIndex = (state.activeIndex + 1) % state.players.length
  if (state.activeIndex === 0) state.round += 1

  if (state.round > state.rounds) {
    state.finished = true
    state.finishedAt = Date.now()
    state.winners = winners()
  }

  persist()
  rerender()
}

/**
 * Trace la volée écoulée — ses fléchettes, ses points, son tour complet — pour
 * le panneau qui la rejoue et pour le détail de fin de partie.
 */
function recordVolley() {
  if (state.volley.length === 0) return

  const player = activePlayer()
  const points = state.volley.reduce((sum, entry) => sum + entry.points + entry.bonus, 0)
  const bonus = state.volley.reduce((sum, entry) => sum + entry.bonus, 0)
  if (points > player.best) player.best = points

  player.volleys.push({ points, bonus })
  state.lastVolley = { playerName: player.name, entries: state.volley, points, bonus }
}

/** Indices des joueurs à égalité en tête : ils gagnent ensemble. */
function winners() {
  const best = Math.max(...state.players.map((player) => player.score))
  return state.players.map((player, index) => (player.score === best ? index : -1)).filter((i) => i >= 0)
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

function showRules() {
  infoDialog({
    title: 'Le Domino des Couleurs',
    subtitle: `Un domino partagé : ${DOMINO_TRANSITION_POINTS} points par couleur différente, ${DOMINO_TOUR_POINTS} par tour complet.`,
    children: [rulesList(), scaleLegend(), colorLegend()],
  })
}

/** Les règles, dans l'ordre où elles se jouent. */
function rulesList() {
  return el(
    'ul',
    { class: 'flex flex-col gap-2 text-sm text-ink-300' },
    ...[
      'La première fléchette colorée ouvre la chaîne — n’importe où, et sans marquer : c’est un départ, pas une transition.',
      `Chaque fléchette suivante, de n’importe quel joueur, doit tomber sur une couleur différente de celle du secteur précédent : ${DOMINO_TRANSITION_POINTS} points.`,
      'Une fléchette sur la couleur précédente ne marque rien — et devient à son tour la couleur à éviter.',
      'Une fléchette hors cible n’a pas de couleur : la chaîne reste sur la précédente.',
      `Quand la chaîne a vu les quatre couleurs, la fléchette qui complète le tour rapporte ${DOMINO_TOUR_POINTS} points de plus, et le compte des couleurs repart à zéro.`,
      `${countLabel(DOMINO_ROUNDS, 'volée')} de ${DOMINO_DARTS} fléchettes par joueur, le score cumulé le plus élevé l’emporte.`,
    ].map((rule) =>
      el(
        'li',
        { class: 'flex gap-2' },
        el('span', { class: 'text-dart-red' }, '·'),
        el('span', {}, rule),
      ),
    ),
  )
}

/** Barème, ligne par ligne. */
function scaleLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-850 p-3' },
    [
      ['Transition réussie', `${plus(DOMINO_TRANSITION_POINTS)} points`],
      ['Couleur redoublée', 'aucun point'],
      ['Fléchette hors cible', 'la chaîne ne bouge pas'],
      ['Tour des quatre couleurs', `${plus(DOMINO_TOUR_POINTS)} points`],
    ].map(([label, value]) =>
      el(
        'div',
        { class: 'flex items-baseline justify-between gap-3' },
        el('span', { class: 'text-xs font-semibold text-ink-300' }, label),
        el('span', { class: 'shrink-0 text-xs font-bold tabular-nums text-ink-100' }, value),
      ),
    ),
  )
}

/** Les quatre couleurs du plateau, et ce qu'elles couvrent sur la cible. */
function colorLegend() {
  const LEGENDS = {
    [BLACK]: 'Portions des numéros noirs, en simple',
    [CREAM]: 'Portions des numéros blancs, en simple',
    [RED]: 'Anneaux des numéros noirs (doubles et triples), et bullseye',
    [GREEN]: 'Anneaux des numéros blancs, et bull extérieur',
  }

  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    ROULETTE_COLORS.map((color) =>
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        el(
          'div',
          { class: 'flex items-center gap-2' },
          swatch(color, 14),
          el('p', { class: 'text-xs font-bold text-ink-200' }, COLORS[color].label),
        ),
        el('p', { class: 'mt-1.5 text-xs font-semibold text-ink-400' }, LEGENDS[color]),
        color === BLACK || color === CREAM
          ? el(
              'p',
              { class: 'mt-0.5 text-xs font-semibold tabular-nums text-ink-500' },
              segmentsIn(color).join(' · '),
            )
          : null,
      ),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    title: 'Le Domino des Couleurs',
    subtitle: 'Enchaînez sans jamais redoubler',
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
      title: 'Le Domino des Couleurs',
      // Rappel permanent : le bandeau de joueurs défile hors écran.
      subtitle: `${player.name} · volée ${state.round}/${state.rounds} · ${player.score} pts`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-44' },
      playerStrip(state.players, state.activeIndex, (other) => String(other.score), {
        subFor: (other) =>
          `volée ${Math.min(other.volleys.length + 1, state.rounds)}/${state.rounds}`,
      }),
      chainPanel(),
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

/* ------------------------------------------------------------------ */
/* Le domino                                                           */
/* ------------------------------------------------------------------ */

/**
 * Le domino : la queue de la chaîne, tuile par tuile, la plus récente cerclée
 * d'ambre — c'est le secteur précédent, celui que la prochaine fléchette doit
 * éviter. Sous les tuiles, les quatre couleurs du tour en cours, allumées
 * quand la chaîne les a vues depuis le dernier tour complet.
 */
function chainPanel() {
  const color = chainColor()

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-center justify-between gap-3' },
      el('p', { class: 'label-xs' }, 'La chaîne'),
      dartsDots(DOMINO_DARTS - thrown()),
    ),
    chainStrip(),
    el(
      'div',
      { class: 'mt-3 flex items-center justify-between gap-3 border-t border-ink-800 pt-3' },
      el('p', { class: 'label-xs' }, 'Le tour des quatre couleurs'),
      toursDone() > 0
        ? el('span', { class: 'shrink-0 text-[0.6875rem] font-bold text-dart-amber' }, `${toursDone()} × ${plus(DOMINO_TOUR_POINTS)}`)
        : null,
    ),
    el(
      'div',
      { class: 'mt-2 flex flex-wrap gap-1.5' },
      ROULETTE_COLORS.map((entry) => lapChip(entry)),
    ),
    el(
      'p',
      { class: 'mt-3 text-center text-xs font-semibold text-ink-400' },
      color === null
        ? 'La chaîne est vide : n’importe quelle couleur l’ouvre.'
        : `La prochaine fléchette doit éviter le ${COLORS[color].label.toLowerCase()}.`,
    ),
  )
}

/** La queue du domino : les dernières tuiles, la plus récente cerclée d'ambre. */
function chainStrip() {
  const tail = state.chain.slice(-CHAIN_SHOWN)
  const hidden = state.chain.length - tail.length

  if (tail.length === 0) {
    return el(
      'p',
      {
        class:
          'rounded-xl border border-dashed border-ink-700 bg-ink-850 px-3 py-5 text-center text-xs font-semibold text-ink-500',
      },
      'Le domino attend sa première fléchette colorée.',
    )
  }

  return el(
    'div',
    { class: 'flex items-center gap-1.5 overflow-x-auto' },
    hidden > 0
      ? el('span', { class: 'shrink-0 text-xs font-bold text-ink-600' }, `+${hidden}`)
      : null,
    ...tail.map((tile, index) => chainTile(tile, index === tail.length - 1)),
  )
}

/** Une tuile du domino : sa couleur, le jet qui l'a posée, et qui l'a posée. */
function chainTile(tile, latest) {
  return el(
    'div',
    {
      class: `flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border px-0.5 text-center text-[0.625rem] leading-none font-bold ${
        COLORS[tile.color].tile
      }${latest ? ' ring-2 ring-dart-amber' : ''}`,
      title: `${tile.player} · ${COLORS[tile.color].label} (${tile.label})`,
    },
    tile.label,
  )
}

/** Une des quatre couleurs du tour : allumée quand la chaîne l'a vue. */
function lapChip(color) {
  const seen = state.seen.includes(color)

  return el(
    'span',
    {
      class: `flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition ${
        seen
          ? 'border-dart-amber/60 bg-dart-amber/10 text-dart-amber'
          : 'border-ink-700 bg-ink-900/60 text-ink-500'
      }`,
      'aria-label': `${COLORS[color].label}${seen ? ', vue dans ce tour' : ', pas encore vue dans ce tour'}`,
    },
    swatch(color, 12),
    COLORS[color].label,
  )
}

/* ------------------------------------------------------------------ */
/* La volée                                                            */
/* ------------------------------------------------------------------ */

/**
 * La volée du tour : trois cases, une par fléchette. Chacune porte la zone
 * touchée, sa couleur sur la cible, et ce qu'elle a marqué — la transition en
 * vert, le tour complet en ambre, la couleur redoublée en rouge.
 *
 * La volée se clôt dès la troisième fléchette : tant qu'aucune n'est lancée,
 * le panneau rejoue celle du joueur précédent.
 */
function volleyPanel() {
  const replay = state.volley.length === 0 ? state.lastVolley : null
  const shown = replay ?? { playerName: activePlayer().name, entries: state.volley }
  const live = replay === null
  const points = shown.entries.reduce((sum, entry) => sum + entry.points + entry.bonus, 0)
  const bonus = shown.entries.reduce((sum, entry) => sum + entry.bonus, 0)

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el('p', { class: 'label-xs' }, live || !state.lastVolley ? 'Volée du tour' : `Volée de ${shown.playerName}`),
      points > 0
        ? el(
            'p',
            { class: 'flex items-baseline gap-1.5 text-lg font-extrabold tabular-nums' },
            el('span', { class: 'text-dart-green' }, plus(points - bonus)),
            bonus > 0 ? el('span', { class: 'text-dart-amber' }, plus(bonus)) : null,
          )
        : null,
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: DOMINO_DARTS }, (_, index) => slot(index, shown, live && index === thrown())),
    ),
    feedback(),
  )
}

/** Une fléchette : la zone touchée, sa couleur, et ce qu'elle a marqué. */
function slot(index, shown, live) {
  const entry = shown?.entries[index] ?? null

  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-2 transition ${
        live ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
      }`,
    },
    el('p', { class: 'text-center text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    entry ? zoneLine(entry.dart) : pendingLine(live),
    entry ? verdictLine(entry) : pendingVerdict(live),
  )
}

/** Le jet reçu : son libellé, et la couleur de sa zone sur la cible. */
function zoneLine(dart) {
  const color = dartColor(dart)

  return el(
    'div',
    { class: 'mt-1.5 flex items-center justify-center gap-1.5' },
    color
      ? swatch(color, 12)
      : el('span', { class: 'h-3 w-3 shrink-0 rounded-full border border-ink-700 bg-ink-800' }),
    el(
      'span',
      { class: `truncate text-xs font-bold ${color ? 'text-ink-200' : 'text-ink-500'}` },
      dartZoneLabel(dart),
    ),
  )
}

/** La case encore vide : le jet attendu, ou un tiret pour une volée rejouée. */
function pendingLine(live) {
  return el(
    'div',
    { class: 'mt-1.5 flex items-center justify-center gap-1.5' },
    el('span', { class: 'h-3 w-3 shrink-0 rounded-full border border-ink-700 bg-ink-800' }),
    el(
      'span',
      { class: `truncate text-xs font-bold ${live ? 'text-dart-amber' : 'text-ink-600'}` },
      live ? 'à jouer' : '—',
    ),
  )
}

/** Le compte d'une case vide, aligné sur celui des cases remplies. */
const pendingVerdict = (live) =>
  el(
    'p',
    { class: `mt-1.5 text-center text-xs font-bold ${live ? 'text-dart-amber/60' : 'text-ink-700'}` },
    live ? '…' : '—',
  )

/** Ce que la fléchette a marqué, dans la case de la volée. */
function verdictLine(entry) {
  if (entry.kind === 'opening') {
    return el('p', { class: 'mt-1.5 text-center text-xs font-bold text-dart-amber' }, 'ouvre')
  }
  if (entry.kind === 'same') {
    return el('p', { class: 'mt-1.5 text-center text-xs font-bold text-dart-red' }, 'même couleur')
  }
  if (entry.kind === 'miss') {
    return el('p', { class: 'mt-1.5 text-center text-xs font-bold text-ink-500' }, 'hors chaîne')
  }

  return el(
    'p',
    { class: 'mt-1.5 flex items-baseline justify-center gap-1.5 text-xs font-bold tabular-nums' },
    el('span', { class: 'text-dart-green' }, plus(entry.points)),
    entry.bonus > 0 ? el('span', { class: 'text-dart-amber' }, plus(entry.bonus)) : null,
  )
}

/**
 * Le verdict du tour : le récit du dernier jet, ou, à l'ouverture d'une volée,
 * l'alerte du tour complet — une seule couleur manque —, sinon la promesse du
 * barème.
 */
function feedback() {
  const player = activePlayer()

  if (thrown() > 0) {
    const entry = state.volley.at(-1)
    return feedbackRow(toneOf(entry), storyOf(entry, player.name))
  }

  const missing = missingColors()
  if (missing.length === 1) {
    return feedbackRow(
      'hot',
      `À ${player.name} : plus que le ${COLORS[missing[0]].label.toLowerCase()} pour compléter le tour — ${plus(DOMINO_TOUR_POINTS)} points en jeu.`,
    )
  }

  return feedbackRow(
    'idle',
    `À ${player.name} : ${DOMINO_TRANSITION_POINTS} points par couleur différente, ${plus(DOMINO_TOUR_POINTS)} de plus au tour complet des quatre.`,
  )
}

/** Le ton du verdict : la transition, le tour complet, ou la couleur redoublée. */
const toneOf = (entry) =>
  entry.bonus > 0 ? 'bonus' : entry.kind === 'transition' ? 'good' : entry.kind === 'same' ? 'bad' : 'idle'

/** Le dernier jet, raconté avec la couleur d'où il part et celle qu'il pose. */
function storyOf(entry, playerName) {
  switch (entry.kind) {
    case 'opening':
      return `Le ${COLORS[entry.color].label.toLowerCase()} ouvre la chaîne (${dartZoneLabel(entry.dart)}) — les suivantes devront l’éviter.`
    case 'same':
      return `${COLORS[entry.color].label} sur ${COLORS[entry.color].label.toLowerCase()} : même couleur, rien à marquer — et c’est désormais elle qu’il faut éviter.`
    case 'miss':
      return entry.from === null
        ? 'Manqué : la chaîne reste vide, la prochaine fléchette l’ouvrira.'
        : `Manqué : la chaîne reste sur du ${COLORS[entry.from].label.toLowerCase()}.`
    default: {
      const base = `${COLORS[entry.from].label} → ${COLORS[entry.color].label} : ${plus(entry.points)} points pour ${playerName}.`
      return entry.bonus > 0
        ? `${base} Et le tour des quatre couleurs tombe : ${plus(entry.bonus)} !`
        : base
    }
  }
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

const padLocked = () => state.finished || thrown() >= DOMINO_DARTS

/** La couleur du secteur précédent : celle que le pavé hache. */
const forbiddenColor = () => chainColor()

/**
 * La couleur qui compléterait le tour des quatre — si le mode courant peut la
 * donner. En Double et Triple, le pavé ne porte que du rouge et du vert : un
 * noir ou un blanc manquant attendra le retour en Simple.
 */
function closingColor() {
  const missing = missingColors()
  if (missing.length !== 1) return null

  const color = missing[0]
  if (color === forbiddenColor()) return null
  if (color === BLACK || color === CREAM) return multiplier === 1 ? color : null

  return color
}

function keypad() {
  const locked = padLocked()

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
 * Touche d'un secteur. Le pavé porte les couleurs réelles de la cible : la
 * portion en Simple, l'anneau en Double et Triple. Les touches de la couleur du
 * secteur précédent sont hachurées — elles ne marqueront rien —, et celle qui
 * compléterait le tour des quatre s'entoure d'ambre.
 *
 * Le multiplicateur est capturé au rendu : il est remis à 1 après chaque
 * fléchette, or le libellé annoncé doit décrire le jet réel.
 */
function numberKey(number, locked) {
  const factor = multiplier
  const ring = factor > 1
  const color = ring ? ringColor(number) : segmentColor(number)
  const forbidden = color === forbiddenColor()
  const closing = color === closingColor()

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      'aria-label': `${number}${['', ' simple', ' double', ' triple'][factor]}, ${
        ring ? `anneau ${COLORS[color].label.toLowerCase()}` : `portion ${COLORS[color].portion}`
      }${forbidden ? ' — couleur du secteur précédent, ne marque rien' : ''}${
        closing ? ', complète le tour des quatre couleurs' : ''
      }`,
      class: `relative flex h-16 items-center justify-center rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${forbidden ? ' key-forbidden' : ''}${closing ? ' ring-2 ring-inset ring-dart-amber' : ''}`,
      onClick: () => throwDart(sectorDart(number, factor)),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
  )
}

/**
 * Touche du centre. Le bull extérieur (25) est vert, le bullseye (50) rouge :
 * deux couleurs du domino comme les autres, à cette réserve qu'ils sont les
 * seuls à les porter quand le pavé est en Simple.
 */
function bullKey(value, locked) {
  const color = value === 25 ? GREEN : RED
  const forbidden = color === forbiddenColor()
  const closing = color === closingColor()

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 25 ? 'bull25' : 'bull50' },
      'aria-label': `${value === 25 ? 'Bull extérieur 25' : 'Bullseye 50'}, ${COLORS[color].label.toLowerCase()}${
        forbidden ? ' — couleur du secteur précédent, ne marque rien' : ''
      }${closing ? ', complète le tour des quatre couleurs' : ''}`,
      class: `relative flex h-14 items-center justify-center rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${forbidden ? ' key-forbidden' : ''}${closing ? ' ring-2 ring-inset ring-dart-amber' : ''}`,
      onClick: () => throwDart(bullDart(value)),
    },
    el('span', { class: 'text-lg leading-none font-extrabold tabular-nums' }, value === 25 ? '25' : 'Bull'),
  )
}

function padHint() {
  const color = forbiddenColor()
  if (color === null) return 'N’importe quelle couleur ouvre la chaîne : ce premier jet ne marque pas.'

  const base = `Les touches hachurées portent la couleur du secteur précédent (${COLORS[color].label.toLowerCase()}) : elles ne marquent rien.`

  return closingColor() !== null ? `${base} Le liseré ambre complète le tour.` : base
}

/** Pastille d'une couleur : portion carrée, anneau circulaire et évidé. */
function swatch(color, size) {
  return el('span', {
    'aria-hidden': 'true',
    class: `inline-block shrink-0 ${COLORS[color].swatch}`,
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

function resultsView() {
  const names = winnerNames()
  const best = state.players[state.winners[0]]

  return resultView({
    eyebrow: `${countLabel(state.rounds, 'volée')} par joueur`,
    headline: headline(),
    subtitle:
      names.length === 1
        ? `${best.score} points · ${countLabel(best.transitions, 'transition')} · ${countLabel(best.tours, 'tour')} complet${best.tours > 1 ? 's' : ''}`
        : 'Personne ne se détache : la partie se rejoue.',
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Score total', player.score],
            ['Transitions réussies', player.transitions],
            ['Tours complets', player.tours],
            ['Couleurs redoublées', player.faults],
            ['Meilleure volée', player.best],
            ['Fléchettes lancées', player.darts],
          ],
          { highlight: state.winners.includes(index) },
        ),
      ),
      chainCard(),
      detailCard(),
    ],
  })
}

/** Le domino de la partie, dans l'ordre où il s'est posé. */
function chainCard() {
  const shown = state.chain.slice(-40)
  const hidden = state.chain.length - shown.length

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el('p', { class: 'label-xs' }, 'La chaîne de la partie'),
      el('p', { class: 'text-xs font-semibold tabular-nums text-ink-500' }, countLabel(state.chain.length, 'tuile')),
    ),
    el(
      'div',
      { class: 'flex flex-wrap gap-1.5' },
      hidden > 0 ? el('span', { class: 'self-center text-xs font-bold text-ink-600' }, `+${hidden}`) : null,
      ...shown.map((tile) => chainTile(tile, false)),
    ),
  )
}

/** Détail des volées : les points de chacune, le tour complet en ambre. */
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
                  class: `flex h-7 w-9 items-center justify-center rounded-md text-xs font-bold tabular-nums ${volleyTone(volley)}`,
                  title: `Volée ${index + 1} · ${volley.points} points${
                    volley.bonus > 0 ? ` · tour complet (+${volley.bonus})` : ''
                  }`,
                },
                volley.points,
              ),
            ),
            // Aligne les lignes quand les joueurs n'ont pas joué le même nombre de volées.
            Array.from({ length: longest - player.volleys.length }, () =>
              el('span', { class: 'h-7 w-9 rounded-md bg-ink-850' }),
            ),
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      `Vert : transitions réussies. Ambre : tour des quatre couleurs complet (${plus(DOMINO_TOUR_POINTS)}). Gris : volée sans rien.`,
    ),
  )
}

/** Habillage d'une volée selon ce qu'elle a marqué. */
function volleyTone(volley) {
  if (volley.bonus > 0) return 'bg-dart-amber/15 text-dart-amber'
  if (volley.points > 0) return 'bg-dart-green/15 text-dart-green'
  return 'bg-ink-800 text-ink-400'
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

function init() {
  const saved = load(KEY)
  if (saved?.players?.length && Array.isArray(saved.chain) && !saved.finished) {
    state = saved
    history = []
  }
  rerender()
}

init()

