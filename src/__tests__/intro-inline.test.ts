// Fase 7 · Intro del volcán: el script en línea de index.html (03, «Pantalla de carga (intro)»; 02, «Contenido
// visible sin JS»). Decide ANTES del primer pintado (clase `intro` en <html>) y es la red de seguridad: termina la
// intro aunque la app no hidrate, con plazos que cuentan desde el primer pintado (Paint Timing o, sin él o si no
// entrega la entrada, el primer requestAnimationFrame; simulados aquí con `FakePaintObserver` y `paint()`). Se ejecuta tal cual, con `new Function`, como la prueba de la clase `js` (T-17).
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  INTRO_END_SLACK_MS,
  INTRO_FADE_MS,
  INTRO_LAYER_ID,
  INTRO_MAX_VISIBLE_MS,
  INTRO_PAINT_ATTRIBUTE,
  INTRO_PAINT_FALLBACK_MS,
  INTRO_START_TIMEOUT_MS,
  INTRO_STORAGE_KEY,
  INTRO_VIDEO_SECONDS,
} from '@/lib/intro'
import { prefersSaveData } from '@/lib/save-data'
import { setMediaQuery } from '@/test/media'
import indexHtml from '../../index.html?raw'

const doc = new DOMParser().parseFromString(indexHtml, 'text/html')
const code = doc.head.querySelector('script')?.textContent ?? ''
const html = document.documentElement
const REDUCED = '(prefers-reduced-motion: reduce)'

/** Ejecuta el script en línea como al cargar la página. */
const boot = () => new Function(code)()
const restore: (() => void)[] = []

function define(target: object, key: string, value: unknown) {
  const previous = Object.getOwnPropertyDescriptor(target, key)
  Object.defineProperty(target, key, { configurable: true, get: () => value })
  restore.push(() => {
    if (previous) Object.defineProperty(target, key, previous)
    else Reflect.deleteProperty(target, key)
  })
}

let layer: HTMLDivElement
/** Fotogramas pendientes (`requestAnimationFrame` simulado). */
let frames: FrameRequestCallback[] = []
let now = 0

/**
 * Paint Timing simulado: `deliver(startTime)` entrega la entrada `paint` a los observadores. Sin instalarlo
 * (`window.PerformanceObserver` indefinido), el script usa el primer fotograma.
 */
/** Entradas `paint` ya en la línea de tiempo (`performance.getEntriesByType('paint')`), aunque el observador no avise. */
let timeline: { startTime: number }[] = []
let observers: ((list: { getEntries: () => { startTime: number }[] }) => void)[] = []
class FakePaintObserver {
  static supportedEntryTypes = ['paint', 'largest-contentful-paint']
  private readonly callback: (typeof observers)[number]
  constructor(callback: (typeof observers)[number]) {
    this.callback = callback
  }
  observe() {
    observers.push(this.callback)
  }
  disconnect() {
    observers = observers.filter((callback) => callback !== this.callback)
  }
}
function deliver(startTime: number) {
  for (const callback of [...observers]) callback({ getEntries: () => [{ startTime }] })
}

/** Primer fotograma: corre los `requestAnimationFrame` pendientes en el instante `at` (ms desde la navegación). */
function paint(at = now) {
  now = at
  const run = frames
  frames = []
  for (const callback of run) callback(at)
}

/** Tecla cancelable, como las reales. */
const key = (name: string) => new KeyboardEvent('keydown', { key: name, cancelable: true })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  frames = []
  observers = []
  now = 0
  define(window, 'PerformanceObserver', undefined)
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback))
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  timeline = []
  define(performance, 'getEntriesByType', (type: string) => (type === 'paint' ? timeline : []))
  html.className = 'no-js'
  html.removeAttribute('data-hydrated')
  sessionStorage.clear()
  layer = document.createElement('div')
  layer.id = INTRO_LAYER_ID
  document.body.append(layer)
})

