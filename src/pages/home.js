/** Page d'accueil : le catalogue des jeux, filtrable. */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import { load, STORAGE_KEYS } from '../lib/storage.js'
import { infoDialog } from '../lib/ui.js'
import { ACCENTS, GAMES, UPCOMING, searchGames } from '../data/games.js'
import { RULES } from '../rules/index.js'

const app = $('#app')

/** Le filtre en cours, gardé hors de l'arbre : la saisie survit aux réaffichages. */
let query = ''

/** Une partie non terminée est-elle enregistrée pour ce jeu ? */
function isInProgress(game) {
  const saved = load(game.storageKey)
  return Boolean(saved?.players?.length && !saved.finished)
}

function gameCard(game) {
  const accent = ACCENTS[game.accent] ?? ACCENTS.green
  const resumable = isInProgress(game)
  const rules = RULES[game.id]

  return el(
    'article',
    {
      class: `card relative overflow-hidden transition active:scale-[0.99] ${accent.ring}`,
    },
    el('div', {
      class: `pointer-events-none absolute inset-x-0 -top-24 h-48 bg-gradient-to-b ${accent.glow} to-transparent`,
    }),
    el(
      'a',
      { href: game.href, class: 'relative block p-5' },
      el(
        'div',
        { class: 'flex items-start gap-4' },
        el(
          'div',
          { class: `flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ink-800 ${accent.icon}` },
          // Chaque jeu peut porter son propre pictogramme ; la cible est le défaut.
          icon(game.icon ?? 'target', { size: 26 }),
        ),
        el(
          'div',
          { class: 'min-w-0 flex-1' },
          el(
            'div',
            { class: 'flex flex-wrap items-center gap-2' },
            el('h2', { class: 'text-xl font-extrabold text-ink-100' }, game.name),
            resumable
              ? el('span', { class: `rounded-full px-2 py-0.5 text-[0.6875rem] font-bold ${accent.badge}` }, 'Partie en cours')
              : null,
          ),
          el('p', { class: 'text-sm font-semibold text-ink-400' }, game.tagline),
        ),
        el('span', { class: 'self-center text-ink-500' }, icon('forward', { size: 22 })),
      ),
      el('p', { class: 'mt-3 text-sm leading-relaxed text-ink-300' }, game.description),
      el(
        'div',
        { class: 'mt-4 flex flex-wrap items-center gap-2' },
        el('span', { class: 'chip' }, icon('users', { size: 14 }), game.players),
        ...game.features.map((feature) => el('span', { class: 'chip' }, feature)),
      ),
      el(
        'div',
        {
          class: `mt-4 flex items-center gap-2 text-sm font-bold text-dart-green ${rules ? 'pr-28' : ''}`,
        },
        resumable ? 'Reprendre la partie' : 'Jouer',
        icon('play', { size: 14 }),
      ),
    ),
    // Bouton frère du lien, posé par-dessus la carte : il ouvre les règles
    // détaillées sans lancer de partie, tandis que le reste demeure le lien.
    rules
      ? el(
          'button',
          {
            type: 'button',
            class: 'btn btn-ghost absolute right-4 bottom-2 h-11 px-3 text-sm',
            'aria-label': `Règles de ${game.name}`,
            title: `Règles de ${game.name}`,
            onClick: () => infoDialog(rules()),
          },
          icon('info', { size: 16 }),
          'Règles',
        )
      : null,
  )
}

/** Une ligne de la liste « Bientôt ». */
function upcomingRow(item) {
  return el(
    'div',
    { class: 'flex items-center gap-3 px-4 py-3' },
    el('span', { class: 'text-ink-600' }, icon('plus', { size: 18 })),
    el(
      'div',
      { class: 'min-w-0' },
      el('p', { class: 'text-sm font-bold text-ink-300' }, item.name),
      el('p', { class: 'text-xs text-ink-500' }, item.description),
    ),
  )
}

/** Les jeux disponibles, filtrés. */
function gamesSection(games) {
  return el(
    'section',
    { class: 'flex flex-col gap-3' },
    el('p', { class: 'label-xs' }, gamesHeading(games.length)),
    ...games.map(gameCard),
    games.length > 0 ? null : emptyState(),
  )
}

