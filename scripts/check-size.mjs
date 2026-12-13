// Comprobaciones sobre el build (docs/wiki/06-invariantes.md): D-5, D-7 y D-8. Ejecutar después de
// `pnpm build`. Termina con código 1 si algo falla.
//
// D-5 · Presupuestos de peso de docs/wiki/05-rendimiento.md (I-13):
// - JS inicial (gzip): scripts de index.html (con `src` y en línea, salvo JSON-LD) + `modulepreload`.
// - CSS total (gzip): todos los .css de dist/.
// - Fragmento de Aurora (gzip): chunks .js cuyo nombre contiene "Aurora"; si no hay, "n.a." (solo si
//   tampoco existe el componente: ver D-8).
// - Logo del hero: tamaño en disco de logo-<ancho>.{avif,webp} (formatos ya comprimidos: no se sirven
//   con gzip). 480 ≤ 40 KB, 720 ≤ 50 KB, 960 y 1440 ≤ 80 KB. Un logo-<ancho> sin presupuesto es un error.
// - Otras imágenes: ≤ 200 KB y formato permitido (AVIF/WebP; PNG solo favicons; JPEG solo og-image.jpg).
// - Fuentes: solo woff2, ≤ 2 familias, cada una con su archivo latino (el único que se descarga).
// 1 KB = 1000 B (más estricto que 1024).
//
// D-7 · Contenido visible sin JS y sin embeds (regla 7 de 04-animaciones, regla 5 de 05-rendimiento):
// dist/index.html no contiene las clases `invisible` ni `opacity-0` (con o sin variantes, p. ej.
// `md:opacity-0`), ni `visibility: hidden`, ni `opacity: 0`, ni `<iframe`. El único estado oculto
// permitido es el atributo `data-anim-pending` (oculto solo con la clase `js`).
//
// D-8 · Build utilizable (I-12, I-17, `base` de 02-arquitectura, I-13): dist/index.html está
// prerenderizado (`#root` contiene elementos y no quedan marcadores), tiene exactamente un `<h1>`, ningún
// `src`/`href`/`srcset`/`imagesrcset`/`poster` empieza por `/` (rompería GitHub Pages bajo
// `/guillermogarcia/`) y, si existe src/components/reactbits/Aurora.tsx, el fragmento de Aurora existe.

import { existsSync } from 'node:fs'
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
const AURORA_SOURCE = fileURLToPath(
  new URL('../src/components/reactbits/Aurora.tsx', import.meta.url),
)
const KB = 1000

const LIMITS = {
  initialJs: 150 * KB,
  aurora: 12 * KB,
  css: 25 * KB,
  otherImage: 200 * KB,
  fontFamilies: 2,
}

/** Presupuesto de cada ancho del logo (05-rendimiento.md). Debe cubrir `site.logo.widths`. */
const LOGO_BUDGETS = [
  { width: 480, limit: 40 * KB, use: 'móvil DPR 1' },
  { width: 720, limit: 50 * KB, use: 'móvil DPR 2' },
  { width: 960, limit: 80 * KB, use: 'escritorio' },
  { width: 1440, limit: 80 * KB, use: 'escritorio' },
]
const LOGO_FORMATS = ['avif', 'webp']

/** Marcadores de index.html que prerender.mjs sustituye. */
const MARKERS = ['<!--app-head-->', '<!--app-html-->']

/** Atributos con URL que no pueden ser absolutos respecto a la raíz del dominio (D-8). */
const URL_ATTRIBUTES = new Set(['src', 'href', 'srcset', 'imagesrcset', 'poster'])
const SRCSET_ATTRIBUTES = new Set(['srcset', 'imagesrcset'])

/** @typedef {{ label: string, value: string, limit: string, ok: boolean }} Row */
/** @typedef {{ label: string, ok: boolean, detail: string }} Check */
/** @type {Row[]} */
const rows = []
/** @type {string[]} */
const errors = []
/** @type {Check[]} */
const structure = []

/** @param {number} bytes */
const kb = (bytes) => `${(bytes / KB).toFixed(1)} KB`

/** @param {string | Buffer} content */
const gzipSize = (content) => gzipSync(content).length

/** @param {string} label @param {number} bytes @param {number} limit */
function addSize(label, bytes, limit) {
  rows.push({ label, value: kb(bytes), limit: `≤ ${kb(limit)}`, ok: bytes <= limit })
}

/**
 * Todos los archivos de un directorio, recursivamente, con ruta relativa a dist/ y separador "/".
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true })
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(DIST, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'),
    )
}

/**
 * Valor de un atributo dentro de una etiqueta HTML.
 * @param {string} tag @param {string} name
 */
