/** Règles du 501 (301 / 701), partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'

export function rules501() {
  return {
    title: '501',
    subtitle: '301, 501 ou 701 — comptage fléchette par fléchette, sortie double.',
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          'Chaque joueur part du score choisi au lancement — 301, 501 ou 701 — et lance trois fléchettes par tour.',
          'Chaque fléchette retire sa valeur : un simple vaut son numéro, un double le double, un triple le triple. Le Bull extérieur vaut 25, le Bullseye 50.',
          'En sortie double, la fléchette qui ramène le score à zéro doit être un vrai double : D1 à D20 ou Bullseye 50. Un simple qui tombe à zéro ne suffit pas.',
          'Bust, en sortie double : un score négatif, un reste de 1, ou un zéro atteint hors double annule tout le tour — le score revient à son point de départ et la main passe. Le clavier reste verrouillé jusqu’au bouton « Continuer ».',
          'En sortie simple, ramener le score à zéro suffit, quel que soit l’anneau ; seul un score négatif est un bust.',
          'La sortie suggérée donne le chemin le plus court vers zéro : « T20 · T20 · Bull » pour 170. Les scores sans solution en trois fléchettes — 159, 162, 163, 165, 166, 168, 169 — sont signalés comme tels.',
          'Chaque jet peut être annulé, même au-delà du tour en cours.',
          'Le premier joueur à ramener son score à zéro remporte la partie.',
        ].map((rule) =>
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-green' }, '·'),
            el('span', {}, rule),
          ),
        ),
      ),
    ],
  }
}
