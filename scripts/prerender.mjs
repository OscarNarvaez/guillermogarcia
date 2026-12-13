// Prerender (SSG): inserta en dist/index.html el HTML de la aplicación y las etiquetas del <head>.
// Se ejecuta dentro de `pnpm build`, después de `vite build` (cliente → dist/) y de
// `vite build --ssr src/entry-server.tsx --outDir dist-ssr` (servidor → dist-ssr/).
// docs/wiki/02-arquitectura.md#build-y-prerender-ssg

import { readFile, writeFile } from 'node:fs/promises'

const DIST_INDEX = new URL('../dist/index.html', import.meta.url)
const SSR_ENTRY = new URL('../dist-ssr/entry-server.js', import.meta.url)

const HEAD_MARKER = '<!--app-head-->'
const APP_MARKER = '<!--app-html-->'

/**
 * @typedef {object} SsrEntry
 * @property {() => string} render HTML de <App/> (renderToString).
 * @property {() => string} buildHeadTags Título, descripción, canonical, Open Graph y X, desde site.ts.
 */

/**
 * Sustituye un marcador que debe aparecer exactamente una vez. La sustitución usa una función para que
 * los `$` del contenido no se interpreten como patrones de `String.prototype.replace`.
 * @param {string} html
 * @param {string} marker
 * @param {string} content
 */
function replaceMarker(html, marker, content) {
  const count = html.split(marker).length - 1
  if (count !== 1) {
    throw new Error(`dist/index.html debe contener ${marker} exactamente una vez (hay ${count}).`)
  }
  return html.replace(marker, () => content)
}

const ssr = /** @type {SsrEntry} */ (await import(SSR_ENTRY.href))
const template = await readFile(DIST_INDEX, 'utf8')

const appHtml = ssr.render()
if (!appHtml.trim()) {
  throw new Error('render() devolvió un HTML vacío.')
}

// El JSON-LD (Fase 5) llega dentro de buildHeadTags(), en el mismo marcador <!--app-head-->.
let html = replaceMarker(template, HEAD_MARKER, ssr.buildHeadTags())
html = replaceMarker(html, APP_MARKER, appHtml)

await writeFile(DIST_INDEX, html)
console.log(
  `prerender: dist/index.html (${Buffer.byteLength(html)} B, app ${appHtml.length} caracteres)`,
)