function attr(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))
  return match ? (match[1] ?? match[2] ?? match[3] ?? '') : null
}

/**
 * HTML sin comentarios y sin el contenido de `<script>`/`<style>` (conserva las etiquetas), para que
 * el texto de un script no se confunda con etiquetas o atributos.
 * @param {string} html
 */
function markupOnly(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<(script|style)\b[^>]*>)[\s\S]*?(<\/\2\s*>)/gi, '$1$3')
}

/**
 * Ruta en dist/ de una URL local de index.html (`./assets/x.js`, `assets/x.js` o `/assets/x.js`).
 * @param {string} url
 */
function localPath(url) {
  if (/^(?:[a-z]+:)?\/\//i.test(url)) {
    errors.push(`index.html carga un script de terceros: ${url}`)
    return null
  }
  return path.join(DIST, url.replace(/^\.?\//, '').split(/[?#]/)[0] ?? '')
}

/** @param {string} html Contenido de dist/index.html. */
async function checkInitialJs(html) {
  /** @type {Set<string>} */
  const files = new Set()
  let inlineBytes = 0

  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const openTag = `<script${match[1] ?? ''}>`
    const src = attr(openTag, 'src')
    const type = attr(openTag, 'type')
    if (src) {
      const file = localPath(src)
      if (file) files.add(file)
    } else if (type !== 'application/ld+json' && (match[2] ?? '').trim()) {
      inlineBytes += gzipSize(match[2] ?? '')
    }
  }
  for (const [tag] of markupOnly(html).matchAll(/<link\b[^>]*>/gi)) {
    if (attr(tag, 'rel')?.toLowerCase() !== 'modulepreload') continue
    const href = attr(tag, 'href')
    const file = href ? localPath(href) : null
    if (file) files.add(file)
  }

  let total = inlineBytes
  for (const file of files) {
    try {
      total += gzipSize(await readFile(file))
    } catch {
      errors.push(`index.html referencia un JS que no existe: ${path.relative(DIST, file)}`)
    }
  }
  const detail = `${files.size} archivo(s)${inlineBytes ? ' + en línea' : ''}`
  addSize(`JS inicial (gzip, ${detail})`, total, LIMITS.initialJs)
}

/** @param {string[]} files */
async function checkCss(files) {
  let total = 0
  const css = files.filter((file) => file.endsWith('.css'))
  for (const file of css) total += gzipSize(await readFile(path.join(DIST, file)))
  addSize(`CSS total (gzip, ${css.length} archivo(s))`, total, LIMITS.css)
}

/** @param {string[]} files */
async function checkAurora(files) {
  const chunks = files.filter((file) => /aurora/i.test(path.basename(file)) && file.endsWith('.js'))
  const hasComponent = existsSync(AURORA_SOURCE)
  structure.push({
    label: 'Fragmento de Aurora',
    ok: !hasComponent || chunks.length > 0,
    detail: hasComponent
      ? chunks.length > 0
        ? `${chunks.length} archivo(s)`
        : 'falta (Aurora.tsx existe)'
      : 'sin Aurora.tsx',
  })
  if (chunks.length === 0) {
    rows.push({
      label: 'Fragmento de Aurora (gzip)',
      value: hasComponent ? 'falta' : 'n.a.',
      limit: `≤ ${kb(LIMITS.aurora)}`,
      ok: !hasComponent,
    })
    return
  }
  let total = 0
  for (const file of chunks) total += gzipSize(await readFile(path.join(DIST, file)))
  addSize(`Fragmento de Aurora (gzip, ${chunks.length} archivo(s))`, total, LIMITS.aurora)
}

/** @param {string[]} files */
async function checkLogo(files) {
  for (const { width, limit, use } of LOGO_BUDGETS) {
    for (const format of LOGO_FORMATS) {
      const file = `img/brand/logo-${width}.${format}`
      const label = `Logo ${width} (${use}): ${path.basename(file)}`
      try {
        const { size } = await stat(path.join(DIST, file))
        addSize(label, size, limit)
      } catch {
        rows.push({ label, value: 'falta', limit: `≤ ${kb(limit)}`, ok: false })
      }
    }
  }
  const budgeted = new Set(LOGO_BUDGETS.map(({ width }) => width))
  for (const file of files) {
    const match = /^img\/brand\/logo-(\d+)\./.exec(file)
    if (match && !budgeted.has(Number(match[1])))
      errors.push(`${file} no tiene presupuesto en 05-rendimiento.md (ni en check-size.mjs)`)
  }
}

/** @param {string} file */
function allowedImageFormat(file) {
  const name = path.basename(file)
  if (/\.(avif|webp)$/i.test(name)) return true
  if (/\.png$/i.test(name)) return /^(favicon-\d+|apple-touch-icon|icon-\d+)\.png$/i.test(name)
  if (/\.jpe?g$/i.test(name)) return name === 'og-image.jpg'
  return false
}

/** @param {string[]} files */
async function checkOtherImages(files) {
  const images = files.filter(
    (file) =>
      /\.(avif|webp|png|jpe?g|gif|svg|bmp|tiff?)$/i.test(file) &&
      !/^img\/brand\/logo-\d+\./.test(file),
  )
  let largest = { file: '—', size: 0 }
  for (const file of images) {
    const { size } = await stat(path.join(DIST, file))
    if (size > largest.size) largest = { file, size }
    if (size > LIMITS.otherImage)
      errors.push(`${file} pesa ${kb(size)} (límite ${kb(LIMITS.otherImage)})`)
    if (!allowedImageFormat(file))
      errors.push(`${file}: formato no permitido por 05-rendimiento.md`)
  }
  addSize(
    `Otras imágenes (${images.length}; mayor: ${path.basename(largest.file)})`,
    largest.size,
    LIMITS.otherImage,
  )
}

/** @param {string[]} files */
function checkFonts(files) {
  const fonts = files.filter((file) => /\.(woff2?|ttf|otf|eot)$/i.test(file))
  const notWoff2 = fonts.filter((file) => !file.endsWith('.woff2'))
  const families = new Set(fonts.map((file) => path.basename(file).split('-')[0]))
  const withoutLatin = [...families].filter(
    (family) => !fonts.some((file) => path.basename(file).startsWith(`${family}-latin-wght`)),
  )
  const ok =
    notWoff2.length === 0 && families.size <= LIMITS.fontFamilies && withoutLatin.length === 0
  rows.push({
    label: `Fuentes (${[...families].join(', ') || 'ninguna'})`,
    value: `${families.size} familia(s)${notWoff2.length ? `, ${notWoff2.length} no woff2` : ', woff2'}`,
    limit: `≤ ${LIMITS.fontFamilies}, woff2, latin`,
    ok,
  })
  if (withoutLatin.length) errors.push(`Familias sin archivo latino: ${withoutLatin.join(', ')}`)
}

/**
 * Número de clases de `class="…"` cuya utilidad (lo que va tras la última variante `:` y sin el `!`
 * de importante) es `utility`.
 * @param {string} markup @param {string} utility
 */
function countClass(markup, utility) {
  let found = 0
  for (const match of markup.matchAll(/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    for (const token of (match[1] ?? match[2] ?? '').split(/\s+/)) {
      if (token.split(':').pop()?.replace(/^!|!$/g, '') === utility) found++
    }
  }
  return found
}

/** @param {number} found */
const occurrences = (found) => (found === 0 ? 'ninguna' : `${found} aparición(es)`)

/**
 * D-7: el HTML inicial no oculta contenido (sin JS debe verse todo) ni incluye iframes de terceros.
 * Se revisa el documento entero, que incluye los estilos en línea (`style="…"` y `<style>`).
 * @param {string} html Contenido de dist/index.html.
 * @returns {Check[]}
 */
function checkInitialVisibility(html) {
  const markup = markupOnly(html)
  const count = (/** @type {RegExp} */ pattern) => [...html.matchAll(pattern)].length
  const checks = [
    { label: 'Clase `invisible`', found: countClass(markup, 'invisible') },
    { label: 'Clase `opacity-0`', found: countClass(markup, 'opacity-0') },
    { label: '`visibility: hidden`', found: count(/visibility\s*:\s*hidden/gi) },
    // 0, 0.0, .0, 0% … (no 0.5 ni 0.05).
    { label: '`opacity: 0`', found: count(/opacity\s*:\s*(?:0+(?:\.0*)?|\.0+)%?(?![\d.])/gi) },
    { label: '`<iframe`', found: count(/<iframe\b/gi) },
  ]
  return checks.map(({ label, found }) => ({ label, ok: found === 0, detail: occurrences(found) }))
}

/**
 * URLs de un atributo: una sola, o cada candidata de un `srcset`.
 * @param {string} name @param {string} value
 */
function urlsOf(name, value) {
  if (!SRCSET_ATTRIBUTES.has(name)) return [value.trim()]
  return value
    .split(',')
    .map((candidate) => candidate.trim().split(/\s+/)[0] ?? '')
    .filter(Boolean)
}

/**
 * D-8: el build es la página prerenderizada y funciona bajo un subdirectorio.
 * @param {string} html Contenido de dist/index.html.
 */
function checkStructure(html) {
  const markup = markupOnly(html)

  const root = /<div\b[^>]*\sid\s*=\s*["']?root["']?[^>]*>\s*<([a-z][a-z0-9-]*)/i.exec(markup)
  structure.push({
    label: '`#root` prerenderizado',
    ok: root !== null,
    detail: root ? `empieza por <${root[1]}>` : 'vacío o sin elementos',
  })

  const leftovers = MARKERS.filter((marker) => html.includes(marker))
  structure.push({
    label: 'Marcadores sustituidos',
    ok: leftovers.length === 0,
    detail: leftovers.length === 0 ? 'sí' : `quedan ${leftovers.join(', ')}`,
  })

  const h1 = [...markup.matchAll(/<h1\b/gi)].length
  structure.push({ label: 'Exactamente un `<h1>`', ok: h1 === 1, detail: `${h1} <h1>` })

  /** @type {string[]} */
  const rootRelative = []
  for (const [tag] of markup.matchAll(/<[a-z][a-z0-9-]*\b[^>]*>/gi)) {
    for (const match of tag.matchAll(/\s([a-z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
      const name = (match[1] ?? '').toLowerCase()
      if (!URL_ATTRIBUTES.has(name)) continue
      const value = match[2] ?? match[3] ?? match[4] ?? ''
      for (const url of urlsOf(name, value)) if (url.startsWith('/')) rootRelative.push(url)
    }
  }
  structure.push({
    label: 'URLs relativas',
    ok: rootRelative.length === 0,
    detail: rootRelative.length === 0 ? 'ninguna empieza por /' : rootRelative.join(', '),
  })
}

let html = ''
try {
  html = await readFile(path.join(DIST, 'index.html'), 'utf8')
} catch {
  console.error('No existe dist/index.html: ejecuta `pnpm build` antes de `pnpm size`.')
  process.exit(1)
}

const files = await listFiles(DIST)
await checkInitialJs(html)
await checkCss(files)
await checkAurora(files)
await checkLogo(files)
await checkOtherImages(files)
checkFonts(files)
const visibility = checkInitialVisibility(html)
checkStructure(html)

const labelWidth = Math.max(...rows.map((row) => row.label.length), 'Recurso'.length) + 2
const valueWidth = Math.max(...rows.map((row) => row.value.length), 'Medido'.length) + 2
const limitWidth = Math.max(...rows.map((row) => row.limit.length), 'Límite'.length) + 2
console.log('\nD-5 · Presupuestos de docs/wiki/05-rendimiento.md (1 KB = 1000 B)\n')
console.log(
  `${'Recurso'.padEnd(labelWidth)}${'Medido'.padStart(valueWidth)}${'Límite'.padStart(limitWidth)}  Estado`,
)
console.log('-'.repeat(labelWidth + valueWidth + limitWidth + 8))
for (const row of rows) {
  console.log(
    `${row.label.padEnd(labelWidth)}${row.value.padStart(valueWidth)}${row.limit.padStart(limitWidth)}  ${row.ok ? 'OK' : 'EXCEDE'}`,
  )
}

/** @param {string} title @param {Check[]} checks */
function printChecks(title, checks) {
  console.log(`\n${title}\n`)
  for (const check of checks) {
    console.log(
      `${check.label.padEnd(26)}${check.detail.padStart(26)}  ${check.ok ? 'OK' : 'FALLA'}`,
    )
  }
}
printChecks('D-7 · dist/index.html visible sin JS y sin iframes', visibility)
printChecks('D-8 · dist/index.html prerenderizado y válido bajo un subdirectorio', structure)

const failed = rows.filter((row) => !row.ok)
const hidden = visibility.filter((check) => !check.ok)
const broken = structure.filter((check) => !check.ok)
if (failed.length || hidden.length || broken.length || errors.length) {
  console.error('')
  for (const row of failed) console.error(`✘ D-5 ${row.label}: ${row.value} (límite ${row.limit})`)
  for (const check of hidden)
    console.error(`✘ D-7 ${check.label}: ${check.detail} en dist/index.html`)
  for (const check of broken) console.error(`✘ D-8 ${check.label}: ${check.detail}`)
  for (const error of errors) console.error(`✘ ${error}`)
  process.exit(1)
}
console.log('\nD-5, D-7 y D-8: todo correcto.')
