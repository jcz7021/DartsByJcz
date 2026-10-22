/**
 * Halve-It.
 *
 * Une suite de manches, chacune avec sa cible : un numéro, un anneau, une
 * couleur, ou l'un des six défis que la cible porte dans son pourtour. Chaque
 * joueur lance trois fléchettes par manche, à tour de rôle — tout le monde joue
 * la manche 1, puis la 2, et ainsi de suite. Une manche qui ne rapporte rien
 * divise le total par deux, arrondi au supérieur : c'est la règle du jeu, et
 * elle ne pardonne pas les manches vides.
 *
 * Deux façons de jouer. La version officielle, douze manches, tient dans
 * `HALVE_OFFICIAL`. La variante se compose à la main, manche par manche, dans
 * un catalogue de 98 cibles ; elle se nomme et se garde d'une partie à l'autre.
 *
 * Disposition du jeu, de haut en bas : le bandeau des joueurs avec leurs
 * totaux, la manche en cours avec ce qu'elle demande, la volée en trois cases
 * avec le verdict de chaque fléchette, puis le pavé. Les touches qui
 * marqueraient sur la cible du moment sont cerclées d'ambre — et sur un défi
 * qui réclame un jet précis, comme « La Ligne », seules s'allument celles qui
 * répondent à la question posée.
 *
 * Une manche « Points libres » échappe au pavé : on y tape le total de la volée
 * sur un clavier numérique, et zéro y est une manche perdue comme une autre.
 */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import {
  BLACK,
  CREAM,
  GREEN,
  HALVE_DARTS,
  HALVE_OFFICIAL,
  HALVE_ROUNDS_MAX,
  HALVE_SECTIONS,
  HALVE_TYPED_MAX,
  RED,
  SEGMENTS,
  applyHalveRound,
  bullDart,
  cleanTarget,
  colorLabel,
  dartZoneLabel,
  halveTargetHint,
  halveTargetId,
  halveTargetLabel,
  halveTargetLeads,
  halveTargetShort,
  missDart,
  normalizeVariant,
  ringColor,
  scheduleHalveRounds,
  scoreHalveRound,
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
  multiplierBar,
  playerStrip,
  resultView,
  statCard,
  topBar,
} from '../lib/ui.js'
import { createSetupScreen } from '../lib/setup.js'
import { fold } from '../data/games.js'

const app = $('#app')
const KEY = STORAGE_KEYS.halveIt
const VARIANTS = STORAGE_KEYS.halveVariants

/**
 * Habillage des quatre couleurs de la cible, et ce que chacune couvre. Les
 * portions noires ont besoin d'un liseré pour se détacher du fond sombre.
 */
const COLORS = {
  [BLACK]: {
    key: 'border-ink-600 bg-dart-onyx text-ink-100',
    coverage: 'les portions en simple des dix numéros noirs',
  },
  [CREAM]: {
    key: 'border-dart-cream bg-dart-cream text-ink-950',
    coverage: 'les portions en simple des dix numéros blancs',
  },
  [RED]: {
    key: 'border-dart-red/50 bg-dart-red/15 text-dart-red',
    coverage: 'les doubles et triples des numéros noirs, plus le Bullseye',
  },
  [GREEN]: {
    key: 'border-dart-green/50 bg-dart-green/15 text-dart-green',
    coverage: 'les doubles et triples des numéros blancs, plus le Bull extérieur',
  },
}

/** Le bullseye (50) est rouge, le bull extérieur (25) vert, comme leurs anneaux. */
const BULL_COLORS = { 25: GREEN, 50: RED }

/** Habillage des verdicts de manche. */
const TONE = {
  met: { text: 'text-dart-green', bg: 'bg-dart-green/15', icon: 'check' },
  pending: { text: 'text-ink-300', bg: 'bg-ink-850', icon: 'minus' },
  failed: { text: 'text-dart-red', bg: 'bg-dart-red/15', icon: 'close' },
}

let state = null
let history = []
let multiplier = 1

/* -- Composeur : état d'écran, jamais enregistré -- */

/** Index de la manche que le sélecteur remplace, `'new'` pour en ajouter une. */
let picking = null

/** La bibliothèque des variantes enregistrées est-elle ouverte ? */
let browsing = false

/* ------------------------------------------------------------------ */
/* Cycle de vie                                                        */
/* ------------------------------------------------------------------ */

function rerender() {
  const scroll = window.scrollY
  render(app, view())
  window.scrollTo(0, scroll)
}

function view() {
  if (!state) return setupView()
  if (state.phase === 'compose') return composeView()
  return state.finished ? resultsView() : gameView()
}

function persist() {
  if (state) save(KEY, state)
}

function snapshot() {
  history.push(JSON.stringify(state))
  if (history.length > 400) history.shift()
}

const activePlayer = () => state.players[state.activeIndex]
const thrown = () => state.turnDarts.length
const currentRound = () => state.schedule[state.roundIndex]

/** Le pavé est-il remplacé par le clavier d'une manche « Points libres » ? */
const isTyped = () => currentRound()?.target.kind === 'typed'

const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

/** Le libellé d'une manche, total exact compris. */
const roundLabel = (round) =>
  round.target.kind === 'exact'
    ? `${halveTargetLabel(round.target)} ${round.exact}`
    : halveTargetLabel(round.target)

