// Carga diferida de GSAP (src/hooks/useMotion.ts; 04-animaciones y 05-rendimiento): SplitText y AnimatedContent
// llegan con `import()` después de montar y solo sin reduced-motion. Mientras tanto el contenido lleva
// data-anim-pending (oculto solo bajo `.js`, regla 7); con reduced-motion o si la carga falla, se muestra tal
// cual; si no llega en MOTION_LOAD_TIMEOUT_MS (C-3 del centinela de la Fase 3), también, y ya no se vuelve a
// ocultar aunque llegue después. Cada prueba usa un módulo nuevo (vi.resetModules), porque setup.ts deja el fragmento ya cargado.
import { act, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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
