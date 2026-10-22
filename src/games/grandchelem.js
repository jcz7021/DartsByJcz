/**
 * Le Grand Chelem.
 *
 * Principe : combiner bull + couleurs + chiffres en un seul défi.
 *
 * Objectifs à valider (dans l'ordre strict) :
 * 1. Toucher 1 chiffre noir (secteurs 20, 18, 13, 10, 2, 3, 7, 8, 14, 12)
 * 2. Toucher 1 chiffre blanc (secteurs 1, 4, 5, 6, 9, 11, 15, 16, 17, 19)
 * 3. Toucher le bull (extérieur 25 ou Bullseye 50)
 * 4. Toucher un double (D1 à D20 ou Bullseye 50)
 * 5. Toucher un triple (T1 à T20)
 *
 * Règles :
 * 1. 3 fléchettes par tour.
 * 2. Les objectifs doivent être validés dans l'ordre.
 * 3. Le premier à finir les 5 objectifs gagne.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CREAM,
  GRAND_CHELEM_DARTS,
  GRAND_CHELEM_OBJECTIVES,
  SEGMENTS,
  applyGrandChelemDart,
  bullDart,
  dartZoneLabel,
  grandChelemLeads,
  hasWonGrandChelem,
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
  playerStrip,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'

const app = $('#app')
const KEY = STORAGE_KEYS.grandChelem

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

/** Habillage des statuts d'objectifs et verdicts. */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15', border: 'border-dart-green/40' },
  active: { icon: 'arrow', text: 'text-dart-amber', bg: 'bg-dart-amber/15', border: 'border-dart-amber/60' },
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
const currentObjective = (player = activePlayer()) =>
  GRAND_CHELEM_OBJECTIVES[player.step] ?? null

const thrown = () => state.turnDarts.length

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