/* ------------------------------------------------------------------ */
/* Entrée dans la partie                                               */
/* ------------------------------------------------------------------ */

const newPlayer = (name, index) => ({
  id: `p${index}`,
  name,
  total: 0,
  halvedCount: 0,
  best: 0,
  darts: 0,
  rounds: [],
})

function setupView() {
  return createSetupScreen({
    title: 'Halve-It',
    subtitle: 'Réussissez la manche, ou perdez-en la moitié',
    options: [
      {
        key: 'version',
        label: 'Version',
        value: 'official',
        choices: [
          { value: 'official', label: 'Officielle · 12 manches' },
          { value: 'custom', label: 'Ma variante' },
        ],
      },
    ],
    onStart: (names, values) => {
      if (values.version === 'custom') startCompose(names)
      else startGame(names, HALVE_OFFICIAL, { official: true, name: 'Version officielle' })
    },
    onBack: () => {
      window.location.href = '/index.html'
    },
  })
}

/** Ouvre le composeur, éventuellement sur une suite de manches déjà écrite. */
function startCompose(names, targets = []) {
  state = {
    phase: 'compose',
    official: false,
    variantName: 'Ma variante',
    targets,
    players: names.map(newPlayer),
    schedule: [],
    roundIndex: 0,
    activeIndex: 0,
    turnDarts: [],
    pendingPoints: null,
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

/**
 * Fige la suite de manches et lance la partie. Les totaux exacts sont tirés
 * ici, tous à la fois : la manche porte ensuite sa valeur, si bien que
 * l'annulation comme la reprise après rechargement retombent sur le même
 * nombre.
 */
function startGame(names, targets, { official = false, name = '' } = {}) {
  const players = names ?? state.players.map((player) => player.name)
  const variantName = name || state.variantName

  state = {
    phase: 'play',
    official,
    variantName,
    targets,
    players: players.map(newPlayer),
    schedule: scheduleHalveRounds(targets),
    roundIndex: 0,
    activeIndex: 0,
    turnDarts: [],
    pendingPoints: null,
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

/** Rejoue la même suite de manches — les totaux exacts sont tirés à nouveau. */
function rematch() {
  startGame(null, state.targets, { official: state.official, name: state.variantName })
}

function abandon() {
  state = null
  history = []
  multiplier = 1
  picking = null
  browsing = false
  remove(KEY)
  rerender()
}

function requestReset() {
  if (!state || state.finished) {
    abandon()
    return
  }
  confirmDialog({
    title: 'Quitter la partie ?',
    message: 'Le total et les manches jouées seront perdus.',
    confirmLabel: 'Quitter',
    tone: 'danger',
  }).then((confirmed) => {
    if (confirmed) abandon()
  })
}

function requestLeave() {
  if (!state) {
    window.location.href = '/index.html'
    return
  }
  confirmDialog({
    title: 'Quitter la partie en cours ?',
    message: 'Le total et les manches jouées seront perdus.',
    confirmLabel: 'Quitter',
    tone: 'danger',
  }).then((confirmed) => {
    if (!confirmed) return
    remove(KEY)
    window.location.href = '/index.html'
  })
}

/* ------------------------------------------------------------------ */
/* Le composeur de variante                                            */
/* ------------------------------------------------------------------ */

function composeView() {
  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Halve-It',
      subtitle: 'Votre variante · manche par manche',
      onBack: () => {
        if (!state.targets.length) {
          abandon()
          return
        }
        confirmDialog({
          title: 'Abandonner la composition ?',
          message: 'Votre variante en cours sera perdue.',
          confirmLabel: 'Abandonner',
          tone: 'danger',
        }).then((confirmed) => {
          if (confirmed) abandon()
        })
      },
      actions: [iconButton('info', 'Règles du jeu', showRules)],
    }),

    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-24' },
      variantNameCard(),
      roundsCard(),
      composeTools(),
      el('div', { class: 'flex-1' }),
    ),

    actionBar([
      el(
        'button',
        {
          type: 'button',
          class: 'btn btn-ghost h-14 flex-1 text-sm',
          disabled: state.targets.length >= HALVE_ROUNDS_MAX,
          onClick: () => openPicker('new'),
        },
        icon('plus', { size: 18 }),
        'Ajouter une manche',
      ),
      el(
        'button',
        {
          type: 'button',
          class: 'btn btn-primary btn-lg flex-1',
          disabled: !state.targets.length,
          onClick: () => startGame(null, state.targets, { name: state.variantName }),
        },
        icon('play', { size: 18 }),
        'Commencer',
      ),
    ]),

    picking === null ? null : pickerLayer(),
    browsing ? libraryLayer() : null,
  )
}

function variantNameCard() {
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, 'Nom de la variante'),
    el('input', {
      type: 'text',
      value: state.variantName,
      maxlength: 24,
      autocomplete: 'off',
      'aria-label': 'Nom de la variante',
      class:
        'mt-2 h-11 w-full rounded-lg border border-ink-700 bg-ink-850 px-3 text-base font-semibold text-ink-100 outline-none placeholder:text-ink-500 focus:border-dart-green',
      placeholder: 'Ma variante',
      onInput: (event) => {
        state.variantName = event.target.value
        persist()
      },
    }),
    el(
      'p',
      { class: 'mt-2 text-xs text-ink-500' },
      `${countLabel(state.targets.length, 'manche')} sur ${HALVE_ROUNDS_MAX} au maximum`,
    ),
  )
}

