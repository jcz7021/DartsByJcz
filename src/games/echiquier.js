/**
 * L'Échiquier Bicolore.
 *
 * Un duel en quatre manches où les chiffres n'ont d'importance que par leur
 * fond. Chaque joueur choisit son camp — noir ou blanc — et doit planter toutes
 * les fléchettes de sa volée dans sa propre couleur pour marquer.
 *
 * Règles :
 * 1. Le joueur 1 choisit son camp ; le joueur 2 prend l'autre.
 * 2. Quatre manches, une volée de trois fléchettes par joueur et par manche.
 * 3. Pour marquer, toutes les fléchettes de la volée doivent tomber dans sa
 *    couleur : chacune rapporte alors la valeur de son chiffre, sans tenir
 *    compte du double ni du triple.
 * 4. Une fléchette dans la couleur adverse donne sa valeur à l'adversaire, et
 *    les fléchettes de sa propre couleur ne rapportent rien sur cette volée.
 * 5. Le Bull (25 ou 50) est neutre pour les points : il ne rapporte rien, mais
 *    il n'est pas de la couleur du tireur et casse donc la volée. En revanche,
 *    il retire une fléchette à l'adversaire pour son prochain tour.
 * 6. Un manqué casse la volée.
 *
 * Disposition : le duel se lit de haut en bas. Les deux camps face à face avec
 * leur score, puis la volée en trois cases — l'une d'elles peut être barrée par
 * le Bull adverse —, puis le pavé aux couleurs de la cible. La couleur du camp
 * actif est cerclée de vert : c'est la seule qui fait marquer.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CREAM,
  ECHIQUIER_COLORS,
  ECHIQUIER_DARTS,
  ECHIQUIER_MAX_STEAL,
  ECHIQUIER_ROUNDS,
  SEGMENTS,
  bullDart,
  dartZoneLabel,
  echiquierDartsAllowed,
  echiquierWinner,
  gradeEchiquierVolley,
  missDart,
  oppositeColor,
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
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'
import { echiquierRules } from '../rules/echiquier.js'

const app = $('#app')
const KEY = STORAGE_KEYS.echiquier

/** Le duel se joue à deux : chaque camp n'a qu'un adversaire. */
const DUEL_PLAYERS = 2

/**
 * Habillage des deux camps. La portion noire a besoin d'un liseré pour se
 * détacher du fond sombre ; la crème éclaire la touche à elle seule.
 */
const COLORS = {
  [BLACK]: {
    label: 'Noir',
    key: 'border-ink-600 bg-dart-onyx text-ink-100',
    swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx',
  },
  [CREAM]: {
    label: 'Blanc',
    key: 'border-dart-cream bg-dart-cream text-ink-950',
    swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream',
  },
}

/** Habillage des verdicts. */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  bad: { icon: 'close', text: 'text-dart-red', bg: 'bg-dart-red/15' },
  hot: { icon: 'target', text: 'text-dart-amber', bg: 'bg-dart-amber/10' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
}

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
const otherPlayer = () => state.players[(state.activeIndex + 1) % state.players.length]

/** Fléchettes déjà lancées dans la volée — donc aussi la position courante. */
const thrown = () => state.turnDarts.length

/** Fléchettes autorisées pour le tour en cours. */
const activeAllowed = () => echiquierDartsAllowed(activePlayer())

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

