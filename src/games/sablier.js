/**
 * Le Sablier Rouge & Vert.
 *
 * Un duel de dix points. Chaque joueur part avec un réservoir de 10 points et
 * vise 20 ; le premier qui remplit son sablier — ou qui vide celui d'en face —
 * gagne. Seuls les anneaux et le centre comptent : une portion, noire ou
 * blanche, n'a aucun effet.
 *
 * Les anneaux portent les couleurs d'une cible réelle : rouges sur les numéros
 * noirs, verts sur les crèmes, comme le triple 20 rouge et le triple 19 vert.
 * Le rouge attaque — +1 au tireur, −1 à l'adversaire ; le vert remplit —
 * +2 au tireur. Le Bull, rouge au centre et vert autour, ne remplit rien : il
 * vide de trois points le réservoir d'en face. C'est l'arme d'exécution, la
 * seule qui conclut par le zéro — quatre Bulls suffisent depuis dix points.
 *
 * Disposition : le duel se lit de haut en bas. Les deux réservoirs face à face,
 * colonnes de sable graduées où la ligne de départ (10) est en pointillés, puis
 * la volée en trois cases qui montrent la zone touchée et ce que le jet a donné
 * ou pris, puis le pavé.
 *
 * L'effet est acquis fléchette par fléchette — le sable coule en direct, et la
 * partie s'arrête au jet qui la conclut. Le pavé annonce le barème de chaque
 * touche et entoure d'ambre celles qui concluraient le duel sur-le-champ.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CREAM,
  GREEN,
  RED,
  SABLIER_BULL_STEAL,
  SABLIER_DARTS,
  SABLIER_GOAL,
  SABLIER_GREEN_GAIN,
  SABLIER_RED_GAIN,
  SABLIER_RED_TAKE,
  SABLIER_START,
  SEGMENTS,
  applySablierDart,
  bullDart,
  dartColor,
  dartZoneLabel,
  missDart,
  ringColor,
  sablierEffect,
  sablierProjection,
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
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'

const app = $('#app')
const KEY = STORAGE_KEYS.sablier

/** Le duel se joue à deux : chaque camp n'a qu'un adversaire. */
const DUEL_PLAYERS = 2

/**
 * Habillage des quatre zones du plateau, celles de la Roulette-Couleur : les
 * portions noires ont besoin d'un liseré pour se détacher du fond sombre, leurs
 * anneaux sont rouges, et l'inverse vaut pour les crèmes.
 */
const COLORS = {
  [BLACK]: {
    label: 'Noir',
    portion: 'noire',
    key: 'border-ink-600 bg-dart-onyx text-ink-100',
    swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx',
  },
  [CREAM]: {
    label: 'Blanc',
    portion: 'blanche',
    key: 'border-dart-cream bg-dart-cream text-ink-950',
    swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream',
  },
  [RED]: {
    label: 'Rouge',
    key: 'border-dart-red/50 bg-dart-red/15 text-dart-red',
    swatch: 'rounded-full border-4 border-dart-red bg-transparent',
  },
  [GREEN]: {
    label: 'Vert',
    key: 'border-dart-green/50 bg-dart-green/15 text-dart-green',
    swatch: 'rounded-full border-4 border-dart-green bg-transparent',
  },
}

