// Fase 7 · Intro del volcán: el componente VolcanoIntro y src/lib/intro.ts (03, «Pantalla de carga (intro)»;
// 04, excepción de la intro). La decisión la toma el script en línea (intro-inline.test.ts): aquí se simula con la
// clase `intro` en <html> y se comprueba lo que hace la app al hidratar.
import { act, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { VolcanoIntro } from '@/components/layout/VolcanoIntro'
import { intro } from '@/content/intro'
import { ui } from '@/content/ui'
import {
  INTRO_END_SLACK_MS,
  INTRO_FADE_MS,
  INTRO_LAYER_ID,
  INTRO_PAINT_ATTRIBUTE,
  INTRO_REQUEST_MARGIN_MS,
  INTRO_START_TIMEOUT_MS,
  INTRO_VIDEO_FADE_IN_MS,
  INTRO_VIDEO_SECONDS,
  moveFocusToStart,
  pickIntroSource,
} from '@/lib/intro'
import { setMediaQuery } from '@/test/media'
import { introLayerProblems } from '../../scripts/intro-layer.mjs'

const html = document.documentElement
const has = (name: string) => html.classList.contains(name)
const PORTRAIT = '(orientation: portrait)'

let play: ReturnType<typeof vi.fn>
let canPlay: (type: string) => string
/** `performance.now()` simulado (ms desde la navegación). */
let now = 100
/** Fotogramas pendientes (`requestAnimationFrame` simulado: avanzan con `frame()`). */
let frames: FrameRequestCallback[] = []
/** `play()` pendientes: `load()` los rechaza con AbortError, como el navegador al cambiar la fuente. */
let pendingPlays: ((reason: unknown) => void)[] = []
const restore: (() => void)[] = []

function stub(target: object, key: string, value: unknown) {
  const previous = Object.getOwnPropertyDescriptor(target, key)
  Object.defineProperty(target, key, { configurable: true, writable: true, value })
  restore.push(() => {
    if (previous) Object.defineProperty(target, key, previous)
    else Reflect.deleteProperty(target, key)
  })
}

/** Página mínima: la intro primero y, junto a ella, la navbar y el `<main>` con el logo del hero. */
function Page() {
  return (
    <>
      <VolcanoIntro />
      <header>
        <a href="#contenido-principal">Saltar al contenido</a>
      </header>
      <main id="contenido-principal">
        <h1 data-hero-logo="">
          <img alt="GGR" src="logo.webp" width={10} height={5} />
        </h1>
        <a href="#propuestas">Conoce mis propuestas</a>
      </main>
    </>
  )
}

const video = () => document.querySelector<HTMLVideoElement>(`#${INTRO_LAYER_ID} video`)!
const layer = () => document.getElementById(INTRO_LAYER_ID)!
/** Vacía las microtareas (MutationObserver, `decode()`) y los efectos de React, sin pasar de fotograma. */
const settle = () => act(async () => {})
/** Presenta un fotograma: corre los `requestAnimationFrame` pendientes. */
const frame = () =>
  act(async () => {
    const run = frames
    frames = []
    for (const callback of run) callback(now)
  })
/** Vacía microtareas y efectos y presenta fotogramas hasta que no quede ninguno pendiente (logo pintado). */
async function flush() {
  await settle()
  for (let i = 0; i < 4; i++) await frame()
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  now = 100
  frames = []
  pendingPlays = []
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  stub(window, 'requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
  stub(window, 'cancelAnimationFrame', (id: number) => {
    frames[id - 1] = () => {}
  })
  play = vi.fn(() => Promise.resolve())
  canPlay = (type) => (type.includes('avc1') ? 'probably' : '')
  stub(HTMLMediaElement.prototype, 'play', play)
  stub(HTMLMediaElement.prototype, 'pause', vi.fn())
  stub(HTMLMediaElement.prototype, 'load', () => {
    for (const reject of pendingPlays.splice(0))
      reject(new DOMException('The play() request was interrupted', 'AbortError'))
  })
  stub(HTMLMediaElement.prototype, 'canPlayType', (type: string) => canPlay(type))
  // jsdom no descarga imágenes: el logo se da por descargado salvo en la prueba que espera su `load`.
  stub(HTMLImageElement.prototype, 'complete', true)
})

afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  for (const undo of restore.splice(0).reverse()) undo()
  html.className = ''
  html.removeAttribute(INTRO_PAINT_ATTRIBUTE)
})

