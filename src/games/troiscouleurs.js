/**
 * Trois Couleurs.
 *
 * Principe : exploiter noir, blanc et bull comme trois camps à valider.
 *
 * Objectifs, dans n'importe quel ordre :
 * 1. Toucher 3 chiffres noirs différents (20, 18, 13, 10, 2, 3, 7, 8, 14, 12)
 * 2. Toucher 3 chiffres blancs différents (1, 4, 5, 6, 9, 11, 15, 16, 17, 19)
 * 3. Toucher le bull 2 fois (25 ou 50)
 *
 * Règles :
 * 1. 3 fléchettes par tour.
 * 2. Un chiffre déjà coché ne compte plus ; l'anneau ne change rien.
 * 3. Le premier à valider les trois objectifs gagne.
 *
 * Disposition : le bandeau des joueurs, les trois objectifs et leur
 * progression, la volée en cours, puis le pavé. Les numéros déjà cochés
 * s'affichent en clair dans leur objectif, et le pavé cercle d'ambre les
 * touches qui feraient encore avancer un camp.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CREAM,
  SEGMENTS,
  TROIS_COULEURS_DARTS,
  TROIS_COULEURS_OBJECTIVES,
  applyTroisCouleursDart,
  bullDart,
  dartZoneLabel,
  hasWonTroisCouleurs,
  missDart,
  sectorDart,
  segmentColor,
  troisCouleursDone,
  troisCouleursLeads,
  troisCouleursObjective,
  troisCouleursObjectivesDone,
  troisCouleursProgress,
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
const KEY = STORAGE_KEYS.troisCouleurs

/** Couleurs réelles des touches sur la cible. */
const COLORS = {
  [BLACK]: {
    label: 'Noir',
    key: 'border-ink-600 bg-dart-onyx text-ink-100',
  },
  [CREAM]: {
    label: 'Blanc',
    key: 'border-dart-cream bg-dart-cream text-ink-950',
  },
}

/** Habillage des messages de la volée. */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15', border: 'border-dart-green/40' },
  hot: { icon: 'arrow', text: 'text-dart-amber', bg: 'bg-dart-amber/10', border: 'border-dart-amber/50' },
  idle: { icon: 'info', text: 'text-ink-400', bg: 'bg-ink-850', border: 'border-ink-800' },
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
const thrown = () => state.turnDarts.length
const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

const targetOf = (objective) => objective.target

const marksOf = (player, objective) => {
  if (objective.id === 'bull') return (player.bulls ?? []).map((value) => (value === 50 ? 'Bull' : '25'))
  return (player[objective.id === 'black' ? 'blacks' : 'whites'] ?? []).map(String)
}

const progressOf = (player, objective) =>
  Math.min(troisCouleursProgress(player, objective.id), targetOf(objective))

function newGame(names) {
  state = {
    // Marque le format de la partie : une sauvegarde d'une autre version n'est
    // pas reprise.
    dartsPerTurn: TROIS_COULEURS_DARTS,
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      blacks: [],
      whites: [],
      bulls: [],
      volleys: [],
      darts: 0,
    })),
    activeIndex: 0,
    round: 1,
    turnDarts: [],
    lastVolley: null,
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
  remove(KEY)
  state = null
  history = []
  multiplier = 1
  rerender()
}

/* ------------------------------------------------------------------ */
/* Déroulement du jeu                                                  */
/* ------------------------------------------------------------------ */

function throwDart(dart) {
  if (!state || state.finished) return
  if (thrown() >= TROIS_COULEURS_DARTS) return

  const player = activePlayer()
  snapshot()

  const res = applyTroisCouleursDart(player, dart)
  state.turnDarts.push({
    dart,
    slot: res.slot,
    number: res.number,
    hit: res.hit,
    duplicate: res.duplicate,
    status: res.status,
    completed: res.completed?.id ?? null,
    progress: res.progress,
  })

  // L'anneau ne change rien à la progression : le multiplicateur revient à
  // Simple après chaque fléchette.
  multiplier = 1

  if (res.won) {
    finishGame()
  } else if (thrown() >= TROIS_COULEURS_DARTS) {
    endTurn()
  } else {
    persist()
    rerender()
  }
}