/**
 * Habillage des verdicts. Le vert dit ce qui remplit, l'ambre ce qui vole, et
 * la fléchette qui n'a rien fait reste neutre. Le ton « chaud » signale ce qui
 * peut conclure la partie sur-le-champ.
 */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15' },
  vol: { icon: 'arrow-down', text: 'text-dart-amber', bg: 'bg-dart-amber/15' },
  hot: { icon: 'target', text: 'text-dart-amber', bg: 'bg-dart-amber/15' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850' },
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
const otherPlayer = () => state.players[(state.activeIndex + 1) % state.players.length]

/** Fléchettes déjà lancées dans la volée — donc aussi la position courante. */
const thrown = () => state.volleyDarts.length

/** La volée en cours, évaluée : les fléchettes lancées et leur effet. */
const gradedVolley = () => state.volleyDarts.map((dart) => ({ dart, effect: sablierEffect(dart) }))

/** Points gagnés par un joueur : ses anneaux, et eux seuls — le Bull ne rend rien. */
const gainsOf = (player) => player.reds * SABLIER_RED_GAIN + player.greens * SABLIER_GREEN_GAIN

/** Points pris au réservoir d'en face : l'anneau rouge et le Bull volent, le vert non. */
const theftsOf = (player) => player.reds * SABLIER_RED_TAKE + player.bulls * SABLIER_BULL_STEAL

/** « +3 », « −1 » : le moins typographique, collé au chiffre. */
const plus = (value) => `+${value}`
const minus = (value) => `−${value}`

/** Le barème d'une touche : « +1/−1 », « +2 », « −3 ». */
function effectLabel(effect) {
  const gain = effect.gain > 0 ? plus(effect.gain) : ''
  const take = effect.take > 0 ? minus(effect.take) : ''

  return [gain, take].filter(Boolean).join('/') || '—'
}

/** « +1 pour vous, −1 pour l’adversaire », pour les libellés lus à voix haute. */
function effectText(effect) {
  const parts = []
  if (effect.gain > 0) parts.push(`${plus(effect.gain)} pour vous`)
  if (effect.take > 0) parts.push(`${minus(effect.take)} pour l’adversaire`)

  return parts.join(', ') || 'aucun effet'
}

function newGame(names) {
  state = {
    players: names.slice(0, DUEL_PLAYERS).map((name, index) => ({
      id: `p${index}`,
      name,
      reservoir: SABLIER_START,
      reds: 0,
      greens: 0,
      bulls: 0,
      darts: 0,
      volleys: [],
    })),
    activeIndex: 0,
    volleyDarts: [],
    lastVolley: null,
    finished: false,
    winnerIndex: null,
    finish: null,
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
 * Enregistre une fléchette. Son effet est acquis aussitôt — le sable coule des
 * deux côtés à la fois — et la volée se clôt à la troisième. Si le jet remplit
 * un réservoir ou vide l'autre, la partie s'arrête là.
 */
function throwDart(dart) {
  if (!state || state.finished || thrown() >= SABLIER_DARTS) return

  snapshot()
  const thrower = activePlayer()
  const opponent = otherPlayer()
  const { effect, finish } = applySablierDart(thrower, opponent, dart)

  thrower.darts += 1
  if (effect.kind === 'red') thrower.reds += 1
  else if (effect.kind === 'green') thrower.greens += 1
  else if (effect.kind === 'bull') thrower.bulls += 1

  state.volleyDarts.push(dart)
  multiplier = 1

  if (finish) endGame(finish)
  else if (thrown() >= SABLIER_DARTS) endTurn()
  else {
    persist()
    rerender()
  }
}

/** Clôt la volée : elle est tracée, et le tour passe à l'adversaire. */
function endTurn() {
  if (!state || state.finished) return

  recordVolley()
  state.volleyDarts = []
  state.activeIndex = (state.activeIndex + 1) % state.players.length
  multiplier = 1

  persist()
  rerender()
}

/** Conclut le duel : le tireur a rempli son sablier ou vidé celui d'en face. */
function endGame(finish) {
  if (!state || state.finished) return

  recordVolley()
  state.finished = true
  state.finish = finish
  state.winnerIndex = state.activeIndex
  state.finishedAt = Date.now()

  persist()
  rerender()
}

/**
 * Trace la volée écoulée — ses fléchettes, ses gains et ses vols — pour le
 * panneau qui la rejoue et pour le détail de fin de partie. Une volée écourtée
 * par un jet victorieux laisse sa trace telle quelle.
 */
function recordVolley() {
  if (state.volleyDarts.length === 0) return

  const graded = gradedVolley()
  state.lastVolley = {
    playerName: activePlayer().name,
    graded,
    gain: graded.reduce((sum, entry) => sum + entry.effect.gain, 0),
    take: graded.reduce((sum, entry) => sum + entry.effect.take, 0),
  }
  activePlayer().volleys.push({ gain: state.lastVolley.gain, take: state.lastVolley.take })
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
    title: 'Le Sablier Rouge & Vert',
    subtitle: `Un duel : premier à ${SABLIER_GOAL} points, ou premier à vider le réservoir d’en face.`,
    children: [rulesList(), scaleLegend(), ringLegend()],
  })
}

/** Les règles, dans l'ordre où elles se jouent. */
function rulesList() {
  return el(
    'ul',
    { class: 'flex flex-col gap-2 text-sm text-ink-300' },
    ...[
      `Chaque joueur part avec un réservoir de ${SABLIER_START} points et vise ${SABLIER_GOAL} points.`,
      `Anneau rouge — le double ou le triple d’un numéro noir : ${plus(SABLIER_RED_GAIN)} pour le tireur, ${minus(SABLIER_RED_TAKE)} à l’adversaire.`,
      `Anneau vert — le double ou le triple d’un numéro blanc : ${plus(SABLIER_GREEN_GAIN)} pour le tireur, sans rien retirer.`,
      `Bullseye rouge (50) ou Bull extérieur vert (25) : ${SABLIER_BULL_STEAL} points volés à l’adversaire, sans rien rapporter au tireur — c’est l’arme qui vide un réservoir.`,
      'Une portion noire ou blanche n’a aucun effet : les points se jouent sur les anneaux et le centre.',
      `Trois fléchettes par volée, chacun son tour : le premier à ${SABLIER_GOAL} points, ou le premier à vider le réservoir d’en face, gagne.`,
    ].map((rule) =>
      el(
        'li',
        { class: 'flex gap-2' },
        el('span', { class: 'text-dart-red' }, '·'),
        el('span', {}, rule),
      ),
    ),
  )
}

/** Barème, ligne par ligne : de quoi lever tout doute sur les vols du Bull. */
function scaleLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-850 p-3' },
    [
      ['Anneau rouge (double ou triple)', `${plus(SABLIER_RED_GAIN)} au tireur · ${minus(SABLIER_RED_TAKE)} à l’adversaire`],
      ['Anneau vert (double ou triple)', `${plus(SABLIER_GREEN_GAIN)} au tireur`],
      ['Bull (25 ou 50)', `${minus(SABLIER_BULL_STEAL)} à l’adversaire, rien au tireur`],
      ['Portion noire ou blanche', 'aucun effet'],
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

/** Les numéros de chaque anneau : la cible les alterne, encore faut-il les connaître. */
function ringLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    [RED, GREEN].map((color) =>
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        el(
          'div',
          { class: 'flex items-center gap-2' },
          swatch(color, 14),
          el(
            'p',
            { class: 'text-xs font-bold text-ink-200' },
            `Anneaux ${COLORS[color].label.toLowerCase()}s`,
          ),
        ),
        el(
          'p',
          { class: 'mt-1.5 text-xs font-semibold tabular-nums text-ink-400' },
          segmentsIn(color === RED ? BLACK : CREAM).join(' · '),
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
    title: 'Le Sablier Rouge & Vert',
    subtitle: 'Videz le réservoir adverse',
    minPlayers: DUEL_PLAYERS,
    maxPlayers: DUEL_PLAYERS,
    onStart: (names) => newGame(names),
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
      title: 'Le Sablier Rouge & Vert',
      subtitle: `${player.name} · ${player.reservoir}/${SABLIER_GOAL} pts`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el('main', { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-44' }, sablierPanel(), volleyPanel(), keypad()),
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
          disabled: thrown() === 0,
          onClick: () => endTurn(),
        },
        'Terminer la volée',
        icon('forward', { size: 18 }),
      ),
    ]),
  )
}

