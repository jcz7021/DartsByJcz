/** Petits utilitaires partagés par les écrans de règles d'un jeu. */

import { el } from '../lib/dom.js'

/** « −3 » (signe moins typographique), ou le nombre tel quel. */
export const shown = (points) => (points < 0 ? `−${Math.abs(points)}` : String(points))

/** « +3 », « −1 » ou « 0 ». */
export const signed = (points) => (points > 0 ? `+${points}` : shown(points))

/** « 3 points », « −1 point ». */
export const plucks = (points) => `${shown(points)} point${Math.abs(points) > 1 ? 's' : ''}`

/** « 3 serrures », « 1 tour ». */
export const countLabel = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

/** Pastille de couleur : carrée ou annulaire selon les classes reçues. */
export const swatch = (classes, size) =>
  el('span', {
    'aria-hidden': 'true',
    class: `inline-block shrink-0 ${classes}`,
    style: { width: `${size}px`, height: `${size}px` },
  })
