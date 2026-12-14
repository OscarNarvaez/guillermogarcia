import { useEffect, useState, useSyncExternalStore } from 'react'
import { REDUCED_MOTION_QUERY, usePrefersReducedMotion } from '@/hooks/useMediaQuery'

/**
 * Carga diferida de GSAP (SplitText y AnimatedContent, 04-animaciones; 05-rendimiento).
 *
 * GSAP pesa unos 50 KB gzip. En vez de ir en el JS inicial, se pide con `import()` **después** de hidratar y
 * **solo** si no hay `prefers-reduced-motion: reduce` (con reduced-motion no hay nada que animar y no se
 * descarga). Mientras llega, los envoltorios (`Reveal`, `RevealText`) renderizan el mismo contenido con
 * `data-anim-pending` (oculto solo bajo `.js`, regla 7 de 04): el HTML prerenderizado y el primer render del
 * cliente son idénticos (I-12). Si la carga falla, o no termina en `MOTION_LOAD_TIMEOUT_MS`, el contenido se
 * muestra sin animación y ya no se vuelve a ocultar aunque GSAP llegue después.
 */
export type MotionComponents = typeof import('@/components/ui/motion-components')

type LoadState =
  | { readonly status: 'idle' | 'loading' | 'failed' }
  | { readonly status: 'ready'; readonly components: MotionComponents }

const IDLE: LoadState = { status: 'idle' }
let state: LoadState = IDLE
let promise: Promise<void> | null = null
const listeners = new Set<() => void>()

/**
 * Tiempo máximo de espera por GSAP desde que se pide. La red de seguridad de index.html (4 s) no cubre este
 * fragmento, porque la hidratación ya ha empezado: si la petición se queda colgada (o la red es muy lenta),
 * al vencer el contenido marcado se muestra sin animación (regla 7 de 04).
 */
export const MOTION_LOAD_TIMEOUT_MS = 2500

function update(next: LoadState) {
  // `failed` es definitivo (error o tiempo agotado): si GSAP llega tarde, no se oculta ni se anima nada.
  if (state.status === 'failed') return
  state = next
  for (const listener of [...listeners]) listener()
}

/** Pide el fragmento de GSAP una sola vez (las llamadas siguientes reutilizan la misma promesa). */
export function loadMotionComponents(): Promise<void> {
  if (!promise) {
    // Sin avisar a nadie: para los componentes, `loading` e `idle` son lo mismo (contenido pendiente).
    state = { status: 'loading' }
    const timeout = setTimeout(() => update({ status: 'failed' }), MOTION_LOAD_TIMEOUT_MS)
    promise = import('@/components/ui/motion-components').then(
      (components) => {
        clearTimeout(timeout)
        update({ status: 'ready', components })
      },
      () => {
        clearTimeout(timeout)
        update({ status: 'failed' })
      },
    )
  }
  return promise
}

/** Estado de la carga (diagnóstico y pruebas). */
export function motionLoadStatus(): LoadState['status'] {
  return state.status
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const getSnapshot = () => state
/** En el servidor y durante la hidratación, siempre «pendiente» (como el HTML prerenderizado). */
const getServerSnapshot = () => IDLE

export type MotionMode =
  | { readonly mode: 'pending' }
  | { readonly mode: 'static' }
  | { readonly mode: 'animated'; readonly components: MotionComponents }

const PENDING: MotionMode = { mode: 'pending' }
const STATIC: MotionMode = { mode: 'static' }

/**
 * Cómo debe renderizarse una entrada animada:
 * - `pending`: GSAP aún no ha llegado → contenido con `data-anim-pending` (servidor, hidratación y carga);
 * - `static`: reduced-motion o fallo de carga → contenido visible, sin animación (regla 5 de 04);
 * - `animated`: GSAP listo → el componente de React Bits.
 * Una vez en `static`, el componente se queda así (no vuelve a ocultar contenido que ya se ha visto).
 */
export function useMotion(): MotionMode {
  const reducedMotion = usePrefersReducedMotion()
  const load = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const [settledStatic, setSettledStatic] = useState(false)
  const wantsStatic = reducedMotion || load.status === 'failed'
  // Patrón «estado derivado de renders anteriores» de React: se fija durante el render, sin efecto.
  if (wantsStatic && !settledStatic) setSettledStatic(true)

  useEffect(() => {
    // Se consulta la preferencia real: en el primer efecto tras hidratar, `reducedMotion` aún vale `false`.
    if (!window.matchMedia(REDUCED_MOTION_QUERY).matches) void loadMotionComponents()
  }, [reducedMotion])

  if (settledStatic || wantsStatic) return STATIC
  if (load.status === 'ready') return { mode: 'animated', components: load.components }
  return PENDING
}
