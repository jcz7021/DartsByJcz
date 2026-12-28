/** Page d'accueil : le catalogue des jeux, filtrable, en grille adaptée à la tablette. */

import '../style.css'
import { el, render, $ } from '../lib/dom.js'
import { icon } from '../lib/icons.js'
import { load } from '../lib/storage.js'
import { infoDialog } from '../lib/ui.js'
import { ACCENTS, GAMES, ORIENTATIONS, UPCOMING, searchGames } from '../data/games.js'
import { RULES } from '../rules/index.js'

const app = $('#app')

/** Le filtre en cours, gardé hors de l'arbre : la saisie survit aux réaffichages. */
let query = ''

/** Une partie non terminée est-elle enregistrée pour ce jeu ? */
function isInProgress(game) {
  const saved = load(game.storageKey)
  return Boolean(saved?.players?.length && !saved.finished)
}

/**
 * Une carte du catalogue. Toute la carte est cliquable (le lien s'étend sur
 * elle par son pseudo-élément) ; seul le bouton « Règles » reprend la main.
 */
function gameCard(game) {
  const accent = ACCENTS[game.accent] ?? ACCENTS.green
  const resumable = isInProgress(game)
  const rules = RULES[game.id]
  const orientation = ORIENTATIONS[game.orientation] ?? ORIENTATIONS.both
  const oneWay = game.orientation === 'landscape' || game.orientation === 'portrait'

  return el(
    'article',
    {
      class: `card relative flex flex-col transition duration-150 hover:border-ink-600 active:scale-[0.99] ${
        resumable ? 'border-dart-amber/45' : ''
      } ${accent.border}`,
    },
    el(
      'a',
      {
        href: game.href,
        class:
          'group flex flex-1 flex-col p-4 pb-3 after:absolute after:inset-0 after:content-[\'\'] sm:p-5 sm:pb-3',
      },
      el(
        'div',
        { class: 'flex items-start gap-3.5' },
        el(
          'div',
          {
            class: `flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${accent.tile}`,
          },
          // Chaque jeu peut porter son propre pictogramme ; la cible est le défaut.
          icon(game.icon ?? 'target', { size: 26 }),
        ),
        el(
          'div',
          { class: 'min-w-0 flex-1 pt-0.5' },
          el('h2', { class: 'text-lg leading-tight font-extrabold tracking-tight text-ink-100 sm:text-xl' }, game.name),
          el('p', { class: 'mt-1 text-sm font-medium text-ink-400' }, game.tagline),
        ),
        el(
          'span',
          {
            class:
              'mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink-700 text-ink-400 transition group-hover:border-dart-amber/60 group-hover:bg-dart-amber/10 group-hover:text-dart-amber',
          },
          icon('forward', { size: 18 }),
        ),
      ),
      el('p', { class: 'mt-3 line-clamp-2 text-sm leading-relaxed text-ink-300' }, game.description),
      el(
        'span',
        { class: 'mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-bold text-dart-amber' },
        resumable ? 'Reprendre la partie' : 'Jouer',
        icon('play', { size: 12 }),
      ),
    ),
    el(
      'div',
      {
        class: 'pointer-events-none relative z-10 flex flex-wrap items-center gap-2 px-4 pb-4 sm:px-5 sm:pb-5',
      },
      el('span', { class: 'chip' }, icon('users', { size: 14 }), game.players),
      // Sens conseillé : laiton quand un seul sens convient, neutre sinon.
      el(
        'span',
        {
          class: `chip ${oneWay ? 'border-dart-amber/40 bg-dart-amber/10 text-dart-amber' : ''}`,
          title: orientation.advice,
        },
        icon(orientation.icon, { size: 14 }),
        oneWay ? `${orientation.label} conseillé` : orientation.label,
      ),
      ...game.features.map((feature) => el('span', { class: 'chip hidden md:inline-flex' }, feature)),
      el(
        'div',
        { class: 'ml-auto flex items-center gap-2.5' },
        resumable
          ? el('span', { class: 'rounded-full bg-dart-amber/15 px-2.5 py-1 text-xs font-bold text-dart-amber' }, 'Partie en cours')
          : null,
        rules
          ? el(
              'button',
              {
                type: 'button',
                class: 'btn btn-ghost pointer-events-auto h-11 px-3.5 text-sm',
                'aria-label': `Règles de ${game.name}`,
                title: `Règles de ${game.name}`,
                onClick: () => infoDialog(rules()),
              },
              icon('info', { size: 16 }),
              'Règles',
            )
          : null,
      ),
    ),
  )
}

