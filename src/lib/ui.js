/** Composants d'interface partagés par les écrans de jeu. */

import { el } from './dom.js'
import { icon } from './icons.js'
import './native.js'
import { GAMES, ORIENTATIONS } from '../data/games.js'

/**
 * Rappel affiché dans la barre du haut quand le jeu a un sens conseillé et
 * que l'appareil est tenu dans l'autre. Purement CSS (variantes `portrait:` /
 * `landscape:`) : le rappel suit la rotation de l'écran sans re-rendu, et
 * reste discret sur téléphone. Les classes sont écrites en toutes lettres
 * pour que le scanner de Tailwind les trouve.
 */
const REMINDER_VISIBILITY = {
  landscape: 'min-[700px]:portrait:inline-flex landscape:hidden',
  portrait: 'min-[700px]:landscape:inline-flex portrait:hidden',
}

function orientationReminder() {
  const page = window.location.pathname.split('/').pop() ?? ''
  const game = GAMES.find((entry) => entry.id === page.replace(/\.html$/, ''))
  const orientation = game?.orientation
  if (orientation !== 'landscape' && orientation !== 'portrait') return null

  const info = ORIENTATIONS[orientation]
  return el(
    'span',
    {
      // Brique, comme le statut « Tablette à tourner » de la fiche : ce rappel
      // ne s'affiche que dans le mauvais sens.
      class: `hidden h-8 shrink-0 items-center gap-1.5 rounded-full border border-dart-red/45 bg-dart-red/10 px-2.5 text-xs font-bold text-dart-red ${REMINDER_VISIBILITY[orientation]}`,
      title: info.advice,
    },
    icon('rotate', { size: 14 }),
    info.label,
  )
}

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
    orientationReminder(),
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

/**
 * Zone de jeu commune : bandeau de joueurs en tête, puis deux colonnes.
 * Sur téléphone, tout s'empile (panneaux puis pavé). Dès qu'il y a la place —
 * tablette en paysage —, les panneaux de suivi restent à gauche et le pavé,
 * toujours sous les yeux et sous le pouce, occupe la colonne de droite.
 */
export function playArea({ header = null, panels, controls, tallBar = false, panelsSplit = false }) {
  const list = (content) => (Array.isArray(content) ? content : [content])
  return el(
    'main',
    {
      class: `play-area${tallBar ? ' play-area-tall' : ''}${panelsSplit ? ' play-area-split' : ''}`,
    },
    header ? el('div', { class: 'play-head' }, header) : null,
    el('div', { class: 'play-panels' }, list(panels)),
    el('div', { class: 'play-controls' }, list(controls)),
  )
}

/**
 * Ramène la tuile du joueur actif au centre du bandeau quand celui-ci déborde
 * (5 joueurs et plus) : le tour du joueur suivant ne se joue pas hors écran.
 * Le calcul se fait après le montage, sans déplacer la page elle-même.
 */
export function revealActivePlayer(strip) {
  const activeCard = strip?.querySelector('.player-card-active')
  if (!activeCard) return
  requestAnimationFrame(() => {
    if (!strip.isConnected) return
    if (strip.scrollWidth <= strip.clientWidth + 1) return
    const frame = strip.getBoundingClientRect()
    const card = activeCard.getBoundingClientRect()
    const offset = card.left + card.width / 2 - (frame.left + frame.width / 2)
    strip.scrollLeft += offset
  })
}

/**
 * Bandeau des joueurs (scores en direct). Il défile sur téléphone ; sur
 * tablette, chaque joueur a sa tuile et le joueur actif passe à l'ambre.
 */
export function playerStrip(players, activeIndex, valueFor, { subFor = null } = {}) {
  const strip = el(
    'div',
    { class: 'player-strip' },
    players.map((player, index) => {
      const active = index === activeIndex
      return el(
        'div',
        {
          class: `player-card ${active ? 'player-card-active' : ''}`,
        },
        el(
          'span',
          {
            class: `player-name ${active ? 'text-dart-amber' : 'text-ink-300'}`,
          },
          player.name,
        ),
        el('span', { class: `player-value ${active ? 'text-dart-amber' : 'text-ink-100'}` }, valueFor(player)),
        subFor ? el('span', { class: 'player-sub' }, subFor(player)) : null,
      )
    }),
  )
  revealActivePlayer(strip)
  return strip
}