function endTurn() {
  if (!state || state.finished) return

  const player = activePlayer()
  player.darts += state.turnDarts.length
  player.volleys.push({
    round: state.round,
    darts: [...state.turnDarts],
    hits: state.turnDarts.filter((entry) => entry.hit).length,
  })

  state.lastVolley = {
    playerName: player.name,
    turnDarts: [...state.turnDarts],
  }

  state.turnDarts = []
  multiplier = 1

  const nextIndex = (state.activeIndex + 1) % state.players.length
  if (nextIndex === 0) state.round += 1
  state.activeIndex = nextIndex

  persist()
  rerender()
}

function finishGame() {
  const player = activePlayer()
  player.darts += state.turnDarts.length
  player.volleys.push({
    round: state.round,
    darts: [...state.turnDarts],
    hits: state.turnDarts.filter((entry) => entry.hit).length,
  })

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
  multiplier = 1
  persist()
  rerender()
}

/* ------------------------------------------------------------------ */
/* Navigation & modales                                                */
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
    title: 'Trois Couleurs',
    subtitle: 'Noir, blanc et bull : trois camps à valider.',
    children: [
      el(
        'div',
        { class: 'flex flex-col gap-3 text-sm text-ink-300' },
        el(
          'p',
          { class: 'font-semibold text-ink-100' },
          'Chaque joueur doit valider ses trois objectifs, dans n’importe quel ordre :',
        ),
        el(
          'ul',
          { class: 'flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-850 p-3' },
          ...TROIS_COULEURS_OBJECTIVES.map((objective) =>
            el(
              'li',
              { class: 'flex items-start gap-2' },
              objectiveGlyph(objective, false),
              el(
                'div',
                { class: 'min-w-0 flex-1' },
                el('strong', { class: 'text-ink-100' }, objective.title),
                el('span', { class: 'block text-xs text-ink-400' }, objective.hint),
              ),
            ),
          ),
        ),
        el(
          'ul',
          { class: 'flex flex-col gap-1.5' },
          ...[
            `${TROIS_COULEURS_DARTS} fléchettes par tour.`,
            'Les objectifs peuvent être validés dans n’importe quel ordre.',
            'Chaque chiffre ne compte qu’une fois par couleur : un 20 en simple, double ou triple reste le même 20.',
            'Le bull compte à chaque fléchette : 25 ou 50, mais il en faut deux pour valider son objectif.',
            'L’anneau ne change rien — un double 20 reste un chiffre noir.',
            'Le premier à valider les trois objectifs gagne la partie !',
          ].map((rule) =>
            el(
              'li',
              { class: 'flex gap-2' },
              el('span', { class: 'text-dart-red' }, '·'),
              el('span', {}, rule),
            ),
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
    title: 'Trois Couleurs',
    subtitle: 'Noir, blanc et bull : trois objectifs à valider',
    minPlayers: 1,
    maxPlayers: 8,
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
      title: 'Trois Couleurs',
      subtitle: `${player.name} · ${troisCouleursObjectivesDone(player)}/3 objectifs`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-40' },
      playerStrip(
        state.players,
        state.activeIndex,
        (other) => `${troisCouleursObjectivesDone(other)}/3`,
        {
          subFor: (other) =>
            hasWonTroisCouleurs(other)
              ? 'Trois Couleurs !'
              : `${other.blacks.length}/3 noirs · ${other.whites.length}/3 blancs · ${other.bulls.length}/2 bull`,
        },
      ),
      objectivesCard(player),
      volleyCard(),
      keypad(player),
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
        'Fin du tour',
        icon('forward', { size: 18 }),
      ),
    ]),
  )
}

