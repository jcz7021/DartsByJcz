/**
 * Around the Clock.
 *
 * Faites le tour de la cible, cible après cible : les vingt numéros dans
 * l'ordre choisi (du 1 au 20, du 20 au 1, horaire, anti-horaire, ou un ordre
 * tiré au sort pour chaque joueur), puis le Bull final — sauf « Sans le Bull ».
 * Chaque cible se joue dans le segment choisi : Simple, Petit simple, Grand
 * simple, Double ou Triple ; le Bull final accepte le 25 comme le 50.
 *
 * Trois modes, en deux familles :
 * - Au score (« 1 fléchette par cible » : HIT / MISS ; « 3 fléchettes par
 *   cible » : 1 / 2 / 3 / MISS) : chaque appui fait avancer la cible, touchée
 *   ou non ; chaque touche rapporte 1 hit. En « 1 fléchette par cible », une
 *   volée de 3 fléchettes enchaîne 3 cibles — une fléchette par cible — avant
 *   de passer la main ; en « 3 fléchettes par cible », un appui clôt le tour.
 *   Tout le monde fait le tour, le plus de hits gagne ; en cas d'égalité, on
 *   propose de jouer le Bull pour départager le vainqueur.
 * - Course (« Jusqu'à toucher la cible » : HIT / MISS) : HIT valide la cible et
 *   passe à la suivante, MISS laisse le joueur sur la cible ; un appui par
 *   tour. Le premier à toucher toutes ses cibles gagne sur-le-champ. Aucune
 *   égalité possible.
 *
 * Disposition : le bandeau des joueurs, le cadran des cibles (la séquence du
 * joueur actif, la cible courante en ambre), le dernier tour et la consigne du
 * tour en cours, puis les gros boutons (HIT / MISS, ou 1 / 2 / 3 / MISS). Le
 * départage au Bull remplace le cadran par la liste des joueurs à égalité.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  CLOCK_BULL,
  CLOCK_DARTS,
  CLOCK_MODES,
  CLOCK_MODE_INFO,
  CLOCK_ORDERS,
  CLOCK_SEGMENTS,
  clockBullRound,
  clockChoices,
  clockDecision,
  clockLeaders,
  clockMode,
  clockOrderHint,
  clockOrderLabel,
  clockSegmentHint,
  clockSegmentLabel,
  clockSequence,
  clockTargetHint,
  clockTargetLabel,
  clockTurnDone,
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
import { aroundTheClockRules } from '../rules/aroundtheclock.js'

const app = $('#app')
const KEY = STORAGE_KEYS.aroundTheClock

const MIN_PLAYERS = 2
const MAX_PLAYERS = 8

/** Réglages proposés par défaut au lancement. */
const DEFAULTS = Object.freeze({ segment: 'single', mode: 'one', order: 'asc', bull: true })

/** Habillage des verdicts. */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  hot: { icon: 'arrow', text: 'text-dart-amber', bg: 'bg-dart-amber/10' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
}

