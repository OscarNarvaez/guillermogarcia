import SpotlightCard from '@/components/reactbits/SpotlightCard'
import { CauseIcon } from '@/components/ui/icons'
import { PageHeader } from '@/components/ui/PageHeader'
import { PageLinks } from '@/components/ui/PageLinks'
import { PlaceholderMedia } from '@/components/ui/PlaceholderMedia'
import { Reveal } from '@/components/ui/Reveal'
import { Section } from '@/components/ui/Section'
import { Timeline } from '@/components/ui/Timeline'
import { pages } from '@/content/pages'
import { trayectoria } from '@/content/trayectoria'
import { REVEAL, SPOTLIGHT, SPOTLIGHT_SURFACE } from '@/lib/animation'

const { header, profile, timeline, causes, closing } = trayectoria

/**
 * Página «Trayectoria» (`/trayectoria`; 03-secciones, «Páginas Trayectoria y Gestión»). Alterna superficies claras y
 * oscuras como el inicio:
 * 1. cabecera clara: rótulo (SplitText), nombre (`<h1>` estático: es el LCP), lema y frase de la infografía;
 * 2. «Perfil» (`ggr-950`): foto (marcador hasta tener la original), resumen y formación y origen;
 * 3. «Recorrido» (`cream`): línea de tiempo de cargos (el Senado, sin fechas ni tiempo verbal: decisión del cliente);
 * 4. «Sus causas» (`ggr-900`): 3 SpotlightCard con icono;
 * 5. cierre (`cream`): frase final, enlace a «Leyes y gestiones» y vuelta al inicio.
 * Se carga con `import()` solo en esta página (entry-client.tsx): no suma al JS inicial del inicio (D-5).
 */
export default function Trayectoria() {
  return (
    <>
      <PageHeader eyebrow={header.eyebrow} title={header.title}>
        <p className="mt-6 max-w-2xl font-display text-xl leading-snug font-bold text-ggr-900 md:text-2xl">
          {header.slogan}
        </p>
        <p className="mt-3 max-w-xl leading-relaxed text-ggr-950/80">{header.tagline}</p>
      </PageHeader>

      <Section section={profile.section} surface="dark950" align="center">
        <div className="mt-12 grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-14">
          <Reveal>
            <div className="overflow-clip rounded-2xl border border-white/10">
              <PlaceholderMedia image={profile.photo.image} title={profile.photo.title} tone={0} />
            </div>
          </Reveal>
          <Reveal delay={REVEAL.stagger}>
            <p className="text-lg leading-relaxed text-white/90">{profile.summary}</p>
            <dl className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {profile.facts.map((fact) => (
                <div key={fact.label} className="border-l-2 border-gold/70 pl-4">
                  <dt className="font-display text-xs font-bold tracking-[0.16em] text-gold uppercase">
                    {fact.label}
                  </dt>
                  <dd className="mt-1 leading-relaxed text-white">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </Section>

      <Section section={timeline.section} surface="light" align="center" intro={timeline.intro}>
        <Timeline items={timeline.items} />
      </Section>

      <Section section={causes.section} surface="dark900" align="center">
        <ul className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {causes.items.map((cause, index) => (
            <li key={cause.id} data-cause={cause.id}>
              <Reveal className="h-full" delay={index * REVEAL.stagger}>
                <SpotlightCard
                  {...SPOTLIGHT}
                  style={SPOTLIGHT_SURFACE}
                  className="h-full text-left"
                >
                  <span className="grid size-12 place-items-center rounded-xl bg-ggr-900 text-gold">
                    <CauseIcon name={cause.icon} className="size-6" />
                  </span>
                  <h3 className="mt-5 font-display text-lg font-extrabold tracking-wide wrap-break-word text-ggr-900 uppercase">
                    {cause.title}
                  </h3>
                  <p className="mt-2 leading-relaxed text-ggr-950/80">{cause.text}</p>
                </SpotlightCard>
              </Reveal>
            </li>
          ))}
        </ul>
      </Section>

      <div className="bg-cream px-6 py-20 text-center md:py-24">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <p className="font-display text-2xl leading-snug font-extrabold wrap-break-word text-ggr-900 md:text-3xl">
              {closing.quote}
            </p>
            <p className="mt-4 text-lg font-bold text-ggr-950/80">{closing.thanks}</p>
          </Reveal>
          <PageLinks to="gestion" label={pages.gestion.linkLabel} surface="light" />
        </div>
      </div>
    </>
  )
}
