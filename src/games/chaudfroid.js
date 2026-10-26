/**
 * Chaud & Froid.
 *
 * Le Bull est chaud, le reste de la cible se partage entre le tiède et le
 * froid :
 *
 * 1. Le Bull (25 ou 50) rapporte +3 points.
 * 2. Les chiffres 1 à 10 sont tièdes : +1 point.
 * 3. Les chiffres 11 à 20 sont froids : −1 point.
 * 4. Trois fléchettes par volée ; hors cible, rien ne bouge.
 * 5. Premier à 15 points.
 *
 * L'anneau ne change rien : c'est le numéro touché qui donne sa température —
 * un double 20 reste un 20, donc froid. Le pavé n'a donc qu'un mode : le numéro
 * atteint, et sa température avec lui.
 *
 * Disposition : le bandeau des joueurs, puis le score et sa course à 15, la
 * volée en trois cases — chaque fléchette y annonce sa température et son
 * compte —, puis le pavé rangé par température : les tièdes d'abord, les froids
 * ensuite, le centre à part.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  CHAUD_FROID_DARTS,
  CHAUD_FROID_POINTS,
  CHAUD_FROID_TARGET,
  CHAUD_FROID_WARM_MAX,
  CHAUD_FROID_ZONE_LABELS,
  bullDart,
  chaudFroidDartLabel,
  chaudFroidZone,
  gradeChaudFroidVolley,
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
  playerStrip,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'

const app = $('#app')
const KEY = STORAGE_KEYS.chaudFroid

/** Habillage des trois températures, et du jet hors cible. */
const ZONES = {
  hot: {
    label: CHAUD_FROID_ZONE_LABELS.hot,
    key: 'border-dart-red/60 bg-dart-red/10 text-dart-red',
    badge: 'bg-dart-red/15 text-dart-red',
    text: 'text-dart-red',
    icon: 'target',
  },
  warm: {
    label: CHAUD_FROID_ZONE_LABELS.warm,
    key: 'border-dart-amber/60 bg-dart-amber/10 text-dart-amber',
    badge: 'bg-dart-amber/15 text-dart-amber',
    text: 'text-dart-amber',
    icon: 'thermometer',
  },
  cold: {
    label: CHAUD_FROID_ZONE_LABELS.cold,
    key: 'border-dart-sky/60 bg-dart-sky/10 text-dart-sky',
    badge: 'bg-dart-sky/15 text-dart-sky',
    text: 'text-dart-sky',
    icon: 'thermometer',
  },
  miss: {
    label: CHAUD_FROID_ZONE_LABELS.miss,
    key: 'border-ink-700 bg-ink-850 text-ink-300',
    badge: 'bg-ink-800 text-ink-400',
    text: 'text-ink-400',
    icon: 'info',
  },
}

const WARM_NUMBERS = Array.from({ length: CHAUD_FROID_WARM_MAX }, (_, index) => index + 1)
const COLD_NUMBERS = Array.from({ length: 20 - CHAUD_FROID_WARM_MAX }, (_, index) => index + CHAUD_FROID_WARM_MAX + 1)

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

/** La volée en cours, évaluée : les points par fléchette et leur total. */
const currentVolley = () => gradeChaudFroidVolley(state.turnDarts)

/** « −1 » plutôt que « -1 » : le tiret d'un score négatif se lit mieux ainsi. */
const shown = (points) => (points < 0 ? `−${Math.abs(points)}` : String(points))

/** « +3 », « −1 », « 0 ». */
const signed = (points) => (points > 0 ? `+${points}` : shown(points))

const plucks = (points) => `${shown(points)} point${Math.abs(points) > 1 ? 's' : ''}`

/** Numéro de la volée d'un joueur : la prochaine à jouer. */
const turnOf = (player) => player.volleys.length + 1

