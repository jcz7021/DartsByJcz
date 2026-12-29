/**
 * Marée montante.
 *
 * Les vingt segments de la cible, du 1 au 20, sont partagés en deux zones au
 * départ : les segments 1 à 10 sont immergés (0 pt), les 11 à 20 émergés
 * (1 pt). Le Bull (25 ou 50) et les fléchettes hors cible valent 0 pt, pour
 * garder la lecture centrée sur les segments. Chaque joueur lance six volées
 * de trois fléchettes, à tour de rôle.
 *
 * À la fin de chaque tour complet — une volée de chaque joueur —, la marée
 * monte d'un cran : le plus petit segment encore à 1 pt passe à 3 pts, dans
 * l'ordre croissant (le 11 après le tour 1, puis 12, 13, 14 et 15). En
 * variante « 1 seul segment à 3 pts », seule la crête mobile vaut 3 pts et le
 * numéro précédent retombe à 1 pt : il faut bouger à chaque tour.
 *
 * Simple = valeur de la case (0, 1 ou 3) ; Double = valeur × 2 ; Triple =
 * valeur × 3. Un Double ou un Triple sur une case à 0 pt reste à 0 pt. Après
 * le sixième tour, la partie s'arrête : le score le plus élevé gagne, et à
 * égalité les joueurs concernés gagnent ensemble.
 *
 * Disposition : le bandeau des joueurs, le panneau du joueur actif (score
 * vivant, dernier jet), la volée en trois cases suivie de la jauge de la
 * marée (le tour en cours en ambre), puis les vingt segments en pavé, teintés
 * par zone : ardoise pour l'immergé, bleu pour l'émergé, laiton pour la crête.
 * Simple / Double / Triple se choisit au-dessus du pavé ; chaque touche
 * affiche les points qu'elle rapportera avec l'anneau choisi.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  MAREE_DARTS,
  MAREE_ROUNDS,
  MAREE_SEGMENTS,
  MAREE_SHORE,
  MAREE_VALUES,
  MAREE_VARIANTS,
  dartZoneLabel,
  isMareeDart,
  mareeCrestLabel,
  mareeCrests,
  mareeDartResult,
  mareeLeaders,
  mareeValue,
  mareeVariant,
  missDart,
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
  playArea,
  playerStrip,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'
import { mareeRules } from '../rules/mareemontante.js'

const app = $('#app')
const KEY = STORAGE_KEYS.mareeMontante

const MIN_PLAYERS = 2
const MAX_PLAYERS = 8

/** Réglages proposés par défaut au lancement. */
const DEFAULTS = Object.freeze({ variant: 'accumule' })

/** Nom des anneaux, dans l'ordre du pavé. */
const RING_LABELS = ['Simple', 'Double', 'Triple']

/** Habillage des trois zones d'un segment : immergé, émergé, crête. */
const ZONE = {
  0: {
    key: 'immerge',
    label: 'Immergé',
    aria: 'zone immergée',
    cls: 'border-ink-800 bg-ink-900 text-ink-500',
  },
  1: {
    key: 'emerge',
    label: 'Émergé',
    aria: 'zone émergée',
    cls: 'border-dart-sky/50 bg-dart-sky/10 text-dart-sky',
  },
  3: {
    key: 'crete',
    label: 'Crête',
    aria: 'crête',
    cls: 'border-dart-amber bg-dart-amber/20 text-dart-amber',
  },
}

/** Habillage des verdicts : laiton pour la crête, bleu pour l'émergée. */
const TONE = {
  crest: {
    icon: 'arrow',
    text: 'text-dart-amber',
    bg: 'bg-dart-amber/10',
    slot: 'border-dart-amber/50 bg-dart-amber/10',
  },
  emerged: {
    icon: 'check',
    text: 'text-dart-sky',
    bg: 'bg-dart-sky/10',
    slot: 'border-dart-sky/50 bg-dart-sky/10',
  },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850', slot: 'border-ink-800 bg-ink-850' },
}

