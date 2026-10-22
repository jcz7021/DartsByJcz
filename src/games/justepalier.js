/**
 * Le Juste Palier.
 *
 * Cinq manches, cinq fourchettes à atteindre : chaque joueur lance une volée de
 * trois fléchettes et doit poser son total à l'intérieur du palier de la manche.
 * Pile dedans, 2 points ; à un ou deux points près, 1 point de consolation.
 *
 * Disposition : le palier est matérialisé par une jauge horizontale. La bande
 * verte est la cible, le curseur suit le total de la volée en direct, et chaque
 * touche du pavé annonce le total qu'elle produirait — de quoi doser sa force
 * avant de lâcher la fléchette. Tout tient dans une colonne, sous le pouce.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  PALIERS,
  PALIER_DARTS,
  PALIER_EXACT_POINTS,
  PALIER_NEAR_POINTS,
  PALIER_NEAR_TOLERANCE,
  PALIER_ROUNDS,
  SEGMENTS,
  dartLabel,
  gradePalier,
  palierLabel,
  palierOf,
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
const KEY = STORAGE_KEYS.justePalier

/** Habillage d'un résultat de volée, indexé par les points marqués. */
const TONE = {
  0: { text: 'text-ink-300', bg: 'bg-ink-850', border: 'border-ink-700', bar: 'bg-ink-600' },
  1: { text: 'text-dart-amber', bg: 'bg-dart-amber/15', border: 'border-dart-amber/50', bar: 'bg-dart-amber' },
  2: { text: 'text-dart-green', bg: 'bg-dart-green/15', border: 'border-dart-green/50', bar: 'bg-dart-green' },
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
const palier = () => palierOf(state.round)
const volleyTotal = () => state.volley.reduce((sum, dart) => sum + dart.value, 0)
const volleyComplete = () => state.volley.length >= PALIER_DARTS
const isLastVolley = () =>
  state.round >= PALIER_ROUNDS && state.activeIndex === state.players.length - 1

/** « 1 point », « 2 points ». */
const points = (count) => `${count} point${count > 1 ? 's' : ''}`

function newGame(names) {
  state = {
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      points: 0,
      darts: 0,
      exact: 0,
      near: 0,
      volleys: [],
    })),
    round: 1,
    activeIndex: 0,
    volley: [],
    finished: false,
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

/** Enregistre une fléchette. La volée se verrouille à la troisième. */
function throwDart(value, label) {
  if (!state || state.finished || volleyComplete()) return

  snapshot()
  state.volley.push({ value, label })
  multiplier = 1
  persist()
  rerender()
}

/**
 * Clôture la volée et passe la main : joueur suivant, manche suivante, ou fin
 * de partie. Le total ne redescend jamais — une volée trop forte est perdue.
 */
