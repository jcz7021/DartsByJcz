/**
 * Règles détaillées de chaque jeu, indexées par l'identifiant du catalogue.
 *
 * Chaque fonction renvoie les options d'un `infoDialog` (titre, sous-titre,
 * contenu) : en partie, le bouton « Règles du jeu » les transmet à l'état
 * courant ; sur l'accueil, « Règles » les ouvre avec les réglages par défaut.
 */

import { rules501 } from './501.js'
import { aimantCentralRules } from './aimantcentral.js'
import { arcEnCielRules } from './arcenciel.js'
import { aroundTheClockRules } from './aroundtheclock.js'
import { cameleonRules } from './cameleon.js'
import { chaudFroidRules } from './chaudfroid.js'
import { coffreFortRules } from './coffrefort.js'
import { conqueteRules } from './conquete.js'
import { cibleRules } from './conquetecible.js'
import { cricketRules } from './cricket.js'
import { dominoRules } from './domino.js'
import { echiquierRules } from './echiquier.js'
import { entreDeuxRules } from './entredeux.js'
import { grandChelemRules } from './grandchelem.js'
import { halveItRules } from './halveit.js'
import { justePalierRules } from './justepalier.js'
import { guerreCouleursRules } from './guerrecouleurs.js'
import { mareeRules } from './mareemontante.js'
import { noirOuBlancRules } from './noiroublanc.js'
import { ondeDeChocRules } from './ondedechoc.js'
import { pairOuImpairRules } from './pairouimpair.js'
import { rouletteCouleurRules } from './roulettecouleur.js'
import { sablierRules } from './sablier.js'
import { shanghaiRules } from './shanghai.js'
import { troisCouleursRules } from './troiscouleurs.js'
import { traverseeRules } from './traversee.js'

export const RULES = {
  '501': rules501,
  cricket: cricketRules,
  conquete: conqueteRules,
  justepalier: justePalierRules,
  cameleon: cameleonRules,
  roulettecouleur: rouletteCouleurRules,
  coffrefort: coffreFortRules,
  arcenciel: arcEnCielRules,
  halveit: halveItRules,
  ondedechoc: ondeDeChocRules,
  sablier: sablierRules,
  domino: dominoRules,
  grandchelem: grandChelemRules,
  aimantcentral: aimantCentralRules,
  noiroublanc: noirOuBlancRules,
  chaudfroid: chaudFroidRules,
  pairouimpair: pairOuImpairRules,
  troiscouleurs: troisCouleursRules,
  echiquier: echiquierRules,
  traversee: traverseeRules,
  entredeux: entreDeuxRules,
  aroundtheclock: aroundTheClockRules,
  shanghai: shanghaiRules,
  conquetecible: cibleRules,
  mareemontante: mareeRules,
  guerrecouleurs: guerreCouleursRules,
}
