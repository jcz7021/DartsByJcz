/**
 * Le Caméléon.
 *
 * La cible alterne deux couleurs de fond — noir et crème — sur ses vingt
 * secteurs, tandis que ses anneaux (doubles, triples) et son centre portent du
 * rouge ou du vert. À son tour, le joueur choisit sa couleur de départ, puis
 * doit tenir l'alternance sur ses trois fléchettes : noir → blanc → noir, ou
 * blanc → noir → blanc. Chaque fléchette dans la couleur attendue rapporte
 * 1 point, l'alternance complète 1 point de plus. Un anneau rouge ou vert est
 * un joker bicolore : il tient la position quelle que soit la couleur et ajoute
 * 2 points bonus. Le premier à 20 points l'emporte.
 *
 * Disposition : le tour se lit de haut en bas. Le bandeau des joueurs, puis la
 * couleur de départ — deux grandes touches, le premier geste du tour —, puis la
 * séquence matérialisée en trois cases qui montrent la couleur attendue, le jet
 * reçu et les points marqués, puis le pavé.
 *
 * Le pavé porte les couleurs réelles de la cible : chaque touche est teintée en
 * noir ou en crème selon son numéro, si bien que le pavé devient une cible
 * miniature — et chaque touche annonce d'elle-même si elle tient la position en
 * cours. Dès qu'un double ou un triple est sélectionné, toutes les touches
 * prennent la couleur de leur anneau, rouge ou vert : ce sont les jokers.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CAMELEON_DARTS,
  CAMELEON_JOKER_POINTS,
  CAMELEON_POSITION_POINTS,
  CAMELEON_SEQUENCE_BONUS,
  CAMELEON_TARGET,
  CAMELEON_TARGETS,
  CREAM,
  SEGMENTS,
  bullDart,
  dartZoneLabel,
  gradeCameleonVolley,
  missDart,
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
const KEY = STORAGE_KEYS.cameleon

/**
 * Habillage des deux couleurs de fond de la cible. Sur le fond sombre de
 * l'application, la portion noire a besoin d'un liseré pour se détacher ; la
 * portion claire est un blanc crème, comme sur une cible.
 */
const COLORS = {
  [BLACK]: {
    label: 'Noir',
    portion: 'portion noire',
    swatch: 'border-ink-500 bg-dart-onyx',
    key: 'border-ink-600 bg-dart-onyx text-ink-100',
  },
  [CREAM]: {
    label: 'Blanc',
    portion: 'portion crème',
    swatch: 'border-ink-500/40 bg-dart-cream',
    key: 'border-dart-cream bg-dart-cream text-ink-950',
  },
}

/** Couleur de l'anneau d'un secteur : rouge sur les noirs, vert sur les crèmes. */
const RING = {
  [BLACK]: { ring: 'ring-dart-red', text: 'text-dart-red' },
  [CREAM]: { ring: 'ring-dart-green', text: 'text-dart-green' },
}

/** Habillage des verdicts de volée. */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  bad: { icon: 'close', text: 'text-dart-red', bg: 'bg-dart-red/15' },
  joker: { icon: 'check', text: 'text-dart-amber', bg: 'bg-dart-amber/15' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
}

/** Ce que rapporte un joker bicolore : la position tenue, plus le bonus. */
const JOKER_POINTS = CAMELEON_POSITION_POINTS + CAMELEON_JOKER_POINTS

/** La volée parfaite : trois positions tenues et le bonus d'alternance. */
const PERFECT_VOLLEY = CAMELEON_POSITION_POINTS * CAMELEON_DARTS + CAMELEON_SEQUENCE_BONUS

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
const targetOf = () => state.target ?? CAMELEON_TARGET

/** Fléchettes déjà lancées dans le tour — donc aussi la position courante. */
const thrown = () => state.turnDarts.length

/** La volée en cours, évaluée ; null tant que la couleur de départ n'est pas choisie. */
const currentVolley = () =>
  state.startColor ? gradeCameleonVolley(state.turnDarts, state.startColor) : null

const plucks = (count) => `${count} point${count > 1 ? 's' : ''}`

