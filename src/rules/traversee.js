/** Règles de La Traversée, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  TRAVERSEE_DARTS,
  TRAVERSEE_GOAL,
  TRAVERSEE_START,
  ringStep,
} from '../lib/darts.js'

export function traverseeRules() {
  return {
    title: 'La Traversée',
    subtitle: `De ${TRAVERSEE_START} à ${TRAVERSEE_GOAL}, un anneau à la fois — 2 à 8 joueurs.`,
    children: [scaleCard(), exampleCard(), rulesList()],
  }
}

/** Le barème des pas, dit une fois. */
function scaleCard() {
  const rows = [
    ['Simple (S)', '1 pas'],
    ['Double (D)', '2 pas'],
    ['Triple (T)', '3 pas'],
    ['Bull (25 ou 50)', '+1 pas · ↺ ou ↻'],
  ]

  return el(
    'div',
    { class: 'grid grid-cols-2 gap-2' },
    rows.map(([label, value]) =>
      el(
        'div',
        { class: 'flex flex-col justify-between gap-1 rounded-lg bg-ink-850 px-3 py-2' },
        el('span', { class: 'text-xs font-semibold text-ink-300' }, label),
        el('span', { class: 'text-xs font-bold tabular-nums text-ink-100' }, value),
      ),
    ),
  )
}

/** L'exemple de la règle, calculé sur le pourtour réel depuis le 20. */
function exampleCard() {
  const rows = [
    [`S${ringStep(TRAVERSEE_START, 1)} ou S${ringStep(TRAVERSEE_START, -1)}`, '→ +1 pas'],
    [`D${ringStep(TRAVERSEE_START, 2)} ou D${ringStep(TRAVERSEE_START, -2)}`, '→ +2 pas'],
    [`T${ringStep(TRAVERSEE_START, 3)} ou T${ringStep(TRAVERSEE_START, -3)}`, '→ +3 pas'],
  ]

  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, `Depuis le ${TRAVERSEE_START}`),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-1.5' },
      rows.map(([label, pas]) =>
        el(
          'div',
          { class: 'flex items-center justify-between gap-3 text-xs' },
          el('span', { class: 'font-bold tabular-nums text-ink-100' }, label),
          el('span', { class: 'shrink-0 font-semibold text-ink-400' }, pas),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-2 text-xs text-ink-500' },
      'Le secteur touché fixe la destination, dans un sens ou dans l’autre.',
    ),
  )
}

function rulesList() {
  return el(
    'ul',
    { class: 'flex flex-col gap-2 text-sm text-ink-300' },
    ...[
      `Tous les pions partent du ${TRAVERSEE_START} ; il faut atterrir exactement sur le ${TRAVERSEE_GOAL}, son opposé sur la cible.`,
      'Une fléchette ne déplace le pion que si son secteur se trouve à exactement 1, 2 ou 3 pas du pion sur le pourtour : Simple = 1 pas, Double = 2 pas, Triple = 3 pas.',
      'Le secteur touché fixe la destination, dans un sens ou dans l’autre — le pion avance dès qu’un jet est valable.',
      'Un simple sur un secteur à 2 pas ne fait rien : la zone doit correspondre à la distance. Un jet sans effet est enregistré et le pion reste sur place.',
      'Le Bull (25 ou 50) est un joker : +1 pas dans le sens de votre choix. Les deux touches Bull ↺ et ↻ affichent leur destination.',
      `${TRAVERSEE_DARTS} fléchettes par tour ; le pion avance après chaque fléchette. Le premier à tomber pile sur le ${TRAVERSEE_GOAL} gagne sur-le-champ, même au milieu de sa volée.`,
      'Sauter par-dessus le 3 ne gagne pas : seul l’atterrissage sur le 3 l’emporte.',
      'Les pions peuvent se partager un secteur.',
      `L’anneau des vingt secteurs montre les pions et le but ; les six secteurs utiles depuis votre pion s’allument avec leur pas (S → +1, D → +2, T → +3).`,
    ].map((rule) =>
      el(
        'li',
        { class: 'flex gap-2' },
        el('span', { class: 'text-dart-teal' }, '·'),
        el('span', {}, rule),
      ),
    ),
  )
}
