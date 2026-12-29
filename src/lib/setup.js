/** Écran de configuration d'une partie : joueurs + options, puis lancement. */

import { el, render } from './dom.js'
import { icon } from './icons.js'
import { load, save, STORAGE_KEYS } from './storage.js'
import { ORIENTATIONS, orientationOf } from '../data/games.js'

const DEFAULT_PLAYERS = ['Joueur 1', 'Joueur 2', 'Joueur 3', 'Joueur 4']

/** Choix actif (segments, pastilles de joueurs) : le laiton marque ce qui est sélectionné. */
const CHOICE_ON = 'border-dart-amber bg-dart-amber/15 text-dart-amber'
const CHOICE_OFF = 'border-ink-700 bg-ink-900 text-ink-300'

/*
 * Visibilité des deux états de l'encart selon le sens courant de l'écran.
 * Les variantes `portrait:` / `landscape:` de Tailwind le font en CSS : rien
 * à recalculer quand la tablette pivote. Classes littérales pour le scanner.
 */
const HINT_VISIBILITY = {
  landscape: {
    match: 'portrait:hidden',
    mismatch: 'landscape:hidden',
  },
  portrait: {
    match: 'landscape:hidden',
    mismatch: 'portrait:hidden',
  },
}

/**
 * Encart de sens conseillé, en tête de la fiche du jeu. Pour un jeu qui n'est
 * confortable que dans un sens, il est mis en avant (laiton) et dit si la
 * tablette est déjà dans le bon sens ou s'il faut la tourner.
 */
