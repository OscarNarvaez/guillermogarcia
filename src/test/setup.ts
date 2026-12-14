import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { installMatchMedia, resetMediaQueries } from './media'

// Sin `globals` de Vitest, Testing Library no limpia el DOM por su cuenta entre pruebas ni marca el
// entorno de `act()`. Las pruebas que usan `act` de React directamente (T-12b) lo necesitan para que
// React no avise con "The current testing environment is not configured to support act(...)".
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

// APIs del navegador que jsdom no trae y que usan los componentes (solo dentro de efectos):
// - matchMedia (reduced-motion, punto de corte de la navbar, ClickSpark), controlable con src/test/media.ts;
// - IntersectionObserver (ShinyText), inerte: nunca avisa;
// - canvas 2D (ClickSpark): jsdom no lo implementa y lo anuncia por console.error; sin contexto, ClickSpark
//   descarta la chispa, que es lo esperado en las pruebas.
// Las pruebas con `// @vitest-environment node` (render del servidor) no tienen DOM: ahí no se instala nada.
const hasDom = typeof window !== 'undefined'

if (hasDom) installMatchMedia()

if (hasDom && !('IntersectionObserver' in window)) {
  class InertIntersectionObserver {
    readonly root = null
    readonly rootMargin = '0px'
    readonly thresholds = [0]
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }
  Object.assign(window, { IntersectionObserver: InertIntersectionObserver })
}

if (hasDom) {
  HTMLCanvasElement.prototype.getContext = (() =>
    null) as typeof HTMLCanvasElement.prototype.getContext
}

afterEach(() => {
  if (!hasDom) return
  cleanup()
  resetMediaQueries()
})
