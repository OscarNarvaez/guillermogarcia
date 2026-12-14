// Carga diferida de GSAP (src/hooks/useMotion.ts; 04-animaciones y 05-rendimiento): SplitText y AnimatedContent
// llegan con `import()` después de montar y solo sin reduced-motion. Mientras tanto el contenido lleva
// data-anim-pending (oculto solo bajo `.js`, regla 7); con reduced-motion o si la carga falla, se muestra tal
// cual; si no llega en MOTION_LOAD_TIMEOUT_MS (C-3 del centinela de la Fase 3), también, y ya no se vuelve a
// ocultar aunque llegue después. Cada prueba usa un módulo nuevo (vi.resetModules), porque setup.ts deja el fragmento ya cargado.
import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { REDUCED_MOTION_QUERY } from '@/hooks/useMediaQuery'
import { setMediaQuery } from '@/test/media'

async function freshMotion() {
  const reveal = await import('@/components/ui/Reveal')
  const motion = await import('@/hooks/useMotion')
  return { ...reveal, ...motion }
}

beforeEach(() => {
  vi.resetModules()
  vi.doUnmock('@/components/ui/motion-components')
})

describe('GSAP diferido', () => {
  it('sin reduced-motion: pendiente al montar, pide el fragmento y después anima', async () => {
    const { Reveal, RevealText, motionLoadStatus } = await freshMotion()
    expect(motionLoadStatus()).toBe('idle')
    const { container } = render(
      <>
        <RevealText text="Gobernación de Nariño 2027" />
        <Reveal>
          <p>Bloque</p>
        </Reveal>
      </>,
    )
    // Primer render: todavía sin GSAP → contenido presente pero pendiente.
    expect(container.querySelectorAll('[data-anim-pending]')).toHaveLength(2)
    expect(motionLoadStatus()).toBe('loading')
    await waitFor(() => expect(motionLoadStatus()).toBe('ready'))
    // Con GSAP: SplitText parte el texto en palabras al iniciar su entrada.
    await waitFor(() => expect(container.querySelector('.split-word')).not.toBeNull())
    expect(screen.getByText('Bloque')).toBeInTheDocument()
  })

  it('con reduced-motion: no pide GSAP y el contenido se ve de inmediato', async () => {
    setMediaQuery(REDUCED_MOTION_QUERY, true)
    const { Reveal, RevealText, motionLoadStatus } = await freshMotion()
    const { container } = render(
      <>
        <RevealText text="Gobernación de Nariño 2027" />
        <Reveal>
          <p>Bloque</p>
        </Reveal>
      </>,
    )
    expect(container.querySelector('[data-anim-pending]')).toBeNull()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(motionLoadStatus()).toBe('idle')
    expect(container.querySelector('.split-word')).toBeNull()
  })

  it('si la carga falla, el contenido se muestra sin animación (nunca queda oculto)', async () => {
    vi.doMock('@/components/ui/motion-components', () => {
      throw new Error('red caída')
    })
    const { Reveal, motionLoadStatus } = await freshMotion()
    const { container } = render(
      <Reveal>
        <p>Bloque</p>
      </Reveal>,
    )
    expect(container.querySelector('[data-anim-pending]')).not.toBeNull()
    await waitFor(() => expect(motionLoadStatus()).toBe('failed'))
    await waitFor(() => expect(container.querySelector('[data-anim-pending]')).toBeNull())
  })

  it('C-3 · si GSAP no llega a tiempo, el contenido se muestra sin animación', async () => {
    // Petición colgada: el import() no termina nunca.
    vi.doMock('@/components/ui/motion-components', () => new Promise(() => undefined))
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const { Reveal, motionLoadStatus, MOTION_LOAD_TIMEOUT_MS } = await freshMotion()
      const { container } = render(
        <Reveal>
          <p>Bloque</p>
        </Reveal>,
      )
      expect(container.querySelector('[data-anim-pending]')).not.toBeNull()
      act(() => vi.advanceTimersByTime(MOTION_LOAD_TIMEOUT_MS - 1))
      expect(motionLoadStatus()).toBe('loading')
      expect(container.querySelector('[data-anim-pending]')).not.toBeNull()
      act(() => vi.advanceTimersByTime(1))
      expect(motionLoadStatus()).toBe('failed')
      expect(container.querySelector('[data-anim-pending]')).toBeNull()
      expect(screen.getByText('Bloque')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('C-3 · si GSAP llega después del tiempo límite, no vuelve a ocultar ni a animar nada', async () => {
    let arrive: (module: unknown) => void = () => undefined
    const late = new Promise((resolve) => {
      arrive = resolve
    })
    vi.doMock('@/components/ui/motion-components', () => late)
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const { RevealText, Reveal, motionLoadStatus, MOTION_LOAD_TIMEOUT_MS } = await freshMotion()
      const { container } = render(
        <>
          <RevealText text="Gobernación de Nariño 2027" />
          <Reveal>
            <p>Bloque</p>
          </Reveal>
        </>,
      )
      act(() => vi.advanceTimersByTime(MOTION_LOAD_TIMEOUT_MS))
      expect(container.querySelector('[data-anim-pending]')).toBeNull()
      await act(async () => {
        arrive(await vi.importActual('@/components/ui/motion-components'))
        await late
      })
      expect(motionLoadStatus()).toBe('failed')
      expect(container.querySelector('[data-anim-pending]')).toBeNull()
      expect(container.querySelector('.split-word')).toBeNull()
      expect(screen.getByText('Bloque')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('Fase 5 · GSAP más barato (P-1.3 de la verificación de la Fase 4, opción b)', () => {
  it('los plazos son los de 04: 2,5 s de límite y ≤ 1 s de espera al momento libre (O-1 de la verificación)', async () => {
    const { MOTION_LOAD_TIMEOUT_MS, MOTION_IDLE_TIMEOUT_MS } = await freshMotion()
    expect(MOTION_LOAD_TIMEOUT_MS).toBe(2500)
    expect(MOTION_IDLE_TIMEOUT_MS).toBe(1000)
  })

  const restore: (() => void)[] = []
  let idle: { callback: () => void; timeout: number | undefined }[] = []

  function define(target: object, key: string, value: unknown) {
    const previous = Object.getOwnPropertyDescriptor(target, key)
    Object.defineProperty(target, key, { configurable: true, writable: true, value })
    restore.push(() => {
      if (previous) Object.defineProperty(target, key, previous)
      else Reflect.deleteProperty(target, key)
    })
  }

  /** `requestIdleCallback` controlado: los callbacks esperan a `runIdle()`. */
  function controlledIdle() {
    idle = []
    define(window, 'requestIdleCallback', (callback: () => void, options?: IdleRequestOptions) => {
      idle.push({ callback, timeout: options?.timeout })
      return idle.length
    })
    define(window, 'cancelIdleCallback', () => undefined)
  }

  function runIdle() {
    for (const { callback } of idle.splice(0)) callback()
  }

  /** Cuenta las veces que se pide el fragmento de GSAP. */
  function spyOnRequests() {
    const requests = { count: 0 }
    vi.doMock('@/components/ui/motion-components', async () => {
      requests.count++
      return vi.importActual('@/components/ui/motion-components')
    })
    return requests
  }

  afterEach(() => {
    for (const undo of restore.splice(0).reverse()) undo()
  })

  it('con saveData no pide GSAP y el contenido se ve de inmediato, sin animación', async () => {
    define(navigator, 'connection', { saveData: true })
    controlledIdle()
    const requests = spyOnRequests()
    const { Reveal, RevealText, motionLoadStatus } = await freshMotion()
    const { container } = render(
      <>
        <RevealText text="Gobernación de Nariño 2027" />
        <Reveal>
          <p>Bloque</p>
        </Reveal>
      </>,
    )
    expect(container.querySelector('[data-anim-pending]')).toBeNull()
    expect(motionLoadStatus()).toBe('skipped')
    expect(idle).toHaveLength(0)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(requests.count).toBe(0)
    expect(container.querySelector('.split-word')).toBeNull()
    expect(screen.getByText('Bloque')).toBeInTheDocument()
  })

  it('la petición espera a un momento libre (requestIdleCallback con plazo máximo)', async () => {
    controlledIdle()
    const requests = spyOnRequests()
    const { Reveal, motionLoadStatus, MOTION_IDLE_TIMEOUT_MS, MOTION_LOAD_TIMEOUT_MS } =
      await freshMotion()
    const { container } = render(
      <Reveal>
        <p>Bloque</p>
      </Reveal>,
    )
    expect(motionLoadStatus()).toBe('loading')
    expect(idle).toHaveLength(1)
    expect(idle[0]?.timeout).toBe(MOTION_IDLE_TIMEOUT_MS)
    expect(MOTION_IDLE_TIMEOUT_MS).toBeLessThan(MOTION_LOAD_TIMEOUT_MS / 2)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(requests.count).toBe(0)
    expect(container.querySelector('[data-anim-pending]')).not.toBeNull()
    await act(async () => runIdle())
    await waitFor(() => expect(motionLoadStatus()).toBe('ready'))
    expect(requests.count).toBe(1)
  })

  it('el tiempo límite de 2,5 s cuenta desde que se decide cargar, aunque el momento libre no llegue', async () => {
    controlledIdle()
    const requests = spyOnRequests()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const { RevealText, motionLoadStatus, MOTION_LOAD_TIMEOUT_MS } = await freshMotion()
      const { container } = render(<RevealText text="Gobernación de Nariño 2027" />)
      act(() => vi.advanceTimersByTime(MOTION_LOAD_TIMEOUT_MS - 1))
      expect(container.querySelector('[data-anim-pending]')).not.toBeNull()
      act(() => vi.advanceTimersByTime(1))
      expect(motionLoadStatus()).toBe('failed')
      // El subtítulo del hero se ve, sin animación, y no vuelve a ocultarse.
      expect(container.querySelector('[data-anim-pending]')).toBeNull()
      expect(screen.getByText('Gobernación de Nariño 2027')).toBeVisible()
      expect(requests.count).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('con GSAP listo, cada entrada pasa a animada en su propia tarea, en orden de montaje', async () => {
    controlledIdle()
    spyOnRequests()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const { Reveal, RevealText, motionLoadStatus, loadMotionComponents } = await freshMotion()
      const { container } = render(
        <>
          <RevealText text="Gobernación de Nariño 2027" />
          <Reveal>
            <p>Bloque 1</p>
          </Reveal>
          <Reveal>
            <p>Bloque 2</p>
          </Reveal>
        </>,
      )
      const pending = () => container.querySelectorAll('[data-anim-pending]').length
      await act(async () => {
        await loadMotionComponents()
      })
      // El módulo ya ha llegado (tarea de su evaluación), pero ninguna entrada ha cambiado todavía.
      expect(motionLoadStatus()).toBe('ready')
      expect(pending()).toBe(3)
      // Una tarea por entrada (un `setTimeout` cada una): primero el subtítulo del hero (SplitText), luego cada
      // bloque.
      const nextTask = () => act(async () => vi.advanceTimersToNextTimer())
      await nextTask()
      expect(container.querySelector('.sr-only')).not.toBeNull()
      expect(pending()).toBe(2)
      await nextTask()
      expect(pending()).toBe(1)
      expect(screen.getByText('Bloque 2').parentElement).toHaveAttribute('data-anim-pending')
      await nextTask()
      expect(pending()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })
})