/** Le pictogramme d'un objectif : pastille noire, pastille blanche ou cible. */
function objectiveGlyph(objective, done) {
  if (done) {
    return el(
      'span',
      {
        class:
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-dart-green text-ink-950',
      },
      icon('check', { size: 16, strokeWidth: 3 }),
    )
  }

  if (objective.id === 'bull') {
    return el(
      'span',
      {
        class:
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink-700 bg-ink-850 text-dart-red',
      },
      icon('target', { size: 17 }),
    )
  }

  const black = objective.id === 'black'
  return el(
    'span',
    {
      class: `flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
        black ? 'border-ink-600 bg-dart-onyx' : 'border-dart-cream/70 bg-dart-cream'
      }`,
    },
    el('span', {
      class: `h-3.5 w-3.5 rounded-full border ${
        black ? 'border-ink-500 bg-ink-900' : 'border-ink-700/40 bg-ink-900/10'
      }`,
    }),
  )
}

/** Carte des trois objectifs et de leur progression. */
function objectivesCard(player) {
  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-center justify-between' },
      el('p', { class: 'label-xs' }, 'Objectifs à valider'),
      el(
        'span',
        {
          class: `rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
            troisCouleursObjectivesDone(player) === TROIS_COULEURS_OBJECTIVES.length
              ? 'bg-dart-green/20 text-dart-green'
              : 'bg-dart-amber/15 text-dart-amber'
          }`,
        },
        `${troisCouleursObjectivesDone(player)} / 3 validés`,
      ),
    ),
    el(
      'div',
      { class: 'flex flex-col gap-2' },
      ...TROIS_COULEURS_OBJECTIVES.map((objective) => objectiveRow(player, objective)),
    ),
  )
}

function objectiveRow(player, objective) {
  const done = troisCouleursDone(player, objective.id)
  const progress = progressOf(player, objective)
  const marks = marksOf(player, objective)

  return el(
    'div',
    {
      class: `flex items-center gap-3 rounded-xl border p-2.5 transition ${
        done
          ? 'border-dart-green/40 bg-dart-green/10'
          : 'border-ink-800/80 bg-ink-850/60'
      }`,
    },
    objectiveGlyph(objective, done),
    el(
      'div',
      { class: 'min-w-0 flex-1' },
      el(
        'div',
        { class: 'flex items-center justify-between gap-2' },
        el(
          'p',
          {
            class: `text-sm font-bold leading-snug ${done ? 'text-ink-100 line-through decoration-dart-green/60' : 'text-ink-200'}`,
          },
          objective.title,
        ),
        el(
          'span',
          {
            class: `shrink-0 text-xs font-extrabold tabular-nums ${
              done ? 'text-dart-green' : 'text-ink-400'
            }`,
          },
          `${progress}/${targetOf(objective)}`,
        ),
      ),
      el(
        'div',
        { class: 'mt-1.5 flex flex-wrap items-center gap-1.5' },
        ...Array.from({ length: targetOf(objective) }, (_, index) => {
          const mark = marks[index]
          return el(
            'span',
            {
              class: `flex h-5 min-w-6 items-center justify-center rounded-md px-1 text-[0.625rem] font-bold tabular-nums ${
                mark
                  ? 'border border-dart-green/40 bg-dart-green/15 text-dart-green'
                  : 'border border-dashed border-ink-700 text-ink-600'
              }`,
            },
            mark ?? '—',
          )
        }),
      ),
    ),
  )
}

/** Volée en cours ou précédente. */
function volleyCard() {
  const live = thrown() > 0
  const opening = !live && !state.lastVolley
  const shown = live
    ? { playerName: activePlayer().name, darts: state.turnDarts }
    : state.lastVolley
  const entries = shown?.darts ?? shown?.turnDarts ?? []

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-center justify-between' },
      el('p', { class: 'label-xs' }, live || opening ? 'Volée en cours' : `Dernière volée (${shown?.playerName})`),
      dartsDots(TROIS_COULEURS_DARTS - thrown(), TROIS_COULEURS_DARTS),
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: TROIS_COULEURS_DARTS }, (_, index) =>
        slot(index, entries[index] ?? null, live && index === thrown()),
      ),
    ),
    feedbackRow(entries, live),
  )
}

