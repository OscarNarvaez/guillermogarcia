// Comprobaciones sobre el build (docs/wiki/06-invariantes.md): D-5, D-7 y D-8. Ejecutar después de
// `pnpm build`. Termina con código 1 si algo falla.
//
// Páginas (02-arquitectura, «Páginas»): dist/index.html (inicio), dist/trayectoria.html y dist/gestion.html. D-7 y
// D-8 se comprueban en las tres; D-5 mide el JS inicial del inicio y, aparte, el de cada subpágina (el mismo JS
// inicial más el fragmento de la subpágina, que entry-client.tsx pide con `import()` antes de hidratar).
//
// D-5 · Presupuestos de peso de docs/wiki/05-rendimiento.md (I-13):
// - JS inicial (gzip): scripts de index.html (con `src` y en línea, salvo JSON-LD) + `modulepreload`. En cada
//   subpágina, además, su fragmento (`assets/<Página>-*.js`) y los fragmentos que este importa de forma estática.
//   Los dos ≤ 150 KB.
// - CSS total (gzip): todos los .css de dist/.
// - Fragmento de Aurora (gzip): chunks .js cuyo nombre contiene "Aurora"; si no hay, "n.a." (solo si
//   ningún archivo de src/ la importa: ver D-8).
// - Avisos de licencia (02-arquitectura, «Licencias de terceros»): al menos un comentario legal
//   (`@license`, `@preserve` o `/*!`) en los .js de dist/assets/; si no hay ninguno, falla. Además, cada
//   chunk que contiene código de GSAP (lo delata la propiedad interna `_gsap`, que sobrevive a la
//   minificación) debe conservar el aviso de su licencia (`gsap.com/standard-license`, P-4 de la Fase 2).
// - ScrollTrigger fuera del fragmento de GSAP (C-5 del centinela de la Fase 6): el fragmento
//   `motion-components-*.js` no contiene ScrollTrigger (su aviso `ScrollTrigger 3.`) ni Observer; SplitText y
//   AnimatedContent solo lo piden con `import()` cuando lo usan, y el sitio no lo usa.
// - Logo del hero: tamaño en disco de logo-<ancho>.{avif,webp} (formatos ya comprimidos: no se sirven
//   con gzip). 480 ≤ 40 KB, 720 ≤ 50 KB, 960 y 1440 ≤ 80 KB. Un logo-<ancho> sin presupuesto es un error.
// - Monograma "GGR" de la navbar: monogram-<ancho>.{avif,webp} ≤ 12 KB cada variante; deben existir los
//   anchos de MONOGRAM_WIDTHS y un monogram-<ancho> que no esté en la lista es un error.
// - Otras imágenes: ≤ 200 KB y formato permitido (AVIF/WebP; PNG solo favicons; JPEG solo og-image.jpg).
// - Fuentes: solo woff2, ≤ 2 familias, cada una con su archivo latino (el único que se descarga).
// - Video de la intro (05, «Video de la intro»; scripts/media-info.mjs): cada derivado de INTRO_VIDEOS existe, pesa
//   ≤ 1000 KB (horizontal) o ≤ 600 KB (vertical), dura ≤ INTRO_MAX_SECONDS (con el desvanecimiento, < 5 s), tiene
//   una sola pista de video (sin audio) con su códec y sus medidas, y `moov` antes que `mdat` (faststart). Los
//   pósters son WebP de ≤ 5 KB y ≤ 192×108 px de área (nunca compiten con el logo como LCP). Cualquier otro
//   archivo de dist/video/ es un error.
// 1 KB = 1000 B (más estricto que 1024).
//
// D-7 · Capa de la intro (scripts/intro-layer.mjs): en el inicio, una sola, con la clase `intro-layer` (que el CSS
// oculta salvo con la clase `intro` en <html>: sin JS no se ve), sin contenido (solo pósters decorativos, el video
// SIN fuente y con preload="none", y el botón «Saltar») y con la regla `.intro-layer{display:none}` en el CSS
// publicado. Las subpáginas no la llevan (ni la precarga del logo del hero); en su lugar precargan la fuente de
// títulos: una sola precarga `as="font"`, `type="font/woff2"` y `crossorigin`, del woff2 latino de Montserrat, que
// existe en dist/ y es el mismo que pide el CSS publicado (si no coincidiera, sería una descarga doble).
//
// D-7 · Contenido visible sin JS y sin embeds (regla 7 de 04-animaciones, regla 5 de 05-rendimiento):
// dist/index.html no contiene las clases `invisible` ni `opacity-0` (con o sin variantes, p. ej.
// `md:opacity-0`), ni `visibility: hidden`, ni `opacity: 0`, ni `<iframe` (lo mismo en cada subpágina). Los estados
// ocultos permitidos son atributos: `data-anim-pending` (contenido que espera su entrada, oculto solo CON la clase
// `js`), `data-tab-inactive` (paneles inactivos de las pestañas de Leyes y gestiones, con la misma regla) y
// `data-requires-js` (controles que solo funcionan con JS, ocultos solo SIN la clase `js`). Un
// elemento `data-requires-js` no puede contener contenido: ni texto visible ni etiquetas como `<h3>`, `<p>`,
// `<img>` o `<a>` (scripts/js-only-controls.mjs, C-5 del centinela de la Fase 4).
//
// D-8 · Build utilizable (I-12, I-17, `base` de 02-arquitectura, I-13): cada página está prerenderizada (`#root`
// contiene elementos y no quedan marcadores), lleva su `data-page` en <html>, tiene exactamente un `<h1>`, ningún
// `src`/`href`/`srcset`/`imagesrcset`/`poster` empieza por `/` (rompería GitHub Pages bajo
// `/guillermogarcia/`) y, si algún archivo de src/ fuera de components/reactbits/ (y fuera de las pruebas,
// que no van al bundle) importa Aurora, el fragmento de Aurora existe y se mide. Las importaciones se
// detectan con un análisis simple del texto (`from '…/Aurora'` e `import('…/Aurora')`, sin comentarios).
// Además, vite.config.ts no declara entradas artificiales para forzar chunks (`input` ni
// `preserveEntrySignatures`, P-3 de la Fase 2), tampoco en forma abreviada (`{ input }`): el chunk de
// Aurora debe salir del `import()` real (scripts/vite-entries.mjs). Y el JSON-LD del `<head>` es válido: JSON
// parseable, `@context` de schema.org, nodos Organization/WebSite/WebPage/Person con `@id` únicos que empiezan
// por la URL canónica + `#` + un fragmento de minúsculas, dígitos y guiones, referencias `@id` existentes, URL
// absolutas, sin `null` y `WebPage.dateModified` (scripts/json-ld.mjs); y ese `dateModified` es el mismo que el
// `lastmod` de la URL de la página en dist/sitemap.xml (02, «Build y prerender»). El sitemap lista exactamente las
// URL canónicas de las tres páginas.
//
// D-7 y D-8 · dist/404.html (C-11 del centinela de la Fase 6): existe; es autónoma (sin `<script>`, `<link>`,
// `<img>`, `<iframe>` ni ninguna otra URL que la del enlace al inicio, que es absoluta e igual a la URL
// canónica de dist/index.html: funciona en cualquier ruta, bajo `/guillermogarcia/` y con el dominio propio);
// `lang="es"`, `noindex` y exactamente un `<h1>`; y nada oculto (las mismas reglas de D-7 que index.html).

