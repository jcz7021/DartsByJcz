/**
 * La Roulette-Couleur.
 *
 * Avant chaque tour, l'adversaire annonce une couleur interdite — à la main,
 * ou tirée au sort par la roulette. Le tireur lance ensuite ses trois
 * fléchettes : celles qui tombent dans une couleur autorisée rapportent leur
 * valeur faciale, celles qui tombent dans la couleur interdite coûtent la leur.
 * La partie se joue en cinq tours par joueur, le score cumulé le plus élevé
 * l'emporte.
 *
 * Les quatre couleurs sont celles du plateau : les portions noires et crème de
 * la cible, et ses anneaux, rouges sur les numéros noirs et verts sur les
 * crèmes — comme sur une cible réelle, où le triple 20 est rouge et le triple
 * 19 vert. Le bullseye est rouge, le bull extérieur vert. Une fléchette hors
 * cible n'appartient à aucune couleur : elle ne coûte jamais rien.
 *
 * Disposition : le tour se lit de haut en bas. Le bandeau des joueurs, puis la
 * couleur interdite — quatre grandes touches, le premier geste du tour —, puis
 * la volée en trois cases qui montrent le jet reçu, sa couleur et ce qu'il
 * rapporte ou coûte, puis le pavé.
 *
 * Le pavé porte les couleurs réelles de la cible et se hache sur la couleur
 * interdite. Une touche hachurée reste active : c'est elle qu'on touche pour
 * enregistrer un jet dans la couleur interdite, et sa pénalité.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CREAM,
  GREEN,
  RED,
  ROULETTE_COLORS,
  ROULETTE_DARTS,
  ROULETTE_ROUNDS,
  ROULETTE_ROUNDS_CHOICES,
  SEGMENTS,
  bullDart,
  dartZoneLabel,
  gradeRouletteVolley,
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
const KEY = STORAGE_KEYS.rouletteCouleur

/**
 * Habillage des quatre couleurs du plateau. Les portions noires ont besoin
 * d'un liseré pour se détacher du fond sombre ; leurs anneaux sont rouges.
 */
const COLORS = {
  [BLACK]: {
    label: 'Noir',
    key: 'border-ink-600 bg-dart-onyx text-ink-100',
    swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx',
    legend: 'Portions simples des dix numéros noirs',
  },
  [CREAM]: {
    label: 'Blanc',
    key: 'border-dart-cream bg-dart-cream text-ink-950',
    swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream',
    legend: 'Portions simples des dix numéros blancs',
  },
  [RED]: {
    label: 'Rouge',
    key: 'border-dart-red/50 bg-dart-red/15 text-dart-red',
    swatch: 'rounded-full border-4 border-dart-red bg-transparent',
    legend: 'Anneaux (doubles et triples) des numéros noirs, et bullseye',
  },
  [GREEN]: {
    label: 'Vert',
    key: 'border-dart-green/50 bg-dart-green/15 text-dart-green',
    swatch: 'rounded-full border-4 border-dart-green bg-transparent',
    legend: 'Anneaux des numéros blancs, et bull extérieur',
  },
}

/** Habillage des verdicts de volée. */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  bad: { icon: 'close', text: 'text-dart-red', bg: 'bg-dart-red/15' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
}

/** Couleur du centre : le bullseye (50) est rouge, le bull extérieur (25) vert. */
const BULL_COLORS = { 25: GREEN, 50: RED }

/** Pas de la roulette : assez de tours pour qu'on la voie ralentir. */
const SPIN_STEPS = 10

let state = null
let history = []
let multiplier = 1

/** Couleur mise en avant pendant la rotation de la roulette, sinon null. */
let spin = null
let spinTimer = null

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

/** Le joueur qui annonce : celui qui suit le tireur dans l'ordre du tour. */
const announcerOf = () => state.players[(state.activeIndex + 1) % state.players.length]

/** Fléchettes déjà lancées dans le tour — donc aussi la position courante. */
const thrown = () => state.turnDarts.length

