// Postbuild: escribe robots.txt, sitemap.xml y 404.html (siempre, con siteUrl()) y CNAME (solo si
// site.domain tiene valor) en dist/, y borra dist-ssr/. Funciona igual en Windows y en Linux (solo node:fs).
// docs/wiki/02-arquitectura.md#build-y-prerender-ssg

import { rm, writeFile } from 'node:fs/promises'
import { loadBuildDate } from './build-date.mjs'

const DIST = new URL('../dist/', import.meta.url)
const SSR_DIR = new URL('../dist-ssr/', import.meta.url)
const SSR_ENTRY = new URL('entry-server.js', SSR_DIR)

/**
 * @typedef {object} SsrEntry
 * @property {() => string} buildRobotsTxt
 * @property {(lastmod: string) => string} buildSitemapXml
 * @property {() => string | null} buildCname
 * @property {() => string} build404Html
 */

const ssr = /** @type {SsrEntry} */ (await import(SSR_ENTRY.href))

// La misma fecha que el `dateModified` del JSON-LD: la calculó prerender.mjs (build-date.mjs).
const lastmod = await loadBuildDate()
const written = []

await writeFile(new URL('robots.txt', DIST), ssr.buildRobotsTxt())
written.push('robots.txt')

await writeFile(new URL('sitemap.xml', DIST), ssr.buildSitemapXml(lastmod))
written.push('sitemap.xml')

// 404 autónoma: GitHub Pages la sirve en cualquier ruta que no existe, a cualquier profundidad, así que no
// carga nada y enlaza al inicio con la URL absoluta de siteUrl() (src/lib/seo.ts; C-11 de la Fase 6).
await writeFile(new URL('404.html', DIST), ssr.build404Html())
written.push('404.html')

const cname = ssr.buildCname()
const cnamePath = new URL('CNAME', DIST)
if (cname === null) {
  // Sin dominio propio: no se publica CNAME (y se borra uno que hubiera quedado de otro build).
  await rm(cnamePath, { force: true })
} else {
  await writeFile(cnamePath, cname)
  written.push('CNAME')
}

await rm(SSR_DIR, { recursive: true, force: true })

console.log(`postbuild: dist/{${written.join(', ')}}; dist-ssr/ borrado`)
