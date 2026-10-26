/**
 * Pair ou Impair.
 *
 * Principe : parier sur la parité avant de lancer.
 *
 * 1. Avant chaque lancer, le joueur annonce « pair » ou « impair ».
 * 2. Il lance trois fléchettes par tour, sur un chiffre de 1 à 20.
 * 3. Bonne prédiction : +2 points. Mauvaise : −1 point.
 * 4. Le Bull compte sa valeur : 50 est pair, 25 est impair.
 * 5. Premier à 10 points.
 *
 * L'anneau ne change rien : c'est le numéro touché qui donne sa parité — un
 * double 20 reste un 20, donc pair. Le pavé n'a donc qu'un mode : le numéro
 * atteint, et sa parité avec lui.
 *
 * Disposition : le bandeau des joueurs, puis le score et sa course à 10, le
 * pari — pair ou impair —, le lancer en cours ou le dernier lancer, puis le
 * pavé. Une fois le pari posé, chaque touche affiche ce qu'elle rapporte ou
 * coûte (+2 ou −1) à la place de sa parité : la cible se lit d'un regard.
 *
 * Trois fléchettes par tour : le même joueur enchaîne ses lancers, avec une
 * annonce avant chacun, puis le tour passe au joueur suivant. La partie
 * s'arrête dès que l'objectif est atteint.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  EVEN,
  ODD,
  PARITE_CHOICES,
  PARITE_CORRECT_POINTS,
  PARITE_DARTS,
  PARITE_LABELS,
  PARITE_TARGET,
  PARITE_TARGETS,
  PARITE_WRONG_POINTS,
  SEGMENTS,
  bullDart,
  dartZoneLabel,
  gradePariteDart,
  missDart,
  pariteDartsInTurn,
  pariteLabel,
  pariteNumbers,
  pariteOfNumber,
  pariteStake,
  pariteTurnComplete,
  pariteTurnOf,
  pariteTurnsPlayed,
  pariteWon,
  sectorDart,
} from '../lib/darts.js'
import { load, remove, save, STORAGE_KEYS } from '../lib/storage.js'
import {
  actionBar,
  confirmDialog,
  iconButton,
  infoDialog,
  playerStrip,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'

const app = $('#app')
const KEY = STORAGE_KEYS.pairOuImpair

/** Habillage des deux parités. */
const PARITIES = {
  [EVEN]: {
    label: PARITE_LABELS[EVEN],
    key: 'border-dart-sky/60 bg-dart-sky/10 text-dart-sky',
    badge: 'bg-dart-sky/15 text-dart-sky',
    text: 'text-dart-sky',
    swatch: 'bg-dart-sky',
  },
  [ODD]: {
    label: PARITE_LABELS[ODD],
    key: 'border-dart-violet/60 bg-dart-violet/10 text-dart-violet',
    badge: 'bg-dart-violet/15 text-dart-violet',
    text: 'text-dart-violet',
    swatch: 'bg-dart-violet',
  },
}

/** Habillage des verdicts de lancer. */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  bad: { icon: 'close', text: 'text-dart-red', bg: 'bg-dart-red/15' },
  hot: { icon: 'parity', text: 'text-dart-amber', bg: 'bg-dart-amber/10' },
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

/** L'annonce en cours, ou null tant que la parité n'est pas choisie. */
const currentBet = () => (PARITE_CHOICES.includes(state.bet) ? state.bet : null)

/** « −1 » plutôt que « -1 » : le tiret d'un score négatif se lit mieux ainsi. */
const shown = (points) => (points < 0 ? `−${Math.abs(points)}` : String(points))

/** « +2 », « −1 », « 0 ». */
const signed = (points) => (points > 0 ? `+${points}` : shown(points))

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

const plucks = (points) => `${shown(points)} point${Math.abs(points) > 1 ? 's' : ''}`

function newGame(names, { target } = {}) {
  state = {
    target: PARITE_TARGETS.includes(Number(target)) ? Number(target) : PARITE_TARGET,
    // Marque le format de la partie : une sauvegarde d'une autre version
    // (une fléchette par tour) n'est pas reprise.
    dartsPerTurn: PARITE_DARTS,
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      score: 0,
      // Le détail de chaque lancer, et son compte.
      throws: [],
      rights: 0,
      wrongs: 0,
      misses: 0,
    })),
    activeIndex: 0,
    bet: null,
    lastThrow: null,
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
/* L'annonce                                                           */
/* ------------------------------------------------------------------ */

