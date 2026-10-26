/**
 * Noir ou Blanc.
 *
 * Principe : miser sur une couleur avant de lancer.
 *
 * 1. Avant chaque fléchette, le joueur annonce « noir » ou « blanc ».
 * 2. Il lance trois fléchettes par volée, sur des chiffres (1 à 20).
 * 3. Dans la couleur annoncée : +1 point. Dans l'autre : −1 point.
 * 4. Hors cible : 0 point. Le centre non plus n'a ni noir ni blanc : 0 point.
 * 5. Premier à 7 points.
 *
 * Variante : annoncer aussi un chiffre de cette couleur. Touché, il porte le
 * gain à 3 points ; un autre chiffre de la couleur garde son point, l'autre
 * couleur coûte toujours le sien. Annoncer un chiffre ne retire donc rien, mais
 * transforme la couleur en cible précise — c'est un pari de tireur, pas de
 * joueur de hasard.
 *
 * Les couleurs sont celles du plateau : les vingt portions alternent noir et
 * crème, le 20 posé sur du noir. L'anneau ne change rien — un double 20 reste
 * un chiffre noir, comme au Grand Chelem —, si bien que le pavé n'a pas de
 * mode Simple / Double / Triple : une fléchette, un chiffre.
 *
 * Disposition : le tour se lit de haut en bas. Le bandeau des joueurs, puis le
 * score et l'annonce — couleur d'abord, chiffre ensuite —, puis la volée en
 * trois cases qui porte l'annonce de chaque fléchette et son compte, puis le
 * pavé aux couleurs de la cible. Le pavé reste fermé tant que la couleur de la
 * fléchette suivante n'est pas annoncée.
 *
 * Une volée compte trois fléchettes : l'annonce se refait avant chacune, et le
 * tour passe au joueur suivant à la troisième — ou dès qu'un joueur atteint
 * l'objectif, volée pleine ou non. Le panneau de la volée rejoue donc celle du
 * joueur précédent tant que la première annonce suivante n'est pas faite.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CREAM,
  NOIR_BLANC_COLOR_POINTS,
  NOIR_BLANC_COLORS,
  NOIR_BLANC_DARTS,
  NOIR_BLANC_NUMBER_POINTS,
  NOIR_BLANC_PENALTY,
  NOIR_BLANC_TARGET,
  NOIR_BLANC_TARGETS,
  SEGMENTS,
  bullDart,
  dartZoneLabel,
  gradeNoirBlancDart,
  missDart,
  noirBlancBet,
  noirBlancDartColor,
  noirBlancNumbers,
  noirBlancWon,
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
  playerStrip,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'

const app = $('#app')
const KEY = STORAGE_KEYS.noirOuBlanc

/**
 * Habillage des deux couleurs du jeu. La portion noire a besoin d'un liseré
 * pour se détacher du fond sombre ; la crème éclaire la touche à elle seule.
 */
const COLORS = {
  [BLACK]: {
    label: 'Noir',
    key: 'border-ink-600 bg-dart-onyx text-ink-100',
    swatch: 'rounded-full border-2 border-ink-500 bg-dart-onyx',
  },
  [CREAM]: {
    label: 'Blanc',
    key: 'border-dart-cream bg-dart-cream text-ink-950',
    swatch: 'rounded-full border-2 border-ink-500/40 bg-dart-cream',
  },
}

/** Habillage des verdicts de lancer. */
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

/** Fléchettes déjà lancées dans la volée — donc aussi la position courante. */
const thrown = () => state.turnDarts.length

/** La volée en cours d'un joueur : la sienne une fois close, la courante sinon. */
const turnOf = (player) => Math.floor(player.throws.length / NOIR_BLANC_DARTS) + 1

/** « −1 » plutôt que « -1 » : le tiret d'un score négatif se lit mieux ainsi. */
const shown = (points) => (points < 0 ? `−${Math.abs(points)}` : String(points))

/** « +3 », « −1 », « 0 ». */
const signed = (points) => (points > 0 ? `+${points}` : shown(points))

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

const plucks = (count) => `${shown(count)} point${Math.abs(count) > 1 ? 's' : ''}`

/** L'annonce en cours, ou null tant que la couleur n'est pas choisie. */
const currentBet = () => (state.betColor ? noirBlancBet(state.betColor, state.betNumber) : null)