function newGame(names, { color } = {}) {
  const firstColor = ECHIQUIER_COLORS.includes(color) ? color : BLACK

  state = {
    players: names.slice(0, DUEL_PLAYERS).map((name, index) => ({
      id: `p${index}`,
      name,
      color: index === 0 ? firstColor : oppositeColor(firstColor),
      score: 0,
      turns: 0,
      darts: 0,
      ownDarts: 0,
      opponentDarts: 0,
      bulls: 0,
      misses: 0,
      perfectVolleys: 0,
      pointsGiven: 0,
      steals: 0,
      stolenDarts: 0,
      pendingSteal: 0,
      volleys: [],
    })),
    round: 1,
    activeIndex: 0,
    turnDarts: [],
    lastTurn: null,
    finished: false,
    winnerIndex: null,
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
/* Déroulement d'une volée                                             */
/* ------------------------------------------------------------------ */

/**
 * Enregistre une fléchette. Le score n'est appliqué qu'à la fin de la volée :
 * le jeu est « tout ou rien », une fléchette de la couleur du joueur ne vaut
 * quelque chose que si toutes les autres la rejoignent. Le panneau de volée
 * annonce donc le total en attente tant que la volée n'est pas complète.
 */
function throwDart(dart) {
  if (!state || state.finished) return
  if (thrown() >= activeAllowed()) return

  snapshot()
  state.turnDarts.push(dart)

  if (thrown() >= activeAllowed()) {
    endTurn()
    return
  }

  persist()
  rerender()
}

/**
 * Clôt la volée, applique son verdict et passe la main. Les fléchettes volées
 * par le Bull sont décomptées du tour du joueur qui les a subies.
 */
function endTurn() {
  if (!state || state.finished) return
  if (state.turnDarts.length === 0) return

  const player = activePlayer()
  const opponent = otherPlayer()
  const allowed = echiquierDartsAllowed(player)
  const volley = gradeEchiquierVolley(state.turnDarts, player.color, allowed)

  player.turns += 1
  player.darts += volley.entries.length
  player.ownDarts += volley.entries.filter((entry) => entry.kind === 'own').length
  player.opponentDarts += volley.opponentDarts
  player.bulls += volley.entries.filter((entry) => entry.kind === 'bull').length
  player.misses += volley.misses
  player.stolenDarts += player.pendingSteal

  if (volley.perfect) {
    player.score += volley.ownPoints
    player.perfectVolleys += 1
  } else {
    opponent.score += volley.givenPoints
    player.pointsGiven += volley.givenPoints
  }

  if (volley.steals > 0) {
    opponent.pendingSteal = Math.min(
      ECHIQUIER_MAX_STEAL,
      opponent.pendingSteal + volley.steals,
    )
    player.steals += volley.steals
  }

  player.pendingSteal = 0

  state.lastTurn = {
    playerName: player.name,
    playerColor: player.color,
    opponentName: opponent.name,
    allowed,
    volley,
  }
  state.turnDarts = []

  const nextIndex = (state.activeIndex + 1) % state.players.length

  if (nextIndex === 0) {
    if (state.round >= ECHIQUIER_ROUNDS) {
      finishGame()
      return
    }
    state.round += 1
  }

  state.activeIndex = nextIndex
  persist()
  rerender()
}

/** Les quatre manches sont jouées : le score décide. */
function finishGame() {
  if (!state || state.finished) return

  state.finished = true
  state.winnerIndex = echiquierWinner(state.players)
  state.finishedAt = Date.now()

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
  newGame(
    state.players.map((player) => player.name),
    { color: state.players[0].color },
  )
}

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  infoDialog(echiquierRules())
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    title: "L'Échiquier Bicolore",
    subtitle: `Duel en ${ECHIQUIER_ROUNDS} manches · le joueur 2 prend le camp opposé`,
    minPlayers: DUEL_PLAYERS,
    maxPlayers: DUEL_PLAYERS,
    options: [
      {
        key: 'color',
        label: 'Camp du joueur 1',
        value: BLACK,
        choices: ECHIQUIER_COLORS.map((color) => ({
          value: color,
          label: COLORS[color].label,
        })),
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

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: "L'Échiquier Bicolore",
      subtitle: `${player.name} · ${COLORS[player.color].label} · Manche ${state.round}/${ECHIQUIER_ROUNDS}`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-28' },
      scorePanel(),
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
/* Tableau des camps                                                   */
/* ------------------------------------------------------------------ */

function scorePanel() {
  const player = activePlayer()

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-center justify-between gap-3' },
      el('p', { class: 'label-xs' }, `Manche ${state.round} / ${ECHIQUIER_ROUNDS}`),
      el('p', { class: 'truncate text-xs font-semibold text-ink-400' }, `À jouer : ${player.name}`),
    ),
    el(
      'div',
      { class: 'grid grid-cols-2 gap-3' },
      state.players.map((member, index) => teamCard(member, index === state.activeIndex)),
    ),
    el(
      'div',
      { class: 'mt-3 flex items-center gap-2 rounded-xl bg-ink-850 px-3 py-2' },
      swatch(player.color, 14),
      el(
        'p',
        { class: 'min-w-0 flex-1 text-xs font-semibold text-ink-300' },
        `Votre camp : ${COLORS[player.color].label}. Toutes les fléchettes de la volée doivent y tomber pour marquer.`,
      ),
    ),
  )
}

/** Un camp : son nom, son score, et la fléchette que le Bull lui a prise. */
function teamCard(player, active) {
  const stolen = player.pendingSteal

  return el(
    'div',
    {
      class: `rounded-xl border p-3 transition ${
        active ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
      }`,
    },
    el(
      'div',
      { class: 'flex items-center gap-2' },
      swatch(player.color, 14),
      el(
        'p',
        {
          class: `min-w-0 flex-1 truncate text-sm font-bold ${
            active ? 'text-dart-amber' : 'text-ink-200'
          }`,
        },
        player.name,
      ),
      active
        ? el(
            'span',
            {
              class:
                'shrink-0 rounded-full bg-dart-amber/20 px-1.5 py-0.5 text-[0.5625rem] font-bold text-dart-amber uppercase',
            },
            'à jouer',
          )
        : null,
    ),
    el(
      'p',
      { class: 'mt-2 text-3xl leading-none font-extrabold tabular-nums text-ink-100' },
      String(player.score),
    ),
    el(
      'p',
      { class: 'mt-1 text-[0.625rem] font-semibold text-ink-500' },
      `Camp ${COLORS[player.color].label} · ${player.turns}/${ECHIQUIER_ROUNDS} manches`,
    ),
    stolen > 0
      ? el(
          'p',
          { class: 'mt-1 text-[0.625rem] font-bold text-dart-red' },
          `${countLabel(stolen, 'fléchette')} volée${stolen > 1 ? 's' : ''} ${
            active ? 'ce tour' : 'au prochain tour'
          }`,
        )
      : null,
  )
}

/* ------------------------------------------------------------------ */
/* La volée                                                            */
/* ------------------------------------------------------------------ */

/** La volée en cours, évaluée avec les fléchettes autorisées du tour. */
function currentTurn() {
  const player = activePlayer()

  return {
    playerName: player.name,
    playerColor: player.color,
    opponentName: otherPlayer().name,
    allowed: echiquierDartsAllowed(player),
    volley: gradeEchiquierVolley(state.turnDarts, player.color, echiquierDartsAllowed(player)),
  }
}

/**
 * La volée du tour : trois cases, une par fléchette. La case d'une fléchette
 * volée par le Bull est barrée — le joueur n'aura que deux, voire un seul jet.
 * Tant que la première fléchette suivante n'est pas lancée, le panneau rejoue
 * la volée précédente.
 */
function volleyPanel() {
  const live = thrown() > 0 || !state.lastTurn
  const shown = live ? currentTurn() : state.lastTurn
  const total = volleyTotal(shown.volley)

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-center justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live || !state.lastTurn ? 'Volée du tour' : `Volée de ${shown.playerName}`,
      ),
      el(
        'div',
        { class: 'flex shrink-0 items-center gap-2' },
        live ? dartsDots(shown.allowed - shown.volley.entries.length, shown.allowed) : null,
        total.text
          ? el('p', { class: `text-lg font-extrabold tabular-nums ${total.tone}` }, total.text)
          : null,
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: ECHIQUIER_DARTS }, (_, index) =>
        slot(index, shown, live && index === thrown()),
      ),
    ),
    feedback(shown, live),
  )
}

