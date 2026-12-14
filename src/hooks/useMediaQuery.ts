import { useCallback, useSyncExternalStore } from 'react'

/** Consulta de `prefers-reduced-motion` (docs/wiki/04-animaciones.md, regla 5). */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** Escritorio para la navbar: > 900 px, como en el sitio de Gustavo (`styles.css:1280`). */
export const DESKTOP_NAV_QUERY = '(min-width: 901px)'

/**
 * `true` si la media query se cumple. Seguro en el servidor: allí (y durante la hidratación) devuelve
 * `false`, así que el primer render del cliente coincide con el HTML prerenderizado (I-12); justo después
 * React vuelve a renderizar con el valor real si es distinto.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** `true` con `prefers-reduced-motion: reduce` (sin animaciones, ShinyText/ClickSpark con `disabled`). */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery(REDUCED_MOTION_QUERY)
}
