/** Règles du Cricket (standard et Cut-throat), partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import { CRICKET_MARKS_TO_CLOSE, CRICKET_TARGETS, targetValue } from '../lib/darts.js'

export function cricketRules() {
  const targets = CRICKET_TARGETS.filter((target) => target !== 'BULL').join(', ')
  const bullValue = targetValue('BULL')

  return {
    title: 'Cricket',
    subtitle: 'Fermez les cibles, puis marquez — ou jouez Cut-throat.',
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          `Cibles à fermer : les numéros ${targets}, puis le Bull. ${CRICKET_MARKS_TO_CLOSE} marques ferment une cible.`,
          'Choisissez Simple, Double ou Triple, puis touchez la cible : 1, 2 ou 3 marques d’un seul geste. Le Bull a sa touche dédiée : le 25 pose 1 marque, le 50 en pose 2.',
          `Marques excédentaires : au-delà des ${CRICKET_MARKS_TO_CLOSE} marques, chaque marque supplémentaire rapporte la valeur de la cible — 20, 19… 15, ou ${bullValue} pour le Bull — tant qu’un adversaire ne l’a pas fermée.`,
          'Mode standard : les points marqués reviennent au joueur.',
          'Mode Cut-throat : chaque marque excédentaire donne ses points à chacun des adversaires qui n’a pas encore fermé la cible.',
          'Un joueur gagne lorsqu’il a fermé les sept cibles et que son score est au moins égal à celui de tous ses adversaires.',
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-amber' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
    ],
  }
}