function endVolley() {
  if (!volleyComplete()) return

  const player = activePlayer()
  const total = volleyTotal()
  const graded = gradePalier(total, palier())

  player.points += graded.points
  player.darts += PALIER_DARTS
  player.volleys.push({ round: state.round, total, points: graded.points })
  if (graded.exact) player.exact += 1
  else if (graded.points === PALIER_NEAR_POINTS) player.near += 1

  state.volley = []

  if (state.activeIndex < state.players.length - 1) {
    state.activeIndex += 1
  } else if (state.round >= PALIER_ROUNDS) {
    state.finished = true
    state.finishedAt = Date.now()
  } else {
    state.round += 1
    state.activeIndex = 0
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

function rematch() {
  newGame(state.players.map((player) => player.name))
}

function showRules() {
  infoDialog({
    title: 'Le Juste Palier',
    subtitle: 'Cinq manches, cinq fourchettes à atteindre en trois fléchettes.',
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2' },
        PALIERS.map((item) =>
          el(
            'li',
            {
              class: `flex items-center gap-3 rounded-xl border px-3 py-2 ${
                item.max === null ? 'border-dart-sky/40 bg-dart-sky/5' : 'border-ink-800 bg-ink-850'
              }`,
            },
            el('span', { class: 'label-xs w-14 shrink-0' }, `Manche ${item.round}`),
            el(
              'span',
              { class: 'flex-1 text-sm font-bold tabular-nums text-ink-100' },
              palierLabel(item),
            ),
            item.max === null
              ? el('span', { class: 'text-xs font-semibold text-dart-sky' }, 'sans limite')
              : null,
          ),
        ),
      ),
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Trois fléchettes par volée, une volée par manche et par joueur.',
          `Total pile dans le palier : ${PALIER_EXACT_POINTS} points.`,
          `À ${PALIER_NEAR_TOLERANCE} points ou moins du palier : ${PALIER_NEAR_POINTS} point de consolation.`,
          'Le total ne redescend jamais : une volée trop forte est perdue. Lancez court pour la sécuriser.',
          `Le plus de points après les ${PALIER_ROUNDS} manches remporte la partie.`,
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-sky' }, '·'),
            el('span', {}, rule),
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
    title: 'Le Juste Palier',
    subtitle: 'Dosez la force de vos volées',
    onStart: (names) => newGame(names),
    onBack: () => {
      window.location.href = '/index.html'
    },
  })
}

function gameView() {
  if (state.finished) return resultsView()

  const player = activePlayer()
  const total = volleyTotal()
  const graded = gradePalier(total, palier())
  const locked = volleyComplete()

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Le Juste Palier',
      // Rappel permanent : le bandeau de joueurs défile hors écran.
      subtitle: `${player.name} · manche ${state.round}/${PALIER_ROUNDS} · ${points(player.points)}`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-44' },
      playerStrip(state.players, state.activeIndex, (other) => other.points, {
        subFor: (other) => `${other.volleys.length}/${PALIER_ROUNDS} volées`,
      }),
      palierPanel(player, total, graded),
      keypad(locked),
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
          class: `btn btn-lg flex-[1.4] ${locked ? 'btn-primary' : 'btn-ghost'}`,
          disabled: !locked,
          onClick: endVolley,
        },
        locked ? (isLastVolley() ? 'Voir les résultats' : 'Valider la volée') : 'Volée en cours',
        icon('forward', { size: 18 }),
      ),
    ]),
  )
}

/** Panneau central : la manche, son palier, et la volée qui se construit. */
function palierPanel(player, total, graded) {
  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'flex items-end justify-between gap-4' },
      el(
        'div',
        { class: 'min-w-0 pb-1' },
        el('p', { class: 'label-xs' }, `Manche ${state.round} / ${PALIER_ROUNDS}`),
        el('p', { class: 'truncate text-xl font-bold text-ink-100' }, player.name),
        el('div', { class: 'mt-2' }, dartsDots(PALIER_DARTS - state.volley.length)),
      ),
      el(
        'div',
        { class: 'text-right' },
        el('p', { class: 'label-xs' }, 'Total'),
        el(
          'p',
          {
            class: `text-5xl leading-none font-extrabold tabular-nums ${TONE[graded.points].text}`,
          },
          total,
        ),
      ),
    ),
    el(
      'div',
      { class: 'mt-3 flex items-baseline justify-between gap-3 border-t border-ink-800 pt-3' },
      el('p', { class: 'label-xs' }, 'Palier à atteindre'),
      el(
        'p',
        { class: 'text-sm font-extrabold tabular-nums text-dart-sky' },
        palierLabel(palier()),
      ),
    ),
    gauge(palier(), total, TONE[graded.points]),
    volleyRow(),
    feedbackRow(graded),
  )
}

/**
 * Jauge du palier : la piste, la bande verte à atteindre et le curseur du total.
 * L'échelle garde toujours une marge à droite du palier, pour voir venir les
 * volées trop fortes — et donner la mesure de ce qu'il reste à faire.
 */