function roundsCard() {
  if (!state.targets.length) {
    return el(
      'section',
      { class: 'card p-5 text-center' },
      el('p', { class: 'text-sm font-semibold text-ink-200' }, 'Aucune manche pour l’instant'),
      el(
        'p',
        { class: 'mt-1 text-xs text-ink-400' },
        'Ajoutez votre première manche, ou partez de la version officielle et retouchez-la.',
      ),
    )
  }

  return el(
    'section',
    { class: 'card overflow-hidden' },
    el(
      'ul',
      { class: 'divide-y divide-ink-800' },
      state.targets.map((target, index) => roundRow(target, index)),
    ),
  )
}

function roundRow(target, index) {
  return el(
    'li',
    { class: 'flex items-center gap-1 p-3' },
    el(
      'span',
      {
        class:
          'flex h-9 w-7 shrink-0 items-center justify-center rounded-lg bg-ink-800 text-xs font-bold tabular-nums text-ink-400',
      },
      index + 1,
    ),
    el(
      'button',
      {
        type: 'button',
        class: 'min-w-0 flex-1 rounded-lg px-1 py-1 text-left active:bg-ink-850',
        'aria-label': `Manche ${index + 1} : ${halveTargetLabel(target)} — changer la cible`,
        onClick: () => openPicker(index),
      },
      el('span', { class: 'block truncate text-sm font-bold text-ink-100' }, halveTargetLabel(target)),
      el('span', { class: 'mt-0.5 block text-xs leading-snug text-ink-400' }, halveTargetHint(target)),
    ),
    moveButton(index, -1),
    moveButton(index, 1),
    el(
      'button',
      {
        type: 'button',
        class: 'btn-icon text-dart-red',
        'aria-label': `Retirer la manche ${index + 1}`,
        onClick: () => {
          state.targets.splice(index, 1)
          persist()
          rerender()
        },
      },
      icon('trash', { size: 18 }),
    ),
  )
}

/** La petite flèche qui remonte ou descend une manche dans la suite. */
function moveButton(index, step) {
  const destination = index + step
  const edge = destination < 0 || destination >= state.targets.length

  return el(
    'button',
    {
      type: 'button',
      class: 'btn-icon',
      disabled: edge,
      'aria-label': `${step < 0 ? 'Monter' : 'Descendre'} la manche ${index + 1}`,
      onClick: () => {
        const [moved] = state.targets.splice(index, 1)
        state.targets.splice(destination, 0, moved)
        persist()
        rerender()
      },
    },
    icon(step < 0 ? 'arrow' : 'arrow-down', { size: 16 }),
  )
}

/** Les raccourcis du composeur : garder, reprendre, tirer au sort, vider. */
function composeTools() {
  const tools = [
    ['check', 'Enregistrer', saveVariant],
    [
      'vault',
      'Charger',
      () => {
        browsing = true
        rerender()
      },
    ],
    [
      'target',
      'Officielle',
      () => {
        state.targets = HALVE_OFFICIAL.map(cleanTarget)
        persist()
        rerender()
      },
    ],
    [
      'roulette',
      'Au hasard',
      () => {
        const pool = HALVE_SECTIONS.flatMap((section) => section.targets)
        state.targets = Array.from({ length: HALVE_OFFICIAL.length }, () =>
          cleanTarget(pool[Math.floor(Math.random() * pool.length)]),
        )
        persist()
        rerender()
      },
    ],
    [
      'trash',
      'Tout effacer',
      () => {
        if (!state.targets.length) return
        confirmDialog({
          title: 'Effacer toutes les manches ?',
          message: 'La suite en cours sera vidée.',
          confirmLabel: 'Effacer',
          tone: 'danger',
        }).then((confirmed) => {
          if (!confirmed) return
          state.targets = []
          persist()
          rerender()
        })
      },
    ],
  ]

  return el(
    'div',
    { class: 'flex flex-wrap gap-2' },
    tools.map(([name, label, onClick]) =>
      el(
        'button',
        { type: 'button', class: 'btn btn-ghost h-11 px-3 text-xs', onClick },
        icon(name, { size: 16 }),
        label,
      ),
    ),
  )
}

/* -- Le sélecteur de cible -- */

function openPicker(index) {
  picking = index
  rerender()
}

/**
 * Choisit la cible visée par le sélecteur, et referme. Attention à l'index
 * zéro, qui est une manche comme une autre : c'est `typeof` qui distingue
 * « remplacer la manche 0 » de « en ajouter une ».
 */
function pickTarget(target) {
  const chosen = cleanTarget(target)
  if (!chosen) return

  if (typeof picking === 'number') state.targets[picking] = chosen
  else if (state.targets.length < HALVE_ROUNDS_MAX) state.targets.push(chosen)

  picking = null
  persist()
  rerender()
}