function newGame(names) {
  state = {
    players: names.map((name, index) => ({
      id: `p${index}`,
      name,
      points: 0,
      darts: 0,
      bulls: 0,
      warms: 0,
      colds: 0,
      misses: 0,
      best: 0,
      volleys: [],
    })),
    activeIndex: 0,
    turnDarts: [],
    lastVolley: null,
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

/** Enregistre une fléchette. La troisième clôt automatiquement la volée. */
function throwDart(dart) {
  if (!state || state.finished || thrown() >= CHAUD_FROID_DARTS) return

  snapshot()
  state.turnDarts.push(dart)

  if (thrown() >= CHAUD_FROID_DARTS) endTurn()
  else {
    persist()
    rerender()
  }
}

/**
 * Clôt la volée : chaque fléchette a déjà sa température, le total — qui peut
 * être négatif — est acquis d'un coup. Le tour passe alors au joueur suivant,
 * ou la partie s'arrête si l'objectif est atteint.
 */
function endTurn() {
  if (!state || state.finished) return

  const player = activePlayer()
  const graded = currentVolley()

  player.points += graded.points
  player.darts += graded.thrown
  player.bulls += graded.graded.filter((entry) => entry.zone === 'hot').length
  player.warms += graded.graded.filter((entry) => entry.zone === 'warm').length
  player.colds += graded.graded.filter((entry) => entry.zone === 'cold').length
  player.misses += graded.graded.filter((entry) => entry.zone === 'miss').length
  if (graded.points > player.best) player.best = graded.points

  player.volleys.push({ points: graded.points, graded: graded.graded })
  state.lastVolley = {
    playerName: player.name,
    graded: graded.graded,
    points: graded.points,
  }

  state.turnDarts = []

  if (player.points >= CHAUD_FROID_TARGET) {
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

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  infoDialog({
    title: 'Chaud & Froid',
    subtitle: `Le Bull réchauffe, les grands chiffres refroidissent · premier à ${CHAUD_FROID_TARGET} points.`,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          `Le Bull, à 25 comme à 50, est la case chaude : +${CHAUD_FROID_POINTS.hot} points.`,
          `Les chiffres 1 à 10 sont tièdes : +${CHAUD_FROID_POINTS.warm} point chacun.`,
          `Les chiffres 11 à 20 sont froids : ${signed(CHAUD_FROID_POINTS.cold)} point chacun.`,
          'Une fléchette hors cible ne change rien.',
          `Trois fléchettes par volée. Le premier à ${CHAUD_FROID_TARGET} points gagne.`,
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
          'La température est celle du numéro touché : un double 20 reste un 20, donc froid. Le pavé n’a qu’un mode — le numéro atteint, et sa température avec lui.',
        ),
      ),
    ],
  })
}

