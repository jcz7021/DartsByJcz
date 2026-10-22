/** Composants d'interface partagés par les écrans de jeu. */

import { el } from './dom.js'
import { icon } from './icons.js'

export function topBar({ title, subtitle, onBack, actions = [] }) {
  return el(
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
    ...actions,
  )
}

export function iconButton(name, label, onClick, { variant = 'ghost' } = {}) {
  return el(
    'button',
    {
      type: 'button',
      class: `btn-icon ${variant === 'danger' ? 'text-dart-red' : ''}`,
      'aria-label': label,
      title: label,
      onClick,
    },
    icon(name, { size: 20 }),
  )
}

/** Bandeau de joueurs défilant horizontalement (scores en direct). */
export function playerStrip(players, activeIndex, valueFor, { subFor = null } = {}) {
  return el(
    'div',
    { class: '-mx-3 flex gap-2 overflow-x-auto px-3 pb-1' },
    players.map((player, index) => {
      const active = index === activeIndex
      return el(
        'div',
        {
          class: `flex min-w-[6.75rem] shrink-0 flex-col rounded-xl border px-3 py-2 transition ${
            active ? 'border-dart-green bg-dart-green/10' : 'border-ink-800 bg-ink-900/60'
          }`,
        },
        el(
          'span',
          {
            class: `truncate text-xs font-semibold ${active ? 'text-dart-green' : 'text-ink-400'}`,
          },
          player.name,
        ),
        el(
          'span',
          {
            class: `text-2xl font-extrabold tabular-nums ${
              active ? 'text-dart-green' : 'text-ink-200'
            }`,
          },
          valueFor(player),
        ),
        subFor ? el('span', { class: 'text-[0.6875rem] tabular-nums text-ink-400' }, subFor(player)) : null,
      )
    }),
  )
}

/** Pastilles indiquant les fléchettes restantes dans le tour. */
export function dartsDots(remaining, total = 3) {
  return el(
    'div',
    { class: 'flex items-center gap-1.5', 'aria-label': `${remaining} fléchette(s) restante(s)` },
    Array.from({ length: total }, (_, index) =>
      el('span', {
        class: `h-2.5 w-2.5 rounded-full transition ${
          index < remaining ? 'bg-dart-green' : 'bg-ink-700'
        }`,
      }),
    ),
  )
}

/** Sélecteur de multiplicateur (Simple / Double / Triple). */
export function multiplierBar(value, onSelect, { disabled = false, options = null } = {}) {
  const choices =
    options ??
    [
      { value: 1, label: 'Simple' },
      { value: 2, label: 'Double' },
      { value: 3, label: 'Triple' },
    ]

  return el(
    'div',
    { class: 'grid grid-cols-3 gap-2' },
    choices.map((choice) =>
      el(
        'button',
        {
          type: 'button',
          disabled,
          class: `btn h-12 border text-sm font-bold ${
            value === choice.value
              ? 'border-dart-amber bg-dart-amber/20 text-dart-amber'
              : 'border-ink-700 bg-ink-900/60 text-ink-300'
          }`,
          onClick: () => onSelect(choice.value),
        },
        choice.label,
      ),
    ),
  )
}

/** Barre d'actions fixée en bas — cible pouce, toujours accessible. */
export function actionBar(children) {
  return el(
    'footer',
    {
      class:
        'safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-ink-800 bg-ink-950/95 px-3 pt-3 backdrop-blur',
    },
    el('div', { class: 'mx-auto flex w-full max-w-3xl gap-2' }, children),
  )
}