/**
 * La feuille de choix : les 98 cibles rangées en sections, avec une recherche
 * qui met de côté la casse et les accents. Seule la liste est re-rendue à la
 * frappe — le champ garde le curseur.
 */
function pickerLayer() {
  const list = el('div', { class: 'flex flex-col gap-4' })

  const search = el('input', {
    type: 'search',
    autocomplete: 'off',
    'aria-label': 'Chercher une cible',
    placeholder: 'Chercher — numéro, couleur, défi…',
    class:
      'h-12 w-full rounded-xl border border-ink-700 bg-ink-900 px-3 text-base text-ink-100 outline-none placeholder:text-ink-500 focus:border-dart-green',
    onInput: () => draw(),
  })

  function draw() {
    const query = fold(search.value)
    const sections = HALVE_SECTIONS.map((section) => ({
      title: section.title,
      targets: section.targets.filter((target) =>
        fold(`${halveTargetLabel(target)} ${halveTargetHint(target)}`).includes(query),
      ),
    })).filter((section) => section.targets.length)

    render(
      list,
      sections.length
        ? sections.map((section) =>
            el(
              'div',
              {},
              el('p', { class: 'label-xs px-1' }, section.title),
              el(
                'div',
                { class: 'mt-2 flex flex-col gap-2' },
                section.targets.map((target) =>
                  el(
                    'button',
                    {
                      type: 'button',
                      class:
                        'card flex w-full flex-col items-start gap-0.5 p-3 text-left transition active:scale-[0.99] active:border-dart-green/60',
                      dataset: { target: halveTargetId(target) },
                      onClick: () => pickTarget(target),
                    },
                    el('span', { class: 'text-sm font-bold text-ink-100' }, halveTargetLabel(target)),
                    el('span', { class: 'text-xs leading-snug text-ink-400' }, halveTargetHint(target)),
                  ),
                ),
              ),
            ),
          )
        : el('p', { class: 'py-8 text-center text-sm text-ink-400' }, 'Aucune cible ne correspond.'),
    )
  }

  const layer = el(
    'div',
    { class: 'fixed inset-0 z-50 flex flex-col bg-ink-950' },
    el(
      'header',
      { class: 'topbar' },
      el(
        'button',
        { type: 'button', class: 'btn-icon', 'aria-label': 'Fermer', onClick: closePicker },
        icon('close', { size: 22 }),
      ),
      el(
        'div',
        { class: 'min-w-0 flex-1' },
        el('h1', { class: 'truncate text-base font-bold text-ink-100' }, 'Choisir une manche'),
        el(
          'p',
          { class: 'truncate text-xs text-ink-400' },
          typeof picking === 'number' ? `Manche ${picking + 1}` : 'La manche s’ajoute à la fin',
        ),
      ),
    ),
    el(
      'main',
      { class: 'flex min-h-0 flex-1 flex-col gap-3 px-3 pt-3 pb-6' },
      search,
      el('div', { class: 'min-h-0 flex-1 overflow-y-auto' }, list),
    ),
  )

  draw()
  return layer
}

function closePicker() {
  picking = null
  rerender()
}

/* -- La bibliothèque des variantes -- */

const loadVariants = () => (load(VARIANTS, []) ?? []).map(normalizeVariant).filter(Boolean)

/** Range la composition courante sous son nom, en écrasant l'homonyme. */
function saveVariant() {
  const name = state.variantName.trim() || 'Ma variante'
  state.variantName = name

  const variants = loadVariants().filter((variant) => variant.name !== name)
  variants.push({ name, targets: state.targets.map(cleanTarget), updatedAt: Date.now() })
  save(VARIANTS, variants)

  if (browsing) browsing = false
  rerender()
}

function libraryLayer() {
  const variants = loadVariants()

  return el(
    'div',
    { class: 'fixed inset-0 z-50 flex flex-col bg-ink-950' },
    el(
      'header',
      { class: 'topbar' },
      el(
        'button',
        {
          type: 'button',
          class: 'btn-icon',
          'aria-label': 'Fermer',
          onClick: () => {
            browsing = false
            rerender()
          },
        },
        icon('close', { size: 22 }),
      ),
      el(
        'div',
        { class: 'min-w-0 flex-1' },
        el('h1', { class: 'truncate text-base font-bold text-ink-100' }, 'Mes variantes'),
        el(
          'p',
          { class: 'truncate text-xs text-ink-400' },
          `${countLabel(variants.length, 'variante')} enregistrée${variants.length > 1 ? 's' : ''}`,
        ),
      ),
    ),
    el(
      'main',
      { class: 'flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 pt-3 pb-6' },
      variants.length
        ? variants.map((variant) => libraryRow(variant))
        : el(
            'p',
            { class: 'py-8 text-center text-sm text-ink-400' },
            'Aucune variante enregistrée. Composez vos manches, nommez-les, puis touchez « Enregistrer ».',
          ),
    ),
  )
}

