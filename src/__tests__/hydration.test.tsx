// T-12b (I-12): el HTML del servidor se hidrata sin errores ni diferencias, en desarrollo y en producción.
//
// El HTML "del servidor" NO se genera aquí: jsdom define `window` y `document`, así que un componente
// que renderice distinto según `typeof window` daría el mismo HTML en los dos lados y la prueba pasaría
// aunque la hidratación real fallara. Se genera en un worker de Node sin esos globales
// (src/test/server-render.worker.mjs), como el prerender real, y luego se hidrata en jsdom.
//
// Modo producción (O-5 de la Fase 1): el worker corre con NODE_ENV=production (DEV = false, como
// `pnpm build`) y el lado de jsdom con `vi.stubEnv('DEV', false)`. Así se hidrata el HTML real del sitio
// publicado, sin los elementos "Pendiente" que solo existen en desarrollo.
//
// El servidor no tiene media queries ni scroll (instantánea de servidor `false`). El segundo caso hidrata
// con el cliente en el estado opuesto (escritorio, reduced-motion y `scrollY` > 24, C-4 de la Fase 2):
// si algún componente leyera `matchMedia` o `scrollY` durante el render (I-12), React lo detectaría aquí.
import { resolve } from 'node:path'
import { Worker } from 'node:worker_threads'
import { act, StrictMode } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { waitFor } from '@testing-library/react'
import App from '@/App'
import Gestion from '@/components/pages/Gestion'
import Trayectoria from '@/components/pages/Trayectoria'
import { gestion } from '@/content/gestion'
import { trayectoria } from '@/content/trayectoria'
import { ui } from '@/content/ui'
import { DESKTOP_NAV_QUERY, REDUCED_MOTION_QUERY } from '@/hooks/useMediaQuery'
import type { PageId } from '@/lib/pages'
import { setMediaQuery } from '@/test/media'

type Mode = 'test' | 'production'

interface ServerRender {
  html: string
  globals: { window: string; document: string }
  env: { DEV: boolean; MODE: string }
}

/** `process.cwd()` (raíz del repo): en jsdom, `import.meta.url` no es una URL `file:`. */
const WORKER = resolve(process.cwd(), 'src/test/server-render.worker.mjs')

function renderInServer(mode: Mode, page: PageId = 'inicio'): Promise<ServerRender> {
  const worker = new Worker(WORKER, {
    workerData: { mode, page },
    env: { ...process.env, NODE_ENV: mode === 'production' ? 'production' : 'development' },
  })
  return new Promise<ServerRender>((resolveRender, reject) => {
    worker.once('message', (message: ServerRender) => resolveRender(message))
    worker.once('error', reject)
    worker.once('exit', (code) => {
      reject(new Error(`El worker de render terminó (código ${code}) sin devolver HTML`))
    })
  }).finally(() => worker.terminate())
}

describe.each([
  { mode: 'test' as const, dev: true },
  { mode: 'production' as const, dev: false },
])('T-12b · hidratación (modo $mode)', ({ mode, dev }) => {
  let server: ServerRender
  let container: HTMLElement | null = null
  let root: Root | null = null

  beforeAll(async () => {
    server = await renderInServer(mode)
  }, 60_000)

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = null
    container = null
  })

  it('el HTML del servidor se genera sin window ni document, con el DEV del modo', () => {
    expect(server.globals).toEqual({ window: 'undefined', document: 'undefined' })
    expect(server.env.DEV).toBe(dev)
    expect(server.html).toMatch(/<h1[\s>]/)
    // Los marcadores "Pendiente" solo existen en desarrollo (I-14).
    expect(server.html.includes(`title="${ui.pending}"`)).toBe(dev)
  })

  /** Hidrata el HTML del servidor en jsdom y devuelve los espías de errores. */
  async function hydrateServerHtml() {
    vi.stubEnv('DEV', dev)
    const element = document.createElement('div')
    element.id = 'root'
    element.innerHTML = server.html
    document.body.append(element)
    container = element

    const onRecoverableError = vi.fn()
    const consoleError = vi.spyOn(console, 'error')

    await act(async () => {
      root = hydrateRoot(
        element,
        <StrictMode>
          <App />
        </StrictMode>,
        { onRecoverableError },
      )
    })
    return { element, onRecoverableError, consoleError }
  }

  it('hydrateRoot sobre el HTML del servidor no dispara onRecoverableError ni console.error', async () => {
    const { element, onRecoverableError, consoleError } = await hydrateServerHtml()

    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(consoleError).not.toHaveBeenCalled()
    expect(element.querySelector('h1 img')).not.toBeNull()
    expect(element.querySelector('header nav')).not.toBeNull()
    expect(element.querySelector('footer')).not.toBeNull()
  })

  it('hidrata sin errores con escritorio, reduced-motion y la página desplazada (scrollY > 24)', async () => {
    setMediaQuery(DESKTOP_NAV_QUERY, true)
    setMediaQuery(REDUCED_MOTION_QUERY, true)
    const scrollY = Object.getOwnPropertyDescriptor(window, 'scrollY')
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 500 })
    try {
      // El servidor no conoce el scroll: el HTML llega sin data-scrolled.
      expect(server.html).not.toContain('data-scrolled')

      const { element, onRecoverableError, consoleError } = await hydrateServerHtml()

      expect(onRecoverableError).not.toHaveBeenCalled()
      expect(consoleError).not.toHaveBeenCalled()
      // Tras hidratar, el cliente aplica su valor real (useSyncExternalStore vuelve a renderizar).
      expect(element.querySelector('header')).toHaveAttribute('data-scrolled')
      expect(element.querySelector('[data-anim-pending]')).toBeNull()
    } finally {
      if (scrollY) Object.defineProperty(window, 'scrollY', scrollY)
      else Reflect.deleteProperty(window, 'scrollY')
    }
  })
})

