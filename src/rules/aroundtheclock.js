/** Règles d’Around the Clock, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  CLOCK_MODES,
  CLOCK_MODE_INFO,
  CLOCK_ORDERS,
  CLOCK_ORDER_HINTS,
  CLOCK_ORDER_LABELS,
  CLOCK_SEGMENTS,
  CLOCK_SEGMENT_HINTS,
  CLOCK_SEGMENT_LABELS,
  clockMode,
  clockOrderLabel,
  clockSegmentLabel,
} from '../lib/darts.js'

/** Réglages de l'accueil, quand aucune partie n'est ouverte. */
const DEFAULTS = Object.freeze({ segment: 'single', mode: 'one', order: 'asc', bull: true })

const SCORE_MODES = CLOCK_MODES.filter((id) => CLOCK_MODE_INFO[id].kind === 'score')
const RACE_MODES = CLOCK_MODES.filter((id) => CLOCK_MODE_INFO[id].kind === 'race')

export function aroundTheClockRules({
  segment = DEFAULTS.segment,
  mode = DEFAULTS.mode,
  order = DEFAULTS.order,
  bull = DEFAULTS.bull,
} = {}) {
  const activeSegment = CLOCK_SEGMENTS.includes(segment) ? segment : DEFAULTS.segment
  const activeOrder = CLOCK_ORDERS.includes(order) ? order : DEFAULTS.order
  const info = clockMode(mode)
  const withBull = bull !== false

  return {
    title: 'Around the Clock',
    subtitle: `${clockSegmentLabel(activeSegment)} · ${info.label} · ${clockOrderLabel(activeOrder)}${withBull ? ' · Bull final' : ' · sans le Bull'}`,
    children: [
      segmentsCard(activeSegment),
      modesCard(info.id),
      tieBreakCard(),
      ordersCard(activeOrder, withBull),
      rulesList({ segment: activeSegment, info, withBull }),
    ],
  }
}

/** Les cinq segments, et lequel demande la partie en cours. */
function segmentsCard(segment) {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Segments visés'),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-1.5' },
      CLOCK_SEGMENTS.map((id) => row(id === segment, CLOCK_SEGMENT_LABELS[id], CLOCK_SEGMENT_HINTS[id])),
    ),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-500' },
      'Le Bull final, quand il est joué, accepte le Bull extérieur (25) comme le Bullseye (50), quel que soit le segment visé.',
    ),
  )
}

/** Les trois modes, en deux familles : au score, et la course au tour. */
function modesCard(mode) {
  return el(
    'div',
    { class: 'flex flex-col gap-3' },
    modesGroup('Au score — tout le monde fait le tour, le plus de hits gagne', SCORE_MODES, mode),
    modesGroup('Course — le premier à toucher toutes ses cibles gagne', RACE_MODES, mode),
  )
}

function modesGroup(title, modes, activeMode) {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'text-xs font-bold text-ink-300' }, title),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-1.5' },
      modes.map((id) => row(id === activeMode, CLOCK_MODE_INFO[id].label, CLOCK_MODE_INFO[id].hint)),
    ),
  )
}

/** L'égalité de hits et le départage au Bull. */
function tieBreakCard() {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Départage au Bull — égalité de hits'),
    el(
      'ul',
      { class: 'mt-2 flex flex-col gap-1.5 text-xs leading-relaxed text-ink-300' },
      ...[
        'Sur l’écran de fin, en cas d’égalité, le bouton « Jouer le Bull » propose de départager les joueurs à égalité.',
        'Chacun tire une fois au Bull par tour, dans l’ordre : HIT s’il a touché le Bull, MISS sinon.',
        'Un seul touche : il gagne. Plusieurs touchent : seuls ceux qui ont touché continuent. Aucun ne touche, ou tous touchent : tout le monde rejoue un tour.',
        'Le Bull extérieur (25) comme le Bullseye (50) comptent. Le départage se joue même si « Sans le Bull » a retiré la cible Bull du tour ; le vainqueur garde son total de hits.',
      ].map((rule) =>
        el(
          'li',
          { class: 'flex gap-2' },
          el('span', { class: 'text-dart-sky' }, '·'),
          el('span', {}, rule),
        ),
      ),
    ),
  )
}

/** Les cinq ordres, et le sort du Bull final. */
function ordersCard(order, withBull) {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Ordre des cibles'),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-1.5' },
      CLOCK_ORDERS.map((id) => row(id === order, CLOCK_ORDER_LABELS[id], CLOCK_ORDER_HINTS[id])),
    ),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-500' },
      withBull
        ? 'Le Bull final est toujours la dernière cible, quel que soit l’ordre choisi : après le dernier numéro, une 21e cible Bull s’ajoute.'
        : 'Sans le Bull : la partie s’arrête au dernier numéro de l’ordre, aucune cible Bull ne s’ajoute.',
    ),
  )
}

function row(active, label, hint) {
  return el(
    'div',
    {
      class: `flex flex-col gap-0.5 rounded-lg border px-2.5 py-1.5 ${
        active ? 'border-dart-amber/50 bg-dart-amber/10' : 'border-transparent'
      }`,
    },
    el(
      'p',
      { class: `text-xs font-bold ${active ? 'text-dart-amber' : 'text-ink-200'}` },
      active ? `${label} · cette partie` : label,
    ),
    el('p', { class: 'text-xs leading-relaxed text-ink-400' }, hint),
  )
}

function rulesList({ segment, info, withBull }) {
  const segmentHint = CLOCK_SEGMENT_HINTS[segment]
  const rules = [
    `Touchez les vingt numéros dans l’ordre choisi${withBull ? ', puis le Bull final' : ''}. Chaque cible se joue dans la zone ${clockSegmentLabel(segment)} : ${segmentHint.charAt(0).toLowerCase()}${segmentHint.slice(1)}`,
    `${info.label} : ${info.rule}`,
    info.kind === 'score'
      ? 'Tout le monde fait le tour complet, chacun son tour. Le joueur qui totalise le plus de hits gagne ; en cas d’égalité, on propose de jouer le Bull pour départager le vainqueur.'
      : 'Chacun son tour, une volée de 3 fléchettes : le premier à toucher toutes ses cibles gagne sur-le-champ, même au milieu de sa volée. Aucune égalité n’est possible dans ce mode.',
    '« 1 fléchette / cible » : chaque fléchette de la volée de 3 vise la cible suivante — HIT ou MISS fait avancer d’une cible, et une volée traverse 3 cibles avant de passer la main.',
    '« 3 fléchettes / cible » : quatre boutons — 1, 2, 3 ou MISS — un seul appui par tour, puis la main passe.',
    '« Jusqu’à toucher la cible » : une volée de 3 fléchettes, une fléchette par cible — HIT valide la cible et la fléchette suivante vise la suivante, MISS laisse le joueur sur la cible ; la main passe après les 3 fléchettes.',
    withBull
      ? 'Le Bull final accepte le Bull extérieur (25) comme le Bullseye (50), sans distinction de segment.'
      : 'Sans le Bull, aucune cible Bull n’est jouée : la partie s’arrête au dernier numéro.',
    'Ordre aléatoire : chaque joueur tire son propre ordre au lancement de la partie, et il reste figé jusqu’au bout.',
  ]

  return el(
    'ul',
    { class: 'flex flex-col gap-2 text-sm text-ink-300' },
    ...rules.map((rule) =>
      el(
        'li',
        { class: 'flex gap-2' },
        el('span', { class: 'text-dart-sky' }, '·'),
        el('span', {}, rule),
      ),
    ),
  )
}
