/** Règles du Caméléon, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  BLACK,
  CAMELEON_JOKER_POINTS,
  CAMELEON_POSITION_POINTS,
  CAMELEON_SEQUENCE_BONUS,
  CAMELEON_TARGET,
  CREAM,
  segmentsIn,
} from '../lib/darts.js'
import { plucks, swatch } from './commun.js'

/** Habillage des deux couleurs de fond de la cible. */
const COLORS = {
  [BLACK]: {
    label: 'Noir',
    swatch: 'rounded-full border border-ink-500 bg-dart-onyx',
  },
  [CREAM]: {
    label: 'Blanc',
    swatch: 'rounded-full border border-ink-500/40 bg-dart-cream',
  },
}

export function cameleonRules({ target = CAMELEON_TARGET } = {}) {
  return {
    title: 'Le Caméléon',
    subtitle: `Tenez l’alternance noir / blanc en trois fléchettes, premier à ${target} points.`,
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
          `Le premier joueur à atteindre ${target} points remporte la partie.`,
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
  }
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
          swatch(COLORS[color].swatch, 14),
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
      ['Joker (anneau ou centre)', `+${CAMELEON_JOKER_POINTS} points, et la position est tenue`],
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