/** L'annonce se refait avant chaque lancer, et reste modifiable jusque-là. */
const canBet = () => Boolean(state) && !state.finished

function announceParity(parity) {
  if (!canBet() || !PARITE_CHOICES.includes(parity) || state.bet === parity) return

  state.bet = parity
  persist()
  rerender()
}

/* ------------------------------------------------------------------ */
/* Déroulement d'un tour                                               */
/* ------------------------------------------------------------------ */

/**
 * Enregistre la fléchette du tour. Le pari est effacé. Le joueur garde la main
 * pour ses trois fléchettes, puis le tour passe au suivant — ou la partie
 * s'arrête dès que l'objectif est atteint.
 */
function throwDart(dart) {
  const bet = currentBet()
  if (!canBet() || !bet) return

  const player = activePlayer()
  const verdict = gradePariteDart(dart, bet)

  snapshot()

  player.score += verdict.points
  if (verdict.kind === 'right') player.rights += 1
  if (verdict.kind === 'wrong') player.wrongs += 1
  if (verdict.kind === 'none') player.misses += 1

  const entry = {
    turn: pariteTurnOf(player),
    bet: verdict.bet,
    dart,
    parity: verdict.parity,
    kind: verdict.kind,
    points: verdict.points,
  }

  player.throws.push(entry)

  state.bet = null
  state.lastThrow = { playerName: player.name, ...entry }

  if (pariteWon(player, state.target)) {
    state.finished = true
    state.winnerIndex = state.activeIndex
    state.finishedAt = Date.now()
  } else if (pariteTurnComplete(player)) {
    // Trois fléchettes lancées : le tour passe au joueur suivant.
    state.activeIndex = (state.activeIndex + 1) % state.players.length
  }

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
    { target: state.target },
  )
}

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  infoDialog({
    title: 'Pair ou Impair',
    subtitle: `Misez sur la parité avant de lancer · premier à ${state.target} points.`,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Avant chaque lancer, le joueur annonce « pair » ou « impair ».',
          `Il lance ${PARITE_DARTS} fléchettes par tour, sur un chiffre de 1 à 20, avec une annonce avant chacune.`,
          `Bonne prédiction : +${PARITE_CORRECT_POINTS} points. Mauvaise : ${signed(PARITE_WRONG_POINTS)} point.`,
          'Le Bull compte sa valeur : 50 est pair, 25 est impair. Une fléchette hors cible ne change rien.',
          `Le premier à ${state.target} points gagne.`,
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-red' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      parityLegend(),
      scaleCard(),
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
        el('p', { class: 'label-xs' }, 'L’anneau ne compte pas'),
        el(
          'p',
          { class: 'mt-2 text-xs leading-relaxed text-ink-300' },
          'La parité est celle du numéro touché : un double 20 reste un 20, donc pair. Le pavé n’a qu’un mode — le numéro atteint, et sa parité avec lui.',
        ),
      ),
    ],
  })
}

/** Les deux parités, les numéros qu'elles couvrent et le Bull qui les rejoint. */
function parityLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    PARITE_CHOICES.map((parity) =>
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        el(
          'div',
          { class: 'flex items-center gap-2' },
          swatch(parity, 16),
          el('p', { class: 'text-xs font-bold text-ink-200' }, PARITIES[parity].label),
        ),
        el(
          'p',
          { class: 'mt-1.5 text-xs font-semibold tabular-nums text-ink-400' },
          `${numbersOf(parity).join(' · ')} · Bull ${parity === EVEN ? 50 : 25}`,
        ),
      ),
    ),
  )
}

