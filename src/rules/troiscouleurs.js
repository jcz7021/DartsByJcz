/** Règles de Trois Couleurs, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import { TROIS_COULEURS_DARTS, TROIS_COULEURS_OBJECTIVES } from '../lib/darts.js'

export function troisCouleursRules() {
  return {
    title: 'Trois Couleurs',
    subtitle: 'Noir, blanc et bull : trois camps à valider.',
    children: [
      el(
        'div',
        { class: 'flex flex-col gap-3 text-sm text-ink-300' },
        el(
          'p',
          { class: 'font-semibold text-ink-100' },
          'Chaque joueur doit valider ses trois objectifs, dans n’importe quel ordre :',
        ),
        el(
          'ul',
          { class: 'flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-850 p-3' },
          ...TROIS_COULEURS_OBJECTIVES.map((objective) =>
            el(
              'li',
              { class: 'flex items-start gap-2' },
              objectiveGlyph(objective, false),
              el(
                'div',
                { class: 'min-w-0 flex-1' },
                el('strong', { class: 'text-ink-100' }, objective.title),
                el('span', { class: 'block text-xs text-ink-400' }, objective.hint),
              ),
            ),
          ),
        ),
        el(
          'ul',
          { class: 'flex flex-col gap-1.5' },
          ...[
            `${TROIS_COULEURS_DARTS} fléchettes par tour.`,
            'Les objectifs peuvent être validés dans n’importe quel ordre.',
            'Chaque chiffre ne compte qu’une fois par couleur : un 20 en simple, double ou triple reste le même 20.',
            'Le bull compte à chaque fléchette : 25 ou 50, mais il en faut deux pour valider son objectif.',
            'L’anneau ne change rien — un double 20 reste un chiffre noir.',
            'Le premier à valider les trois objectifs gagne la partie !',
          ].map((rule) =>
            el(
              'li',
              { class: 'flex gap-2' },
              el('span', { class: 'text-dart-red' }, '·'),
              el('span', {}, rule),
            ),
          ),
        ),
      ),
    ],
  }
}

/** Le pictogramme d'un objectif : pastille noire, pastille blanche ou cible. */
export function objectiveGlyph(objective, done) {
  if (done) {
    return el(
      'span',
      {
        class:
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-dart-green text-ink-950',
      },
      icon('check', { size: 16, strokeWidth: 3 }),
    )
  }

  if (objective.id === 'bull') {
    return el(
      'span',
      {
        class:
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink-700 bg-ink-850 text-dart-red',
      },
      icon('target', { size: 17 }),
    )
  }

  const black = objective.id === 'black'
  return el(
    'span',
    {
      class: `flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
        black ? 'border-ink-600 bg-dart-onyx' : 'border-dart-cream/70 bg-dart-cream'
      }`,
    },
    el('span', {
      class: `h-3.5 w-3.5 rounded-full border ${
        black ? 'border-ink-500 bg-ink-900' : 'border-ink-700/40 bg-ink-900/10'
      }`,
    }),
  )
}
