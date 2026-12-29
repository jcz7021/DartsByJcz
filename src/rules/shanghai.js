/** Règles de Shanghai, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  SHANGHAI_DARTS,
  SHANGHAI_MODES,
  SHANGHAI_MODE_INFO,
  SHANGHAI_RINGS,
  shanghaiMode,
  shanghaiRingFactor,
  shanghaiRingLabel,
} from '../lib/darts.js'

/** Réglages de l'accueil, quand aucune partie n'est ouverte. */
const DEFAULTS = Object.freeze({ mode: '1-7', endOnShanghai: true })

export function shanghaiRules({ mode = DEFAULTS.mode, endOnShanghai = DEFAULTS.endOnShanghai } = {}) {
  const info = shanghaiMode(mode)
  const endsOnShanghai = endOnShanghai !== false

  return {
    title: 'Shanghai',
    subtitle: `${info.label} · ${endsOnShanghai ? 'le jeu finit sur un Shanghai' : 'le jeu va au bout des manches, au score'}`,
    children: [modesCard(info.id), scaleCard(), shanghaiCard(endsOnShanghai), rulesList(info, endsOnShanghai)],
  }
}

/** Les deux modes, et lequel demande la partie en cours. */
function modesCard(mode) {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Mode'),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-1.5' },
      SHANGHAI_MODES.map((id) => {
        const entry = SHANGHAI_MODE_INFO[id]
        return row(id === mode, entry.label, entry.hint)
      }),
    ),
  )
}

/** Le barème, calculé sur le numéro 3. */
function scaleCard() {
  const target = 3

  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Barème · seul le numéro de la manche compte'),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-1.5' },
      SHANGHAI_RINGS.map((ring) => {
        const factor = shanghaiRingFactor(ring)
        const label = `${shanghaiRingLabel(ring)} ${target}`
        return el(
          'div',
          { class: 'flex items-center justify-between gap-3 text-xs' },
          el('span', { class: 'font-bold tabular-nums text-ink-100' }, label),
          el(
            'span',
            { class: 'shrink-0 font-extrabold tabular-nums text-dart-green' },
            `${target} × ${factor} = ${target * factor} pts`,
          ),
        )
      }),
    ),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-500' },
      'Sur le 3 : Simple 3 = 3 points, Double 3 = 6 points, Triple 3 = 9 points. Un autre numéro, le Bull et un manqué valent 0 et comptent comme une fléchette manquée.',
    ),
  )
}

/** Le Shanghai : Simple + Double + Triple du numéro dans la même volée. */
function shanghaiCard(endsOnShanghai) {
  return el(
    'div',
    { class: 'rounded-xl border border-dart-amber/40 bg-dart-amber/5 p-3' },
    el('p', { class: 'label-xs text-dart-amber' }, 'Shanghai · Simple + Double + Triple'),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-200' },
      'Les trois fléchettes d’une même volée touchent le numéro visé, une en simple, une en double et une en triple, dans n’importe quel ordre : sur le 3, S3 + D3 + T3 = 3 + 6 + 9 = 18 points. Trois fléchettes dans le même anneau, ou dans un autre numéro, ne font pas un Shanghai.',
    ),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-300' },
      endsOnShanghai
        ? 'Quand l’option « Le jeu finit après un Shanghai » est sur Oui : le joueur qui réalise un Shanghai gagne la partie sur-le-champ, quel que soit le numéro de la manche.'
        : 'Quand l’option « Le jeu finit après un Shanghai » est sur Non : la partie continue jusqu’au dernier numéro, le Shanghai reste acquis dans les points et les statistiques.',
    ),
  )
}

function rulesList(info, endsOnShanghai) {
  const rules = [
    `Tous les joueurs jouent le numéro 1, puis le 2, et ainsi de suite jusqu’au ${info.last} (mode ${info.label}). ${SHANGHAI_DARTS} fléchettes par tour.`,
    'Seul le numéro de la manche compte : Simple = numéro, Double = 2 × numéro, Triple = 3 × numéro. Un autre numéro, le Bull et un manqué valent 0.',
    'Un Shanghai : les trois fléchettes de la volée touchent le numéro visé en simple, en double et en triple, dans n’importe quel ordre — l’affichage le note « Shanghai ! ».',
    endsOnShanghai
      ? 'Le jeu finit après un Shanghai : le premier joueur à réaliser un Shanghai gagne la partie sur-le-champ.'
      : 'Le jeu ne s’arrête pas sur un Shanghai : il va au bout des manches, et le score le plus élevé l’emporte.',
    'Après le dernier numéro, le joueur qui totalise le plus de points gagne ; en cas d’égalité, les joueurs à égalité gagnent ensemble.',
    'Le pavé propose les trois anneaux du numéro visé et « Manqué » (autre numéro ou hors cible). La touche qui compléterait un Shanghai s’encercle d’ambre ; chaque touche annonce ses points.',
    '2 à 8 joueurs, annulation illimitée, reprise de la partie en cours.',
  ]

  return el(
    'ul',
    { class: 'flex flex-col gap-2 text-sm text-ink-300' },
    ...rules.map((rule) =>
      el(
        'li',
        { class: 'flex gap-2' },
        el('span', { class: 'text-dart-amber' }, '·'),
        el('span', {}, rule),
      ),
    ),
  )
}

function row(active, label, hint) {
  return el(
    'div',
    {
      class: `flex flex-col gap-0.5 rounded-lg border px-2.5 py-1.5 ${
        active ? 'border-dart-amber/50 bg-dart-amber/10' : 'border-transparent'
      }`,
    },
    el(
      'p',
      { class: `text-xs font-bold ${active ? 'text-dart-amber' : 'text-ink-200'}` },
      active ? `${label} · cette partie` : label,
    ),
    el('p', { class: 'text-xs leading-relaxed text-ink-400' }, hint),
  )
}
