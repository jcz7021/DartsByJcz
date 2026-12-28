/** Règles du Juste Palier, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  PALIERS,
  PALIER_EXACT_POINTS,
  PALIER_NEAR_POINTS,
  PALIER_NEAR_TOLERANCE,
  PALIER_ROUNDS,
  palierLabel,
} from '../lib/darts.js'

export function justePalierRules() {
  return {
    title: 'Le Juste Palier',
    subtitle: 'Cinq manches, cinq fourchettes à atteindre en trois fléchettes.',
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2' },
        PALIERS.map((item) =>
          el(
            'li',
            {
              class: `flex items-center gap-3 rounded-xl border px-3 py-2 ${
                item.max === null ? 'border-dart-sky/40 bg-dart-sky/5' : 'border-ink-800 bg-ink-850'
              }`,
            },
            el('span', { class: 'label-xs w-14 shrink-0' }, `Manche ${item.round}`),
            el(
              'span',
              { class: 'flex-1 text-sm font-bold tabular-nums text-ink-100' },
              palierLabel(item),
            ),
            item.max === null
              ? el('span', { class: 'text-xs font-semibold text-dart-sky' }, 'sans limite')
              : null,
          ),
        ),
      ),
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Trois fléchettes par volée, une volée par manche et par joueur.',
          `Total pile dans le palier : ${PALIER_EXACT_POINTS} points.`,
          `À ${PALIER_NEAR_TOLERANCE} points ou moins du palier : ${PALIER_NEAR_POINTS} point de consolation.`,
          'Une fléchette manquée annule d’office le palier : la volée s’arrête là et ne rapporte aucun point, même si le total tombe juste.',
          'Le total ne redescend jamais : une volée trop forte est perdue. Lancez court pour la sécuriser.',
          `Le plus de points après les ${PALIER_ROUNDS} manches remporte la partie.`,
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-sky' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
    ],
  }
}
