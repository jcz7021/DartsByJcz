/**
 * Shanghai.
 *
 * Classique des tournois : les numéros sont joués dans l'ordre, du 1 jusqu'au
 * 7 (mode « Classic 1 à 7 ») ou jusqu'au 20 (mode « Classic 1 à 20 »). Tous les
 * joueurs jouent le même numéro, chacun son tour, trois fléchettes par volée.
 *
 * Seul le numéro de la manche compte : Simple = n, Double = 2n, Triple = 3n.
 * Un autre numéro, le Bull et un manqué valent 0 et comptent comme manqués.
 * Une volée qui touche le numéro en simple, en double et en triple — dans
 * n'importe quel ordre — est un Shanghai. Quand l'option « Le jeu finit après
 * un Shanghai » est sur Oui, son auteur gagne sur-le-champ ; sur Non, la partie
 * va au bout des manches et le score le plus élevé l'emporte (ex æquo : victoire
 * partagée).
 *
 * Disposition : le bandeau des joueurs, la cible de la manche (le numéro en
 * grand et le cadran 1 → 7 ou 1 → 20), la volée en trois cases avec le verdict
 * de chaque fléchette, puis le pavé. Le pavé propose les trois anneaux du
 * numéro visé et « Manqué » ; la touche qui compléterait un Shanghai s'encercle
 * d'ambre, et chaque touche annonce ses points.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CREAM,
  GREEN,
  RED,
  SHANGHAI_DARTS,
  SHANGHAI_MODES,
  SHANGHAI_MODE_INFO,
  SHANGHAI_RINGS,
  dartZoneLabel,
  gradeShanghaiDart,
  gradeShanghaiVolley,
  missDart,
  ringColor,
  sectorDart,
  segmentColor,
  shanghaiClosing,
  shanghaiLast,
  shanghaiLeaders,
  shanghaiMode,
  shanghaiRingFactor,
  shanghaiRingLabel,
  shanghaiTargets,
} from '../lib/darts.js'
import { load, remove, save, STORAGE_KEYS } from '../lib/storage.js'
import {
  actionBar,
  confirmDialog,
  dartsDots,
  iconButton,
  infoDialog,
  playArea,
  playerStrip,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'
import { shanghaiRules } from '../rules/shanghai.js'

const app = $('#app')
const KEY = STORAGE_KEYS.shanghai

const MIN_PLAYERS = 2
const MAX_PLAYERS = 8

/** Réglages proposés par défaut au lancement. */
const DEFAULTS = Object.freeze({ mode: '1-7', endOnShanghai: true })

/** Habillage des touches au fond réel de la cible. */
const PORTION_TONES = {
  [BLACK]: 'border-ink-600 bg-dart-onyx text-ink-100 active:bg-ink-850',
  [CREAM]: 'border-dart-cream bg-dart-cream text-ink-950 active:bg-dart-cream/80',
}

const RING_TONES = {
  [RED]: 'border-dart-red/50 bg-dart-red/15 text-dart-red active:bg-dart-red/25',
  [GREEN]: 'border-dart-green/50 bg-dart-green/15 text-dart-green active:bg-dart-green/25',
}

/** Habillage des verdicts. */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  hot: { icon: 'trophy', text: 'text-dart-amber', bg: 'bg-dart-amber/10' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
}

const MISS_TONE = 'border-dart-red/45 bg-dart-red/10 text-dart-red active:bg-dart-red/20'

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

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