/** La volée en cours, évaluée ; null tant que la couleur n'est pas annoncée. */
const currentVolley = () =>
  state.forbidden ? gradeRouletteVolley(state.turnDarts, state.forbidden) : null

/** « −60 » plutôt que « -60 » : le tiret d'un score négatif se lit mieux ainsi. */
const shown = (points) => (points < 0 ? `−${Math.abs(points)}` : String(points))

/** « +85 », « −60 », « 0 ». */
const signed = (points) => (points > 0 ? `+${points}` : shown(points))

const plucks = (count) => `${shown(count)} point${Math.abs(count) > 1 ? 's' : ''}`

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

function newGame(names, { rounds = ROULETTE_ROUNDS } = {}) {
  stopSpin()
  state = {
    rounds,
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      score: 0,
      darts: 0,
      penalties: 0,
      clean: 0,
      best: 0,
      volleys: [],
    })),
    activeIndex: 0,
    round: 1,
    forbidden: null,
    turnDarts: [],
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
  stopSpin()
  state = null
  history = []
  multiplier = 1
  remove(KEY)
  rerender()
}

/* ------------------------------------------------------------------ */
/* La roulette                                                         */
/* ------------------------------------------------------------------ */

/** Le tirage s'arrête net : plus aucun minuteur en attente. */
function stopSpin() {
  if (spinTimer) clearTimeout(spinTimer)
  spinTimer = null
  spin = null
}

const randomColor = () => ROULETTE_COLORS[Math.floor(Math.random() * ROULETTE_COLORS.length)]

/** L'annonce reste ouverte tant qu'aucune fléchette n'est lancée. */
const canAnnounce = () => Boolean(state) && !state.finished && thrown() === 0 && !spin

function announce(color) {
  if (!canAnnounce()) return
  state.forbidden = color
  persist()
  rerender()
}

/**
 * Fait tourner la roulette : les couleurs défilent de plus en plus lentement,
 * puis s'arrêtent sur le tirage. La couleur finale n'est tirée qu'à la fin,
 * pour que le ralenti ne trahisse rien.
 */
function spinRoulette() {
  if (!canAnnounce() || spin) return

  let step = 0

  const tick = () => {
    if (!state || state.finished) {
      stopSpin()
      return
    }

    step += 1
    if (step >= SPIN_STEPS) {
      stopSpin()
      announce(randomColor())
      return
    }

    spin = randomColor()
    rerender()
    spinTimer = setTimeout(tick, 35 + step * 10)
  }

  tick()
}

/* ------------------------------------------------------------------ */
/* Déroulement d'un tour                                               */
/* ------------------------------------------------------------------ */

/** Enregistre une fléchette. Le tour se clôt à la troisième. */
function throwDart(dart) {
  if (!state || state.finished || !state.forbidden || spin) return
  if (thrown() >= ROULETTE_DARTS) return

  snapshot()
  state.turnDarts.push(dart)
  multiplier = 1

  if (thrown() >= ROULETTE_DARTS) endTurn()
  else {
    persist()
    rerender()
  }
}

/**
 * Clôt le tour : les points de la volée sont acquis, et le tour passe au joueur
 * suivant — ou la partie s'arrête si tout le monde a joué ses manches. Chaque
 * tour laisse une trace, même une volée blanche : c'est ce qui borne la partie.
 */
function endTurn() {
  if (!state || state.finished || !state.forbidden) return

  stopSpin()

  const player = activePlayer()
  const volley = gradeRouletteVolley(state.turnDarts, state.forbidden)

  player.score += volley.points
  player.darts += state.turnDarts.length
  player.penalties += volley.penalties
  // Une volée blanche n'est pas une volée sans faute : elle n'a rien tenté.
  if (volley.clean && state.turnDarts.length > 0) player.clean += 1
  if (volley.points > player.best) player.best = volley.points
  player.volleys.push({
    points: volley.points,
    penalties: volley.penalties,
    penaltyPoints: volley.penaltyPoints,
  })

  // Conservée telle quelle : le panneau de volée la rejoue au tour suivant.
  state.lastVolley = {
    playerName: player.name,
    forbidden: state.forbidden,
    graded: volley.graded,
    points: volley.points,
    penalties: volley.penalties,
    penaltyPoints: volley.penaltyPoints,
  }

  state.turnDarts = []
  state.forbidden = null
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

/** Indices des joueurs à égalité en tête : ils gagnent ensemble. */
function winners() {
  const best = Math.max(...state.players.map((player) => player.score))
  return state.players.map((player, index) => (player.score === best ? index : -1)).filter((i) => i >= 0)
}

function undo() {
  const previous = history.pop()
  if (!previous) return
  stopSpin()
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
    stopSpin()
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
    { rounds: state.rounds },
  )
}