function newGame(names, { target } = {}) {
  state = {
    target: NOIR_BLANC_TARGETS.includes(Number(target)) ? Number(target) : NOIR_BLANC_TARGET,
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      score: 0,
      // Le détail de chaque fléchette, et son compte.
      throws: [],
      turns: 0,
      exacts: 0,
      colors: 0,
      wrongs: 0,
      misses: 0,
    })),
    activeIndex: 0,
    betColor: null,
    betNumber: null,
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
/* Le pari                                                             */
/* ------------------------------------------------------------------ */

/** L'annonce se refait avant chaque fléchette, et reste ouverte jusque-là. */
const canBet = () => Boolean(state) && !state.finished && thrown() < NOIR_BLANC_DARTS

function announceColor(color) {
  // Retoucher la couleur déjà annoncée ne doit pas effacer le chiffre choisi.
  if (!canBet() || state.betColor === color) return

  state.betColor = color
  // Le chiffre appartenait à l'autre couleur : il tombe avec elle.
  state.betNumber = null
  persist()
  rerender()
}

/** Le chiffre annoncé se retire d'une touche sur la même touche. */
function announceNumber(number) {
  if (!canBet() || !state.betColor) return
  state.betNumber = state.betNumber === number ? null : number
  persist()
  rerender()
}

/* ------------------------------------------------------------------ */
/* Déroulement d'une volée                                             */
/* ------------------------------------------------------------------ */

/**
 * Enregistre une fléchette de la volée. Le pari est effacé, la fléchette
 * suivante attend son annonce ; la troisième clôt la volée, et la partie
 * s'arrête dès qu'un score atteint l'objectif — volée pleine ou non.
 */
function throwDart(dart) {
  if (!canBet() || !state.betColor) return

  const player = activePlayer()
  const bet = noirBlancBet(state.betColor, state.betNumber)
  const verdict = gradeNoirBlancDart(dart, bet)

  snapshot()

  player.score += verdict.points
  if (verdict.kind === 'exact') player.exacts += 1
  if (verdict.kind === 'color') player.colors += 1
  if (verdict.kind === 'wrong') player.wrongs += 1
  if (verdict.kind === 'none') player.misses += 1
  player.throws.push({
    turn: player.turns + 1,
    bet,
    dart,
    kind: verdict.kind,
    points: verdict.points,
  })
  state.turnDarts.push({
    bet,
    dart,
    kind: verdict.kind,
    points: verdict.points,
  })

  state.betColor = null
  state.betNumber = null

  if (noirBlancWon(player, state.target)) {
    finishGame()
    return
  }

  if (thrown() >= NOIR_BLANC_DARTS) {
    endTurn()
    return
  }

  persist()
  rerender()
}

/**
 * Clôt la volée : son total, son auteur, et une trace pour le panneau qui la
 * rejouera tant que la première annonce suivante n'est pas faite.
 */
function closeTurn() {
  const player = activePlayer()

  player.turns += 1
  state.lastTurn = {
    playerName: player.name,
    throws: [...state.turnDarts],
    points: state.turnDarts.reduce((sum, entry) => sum + entry.points, 0),
  }
  state.turnDarts = []
}

/** La volée acquise, le tour passe au joueur suivant. */
function endTurn() {
  if (!state || state.finished) return

  closeTurn()
  state.activeIndex = (state.activeIndex + 1) % state.players.length

  persist()
  rerender()
}

/** Le score a atteint l'objectif : la volée se clôt et la partie s'arrête. */
function finishGame() {
  closeTurn()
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
    title: 'Noir ou Blanc',
    subtitle: `Misez sur la couleur avant de lancer · premier à ${state.target} points.`,
    children: [
      colorLegend(),
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Avant chaque fléchette, le joueur annonce « noir » ou « blanc ».',
          `Il lance ${NOIR_BLANC_DARTS} fléchettes par volée, sur des chiffres de 1 à 20.`,
          `Elle tombe dans la couleur annoncée : +${NOIR_BLANC_COLOR_POINTS} point. Dans l’autre couleur : ${signed(NOIR_BLANC_PENALTY)} point.`,
          'Elle rate la cible : rien ne change. Le centre (25 et 50) n’a ni noir ni blanc : rien non plus.',
          `Variante : annoncez aussi un chiffre de cette couleur. Touché, il rapporte ${NOIR_BLANC_NUMBER_POINTS} points ; un autre chiffre de la couleur en rapporte toujours ${NOIR_BLANC_COLOR_POINTS}.`,
          `Le premier à ${state.target} points gagne, même au milieu d’une volée.`,
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-red' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      scaleCard(),
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
        el('p', { class: 'label-xs' }, 'L’anneau ne compte pas'),
        el(
          'p',
          { class: 'mt-2 text-xs leading-relaxed text-ink-300' },
          'La couleur d’une fléchette est celle de la portion de son numéro : un double 20 reste un chiffre noir. Le pavé n’a donc qu’un mode — le numéro touché, et sa couleur avec lui.',
        ),
      ),
    ],
  })
}

