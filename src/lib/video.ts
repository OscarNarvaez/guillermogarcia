import { REDUCED_MOTION_QUERY } from '@/hooks/useMediaQuery'

/** Margen del IntersectionObserver: ≥ 300 px antes de entrar en la vista (05 regla 4; Gustavo `index.html:709`). */
export const VIDEO_ROOT_MARGIN = '300px 0px'

type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean } }

/**
 * ¿Puede un video (`ui/LazyVideo.tsx`) cargarse solo al acercarse a la vista? No con
 * `navigator.connection.saveData` (el usuario pidió ahorrar datos) ni con `prefers-reduced-motion: reduce`
 * (nada se mueve sin que el usuario lo pida). Lee el navegador: solo dentro de efectos o manejadores (I-12).
 */
export function canLoadVideoAutomatically(): boolean {
  const saveData = (navigator as NavigatorWithConnection).connection?.saveData === true
  return !saveData && !window.matchMedia(REDUCED_MOTION_QUERY).matches
}
