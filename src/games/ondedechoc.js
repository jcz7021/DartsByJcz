/**
 * L'Onde de Choc.
 *
 * Un jeu centrifuge : la première fléchette de chaque volée doit viser le Bull.
 * Touché, elle déclenche une onde de choc et les deux fléchettes suivantes
 * valent le double de leur valeur faciale ; raté, elles ne comptent que leurs
 * points normaux. Le premier à 150 points l'emporte.
 *
 * La première fléchette compte toujours sa valeur faciale — c'est elle qui
 * propulse le score, elle n'en profite jamais. Le Bull extérieur (25) comme le
 * Bullseye (50) touchent le Bull : les deux ouvrent l'onde, et un Bullseye en
 * tête vaut donc 50, puis 100 de plus sur un T20 doublé.
 *
 * Disposition : le tour se lit de haut en bas. Le bandeau des joueurs, puis
 * l'état de l'onde — où en est la volée, ce que chaque fléchette a rapporté —,
 * puis le pavé, qui annonce sur chaque touche les points qu'elle produirait :
 * ×2 quand l'onde est ouverte, et le rappel « Bull » sur la première fléchette.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  ONDE_DARTS,
  ONDE_MULTIPLIER,
  ONDE_TARGET,
  ONDE_TARGETS,
  SEGMENTS,
  bullDart,
  dartZoneLabel,
  gradeOndeVolley,
  missDart,
  ondeProjection,
  ondeTrigger,
  sectorDart,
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
const KEY = STORAGE_KEYS.ondeDeChoc

/** Habillage des verdicts de volée. */
const TONE = {
  good: { icon: 'onde', text: 'text-dart-amber', bg: 'bg-dart-amber/15' },
  flat: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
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
const goalOf = () => state.target ?? ONDE_TARGET

/** Fléchettes déjà lancées dans la volée — donc aussi la position courante. */
const thrown = () => state.turnDarts.length

/** La volée en cours, évaluée : les points par fléchette et le sort de l'onde. */
const currentVolley = () => gradeOndeVolley(state.turnDarts, activePlayer().points)

const plucks = (count) => `${count} point${count > 1 ? 's' : ''}`

function newGame(names, { target = ONDE_TARGET } = {}) {
  state = {
    target,
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      points: 0,
      darts: 0,
      bulls: 0,
      ondes: 0,
      best: 0,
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

/** Enregistre une fléchette. La volée se clôt à la troisième. */
function throwDart(dart) {
  if (!state || state.finished || thrown() >= ONDE_DARTS) return

  snapshot()
  state.turnDarts.push(dart)
  multiplier = 1

  if (thrown() >= ONDE_DARTS) endTurn()
  else {
    persist()
    rerender()
  }
}

/**
 * Clôt la volée : les points sont acquis, et le tour passe au joueur suivant —
 * ou la partie s'arrête si l'objectif est atteint. La volée se décompte en une
 * fois, onde comprise : c'est la première fléchette qui décide du sort des deux
 * autres, et l'onde ne se calcule qu'une fois la volée refermée.
 */
function endTurn({ skipped = false } = {}) {
  if (!state || state.finished) return

  const player = activePlayer()
  const graded = gradeOndeVolley(state.turnDarts, player.points)
  const points = skipped ? 0 : graded.points

  // Une volée passée sans jeter de fléchette s'annule en tant que telle, sinon
  // l'annulation remonterait au dernier jet du joueur précédent.
  if (state.turnDarts.length === 0) snapshot()

  player.points += points
  player.darts += state.turnDarts.length
  player.ondes += graded.onde ? 1 : 0
  player.bulls += state.turnDarts.filter(ondeTrigger).length
  if (points > player.best) player.best = points

  // Un tour passé sans lancer de fléchette ne laisse pas de trace dans le détail.
  if (state.turnDarts.length > 0) {
    player.volleys.push({
      points,
      onde: graded.onde,
      doubles: graded.graded.filter((entry) => entry.onde && entry.points > 0).length,
      skipped,
    })
    // Conservée telle quelle : le panneau rejoue la volée précédente au tour suivant.
    state.lastVolley = {
      playerName: player.name,
      graded: graded.graded,
      points,
      onde: graded.onde,
      skipped,
    }
  }

  state.turnDarts = []
  multiplier = 1

  if (player.points >= goalOf()) {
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

/** Revanche : mêmes joueurs, même objectif. */
function rematch() {
  newGame(
    state.players.map((player) => player.name),
    { target: state.target },
  )
}

function showRules() {
  infoDialog({
    title: 'L’Onde de Choc',
    subtitle: `Le Bull ouvre l’onde, les deux fléchettes suivantes valent double. Premier à ${goalOf()} points.`,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'La première fléchette de chaque volée doit obligatoirement viser le Bull.',
          'Si elle touche le Bull — extérieur (25) ou Bullseye (50) —, elle crée une onde de choc : les deux fléchettes suivantes valent le double de leur valeur faciale.',
          'Si elle rate le Bull, les deux fléchettes suivantes ne marquent que leurs points normaux.',
          'La première fléchette compte toujours sa valeur faciale : elle propulse le score, elle n’en profite jamais.',
          `Le premier joueur à atteindre ${goalOf()} points remporte la partie.`,
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-violet' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      scaleLegend(),
    ],
  })
}

/** Barème, ligne par ligne : de quoi lever tout doute sur le Bull en tête. */
function scaleLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-850 p-3' },
    [
      ['Première fléchette au Bull (25 ou 50)', 'Valeur faciale, et l’onde s’ouvre'],
      ['Fléchettes 2 et 3 sous l’onde', `×${ONDE_MULTIPLIER}`],
      ['Première fléchette hors du Bull', 'Les deux suivantes comptent normalement'],
      [
        'Volée parfaite',
        `Bull 50 + T20 + T20 = ${50 + 60 * ONDE_MULTIPLIER * 2}`,
      ],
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

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    title: 'L’Onde de Choc',
    subtitle: 'Le Bull propulse votre score',
    options: [
      {
        key: 'target',
        label: 'Objectif',
        value: ONDE_TARGET,
        choices: ONDE_TARGETS.map((target) => ({ value: target, label: `${target} pts` })),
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
  const graded = currentVolley()

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'L’Onde de Choc',
      // Rappel permanent : le bandeau de joueurs défile hors écran.
      subtitle: `${player.name} · ${player.points}/${goalOf()} pts`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-44' },
      playerStrip(state.players, state.activeIndex, (other) => `${other.points}/${goalOf()}`, {
        subFor: (other) => `${other.ondes} onde${other.ondes > 1 ? 's' : ''}`,
      }),
      statusPanel(player),
      volleyPanel(graded),
      keypad(graded),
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

/** Panneau d'état : le joueur, son score, et les fléchettes qui lui restent. */
function statusPanel(player) {
  const live = currentVolley()
  const missing = Math.max(0, goalOf() - live.total)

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
        el('div', { class: 'mt-2' }, dartsDots(ONDE_DARTS - thrown())),
      ),
      el(
        'div',
        { class: 'text-right' },
        el('p', { class: 'label-xs' }, `sur ${goalOf()}`),
        el(
          'p',
          { class: 'text-5xl leading-none font-extrabold tabular-nums text-ink-100' },
          player.points,
        ),
        thrown() > 0
          ? el(
              'p',
              { class: 'mt-1 text-xs font-bold tabular-nums text-ink-400' },
              `+${live.points} → ${live.total}`,
            )
          : null,
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs font-semibold tabular-nums text-ink-400' },
      `${plucks(live.total)} sur ${goalOf()} · encore ${plucks(missing)} pour l’emporter`,
    ),
  )
}

/**
 * Le panneau de l'onde : les trois fléchettes de la volée, ce que chacune a
 * rapporté, et le verdict de la première — c'est elle qui décide de tout. Le
 * tour s'enchaîne dès la troisième fléchette, aussi le panneau rejoue-t-il la
 * volée précédente tant que la suivante n'a pas commencé.
 */
function volleyPanel(graded) {
  const live = thrown() > 0
  // Aucun jet, aucune volée au tableau : le tour s'ouvre — la première case
  // appelle le Bull, sans quoi l'écran de départ resterait muet sur la règle.
  const opening = !live && !state.lastVolley
  const shown = live
    ? { playerName: activePlayer().name, graded: graded.graded, points: graded.points, onde: graded.onde }
    : state.lastVolley
  const entries = shown?.graded ?? []

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live || opening ? 'Volée en cours' : `Volée de ${shown.playerName}`,
      ),
      shown && shown.points > 0
        ? el(
            'p',
            {
              class: `text-lg font-extrabold tabular-nums ${
                shown.onde ? 'text-dart-amber' : 'text-dart-green'
              }`,
            },
            `+${plucks(shown.points)}`,
          )
        : null,
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: ONDE_DARTS }, (_, index) =>
        slot(
          index,
          entries[index] ?? null,
          opening ? index === 0 : live && index === thrown(),
          shown?.onde ?? false,
        ),
      ),
    ),
    feedback(graded, shown, live),
  )
}

