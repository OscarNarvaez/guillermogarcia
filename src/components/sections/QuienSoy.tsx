import { Carousel } from '@/components/ui/Carousel'
import { PlaceholderMedia } from '@/components/ui/PlaceholderMedia'
import { Reveal } from '@/components/ui/Reveal'
import { Section } from '@/components/ui/Section'
import { quienSoy } from '@/content/quienSoy'
import { sections } from '@/content/sections'

/** Diapositivas estáticas (fuera del componente: el carrusel recibe siempre la misma lista). */
const SLIDES = quienSoy.slides.map((slide, index) => ({
  key: slide.id,
  label: slide.title,
  content: <PlaceholderMedia image={slide.image} title={slide.title} tone={index} />,
}))

/**
 * Quién soy (`#quien-soy`, `ggr-950`, `surface-dark`), como en Gustavo (`index.html:237-277`,
 * `styles.css:439-658`): título, carrusel 16:9 con autoavance y resumen en una caja que entra con
 * AnimatedContent.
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
    </Section>
  )
}