function slot(index, entry, isNext) {
  const note = entryNote(entry)
  const tone = entry ? entryTone(entry) : null

  return el(
    'div',
    {
      class: `flex flex-col items-center justify-center rounded-xl border p-2 min-h-16 transition ${
        entry
          ? tone.border
          : isNext
            ? 'border-dart-amber/60 bg-dart-amber/10'
            : 'border-ink-800/60 bg-ink-900/40'
      }`,
    },
    el('span', { class: 'text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    entry
      ? el('span', { class: `text-base font-extrabold tabular-nums ${tone.text}` }, dartZoneLabel(entry.dart))
      : isNext
        ? el('span', { class: 'text-xs font-bold text-dart-amber animate-pulse' }, 'À lancer')
        : el('span', { class: 'text-xs text-ink-600' }, '—'),
    entry
      ? el('span', { class: `mt-0.5 text-center text-[0.5625rem] font-bold ${tone.note}` }, note)
      : null,
  )
}

/** Ce que la fléchette a changé pour son camp. */
function entryNote(entry) {
  if (!entry) return ''
  if (entry.completed) return 'Objectif ✓'
  if (entry.status === 'marked' && entry.slot === 'bull') return `Bull ${entry.progress.bull}/2`
  if (entry.status === 'marked') return `+1 ${entry.slot === 'black' ? 'noir' : 'blanc'}`
  if (entry.status === 'duplicate') return 'Déjà coché'
  if (entry.status === 'full') return 'Objectif plein'
  if (entry.status === 'miss') return 'Hors cible'
  return ''
}

function entryTone(entry) {
  if (entry.hit) {
    return {
      border: 'border-dart-green/50 bg-dart-green/10',
      text: 'text-dart-green',
      note: 'text-dart-green',
    }
  }
  if (entry.duplicate) {
    return {
      border: 'border-dart-amber/40 bg-dart-amber/5',
      text: 'text-ink-300',
      note: 'text-dart-amber',
    }
  }
  return {
    border: 'border-ink-800 bg-ink-850',
    text: 'text-ink-400',
    note: 'text-ink-500',
  }
}

function feedbackRow(entries, live) {
  const lastEntry = entries.at(-1)
  const player = activePlayer()

  let tone = 'idle'
  let message = ''

  if (live && lastEntry) {
    if (lastEntry.completed) {
      const objective = troisCouleursObjective(lastEntry.completed)
      const missing = TROIS_COULEURS_OBJECTIVES.filter((item) => !troisCouleursDone(player, item.id))
      tone = 'good'
      message = `Objectif « ${objective.title} » validé !`
      message += missing.length
        ? ` Reste : ${missing.map((item) => item.short.toLowerCase()).join(' et ')}.`
        : ' Trois Couleurs complet !'
    } else if (lastEntry.hit) {
      tone = 'good'
      message = markedMessage(lastEntry)
    } else if (lastEntry.duplicate) {
      tone = 'hot'
      message = `${dartZoneLabel(lastEntry.dart)} est déjà coché : cette fléchette n’ajoute rien.`
    } else if (lastEntry.status === 'full') {
      tone = 'idle'
      message = `Cet objectif est déjà validé : la fléchette ne compte plus.`
    } else {
      tone = 'idle'
      message = 'Hors cible : rien ne change.'
    }
  } else if (!live && state.lastVolley) {
    const hits = entries.filter((entry) => entry.hit).length
    tone = hits > 0 ? 'good' : 'idle'
    message = hits > 0
      ? `${countLabel(hits, 'touche')} utile${hits > 1 ? 's' : ''} sur la volée de ${state.lastVolley.playerName}.`
      : `Aucun progrès sur la volée de ${state.lastVolley.playerName}.`
  } else {
    tone = 'hot'
    message = 'Première fléchette : 3 noirs, 3 blancs et 2 bulls à valider.'
  }

  const style = TONE[tone] ?? TONE.idle

  return el(
    'div',
    { class: `mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 ${style.bg} border ${style.border}` },
    icon(style.icon, { size: 18, className: style.text }),
    el('p', { class: `min-w-0 flex-1 text-xs font-bold ${style.text}` }, message),
  )
}

function markedMessage(entry) {
  if (entry.slot === 'bull') return `Bull marqué : ${entry.progress.bull}/2.`
  const label = entry.slot === 'black' ? 'noirs' : 'blancs'
  return `${dartZoneLabel(entry.dart)} ajouté aux ${label} : ${entry.progress[entry.slot]}/3.`
}

/* ------------------------------------------------------------------ */
/* Pavé                                                                */
/* ------------------------------------------------------------------ */

function keypad(player) {
  const locked = thrown() >= TROIS_COULEURS_DARTS || state.finished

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
      SEGMENTS.map((number) => numberKey(number, player, locked)),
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
          class:
            'flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border border-ink-700 bg-ink-850 text-ink-300 transition active:scale-95 disabled:scale-100 disabled:opacity-25',
          onClick: () => throwDart(missDart()),
        },
        el('span', { class: 'text-sm leading-none font-bold' }, 'Manqué'),
        el('span', { class: 'text-[0.625rem] leading-none font-bold text-ink-500' }, 'hors cible'),
      ),
      bullKey(25, player, locked),
      bullKey(50, player, locked),
    ),
    keypadHint(player),
  )
}