function newGame(names, { target }) {
  state = {
    target,
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      points: 0,
      darts: 0,
      jokers: 0,
      sequences: 0,
      best: 0,
      volleys: [],
    })),
    activeIndex: 0,
    startColor: null,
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
/* Déroulement d'un tour                                               */
/* ------------------------------------------------------------------ */

/** Ouvre la séquence du tour. Tant qu'aucune fléchette n'est lancée, on peut se raviser. */
function chooseStartColor(color) {
  if (!state || state.finished || thrown() > 0) return
  state.startColor = color
  persist()
  rerender()
}

/** Enregistre une fléchette. La volée se clôt à la troisième. */
function throwDart(dart) {
  if (!state || state.finished || !state.startColor || thrown() >= CAMELEON_DARTS) return

  snapshot()
  state.turnDarts.push(dart)
  multiplier = 1

  if (thrown() >= CAMELEON_DARTS) endTurn()
  else {
    persist()
    rerender()
  }
}

/**
 * Clôt la volée : les points marqués sont acquis, et le tour passe au joueur
 * suivant — ou la partie s'arrête si l'objectif est atteint. Le décompte se fait
 * en fin de volée, pour que le bonus d'alternance reste jouable jusqu'à la
 * troisième fléchette.
 */
function endTurn() {
  if (!state || state.finished) return

  const player = activePlayer()
  const graded = currentVolley() ?? gradeCameleonVolley([], BLACK)

  player.points += graded.points
  player.darts += state.turnDarts.length
  player.jokers += graded.jokers
  if (graded.complete) player.sequences += 1
  if (graded.points > player.best) player.best = graded.points

  // Un tour passé sans lancer de fléchette ne laisse pas de trace dans le détail.
  if (state.turnDarts.length > 0) {
    player.volleys.push({
      points: graded.points,
      jokers: graded.jokers,
      complete: graded.complete,
    })
    // Conservée telle quelle : le panneau de séquence la rejoue au tour suivant.
    state.lastVolley = {
      playerName: player.name,
      sequence: graded.sequence,
      graded: graded.graded,
      points: graded.points,
      bonus: graded.bonus,
      jokers: graded.jokers,
      complete: graded.complete,
    }
  }

  state.turnDarts = []
  state.startColor = null
  multiplier = 1

  if (player.points >= targetOf()) {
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

function rematch() {
  newGame(
    state.players.map((player) => player.name),
    { target: state.target },
  )
}

function showRules() {
  infoDialog({
    title: 'Le Caméléon',
    subtitle: `Tenez l’alternance noir / blanc en trois fléchettes, premier à ${targetOf()} points.`,
    children: [
      colorLegend(),
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'À votre tour, choisissez votre couleur de départ : noir ou blanc.',
          'Tenez ensuite l’alternance sur vos trois fléchettes : noir → blanc → noir, ou blanc → noir → blanc.',
          'Chaque fléchette dans la couleur attendue rapporte 1 point, et l’alternance complète 1 point de plus.',
          'Les anneaux (doubles, triples) et le centre portent du rouge ou du vert : ce sont des jokers bicolores.',
          `Le premier joueur à atteindre ${targetOf()} points remporte la partie.`,
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-red' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      scaleLegend(),
    ],
  })
}

/** Les numéros de chaque couleur : la cible les alterne, encore faut-il les connaître. */
function colorLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    [BLACK, CREAM].map((color) =>
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        el(
          'div',
          { class: 'flex items-center gap-2' },
          swatch(color, 14),
          el('p', { class: 'text-xs font-bold text-ink-200' }, COLORS[color].label),
        ),
        el(
          'p',
          { class: 'mt-1.5 text-xs font-semibold tabular-nums text-ink-400' },
          segmentsIn(color).join(' · '),
        ),
      ),
    ),
  )
}

