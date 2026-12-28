/** Règles de L’Échiquier Bicolore, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  BLACK,
  CREAM,
  ECHIQUIER_BULL_STEAL,
  ECHIQUIER_COLORS,
  ECHIQUIER_DARTS,
  ECHIQUIER_ROUNDS,
  segmentsIn,
} from '../lib/darts.js'
import { swatch } from './commun.js'

/** Habillage des deux camps de la légende. */
const COLORS = {
  [BLACK]: { label: 'Noir', swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx' },
  [CREAM]: { label: 'Blanc', swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream' },
}

export function echiquierRules() {
  return {
    title: "L'Échiquier Bicolore",
    subtitle: `Duel en ${ECHIQUIER_ROUNDS} manches — tout ou rien.`,
    children: [colorLegend(), rulesList(), scaleCard()],
  }
}

/** Les deux camps, et les chiffres qu'ils couvrent sur la cible. */
function colorLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    ECHIQUIER_COLORS.map((color) =>
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        el(
          'div',
          { class: 'flex items-center gap-2' },
          swatch(COLORS[color].swatch, 16),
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

function rulesList() {
  return el(
    'ul',
    { class: 'flex flex-col gap-2 text-sm text-ink-300' },
    ...[
      'Chaque joueur choisit son camp : Noir ou Blanc. Le joueur 2 prend le camp opposé.',
      `La partie se joue en ${ECHIQUIER_ROUNDS} manches, une volée de ${ECHIQUIER_DARTS} fléchettes par joueur et par manche.`,
      'Pour marquer, toutes les fléchettes de la volée doivent tomber dans votre couleur. Chacune rapporte alors la valeur de son chiffre — l’anneau ne change rien.',
      'Une fléchette dans la couleur adverse donne sa valeur à l’adversaire, et vos autres fléchettes ne rapportent rien sur cette volée.',
      `Le Bull (25 ou 50) est neutre pour les points : il ne rapporte rien, mais il n’est pas dans votre couleur et casse donc la volée. En revanche, il retire ${ECHIQUIER_BULL_STEAL} fléchette à l’adversaire pour son prochain tour.`,
      'Un Bull ne descend jamais l’adversaire sous une fléchette : il joue toujours au moins un jet.',
      'Une fléchette hors cible casse la volée et ne rapporte rien.',
      `Après ${ECHIQUIER_ROUNDS} manches, le score le plus élevé l’emporte. En cas d’égalité, la partie est nulle.`,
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

/** Le barème, dit une fois : la volée propre, la couleur adverse, le Bull. */
function scaleCard() {
  const rows = [
    ['Volée 100 % dans sa couleur', 'somme des chiffres'],
    ['Fléchette dans la couleur adverse', 'sa valeur à l’adversaire'],
    ['Bull (25 ou 50)', `−${ECHIQUIER_BULL_STEAL} fléchette · volée cassée`],
    ['Hors cible', 'volée cassée'],
  ]

  return el(
    'div',
    { class: 'grid grid-cols-2 gap-2' },
    rows.map(([label, value]) =>
      el(
        'div',
        { class: 'flex flex-col justify-between gap-1 rounded-lg bg-ink-850 px-3 py-2' },
        el('span', { class: 'text-xs font-semibold text-ink-300' }, label),
        el('span', { class: 'text-xs font-bold tabular-nums text-ink-100' }, value),
      ),
    ),
  )
}
