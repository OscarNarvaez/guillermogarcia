// T-12b (I-12): el HTML del servidor se hidrata sin errores ni diferencias.
//
// El HTML "del servidor" NO se genera aquí: jsdom define `window` y `document`, así que un componente
// que renderice distinto según `typeof window` daría el mismo HTML en los dos lados y la prueba pasaría
// aunque la hidratación real fallara. Se genera en un worker de Node sin esos globales
// (src/test/server-render.worker.mjs), como el prerender real, y luego se hidrata en jsdom.
import { resolve } from 'node:path'
import { Worker } from 'node:worker_threads'
import { act, StrictMode } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import App from '@/App'

interface ServerRender {
  html: string
  globals: { window: string; document: string }
}

/** `process.cwd()` (raíz del repo): en jsdom, `import.meta.url` no es una URL `file:`. */
const WORKER = resolve(process.cwd(), 'src/test/server-render.worker.mjs')

function renderInServer(): Promise<ServerRender> {
  const worker = new Worker(WORKER)
  return new Promise<ServerRender>((resolveRender, reject) => {
    worker.once('message', (message: ServerRender) => resolveRender(message))
    worker.once('error', reject)
    worker.once('exit', (code) => {
      reject(new Error(`El worker de render terminó (código ${code}) sin devolver HTML`))
    })
  }).finally(() => worker.terminate())
}

describe('T-12b · hidratación', () => {
  let server: ServerRender
  let container: HTMLElement | null = null
  let root: Root | null = null

  beforeAll(async () => {
    server = await renderInServer()
  }, 60_000)

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = null
    container = null
  })

  it('el HTML del servidor se genera sin window ni document', () => {
    expect(server.globals).toEqual({ window: 'undefined', document: 'undefined' })
    expect(server.html).toMatch(/<h1[\s>]/)
  })

  it('hydrateRoot sobre el HTML del servidor no dispara onRecoverableError ni console.error', async () => {
    container = document.createElement('div')
    container.id = 'root'
    container.innerHTML = server.html
    document.body.append(container)

    const onRecoverableError = vi.fn()
    const consoleError = vi.spyOn(console, 'error')

    await act(async () => {
      root = hydrateRoot(
        container as HTMLElement,
        <StrictMode>
          <App />
        </StrictMode>,
        { onRecoverableError },
      )
    })

    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(consoleError).not.toHaveBeenCalled()
    expect(container.querySelector('h1 img')).not.toBeNull()
  })
})
