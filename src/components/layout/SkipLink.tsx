import { ui } from '@/content/ui'

/** Destino del SkipLink: el `<main>` de App (03-secciones, como Gustavo `index.html:197, 222`). */
export const MAIN_CONTENT_ID = 'contenido-principal'

/**
 * "Saltar al contenido": oculto (`sr-only`) hasta que recibe el foco con el teclado; entonces aparece fijo
 * arriba a la izquierda, por encima de la navbar. Lleva al `<main>`, que tiene `tabIndex={-1}` para que el
 * foco se mueva de verdad.
 */
export function SkipLink() {
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="sr-only rounded-lg bg-ggr-900 px-4 py-3 font-display font-bold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70]"
    >
      {ui.skipToContent}
    </a>
  )
}