function showRules() {
  infoDialog({
    title: 'La Roulette-Couleur',
    subtitle: `Une couleur interdite par tour, ${state.rounds} tours chacun.`,
    children: [
      colorLegend(),
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Avant chaque tour, l’adversaire annonce une couleur interdite : à la main, ou tirée au sort par la roulette.',
          'Chaque fléchette tombée dans une autre couleur rapporte sa valeur faciale.',
          'Une fléchette dans la couleur interdite ne rapporte rien et coûte sa valeur : elle est soustraite du tour.',
          'Une fléchette hors cible n’a pas de couleur : elle ne coûte jamais rien.',
          `La partie se joue en ${state.rounds} tours par joueur, le score cumulé le plus élevé l’emporte.`,
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-red' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      adviceCard(),
    ],
  })
}

/** Les quatre couleurs, et ce qu'elles couvrent sur la cible. */
function colorLegend() {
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
          swatch(color, 16),
          el('p', { class: 'text-xs font-bold text-ink-200' }, COLORS[color].label),
        ),
        el('p', { class: 'mt-1.5 text-xs font-semibold text-ink-400' }, COLORS[color].legend),
        segmentsOf(color),
      ),
    ),
  )
}

/** Les numéros d'une portion : les deux couleurs de fond, et elles seules. */
function segmentsOf(color) {
  if (color !== BLACK && color !== CREAM) return null

  return el(
    'p',
    { class: 'mt-0.5 text-xs font-semibold tabular-nums text-ink-500' },
    segmentsIn(color).join(' · '),
  )
}

/** Pourquoi une couleur est plus ou moins contraignante : le sel du jeu. */
function adviceCard() {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Le choix de l’adversaire'),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-300' },
      'Interdire le rouge ou le vert ne ferme que les anneaux : la cible reste ouverte à 90 %, mais le triple 20 devient interdit. Interdire le noir ou le blanc ferme la moitié des numéros — de grands ensembles faciles à viser, à condition de les distinguer d’un coup d’œil.',
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    title: 'La Roulette-Couleur',
    subtitle: 'Évitez la couleur interdite',
    options: [
      {
        key: 'rounds',
        label: 'Tours par joueur',
        value: ROULETTE_ROUNDS,
        choices: ROULETTE_ROUNDS_CHOICES.map((rounds) => ({ value: rounds, label: `${rounds} tours` })),
      },
    ],
    onStart: (names, values) => newGame(names, values),
    onBack: () => {
      window.location.href = '/index.html'
    },
  })
}

/** Le pavé reste fermé tant que la couleur interdite n'est pas annoncée. */
const padLocked = () =>
  !state.forbidden || thrown() >= ROULETTE_DARTS || state.finished || spin !== null

/** L'annonce reste modifiable tant qu'aucune fléchette n'est lancée. */
const pickerLocked = () => thrown() > 0 || state.finished || spin !== null

function gameView() {
  if (state.finished) return resultsView()

  const player = activePlayer()

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'La Roulette-Couleur',
      // Rappel permanent : le bandeau de joueurs défile hors écran.
      subtitle: `${player.name} · tour ${state.round}/${state.rounds} · ${shown(player.score)} pts`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-44' },
      playerStrip(state.players, state.activeIndex, (other) => shown(other.score), {
        subFor: (other) =>
          `tour ${Math.min(other.volleys.length + 1, state.rounds)}/${state.rounds}`,
      }),
      statusPanel(player),
      volleyPanel(currentVolley()),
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
          disabled: !state.forbidden || spin !== null,
          onClick: () => endTurn(),
        },
        'Terminer la volée',
        icon('forward', { size: 18 }),
      ),
    ]),
  )
}