/**
 * Une fléchette de la volée : la zone visée, les points qu'elle a rapportés, et
 * l'onde qu'elle a subie. La première case porte le verdict de l'onde — c'est
 * elle qui l'ouvre ou la laisse passer.
 */
function slot(index, entry, next, onde) {
  const doubled = entry?.onde ?? (onde && index > 0)
  const points = entry?.points ?? null

  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-2 transition ${
        next ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
      }`,
    },
    el('p', { class: 'text-center text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    el(
      'div',
      { class: 'mt-1.5 flex items-center justify-center gap-1' },
      el(
        'span',
        { class: `truncate text-sm font-extrabold ${entry ? 'text-ink-100' : next ? 'text-dart-amber' : 'text-ink-600'}` },
        // `dartZoneLabel` nomme la zone touchée, jamais la valeur : D18 et T12
        // valent tous deux 36, et c'est bien D18 qu'on a lancé.
        entry ? dartZoneLabel(entry.dart) : next ? 'à jouer' : '—',
      ),
    ),
    el(
      'p',
      {
        class: `mt-1 text-center text-[0.6875rem] font-bold tabular-nums ${
          points === null
            ? next
              ? 'text-dart-amber'
              : 'text-ink-600'
            : points > 0
              ? doubled
                ? 'text-dart-amber'
                : 'text-dart-green'
              : 'text-ink-500'
        }`,
      },
      points !== null
        ? points > 0
          ? `+${points}`
          : 'Rien'
        : next
          ? index === 0
            ? 'Bull requis'
            : 'à jouer'
          : '—',
    ),
    el(
      'p',
      { class: 'mt-0.5 text-center text-[0.625rem] font-bold text-dart-amber' },
      index === 0 ? (onde ? 'onde' : '') : doubled ? `×${ONDE_MULTIPLIER}` : '',
    ),
  )
}

/** Le verdict de la volée : l'onde ouverte, ou les deux fléchettes sans elle. */
function feedback(graded, shown, live) {
  if (live) {
    if (graded.onde) {
      return feedbackRow(
        'good',
        `Onde de choc ! Les deux fléchettes suivantes valent ×${ONDE_MULTIPLIER}.`,
      )
    }
    if (graded.thrown >= ONDE_DARTS) return feedbackRow('flat', 'Volée terminée.')
    return feedbackRow(
      'flat',
      graded.thrown === 0
        ? 'La première fléchette doit viser le Bull : 25, 50, ou rien.'
        : 'Bull raté : les deux fléchettes suivantes ne comptent que leurs points normaux.',
    )
  }

  if (shown) {
    return shown.onde
      ? feedbackRow(
          'good',
          `${plucks(shown.points)} sur la volée de ${shown.playerName}, onde de choc comprise.`,
        )
      : feedbackRow('flat', `${plucks(shown.points)} sur la volée de ${shown.playerName}, sans onde.`)
  }

  return feedbackRow('flat', 'Visez le Bull : c’est lui qui ouvre l’onde et double la volée.')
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
 * Le pavé annonce, sur chaque touche, les points qu'elle produirait : ×2 dès que
 * l'onde est ouverte, et le rappel du Bull sur la première fléchette, celle qui
 * doit l'ouvrir.
 *
 * Un D20 lancé sous l'onde vaut 80 — la valeur faciale de l'anneau, doublée.
 * C'est la règle telle qu'elle est écrite : l'onde double la fléchette, pas son
 * numéro, et un double sous l'onde bat donc un triple sec.
 */
function keypad(graded) {
  const locked = thrown() >= ONDE_DARTS || state.finished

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
    el(
      'p',
      { class: 'mt-2 text-center text-xs text-ink-500' },
      ondeHint(graded),
    ),
  )
}

/** Ce que le pavé annonce : ce que la fin de volée peut encore rapporter. */
function ondeHint(graded) {
  if (thrown() === 0) {
    return 'Chaque touche annonce son gain. La première fléchette doit viser le Bull.'
  }

  const rest = ONDE_DARTS - thrown()
  const best = 60 * (graded.onde ? ONDE_MULTIPLIER : 1)

  if (!graded.onde) {
    return `Bull raté : les ${rest} fléchette(s) restante(s) comptent normalement, ${plucks(
      best,
    )} au mieux chacune.`
  }

  if (graded.thrown >= ONDE_DARTS) {
    return `Onde de choc sur toute la volée : les deux dernières fléchettes ont valu ×${ONDE_MULTIPLIER}.`
  }

  return `Onde de choc : ×${ONDE_MULTIPLIER} sur les ${rest} fléchette(s) restante(s) — un T20 vaut ${best}.`
}

/** Touche d'un secteur : le numéro, et les points qu'il produirait maintenant. */
function numberKey(number, locked) {
  const factor = multiplier
  const dart = sectorDart(number, factor)
  const projection = ondeProjection(state.turnDarts, dart)

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      // La zone touchée, pas sa valeur : un D18 vaut 36, mais se lit « D18 ».
      'aria-label': `${dartZoneLabel(dart)}${
        projection.onde ? ` doublé par l’onde, ${plucks(projection.points)}` : ''
      }`,
      class: `key flex-col gap-0.5 ${projection.onde ? 'border-dart-amber/60 bg-dart-amber/10 text-dart-amber' : ''}`,
      onClick: () => throwDart(dart),
    },
    el('span', { class: 'leading-none' }, number),
    el(
      'span',
      { class: 'text-[0.625rem] leading-none font-bold tabular-nums opacity-80' },
      projection.points > 0 ? `+${projection.points}` : '—',
    ),
  )
}

/**
 * Touche du centre : c'est elle qui ouvre l'onde en tête de volée. Le Bull
 * extérieur (25) est vert, le Bullseye (50) rouge — les deux comptent comme un
 * Bull, et le Bullseye, lancé sous une onde, vaudrait 100.
 */
function bullKey(value, locked) {
  const dart = bullDart(value)
  const projection = ondeProjection(state.turnDarts, dart)
  const green = value === 25

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 25 ? 'bull25' : 'bull50' },
      'aria-label': `${value === 25 ? 'Bull extérieur 25' : 'Bullseye 50'}${
        projection.trigger && projection.critical ? ' — ouvre l’onde de choc' : ''
      }, ${plucks(projection.points)}`,
      class: `key key-sm flex-col gap-0.5 border ${
        green
          ? 'border-dart-green/60 bg-dart-green/10 text-dart-green'
          : 'border-dart-red/60 bg-dart-red/10 text-dart-red'
      }${projection.onde ? ' ring-2 ring-dart-amber ring-inset' : ''}`,
      onClick: () => throwDart(dart),
    },
    el('span', { class: 'leading-none' }, value === 25 ? '25' : 'Bull'),
    el(
      'span',
      { class: 'text-[0.625rem] leading-none font-bold tabular-nums opacity-80' },
      `+${projection.points}`,
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Fin de partie                                                       */
/* ------------------------------------------------------------------ */

function resultsView() {
  const winner = state.players[state.winnerIndex]
  const target = goalOf()

  return resultView({
    eyebrow: `Objectif de ${target} points atteint`,
    headline: `${winner.name} gagne !`,
    subtitle: `${plucks(winner.points)} · ${winner.ondes} onde${winner.ondes > 1 ? 's' : ''} de choc`,
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Points', `${player.points} / ${target}`],
            ['Ondes de choc', player.ondes],
            ['Bulls touchés', player.bulls],
            ['Fléchettes', player.darts],
            ['Meilleure volée', plucks(player.best)],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      detailCard(),
    ],
  })
}

/** Détail des volées : les points de chacune, ambre quand l'onde a été ouverte. */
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
                    volley.onde
                      ? 'bg-dart-amber/15 text-dart-amber'
                      : volley.points > 0
                        ? 'bg-ink-800 text-ink-300'
                        : 'bg-ink-850 text-ink-500'
                  }`,
                  title: `Volée ${index + 1} · ${plucks(volley.points)}${
                    volley.onde ? ' · onde de choc' : ''
                  }${volley.doubles > 0 ? ` · ${volley.doubles} fléchette(s) doublée(s)` : ''}`,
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
      `Ambre : onde de choc ouverte par la première fléchette (ses deux suivantes doublées). Gris : volée sans onde.`,
    ),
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
