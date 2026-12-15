import ShinyText from '@/components/reactbits/ShinyText'
import { AuroraBackdrop } from '@/components/ui/AuroraBackdrop'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { ArrowRightIcon, ChevronIcon } from '@/components/ui/icons'
import { RevealText } from '@/components/ui/Reveal'
import { hero } from '@/content/hero'
import { heroId } from '@/content/sections'
import { ui } from '@/content/ui'
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery'
import { CTA_SHINE } from '@/lib/animation'

/**
 * El logo ocupa como máximo 640 px (`max-w-160`) y, por debajo, todo el ancho menos los 24 px de margen
 * de cada lado (`px-6`). Debe coincidir con `imagesizes` del preload de index.html (lo comprueba un test).
 */
export const HERO_LOGO_SIZES = '(min-width: 688px) 640px, calc(100vw - 48px)'

/**
 * Hero (`#inicio`, 03-secciones), equivalente al de Gustavo (`index.html:223-235`, `styles.css:354-424`) con
 * la estética de Guillermo: fondo claro con Aurora, logo como `<h1>`, subtítulo con SplitText y CTA
 * principal a `#propuestas` con ShinyText.
 * - El logo es el LCP: nunca empieza oculto ni animado (regla 6 de 04).
 * - Alto completo en escritorio; en móvil, algo menos, para que asome la sección siguiente.
 * - El indicador de scroll es estático (sin rebote, regla 3 de 04).
 * - El CTA no pasa del ancho disponible (`max-w-full`): con el texto al 200 % en 320–375 px, su texto se parte
 *   (`wrap-anywhere`, solo si una palabra no cabe) y la flecha baja de línea antes que desbordar (C-2 del centinela de la Fase 6).
 * - Sin video de fondo en la v1 (como añadirlo: 02-arquitectura, «Cómo cargar contenido real»).
 * - Pantalla de carga (VolcanoIntro): mientras la clase `intro` está en `<html>`, src/index.css quita el
 *   aislamiento del hero (`data-hero`) y sube el logo (`data-hero-logo`) por encima de la capa del volcán, en su
 *   sitio de siempre: se ve desde el primer pintado y no se mueve al terminar. Por eso el bloque del contenido es
 *   `relative` (sin `z-index`): se pinta por encima del fondo también sin el aislamiento.
 */
export function Hero() {
  const reducedMotion = usePrefersReducedMotion()
  return (
    <section
      id={heroId}
      data-hero=""
      className="relative isolate flex min-h-[88svh] flex-col items-center justify-center overflow-hidden bg-cream px-6 pt-28 pb-24 md:min-h-svh"
    >
      <AuroraBackdrop />
      <div className="relative flex w-full max-w-160 flex-col items-center text-center">
        <h1 data-hero-logo="" className="w-full">
          <BrandLogo sizes={HERO_LOGO_SIZES} priority className="block h-auto w-full" />
        </h1>
        <RevealText
          text={hero.subtitle}
          className="mt-6 font-display text-[0.8125rem] font-bold tracking-[0.14em] text-ggr-900 uppercase min-[400px]:text-sm sm:text-lg sm:tracking-[0.2em] md:mt-8 md:text-xl"
        />
        <a
          href={hero.cta.href}
          className="mt-8 inline-flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full bg-ggr-900 px-5 py-4 text-center font-display text-sm font-extrabold tracking-wider uppercase shadow-[0_14px_30px_-12px_color-mix(in_oklab,var(--color-ggr-950)_70%,transparent)] transition-ui duration-200 ease-out hover:bg-ggr-950 sm:px-7 md:mt-10 md:text-base"
        >
          <ShinyText
            text={hero.cta.label}
            color={CTA_SHINE.color}
            shineColor={CTA_SHINE.shineColor}
            speed={CTA_SHINE.speed}
            delay={CTA_SHINE.delay}
            disabled={reducedMotion}
            className="min-w-0 wrap-anywhere"
          />
          <ArrowRightIcon className="size-5 shrink-0 text-gold" />
        </a>
      </div>
      <a
        href={hero.next.href}
        aria-label={`${ui.goTo} ${hero.next.label}`}
        className="absolute bottom-6 left-1/2 grid size-11 -translate-x-1/2 place-items-center rounded-full border border-ggr-900/25 bg-cream/60 text-ggr-900 transition-ui duration-200 ease-out hover:border-ggr-900/60 hover:bg-cream"
      >
        <ChevronIcon direction="down" className="size-5" />
      </a>
    </section>
  )
}
