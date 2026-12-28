/** Règles du Domino des Couleurs, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  BLACK,
  CREAM,
  DOMINO_DARTS,
  DOMINO_ROUNDS,
  DOMINO_TOUR_POINTS,
  DOMINO_TRANSITION_POINTS,
  GREEN,
  RED,
  ROULETTE_COLORS,
  segmentsIn,
} from '../lib/darts.js'
import { countLabel, swatch } from './commun.js'

/** Habillage des quatre couleurs de la légende. */
const COLORS = {
  [BLACK]: { label: 'Noir', swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx' },
  [CREAM]: { label: 'Blanc', swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream' },
  [RED]: { label: 'Rouge', swatch: 'rounded-full border-4 border-dart-red bg-transparent' },
  [GREEN]: { label: 'Vert', swatch: 'rounded-full border-4 border-dart-green bg-transparent' },
}

const plus = (value) => `+${value}`

export function dominoRules() {
  return {
    title: 'Le Domino des Couleurs',
    subtitle: `Un domino partagé : ${DOMINO_TRANSITION_POINTS} points par couleur différente, ${DOMINO_TOUR_POINTS} par tour complet.`,
    children: [rulesList(), scaleLegend(), colorLegend()],
  }
}

/** Les règles, dans l'ordre où elles se jouent. */
function rulesList() {
  return el(
    'ul',
    { class: 'flex flex-col gap-2 text-sm text-ink-300' },
    ...[
      'La première fléchette colorée ouvre la chaîne — n’importe où, et sans marquer : c’est un départ, pas une transition.',
      `Chaque fléchette suivante, de n’importe quel joueur, doit tomber sur une couleur différente de celle du secteur précédent : ${DOMINO_TRANSITION_POINTS} points.`,
      'Une fléchette sur la couleur précédente ne marque rien — et devient à son tour la couleur à éviter.',
      'Une fléchette hors cible n’a pas de couleur : la chaîne reste sur la précédente.',
      `Quand la chaîne a vu les quatre couleurs, la fléchette qui complète le tour rapporte ${DOMINO_TOUR_POINTS} points de plus, et le compte des couleurs repart à zéro.`,
      `${countLabel(DOMINO_ROUNDS, 'volée')} de ${DOMINO_DARTS} fléchettes par joueur, le score cumulé le plus élevé l’emporte.`,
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

/** Barème, ligne par ligne. */
function scaleLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-850 p-3' },
    [
      ['Transition réussie', `${plus(DOMINO_TRANSITION_POINTS)} points`],
      ['Couleur redoublée', 'aucun point'],
      ['Fléchette hors cible', 'la chaîne ne bouge pas'],
      ['Tour des quatre couleurs', `${plus(DOMINO_TOUR_POINTS)} points`],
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

/** Les quatre couleurs du plateau, et ce qu'elles couvrent sur la cible. */
function colorLegend() {
  const LEGENDS = {
    [BLACK]: 'Portions des numéros noirs, en simple',
    [CREAM]: 'Portions des numéros blancs, en simple',
    [RED]: 'Anneaux des numéros noirs (doubles et triples), et bullseye',
    [GREEN]: 'Anneaux des numéros blancs, et bull extérieur',
  }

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
          swatch(COLORS[color].swatch, 14),
          el('p', { class: 'text-xs font-bold text-ink-200' }, COLORS[color].label),
        ),
        el('p', { class: 'mt-1.5 text-xs font-semibold text-ink-400' }, LEGENDS[color]),
        color === BLACK || color === CREAM
          ? el(
              'p',
              { class: 'mt-0.5 text-xs font-semibold tabular-nums text-ink-500' },
              segmentsIn(color).join(' · '),
            )
          : null,
      ),
    ),
  )
}