/** Barème, ligne par ligne : de quoi lever tout doute sur les jokers. */
function scaleLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-850 p-3' },
    [
      ['Fléchette dans la couleur attendue', `+${plucks(CAMELEON_POSITION_POINTS)}`],
      ['Alternance tenue sur les trois', `+${plucks(CAMELEON_SEQUENCE_BONUS)}`],
      [
        'Joker (anneau ou centre)',
        `+${CAMELEON_JOKER_POINTS} points, et la position est tenue`,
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
    title: 'Le Caméléon',
    subtitle: 'Alternez les couleurs de la cible',
    options: [
      {
        key: 'target',
        label: 'Objectif',
        value: CAMELEON_TARGET,
        choices: CAMELEON_TARGETS.map((target) => ({ value: target, label: `${target} pts` })),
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
      title: 'Le Caméléon',
      // Rappel permanent : le bandeau de joueurs défile hors écran.
      subtitle: `${player.name} · ${player.points}/${targetOf()} pts`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-44' },
      playerStrip(state.players, state.activeIndex, (other) => `${other.points}/${targetOf()}`, {
        subFor: (other) => `${other.sequences} séquence${other.sequences > 1 ? 's' : ''}`,
      }),
      statusPanel(player),
      sequencePanel(graded),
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
        { type: 'button', class: 'btn btn-ghost btn-lg flex-1', onClick: () => endTurn() },
        'Passer la volée',
        icon('forward', { size: 18 }),
      ),
    ]),
  )
}

/** Panneau d'état : le joueur, son score, et le choix de la couleur de départ. */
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
        el('div', { class: 'mt-2' }, dartsDots(CAMELEON_DARTS - thrown())),
      ),
      el(
        'div',
        { class: 'text-right' },
        el('p', { class: 'label-xs' }, `sur ${targetOf()}`),
        el(
          'p',
          { class: 'text-5xl leading-none font-extrabold tabular-nums text-ink-100' },
          player.points,
        ),
      ),
    ),
    colorPicker(),
  )
}

/**
 * Couleur de départ du tour. Le choix reste ouvert tant qu'aucune fléchette
 * n'est lancée : on se ravisera d'un doigt, sans annuler quoi que ce soit.
 */
function colorPicker() {
  const locked = thrown() > 0 || state.finished

  return el(
    'div',
    { class: 'mt-3 border-t border-ink-800 pt-3' },
    el('p', { class: 'label-xs mb-2' }, 'Couleur de départ'),
    el(
      'div',
      { class: 'grid grid-cols-2 gap-2' },
      [BLACK, CREAM].map((color) => {
        const selected = state.startColor === color
        return el(
          'button',
          {
            type: 'button',
            disabled: locked,
            dataset: { color },
            'aria-pressed': selected ? 'true' : 'false',
            'aria-label': `Commencer la séquence par la couleur ${COLORS[color].label.toLowerCase()}`,
            class: `btn btn-lg border text-base font-bold ${
              selected
                ? 'border-dart-amber bg-dart-amber/15 text-dart-amber'
                : 'border-ink-700 bg-ink-900/60 text-ink-300'
            }`,
            onClick: () => chooseStartColor(color),
          },
          swatch(color, 20),
          COLORS[color].label,
        )
      }),
    ),
  )
}

/**
 * La séquence du tour : trois cases, une par fléchette. Chacune porte la couleur
 * attendue, le jet reçu et ce qu'il a marqué ; la case en cours s'allume.
 *
 * Le tour s'enchaîne dès la troisième fléchette, trop vite pour qu'on ait vu sa
 * volée : tant que la couleur de départ n'est pas choisie, le panneau rejoue
 * donc celle du joueur précédent.
 */
function sequencePanel(graded) {
  const shown = graded ?? state.lastVolley
  const live = graded !== null

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el('p', { class: 'label-xs' }, live || !shown ? 'Séquence du tour' : `Volée de ${shown.playerName}`),
      shown
        ? el(
            'p',
            {
              class: `text-lg font-extrabold tabular-nums ${
                shown.points > 0 ? 'text-dart-green' : 'text-ink-500'
              }`,
            },
            `+${plucks(shown.points)}`,
          )
        : null,
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: CAMELEON_DARTS }, (_, index) =>
        slot(index, shown, live && index === thrown()),
      ),
    ),
    feedback(graded, live ? null : shown),
  )
}

