// Plantilla de cada página del prerender (02-arquitectura, «Páginas»). Función pura, separada de prerender.mjs para
// poder probarla (src/__tests__/pages.test.ts).
//
// Las tres páginas (`index.html`, `trayectoria.html`, `gestion.html`) salen de la misma plantilla, dist/index.html.
// Para cada una:
// - `<html>` lleva `data-page="<página>"`: el script en línea del <head> no muestra la intro del volcán fuera del
//   inicio y entry-client.tsx sabe qué contenido hidratar;
// - en las subpáginas se quita la precarga del logo del hero (`<link rel="preload" as="image" …>`), que solo es el
//   LCP del inicio: allí sería una descarga inútil, con prioridad alta, que compite con lo que sí se ve. En su
//   lugar va la precarga de la fuente de títulos (woff2 latino de Montserrat; regla 7 de 05): el `<h1>` de la
//   subpágina (texto estático, su LCP) se pinta primero con la fuente de respaldo y, con `font-display: swap`, el
//   cambio a Montserrat cambia sus saltos de línea y desplaza lo que hay debajo. Lighthouse móvil (3 ejecuciones):
//   gestion.html, CLS 0,094 sin precarga (por encima de la meta de 0,05) y 0 con ella; el LCP no cambia (≈ 0,76 s).
//   Precargar también Manrope solo baja el CLS de Trayectoria de 0,0005 a 0, con el mismo LCP: no compensa la
//   descarga de más.

/** Etiqueta de apertura de `<html>` de index.html (la comprueba T-17). */
export const HTML_OPEN_TAG = '<html lang="es" class="no-js">'

/** Precarga del logo del hero (LCP del inicio), multilínea en index.html. */
const LOGO_PRELOAD = /\n[ \t]*<link\s+rel="preload"\s+as="image"[^>]*>/g

/** Ruta de un woff2 del build, relativa como el resto de recursos (`base: './'`). */
const FONT_HREF = /^\.\/assets\/[\w.-]+\.woff2$/

/**
 * Precarga de una fuente: `crossorigin` es obligatorio (las fuentes se piden en modo CORS; sin él, el navegador
 * descarga el archivo dos veces).
 * @param {string} href
 */
export function fontPreloadTag(href) {
  if (!FONT_HREF.test(href)) throw new Error(`Ruta de fuente no válida: "${href}"`)
  return `<link rel="preload" as="font" type="font/woff2" href="${href}" crossorigin />`
}

/**
 * HTML de la plantilla para una página: `data-page` en `<html>` y, fuera del inicio, la precarga de la fuente de
 * títulos en el lugar de la del logo. Lanza un error si la plantilla no tiene exactamente una etiqueta `<html>`
 * esperada y una precarga del logo, o si falta la fuente de una subpágina.
 * @param {string} template Contenido de dist/index.html (con los marcadores del prerender).
 * @param {string} page `inicio`, `trayectoria` o `gestion`.
 * @param {string} [headingFontHref] woff2 de la fuente de títulos (`./assets/montserrat-latin-…woff2`); obligatorio
 *   fuera del inicio.
 * @returns {string}
 */
export function pageTemplate(template, page, headingFontHref) {
  if (!/^[a-z]+$/.test(page)) throw new Error(`Página no válida: "${page}"`)
  const openTags = template.split(HTML_OPEN_TAG).length - 1
  if (openTags !== 1) {
    throw new Error(
      `La plantilla debe contener ${HTML_OPEN_TAG} exactamente una vez (hay ${openTags}).`,
    )
  }
  const preloads = [...template.matchAll(LOGO_PRELOAD)].length
  if (preloads !== 1) {
    throw new Error(`La plantilla debe tener una precarga del logo (hay ${preloads}).`)
  }
  const html = template.replace(
    HTML_OPEN_TAG,
    () => `${HTML_OPEN_TAG.slice(0, -1)} data-page="${page}">`,
  )
  if (page === 'inicio') return html
  if (!headingFontHref) throw new Error(`Falta la fuente de títulos para precargarla en "${page}".`)
  const indent = /\n([ \t]*)<link\s+rel="preload"\s+as="image"/.exec(template)?.[1] ?? ''
  const fontPreload = fontPreloadTag(headingFontHref)
  return html.replace(LOGO_PRELOAD, () => `\n${indent}${fontPreload}`)
}