/** Boîte de dialogue de confirmation (Promise<boolean>). */
export function confirmDialog({
  title,
  message,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  tone = 'primary',
}) {
  return new Promise((resolve) => {
    let overlay

    const close = (result) => {
      document.removeEventListener('keydown', onKey)
      overlay?.remove()
      resolve(result)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') close(false)
    }

    overlay = el(
      'div',
      {
        class:
          'fixed inset-0 z-50 flex items-end justify-center bg-ink-950/80 p-4 backdrop-blur-sm sm:items-center',
        onClick: (event) => {
          if (event.target === overlay) close(false)
        },
      },
      el(
        'div',
        { class: 'card w-full max-w-sm bg-ink-900 p-5', role: 'dialog', 'aria-modal': 'true' },
        el('h2', { class: 'text-lg font-bold text-ink-100' }, title),
        message ? el('p', { class: 'mt-2 text-sm text-ink-400' }, message) : null,
        el(
          'div',
          { class: 'mt-5 flex gap-2' },
          el('button', { type: 'button', class: 'btn btn-ghost btn-lg flex-1', onClick: () => close(false) }, cancelLabel),
          el(
            'button',
            {
              type: 'button',
              class: `btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'} btn-lg flex-1`,
              onClick: () => close(true),
            },
            confirmLabel,
          ),
        ),
      ),
    )

    document.body.append(overlay)
    document.addEventListener('keydown', onKey)
    overlay.querySelector('button')?.focus()
  })
}

/** Fenêtre d'information défilante (règles, aide). Se ferme au clic ou sur Échap. */
export function infoDialog({ title, subtitle = null, children = [], closeLabel = 'Compris' }) {
  return new Promise((resolve) => {
    let overlay

    const close = () => {
      document.removeEventListener('keydown', onKey)
      overlay?.remove()
      resolve()
    }
    const onKey = (event) => {
      if (event.key === 'Escape') close()
    }

    overlay = el(
      'div',
      {
        class:
          'fixed inset-0 z-50 flex items-end justify-center bg-ink-950/80 p-4 backdrop-blur-sm sm:items-center',
        onClick: (event) => {
          if (event.target === overlay) close()
        },
      },
      el(
        'div',
        {
          class: 'card max-h-[85vh] w-full max-w-sm overflow-y-auto bg-ink-900 p-5',
          role: 'dialog',
          'aria-modal': 'true',
        },
        el('h2', { class: 'text-lg font-bold text-ink-100' }, title),
        subtitle ? el('p', { class: 'mt-1 text-sm text-ink-400' }, subtitle) : null,
        el('div', { class: 'mt-4 flex flex-col gap-3' }, children),
        el(
          'button',
          { type: 'button', class: 'btn btn-primary btn-lg mt-5 w-full', onClick: close },
          closeLabel,
        ),
      ),
    )

    document.body.append(overlay)
    document.addEventListener('keydown', onKey)
    overlay.querySelector('button')?.focus()
  })
}

/** Écran de fin de partie. */
export function resultView({ eyebrow, headline, subtitle, children = [], onRestart, restartLabel = 'Revanche' }) {
  return el(
    'div',
    { class: 'screen' },
    el(
      'main',
      { class: 'flex flex-1 flex-col items-center justify-center gap-6 px-4 py-8' },
      el(
        'div',
        { class: 'flex h-20 w-20 items-center justify-center rounded-full bg-dart-amber/15 text-dart-amber' },
        icon('trophy', { size: 40 }),
      ),
      el(
        'div',
        { class: 'text-center' },
        el('p', { class: 'label-xs' }, eyebrow),
        el('h1', { class: 'mt-1 text-3xl font-extrabold text-ink-100' }, headline),
        subtitle ? el('p', { class: 'mt-1 text-sm text-ink-400' }, subtitle) : null,
      ),
      el('div', { class: 'flex w-full max-w-md flex-col gap-2' }, children),
      el(
        'div',
        { class: 'flex w-full max-w-md flex-col gap-2 pt-2' },
        el('button', { type: 'button', class: 'btn btn-primary btn-lg w-full', onClick: onRestart }, icon('refresh'), restartLabel),
        el('a', { class: 'btn btn-ghost btn-lg w-full', href: '/index.html' }, 'Retour à l’accueil'),
      ),
    ),
  )
}

/** Carte de statistiques d'un joueur. */
export function statCard(title, entries, { highlight = false } = {}) {
  return el(
    'div',
    { class: `card p-4 ${highlight ? 'border-dart-amber/50 bg-dart-amber/5' : ''}` },
    el('p', { class: 'truncate text-sm font-bold text-ink-100' }, title),
    el(
      'dl',
      { class: 'mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5' },
      entries.map(([label, value]) => [
        el('dt', { class: 'text-xs text-ink-400' }, label),
        el('dd', { class: 'text-right text-sm font-semibold tabular-nums text-ink-200' }, value),
      ]),
    ),
  )
}