/** Le barème, et les numéros que chaque température couvre. */
function scaleCard() {
  const rows = [
    ['hot', 'Bull (25 ou 50)', `${signed(CHAUD_FROID_POINTS.hot)} pts`],
    ['warm', 'Chiffres 1 à 10', `${signed(CHAUD_FROID_POINTS.warm)} pt`],
    ['cold', 'Chiffres 11 à 20', `${signed(CHAUD_FROID_POINTS.cold)} pt`],
    ['miss', 'Hors cible', '0 pt'],
  ]

  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    rows.map(([zone, label, value]) =>
      el(
        'div',
        { class: 'flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-850 px-3 py-2' },
        icon(ZONES[zone].icon, { size: 16, className: ZONES[zone].text }),
        el('span', { class: 'min-w-0 flex-1 truncate text-xs font-semibold text-ink-300' }, label),
        el('span', { class: `shrink-0 text-sm font-extrabold tabular-nums ${ZONES[zone].text}` }, value),
      ),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Vues                                                                */
/* ------------------------------------------------------------------ */

function setupView() {
  return createSetupScreen({
    title: 'Chaud & Froid',
    subtitle: 'Le Bull est chaud, les grands chiffres sont froids',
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
      title: 'Chaud & Froid',
      // Rappel permanent : le bandeau de joueurs défile hors écran.
      subtitle: `${player.name} · ${shown(player.points)}/${CHAUD_FROID_TARGET} pts`,
      onBack: requestLeave,
      actions: [
        iconButton('info', 'Règles du jeu', showRules),
        iconButton('refresh', 'Nouvelle partie', requestReset),
      ],
    }),
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-28' },
      playerStrip(state.players, state.activeIndex, (other) => `${shown(other.points)}/${CHAUD_FROID_TARGET}`, {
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

/** Le joueur, son score, sa course à 15 points, et ce que la volée projette. */
function statusPanel(player) {
  const live = currentVolley()
  const projected = player.points + live.points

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
          dartsDots(CHAUD_FROID_DARTS - thrown(), CHAUD_FROID_DARTS),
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
        el('p', { class: 'label-xs' }, `sur ${CHAUD_FROID_TARGET}`),
        el(
          'p',
          {
            class: `text-5xl leading-none font-extrabold tabular-nums ${
              player.points < 0 ? 'text-dart-red' : 'text-ink-100'
            }`,
          },
          shown(player.points),
        ),
        thrown() > 0
          ? el(
              'p',
              {
                class: `mt-1 text-xs font-bold tabular-nums ${
                  live.points > 0 ? 'text-dart-green' : live.points < 0 ? 'text-dart-red' : 'text-ink-500'
                }`,
              },
              `${signed(live.points)} → ${shown(projected)}`,
            )
          : null,
      ),
    ),
    scoreTrack(projected),
  )
}

/**
 * La course à l'objectif, du froid au chaud. Un score négatif ne remplit rien :
 * la partie ne recule pas, elle repart de zéro.
 */
function scoreTrack(score) {
  const ratio = Math.max(0, Math.min(1, score / CHAUD_FROID_TARGET))

  return el(
    'div',
    { class: 'mt-3' },
    el(
      'div',
      {
        class: 'h-2 overflow-hidden rounded-full bg-ink-800',
        role: 'img',
        'aria-label': `${shown(score)} points sur ${CHAUD_FROID_TARGET}`,
      },
      el('div', {
        class: 'h-full rounded-full bg-gradient-to-r from-dart-sky via-dart-amber to-dart-red transition-all',
        style: { width: `${ratio * 100}%` },
      }),
    ),
    el(
      'div',
      { class: 'mt-1 flex justify-between text-[0.625rem] font-semibold tabular-nums text-ink-500' },
      el('span', {}, '0'),
      el('span', {}, `Objectif ${CHAUD_FROID_TARGET}`),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* La volée                                                            */
/* ------------------------------------------------------------------ */

/**
 * La volée du tour : trois cases, une par fléchette. Chacune porte le jet reçu,
 * sa température et son compte. La volée se clôt à la troisième fléchette,
 * aussi le panneau rejoue-t-il celle du joueur précédent au tour suivant.
 */
function volleyPanel() {
  const live = thrown() > 0 || !state.lastVolley
  const shownVolley = live
    ? {
        playerName: activePlayer().name,
        graded: currentVolley().graded,
        points: currentVolley().points,
      }
    : state.lastVolley

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'mb-3 flex items-baseline justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live || !state.lastVolley ? 'Volée en cours' : `Volée de ${shownVolley.playerName}`,
      ),
      live && thrown() === 0
        ? null
        : el(
            'p',
            { class: `text-lg font-extrabold tabular-nums ${turnTone(shownVolley.points)}` },
            signed(shownVolley.points),
          ),
    ),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      Array.from({ length: CHAUD_FROID_DARTS }, (_, index) =>
        slot(index, shownVolley.graded[index] ?? null, live && index === thrown()),
      ),
    ),
    el(
      'div',
      { class: 'mt-3 flex items-center gap-2 rounded-xl bg-ink-850 px-3 py-2.5' },
      icon('thermometer', { size: 18, className: 'text-dart-red' }),
      el(
        'p',
        { class: 'min-w-0 flex-1 text-xs font-semibold text-ink-300' },
        `Bull +${CHAUD_FROID_POINTS.hot} · 1 à ${CHAUD_FROID_WARM_MAX} : +${CHAUD_FROID_POINTS.warm} · 11 à 20 : ${signed(CHAUD_FROID_POINTS.cold)}`,
      ),
    ),
  )
}

/** Une fléchette : le jet, sa température et son compte. */
function slot(index, entry, isNext) {
  const zone = entry ? entry.zone : null
  const style = zone ? ZONES[zone] : null

  return el(
    'div',
    {
      class: `rounded-xl border px-2 py-2 transition ${
        isNext ? 'border-dart-amber/60 bg-dart-amber/5' : 'border-ink-800 bg-ink-850'
      }`,
    },
    el('p', { class: 'text-center text-[0.625rem] font-semibold text-ink-500' }, `Fléchette ${index + 1}`),
    el(
      'p',
      {
        class: `mt-1.5 truncate text-center text-lg leading-none font-extrabold tabular-nums ${
          entry ? 'text-ink-100' : isNext ? 'text-dart-amber' : 'text-ink-600'
        }`,
      },
      entry ? chaudFroidDartLabel(entry.dart) : isNext ? 'à lancer' : '—',
    ),
    el(
      'p',
      { class: `mt-1 truncate text-center text-[0.625rem] font-semibold ${style ? style.text : 'text-ink-600'}` },
      entry ? style.label : '—',
    ),
    el(
      'p',
      {
        class: `mt-0.5 text-center text-xs font-bold tabular-nums ${
          entry ? style.text : isNext ? 'text-dart-amber/60' : 'text-ink-700'
        }`,
      },
      entry ? signed(entry.points) : isNext ? '…' : '—',
    ),
  )
}

/** Le ton du total d'une volée. */
const turnTone = (points) =>
  points > 0 ? 'text-dart-green' : points < 0 ? 'text-dart-red' : 'text-ink-500'

/* ------------------------------------------------------------------ */
/* Pavé                                                                */
/* ------------------------------------------------------------------ */

function keypad() {
  const locked = thrown() >= CHAUD_FROID_DARTS || state.finished

  return el(
    'section',
    { class: 'card flex flex-col gap-3 p-3' },
    temperatureGroup('warm', WARM_NUMBERS, locked),
    temperatureGroup('cold', COLD_NUMBERS, locked),
    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      el(
        'button',
        {
          type: 'button',
          disabled: locked,
          dataset: { action: 'miss' },
          class: `flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${ZONES.miss.key}`,
          onClick: () => throwDart(missDart()),
        },
        el('span', { class: 'text-lg leading-none font-bold' }, 'Manqué'),
        el('span', { class: 'text-[0.625rem] leading-none font-bold text-ink-500' }, 'hors cible'),
      ),
      bullKey(25, locked),
      bullKey(50, locked),
    ),
    el('p', { class: 'text-center text-xs text-ink-500' }, 'Touchez le numéro atteint. Le centre est toujours chaud.'),
  )
}

