// entry-client.tsx: hidrata si #root trae HTML prerenderizado (un elemento) y renderiza desde cero si
// solo contiene el comentario <!--app-html--> (pnpm dev). En ambos casos marca data-hydrated (red de
// seguridad de la clase `js`, docs/wiki/02-arquitectura.md#contenido-visible-sin-js).
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { hydrateRoot, createRoot, render } = vi.hoisted(() => {
  const render = vi.fn()
  return { hydrateRoot: vi.fn(), render, createRoot: vi.fn(() => ({ render })) }
})

vi.mock('react-dom/client', () => ({ hydrateRoot, createRoot }))

function mountRoot(innerHtml: string): HTMLElement {
  const root = document.createElement('div')
  root.id = 'root'
  root.innerHTML = innerHtml
  document.body.append(root)
  return root
}

describe('entry-client', () => {
  beforeEach(() => {
    vi.resetModules()
    hydrateRoot.mockClear()
    createRoot.mockClear()
    render.mockClear()
    document.documentElement.removeAttribute('data-hydrated')
  })

  afterEach(() => {
    document.getElementById('root')?.remove()
  })

  it('con HTML prerenderizado usa hydrateRoot y marca data-hydrated', async () => {
    const root = mountRoot('<main id="contenido-principal"></main>')
    await import('@/entry-client')
    expect(hydrateRoot).toHaveBeenCalledTimes(1)
    expect(hydrateRoot.mock.calls[0]?.[0]).toBe(root)
    expect(createRoot).not.toHaveBeenCalled()
    expect(document.documentElement).toHaveAttribute('data-hydrated')
  })

  it('si la red de seguridad ya quitó `js` (app tarde), la vuelve a poner con data-js-late (C-6)', async () => {
    mountRoot('<main id="contenido-principal"></main>')
    document.documentElement.className = ''
    try {
      await import('@/entry-client')
      expect(document.documentElement).toHaveClass('js')
      expect(document.documentElement).toHaveAttribute('data-js-late')
    } finally {
      document.documentElement.className = ''
      document.documentElement.removeAttribute('data-js-late')
    }
  })

  it('en una subpágina (data-page) pide su contenido con import() y lo hidrata con App de esa página', async () => {
    const root = mountRoot('<main id="contenido-principal"></main>')
    document.documentElement.setAttribute('data-page', 'gestion')
    try {
      await import('@/entry-client')
      expect(hydrateRoot).toHaveBeenCalledTimes(1)
      expect(hydrateRoot.mock.calls[0]?.[0]).toBe(root)
      // <StrictMode><App page="gestion"><Gestion/></App></StrictMode>
      const strict = hydrateRoot.mock.calls[0]?.[1] as { props: { children: ReactElement } }
      const app = strict.props.children as ReactElement<{ page: string; children: ReactElement }>
      expect(app.props.page).toBe('gestion')
      const { default: Gestion } = await import('@/components/pages/Gestion')
      expect(app.props.children.type).toBe(Gestion)
      expect(document.documentElement).toHaveAttribute('data-hydrated')
    } finally {
      document.documentElement.removeAttribute('data-page')
    }
  })

  it('sin data-page válido, el inicio (sin contenido de subpágina)', async () => {
    mountRoot('<main id="contenido-principal"></main>')
    document.documentElement.setAttribute('data-page', 'otra')
    try {
      await import('@/entry-client')
      const strict = hydrateRoot.mock.calls[0]?.[1] as { props: { children: ReactElement } }
      const app = strict.props.children as ReactElement<{ page: string; children?: unknown }>
      expect(app.props.page).toBe('inicio')
      expect(app.props.children).toBeUndefined()
    } finally {
      document.documentElement.removeAttribute('data-page')
    }
  })

  it('con solo el comentario <!--app-html--> (dev) usa createRoot', async () => {
    const root = mountRoot('<!--app-html-->')
    expect(root.childNodes).toHaveLength(1)
    await import('@/entry-client')
    expect(createRoot).toHaveBeenCalledWith(root)
    expect(render).toHaveBeenCalledTimes(1)
    expect(hydrateRoot).not.toHaveBeenCalled()
    expect(document.documentElement).toHaveAttribute('data-hydrated')
  })
})
