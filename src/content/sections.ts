/**
 * Secciones de la página: ancla y título (`h2`) de cada una, en el orden de docs/wiki/03-secciones.md.
 * Las anclas son las del sitio de Gustavo y NO se renombran (I-3). Las fases 3 y 4 añaden el contenido de
 * cada sección (textos, imágenes, videos) en su propio archivo de src/content/.
 */

/** Ancla del hero (el `h1` es el logo; no lleva título de texto). */
export const heroId = 'inicio'

export interface SectionInfo {
  readonly id: string
  readonly title: string
}

export const sections = {
  quienSoy: { id: 'quien-soy', title: 'Quién soy' },
  propuestas: { id: 'propuestas', title: 'Propuestas' },
  comoVotar: { id: 'como-votar', title: '¿Cómo votar?' },
  prensa: { id: 'noticias', title: 'Sala de prensa' },
} as const satisfies Record<string, SectionInfo>
