/** Règles de Noir ou Blanc, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  BLACK,
  CREAM,
  NOIR_BLANC_COLOR_POINTS,
  NOIR_BLANC_COLORS,
  NOIR_BLANC_DARTS,
  NOIR_BLANC_NUMBER_POINTS,
  NOIR_BLANC_PENALTY,
  NOIR_BLANC_TARGET,
  noirBlancNumbers,
} from '../lib/darts.js'
import { signed, swatch } from './commun.js'

/** Habillage des deux couleurs de la légende. */
const COLORS = {
  [BLACK]: { label: 'Noir', swatch: 'rounded-full border-2 border-ink-500 bg-dart-onyx' },
  [CREAM]: { label: 'Blanc', swatch: 'rounded-full border-2 border-ink-500/40 bg-dart-cream' },
}

export function noirOuBlancRules({ target = NOIR_BLANC_TARGET } = {}) {
  return {
    title: 'Noir ou Blanc',
    subtitle: `Misez sur la couleur avant de lancer · premier à ${target} points.`,
    children: [
      colorLegend(),
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Avant chaque fléchette, le joueur annonce « noir » ou « blanc ».',
          `Il lance ${NOIR_BLANC_DARTS} fléchettes par volée, sur des chiffres de 1 à 20.`,
          `Elle tombe dans la couleur annoncée : +${NOIR_BLANC_COLOR_POINTS} point. Dans l’autre couleur : ${signed(NOIR_BLANC_PENALTY)} point.`,
          `Elle rate la cible ou tombe dans le Bull (25 ou 50), qui n’a ni noir ni blanc : ${signed(NOIR_BLANC_PENALTY)} point, comme une couleur manquée.`,
          `Variante : annoncez aussi un chiffre de cette couleur. Touché, il rapporte ${NOIR_BLANC_NUMBER_POINTS} points ; un autre chiffre de la couleur en rapporte toujours ${NOIR_BLANC_COLOR_POINTS}.`,
          `Le premier à ${target} points gagne, même au milieu d’une volée.`,
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-red' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      scaleCard(),
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
        el('p', { class: 'label-xs' }, 'L’anneau ne compte pas'),
        el(
          'p',
          { class: 'mt-2 text-xs leading-relaxed text-ink-300' },
          'La couleur d’une fléchette est celle de la portion de son numéro : un double 20 reste un chiffre noir. Le pavé n’a donc qu’un mode — le numéro touché, et sa couleur avec lui.',
        ),
      ),
    ],
  }
}

/** Les deux couleurs, et les numéros qu'elles couvrent sur la cible. */
function colorLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    NOIR_BLANC_COLORS.map((color) =>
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
          noirBlancNumbers(color)
            .slice()
            .sort((a, b) => a - b)
            .join(' · '),
        ),
      ),
    ),
  )
}

/** Le barème, dit une fois : la couleur, le chiffre, la couleur manquée, le hors cible ou le Bull. */
function scaleCard() {
  const rows = [
    ['Chiffre annoncé touché', NOIR_BLANC_NUMBER_POINTS],
    ['Couleur annoncée', NOIR_BLANC_COLOR_POINTS],
    ['Autre couleur', NOIR_BLANC_PENALTY],
    ['Hors cible ou Bull', NOIR_BLANC_PENALTY],
  ]

  return el(
    'div',
    { class: 'grid grid-cols-2 gap-2' },
    rows.map(([label, value]) =>
      el(
        'div',
        { class: 'flex items-center justify-between gap-2 rounded-lg bg-ink-850 px-3 py-2' },
        el('span', { class: 'text-xs font-semibold text-ink-300' }, label),
        el(
          'span',
          {
            class: `shrink-0 text-sm font-extrabold tabular-nums ${
              value > 0 ? 'text-dart-green' : value < 0 ? 'text-dart-red' : 'text-ink-500'
            }`,
          },
          signed(value),
        ),
      ),
    ),
  )
}