describe('VolcanoIntro · sin intro (reduced-motion, saveData, sesión ya vista, sin JS)', () => {
  it('no toca nada: ni inerte, ni fuente de video, ni reproducción', async () => {
    render(<Page />)
    await flush()
    expect(document.querySelectorAll('[inert]')).toHaveLength(0)
    expect(video()).not.toHaveAttribute('src')
    expect(play).not.toHaveBeenCalled()
  })

  it('SSR: la capa está en el HTML sin fuente, sin contenido y con «Saltar» (D-7)', () => {
    const markup = renderToString(<App />)
    expect(markup.indexOf(`id="${INTRO_LAYER_ID}"`)).toBeGreaterThan(-1)
    // La capa va antes que el SkipLink: su botón es lo primero enfocable mientras la intro está.
    expect(markup.indexOf(`id="${INTRO_LAYER_ID}"`)).toBeLessThan(markup.indexOf(ui.skipToContent))
    expect(introLayerProblems(markup)).toEqual([])
    expect(markup).not.toMatch(/\.mp4/)
    // El logo (LCP) nunca empieza oculto: sin data-anim-pending ni clases de ocultación.
    const logo = /<h1[^>]*data-hero-logo[^>]*>[\s\S]*?<\/h1>/.exec(markup)?.[0] ?? ''
    expect(logo).toContain('<img')
    expect(logo).not.toMatch(/data-anim-pending|opacity-0|invisible|hidden/)
  })
})

