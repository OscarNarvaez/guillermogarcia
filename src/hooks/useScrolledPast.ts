import { useCallback, useSyncExternalStore } from 'react'

/**
 * `true` cuando la página se ha desplazado más de `offset` px. Listener de `scroll` pasivo y limitado a un
 * aviso por fotograma con `requestAnimationFrame` (docs/wiki/05-rendimiento.md, regla 10). Seguro en el
 * servidor: allí y durante la hidratación vale `false` (como el HTML prerenderizado).
 */
export function useScrolledPast(offset: number): boolean {
  const subscribe = useCallback((onChange: () => void) => {
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        onChange()
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])
  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > offset,
    () => false,
  )
}
