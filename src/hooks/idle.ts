/**
 * Ejecuta `callback` cuando el navegador esté libre: `requestIdleCallback` con un plazo máximo (`timeout`) o, si
 * no existe (Safari), `setTimeout` con `fallbackDelay`. Devuelve la función que lo cancela. Solo se llama dentro
 * de efectos o manejadores (usa `window`). La usan el montaje de Aurora (useAuroraMount) y la carga de GSAP
 * (useMotion).
 */
export function whenIdle(callback: () => void, timeout: number, fallbackDelay = 200): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(() => callback(), { timeout })
    return () => window.cancelIdleCallback(id)
  }
  const id = window.setTimeout(callback, fallbackDelay)
  return () => window.clearTimeout(id)
}