function newGame(names, values = {}) {
  const mode = SHANGHAI_MODES.includes(values.mode) ? values.mode : DEFAULTS.mode
  const endOnShanghai = values.endOnShanghai !== false

  state = {
    mode,
    endOnShanghai,
    players: names.slice(0, MAX_PLAYERS).map((name, index) => ({
      id: `p${index}`,
      name,
      score: 0,
      best: 0,
      turns: 0,
      darts: 0,
      shanghais: 0,
      misses: 0,
    })),
    round: 1,
    activeIndex: 0,
    volley: [],
    lastTurn: null,
    finished: false,
    winnerIndex: null,
    winners: [],
    wonByShanghai: false,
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

/* ------------------------------------------------------------------ */
/* Déroulement d'un tour                                               */
/* ------------------------------------------------------------------ */

/**
 * Enregistre une fléchette sur le numéro de la manche. Seule la zone de ce
 * numéro marque : un autre numéro ou un manqué vaut 0 et compte comme manqué.
 * Les points sont crédités fléchette par fléchette ; la troisième clôt la volée
 * et passe la main. Un Shanghai conclut la partie sur-le-champ — ou pas, selon
 * l'option — ; après le dernier numéro, le meilleur score l'emporte.
 */
function throwDart(dart) {
  if (!state || state.finished) return
  if (state.volley.length >= SHANGHAI_DARTS) return

  const player = activePlayer()
  const target = state.round
  const grade = gradeShanghaiDart(target, dart)

  snapshot()
  state.volley.push(dart)
  player.darts += 1
  if (grade.hit) player.score += grade.points
  else player.misses += 1

  const volley = gradeShanghaiVolley(target, state.volley)
  if (volley.shanghai) player.shanghais += 1

  if (volley.complete) {
    settleTurn(player, volley)
    return
  }

  persist()
  rerender()
}

/** Clôt la volée, garde son récit, puis passe la main ou termine la partie. */
function settleTurn(player, volley) {
  player.turns += 1
  player.best = Math.max(player.best ?? 0, volley.points)

  state.lastTurn = {
    playerName: player.name,
    target: state.round,
    darts: state.volley.slice(),
    points: volley.points,
    shanghai: volley.shanghai,
    won: false,
  }
  state.volley = []

  if (volley.shanghai && state.endOnShanghai) {
    state.lastTurn.won = true
    finishGame([state.activeIndex], { wonByShanghai: true })
    return
  }

  const nextIndex = (state.activeIndex + 1) % state.players.length
  if (nextIndex === 0) {
    if (state.round >= shanghaiLast(state.mode)) {
      finishByScore()
      return
    }
    state.round += 1
  }
  state.activeIndex = nextIndex

  persist()
  rerender()
}

function finishGame(winners, { wonByShanghai = false } = {}) {
  if (!state || state.finished) return
  state.finished = true
  state.winners = winners.slice()
  state.winnerIndex = winners[0] ?? null
  state.wonByShanghai = wonByShanghai
  state.finishedAt = Date.now()
  persist()
  rerender()
}

/** Fin des manches : le score le plus élevé gagne ; les ex æquo gagnent ensemble. */
function finishByScore() {
  finishGame(shanghaiLeaders(state.players))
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
  newGame(
    state.players.map((player) => player.name),
    { mode: state.mode, endOnShanghai: state.endOnShanghai },
  )
}

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  infoDialog(
    shanghaiRules({
      mode: state?.mode ?? DEFAULTS.mode,
      endOnShanghai: state?.endOnShanghai ?? DEFAULTS.endOnShanghai,
    }),
  )
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    id: 'shanghai',
    title: 'Shanghai',
    subtitle: 'Simple, double et triple sur chaque numéro',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    options: [
      {
        key: 'mode',
        label: 'Mode',
        value: DEFAULTS.mode,
        choices: SHANGHAI_MODES.map((id) => ({
          value: id,
          label: SHANGHAI_MODE_INFO[id].label,
          hint: SHANGHAI_MODE_INFO[id].hint,
        })),
      },
      {
        key: 'endOnShanghai',
        label: 'Le jeu finit après un Shanghai',
        value: DEFAULTS.endOnShanghai,
        choices: [
          {
            value: true,
            label: 'Oui',
            hint: 'Un Simple, un Double et un Triple du numéro visé dans la même volée : le joueur gagne sur-le-champ.',
          },
          {
            value: false,
            label: 'Non',
            hint: 'La partie va au bout des manches : le score le plus élevé l’emporte, Shanghai compris.',
          },
        ],
      },
    ],
    onStart: (names, values) =>
      newGame(names, { mode: values.mode, endOnShanghai: values.endOnShanghai !== false }),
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
      title: 'Shanghai',
      subtitle: subtitle(player),
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    playArea({
      header: playerStrip(state.players, state.activeIndex, stripValue, { subFor: stripSub }),
      panels: [targetPanel(player), volleyPanel()],
      controls: keypad(),
      panelsSplit: true,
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
  return `${player.name} · Numéro ${state.round}/${shanghaiLast(state.mode)} · ${player.score} pts`
}

function stripValue(player) {
  return String(player.score)
}

function stripSub(player) {
  return player.shanghais > 0 ? countLabel(player.shanghais, 'Shanghai') : 'aucun Shanghai'
}

/* ------------------------------------------------------------------ */
/* La cible de la manche                                               */
/* ------------------------------------------------------------------ */

/**
 * Le numéro visé, en grand, avec le cadran des numéros de la partie : les
 * numéros passés en vert, le numéro en cours en ambre, les suivants en gris.
 */
function targetPanel(player) {
  const mode = shanghaiMode(state.mode)
  const target = state.round

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-2.5 flex items-start justify-between gap-3' },
      el(
        'div',
        { class: 'min-w-0' },
        el('p', { class: 'label-xs' }, `Numéro ${target} / ${mode.last}`),
        el(
          'p',
          { class: 'mt-0.5 text-3xl leading-none font-extrabold tabular-nums text-dart-amber' },
          String(target),
        ),
        el(
          'p',
          { class: 'mt-1 text-xs leading-snug text-ink-400' },
          `Simple ${target} = ${target} pts · Double = ${target * 2} · Triple = ${target * 3}`,
        ),
      ),
      el(
        'div',
        { class: 'shrink-0 text-right' },
        el('p', { class: 'label-xs' }, 'Score'),
        el(
          'p',
          { class: 'text-2xl leading-none font-extrabold tabular-nums text-ink-100' },
          String(player.score),
        ),
        el('p', { class: 'mt-0.5 text-xs font-semibold text-ink-500' }, 'pts'),
      ),
    ),
    el(
      'div',
      { class: `grid gap-1 sm:gap-1.5 ${mode.last > 10 ? 'grid-cols-10' : 'grid-cols-7'}` },
      shanghaiTargets(state.mode).map((number) => targetCell(number, target)),
    ),
    el(
      'p',
      { class: 'mt-2 text-center text-[0.6875rem] font-semibold text-ink-400' },
      'Simple + Double + Triple du même numéro dans la volée = Shanghai',
    ),
  )
}

function targetCell(number, target) {
  const status = number < target ? 'done' : number === target ? 'current' : 'todo'
  const statusText = status === 'current' ? ' — numéro en cours' : status === 'done' ? ' — joué' : ''

  return el(
    'div',
    {
      class: `flex h-11 flex-col items-center justify-center rounded-lg border leading-none transition ${
        status === 'current'
          ? 'border-dart-amber bg-dart-amber/15 text-dart-amber ring-2 ring-inset ring-dart-amber/60'
          : status === 'done'
            ? 'border-dart-green/35 bg-dart-green/10 text-dart-green'
            : 'border-ink-800 bg-ink-850 text-ink-400'
      }`,
      dataset: { shanghaiRound: String(number) },
      'aria-label': `Numéro ${number}${statusText}`,
    },
    el('span', { class: 'text-base leading-none font-extrabold tabular-nums' }, String(number)),
    status === 'done' ? icon('check', { size: 10 }) : null,
  )
}

/* ------------------------------------------------------------------ */
/* La volée                                                            */
/* ------------------------------------------------------------------ */

/** La volée en cours, ou celle du joueur précédent tant que la suivante n'a pas commencé. */
function volleyPanel() {
  const live = state.volley.length > 0 || !state.lastTurn
  const shown = live
    ? { playerName: activePlayer().name, target: state.round, darts: state.volley }
    : state.lastTurn
  const outcome = gradeShanghaiVolley(shown.target, shown.darts)
  const pointLabel = outcome.points > 0 ? `+${outcome.points} pts` : '0 pt'

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-center justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live ? `Volée en cours · ${shown.playerName}` : `Dernier tour · ${shown.playerName}`,
      ),
      el(
        'div',
        { class: 'flex shrink-0 items-center gap-2' },
        live ? dartsDots(SHANGHAI_DARTS - outcome.darts.length, SHANGHAI_DARTS) : null,
        !live && outcome.shanghai
          ? el('p', { class: 'text-sm font-extrabold text-dart-amber' }, 'SHANGHAI !')
          : (!live || outcome.points > 0) && outcome.darts.length > 0
            ? el(
                'p',
                {
                  class: `text-sm font-extrabold tabular-nums ${
                    outcome.points > 0 ? 'text-dart-green' : 'text-ink-500'
                  }`,
                },
                pointLabel,
              )
            : null,
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: SHANGHAI_DARTS }, (_, index) =>
        slot(index, shown, outcome, live && index === outcome.darts.length),
      ),
    ),
    feedback(outcome, shown, live),
  )
}