/** Les deux couleurs, et les numéros qu'elles couvrent sur la cible. */
function colorLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    NOIR_BLANC_COLORS.map((color) =>
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        el(
          'div',
          { class: 'flex items-center gap-2' },
          swatch(color, 16),
          el('p', { class: 'text-xs font-bold text-ink-200' }, COLORS[color].label),
        ),
        el(
          'p',
          { class: 'mt-1.5 text-xs font-semibold tabular-nums text-ink-400' },
          noirBlancNumbers(color)
            .slice()
            .sort((a, b) => a - b)
            .join(' · '),
        ),
      ),
    ),
  )
}

/** Le barème, dit une fois : la couleur, le chiffre, la couleur manquée. */
function scaleCard() {
  const rows = [
    ['Chiffre annoncé touché', NOIR_BLANC_NUMBER_POINTS],
    ['Couleur annoncée', NOIR_BLANC_COLOR_POINTS],
    ['Autre couleur', NOIR_BLANC_PENALTY],
    ['Hors cible ou centre', 0],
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
    title: 'Noir ou Blanc',
    subtitle: 'Misez sur la couleur avant chaque fléchette',
    options: [
      {
        key: 'target',
        label: 'Points à atteindre',
        value: NOIR_BLANC_TARGET,
        choices: NOIR_BLANC_TARGETS.map((target) => ({ value: target, label: `${target} points` })),
      },
    ],
    onStart: (names, values) => newGame(names, values),
    onBack: () => {
      window.location.href = '/index.html'
    },
  })
}

/** Le pavé reste fermé tant que la couleur de la fléchette suivante n'est pas annoncée. */
const padLocked = () => !state.betColor || thrown() >= NOIR_BLANC_DARTS || state.finished

function gameView() {
  if (state.finished) return resultsView()

  const player = activePlayer()

  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Noir ou Blanc',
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
      playerStrip(state.players, state.activeIndex, (other) => `${other.score}/${state.target}`, {
        subFor: (other) => `Volée ${turnOf(other)}`,
      }),
      statusPanel(player),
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

/**
 * Panneau d'état : le joueur, son score, sa course à l'objectif, et l'annonce
 * de la fléchette suivante — couleur d'abord, chiffre ensuite.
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
          { class: 'mt-1.5 flex items-center gap-2' },
          dartsDots(NOIR_BLANC_DARTS - thrown(), NOIR_BLANC_DARTS),
          el(
            'span',
            { class: 'text-xs font-semibold tabular-nums text-ink-400' },
            `Volée ${turnOf(player)}`,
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
    betPicker(),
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
 * L'annonce de la fléchette suivante. Deux touches de couleur — le premier
 * geste de chaque fléchette —, puis, pour qui veut viser, les dix numéros de
 * la couleur choisie.
 */
function betPicker() {
  const bet = currentBet()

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
        bet ? 'Modifiable jusqu’au lancer' : 'Avant de lancer',
      ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-2 gap-2' },
      NOIR_BLANC_COLORS.map((color) => colorChoice(color, bet?.color === color)),
    ),
    bet ? numberPicker(bet.color) : null,
  )
}

/** Une couleur, prête à être annoncée. */
function colorChoice(color, selected) {
  return el(
    'button',
    {
      type: 'button',
      dataset: { color },
      'aria-pressed': selected ? 'true' : 'false',
      'aria-label': `Annoncer ${COLORS[color].label.toLowerCase()}`,
      class: `btn btn-lg border text-base font-bold ${
        selected
          ? 'border-dart-amber bg-dart-amber/15 text-dart-amber'
          : 'border-ink-700 bg-ink-900/60 text-ink-300'
      }`,
      onClick: () => announceColor(color),
    },
    swatch(color, 20),
    COLORS[color].label,
  )
}