// Subpáginas (02, «Páginas»): el mismo contenido que entry-client.tsx hidrata tras su `import()`. En producción, como
// el prerender. En «Leyes y gestiones», las pestañas aparecen justo después de hidratar (useSyncExternalStore), sin
// diferencias con el HTML del servidor, que trae los tres grupos como enlaces y secciones.
describe.each([
  { page: 'trayectoria' as const, content: <Trayectoria />, h1: trayectoria.header.title },
  { page: 'gestion' as const, content: <Gestion />, h1: gestion.header.title },
])('T-12b · hidratación de la subpágina $page (producción)', ({ page, content, h1 }) => {
  let server: ServerRender
  let container: HTMLElement | null = null
  let root: Root | null = null

  beforeAll(async () => {
    server = await renderInServer('production', page)
  }, 60_000)

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = null
    container = null
  })

  it('hydrateRoot sobre el HTML del servidor no dispara onRecoverableError ni console.error', async () => {
    expect(server.globals).toEqual({ window: 'undefined', document: 'undefined' })
    expect(server.html).toContain(h1)
    expect(server.html).not.toContain('intro-volcan')
    vi.stubEnv('DEV', false)
    const element = document.createElement('div')
    element.id = 'root'
    element.innerHTML = server.html
    document.body.append(element)
    container = element
    const onRecoverableError = vi.fn()
    const consoleError = vi.spyOn(console, 'error')

    await act(async () => {
      root = hydrateRoot(
        element,
        <StrictMode>
          <App page={page}>{content}</App>
        </StrictMode>,
        { onRecoverableError },
      )
    })

    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(consoleError).not.toHaveBeenCalled()
    expect(element.querySelectorAll('h1')).toHaveLength(1)
    if (page === 'gestion') {
      // El servidor no trae pestañas; tras hidratar, sí (y los paneles inactivos pasan a `hidden`).
      expect(server.html).not.toContain('role="tab"')
      expect(element.querySelectorAll('[role="tab"]')).toHaveLength(gestion.groups.length)
      expect(element.querySelectorAll('[role="tabpanel"][hidden]')).toHaveLength(
        gestion.groups.length - 1,
      )
    }
  })
})

// Enlace directo a un grupo (`/gestion#debates`; C-2 del centinela de las páginas): el primer render sigue siendo el del
// servidor (sin pestañas, «Leyes» como primero) y la pestaña del ancla se abre después, en un efecto.
describe('T-12b · «Leyes y gestiones» con un ancla de grupo en la URL (producción)', () => {
  let server: ServerRender
  let container: HTMLElement | null = null
  let root: Root | null = null

  beforeAll(async () => {
    server = await renderInServer('production', 'gestion')
  }, 60_000)

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = null
    container = null
    window.history.replaceState(null, '', window.location.pathname)
    delete (Element.prototype as Partial<Element>).scrollIntoView
  })

  it('hidrata sin diferencias y, después, abre la pestaña de #debates', async () => {
    window.history.replaceState(null, '', '#debates')
    // jsdom no implementa scrollIntoView (la pestaña del ancla se lleva a la vista en el fotograma siguiente).
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    vi.stubEnv('DEV', false)
    const element = document.createElement('div')
    element.id = 'root'
    element.innerHTML = server.html
    document.body.append(element)
    container = element
    const onRecoverableError = vi.fn()
    const consoleError = vi.spyOn(console, 'error')

    await act(async () => {
      root = hydrateRoot(
        element,
        <StrictMode>
          <App page="gestion">
            <Gestion />
          </App>
        </StrictMode>,
        { onRecoverableError },
      )
    })

    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(consoleError).not.toHaveBeenCalled()
    const selected = element.querySelector('[role="tab"][aria-selected="true"]')
    expect(selected?.getAttribute('aria-controls')).toBe('debates')
    expect(element.querySelector<HTMLElement>('#debates')?.hidden).toBe(false)
    expect(element.querySelector<HTMLElement>('#leyes')?.hidden).toBe(true)
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled())
  })
})
