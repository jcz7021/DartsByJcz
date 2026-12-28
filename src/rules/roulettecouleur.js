/** Règles de La Roulette-Couleur, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  BLACK,
  CREAM,
  GREEN,
  RED,
  ROULETTE_COLORS,
  ROULETTE_ROUNDS,
  segmentsIn,
} from '../lib/darts.js'
import { swatch } from './commun.js'

/** Habillage des quatre couleurs de la légende. */
const COLORS = {
  [BLACK]: {
    label: 'Noir',
    swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx',
    legend: 'Portions simples des dix numéros noirs',
  },
  [CREAM]: {
    label: 'Blanc',
    swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream',
    legend: 'Portions simples des dix numéros blancs',
  },
  [RED]: {
    label: 'Rouge',
    swatch: 'rounded-full border-4 border-dart-red bg-transparent',
    legend: 'Anneaux (doubles et triples) des numéros noirs, et bullseye',
  },
  [GREEN]: {
    label: 'Vert',
    swatch: 'rounded-full border-4 border-dart-green bg-transparent',
    legend: 'Anneaux des numéros blancs, et bull extérieur',
  },
}

export function rouletteCouleurRules({ rounds = ROULETTE_ROUNDS } = {}) {
  return {
    title: 'La Roulette-Couleur',
    subtitle: `Une couleur interdite par tour, ${rounds} tours chacun.`,
    children: [
      colorLegend(),
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Avant chaque tour, l’adversaire annonce une couleur interdite : à la main, ou tirée au sort par la roulette.',
          'Chaque fléchette tombée dans une autre couleur rapporte sa valeur faciale.',
          'Une fléchette dans la couleur interdite ne rapporte rien et coûte sa valeur : elle est soustraite du tour.',
          'Une fléchette hors cible n’a pas de couleur : elle ne coûte jamais rien.',
          `La partie se joue en ${rounds} tours par joueur, le score cumulé le plus élevé l’emporte.`,
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-red' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      adviceCard(),
    ],
  }
}

/** Les quatre couleurs, et ce qu'elles couvrent sur la cible. */
function colorLegend() {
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
          swatch(COLORS[color].swatch, 16),
          el('p', { class: 'text-xs font-bold text-ink-200' }, COLORS[color].label),
        ),
        el('p', { class: 'mt-1.5 text-xs font-semibold text-ink-400' }, COLORS[color].legend),
        segmentsOf(color),
      ),
    ),
  )
}

/** Les numéros d'une portion : les deux couleurs de fond, et elles seules. */
function segmentsOf(color) {
  if (color !== BLACK && color !== CREAM) return null

  return el(
    'p',
    { class: 'mt-0.5 text-xs font-semibold tabular-nums text-ink-500' },
    segmentsIn(color).join(' · '),
  )
}

/** Pourquoi une couleur est plus ou moins contraignante : le sel du jeu. */
function adviceCard() {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Le choix de l’adversaire'),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-300' },
      'Interdire le rouge ou le vert ne ferme que les anneaux : la cible reste ouverte à 90 %, mais le triple 20 devient interdit. Interdire le noir ou le blanc ferme la moitié des numéros — de grands ensembles faciles à viser, à condition de les distinguer d’un coup d’œil.',
    ),
  )
}
