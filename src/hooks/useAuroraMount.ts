import { useEffect, useState } from 'react'
import { REDUCED_MOTION_QUERY, usePrefersReducedMotion } from '@/hooks/useMediaQuery'
import { shouldMountAurora, type AuroraEnvironment } from '@/lib/aurora'

type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean } }

/**
 * El navegador implementa WebGL2. No se crea un contexto de prueba: el primer contexto WebGL de la página
 * bloquea el hilo principal (0,2–0,9 s medidos) y Aurora tendría que crear después el suyo. Aurora pide su
 * único contexto con `failIfMajorPerformanceCaveat`: si no hay aceleración por hardware, no lo obtiene y
 * se sigue viendo el degradado de respaldo (04, «Aurora: condiciones de montaje»).
 */
export function supportsWebGL2(): boolean {
  return typeof window.WebGL2RenderingContext === 'function'
}

/** Lee el entorno del navegador (solo dentro de efectos o callbacks). */
export function readAuroraEnvironment(): AuroraEnvironment {
  const nav = navigator as NavigatorWithConnection
  const cores = nav.hardwareConcurrency
  return {
    reducedMotion: window.matchMedia(REDUCED_MOTION_QUERY).matches,
    saveData: nav.connection?.saveData === true,
    hardwareConcurrency: typeof cores === 'number' && cores > 0 ? cores : undefined,
    webgl2: supportsWebGL2,
  }
}

/** Ejecuta `callback` cuando el navegador esté libre (`requestIdleCallback` o, si no existe, `setTimeout`). */
function whenIdle(callback: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(callback, { timeout: 3000 })
    return () => window.cancelIdleCallback(id)
  }
  const id = window.setTimeout(callback, 200)
  return () => window.clearTimeout(id)
}

/**
 * `true` cuando hay que montar Aurora: en el primer momento libre tras hidratar, solo si se cumplen las
 * cuatro condiciones de 04 (WebGL2, sin reduced-motion, sin `saveData`, más de 4 núcleos o desconocido).
 * En el servidor y durante la hidratación vale `false` (se ve el degradado de respaldo). Si después se
 * activa reduced-motion, Aurora se desmonta.
 */
export function useAuroraMount(): boolean {
  const [allowed, setAllowed] = useState(false)
  const reducedMotion = usePrefersReducedMotion()
  useEffect(() => whenIdle(() => setAllowed(shouldMountAurora(readAuroraEnvironment()))), [])
  return allowed && !reducedMotion
}