/** Pastilles indiquant les fléchettes restantes dans le tour. */
export function dartsDots(remaining, total = 3) {
  return el(
    'div',
    { class: 'flex items-center gap-1.5', 'aria-label': `${remaining} fléchette(s) restante(s)` },
    Array.from({ length: total }, (_, index) =>
      el('span', {
        class: `h-2.5 w-2.5 rounded-full transition ${
          index < remaining ? 'bg-dart-amber' : 'bg-ink-600'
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
              : 'border-ink-700 bg-ink-900 text-ink-300'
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
      class: 'action-bar',
    },
    el('div', { class: 'action-bar-inner' }, children),
  )
}

/* ------------------------------------------------------------------ */
/* Verrou de défilement de l'arrière-plan                              */
/* ------------------------------------------------------------------ */

/*
 * Une modale ouverte, la page derrière ne doit plus bouger : ni sous le doigt
 * posé sur le voile, ni par effet de chaînage quand la modale atteint sa fin.
 * On fige le body à sa position de défilement (seul moyen fiable sur iPad,
 * où `overflow: hidden` ne bloque pas le geste), et on le remet exactement où
 * il était à la fermeture. Un compteur permet d'empiler deux dialogues sans
 * que le premier fermé ne libère le verrou de l'autre.
 */
let scrollLocks = 0
let lockedScrollY = 0
let savedBodyStyle = null
let savedHtmlOverflow = ''

function lockBackgroundScroll() {
  if (scrollLocks === 0) {
    const body = document.body
    const html = document.documentElement
    lockedScrollY = window.scrollY
    savedBodyStyle = body.getAttribute('style')
    savedHtmlOverflow = html.style.overflow

    // Sur ordinateur, la barre de défilement disparaît avec le body figé :
    // on réserve sa largeur pour que la page ne saute pas horizontalement.
    const gutter = window.innerWidth - html.clientWidth

    body.style.position = 'fixed'
    body.style.top = `-${lockedScrollY}px`
    body.style.left = '0'
    body.style.right = '0'
    body.style.width = '100%'
    if (gutter > 0) body.style.paddingRight = `${gutter}px`
    html.style.overflow = 'hidden'
  }
  scrollLocks += 1

  let released = false
  return () => {
    if (released) return
    released = true
    scrollLocks -= 1
    if (scrollLocks > 0) return

    if (savedBodyStyle === null) document.body.removeAttribute('style')
    else document.body.setAttribute('style', savedBodyStyle)
    document.documentElement.style.overflow = savedHtmlOverflow
    savedBodyStyle = null
    window.scrollTo(0, lockedScrollY)
  }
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
      unlockScroll()
      resolve(result)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') close(false)
    }

    overlay = el(
      'div',
      {
        class: 'dialog-overlay',
        onClick: (event) => {
          if (event.target === overlay) close(false)
        },
      },
      el(
        'div',
        { class: 'dialog-card', role: 'dialog', 'aria-modal': 'true' },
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

    const unlockScroll = lockBackgroundScroll()
    document.body.append(overlay)
    document.addEventListener('keydown', onKey)
    // Le premier bouton vit en bas de la fiche : sans preventScroll, le
    // navigateur ferait défiler la carte jusqu'à lui à l'ouverture.
    overlay.querySelector('button')?.focus({ preventScroll: true })
  })
}

/** Fenêtre d'information défilante (règles, aide). Se ferme au clic ou sur Échap. */
export function infoDialog({ title, subtitle = null, children = [], closeLabel = 'Compris' }) {
  return new Promise((resolve) => {
    let overlay

    const close = () => {
      document.removeEventListener('keydown', onKey)
      overlay?.remove()
      unlockScroll()
      resolve()
    }
    const onKey = (event) => {
      if (event.key === 'Escape') close()
    }

    overlay = el(
      'div',
      {
        class: 'dialog-overlay',
        onClick: (event) => {
          if (event.target === overlay) close()
        },
      },
      el(
        'div',
        {
          class: 'dialog-card max-h-[85vh] overflow-y-auto',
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

    const unlockScroll = lockBackgroundScroll()
    document.body.append(overlay)
    document.addEventListener('keydown', onKey)
    // Une fiche de règles plus haute que la modale doit s'ouvrir en haut, pas
    // sur le bouton « Compris » qui la referme.
    overlay.querySelector('button')?.focus({ preventScroll: true })
    const card = overlay.querySelector('[role="dialog"]')
    if (card) card.scrollTop = 0
  })
}

/**
 * Écran de fin de partie.
 * `extraActions` : boutons supplémentaires (ex. départage au Bull), affichés
 * avant « Revanche » — qui passe alors en action secondaire.
 */
export function resultView({
  eyebrow,
  headline,
  subtitle,
  children = [],
  onRestart,
  restartLabel = 'Revanche',
  extraActions = [],
}) {
  return el(
    'div',
    { class: 'screen' },
    el(
      'main',
      { class: 'mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-6 px-4 py-8' },
      el(
        'div',
        { class: 'flex h-20 w-20 items-center justify-center rounded-full bg-dart-amber/15 text-dart-amber' },
        icon('trophy', { size: 40 }),
      ),
      el(
        'div',
        { class: 'text-center' },
        el('p', { class: 'label-xs' }, eyebrow),
        el('h1', { class: 'mt-1 text-3xl font-extrabold tracking-tight text-ink-100 sm:text-4xl' }, headline),
        subtitle ? el('p', { class: 'mt-1 text-sm text-ink-400' }, subtitle) : null,
      ),
      el(
        'div',
        { class: 'result-grid' },
        children.map((child) =>
          child?.tagName === 'P' ? el('div', { class: 'result-note text-center' }, child) : child,
        ),
      ),
      el(
        'div',
        { class: 'flex w-full flex-col gap-2 pt-2 sm:max-w-xl sm:flex-row sm:flex-wrap sm:justify-center' },
        ...extraActions,
        el(
          'button',
          {
            type: 'button',
            class: `btn btn-lg w-full sm:w-56 ${extraActions.length ? 'btn-ghost' : 'btn-primary'}`,
            onClick: onRestart,
          },
          icon('refresh'),
          restartLabel,
        ),
        el('a', { class: 'btn btn-ghost btn-lg w-full sm:w-56', href: '/index.html' }, 'Retour à l’accueil'),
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
