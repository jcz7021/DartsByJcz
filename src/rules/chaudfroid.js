/** Règles de Chaud & Froid, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import { CHAUD_FROID_POINTS, CHAUD_FROID_TARGET } from '../lib/darts.js'
import { signed } from './commun.js'

/** Habillage des trois températures, et du jet hors cible. */
const ZONES = {
  hot: { icon: 'target', text: 'text-dart-red' },
  warm: { icon: 'thermometer', text: 'text-dart-amber' },
  cold: { icon: 'thermometer', text: 'text-dart-sky' },
  miss: { icon: 'info', text: 'text-ink-400' },
}

export function chaudFroidRules() {
  return {
    title: 'Chaud & Froid',
    subtitle: `Le Bull réchauffe, les grands chiffres refroidissent · premier à ${CHAUD_FROID_TARGET} points.`,
    children: [
      el(
        'ul',
        { class: 'flex flex-col gap-2 text-sm text-ink-300' },
        ...[
          `Le Bull, à 25 comme à 50, est la case chaude : +${CHAUD_FROID_POINTS.hot} points.`,
          `Les chiffres 1 à 10 sont tièdes : +${CHAUD_FROID_POINTS.warm} point chacun.`,
          `Les chiffres 11 à 20 sont froids : ${signed(CHAUD_FROID_POINTS.cold)} point chacun.`,
          'Une fléchette hors cible ne change rien.',
          `Trois fléchettes par volée. Le premier à ${CHAUD_FROID_TARGET} points gagne.`,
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
          'La température est celle du numéro touché : un double 20 reste un 20, donc froid. Le pavé n’a qu’un mode — le numéro atteint, et sa température avec lui.',
        ),
      ),
    ],
  }
}

/** Le barème, et les numéros que chaque température couvre. */
function scaleCard() {
  const rows = [
    ['hot', 'Bull (25 ou 50)', `${signed(CHAUD_FROID_POINTS.hot)} pts`],
    ['warm', 'Chiffres 1 à 10', `${signed(CHAUD_FROID_POINTS.warm)} pt`],
    ['cold', 'Chiffres 11 à 20', `${signed(CHAUD_FROID_POINTS.cold)} pt`],
    ['miss', 'Hors cible', '0 pt'],
  ]

  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    rows.map(([zone, label, value]) =>
      el(
        'div',
        { class: 'flex items-center gap-2 rounded-xl border border-ink-800 bg-ink-850 px-3 py-2' },
        icon(ZONES[zone].icon, { size: 16, className: ZONES[zone].text }),
        el('span', { class: 'min-w-0 flex-1 truncate text-xs font-semibold text-ink-300' }, label),
        el('span', { class: `shrink-0 text-sm font-extrabold tabular-nums ${ZONES[zone].text}` }, value),
      ),
    ),
  )
}
