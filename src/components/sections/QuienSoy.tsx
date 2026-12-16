import { Carousel } from '@/components/ui/Carousel'
import { ArrowRightIcon } from '@/components/ui/icons'
import { PlaceholderMedia } from '@/components/ui/PlaceholderMedia'
import { Reveal } from '@/components/ui/Reveal'
import { Section } from '@/components/ui/Section'
import { pages } from '@/content/pages'
import { quienSoy } from '@/content/quienSoy'
import { sections } from '@/content/sections'
import { REVEAL } from '@/lib/animation'
import { pageHref, SUBPAGE_IDS } from '@/lib/pages'

/** Diapositivas estáticas (fuera del componente: el carrusel recibe siempre la misma lista). */
const SLIDES = quienSoy.slides.map((slide, index) => ({
  key: slide.id,
  label: slide.title,
  content: <PlaceholderMedia image={slide.image} title={slide.title} tone={index} />,
}))

/**
 * Quién soy (`#quien-soy`, `ggr-950`, `surface-dark`), como en Gustavo (`index.html:237-277`,
 * `styles.css:439-658`): título, carrusel 16:9 con autoavance y resumen en una caja que entra con
 * AnimatedContent. Debajo, los dos botones a las subpáginas («Conoce su trayectoria →» y «Leyes y gestiones →»;
 * 03-secciones, «Páginas Trayectoria y Gestión»): píldoras con borde `gold` sobre `ggr-950` (foco `gold`), que
 * entran con AnimatedContent. El contenido de esas páginas no se muestra aquí (decisión del cliente).
 */
export function QuienSoy() {
  return (
    <Section section={sections.quienSoy} surface="dark950" align="center">
      <div className="mt-12">
        <Carousel label={quienSoy.carouselLabel} slides={SLIDES} />
      </div>
      <Reveal className="mx-auto mt-12 max-w-3xl">
        <div className="space-y-4 rounded-2xl border border-white/10 bg-white/5 px-6 py-8 text-center text-base leading-relaxed text-white/90 md:px-10 md:text-lg">
          {quienSoy.summary.map((paragraph) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
        </div>
      </Reveal>
      <Reveal className="mt-10" delay={REVEAL.stagger}>
        <ul className="flex flex-wrap justify-center gap-4">
          {SUBPAGE_IDS.map((page) => (
            <li key={page} className="max-w-full">
              <a
                href={pageHref(page)}
                data-page-link={page}
                className="inline-flex max-w-full items-center gap-3 rounded-full border-2 border-gold px-6 py-3 font-display text-sm font-extrabold tracking-wide text-white uppercase transition-ui duration-200 ease-out hover:bg-gold hover:text-ggr-950 md:text-base"
              >
                <span className="min-w-0 wrap-anywhere">{pages[page].linkLabel}</span>
                <ArrowRightIcon className="size-5 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      </Reveal>
    </Section>
  )
}