/** Panneau d'état : le joueur, son score, et l'annonce de la couleur interdite. */
function statusPanel(player) {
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
        el('div', { class: 'mt-2' }, dartsDots(ROULETTE_DARTS - thrown())),
      ),
      el(
        'div',
        { class: 'text-right' },
        el('p', { class: 'label-xs' }, 'Score'),
        el(
          'p',
          {
            class: `text-5xl leading-none font-extrabold tabular-nums ${
              player.score < 0 ? 'text-dart-red' : 'text-ink-100'
            }`,
          },
          shown(player.score),
        ),
      ),
    ),
    forbiddenPicker(),
  )
}

/**
 * Couleur interdite du tour. L'adversaire la choisit d'une touche, ou la fait
 * tirer par la roulette. Le choix reste ouvert tant qu'aucune fléchette n'est
 * lancée : on se ravisera d'un doigt, sans annuler quoi que ce soit.
 */
function forbiddenPicker() {
  const locked = pickerLocked()
  const chosen = spin ?? state.forbidden

  return el(
    'div',
    { class: 'mt-3 border-t border-ink-800 pt-3' },
    el(
      'div',
      { class: 'mb-2 flex items-baseline justify-between gap-3' },
      el('p', { class: 'label-xs' }, 'Couleur interdite'),
      el('p', { class: 'truncate text-xs font-semibold text-ink-400' }, `annoncée par ${announcerOf().name}`),
    ),
    el(
      'div',
      { class: 'grid grid-cols-2 gap-2' },
      ROULETTE_COLORS.map((color) => colorChoice(color, chosen === color, locked)),
    ),
    el(
      'button',
      {
        type: 'button',
        disabled: locked,
        dataset: { action: 'roulette' },
        class:
          'btn mt-2 h-12 w-full border border-dashed border-dart-amber/60 bg-dart-amber/5 text-sm font-bold text-dart-amber',
        onClick: spinRoulette,
      },
      icon('roulette', { size: 18 }),
      spin ? 'La roulette tourne…' : 'Tirer à la roulette',
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, pickerHint(locked)),
  )
}

/** Une couleur, prête à être annoncée. */
function colorChoice(color, selected, locked) {
  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { color },
      'aria-pressed': selected ? 'true' : 'false',
      'aria-label': `Interdire ${COLORS[color].label.toLowerCase()} — ${COLORS[color].legend}`,
      class: `btn btn-lg border text-base font-bold ${
        selected
          ? 'border-dart-amber bg-dart-amber/15 text-dart-amber'
          : 'border-ink-700 bg-ink-900/60 text-ink-300'
      }`,
      onClick: () => announce(color),
    },
    swatch(color, 20),
    COLORS[color].label,
  )
}

function pickerHint(locked) {
  if (spin) return 'Le tirage s’arrête bientôt.'
  if (state.forbidden) {
    return locked
      ? `Annoncée par ${announcerOf().name} : elle ne change plus.`
      : 'Modifiable jusqu’au premier jet.'
  }
  return `${announcerOf().name} annonce la couleur à éviter : le pavé s’ouvre ensuite.`
}

/**
 * La volée du tour : trois cases, une par fléchette. Chacune porte la couleur
 * de la zone touchée, le jet reçu et ce qu'il rapporte — ou ce qu'il coûte.
 *
 * Le tour s'enchaîne dès la troisième fléchette, trop vite pour qu'on ait vu sa
 * volée : tant que la couleur interdite n'est pas annoncée, le panneau rejoue
 * donc celle du joueur précédent.
 */