/** Habillage des gros boutons de saisie : HIT (sauge) et MISS (brique). */
const CHOICE_TONES = {
  hit: 'border-dart-green/45 bg-dart-green/10 text-dart-green active:bg-dart-green/20',
  miss: 'border-dart-red/45 bg-dart-red/10 text-dart-red active:bg-dart-red/20',
}

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`
const hitsLabel = (count) => `${count} hit${count > 1 ? 's' : ''}`
const targetShort = (target) => (target === CLOCK_BULL ? 'Bull' : String(target))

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
const modeInfo = () => clockMode(state.mode)
const currentTarget = () => activePlayer().sequence[activePlayer().index]
const isLastTarget = (player) => player.index >= player.sequence.length - 1

function newGame(names, values = {}) {
  const segment = CLOCK_SEGMENTS.includes(values.segment) ? values.segment : DEFAULTS.segment
  const mode = CLOCK_MODES.includes(values.mode) ? values.mode : DEFAULTS.mode
  const order = CLOCK_ORDERS.includes(values.order) ? values.order : DEFAULTS.order
  const bull = values.bull !== false

  state = {
    segment,
    mode,
    order,
    bull,
    // Chaque joueur porte sa propre séquence : un ordre aléatoire est tiré
    // ici, une fois pour toutes, puis figé dans l'état (reprise et annulation
    // ne changent pas la donne).
    players: names.slice(0, MAX_PLAYERS).map((name, index) => ({
      id: `p${index}`,
      name,
      sequence: clockSequence(order, { bull }),
      index: 0,
      score: 0,
      cleared: 0,
      turns: 0,
      misses: 0,
      results: [],
    })),
    activeIndex: 0,
    volley: [],
    lastTurn: null,
    finished: false,
    winnerIndex: null,
    winners: [],
    wonByBull: false,
    tiebreak: null,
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
 * Enregistre un appui : HIT / MISS, ou 1 / 2 / 3 / MISS en « 3 fléchettes par
 * cible ». En modes au score, la cible avance toujours et les hits
 * s'additionnent ; en course, HIT valide la cible et MISS laisse le joueur sur
 * place.
 *
 * En « 1 fléchette / cible », chaque fléchette de la volée vise la cible
 * suivante : le joueur enchaîne jusqu'à 3 cibles avant de passer la main. Les
 * deux autres modes passent la main à chaque appui.
 */
function play(value) {
  if (!state || state.finished || state.tiebreak) return
  const mode = modeInfo()
  const player = activePlayer()
  if (player.index >= player.sequence.length) return

  const target = currentTarget()
  const last = isLastTarget(player)
  const decision = clockDecision(state.mode, value)

  snapshot()
  if (state.volley.length === 0) player.turns += 1
  if (decision.hits === 0) player.misses += 1

  state.volley.push({ target, value, hits: decision.hits, validated: decision.validated })

  if (mode.kind === 'score') {
    player.score += decision.hits
    if (decision.hits > 0) player.cleared += 1
    player.results.push(decision.hits)
    player.index += 1
  } else if (decision.advance) {
    player.cleared += 1
    player.results.push(1)
    player.index += 1
  }

  const won = mode.kind === 'race' && decision.advance && last
  if (won) {
    state.lastTurn = {
      playerName: player.name,
      segment: state.segment,
      mode: state.mode,
      entries: state.volley.slice(),
      hits: state.volley.reduce((sum, entry) => sum + entry.hits, 0),
      validated: true,
      won: true,
    }
    state.volley = []
    finishGame([state.activeIndex])
    return
  }

  const sequenceDone = player.index >= player.sequence.length
  if (!clockTurnDone(state.mode, { darts: state.volley.length, sequenceDone })) {
    persist()
    rerender()
    return
  }

  endTurn()

  if (mode.kind === 'score' && state.players.every((member) => member.index >= member.sequence.length)) {
    finishScoreGame()
    return
  }

  nextPlayer()
  persist()
  rerender()
}

/** Clôt le tour : la volée devient le dernier tour, puis repart à vide. */
function endTurn() {
  const mode = modeInfo()
  const player = activePlayer()
  const entries = state.volley.slice()
  const hits = entries.reduce((sum, entry) => sum + entry.hits, 0)

  state.lastTurn = {
    playerName: player.name,
    segment: state.segment,
    mode: state.mode,
    entries,
    hits,
    validated: mode.kind === 'score' ? hits > 0 : entries.some((entry) => entry.validated),
    won: false,
  }
  state.volley = []
}

/** Passe la main au joueur suivant qui n'a pas fini son tour. */
function nextPlayer() {
  const count = state.players.length
  for (let step = 1; step <= count; step += 1) {
    const candidate = (state.activeIndex + step) % count
    if (state.players[candidate].index < state.players[candidate].sequence.length) {
      state.activeIndex = candidate
      return
    }
  }
}

function finishGame(winners, { wonByBull = false } = {}) {
  if (!state || state.finished) return
  state.finished = true
  state.winnerIndex = winners[0]
  state.winners = winners.slice()
  state.wonByBull = wonByBull
  state.tiebreak = null
  state.finishedAt = Date.now()
  persist()
  rerender()
}

/** Fin des modes au score : le plus de hits gagne, égalité proposée au Bull. */
function finishScoreGame() {
  if (!state || state.finished) return
  finishGame(clockLeaders(state.players))
}

function undo() {
  const previous = history.pop()
  if (!previous) return
  state = JSON.parse(previous)
  persist()
  rerender()
}

/* ------------------------------------------------------------------ */
/* Départage au Bull                                                   */
/* ------------------------------------------------------------------ */

/** Propose le départage de l'égalité : seuls les joueurs à égalité tirent au Bull. */
function startTieBreak() {
  if (!state || !state.finished || state.winners.length < 2) return
  snapshot()
  state.finished = false
  state.wonByBull = false
  state.tiebreak = {
    shooters: state.winners.slice(),
    shots: [],
    position: 0,
    round: 1,
    last: null,
  }
  persist()
  rerender()
}

/**
 * Un tir au Bull pendant le départage (HIT ou MISS). Quand tous les joueurs en
 * lice ont tiré, un seul toucheur gagne ; sinon les toucheurs continuent (ou
 * tout le monde rejoue si personne n'a touché ou si tous ont touché).
 */
function bullShot(hit) {
  const tb = state?.tiebreak
  if (!state || state.finished || !tb) return

  const playerIndex = tb.shooters[tb.position]
  const player = state.players[playerIndex]
  snapshot()
  player.turns += 1
  if (!hit) player.misses += 1

  tb.shots.push(Boolean(hit))
  tb.last = {
    playerName: player.name,
    playerIndex,
    hit: Boolean(hit),
    round: tb.round,
    roundEnd: null,
    allHit: false,
    survivors: [],
  }
  tb.position += 1

  if (tb.position >= tb.shooters.length) {
    const { winner, survivors } = clockBullRound(tb.shooters, tb.shots)
    if (winner !== null) {
      finishGame([winner], { wonByBull: true })
      return
    }
    const repeated = survivors.length === tb.shooters.length
    tb.last.roundEnd = repeated ? 'repeat' : 'narrow'
    tb.last.allHit = repeated && tb.shots.every(Boolean)
    tb.last.survivors = survivors.slice()
    tb.shooters = survivors
    tb.shots = []
    tb.position = 0
    tb.round += 1
  }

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
    { segment: state.segment, mode: state.mode, order: state.order, bull: state.bull },
  )
}

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  infoDialog(
    aroundTheClockRules({
      segment: state?.segment ?? DEFAULTS.segment,
      mode: state?.mode ?? DEFAULTS.mode,
      order: state?.order ?? DEFAULTS.order,
      bull: state?.bull ?? DEFAULTS.bull,
    }),
  )
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    id: 'aroundtheclock',
    title: 'Around the Clock',
    subtitle: 'Faites le tour de la cible, cible après cible',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    options: [
      {
        key: 'segment',
        label: 'Segments visés',
        value: DEFAULTS.segment,
        columns: 3,
        choices: CLOCK_SEGMENTS.map((id) => ({
          value: id,
          label: clockSegmentLabel(id),
          hint: clockSegmentHint(id),
        })),
      },
      {
        key: 'mode',
        label: 'Mode',
        value: DEFAULTS.mode,
        columns: 2,
        choices: CLOCK_MODES.map((id) => ({
          value: id,
          label: CLOCK_MODE_INFO[id].short,
          hint: CLOCK_MODE_INFO[id].hint,
        })),
      },
      {
        key: 'order',
        label: 'Ordre',
        value: DEFAULTS.order,
        columns: 3,
        choices: CLOCK_ORDERS.map((id) => ({
          value: id,
          label: clockOrderLabel(id),
          hint: clockOrderHint(id),
        })),
      },
      {
        key: 'sansBull',
        label: 'Sans le Bull',
        value: !DEFAULTS.bull,
        choices: [
          {
            value: true,
            label: 'Oui',
            hint: 'Aucune cible Bull : la partie s’arrête au dernier numéro de l’ordre.',
          },
          {
            value: false,
            label: 'Non',
            hint: 'Le Bull est la dernière cible, après les vingt numéros ; le 25 comme le 50 la valident.',
          },
        ],
      },
    ],
    onStart: (names, values) =>
      newGame(names, {
        segment: values.segment,
        mode: values.mode,
        order: values.order,
        bull: values.sansBull !== true,
      }),
    onBack: () => {
      window.location.href = '/index.html'
    },
  })
}

function gameView() {
  if (state.finished) return resultsView()
  if (state.tiebreak) return tieBreakView()

  const player = activePlayer()
  const target = currentTarget()

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Around the Clock',
      subtitle: subtitle(player, target),
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    playArea({
      header: playerStrip(state.players, state.activeIndex, stripValue, { subFor: stripSub }),
      panels: [clockPanel(player), turnPanel()],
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

function subtitle(player, target) {
  const position = `${player.index + 1}/${player.sequence.length}`
  if (modeInfo().kind === 'score') {
    return `${player.name} · ${hitsLabel(player.score)} · Cible ${position}`
  }
  return `${player.name} · Cible ${position} · ${clockTargetLabel(state.segment, target)}`
}

/** Bandeau des joueurs : les hits (modes au score) ou les cibles validées (course). */
function stripValue(player) {
  if (modeInfo().kind === 'score') return hitsLabel(player.score)
  return `${player.cleared}/${player.sequence.length}`
}

function stripSub(player) {
  if (player.index >= player.sequence.length) return 'terminé'
  const target = targetShort(player.sequence[player.index])
  if (modeInfo().kind === 'score') {
    return `cible ${player.index + 1}/${player.sequence.length} · ${target}`
  }
  return `cible ${target}`
}

/* ------------------------------------------------------------------ */
/* Le cadran des cibles                                                */
/* ------------------------------------------------------------------ */

/**
 * La séquence complète du joueur actif : les vingt numéros dans son ordre,
 * puis le Bull final. La cible courante passe à l'ambre ; les cibles passées
 * montrent leurs hits (modes au score) ou une coche (course).
 */
function clockPanel(player) {
  const mode = modeInfo()
  const target = player.sequence[player.index]
  const scoreMode = mode.kind === 'score'

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-2.5 flex items-start justify-between gap-2' },
      el(
        'div',
        { class: 'min-w-0' },
        el('p', { class: 'label-xs' }, `Cible ${player.index + 1} / ${player.sequence.length}`),
        el(
          'p',
          { class: 'mt-0.5 truncate text-xl leading-tight font-extrabold text-dart-amber' },
          clockTargetLabel(state.segment, target),
        ),
        el('p', { class: 'mt-1 text-xs leading-snug text-ink-400' }, clockTargetHint(state.segment, target)),
      ),
      el(
        'div',
        { class: 'shrink-0 text-right' },
        el('p', { class: 'label-xs' }, scoreMode ? 'Hits' : 'Validées'),
        el(
          'p',
          { class: 'text-2xl leading-none font-extrabold tabular-nums text-ink-100' },
          scoreMode ? String(player.score) : `${player.cleared}/${player.sequence.length}`,
        ),
        scoreMode
          ? el(
              'p',
              { class: 'mt-0.5 text-xs font-semibold text-ink-500' },
              `sur ${player.sequence.length * mode.maxHits}`,
            )
          : null,
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-7 gap-1 sm:gap-1.5' },
      player.sequence.map((cell, index) => clockCell(cell, index, player, mode)),
    ),
    legend(mode),
  )
}

function clockCell(cell, index, player, mode) {
  const status = index < player.index ? 'done' : index === player.index ? 'current' : 'todo'
  const name = clockTargetLabel(state.segment, cell)
  const result = status === 'done' ? player.results[index] : null

  let sub = null
  if (status === 'current') {
    sub = el('span', { class: 'mt-0.5 text-[0.6875rem] leading-none font-bold' }, 'cible')
  } else if (status === 'done' && mode.kind === 'score') {
    sub = el(
      'span',
      {
        class: `mt-0.5 text-[0.6875rem] leading-none font-bold tabular-nums ${
          result > 0 ? 'text-dart-green' : 'text-ink-500'
        }`,
      },
      result > 0 ? `+${result}` : '0',
    )
  } else if (status === 'done') {
    sub = icon('check', { size: 11 })
  } else {
    sub = el('span', { class: 'mt-0.5 text-[0.6875rem] leading-none text-ink-500' }, '·')
  }

  const statusText = status === 'current' ? ' — cible à toucher' : status === 'done' ? ' — passée' : ''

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
      dataset: { clock: String(index) },
      'aria-label': `${index + 1}. ${name}${statusText}`,
    },
    el(
      'span',
      {
        class: `leading-none font-extrabold tabular-nums ${
          cell === CLOCK_BULL ? 'text-[0.6875rem]' : 'text-base'
        }`,
      },
      cell === CLOCK_BULL ? 'Bull' : String(cell),
    ),
    sub,
  )
}

function legend(mode) {
  return el(
    'div',
    {
      class:
        'mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[0.6875rem] font-semibold text-ink-400',
    },
    el(
      'span',
      { class: 'flex items-center gap-1.5' },
      el('span', {
        'aria-hidden': 'true',
        class: 'h-2.5 w-2.5 rounded-sm border-2 border-dart-amber bg-dart-amber/15',
      }),
      'Cible à toucher',
    ),
    el(
      'span',
      { class: 'flex items-center gap-1.5' },
      el('span', {
        'aria-hidden': 'true',
        class: 'h-2.5 w-2.5 rounded-sm border-2 border-dart-green/60 bg-dart-green/10',
      }),
      mode.kind === 'score' ? 'Cible passée · hits gagnés' : 'Cible validée',
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Le dernier tour et la consigne                                      */
/* ------------------------------------------------------------------ */

function turnPanel() {
  const mode = modeInfo()
  const player = activePlayer()
  const target = currentTarget()
  const live = state.volley.length > 0
  const last = state.lastTurn

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-2 flex items-center justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live ? `Volée en cours · ${player.name}` : last ? `Dernier tour · ${last.playerName}` : 'Premier tour',
      ),
      live
        ? dartsDots(mode.turnSteps - state.volley.length, mode.turnSteps)
        : last
          ? resultPill(last)
          : null,
    ),
    live ? volleySlots(player, state.volley, mode) : last ? lastBox(last, mode) : null,
    feedbackRow('idle', instructionLine(player, target, mode)),
  )
}

/** Les cases de la volée en cours : le jet reçu (HIT / MISS), puis la cible suivante. */
function volleySlots(player, entries, mode) {
  const current = player.sequence[player.index]

  return el(
    'div',
    { class: 'mb-2 grid grid-cols-3 gap-2' },
    Array.from({ length: mode.turnSteps }, (_, slotIndex) => {
      const entry = entries[slotIndex]

      if (entry) {
        const hit = entry.hits > 0
        return el(
          'div',
          {
            class: `rounded-xl border px-2 py-2 ${
              hit ? 'border-dart-green/60 bg-dart-green/5' : 'border-ink-800 bg-ink-850'
            }`,
          },
          el('p', { class: 'text-center text-xs font-semibold text-ink-500' }, `Fléchette ${slotIndex + 1}`),
          el(
            'p',
            { class: 'mt-1 truncate text-center text-xs font-semibold text-ink-400' },
            clockTargetLabel(state.segment, entry.target),
          ),
          el(
            'p',
            {
              class: `mt-0.5 truncate text-center text-sm font-extrabold ${
                hit ? 'text-dart-green' : 'text-dart-red'
              }`,
            },
            hit ? 'HIT' : 'MISS',
          ),
        )
      }

      const isNext = slotIndex === entries.length
      // En « 1 fléchette / cible », les cibles à venir se suivent dans la
      // séquence ; en « Jusqu'à toucher », elles dépendent des HIT à venir.
      const ahead = slotIndex - entries.length
      const target = isNext
        ? current
        : mode.id === 'one'
          ? player.sequence[player.index + ahead]
          : undefined
      const label = target === undefined ? '—' : clockTargetLabel(state.segment, target)

      return el(
        'div',
        {
          class: `rounded-xl border px-2 py-2 ${
            isNext ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
          }`,
        },
        el('p', { class: 'text-center text-xs font-semibold text-ink-500' }, `Fléchette ${slotIndex + 1}`),
        el(
          'p',
          { class: `mt-1 truncate text-center text-xs font-semibold ${isNext ? 'text-ink-200' : 'text-ink-500'}` },
          label,
        ),
        el(
          'p',
          {
            class: `mt-0.5 truncate text-center text-sm font-extrabold ${
              isNext ? 'text-dart-amber' : 'text-ink-500'
            }`,
          },
          isNext ? 'à jouer' : '—',
        ),
      )
    }),
  )
}

/** La pastille du dernier résultat : MISS ou « N hits ». */
function resultPill(last) {
  const good = last.validated
  const label = last.hits === 0 ? 'MISS' : hitsLabel(last.hits)
  return el('p', { class: `text-sm font-extrabold ${good ? 'text-dart-green' : 'text-dart-red'}` }, label)
}

function lastBox(last, mode) {
  return el(
    'div',
    {
      class: `mb-2 rounded-xl border px-3 py-2.5 ${
        last.validated ? 'border-dart-green/40 bg-dart-green/10' : 'border-ink-800 bg-ink-850'
      }`,
      dataset: { lastTurn: '1' },
    },
    el(
      'p',
      { class: `text-sm font-bold ${last.validated ? 'text-dart-green' : 'text-ink-300'}` },
      lastSummary(last, mode),
    ),
  )
}

/** Le résumé du dernier tour : ce que la volée a fait des cibles. */
function lastSummary(last, mode) {
  if (mode.id === 'one') {
    const parts = last.entries.map((entry) => `${entry.hits > 0 ? 'HIT' : 'MISS'} sur ${targetShort(entry.target)}`)
    return `Volée de ${last.playerName} : ${parts.join(' · ')} — ${hitsLabel(last.hits)}.`
  }
  if (mode.id === 'until') {
    const parts = last.entries.map((entry) => `${entry.hits > 0 ? 'HIT' : 'MISS'} sur ${targetShort(entry.target)}`)
    const validated = `${last.hits} cible${last.hits > 1 ? 's' : ''} validée${last.hits > 1 ? 's' : ''}`
    const tail = last.won
      ? `toutes les cibles touchées, ${last.playerName} gagne !`
      : last.hits === 0
        ? 'aucune cible validée'
        : validated
    return `Volée de ${last.playerName} : ${parts.join(' · ')} — ${tail}.`
  }

  const entry = last.entries[0]
  const name = clockTargetLabel(last.segment, entry.target)
  if (last.hits === 0) return `${last.playerName} : MISS sur ${name}.`
  return `${last.playerName} : ${hitsLabel(last.hits)} sur ${name} — +${hitsLabel(last.hits)}.`
}

/** La consigne du tour en cours, adressée au joueur actif. */
function instructionLine(player, target, mode) {
  const name = clockTargetLabel(state.segment, target)
  if (mode.id === 'one') {
    return `À ${player.name} : ${name} — HIT ou MISS (fléchette ${state.volley.length + 1} sur ${mode.turnSteps}).`
  }
  if (mode.id === 'three') return `À ${player.name} : ${name} — combien de vos 3 fléchettes l’ont touchée ?`
  return `À ${player.name} : ${name} — HIT pour avancer, MISS pour rester (fléchette ${state.volley.length + 1} sur ${mode.turnSteps}).`
}

function feedbackRow(tone, text) {
  const style = TONE[tone] ?? TONE.idle

  return el(
    'div',
    { class: `flex items-center gap-2 rounded-xl px-3 py-2.5 ${style.bg}` },
    icon(style.icon, { size: 18, className: style.text }),
    el('p', { class: `min-w-0 flex-1 text-sm font-bold ${style.text}` }, text),
  )
}

/* ------------------------------------------------------------------ */
/* Pavé                                                                */
/* ------------------------------------------------------------------ */

function keypad() {
  const mode = modeInfo()
  const choices = clockChoices(state.mode)
  const target = currentTarget()

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-2 flex items-baseline justify-between gap-2' },
      el('p', { class: 'label-xs shrink-0' }, mode.id === 'three' ? 'Fléchettes sur la cible' : 'Résultat sur la cible'),
      el('p', { class: 'hidden text-right text-xs text-ink-400 min-[420px]:block' }, clockTargetLabel(state.segment, target)),
    ),
    el(
      'div',
      { class: 'grid grid-cols-2 gap-2' },
      choices.map((choice) => choiceButton(choice, mode)),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, padHint(target, mode)),
  )
}

/** Un gros bouton tactile : libellé, sous-titre, et ce qu'il enregistre. */
function bigButton({ label, caption, dataset, tone, tall = false, onClick }) {
  return el(
    'button',
    {
      type: 'button',
      dataset,
      'aria-label': `${label} — ${caption}`,
      class: `flex ${tall ? 'h-36' : 'h-24'} flex-col items-center justify-center gap-1 rounded-2xl border transition active:scale-[0.98] ${tone}`,
      onClick,
    },
    el('span', { class: `leading-none font-extrabold ${tall ? 'text-5xl' : 'text-4xl'}` }, label),
    el('span', { class: 'text-xs font-bold opacity-80' }, caption),
  )
}

function choiceButton(choice, mode) {
  const miss = choice.hits === 0
  const three = mode.id === 'three'

  return bigButton({
    label: choice.label,
    caption: choiceCaption(choice, mode),
    dataset: miss ? { action: 'miss' } : three ? { hits: choice.value } : { action: 'hit' },
    tone: miss ? CHOICE_TONES.miss : CHOICE_TONES.hit,
    tall: !three,
    onClick: () => play(choice.value),
  })
}

function choiceCaption(choice, mode) {
  if (choice.hits === 0) return mode.kind === 'race' ? 'on reste ici' : '0 hit'
  if (mode.id === 'three') return `${choice.hits} touche${choice.hits > 1 ? 's' : ''}`
  if (mode.kind === 'race') return 'cible suivante'
  return '1 hit'
}

/** Ce que le pavé attend à cet instant. */
function padHint(target, mode) {
  const name = clockTargetLabel(state.segment, target)
  if (mode.id === 'three') return `Cible : ${name} — 1, 2, 3 ou MISS selon vos 3 fléchettes.`
  if (mode.kind === 'race') return `Cible : ${name} — HIT pour avancer, MISS pour rester.`
  return `Cible : ${name} — HIT ou MISS, puis cible suivante.`
}

/* ------------------------------------------------------------------ */
/* Départage au Bull : la vue                                          */
/* ------------------------------------------------------------------ */

function tieBreakView() {
  const tb = state.tiebreak
  const shooter = state.players[tb.shooters[tb.position]]

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Around the Clock',
      subtitle: `Départage au Bull · ${shooter.name} · Tour ${tb.round}`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    playArea({
      panels: [tieBreakPanel(tb)],
      controls: bullPad(shooter),
    }),
    bottomBar(),
  )
}

function tieBreakPanel(tb) {
  const shooter = state.players[tb.shooters[tb.position]]

  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, `Départage au Bull · tour ${tb.round}`),
    el('p', { class: 'mt-1 text-xl font-extrabold text-dart-amber' }, `${shooter.name} tire au Bull`),
    el(
      'p',
      { class: 'mt-1 text-xs leading-snug text-ink-400' },
      'Le Bull extérieur (25) comme le Bullseye (50) comptent. Un seul touche : il gagne ; plusieurs touchent : eux seuls continuent ; personne ou tout le monde : on rejoue.',
    ),
    el(
      'div',
      { class: 'mt-3 flex flex-col gap-1.5' },
      state.winners.map((index) => tieBreakRow(index, tb)),
    ),
    tb.last ? el('div', { class: 'mt-3' }, feedbackRow(tieBreakTone(tb.last), tieBreakStory(tb.last))) : null,
  )
}

/** Une ligne du départage : le joueur, ses hits de la partie et son état au Bull. */
function tieBreakRow(index, tb) {
  const player = state.players[index]
  const at = tb.shooters.indexOf(index)
  const alive = at >= 0

  let badge
  let tone = 'border-ink-800 bg-ink-850 text-ink-400'
  if (!alive) {
    badge = 'éliminé'
  } else if (at < tb.position) {
    const hit = tb.shots[at] === true
    badge = hit ? 'HIT' : 'MISS'
    tone = hit
      ? 'border-dart-green/45 bg-dart-green/10 text-dart-green'
      : 'border-dart-red/45 bg-dart-red/10 text-dart-red'
  } else if (at === tb.position) {
    badge = 'à tirer'
    tone = 'border-dart-amber/50 bg-dart-amber/15 text-dart-amber'
  } else {
    badge = 'en lice'
  }

  return el(
    'div',
    {
      class: `flex items-center justify-between gap-3 rounded-xl border px-3 py-2 ${tone}`,
      dataset: { tiePlayer: String(index) },
    },
    el('span', { class: 'min-w-0 truncate text-sm font-bold' }, player.name),
    el('span', { class: 'shrink-0 text-xs font-extrabold' }, `${hitsLabel(player.score)} · ${badge}`),
  )
}

function tieBreakTone(last) {
  if (last.roundEnd === 'repeat') return 'idle'
  if (last.roundEnd === 'narrow') return 'good'
  return last.hit ? 'good' : 'idle'
}

function tieBreakStory(last) {
  if (last.roundEnd === 'repeat') {
    return last.allHit
      ? `Tour ${last.round} : tous ont touché le Bull — on rejoue un tour avec les mêmes joueurs.`
      : `Tour ${last.round} : personne n’a touché le Bull — on rejoue un tour avec les mêmes joueurs.`
  }
  if (last.roundEnd === 'narrow') {
    const names = last.survivors.map((index) => state.players[index].name)
    return `Tour ${last.round} : seuls ${names.join(' et ')} restent en lice.`
  }
  return last.hit ? `${last.playerName} : HIT au Bull — reste en lice.` : `${last.playerName} : MISS au Bull.`
}

function bullPad(shooter) {
  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-2 flex items-baseline justify-between gap-2' },
      el('p', { class: 'label-xs shrink-0' }, 'Au Bull'),
      el('p', { class: 'hidden text-right text-xs text-ink-400 min-[420px]:block' }, shooter.name),
    ),
    el(
      'div',
      { class: 'grid grid-cols-2 gap-2' },
      bigButton({
        label: 'HIT',
        caption: 'Bull touché',
        dataset: { action: 'hit' },
        tone: CHOICE_TONES.hit,
        tall: true,
        onClick: () => bullShot(true),
      }),
      bigButton({
        label: 'MISS',
        caption: 'Bull manqué',
        dataset: { action: 'miss' },
        tone: CHOICE_TONES.miss,
        tall: true,
        onClick: () => bullShot(false),
      }),
    ),
    el(
      'p',
      { class: 'mt-2 text-center text-xs text-ink-500' },
      'Le Bull extérieur (25) comme le Bullseye (50) comptent.',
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

function resultsView() {
  const mode = modeInfo()
  const scoreMode = mode.kind === 'score'
  const tied = scoreMode && state.winners.length > 1
  const winner = state.players[state.winners[0]]
  const count = state.players.length

  let subtitle
  if (scoreMode) {
    if (tied) {
      subtitle = 'Même nombre de hits : jouez le Bull pour départager le vainqueur.'
    } else if (state.wonByBull) {
      subtitle = `${hitsLabel(winner.score)} · départagé au Bull`
    } else {
      subtitle = `${hitsLabel(winner.score)} · ${countLabel(winner.cleared, 'cible')} touchée${winner.cleared > 1 ? 's' : ''}`
    }
  } else {
    subtitle = `${countLabel(winner.turns, 'tour')} · ${winner.cleared} / ${winner.sequence.length} cibles validées`
  }

  const extraActions = tied
    ? [
        el(
          'button',
          { type: 'button', class: 'btn btn-primary btn-lg w-full sm:w-56', onClick: startTieBreak },
          icon('target'),
          'Jouer le Bull',
        ),
      ]
    : []

  return resultView({
    eyebrow: `${clockSegmentLabel(state.segment)} · ${mode.label} · ${clockOrderLabel(state.order)}${state.bull ? '' : ' · sans le Bull'} · ${countLabel(count, 'joueur')}`,
    headline: tied ? headline() : `${winner.name} gagne !`,
    subtitle,
    onRestart: rematch,
    extraActions,
    children: state.players.map((player, index) =>
      statCard(
        player.name,
        scoreMode
          ? [
              ['Score', hitsLabel(player.score)],
              ['Cibles touchées', `${player.cleared} / ${player.sequence.length}`],
              ['Tours joués', player.turns],
              ['MISS', player.misses],
            ]
          : [
              ['Cibles validées', `${player.cleared} / ${player.sequence.length}`],
              ['Tours joués', player.turns],
              ['MISS', player.misses],
            ],
        { highlight: state.winners.includes(index) },
      ),
    ),
  })
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

/** La séquence relue du stockage est-elle les vingt numéros, puis le Bull ? */
function isSequence(sequence, bull) {
  if (!Array.isArray(sequence) || sequence.length !== (bull ? 21 : 20)) return false
  const numbers = sequence.slice(0, 20)
  if (new Set(numbers).size !== 20) return false
  if (!numbers.every((number) => Number.isInteger(number) && number >= 1 && number <= 20)) return false
  return bull ? sequence[20] === CLOCK_BULL : true
}

function isPlayer(player, bull) {
  if (!player || typeof player.name !== 'string') return false
  if (!isSequence(player.sequence, bull)) return false
  const length = player.sequence.length
  if (!Number.isInteger(player.index) || player.index < 0 || player.index > length) return false
  if (!Array.isArray(player.results) || player.results.length !== player.index) return false
  if (!player.results.every((value) => Number.isInteger(value) && value >= 0 && value <= 3)) return false
  return [player.score, player.cleared, player.turns, player.misses].every(Number.isFinite)
}

/** Un appui relu du stockage : une cible, et ses hits (0 à 3). */
function isClockEntry(entry) {
  if (!entry || typeof entry !== 'object') return false
  const targetOk =
    entry.target === CLOCK_BULL || (Number.isInteger(entry.target) && entry.target >= 1 && entry.target <= 20)
  return targetOk && Number.isInteger(entry.hits) && entry.hits >= 0 && entry.hits <= 3
}

/** La volée en cours (au milieu d'un tour) : moins d'appuis que le tour n'en compte. */
function isVolley(volley, mode) {
  if (!Array.isArray(volley) || volley.length >= mode.turnSteps) return false
  return volley.every(isClockEntry)
}

function isLastTurn(last) {
  if (last === null) return true
  if (!last || typeof last !== 'object' || !Array.isArray(last.entries)) return false
  return (
    last.entries.length >= 1 &&
    last.entries.length <= CLOCK_DARTS &&
    last.entries.every(isClockEntry) &&
    Number.isFinite(last.hits)
  )
}

/** L'état de départage relu du stockage est-il jouable ? */
function isTiebreak(tb, players, mode) {
  if (tb === null) return true
  if (!tb || typeof tb !== 'object' || mode.kind !== 'score') return false
  if (!Array.isArray(players) || !Array.isArray(tb.shooters) || tb.shooters.length < 2) return false
  if (!tb.shooters.every((index) => Number.isInteger(index) && index >= 0 && index < players.length)) return false
  if (new Set(tb.shooters).size !== tb.shooters.length) return false
  if (!Number.isInteger(tb.round) || tb.round < 1) return false
  if (!Number.isInteger(tb.position) || tb.position < 0 || tb.position >= tb.shooters.length) return false
  if (!Array.isArray(tb.shots) || tb.shots.length !== tb.position) return false
  return tb.shots.every((shot) => typeof shot === 'boolean')
}

function init() {
  const saved = load(KEY)
  const validMode = saved && CLOCK_MODES.includes(saved.mode) ? clockMode(saved.mode) : null
  const tiebreakOk = validMode ? isTiebreak(saved.tiebreak, saved.players, validMode) : false
  const hasTiebreak = Boolean(saved?.tiebreak)
  const allDone =
    Array.isArray(saved?.players) &&
    saved.players.every((player) => player.index === player.sequence.length)
  const validTiePlayers =
    hasTiebreak &&
    allDone &&
    Array.isArray(saved.winners) &&
    saved.winners.length >= 2 &&
    saved.winners.every((index) => Number.isInteger(index) && index >= 0 && index < saved.players.length) &&
    saved.tiebreak.shooters.every((index) => saved.winners.includes(index))

  const valid =
    saved &&
    Array.isArray(saved.players) &&
    saved.players.length >= MIN_PLAYERS &&
    saved.players.length <= MAX_PLAYERS &&
    CLOCK_SEGMENTS.includes(saved.segment) &&
    validMode &&
    CLOCK_ORDERS.includes(saved.order) &&
    typeof saved.bull === 'boolean' &&
    !saved.finished &&
    Number.isInteger(saved.activeIndex) &&
    saved.activeIndex >= 0 &&
    saved.activeIndex < saved.players.length &&
    saved.players.every((player) => isPlayer(player, saved.bull)) &&
    tiebreakOk &&
    isVolley(saved.volley, validMode) &&
    (saved.volley.length === 0 || !hasTiebreak) &&
    (hasTiebreak
      ? validTiePlayers
      : saved.players.every((player) => player.index < player.sequence.length)) &&
    isLastTurn(saved.lastTurn)

  if (valid) {
    state = saved
    history = []
  }
  rerender()
}

init()
