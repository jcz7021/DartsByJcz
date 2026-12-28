/**
 * Micro-helpers DOM. Pas de framework : on construit des nœuds réels,
 * ce qui évite toute injection HTML et garde les écouteurs explicites.
 */

export const $ = (selector, scope = document) => scope.querySelector(selector)
export const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector))

function append(parent, child) {
  if (child === null || child === undefined || child === false || child === true) return
  if (Array.isArray(child)) {
    for (const item of child) append(parent, item)
    return
  }
  parent.append(child instanceof Node ? child : document.createTextNode(String(child)))
}

/**
 * el('button', { class: 'btn', onClick: fn }, 'Texte')
 * Propriétés reconnues : class, dataset, style (objet), on* (écouteurs), html (brut).
 */
export function el(tag, props = null, ...children) {
  const node = document.createElement(tag)

  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === undefined || value === false) continue

      if (key === 'class') node.className = value
      else if (key === 'dataset') Object.assign(node.dataset, value)
      else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value)
      else if (key === 'html') node.innerHTML = value
      else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value)
      } else node.setAttribute(key, value === true ? '' : String(value))
    }
  }

  for (const child of children) append(node, child)
  return node
}

/** Remplace intégralement le contenu d'une cible (sélecteur ou nœud). */
export function render(target, ...children) {
  const node = typeof target === 'string' ? $(target) : target
  node.replaceChildren()
  for (const child of children) append(node, child)
  return node
}

/** Force le format numérique tabulaire sur un conteneur de scores. */
export function num(value) {
  return typeof value === 'number' ? value.toLocaleString('fr-FR') : value
}
