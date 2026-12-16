import { ArrowLeftIcon, ArrowRightIcon } from '@/components/ui/icons'
import { ui } from '@/content/ui'
import { pageHref, type SubpageId } from '@/lib/pages'

interface PageLinksProps {
  /** Subpágina a la que lleva el enlace cruzado. */
  to: SubpageId
  /** Texto del enlace cruzado (de src/content/). */
  label: string
  /** Superficie donde va: el foco y los colores cambian (01). */
  surface: 'light' | 'dark'
}

/**
 * Final de una subpágina: el enlace cruzado, discreto, a la otra subpágina («Leyes y gestiones →» o «Conoce su
 * trayectoria →») y «Volver al inicio». Sobre oscuro, texto blanco y foco `gold` (`surface-dark` del contenedor).
 */
export function PageLinks({ to, label, surface }: PageLinksProps) {
  const dark = surface === 'dark'
  const link = `inline-flex items-center gap-2 rounded-full px-3 py-2 font-display text-sm font-bold tracking-wide uppercase transition-ui duration-200 ease-out ${
    dark ? 'hover:bg-white/10' : 'hover:bg-ggr-900/10'
  }`
  // Sobre oscuro, el enlace cruzado en `gold` (8,1:1 sobre `ggr-950`) y «Volver al inicio» en blanco.
  const crossColor = dark ? 'text-gold' : 'text-ggr-900'
  const homeColor = dark ? 'text-white' : 'text-ggr-900'
  return (
    <nav aria-label={ui.morePages} className="mt-10">
      <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        <li>
          <a href={pageHref(to)} className={`${link} ${crossColor}`}>
            {label}
            <ArrowRightIcon className="size-[18px] shrink-0" />
          </a>
        </li>
        <li>
          <a href={pageHref('inicio')} className={`${link} ${homeColor}`}>
            <ArrowLeftIcon className="size-[18px] shrink-0" />
            {ui.backHome}
          </a>
        </li>
      </ul>
    </nav>
  )
}
