import { site } from '@/config/site'
import type { SubpageId } from '@/lib/pages'

/**
 * Datos de cada subpágina que se usan fuera de ella (03-secciones, «Páginas Trayectoria y Gestión»): `<title>`,
 * descripción, nombre en las migas de pan del JSON-LD y texto de los enlaces que llevan a ella (botones de «Quién
 * soy» y enlaces cruzados). Separados de `trayectoria.ts` y `gestion.ts` a propósito: «Quién soy» está en el JS
 * inicial del inicio y no debe arrastrar el contenido de las subpáginas, que se cargan con `import()` (D-5).
 * Lo de la página de inicio está en `site.seo`.
 */
export interface SubpageInfo {
  /** Nombre corto (migas de pan del JSON-LD). */
  readonly name: string
  readonly title: string
  readonly description: string
  /** Texto del enlace que lleva a la página. */
  readonly linkLabel: string
}

export const pages = {
  trayectoria: {
    name: 'Trayectoria',
    title: `Trayectoria | ${site.name}`,
    description: `Trayectoria de ${site.name}: abogado y economista nariñense, Senador de la República. Formación, cargos y causas.`,
    linkLabel: 'Conoce su trayectoria',
  },
  gestion: {
    name: 'Leyes y gestiones',
    title: `Leyes y gestiones | ${site.name}`,
    description: `Leyes e iniciativas legislativas, gestiones de desarrollo regional y debates y audiencias públicas de ${site.name}.`,
    linkLabel: 'Leyes y gestiones',
  },
} as const satisfies Record<SubpageId, SubpageInfo>

/** Nombre de la página de inicio en las migas de pan del JSON-LD (Inicio → Trayectoria). */
export const homePageName = 'Inicio'
