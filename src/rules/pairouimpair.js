/** Règles de Pair ou Impair, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  EVEN,
  ODD,
  PARITE_CHOICES,
  PARITE_CORRECT_POINTS,
  PARITE_DARTS,
  PARITE_LABELS,
  PARITE_TARGET,
  PARITE_WRONG_POINTS,
  pariteNumbers,
} from '../lib/darts.js'
import { signed, swatch } from './commun.js'

/** Habillage des deux parités. */
const PARITIES = {
  [EVEN]: { label: PARITE_LABELS[EVEN], swatch: 'rounded-full bg-dart-sky' },
  [ODD]: { label: PARITE_LABELS[ODD], swatch: 'rounded-full bg-dart-violet' },
}

const numbersOf = (parity) => pariteNumbers(parity).slice().sort((a, b) => a - b)

export function pairOuImpairRules({ target = PARITE_TARGET } = {}) {
  return {
    title: 'Pair ou Impair',
    subtitle: `Misez sur la parité avant de lancer · premier à ${target} points.`,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Avant chaque lancer, le joueur annonce « pair » ou « impair ».',
          `Il lance ${PARITE_DARTS} fléchettes par tour, sur un chiffre de 1 à 20, avec une annonce avant chacune.`,
          `Bonne prédiction : +${PARITE_CORRECT_POINTS} points. Mauvaise : ${signed(PARITE_WRONG_POINTS)} point.`,
          'Le Bull compte sa valeur : 50 est pair, 25 est impair. Une fléchette hors cible ne change rien.',
          `Le premier à ${target} points gagne.`,
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-red' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
      parityLegend(),
      scaleCard(),
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
        el('p', { class: 'label-xs' }, 'L’anneau ne compte pas'),
        el(
          'p',
          { class: 'mt-2 text-xs leading-relaxed text-ink-300' },
          'La parité est celle du numéro touché : un double 20 reste un 20, donc pair. Le pavé n’a qu’un mode — le numéro atteint, et sa parité avec lui.',
        ),
      ),
    ],
  }
}

/** Les deux parités, les numéros qu'elles couvrent et le Bull qui les rejoint. */
function parityLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    PARITE_CHOICES.map((parity) =>
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        el(
          'div',
          { class: 'flex items-center gap-2' },
          swatch(PARITIES[parity].swatch, 16),
          el('p', { class: 'text-xs font-bold text-ink-200' }, PARITIES[parity].label),
        ),
        el(
          'p',
          { class: 'mt-1.5 text-xs font-semibold tabular-nums text-ink-400' },
          `${numbersOf(parity).join(' · ')} · Bull ${parity === EVEN ? 50 : 25}`,
        ),
      ),
    ),
  )
}

/** Le barème, dit une fois. */
function scaleCard() {
  const rows = [
    ['Bonne prédiction', PARITE_CORRECT_POINTS],
    ['Mauvaise prédiction', PARITE_WRONG_POINTS],
    ['Hors cible', 0],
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
