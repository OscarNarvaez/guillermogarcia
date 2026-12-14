// Sin bucle rAF perpetuo de ScrollTrigger (C-8 del centinela de la Fase 3; adaptaciones de AnimatedContent y
// SplitText en 04): al registrarse, ScrollTrigger arranca un requestAnimationFrame que no se detiene nunca. Las
// entradas del sitio (AnimatedContent `once`, SplitText `trigger="load"`) no lo registran: AnimatedContent usa
// un IntersectionObserver equivalente, que se desconecta al dispararse.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, render, screen, waitFor } from '@testing-library/react'
import { gsap } from 'gsap'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import AnimatedContent from '@/components/reactbits/AnimatedContent'
import SplitText from '@/components/reactbits/SplitText'

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void

/** IntersectionObserver controlable: guarda el callback, las opciones y si se desconectó. */
const observers: {
  callback: Callback
  options?: IntersectionObserverInit
  disconnected: boolean
}[] = []
let original: typeof IntersectionObserver

beforeEach(() => {
  observers.length = 0
  original = window.IntersectionObserver
  window.IntersectionObserver = class {
    private readonly record
    constructor(callback: Callback, options?: IntersectionObserverInit) {
      this.record = { callback, options, disconnected: false }
      observers.push(this.record)
    }
    observe() {}
    unobserve() {}
    takeRecords() {
      return []
    }
    disconnect() {
      this.record.disconnected = true
    }
  } as unknown as typeof IntersectionObserver
})

afterEach(() => {
  window.IntersectionObserver = original
})

describe('C-8 · entradas sin ScrollTrigger', () => {
  it('AnimatedContent `once` usa un IntersectionObserver con el mismo punto de disparo y lo desconecta', () => {
    render(
      <AnimatedContent distance={32} duration={0.7} threshold={0.15}>
        <p>Bloque</p>
      </AnimatedContent>,
    )
    const entry = observers.find((observer) => observer.options?.rootMargin === '0px 0px -15% 0px')
    expect(entry).toBeDefined()
    expect(screen.getByText('Bloque').parentElement).not.toHaveAttribute('data-anim-pending')
    act(() =>
      entry?.callback([{ isIntersecting: true, boundingClientRect: { bottom: 100 } as DOMRect }]),
    )
    expect(entry?.disconnected).toBe(true)
  })

  it('un bloque que ya quedó por encima de la vista también se reproduce', () => {
    render(
      <AnimatedContent threshold={0.15}>
        <p>Arriba</p>
      </AnimatedContent>,
    )
    const entry = observers.find((observer) => observer.options?.rootMargin === '0px 0px -15% 0px')
    act(() =>
      entry?.callback([{ isIntersecting: false, boundingClientRect: { bottom: -10 } as DOMRect }]),
    )
    expect(entry?.disconnected).toBe(true)
  })

  it('ni AnimatedContent ni SplitText (trigger="load") registran ScrollTrigger', () => {
    render(
      <>
        <AnimatedContent>
          <p>Bloque</p>
        </AnimatedContent>
        <SplitText text="Gobernación de Nariño 2027" trigger="load" />
      </>,
    )
    // ScrollTrigger.enable() (al registrarse) se publica en los globales de GSAP y arranca su bucle rAF.
    const core = gsap.core as unknown as { globals: () => Record<string, unknown> }
    expect(core.globals().ScrollTrigger).toBeUndefined()
  })
})

/**
 * C-5 del centinela de la Fase 6 (adaptaciones de SplitText y AnimatedContent en 04): ScrollTrigger ya no se
 * importa de forma estática, para que no viaje en el fragmento diferido de GSAP (`pnpm size` lo comprueba en
 * el build). Solo se pide con `import()` en las ramas que lo usan. Va al final del archivo: registrarlo es
 * global y la prueba anterior comprueba que el sitio no lo registra.
 */
describe('C-5 (Fase 6) · ScrollTrigger solo con import() y solo cuando se usa', () => {
  const REACTBITS = resolve(process.cwd(), 'src/components/reactbits')

  it('ningún componente lo importa de forma estática (solo su tipo)', () => {
    for (const file of ['SplitText.tsx', 'AnimatedContent.tsx']) {
      const source = readFileSync(resolve(REACTBITS, file), 'utf8')
      expect(source, file).not.toMatch(/^import\s+(?!type\b)[^;]*['"]gsap\/ScrollTrigger['"]/m)
      expect(source, file).toMatch(/import\(\s*['"]gsap\/ScrollTrigger['"]\s*\)/)
    }
  })

  it('SplitText con trigger distinto de "load" lo pide, lo registra y entonces anima', async () => {
    const core = gsap.core as unknown as { globals: () => Record<string, unknown> }
    expect(core.globals().ScrollTrigger).toBeUndefined()
    const { container } = render(<SplitText text="Nariño se respeta" trigger="view" />)
    const paragraph = container.querySelector('p') as HTMLElement
    expect(paragraph).toHaveAttribute('data-anim-pending')
    await waitFor(() => expect(core.globals().ScrollTrigger).toBeDefined())
    await waitFor(() => expect(paragraph).not.toHaveAttribute('data-anim-pending'))
  })
})