/** Une position : sa couleur attendue, le jet reçu, et les points marqués. */
function slot(index, shown, live) {
  const entry = shown?.graded[index] ?? null
  const color = shown?.sequence[index] ?? null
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

/** Verdict d'une position : le jet, et ce qu'il rapporte. */
function outcome(entry, live) {
  if (!entry) {
    return live
      ? { label: 'à jouer', text: 'text-dart-amber' }
      : { label: '—', text: 'text-ink-600' }
  }

  const label = dartZoneLabel(entry.dart)
  if (entry.joker) return { label: `${label} ★+${JOKER_POINTS}`, text: 'text-dart-amber' }
  if (entry.inColor) return { label: `${label} +${CAMELEON_POSITION_POINTS}`, text: 'text-dart-green' }
  return { label: `${label} 0`, text: 'text-dart-red' }
}

/**
 * Le verdict de la volée en cours, ou celui de la volée rejouée à l'ouverture du
 * tour. Le prompt de la couleur de départ, lui, est porté par son sélecteur.
 */
function feedback(graded, previous) {
  if (graded) {
    if (graded.complete) {
      return feedbackRow(
        'good',
        `Alternance tenue sur les trois fléchettes ! +${plucks(graded.bonus)} de bonus.`,
      )
    }
    if (graded.broken) {
      return feedbackRow('bad', 'Séquence rompue : le bonus est perdu, les fléchettes suivantes comptent toujours.')
    }
    if (graded.graded.length === 0) {
      return feedbackRow('idle', `Alternez ${sequenceText(graded.sequence)} : chaque position tenue vaut 1 point.`)
    }

    const rest = CAMELEON_DARTS - graded.graded.length
    return feedbackRow('idle', `Encore ${rest} fléchette${rest > 1 ? 's' : ''} pour tenir l’alternance.`)
  }

  if (previous) {
    const verdict = previousVerdict(previous)
    return feedbackRow(verdict.tone, verdict.text)
  }

  return feedbackRow('idle', 'Choisissez une couleur de départ : la séquence s’ouvre aussitôt.')
}

/** Ce que la volée rejouée a rapporté en bonus, et à quel titre. */
function previousVerdict(previous) {
  const jokers = previous.jokers > 0 ? `${previous.jokers} joker${previous.jokers > 1 ? 's' : ''}` : ''
  const bonus = previous.bonus + previous.jokers * CAMELEON_JOKER_POINTS

  if (previous.complete) {
    return {
      tone: 'good',
      text: `Alternance tenue${jokers ? `, ${jokers}` : ''} : +${plucks(bonus)} de bonus.`,
    }
  }
  if (jokers) {
    return { tone: 'joker', text: `${jokers} : +${plucks(bonus)} de bonus, mais la séquence est rompue.` }
  }
  if (previous.graded.length < CAMELEON_DARTS) {
    return {
      tone: 'idle',
      text: `Volée écourtée : ${previous.graded.length} fléchette${previous.graded.length > 1 ? 's' : ''} sur ${CAMELEON_DARTS}.`,
    }
  }
  return { tone: 'bad', text: 'Séquence rompue : le bonus est perdu.' }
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

/** « Noir → Blanc → Noir ». */
const sequenceText = (sequence) => sequence.map((color) => COLORS[color].label).join(' → ')

/* ------------------------------------------------------------------ */
/* Pavé                                                                */
/* ------------------------------------------------------------------ */

function keypad(graded) {
  const locked = thrown() >= CAMELEON_DARTS || !state.startColor || state.finished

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
      SEGMENTS.map((number) => numberKey(number, graded, locked)),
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
      multiplier > 1
        ? `Anneau : joker bicolore, il tient la position et rapporte ${plucks(JOKER_POINTS)}.`
        : 'Chaque touche porte la couleur réelle de son secteur sur la cible.',
    ),
  )
}

/**
 * Touche d'un secteur. Le pavé porte les couleurs de la cible — noir ou crème —
 * et met en avant les touches qui tiennent la position en cours ; dès qu'un
 * double ou un triple est sélectionné, toutes prennent la couleur de leur
 * anneau, rouge ou vert.
 *
 * Le multiplicateur est capturé au rendu : il est remis à 1 après chaque
 * fléchette, or le libellé annoncé doit décrire le jet réel.
 */