function libraryRow(variant) {
  return el(
    'div',
    { class: 'card flex items-center gap-2 p-3' },
    el(
      'button',
      {
        type: 'button',
        class: 'min-w-0 flex-1 py-1 text-left',
        onClick: () => {
          state.targets = variant.targets.map(cleanTarget)
          state.variantName = variant.name
          browsing = false
          persist()
          rerender()
        },
      },
      el('span', { class: 'block truncate text-sm font-bold text-ink-100' }, variant.name || 'Sans nom'),
      el(
        'span',
        { class: 'mt-0.5 block truncate text-xs text-ink-400' },
        `${countLabel(variant.targets.length, 'manche')} · ${variant.targets.map(halveTargetShort).join(' · ')}`,
      ),
    ),
    el(
      'button',
      {
        type: 'button',
        class: 'btn-icon text-dart-red',
        'aria-label': `Supprimer la variante ${variant.name}`,
        onClick: () => {
          save(
            VARIANTS,
            loadVariants().filter((candidate) => candidate.name !== variant.name),
          )
          rerender()
        },
      },
      icon('trash', { size: 18 }),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Déroulement d'une manche                                            */
/* ------------------------------------------------------------------ */

/**
 * Enregistre une fléchette. L'instantané est pris avant : la troisième
 * fléchette clôt la manche et fait passer au joueur suivant, si bien que
 * l'annulation doit défaire ce passage-là aussi.
 */
function throwDart(dart) {
  if (!state || state.phase !== 'play' || state.finished || isTyped()) return
  if (thrown() >= HALVE_DARTS) return

  snapshot()
  state.turnDarts.push(dart)
  multiplier = 1

  if (thrown() >= HALVE_DARTS) endVolley({ darts: state.turnDarts })
  else {
    persist()
    rerender()
  }
}

/** Tape un chiffre sur le clavier d'une manche « Points libres ». */
function typeDigit(digit) {
  if (!state || state.finished || !isTyped()) return

  const digits = (state.pendingPoints ?? '') + digit
  if (digits.length > 3 || Number(digits) > HALVE_TYPED_MAX) return

  state.pendingPoints = digits
  persist()
  rerender()
}

function eraseDigit() {
  if (state.pendingPoints === null) return
  state.pendingPoints = state.pendingPoints.slice(0, -1) || null
  persist()
  rerender()
}

function clearTyped() {
  state.pendingPoints = null
  persist()
  rerender()
}

/** Valide le nombre tapé : c'est la volée de la manche. */
function validateTyped() {
  const points = Number(state.pendingPoints ?? '')
  if (state.pendingPoints === null || Number.isNaN(points) || points > HALVE_TYPED_MAX) return

  snapshot()
  endVolley({ points })
}

/**
 * Clôt la volée : les points sont acquis — ou le total divisé par deux — puis
 * le tour passe au joueur suivant, et la manche suivante au dernier joueur.
 */
function endVolley(input) {
  const player = activePlayer()
  const round = currentRound()
  const result = scoreHalveRound(round, input)

  const before = player.total
  const { total, halved } = applyHalveRound(before, result.points)

  player.total = total
  if (halved) player.halvedCount += 1
  if (result.points > player.best) player.best = result.points
  player.darts += HALVE_DARTS
  player.rounds.push({ round: state.roundIndex, points: result.points, total, halved })

  state.lastVolley = {
    playerName: player.name,
    darts: input.darts ?? [],
    typed: input.points ?? null,
    points: result.points,
    status: result.status,
    halved,
    before,
    total,
    label: roundLabel(round),
  }

  state.turnDarts = []
  state.pendingPoints = null
  multiplier = 1

  advanceRound()
  persist()
  rerender()
}

/**
 * Passe au joueur suivant, puis à la manche suivante une fois le tour complet.
 * Surtout pas de `%` ici : recopié des autres jeux, il ferait tourner les
 * joueurs sans jamais avancer de manche.
 */
function advanceRound() {
  if (state.activeIndex < state.players.length - 1) {
    state.activeIndex += 1
    return
  }

  state.activeIndex = 0
  state.roundIndex += 1
  if (state.roundIndex >= state.schedule.length) finishGame()
}

function finishGame() {
  state.finished = true
  state.finishedAt = Date.now()
  state.lastVolley = null

  const best = Math.max(...state.players.map((player) => player.total))
  state.winners = state.players.filter((player) => player.total === best).map((player) => player.id)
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
/* Vue de jeu                                                          */
/* ------------------------------------------------------------------ */

function gameView() {
  return el(
    'div',
    { class: 'screen' },
    topBar({
      title: 'Halve-It',
      subtitle: `Manche ${state.roundIndex + 1} sur ${state.schedule.length} · ${state.variantName}`,
      onBack: requestLeave,
      actions: [
        iconButton('refresh', 'Nouvelle partie', requestReset),
        iconButton('info', 'Règles du jeu', showRules),
      ],
    }),

    el(
      'main',
      { class: 'flex flex-1 flex-col gap-3 px-3 pt-3 pb-24' },
      playerStrip(state.players, state.activeIndex, (player) => player.total, {
        subFor: (player) => countLabel(player.halvedCount, 'manche perdue'),
      }),
      roundPanel(),
      volleyPanel(),
      isTyped() ? typedPad() : keypad(),
    ),

    actionBar([
      el(
        'button',
        {
          type: 'button',
          class: 'btn btn-ghost btn-lg w-full text-sm',
          disabled: isTyped() ? state.pendingPoints === null : history.length === 0,
          onClick: isTyped() ? clearTyped : undo,
        },
        icon('undo', { size: 18 }),
        isTyped() ? 'Effacer la saisie' : 'Annuler la fléchette',
      ),
    ]),
  )
}

/** La manche du moment : ce qu'elle demande, et ce qu'elle rapporte. */
function roundPanel() {
  const round = currentRound()

  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, `Manche ${state.roundIndex + 1} sur ${state.schedule.length}`),
    el(
      'div',
      { class: 'mt-1 flex flex-wrap items-baseline gap-x-3' },
      el('h2', { class: 'text-2xl font-extrabold text-ink-100' }, halveTargetLabel(round.target)),
      round.target.kind === 'exact'
        ? el('span', { class: 'text-2xl font-extrabold tabular-nums text-dart-amber' }, round.exact)
        : null,
    ),
    el('p', { class: 'mt-1 text-xs leading-snug text-ink-400' }, halveTargetHint(round.target)),
  )
}

/** La volée en trois cases, avec le verdict de chaque fléchette. */
function volleyPanel() {
  const round = currentRound()
  const live = thrown() > 0
  const previous = state.lastVolley

  if (!live && !previous) {
    return el(
      'section',
      { class: 'card p-4' },
      el('p', { class: 'text-sm text-ink-400' }, `${activePlayer().name} ouvre la manche.`),
    )
  }

  const result = live ? scoreHalveRound(round, { darts: state.turnDarts }) : null
  const darts = live ? state.turnDarts : (previous.darts ?? [])

  return el(
    'section',
    { class: 'card p-4' },
    el(
      'div',
      { class: 'flex items-center justify-between gap-3' },
      el(
        'p',
        { class: 'label-xs' },
        live ? `${activePlayer().name} · volée en cours` : `${previous.playerName} · volée précédente`,
      ),
      live ? dartsDots(HALVE_DARTS - thrown()) : null,
    ),

    previous && !live && previous.typed !== null
      ? el(
          'p',
          { class: 'mt-3 text-center text-3xl font-extrabold tabular-nums text-ink-100' },
          previous.typed,
        )
      : el(
          'div',
          { class: 'mt-3 grid grid-cols-3 gap-2' },
          Array.from({ length: HALVE_DARTS }, (_, index) =>
            dartSlot(darts[index] ?? null, index, live, result?.graded[index]),
          ),
        ),

    el('div', { class: 'mt-3' }, live ? liveFeedback(round, result) : previousFeedback(previous)),
  )
}

function dartSlot(dart, index, live, entry) {
  const current = live && index === thrown()

  return el(
    'div',
    {
      class: `flex h-16 flex-col items-center justify-center gap-1 rounded-xl border text-sm font-bold ${
        current
          ? 'border-dart-amber bg-dart-amber/10 text-dart-amber'
          : dart
            ? 'border-ink-700 bg-ink-850 text-ink-200'
            : 'border-dashed border-ink-800 text-ink-600'
      }`,
    },
    el('span', { class: 'tabular-nums' }, dart ? dartZoneLabel(dart) : '—'),
    live && dart
      ? el(
          'span',
          { class: `text-[0.625rem] ${entry?.counted ? 'text-dart-green' : 'text-ink-500'}` },
          entry?.counted ? 'compte' : 'ne compte pas',
        )
      : null,
  )
}

function liveFeedback(round, result) {
  if (thrown() === 0) {
    return el('p', { class: 'text-sm text-ink-400' }, 'Touchez la zone atteinte ; « Manqué » pour une fléchette hors cible.')
  }

  if (result.status === 'met') return feedbackRow('met', `Manche réussie : ${result.points} points.`)
  if (result.status === 'failed') {
    return feedbackRow('failed', 'Manche perdue : le total sera divisé par deux.')
  }

  const left = HALVE_DARTS - thrown()
  return feedbackRow('pending', `${countLabel(left, 'fléchette')} restante${left > 1 ? 's' : ''}.`)
}

function previousFeedback(previous) {
  const text = previous.halved
    ? previous.before > 0
      ? `${previous.playerName} n’a rien marqué : ${previous.before} ÷ 2 = ${previous.total}`
      : `${previous.playerName} n’a rien marqué · total 0`
    : `${previous.playerName} a marqué ${previous.points} · total ${previous.total}`

  return feedbackRow(previous.halved ? 'failed' : 'met', text)
}

function feedbackRow(tone, text) {
  const style = TONE[tone] ?? TONE.pending

  return el(
    'div',
    { class: `flex items-center gap-2 rounded-xl px-3 py-2 ${style.bg}` },
    el('span', { class: style.text }, icon(style.icon, { size: 16 })),
    el('span', { class: `text-sm font-semibold ${style.text}` }, text),
  )
}

/* ------------------------------------------------------------------ */
/* Le pavé                                                             */
/* ------------------------------------------------------------------ */

function keypad() {
  const locked = state.finished || thrown() >= HALVE_DARTS
  const round = currentRound()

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
      SEGMENTS.map((number) => numberKey(number, locked, round)),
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
      bullKey(25, locked, round),
      bullKey(50, locked, round),
    ),
    el('p', { class: 'mt-2 text-center text-xs text-ink-500' }, padHint(round)),
  )
}

