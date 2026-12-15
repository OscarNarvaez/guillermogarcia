// Aurora del hero (04-animaciones, «Aurora: condiciones de montaje»; 05 regla 6): solo se monta con React.lazy
// en un momento libre y si se cumplen las 4 condiciones (WebGL2, sin reduced-motion, sin saveData y más de
// 4 núcleos o desconocido). Si no, queda el degradado CSS de respaldo. El fondo es decorativo (aria-hidden,
// pointer-events: none) y Aurora recibe la configuración clara con colores de la paleta. El montaje no crea
// ningún contexto WebGL de prueba (C-2 del centinela de la Fase 3): solo comprueba que exista WebGL2, y Aurora
// pide su único contexto con failIfMajorPerformanceCaveat (aurora-webgl.test.tsx). Si el fragmento de Aurora
// no carga o Aurora falla, la página sigue montada con el degradado (C-1).
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuroraProps } from '@/components/reactbits/Aurora'
import { AuroraBackdrop } from '@/components/ui/AuroraBackdrop'
import { REDUCED_MOTION_QUERY } from '@/hooks/useMediaQuery'
import { AURORA } from '@/lib/animation'
import { AURORA_MIN_CORES, shouldMountAurora, type AuroraEnvironment } from '@/lib/aurora'
import { palette } from '@/lib/palette'
import { setMediaQuery } from '@/test/media'

/** Aurora sustituida por un canvas que registra sus props. */
const aurora = vi.hoisted(() => ({ props: [] as AuroraProps[] }))

vi.mock('@/components/reactbits/Aurora', () => ({
  default: (props: AuroraProps) => {
    aurora.props.push(props)
    return <canvas data-testid="aurora" />
  },
}))

describe('shouldMountAurora (función pura)', () => {
  const ok: AuroraEnvironment = {
    reducedMotion: false,
    saveData: false,
    hardwareConcurrency: 8,
    webgl2: () => true,
  }

  it('se monta solo si se cumplen las 4 condiciones', () => {
    expect(shouldMountAurora(ok)).toBe(true)
    expect(shouldMountAurora({ ...ok, hardwareConcurrency: undefined })).toBe(true)
    expect(shouldMountAurora({ ...ok, hardwareConcurrency: AURORA_MIN_CORES + 1 })).toBe(true)
  })

  it.each([
    ['sin WebGL2', { webgl2: () => false }],
    ['con reduced-motion', { reducedMotion: true }],
    ['con saveData', { saveData: true }],
    ['con 4 núcleos', { hardwareConcurrency: 4 }],
    ['con 2 núcleos', { hardwareConcurrency: 2 }],
  ])('no se monta %s', (_name, change) => {
    expect(shouldMountAurora({ ...ok, ...change })).toBe(false)
  })

  it('no crea un contexto WebGL si ya falla una condición barata', () => {
    const webgl2 = vi.fn(() => true)
    expect(shouldMountAurora({ ...ok, saveData: true, webgl2 })).toBe(false)
    expect(webgl2).not.toHaveBeenCalled()
  })
})

