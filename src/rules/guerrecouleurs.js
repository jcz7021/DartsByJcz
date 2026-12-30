/** Règles de Guerre des Couleurs, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  GREEN,
  GUERRE_DARTS,
  GUERRE_MULTIPLIER,
  GUERRE_ROUNDS,
  RED,
  guerreNumbers,
} from '../lib/darts.js'
import { countLabel, swatch } from './commun.js'

/** Habillage des deux camps du duel. */
const CAMPS = {
  [RED]: {
    label: 'Rouge',
    player: 'Joueur A · joueur 1',
    excluded: 'Bullseye (50) exclu',
    swatch: 'rounded-full border-4 border-dart-red bg-transparent',
    text: 'text-dart-red',
    border: 'border-dart-red/40 bg-dart-red/5',
  },
  [GREEN]: {
    label: 'Vert',
    player: 'Joueur B · joueur 2',
    excluded: 'Bull extérieur (25) exclu',
    swatch: 'rounded-full border-4 border-dart-green bg-transparent',
    text: 'text-dart-green',
    border: 'border-dart-green/40 bg-dart-green/5',
  },
}

export function guerreCouleursRules() {
  return {
    title: 'Guerre des Couleurs',
    subtitle: `Un duel en ${GUERRE_ROUNDS} volées : le joueur rouge contre le joueur vert.`,
    children: [campsCard(), scaleCard(), rulesList()],
  }
}

/** Les deux camps : leur couleur, leurs numéros, et le Bull qu’ils excluent. */
function campsCard() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    [RED, GREEN].map((color) => {
      const camp = CAMPS[color]
      return el(
        'div',
        { class: `rounded-xl border p-3 ${camp.border}` },
        el(
          'div',
          { class: 'flex items-center gap-2' },
          swatch(camp.swatch, 14),
          el('p', { class: `text-sm font-bold ${camp.text}` }, `${camp.label} — ${camp.player}`),
        ),
        el(
          'p',
          { class: 'mt-1.5 text-xs leading-relaxed text-ink-300' },
          el('span', { class: 'font-bold text-ink-100' }, 'Anneaux sur : '),
          el('span', { class: 'font-semibold tabular-nums' }, guerreNumbers(color).join(' · ')),
        ),
        el('p', { class: 'mt-1 text-xs font-semibold text-ink-500' }, camp.excluded),
      )
    }),
  )
}

/** Le barème : combien rapporte une touche, et ce qui ne rapporte rien. */
function scaleCard() {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Barème'),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-2' },
      [
        ['Anneau de sa couleur (Double ou Triple)', `numéro × ${GUERRE_MULTIPLIER}`],
        ['Exemple rouge : D20 ou T20', `${20 * GUERRE_MULTIPLIER} pts`],
        ['Exemple vert : D19 ou T19', `${19 * GUERRE_MULTIPLIER} pts`],
        ['Portion simple', '0 pt'],
        ['Anneau de l’autre couleur', '0 pt'],
        ['Bull (25 ou 50) ou hors cible', '0 pt'],
      ].map(([label, value]) =>
        el(
          'div',
          { class: 'flex items-baseline justify-between gap-3' },
          el('span', { class: 'text-xs font-semibold text-ink-300' }, label),
          el('span', { class: 'shrink-0 text-xs font-bold tabular-nums text-ink-100' }, value),
        ),
      ),
    ),
  )
}

/** Les règles, dans l’ordre où elles se jouent. */
function rulesList() {
  const rules = [
    `Le joueur 1 (A) joue les zones rouges, hors bullseye ; le joueur 2 (B) joue les zones vertes, hors bull.`,
    `Chaque joueur lance ${GUERRE_ROUNDS} volées de ${GUERRE_DARTS} fléchettes, à tour de rôle : le rouge puis le vert à chaque tour.`,
    `À chaque volée, on additionne uniquement les touches dans sa couleur : les Doubles et les Triples comptent double — le numéro × ${GUERRE_MULTIPLIER}, quel que soit l’anneau.`,
    'Une portion simple, un anneau de l’autre couleur, le Bull (25 ou 50) et une fléchette hors cible ne rapportent rien.',
    `Après ${countLabel(GUERRE_ROUNDS, 'volée')} chacun, le joueur qui a le meilleur score gagne ; à égalité, victoire partagée.`,
    '2 joueurs, annulation illimitée, reprise de la partie en cours.',
  ]

  return el(
    'ul',
    { class: 'flex flex-col gap-2 text-sm text-ink-300' },
    ...rules.map((rule) =>
      el(
        'li',
        { class: 'flex gap-2' },
        el('span', { class: 'text-dart-red' }, '·'),
        el('span', {}, rule),
      ),
    ),
  )
}