/** Le barème, dit une fois. */
function scaleCard() {
  const rows = [
    ['Bonne prédiction', PARITE_CORRECT_POINTS],
    ['Mauvaise prédiction', PARITE_WRONG_POINTS],
    ['Hors cible', 0],
  ]

  return el(
    'div',
    { class: 'grid grid-cols-2 gap-2' },
    rows.map(([label, value]) =>
      el(
        'div',
        { class: 'flex items-center justify-between gap-2 rounded-lg bg-ink-850 px-3 py-2' },
        el('span', { class: 'text-xs font-semibold text-ink-300' }, label),
        el(
          'span',
          {
            class: `shrink-0 text-sm font-extrabold tabular-nums ${
              value > 0 ? 'text-dart-green' : value < 0 ? 'text-dart-red' : 'text-ink-500'
            }`,
          },
          signed(value),
        ),
      ),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    title: 'Pair ou Impair',
    subtitle: 'Misez sur la parité avant chaque lancer',
    options: [
      {
        key: 'target',
        label: 'Points à atteindre',
        value: PARITE_TARGET,
        choices: PARITE_TARGETS.map((target) => ({ value: target, label: `${target} points` })),
      },
    ],
    onStart: (names, values) => newGame(names, values),
    onBack: () => {
      window.location.href = '/index.html'
    },
  })
}

/** Le pavé reste fermé tant que la parité de la fléchette suivante n'est pas annoncée. */
const padLocked = () => currentBet() === null || state.finished

function gameView() {
  if (state.finished) return resultsView()

  const player = activePlayer()

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Pair ou Impair',
      // Rappel permanent : le bandeau de joueurs défile hors écran.
      subtitle: `${player.name} · ${shown(player.score)}/${state.target} pts`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-28' },
      playerStrip(state.players, state.activeIndex, (other) => `${shown(other.score)}/${state.target}`, {
        subFor: (other) => `Tour ${pariteTurnOf(other)}`,
      }),
      statusPanel(player),
      throwPanel(),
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

/**
 * Panneau d'état : le joueur, son score, sa course à l'objectif, et l'annonce
 * de la fléchette suivante.
 */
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
        el(
          'div',
          { class: 'mt-1.5 flex flex-wrap items-center gap-2' },
          el(
            'span',
            { class: 'rounded-full bg-ink-800 px-2 py-0.5 text-[0.6875rem] font-bold text-ink-400' },
            `${countLabel(PARITE_DARTS, 'fléchette')} par tour`,
          ),
          el(
            'span',
            { class: 'text-xs font-semibold tabular-nums text-ink-400' },
            `Tour ${pariteTurnOf(player)}`,
          ),
          el(
            'span',
            {
              class:
                'rounded-full bg-dart-amber/10 px-2 py-0.5 text-[0.6875rem] font-bold tabular-nums text-dart-amber',
            },
            `Fléchette ${pariteDartsInTurn(player) + 1}/${PARITE_DARTS}`,
          ),
        ),
      ),
      el(
        'div',
        { class: 'text-right' },
        el('p', { class: 'label-xs' }, `sur ${state.target}`),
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
    scoreDots(player.score, state.target),
    parityPicker(),
  )
}

/**
 * La course à l'objectif : une graduation par point. Un score négatif ne
 * remplit rien — la partie ne recule pas, elle repart de zéro.
 */
function scoreDots(score, target) {
  return el(
    'div',
    {
      class: 'mt-3 flex gap-1.5',
      role: 'img',
      'aria-label': `${shown(score)} points sur ${target}`,
    },
    Array.from({ length: target }, (_, index) =>
      el('span', {
        class: `h-1.5 flex-1 rounded-full transition ${
          index < score ? 'bg-dart-green' : 'bg-ink-700'
        }`,
      }),
    ),
  )
}

/**
 * L'annonce de la fléchette suivante : deux touches, pair ou impair. Le choix
 * reste modifiable jusqu'au lancer.
 */
