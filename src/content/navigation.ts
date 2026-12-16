import { pageHref, type PageId } from '@/lib/pages'

/**
 * Enlaces de la navbar y del footer (mismos anclajes que el sitio de Gustavo, `index.html:214-217`).
 * T-3 comprueba que cada `href` apunta a una sección que existe (I-3).
 */
export interface NavLink {
  readonly label: string
  readonly href: `#${string}`
}

export const navigation: readonly NavLink[] = [
  { label: 'Quién soy', href: '#quien-soy' },
  { label: 'Propuestas', href: '#propuestas' },
  { label: '¿Cómo votar?', href: '#como-votar' },
  { label: 'Sala de prensa', href: '#noticias' },
]

/** Enlace de la navegación en una página concreta: un ancla en el inicio y `./#ancla` en las subpáginas. */
export interface PageNavLink {
  readonly label: string
  readonly href: string
}

/**
 * La misma lista para cualquier página (sin duplicarla): en el inicio, las anclas tal cual (`#quien-soy`); en las
 * subpáginas, que no tienen esas secciones, el ancla en la página de inicio (`./#quien-soy`). T-3 lo comprueba.
 */
export function navigationFor(page: PageId): readonly PageNavLink[] {
  if (page === 'inicio') return navigation
  return navigation.map((link) => ({
    label: link.label,
    href: `${pageHref('inicio')}${link.href}`,
  }))
}