function numberKey(number, player, locked) {
  const color = segmentColor(number)
  const slot = color === BLACK ? 'black' : 'white'
  const dart = sectorDart(number, multiplier)
  const collected = (slot === 'black' ? player.blacks : player.whites).includes(number)
  const leads = !locked && troisCouleursLeads(player, dart)
  const prefix = multiplier === 2 ? 'D' : multiplier === 3 ? 'T' : ''

  const note = collected
    ? 'coché'
    : leads
      ? 'cible'
      : color === BLACK
        ? 'noir'
        : 'blanc'

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number), slot },
      'aria-label': `${prefix}${number}, ${COLORS[color].label.toLowerCase()}${
        collected ? ', déjà coché' : leads ? ', fait avancer l’objectif' : ''
      }`,
      class: `relative flex h-14 flex-col items-center justify-center rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-30 ${
        leads ? 'ring-2 ring-dart-amber border-dart-amber shadow-sm shadow-dart-amber/30' : ''
      } ${COLORS[color].key}`,
      onClick: () => throwDart(dart),
    },
    el('span', { class: 'text-base font-extrabold leading-none tabular-nums' }, `${prefix}${number}`),
    el(
      'span',
      {
        class: `mt-0.5 rounded-full px-1.5 text-[0.5625rem] font-bold uppercase leading-tight ${
          collected
            ? 'bg-dart-green/20 text-dart-green'
            : leads
              ? 'bg-dart-amber text-ink-950'
              : 'opacity-70'
        }`,
      },
      note,
    ),
  )
}

function bullKey(value, player, locked) {
  const dart = bullDart(value)
  const leads = !locked && troisCouleursLeads(player, dart)
  const full = player.bulls.length >= 2
  const note = leads ? 'cible' : full ? 'plein' : value === 50 ? 'centre' : 'demi'

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 50 ? 'bull50' : 'bull25' },
      'aria-label': `${value === 50 ? 'Bullseye 50' : 'Bull extérieur 25'}${
        leads ? ', fait avancer l’objectif' : ''
      }`,
      class: `relative flex h-14 flex-col items-center justify-center rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-30 ${
        leads
          ? 'ring-2 ring-dart-amber border-dart-amber shadow-sm shadow-dart-amber/30 bg-ink-800'
          : 'border-ink-700 bg-ink-850'
      }`,
      onClick: () => throwDart(dart),
    },
    el(
      'span',
      {
        class: `text-sm font-extrabold leading-none tabular-nums ${
          value === 50 ? 'text-dart-red' : 'text-dart-green'
        }`,
      },
      value === 50 ? 'Bull' : '25',
    ),
    el(
      'span',
      {
        class: `mt-0.5 rounded-full px-1.5 text-[0.5625rem] font-bold uppercase leading-tight ${
          leads ? 'bg-dart-amber text-ink-950' : 'text-ink-400'
        }`,
      },
      note,
    ),
  )
}