/** Le total de la volée : acquis, en attente, ou donné à l'adversaire. */
function volleyTotal(volley) {
  if (volley.entries.length === 0) return { text: '', tone: 'text-ink-500' }
  if (volley.perfect) return { text: `+${volley.ownPoints}`, tone: 'text-dart-green' }
  if (volley.clean) return { text: `+${volley.ownPoints} ?`, tone: 'text-dart-amber' }
  if (volley.givenPoints > 0) {
    return { text: `+${volley.givenPoints} adverse`, tone: 'text-dart-red' }
  }
  return { text: '0', tone: 'text-ink-500' }
}

/** Une case de la volée : la fléchette reçue, son camp et ce qu'elle compte. */
function slot(index, shown, isNext) {
  if (index >= shown.allowed) return stolenSlot(index)

  const entry = shown.volley.entries[index] ?? null
  if (!entry) return emptySlot(index, isNext)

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
      entry.kind === 'bull'
        ? bullDot()
        : entry.color
          ? swatch(entry.color, 12)
          : neutralDot(),
      el(
        'span',
        {
          class: `truncate text-xs font-bold ${
            entry.kind === 'miss' ? 'text-ink-500' : 'text-ink-200'
          }`,
        },
        dartZoneLabel(entry.dart),
      ),
    ),
    el(
      'p',
      { class: `mt-1 text-center text-xs font-bold tabular-nums ${entryTone(entry, shown.volley)}` },
      entryPoints(entry, shown.volley),
    ),
    el(
      'p',
      { class: 'mt-0.5 truncate text-center text-[0.625rem] font-semibold text-ink-500' },
      entryRecipient(entry, shown.volley),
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
      neutralDot(),
      el(
        'span',
        { class: `truncate text-xs font-bold ${isNext ? 'text-dart-amber' : 'text-ink-600'}` },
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

/** Une fléchette retirée par le Bull adverse : elle ne sera pas lancée. */
function stolenSlot(index) {
  return el(
    'div',
    { class: 'rounded-xl border border-dart-red/30 bg-dart-red/5 px-2 py-2' },
    el('p', { class: 'text-center text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    el(
      'div',
      { class: 'mt-1.5 flex items-center justify-center gap-1.5' },
      icon('minus', { size: 12, className: 'text-dart-red' }),
      el('span', { class: 'truncate text-xs font-bold text-dart-red' }, 'volée'),
    ),
    el('p', { class: 'mt-1 text-center text-xs font-bold tabular-nums text-dart-red' }, '−1'),
    el('p', { class: 'mt-0.5 truncate text-center text-[0.625rem] font-semibold text-ink-500' }, 'Bull adverse'),
  )
}

/** Le ton d'une fléchette : verte quand elle compte, rouge quand elle casse. */
function entryTone(entry, volley) {
  if (entry.kind === 'own') return volley.clean ? 'text-dart-green' : 'text-ink-500'
  if (entry.kind === 'opponent') return 'text-dart-red'
  if (entry.kind === 'bull') return 'text-dart-amber'
  return 'text-ink-500'
}

/** Ce que la fléchette compte : son chiffre, 0 si la volée est cassée, ou le vol. */
function entryPoints(entry, volley) {
  if (entry.kind === 'own') return volley.clean ? `+${entry.value}` : '0'
  if (entry.kind === 'opponent') return `+${entry.value}`
  if (entry.kind === 'bull') return `−${entry.steal}`
  return '—'
}

/** À qui la fléchette profite — ou ce qu'elle coûte. */
function entryRecipient(entry, volley) {
  if (entry.kind === 'own') return volley.clean ? 'vous' : 'perdu'
  if (entry.kind === 'opponent') return 'adverse'
  if (entry.kind === 'bull') return 'fléchette'
  return 'raté'
}

/**
 * Le verdict de la volée. La dernière fléchette raconte ce qu'elle a fait, et
 * la volée dit si son total est acquis, en attente ou perdu.
 */
function feedback(shown, live) {
  const volley = shown.volley
  const last = volley.entries.at(-1)

  if (live && last) {
    return feedbackRow(toneOfEntry(last, volley), storyOf(last, shown, volley))
  }

  if (!live) {
    return feedbackRow(toneOfVolley(volley), summaryOf(shown))
  }

  return feedbackRow('idle', openingLine(shown))
}

function toneOfEntry(entry, volley) {
  if (entry.kind === 'own') return volley.clean ? 'good' : 'bad'
  if (entry.kind === 'opponent' || entry.kind === 'miss') return 'bad'
  return 'hot'
}

function toneOfVolley(volley) {
  if (volley.perfect) return 'good'
  if (volley.clean) return 'hot'
  if (volley.entries.length > 0) return 'bad'
  return 'idle'
}

/** Le dernier jet, raconté avec le total en attente ou le verdict de la volée. */
function storyOf(entry, shown, volley) {
  const label = dartZoneLabel(entry.dart)
  const rest = shown.allowed - volley.entries.length
  const steals =
    volley.steals > 1 ? ` (${volley.steals} au total sur la volée)` : ''

  if (entry.kind === 'own') {
    if (!volley.clean) {
      return `${label} : la volée est cassée, cette fléchette ne rapporte rien.`
    }
    if (volley.perfect) {
      return `${label} : +${entry.value}. Volée parfaite : +${volley.ownPoints} points.`
    }
    return `${label} : +${entry.value} en attente. Encore ${countLabel(rest, 'fléchette')} dans votre couleur pour valider la volée.`
  }

  if (entry.kind === 'opponent') {
    return `${label} : couleur adverse, +${entry.value} pour ${shown.opponentName}. La volée est cassée.`
  }

  if (entry.kind === 'bull') {
    return `${label} : neutre, ${shown.opponentName} perdra ${countLabel(entry.steal, 'fléchette')} à son prochain tour${steals}. La volée est cassée.`
  }

  return `${label} : la volée est cassée, rien ne marque.`
}

/** Le résumé d'une volée rejouée. */
function summaryOf(shown) {
  const volley = shown.volley

  if (volley.perfect) {
    return `Volée de ${shown.playerName} : parfaite, +${volley.ownPoints} points.`
  }

  const parts = []
  if (volley.givenPoints > 0) parts.push(`+${volley.givenPoints} pour ${shown.opponentName}`)
  if (volley.steals > 0) {
    parts.push(
      `${countLabel(volley.steals, 'fléchette')} retirée${volley.steals > 1 ? 's' : ''} à ${shown.opponentName}`,
    )
  }

  return `Volée de ${shown.playerName} : cassée${parts.length ? `, ${parts.join(' et ')}` : ''}.`
}

/** L'ouverture d'une volée, avec le rappel de la fléchette volée s'il y en a une. */
function openingLine(shown) {
  const stolen = ECHIQUIER_DARTS - shown.allowed

  if (stolen > 0) {
    return `À ${shown.playerName} : ${countLabel(shown.allowed, 'fléchette')} seulement — un Bull adverse lui en a pris ${stolen}.`
  }
  return `À ${shown.playerName} : toutes les fléchettes dans le camp ${COLORS[shown.playerColor].label} pour marquer.`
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

const padLocked = () => state.finished || thrown() >= activeAllowed()

function keypad() {
  const locked = padLocked()

  return el(
    'section',
    { class: 'card p-3' },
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
          class: 'key key-sm flex-col gap-0.5',
          onClick: () => throwDart(missDart()),
        },
        el('span', { class: 'leading-none' }, 'Manqué'),
        el('span', { class: 'text-[0.625rem] leading-none font-bold text-ink-500' }, 'casse la volée'),
      ),
      bullKey(25, locked),
      bullKey(50, locked),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, padHint()),
  )
}

/**
 * Touche d'un chiffre, au fond réel de la cible. Les touches du camp du joueur
 * sont cerclées de vert et portent « vous » ; celles du camp adverse portent
 * « adv. ». Le pavé ne change jamais de mode : seul le fond compte.
 */
function numberKey(number, locked) {
  const color = segmentColor(number)
  const own = color === activePlayer().color

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      'aria-label': `${number}, ${COLORS[color].label.toLowerCase()}${
        own ? ', votre couleur' : ', couleur adverse'
      }`,
      class: `relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${own ? ' ring-2 ring-dart-green/60 ring-offset-1 ring-offset-ink-900' : ''}`,
      onClick: () => throwDart(sectorDart(number)),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
    el(
      'span',
      {
        class: `mt-0.5 rounded-full px-1.5 text-[0.5rem] leading-tight font-bold uppercase ${
          own ? 'bg-dart-green text-ink-950' : 'bg-ink-950/70 text-ink-300'
        }`,
      },
      own ? 'vous' : 'adv.',
    ),
  )
}