import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { introLayerProblems } from './intro-layer.mjs'
import { jsOnlyContent } from './js-only-controls.mjs'
import { jsonLdDateModified, jsonLdProblems } from './json-ld.mjs'
import { mp4Info, webpSize } from './media-info.mjs'
import { findArtificialEntries } from './vite-entries.mjs'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
const SRC = fileURLToPath(new URL('../src/', import.meta.url))
const VITE_CONFIG = fileURLToPath(new URL('../vite.config.ts', import.meta.url))
/** Carpetas de src/ que no cuentan como «importadores» de Aurora (D-8): React Bits y pruebas. */
const AURORA_IGNORED = /^(?:components\/reactbits|__tests__|test)\/|\.test\.[jt]sx?$/
/** Comentario legal que conserva el build (02-arquitectura). */
const LEGAL_COMMENT = /@license\b|@preserve\b|\/\*!/g
/** Código de GSAP en un chunk minificado (propiedad interna que GSAP añade a cada objetivo). */
const GSAP_CODE = /\._gsap\b/
/** Aviso de la licencia estándar de GSAP (cabecera `@license` de cada archivo de GSAP). */
const GSAP_NOTICE = 'gsap.com/standard-license'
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

/** Monograma de la navbar (05-rendimiento.md): ≤ 12 KB por variante. Debe cubrir `site.monogram.widths`. */
const MONOGRAM_WIDTHS = [160, 320]
const MONOGRAM_LIMIT = 12 * KB

/**
 * Derivados de la intro del volcán (05-rendimiento.md, «Video de la intro»; scripts/optimize-video.mjs). Deben
 * coincidir con src/content/intro.ts (lo comprueba intro-media.test.ts).
 */