function newGame(names) {
  state = {
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      step: 0,
      validations: [],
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
  if (thrown() >= GRAND_CHELEM_DARTS) return

  const player = activePlayer()
  snapshot()

  const dartNumberInTurn = thrown() + 1
  const res = applyGrandChelemDart(player, dart)

  if (res.hit && res.validated) {
    player.validations.push({
      step: res.step,
      objective: res.validated,
      dart,
      round: state.round,
      dartNumber: dartNumberInTurn,
    })
  }

  state.turnDarts.push({
    dart,
    hit: res.hit,
    validated: res.validated,
  })

  // Quand l'objectif était Double ou Triple, on remet le multiplicateur à 1
  multiplier = 1

  if (res.won) {
    finishGame()
  } else if (thrown() >= GRAND_CHELEM_DARTS) {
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
  if (nextIndex === 0) {
    state.round += 1
  }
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
/* Navigation & Modales                                               */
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
  newGame(state.players.map((p) => p.name))
}

function showRules() {
  infoDialog({
    title: 'Le Grand Chelem',
    subtitle: 'Bull, couleurs et chiffres réunis en un seul défi.',
    children: [
      el(
        'div',
        { class: 'flex flex-col gap-3 text-sm text-ink-300' },
        el(
          'p',
          { class: 'font-semibold text-ink-100' },
          'Principe : combiner bull + couleurs + chiffres en un défi unique.',
        ),
        el(
          'ol',
          { class: 'flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-850 p-3' },
          ...GRAND_CHELEM_OBJECTIVES.map((obj) =>
            el(
              'li',
              { class: 'flex items-start gap-2' },
              el(
                'span',
                {
                  class:
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-dart-amber/20 text-xs font-bold text-dart-amber',
                },
                obj.step,
              ),
              el(
                'div',
                { class: 'flex-1' },
                el('strong', { class: 'text-ink-100' }, obj.title),
                el('span', { class: 'text-xs text-ink-400 block' }, obj.hint),
              ),
            ),
          ),
        ),
        el(
          'ul',
          { class: 'flex flex-col gap-1.5' },
          el('li', { class: 'flex gap-2' }, el('span', { class: 'text-dart-amber' }, '·'), '3 fléchettes par tour.'),
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-amber' }, '·'),
            'Les objectifs doivent être validés dans l’ordre.',
          ),
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-amber' }, '·'),
            'Une fléchette ne valide que l’objectif actif à cet instant.',
          ),
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-amber' }, '·'),
            'Le premier joueur à finir les 5 objectifs gagne la partie !',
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
    title: 'Le Grand Chelem',
    subtitle: 'Bull, couleurs et chiffres en un seul défi',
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
  const obj = currentObjective(player)

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Le Grand Chelem',
      subtitle: `${player.name} · Étape ${player.step + 1}/5 : ${obj ? obj.title : 'Validé'}`,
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
        (p) => `${p.step}/5`,
        {
          subFor: (p) =>
            hasWonGrandChelem(p)
              ? 'Grand Chelem !'
              : `Vise : ${GRAND_CHELEM_OBJECTIVES[p.step].short}`,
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

/** Carte présentant la progression des 5 objectifs pour le joueur au trait. */
function objectivesCard(player) {
  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-center justify-between' },
      el('p', { class: 'label-xs' }, 'Objectifs à valider (dans l’ordre)'),
      el(
        'span',
        {
          class: `rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
            player.step === 5
              ? 'bg-dart-green/20 text-dart-green'
              : 'bg-dart-amber/15 text-dart-amber'
          }`,
        },
        `${player.step} / 5 validés`,
      ),
    ),
    el(
      'div',
      { class: 'flex flex-col gap-2' },
      ...GRAND_CHELEM_OBJECTIVES.map((obj, index) => {
        const validated = index < player.step
        const isCurrent = index === player.step
        const val = player.validations.find((v) => v.step === obj.step)

        return el(
          'div',
          {
            class: `flex items-center gap-3 rounded-xl border p-2.5 transition ${
              validated
                ? 'border-dart-green/40 bg-dart-green/10'
                : isCurrent
                  ? 'border-dart-amber/60 bg-dart-amber/10 shadow-sm shadow-dart-amber/10'
                  : 'border-ink-800/80 bg-ink-850/60 opacity-60'
            }`,
          },
          el(
            'div',
            {
              class: `flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                validated
                  ? 'bg-dart-green text-ink-950'
                  : isCurrent
                    ? 'bg-dart-amber text-ink-950'
                    : 'bg-ink-800 text-ink-400'
              }`,
            },
            validated ? icon('check', { size: 16, strokeWidth: 3 }) : String(obj.step),
          ),
          el(
            'div',
            { class: 'min-w-0 flex-1' },
            el(
              'div',
              { class: 'flex items-center gap-2' },
              el(
                'p',
                {
                  class: `text-sm font-bold ${
                    validated
                      ? 'text-ink-100 line-through decoration-dart-green/60'
                      : isCurrent
                        ? 'text-dart-amber'
                        : 'text-ink-300'
                  }`,
                },
                obj.title,
              ),
              isCurrent
                ? el(
                    'span',
                    { class: 'chip border-dart-amber/40 bg-dart-amber/20 text-dart-amber text-[0.625rem]' },
                    'Cible active',
                  )
                : null,
            ),
            el('p', { class: 'truncate text-xs text-ink-400' }, obj.hint),
          ),
          validated && val
            ? el(
                'span',
                {
                  class:
                    'rounded-lg border border-dart-green/40 bg-dart-green/15 px-2 py-1 text-xs font-extrabold tabular-nums text-dart-green',
                },
                dartZoneLabel(val.dart),
              )
            : null,
        )
      }),
    ),
  )
}

/** Volée en cours ou précédente. */
function volleyCard() {
  const live = thrown() > 0
  const opening = !live && !state.lastVolley
  const shown = live
    ? {
        playerName: activePlayer().name,
        darts: state.turnDarts,
      }
    : state.lastVolley
  const entries = shown?.darts ?? shown?.turnDarts ?? []

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-center justify-between' },
      el('p', { class: 'label-xs' }, live || opening ? 'Volée en cours' : `Dernière volée (${shown?.playerName})`),
      dartsDots(GRAND_CHELEM_DARTS - thrown(), GRAND_CHELEM_DARTS),
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: GRAND_CHELEM_DARTS }, (_, index) =>
        slot(index, entries[index] ?? null, live && index === thrown()),
      ),
    ),
    feedbackRow(entries, live),
  )
}

function slot(index, entry, isNext) {
  return el(
    'div',
    {
      class: `flex flex-col items-center justify-center rounded-xl border p-2 min-h-16 transition ${
        entry
          ? entry.hit
            ? 'border-dart-green/50 bg-dart-green/10'
            : 'border-ink-800 bg-ink-850'
          : isNext
            ? 'border-dart-amber/60 bg-dart-amber/10'
            : 'border-ink-800/60 bg-ink-900/40'
      }`,
    },
    el('span', { class: 'text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    entry
      ? el(
          'span',
          {
            class: `text-base font-extrabold tabular-nums ${
              entry.hit ? 'text-dart-green' : 'text-ink-400'
            }`,
          },
          dartZoneLabel(entry.dart),
        )
      : isNext
        ? el('span', { class: 'text-xs font-bold text-dart-amber animate-pulse' }, 'À lancer')
        : el('span', { class: 'text-xs text-ink-600' }, '—'),
    entry?.hit
      ? el(
          'span',
          { class: 'text-[0.625rem] font-bold text-dart-green mt-0.5' },
          `Étape ${entry.validated.step} ✓`,
        )
      : null,
  )
}

function feedbackRow(entries, live) {
  const lastEntry = entries.at(-1)
  const obj = currentObjective()

  let tone = 'idle'
  let message = ''

  if (live && lastEntry) {
    if (lastEntry.hit) {
      tone = 'good'
      message = `Bravo ! Objectif « ${lastEntry.validated.title} » validé !`
      if (obj) message += ` Prochaine cible : ${obj.title}.`
    } else {
      tone = 'active'
      message = `Fléchette hors cible. Objectif actif : ${obj ? obj.title : '—'}.`
    }
  } else if (!live && state.lastVolley) {
    const hits = entries.filter((e) => e.hit).length
    tone = hits > 0 ? 'good' : 'idle'
    message =
      hits > 0
        ? `${shownHitsLabel(hits)} sur la volée de ${state.lastVolley.playerName}.`
        : `Aucun objectif validé sur la volée de ${state.lastVolley.playerName}.`
  } else {
    tone = 'active'
    message = obj ? `Première fléchette : touchez ${obj.title.toLowerCase()}.` : 'Prêt.'
  }

  const style = TONE[tone] ?? TONE.idle

  return el(
    'div',
    { class: `mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 ${style.bg} border ${style.border}` },
    icon(style.icon, { size: 18, className: style.text }),
    el('p', { class: `min-w-0 flex-1 text-xs font-bold ${style.text}` }, message),
  )
}

function shownHitsLabel(hits) {
  return `${hits} objectif${hits > 1 ? 's' : ''} validé${hits > 1 ? 's' : ''}`
}

/* ------------------------------------------------------------------ */
/* Pavé                                                                */
/* ------------------------------------------------------------------ */

function keypad(player) {
  const locked = thrown() >= GRAND_CHELEM_DARTS || state.finished
  const stepIndex = player.step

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
      SEGMENTS.map((number) => numberKey(number, stepIndex, locked)),
    ),
    el(
      'div',
      { class: 'mt-2 grid grid-cols-3 gap-2' },
      el(
        'button',
        {
          type: 'button',
          disabled: locked,
          class: 'key key-sm',
          onClick: () => throwDart(missDart()),
        },
        'Manqué',
      ),
      bullKey(25, stepIndex, locked),
      bullKey(50, stepIndex, locked),
    ),
    keypadHint(stepIndex),
  )
}

function numberKey(number, stepIndex, locked) {
  const factor = multiplier
  const dart = sectorDart(number, factor)
  const leads = !locked && grandChelemLeads(stepIndex, dart)
  const color = segmentColor(number)

  let labelPrefix = ''
  if (factor === 2) labelPrefix = 'D'
  else if (factor === 3) labelPrefix = 'T'

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      class: `relative flex h-14 flex-col items-center justify-center rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-30 ${
        leads
          ? 'ring-2 ring-dart-amber border-dart-amber shadow-sm shadow-dart-amber/30'
          : ''
      } ${COLORS[color].key}`,
      onClick: () => throwDart(dart),
    },
    el(
      'span',
      { class: 'text-base font-extrabold leading-none tabular-nums' },
      `${labelPrefix}${number}`,
    ),
    leads
      ? el(
          'span',
          {
            class:
              'mt-0.5 rounded-full bg-dart-amber px-1.5 text-[0.5625rem] font-bold text-ink-950 uppercase leading-tight',
          },
          'Cible',
        )
      : el(
          'span',
          { class: 'mt-0.5 text-[0.5625rem] font-semibold opacity-70 leading-tight' },
          color === BLACK ? 'noir' : 'blanc',
        ),
  )
}

