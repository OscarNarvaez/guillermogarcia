// C-6 del centinela de la Fase 7: en red muy lenta, la red de seguridad de index.html quita `js` a los 4 s y la
// app puede arrancar después. Entonces vuelve a poner `js` (los controles `data-requires-js` reaparecen) con
// `data-js-late`, que evita ocultar de nuevo el contenido ya visible (`data-anim-pending`) y deja las entradas en
// modo estático (sin GSAP). 02, «Contenido visible sin JS».
import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HYDRATED_ATTRIBUTE, JS_LATE_ATTRIBUTE, markAppStarted } from '@/lib/hydration'
import indexHtml from '../../index.html?raw'

const html = document.documentElement
const code =
  new DOMParser().parseFromString(indexHtml, 'text/html').head.querySelector('script')
    ?.textContent ?? ''

function reset() {
  html.className = ''
  html.removeAttribute(HYDRATED_ATTRIBUTE)
  html.removeAttribute(JS_LATE_ATTRIBUTE)
  html.removeAttribute('data-intro-paint')
}

beforeEach(reset)
afterEach(() => {
  vi.useRealTimers()
  reset()
})

describe('markAppStarted (entry-client.tsx)', () => {
  it('a tiempo (con `js`): marca data-hydrated y nada más', () => {
    html.className = 'js'
    expect(markAppStarted()).toBe(false)
    expect(html).toHaveAttribute(HYDRATED_ATTRIBUTE)
    expect(html).not.toHaveAttribute(JS_LATE_ATTRIBUTE)
    expect(html.className).toBe('js')
  })

  it('tarde (la red de seguridad ya quitó `js`): vuelve a poner `js` con data-js-late', () => {
    // El script en línea tal cual: a los 4 s sin data-hydrated quita `js`.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList) // sin intro
    html.className = 'no-js'
    new Function(code)()
    vi.advanceTimersByTime(4000)
    expect(html.classList.contains('js')).toBe(false)
    expect(markAppStarted()).toBe(true)
    expect(html.classList.contains('js')).toBe(true)
    expect(html).toHaveAttribute(JS_LATE_ATTRIBUTE)
    expect(html).toHaveAttribute(HYDRATED_ATTRIBUTE)
    vi.restoreAllMocks()
  })

  it('sin el script en línea (sigue `no-js`): también pone `js` como tarde, sin ocultar nada', () => {
    html.className = 'no-js'
    expect(markAppStarted()).toBe(true)
    expect(html.className).toBe('js')
    expect(html).toHaveAttribute(JS_LATE_ATTRIBUTE)
  })
})

describe('CSS: los controles vuelven y el contenido no parpadea', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')

  it('`data-anim-pending` solo se oculta con `js` y sin data-js-late', () => {
    expect(css).toMatch(
      /\.js:not\(\[data-js-late\]\) \[data-anim-pending\]\s*\{\s*visibility:\s*hidden;/,
    )
    expect(css).not.toMatch(/(^|\n)\s*\.js \[data-anim-pending\]/)
  })

  it('los controles `data-requires-js` dependen solo de `js` (reaparecen al volver a ponerla)', () => {
    expect(css).toMatch(/html:not\(\.js\) \[data-requires-js\]\s*\{\s*display:\s*none;/)
  })
})

describe('useMotion con la app tarde', () => {
  it('no pide GSAP: entradas en modo estático (contenido visible, sin volver a ocultarse)', async () => {
    vi.resetModules()
    html.className = 'js'
    html.setAttribute(JS_LATE_ATTRIBUTE, '')
    const { Reveal } = await import('@/components/ui/Reveal')
    const { motionLoadStatus } = await import('@/hooks/useMotion')
    const { container, findByText } = render(
      <Reveal>
        <p>Bloque</p>
      </Reveal>,
    )
    await findByText('Bloque')
    await vi.waitFor(() => expect(motionLoadStatus()).toBe('skipped'))
    expect(container.querySelector('[data-anim-pending]')).toBeNull()
  })
})