/** Une ligne de la liste « Bientôt ». */
function upcomingRow(item) {
  return el(
    'div',
    { class: 'flex items-center gap-3 px-4 py-3' },
    el('span', { class: 'text-ink-500' }, icon('plus', { size: 18 })),
    el(
      'div',
      { class: 'min-w-0' },
      el('p', { class: 'text-sm font-bold text-ink-200' }, item.name),
      el('p', { class: 'text-xs text-ink-400' }, item.description),
    ),
  )
}

/** Les jeux disponibles, filtrés. */
function gamesSection(games) {
  return el(
    'section',
    { class: 'flex flex-col gap-3' },
    el('div', { class: 'flex items-baseline justify-between gap-4 px-0.5' }, el('h2', { class: 'label-xs' }, gamesHeading(games.length))),
    games.length > 0
      ? el('div', { class: 'grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3' }, games.map(gameCard))
      : emptyState(),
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
    { class: 'card flex flex-col items-center gap-2 p-8 text-center' },
    el('span', { class: 'text-ink-500' }, icon('search', { size: 28 })),
    el('p', { class: 'text-sm font-bold text-ink-200' }, `Aucun jeu ne correspond à « ${query.trim()} »`),
    el(
      'p',
      { class: 'max-w-md text-sm text-ink-400' },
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
    el('h2', { class: 'label-xs px-0.5' }, 'Bientôt'),
    el('div', { class: 'card grid gap-x-6 px-1 py-1 sm:grid-cols-2' }, items.map(upcomingRow)),
  )
}

function page() {
  const results = el('div', { class: 'flex flex-col gap-8' })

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
    const found = searchGames(GAMES, query)
    render(results, gamesSection(found), upcomingSection(searchGames(UPCOMING, query)))
  }

  refresh()

  return el(
    'div',
    { class: 'screen' },

    // ---- En-tête : marque et filtre, épinglés ensemble ----
    el(
      'header',
      { class: 'safe-top sticky top-0 z-30 border-b border-ink-800 bg-ink-950/90 backdrop-blur' },
      el(
        'div',
        {
          class:
            'mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:gap-8 lg:px-6',
        },
        el(
          'div',
          { class: 'flex items-center gap-3' },
          el(
            'div',
            {
              class:
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-dart-amber ring-1 ring-ink-700',
            },
            icon('target', { size: 24 }),
          ),
          el(
            'div',
            { class: 'min-w-0' },
            el('h1', { class: 'text-lg leading-tight font-extrabold tracking-tight text-ink-100' }, 'Darts by JCZ'),
            el('p', { class: 'hidden text-sm text-ink-400 sm:block' }, 'Vos jeux de fléchettes, pensés pour le tactile.'),
          ),
        ),
        el(
          'div',
          {
            class:
              'flex items-center gap-1 rounded-xl border border-ink-700 bg-ink-900 pr-1 pl-3 transition focus-within:border-dart-amber/60 lg:ml-auto lg:w-full lg:max-w-md',
          },
          icon('search', { size: 20, className: 'text-ink-400' }),
          input,
          clear,
        ),
      ),
    ),

    el(
      'main',
      { class: 'mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 pt-5 pb-10 lg:px-6 lg:pt-6' },

      results,

      el(
        'footer',
        { class: 'mt-auto pt-2 text-center text-xs text-ink-500' },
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