const INTRO_VIDEOS = [
  {
    file: 'video/intro-landscape.av1.mp4',
    codec: 'av01',
    width: 1280,
    height: 720,
    limit: 1000 * KB,
  },
  {
    file: 'video/intro-landscape.h264.mp4',
    codec: 'avc1',
    width: 1280,
    height: 720,
    limit: 1000 * KB,
  },
  { file: 'video/intro-portrait.av1.mp4', codec: 'av01', width: 540, height: 960, limit: 600 * KB },
  {
    file: 'video/intro-portrait.h264.mp4',
    codec: 'avc1',
    width: 540,
    height: 960,
    limit: 600 * KB,
  },
]
const INTRO_POSTERS = ['video/intro-poster-landscape.webp', 'video/intro-poster-portrait.webp']
const INTRO_POSTER_LIMIT = 5 * KB
/** Área máxima del póster (px): la mitad que el logo a 320 px de ancho (≈ 39 700 px), así nunca es el LCP (05). */
const INTRO_POSTER_MAX_AREA = 192 * 108
/** Duración máxima del video: entra en el tope de 6,2 s desde el primer pintado (INTRO_MAX_VISIBLE_MS; 03 y 04). */
const INTRO_MAX_SECONDS = 3.4

/**
 * Páginas del build (src/lib/pages.ts): archivo, valor de `data-page` y nombre del fragmento de la subpágina (el
 * del componente de src/components/pages/, que Vite usa para nombrar el chunk de su `import()`).
 */
const PAGES = [
  { file: 'index.html', page: 'inicio', chunk: null },
  { file: 'trayectoria.html', page: 'trayectoria', chunk: 'Trayectoria' },
  { file: 'gestion.html', page: 'gestion', chunk: 'Gestion' },
]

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
 * Ruta en dist/ de una URL local de una página (`./assets/x.js`, `assets/x.js` o `/assets/x.js`).
 * @param {string} url @param {string} file Nombre del HTML (para los errores).
 */
function localPath(url, file) {
  if (/^(?:[a-z]+:)?\/\//i.test(url)) {
    errors.push(`${file} carga un script de terceros: ${url}`)
    return null
  }
  return path.join(DIST, url.replace(/^\.?\//, '').split(/[?#]/)[0] ?? '')
}

/**
 * Archivos JS que carga un HTML antes de la interacción (scripts con `src` y `modulepreload`) y bytes gzip del JS en
 * línea (salvo JSON-LD).
 * @param {string} html @param {string} file Nombre del HTML (para los errores).
 */
function initialJsOf(html, file) {
  /** @type {Set<string>} */
  const files = new Set()
  let inlineBytes = 0

  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const openTag = `<script${match[1] ?? ''}>`
    const src = attr(openTag, 'src')
    const type = attr(openTag, 'type')
    if (src) {
      const local = localPath(src, file)
      if (local) files.add(local)
    } else if (type !== 'application/ld+json' && (match[2] ?? '').trim()) {
      inlineBytes += gzipSize(match[2] ?? '')
    }
  }
  for (const [tag] of markupOnly(html).matchAll(/<link\b[^>]*>/gi)) {
    if (attr(tag, 'rel')?.toLowerCase() !== 'modulepreload') continue
    const href = attr(tag, 'href')
    const local = href ? localPath(href, file) : null
    if (local) files.add(local)
  }
  return { files, inlineBytes }
}

/**
 * Un chunk y los que importa de forma estática (`from"./x.js"`, `import"./x.js"`), recursivamente. Los `import()`
 * dinámicos no cuentan: se piden después.
 * @param {string} chunk Ruta absoluta del chunk.
 * @returns {Promise<Set<string>>}
 */
async function staticGraph(chunk) {
  /** @type {Set<string>} */
  const seen = new Set()
  const pending = [chunk]
  while (pending.length > 0) {
    const current = /** @type {string} */ (pending.pop())
    if (seen.has(current)) continue
    seen.add(current)
    let code
    try {
      code = await readFile(current, 'utf8')
    } catch {
      errors.push(`falta el JS ${path.relative(DIST, current)}`)
      continue
    }
    for (const match of code.matchAll(/\b(?:from|import)\s*["'](\.\.?\/[^"']+\.js)["']/g)) {
      pending.push(path.resolve(path.dirname(current), match[1] ?? ''))
    }
  }
  return seen
}

/** @param {Set<string>} files @param {number} inlineBytes @param {string} file */
async function gzipTotal(files, inlineBytes, file) {
  let total = inlineBytes
  for (const js of files) {
    try {
      total += gzipSize(await readFile(js))
    } catch {
      errors.push(`${file} referencia un JS que no existe: ${path.relative(DIST, js)}`)
    }
  }
  return total
}

/**
 * D-5: JS inicial de cada página. El inicio, lo que carga index.html; cada subpágina, eso mismo más su fragmento y
 * los que este importa de forma estática.
 * @param {{ file: string, chunk: string | null, html: string }[]} pages @param {string[]} files
 */
async function checkInitialJs(pages, files) {
  for (const { file, chunk, html } of pages) {
    const { files: scripts, inlineBytes } = initialJsOf(html, file)
    if (chunk === null) {
      const detail = `${scripts.size} archivo(s)${inlineBytes ? ' + en línea' : ''}`
      addSize(
        `JS inicial (gzip, ${detail})`,
        await gzipTotal(scripts, inlineBytes, file),
        LIMITS.initialJs,
      )
      continue
    }
    const pattern = new RegExp(`^assets/${chunk}-[\\w-]+\\.js$`)
    const found = files.filter((name) => pattern.test(name))
    if (found.length !== 1) {
      rows.push({
        label: `JS de ${file} (fragmento ${chunk}-*.js)`,
        value: `${found.length} fragmentos`,
        limit: `≤ ${kb(LIMITS.initialJs)}`,
        ok: false,
      })
      continue
    }
    const pageChunk = path.join(DIST, /** @type {string} */ (found[0]))
    const extra = [...(await staticGraph(pageChunk))].filter((js) => !scripts.has(js))
    const all = new Set([...scripts, ...extra])
    addSize(
      `JS de ${file} (gzip; inicial + ${extra.length} del fragmento ${path.basename(pageChunk)})`,
      await gzipTotal(all, inlineBytes, file),
      LIMITS.initialJs,
    )
  }
}

/** @param {string[]} files */
async function checkCss(files) {
  let total = 0
  const css = files.filter((file) => file.endsWith('.css'))
  for (const file of css) total += gzipSize(await readFile(path.join(DIST, file)))
  addSize(`CSS total (gzip, ${css.length} archivo(s))`, total, LIMITS.css)
}

/**
 * Archivos de src/ (fuera de React Bits y de las pruebas) que importan Aurora, de forma estática o
 * diferida. Análisis de texto: se quitan los comentarios y se buscan especificadores que acaben en
 * `/Aurora` (con o sin extensión).
 * @returns {Promise<string[]>}
 */
async function auroraImporters() {
  const entries = await readdir(SRC, { withFileTypes: true, recursive: true })
  /** @type {string[]} */
  const importers = []
  for (const entry of entries) {
    if (!entry.isFile() || !/\.[jt]sx?$/.test(entry.name)) continue
    const full = path.join(entry.parentPath, entry.name)
    const relative = path.relative(SRC, full).split(path.sep).join('/')
    if (AURORA_IGNORED.test(relative)) continue
    const code = (await readFile(full, 'utf8'))
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
    const specifiers = code.matchAll(
      /\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)|\bimport\s*['"]([^'"]+)['"]/g,
    )
    for (const match of specifiers) {
      const specifier = match[1] ?? match[2] ?? match[3] ?? ''
      if (/(?:^|\/)Aurora(?:\.[jt]sx?)?$/.test(specifier)) {
        importers.push(`src/${relative}`)
        break
      }
    }
  }
  return importers
}

