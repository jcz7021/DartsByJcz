/** Règles de Halve-It, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import { BLACK, CREAM, GREEN, RED, colorLabel } from '../lib/darts.js'

/** Habillage des quatre couleurs de la légende. */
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

const DEFAULT_SUBTITLE = 'Douze manches officielles, ou votre variante'

export function halveItRules({ subtitle = DEFAULT_SUBTITLE } = {}) {
  const rules = [
    'Chaque joueur lance trois fléchettes par manche, à tour de rôle : tout le monde joue la manche 1, puis la 2, et ainsi de suite.',
    'Une manche qui ne rapporte aucun point divise votre total par deux, arrondi au supérieur — 25 devient 13. Un joueur tombé à zéro y reste.',
    'Les manches à défi ne comptent que si les trois fléchettes satisfont la condition ; elles rapportent alors leur valeur faciale.',
    'L’ordre des fléchettes compte pour La Ligne, Les Haies et La Suite : la première est lancée où vous voulez, les suivantes doivent suivre.',
    'Le Bullseye (50) est un double, et le Bull extérieur (25) un vert : les deux comptent sur les manches à couleur.',
    'Les touches cerclées d’ambre sont celles qui marquent sur la manche en cours.',
  ]

  return {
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
  }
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