/**
 * Le chiffre annoncé, facultatif : les dix numéros de la couleur choisie. Une
 * deuxième touche sur le numéro annoncé le retire — l'annonce de couleur seule
 * reste donc toujours à portée.
 */
function numberPicker(color) {
  return el(
    'div',
    { class: 'mt-3' },
    el(
      'div',
      { class: 'mb-1.5 flex items-baseline justify-between gap-3' },
      el('p', { class: 'text-xs font-semibold text-ink-300' }, 'Chiffre annoncé (facultatif)'),
      state.betNumber !== null
        ? el(
            'button',
            {
              type: 'button',
              // La cible tactile du bouton déborde de son texte sans déplacer la ligne.
              class: '-my-2 py-2 text-xs font-bold text-ink-400 underline underline-offset-2',
              onClick: () => announceNumber(state.betNumber),
            },
            'Retirer',
          )
        : el('p', { class: 'text-xs text-ink-500' }, 'Couleur seule'),
    ),
    el(
      'div',
      { class: 'grid grid-cols-5 gap-1.5' },
      noirBlancNumbers(color).map((number) => numberChip(number, color)),
    ),
  )
}

/** Une touche du chiffre annoncé, aux couleurs de sa portion. */
function numberChip(number, color) {
  const selected = state.betNumber === number

  return el(
    'button',
    {
      type: 'button',
      dataset: { number: String(number) },
      'aria-pressed': selected ? 'true' : 'false',
      'aria-label': `Annoncer le ${number}, ${COLORS[color].label.toLowerCase()}`,
      class: `flex h-11 items-center justify-center rounded-lg border text-base font-extrabold tabular-nums transition active:scale-95 ${
        COLORS[color].key
      } ${selected ? 'ring-2 ring-dart-amber ring-offset-1 ring-offset-ink-900' : ''}`,
      onClick: () => announceNumber(number),
    },
    number,
  )
}

/* ------------------------------------------------------------------ */
/* La volée                                                            */
/* ------------------------------------------------------------------ */

/**
 * La volée du tour : trois cases, une par fléchette. Chacune porte l'annonce
 * faite, la fléchette reçue et son compte — le pari change d'une fléchette à
 * l'autre, et la case doit le dire.
 *
 * La volée se clôt à la troisième fléchette, trop vite pour qu'on ait lu son
 * verdict : tant que la première annonce suivante n'est pas faite, le panneau
 * rejoue donc la volée du joueur précédent.
 */
function volleyPanel() {
  const live = state.betColor !== null || thrown() > 0 || !state.lastTurn
  const shownTurn = live
    ? {
        playerName: activePlayer().name,
        throws: state.turnDarts,
        points: state.turnDarts.reduce((sum, entry) => sum + entry.points, 0),
      }
    : state.lastTurn

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live || !state.lastTurn ? 'Volée du tour' : `Volée de ${shownTurn.playerName}`,
      ),
      live && thrown() === 0
        ? null
        : el(
            'p',
            { class: `text-lg font-extrabold tabular-nums ${turnTone(shownTurn.points)}` },
            signed(shownTurn.points),
          ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: NOIR_BLANC_DARTS }, (_, index) =>
        slot(index, shownTurn.throws[index] ?? null, live && index === thrown()),
      ),
    ),
    feedback(),
  )
}

/** Une fléchette : le jet reçu, sa couleur, son compte, et le pari qui l'a précédée. */
function slot(index, entry, isNext) {
  const color = entry ? noirBlancDartColor(entry.dart) : null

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
      color
        ? swatch(color, 12)
        : el('span', { class: 'h-3 w-3 shrink-0 rounded-full border border-ink-700 bg-ink-800' }),
      el(
        'span',
        {
          class: `truncate text-xs font-bold ${
            entry ? 'text-ink-200' : isNext ? 'text-dart-amber' : 'text-ink-600'
          }`,
        },
        entry ? dartZoneLabel(entry.dart) : isNext ? 'à lancer' : '—',
      ),
    ),
    el(
      'p',
      {
        class: `mt-1 text-center text-xs font-bold tabular-nums ${
          entry ? verdictTone(entry.kind) : isNext ? 'text-dart-amber/60' : 'text-ink-700'
        }`,
      },
      entry ? signed(entry.points) : isNext ? '…' : '—',
    ),
    el(
      'p',
      { class: 'mt-0.5 truncate text-center text-[0.625rem] font-semibold text-ink-500' },
      entry ? annonceLabel(entry.bet) : '—',
    ),
  )
}