afterEach(() => {
  // Termina cualquier intro pendiente (quita sus listeners) antes de limpiar.
  paint()
  vi.runAllTimers()
  vi.useRealTimers()
  for (const undo of restore.splice(0).reverse()) undo()
  vi.restoreAllMocks()
  layer.remove()
  html.className = ''
  html.removeAttribute('data-hydrated')
  html.removeAttribute(INTRO_PAINT_ATTRIBUTE)
  sessionStorage.clear()
  history.replaceState(null, '', location.pathname)
})

const has = (name: string) => html.classList.contains(name)

describe('intro · decisión antes del primer pintado', () => {
  it('se muestra una vez por sesión: no al recargar y sí en una pestaña nueva', () => {
    boot()
    expect(has('js')).toBe(true)
    expect(has('intro')).toBe(true)
    expect(sessionStorage.getItem(INTRO_STORAGE_KEY)).toBe('1')
    paint()
    vi.runAllTimers()
    // Recarga: misma sesión.
    html.className = 'no-js'
    boot()
    expect(has('intro')).toBe(false)
    expect(has('js')).toBe(true)
    // Pestaña nueva: sessionStorage vacío.
    paint()
    vi.runAllTimers()
    sessionStorage.clear()
    html.className = 'no-js'
    boot()
    expect(has('intro')).toBe(true)
  })

  it('con prefers-reduced-motion no se muestra (ni se marca la sesión)', () => {
    setMediaQuery(REDUCED, true)
    boot()
    expect(has('intro')).toBe(false)
    expect(has('js')).toBe(true)
    expect(sessionStorage.getItem(INTRO_STORAGE_KEY)).toBeNull()
  })

  it('con saveData no se muestra, y la lectura coincide con prefersSaveData() de src/lib/save-data.ts', () => {
    define(navigator, 'connection', { saveData: true })
    expect(prefersSaveData()).toBe(true)
    boot()
    expect(has('intro')).toBe(false)
    expect(code).toContain('connection.saveData === true')
  })

  it('con un ancla en la URL (p. ej. #propuestas) o con la pestaña oculta no se muestra', () => {
    history.replaceState(null, '', '#propuestas')
    boot()
    expect(has('intro')).toBe(false)
    history.replaceState(null, '', location.pathname)
    html.className = 'no-js'
    define(document, 'visibilityState', 'hidden')
    boot()
    expect(has('intro')).toBe(false)
  })

  it('en una subpágina (data-page distinto de inicio) no se muestra ni gasta la de la sesión; en el inicio, sí', () => {
    for (const page of ['trayectoria', 'gestion']) {
      html.setAttribute('data-page', page)
      html.className = 'no-js'
      boot()
      expect(has('js'), page).toBe(true)
      expect(has('intro'), page).toBe(false)
      expect(sessionStorage.getItem(INTRO_STORAGE_KEY), page).toBeNull()
    }
    html.setAttribute('data-page', 'inicio')
    html.className = 'no-js'
    try {
      boot()
      expect(has('intro')).toBe(true)
    } finally {
      html.removeAttribute('data-page')
    }
  })

  it('sin sessionStorage (lanza al usarlo) se muestra igual, una vez por carga, sin romper nada', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    expect(() => boot()).not.toThrow()
    expect(has('js')).toBe(true)
    expect(has('intro')).toBe(true)
  })
})

