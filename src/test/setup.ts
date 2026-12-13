import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Sin `globals` de Vitest, Testing Library no limpia el DOM por su cuenta entre pruebas ni marca el
// entorno de `act()`. Las pruebas que usan `act` de React directamente (T-12b) lo necesitan para que
// React no avise con "The current testing environment is not configured to support act(...)".
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

afterEach(() => {
  cleanup()
})