function parityPicker() {
  return el(
    'div',
    { class: 'mt-3 border-t border-ink-800 pt-3' },
    el(
      'div',
      { class: 'mb-2 flex items-baseline justify-between gap-3' },
      el('p', { class: 'label-xs' }, 'Votre annonce'),
      el(
        'p',
        { class: 'truncate text-xs font-semibold text-ink-400' },
        currentBet() ? 'Modifiable jusqu’au lancer' : 'Avant de lancer',
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-2 gap-2' },
      PARITE_CHOICES.map((parity) => parityChoice(parity, state.bet === parity)),
    ),
  )
}

/** Une parité, prête à être annoncée. */
function parityChoice(parity, selected) {
  const style = PARITIES[parity]

  return el(
    'button',
    {
      type: 'button',
      dataset: { parity },
      'aria-pressed': selected ? 'true' : 'false',
      'aria-label': `Annoncer ${style.label.toLowerCase()}`,
      class: `btn btn-lg border text-base font-bold ${
        selected
          ? 'border-dart-amber bg-dart-amber/15 text-dart-amber'
          : 'border-ink-700 bg-ink-900/60 text-ink-300'
      }`,
      onClick: () => announceParity(parity),
    },
    swatch(parity, 20),
    style.label,
  )
}

/* ------------------------------------------------------------------ */
/* Le lancer                                                           */
/* ------------------------------------------------------------------ */

/**
 * Le lancer du tour : la fléchette à venir, ou celle qui vient de tomber.
 * Le panneau rejoue le dernier lancer tant que la parité suivante n'est pas
 * annoncée, et rappelle la place de la fléchette dans le tour.
 */
function throwPanel() {
  const live = currentBet() !== null
  const entry = live ? null : state.lastThrow

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live
          ? `Fléchette ${pariteDartsInTurn(activePlayer()) + 1} sur ${PARITE_DARTS}`
          : entry
            ? `Dernier lancer de ${entry.playerName}`
            : 'Lancer en cours',
      ),
      entry
        ? el(
            'p',
            { class: `text-lg font-extrabold tabular-nums ${turnTone(entry.points)}` },
            signed(entry.points),
          )
        : null,
    ),
    slot(entry, live),
    feedback(),
  )
}

/** Le lancer : le jet reçu, sa parité, son compte, et le pari qui l'a précédé. */
function slot(entry, isNext) {
  const parity = entry ? entry.parity : null
  const style = parity ? PARITIES[parity] : null

  return el(
    'div',
    {
      class: `flex items-center gap-3 rounded-xl border px-3 py-3 transition ${
        isNext ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
      }`,
    },
    el(
      'div',
      {
        class: `flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border ${
          style ? style.key : 'border-ink-700 bg-ink-900 text-ink-500'
        }`,
      },
      el(
        'span',
        { class: 'text-lg leading-none font-extrabold tabular-nums' },
        entry ? dartZoneLabel(entry.dart) : isNext ? '?' : '—',
      ),
    ),
    el(
      'div',
      { class: 'min-w-0 flex-1' },
      el(
        'p',
        { class: 'truncate text-sm font-bold text-ink-200' },
        entry
          ? `${pariteLabel(entry.parity)} · ${annonceLabel(entry.bet)} annoncé`
          : isNext
            ? `${pariteLabel(currentBet())} annoncé`
            : 'En attente de l’annonce',
      ),
      el(
        'p',
        { class: 'mt-0.5 truncate text-xs font-semibold text-ink-500' },
        entry
          ? entry.parity === entry.bet
            ? 'Bonne prédiction'
            : 'Mauvaise prédiction'
          : isNext
            ? 'Touchez le numéro atteint'
            : 'Annoncez pair ou impair',
      ),
    ),
    el(
      'p',
      {
        class: `shrink-0 text-2xl font-extrabold tabular-nums ${
          entry ? verdictTone(entry.kind) : isNext ? 'text-dart-amber/60' : 'text-ink-700'
        }`,
      },
      entry ? signed(entry.points) : isNext ? '…' : '—',
    ),
  )
}

/** « Pair », « Impair » : le pari qui a précédé la fléchette. */
const annonceLabel = (bet) => (bet ? pariteLabel(bet) : '—')

/** Le ton d'un verdict : vert ce qui rapporte, rouge ce qui coûte. */
const verdictTone = (kind) =>
  kind === 'right' ? 'text-dart-green' : kind === 'wrong' ? 'text-dart-red' : 'text-ink-500'

/** Le ton du total d'un lancer, dans son panneau. */
const turnTone = (points) =>
  points > 0 ? 'text-dart-green' : points < 0 ? 'text-dart-red' : 'text-ink-500'

/**
 * Le rappel du pari, le verdict de la fléchette qui vient de tomber, ou le
 * résumé du dernier lancer. Avant un lancer, c'est le pari qui compte : il dit
 * ce que la fléchette peut rapporter — et ce qu'elle peut coûter.
 */