describe('intro · red de seguridad del script en línea (funciona aunque la app no hidrate)', () => {
  it(`si a ${INTRO_START_TIMEOUT_MS} ms del primer pintado el video no se reproduce, se desvanece y desaparece`, () => {
    boot()
    // Red lenta: el primer pintado llega tarde. Hasta entonces no corre ningún plazo, así que lo primero que se
    // ve nunca es la capa ya desvaneciéndose (C-5 del centinela de la Fase 7).
    vi.advanceTimersByTime(2000)
    expect(has('intro')).toBe(true)
    expect(has('intro-out')).toBe(false)
    paint(2000)
    expect(html.getAttribute(INTRO_PAINT_ATTRIBUTE)).toBe('2000')
    vi.advanceTimersByTime(INTRO_START_TIMEOUT_MS - 1)
    expect(has('intro-out')).toBe(false)
    vi.advanceTimersByTime(1)
    expect(has('intro-out')).toBe(true)
    expect(layer).toHaveAttribute('inert')
    vi.advanceTimersByTime(INTRO_FADE_MS)
    expect(has('intro')).toBe(false)
    expect(has('intro-out')).toBe(false)
    expect(layer).not.toHaveAttribute('inert')
  })

  it('con Paint Timing, los plazos cuentan desde la entrada `paint` (no desde el primer fotograma)', () => {
    define(window, 'PerformanceObserver', FakePaintObserver)
    boot()
    paint(300) // primer fotograma: aún sin pintar
    expect(html).not.toHaveAttribute(INTRO_PAINT_ATTRIBUTE)
    now = 900
    deliver(800) // pintado a 800 ms; el observador se entera a 900 ms
    expect(html.getAttribute(INTRO_PAINT_ATTRIBUTE)).toBe('800')
    expect(observers).toHaveLength(0)
    vi.advanceTimersByTime(800 + INTRO_START_TIMEOUT_MS - 900 - 1)
    expect(has('intro-out')).toBe(false)
    vi.advanceTimersByTime(1)
    expect(has('intro-out')).toBe(true)
  })

  it(`si Paint Timing no entrega la entrada \`paint\`, a los ${INTRO_PAINT_FALLBACK_MS} ms del primer fotograma los plazos cuentan desde ese momento (nunca queda tapada)`, () => {
    // A-1 de la verificación de la Fase 7: observador anunciado que nunca avisa. Desde ese momento y no desde el
    // fotograma: con CPU 4× la entrada llega ≈ 1 s después del fotograma y el plazo del video quedaría recortado.
    define(window, 'PerformanceObserver', FakePaintObserver)
    boot()
    paint(300)
    expect(observers).toHaveLength(1)
    now = 300 + INTRO_PAINT_FALLBACK_MS - 1
    vi.advanceTimersByTime(INTRO_PAINT_FALLBACK_MS - 1)
    expect(html).not.toHaveAttribute(INTRO_PAINT_ATTRIBUTE)
    now += 1
    vi.advanceTimersByTime(1)
    // El atributo es lo que espera la app para pedir el video (onIntroPaint en src/lib/intro.ts).
    const fallback = String(300 + INTRO_PAINT_FALLBACK_MS)
    expect(html.getAttribute(INTRO_PAINT_ATTRIBUTE)).toBe(fallback)
    expect(observers).toHaveLength(0)
    deliver(2000) // una entrada tardía ya no cambia nada
    expect(html.getAttribute(INTRO_PAINT_ATTRIBUTE)).toBe(fallback)
    vi.advanceTimersByTime(INTRO_START_TIMEOUT_MS - 1)
    expect(has('intro-out')).toBe(false)
    vi.advanceTimersByTime(1)
    expect(has('intro-out')).toBe(true)
    vi.advanceTimersByTime(INTRO_FADE_MS)
    expect(has('intro')).toBe(false)
  })

  it('si el aviso del observador se retrasa (CPU lenta), el respaldo toma la entrada de la línea de tiempo', () => {
    define(window, 'PerformanceObserver', FakePaintObserver)
    boot()
    paint(300)
    timeline = [{ startTime: 800 }] // pintado a 800 ms; el observador aún no ha avisado
    now = 300 + INTRO_PAINT_FALLBACK_MS
    vi.advanceTimersByTime(INTRO_PAINT_FALLBACK_MS)
    expect(html.getAttribute(INTRO_PAINT_ATTRIBUTE)).toBe('800')
    expect(observers).toHaveLength(0)
    vi.advanceTimersByTime(800 + INTRO_START_TIMEOUT_MS - now - 1)
    expect(has('intro-out')).toBe(false)
    vi.advanceTimersByTime(1)
    expect(has('intro-out')).toBe(true)
  })

  it('con el video en marcha y sin entrada `paint`, el tope también llega (desde el respaldo)', () => {
    define(window, 'PerformanceObserver', FakePaintObserver)
    boot()
    paint(300)
    html.classList.add('intro-playing')
    now = 300 + INTRO_PAINT_FALLBACK_MS
    vi.advanceTimersByTime(INTRO_PAINT_FALLBACK_MS)
    vi.advanceTimersByTime(INTRO_MAX_VISIBLE_MS - 1)
    expect(has('intro-out')).toBe(false)
    vi.advanceTimersByTime(1)
    expect(has('intro-out')).toBe(true)
  })

  it(`si el primer fotograma llega pasados ${INTRO_START_TIMEOUT_MS} ms (red lenta), se quita antes de pintarse, sin desvanecimiento`, () => {
    define(window, 'PerformanceObserver', FakePaintObserver)
    boot()
    const removed = vi.spyOn(window, 'removeEventListener')
    paint(INTRO_START_TIMEOUT_MS + 1)
    expect(has('intro')).toBe(false)
    expect(html.className).toBe('js')
    expect(html).not.toHaveAttribute(INTRO_PAINT_ATTRIBUTE)
    expect(observers).toHaveLength(0)
    expect(removed.mock.calls.map(([type]) => type).sort()).toEqual([
      'click',
      'keydown',
      'scroll',
      'touchmove',
      'wheel',
    ])
    // Justo en el límite, sí.
    html.className = 'no-js'
    sessionStorage.clear()
    boot()
    paint(INTRO_START_TIMEOUT_MS)
    expect(has('intro')).toBe(true)
  })

  it(`con el video en marcha, termina siempre a ${INTRO_MAX_VISIBLE_MS} ms del primer pintado (plazo + video + holgura)`, () => {
    boot()
    html.setAttribute('data-hydrated', '')
    paint(800)
    html.classList.add('intro-playing')
    vi.advanceTimersByTime(INTRO_START_TIMEOUT_MS)
    expect(has('intro-out')).toBe(false)
    vi.advanceTimersByTime(INTRO_MAX_VISIBLE_MS - INTRO_START_TIMEOUT_MS - 1)
    expect(has('intro-out')).toBe(false)
    vi.advanceTimersByTime(1)
    expect(has('intro-out')).toBe(true)
    vi.advanceTimersByTime(INTRO_FADE_MS)
    expect(html.className).toBe('js')
    expect(INTRO_MAX_VISIBLE_MS).toBe(
      INTRO_START_TIMEOUT_MS + INTRO_VIDEO_SECONDS * 1000 + INTRO_END_SLACK_MS,
    )
  })

  it.each([
    ['Esc', () => window.dispatchEvent(key('Escape'))],
    ['cualquier tecla', () => window.dispatchEvent(key('a'))],
    ['Tab', () => window.dispatchEvent(key('Tab'))],
    ['clic o toque', () => document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))],
    ['rueda', () => window.dispatchEvent(new WheelEvent('wheel'))],
    ['gesto', () => window.dispatchEvent(new Event('touchmove'))],
    ['desplazamiento', () => window.dispatchEvent(new Event('scroll'))],
  ])('se salta con %s', (_name, act) => {
    boot()
    html.classList.add('intro-playing')
    act()
    expect(has('intro-out')).toBe(true)
    vi.advanceTimersByTime(INTRO_FADE_MS)
    expect(has('intro')).toBe(false)
  })

  it('una tecla modificadora sola (Shift de Shift+Tab, Ctrl…) no la salta', () => {
    boot()
    html.classList.add('intro-playing')
    for (const name of ['Shift', 'Control', 'Alt', 'Meta']) window.dispatchEvent(key(name))
    expect(has('intro-out')).toBe(false)
  })

  it.each([
    ' ',
    'Spacebar',
    'PageDown',
    'PageUp',
    'Home',
    'End',
    'ArrowDown',
    'ArrowUp',
    'ArrowLeft',
    'ArrowRight',
  ])('la tecla «%s» salta la intro sin desplazar la página (preventDefault)', (name) => {
    boot()
    const event = key(name)
    window.dispatchEvent(event)
    expect(has('intro-out')).toBe(true)
    expect(event.defaultPrevented).toBe(true)
  })

  it.each(['Tab', 'Escape', 'Enter', 'a', 'F5'])(
    'la tecla «%s» salta la intro y conserva su acción (Tab lleva al SkipLink)',
    (name) => {
      boot()
      const event = key(name)
      window.dispatchEvent(event)
      expect(has('intro-out')).toBe(true)
      expect(event.defaultPrevented).toBe(false)
    },
  )

  it('el clic, la rueda y el gesto no se cancelan (listeners pasivos)', () => {
    const add = vi.spyOn(window, 'addEventListener')
    boot()
    const options = Object.fromEntries(add.mock.calls.map(([type, , opts]) => [type, opts]))
    expect(options.keydown).toEqual({ capture: true, passive: false })
    for (const type of ['click', 'wheel', 'touchmove', 'scroll'])
      expect(options[type]).toEqual({ capture: true, passive: true })
  })

  it('al terminar quita sus listeners: después, una tecla no hace nada', () => {
    boot()
    paint()
    vi.advanceTimersByTime(INTRO_START_TIMEOUT_MS + INTRO_FADE_MS)
    expect(has('intro')).toBe(false)
    const spy = vi.spyOn(html.classList, 'add')
    window.dispatchEvent(key('a'))
    expect(spy).not.toHaveBeenCalled()
  })

  it('la red de seguridad de la clase `js` (4 s) sigue igual', () => {
    boot()
    vi.advanceTimersByTime(4000)
    expect(has('js')).toBe(false)
  })
})