function gauge(round, total, tone) {
  const max = round.max === null ? 100 : round.max + 15
  const start = (round.min / max) * 100
  const end = round.max === null ? 100 : (round.max / max) * 100
  const position = Math.max(0, Math.min(1, total / max)) * 100
  const label = (value, style) =>
    el(
      'span',
      {
        class: 'absolute top-[3.25rem] text-[0.625rem] font-bold tabular-nums text-ink-500',
        style,
      },
      value,
    )

  return el(
    'div',
    {
      class: 'relative mt-2 h-[4.5rem]',
      role: 'img',
      'aria-label': `Total de la volée : ${total} sur une échelle de 0 à ${max}`,
    },
    // Piste
    el('div', { class: 'absolute inset-x-0 top-10 h-2.5 rounded-full bg-ink-800' }),
    // Bande du palier
    el('div', {
      class: 'absolute top-10 h-2.5 rounded-full bg-dart-green/60',
      style: { left: `${start}%`, width: `${end - start}%` },
    }),
    // Bornes de la fourchette
    label(round.min, { left: `${start}%`, transform: 'translateX(-50%)' }),
    label(round.max === null ? '∞' : round.max, {
      left: `${end}%`,
      transform: `translateX(${round.max === null ? 'calc(-100% - 0.25rem)' : '-50%'})`,
    }),
    // Curseur : le total courant
    el(
      'div',
      {
        class: 'absolute top-0 flex -translate-x-1/2 flex-col items-center',
        style: { left: `${position}%` },
      },
      el(
        'span',
        { class: `rounded-md px-1.5 py-0.5 text-xs font-extrabold tabular-nums ${tone.bg} ${tone.text}` },
        total,
      ),
      el('span', { class: `h-6 w-0.5 rounded-full ${tone.bar}` }),
    ),
  )
}

function volleyRow() {
  return el(
    'div',
    { class: 'mt-3 flex items-center gap-2' },
    el('span', { class: 'label-xs shrink-0' }, 'Volée'),
    el(
      'div',
      { class: 'flex min-w-0 flex-1 flex-wrap gap-1.5' },
      state.volley.length === 0
        ? el('span', { class: 'text-sm text-ink-500' }, 'Trois fléchettes pour entrer dans le palier.')
        : state.volley.map((dart) =>
            el(
              'span',
              { class: 'rounded-lg bg-ink-800 px-2 py-1 text-sm font-bold tabular-nums text-ink-100' },
              dart.label,
            ),
          ),
    ),
  )
}

/** Verdict une fois la volée complète, coup de pouce pendant qu'elle se joue. */
function feedbackRow(graded) {
  const complete = volleyComplete()
  const tone = TONE[graded.points]

  return el(
    'div',
    { class: `mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 ${tone.bg}` },
    icon(complete && graded.points > 0 ? 'check' : 'info', { size: 18, className: tone.text }),
    el(
      'p',
      { class: `min-w-0 flex-1 text-sm font-bold ${tone.text}` },
      complete ? outcomeText(graded) : hintText(graded),
    ),
  )
}

function outcomeText(graded) {
  if (graded.points === PALIER_EXACT_POINTS) {
    return `Dans le palier ! +${PALIER_EXACT_POINTS} points`
  }
  if (graded.points === PALIER_NEAR_POINTS) {
    return `À ${points(graded.gap)} du palier — +${PALIER_NEAR_POINTS} point de consolation`
  }
  return `Hors palier, ${graded.direction === 'over' ? 'trop fort' : 'trop court'} de ${points(graded.gap)}`
}

function hintText(graded) {
  const round = palier()

  if (graded.points === PALIER_EXACT_POINTS) {
    return round.max === null
      ? 'Dans le palier — tenez la cadence.'
      : `Dans le palier — ${points(round.max - volleyTotal())} de marge.`
  }
  if (graded.direction === 'under') {
    return `Encore ${points(graded.gap)} pour entrer dans le palier.`
  }
  return graded.points === PALIER_NEAR_POINTS
    ? `Trop fort de ${points(graded.gap)} — ${PALIER_NEAR_POINTS} point de consolation acquis.`
    : `Trop fort de ${points(graded.gap)} — palier manqué, le total ne redescend pas.`
}

function keypad(locked) {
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
      SEGMENTS.map((segment) => numberKey(segment, locked)),
    ),
    el(
      'div',
      { class: 'mt-2 grid grid-cols-3 gap-2' },
      el(
        'button',
        { type: 'button', disabled: locked, dataset: { action: 'miss' }, class: 'key key-sm', onClick: () => throwDart(0, 'Manqué') },
        'Manqué',
      ),
      el(
        'button',
        { type: 'button', disabled: locked, dataset: { action: 'bull25' }, class: 'key key-sm', onClick: () => throwDart(25, '25') },
        '25',
      ),
      el(
        'button',
        { type: 'button', disabled: locked, dataset: { action: 'bull50' }, class: 'key key-sm', onClick: () => throwDart(50, 'Bull') },
        'Bull',
      ),
    ),
    el(
      'p',
      { class: 'mt-2 text-center text-xs text-ink-500' },
      'Chaque touche affiche le total qu’elle produirait.',
    ),
  )
}

