/** Écran de configuration d'une partie : joueurs + options, puis lancement. */

import { el, render } from './dom.js'
import { icon } from './icons.js'
import { load, save, STORAGE_KEYS } from './storage.js'

const DEFAULT_PLAYERS = ['Joueur 1', 'Joueur 2', 'Joueur 3', 'Joueur 4']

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

      el(
        'main',
        { class: 'flex flex-1 flex-col gap-5 px-3 pt-4 pb-6' },

        // ---- Joueurs ----
        el(
          'section',
          { class: 'card p-4' },
          el(
            'div',
            { class: 'mb-3 flex items-center justify-between' },
            el('p', { class: 'label-xs' }, 'Joueurs'),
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
                      'flex h-11 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-800 text-sm font-bold tabular-nums text-ink-400',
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
                    'h-11 min-w-0 flex-1 rounded-lg border border-ink-700 bg-ink-850 px-3 text-base font-semibold text-ink-100 outline-none placeholder:text-ink-500 focus:border-dart-green',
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
            { class: 'mt-3 flex flex-wrap gap-2' },
            el(
              'button',
              {
                type: 'button',
                class: 'btn btn-ghost h-11 px-4 text-sm',
                disabled: count >= maxPlayers,
                onClick: () => {
                  names.push(`Joueur ${count + 1}`)
                  update()
                },
              },
              icon('plus', { size: 18 }),
              'Ajouter un joueur',
            ),
            presets.map((preset) =>
              el(
                'button',
                {
                  type: 'button',
                  class: `btn h-11 border px-4 text-sm ${
                    count === preset
                      ? 'border-dart-green bg-dart-green/15 text-dart-green'
                      : 'border-ink-700 bg-ink-900/60 text-ink-300'
                  }`,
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

        // ---- Options ----
        options.length
          ? el(
              'section',
              { class: 'card flex flex-col gap-4 p-4' },
              el('p', { class: 'label-xs' }, 'Options'),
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
                            values[option.key] === choice.value
                              ? 'border-dart-green bg-dart-green/15 text-dart-green'
                              : 'border-ink-700 bg-ink-900/60 text-ink-300'
                          }`,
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

        el('div', { class: 'flex-1' }),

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