/** « noir · 20 », « blanc » : le pari qui a précédé la fléchette. */
function annonceLabel(bet) {
  if (!bet?.color) return '—'

  const color = COLORS[bet.color].label.toLowerCase()
  return bet.number !== null ? `${color} · ${bet.number}` : color
}

/** Le ton d'un verdict : vert ce qui rapporte, rouge ce qui coûte. */
const verdictTone = (kind) =>
  kind === 'exact' || kind === 'color'
    ? 'text-dart-green'
    : kind === 'wrong'
      ? 'text-dart-red'
      : 'text-ink-500'

/** Le ton du total d'une volée, dans son panneau. */
const turnTone = (points) =>
  points > 0 ? 'text-dart-green' : points < 0 ? 'text-dart-red' : 'text-ink-500'

/**
 * Le rappel du pari, le verdict de la fléchette qui vient de tomber, ou le
 * résumé de la volée rejouée. Avant un lancer, c'est le pari qui compte : il
 * dit ce que la fléchette peut rapporter — et ce qu'elle peut coûter.
 */
function feedback() {
  const bet = currentBet()
  const rest = NOIR_BLANC_DARTS - thrown()

  if (bet) {
    return feedbackRow('hot', `${stakeSentence(bet)} Encore ${countLabel(rest, 'fléchette')}.`)
  }

  const last = state.turnDarts.at(-1)
  if (last) {
    const tail = rest > 0 ? ` Encore ${countLabel(rest, 'fléchette')}.` : ''
    return feedbackRow(toneOf(last.kind), `${storyOf(last)}${tail}`)
  }

  if (state.lastTurn) {
    return feedbackRow(
      toneOfPoints(state.lastTurn.points),
      `Volée de ${state.lastTurn.playerName} : ${plucks(state.lastTurn.points)}.`,
    )
  }

  return feedbackRow('idle', 'Annoncez votre couleur, puis lancez votre première fléchette.')
}

/** Ce que le pari rapporte, et ce qu'il coûte. */
function stakeSentence(bet) {
  const label = COLORS[bet.color].label.toLowerCase()
  const other = COLORS[bet.color === BLACK ? CREAM : BLACK].label.toLowerCase()

  if (bet.number !== null) {
    return `${COLORS[bet.color].label} et ${bet.number} annoncés : le ${bet.number} vaut ${NOIR_BLANC_NUMBER_POINTS} points, un autre ${label} en vaut ${NOIR_BLANC_COLOR_POINTS}, un ${other} en coûte ${NOIR_BLANC_COLOR_POINTS}.`
  }
  return `${COLORS[bet.color].label} annoncé : un ${label} vaut ${NOIR_BLANC_COLOR_POINTS} point, un ${other} en coûte ${NOIR_BLANC_COLOR_POINTS}.`
}

/** Ce que la fléchette a donné — le score, lui, reste affiché juste au-dessus. */
function storyOf(entry) {
  switch (entry.kind) {
    case 'exact':
      return `Chiffre annoncé : +${NOIR_BLANC_NUMBER_POINTS} points.`
    case 'color':
      return `Bonne couleur : +${NOIR_BLANC_COLOR_POINTS} point.`
    case 'wrong':
      return `Autre couleur : −${NOIR_BLANC_COLOR_POINTS} point.`
    default:
      return 'Hors cible, ou centre : rien ne change.'
  }
}

const toneOf = (kind) =>
  kind === 'exact' || kind === 'color' ? 'good' : kind === 'wrong' ? 'bad' : 'idle'

