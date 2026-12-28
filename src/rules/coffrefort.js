/** Règles du Coffre-Fort, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  ANY_ORDER,
  BLACK,
  CREAM,
  GREEN,
  IN_ORDER,
  RED,
  ROULETTE_COLORS,
  colorLabel,
} from '../lib/darts.js'
import { countLabel, swatch } from './commun.js'

/** Habillage des quatre couleurs de la légende. */
const COLORS = {
  [BLACK]: {
    swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx',
    legend: 'Les portions simples des dix numéros noirs, et elles seules.',
  },
  [CREAM]: {
    swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream',
    legend: 'Les portions simples des dix numéros blancs, et elles seules.',
  },
  [RED]: {
    swatch: 'rounded-full border-4 border-dart-red bg-transparent',
    legend: 'Les doubles et triples des numéros noirs, plus le Bullseye 50.',
  },
  [GREEN]: {
    swatch: 'rounded-full border-4 border-dart-green bg-transparent',
    legend: 'Les doubles et triples des numéros blancs, plus le Bull extérieur 25.',
  },
}

/**
 * @param {object} [options]
 * @param {number|null} [options.locks] nombre de serrures ; null pendant la composition
 * @param {string} [options.ordered] IN_ORDER ou ANY_ORDER
 */
export function coffreFortRules({ locks = null, ordered = IN_ORDER } = {}) {
  const subtitle =
    locks === null
      ? 'Composez le code, puis ouvrez-le le premier.'
      : `${countLabel(locks, 'serrure')} · ${ordered === IN_ORDER ? 'dans l’ordre' : 'en désordre'}`

  return {
    title: 'Le Coffre-Fort',
    subtitle,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Le code se compose à la main avant la partie : de trois à dix serrures, chacune une couleur ou un jet précis.',
          'Une serrure de couleur s’ouvre avec n’importe quelle zone de cette couleur ; une serrure de jet exige le secteur et l’anneau exacts.',
          'Chaque joueur dispose de trois fléchettes par volée, et garde sa progression d’une volée à l’autre.',
          ordered === ANY_ORDER
            ? 'Les serrures s’ouvrent dans n’importe quel ordre ; le jet qui vise exactement une serrure l’emporte sur la couleur où il est tombé.'
            : 'Les serrures s’ouvrent dans l’ordre de la combinaison : une fléchette ne peut ouvrir que la première serrure fermée.',
          'Le premier à ouvrir toutes ses serrures ouvre le coffre.',
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-green' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      colorLegend(),
    ],
  }
}

/** Les quatre couleurs de la cible, et ce que chacune couvre. */
function colorLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    ROULETTE_COLORS.map((color) =>
      el(
        'div',
        { class: 'flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        swatch(COLORS[color].swatch, 16),
        el(
          'div',
          { class: 'min-w-0' },
          el('p', { class: 'text-xs font-bold text-ink-200' }, colorLabel(color)),
          el('p', { class: 'mt-0.5 text-xs font-semibold text-ink-400' }, COLORS[color].legend),
        ),
      ),
    ),
  )
}