/**
 * Touche d'un secteur. Le pavé porte les couleurs réelles de la cible — la
 * portion en simple, l'anneau en double et en triple — et cercle d'ambre les
 * touches qui marqueraient sur la manche en cours.
 */
function numberKey(number, locked, round) {
  const factor = multiplier
  const color = factor > 1 ? ringColor(number) : segmentColor(number)
  const dart = sectorDart(number, factor)
  const leads = !locked && halveTargetLeads(round.target, state.turnDarts, dart)

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { segment: String(number) },
      'aria-label': `${number}${factor > 1 ? (factor === 2 ? ' double' : ' triple') : ''}, ${colorLabel(color)}${
        leads ? ' — compte sur cette manche' : ''
      }`,
      class: `relative flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${leads ? ' ring-2 ring-dart-amber ring-inset' : ''}`,
      onClick: () => throwDart(dart),
    },
    el('span', { class: 'text-xl leading-none font-extrabold tabular-nums' }, number),
    factor === 1 ? ringDot(ringColor(number)) : null,
  )
}

function bullKey(value, locked, round) {
  const color = BULL_COLORS[value]
  const dart = bullDart(value)
  const leads = !locked && halveTargetLeads(round.target, state.turnDarts, dart)

  return el(
    'button',
    {
      type: 'button',
      disabled: locked,
      dataset: { action: value === 25 ? 'bull25' : 'bull50' },
      'aria-label': `${value === 25 ? 'Bull extérieur 25' : 'Bullseye 50'}, ${colorLabel(color).toLowerCase()}${
        leads ? ' — compte sur cette manche' : ''
      }`,
      class: `flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 disabled:scale-100 disabled:opacity-25 ${
        COLORS[color].key
      }${leads ? ' ring-2 ring-dart-amber ring-inset' : ''}`,
      onClick: () => throwDart(dart),
    },
    el('span', { class: 'text-lg leading-none font-extrabold tabular-nums' }, value === 25 ? '25' : 'Bull'),
    el('span', { class: 'text-[0.5625rem] leading-none font-bold opacity-80' }, value === 25 ? 'vert' : 'rouge'),
  )
}

