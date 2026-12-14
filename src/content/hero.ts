import { site } from '@/config/site'
import { sections } from '@/content/sections'

/**
 * Hero (03-secciones). Sin video de fondo en la v1 (Gustavo usaba uno, `index.html:224-228`): el fondo es la
 * Aurora clara con su degradado de respaldo. Cómo se añadiría uno en el futuro: 02-arquitectura, «Cómo cargar
 * contenido real» (C-10 del centinela de la Fase 6: no se deja un campo declarado que ningún componente lee).
 */
export interface HeroContent {
  /** Subtítulo bajo el logo (SplitText): "Gobernación de Nariño 2027". */
  readonly subtitle: string
  /** CTA principal: siempre disponible, lleva a las propuestas (03-secciones). */
  readonly cta: { readonly label: string; readonly href: `#${string}` }
  /** Sección a la que lleva el indicador de scroll. */
  readonly next: { readonly label: string; readonly href: `#${string}` }
}

export const hero: HeroContent = {
  subtitle: `${site.office} ${site.electionYear}`,
  cta: { label: 'Conoce mis propuestas', href: `#${sections.propuestas.id}` },
  next: { label: sections.quienSoy.title, href: `#${sections.quienSoy.id}` },
}
