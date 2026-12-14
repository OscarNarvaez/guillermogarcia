// T-11 (I-11): con prefers-reduced-motion simulado, ClickSpark (navbar) recibe `disabled`, ShinyText con
// `disabled` no anima, y ningún elemento conserva data-anim-pending tras montar (SplitText y AnimatedContent:
// adaptaciones GGR de 04-animaciones). Sin reduced-motion, el atributo se retira al iniciar la animación.
// Aurora y el carrusel llegan en la Fase 3: sus casos de T-11 se añadirán entonces.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createElement, forwardRef } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import AnimatedContent from '@/components/reactbits/AnimatedContent'
import type { ClickSparkHandle, ClickSparkProps } from '@/components/reactbits/ClickSpark'
import ClickSpark from '@/components/reactbits/ClickSpark'
import ShinyText from '@/components/reactbits/ShinyText'
import SplitText from '@/components/reactbits/SplitText'
import { REDUCED_MOTION_QUERY } from '@/hooks/useMediaQuery'
import { palette } from '@/lib/palette'
import { setMediaQuery } from '@/test/media'

/** Props con las que la aplicación monta ClickSpark (se registran sin cambiar el componente). */
const sparkProps = vi.hoisted(() => [] as ClickSparkProps[])

vi.mock('@/components/reactbits/ClickSpark', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/components/reactbits/ClickSpark')>()
  const Recorded = forwardRef<ClickSparkHandle, ClickSparkProps>((props, ref) => {
    sparkProps.push(props)
    return createElement(original.default, { ...props, ref })
  })
  return { ...original, default: Recorded }
})

beforeEach(() => {
  sparkProps.length = 0
})

const lastSparkProps = () => sparkProps[sparkProps.length - 1]

