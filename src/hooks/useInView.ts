import { useEffect, useState, type RefObject } from 'react'

/**
 * `true` mientras el elemento corta el viewport (IntersectionObserver, 05-rendimiento regla 10). Empieza en
 * `true` (servidor, hidratación y navegadores sin IntersectionObserver), así que solo sirve para **pausar**
 * trabajo fuera de pantalla, nunca para ocultar contenido.
 */
export function useInView(ref: RefObject<Element | null>, rootMargin = '0px'): boolean {
  const [inView, setInView] = useState(true)
  useEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { rootMargin },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, rootMargin])
  return inView
}
