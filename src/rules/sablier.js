/** Règles du Sablier Rouge & Vert, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  BLACK,
  CREAM,
  GREEN,
  RED,
  SABLIER_BULL_STEAL,
  SABLIER_GOAL,
  SABLIER_GREEN_GAIN,
  SABLIER_RED_GAIN,
  SABLIER_RED_TAKE,
  SABLIER_START,
  segmentsIn,
} from '../lib/darts.js'
import { swatch } from './commun.js'

/** Habillage des quatre couleurs de la légende. */
const COLORS = {
  [BLACK]: { label: 'Noir', swatch: 'rounded-md border-2 border-ink-500 bg-dart-onyx' },
  [CREAM]: { label: 'Blanc', swatch: 'rounded-md border-2 border-ink-500/40 bg-dart-cream' },
  [RED]: { label: 'Rouge', swatch: 'rounded-full border-4 border-dart-red bg-transparent' },
  [GREEN]: { label: 'Vert', swatch: 'rounded-full border-4 border-dart-green bg-transparent' },
}

const plus = (value) => `+${value}`
const minus = (value) => `−${value}`

export function sablierRules() {
  return {
    title: 'Le Sablier Rouge & Vert',
    subtitle: `Un duel : premier à ${SABLIER_GOAL} points, ou premier à vider le réservoir d’en face.`,
    children: [rulesList(), scaleLegend(), ringLegend()],
  }
}

/** Les règles, dans l'ordre où elles se jouent. */
function rulesList() {
  return el(
    'ul',
    { class: 'flex flex-col gap-2 text-sm text-ink-300' },
    ...[
      `Chaque joueur part avec un réservoir de ${SABLIER_START} points et vise ${SABLIER_GOAL} points.`,
      `Anneau rouge — le double ou le triple d’un numéro noir : ${plus(SABLIER_RED_GAIN)} pour le tireur, ${minus(SABLIER_RED_TAKE)} à l’adversaire.`,
      `Anneau vert — le double ou le triple d’un numéro blanc : ${plus(SABLIER_GREEN_GAIN)} pour le tireur, sans rien retirer.`,
      `Bullseye rouge (50) ou Bull extérieur vert (25) : ${SABLIER_BULL_STEAL} points volés à l’adversaire, sans rien rapporter au tireur — c’est l’arme qui vide un réservoir.`,
      'Une portion noire ou blanche n’a aucun effet : les points se jouent sur les anneaux et le centre.',
      `Trois fléchettes par volée, chacun son tour : le premier à ${SABLIER_GOAL} points, ou le premier à vider le réservoir d’en face, gagne.`,
    ].map((rule) =>
      el(
        'li',
        { class: 'flex gap-2' },
        el('span', { class: 'text-dart-red' }, '·'),
        el('span', {}, rule),
      ),
    ),
  )
}

/** Barème, ligne par ligne : de quoi lever tout doute sur les vols du Bull. */
function scaleLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2 rounded-xl border border-ink-800 bg-ink-850 p-3' },
    [
      ['Anneau rouge (double ou triple)', `${plus(SABLIER_RED_GAIN)} au tireur · ${minus(SABLIER_RED_TAKE)} à l’adversaire`],
      ['Anneau vert (double ou triple)', `${plus(SABLIER_GREEN_GAIN)} au tireur`],
      ['Bull (25 ou 50)', `${minus(SABLIER_BULL_STEAL)} à l’adversaire, rien au tireur`],
      ['Portion noire ou blanche', 'aucun effet'],
    ].map(([label, value]) =>
      el(
        'div',
        { class: 'flex items-baseline justify-between gap-3' },
        el('span', { class: 'text-xs font-semibold text-ink-300' }, label),
        el('span', { class: 'shrink-0 text-xs font-bold tabular-nums text-ink-100' }, value),
      ),
    ),
  )
}

/** Les numéros de chaque anneau : la cible les alterne, encore faut-il les connaître. */
function ringLegend() {
  return el(
    'div',
    { class: 'flex flex-col gap-2' },
    [RED, GREEN].map((color) =>
      el(
        'div',
        { class: 'rounded-xl border border-ink-800 bg-ink-850 p-2.5' },
        el(
          'div',
          { class: 'flex items-center gap-2' },
          swatch(COLORS[color].swatch, 14),
          el(
            'p',
            { class: 'text-xs font-bold text-ink-200' },
            `Anneaux ${COLORS[color].label.toLowerCase()}s`,
          ),
        ),
        el(
          'p',
          { class: 'mt-1.5 text-xs font-semibold tabular-nums text-ink-400' },
          segmentsIn(color === RED ? BLACK : CREAM).join(' · '),
        ),
      ),
    ),
  )
}
