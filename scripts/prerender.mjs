// Prerender (SSG): genera el HTML de cada página (dist/index.html, dist/trayectoria.html y dist/gestion.html) desde
// la misma plantilla, dist/index.html, con el HTML de la aplicación y las etiquetas del <head> de cada una.
// Se ejecuta dentro de `pnpm build`, después de `vite build` (cliente → dist/) y de
// `vite build --ssr src/entry-server.tsx --outDir dist-ssr` (servidor → dist-ssr/).
// docs/wiki/02-arquitectura.md#build-y-prerender-ssg

import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { buildDate, saveBuildDate } from './build-date.mjs'
import { pageTemplate } from './page-html.mjs'

const DIST = new URL('../dist/', import.meta.url)
const DIST_INDEX = new URL('index.html', DIST)
const SSR_ENTRY = new URL('../dist-ssr/entry-server.js', import.meta.url)

const HEAD_MARKER = '<!--app-head-->'
const APP_MARKER = '<!--app-html-->'

/**
 * @typedef {'inicio' | 'trayectoria' | 'gestion'} PageId
 * @typedef {object} SsrEntry
 * @property {(page: PageId) => string} render HTML de <App/> de la página (renderToString).
 * @property {unknown} site Configuración de site.ts.
 * @property {readonly PageId[]} pageIds Páginas del sitio (src/lib/pages.ts).
 * @property {(page: PageId) => string} pageFile Archivo de cada página en dist/.
 * @property {(config: unknown, options: { page: PageId, dateModified: string }) => string} buildHeadTags
 *   Título, descripción, canonical, Open Graph, X y JSON-LD de la página, desde site.ts y content/.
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
    throw new Error(`La plantilla debe contener ${marker} exactamente una vez (hay ${count}).`)
  }
  return html.replace(marker, () => content)
}

const ssr = /** @type {SsrEntry} */ (await import(SSR_ENTRY.href))
const template = await readFile(DIST_INDEX, 'utf8')

// El JSON-LD llega dentro de buildHeadTags(), en el mismo marcador <!--app-head-->, como texto (I-6).
// `dateModified` (fecha del último commit, build-date.mjs) se calcula aquí una sola vez y se guarda para que
// postbuild.mjs use la misma en el `lastmod` del sitemap (la misma para las tres páginas).
const dateModified = buildDate()
await saveBuildDate(dateModified)

// Fuente de títulos que precargan las subpáginas (page-html.mjs): el woff2 latino de Montserrat que emite Vite.
const HEADING_FONT = /^montserrat-latin-wght-normal-[\w-]+\.woff2$/
const headingFonts = (await readdir(new URL('assets/', DIST))).filter((name) =>
  HEADING_FONT.test(name),
)
if (headingFonts.length !== 1) {
  throw new Error(
    `Se esperaba un woff2 latino de Montserrat en dist/assets/ (hay ${headingFonts.length}).`,
  )
}
const headingFontHref = `./assets/${headingFonts[0]}`

/** HTML final del inicio (para el hash del script en línea, que es el mismo en todas las páginas). */
let homeHtml = ''
for (const page of ssr.pageIds) {
  const appHtml = ssr.render(page)
  if (!appHtml.trim()) {
    throw new Error(`render('${page}') devolvió un HTML vacío.`)
  }
  let html = replaceMarker(
    pageTemplate(template, page, headingFontHref),
    HEAD_MARKER,
    ssr.buildHeadTags(ssr.site, { page, dateModified }),
  )
  html = replaceMarker(html, APP_MARKER, appHtml)
  const file = ssr.pageFile(page)
  await writeFile(new URL(file, DIST), html)
  if (page === 'inicio') homeHtml = html
  console.log(
    `prerender: dist/${file} (${Buffer.byteLength(html)} B, app ${appHtml.length} caracteres)`,
  )
}

// CSP futura (02, «Contenido visible sin JS»): el script en línea del <head> (clase `js`, red de seguridad e intro
// del volcán) solo se admitiría por hash, nunca con `unsafe-inline`. Se calcula sobre el texto exacto del build,
// porque cualquier cambio de espacios o comentarios lo invalida; el valor vigente está en 02 (lo comprueba
// intro-inline.test.ts). Los <script type="application/ld+json"> no se ejecutan y no necesitan hash.
for (const [, attributes = '', code = ''] of homeHtml.matchAll(
  /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
)) {
  if (/\ssrc\s*=|application\/ld\+json/i.test(attributes) || !code.trim()) continue
  const hash = createHash('sha256').update(code, 'utf8').digest('base64')
  console.log(`prerender: CSP script-src 'sha256-${hash}' (script en línea del <head>)`)
}
