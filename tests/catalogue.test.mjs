/**
 * Tests du catalogue : complétude des jeux et sens de tablette conseillé.
 *
 *   npm test
 *
 * Le sens conseillé de chaque jeu vient de mesures sur tablette Android
 * (776×1019 en portrait, 1163×632 en paysage) : un seul sens quand lui seul
 * garde tout le pavé à l'écran, « both » quand les deux conviennent. Modifier
 * la mise en page d'un jeu sans refaire ces mesures doit faire échouer ce
 * test, pour que l'encart de la fiche et le rappel en jeu restent justes.
 */

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { GAMES, ORIENTATIONS, UPCOMING, orientationOf } from '../src/data/games.js'

/** Recommandation mesurée, jeu par jeu. */
const EXPECTED_ORIENTATIONS = {
  '501': 'both',
  cricket: 'portrait',
  conquete: 'both',
  justepalier: 'both',
  cameleon: 'landscape',
  roulettecouleur: 'landscape',
  coffrefort: 'landscape',
  arcenciel: 'portrait',
  halveit: 'portrait',
  ondedechoc: 'both',
  sablier: 'landscape',
  domino: 'landscape',
  grandchelem: 'landscape',
  aimantcentral: 'both',
  noiroublanc: 'landscape',
  chaudfroid: 'both',
  pairouimpair: 'landscape',
  troiscouleurs: 'landscape',
  echiquier: 'both',
  traversee: 'landscape',
  entredeux: 'both',
  aroundtheclock: 'both',
  shanghai: 'both',
  conquetecible: 'both',
  mareemontante: 'both',
  guerrecouleurs: 'both',
}

describe('Catalogue des jeux', () => {
  it('chaque jeu déclare un sens conseillé valide', () => {
    for (const game of GAMES) {
      assert.ok(
        Object.hasOwn(ORIENTATIONS, game.orientation),
        `${game.id} : orientation « ${game.orientation} » inconnue`,
      )
    }
  })

  it('chaque orientation a un libellé, une icône et un conseil', () => {
    for (const [key, info] of Object.entries(ORIENTATIONS)) {
      assert.ok(info.label && info.icon && info.advice, `orientation ${key} incomplète`)
    }
  })

  it('les recommandations correspondent aux mesures tablette', () => {
    const actual = Object.fromEntries(GAMES.map((game) => [game.id, game.orientation]))
    assert.deepEqual(actual, EXPECTED_ORIENTATIONS)
  })

  it('chaque jeu du catalogue a ses règles, ses atouts et une page', () => {
    for (const game of GAMES) {
      assert.ok(game.href.endsWith(`/${game.id}.html`), `${game.id} : page inattendue`)
      assert.ok(Array.isArray(game.features) && game.features.length > 0, `${game.id} : sans atout`)
      assert.ok(game.players && game.tagline, `${game.id} : fiche incomplète`)
    }
  })

  it('un jeu inconnu retombe sur « les deux sens »', () => {
    assert.equal(orientationOf('jeu-inexistant'), 'both')
    assert.equal(orientationOf('cricket'), 'portrait')
  })

  it('les jeux à venir restent décrits', () => {
    assert.ok(UPCOMING.length > 0)
    for (const item of UPCOMING) assert.ok(item.name && item.description)
  })
})
