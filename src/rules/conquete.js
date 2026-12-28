/** Règles de la Conquête des 4 Territoires, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import { TERRITORIES, TERRITORY_GOAL } from '../lib/darts.js'

/** Position de chaque quartier dans la grille : les quatre points cardinaux. */
const CELLS = {
  north: { gridRow: '1', gridColumn: '1' },
  east: { gridRow: '1', gridColumn: '2' },
  south: { gridRow: '2', gridColumn: '2' },
  west: { gridRow: '2', gridColumn: '1' },
}

/** Rotation du pictogramme directionnel : le Nord pointe en haut, puis on tourne. */
const COMPASS_ANGLE = { north: 0, east: 90, south: 180, west: 270 }

const sortedNumbers = (territory) => [...territory.numbers].sort((a, b) => a - b)

export function conqueteRules({ goal = TERRITORY_GOAL } = {}) {
  return {
    title: 'Conquête des 4 Territoires',
    subtitle: `Validez les quatre quartiers avec ${goal} points chacun.`,
    children: [
      el('div', { class: 'grid grid-cols-2 gap-2' }, TERRITORIES.map(rulesTerritory)),
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Chaque fléchette alimente le quartier du numéro touché : un simple vaut son numéro, un double le double, un triple le triple.',
          `Un quartier est validé dès qu’il atteint ${goal} points, cumulés sur autant de tours que nécessaire.`,
          'Le Bullseye est un joker : ses 25 ou 50 points vont dans le quartier de votre choix.',
          'Le premier joueur qui valide les quatre quartiers remporte la partie.',
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-violet' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
    ],
  }
}

function compass(territory, validated) {
  return el(
    'span',
    {
      class: `flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
        validated ? 'bg-dart-green/15 text-dart-green' : 'bg-dart-violet/15 text-dart-violet'
      }`,
    },
    el(
      'span',
      { class: 'flex', style: { transform: `rotate(${COMPASS_ANGLE[territory.id]}deg)` } },
      icon('arrow', { size: 16 }),
    ),
  )
}

function rulesTerritory(territory) {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-2', style: CELLS[territory.id] },
    el(
      'div',
      { class: 'flex items-center gap-1.5' },
      compass(territory, false),
      el(
        'p',
        { class: 'min-w-0 flex-1 truncate text-xs font-extrabold tracking-wide text-ink-100 uppercase' },
        territory.name,
      ),
    ),
    el(
      'p',
      { class: 'mt-1.5 text-sm font-semibold tabular-nums text-ink-300' },
      sortedNumbers(territory).join(' · '),
    ),
  )
}