/** Le titre de la liste : le compte pendant une recherche, l'invitation sinon. */
function gamesHeading(count) {
  if (!query.trim()) return 'Choisissez votre jeu'
  if (count === 0) return 'Aucun résultat'
  return count === 1 ? '1 jeu trouvé' : `${count} jeux trouvés`
}

/** Aucun jeu ne correspond : on dit où le filtre cherche. */
function emptyState() {
  return el(
    'div',
    { class: 'card flex flex-col items-center gap-2 p-6 text-center' },
    el('span', { class: 'text-ink-600' }, icon('search', { size: 28 })),
    el('p', { class: 'text-sm font-bold text-ink-200' }, `Aucun jeu ne correspond à « ${query.trim()} »`),
    el(
      'p',
      { class: 'text-xs text-ink-500' },
      'Le filtre cherche dans le nom, l’accroche, la description et les atouts — « couleur », « double », « volée »…',
    ),
  )
}

/** Les jeux à venir, filtrés comme les autres : rien à montrer, rien à lire. */
function upcomingSection(items) {
  if (items.length === 0) return null

  return el(
    'section',
    { class: 'flex flex-col gap-3' },
    el('p', { class: 'label-xs' }, 'Bientôt'),
    el('div', { class: 'card divide-y divide-ink-800' }, items.map(upcomingRow)),
  )
}

function page() {
  const results = el('div', { class: 'flex flex-col gap-6' })

  const input = el('input', {
    type: 'search',
    value: query,
    placeholder: 'Filtrer les jeux…',
    'aria-label': 'Filtrer les jeux par nom, accroche ou description',
    autocomplete: 'off',
    enterkeyhint: 'search',
    class:
      'h-12 min-w-0 flex-1 bg-transparent text-base font-semibold text-ink-100 outline-none placeholder:text-ink-500 [&::-webkit-search-cancel-button]:appearance-none',
    onInput: (event) => {
      query = event.target.value
      refresh()
    },
    onKeyDown: (event) => {
      if (event.key !== 'Escape' || !query) return
      input.value = ''
      query = ''
      refresh()
    },
  })

  const clear = el(
    'button',
    {
      type: 'button',
      class: 'btn-icon',
      'aria-label': 'Effacer le filtre',
      title: 'Effacer le filtre',
      hidden: !query,
      onClick: () => {
        input.value = ''
        query = ''
        refresh()
        input.focus()
      },
    },
    icon('close', { size: 18 }),
  )

  /** La liste se refait ; le champ, lui, n'est jamais remplacé — le curseur y reste. */
  function refresh() {
    clear.hidden = !query
    render(
      results,
      gamesSection(searchGames(GAMES, query)),
      upcomingSection(searchGames(UPCOMING, query)),
    )
  }

  refresh()

  return el(
    'div',
    { class: 'screen' },
    el(
      'main',
      { class: 'flex flex-1 flex-col gap-6 px-4 pt-8 pb-10' },

      // ---- En-tête ----
      el(
        'header',
        { class: 'flex flex-col items-center text-center' },
        el(
          'div',
          { class: 'flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-900 text-dart-red ring-1 ring-ink-800' },
          icon('target', { size: 32 }),
        ),
        el('h1', { class: 'mt-3 text-2xl font-extrabold tracking-tight text-ink-100' }, 'Darts by JCZ'),
        el('p', { class: 'mt-1 text-sm text-ink-400' }, 'Vos jeux de fléchettes, pensés pour le tactile.'),
      ),

      // ---- Filtre ----
      el(
        'div',
        { class: 'sticky top-0 z-20 -mx-4 border-b border-ink-800 bg-ink-950/90 px-4 py-3 backdrop-blur' },
        el(
          'div',
          { class: 'flex items-center gap-1 rounded-xl border border-ink-700 bg-ink-900/70 pl-2' },
          icon('search', { size: 20, className: 'text-ink-500' }),
          input,
          clear,
        ),
      ),

      results,

      el(
        'footer',
        { class: 'mt-auto pt-4 text-center text-xs text-ink-600' },
        'Version 0.1.0 · Vos parties sont enregistrées sur cet appareil.',
      ),
    ),
  )
}

render(app, page())

// Le filtre est relu au retour sur l'onglet : le champ revient avec son texte.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) render(app, page())
})
