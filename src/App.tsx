import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { MAIN_CONTENT_ID, SkipLink } from '@/components/layout/SkipLink'
import { WhatsAppButton } from '@/components/layout/WhatsAppButton'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { heroId, sections, type SectionInfo } from '@/content/sections'

/**
 * El logo ocupa como máximo 640 px (`max-w-160`) y, por debajo, todo el ancho menos los 24 px de margen
 * de cada lado (`px-6`). Debe coincidir con `imagesizes` del preload de index.html (lo comprueba un test).
 */
const HERO_LOGO_SIZES = '(min-width: 688px) 640px, calc(100vw - 48px)'

/**
 * Común a las secciones bajo el primer pantallazo:
 * - `scroll-mt-18`: `scroll-margin-top` = altura de la navbar (`h-18`, 72 px), para que el ancla no quede debajo;
 * - `content-visibility: auto` + `contain-intrinsic-size` (05-rendimiento, regla 8; Gustavo `styles.css:434-437`).
 */
const SECTION_BASE =
  'scroll-mt-18 px-6 py-20 [content-visibility:auto] [contain-intrinsic-size:auto_600px]'

/*
 * Ancho del contenido: 1100 px como Gustavo (`--max-width`). Las secciones lo aplican con `px-6` en la
 * sección y `max-w-[68.75rem]` dentro; la navbar y el footer, con `max-w-[71.75rem] px-6` (1100 + 48 px)
 * en el mismo contenedor. Así todo arranca en la misma columna (24 px en móvil, 170 px a 1440 px).
 */

/** Fondo de cada sección según 03-secciones: oscuras con `surface-dark` (foco `gold`), claras en `cream`. */
const SURFACES = {
  dark950: 'surface-dark bg-ggr-950 text-white',
  dark900: 'surface-dark bg-ggr-900 text-white',
  light: 'bg-cream text-ggr-950',
} as const

/**
 * Sección esqueleto (Fase 2): ancla real y `h2` desde src/content/, para que la navegación funcione ya.
 * Las fases 3 y 4 sustituyen cada una por su componente de `components/sections/`.
 */
function SkeletonSection({
  section,
  surface,
}: {
  section: SectionInfo
  surface: keyof typeof SURFACES
}) {
  const titleId = `${section.id}-titulo`
  const dark = surface !== 'light'
  return (
    <section
      id={section.id}
      aria-labelledby={titleId}
      className={`${SECTION_BASE} ${SURFACES[surface]}`}
    >
      <div className="mx-auto max-w-[68.75rem]">
        <h2
          id={titleId}
          className={`font-display text-3xl font-extrabold tracking-wide uppercase md:text-4xl ${
            dark ? 'text-white' : 'text-ggr-900'
          }`}
        >
          {section.title}
        </h2>
        <span aria-hidden="true" className="mt-4 block h-1 w-16 rounded-full bg-gold" />
      </div>
    </section>
  )
}

/** Estructura de la página (03-secciones): SkipLink, Navbar, `<main>` con las secciones, Footer y WhatsApp. */
export default function App() {
  return (
    <>
      <SkipLink />
      <Navbar />
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="outline-none">
        {/* Hero (Fase 3: Aurora, SplitText y CTA). El logo es el <h1> y el LCP: nunca oculto ni animado. */}
        <section
          id={heroId}
          className="grid min-h-dvh place-items-center bg-cream px-6 pt-18 pb-12"
        >
          <h1 className="w-full max-w-160">
            <BrandLogo sizes={HERO_LOGO_SIZES} priority className="block h-auto w-full" />
          </h1>
        </section>
        <SkeletonSection section={sections.quienSoy} surface="dark950" />
        <SkeletonSection section={sections.propuestas} surface="light" />
        <SkeletonSection section={sections.comoVotar} surface="dark900" />
        <SkeletonSection section={sections.prensa} surface="light" />
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  )
}
