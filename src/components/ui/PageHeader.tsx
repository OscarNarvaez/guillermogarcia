import type { ReactNode } from 'react'
import { ArrowLeftIcon } from '@/components/ui/icons'
import { RevealText } from '@/components/ui/Reveal'
import { ui } from '@/content/ui'
import { pageHref } from '@/lib/pages'

interface PageHeaderProps {
  /** Rótulo pequeño sobre el título (texto de src/content/). */
  eyebrow: string
  /** Título de la página: el único `<h1>` de la subpágina (I-17). */
  title: string
  /** Contenido bajo el título (lema, cifras…). */
  children?: ReactNode
}

/**
 * Cabecera de una subpágina (03-secciones, «Páginas Trayectoria y Gestión»): clara (`cream`), como el hero, con el
 * enlace «Volver al inicio», un rótulo (que entra palabra a palabra con SplitText, vía `RevealText`, una vez y
 * ≤ 0,8 s; 04), el `<h1>` y la raya `gold` de las secciones. El relleno superior deja sitio a la navbar fija (`h-18`).
 * El `<h1>` es **texto estático**, visible desde el primer pintado y sin animación (regla 6 de 04: lo principal del
 * primer pantallazo nunca empieza oculto ni animado; C-1 del centinela de las páginas): la entrada es solo del
 * rótulo, que es secundario. Lleva `wrap-anywhere` (no `wrap-break-word`): es un elemento flexible centrado y su
 * ancho mínimo sería el de la palabra más larga; así, con el texto al 200 % en 320 px, «GUILLERMO» se parte en vez de
 * desbordar.
 */
export function PageHeader({ eyebrow, title, children }: PageHeaderProps) {
  return (
    <div className="bg-cream px-6 pt-28 pb-16 text-center md:pt-36 md:pb-20">
      <div className="mx-auto flex max-w-[68.75rem] flex-col items-center">
        <a
          href={pageHref('inicio')}
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 font-display text-sm font-bold tracking-wide text-ggr-900 uppercase transition-ui duration-200 ease-out hover:bg-ggr-900/10"
        >
          <ArrowLeftIcon className="size-[18px] shrink-0" />
          {ui.backHome}
        </a>
        <RevealText
          text={eyebrow}
          className="mt-8 max-w-full font-display text-xs font-bold tracking-[0.2em] text-ggr-900/75 uppercase sm:text-sm"
        />
        <h1 className="mt-3 max-w-full font-display text-4xl leading-tight font-extrabold tracking-wide wrap-anywhere text-ggr-900 uppercase sm:text-5xl md:text-6xl">
          {title}
        </h1>
        <span aria-hidden="true" className="mt-6 block h-1 w-16 rounded-full bg-gold" />
        {children}
      </div>
    </div>
  )
}