describe('AuroraBackdrop (montaje diferido en el navegador)', () => {
  let idle: (() => void)[] = []
  const restore: (() => void)[] = []

  function define(target: object, key: string, value: unknown) {
    const previous = Object.getOwnPropertyDescriptor(target, key)
    Object.defineProperty(target, key, { configurable: true, writable: true, value })
    restore.push(() => {
      if (previous) Object.defineProperty(target, key, previous)
      else Reflect.deleteProperty(target, key)
    })
  }

  let getContext: ReturnType<typeof vi.spyOn>

  /** Simula un navegador; por defecto cumple todas las condiciones. */
  function browser({ webgl2 = true, saveData = false, cores = 8 as number | undefined } = {}) {
    define(window, 'WebGL2RenderingContext', webgl2 ? class WebGL2RenderingContext {} : undefined)
    define(navigator, 'connection', { saveData })
    define(navigator, 'hardwareConcurrency', cores)
  }

  beforeEach(() => {
    idle = []
    aurora.props.length = 0
    define(window, 'requestIdleCallback', (callback: () => void) => idle.push(callback))
    define(window, 'cancelIdleCallback', () => undefined)
    getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
  })

  afterEach(() => {
    // Desmontar antes de restaurar el navegador simulado (la limpieza del efecto usa cancelIdleCallback).
    cleanup()
    for (const undo of restore.splice(0).reverse()) undo()
  })

  async function renderAndIdle() {
    const view = render(<AuroraBackdrop />)
    // Antes del momento libre: solo el degradado de respaldo, sin Aurora.
    expect(screen.queryByTestId('aurora')).toBeNull()
    expect(idle).toHaveLength(1)
    await act(async () => {
      for (const callback of idle) callback()
    })
    // La decisión de montar no crea ningún contexto WebGL (ni de prueba): el único es el de Aurora.
    expect(getContext).not.toHaveBeenCalled()
    return view
  }

  it('fondo decorativo: aria-hidden, sin eventos de puntero y con el degradado de la paleta', () => {
    browser()
    const { container } = render(<AuroraBackdrop />)
    const backdrop = container.querySelector('[data-hero-backdrop]')
    expect(backdrop).toHaveAttribute('aria-hidden', 'true')
    expect(backdrop).toHaveClass('pointer-events-none', 'hero-backdrop')
  })

  it('con todas las condiciones: monta Aurora (lazy) tras el momento libre, con la configuración clara', async () => {
    browser()
    await renderAndIdle()
    expect(await screen.findByTestId('aurora')).toBeInTheDocument()
    const props = aurora.props[aurora.props.length - 1]
    expect(props).toMatchObject({ lightMode: true, mouseInteraction: false })
    expect(props?.amplitude).toBeLessThanOrEqual(1)
    expect(props?.speed).toBeLessThanOrEqual(0.6)
    expect(props?.opacity).toBeLessThan(1)
    const allowed = Object.values(palette)
    for (const stop of props?.colorStops ?? []) expect(allowed).toContain(stop)
    expect(props?.colorStops).toEqual([...AURORA.colorStops])
  })

  it('con la intro del volcán en pantalla, espera a que termine para pedir el momento libre (Fase 7)', async () => {
    browser()
    const html = document.documentElement
    html.classList.add('intro')
    try {
      render(<AuroraBackdrop />)
      expect(idle).toHaveLength(0)
      // Desvanecimiento: todavía se ve la capa, Aurora sigue esperando.
      html.classList.add('intro-out')
      await act(async () => {})
      expect(idle).toHaveLength(0)
      html.classList.remove('intro', 'intro-out')
      await act(async () => {})
      expect(idle).toHaveLength(1)
      await act(async () => {
        for (const callback of idle) callback()
      })
      expect(await screen.findByTestId('aurora')).toBeInTheDocument()
    } finally {
      html.classList.remove('intro', 'intro-out')
    }
  })

  it('con hardwareConcurrency desconocido también se monta', async () => {
    browser({ cores: undefined })
    await renderAndIdle()
    expect(await screen.findByTestId('aurora')).toBeInTheDocument()
  })

  it.each([
    ['sin WebGL2', { webgl2: false }],
    ['con saveData', { saveData: true }],
    ['con hardwareConcurrency 4', { cores: 4 }],
  ])('no se monta %s', async (_name, options) => {
    browser(options)
    await renderAndIdle()
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(screen.queryByTestId('aurora')).toBeNull()
  })

  it('T-11 · con reduced-motion no se monta (ni se consulta WebGL)', async () => {
    browser()
    setMediaQuery(REDUCED_MOTION_QUERY, true)
    await renderAndIdle()
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(screen.queryByTestId('aurora')).toBeNull()
    expect(getContext).not.toHaveBeenCalled()
  })

  it('si se activa reduced-motion con Aurora montada, se desmonta', async () => {
    browser()
    await renderAndIdle()
    expect(await screen.findByTestId('aurora')).toBeInTheDocument()
    act(() => setMediaQuery(REDUCED_MOTION_QUERY, true))
    expect(screen.queryByTestId('aurora')).toBeNull()
  })

  it('sin requestIdleCallback usa setTimeout como respaldo', async () => {
    browser()
    define(window, 'requestIdleCallback', undefined)
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      render(<AuroraBackdrop />)
      expect(screen.queryByTestId('aurora')).toBeNull()
      await act(async () => {
        vi.advanceTimersByTime(250)
      })
    } finally {
      vi.useRealTimers()
    }
    expect(await screen.findByTestId('aurora')).toBeInTheDocument()
  })

  it.each([
    [
      'el fragmento de Aurora no carga (red, despliegue nuevo)',
      () => {
        throw new TypeError('Failed to fetch dynamically imported module')
      },
      // El `catch` del import() lo resuelve sin error: ni siquiera llega al límite de errores.
      false,
    ],
    [
      'Aurora falla al montarse',
      () => ({
        default: () => {
          throw new Error('WebGL no disponible')
        },
      }),
      // Lo recoge el límite de errores de AuroraBackdrop (React lo informa por console.error).
      true,
    ],
  ])('C-1 · si %s, la página sigue montada con el degradado', async (_name, factory, reported) => {
    browser()
    vi.resetModules()
    vi.doMock('@/components/reactbits/Aurora', factory)
    // React informa por console.error del error que recoge el límite; aquí es lo esperado.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      const { default: App } = await import('@/App')
      const { container } = render(<App />)
      await act(async () => {
        for (const callback of idle) callback()
      })
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
      expect(container.querySelector('h1')).not.toBeNull()
      expect(container.querySelector('#propuestas')).not.toBeNull()
      expect(container.querySelector('[data-hero-backdrop]')).toHaveClass('hero-backdrop')
      expect(container.querySelector('[data-hero-backdrop] canvas')).toBeNull()
      expect(consoleError.mock.calls.length > 0).toBe(reported)
    } finally {
      consoleError.mockRestore()
      vi.doUnmock('@/components/reactbits/Aurora')
    }
  })
})