/** Une famille de températures : son intitulé, son barème, puis ses numéros. */
function temperatureGroup(zone, numbers, locked) {
  const style = ZONES[zone]

  return el(
    'div',
    {},
    el(
      'div',
      { class: 'mb-2 flex items-baseline justify-between gap-3' },
      el(
        'p',
        { class: 'text-xs font-semibold text-ink-300' },
        zone === 'warm'
          ? `Tièdes · ${numbers[0]} à ${numbers.at(-1)}`
          : `Froids · ${numbers[0]} à ${numbers.at(-1)}`,
      ),
      el('p', { class: `text-xs font-extrabold tabular-nums ${style.text}` }, `${signed(CHAUD_FROID_POINTS[zone])} pt`),
    ),
    el(
      'div',
      { class: 'grid grid-cols-5 gap-2' },
      numbers.map((number) => numberKey(number, locked)),
    ),
  )
}

/** Touche d'un numéro, teintée par sa température. */
function numberKey(number, locked) {
  const zone = chaudFroidZone(sectorDart(number))
  const style = ZONES[zone]

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number), zone },
      'aria-label': `${number}, ${style.label.toLowerCase()}, ${signed(CHAUD_FROID_POINTS[zone])} point`,
      class: `flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${style.key}`,
      onClick: () => throwDart(sectorDart(number)),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
    el('span', { class: 'text-[0.625rem] leading-none font-bold tabular-nums opacity-80' }, signed(CHAUD_FROID_POINTS[zone])),
  )
}