/** Pastille de la couleur d'anneau d'un numéro, dans le coin de sa touche. */
function ringDot(color) {
  return el('span', {
    'aria-hidden': 'true',
    class: `absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${color === RED ? 'bg-dart-red' : 'bg-dart-green'}`,
  })
}

/** Ce que la manche attend, dit sous le pavé. */
function padHint(round) {
  const index = thrown()

  if (index === 1 && round.target.kind === 'challenge' && round.target.id === 'line') {
    return 'Deuxième fléchette : le Bull, au centre de la cible.'
  }
  if (index === 2 && round.target.kind === 'challenge' && round.target.id === 'line') {
    return 'Troisième fléchette : le numéro opposé au premier jet.'
  }
  if (index === 0) return 'Les touches cerclées d’ambre marquent sur cette manche.'

  return 'Touchez la zone atteinte ; « Manqué » pour une fléchette hors cible.'
}

/* ------------------------------------------------------------------ */
/* Le clavier d'une manche « Points libres »                           */
/* ------------------------------------------------------------------ */

/**
 * Le total de la volée se tape ici, chiffre par chiffre, sur la disposition
 * d'une calculatrice. Zéro reste une valeur légitime : c'est une manche
 * perdue, comme trois fléchettes hors cible.
 */
function typedPad() {
  const written = state.pendingPoints
  const empty = written === null
  const value = Number(written ?? '')
  const valid = !empty && value <= HALVE_TYPED_MAX

  return el(
    'section',
    { class: 'card p-3' },
    el(
      'div',
      { class: 'mb-3 flex flex-col items-center gap-1', role: 'status' },
      el('p', { class: 'label-xs' }, 'Total de la volée'),
      el('p', { class: 'text-5xl font-extrabold tabular-nums text-ink-100' }, empty ? '—' : String(value)),
      el(
        'p',
        { class: `text-xs font-semibold ${!empty && value === 0 ? 'text-dart-red' : 'text-ink-500'}` },
        !empty && value === 0
          ? 'Zéro : votre total sera divisé par deux.'
          : 'De 0 à 180, trois fléchettes au maximum.',
      ),
    ),

    el(
      'div',
      { class: 'grid grid-cols-3 gap-2' },
      [7, 8, 9, 4, 5, 6, 1, 2, 3].map((digit) => typedKey(String(digit), () => typeDigit(String(digit)))),
      el(
        'button',
        { type: 'button', class: 'key', 'aria-label': 'Effacer un chiffre', onClick: eraseDigit },
        icon('back', { size: 22 }),
      ),
      typedKey('0', () => typeDigit('0')),
      el(
        'button',
        {
          type: 'button',
          class: 'key border-dart-green bg-dart-green text-ink-950 active:border-dart-green active:bg-dart-green/80',
          'aria-label': 'Valider le total de la volée',
          disabled: !valid,
          onClick: validateTyped,
        },
        icon('check', { size: 24 }),
      ),
    ),
  )
}

function typedKey(label, onClick) {
  return el('button', { type: 'button', class: 'key', 'aria-label': `Chiffre ${label}`, onClick }, label)
}