function feedback() {
  const bet = currentBet()
  if (bet) {
    return feedbackRow('hot', `${stakeSentence(bet)} Puis lancez votre fléchette.`)
  }

  const last = state.lastThrow
  if (last) {
    return feedbackRow(toneOf(last.kind), storyOf(last))
  }

  return feedbackRow('idle', 'Annoncez pair ou impair, puis lancez votre fléchette.')
}

/** Ce que le pari rapporte, et ce qu'il coûte. */
function stakeSentence(bet) {
  const label = PARITIES[bet].label.toLowerCase()

  return `${PARITIES[bet].label} annoncé : une fléchette ${label} vaut ${PARITE_CORRECT_POINTS} points, l’autre parité en coûte ${Math.abs(PARITE_WRONG_POINTS)}.`
}

/** Ce que la fléchette a donné — le score, lui, reste affiché juste au-dessus. */
function storyOf(entry) {
  if (entry.kind === 'none') return 'Hors cible : rien ne change.'

  const label = pariteLabel(entry.parity).toLowerCase()

  return entry.kind === 'right'
    ? `${dartZoneLabel(entry.dart)} est ${label} : +${PARITE_CORRECT_POINTS} points.`
    : `${dartZoneLabel(entry.dart)} est ${label} : ${signed(PARITE_WRONG_POINTS)} point.`
}

const toneOf = (kind) => (kind === 'right' ? 'good' : kind === 'wrong' ? 'bad' : 'idle')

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
          class:
            'flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border border-ink-700 bg-ink-850 text-ink-300 transition active:scale-95 disabled:scale-100 disabled:opacity-25',
          onClick: () => throwDart(missDart()),
        },
        el('span', { class: 'text-sm leading-none font-bold' }, 'Manqué'),
        el('span', { class: 'text-[0.625rem] leading-none font-bold text-ink-500' }, 'hors cible'),
      ),
      bullKey(25, locked),
      bullKey(50, locked),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, padHint()),
  )
}

/**
 * Sous-titre d'une touche : un tiret tant que rien n'est annoncé, puis ce
 * qu'elle rapporte ou coûte (+2 ou −1) une fois le pari posé.
 */
function keyStake(parity) {
  const bet = currentBet()
  if (!bet) {
    return { text: '—', className: 'text-ink-500' }
  }

  const stake = pariteStake(bet, parity)

  return {
    text: signed(stake),
    className: stake > 0 ? 'text-dart-green' : 'text-dart-red',
  }
}

/** La touche annonce son enjeu aux lecteurs d'écran, pas seulement à l'œil. */
function stakeAria(parity) {
  const bet = currentBet()
  return bet ? `, ${signed(pariteStake(bet, parity))} points` : ''
}

/**
 * Touche d'un numéro, teintée par sa parité. La parité annoncée s'encercle
 * d'ambre : le tireur voit sa cible sans quitter le pavé, et l'enjeu (+2 ou
 * −1) s'affiche sous le numéro.
 */
function numberKey(number, locked) {
  const parity = pariteOfNumber(number)
  const style = PARITIES[parity]
  const announced = parity === currentBet()
  const stake = keyStake(parity)

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number), parity },
      'aria-label': `${number}, ${style.label.toLowerCase()}${stakeAria(parity)}${
        announced ? ' — parité annoncée' : ''
      }`,
      class: `relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        style.key
      }${announced ? ' ring-2 ring-dart-amber ring-offset-1 ring-offset-ink-900' : ''}`,
      onClick: () => throwDart(sectorDart(number)),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
    el('span', { class: `text-[0.6875rem] leading-none font-bold ${stake.className}` }, stake.text),
  )
}

