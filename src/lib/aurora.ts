/**
 * Condiciones de montaje de Aurora (docs/wiki/04-animaciones.md, «Aurora: condiciones de montaje»).
 * Función pura: la lectura del navegador está en src/hooks/useAuroraMount.ts.
 */
export interface AuroraEnvironment {
  /** `prefers-reduced-motion: reduce`. */
  readonly reducedMotion: boolean
  /** `navigator.connection.saveData`. */
  readonly saveData: boolean
  /** `navigator.hardwareConcurrency`, o `undefined` si el navegador no lo expone. */
  readonly hardwareConcurrency: number | undefined
  /** El navegador implementa WebGL2 (la aceleración la exige Aurora al pedir su contexto). Se evalúa al final. */
  readonly webgl2: () => boolean
}

/** Núcleos lógicos que hay que **superar** (con 4 o menos no se monta). */
export const AURORA_MIN_CORES = 4

/** `true` solo si se cumplen las cuatro condiciones de 04. Si alguna falla, queda el degradado CSS. */
export function shouldMountAurora(env: AuroraEnvironment): boolean {
  if (env.reducedMotion || env.saveData) return false
  if (env.hardwareConcurrency !== undefined && env.hardwareConcurrency <= AURORA_MIN_CORES)
    return false
  return env.webgl2()
}