/* ------------------------------------------------------------------ */
/* Fin de partie                                                       */
/* ------------------------------------------------------------------ */

function resultsView() {
  const winners = state.players.filter((player) => state.winners.includes(player.id))
  const best = winners[0]?.total ?? 0

  return resultView({
    eyebrow: `${countLabel(state.schedule.length, 'manche')} jouée${state.schedule.length > 1 ? 's' : ''} · ${state.variantName}`,
    headline:
      winners.length > 1
        ? `Égalité : ${joinNames(winners.map((player) => player.name))}`
        : `${winners[0]?.name ?? '—'} gagne !`,
    subtitle: `${best} points`,
    onRestart: rematch,
    children: [
      ...state.players.map((player) =>
        statCard(
          player.name,
          [
            ['Total', player.total],
            [
              'Manches réussies',
              `${player.rounds.filter((round) => !round.halved).length} / ${state.schedule.length}`,
            ],
            ['Manches perdues', player.halvedCount],
            ['Meilleure manche', player.best],
            ['Fléchettes lancées', player.darts],
          ],
          { highlight: state.winners.includes(player.id) },
        ),
      ),
      roundsDetail(),
    ],
  })
}

/** Le tableau manche par manche : les points de chacun, moitié comprise. */
function roundsDetail() {
  return el(
    'section',
    { class: 'card p-4' },
    el('p', { class: 'label-xs' }, 'Manche par manche'),
    el(
      'ul',
      { class: 'mt-3 flex flex-col gap-3' },
      state.players.map((player) =>
        el(
          'li',
          {},
          el(
            'div',
            { class: 'flex items-baseline justify-between gap-2' },
            el('span', { class: 'min-w-0 truncate text-sm font-semibold text-ink-300' }, player.name),
            el('span', { class: 'text-xs font-bold tabular-nums text-ink-400' }, player.total),
          ),
          el(
            'div',
            { class: 'mt-1.5 flex flex-wrap gap-1' },
            state.schedule.map((round, index) => {
              const played = player.rounds[index]
              const tone = played?.halved ? TONE.failed : TONE.met

              return el(
                'span',
                {
                  class: `flex h-7 min-w-9 items-center justify-center rounded-md px-1.5 text-xs font-bold tabular-nums ${
                    played ? `${tone.bg} ${tone.text}` : 'bg-ink-800 text-ink-600'
                  }`,
                  title: `${roundLabel(round)} · ${played ? `${played.points} points` : 'à jouer'}${
                    played?.halved ? ' (total divisé par deux)' : ''
                  }`,
                },
                played ? (played.halved ? `½ ${played.points}` : played.points) : '·',
              )
            }),
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-3 text-xs text-ink-500' },
      'Les manches perdues portent « ½ » : le total du joueur y a été divisé par deux.',
    ),
  )
}

/** « A », « A et B », « A, B et C ». */
function joinNames(names) {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} et ${names.at(-1)}`
}

/* ------------------------------------------------------------------ */
/* Règles                                                              */
/* ------------------------------------------------------------------ */

function showRules() {
  const rules = [
    'Chaque joueur lance trois fléchettes par manche, à tour de rôle : tout le monde joue la manche 1, puis la 2, et ainsi de suite.',
    'Une manche qui ne rapporte aucun point divise votre total par deux, arrondi au supérieur — 25 devient 13. Un joueur tombé à zéro y reste.',
    'Les manches à défi ne comptent que si les trois fléchettes satisfont la condition ; elles rapportent alors leur valeur faciale.',
    'L’ordre des fléchettes compte pour La Ligne, Les Haies et La Suite : la première est lancée où vous voulez, les suivantes doivent suivre.',
    'Le Bullseye (50) est un double, et le Bull extérieur (25) un vert : les deux comptent sur les manches à couleur.',
    'Les touches cerclées d’ambre sont celles qui marquent sur la manche en cours.',
  ]

  const subtitle = state?.phase === 'play'
    ? `Manche ${state.roundIndex + 1} sur ${state.schedule.length} · ${state.variantName}`
    : 'Douze manches officielles, ou votre variante'

  infoDialog({
    title: 'Halve-It',
    subtitle,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...rules.map((rule) =>
          el('li', { class: 'flex gap-2' }, el('span', { class: 'text-dart-green' }, '·'), el('span', {}, rule)),
        ),
      ),
      colorLegend(),
    ],
  })
}

/** Les quatre couleurs de la cible, et ce que chacune couvre. */
function colorLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    [RED, GREEN, CREAM, BLACK].map((color) =>
      el(
        'div',
        { class: 'flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        el('span', {
          'aria-hidden': 'true',
          class: `inline-block h-4 w-4 shrink-0 rounded-md border-2 ${COLORS[color].key}`,
        }),
        el(
          'div',
          { class: 'min-w-0' },
          el('p', { class: 'text-xs font-bold text-ink-200' }, colorLabel(color)),
          el('p', { class: 'mt-0.5 text-xs font-semibold text-ink-400' }, COLORS[color].coverage),
        ),
      ),
    ),
  )
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

function init() {
  const saved = load(KEY)
  if (saved?.players?.length && !saved.finished) {
    state = saved
    history = []
    multiplier = 1
  }
  rerender()
}

init()
