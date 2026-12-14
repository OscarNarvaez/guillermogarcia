import SpotlightCard from '@/components/reactbits/SpotlightCard'
import { ProposalIcon } from '@/components/ui/icons'
import { Reveal } from '@/components/ui/Reveal'
import { Section } from '@/components/ui/Section'
import { propuestas } from '@/content/propuestas'
import { sections } from '@/content/sections'
import { REVEAL, SPOTLIGHT, SPOTLIGHT_SURFACE } from '@/lib/animation'

/** Columnas en escritorio: el escalonado se reinicia en cada fila (≤ 0,1 s entre tarjetas vecinas). */
const DESKTOP_COLUMNS = 3

/**
 * Propuestas (`#propuestas`, `cream`): `<h2>`, entradilla y rejilla de 6 ejes (1, 2 o 3 columnas). Cada
 * tarjeta: icono SVG en línea, título y texto. Gustavo mostraba una imagen (`index.html:279-284`); aquí se
 * sustituye por la rejilla que define 03-secciones, con SpotlightCard y entrada escalonada (AnimatedContent).
 * Con el texto al 200 % en móvil (C-2 del centinela de la Fase 6), la columna única es `grid-cols-1`
 * (`minmax(0, 1fr)`: no crece hasta el ancho de una palabra larga en mayúsculas) y los títulos se parten.
 */
export function Propuestas() {
  return (
    <Section section={sections.propuestas} surface="light" align="center" intro={propuestas.intro}>
      <ul className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {propuestas.axes.map((axis, index) => (
          <li key={axis.id} data-proposal={axis.id}>
            <Reveal className="h-full" delay={(index % DESKTOP_COLUMNS) * REVEAL.stagger}>
              <SpotlightCard {...SPOTLIGHT} style={SPOTLIGHT_SURFACE} className="h-full text-left">
                <span className="grid size-12 place-items-center rounded-xl bg-ggr-900 text-gold">
                  <ProposalIcon name={axis.icon} className="size-6" />
                </span>
                <h3 className="mt-5 font-display text-lg font-extrabold tracking-wide wrap-break-word text-ggr-900 uppercase">
                  {axis.title}
                </h3>
                <p className="mt-2 leading-relaxed text-ggr-950/80">{axis.text}</p>
              </SpotlightCard>
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  )
}
