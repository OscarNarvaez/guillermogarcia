// LazyVideo (03-secciones, «¿Cómo votar?»; 05 regla 4; Gustavo `hydrateVideo` + `initDeferredMedia`,
// `index.html:660-716`): el HTML inicial lleva preload="none", subtítulos y NI PÓSTER NI FUENTE (C-3 de la
// Fase 4); el póster se asigna a menos de 300 px de la vista (IntersectionObserver), también con saveData o
// reduced-motion; la fuente, a la vez, pero nunca sola con saveData ni con reduced-motion (sin carga ni
// reproducción automática: solo con el botón «Reproducir el video»). Proporción fija con aspect-ratio y
// width/height y fondo de la paleta (sin CLS).
import { act, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LazyVideo } from '@/components/ui/LazyVideo'
import type { MediaVideo } from '@/content/media'
import { ui } from '@/content/ui'
import { REDUCED_MOTION_QUERY } from '@/hooks/useMediaQuery'
import { VIDEO_ROOT_MARGIN } from '@/lib/video'
import { setMediaQuery } from '@/test/media'

const VIDEO: MediaVideo = {
  src: 'video/como-votar.mp4',
  type: 'video/mp4',
  poster: 'img/como-votar/poster.webp',
  width: 720,
  height: 1280,
  title: 'Así se vota',
  captions: 'video/como-votar.vtt',
  autoplay: false,
}
const PLAY = `${ui.playVideo}: ${VIDEO.title}`

/** IntersectionObserver controlable: guarda cada observador para disparar la intersección a mano. */
class ControlledObserver {
  static instances: ControlledObserver[] = []
  readonly targets: Element[] = []
  readonly callback: IntersectionObserverCallback
  readonly options: IntersectionObserverInit
  disconnected = false
  constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit = {}) {
    this.callback = callback
    this.options = options
    ControlledObserver.instances.push(this)
  }
  observe(target: Element) {
    this.targets.push(target)
  }
  unobserve() {}
  disconnect() {
    this.disconnected = true
  }
  takeRecords() {
    return []
  }
  /** Simula que el elemento entra (o no) en la zona observada. */
  fire(isIntersecting: boolean) {
    const entries = this.targets.map((target) => ({ target, isIntersecting }))
    this.callback(entries as unknown as IntersectionObserverEntry[], this as never)
  }
}

const originalObserver = window.IntersectionObserver
let load: ReturnType<typeof vi.fn<() => void>>
let play: ReturnType<typeof vi.fn<() => Promise<void>>>

function setSaveData(saveData: boolean | undefined) {
  Object.defineProperty(navigator, 'connection', {
    configurable: true,
    value: saveData === undefined ? undefined : { saveData },
  })
}

beforeEach(() => {
  ControlledObserver.instances = []
  window.IntersectionObserver = ControlledObserver as unknown as typeof IntersectionObserver
  // jsdom no implementa la reproducción: se registran las llamadas.
  load = vi.fn<() => void>()
  play = vi.fn<() => Promise<void>>(() => Promise.resolve())
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(load)
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play)
})

afterEach(() => {
  window.IntersectionObserver = originalObserver
  Reflect.deleteProperty(navigator, 'connection')
})

function video(container: HTMLElement) {
  return container.querySelector('video') as HTMLVideoElement
}

const POSTER = './img/como-votar/poster.webp'

/** El video no tiene fuente: ni `src` ni `<source src>`. */
function expectNoSource(element: HTMLVideoElement) {
  expect(element.getAttribute('src')).toBeNull()
  expect(element.querySelector('source')).toBeNull()
}

describe('LazyVideo · HTML inicial', () => {
  it('servidor: preload="none", subtítulos, sin póster, sin fuente y sin controles nativos todavía', () => {
    const html = renderToString(<LazyVideo video={VIDEO} />)
    expect(html).toMatch(/<video[^>]*preload="none"/)
    // C-3: el atributo `poster` no admite carga diferida; en el HTML se pediría al cargar la página.
    expect(html).not.toMatch(/\sposter=/)
    expect(html).not.toContain('poster.webp')
    expect(html).not.toMatch(/<source/)
    expect(html).not.toMatch(/<video[^>]*\ssrc=/)
    expect(html).not.toContain('como-votar.mp4')
    expect(html).toMatch(/<track[^>]*kind="captions"[^>]*src="\.\/video\/como-votar\.vtt"/)
    expect(html).not.toMatch(/<video[^>]*\scontrols/)
    expect(html).toMatch(/aspect-ratio:\s*720 \/ 1280/)
    expect(html).toContain(`aria-label="${PLAY}"`)
  })

  it('width/height reales y proporción reservada (sin CLS); el botón no se muestra sin JS', () => {
    const { container } = render(<LazyVideo video={VIDEO} />)
    const element = video(container)
    expect(element).toHaveAttribute('width', '720')
    expect(element).toHaveAttribute('height', '1280')
    expect(element.style.aspectRatio).toBe('720 / 1280')
    // Mientras no llega el póster, el hueco reservado lleva un fondo de la paleta.
    expect(element).toHaveClass('bg-ggr-950')
    expect(element).toHaveAttribute('playsinline')
    expect(screen.getByRole('button', { name: PLAY })).toHaveAttribute('data-requires-js')
  })
})

