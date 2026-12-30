import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const root = import.meta.dirname

export default defineConfig({
  plugins: [tailwindcss()],
  server: {
    host: true,
    open: true,
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        home: resolve(root, 'index.html'),
        game501: resolve(root, '501.html'),
        cricket: resolve(root, 'cricket.html'),
        conquete: resolve(root, 'conquete.html'),
        justePalier: resolve(root, 'justepalier.html'),
        cameleon: resolve(root, 'cameleon.html'),
        rouletteCouleur: resolve(root, 'roulettecouleur.html'),
        coffreFort: resolve(root, 'coffrefort.html'),
        arcEnCiel: resolve(root, 'arcenciel.html'),
        halveIt: resolve(root, 'halveit.html'),
        ondeDeChoc: resolve(root, 'ondedechoc.html'),
        sablier: resolve(root, 'sablier.html'),
        domino: resolve(root, 'domino.html'),
        grandChelem: resolve(root, 'grandchelem.html'),
        aimantCentral: resolve(root, 'aimantcentral.html'),
        noirOuBlanc: resolve(root, 'noiroublanc.html'),
        chaudFroid: resolve(root, 'chaudfroid.html'),
        pairOuImpair: resolve(root, 'pairouimpair.html'),
        troisCouleurs: resolve(root, 'troiscouleurs.html'),
        echiquier: resolve(root, 'echiquier.html'),
        traversee: resolve(root, 'traversee.html'),
        entreDeux: resolve(root, 'entredeux.html'),
        aroundTheClock: resolve(root, 'aroundtheclock.html'),
        shanghai: resolve(root, 'shanghai.html'),
        conqueteCible: resolve(root, 'conquetecible.html'),
        mareeMontante: resolve(root, 'mareemontante.html'),
        guerreCouleurs: resolve(root, 'guerrecouleurs.html'),
      },
    },
  },
})
