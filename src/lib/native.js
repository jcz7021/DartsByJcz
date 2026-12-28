/**
 * Comportement propre à l'APK Android (Capacitor), sans effet dans le
 * navigateur : le bouton Retour matériel revient au catalogue depuis un jeu
 * et ne quitte l'application que depuis l'accueil.
 *
 * Le pont natif retire les écouteurs à chaque changement de page
 * (`Bridge.reset()` sur `onPageStarted`) : ce module doit donc être importé
 * par chaque page, via `ui.js`, pour réarmer l'écouteur après navigation.
 */

import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'

if (Capacitor.isNativePlatform()) {
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back()
    else App.exitApp()
  })
}
