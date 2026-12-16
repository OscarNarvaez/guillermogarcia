// D-8 · JSON-LD del HTML final (docs/wiki/06-invariantes.md; 03-secciones, «SEO»). Función pura sobre el
// texto de cada página de dist/ (index.html, trayectoria.html, gestion.html): la usa scripts/check-size.mjs y la
// prueban src/__tests__/structured-data.test.ts y pages.test.ts.
//
// Comprueba que:
// - hay al menos un `<script type="application/ld+json">` y cada uno es JSON válido;
// - `@context` es `https://schema.org` y los nodos van en `@graph`, cada uno con `@type` y `@id`;
// - están los nodos obligatorios (Organization, WebSite, la página —`WebPage` o su subtipo `ProfilePage`— y Person);
// - cada `@id` es único y es la URL canónica de la página, o la del sitio (`siteUrl`: los nodos compartidos por
//   todas las páginas, como Organization o Person), + `#` + un fragmento de minúsculas, dígitos y guiones;
// - la página (`WebPage`/`ProfilePage`) lleva `dateModified` (AAAA-MM-DD), la misma fecha que el `lastmod` del
//   sitemap (check-size.mjs);
// - cada referencia `{ "@id": … }` apunta a un nodo del grafo;
// - toda URL es absoluta (`https://`): ningún valor de texto empieza por `/` o `./` (02, `base`; D-8);
// - no hay valores `null` ni cadenas vacías (I-14: lo pendiente no se publica).

/** Tipos que el JSON-LD siempre debe tener (03-secciones; Gustavo `index.html:58-149`). */
export const REQUIRED_TYPES = ['Organization', 'WebSite', 'WebPage', 'Person']

/** Tipos de la página (schema.org): `WebPage` o un subtipo que usa el sitio (`ProfilePage`, «Trayectoria»). */
export const PAGE_TYPES = ['WebPage', 'ProfilePage']

/** Claves cuyo valor (o cada elemento, si es una lista) es una URL. */
const URL_KEYS = new Set([
  '@id',
  'url',
  'sameAs',
  'thumbnailUrl',
  'contentUrl',
  'embedUrl',
  'logo',
  'image',
  'item',
])

/** Fragmento válido de un `@id` (`#organization`, `#video-nota-1`…). */
const ID_FRAGMENT = /^[a-z0-9-]+$/

/**
 * Bloques JSON-LD de un HTML, en texto.
 * @param {string} html
 * @returns {string[]}
 */
export function jsonLdBlocks(html) {
  return [
    ...html.matchAll(
      /<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script\s*>/gi,
    ),
  ].map((match) => match[1] ?? '')
}

/**
 * URL canónica de un HTML (`<link rel="canonical" href="…">`), o `null`.
 * @param {string} html
 */
function canonicalOf(html) {
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    if (!/\brel\s*=\s*["']?canonical\b/i.test(tag)) continue
    const href = /\bhref\s*=\s*["']([^"']*)["']/i.exec(tag)
    return href ? (href[1] ?? null) : null
  }
  return null
}

/**
 * Recorre un valor JSON y llama a `visit(ruta, clave, valor)` en cada hoja y en cada objeto.
 * @param {unknown} value
 * @param {string} path
 * @param {string} key
 * @param {(path: string, key: string, value: unknown) => void} visit
 */
function walk(value, path, key, visit) {
  visit(path, key, value)
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, `${path}[${index}]`, key, visit))
  } else if (value !== null && typeof value === 'object') {
    for (const [childKey, child] of Object.entries(value)) {
      walk(child, `${path}.${childKey}`, childKey, visit)
    }
  }
}

/**
 * Problemas del JSON-LD de un HTML. Sin problemas, `problems` está vacío.
 * @param {string} html
 * @param {{ siteUrl?: string }} [options] `siteUrl`: URL del sitio (la canónica del inicio), con la que pueden
 *   empezar también los `@id` de los nodos compartidos; sin ella, solo la canónica de la página.
 * @returns {{ nodes: number, types: string[], problems: string[] }}
 */
