import { CauseIcon, CheckIcon } from '@/components/ui/icons'
import { PageHeader } from '@/components/ui/PageHeader'
import { PageLinks } from '@/components/ui/PageLinks'
import { Reveal } from '@/components/ui/Reveal'
import { Section } from '@/components/ui/Section'
import { type TabItem, Tabs } from '@/components/ui/Tabs'
import { gestion, gestionStats, type GestionGroup } from '@/content/gestion'
import { pages } from '@/content/pages'
import { REVEAL } from '@/lib/animation'

const { header, groups, debatesTotal, commitment } = gestion

/** Lista limpia con ✓, en 2 columnas desde `md` (1 en móvil). */
function CheckList({ items }: { items: GestionGroup['items'] }) {
  return (
    <ul className="mt-8 grid grid-cols-1 gap-x-10 gap-y-3 text-left md:grid-cols-2">
      {items.map((item) => (
        <li key={item} className="flex gap-3 leading-relaxed text-ggr-950">
          <CheckIcon className="mt-0.5 size-5 shrink-0 text-field" />
          <span className="min-w-0 wrap-break-word">{item}</span>
        </li>
      ))}
    </ul>
  )
}

/** Pestañas: el rótulo lleva la cifra de su lista (contada, nunca escrita a mano). */
const TAB_ITEMS: readonly TabItem[] = groups.map((group) => ({
  id: group.id,
  label: group.tabLabel,
  badge: String(group.items.length),
  title: group.title,
  content: (
    <>
      <CheckList items={group.items} />
      {group.id === 'debates' && (
        <p className="mt-8 rounded-2xl border border-gold bg-gold/15 px-6 py-5 text-center font-display text-lg leading-snug font-extrabold text-ggr-900">
          {debatesTotal.highlight}
        </p>
      )}
    </>
  ),
}))

/**
 * Página «Leyes y gestiones» (`/gestion`; 03-secciones, «Páginas Trayectoria y Gestión»):
 * 1. cabecera clara con el rótulo (SplitText), el `<h1>` (estático: es el LCP) y 3 cifras grandes (AnimatedContent, escalonadas 0,08 s);
 * 2. pestañas accesibles (Leyes / Gestiones regionales / Debates) sobre blanco, con lista de ✓ y, en Debates, el
 *    destacado de «más de 60». Sin JS se ven los tres grupos (ui/Tabs). Sin `Reveal` alrededor: al llegar GSAP,
 *    `Reveal` cambia de componente y volvería a montar las pestañas (perderían la elegida y el foco);
 * 3. compromiso (`ggr-950`), frase final, enlace a «Trayectoria» y vuelta al inicio.
 * Se carga con `import()` solo en esta página (entry-client.tsx): no suma al JS inicial del inicio (D-5).
 */
export default function Gestion() {
  return (
    <>
      <PageHeader eyebrow={header.eyebrow} title={header.title}>
        <ul className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-8 sm:grid-cols-3">
          {gestionStats.map((stat, index) => (
            <li key={stat.id} data-stat={stat.id}>
              <Reveal delay={index * REVEAL.stagger}>
                <span className="block font-display text-5xl leading-none font-extrabold text-ggr-900 md:text-6xl">
                  {stat.value}
                </span>
                <span className="mt-2 block font-display text-sm font-bold tracking-wide wrap-break-word text-ggr-950/80 uppercase">
                  {stat.label}
                </span>
              </Reveal>
            </li>
          ))}
        </ul>
      </PageHeader>

      <div className="bg-white px-6 py-16 md:py-20">
        <div className="mx-auto max-w-[68.75rem]">
          <Tabs label={gestion.groupsLabel} items={TAB_ITEMS} />
        </div>
      </div>

      <Section section={commitment.section} surface="dark950" align="center">
        <ul className="mt-10 flex flex-wrap justify-center gap-3">
          {commitment.pillars.map((pillar) => (
            <li
              key={pillar.id}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 font-display text-sm font-bold tracking-wide text-white uppercase"
            >
              <CauseIcon name={pillar.icon} className="size-5 shrink-0 text-gold" />
              {pillar.label}
            </li>
          ))}
        </ul>
        <Reveal className="mx-auto mt-10 max-w-3xl">
          <p className="text-center font-display text-2xl leading-snug font-extrabold wrap-break-word text-gold md:text-3xl">
            {commitment.closing}
          </p>
        </Reveal>
        <PageLinks to="trayectoria" label={pages.trayectoria.linkLabel} surface="dark" />
      </Section>
    </>
  )
}
