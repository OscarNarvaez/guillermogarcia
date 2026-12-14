import type { ReactNode } from 'react'
import type { SectionInfo } from '@/content/sections'

/** Fondo de cada sección según 03-secciones: oscuras con `surface-dark` (foco `gold`), claras en `cream`. */
const SURFACES = {
  dark950: 'surface-dark bg-ggr-950 text-white',
  dark900: 'surface-dark bg-ggr-900 text-white',
  light: 'bg-cream text-ggr-950',
} as const

export type Surface = keyof typeof SURFACES

interface SectionProps {
  section: SectionInfo
  surface: Surface
  /** Título centrado (Quién soy, Propuestas) o alineado a la izquierda (esqueletos). */
  align?: 'center' | 'start'
  /** Entradilla bajo el título. */
  intro?: string
  children?: ReactNode
}

/**
 * Sección de la página con su ancla, su `<h2>` desde src/content/ y `aria-labelledby` (I-3):
 * - `<h2>` con `wrap-break-word`: con el texto al 200 % en móvil, «PROPUESTAS» no cabe y se parte en vez de
 *   desbordar la página (C-2 del centinela de la Fase 6);
 * - sin `scroll-margin-top`: el desfase de la navbar fija lo pone `scroll-padding-top` en `html` (src/index.css),
 *   que vale para las anclas y para el foco (C-6 del centinela de la Fase 6);
 * - ancho del contenido de 1100 px como Gustavo (`--max-width`): `px-6` en la sección y `max-w-[68.75rem]`
 *   dentro, la misma columna que la navbar y el footer (24 px en móvil, 170 px a 1440 px).
 * Sin `content-visibility: auto` (regla 8 de 05): sacaría del árbol de accesibilidad los `h2` de las secciones
 * fuera de pantalla, y en una página de este tamaño la ganancia de render no lo compensa.
 */
export function Section({ section, surface, align = 'start', intro, children }: SectionProps) {
  const titleId = `${section.id}-titulo`
  const dark = surface !== 'light'
  const centered = align === 'center'
  return (
    <section
      id={section.id}
      aria-labelledby={titleId}
      className={`px-6 py-20 md:py-24 ${SURFACES[surface]}`}
    >
      <div className="mx-auto max-w-[68.75rem]">
        <div className={centered ? 'text-center' : undefined}>
          <h2
            id={titleId}
            className={`font-display text-3xl font-extrabold tracking-wide wrap-break-word uppercase md:text-4xl ${
              dark ? 'text-white' : 'text-ggr-900'
            }`}
          >
            {section.title}
          </h2>
          <span
            aria-hidden="true"
            className={`mt-4 block h-1 w-16 rounded-full bg-gold ${centered ? 'mx-auto' : ''}`}
          />
          {intro && (
            <p
              className={`mt-5 max-w-2xl text-lg leading-relaxed ${centered ? 'mx-auto' : ''} ${
                dark ? 'text-white/85' : 'text-ggr-950/80'
              }`}
            >
              {intro}
            </p>
          )}
        </div>
        {children}
      </div>
    </section>
  )
}