const MISS_TONE = 'border-dart-red/45 bg-dart-red/10 text-dart-red active:bg-dart-red/20'

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`
const ringLabel = (factor) => RING_LABELS[factor - 1] ?? 'Simple'
const pointsLabel = (points) => (points === 0 ? '0 pt' : `${points} pt${points > 1 ? 's' : ''}`)
const signedPoints = (points) => (points === 0 ? '0 pt' : `+${points} pt${points > 1 ? 's' : ''}`)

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
const variantInfo = () => mareeVariant(state.variant)
const volleysOf = (index) => Math.floor(state.players[index].darts / MAREE_DARTS)
/** Le segment qui passe à 3 pts au tour suivant (le 12 après le tour 2…). */
const crestNext = (round) => MAREE_SHORE - 1 + round

function newGame(names, values = {}) {
  const variant = MAREE_VARIANTS.includes(values.variant) ? values.variant : DEFAULTS.variant

  state = {
    variant,
    round: 1,
    players: names.slice(0, MAX_PLAYERS).map((name, index) => ({
      id: `p${index}`,
      name,
      score: 0,
      darts: 0,
      crests: 0,
      emerged: 0,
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
 * Enregistre une fléchette sur un segment 1 à 20 : elle rapporte la valeur de
 * sa case au tour en cours, multipliée par l'anneau choisi. La troisième
 * fléchette clôt la volée ; la volée du dernier joueur clôt le tour et fait
 * monter la marée d'un cran.
 */
function throwDart(number, factor) {
  if (!state || state.finished) return
  if (state.volley.length >= MAREE_DARTS) return

  const player = activePlayer()
  const dart = sectorDart(number, factor)
  const result = mareeDartResult(dart, state.round, state.variant)

  snapshot()
  state.volley.push({ dart, base: result.base, points: result.points })
  player.darts += 1
  player.score += result.points
  if (result.base === 3) player.crests += 1
  if (result.base === 1) player.emerged += 1
  multiplier = 1

  if (state.volley.length >= MAREE_DARTS) {
    settleVolley()
    return
  }
  persist()
  rerender()
}

/** Enregistre une fléchette manquée ou dans le Bull : 0 pt. */
function throwMiss() {
  if (!state || state.finished) return
  if (state.volley.length >= MAREE_DARTS) return

  const player = activePlayer()

  snapshot()
  state.volley.push({ dart: missDart(), base: 0, points: 0 })
  player.darts += 1
  multiplier = 1

  if (state.volley.length >= MAREE_DARTS) {
    settleVolley()
    return
  }
  persist()
  rerender()
}

/**
 * Clôt la volée et garde son récit, passe la main au joueur suivant — ou
 * monte la marée d'un cran quand le dernier joueur a lancé. Après la volée du
 * dernier joueur au sixième tour, la partie s'arrête.
 */
function settleVolley() {
  const player = activePlayer()
  state.lastVolley = { playerName: player.name, entries: state.volley.slice() }
  state.volley = []
  multiplier = 1

  if (state.activeIndex < state.players.length - 1) {
    state.activeIndex += 1
  } else if (state.round < MAREE_ROUNDS) {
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
  state.winners = mareeLeaders(state.players)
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
  newGame(
    state.players.map((player) => player.name),
    { variant: state.variant },
  )
}

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  infoDialog(
    mareeRules({
      variant: state?.variant ?? DEFAULTS.variant,
      round: state && !state.finished ? state.round : null,
    }),
  )
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    id: 'mareemontante',
    title: 'Marée montante',
    subtitle: 'Visez la crête avant que la mer ne monte',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    options: [
      {
        key: 'variant',
        label: 'Montée de la marée',
        value: DEFAULTS.variant,
        choices: MAREE_VARIANTS.map((id) => {
          const info = mareeVariant(id)
          return { value: id, label: info.label, hint: info.hint }
        }),
      },
    ],
    onStart: (names, values) => newGame(names, { variant: values.variant }),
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
      title: 'Marée montante',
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
  return `${player.name} · Tour ${state.round}/${MAREE_ROUNDS} · ${player.score} pts`
}

function stripValue(player) {
  const index = state.players.indexOf(player)
  return String(state.players[index].score)
}

function stripSub(player) {
  const index = state.players.indexOf(player)
  return `${volleysOf(index)}/${MAREE_ROUNDS} volées`
}

/* ------------------------------------------------------------------ */
/* Le joueur au trait                                                  */
/* ------------------------------------------------------------------ */

function statusPanel(player) {
  const index = state.activeIndex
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
        el('p', { class: 'label-xs' }, `À jouer · Tour ${state.round} sur ${MAREE_ROUNDS}`),
        el('p', { class: 'truncate text-xl font-bold text-ink-100' }, player.name),
        el('div', { class: 'mt-2' }, dartsDots(MAREE_DARTS - state.volley.length)),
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
          { class: 'mt-1 text-xs font-semibold text-ink-400' },
          `${volleysOf(index)}/${MAREE_ROUNDS} volées`,
        ),
      ),
    ),
    last ? feedbackRow(entryTone(last), lastDartText(last)) : hintRow(),
  )
}

/** Le récit du dernier jet de la volée en cours. */
function lastDartText(entry) {
  const label = dartZoneLabel(entry.dart)
  if (entry.dart.kind !== 'sector') return 'Manqué ou Bull : 0 pt.'
  const factor = entry.dart.factor
  if (entry.base === 0) return `${label} : ${ZONE[0].label.toLowerCase()}, 0 pt.`
  const zone = entry.base === 3 ? 'crête' : 'émergé'
  return factor === 1
    ? `${label} : ${zone}, ${pointsLabel(entry.points)}.`
    : `${label} : ${zone} ${entry.base} × ${factor} = ${pointsLabel(entry.points)}.`
}

/** La consigne quand aucune fléchette n'est encore tombée dans la volée. */
function hintRow() {
  const round = state.round
  if (round === 1) {
    return feedbackRow(
      'idle',
      'Tour 1 : 1 à 10 immergés (0 pt), 11 à 20 émergés (1 pt). La marée monte à la fin du tour.',
    )
  }

  const crests = mareeCrests(round, state.variant)
  const unique = variantInfo().id === 'unique'
  const now = unique
    ? `Crête mobile : le ${crests[0]} à 3 pts`
    : crests.length === 1
      ? `Le ${crests[0]} est en crête à 3 pts`
      : `Crêtes du ${crests[0]} au ${crests.at(-1)} à 3 pts`
  const next = crestNext(round)
  const then =
    round >= MAREE_ROUNDS
      ? 'dernier tour.'
      : unique
        ? `le ${next} prend le relais au tour suivant.`
        : `le ${next} monte au tour suivant.`

  return feedbackRow('crest', `${now} — ${then}`)
}

function feedbackRow(tone, text) {
  const style = TONE[tone] ?? TONE.idle

  return el(
    'div',
    { class: `mt-2 flex items-center gap-2 rounded-xl px-3 py-2 ${style.bg}` },
    icon(style.icon, { size: 18, className: style.text }),
    el('p', { class: `min-w-0 flex-1 text-sm font-bold ${style.text}` }, text),
  )
}

/* ------------------------------------------------------------------ */
/* La volée et la jauge de la marée                                    */
/* ------------------------------------------------------------------ */

/** La volée en cours, ou celle du joueur précédent tant que la suivante n'a pas commencé. */
function volleyPanel() {
  const live = state.volley.length > 0 || !state.lastVolley
  const shown = live
    ? { playerName: activePlayer().name, entries: state.volley }
    : state.lastVolley
  const heading = live
    ? `Volée en cours · ${shown.playerName}`
    : `Dernière volée · ${shown.playerName}`

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-2 flex items-center justify-between gap-3' },
      el('p', { class: 'label-xs truncate' }, heading),
      live ? dartsDots(MAREE_DARTS - shown.entries.length, MAREE_DARTS) : null,
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: MAREE_DARTS }, (_, index) => slot(index, shown, live)),
    ),
    tideGauge(),
  )
}

const entryTone = (entry) => (entry.base === 3 ? 'crest' : entry.base === 1 ? 'emerged' : 'idle')

/** Une case de la volée : la fléchette tombée et les points qu'elle a marqués. */
function slot(index, shown, live) {
  const entry = shown.entries[index] ?? null
  if (!entry) return emptySlot(index, live && index === shown.entries.length)

  const style = TONE[entryTone(entry)]
  const zone = entry.dart.kind === 'sector' ? ZONE[entry.base].label.toLowerCase() : 'manqué ou bull'

  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-1.5 transition ${style.slot}`,
      'aria-label': `Fléchette ${index + 1} : ${dartZoneLabel(entry.dart)}, ${zone}, ${signedPoints(entry.points)}`,
    },
    el('p', { class: 'text-center text-xs font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    el(
      'p',
      { class: `mt-1.5 truncate text-center text-sm font-extrabold ${style.text}` },
      dartZoneLabel(entry.dart),
    ),
    el(
      'p',
      { class: `mt-1 flex items-center justify-center gap-1 truncate text-center text-xs font-bold ${style.text}` },
      icon(style.icon, { size: 12 }),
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

/** Les six tours et la crête à 3 pts de chacun ; le tour en cours s'encadre d'ambre. */
function tideGauge() {
  return el(
    'div',
    { class: 'mt-2' },
    el('p', { class: 'label-xs mb-1' }, `Marée montante · ${variantInfo().label}`),
    el(
      'div',
      { class: 'grid grid-cols-6 gap-1.5' },
      Array.from({ length: MAREE_ROUNDS }, (_, index) => {
        const round = index + 1
        const current = round === state.round
        const past = round < state.round
        const tone = current
          ? 'border-dart-amber bg-dart-amber/15 text-dart-amber'
          : past
            ? 'border-ink-800 bg-ink-900 text-ink-500'
            : 'border-ink-800 bg-ink-850 text-ink-300'
        const crest = mareeCrestLabel(round, state.variant)

        return el(
          'div',
          {
            class: `rounded-lg border px-1 py-0.5 text-center ${tone}`,
            dataset: { round: String(round), state: current ? 'current' : past ? 'past' : 'next' },
            'aria-label': `Tour ${round} : ${crest === '—' ? 'aucune crête' : `crête ${crest}`}`,
          },
          el('p', { class: 'text-[0.625rem] leading-tight font-bold' }, `Tour ${round}`),
          el(
            'p',
            {
              class: `text-xs leading-tight font-extrabold tabular-nums ${
                current ? 'text-dart-amber' : past ? 'text-ink-500' : 'text-ink-200'
              }`,
            },
            crest,
          ),
        )
      }),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Pavé : les segments et leurs trois zones                            */
/* ------------------------------------------------------------------ */

function keypad() {
  const padLocked = state.finished || state.volley.length >= MAREE_DARTS
  const nextSlot = Math.min(state.volley.length + 1, MAREE_DARTS)
  const factor = multiplier

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-1.5 flex items-baseline justify-between gap-2' },
      el('p', { class: 'label-xs shrink-0' }, `Fléchette ${nextSlot} sur ${MAREE_DARTS}`),
      el(
        'p',
        { class: 'hidden text-right text-xs font-semibold text-ink-400 min-[420px]:block' },
        `Tour ${state.round} sur ${MAREE_ROUNDS} · ${ringLabel(factor)}`,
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
      MAREE_SEGMENTS.map((number) => segmentKey(number, padLocked)),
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
  if (factor === 2) return 'Double : valeur × 2 — un Double sur une case à 0 pt reste à 0 pt.'
  if (factor === 3) return 'Triple : valeur × 3 — un Triple sur une case à 0 pt reste à 0 pt.'
  return 'Simple : la case rapporte 0, 1 ou 3 pts selon sa zone.'
}

/**
 * Touche d'un segment : son numéro et les points qu'il rapportera avec
 * l'anneau choisi. Le multiplicateur est capturé au rendu et remis à Simple
 * après chaque jet.
 */
function segmentKey(number, padLocked) {
  const factor = multiplier
  const base = mareeValue(number, state.round, state.variant)
  const points = base * factor
  const zone = ZONE[base]
  const aria = `Segment ${number} — ${zone.aria} · ${dartZoneLabel(sectorDart(number, factor))} : ${pointsLabel(points)}`

  return el(
    'button',
    {
      type: 'button',
      disabled: padLocked,
      dataset: { segment: String(number), zone: zone.key },
      'aria-label': aria,
      class: `flex h-12 flex-col items-center justify-center rounded-xl border px-1 leading-none transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${zone.cls}`,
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
  return `${top.score} pts · ${countLabel(MAREE_ROUNDS, 'volée')} par joueur`
}

function resultsView() {
  const info = variantInfo()

  return resultView({
    eyebrow: `Marée terminée · ${info.label} · ${countLabel(state.players.length, 'joueur')}`,
    headline: headline(),
    subtitle: resultsSubtitle(),
    onRestart: rematch,
    children: state.players.map((player, index) =>
      statCard(
        player.name,
        [
          ['Score final', `${player.score} pts`],
          ['Crêtes touchées', player.crests],
          ['Émergées touchées', player.emerged],
          ['Fléchettes', player.darts],
        ],
        { highlight: state.winners.includes(index) },
      ),
    ),
  })
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

function isPlayer(player) {
  if (!player || typeof player.name !== 'string') return false
  return ['score', 'darts', 'crests', 'emerged'].every(
    (key) => Number.isInteger(player[key]) && player[key] >= 0,
  )
}

/** Une fléchette enregistrée : une fléchette du jeu, sa case et les points marqués. */
function isEntry(entry) {
  if (!entry || typeof entry !== 'object' || !isMareeDart(entry.dart)) return false
  if (!MAREE_VALUES.includes(entry.base)) return false
  const factor = entry.dart.kind === 'sector' ? entry.dart.factor : 0
  return Number.isInteger(entry.points) && entry.points === entry.base * factor
}

function isVolley(volley) {
  return Array.isArray(volley) && volley.length < MAREE_DARTS && volley.every(isEntry)
}

function isLastVolley(last) {
  if (last === null || last === undefined) return true
  if (!last || typeof last !== 'object' || typeof last.playerName !== 'string') return false
  if (!Array.isArray(last.entries)) return false
  return (
    last.entries.length >= 1 &&
    last.entries.length <= MAREE_DARTS &&
    last.entries.every(isEntry)
  )
}

function init() {
  const saved = load(KEY)
  const playerCount = Array.isArray(saved?.players) ? saved.players.length : 0

  const valid =
    saved &&
    MAREE_VARIANTS.includes(saved.variant) &&
    Number.isInteger(saved.round) &&
    saved.round >= 1 &&
    saved.round <= MAREE_ROUNDS &&
    Array.isArray(saved.players) &&
    saved.players.length >= MIN_PLAYERS &&
    saved.players.length <= MAX_PLAYERS &&
    saved.players.every(isPlayer) &&
    !saved.finished &&
    Number.isInteger(saved.activeIndex) &&
    saved.activeIndex >= 0 &&
    saved.activeIndex < playerCount &&
    isVolley(saved.volley) &&
    isLastVolley(saved.lastVolley)

  if (valid) {
    state = saved
    history = []
  }
  rerender()
}

init()
