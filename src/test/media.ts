/**
 * `matchMedia` controlable para las pruebas (jsdom no lo implementa). Cada consulta vale `false` salvo que
 * una prueba la active con `setMediaQuery()`; los cambios avisan a los listeners `change`, como en un
 * navegador. `resetMediaQueries()` lo deja todo en `false` (se llama después de cada prueba en setup.ts).
 */
type Listener = (event: MediaQueryListEvent) => void

const state = new Map<string, boolean>()
const listeners = new Map<string, Set<Listener>>()

const normalize = (query: string) => query.replace(/\s+/g, ' ').trim()

function listenersOf(query: string): Set<Listener> {
  const key = normalize(query)
  let set = listeners.get(key)
  if (!set) {
    set = new Set()
    listeners.set(key, set)
  }
  return set
}

export function setMediaQuery(query: string, matches: boolean): void {
  const key = normalize(query)
  if ((state.get(key) ?? false) === matches) return
  state.set(key, matches)
  for (const listener of [...listenersOf(key)]) {
    listener({ matches, media: key } as MediaQueryListEvent)
  }
}

export function resetMediaQueries(): void {
  for (const [key, matches] of [...state]) if (matches) setMediaQuery(key, false)
  state.clear()
}

export function installMatchMedia(): void {
  window.matchMedia = (query: string): MediaQueryList => {
    const key = normalize(query)
    return {
      get matches() {
        return state.get(key) ?? false
      },
      media: key,
      onchange: null,
      addEventListener: (_type: string, listener: Listener) => listenersOf(key).add(listener),
      removeEventListener: (_type: string, listener: Listener) => listenersOf(key).delete(listener),
      addListener: (listener: Listener) => listenersOf(key).add(listener),
      removeListener: (listener: Listener) => listenersOf(key).delete(listener),
      dispatchEvent: () => true,
    } as unknown as MediaQueryList
  }
}
