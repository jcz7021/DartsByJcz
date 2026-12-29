/**
 * Conquête de cible.
 *
 * Les vingt segments de la cible, du 1 au 20, sont des territoires neutres.
 * Le premier joueur à toucher un territoire le conquiert : en Simple il reste
 * ouvert, en Double ou Triple il est verrouillé d'emblée. La distinction entre
 * les anneaux sépare la capture de la défense : Simple prend ou vole sans
 * protéger, Double et Triple prennent, volent et verrouillent dans le même
 * geste. Un territoire ouvert peut être volé par un adversaire qui le touche ;
 * un territoire verrouillé ne se reprend plus jusqu'à la fin de la partie. Le
 * propriétaire d'un territoire ouvert le verrouille aussi en le touchant en
 * Double ou Triple. Le Bull et les fléchettes hors cible n'ont aucun effet.
 *
 * Quand le vingtième et dernier territoire neutre est pris, la volée en cours
 * va à son terme — ses dernières fléchettes peuvent encore voler ou
 * verrouiller — puis la partie s'arrête. Chacun compte alors ses points de
 * territoire : en valeur faciale (le 18 vaut 18 pts, le 3 vaut 3 pts) ou en
 * 1 pt / 2 pts verrouillé, au choix au lancement. Le plus de points gagne ; à
 * égalité de points, le plus de territoires verrouillés départage, puis les
 * joueurs à égalité gagnent ensemble.
 *
 * Disposition : le bandeau des joueurs, le panneau du joueur actif (score
 * vivant, dernier jet), la volée en trois cases, puis la carte des territoires
 * qui sert de pavé. Chaque territoire porte le numéro, le nom de son
 * propriétaire et un cadenas s'il est verrouillé, teinté à la couleur de son
 * propriétaire ; Simple / Double / Triple se choisit au-dessus de la carte, et
 * les territoires que le jet choisi changerait s'encerclent d'ambre.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  CIBLE_DARTS,
  CIBLE_EFFECTS,
  CIBLE_SCORINGS,
  CIBLE_SCORING_INFO,
  CIBLE_TERRITORIES,
  applyCibleDart,
  cibleAllTaken,
  cibleBoard,
  cibleLockedCount,
  cibleNeutralCount,
  cibleOwnedCount,
  ciblePreview,
  cibleScore,
  cibleScoring,
  cibleStandings,
  cibleWinners,
  dartZoneLabel,
  isCibleDart,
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
import { cibleRules } from '../rules/conquetecible.js'

const app = $('#app')
const KEY = STORAGE_KEYS.conqueteCible

const MIN_PLAYERS = 2
const MAX_PLAYERS = 8

/** Réglages proposés par défaut au lancement. */
const DEFAULTS = Object.freeze({ scoring: 'face' })

/** Nom des anneaux, dans l'ordre du pavé. */
const RING_LABELS = ['Simple', 'Double', 'Triple']

/**
 * Une teinte par joueur : la carte des territoires s'y lit d'un coup d'œil.
 * `open` pour un territoire ouvert, `locked` (bordure pleine et fond plus
 * dense) pour un verrouillé — le cadenas s'y ajoute.
 */
const PLAYER_TONES = [
  {
    open: 'border-dart-sky/50 bg-dart-sky/10 text-dart-sky',
    locked: 'border-dart-sky bg-dart-sky/20 text-dart-sky',
  },
  {
    open: 'border-dart-pink/50 bg-dart-pink/10 text-dart-pink',
    locked: 'border-dart-pink bg-dart-pink/20 text-dart-pink',
  },
  {
    open: 'border-dart-lime/50 bg-dart-lime/10 text-dart-lime',
    locked: 'border-dart-lime bg-dart-lime/20 text-dart-lime',
  },
  {
    open: 'border-dart-violet/50 bg-dart-violet/10 text-dart-violet',
    locked: 'border-dart-violet bg-dart-violet/20 text-dart-violet',
  },
  {
    open: 'border-dart-orange/50 bg-dart-orange/10 text-dart-orange',
    locked: 'border-dart-orange bg-dart-orange/20 text-dart-orange',
  },
  {
    open: 'border-dart-teal/50 bg-dart-teal/10 text-dart-teal',
    locked: 'border-dart-teal bg-dart-teal/20 text-dart-teal',
  },
  {
    open: 'border-dart-green/50 bg-dart-green/10 text-dart-green',
    locked: 'border-dart-green bg-dart-green/20 text-dart-green',
  },
  {
    open: 'border-dart-cream/50 bg-dart-cream/10 text-dart-cream',
    locked: 'border-dart-cream bg-dart-cream/20 text-dart-cream',
  },
]