/** Le centre : les deux Bulls sont chauds, et rapportent autant. */
function bullKey(value, locked) {
  const style = ZONES.hot

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 50 ? 'bull50' : 'bull25' },
      'aria-label': `${value === 50 ? 'Bull 50' : 'Bull extérieur 25'}, chaud, ${signed(CHAUD_FROID_POINTS.hot)} points`,
      class: `flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${style.key}`,
      onClick: () => throwDart(bullDart(value)),
    },
    el('span', { class: 'text-lg leading-none font-bold' }, value === 50 ? 'Bull' : '25'),
    el('span', { class: 'text-[0.625rem] leading-none font-bold tabular-nums opacity-80' }, signed(CHAUD_FROID_POINTS.hot)),
  )
}

/* ------------------------------------------------------------------ */
/* Fin de partie                                                       */
/* ------------------------------------------------------------------ */

function resultsView() {
  const winner = state.players[state.winnerIndex]

  return resultView({
    eyebrow: `Premier à ${CHAUD_FROID_TARGET} points`,
    headline: `${winner.name} gagne !`,
    subtitle: `${plucks(winner.points)} · ${winner.volleys.length} volée${winner.volleys.length > 1 ? 's' : ''} · ${winner.darts} fléchette${winner.darts > 1 ? 's' : ''}`,
    onRestart: rematch,
    children: [
      ...state.players.map((player, index) =>
        statCard(
          player.name,
          [
            ['Score final', shown(player.points)],
            ['Volées jouées', player.volleys.length],
            ['Fléchettes lancées', player.darts],
            ['Bulls chauds', player.bulls],
            ['Numéros tièdes', player.warms],
            ['Numéros froids', player.colds],
            ['Hors cible', player.misses],
            ['Meilleure volée', plucks(player.best)],
          ],
          { highlight: index === state.winnerIndex },
        ),
      ),
      detailCard(),
    ],
  })
}

/** Détail des fléchettes : leur point, coloré par leur température. */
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
            player.volleys.flatMap((volley, volleyIndex) =>
              volley.graded.length > 0
                ? volley.graded.map((entry, dartIndex) =>
                    el(
                      'span',
                      {
                        class: `flex h-7 min-w-9 items-center justify-center rounded-md px-1 text-xs font-bold tabular-nums ${ZONES[entry.zone].badge}`,
                        title: `Volée ${volleyIndex + 1} · fléchette ${dartIndex + 1} · ${chaudFroidDartLabel(entry.dart)} · ${ZONES[entry.zone].label} · ${signed(entry.points)}`,
                      },
                      signed(entry.points),
                    ),
                  )
                : [],
            ),
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      `Rouge : Bull chaud (${signed(CHAUD_FROID_POINTS.hot)}). Ambre : tiède (${signed(CHAUD_FROID_POINTS.warm)}). Bleu : froid (${signed(CHAUD_FROID_POINTS.cold)}). Gris : hors cible.`,
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

function init() {
  const saved = load(KEY)
  if (saved?.players?.length && !saved.finished && Array.isArray(saved.turnDarts)) {
    state = saved
    history = []
  }
  rerender()
}

init()