/** @param {string[]} files */
async function checkAurora(files) {
  const chunks = files.filter((file) => /aurora/i.test(path.basename(file)) && file.endsWith('.js'))
  const importers = await auroraImporters()
  const required = importers.length > 0
  structure.push({
    label: 'Fragmento de Aurora',
    ok: !required || chunks.length > 0,
    detail: required
      ? chunks.length > 0
        ? `${chunks.length} archivo(s)`
        : `falta (la importa ${importers.join(', ')})`
      : 'n.a. (nadie la importa)',
  })
  if (chunks.length === 0) {
    rows.push({
      label: 'Fragmento de Aurora (gzip)',
      value: required ? 'falta' : 'n.a.',
      limit: `≤ ${kb(LIMITS.aurora)}`,
      ok: !required,
    })
    return
  }
  let total = 0
  for (const file of chunks) total += gzipSize(await readFile(path.join(DIST, file)))
  addSize(`Fragmento de Aurora (gzip, ${chunks.length} archivo(s))`, total, LIMITS.aurora)
}

/**
 * Avisos de licencia de las dependencias conservados en el JS de cliente (02-arquitectura).
 * @param {string[]} files
 */
async function checkLicenses(files) {
  const scripts = files.filter((file) => file.startsWith('assets/') && file.endsWith('.js'))
  let notices = 0
  for (const file of scripts) {
    notices += [...(await readFile(path.join(DIST, file), 'utf8')).matchAll(LEGAL_COMMENT)].length
  }
  rows.push({
    label: `Avisos de licencia (${scripts.length} .js en assets/)`,
    value: `${notices} aviso(s)`,
    limit: '≥ 1',
    ok: notices > 0,
  })

  // GSAP (licencia estándar, propietaria): cada chunk con su código conserva el aviso.
  /** @type {string[]} */
  const gsapChunks = []
  /** @type {string[]} */
  const withoutNotice = []
  for (const file of scripts) {
    const code = await readFile(path.join(DIST, file), 'utf8')
    if (!GSAP_CODE.test(code)) continue
    gsapChunks.push(path.basename(file))
    if (!code.includes(GSAP_NOTICE)) withoutNotice.push(path.basename(file))
  }
  // C-5 (Fase 6): ScrollTrigger (y Observer, que arrastra) no viajan en el fragmento diferido de GSAP.
  const motion = scripts.filter((file) => /(^|\/)motion-components-[^/]*\.js$/.test(file))
  /** @type {string[]} */
  const withScrollTrigger = []
  for (const file of motion) {
    const code = await readFile(path.join(DIST, file), 'utf8')
    if (/\bScrollTrigger 3\.|\bObserver 3\./.test(code)) withScrollTrigger.push(path.basename(file))
  }
  rows.push({
    label: `ScrollTrigger fuera del fragmento de GSAP (${motion.map((file) => path.basename(file)).join(', ') || 'sin fragmento'})`,
    value: motion.length
      ? `${motion.length - withScrollTrigger.length}/${motion.length} sin él`
      : 'n.a.',
    limit: 'todos',
    ok: motion.length > 0 && withScrollTrigger.length === 0,
  })

  rows.push({
    label: `Aviso de GSAP en sus chunks (${gsapChunks.join(', ') || 'ninguno'})`,
    value: gsapChunks.length
      ? `${gsapChunks.length - withoutNotice.length}/${gsapChunks.length}`
      : 'n.a.',
    limit: 'todos',
    ok: withoutNotice.length === 0,
  })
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

/** @param {string[]} files */
async function checkMonogram(files) {
  for (const width of MONOGRAM_WIDTHS) {
    for (const format of LOGO_FORMATS) {
      const file = `img/brand/monogram-${width}.${format}`
      const label = `Monograma ${width} (navbar): ${path.basename(file)}`
      try {
        const { size } = await stat(path.join(DIST, file))
        addSize(label, size, MONOGRAM_LIMIT)
      } catch {
        rows.push({ label, value: 'falta', limit: `≤ ${kb(MONOGRAM_LIMIT)}`, ok: false })
      }
    }
  }
  const budgeted = new Set(MONOGRAM_WIDTHS)
  for (const file of files) {
    const match = /^img\/brand\/monogram-(\d+)\./.exec(file)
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
      !/^img\/brand\/(?:logo|monogram)-\d+\./.test(file) &&
      !INTRO_POSTERS.includes(file),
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

/** D-5: derivados de la intro (videos y pósters). @param {string[]} files */
async function checkIntroVideo(files) {
  for (const { file, codec, width, height, limit } of INTRO_VIDEOS) {
    const label = `Intro: ${path.basename(file)}`
    let buffer
    try {
      buffer = await readFile(path.join(DIST, file))
    } catch {
      rows.push({ label, value: 'falta', limit: `≤ ${kb(limit)}`, ok: false })
      continue
    }
    const info = mp4Info(buffer)
    const [track] = info.tracks
    /** @type {string[]} */
    const issues = []
    if (info.tracks.length !== 1 || track?.handler !== 'vide')
      issues.push(`pistas ${info.tracks.map((t) => t.handler).join('+')} (solo video, sin audio)`)
    if (track && track.codec !== codec) issues.push(`códec ${track.codec} (debe ser ${codec})`)
    if (track && (track.width !== width || track.height !== height))
      issues.push(`${track.width}×${track.height} (debe ser ${width}×${height})`)
    if (info.duration > INTRO_MAX_SECONDS)
      issues.push(`dura ${info.duration.toFixed(2)} s (máximo ${INTRO_MAX_SECONDS} s)`)
    if (!info.faststart) issues.push('sin faststart (moov después de mdat)')
    for (const issue of issues) errors.push(`${file}: ${issue}`)
    rows.push({
      label: `${label} (${info.duration.toFixed(2)} s)`,
      value: kb(buffer.length),
      limit: `≤ ${kb(limit)}`,
      ok: buffer.length <= limit && issues.length === 0,
    })
  }
  for (const file of INTRO_POSTERS) {
    const label = `Intro: ${path.basename(file)}`
    let buffer
    try {
      buffer = await readFile(path.join(DIST, file))
    } catch {
      rows.push({ label, value: 'falta', limit: `≤ ${kb(INTRO_POSTER_LIMIT)}`, ok: false })
      continue
    }
    const size = webpSize(buffer)
    const area = size ? size.width * size.height : Infinity
    if (!size) errors.push(`${file}: no es un WebP válido`)
    else if (area > INTRO_POSTER_MAX_AREA)
      errors.push(
        `${file}: ${size.width}×${size.height} px (área máxima ${INTRO_POSTER_MAX_AREA} px, 05)`,
      )
    rows.push({
      label: `${label} (${size ? `${size.width}×${size.height}` : '?'})`,
      value: kb(buffer.length),
      limit: `≤ ${kb(INTRO_POSTER_LIMIT)}`,
      ok: buffer.length <= INTRO_POSTER_LIMIT && area <= INTRO_POSTER_MAX_AREA,
    })
  }
  const known = new Set([...INTRO_VIDEOS.map(({ file }) => file), ...INTRO_POSTERS])
  for (const file of files) {
    if (file.startsWith('video/') && !known.has(file))
      errors.push(`${file} no tiene presupuesto en 05-rendimiento.md (ni en check-size.mjs)`)
  }
}

/**
 * D-7: capa de la intro sin contenido y oculta sin la clase `intro` (ver la cabecera).
 * @param {string} html Contenido de dist/index.html. @param {string[]} files
 * @returns {Promise<Check[]>}
 */
async function checkIntroLayer(html, files) {
  const problems = introLayerProblems(markupOnly(html))
  let hiddenRule = false
  for (const file of files.filter((name) => name.endsWith('.css'))) {
    const css = (await readFile(path.join(DIST, file), 'utf8')).replace(/\s+/g, '')
    if (css.includes('.intro-layer{display:none}')) hiddenRule = true
  }
  return [
    {
      label: 'Capa de la intro',
      ok: problems.length === 0,
      detail: problems.length === 0 ? 'sin contenido ni fuente' : problems.join('; '),
    },
    {
      label: 'Intro oculta sin `intro`',
      ok: hiddenRule,
      detail: hiddenRule ? '.intro-layer{display:none}' : 'falta la regla en el CSS',
    },
  ]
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
    { label: 'Contenido `data-requires-js`', found: jsOnlyContent(markup).offenders.length },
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
 * D-8: vite.config.ts no fuerza chunks con entradas artificiales (`input`, `preserveEntrySignatures`).
 * Análisis de texto sin comentarios.
 */
async function checkViteConfig() {
  const found = findArtificialEntries(await readFile(VITE_CONFIG, 'utf8'))
  structure.push({
    label: 'Sin entradas artificiales',
    ok: found.length === 0,
    detail: found.length === 0 ? 'vite.config.ts limpio' : `vite.config.ts: ${found.join(', ')}`,
  })
}

/**
 * URL de las `<url><loc>` del sitemap, con su `lastmod`.
 * @param {string | null} sitemapXml
 * @returns {Map<string, string | null>}
 */
function sitemapEntries(sitemapXml) {
  /** @type {Map<string, string | null>} */
  const entries = new Map()
  for (const [, block = ''] of (sitemapXml ?? '').matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>([^<]+)<\/loc>/.exec(block)?.[1]
    if (loc) entries.set(loc, /<lastmod>([^<]+)<\/lastmod>/.exec(block)?.[1] ?? null)
  }
  return entries
}

/**
 * URL canónica de un HTML, o `null`.
 * @param {string} html
 */
function canonicalOf(html) {
  return attr(
    /<link\b[^>]*\srel\s*=\s*["']?canonical["']?[^>]*>/i.exec(markupOnly(html))?.[0] ?? '',
    'href',
  )
}

/**
 * D-8: una página del build está prerenderizada y funciona bajo un subdirectorio.
 * @param {{ file: string, page: string, html: string }} entry
 * @param {Map<string, string | null>} sitemap URL del sitemap con su `lastmod`.
 * @param {string | null} siteUrl URL canónica del inicio (la del sitio).
 */
function checkStructure({ file, page, html }, sitemap, siteUrl) {
  const markup = markupOnly(html)
  /** @param {string} label @param {boolean} ok @param {string} detail */
  const push = (label, ok, detail) => structure.push({ label: `${file}: ${label}`, ok, detail })

  const root = /<div\b[^>]*\sid\s*=\s*["']?root["']?[^>]*>\s*<([a-z][a-z0-9-]*)/i.exec(markup)
  push(
    '`#root` prerenderizado',
    root !== null,
    root ? `empieza por <${root[1]}>` : 'vacío o sin elementos',
  )

  const dataPage = attr(/<html\b[^>]*>/i.exec(markup)?.[0] ?? '', 'data-page')
  push('`data-page`', dataPage === page, dataPage ?? 'sin atributo')

  const leftovers = MARKERS.filter((marker) => html.includes(marker))
  push(
    'Marcadores sustituidos',
    leftovers.length === 0,
    leftovers.length === 0 ? 'sí' : `quedan ${leftovers.join(', ')}`,
  )

  const h1 = [...markup.matchAll(/<h1\b/gi)].length
  push('Exactamente un `<h1>`', h1 === 1, `${h1} <h1>`)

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
  push(
    'URLs relativas',
    rootRelative.length === 0,
    rootRelative.length === 0 ? 'ninguna empieza por /' : rootRelative.join(', '),
  )

  const jsonLd = jsonLdProblems(html, siteUrl === null ? {} : { siteUrl })
  push(
    'JSON-LD válido',
    jsonLd.problems.length === 0,
    jsonLd.problems.length === 0
      ? `${jsonLd.nodes} nodos (${jsonLd.types.join(', ')})`
      : jsonLd.problems.join('; '),
  )

  // 02: el `lastmod` de la URL de la página en el sitemap y el `dateModified` de su JSON-LD son la misma fecha.
  const canonical = canonicalOf(html)
  const lastmod = canonical === null ? null : (sitemap.get(canonical) ?? null)
  const modified = jsonLdDateModified(html)
  push(
    '`lastmod` = `dateModified`',
    lastmod !== null && lastmod === modified,
    lastmod !== null && lastmod === modified
      ? lastmod
      : `sitemap ${lastmod ?? `sin ${canonical ?? 'canonical'}`} ≠ JSON-LD ${modified ?? 'sin dateModified'}`,
  )
}

/**
 * D-8: el sitemap lista exactamente las URL canónicas de las páginas, una vez cada una.
 * @param {string[]} canonicals @param {string | null} sitemapXml
 */
function checkSitemap(canonicals, sitemapXml) {
  const locs = [...(sitemapXml ?? '').matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
  const same = locs.length === canonicals.length && canonicals.every((url) => locs.includes(url))
  structure.push({
    label: 'Sitemap: una URL por página',
    ok: same,
    detail: same
      ? `${locs.length} URL`
      : `sitemap [${locs.join(', ')}] ≠ [${canonicals.join(', ')}]`,
  })
}

/**
 * D-7: una subpágina no lleva la capa de la intro ni la precarga del logo del hero (solo son del inicio), y precarga
 * la fuente de títulos (ver la cabecera).
 * @param {string} file @param {string} html @param {string[]} files Archivos de dist/.
 * @param {string} css CSS publicado (todos los archivos).
 * @returns {Check[]}
 */
function checkSubpageExtras(file, html, files, css) {
  const markup = markupOnly(html)
  const layers = [...markup.matchAll(/<[a-z][\w-]*\b[^>]*\sdata-intro(?![\w-])[^>]*>/gi)].length
  const preloadTags = [...markup.matchAll(/<link\b[^>]*\srel\s*=\s*["']?preload["']?[^>]*>/gi)].map(
    ([tag]) => tag,
  )
  const preloads = preloadTags.filter((tag) => attr(tag, 'as') === 'image').length
  const fonts = preloadTags.filter((tag) => attr(tag, 'as') === 'font')
  const [font] = fonts
  const href = font ? (attr(font, 'href') ?? '') : ''
  const name = path.posix.basename(href)
  const fontOk =
    fonts.length === 1 &&
    font !== undefined &&
    /\scrossorigin(?=[\s=/>])/i.test(font) &&
    attr(font, 'type') === 'font/woff2' &&
    /^\.?\/?assets\/montserrat-latin-wght-normal-[\w-]+\.woff2$/.test(href) &&
    files.includes(`assets/${name}`) &&
    css.includes(name)
  return [
    { label: `${file}: sin intro`, ok: layers === 0, detail: occurrences(layers) },
    { label: `${file}: sin precarga del logo`, ok: preloads === 0, detail: occurrences(preloads) },
    {
      label: `${file}: precarga de Montserrat`,
      ok: fontOk,
      detail: fonts.length === 1 ? name || 'sin href' : occurrences(fonts.length),
    },
  ]
}

/**
 * D-7 y D-8: dist/404.html autónoma (C-11 de la Fase 6). Ver la cabecera.
 * @param {string | null} page Contenido de dist/404.html (`null` si no existe).
 * @param {string} html Contenido de dist/index.html (de él sale la URL canónica).
 */
function checkNotFoundPage(page, html) {
  /** @type {Check[]} */
  const checks = []
  if (page === null) {
    checks.push({ label: '404.html existe', ok: false, detail: 'no existe' })
    return checks
  }
  const markup = markupOnly(page)
  const canonical = canonicalOf(html)
  /** @type {string[]} */
  const urls = []
  for (const [tag] of markup.matchAll(/<[a-z][a-z0-9-]*\b[^>]*>/gi)) {
    for (const match of tag.matchAll(/\s([a-z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
      const name = (match[1] ?? '').toLowerCase()
      if (URL_ATTRIBUTES.has(name))
        urls.push(...urlsOf(name, match[2] ?? match[3] ?? match[4] ?? ''))
    }
  }
  const resources = [
    ...markup.matchAll(/<(script|link|img|picture|source|video|audio|iframe|object|embed)\b/gi),
  ]
  const h1 = [...markup.matchAll(/<h1\b/gi)].length
  const lang = attr(/<html\b[^>]*>/i.exec(markup)?.[0] ?? '', 'lang')
  const robots = attr(
    /<meta\b[^>]*\sname\s*=\s*["']?robots["']?[^>]*>/i.exec(markup)?.[0] ?? '',
    'content',
  )
  checks.push(
    {
      label: '404: autónoma',
      ok: resources.length === 0,
      detail: resources.length === 0 ? 'sin recursos' : resources.map((m) => `<${m[1]}>`).join(' '),
    },
    {
      label: '404: enlace al inicio',
      ok: canonical !== null && urls.length > 0 && urls.every((url) => url === canonical),
      detail: urls.length === 0 ? 'sin enlaces' : urls.join(', '),
    },
    {
      label: '404: lang, noindex, <h1>',
      ok: lang === 'es' && /\bnoindex\b/.test(robots ?? '') && h1 === 1,
      detail: `lang=${lang ?? '—'} robots=${robots ?? '—'} ${h1} <h1>`,
    },
    ...checkInitialVisibility(page).map((check) => ({ ...check, label: `404: ${check.label}` })),
  )
  return checks
}

/** @type {{ file: string, page: string, chunk: string | null, html: string }[]} */
const pages = []
for (const entry of PAGES) {
  try {
    pages.push({ ...entry, html: await readFile(path.join(DIST, entry.file), 'utf8') })
  } catch {
    console.error(`No existe dist/${entry.file}: ejecuta \`pnpm build\` antes de \`pnpm size\`.`)
    process.exit(1)
  }
}
const html = /** @type {string} */ (pages[0]?.html)

const files = await listFiles(DIST)
await checkInitialJs(pages, files)
await checkCss(files)
await checkAurora(files)
await checkLicenses(files)
await checkLogo(files)
await checkMonogram(files)
await checkOtherImages(files)
checkFonts(files)
await checkIntroVideo(files)
let publishedCss = ''
for (const file of files.filter((name) => name.endsWith('.css'))) {
  publishedCss += await readFile(path.join(DIST, file), 'utf8')
}
const visibility = [
  ...pages.flatMap(({ file, html: page }) =>
    checkInitialVisibility(page).map((check) => ({ ...check, label: `${file}: ${check.label}` })),
  ),
  ...(await checkIntroLayer(html, files)),
  ...pages
    .filter(({ chunk }) => chunk !== null)
    .flatMap(({ file, html: page }) => checkSubpageExtras(file, page, files, publishedCss)),
]
/** @type {string | null} */
let sitemapXml = null
try {
  sitemapXml = await readFile(path.join(DIST, 'sitemap.xml'), 'utf8')
} catch {
  // Sin sitemap.xml: las filas de `lastmod` y del sitemap fallan.
}
const sitemap = sitemapEntries(sitemapXml)
const homeCanonical = canonicalOf(html)
for (const page of pages) checkStructure(page, sitemap, homeCanonical)
checkSitemap(
  pages.map(({ html: page }) => canonicalOf(page) ?? ''),
  sitemapXml,
)
await checkViteConfig()
/** @type {string | null} */
let notFoundHtml = null
try {
  notFoundHtml = await readFile(path.join(DIST, '404.html'), 'utf8')
} catch {
  // Sin 404.html: la fila «404.html existe» falla.
}
const notFound = checkNotFoundPage(notFoundHtml, html)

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
      `${check.label.padEnd(44)}${check.detail.padStart(26)}  ${check.ok ? 'OK' : 'FALLA'}`,
    )
  }
}
printChecks('D-7 · páginas visibles sin JS y sin iframes', visibility)
printChecks('D-8 · páginas prerenderizadas y válidas bajo un subdirectorio', structure)
printChecks('D-7 y D-8 · dist/404.html autónoma', notFound)

const failed = rows.filter((row) => !row.ok)
const hidden = visibility.filter((check) => !check.ok)
const broken = structure.filter((check) => !check.ok)
const missing404 = notFound.filter((check) => !check.ok)
if (failed.length || hidden.length || broken.length || missing404.length || errors.length) {
  console.error('')
  for (const row of failed) console.error(`✘ D-5 ${row.label}: ${row.value} (límite ${row.limit})`)
  for (const check of hidden) console.error(`✘ D-7 ${check.label}: ${check.detail}`)
  for (const check of broken) console.error(`✘ D-8 ${check.label}: ${check.detail}`)
  for (const check of missing404) console.error(`✘ D-7/D-8 ${check.label}: ${check.detail}`)
  for (const error of errors) console.error(`✘ ${error}`)
  process.exit(1)
}
console.log('\nD-5, D-7 y D-8: todo correcto.')