describe('LazyVideo · carga al acercarse a la vista', () => {
  it('fuera de la vista no carga nada; observa con un margen de 300 px', () => {
    const { container } = render(<LazyVideo video={VIDEO} />)
    expect(ControlledObserver.instances).toHaveLength(1)
    const observer = ControlledObserver.instances[0] as ControlledObserver
    expect(observer.options.rootMargin).toBe(VIDEO_ROOT_MARGIN)
    expect(VIDEO_ROOT_MARGIN).toMatch(/^3\d\dpx\b/)
    act(() => observer.fire(false))
    expect(video(container)).not.toHaveAttribute('poster')
    expectNoSource(video(container))
    expect(load).not.toHaveBeenCalled()
    expect(play).not.toHaveBeenCalled()
  })

  it('al acercarse asigna póster y fuente (una vez), muestra los controles, no llama a load() ni reproduce', () => {
    const { container } = render(<LazyVideo video={VIDEO} />)
    const observer = ControlledObserver.instances[0] as ControlledObserver
    act(() => observer.fire(true))
    const element = video(container)
    expect(element).toHaveAttribute('poster', POSTER)
    const source = element.querySelector('source') as HTMLSourceElement
    expect(source.getAttribute('src')).toBe('./video/como-votar.mp4')
    expect(source).toHaveAttribute('type', 'video/mp4')
    expect(element).toHaveAttribute('controls')
    expect(element).toHaveAttribute('preload', 'none')
    // `load()` haría que Chromium pidiera el archivo aunque `preload` sea `none` (comprobado en Brave).
    expect(load).not.toHaveBeenCalled()
    expect(play).not.toHaveBeenCalled()
    expect(observer.disconnected).toBe(true)
    expect(screen.queryByRole('button', { name: PLAY })).toBeNull()
  })

  it('con autoplay en el contenido: al acercarse se reproduce silenciado', () => {
    const { container } = render(<LazyVideo video={{ ...VIDEO, autoplay: true }} />)
    act(() => (ControlledObserver.instances[0] as ControlledObserver).fire(true))
    expect(load).toHaveBeenCalledTimes(1)
    expect(play).toHaveBeenCalledTimes(1)
    expect(video(container).muted).toBe(true)
  })
})

describe.each([
  ['saveData', () => setSaveData(true)],
  ['reduced-motion', () => setMediaQuery(REDUCED_MOTION_QUERY, true)],
])('LazyVideo · con %s', (_name, activate) => {
  it('al acercarse solo asigna el póster (una imagen): ni fuente ni carga, tampoco con autoplay', () => {
    activate()
    const { container } = render(<LazyVideo video={{ ...VIDEO, autoplay: true }} />)
    expect(ControlledObserver.instances).toHaveLength(1)
    const observer = ControlledObserver.instances[0] as ControlledObserver
    expect(observer.options.rootMargin).toBe(VIDEO_ROOT_MARGIN)
    expect(video(container)).not.toHaveAttribute('poster')
    act(() => observer.fire(true))
    const element = video(container)
    expect(element).toHaveAttribute('poster', POSTER)
    expect(element).toHaveAttribute('data-video-state', 'poster')
    expectNoSource(element)
    expect(load).not.toHaveBeenCalled()
    expect(play).not.toHaveBeenCalled()
    expect(element).not.toHaveAttribute('controls')
    expect(observer.disconnected).toBe(true)
    expect(screen.getByRole('button', { name: PLAY })).toBeInTheDocument()
  })

  it('el botón «Reproducir el video» carga y reproduce a petición, y pasa el foco al video', () => {
    activate()
    const { container } = render(<LazyVideo video={{ ...VIDEO, autoplay: true }} />)
    act(() => (ControlledObserver.instances[0] as ControlledObserver).fire(true))
    act(() => screen.getByRole('button', { name: PLAY }).click())
    const element = video(container)
    expect(element).toHaveAttribute('poster', POSTER)
    expect(element.querySelector('source')?.getAttribute('src')).toBe('./video/como-votar.mp4')
    expect(element).toHaveAttribute('controls')
    expect(load).toHaveBeenCalledTimes(1)
    expect(play).toHaveBeenCalledTimes(1)
    expect(element.muted).toBe(false)
    expect(document.activeElement).toBe(element)
  })
})

describe('LazyVideo · control', () => {
  it('sin saveData (connection.saveData = false) asigna también la fuente al acercarse', () => {
    setSaveData(false)
    const { container } = render(<LazyVideo video={VIDEO} />)
    expect(ControlledObserver.instances).toHaveLength(1)
    act(() => (ControlledObserver.instances[0] as ControlledObserver).fire(true))
    expect(video(container).querySelector('source')).not.toBeNull()
  })

  it('sin IntersectionObserver no asigna nada solo; el botón asigna póster y fuente', () => {
    Reflect.deleteProperty(window, 'IntersectionObserver')
    const { container } = render(<LazyVideo video={VIDEO} />)
    const element = video(container)
    expect(element).not.toHaveAttribute('poster')
    expectNoSource(element)
    act(() => screen.getByRole('button', { name: PLAY }).click())
    expect(element).toHaveAttribute('poster', POSTER)
    expect(element.querySelector('source')).not.toBeNull()
  })
})