/** Le centre : le 25 est impair, le bullseye 50 est pair. */
function bullKey(value, locked) {
  const parity = pariteOfNumber(value)
  const style = PARITIES[parity]
  const announced = parity === currentBet()
  const stake = keyStake(parity)

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 50 ? 'bull50' : 'bull25' },
      'aria-label': `${value === 50 ? 'Bull 50' : 'Bull extérieur 25'}, ${style.label.toLowerCase()}${stakeAria(
        parity,
      )}${announced ? ' — parité annoncée' : ''}`,
      class: `flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        style.key
      }${announced ? ' ring-2 ring-dart-amber' : ''}`,
      onClick: () => throwDart(bullDart(value)),
    },
    el('span', { class: 'text-sm leading-none font-bold' }, value === 50 ? 'Bull' : '25'),
    el('span', { class: `text-[0.6875rem] leading-none font-bold ${stake.className}` }, stake.text),
  )
}

function padHint() {
  const bet = currentBet()
  if (!bet) return 'En attente de l’annonce : le pavé s’ouvre ensuite.'

  return `Touchez le numéro atteint. Vert : +${PARITE_CORRECT_POINTS}, rouge : ${signed(
    PARITE_WRONG_POINTS,
  )}.`
}

/** Pastille d'une parité. */
function swatch(parity, size) {
  return el('span', {
    'aria-hidden': 'true',
    class: `inline-block shrink-0 rounded-full ${PARITIES[parity].swatch}`,
    style: { width: `${size}px`, height: `${size}px` },
  })
}

/* ------------------------------------------------------------------ */
/* Fin de partie                                                       */
/* ------------------------------------------------------------------ */

function resultsView() {
  const winner = state.players[state.winnerIndex]

  return resultView({
    eyebrow: `Premier à ${state.target} points`,
    headline: `${winner.name} gagne !`,
    subtitle: `${plucks(winner.score)} · ${countLabel(
      pariteTurnsPlayed(winner),
      'tour',
    )} · ${countLabel(winner.throws.length, 'fléchette')}`,
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Score final', shown(player.score)],
            ['Tours joués', pariteTurnsPlayed(player)],
            ['Fléchettes lancées', player.throws.length],
            ['Prédictions justes', player.rights],
            ['Prédictions manquées', player.wrongs],
            ['Hors cible', player.misses],
            ['Meilleure série', bestStreak(player)],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      detailCard(),
    ],
  })
}

/** La plus longue suite de bonnes prédictions d'un joueur. */
function bestStreak(player) {
  let best = 0
  let run = 0

  for (const entry of player.throws) {
    run = entry.kind === 'right' ? run + 1 : 0
    if (run > best) best = run
  }

  return best
}

/** Détail des fléchettes : les points de chacune, colorés par leur verdict. */
function detailCard() {
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, 'Fléchette par fléchette'),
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
            { class: 'flex shrink-0 flex-wrap justify-end gap-1' },
            player.throws.map((entry) =>
              el(
                'span',
                {
                  class: `flex h-7 min-w-9 items-center justify-center rounded-md px-1 text-xs font-bold tabular-nums ${throwBackground(
                    entry.kind,
                  )}`,
                  title: throwTitle(entry),
                },
                signed(entry.points),
              ),
            ),
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      `Vert : parité tenue (+${PARITE_CORRECT_POINTS}). Rouge : parité manquée (${signed(
        PARITE_WRONG_POINTS,
      )}). Gris : hors cible.`,
    ),
  )
}

/** « Tour 3 · Pair annoncé · S20 · +2 ». */
function throwTitle(entry) {
  return `Tour ${entry.turn} · ${annonceLabel(entry.bet)} annoncé · ${dartZoneLabel(
    entry.dart,
  )} · ${signed(entry.points)}`
}

/** Habillage d'une fléchette : la bonne prédiction, la mauvaise — ou rien. */
function throwBackground(kind) {
  if (kind === 'right') return 'bg-dart-green/15 text-dart-green'
  if (kind === 'wrong') return 'bg-dart-red/15 text-dart-red'
  return 'bg-ink-800 text-ink-400'
}

/** Les numéros d'une parité, du plus petit au plus grand. */
const numbersOf = (parity) => pariteNumbers(parity).slice().sort((a, b) => a - b)

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

function init() {
  const saved = load(KEY)
  // Une partie d'un autre format (une fléchette par tour) n'est pas reprise :
  // la table repart de la configuration.
  if (
    saved?.players?.length &&
    !saved.finished &&
    'bet' in saved &&
    saved.dartsPerTurn === PARITE_DARTS
  ) {
    state = saved
    history = []
  }
  rerender()
}

init()