/** Touche du centre : neutre, elle vole une fléchette au camp adverse. */
function bullKey(value, locked) {
  const label = value === 50 ? 'Bull' : '25'

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 50 ? 'bull50' : 'bull25' },
      'aria-label': `${value === 50 ? 'Bullseye 50' : 'Bull extérieur 25'}, neutre : retire une fléchette à l’adversaire`,
      class:
        'key key-sm flex-col gap-0.5 border-dart-amber/40 bg-dart-amber/10 text-dart-amber',
      onClick: () => throwDart(bullDart(value)),
    },
    el('span', { class: 'leading-none' }, label),
    el('span', { class: 'text-[0.625rem] leading-none font-bold opacity-80' }, '−1 fléchette'),
  )
}

function padHint() {
  const player = activePlayer()
  const stolen = ECHIQUIER_DARTS - echiquierDartsAllowed(player)
  const base = `Votre camp : ${COLORS[player.color].label}. Toutes les fléchettes de la volée doivent y tomber pour marquer.`

  return stolen > 0
    ? `${base} Bull adverse : ${countLabel(stolen, 'fléchette')} en moins ce tour.`
    : base
}

/** Pastille d'un camp : portion noire ou crème. */
function swatch(color, size) {
  return el('span', {
    'aria-hidden': 'true',
    class: `inline-block shrink-0 ${COLORS[color].swatch}`,
    style: { width: `${size}px`, height: `${size}px` },
  })
}