const toneOfPoints = (points) => (points > 0 ? 'good' : points < 0 ? 'bad' : 'idle')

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
      { class: 'mt-2 grid grid-cols-2 gap-2' },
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
        el('span', { class: 'text-[0.625rem] leading-none font-bold text-ink-500' }, 'hors cible'),
      ),
      el(
        'button',
        {
          type: 'button',
          disabled: locked,
          dataset: { action: 'bull' },
          class: 'key key-sm flex-col gap-0.5',
          onClick: () => throwDart(bullDart(50)),
        },
        el('span', { class: 'leading-none' }, 'Bull'),
        el('span', { class: 'text-[0.625rem] leading-none font-bold text-ink-500' }, 'sans couleur'),
      ),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, padHint()),
  )
}

/**
 * Touche d'un numéro, aux couleurs réelles de la cible. La couleur annoncée
 * s'encercle d'ambre, le chiffre annoncé porte en plus son étiquette : le
 * tireur voit sa cible sans quitter le pavé.
 */
function numberKey(number, locked) {
  const color = segmentColor(number)
  const announced = color === state.betColor
  const staked = announced && number === state.betNumber

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      'aria-label': `${number}, ${COLORS[color].label.toLowerCase()}${
        staked ? ' — chiffre annoncé' : announced ? ' — couleur annoncée' : ''
      }`,
      class: `relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${announced ? ' ring-2 ring-dart-amber' : ''}`,
      onClick: () => throwDart(sectorDart(number)),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
    staked
      ? el(
          'span',
          {
            class:
              'mt-0.5 rounded-full bg-dart-amber px-1.5 text-[0.5rem] leading-tight font-bold text-ink-950 uppercase',
          },
          'annoncé',
        )
      : el('span', { class: 'mt-0.5 h-3' }),
  )
}

function padHint() {
  if (!state.betColor) return 'En attente de l’annonce : le pavé s’ouvre ensuite.'

  const label = COLORS[state.betColor].label.toLowerCase()
  return `Touchez le numéro atteint. Les ${label}s cerclés d’ambre sont votre couleur ; Manqué et Bull ne rapportent rien.`
}

/** Pastille d'une couleur : le jeton de la portion, noir ou crème. */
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

function resultsView() {
  const winner = state.players[state.winnerIndex]

  return resultView({
    eyebrow: `Premier à ${state.target} points`,
    headline: `${winner.name} gagne !`,
    subtitle: `${plucks(winner.score)} · ${countLabel(winner.turns, 'volée')} · ${countLabel(
      winner.throws.length,
      'fléchette',
    )}`,
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Score final', shown(player.score)],
            ['Volées jouées', player.turns],
            ['Fléchettes lancées', player.throws.length],
            ['Chiffres annoncés touchés', player.exacts],
            ['Couleurs tenues', player.colors],
            ['Couleurs manquées', player.wrongs],
            ['Hors cible ou centre', player.misses],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      detailCard(),
    ],
  })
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
      `Vert : couleur tenue (le chiffre annoncé vaut ${NOIR_BLANC_NUMBER_POINTS} points, la couleur ${NOIR_BLANC_COLOR_POINTS}). Rouge : couleur manquée. Gris : hors cible ou centre.`,
    ),
  )
}

/** « Volée 3 · noir 20 · S20 · +3 ». */
function throwTitle(entry) {
  const bet = entry.bet?.color
    ? `${COLORS[entry.bet.color].label.toLowerCase()}${
        entry.bet.number !== null ? ` ${entry.bet.number}` : ''
      }`
    : 'sans annonce'

  return `Volée ${entry.turn} · ${bet} · ${dartZoneLabel(entry.dart)} · ${signed(entry.points)}`
}

/** Habillage d'une fléchette : le chiffre, la couleur — ou rien. */
function throwBackground(kind) {
  if (kind === 'exact') return 'bg-dart-green/25 text-dart-green'
  if (kind === 'color') return 'bg-dart-green/15 text-dart-green'
  if (kind === 'wrong') return 'bg-dart-red/15 text-dart-red'
  return 'bg-ink-800 text-ink-400'
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

function init() {
  const saved = load(KEY)
  // Une partie d'un ancien format — une fléchette par tour — n'a pas de volée
  // en cours : elle n'est pas reprise, et la table repart de la configuration.
  if (saved?.players?.length && !saved.finished && Array.isArray(saved.turnDarts)) {
    state = saved
    history = []
  }
  rerender()
}

init()
