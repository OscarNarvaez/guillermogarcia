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