function keypadHint(player) {
  const missing = TROIS_COULEURS_OBJECTIVES.filter(
    (objective) => !troisCouleursDone(player, objective.id),
  )

  if (missing.length === 0) {
    return el('p', { class: 'mt-2 text-center text-xs font-bold text-dart-green' }, 'Trois Couleurs complet !')
  }

  return el(
    'p',
    { class: 'mt-2 text-center text-xs text-ink-400' },
    'À valider : ',
    el(
      'span',
      { class: 'font-semibold text-ink-300' },
      missing
        .map((objective) => `${objective.short.toLowerCase()} ${progressOf(player, objective)}/${targetOf(objective)}`)
        .join(' · '),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Écran de fin de partie                                              */
/* ------------------------------------------------------------------ */

function resultsView() {
  const winner = state.players[state.winnerIndex]

  return resultView({
    eyebrow: 'Trois Couleurs',
    headline: `${winner.name} valide les trois camps !`,
    subtitle: `${countLabel(winner.volleys.length, 'volée')} · ${countLabel(winner.darts, 'fléchette')} lancées`,
    onRestart: rematch,
    restartLabel: 'Revanche',
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Objectifs validés', `${troisCouleursObjectivesDone(player)} / 3`],
            ['Chiffres noirs', `${player.blacks.length} / 3`],
            ['Chiffres blancs', `${player.whites.length} / 3`],
            ['Bulls touchés', `${player.bulls.length} / 2`],
            ['Volées jouées', player.volleys.length],
            ['Fléchettes lancées', player.darts],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      detailCard(),
    ],
  })
}

function detailCard() {
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, 'Détail des trois objectifs'),
    el(
      'div',
      { class: 'mt-3 flex flex-col gap-3' },
      ...state.players.map((player) =>
        el(
          'div',
          { class: 'rounded-xl border border-ink-800 bg-ink-850/60 p-3' },
          el(
            'div',
            { class: 'mb-2 flex items-center justify-between' },
            el('p', { class: 'text-sm font-bold text-ink-100' }, player.name),
            el(
              'span',
              {
                class: `text-xs font-bold tabular-nums ${
                  hasWonTroisCouleurs(player) ? 'text-dart-green' : 'text-ink-400'
                }`,
              },
              `${troisCouleursObjectivesDone(player)}/3`,
            ),
          ),
          el(
            'ul',
            { class: 'flex flex-col gap-1.5' },
            ...TROIS_COULEURS_OBJECTIVES.map((objective) => {
              const marks = marksOf(player, objective)
              return el(
                'li',
                { class: 'flex items-center justify-between gap-3 text-xs' },
                el(
                  'span',
                  {
                    class: troisCouleursDone(player, objective.id)
                      ? 'font-semibold text-ink-200'
                      : 'text-ink-500',
                  },
                  objective.title,
                ),
                marks.length
                  ? el(
                      'span',
                      { class: 'shrink-0 font-bold tabular-nums text-dart-green' },
                      marks.join(' · '),
                    )
                  : el('span', { class: 'shrink-0 text-ink-600' }, 'Non validé'),
              )
            }),
          ),
        ),
      ),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

const saved = load(KEY)
if (
  saved?.players?.length &&
  !saved.finished &&
  saved.dartsPerTurn === TROIS_COULEURS_DARTS
) {
  state = saved
}

rerender()