/** Habillage des verdicts : sauge pour une prise, laiton pour un verrou. */
const TONE = {
  good: { icon: 'check', text: 'text-dart-green', bg: 'bg-dart-green/15', slot: 'border-dart-green/45 bg-dart-green/5' },
  hot: { icon: 'lock', text: 'text-dart-amber', bg: 'bg-dart-amber/10', slot: 'border-dart-amber/50 bg-dart-amber/10' },
  idle: { icon: 'info', text: 'text-ink-300', bg: 'bg-ink-850', slot: 'border-ink-800 bg-ink-850' },
}

/** Ton de chaque effet : ce qui change le plateau se voit. */
const EFFECT_TONES = {
  miss: 'idle',
  capture: 'good',
  'capture-lock': 'hot',
  lock: 'hot',
  steal: 'good',
  'steal-lock': 'hot',
  owned: 'idle',
  protected: 'idle',
}

/** Mot court de chaque effet, dans une case de la volée. */
const EFFECT_TAGS = {
  miss: 'Sans effet',
  capture: 'Pris',
  'capture-lock': 'Pris + verrou',
  lock: 'Verrouillé',
  steal: 'Volé',
  'steal-lock': 'Volé + verrou',
  owned: 'Déjà à vous',
  protected: 'Sans effet',
}

/** Ce qu'annonce un jet sur un territoire, dans son libellé accessible. */
const PREVIEW_HINTS = {
  miss: 'sans effet',
  capture: 'prend le territoire, ouvert',
  'capture-lock': 'prend et verrouille',
  lock: 'verrouille',
  steal: 'vole le territoire, ouvert',
  'steal-lock': 'vole et verrouille',
  owned: 'sans effet, déjà à vous',
  protected: 'sans effet, verrouillé',
}