describe('T-11 · ClickSpark en la navbar', () => {
  it('sin reduced-motion: activo, gold y ≤ 10 chispas (04-animaciones)', () => {
    render(<App />)
    expect(lastSparkProps()).toMatchObject({ sparkColor: palette.gold, disabled: false })
    expect(lastSparkProps()?.sparkCount).toBeLessThanOrEqual(10)
  })

  it('con reduced-motion: recibe disabled', () => {
    setMediaQuery(REDUCED_MOTION_QUERY, true)
    render(<App />)
    expect(lastSparkProps()?.disabled).toBe(true)
  })

  it('cambiar la preferencia en caliente actualiza disabled', () => {
    render(<App />)
    expect(lastSparkProps()?.disabled).toBe(false)
    act(() => setMediaQuery(REDUCED_MOTION_QUERY, true))
    expect(lastSparkProps()?.disabled).toBe(true)
  })

  it('con disabled no dibuja ninguna chispa; sin él, sí', () => {
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    const { rerender } = render(
      <ClickSpark sparkColor={palette.gold} sparkCount={8} disabled>
        <button type="button">Clic</button>
      </ClickSpark>,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(getContext).not.toHaveBeenCalled()

    rerender(
      <ClickSpark sparkColor={palette.gold} sparkCount={8} disabled={false}>
        <button type="button">Clic</button>
      </ClickSpark>,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(getContext).toHaveBeenCalledTimes(1)
  })
})

describe('T-11 · ShinyText con disabled', () => {
  /**
   * Fotogramas que pide el propio ShinyText (su callback se llama `tick`) durante ~120 ms tras montar. Se
   * filtran por nombre porque el ticker global de GSAP (cargado en este archivo) también pide fotogramas.
   */
  async function framesRequested(disabled: boolean): Promise<number> {
    const raf = vi.spyOn(window, 'requestAnimationFrame')
    const { container } = render(
      <ShinyText
        text="Conoce mis propuestas"
        color={palette.white}
        shineColor={palette.gold}
        speed={4}
        disabled={disabled}
      />,
    )
    await act(() => new Promise((resolve) => setTimeout(resolve, 120)))
    const span = container.querySelector('span') as HTMLElement
    if (disabled) expect(span.style.backgroundImage).toMatch(/^linear-gradient\((.+), \1\)$/)
    const count = raf.mock.calls.filter(([callback]) => callback.name === 'tick').length
    raf.mockRestore()
    return count
  }

  it('no sigue pidiendo fotogramas (sin barrido) y queda con el color plano', async () => {
    expect(await framesRequested(true)).toBeLessThanOrEqual(1)
  })

  it('control: sin disabled, el barrido sí pide fotogramas', async () => {
    expect(await framesRequested(false)).toBeGreaterThan(2)
  })
})

describe('T-11 · data-anim-pending (adaptaciones de SplitText y AnimatedContent)', () => {
  it('con reduced-motion, SplitText lo retira al montar, sin estilos ocultos en línea', () => {
    setMediaQuery(REDUCED_MOTION_QUERY, true)
    const onDone = vi.fn()
    const { container } = render(
      <SplitText
        text="Gobernación de Nariño 2027"
        duration={0.5}
        delay={10}
        onLetterAnimationComplete={onDone}
      />,
    )
    const element = container.querySelector('p') as HTMLElement
    expect(element).not.toHaveAttribute('data-anim-pending')
    expect(element.style.visibility).toBe('')
    expect(element.textContent).toBe('Gobernación de Nariño 2027')
    expect(element.querySelector('.split-char')).toBeNull()
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('sin reduced-motion, SplitText lo retira al iniciar la animación (texto ya partido)', () => {
    const { container } = render(
      <SplitText text="Nariño" duration={0.5} delay={10} trigger="load" />,
    )
    const element = container.querySelector('p') as HTMLElement
    expect(element).not.toHaveAttribute('data-anim-pending')
    expect(element.style.visibility).toBe('')
    expect(element.querySelectorAll('.split-char').length).toBeGreaterThan(0)
  })

  it('con reduced-motion, AnimatedContent lo retira de inmediato y sin animación', () => {
    setMediaQuery(REDUCED_MOTION_QUERY, true)
    const onComplete = vi.fn()
    const { container } = render(
      <AnimatedContent distance={40} duration={0.6} onComplete={onComplete}>
        <p>Bloque</p>
      </AnimatedContent>,
    )
    const element = container.firstElementChild as HTMLElement
    expect(element).not.toHaveAttribute('data-anim-pending')
    expect(element.className).not.toMatch(/\binvisible\b/)
    expect(element.style.opacity).toBe('')
    expect(element.style.transform).toBe('')
    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  it('sin reduced-motion, AnimatedContent lo retira al preparar la entrada (estado inicial de GSAP)', () => {
    const { container } = render(
      <AnimatedContent distance={40} duration={0.6} trigger="mount">
        <p>Bloque</p>
      </AnimatedContent>,
    )
    const element = container.firstElementChild as HTMLElement
    expect(element).not.toHaveAttribute('data-anim-pending')
    expect(element.style.visibility).toBe('')
    expect(element.style.opacity).toBe('0')
  })

  it('un re-render no vuelve a poner data-anim-pending', () => {
    setMediaQuery(REDUCED_MOTION_QUERY, true)
    const { container, rerender } = render(
      <AnimatedContent distance={40}>
        <p>Uno</p>
      </AnimatedContent>,
    )
    rerender(
      <AnimatedContent distance={40}>
        <p>Dos</p>
      </AnimatedContent>,
    )
    expect(container.firstElementChild).not.toHaveAttribute('data-anim-pending')
  })

  // TODO(Fase 3): convertir en prueba real cuando el hero monte SplitText/AnimatedContent. Hoy App no usa
  // ninguno, así que «0 data-anim-pending» pasaría por construcción (falso verde, C-5 de la Fase 2). Al
  // activarla, exigir primero la precondición en el HTML del servidor:
  //   expect(renderToString(<App />)).toContain('data-anim-pending')
  // y después, con REDUCED_MOTION_QUERY en true y <App /> montada, 0 elementos [data-anim-pending].
  it.todo(
    'con reduced-motion, App montada no conserva ningún data-anim-pending (Fase 3: hero con SplitText/AnimatedContent)',
  )
})