export function jsonLdProblems(html, options = {}) {
  /** @type {string[]} */
  const problems = []
  /** @type {string[]} */
  const types = []
  const blocks = jsonLdBlocks(html)
  if (blocks.length === 0)
    return { nodes: 0, types, problems: ['sin <script type="application/ld+json">'] }

  const canonical = canonicalOf(html)
  if (canonical === null || !/^https:\/\//.test(canonical)) {
    problems.push(`canonical no absoluta: ${canonical}`)
  }

  /** @type {Map<string, string>} */
  const ids = new Map()
  /** @type {{ path: string, id: string }[]} */
  const references = []
  let nodes = 0

  blocks.forEach((text, blockIndex) => {
    /** @type {unknown} */
    let data
    try {
      data = JSON.parse(text)
    } catch (error) {
      problems.push(
        `bloque ${blockIndex}: JSON no válido (${/** @type {Error} */ (error).message})`,
      )
      return
    }
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      problems.push(`bloque ${blockIndex}: no es un objeto`)
      return
    }
    const document = /** @type {Record<string, unknown>} */ (data)
    if (document['@context'] !== 'https://schema.org') {
      problems.push(`bloque ${blockIndex}: @context distinto de https://schema.org`)
    }
    const graph = document['@graph']
    if (!Array.isArray(graph) || graph.length === 0) {
      problems.push(`bloque ${blockIndex}: sin @graph`)
      return
    }
    graph.forEach((node, nodeIndex) => {
      const where = `bloque ${blockIndex} @graph[${nodeIndex}]`
      nodes++
      if (node === null || typeof node !== 'object') {
        problems.push(`${where}: no es un objeto`)
        return
      }
      const record = /** @type {Record<string, unknown>} */ (node)
      const type = record['@type']
      const id = record['@id']
      if (typeof type !== 'string' || !type) problems.push(`${where}: sin @type`)
      else types.push(type)
      if (typeof id !== 'string' || !id) {
        problems.push(`${where}: sin @id`)
      } else {
        if (ids.has(id)) problems.push(`${where}: @id repetido ${id}`)
        ids.set(id, String(type))
        const bases = [canonical, options.siteUrl].filter((base) => typeof base === 'string')
        const base = bases.find((prefix) => id.startsWith(`${prefix}#`))
        if (canonical !== null && base === undefined) {
          problems.push(`${where}: @id ${id} no empieza por ${bases.join('# ni ')}#`)
        } else if (base !== undefined && !ID_FRAGMENT.test(id.slice(base.length + 1))) {
          problems.push(
            `${where}: @id ${id} con un fragmento no válido (solo minúsculas, dígitos y -)`,
          )
        }
      }
      if (
        PAGE_TYPES.includes(String(type)) &&
        !/^\d{4}-\d{2}-\d{2}$/.test(String(record.dateModified))
      ) {
        problems.push(`${where}: ${type} sin dateModified AAAA-MM-DD`)
      }
      walk(record, where, '', (path, key, value) => {
        if (
          path !== where &&
          value !== null &&
          typeof value === 'object' &&
          !Array.isArray(value)
        ) {
          const keys = Object.keys(value)
          const ref = /** @type {Record<string, unknown>} */ (value)['@id']
          if (keys.length === 1 && typeof ref === 'string') references.push({ path, id: ref })
        }
        if (value === null) problems.push(`${path}: null`)
        if (typeof value !== 'string') return
        if (value.trim() === '') problems.push(`${path}: cadena vacía`)
        if (/^\.?\//.test(value)) problems.push(`${path}: URL relativa ${value}`)
        if (URL_KEYS.has(key) && !/^https:\/\/[^/\s]+\.[^/\s]+/.test(value)) {
          problems.push(`${path}: URL no absoluta ${value}`)
        }
      })
    })
  })

  for (const { path, id } of references) {
    if (!ids.has(id)) problems.push(`${path}: referencia a un @id inexistente ${id}`)
  }
  for (const type of REQUIRED_TYPES) {
    const present =
      type === 'WebPage' ? types.some((found) => PAGE_TYPES.includes(found)) : types.includes(type)
    if (!present) problems.push(`falta el nodo ${type}`)
  }
  const pageNodes = types.filter((found) => PAGE_TYPES.includes(found)).length
  if (pageNodes > 1) problems.push(`${pageNodes} nodos de página (debe haber 1)`)
  return { nodes, types, problems }
}

/**
 * `dateModified` del nodo de la página (`WebPage` o `ProfilePage`) del JSON-LD de un HTML, o `null` (para compararlo
 * con el `lastmod` del sitemap).
 * @param {string} html
 * @returns {string | null}
 */
export function jsonLdDateModified(html) {
  for (const text of jsonLdBlocks(html)) {
    try {
      const graph = JSON.parse(text)['@graph']
      if (!Array.isArray(graph)) continue
      const page = graph.find((node) => node !== null && PAGE_TYPES.includes(node['@type']))
      if (page && typeof page.dateModified === 'string') return page.dateModified
    } catch {
      // jsonLdProblems() ya informa del JSON roto.
    }
  }
  return null
}