describe('intro · coherencia del script en línea', () => {
  it('usa las mismas constantes que src/lib/intro.ts y el CSS', () => {
    expect(code).toContain(`'${INTRO_STORAGE_KEY}'`)
    expect(code).toContain(`'${INTRO_LAYER_ID}'`)
    expect(code).toContain(`'${INTRO_PAINT_ATTRIBUTE}'`)
    expect(code).toMatch(new RegExp(`\\}, ${INTRO_START_TIMEOUT_MS} - elapsed\\)`))
    expect(code).toMatch(new RegExp(`\\}, ${INTRO_MAX_VISIBLE_MS} - elapsed\\)`))
    expect(code).toContain(`frame > ${INTRO_START_TIMEOUT_MS}`)
    expect(code).toMatch(
      new RegExp(
        `start\\(entry \\? entry\\.startTime : performance\\.now\\(\\)\\)\\s*\\}, ${INTRO_PAINT_FALLBACK_MS}\\)`,
      ),
    )
    expect(code).toMatch(new RegExp(`\\}, ${INTRO_FADE_MS}\\)`))
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
    expect(css).toMatch(new RegExp(`animation: intro-out ${INTRO_FADE_MS}ms`))
  })

  it('el hash del script para la CSP futura coincide con el documentado en 02', () => {
    const hash = createHash('sha256').update(code, 'utf8').digest('base64')
    const wiki = readFileSync(resolve(process.cwd(), 'docs/wiki/02-arquitectura.md'), 'utf8')
    expect(wiki).toContain(`'sha256-${hash}'`)
  })

  it('no contiene `opacity: 0` ni `visibility: hidden` (D-7 revisa el HTML entero)', () => {
    expect(code).not.toMatch(/opacity\s*:\s*0|visibility\s*:\s*hidden/)
  })
})
