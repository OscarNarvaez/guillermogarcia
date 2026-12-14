import { ui } from '@/content/ui'

/** Destino del SkipLink: el `<main>` de App (03-secciones, como Gustavo `index.html:197, 222`). */
export const MAIN_CONTENT_ID = 'contenido-principal'

/**
 * "Saltar al contenido": oculto (`sr-only`) hasta que recibe el foco con el teclado; entonces aparece fijo
 * arriba a la izquierda, por encima de la navbar. Lleva al `<main>`, que tiene `tabIndex={-1}` para que el
 * foco se mueva de verdad. El relleno va con la variante `focus:` (P-1 de la verificación de la Fase 2):
 * `focus:not-sr-only` pone `padding: 0`, y Tailwind emite `focus:px-4`/`focus:py-3` después, así que ganan.
 */
export function SkipLink() {
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="sr-only rounded-lg bg-ggr-900 font-display font-bold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:px-4 focus:py-3"
    >
      {ui.skipToContent}
    </a>
  )
}
