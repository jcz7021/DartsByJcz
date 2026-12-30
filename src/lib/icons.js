/** Icônes SVG inline (trait, 24×24) — aucune dépendance externe. */

const PATHS = {
  back: 'M15 18l-6-6 6-6',
  forward: 'M9 6l6 6-6 6',
  refresh: 'M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M20 6L9 17l-5-5',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M22 21v-2a4 4 0 0 0-3-3.87',
  play: 'M6 4l14 8-14 8V4z',
  target:
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v5M12 8h.01',
  stats: 'M4 20V10M10 20V4M16 20v-6M22 20H2',
  arrow: 'M12 19V5M5 12l7-7 7 7',
  'arrow-down': 'M12 5v14M5 12l7 7 7-7',
  half: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 3v18',
  gauge: 'M4 18a8 8 0 0 1 16 0M12 18l4.5-5.5M12 18h.01',
  roulette:
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 3v6M12 15v6M3 12h6M15 12h6M12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  search: 'M11 3.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15ZM16.3 16.3L21 21',
  vault: 'M4 4h16v16H4zM14 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM17 10v4',
  lock: 'M8 11V7a4 4 0 0 1 8 0v4M5 11h14v10H5zM12 15v2',
  unlock: 'M8 11V7a4 4 0 0 1 7.9-.9M5 11h14v10H5zM12 15v2',
  rainbow: 'M3 19a9 9 0 0 1 18 0M7 19a5 5 0 0 1 10 0M11 19a1 1 0 0 1 2 0',
  onde: 'M9.5 12a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0' +
    'M5.5 12a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0' +
    'M3 8.5V5M3 5h3.5M21 15.5V19M21 19h-3.5',
  palette:
    'M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.28-.44-.65-.44-1.12a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.55C21.96 6.01 17.46 2 12 2Z' +
    'M13.5 6.5h.01M17.5 10.5h.01M8.5 7.5h.01M6.5 12.5h.01',
  hourglass:
    'M5 2h14M5 22h14M17 2v4.17a2 2 0 0 1-.59 1.42L12 12l-4.41-4.41A2 2 0 0 1 7 6.17V2' +
    'M7 22v-4.17a2 2 0 0 1 .59-1.42L12 12l4.41 4.41a2 2 0 0 1 .59 1.42V22',
  domino:
    'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z' +
    'M5 12h14M9.5 7.5h.01M14.5 7.5h.01M9.5 16.5h.01M14.5 16.5h.01',
  contrast:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 7a5 5 0 0 0 0 10V7Z',
  thermometer: 'M14 14.76V4a2 2 0 0 0-4 0v10.76a4 4 0 1 0 4 0ZM12 8v7',
  parity:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 2v20' +
    'M7.5 8.5h.01M7.5 15.5h.01M16.5 8.5h.01M16.5 15.5h.01',
  triad:
    'M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6' +
    'M6.5 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6' +
    'M17.5 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  checker: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  ring: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v.01M16.3 9.5v.01M16.3 14.5v.01M12 17v.01M7.7 14.5v.01M7.7 9.5v.01',
  between: 'M5 4v16M19 4v16M8 12h8M13 9l3 3-3 3',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
  flag: 'M5 21V4M5 4h12l-2.5 4 2.5 4H5',
  tide: 'M2 18c1.67-1.5 3.33-1.5 5 0s3.33 1.5 5 0 3.33-1.5 5 0 3.33 1.5 5 0M12 12V3M8.5 6.5L12 3l3.5 3.5',
  guerre: 'M9 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M15 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10',
  shanghai:
    'M16 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0' +
    'M12 15a4 4 0 1 0-8 0 4 4 0 1 0 8 0' +
    'M20 15a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  rotate: 'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5',
  'tablet-landscape': 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM18.5 10v4',
  'tablet-portrait': 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 18.5h4',
}

export function icon(name, { size = 20, strokeWidth = 2, className = '' } = {}) {
  const path = PATHS[name]
  if (!path) return null

  const wrapper = document.createElement('span')
  wrapper.innerHTML =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" ` +
    `fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" ` +
    `stroke-linejoin="round" class="${className}" aria-hidden="true">` +
    `<path d="${path}"/></svg>`

  const svg = wrapper.firstElementChild
  svg.classList.add('shrink-0')
  return svg
}