/** Une case de la volée : le jet reçu, ses points et son anneau. */
function slot(index, shown, outcome, isNext) {
  const dart = outcome.darts[index] ?? null
  if (!dart) return emptySlot(index, isNext)

  const entry = outcome.graded[index]
  const hit = entry.hit
  const shanghai = outcome.shanghai

  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-2 transition ${
        shanghai
          ? 'border-dart-amber/60 bg-dart-amber/10'
          : hit
            ? 'border-dart-green/45 bg-dart-green/5'
            : 'border-ink-800 bg-ink-850'
      }`,
    },
    el('p', { class: 'text-center text-xs font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    el(
      'p',
      {
        class: `mt-1.5 truncate text-center text-sm font-extrabold ${
          shanghai ? 'text-dart-amber' : hit ? 'text-dart-green' : 'text-ink-500'
        }`,
      },
      dartZoneLabel(dart),
    ),
    el(
      'p',
      {
        class: `mt-1 truncate text-center text-xs font-bold tabular-nums ${
          hit ? (shanghai ? 'text-dart-amber' : 'text-dart-green') : 'text-ink-500'
        }`,
      },
      hit ? `+${entry.points}` : '0 pt',
    ),
    el(
      'p',
      { class: 'mt-0.5 truncate text-center text-xs font-semibold text-ink-500' },
      hit ? shanghaiRingLabel(entry.ring) : 'hors cible',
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
    el('p', { class: 'mt-0.5 truncate text-center text-xs font-semibold text-ink-500' }, '—'),
  )
}

/** La consigne du moment, le récit du jet reçu, ou le résumé de la volée rejouée. */
function feedback(outcome, shown, live) {
  const { darts, target } = outcome

  if (!live) {
    return feedbackRow(
      outcome.shanghai ? 'hot' : outcome.points > 0 ? 'good' : 'idle',
      summaryOf(outcome, shown),
    )
  }

  if (darts.length === 0) {
    return feedbackRow(
      'idle',
      `À ${shown.playerName} : visez le ${target} — Simple +${target}, Double +${target * 2}, Triple +${target * 3}.`,
    )
  }

  const lastEntry = outcome.graded.at(-1)
  const left = SHANGHAI_DARTS - darts.length
  const rest = `encore ${left} fléchette${left > 1 ? 's' : ''}`

  if (!lastEntry.hit) {
    return feedbackRow('idle', `Manqué : 0 point — ${rest}.`)
  }

  const opening = `${dartZoneLabel(lastEntry.dart)} : +${lastEntry.points} points — ${rest}.`
  const closing = shanghaiClosing(target, darts)
  if (closing) {
    return feedbackRow('hot', `${opening} Le ${shanghaiRingLabel(closing)} compléterait un Shanghai !`)
  }
  return feedbackRow('good', opening)
}

/** Le résumé d'une volée rejouée : ses fléchettes, son total et son Shanghai. */
function summaryOf(outcome, shown) {
  const labels = outcome.darts.map((dart) => dartZoneLabel(dart)).join(' · ')
  const prefix = `Volée de ${shown.playerName} sur le ${shown.target} : ${labels} — `

  if (outcome.shanghai) return `${prefix}Shanghai ! +${outcome.points} points.`
  if (outcome.points === 0) return `${prefix}0 point.`
  return `${prefix}+${outcome.points} points.`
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
  const locked = state.finished || state.volley.length >= SHANGHAI_DARTS
  const target = state.round
  const closing = shanghaiClosing(target, state.volley)
  const nextSlot = Math.min(state.volley.length + 1, SHANGHAI_DARTS)

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-2 flex items-baseline justify-between gap-2' },
      el('p', { class: 'label-xs shrink-0' }, `Fléchette ${nextSlot} sur ${SHANGHAI_DARTS}`),
      el('p', { class: 'hidden text-right text-xs text-ink-400 min-[420px]:block' }, `Numéro ${target}`),
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      SHANGHAI_RINGS.map((ring) => ringKey(ring, target, closing === ring, locked)),
    ),
    el(
      'button',
      {
        type: 'button',
        disabled: locked,
        dataset: { action: 'miss' },
        'aria-label': 'Manqué — autre numéro ou hors cible, 0 point',
        class: `mt-2 flex h-16 w-full items-center justify-center gap-2 rounded-2xl border transition active:scale-[0.98] disabled:scale-100 disabled:opacity-25 ${MISS_TONE}`,
        onClick: () => throwDart(missDart()),
      },
      el('span', { class: 'text-2xl leading-none font-extrabold' }, 'Manqué'),
      el('span', { class: 'text-xs font-bold opacity-80' }, '0 pt'),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, padHint(target)),
  )
}

/**
 * Touche d'un anneau du numéro visé, au fond réel de la cible : la portion en
 * simple (noir ou crème selon le numéro), l'anneau rouge ou vert en double et
 * en triple. La touche qui compléterait un Shanghai passe à l'ambre.
 */
function ringKey(ring, target, completes, locked) {
  const factor = shanghaiRingFactor(ring)
  const points = target * factor
  const label = shanghaiRingLabel(ring)
  const tone =
    factor === 1 ? PORTION_TONES[segmentColor(target)] : RING_TONES[ringColor(target)]

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { ring },
      'aria-label': `${label} ${target} : +${points} points${completes ? ', complète un Shanghai' : ''}`,
      class: `flex h-28 flex-col items-center justify-center gap-1 rounded-2xl border transition active:scale-[0.98] disabled:scale-100 disabled:opacity-25 ${tone} ${
        completes ? 'ring-2 ring-inset ring-dart-amber' : ''
      }`,
      onClick: () => throwDart(sectorDart(target, factor)),
    },
    el('span', { class: 'text-xs leading-none font-bold' }, `${label} ${target}`),
    el('span', { class: 'text-4xl leading-none font-extrabold tabular-nums' }, `+${points}`),
    completes
      ? el(
          'span',
          {
            class:
              'rounded-full bg-dart-amber px-1.5 py-0.5 text-[0.6875rem] leading-none font-extrabold text-ink-950',
          },
          'Shanghai !',
        )
      : el(
          'span',
          { class: 'text-[0.6875rem] leading-none font-bold opacity-75' },
          `${'SDT'[factor - 1]}${target}`,
        ),
  )
}

function padHint(target) {
  return `Sur le ${target} : S + D + T dans la même volée = Shanghai.`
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
  const mode = shanghaiMode(state.mode)
  const winner = state.players[state.winners[0]]
  const tied = state.winners.length > 1
  const count = state.players.length
  const wonTarget = state.lastTurn?.target

  let subtitle
  if (state.wonByShanghai) {
    subtitle = `Shanghai sur le ${wonTarget} · ${winner.score} points`
  } else if (tied) {
    subtitle = `Même score : ${winner.score} points`
  } else {
    subtitle = `${winner.score} points · ${countLabel(winner.turns, 'tour')}`
  }

  return resultView({
    eyebrow: `${mode.label} · ${state.endOnShanghai ? 'victoire sur Shanghai' : 'au meilleur score'} · ${countLabel(count, 'joueur')}`,
    headline: headline(),
    subtitle,
    onRestart: rematch,
    children: state.players.map((player, index) =>
      statCard(
        player.name,
        [
          ['Score final', `${player.score} pts`],
          ['Shanghais', player.shanghais],
          ['Meilleure volée', player.best > 0 ? `+${player.best} pts` : '—'],
          ['Tours joués', player.turns],
          ['Fléchettes lancées', player.darts],
          ['Manqués', player.misses],
        ],
        { highlight: state.winners.includes(index) },
      ),
    ),
  })
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

/** Une fléchette relue du stockage : un manqué ou un secteur 1 à 20 en S, D ou T. */
function isDart(dart) {
  if (!dart || typeof dart !== 'object') return false
  if (dart.kind === 'miss') return true
  return (
    dart.kind === 'sector' &&
    Number.isInteger(dart.number) &&
    dart.number >= 1 &&
    dart.number <= 20 &&
    Number.isInteger(dart.factor) &&
    dart.factor >= 1 &&
    dart.factor <= 3
  )
}

function isPlayer(player) {
  if (!player || typeof player.name !== 'string') return false
  return ['score', 'best', 'turns', 'darts', 'shanghais', 'misses'].every((key) =>
    Number.isFinite(player[key]),
  )
}

/** La volée en cours (au milieu d'un tour) : moins de 3 fléchettes valides. */
function isVolley(volley) {
  return Array.isArray(volley) && volley.length < SHANGHAI_DARTS && volley.every(isDart)
}

/** Le dernier tour relu du stockage : de 1 à 3 fléchettes sur un numéro de la partie. */
function isLastTurn(last, finalRound) {
  if (last === null || last === undefined) return true
  if (!last || typeof last !== 'object' || !Array.isArray(last.darts)) return false
  if (last.darts.length < 1 || last.darts.length > SHANGHAI_DARTS) return false
  if (!last.darts.every(isDart)) return false
  if (!Number.isInteger(last.target) || last.target < 1 || last.target > finalRound) return false
  return Number.isFinite(last.points)
}

function init() {
  const saved = load(KEY)
  const validMode = saved && SHANGHAI_MODES.includes(saved.mode) ? saved.mode : null
  const finalRound = validMode ? shanghaiLast(validMode) : 0

  const valid =
    saved &&
    validMode &&
    typeof saved.endOnShanghai === 'boolean' &&
    Array.isArray(saved.players) &&
    saved.players.length >= MIN_PLAYERS &&
    saved.players.length <= MAX_PLAYERS &&
    saved.players.every(isPlayer) &&
    !saved.finished &&
    Number.isInteger(saved.activeIndex) &&
    saved.activeIndex >= 0 &&
    saved.activeIndex < saved.players.length &&
    Number.isInteger(saved.round) &&
    saved.round >= 1 &&
    saved.round <= finalRound &&
    isVolley(saved.volley) &&
    isLastTurn(saved.lastTurn, finalRound)

  if (valid) {
    state = saved
    history = []
  }
  rerender()
}

init()