/**
 * Touche d'un numéro. La volée se joue au total : la touche annonce donc le
 * total projeté, et s'allume quand il tombe dans le palier (vert) ou à un ou
 * deux points près (ambre). Le multiplicateur est capturé au rendu : il est
 * remis à 1 après chaque fléchette, or le libellé annoncé décrit le jet réel.
 */
function numberKey(segment, locked) {
  const factor = multiplier
  const value = segment * factor
  const projected = volleyTotal() + value
  const graded = gradePalier(projected, palier())
  const tone = TONE[graded.points]
  const hit = graded.points > 0

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(segment) },
      'aria-label': `${dartLabel(value)} — total ${projected}${
        graded.points === PALIER_EXACT_POINTS ? ' — dans le palier' : graded.points === PALIER_NEAR_POINTS ? ' — presque' : ''
      }`,
      class: `relative flex h-14 items-center justify-center rounded-xl border text-xl font-extrabold tabular-nums transition active:scale-95 disabled:opacity-40 ${
        hit ? `${tone.border} ${tone.bg} ${tone.text}` : 'border-ink-700 bg-ink-850 text-ink-100'
      }`,
      onClick: () => throwDart(value, dartLabel(value)),
    },
    segment,
    factor > 1 || state.volley.length > 0
      ? el(
          'span',
          {
            'aria-hidden': 'true',
            class: `absolute right-1.5 bottom-0.5 text-[0.625rem] font-bold tabular-nums ${
              hit ? tone.text : 'text-ink-500'
            }`,
          },
          projected,
        )
      : null,
  )
}

function resultsView() {
  const maxPoints = PALIER_ROUNDS * PALIER_EXACT_POINTS
  const best = Math.max(...state.players.map((player) => player.points))
  const winners = state.players.filter((player) => player.points === best)

  return resultView({
    eyebrow: `Les ${PALIER_ROUNDS} manches sont jouées`,
    headline:
      winners.length > 1
        ? `Égalité : ${joinNames(winners.map((winner) => winner.name))}`
        : `${winners[0].name} gagne !`,
    subtitle: `${points(best)} sur ${maxPoints}`,
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Points', `${player.points} / ${maxPoints}`],
            ['Volées dans le palier', player.exact],
            [`Volées à ${PALIER_NEAR_TOLERANCE} points ou moins`, player.near],
            ['Volées hors palier', PALIER_ROUNDS - player.exact - player.near],
            ['Moyenne par volée', averageVolley(player).toFixed(1)],
          ],
          { highlight: winners.includes(player) },
        ),
      ),
      detailCard(),
    ],
  })
}

const averageVolley = (player) =>
  player.volleys.length
    ? player.volleys.reduce((sum, volley) => sum + volley.total, 0) / player.volleys.length
    : 0

/** « A », « A et B », « A, B et C ». */
function joinNames(names) {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} et ${names.at(-1)}`
}

/** Détail manche par manche : le total de chaque volée, coloré par son verdict. */
function detailCard() {
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, `Détail des ${PALIER_ROUNDS} manches`),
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
            player.volleys.map((volley) =>
              el(
                'span',
                {
                  class: `flex h-7 w-9 items-center justify-center rounded-md text-xs font-bold tabular-nums ${
                    TONE[volley.points].bg
                  } ${TONE[volley.points].text}`,
                  title: `Manche ${volley.round} · palier ${palierLabel(palierOf(volley.round))}`,
                },
                volley.total,
              ),
            ),
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      `Vert : dans le palier (${PALIER_EXACT_POINTS} pts) · Ambre : à ${PALIER_NEAR_TOLERANCE} points ou moins (${PALIER_NEAR_POINTS} pt).`,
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