/* ------------------------------------------------------------------ */
/* Le sablier                                                          */
/* ------------------------------------------------------------------ */

/**
 * Les deux réservoirs, face à face. Chacun est une colonne de sable qui monte
 * du fond — 0 au ras du sol, le but à 20 tout en haut — graduée tous les cinq
 * points, la ligne de départ (10) en pointillés. La colonne du joueur au trait
 * s'allume, et le rappel dit à qui le tour appartient.
 */
function sablierPanel() {
  const thrower = activePlayer()
  const opponent = otherPlayer()

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-center justify-between gap-3' },
      el('p', { class: 'label-xs' }, 'Le sablier'),
      dartsDots(SABLIER_DARTS - thrown()),
    ),
    el(
      'div',
      { class: 'grid grid-cols-2 gap-3' },
      state.players.map((player, index) => reservoirColumn(player, index === state.activeIndex)),
    ),
    el(
      'p',
      { class: 'mt-3 text-center text-xs font-semibold text-ink-400' },
      `${thrower.name} conclut à ${SABLIER_GOAL} points, ou en vidant le réservoir de ${opponent.name}.`,
    ),
  )
}

/** Un réservoir : le nom, le niveau, et la colonne de sable. */
function reservoirColumn(player, active) {
  return el(
    'div',
    {
      class: `rounded-xl border p-3 transition ${
        active ? 'border-dart-amber/50 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
      }`,
    },
    el(
      'div',
      { class: 'flex items-baseline justify-between gap-2' },
      el(
        'p',
        { class: `min-w-0 truncate text-sm font-bold ${active ? 'text-dart-amber' : 'text-ink-300'}` },
        player.name,
      ),
      active ? el('span', { class: 'shrink-0 text-[0.625rem] font-bold text-dart-amber' }, 'à jouer') : null,
    ),
    el(
      'div',
      { class: 'mt-3 flex items-end gap-3' },
      bulb(player, active),
      el(
        'div',
        { class: 'min-w-0' },
        el('p', { class: 'text-3xl leading-none font-extrabold tabular-nums text-ink-100' }, player.reservoir),
        el('p', { class: 'mt-1 text-[0.625rem] font-semibold text-ink-500' }, `sur ${SABLIER_GOAL}`),
      ),
    ),
  )
}

