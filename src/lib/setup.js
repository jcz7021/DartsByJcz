/** Écran de configuration d'une partie : joueurs + options, puis lancement. */

import { el, render } from './dom.js'
import { icon } from './icons.js'
import { load, save, STORAGE_KEYS } from './storage.js'

const DEFAULT_PLAYERS = ['Joueur 1', 'Joueur 2', 'Joueur 3', 'Joueur 4']

/** Choix actif (segments, pastilles de joueurs) : le laiton marque ce qui est sélectionné. */
const CHOICE_ON = 'border-dart-amber bg-dart-amber/15 text-dart-amber'
const CHOICE_OFF = 'border-ink-700 bg-ink-900 text-ink-300'

export function createSetupScreen({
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
              options.map((option) =>
                el(
                  'div',
                  {},
                  el('p', { class: 'mb-2 text-sm font-semibold text-ink-300' }, option.label),
                  el(
                    'div',
                    { class: 'grid gap-2', style: { gridTemplateColumns: `repeat(${option.choices.length}, minmax(0, 1fr))` } },
                    option.choices.map((choice) =>
                      el(
                        'button',
                        {
                          type: 'button',
                          class: `btn h-12 border text-sm font-bold ${
                            values[option.key] === choice.value ? CHOICE_ON : CHOICE_OFF
                          }`,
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
                ),
              ),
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
