/** Règles d’Arc-en-Ciel, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import { ARC_COLORS, ARC_GOAL, BLACK, CREAM, arcNumbers } from '../lib/darts.js'
import { swatch } from './commun.js'

/** Habillage des deux couleurs de la légende. */
const COLORS = {
  [CREAM]: {
    title: 'Blancs',
    swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream',
  },
  [BLACK]: {
    title: 'Noirs',
    swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx',
  },
}

export function arcEnCielRules({ goal = ARC_GOAL } = {}) {
  return {
    title: 'Arc-en-Ciel',
    subtitle: `${goal} chiffres blancs et ${goal} chiffres noirs, tous différents.`,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          `Réunissez ${goal} chiffres blancs et ${goal} chiffres noirs, tous différents, sur la même feuille.`,
          'Touchez le chiffre atteint sur sa feuille : la case se coche. L’anneau ne change rien — c’est le numéro qui compte, et sa couleur avec lui.',
          'Un chiffre déjà coché, ou une couleur déjà complète, ne rapporte plus rien : la fléchette est perdue.',
          'Le Bull est un joker : le 25 valide un chiffre au choix, le Bullseye 50 en valide deux, dans une couleur ou dans les deux.',
          'Trois fléchettes par volée ; le premier à réunir ses deux couleurs gagne la partie.',
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-lime' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      colorLegend(),
    ],
  }
}

/** Les deux couleurs de la cible, et les chiffres que chacune couvre. */
function colorLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    ARC_COLORS.map((color) =>
      el(
        'div',
        { class: 'flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        swatch(COLORS[color].swatch, 16),
        el(
          'div',
          { class: 'min-w-0' },
          el('p', { class: 'text-xs font-bold text-ink-200' }, COLORS[color].title),
          el(
            'p',
            { class: 'mt-0.5 text-xs font-semibold tabular-nums text-ink-400' },
            arcNumbers(color).join(' · '),
          ),
        ),
      ),
    ),
  )
}
