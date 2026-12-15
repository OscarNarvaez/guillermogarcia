// Prerender (SSG): inserta en dist/index.html el HTML de la aplicación y las etiquetas del <head>.
// Se ejecuta dentro de `pnpm build`, después de `vite build` (cliente → dist/) y de
// `vite build --ssr src/entry-server.tsx --outDir dist-ssr` (servidor → dist-ssr/).
// docs/wiki/02-arquitectura.md#build-y-prerender-ssg

import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { buildDate, saveBuildDate } from './build-date.mjs'

const DIST_INDEX = new URL('../dist/index.html', import.meta.url)
const SSR_ENTRY = new URL('../dist-ssr/entry-server.js', import.meta.url)

const HEAD_MARKER = '<!--app-head-->'
const APP_MARKER = '<!--app-html-->'

/**
 * @typedef {object} SsrEntry
 * @property {() => string} render HTML de <App/> (renderToString).
 * @property {unknown} site Configuración de site.ts.
 * @property {(config: unknown, options: { dateModified: string }) => string} buildHeadTags Título,
 *   descripción, canonical, Open Graph, X y JSON-LD, desde site.ts y content/.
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

// El JSON-LD llega dentro de buildHeadTags(), en el mismo marcador <!--app-head-->, como texto (I-6).
// `dateModified` (fecha del último commit, build-date.mjs) se calcula aquí una sola vez y se guarda para que
// postbuild.mjs use la misma en el `lastmod` del sitemap.
const dateModified = buildDate()
await saveBuildDate(dateModified)
let html = replaceMarker(template, HEAD_MARKER, ssr.buildHeadTags(ssr.site, { dateModified }))
html = replaceMarker(html, APP_MARKER, appHtml)

await writeFile(DIST_INDEX, html)
console.log(
  `prerender: dist/index.html (${Buffer.byteLength(html)} B, app ${appHtml.length} caracteres)`,
)

// CSP futura (02, «Contenido visible sin JS»): el script en línea del <head> (clase `js`, red de seguridad e intro
// del volcán) solo se admitiría por hash, nunca con `unsafe-inline`. Se calcula sobre el texto exacto del build,
// porque cualquier cambio de espacios o comentarios lo invalida; el valor vigente está en 02 (lo comprueba
// intro-inline.test.ts). Los <script type="application/ld+json"> no se ejecutan y no necesitan hash.
for (const [, attributes = '', code = ''] of html.matchAll(
  /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
)) {
  if (/\ssrc\s*=|application\/ld\+json/i.test(attributes) || !code.trim()) continue
  const hash = createHash('sha256').update(code, 'utf8').digest('base64')
  console.log(`prerender: CSP script-src 'sha256-${hash}' (script en línea del <head>)`)
}