/** Pastille du Bull : ni noire ni blanche, ambre. */
function bullDot() {
  return el('span', {
    'aria-hidden': 'true',
    class: 'h-3 w-3 shrink-0 rounded-full border-2 border-dart-amber bg-dart-amber/20',
  })
}

/** Pastille d'une case vide. */
function neutralDot() {
  return el('span', {
    'aria-hidden': 'true',
    class: 'h-3 w-3 shrink-0 rounded-full border border-ink-700 bg-ink-800',
  })
}

/* ------------------------------------------------------------------ */
/* Fin de partie                                                       */
/* ------------------------------------------------------------------ */

function resultsView() {
  const winner = state.winnerIndex === null ? null : state.players[state.winnerIndex]
  const draw = state.winnerIndex === null

  return resultView({
    eyebrow: `${ECHIQUIER_ROUNDS} manches · tout ou rien`,
    headline: draw ? 'Égalité' : `${winner.name} gagne !`,
    subtitle: draw
      ? `${state.players[0].score} partout — aucun camp ne prend l’avantage.`
      : `${winner.score} points · camp ${COLORS[winner.color].label} · ${countLabel(
          winner.perfectVolleys,
          'volée',
        )} parfaite${winner.perfectVolleys > 1 ? 's' : ''}`,
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Camp', COLORS[player.color].label],
            ['Score final', player.score],
            ['Volées parfaites', `${player.perfectVolleys} / ${player.turns}`],
            ['Fléchettes dans sa couleur', player.ownDarts],
            ['Fléchettes dans la couleur adverse', player.opponentDarts],
            ['Points donnés à l’adversaire', player.pointsGiven],
            ['Bulls lancés', player.bulls],
            ['Fléchettes volées', player.steals],
            ['Fléchettes subies', player.stolenDarts],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      detailCard(),
    ],
  })
}

