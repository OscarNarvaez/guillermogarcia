import { useEffect, useState, useSyncExternalStore } from 'react'
import { whenIdle } from '@/hooks/idle'
import { REDUCED_MOTION_QUERY, usePrefersReducedMotion } from '@/hooks/useMediaQuery'

/**
 * Carga diferida de GSAP (SplitText y AnimatedContent, 04-animaciones; 05-rendimiento, regla 11).
 *
 * GSAP pesa unos 50 KB gzip. En vez de ir en el JS inicial, se pide con `import()` **después** de hidratar,
 * en el primer momento libre (`requestIdleCallback`, como mucho `MOTION_IDLE_TIMEOUT_MS`), y **solo** sin
 * `prefers-reduced-motion: reduce` y sin `saveData` (en esos casos no hay animación y no se descarga). Mientras
 * llega, los envoltorios (`Reveal`, `RevealText`) renderizan el mismo contenido con `data-anim-pending` (oculto
 * solo bajo `.js`, regla 7 de 04): el HTML prerenderizado y el primer render del cliente son idénticos (I-12).
 * Si la carga falla, o no termina en `MOTION_LOAD_TIMEOUT_MS` desde que se decide cargar (no desde la
 * petición), el contenido se muestra sin animación y ya no se vuelve a ocultar aunque GSAP llegue después.
 *
 * Para no sumar tareas largas (TBT), la llegada se reparte: la evaluación del módulo de GSAP es una tarea y
 * después cada entrada pasa a su componente animado **en su propia tarea** (`setTimeout`), en el orden en que se
 * montaron (el subtítulo del hero, el primero). Antes, las 8 entradas se volvían a montar a la vez en la misma
 * tarea que la evaluación (≈ 0,3 s con la CPU 4× más lenta).
 */
export type MotionComponents = typeof import('@/components/ui/motion-components')

type LoadState =
  | { readonly status: 'idle' | 'loading' | 'failed' | 'skipped' }
  | { readonly status: 'ready'; readonly components: MotionComponents }

const IDLE: LoadState = { status: 'idle' }
let state: LoadState = IDLE
let promise: Promise<void> | null = null
let deadline: ReturnType<typeof setTimeout> | null = null
const listeners = new Set<() => void>()

/**
 * Tiempo máximo de espera por GSAP desde que se decide cargarlo (tras hidratar). La red de seguridad de
 * index.html (4 s) no cubre este fragmento, porque la hidratación ya ha empezado: si la petición se retrasa,
 * se queda colgada o la red es muy lenta, al vencer el contenido marcado se muestra sin animación (regla 7 de 04).
 */
export const MOTION_LOAD_TIMEOUT_MS = 2500

/**
 * Plazo máximo de `requestIdleCallback` antes de pedir GSAP igualmente. Muy por debajo de
 * `MOTION_LOAD_TIMEOUT_MS`, para que al subtítulo del hero (la primera entrada, visible al cargar) le dé
 * tiempo a animarse.
 */
export const MOTION_IDLE_TIMEOUT_MS = 1000

/** Estados definitivos: el contenido se muestra sin animación y no se vuelve a ocultar. */
const isFinal = (status: LoadState['status']) => status === 'failed' || status === 'skipped'

function update(next: LoadState) {
  // `failed`/`skipped` son definitivos: si GSAP llega tarde, no se oculta ni se anima nada.
  if (isFinal(state.status)) return
  state = next
  if (deadline !== null && next.status !== 'loading') {
    clearTimeout(deadline)
    deadline = null
  }
  if (next.status === 'ready') {
    // Sin avisar a todos a la vez: cada entrada cambia en su propia tarea (`drainReady`).
    drainReady()
    return
  }
  for (const listener of [...listeners]) listener()
}

/** Arranca (una sola vez) el tiempo límite de `MOTION_LOAD_TIMEOUT_MS`. */
function startDeadline() {
  if (state.status !== 'idle') return
  // Sin avisar a nadie: para los componentes, `loading` e `idle` son lo mismo (contenido pendiente).
  state = { status: 'loading' }
  deadline = setTimeout(() => update({ status: 'failed' }), MOTION_LOAD_TIMEOUT_MS)
}

