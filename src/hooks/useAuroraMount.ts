import { useEffect, useState } from 'react'
import { whenIdle } from '@/hooks/idle'
import { REDUCED_MOTION_QUERY, usePrefersReducedMotion } from '@/hooks/useMediaQuery'
import { shouldMountAurora, type AuroraEnvironment } from '@/lib/aurora'
import { onIntroGone } from '@/lib/intro'
import { prefersSaveData } from '@/lib/save-data'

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
  const cores = navigator.hardwareConcurrency
  return {
    reducedMotion: window.matchMedia(REDUCED_MOTION_QUERY).matches,
    saveData: prefersSaveData(),
    hardwareConcurrency: typeof cores === 'number' && cores > 0 ? cores : undefined,
    webgl2: supportsWebGL2,
  }
}

/** Plazo máximo de `requestIdleCallback` antes de montar Aurora igualmente. */
const AURORA_IDLE_TIMEOUT_MS = 3000

/**
 * `true` cuando hay que montar Aurora: en el primer momento libre tras hidratar, solo si se cumplen las
 * cuatro condiciones de 04 (WebGL2, sin reduced-motion, sin `saveData`, más de 4 núcleos o desconocido).
 * En el servidor y durante la hidratación vale `false` (se ve el degradado de respaldo). Si después se
 * activa reduced-motion, Aurora se desmonta. Si hay intro del volcán, espera a que termine.
 */
export function useAuroraMount(): boolean {
  const [allowed, setAllowed] = useState(false)
  const reducedMotion = usePrefersReducedMotion()
  useEffect(() => {
    // Con la pantalla de carga (intro del volcán) en pantalla, Aurora espera a que termine: su contexto WebGL
    // (hasta ≈ 0,9 s en frío) no compite con el video ni se ve debajo de la capa. Sin intro, no espera nada.
    let cancelIdle = () => {}
    const stopWaiting = onIntroGone(() => {
      cancelIdle = whenIdle(
        () => setAllowed(shouldMountAurora(readAuroraEnvironment())),
        AURORA_IDLE_TIMEOUT_MS,
      )
    })
    return () => {
      stopWaiting()
      cancelIdle()
    }
  }, [])
  return allowed && !reducedMotion
}
