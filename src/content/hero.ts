import { site } from '@/config/site'
import { sections } from '@/content/sections'

/**
 * Video de fondo opcional del hero (Gustavo usaba uno: `index.html:224-228`). Preparado para cuando haya
 * material real: MP4 (H.264) en public/video/ y póster WebP, con medidas reales (02-arquitectura).
 * Mientras sea `null` no se renderiza nada: el fondo es la Aurora clara con su degradado de respaldo.
 * Cuando exista, se cargará en diferido (`preload="none"` + IntersectionObserver, 05-rendimiento regla 4).
 */
export interface HeroVideo {
  /** Ruta relativa a public/ (p. ej. `video/hero.mp4`). */
  readonly src: string
  readonly type: 'video/mp4'
  /** Póster WebP, ruta relativa a public/. */
  readonly poster: string
  readonly width: number
  readonly height: number
}

export interface HeroContent {
  /** Subtítulo bajo el logo (SplitText): "Gobernación de Nariño 2027". */
  readonly subtitle: string
  /** CTA principal: siempre disponible, lleva a las propuestas (03-secciones). */
  readonly cta: { readonly label: string; readonly href: `#${string}` }
  /** Sección a la que lleva el indicador de scroll. */
  readonly next: { readonly label: string; readonly href: `#${string}` }
  readonly video: HeroVideo | null
}

export const hero: HeroContent = {
  subtitle: `${site.office} ${site.electionYear}`,
  cta: { label: 'Conoce mis propuestas', href: `#${sections.propuestas.id}` },
  next: { label: sections.quienSoy.title, href: `#${sections.quienSoy.id}` },
  video: null,
}
