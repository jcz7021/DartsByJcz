/** Règles de L’Entre-Deux, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  ENTRE_DEUX_DARTS,
  ENTRE_DEUX_GOAL,
  ENTRE_DEUX_GOALS,
  bullDart,
  entreDeuxCorridor,
  sectorDart,
} from '../lib/darts.js'

export function entreDeuxRules({ goal = ENTRE_DEUX_GOAL } = {}) {
  return {
    title: 'L’Entre-Deux',
    subtitle: `Ouvrez un couloir avec deux fléchettes, refermez-le avec la troisième · premier à ${goal} points.`,
    children: [scaleCard(), bullCard(), rulesList()],
  }
}

/** Le barème 21 points moins l’écart, calculé sur quatre couloirs réels. */
function scaleCard() {
  const rows = [
    [17, 19],
    [1, 5],
    [5, 16],
    [1, 20],
  ].map(([a, b]) => entreDeuxCorridor(sectorDart(a), sectorDart(b)))

  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Gain : 21 points moins l’écart'),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-1.5' },
      rows.map((corridor) =>
        el(
          'div',
          { class: 'flex items-center justify-between gap-3 text-xs' },
          el(
            'span',
            { class: 'font-bold tabular-nums text-ink-100' },
            `Couloir ${corridor.low}–${corridor.high} · écart ${corridor.gap}`,
          ),
          el(
            'span',
            { class: 'shrink-0 font-extrabold tabular-nums text-dart-green' },
            `21 moins ${corridor.gap} = ${corridor.points} pts`,
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-500' },
      'L’écart est la différence entre les deux numéros, pas le nombre de chiffres à l’intérieur : pour 1–5, l’écart est de 4, donc 21 moins 4 = 17 points. Plus le couloir est étroit, plus il rapporte.',
    ),
  )
}

/** Ce que devient un Bull en borne, calculé sur deux exemples. */
function bullCard() {
  const rows = [3, 18].map((number) => entreDeuxCorridor(sectorDart(number), bullDart(25)))

  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Le Bull en borne'),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-1.5' },
      rows.map((corridor) =>
        el(
          'div',
          { class: 'flex items-center justify-between gap-3 text-xs' },
          el(
            'span',
            { class: 'font-bold tabular-nums text-ink-100' },
            `Bull + ${corridor.bullValue === corridor.low ? corridor.high : corridor.low} → Bull = ${corridor.bullValue}`,
          ),
          el(
            'span',
            { class: 'shrink-0 font-semibold text-ink-400' },
            `couloir ${corridor.low}–${corridor.high} · +${corridor.points} pts`,
          ),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-2 text-xs text-ink-500' },
      'Il adopte 1 ou 20, la borne qui rapporte le plus avec l’autre chiffre. Deux Bulls en borne n’ouvrent aucun couloir.',
    ),
  )
}

function rulesList() {
  return el(
    'ul',
    { class: 'flex flex-col gap-2 text-sm text-ink-300' },
    ...[
      'Dans chaque volée, les deux premières fléchettes — chiffres 1 à 20, anneaux ignorés — ouvrent un couloir entre leurs deux numéros. La troisième doit tomber strictement entre eux.',
      'Couloir refermé : il rapporte 21 points moins l’écart entre les bornes. L’écart est la différence entre les deux numéros : 1 et 5 donnent un écart de 4, donc 21 moins 4 = 17 points ; 17 et 19 donnent un écart de 2, donc 21 moins 2 = 19 points ; 1 et 20 donnent un écart de 19, donc 21 moins 19 = 2 points. Sinon 0.',
      'N’importe quel chiffre strictement entre les bornes referme le couloir, et toujours pour le même gain : pour 1–5, les chiffres 2, 3 ou 4 rapportent tous 17 points.',
      'Deux chiffres identiques ou voisins n’ouvrent aucun couloir.',
      'Le Bull est un joker : en borne, il prend la valeur 1 ou 20 la plus payante ; en fermeture, il referme n’importe quel couloir.',
      'Un manqué n’ouvre ni ne referme rien : 0 point.',
      `${ENTRE_DEUX_DARTS} fléchettes par tour. Le premier à atteindre ou dépasser l’objectif (${ENTRE_DEUX_GOALS.join(' / ')} points) gagne.`,
      'Après la deuxième fléchette, la bande du couloir s’affiche et s’allume sur le pavé ; chaque touche annonce le gain (S18 → +19). Un Bull en borne montre la borne qu’il adoptera.',
    ].map((rule) =>
      el(
        'li',
        { class: 'flex gap-2' },
        el('span', { class: 'text-dart-green' }, '·'),
        el('span', {}, rule),
      ),
    ),
  )
}