/**
 * La colonne de sable d'un réservoir : le niveau monte du fond, la ligne de
 * départ est en pointillés, et les graduations de cinq en cinq donnent
 * l'échelle — de quoi voir d'un coup d'œil ce qu'il reste à remplir ou à vider.
 */
function bulb(player, active) {
  const level = Math.round((player.reservoir / SABLIER_GOAL) * 100)

  return el(
    'div',
    {
      class: `relative h-28 w-9 shrink-0 overflow-hidden rounded-lg border bg-ink-900 ${
        active ? 'border-dart-amber/50' : 'border-ink-700'
      }`,
      role: 'img',
      'aria-label': `Réservoir de ${player.name} : ${player.reservoir} points sur ${SABLIER_GOAL}`,
    },
    el('div', {
      class: 'absolute inset-x-0 bottom-0 bg-dart-amber/75',
      style: { height: `${level}%` },
    }),
    ...[5, 10, 15].map((unit) =>
      el('div', {
        class: `absolute inset-x-0 border-t ${
          unit === SABLIER_START ? 'border-dashed border-ink-200/60' : 'border-ink-700/80'
        }`,
        style: { bottom: `${(unit / SABLIER_GOAL) * 100}%` },
      }),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* La volée                                                            */
/* ------------------------------------------------------------------ */

/**
 * La volée du tour : trois cases, une par fléchette. Chacune porte la zone
 * touchée, sa couleur sur la cible, et ce que le jet a donné au tireur comme
 * ce qu'il a pris à l'adversaire — les gains en vert, les pertes en rouge.
 *
 * La volée se clôt dès la troisième fléchette, trop vite pour qu'on ait vu sa
 * volée : tant qu'aucune n'est lancée, le panneau rejoue donc celle du joueur
 * précédent.
 */
function volleyPanel() {
  const replay = state.volleyDarts.length === 0 ? state.lastVolley : null
  const shown = replay ?? { playerName: activePlayer().name, graded: gradedVolley() }
  const live = replay === null
  const gain = shown.graded.reduce((sum, entry) => sum + entry.effect.gain, 0)
  const take = shown.graded.reduce((sum, entry) => sum + entry.effect.take, 0)

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live || !state.lastVolley ? 'Volée du tour' : `Volée de ${shown.playerName}`,
      ),
      gain > 0 || take > 0
        ? el(
            'p',
            { class: 'flex items-baseline gap-2 text-lg font-extrabold tabular-nums' },
            el('span', { class: gain > 0 ? 'text-dart-green' : 'text-ink-600' }, plus(gain)),
            el('span', { class: take > 0 ? 'text-dart-red' : 'text-ink-600' }, minus(take)),
          )
        : null,
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: SABLIER_DARTS }, (_, index) => slot(index, shown, live && index === thrown())),
    ),
    feedback(),
  )
}

/**
 * Une fléchette : la zone touchée, sa couleur, et son effet sur les réservoirs.
 * La case garde ses trois lignes même vide — le panneau ne saute pas sous le
 * doigt à mesure que les fléchettes tombent.
 */
