import { Carousel } from '@/components/ui/Carousel'
import { EmbedFacade } from '@/components/ui/EmbedFacade'
import { ExternalLink } from '@/components/ui/ExternalLink'
import { ArrowRightIcon } from '@/components/ui/icons'
import { PlaceholderMedia } from '@/components/ui/PlaceholderMedia'
import { Reveal } from '@/components/ui/Reveal'
import { Section } from '@/components/ui/Section'
import { prensa, type PressItem } from '@/content/prensa'
import { sections } from '@/content/sections'
import { ui } from '@/content/ui'
import { formatIsoDate } from '@/lib/date'
import { pendingLinkProps } from '@/lib/pending'

/**
 * Medio 16:9 de la tarjeta: fachada de YouTube o imagen propia (Facebook y notas). Facebook y las notas no
 * reproducen nada en el sitio: su marcador es de imagen, sin ▶ ni «Video próximamente» (C-8 de la Fase 4).
 */
function PressMedia({ item, tone }: { item: PressItem; tone: number }) {
  if (item.kind === 'youtube') {
    return (
      <EmbedFacade
        videoId={item.videoId}
        title={item.title}
        thumbnail={item.thumbnail}
        tone={tone}
      />
    )
  }
  return (
    <PlaceholderMedia
      image={item.image}
      title={item.title}
      kind="image"
      size="compact"
      tone={tone}
    />
  )
}

/**
 * Enlace externo de la tarjeta (Facebook o nota): pestaña nueva con `rel="noopener noreferrer"` (I-5). Con la
 * URL en `null`: en producción no se publica y en desarrollo se ve «Pendiente» desactivado (I-14).
 */
function PressLink({ item }: { item: PressItem }) {
  if (item.kind === 'youtube') return null
  const link = pendingLinkProps(item.url)
  if (!link) return null
  const text = item.kind === 'facebook' ? ui.watchOnFacebook : ui.readArticle
  return (
    <ExternalLink
      link={link}
      label={`${text}: ${item.title} ${ui.opensInNewTab}`}
      className="mt-auto inline-flex items-center gap-2 self-start pt-2 font-bold text-sea underline-offset-4 transition-ui duration-200 ease-out hover:text-ggr-900 hover:underline"
    >
      {text}
      <ArrowRightIcon className="size-4" />
    </ExternalLink>
  )
}

/**
 * Tarjeta de la Sala de prensa (Gustavo `.news`, `index.html:306-386`): medio 16:9, fecha (`<time>`), título
 * `<h3>`, resumen y, en Facebook y notas, el enlace externo. Blanca sobre `cream`, con borde y sombra de la paleta.
 */
function PressCard({ item, tone }: { item: PressItem; tone: number }) {
  return (
    <article
      data-press-kind={item.kind}
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-ggr-900/10 bg-white shadow-[0_1px_2px_color-mix(in_oklab,var(--color-black)_5%,transparent)]"
    >
      <PressMedia item={item} tone={tone} />
      <div className="flex flex-1 flex-col gap-2 px-5 pt-5 pb-6">
        <time
          dateTime={item.date}
          className="font-display text-xs font-bold tracking-[0.14em] text-ggr-900 uppercase"
        >
          {formatIsoDate(item.date)}
        </time>
        <h3 className="font-display text-lg leading-snug font-extrabold text-ggr-900">
          {item.title}
        </h3>
        <p className="leading-relaxed wrap-break-word hyphens-auto text-ggr-950/80">
          {item.summary}
        </p>
        <PressLink item={item} />
      </div>
    </article>
  )
}

/** Tarjetas del carrusel (fuera del componente: el carrusel recibe siempre la misma lista). */
const SLIDES = prensa.items.map((item, index) => ({
  key: item.id,
  label: item.title,
  content: <PressCard item={item} tone={index} />,
}))

/**
 * Sala de prensa (`#noticias`, `cream`), como Gustavo (`index.html:303-394`, `initNewsCarousel`): carrusel de
 * 1/2/3 tarjetas por vista con ‹ › desactivados en los extremos (`Carousel` en variante `cards`). Los videos
 * de YouTube usan una fachada de clic para cargar (05 regla 5); Facebook, imagen propia y enlace externo, sin
 * SDK ni iframe. Entrada única con AnimatedContent (`Reveal`, 04).
 */
export function SalaPrensa() {
  return (
    <Section section={sections.prensa} surface="light" align="center">
      <Reveal className="mt-12">
        <Carousel
          label={prensa.carouselLabel}
          slides={SLIDES}
          variant="cards"
          previousLabel={ui.previousNews}
          nextLabel={ui.nextNews}
        />
      </Reveal>
    </Section>
  )
}