function bullKey(value, stepIndex, locked) {
  const dart = bullDart(value)
  const leads = !locked && grandChelemLeads(stepIndex, dart)

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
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
    leads
      ? el(
          'span',
          {
            class:
              'mt-0.5 rounded-full bg-dart-amber px-1.5 text-[0.5625rem] font-bold text-ink-950 uppercase leading-tight',
          },
          'Cible',
        )
      : el(
          'span',
          { class: 'mt-0.5 text-[0.5625rem] font-semibold text-ink-400 leading-tight' },
          value === 50 ? 'centre' : 'demi',
        ),
  )
}

function keypadHint(stepIndex) {
  const obj = GRAND_CHELEM_OBJECTIVES[stepIndex]
  if (!obj) return null

  return el(
    'p',
    { class: 'mt-2 text-center text-xs text-ink-400' },
    `Objectif en cours : `,
    el('strong', { class: 'text-dart-amber' }, obj.title),
    el('span', { class: 'text-ink-500' }, ` · ${obj.hint}`),
  )
}

/* ------------------------------------------------------------------ */
/* Écran de fin de partie                                              */
/* ------------------------------------------------------------------ */

function resultsView() {
  const winner = state.players[state.winnerIndex]

  return resultView({
    eyebrow: 'Le Grand Chelem',
    headline: `${winner.name} boucle le Grand Chelem !`,
    subtitle: `${countLabel(winner.volleys.length, 'volée')} · ${countLabel(winner.darts, 'fléchette')} lancées`,
    onRestart: rematch,
    restartLabel: 'Revanche',
    children: [
      ...state.players.map((p, index) =>
        statCard(
          p.name,
          [
            ['Objectifs validés', `${p.step} / 5`],
            ['Volées jouées', p.volleys.length],
            ['Fléchettes lancées', p.darts],
            [
              'Efficacité',
              p.darts > 0 ? `${Math.round((p.step / p.darts) * 100)} %` : '—',
            ],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      summaryCard(),
    ],
  })
}

function summaryCard() {
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, 'Détail des 5 objectifs'),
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
                  player.step === 5 ? 'text-dart-green' : 'text-ink-400'
                }`,
              },
              `${player.step}/5`,
            ),
          ),
          el(
            'ul',
            { class: 'flex flex-col gap-1.5' },
            ...GRAND_CHELEM_OBJECTIVES.map((obj) => {
              const val = player.validations.find((v) => v.step === obj.step)
              return el(
                'li',
                { class: 'flex items-center justify-between text-xs' },
                el(
                  'span',
                  { class: val ? 'font-semibold text-ink-200' : 'text-ink-500' },
                  `${obj.step}. ${obj.title}`,
                ),
                val
                  ? el(
                      'span',
                      { class: 'font-bold text-dart-green tabular-nums' },
                      `${dartZoneLabel(val.dart)} (volée ${val.round})`,
                    )
                  : el('span', { class: 'text-ink-600' }, 'Non validé'),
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
if (saved && Array.isArray(saved.players)) {
  state = saved
}

rerender()
