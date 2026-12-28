/** Règles de L’Aimant Central, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import { AIMANT_POINTS, AIMANT_TARGET } from '../lib/darts.js'

export function aimantCentralRules() {
  return {
    title: 'L’Aimant Central',
    subtitle: `Un jeu de précision relative. Premier à ${AIMANT_TARGET} points.`,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Les chiffres inscrits sur le bord de la cible sont totalement ignorés.',
          'Chaque volée comporte trois fléchettes et chaque zone rapporte un nombre fixe de points.',
          `Le bull vert (25) rapporte ${AIMANT_POINTS.green} points et le bull rouge (50) en rapporte ${AIMANT_POINTS.red}.`,
          'Une fléchette hors cible ne rapporte rien.',
          `Le premier joueur à atteindre au moins ${AIMANT_TARGET} points remporte la partie.`,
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

/** Le barème des six zones, chiffres ignorés. */
function scaleLegend() {
  const rows = [
    ['Simple intérieur', AIMANT_POINTS.inner],
    ['Triple', AIMANT_POINTS.triple],
    ['Simple extérieur', AIMANT_POINTS.outer],
    ['Double', AIMANT_POINTS.double],
    ['Bull vert (25)', AIMANT_POINTS.green],
    ['Bull rouge (50)', AIMANT_POINTS.red],
  ]

  return el(
    'div',
    { class: 'grid grid-cols-2 gap-2' },
    rows.map(([label, value]) =>
      el(
        'div',
        { class: 'flex items-center justify-between gap-2 rounded-lg bg-ink-850 px-3 py-2' },
        el('span', { class: 'text-xs font-semibold text-ink-300' }, label),
        el('span', { class: 'shrink-0 text-sm font-extrabold tabular-nums text-dart-amber' }, `+${value}`),
      ),
    ),
  )
}
