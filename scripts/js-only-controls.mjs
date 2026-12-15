// D-7 · Controles que solo funcionan con JS (C-5 del centinela de la Fase 4).
// Función pura, separada de check-size.mjs para poder probarla (src/__tests__/js-only-controls.test.ts).
//
// `data-requires-js` es el segundo estado oculto permitido del HTML inicial (el primero es
// `data-anim-pending`): `html:not(.js) [data-requires-js] { display: none }` oculta, sin JS, las flechas, la
// pausa, los puntos y los botones de reproducir, que no funcionarían. Solo puede marcar **controles**, nunca
// contenido: dentro de un elemento `data-requires-js` no puede haber texto visible ni elementos de contenido.

/** Etiquetas de contenido que nunca pueden quedar dentro de un control oculto sin JS. */
const CONTENT_TAGS =
  /<(?:h[1-6]|p|article|section|img|picture|video|iframe|a|time|ul|ol|table|blockquote)\b/i

/**
 * HTML interior del elemento cuya etiqueta de apertura empieza en `start` (cuenta las etiquetas del mismo
 * nombre para encontrar su cierre).
 * @param {string} markup @param {number} start @param {string} name
 */
export function innerHtml(markup, start, name) {
  const open = markup.indexOf('>', start) + 1
  const tags = new RegExp(`<(/?)${name}\\b[^>]*>`, 'gi')
  tags.lastIndex = open
  let depth = 1
  for (let match = tags.exec(markup); match; match = tags.exec(markup)) {
    depth += match[1] ? -1 : 1
    if (depth === 0) return markup.slice(open, match.index)
  }
  return markup.slice(open)
}

/**
 * Elementos con `data-requires-js` que contienen contenido (texto visible o etiquetas de contenido).
 * El texto de las etiquetas `aria-label` no cuenta (es un atributo); el de un `<svg>` decorativo, tampoco.
 * @param {string} markup HTML sin comentarios ni contenido de `<script>`/`<style>`.
 * @returns {{ total: number, offenders: string[] }}
 */
export function jsOnlyContent(markup) {
  const offenders = []
  let total = 0
  for (const match of markup.matchAll(/<([a-z][\w-]*)\b[^>]*\sdata-requires-js\b[^>]*>/gi)) {
    total += 1
    const name = /** @type {string} */ (match[1])
    const inner = innerHtml(markup, match.index, name)
    const text = inner
      .replace(/<svg\b[\s\S]*?<\/svg>/gi, '')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .trim()
    if (text || CONTENT_TAGS.test(inner)) offenders.push(match[0].slice(0, 80))
  }
  return { total, offenders }
}
