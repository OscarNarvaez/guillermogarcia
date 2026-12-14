import { PlayIcon } from '@/components/ui/icons'

interface PlayOverlayProps {
  /** Nombre accesible completo («Reproducir el video: <título>»). */
  label: string
  onClick: () => void
}

/**
 * Botón «reproducir» que cubre un medio (póster de `LazyVideo`, miniatura de `EmbedFacade`): toda la superficie
 * es clicable y, en el centro, un círculo `gold` con el triángulo `ggr-950` (8,1:1, 01-marca).
 * - Foco visible (I-18): el medio recorta lo que sobresale (`overflow-hidden`), así que el anillo no va en el
 *   botón sino en el círculo, y es **doble** (banda `ggr-950` + halo blanco, como `focus-dual`), porque la
 *   imagen de debajo puede ser clara u oscura (01-marca, «Foco visible»). Con `outline-hidden` (contorno
 *   transparente) el modo de alto contraste sigue mostrando el foco del botón.
 * - Sin JS no hace nada: `data-requires-js` lo oculta (src/index.css); el póster o la miniatura siguen visibles.
 * - Microinteracción de 200 ms (`transition-ui`, regla 1 de 04).
 */
export function PlayOverlay({ label, onClick }: PlayOverlayProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      data-requires-js=""
      className="group absolute inset-0 grid cursor-pointer place-items-center bg-black/20 transition-ui duration-200 ease-out hover:bg-black/35 focus-visible:outline-hidden"
    >
      <span
        aria-hidden="true"
        className="grid size-16 place-items-center rounded-full bg-gold text-ggr-950 shadow-[0_10px_24px_color-mix(in_oklab,var(--color-black)_35%,transparent)] group-focus-visible:shadow-[0_0_0_4px_var(--color-white),0_10px_24px_color-mix(in_oklab,var(--color-black)_35%,transparent)] group-focus-visible:outline-2 group-focus-visible:outline-offset-0 group-focus-visible:outline-ggr-950"
      >
        <PlayIcon className="ml-1 size-7" />
      </span>
    </button>
  )
}
