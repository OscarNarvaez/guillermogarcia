import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange)
  return () => document.removeEventListener('visibilitychange', onChange)
}

/**
 * `true` mientras la pestaña está visible (`document.visibilityState`). Seguro en el servidor: allí y
 * durante la hidratación vale `true`, como el HTML prerenderizado (I-12).
 */
export function usePageVisible(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => document.visibilityState !== 'hidden',
    () => true,
  )
}
