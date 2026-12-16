import { Reveal } from '@/components/ui/Reveal'
import type { TimelineItem } from '@/content/trayectoria'
import { REVEAL } from '@/lib/animation'

/** Hitos que entran a la vez como mucho: el escalonado se reinicia cada 3 (≤ 0,1 s entre vecinos, 04). */
const STAGGER_GROUP = 3

/**
 * Línea de tiempo vertical (03-secciones, «Páginas Trayectoria y Gestión»): una lista ordenada (`<ol>`) sobre una
 * línea `gold` fina, con un punto por hito; el periodo, si lo hay, va en una etiqueta encima del cargo. Cada hito
 * entra con AnimatedContent (`Reveal`: una vez, ≤ 0,8 s, ≤ 40 px) y un escalonado de `REVEAL.stagger` (0,08 s).
 * Sobre fondo claro (`cream`): textos `ggr-900`/`ggr-950` (01). `min-w-0` en cada hito: sin él, el ancho mínimo de la
 * celda de la rejilla es la palabra más larga y, con el texto al 200 % en móvil, la lista desbordaría la pantalla.
 */
export function Timeline({ items }: { items: readonly TimelineItem[] }) {
  return (
    <ol className="relative mx-auto mt-12 grid max-w-2xl gap-8 border-l-2 border-gold/70 pl-8 text-left">
      {items.map((item, index) => (
        <li key={item.id} data-timeline-item={item.id} className="relative min-w-0">
          <span
            aria-hidden="true"
            className="absolute top-1.5 -left-[calc(2rem+7px)] block size-3 rounded-full bg-gold ring-4 ring-cream"
          />
          <Reveal delay={(index % STAGGER_GROUP) * REVEAL.stagger}>
            {item.period && (
              <p className="mb-1 font-display text-xs font-bold tracking-[0.16em] text-ggr-900/80 uppercase">
                {item.period}
              </p>
            )}
            <p className="font-display text-lg leading-snug font-extrabold wrap-break-word text-ggr-900 md:text-xl">
              {item.title}
            </p>
            {item.detail && <p className="mt-1 leading-relaxed text-ggr-950/80">{item.detail}</p>}
          </Reveal>
        </li>
      ))}
    </ol>
  )
}