function slot(index, shown, live) {
  const entry = shown?.graded[index] ?? null

  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-2 transition ${
        live ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
      }`,
    },
    el('p', { class: 'text-center text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    entry ? zoneLine(entry.dart) : pendingLine(live),
    entry ? effectLine(entry.effect) : pendingEffect(live),
  )
}

/** Le jet reçu : son libellé, et la couleur de sa zone sur la cible. */
function zoneLine(dart) {
  const color = dartColor(dart)

  return el(
    'div',
    { class: 'mt-1.5 flex items-center justify-center gap-1.5' },
    color
      ? swatch(color, 12)
      : el('span', { class: 'h-3 w-3 shrink-0 rounded-full border border-ink-700 bg-ink-800' }),
    el(
      'span',
      { class: `truncate text-xs font-bold ${color ? 'text-ink-200' : 'text-ink-500'}` },
      dartZoneLabel(dart),
    ),
  )
}

/** La case encore vide : le jet attendu, ou un tiret pour une volée rejouée. */
function pendingLine(live) {
  return el(
    'div',
    { class: 'mt-1.5 flex items-center justify-center gap-1.5' },
    el('span', { class: 'h-3 w-3 shrink-0 rounded-full border border-ink-700 bg-ink-800' }),
    el(
      'span',
      { class: `truncate text-xs font-bold ${live ? 'text-dart-amber' : 'text-ink-600'}` },
      live ? 'à jouer' : '—',
    ),
  )
}

/** Le compte d'une case vide, aligné sur celui des cases remplies. */
const pendingEffect = (live) =>
  el(
    'p',
    { class: `mt-1.5 text-center text-xs font-bold ${live ? 'text-dart-amber/60' : 'text-ink-700'}` },
    live ? '…' : '—',
  )

/** Ce que le jet rapporte au tireur, et ce qu'il prend à l'adversaire. */
function effectLine(effect) {
  if (effect.kind === 'none') {
    return el('p', { class: 'mt-1.5 text-center text-xs font-bold text-ink-500' }, 'aucun effet')
  }

  return el(
    'p',
    { class: 'mt-1.5 flex items-baseline justify-center gap-1.5 text-xs font-bold tabular-nums' },
    effect.gain > 0 ? el('span', { class: 'text-dart-green' }, plus(effect.gain)) : null,
    effect.take > 0 ? el('span', { class: 'text-dart-red' }, minus(effect.take)) : null,
  )
}

/**
 * Le verdict du tour. Le dernier jet lancé est raconté ; à l'ouverture d'une
 * volée, l'urgence passe d'abord — le raccourci qui conclut, la menace qui pèse
 * —, puis vient le résumé de la volée rejouée, et enfin le barème, dit une
 * fois, au tout premier tour.
 */
function feedback() {
  const thrower = activePlayer()
  const opponent = otherPlayer()

  if (thrown() > 0) {
    const entry = gradedVolley().at(-1)
    return feedbackRow(toneOf(entry.effect), storyOf(entry, thrower, opponent))
  }

  const urgent = urgentPrompt(thrower, opponent)
  if (urgent) return feedbackRow('hot', urgent)
  // L'adversaire de la volée rejouée, c'est le joueur qui vient d'entrer en
  // jeu : en duel, les deux joueurs se le partagent toujours.
  if (state.lastVolley) return feedbackRow('idle', volleySummary(state.lastVolley, thrower.name))

  return feedbackRow('idle', teachingLine(thrower))
}

/** Le ton du verdict : vert ce qui remplit, ambre ce qui vole, neutre le reste. */
const toneOf = (effect) => (effect.kind === 'green' ? 'good' : effect.kind === 'none' ? 'idle' : 'vol')

/** Le dernier jet, raconté avec les noms des deux joueurs. */
function storyOf(entry, thrower, opponent) {
  const label = dartZoneLabel(entry.dart)

  switch (entry.effect.kind) {
    case 'red':
      return `Anneau rouge (${label}) : ${plus(SABLIER_RED_GAIN)} pour ${thrower.name}, ${minus(SABLIER_RED_TAKE)} pour ${opponent.name}.`
    case 'green':
      return `Anneau vert (${label}) : ${plus(SABLIER_GREEN_GAIN)} pour ${thrower.name}.`
    case 'bull':
      return `${entry.dart.value === 50 ? 'Bullseye' : 'Bull extérieur'} : ${SABLIER_BULL_STEAL} points volés à ${opponent.name}.`
    default:
      return entry.dart.kind === 'miss'
        ? 'Manqué : rien ne bouge.'
        : `Portion ${COLORS[segmentColor(entry.dart.number)].portion} (${label}) : aucun effet, seuls les anneaux comptent.`
  }
}

/**
 * L'urgence du moment : le raccourci qui conclut s'il existe, ou la menace qui
 * pèse sur un réservoir. Rien d'imminent — le résumé ou le barème prendront la
 * place.
 */
function urgentPrompt(thrower, opponent) {
  const missing = SABLIER_GOAL - thrower.reservoir

  if (missing <= SABLIER_RED_GAIN) {
    return `À ${thrower.name} : un seul point manque — un anneau rouge conclut la partie.`
  }
  if (missing <= SABLIER_GREEN_GAIN) {
    return `À ${thrower.name} : ${missing} points manquent — un anneau vert conclut.`
  }
  if (opponent.reservoir <= SABLIER_BULL_STEAL) {
    return `À ${thrower.name} : le réservoir de ${opponent.name} est à ${opponent.reservoir} — un Bull le vide.`
  }

  return null
}

/** Le barème, dit une fois : au tout premier tour, quand rien d'autre ne parle. */
const teachingLine = (thrower) =>
  `À ${thrower.name} : anneaux rouges pour attaquer, verts pour remplir, Bull pour voler ${SABLIER_BULL_STEAL} points.`

/**
 * Le résumé d'une volée rejouée : ce qu'elle a gagné, ce qu'elle a volé au
 * réservoir d'en face. Le dernier jet de la volée s'est tu au changement de
 * tour — c'est cette ligne qui le raconte.
 */
function volleySummary(volley, opponentName) {
  const parts = []
  if (volley.gain > 0) parts.push(`${plus(volley.gain)} gagné${volley.gain > 1 ? 's' : ''}`)
  if (volley.take > 0) parts.push(`${volley.take} volé${volley.take > 1 ? 's' : ''} à ${opponentName}`)

  return `Volée de ${volley.playerName} : ${parts.join(', ') || 'rien n’a bougé'}.`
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

const padLocked = () => state.finished || thrown() >= SABLIER_DARTS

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
 * Touche d'un secteur. Le pavé porte les couleurs réelles de la cible : celle
 * de la portion en Simple — où rien ne marque —, celle de l'anneau en Double
 * et en Triple. En mode anneau, chaque touche annonce son barème, et celles qui
 * concluraient le duel sur-le-champ s'entourent d'ambre.
 *
 * Le multiplicateur est capturé au rendu : il est remis à 1 après chaque
 * fléchette, or le libellé annoncé doit décrire le jet réel.
 */
function numberKey(number, locked) {
  const factor = multiplier
  const ring = factor > 1
  const color = ring ? ringColor(number) : segmentColor(number)
  const effect = ring ? sablierEffect(sectorDart(number, factor)) : null
  const win = ring && !locked && sablierProjection(activePlayer(), otherPlayer(), sectorDart(number, factor)).win

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      'aria-label': `${number}${['', ' simple', ' double', ' triple'][factor]}, ${
        ring
          ? `anneau ${COLORS[color].label.toLowerCase()}, ${effectText(effect)}`
          : `portion ${COLORS[color].portion}, aucun effet`
      }${win ? ', conclut la partie' : ''}`,
      class: `relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${win ? ' ring-2 ring-inset ring-dart-amber' : ''}`,
      onClick: () => throwDart(sectorDart(number, factor)),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
    ring ? el('span', { class: 'text-[0.5625rem] leading-none font-bold' }, effectLabel(effect)) : null,
  )
}

/**
 * Touche du centre. Le Bull extérieur (25) est vert, le Bullseye (50) rouge :
 * tous deux volent leurs trois points à l'adversaire sans rien reverser au
 * tireur — c'est la seule fléchette qui conclut sans remplir son sablier.
 */
function bullKey(value, locked) {
  const color = value === 25 ? GREEN : RED
  const dart = bullDart(value)
  const win = !locked && sablierProjection(activePlayer(), otherPlayer(), dart).win

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 25 ? 'bull25' : 'bull50' },
      'aria-label': `${value === 25 ? 'Bull extérieur 25' : 'Bullseye 50'}, ${COLORS[color].label.toLowerCase()} : ${effectText(
        sablierEffect(dart),
      )}${win ? ', conclut la partie' : ''}`,
      class: `relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${win ? ' ring-2 ring-inset ring-dart-amber' : ''}`,
      onClick: () => throwDart(dart),
    },
    el('span', { class: 'text-lg leading-none font-extrabold tabular-nums' }, value === 25 ? '25' : 'Bull'),
    el('span', { class: 'text-[0.5625rem] leading-none font-bold opacity-80' }, `vole ${SABLIER_BULL_STEAL}`),
  )
}

/** Une touche conclurait-elle le duel maintenant ? C'est l'affordance du pavé. */
const anyWinningKey = () => {
  const thrower = activePlayer()
  const opponent = otherPlayer()
  const darts = [
    ...SEGMENTS.map((number) => sectorDart(number, multiplier)),
    bullDart(25),
    bullDart(50),
  ]

  return darts.some((dart) => sablierProjection(thrower, opponent, dart).win)
}

function padHint() {
  const base =
    multiplier > 1
      ? `Rouge : ${plus(SABLIER_RED_GAIN)}/${minus(SABLIER_RED_TAKE)} · Vert : ${plus(
          SABLIER_GREEN_GAIN,
        )} · Bull : vole ${SABLIER_BULL_STEAL} points.`
      : 'Les portions noires et blanches n’ont aucun effet : passez en Double ou Triple pour viser les anneaux.'

  return anyWinningKey() ? `${base} Le liseré ambre marque la fléchette qui conclut.` : base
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

function resultsView() {
  const winner = state.players[state.winnerIndex]
  const loser = state.players[1 - state.winnerIndex]

  return resultView({
    eyebrow: state.finish === 'goal' ? `Sablier plein — ${SABLIER_GOAL} points` : 'Réservoir vidé',
    headline: `${winner.name} gagne !`,
    subtitle:
      state.finish === 'goal'
        ? `${winner.name} atteint ${SABLIER_GOAL} points.`
        : `${loser.name} tombe à sec.`,
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Réservoir', `${player.reservoir} / ${SABLIER_GOAL}`],
            ['Points gagnés', gainsOf(player)],
            ['Points volés', theftsOf(player)],
            ['Anneaux rouges', player.reds],
            ['Anneaux verts', player.greens],
            ['Bulls', player.bulls],
            ['Fléchettes', player.darts],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      detailCard(),
    ],
  })
}

/** Détail des volées : les gains, les vols, et la couleur de chaque verdict. */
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
            player.volleys.map((volley, index) => volleyChip(volley, index)),
            // Aligne les lignes quand les joueurs n'ont pas joué le même nombre de volées.
            Array.from({ length: longest - player.volleys.length }, () =>
              el('span', { class: 'h-7 w-10 rounded-md bg-ink-850' }),
            ),
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      'Vert : points gagnés dans la volée. Rouge : points pris au réservoir d’en face.',
    ),
  )
}

/** Une volée, réduite à ses deux chiffres : ce qu'elle a donné, ce qu'elle a pris. */
function volleyChip(volley, index) {
  return el(
    'span',
    {
      class: `flex h-7 w-10 items-center justify-center gap-1 rounded-md text-xs font-bold tabular-nums ${
        volley.gain > 0 ? 'bg-dart-green/10' : 'bg-ink-800'
      }`,
      title: `Volée ${index + 1} · ${volley.gain} gagnés${
        volley.take > 0 ? `, ${volley.take} volés` : ''
      }`,
    },
    el('span', { class: volley.gain > 0 ? 'text-dart-green' : 'text-ink-500' }, plus(volley.gain)),
    volley.take > 0 ? el('span', { class: 'text-dart-red' }, minus(volley.take)) : null,
  )
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

function init() {
  const saved = load(KEY)
  if (saved?.players?.length === DUEL_PLAYERS && !saved.finished) {
    state = saved
    history = []
  }
  rerender()
}

init()