const MISS_TONE = 'border-dart-red/45 bg-dart-red/10 text-dart-red active:bg-dart-red/20'

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`
const ringLabel = (factor) => RING_LABELS[factor - 1] ?? 'Simple'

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
const scoringInfo = () => cibleScoring(state.scoring)
const scoreOf = (index) => cibleScore(state.territories, index, state.scoring)
const ownedOf = (index) => cibleOwnedCount(state.territories, index)
const lockedOf = (index) => cibleLockedCount(state.territories, index)
const toneOf = (index) => PLAYER_TONES[index % PLAYER_TONES.length]

function newGame(names, values = {}) {
  const scoring = CIBLE_SCORINGS.includes(values.scoring) ? values.scoring : DEFAULTS.scoring

  state = {
    scoring,
    players: names.slice(0, MAX_PLAYERS).map((name, index) => ({
      id: `p${index}`,
      name,
      darts: 0,
      misses: 0,
      taken: 0,
      stolen: 0,
      locked: 0,
    })),
    territories: cibleBoard(),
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

/** Compte pour le joueur ce que la fléchette vient de faire sur le plateau. */
function recordStats(player, effect) {
  if (effect === 'miss') player.misses += 1
  if (effect === 'capture' || effect === 'capture-lock') player.taken += 1
  if (effect === 'steal' || effect === 'steal-lock') player.stolen += 1
  if (effect === 'capture-lock' || effect === 'lock' || effect === 'steal-lock') player.locked += 1
}

/**
 * Enregistre une fléchette sur un segment 1 à 20 : elle prend, vole ou
 * verrouille selon l'état du territoire et l'anneau choisi. La troisième
 * fléchette clôt la volée ; la partie s'arrête à la fin de la volée qui suit
 * la prise du dernier territoire neutre.
 */
function throwDart(number, factor) {
  if (!state || state.finished) return
  if (state.volley.length >= CIBLE_DARTS) return

  const player = activePlayer()
  const dart = sectorDart(number, factor)
  const result = applyCibleDart(state.territories, state.activeIndex, dart)

  snapshot()
  state.territories = result.territories
  state.volley.push({ dart, effect: result.effect, number: result.number, victim: result.victim })
  player.darts += 1
  recordStats(player, result.effect)
  multiplier = 1

  if (state.volley.length >= CIBLE_DARTS) {
    settleVolley()
    return
  }
  persist()
  rerender()
}

/** Enregistre une fléchette manquée ou dans le Bull : sans effet sur le plateau. */
function throwMiss() {
  if (!state || state.finished) return
  if (state.volley.length >= CIBLE_DARTS) return

  const player = activePlayer()

  snapshot()
  state.volley.push({ dart: missDart(), effect: 'miss', number: null, victim: null })
  player.darts += 1
  player.misses += 1
  multiplier = 1

  if (state.volley.length >= CIBLE_DARTS) {
    settleVolley()
    return
  }
  persist()
  rerender()
}

/**
 * Clôt la volée, garde son récit, puis passe la main — ou termine la partie
 * si plus aucun territoire n'est neutre.
 */
function settleVolley() {
  const player = activePlayer()
  state.lastVolley = { playerName: player.name, entries: state.volley.slice() }
  state.volley = []
  multiplier = 1

  if (cibleAllTaken(state.territories)) {
    finishGame()
    return
  }
  state.activeIndex = (state.activeIndex + 1) % state.players.length
  persist()
  rerender()
}

/** Décompte final : le plus de points, départagé par les territoires verrouillés. */
function finishGame() {
  if (!state || state.finished) return
  const standings = cibleStandings(state.territories, state.players.length, state.scoring)
  const winners = cibleWinners(standings)
  state.finished = true
  state.winners = winners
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
    { scoring: state.scoring },
  )
}

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  infoDialog(cibleRules({ scoring: state?.scoring ?? DEFAULTS.scoring }))
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    id: 'conquetecible',
    title: 'Conquête de cible',
    subtitle: 'Prenez les territoires, verrouillez-les',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    options: [
      {
        key: 'scoring',
        label: 'Comptage final',
        value: DEFAULTS.scoring,
        choices: CIBLE_SCORINGS.map((id) => ({
          value: id,
          label: CIBLE_SCORING_INFO[id].label,
          hint: CIBLE_SCORING_INFO[id].hint,
        })),
      },
    ],
    onStart: (names, values) => newGame(names, { scoring: values.scoring }),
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
      title: 'Conquête de cible',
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
  const index = state.activeIndex
  return `${player.name} · ${ownedOf(index)}/${CIBLE_TERRITORIES.length} territoires · ${scoreOf(index)} pts`
}

function stripValue(player) {
  const index = state.players.indexOf(player)
  return String(scoreOf(index))
}

function stripSub(player) {
  const index = state.players.indexOf(player)
  return `${ownedOf(index)} terr. · ${lockedOf(index)} verr.`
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
        el('p', { class: 'label-xs' }, `À jouer · ${scoringInfo().label}`),
        el('p', { class: 'truncate text-xl font-bold text-ink-100' }, player.name),
        el('div', { class: 'mt-2' }, dartsDots(CIBLE_DARTS - state.volley.length)),
      ),
      el(
        'div',
        { class: 'shrink-0 text-right' },
        el('p', { class: 'label-xs' }, 'Points'),
        el(
          'p',
          { class: 'text-4xl leading-none font-extrabold tabular-nums text-ink-100' },
          String(scoreOf(index)),
        ),
        el(
          'p',
          { class: 'mt-1 text-xs font-semibold text-ink-400' },
          `${countLabel(ownedOf(index), 'territoire')} · ${countLabel(lockedOf(index), 'verrouillé')}`,
        ),
      ),
    ),
    last ? feedbackRow(EFFECT_TONES[last.effect] ?? 'idle', lastDartText(last)) : hintRow(),
  )
}

/** Le récit du dernier jet de la volée en cours. */
function lastDartText(entry) {
  const label = dartZoneLabel(entry.dart)
  const number = entry.number
  const victim = state.players[entry.victim]?.name ?? 'un adversaire'

  switch (entry.effect) {
    case 'capture':
      return `${label} : territoire ${number} pris, ouvert.`
    case 'capture-lock':
      return `${label} : territoire ${number} pris et verrouillé !`
    case 'lock':
      return `${label} : territoire ${number} verrouillé.`
    case 'steal':
      return `${label} : territoire ${number} volé à ${victim}.`
    case 'steal-lock':
      return `${label} : territoire ${number} volé à ${victim} et verrouillé !`
    case 'owned':
      return `${label} : territoire ${number} déjà à vous, sans effet.`
    case 'protected':
      return `${label} : territoire ${number} déjà verrouillé, sans effet.`
    default:
      return 'Manqué ou Bull : sans effet.'
  }
}

/** La consigne quand aucune fléchette n'est encore tombée dans la volée. */
function hintRow() {
  const neutral = cibleNeutralCount(state.territories)
  const text =
    neutral > 0
      ? `Encore ${countLabel(neutral, 'territoire')} neutre${neutral > 1 ? 's' : ''} — Double ou Triple sur un neutre le prend et le verrouille.`
      : 'Tous les territoires sont pris.'

  return feedbackRow('idle', text)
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
/* La volée                                                            */
/* ------------------------------------------------------------------ */

/** La volée en cours, ou celle du joueur précédent tant que la suivante n'a pas commencé. */
function volleyPanel() {
  const allTaken = cibleAllTaken(state.territories)
  const live = state.volley.length > 0 || !state.lastVolley
  const shown = live
    ? { playerName: activePlayer().name, entries: state.volley }
    : state.lastVolley
  const ending = live && allTaken
  const heading = live
    ? `${ending ? 'Dernière volée' : 'Volée en cours'} · ${shown.playerName}`
    : `Dernière volée · ${shown.playerName}`

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-2 flex items-center justify-between gap-3' },
      el('p', { class: 'label-xs' }, heading),
      live ? dartsDots(CIBLE_DARTS - shown.entries.length, CIBLE_DARTS) : null,
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: CIBLE_DARTS }, (_, index) => slot(index, shown, live)),
    ),
    ending
      ? el(
          'p',
          { class: 'mt-2 rounded-lg bg-dart-amber/10 px-3 py-1 text-center text-xs font-bold text-dart-amber' },
          'Tous les territoires sont pris : terminez cette volée, puis décompte final.',
        )
      : null,
  )
}

/** Une case de la volée : la fléchette tombée et ce qu'elle a fait. */
function slot(index, shown, live) {
  const entry = shown.entries[index] ?? null
  if (!entry) return emptySlot(index, live && index === shown.entries.length)

  const toneKey = EFFECT_TONES[entry.effect] ?? 'idle'
  const style = TONE[toneKey]

  return el(
    'div',
    { class: `rounded-xl border px-2 py-1.5 transition ${style.slot}` },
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
      EFFECT_TAGS[entry.effect] ?? EFFECT_TAGS.miss,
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

/* ------------------------------------------------------------------ */
/* Pavé : la carte des territoires                                     */
/* ------------------------------------------------------------------ */

function keypad() {
  const padLocked = state.finished || state.volley.length >= CIBLE_DARTS
  const nextSlot = Math.min(state.volley.length + 1, CIBLE_DARTS)
  const factor = multiplier

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-1.5 flex items-baseline justify-between gap-2' },
      el('p', { class: 'label-xs shrink-0' }, `Fléchette ${nextSlot} sur ${CIBLE_DARTS}`),
      el(
        'p',
        { class: 'hidden text-right text-xs font-semibold text-ink-400 min-[420px]:block' },
        `${ringLabel(factor)} · ${factor > 1 ? 'verrouille' : 'sans verrou'}`,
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
      CIBLE_TERRITORIES.map((number) => territoryKey(number, padLocked)),
    ),
    el(
      'button',
      {
        type: 'button',
        disabled: padLocked,
        dataset: { action: 'miss' },
        'aria-label': 'Manqué ou Bull — sans effet, 0 territoire',
        class: `mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border transition active:scale-[0.98] disabled:scale-100 disabled:opacity-25 ${MISS_TONE}`,
        onClick: throwMiss,
      },
      el('span', { class: 'text-xl leading-none font-extrabold' }, 'Manqué'),
      el('span', { class: 'text-xs font-bold opacity-80' }, 'ou Bull · sans effet'),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, padHint(factor)),
  )
}

function padHint(factor) {
  return factor > 1
    ? 'Double ou Triple : prend, vole et verrouille d’un seul jet — un verrouillé ne se reprend plus.'
    : 'Simple : prend un territoire neutre ou en vole un ouvert, sans le verrouiller.'
}

/**
 * Touche d'un territoire : son numéro, son propriétaire et son cadenas. Le
 * multiplicateur est capturé au rendu et remis à Simple après chaque jet.
 * Les touches que le jet choisi changerait s'encerclent d'ambre ; celles qui
 * resteraient sans effet — à soi en Simple — s'estompent.
 */
function territoryKey(number, padLocked) {
  const cell = state.territories[number - 1]
  const factor = multiplier
  const preview = ciblePreview(state.territories, state.activeIndex, number, factor)
  const changes = preview !== 'owned' && preview !== 'protected'
  const tone = cell.owner === null ? null : toneOf(cell.owner)
  const ownerName = cell.owner === null ? null : state.players[cell.owner].name

  const stateText =
    cell.owner === null
      ? 'neutre'
      : `à ${ownerName}, ${cell.locked ? 'verrouillé' : 'ouvert'}`
  const aria = `Territoire ${number} — ${stateText} · ${dartZoneLabel(sectorDart(number, factor))} : ${PREVIEW_HINTS[preview]}`

  const base =
    cell.owner === null
      ? 'border-ink-700 bg-ink-850 text-ink-200'
      : cell.locked
        ? tone.locked
        : tone.open
  const dim = !changes && !cell.locked && cell.owner !== null ? 'opacity-60' : ''

  return el(
    'button',
    {
      type: 'button',
      disabled: padLocked,
      dataset: {
        segment: String(number),
        owner: cell.owner === null ? 'none' : String(cell.owner),
        locked: cell.locked ? 'true' : 'false',
      },
      'aria-label': aria,
      class: `relative flex h-12 flex-col items-center justify-center rounded-xl border px-1 leading-none transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${base} ${
        changes ? 'ring-2 ring-inset ring-dart-amber/70' : ''
      } ${dim}`,
      onClick: () => throwDart(number, factor),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, String(number)),
    el(
      'span',
      {
        class: `mt-1 flex max-w-full items-center justify-center gap-0.5 text-[0.6875rem] leading-none font-bold ${
          cell.owner === null ? 'text-ink-500' : ''
        }`,
      },
      cell.owner === null ? 'Neutre' : el('span', { class: 'truncate' }, ownerName),
      cell.locked ? icon('lock', { size: 11 }) : null,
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

function resultsSubtitle(standings) {
  const top = standings[state.winners[0]]
  const tiedOnScore = standings.filter((entry) => entry.score === top.score)

  if (state.winners.length > 1) return `${top.score} pts · même score, mêmes verrouillés : victoire partagée`
  if (tiedOnScore.length > 1) return `${top.score} pts · départagé aux territoires verrouillés (${top.locked})`
  return `${top.score} pts · ${countLabel(top.owned, 'territoire')} dont ${countLabel(top.locked, 'verrouillé')}`
}

function resultsView() {
  const info = scoringInfo()
  const standings = cibleStandings(state.territories, state.players.length, state.scoring)

  return resultView({
    eyebrow: `Conquête terminée · ${info.label} · ${countLabel(state.players.length, 'joueur')}`,
    headline: headline(),
    subtitle: resultsSubtitle(standings),
    onRestart: rematch,
    children: state.players.map((player, index) => {
      const entry = standings[index]
      return statCard(
        player.name,
        [
          ['Score final', `${entry.score} pts`],
          ['Territoires', `${entry.owned}/${CIBLE_TERRITORIES.length}`],
          ['Verrouillés', entry.locked],
          ['Pris', player.taken],
          ['Volés', player.stolen],
          ['Fléchettes', player.darts],
        ],
        { highlight: state.winners.includes(index) },
      )
    }),
  })
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

function isPlayer(player) {
  if (!player || typeof player.name !== 'string') return false
  return ['darts', 'misses', 'taken', 'stolen', 'locked'].every((key) => Number.isFinite(player[key]))
}

/** Un territoire relu du stockage : propriétaire valide, cadenas cohérent. */
function isCell(cell, playerCount) {
  if (!cell || typeof cell !== 'object') return false
  const ownerOk =
    cell.owner === null ||
    (Number.isInteger(cell.owner) && cell.owner >= 0 && cell.owner < playerCount)
  if (!ownerOk || typeof cell.locked !== 'boolean') return false
  return !cell.locked || cell.owner !== null
}

/** Une fléchette enregistrée : une fléchette du jeu et un effet connu. */
function isEntry(entry, playerCount) {
  if (!entry || typeof entry !== 'object' || !isCibleDart(entry.dart)) return false
  if (!CIBLE_EFFECTS.includes(entry.effect)) return false
  const numberOk =
    entry.number === null ||
    (Number.isInteger(entry.number) && entry.number >= 1 && entry.number <= 20)
  const victimOk =
    entry.victim === null ||
    (Number.isInteger(entry.victim) && entry.victim >= 0 && entry.victim < playerCount)
  return numberOk && victimOk
}

function isVolley(volley, playerCount) {
  return (
    Array.isArray(volley) &&
    volley.length < CIBLE_DARTS &&
    volley.every((entry) => isEntry(entry, playerCount))
  )
}

function isLastVolley(last, playerCount) {
  if (last === null || last === undefined) return true
  if (!last || typeof last !== 'object' || typeof last.playerName !== 'string') return false
  if (!Array.isArray(last.entries)) return false
  return (
    last.entries.length >= 1 &&
    last.entries.length <= CIBLE_DARTS &&
    last.entries.every((entry) => isEntry(entry, playerCount))
  )
}

function init() {
  const saved = load(KEY)
  const playerCount = Array.isArray(saved?.players) ? saved.players.length : 0

  const valid =
    saved &&
    CIBLE_SCORINGS.includes(saved.scoring) &&
    Array.isArray(saved.players) &&
    saved.players.length >= MIN_PLAYERS &&
    saved.players.length <= MAX_PLAYERS &&
    saved.players.every(isPlayer) &&
    Array.isArray(saved.territories) &&
    saved.territories.length === CIBLE_TERRITORIES.length &&
    saved.territories.every((cell) => isCell(cell, playerCount)) &&
    !saved.finished &&
    Number.isInteger(saved.activeIndex) &&
    saved.activeIndex >= 0 &&
    saved.activeIndex < playerCount &&
    isVolley(saved.volley, playerCount) &&
    isLastVolley(saved.lastVolley, playerCount)

  if (valid) {
    state = saved
    history = []
  }
  rerender()
}

init()