/** Détail manche par manche : le score de chaque camp sur les quatre volées. */
function detailCard() {
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, 'Manche par manche'),
    el(
      'div',
      { class: 'mt-3 flex flex-col gap-2' },
      Array.from({ length: ECHIQUIER_ROUNDS }, (_, index) =>
        el(
          'div',
          { class: 'rounded-xl border border-ink-800 bg-ink-850/60 p-2.5' },
          el(
            'div',
            { class: 'mb-2 flex items-center justify-between' },
            el('p', { class: 'text-xs font-bold text-ink-300' }, `Manche ${index + 1}`),
            el('p', { class: 'text-[0.625rem] font-semibold text-ink-500' }, 'deux volées'),
          ),
          el(
            'div',
            { class: 'grid grid-cols-2 gap-2' },
            state.players.map((player) => volleyChip(player, player.volleys[index] ?? null)),
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      'Vert : volée parfaite, points pour le tireur. Rouge : volée cassée, points donnés à l’adversaire.',
    ),
  )
}

/** Une volée de manche : le camp, son score et son verdict. */
function volleyChip(player, volley) {
  if (!volley) {
    return el('div', { class: 'rounded-lg bg-ink-900/60 px-2 py-1.5 text-xs text-ink-600' }, '—')
  }

  const tone = volley.perfect
    ? 'text-dart-green'
    : volley.givenPoints > 0
      ? 'text-dart-red'
      : 'text-ink-500'
  const points = volley.perfect
    ? `+${volley.ownPoints}`
    : volley.givenPoints > 0
      ? `+${volley.givenPoints} adv.`
      : '0'

  return el(
    'div',
    { class: 'flex items-center justify-between gap-2 rounded-lg bg-ink-900/60 px-2 py-1.5' },
    el(
      'span',
      { class: 'flex min-w-0 items-center gap-1.5' },
      swatch(player.color, 10),
      el('span', { class: 'truncate text-[0.625rem] font-semibold text-ink-400' }, player.name),
    ),
    el('span', { class: `shrink-0 text-xs font-bold tabular-nums ${tone}` }, points),
  )
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

function init() {
  const saved = load(KEY)

  // Une partie d'un ancien format — sans volée en cours — n'est pas reprise.
  if (
    saved?.players?.length === DUEL_PLAYERS &&
    !saved.finished &&
    Array.isArray(saved.turnDarts)
  ) {
    state = saved
    history = []
  }

  rerender()
}

init()