function orientationCallout(orientation) {
  const info = ORIENTATIONS[orientation] ?? ORIENTATIONS.both

  if (orientation !== 'landscape' && orientation !== 'portrait') {
    return el(
      'div',
      { class: 'card flex items-center gap-3 p-3.5 lg:col-span-2' },
      el(
        'span',
        { class: 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-800 text-ink-300' },
        icon(info.icon, { size: 22 }),
      ),
      el(
        'div',
        { class: 'min-w-0' },
        el('p', { class: 'text-sm font-bold text-ink-200' }, 'Confortable dans les deux sens'),
        el('p', { class: 'mt-0.5 text-xs leading-relaxed text-ink-400' }, info.advice),
      ),
    )
  }

  const show = HINT_VISIBILITY[orientation]
  return el(
    'div',
    {
      class:
        'flex items-center gap-3 rounded-2xl border border-dart-amber/45 bg-dart-amber/10 p-3.5 lg:col-span-2',
    },
    el(
      'span',
      { class: 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-dart-amber/15 text-dart-amber' },
      icon(info.icon, { size: 22 }),
    ),
    el(
      'div',
      { class: 'min-w-0 flex-1' },
      el(
        'div',
        { class: 'flex flex-wrap items-center gap-x-2 gap-y-1' },
        el('p', { class: 'text-sm font-bold text-dart-amber' }, `Format conseillé : ${info.label}`),
        // Bon sens = sauge, mauvais sens = brique : le statut se lit d'un coup d'œil.
        el(
          'span',
          {
            class: `inline-flex items-center gap-1 rounded-full border border-dart-green/35 bg-dart-green/15 px-2 py-0.5 text-xs font-bold text-dart-green ${show.match}`,
          },
          icon('check', { size: 12 }),
          'Vous êtes dans le bon sens',
        ),
        el(
          'span',
          {
            // Fond sombre plutôt que rouge teinté : sur la carte ambre, le rouge
            // garde ainsi 5,8:1 de contraste (contre 4,2:1 sur un fond rouge/15).
            class: `inline-flex items-center gap-1 rounded-full border border-dart-red/50 bg-ink-950/45 px-2 py-0.5 text-xs font-bold text-dart-red ${show.mismatch}`,
          },
          icon('rotate', { size: 12 }),
          'Tablette à tourner',
        ),
      ),
      el(
        'p',
        { class: `mt-1 text-xs leading-relaxed text-ink-200 ${show.match}` },
        'Vous êtes dans le bon sens : le pavé et les panneaux tiennent à l’écran.',
      ),
      el(
        'p',
        { class: `mt-1 text-xs leading-relaxed text-ink-200 ${show.mismatch}` },
        info.advice,
      ),
    ),
  )
}

export function createSetupScreen({
  id = null,
  title,
  subtitle,
  options = [],
  minPlayers = 2,
  maxPlayers = 8,
  onStart,
  onBack,
}) {
  const remembered = load(STORAGE_KEYS.players)
  const names =
    Array.isArray(remembered) && remembered.length >= minPlayers
      ? remembered.slice(0, maxPlayers)
      : DEFAULT_PLAYERS.slice(0, Math.max(minPlayers, 2))

  const values = Object.fromEntries(options.map((option) => [option.key, option.value]))
  const host = el('div', { class: 'screen' })

  // Les raccourcis de joueurs suivent la limite du jeu : un duel à deux joueurs
  // ne propose pas de pastille à trois.
  const presets = [2, 3, 4].filter((preset) => preset <= maxPlayers)

  function update() {
    const count = names.length
    render(
      host,
      el(
        'header',
        { class: 'topbar' },
        el(
          'button',
          { type: 'button', class: 'btn-icon', 'aria-label': 'Retour', onClick: onBack },
          icon('back', { size: 24 }),
        ),
        el(
          'div',
          { class: 'min-w-0 flex-1' },
          el('h1', { class: 'truncate text-base font-bold text-ink-100' }, title),
          subtitle ? el('p', { class: 'truncate text-xs text-ink-400' }, subtitle) : null,
        ),
      ),

      // Sur tablette en paysage : joueurs à gauche, options et bouton de
      // lancement à droite. Sur téléphone, tout s'empile.
      el(
        'main',
        {
          class:
            'mx-auto grid w-full max-w-6xl flex-1 content-start gap-4 px-3 pt-4 pb-6 lg:grid-cols-2 lg:gap-5 lg:px-6 lg:pt-5',
        },

        // ---- Sens conseillé ----
        orientationCallout(orientationOf(id)),

        // ---- Joueurs ----
        el(
          'section',
          { class: 'card p-4 lg:row-span-2 lg:p-5' },
          el(
            'div',
            { class: 'mb-3 flex items-center justify-between' },
            el('h2', { class: 'label-xs' }, 'Joueurs'),
            el('span', { class: 'text-xs tabular-nums text-ink-400' }, `${count} / ${maxPlayers}`),
          ),

          el(
            'ul',
            { class: 'flex flex-col gap-2' },
            names.map((name, index) =>
              el(
                'li',
                { class: 'flex items-center gap-2' },
                el(
                  'span',
                  {
                    class:
                      'flex h-12 w-10 shrink-0 items-center justify-center rounded-lg bg-ink-800 text-sm font-bold tabular-nums text-ink-300',
                  },
                  index + 1,
                ),
                el('input', {
                  type: 'text',
                  value: name,
                  maxlength: 16,
                  autocomplete: 'off',
                  'aria-label': `Nom du joueur ${index + 1}`,
                  class:
                    'h-12 min-w-0 flex-1 rounded-lg border border-ink-700 bg-ink-850 px-3 text-base font-semibold text-ink-100 outline-none placeholder:text-ink-500 focus:border-dart-amber',
                  placeholder: `Joueur ${index + 1}`,
                  onInput: (event) => {
                    names[index] = event.target.value
                  },
                }),
                el(
                  'button',
                  {
                    type: 'button',
                    class: 'btn-icon text-dart-red',
                    'aria-label': `Retirer le joueur ${index + 1}`,
                    disabled: count <= minPlayers,
                    onClick: () => {
                      names.splice(index, 1)
                      update()
                    },
                  },
                  icon('close', { size: 18 }),
                ),
              ),
            ),
          ),

          el(
            'div',
            { class: 'mt-4 flex flex-wrap gap-2' },
            el(
              'button',
              {
                type: 'button',
                class: 'btn btn-ghost h-12 px-4 text-sm',
                disabled: count >= maxPlayers,
                onClick: () => {
                  names.push(`Joueur ${count + 1}`)
                  update()
                },
              },
              icon('plus', { size: 18 }),
              'Ajouter un joueur',
            ),
            el(
              'div',
              { class: 'flex items-center gap-2 pl-1' },
              el('span', { class: 'mr-1 text-xs font-semibold text-ink-400' }, 'Raccourci'),
              presets.map((preset) =>
                el(
                  'button',
                  {
                    type: 'button',
                    class: `btn h-12 w-12 border text-sm font-bold tabular-nums ${count === preset ? CHOICE_ON : CHOICE_OFF}`,
                    'aria-label': `${preset} joueurs`,
                    'aria-pressed': count === preset ? 'true' : 'false',
                    onClick: () => {
                      while (names.length > preset) names.pop()
                      while (names.length < preset) names.push(`Joueur ${names.length + 1}`)
                      update()
                    },
                  },
                  `${preset}`,
                ),
              ),
            ),
          ),
        ),

        // ---- Options ----
        options.length
          ? el(
              'section',
              { class: 'card flex flex-col gap-4 p-4 lg:p-5' },
              el('h2', { class: 'label-xs' }, 'Options'),
              options.map((option) => {
                const columns = option.columns ?? option.choices.length
                const wrapped = columns < option.choices.length
                const selected = option.choices.find((choice) => choice.value === values[option.key])
                const hint = selected?.hint ?? option.hint ?? null

                return el(
                  'div',
                  {},
                  el('p', { class: 'mb-2 text-sm font-semibold text-ink-300' }, option.label),
                  el(
                    'div',
                    { class: 'grid gap-2', style: { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } },
                    option.choices.map((choice) =>
                      el(
                        'button',
                        {
                          type: 'button',
                          class: `btn border font-bold ${
                            wrapped
                              ? 'h-auto min-h-12 px-2 py-2 text-center text-xs leading-tight sm:text-sm'
                              : 'h-12 text-sm'
                          } ${values[option.key] === choice.value ? CHOICE_ON : CHOICE_OFF}`,
                          'aria-pressed': values[option.key] === choice.value ? 'true' : 'false',
                          onClick: () => {
                            values[option.key] = choice.value
                            update()
                          },
                        },
                        choice.label,
                      ),
                    ),
                  ),
                  hint ? el('p', { class: 'mt-2 text-xs leading-relaxed text-ink-400' }, hint) : null,
                )
              }),
            )
          : null,

        el(
          'button',
          {
            type: 'button',
            class: 'btn btn-primary btn-lg w-full',
            onClick: () => {
              const cleaned = names.map((name, index) => name.trim() || `Joueur ${index + 1}`)
              save(STORAGE_KEYS.players, cleaned)
              onStart(cleaned, { ...values })
            },
          },
          icon('play', { size: 18 }),
          'Commencer la partie',
        ),
      ),
    )
  }

  update()
  return host
}
