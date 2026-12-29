/** Règles de Marée montante, partagées par la partie et l’accueil. */

import { el } from '../lib/dom.js'
import {
  MAREE_DARTS,
  MAREE_ROUNDS,
  MAREE_VARIANTS,
  MAREE_VARIANT_INFO,
  mareeCrestLabel,
  mareeCrests,
  mareeEmerged,
  mareeRangeLabel,
  mareeVariant,
} from '../lib/darts.js'

/** Réglages de l'accueil, quand aucune partie n'est ouverte. */
const DEFAULTS = Object.freeze({ variant: 'accumule' })

/** Les trois zones d'un segment, telles que le pavé les colore. */
const ZONES = [
  ['Immergée', '0 pt', '1 à 10', 'border-ink-700 bg-ink-900 text-ink-400'],
  ['Émergée', '1 pt', '11 à 20', 'border-dart-sky/50 bg-dart-sky/10 text-dart-sky'],
  ['Crête', '3 pts', '11 à 15', 'border-dart-amber bg-dart-amber/20 text-dart-amber'],
]

export function mareeRules({ variant = DEFAULTS.variant, round = null } = {}) {
  const info = mareeVariant(variant)

  return {
    title: 'Marée montante',
    subtitle: `${MAREE_ROUNDS} volées par joueur · ${info.label}`,
    children: [variantCard(info.id), zonesCard(), tideCard(info.id, round), rulesList(info)],
  }
}

/** Les deux montées des eaux, et celle que demande la partie en cours. */
function variantCard(active) {
  return el(
    'div',
    { class: 'rounded-xl border border-ink-800 bg-ink-850 p-3' },
    el('p', { class: 'label-xs' }, 'Montée de la marée · choisie en début de partie'),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-1.5' },
      MAREE_VARIANTS.map((id) => {
        const entry = MAREE_VARIANT_INFO[id]
        return row(id === active, entry.label, entry.hint)
      }),
    ),
  )
}

/** Immergée, émergée, crête : ce que vaut chaque case, et les anneaux. */
function zonesCard() {
  return el(
    'div',
    { class: 'rounded-xl border border-dart-sky/40 bg-dart-sky/5 p-3' },
    el('p', { class: 'label-xs text-dart-sky' }, 'Zones de la cible et multiplicateurs'),
    el(
      'div',
      { class: 'mt-2 grid grid-cols-3 gap-2' },
      ZONES.map(([name, points, range, tone]) =>
        el(
          'div',
          { class: `rounded-lg border px-2 py-1.5 text-center ${tone}` },
          el('p', { class: 'text-xs font-bold' }, name),
          el('p', { class: 'text-lg leading-tight font-extrabold tabular-nums' }, points),
          el('p', { class: 'text-[0.6875rem] font-semibold' }, range),
        ),
      ),
    ),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-300' },
      el('span', { class: 'font-bold text-ink-100' }, 'Simple, Double, Triple : '),
      'la fléchette vaut la case × 1, × 2 ou × 3. Un Double ou un Triple sur une case à 0 pt reste à 0 pt.',
    ),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-300' },
      el('span', { class: 'font-bold text-ink-100' }, 'Bull (25 ou 50) et hors cible : '),
      '0 pt, pour garder la lecture centrée sur les segments.',
    ),
  )
}

/** La montée des eaux tour par tour, pour la variante de la partie. */
function tideCard(variant, round) {
  return el(
    'div',
    { class: 'rounded-xl border border-dart-amber/40 bg-dart-amber/5 p-3' },
    el('p', { class: 'label-xs text-dart-amber' }, 'La montée des eaux · tour par tour'),
    el(
      'div',
      { class: 'mt-2 flex flex-col gap-1' },
      Array.from({ length: MAREE_ROUNDS }, (_, index) => {
        const current = index + 1
        const crests = mareeCrests(current, variant)
        const rest = mareeEmerged(current, variant)
        const isCurrent = round === current
        return el(
          'div',
          {
            class: `grid grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,1.15fr)] items-baseline gap-2 rounded-lg border px-2.5 py-1 ${
              isCurrent ? 'border-dart-amber/50 bg-dart-amber/10' : 'border-transparent'
            }`,
          },
          el(
            'span',
            { class: `text-xs font-bold ${isCurrent ? 'text-dart-amber' : 'text-ink-200'}` },
            `Tour ${current}`,
          ),
          el(
            'span',
            { class: 'text-xs font-semibold tabular-nums text-dart-amber' },
            crests.length ? `${mareeCrestLabel(current, variant)} · 3 pts` : 'aucune crête',
          ),
          el(
            'span',
            { class: 'text-xs tabular-nums text-ink-300' },
            `${mareeRangeLabel(rest)} · 1 pt`,
          ),
        )
      }),
    ),
    el(
      'p',
      { class: 'mt-2 text-xs leading-relaxed text-ink-400' },
      round === null
        ? 'À tous les tours : 1 à 10 immergés (0 pt). La marée monte à la fin de chaque tour complet, une fois chacun passé.'
        : 'À tous les tours : 1 à 10 immergés (0 pt). Le tour en cours est encadré en ambre.',
    ),
  )
}

function rulesList(info) {
  const rules = [
    `${MAREE_ROUNDS} volées par joueur, ${MAREE_DARTS} fléchettes par volée, à tour de rôle. Un tour complet = une volée de chaque joueur.`,
    'Au départ (tour 1), les segments 11 à 20 sont émergés et valent 1 pt, les segments 1 à 10 sont immergés et valent 0 pt.',
    info.id === 'unique'
      ? 'Variante « 1 seul segment à 3 pts » : à la fin de chaque tour complet, le segment suivant passe à 3 pts et le précédent retombe à 1 pt — le 11 au tour 2, le 12 au tour 3… jusqu’au 15 au tour 6. Il faut bouger à chaque tour.'
      : 'À la fin de chaque tour complet, la marée monte d’un cran : le plus petit segment encore à 1 pt passe à 3 pts — le 11 après le tour 1, puis 12, 13, 14 et 15.',
    'Simple = valeur de la case (0, 1 ou 3) ; Double = valeur × 2 ; Triple = valeur × 3. Un Double ou un Triple sur une case à 0 pt reste à 0 pt.',
    'Le Bull (25 ou 50) et les fléchettes hors cible valent 0 pt : la touche « Manqué » les enregistre.',
    `La partie s’arrête à la fin du tour ${MAREE_ROUNDS} (${MAREE_ROUNDS} volées chacun), sans nouvelle montée des eaux. Le joueur qui totalise le plus de points gagne ; à égalité, victoire partagée.`,
    'Les vingt segments servent de pavé : chaque touche annonce sa zone et les points qu’elle rapportera avec l’anneau choisi ; la jauge de la marée montre la crête de chaque tour. Simple, Double ou Triple se choisit avant chaque fléchette ; 2 à 8 joueurs, annulation illimitée, reprise de la partie en cours.',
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
