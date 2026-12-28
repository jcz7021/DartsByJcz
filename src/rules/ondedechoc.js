/** Règles de L’Onde de Choc, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import { ONDE_MULTIPLIER, ONDE_TARGET } from '../lib/darts.js'

export function ondeDeChocRules({ target = ONDE_TARGET } = {}) {
  return {
    title: 'L’Onde de Choc',
    subtitle: `Le Bull ouvre l’onde, les deux fléchettes suivantes valent double. Premier à ${target} points.`,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'La première fléchette de chaque volée doit obligatoirement viser le Bull.',
          'Si elle touche le Bull — extérieur (25) ou Bullseye (50) —, elle crée une onde de choc : les deux fléchettes suivantes valent le double de leur valeur faciale.',
          'Si elle rate le Bull, les deux fléchettes suivantes ne marquent que leurs points normaux.',
          'La première fléchette compte toujours sa valeur faciale : elle propulse le score, elle n’en profite jamais.',
          `Le premier joueur à atteindre ${target} points remporte la partie.`,
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-violet' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      scaleLegend(),
    ],
  }
}

/** Barème, ligne par ligne : de quoi lever tout doute sur le Bull en tête. */
function scaleLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-850 p-3' },
    [
      ['Première fléchette au Bull (25 ou 50)', 'Valeur faciale, et l’onde s’ouvre'],
      ['Fléchettes 2 et 3 sous l’onde', `×${ONDE_MULTIPLIER}`],
      ['Première fléchette hors du Bull', 'Les deux suivantes comptent normalement'],
      ['Volée parfaite', `Bull 50 + T20 + T20 = ${50 + 60 * ONDE_MULTIPLIER * 2}`],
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