/** Entradas que esperan a GSAP, en orden de montaje. */
const waiting: ((components: MotionComponents) => void)[] = []
let draining = false

/** Con GSAP listo, pasa las entradas que esperan a su componente animado, una por tarea. */
function drainReady() {
  if (draining) return
  draining = true
  const step = () => {
    const next = waiting.shift()
    if (!next || state.status !== 'ready') {
      draining = false
      return
    }
    next(state.components)
    setTimeout(step, 0)
  }
  setTimeout(step, 0)
}

/** Avisa a `callback` cuando le toque (ver `drainReady`). Devuelve la función que cancela el aviso. */
function whenReady(callback: (components: MotionComponents) => void): () => void {
  waiting.push(callback)
  if (state.status === 'ready') drainReady()
  return () => {
    const index = waiting.indexOf(callback)
    if (index >= 0) waiting.splice(index, 1)
  }
}

/**
 * Pide el fragmento de GSAP una sola vez (las llamadas siguientes reutilizan la misma promesa). La promesa se
 * resuelve cuando el fragmento ha llegado (o ha fallado).
 */
export function loadMotionComponents(): Promise<void> {
  if (!promise) {
    startDeadline()
    promise = import('@/components/ui/motion-components').then(
      (components) => update({ status: 'ready', components }),
      () => update({ status: 'failed' }),
    )
  }
  return promise
}

type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean } }

/** `saveData` activo (ahorro de datos): no se descarga GSAP, como no se monta Aurora (04). */
function prefersSaveData(): boolean {
  return (navigator as NavigatorWithConnection).connection?.saveData === true
}

/**
 * Decide, tras hidratar, si se carga GSAP (solo en el navegador, dentro de efectos):
 * - con reduced-motion no hace nada (los componentes ya están en modo estático);
 * - con `saveData`, no se descarga: modo estático definitivo (`skipped`);
 * - si no, arranca el tiempo límite y pide el fragmento en el primer momento libre.
 */
export function scheduleMotionLoad(): void {
  if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return
  if (state.status !== 'idle') return
  if (prefersSaveData()) {
    update({ status: 'skipped' })
    return
  }
  startDeadline()
  whenIdle(() => void loadMotionComponents(), MOTION_IDLE_TIMEOUT_MS)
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

/** Componentes animados, si GSAP ya había llegado al montar (p. ej. un componente que se monta más tarde). */
const readyComponents = () => (state.status === 'ready' ? state.components : null)

export type MotionMode =
  | { readonly mode: 'pending' }
  | { readonly mode: 'static' }
  | { readonly mode: 'animated'; readonly components: MotionComponents }

const PENDING: MotionMode = { mode: 'pending' }
const STATIC: MotionMode = { mode: 'static' }

/**
 * Cómo debe renderizarse una entrada animada:
 * - `pending`: GSAP aún no ha llegado o no le ha tocado → contenido con `data-anim-pending` (servidor,
 *   hidratación y carga);
 * - `static`: reduced-motion, `saveData` o fallo de carga → contenido visible, sin animación (regla 5 de 04);
 * - `animated`: GSAP listo y su turno → el componente de React Bits.
 * Una vez en `static`, el componente se queda así (no vuelve a ocultar contenido que ya se ha visto).
 */
export function useMotion(): MotionMode {
  const reducedMotion = usePrefersReducedMotion()
  // Durante la hidratación vale IDLE (getServerSnapshot): aunque `components` ya tuviera valor, se renderiza
  // lo mismo que en el servidor.
  const load = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const [components, setComponents] = useState<MotionComponents | null>(readyComponents)
  const [settledStatic, setSettledStatic] = useState(false)
  const wantsStatic = reducedMotion || isFinal(load.status)
  // Patrón «estado derivado de renders anteriores» de React: se fija durante el render, sin efecto.
  if (wantsStatic && !settledStatic) setSettledStatic(true)

  useEffect(() => {
    // Se consulta la preferencia real dentro: en el primer efecto tras hidratar, `reducedMotion` aún vale `false`.
    scheduleMotionLoad()
  }, [reducedMotion])

  useEffect(() => (components ? undefined : whenReady(setComponents)), [components])

  if (settledStatic || wantsStatic) return STATIC
  if (components && load.status === 'ready') return { mode: 'animated', components }
  return PENDING
}
