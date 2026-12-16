/**
 * Páginas del sitio (02-arquitectura, «Páginas»): la de inicio y dos subpáginas planas en la raíz, `trayectoria` y
 * `gestion`. El build genera un HTML por página (`dist/index.html`, `dist/trayectoria.html`, `dist/gestion.html`)
 * desde la misma plantilla; la página va en el atributo `data-page` de `<html>`, que leen el script en línea de
 * index.html (sin intro del volcán en las subpáginas) y entry-client.tsx (qué componente hidratar).
 *
 * Sin importaciones a propósito: este archivo lo usa también vite.config.ts (servidor de desarrollo), que no
 * resuelve el alias `@/`. Funciones puras, seguras en el servidor.
 */

export const PAGE_IDS = ['inicio', 'trayectoria', 'gestion'] as const
export type PageId = (typeof PAGE_IDS)[number]
export type SubpageId = Exclude<PageId, 'inicio'>
export const SUBPAGE_IDS: readonly SubpageId[] = ['trayectoria', 'gestion']

/** Atributo de `<html>` con la página (lo pone el prerender y, en `pnpm dev`, el plugin de vite.config.ts). */
export const PAGE_ATTRIBUTE = 'data-page'

export function isPageId(value: unknown): value is PageId {
  return typeof value === 'string' && (PAGE_IDS as readonly string[]).includes(value)
}

/**
 * Ruta de la página relativa a la raíz del sitio, sin extensión: `''` para el inicio y `trayectoria` o `gestion`
 * para las subpáginas. GitHub Pages sirve `/trayectoria` con `trayectoria.html`. Es la forma de la URL canónica.
 */
export function pagePath(page: PageId): string {
  return page === 'inicio' ? '' : page
}

/**
 * Enlace interno, relativo al documento (`./` o `./trayectoria`): como las páginas están todas en la raíz de su
 * base, funciona igual en `pnpm dev`, en `pnpm preview`, bajo `/guillermogarcia/` y con el dominio propio.
 */
export function pageHref(page: PageId): string {
  return `./${pagePath(page)}`
}

/** Archivo del build de cada página (en la raíz de `dist/`). */
export function pageFile(page: PageId): string {
  return page === 'inicio' ? 'index.html' : `${page}.html`
}

/**
 * Página de una ruta del navegador (`/trayectoria`, `/trayectoria.html`, `/guillermogarcia/gestion/`, `/?x=1`):
 * su último segmento, sin `.html`. Cualquier otra ruta es el inicio. Solo la usa el servidor de desarrollo.
 */
export function pageFromPath(path: string): PageId {
  const pathname = path.split(/[?#]/)[0] ?? ''
  const last = pathname.split('/').filter(Boolean).pop() ?? ''
  const name = last.replace(/\.html$/i, '')
  return isPageId(name) && name !== 'inicio' ? name : 'inicio'
}