function numberKey(number, graded, locked) {
  const factor = multiplier
  const color = segmentColor(number)
  const joker = factor > 1
  const wanted = !locked && !joker && color === graded?.sequence[thrown()]

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      'aria-label': joker
        ? `${number} ${factor === 2 ? 'double' : 'triple'} : joker bicolore, ${JOKER_POINTS} points`
        : `${number}, ${COLORS[color].portion}${wanted ? ' — couleur attendue' : ''}`,
      class: `relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-30 ${
        COLORS[color].key
      }${joker ? ` ring-2 ring-inset ${RING[color].ring}` : ''}${
        wanted ? ' ring-2 ring-inset ring-dart-amber' : ''
      }${!locked && !joker && !wanted ? ' opacity-40' : ''}`,
      onClick: () => throwDart(sectorDart(number, factor)),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
    joker
      ? el('span', { class: 'text-[0.5625rem] leading-none font-bold' }, `+${JOKER_POINTS}`)
      : null,
  )
}

/**
 * Touche du centre. L'anneau extérieur (25) est vert, le bullseye (50) rouge :
 * les deux sont des jokers bicolores, comme les anneaux de la cible.
 */
function bullKey(value, locked) {
  const green = value === 25

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 25 ? 'bull25' : 'bull50' },
      'aria-label': `${value === 25 ? 'Bull extérieur 25' : 'Bullseye 50'} : joker bicolore, ${JOKER_POINTS} points`,
      class: `key key-sm flex-col gap-0.5 border ${
        green
          ? 'border-dart-green/60 bg-dart-green/10 text-dart-green'
          : 'border-dart-red/60 bg-dart-red/10 text-dart-red'
      }`,
      onClick: () => throwDart(bullDart(value)),
    },
    value === 25 ? '25' : 'Bull',
    el('span', { class: 'text-[0.5625rem] leading-none font-bold opacity-80' }, `joker +${JOKER_POINTS}`),
  )
}

/** Pastille d'une couleur de fond, à la taille demandée. */
function swatch(color, size) {
  return el('span', {
    'aria-hidden': 'true',
    class: `inline-block shrink-0 rounded-full border ${COLORS[color].swatch}`,
    style: { width: `${size}px`, height: `${size}px` },
  })
}

/* ------------------------------------------------------------------ */
/* Fin de partie                                                       */
/* ------------------------------------------------------------------ */

function resultsView() {
  const target = targetOf()
  const winner = state.players[state.winnerIndex]

  return resultView({
    eyebrow: `Objectif de ${target} points atteint`,
    headline: `${winner.name} gagne !`,
    subtitle: `${plucks(winner.points)} · ${winner.sequences} séquence${
      winner.sequences > 1 ? 's' : ''
    } parfaite${winner.sequences > 1 ? 's' : ''}`,
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Points', `${player.points} / ${target}`],
            ['Séquences parfaites', player.sequences],
            ['Jokers (anneau ou centre)', player.jokers],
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

/** Détail des volées : les points de chacune, colorés par leur verdict. */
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
                  class: `flex h-7 w-8 items-center justify-center rounded-md text-xs font-bold tabular-nums ${
                    volleyTone(volley)
                  }`,
                  title: `Volée ${index + 1} · ${plucks(volley.points)}${
                    volley.jokers > 0 ? ` · ${volley.jokers} joker${volley.jokers > 1 ? 's' : ''}` : ''
                  }`,
                },
                volley.points,
              ),
            ),
            // Aligne les lignes quand les joueurs n'ont pas joué le même nombre de volées.
            Array.from({ length: longest - player.volleys.length }, () =>
              el('span', { class: 'h-7 w-8 rounded-md bg-ink-850' }),
            ),
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      `Vert : alternance tenue (${plucks(PERFECT_VOLLEY)}). Ambre : volée avec joker. Rouge : position manquée.`,
    ),
  )
}

/** Habillage d'une volée selon son verdict : tenue, joker, ou rompue. */
function volleyTone(volley) {
  if (volley.complete) return 'bg-dart-green/15 text-dart-green'
  if (volley.jokers > 0) return 'bg-dart-amber/15 text-dart-amber'
  return 'bg-ink-800 text-ink-400'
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
