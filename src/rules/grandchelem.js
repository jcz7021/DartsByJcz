/** Règles du Grand Chelem, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import { GRAND_CHELEM_OBJECTIVES } from '../lib/darts.js'

export function grandChelemRules() {
  return {
    title: 'Le Grand Chelem',
    subtitle: 'Bull, couleurs et chiffres réunis en un seul défi.',
    children: [
      el(
        'div',
        { class: 'flex flex-col gap-3 text-sm text-ink-300' },
        el(
          'p',
          { class: 'font-semibold text-ink-100' },
          'Principe : combiner bull + couleurs + chiffres en un défi unique.',
        ),
        el(
          'ol',
          { class: 'flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-850 p-3' },
          ...GRAND_CHELEM_OBJECTIVES.map((obj) =>
            el(
              'li',
              { class: 'flex items-start gap-2' },
              el(
                'span',
                {
                  class:
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-dart-amber/20 text-xs font-bold text-dart-amber',
                },
                obj.step,
              ),
              el(
                'div',
                { class: 'flex-1' },
                el('strong', { class: 'text-ink-100' }, obj.title),
                el('span', { class: 'text-xs text-ink-400 block' }, obj.hint),
              ),
            ),
          ),
        ),
        el(
          'ul',
          { class: 'flex flex-col gap-1.5' },
          el('li', { class: 'flex gap-2' }, el('span', { class: 'text-dart-amber' }, '·'), '3 fléchettes par tour.'),
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-amber' }, '·'),
            'Les objectifs doivent être validés dans l’ordre.',
          ),
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-amber' }, '·'),
            'Une fléchette ne valide que l’objectif actif à cet instant.',
          ),
          el(
            'li',
            { class: 'flex gap-2' },
            el('span', { class: 'text-dart-amber' }, '·'),
            'Le premier joueur à finir les 5 objectifs gagne la partie !',
          ),
        ),
      ),
    ],
  }
}