function volleyPanel(volley) {
  const shownVolley = volley ?? state.lastVolley
  const live = volley !== null

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live || !shownVolley ? 'Volée du tour' : `Volée de ${shownVolley.playerName}`,
      ),
      shownVolley
        ? el('p', { class: `text-lg font-extrabold tabular-nums ${volleyTone(shownVolley.points)}` },
            signed(shownVolley.points),
          )
        : null,
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: ROULETTE_DARTS }, (_, index) =>
        slot(index, shownVolley, live && index === thrown()),
      ),
    ),
    feedback(volley),
  )
}

/** Une fléchette : la couleur de sa zone, le jet reçu, et son compte. */
function slot(index, shownVolley, live) {
  const entry = shownVolley?.graded[index] ?? null
  const color = entry?.color ?? null
  const verdict = outcome(entry, live)

  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-2 transition ${
        live ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
      }`,
    },
    el('p', { class: 'text-center text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    el(
      'div',
      { class: 'mt-1.5 flex items-center justify-center gap-1.5' },
      color
        ? swatch(color, 12)
        : el('span', { class: 'h-3 w-3 shrink-0 rounded-full border border-ink-700 bg-ink-800' }),
      el(
        'span',
        { class: `truncate text-xs font-bold ${color ? 'text-ink-200' : 'text-ink-500'}` },
        color ? COLORS[color].label : '—',
      ),
    ),
    el('p', { class: `mt-1.5 text-center text-xs font-bold tabular-nums ${verdict.text}` }, verdict.label),
  )
}

/** Verdict d'une fléchette : ce qu'elle rapporte, ou ce qu'elle coûte. */
function outcome(entry, live) {
  if (!entry) {
    return live
      ? { label: 'à jouer', text: 'text-dart-amber' }
      : { label: '—', text: 'text-ink-600' }
  }

  const label = `${dartZoneLabel(entry.dart)} ${signed(entry.points)}`
  if (entry.penalty) return { label, text: 'text-dart-red' }
  if (entry.points > 0) return { label, text: 'text-dart-green' }
  return { label, text: 'text-ink-400' }
}

/** Le verdict de la volée en cours, ou le rappel de ce qui ouvre le tour. */
function feedback(volley) {
  if (volley) {
    const rest = ROULETTE_DARTS - volley.graded.length
    const color = COLORS[volley.forbidden].label.toLowerCase()

    if (volley.graded.length === 0) {
      return feedbackRow('idle', `Évitez le ${color} : chaque fléchette dans cette couleur coûte sa valeur.`)
    }

    if (volley.penalties > 0) {
      const lost = `${countLabel(volley.penalties, 'fléchette')} dans le ${color} : −${volley.penaltyPoints} points.`
      return feedbackRow('bad', `${lost} Encore ${countLabel(rest, 'fléchette')}.`)
    }

    const kept = `Volée propre : ${signed(volley.points)} ${volley.points > 1 ? 'points' : 'point'}`
    return feedbackRow('good', `${kept}. Encore ${countLabel(rest, 'fléchette')}.`)
  }

  return feedbackRow(
    'idle',
    `${announcerOf().name} annonce la couleur interdite de ${activePlayer().name} : le tour s’ouvre ensuite.`,
  )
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
 * couleur de la portion en Simple, celle de l'anneau en Double et en Triple,
 * exactement comme la fléchette les trouvera sur le plateau. La pastille du
 * coin annonce la couleur de l'anneau, pour la voir sans changer de mode.
 *
 * Une touche de la couleur interdite est hachurée — et reste active : c'est
 * elle qu'on touche pour enregistrer le jet qui coûte des points.
 *
 * Le multiplicateur est capturé au rendu : il est remis à 1 après chaque
 * fléchette, or le libellé annoncé doit décrire le jet réel.
 */
function numberKey(number, locked) {
  const factor = multiplier
  const color = factor > 1 ? ringColor(number) : segmentColor(number)
  const forbidden = color === state.forbidden

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      'aria-label': `${number}${factor > 1 ? (factor === 2 ? ' double' : ' triple') : ''}, ${
        COLORS[color].label.toLowerCase()
      }${forbidden ? ' — couleur interdite' : ''}`,
      class: `relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${forbidden ? ' key-forbidden' : ''}`,
      onClick: () => throwDart(sectorDart(number, factor)),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
    factor === 1 ? ringDot(ringColor(number)) : null,
  )
}

/**
 * Touche du centre. Le bull extérieur (25) est vert, le bullseye (50) rouge :
 * comme sur la cible, ils portent la couleur des anneaux.
 */
function bullKey(value, locked) {
  const color = BULL_COLORS[value]
  const forbidden = color === state.forbidden

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 25 ? 'bull25' : 'bull50' },
      'aria-label': `${value === 25 ? 'Bull extérieur 25' : 'Bullseye 50'}, ${COLORS[color].label.toLowerCase()}${
        forbidden ? ' — couleur interdite' : ''
      }`,
      class: `relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${forbidden ? ' key-forbidden' : ''}`,
      onClick: () => throwDart(bullDart(value)),
    },
    el('span', { class: 'text-lg leading-none font-extrabold tabular-nums' }, value === 25 ? '25' : 'Bull'),
    el('span', { class: 'text-[0.5625rem] leading-none font-bold opacity-80' }, value === 25 ? 'vert' : 'rouge'),
  )
}

/** Pastille de la couleur d'anneau d'un numéro, dans le coin de sa touche. */
function ringDot(color) {
  return el('span', {
    'aria-hidden': 'true',
    class: `absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${
      color === RED ? 'bg-dart-red' : 'bg-dart-green'
    }`,
  })
}

function padHint() {
  if (spin) return 'Le tirage s’arrête bientôt.'
  if (!state.forbidden) return 'En attente de la couleur interdite : le pavé s’ouvre ensuite.'

  const base =
    multiplier > 1
      ? 'Chaque touche prend la couleur de son anneau.'
      : 'Chaque touche porte la couleur de sa portion ; la pastille, celle de son anneau.'

  return `${base} Les touches hachurées sont dans la couleur interdite et coûtent leur valeur.`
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
  const winner = state.players[state.winners[0]]

  return resultView({
    eyebrow: `${countLabel(state.rounds, 'tour')} par joueur`,
    headline: headline(),
    subtitle:
      names.length === 1
        ? `${plucks(winner.score)} · ${countLabel(winner.clean, 'volée')} sans faute`
        : 'Personne ne se détache : la partie se rejoue.',
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Score total', shown(player.score)],
            ['Meilleure volée', signed(player.best)],
            ['Volées sans faute', `${player.clean} / ${state.rounds}`],
            ['Fléchettes interdites', player.penalties],
            ['Fléchettes lancées', player.darts],
          ],
          { highlight: state.winners.includes(index) },
        ),
      ),
      detailCard(),
    ],
  })
}

/** Détail des volées : les points de chacune, colorés par leur verdict. */
function detailCard() {
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, 'Tour par tour'),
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
                  class: `flex h-7 w-9 items-center justify-center rounded-md text-xs font-bold tabular-nums ${volleyBackground(
                    volley,
                  )}`,
                  title: `Tour ${index + 1} · ${signed(volley.points)}${
                    volley.penalties > 0
                      ? ` · ${countLabel(volley.penalties, 'fléchette')} dans la couleur interdite`
                      : ''
                  }`,
                },
                shown(volley.points),
              ),
            ),
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      'Vert : volée sans faute. Rouge : une fléchette au moins est tombée dans la couleur interdite.',
    ),
  )
}

/** Habillage d'une volée : propre, fautive — ou blanche. */
function volleyBackground(volley) {
  if (volley.penalties > 0) return 'bg-dart-red/15 text-dart-red'
  if (volley.points > 0) return 'bg-dart-green/15 text-dart-green'
  return 'bg-ink-800 text-ink-400'
}

/** Habillage du total d'une volée, dans son panneau. */
const volleyTone = (points) =>
  points > 0 ? 'text-dart-green' : points < 0 ? 'text-dart-red' : 'text-ink-500'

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
