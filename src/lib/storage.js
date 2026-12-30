/** Persistance locale (localStorage) tolérante aux erreurs. */

const PREFIX = 'darts-by-jcz:'

export const STORAGE_KEYS = {
  players: 'setup:players',
  game501: 'game:501',
  cricket: 'game:cricket',
  conquete: 'game:conquete',
  justePalier: 'game:justepalier',
  cameleon: 'game:cameleon',
  rouletteCouleur: 'game:roulettecouleur',
  coffreFort: 'game:coffrefort',
  arcEnCiel: 'game:arcenciel',
  halveIt: 'game:halveit',
  ondeDeChoc: 'game:ondedechoc',
  sablier: 'game:sablier',
  domino: 'game:domino',
  grandChelem: 'game:grandchelem',
  aimantCentral: 'game:aimantcentral',
  noirOuBlanc: 'game:noiroublanc',
  chaudFroid: 'game:chaudfroid',
  pairOuImpair: 'game:pairouimpair',
  troisCouleurs: 'game:troiscouleurs',
  echiquier: 'game:echiquier',
  traversee: 'game:traversee',
  entreDeux: 'game:entredeux',
  aroundTheClock: 'game:aroundtheclock',
  shanghai: 'game:shanghai',
  conqueteCible: 'game:conquetecible',
  mareeMontante: 'game:mareemontante',
  guerreCouleurs: 'game:guerrecouleurs',
  halveVariants: 'game:halveit:variantes',
}

export function load(name, fallback = null) {
  try {
    const raw = localStorage.getItem(PREFIX + name)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function save(name, value) {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function remove(name) {
  try {
    localStorage.removeItem(PREFIX + name)
  } catch {
    /* ignoré */
  }
}