describe('VolcanoIntro · con la clase `intro` (decidida por el script en línea)', () => {
  beforeEach(() => {
    html.classList.add('js', 'intro')
    // Primer pintado anotado por el script en línea (aquí, en el mismo instante que `now`).
    html.setAttribute(INTRO_PAINT_ATTRIBUTE, '100')
  })

  it('vuelve inerte el resto de la página; «Saltar» queda como lo único enfocable', async () => {
    render(<Page />)
    await flush()
    expect(document.querySelector('header')).toHaveAttribute('inert')
    expect(document.querySelector('main')).toHaveAttribute('inert')
    expect(layer()).not.toHaveAttribute('inert')
    const skip = screen.getByRole('button', { name: ui.skipIntroLabel })
    expect(skip).toHaveTextContent(ui.skipIntro)
    expect(skip.closest('[inert]')).toBeNull()
    for (const link of document.querySelectorAll('a'))
      expect(link.closest('[inert]')).not.toBeNull()
  })

  it('reproduce el video silenciado con la primera fuente compatible (horizontal y H.264 sin AV1)', async () => {
    render(<Page />)
    await flush()
    expect(play).toHaveBeenCalledTimes(1)
    expect(video().muted).toBe(true)
    expect(video().getAttribute('src')).toBe('./video/intro-landscape.h264.mp4')
  })

  it('en vertical y con AV1, la versión vertical en AV1', async () => {
    setMediaQuery(PORTRAIT, true)
    canPlay = () => 'probably'
    render(<Page />)
    await flush()
    expect(video().getAttribute('src')).toBe('./video/intro-portrait.av1.mp4')
  })

  it('espera a que el logo (LCP) esté pintado (descargado, decodificado y un fotograma después) para pedir el video', async () => {
    stub(HTMLImageElement.prototype, 'complete', false)
    let decoded = () => {}
    stub(
      HTMLImageElement.prototype,
      'decode',
      () => new Promise<void>((resolve) => (decoded = resolve)),
    )
    render(<Page />)
    await flush()
    expect(play).not.toHaveBeenCalled()
    // Descargado, pero sin decodificar: aún nada.
    document.querySelector('img')!.dispatchEvent(new Event('load'))
    await flush()
    expect(video()).not.toHaveAttribute('src')
    // Decodificado: espera a que se presente un fotograma con él (C-2: nunca antes del primer pintado).
    decoded()
    await settle()
    await frame()
    expect(video()).not.toHaveAttribute('src')
    await frame()
    expect(video()).toHaveAttribute('src')
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('no pide el video hasta que el script en línea anota el primer pintado (aunque pasen fotogramas)', async () => {
    html.removeAttribute(INTRO_PAINT_ATTRIBUTE)
    render(<Page />)
    await flush()
    expect(video()).not.toHaveAttribute('src')
    html.setAttribute(INTRO_PAINT_ATTRIBUTE, '100')
    await flush()
    expect(video()).toHaveAttribute('src')
  })

  it(`si al pintarse el logo quedan menos de ${INTRO_REQUEST_MARGIN_MS} ms para el plazo, no pide el video y termina`, async () => {
    now = 100 + INTRO_START_TIMEOUT_MS - INTRO_REQUEST_MARGIN_MS + 1
    render(<Page />)
    await flush()
    expect(has('intro-out')).toBe(true)
    expect(video()).not.toHaveAttribute('src')
    expect(play).not.toHaveBeenCalled()
  })

  it('con margen suficiente sí lo pide (justo en el límite)', async () => {
    now = 100 + INTRO_START_TIMEOUT_MS - INTRO_REQUEST_MARGIN_MS
    render(<Page />)
    await flush()
    expect(has('intro-out')).toBe(false)
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('al acabar el video: desvanecimiento, página restaurada, foco al inicio y video liberado', async () => {
    render(<Page />)
    await flush()
    video().dispatchEvent(new Event('playing'))
    expect(has('intro-playing')).toBe(true)
    video().dispatchEvent(new Event('ended'))
    expect(has('intro-out')).toBe(true)
    await flush()
    expect(document.querySelectorAll('[inert]')).toEqual(
      expect.objectContaining({ length: 1 }), // solo la propia capa, mientras se desvanece
    )
    expect(layer()).toHaveAttribute('inert')
    expect(document.activeElement).toBe(document.body)
    await act(async () => {
      vi.advanceTimersByTime(INTRO_FADE_MS)
    })
    expect(html.className).toBe('js')
    expect(document.querySelectorAll('[inert]')).toHaveLength(0)
    expect(video()).not.toHaveAttribute('src')
  })

  it('«Saltar» termina la intro y deja el foco al inicio de la página', async () => {
    render(<Page />)
    await flush()
    const skip = screen.getByRole('button', { name: ui.skipIntroLabel })
    skip.focus()
    expect(document.activeElement).toBe(skip)
    await act(async () => skip.click())
    expect(has('intro-out')).toBe(true)
    expect(document.activeElement).toBe(document.body)
    expect(document.querySelector('header')).not.toHaveAttribute('inert')
  })

  it(`si a ${INTRO_START_TIMEOUT_MS} ms del primer pintado el video no se reproduce, termina (red lenta, autoplay bloqueado)`, async () => {
    // Pintado a 900 ms; la app llega a 1000 ms: le quedan 2400 ms (no 2500 desde ahora ni desde la navegación).
    html.setAttribute(INTRO_PAINT_ATTRIBUTE, '900')
    now = 1000
    render(<Page />)
    await flush()
    await act(async () => {
      vi.advanceTimersByTime(900 + INTRO_START_TIMEOUT_MS - 1000 - 1)
    })
    expect(has('intro-out')).toBe(false)
    await act(async () => {
      vi.advanceTimersByTime(1)
    })
    expect(has('intro-out')).toBe(true)
  })

  it('con el video en marcha no la corta el plazo de arranque; si no llega `ended`, termina tras el video y una holgura', async () => {
    render(<Page />)
    await flush()
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    video().dispatchEvent(new Event('playing'))
    await act(async () => {
      vi.advanceTimersByTime(INTRO_VIDEO_SECONDS * 1000 + INTRO_END_SLACK_MS - 1)
    })
    expect(has('intro-out')).toBe(false)
    await act(async () => {
      vi.advanceTimersByTime(1)
    })
    expect(has('intro-out')).toBe(true)
  })

  it.each([
    [
      'play() se rechaza (autoplay bloqueado)',
      () => play.mockImplementationOnce(() => Promise.reject(new Error('NotAllowed'))),
    ],
    ['ninguna fuente es compatible', () => (canPlay = () => '')],
  ])('termina si %s', async (_name, arrange) => {
    arrange()
    render(<Page />)
    await flush()
    expect(has('intro-out')).toBe(true)
  })

  it('termina si el video da error', async () => {
    render(<Page />)
    await flush()
    video().dispatchEvent(new Event('error'))
    expect(has('intro-out')).toBe(true)
  })

  it('con saveData (prefersSaveData) termina enseguida, sin pedir el video ni volver nada inerte', async () => {
    stub(navigator, 'connection', { saveData: true })
    render(<Page />)
    await flush()
    expect(has('intro-out')).toBe(true)
    expect(play).not.toHaveBeenCalled()
    expect(document.querySelector('header')).not.toHaveAttribute('inert')
  })

  it('si la termina el script en línea (tecla, red de seguridad), la app restaura la página igual', async () => {
    render(<Page />)
    await flush()
    html.classList.add('intro-out')
    await flush()
    expect(document.querySelector('header')).not.toHaveAttribute('inert')
    expect(document.querySelector('main')).not.toHaveAttribute('inert')
  })

  it('StrictMode (pnpm dev): montar, limpiar y volver a montar no termina la intro y pide el video una vez', async () => {
    render(
      <StrictMode>
        <Page />
      </StrictMode>,
    )
    await flush()
    expect(has('intro')).toBe(true)
    expect(has('intro-out')).toBe(false)
    expect(play).toHaveBeenCalledTimes(1)
    expect(document.querySelector('header')).toHaveAttribute('inert')
  })

  it('el AbortError de un play() de un montaje ya limpiado no termina la intro (C-3)', async () => {
    play.mockImplementation(() => new Promise((_resolve, reject) => pendingPlays.push(reject)))
    const view = render(<Page />)
    await flush()
    expect(play).toHaveBeenCalledTimes(1)
    const element = video()
    view.unmount() // la limpieza libera el video: load() rechaza el play() pendiente
    await settle()
    expect(has('intro')).toBe(true)
    expect(has('intro-out')).toBe(false)
    expect(element).not.toHaveAttribute('src')
  })

  it('al desmontarse, restaura lo que volvió inerte', async () => {
    const view = render(<Page />)
    await flush()
    view.unmount()
    expect(document.querySelectorAll('[inert]')).toHaveLength(0)
  })
})

describe('src/lib/intro.ts', () => {
  it('pickIntroSource respeta el orden, la orientación y canPlayType', () => {
    const all = () => 'maybe'
    expect(pickIntroSource(intro.sources, all, () => true)?.src).toBe(intro.sources[0].src)
    expect(pickIntroSource(intro.sources, all, () => false)?.src).toBe(
      'video/intro-landscape.av1.mp4',
    )
    expect(
      pickIntroSource(
        intro.sources,
        () => '',
        () => true,
      ),
    ).toBeNull()
  })

  it('moveFocusToStart no le quita el foco a quien ya lo movió fuera de la capa', () => {
    document.body.innerHTML =
      '<div id="capa"><button>Saltar</button></div><a href="#x">SkipLink</a>'
    const capa = document.getElementById('capa')!
    const link = document.querySelector('a')!
    link.focus()
    moveFocusToStart(capa)
    expect(document.activeElement).toBe(link)
    capa.querySelector('button')!.focus()
    moveFocusToStart(capa)
    expect(document.activeElement).toBe(document.body)
    expect(document.body).not.toHaveAttribute('tabindex')
    document.body.innerHTML = ''
  })
})

describe('CSS de la intro (src/index.css)', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
  const rule = (selector: string) =>
    new RegExp(`${selector.replace(/[.[\]()]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''

  it('la capa no se ve sin la clase `intro` (sin JS no hay intro)', () => {
    expect(rule('.intro-layer')).toMatch(/display:\s*none/)
    expect(rule('.intro .intro-layer')).toMatch(/display:\s*block/)
  })

  it('el logo sube por encima de la capa sin ocultarse ni moverse; la capa, bajo el SkipLink con foco', () => {
    const logo = rule('.intro [data-hero-logo]')
    expect(logo).toMatch(/z-index:\s*66/)
    expect(logo).not.toMatch(/opacity|visibility|transform|top|left|margin|display|translate/)
    expect(rule('.intro .intro-layer')).toMatch(/z-index:\s*65/)
    expect(rule('.intro [data-hero]')).toMatch(/isolation:\s*auto/)
  })

  it('capa `absolute` a pantalla completa y sin elementos fijos pintados debajo mientras está opaca (A-2 de la verificación)', () => {
    // Una capa `fixed` con elementos fijos debajo y el logo encima retrasaba el primer pintado en frío.
    const layer = rule('.intro .intro-layer')
    expect(layer).toMatch(/position:\s*absolute/)
    expect(layer).not.toMatch(/position:\s*fixed/)
    expect(layer).toMatch(/height:\s*100lvh/)
    expect(layer).toMatch(/width:\s*100%/)
    expect(rule('.intro:not(.intro-out) [data-intro-hide]')).toMatch(/display:\s*none/)
    // Al desvanecerse, fija: la rueda o el gesto que la saltan desplazan la página y no se la llevan.
    expect(rule('.intro-out .intro-layer')).toMatch(/position:\s*fixed/)
    // Todos los elementos fijos que se pintan al cargar llevan la marca (el menú móvil solo existe abierto).
    const markup = renderToString(<App />)
    const fixed = [...markup.matchAll(/<(\w+)[^>]*class="(?:[^"]* )?fixed(?: [^"]*)?"[^>]*>/g)].map(
      ([tag]) => tag,
    )
    expect(fixed.length).toBeGreaterThanOrEqual(1)
    for (const tag of fixed) expect(tag).toContain('data-intro-hide=""')
    expect(markup).toMatch(/<header[^>]*data-intro-hide=""/)
  })

  it('póster con desenfoque intencional y video que entra con un fundido al reproducirse (C-1)', () => {
    const poster = rule('.intro [data-intro-poster]')
    expect(poster).toMatch(/filter:\s*blur\(12px\)/)
    expect(poster).toMatch(/transform:\s*scale\(1\.1\)/)
    const hidden = rule('.intro .intro-layer video')
    expect(hidden).toMatch(/opacity:\s*0/)
    expect(hidden).toMatch(new RegExp(`transition:\\s*opacity ${INTRO_VIDEO_FADE_IN_MS}ms`))
    expect(rule('.intro-playing .intro-layer video')).toMatch(/opacity:\s*1/)
  })

  it('el desvanecimiento solo anima la opacidad y no recibe el puntero', () => {
    expect(rule('.intro-out .intro-layer')).toMatch(/pointer-events:\s*none/)
    expect(/@keyframes intro-out\s*\{\s*to\s*\{\s*opacity:\s*0;\s*\}\s*\}/.test(css)).toBe(true)
  })

  it('el logo del hero lleva data-hero-logo y la sección data-hero', () => {
    const markup = renderToString(<App />)
    expect(markup).toMatch(/<section[^>]*data-hero=""/)
    expect(markup).toMatch(/<h1[^>]*data-hero-logo=""/)
  })
})
