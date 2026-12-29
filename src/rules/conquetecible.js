/** Règles de Conquête de cible, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  CIBLE_DARTS,
  CIBLE_SCORINGS,
  CIBLE_SCORING_INFO,
  CIBLE_TERRITORIES,
  cibleScoring,
} from '../lib/darts.js'

/** Réglages de l'accueil, quand aucune partie n'est ouverte. */
const DEFAULTS = Object.freeze({ scoring: 'face' })

/** Ce que fait chaque anneau, territoire par territoire. */
const EFFECTS = [
  ['Simple · territoire neutre', 'le prend, sans le verrouiller.'],
  ['Double ou Triple · territoire neutre', 'le prend et le verrouille d’emblée.'],
  ['Simple · territoire adverse ouvert', 'le vole, sans le verrouiller.'],
  ['Double ou Triple · territoire adverse ouvert', 'le vole et le verrouille dans le même geste.'],
  ['Simple · son propre territoire ouvert', 'sans effet.'],
  ['Double ou Triple · son propre territoire ouvert', 'le verrouille.'],
  ['Territoire verrouillé', 'sans effet, à soi ou non : il ne se vole plus.'],
]

export function cibleRules({ scoring = DEFAULTS.scoring } = {}) {
  const info = cibleScoring(scoring)

  return {
    title: 'Conquête de cible',
    subtitle: `${CIBLE_TERRITORIES.length} territoires · comptage final : ${info.label}`,
    children: [scoringCard(info.id), effectsCard(), rulesList(info)],
  }
}

/** Les deux comptages finaux, et celui que demande la partie en cours. */
function scoringCard(active) {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Comptage final · choisi en début de partie'),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-1.5' },
      CIBLE_SCORINGS.map((id) => {
        const entry = CIBLE_SCORING_INFO[id]
        return row(id === active, entry.label, entry.hint)
      }),
    ),
  )
}

/** Simple, Double et Triple : capture, vol et défense. */
function effectsCard() {
  return el(
    'div',
    { class: 'rounded-xl border border-dart-amber/40 bg-dart-amber/5 p-3' },
    el('p', { class: 'label-xs text-dart-amber' }, 'Simple, Double, Triple · capture, vol et défense'),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-200' },
      'Le Simple prend ou vole sans protéger ; le Double et le Triple verrouillent le territoire dans le même geste.',
    ),
    el(
      'ul',
      { class: 'mt-2 flex flex-col gap-1' },
      EFFECTS.map(([heading, text]) =>
        el(
          'li',
          { class: 'text-xs leading-relaxed text-ink-300' },
          el('span', { class: 'font-bold text-ink-100' }, `${heading} : `),
          text,
        ),
      ),
    ),
  )
}

function rulesList(info) {
  const rules = [
    `Les ${CIBLE_TERRITORIES.length} segments de la cible, du 1 au 20, sont des territoires neutres au départ. ${CIBLE_DARTS} fléchettes par volée, à tour de rôle.`,
    'Le premier joueur à toucher un territoire neutre le conquiert. En Simple il reste ouvert ; en Double ou Triple il est verrouillé d’emblée, sans avoir à le posséder d’abord.',
    'Un territoire ouvert peut être volé par un adversaire qui le touche : en Simple il change de main et reste ouvert, en Double ou Triple il est volé et verrouillé. Son propriétaire le verrouille aussi en Double ou Triple.',
    'Un territoire verrouillé ne peut plus être volé ni changé jusqu’à la fin de la partie : les fléchettes qui l’atteignent n’ont aucun effet.',
    'Le Bull (25 ou 50) et les fléchettes hors cible n’ont aucun effet : la touche « Manqué » les enregistre.',
    'Quand le vingtième et dernier territoire neutre est pris, la volée en cours va à son terme — ses dernières fléchettes peuvent encore voler ou verrouiller —, puis la partie s’arrête.',
    info.id === 'points'
      ? 'Comptage final en 1 pt / 2 pts : chaque territoire contrôlé vaut 1 point, et 2 points s’il est verrouillé.'
      : 'Comptage final en valeur faciale : chaque territoire contrôlé vaut son numéro — le 18 vaut 18 points, le 3 vaut 3 points —, verrouillé ou non.',
    'Le joueur qui contrôle le plus de points de territoire gagne. À égalité de points, celui qui contrôle le plus de territoires verrouillés départage ; si l’égalité demeure, les joueurs concernés gagnent ensemble.',
    'La carte des territoires sert de pavé : chaque touche annonce son numéro et son état, et s’encercle d’ambre quand le jet choisi la changerait. Simple, Double ou Triple se choisit avant chaque fléchette ; 2 à 8 joueurs, annulation illimitée, reprise de la partie en cours.',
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
