/**
 * Arranque de la app frente a la red de seguridad de index.html (02, «Contenido visible sin JS»).
 *
 * El script en línea cambia `no-js` por `js` y, si a los 4 s la app no ha arrancado (sin `data-hydrated`), quita
 * `js` para que nada quede oculto. En red muy lenta (3G lento en zonas rurales) la app puede llegar después: sin
 * `js`, los controles que solo funcionan con JS (`data-requires-js`: «Abrir menú», flechas, puntos y pausa de los
 * carruseles) quedaban ocultos para siempre aunque la app ya funcionara (C-6 del centinela de la Fase 7).
 *
 * Al arrancar tarde, la app vuelve a poner `js` (los controles reaparecen) y marca `data-js-late`. Con esa marca:
 * - src/index.css no oculta `data-anim-pending`: el contenido, ya visible, no parpadea;
 * - src/hooks/useMotion.ts no anima las entradas (modo estático): no se ocultan para volver a aparecer.
 */

/** Lo pone la app al arrancar: desactiva la red de seguridad de 4 s de index.html. */
export const HYDRATED_ATTRIBUTE = 'data-hydrated'
/** La app arrancó después de que la red de seguridad quitara `js` (o sin el script en línea). */
export const JS_LATE_ATTRIBUTE = 'data-js-late'

/**
 * Marca el arranque de la app (`data-hydrated`) y, si la red de seguridad ya había quitado `js`, la vuelve a
 * poner con `data-js-late`. Devuelve si llegó tarde. Se llama una vez, antes de hidratar (entry-client.tsx).
 */
export function markAppStarted(root: HTMLElement = document.documentElement): boolean {
  root.setAttribute(HYDRATED_ATTRIBUTE, '')
  const { classList } = root
  if (classList.contains('js')) return false
  root.setAttribute(JS_LATE_ATTRIBUTE, '')
  classList.remove('no-js')
  classList.add('js')
  return true
}

/** ¿Arrancó la app tarde (contenido ya mostrado sin animación por la red de seguridad)? */
export function isJsLate(): boolean {
  return document.documentElement.hasAttribute(JS_LATE_ATTRIBUTE)
}
