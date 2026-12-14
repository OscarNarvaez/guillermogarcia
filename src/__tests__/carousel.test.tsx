// Carrusel de "Quién soy" (03-secciones; Gustavo `index.html:526-605`; I-18): autoavance de 7 s circular, pausa
// con el botón, con hover, con foco y con la pestaña oculta; con reduced-motion no avanza solo (T-11);
// flechas, puntos con aria-current, ←/→ con el foco dentro; aria-roledescription y "N de M". Todas las
// diapositivas se renderizan visibles (sin `invisible`/`hidden`, D-7). Hallazgos del centinela de la Fase 3:
// el cambio de diapositiva que hace el usuario se anuncia con texto en una región viva aparte (C-4); el foco
// solo pausa si es de teclado (C-6); el riel tiene rol group para su aria-label (C-7).
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { CAROUSEL_INTERVAL_MS, Carousel, SCROLL_STALL_MS } from '@/components/ui/Carousel'
import { quienSoy } from '@/content/quienSoy'
import { ui } from '@/content/ui'
import { REDUCED_MOTION_QUERY } from '@/hooks/useMediaQuery'
import { setMediaQuery } from '@/test/media'

const SLIDES = ['uno', 'dos', 'tres'].map((key) => ({
  key,
  label: `Rótulo ${key}`,
  content: <p>{key}</p>,
}))

function renderCarousel() {
  const view = render(<Carousel label="Trayectoria" slides={SLIDES} />)
  const root = screen.getByRole('region', { name: 'Trayectoria' })
  return { ...view, root }
}

/** Índice (desde 0) del punto con aria-current. */
function activeDot(): number {
  const dots = within(screen.getByRole('group', { name: ui.carouselPagination })).getAllByRole(
    'button',
  )
  const active = dots.filter((dot) => dot.getAttribute('aria-current') === 'true')
  expect(active).toHaveLength(1)
  return dots.indexOf(active[0] as HTMLElement)
}

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

/**
 * jsdom no distingue el foco de teclado del de puntero: se fija qué responde `:focus-visible` (C-6).
 * El resto de selectores sigue con la implementación real.
 */
function keyboardFocus(visible: boolean) {
  const matches = Element.prototype.matches
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector) {
    return selector === ':focus-visible' ? visible : matches.call(this, selector)
  })
}

describe('Carrusel · estructura y accesibilidad', () => {
  it('aria-roledescription "carrusel", diapositivas "N de M" y todas visibles', () => {
    const { root } = renderCarousel()
    expect(root).toHaveAttribute('aria-roledescription', ui.carouselRole)
    const slides = within(root)
      .getAllByRole('group')
      .filter((group) => group.hasAttribute('aria-roledescription'))
    expect(slides).toHaveLength(3)
    slides.forEach((slide, index) => {
      expect(slide).toHaveAttribute('aria-roledescription', ui.slideRole)
      expect(slide).toHaveAttribute('aria-label', `${index + 1} ${ui.slideOf} 3`)
      expect(slide).not.toHaveAttribute('hidden')
      expect(slide.className).not.toMatch(/\b(invisible|hidden|opacity-0)\b/)
    })
  })

  it('el riel con scroll-snap se puede enfocar y el botón de pausa está siempre visible', () => {
    renderCarousel()
    // C-7: rol group, para que su aria-label sea válido (en un div genérico está prohibido).
    const track = screen.getByRole('group', { name: ui.carouselSlides })
    expect(track).toHaveAttribute('tabindex', '0')
    expect(track.className).toMatch(/\bsnap-x\b/)
    expect(screen.getByRole('button', { name: ui.pauseCarousel })).toBeVisible()
  })

  it('Quién soy monta el carrusel con las 3 diapositivas de content/ (16:9, marcador sin imagen)', () => {
    render(<App />)
    const root = screen.getByRole('region', { name: quienSoy.carouselLabel })
    expect(root.closest('section')?.id).toBe('quien-soy')
    for (const slide of quienSoy.slides) {
      const media = within(root).getByRole('img', { name: new RegExp(slide.title) })
      expect(media.className).toMatch(/\baspect-video\b/)
    }
    expect(root.querySelectorAll('img')).toHaveLength(0)
  })
})

describe('Carrusel · autoavance (7 s) y pausa', () => {
  it('avanza cada 7 s y vuelve al principio tras la última (circular)', () => {
    renderCarousel()
    expect(activeDot()).toBe(0)
    advance(CAROUSEL_INTERVAL_MS - 1)
    expect(activeDot()).toBe(0)
    advance(1)
    expect(activeDot()).toBe(1)
    advance(CAROUSEL_INTERVAL_MS)
    expect(activeDot()).toBe(2)
    advance(CAROUSEL_INTERVAL_MS)
    expect(activeDot()).toBe(0)
    expect(CAROUSEL_INTERVAL_MS).toBe(7000)
  })

  it('el botón pausa y reanuda (aria-label cambia)', () => {
    renderCarousel()
    fireEvent.click(screen.getByRole('button', { name: ui.pauseCarousel }))
    advance(CAROUSEL_INTERVAL_MS * 3)
    expect(activeDot()).toBe(0)
    const play = screen.getByRole('button', { name: ui.playCarousel })
    fireEvent.click(play)
    expect(screen.getByRole('button', { name: ui.pauseCarousel })).toBe(play)
    advance(CAROUSEL_INTERVAL_MS)
    expect(activeDot()).toBe(1)
  })

  it('se pausa con el ratón encima y se reanuda al salir', () => {
    const { root } = renderCarousel()
    fireEvent.pointerEnter(root, { pointerType: 'mouse' })
    advance(CAROUSEL_INTERVAL_MS * 2)
    expect(activeDot()).toBe(0)
    fireEvent.pointerLeave(root, { pointerType: 'mouse' })
    advance(CAROUSEL_INTERVAL_MS)
    expect(activeDot()).toBe(1)
  })

  it('un toque (puntero táctil) no lo deja pausado', () => {
    const { root } = renderCarousel()
    fireEvent.pointerEnter(root, { pointerType: 'touch' })
    advance(CAROUSEL_INTERVAL_MS)
    expect(activeDot()).toBe(1)
  })

  it('se pausa con el foco de teclado dentro y se reanuda al salir el foco', () => {
    keyboardFocus(true)
    renderCarousel()
    const next = screen.getByRole('button', { name: ui.nextSlide })
    act(() => next.focus())
    advance(CAROUSEL_INTERVAL_MS * 2)
    expect(activeDot()).toBe(0)
    act(() => next.blur())
    advance(CAROUSEL_INTERVAL_MS)
    expect(activeDot()).toBe(1)
  })

  it('C-6 · el foco de un toque o un clic (sin :focus-visible) no lo pausa y el botón dice la verdad', () => {
    keyboardFocus(false)
    renderCarousel()
    const next = screen.getByRole('button', { name: ui.nextSlide })
    act(() => next.focus())
    fireEvent.click(next)
    expect(activeDot()).toBe(1)
    expect(screen.getByRole('button', { name: ui.pauseCarousel })).toBeVisible()
    advance(CAROUSEL_INTERVAL_MS)
    expect(activeDot()).toBe(2)
  })

  it('se pausa con la pestaña oculta y se reanuda al volver', () => {
    let state: DocumentVisibilityState = 'visible'
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
    try {
      renderCarousel()
      act(() => {
        state = 'hidden'
        document.dispatchEvent(new Event('visibilitychange'))
      })
      advance(CAROUSEL_INTERVAL_MS * 2)
      expect(activeDot()).toBe(0)
      act(() => {
        state = 'visible'
        document.dispatchEvent(new Event('visibilitychange'))
      })
      advance(CAROUSEL_INTERVAL_MS)
      expect(activeDot()).toBe(1)
    } finally {
      // Vuelve el getter de jsdom (Document.prototype).
      Reflect.deleteProperty(document, 'visibilityState')
    }
  })

  it('T-11 · con reduced-motion no avanza solo, pero el usuario puede reproducirlo', () => {
    setMediaQuery(REDUCED_MOTION_QUERY, true)
    renderCarousel()
    expect(screen.getByRole('button', { name: ui.playCarousel })).toBeVisible()
    advance(CAROUSEL_INTERVAL_MS * 3)
    expect(activeDot()).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: ui.playCarousel }))
    advance(CAROUSEL_INTERVAL_MS)
    expect(activeDot()).toBe(1)
  })

  it('cambiar de diapositiva reinicia la cuenta de 7 s', () => {
    renderCarousel()
    advance(CAROUSEL_INTERVAL_MS - 1000)
    fireEvent.click(screen.getByRole('button', { name: `${ui.goToSlide} 3` }))
    expect(activeDot()).toBe(2)
    advance(CAROUSEL_INTERVAL_MS - 1)
    expect(activeDot()).toBe(2)
    advance(1)
    expect(activeDot()).toBe(0)
  })
})

describe('Carrusel · flechas, puntos y teclado', () => {
  it('‹ › con límites circulares', () => {
    renderCarousel()
    const prev = screen.getByRole('button', { name: ui.previousSlide })
    const next = screen.getByRole('button', { name: ui.nextSlide })
    fireEvent.click(prev)
    expect(activeDot()).toBe(2)
    fireEvent.click(next)
    expect(activeDot()).toBe(0)
    fireEvent.click(next)
    fireEvent.click(next)
    expect(activeDot()).toBe(2)
    fireEvent.click(next)
    expect(activeDot()).toBe(0)
  })

  it('los puntos llevan a su diapositiva y solo el activo tiene aria-current', () => {
    renderCarousel()
    fireEvent.click(screen.getByRole('button', { name: `${ui.goToSlide} 2` }))
    expect(activeDot()).toBe(1)
    expect(screen.getByRole('button', { name: `${ui.goToSlide} 2` })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  it('←/→ con el foco dentro (riel o botones), circular; sin foco dentro no hace nada', () => {
    renderCarousel()
    const track = screen.getByLabelText(ui.carouselSlides)
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(activeDot()).toBe(0)
    act(() => track.focus())
    fireEvent.keyDown(track, { key: 'ArrowLeft' })
    expect(activeDot()).toBe(2)
    fireEvent.keyDown(track, { key: 'ArrowRight' })
    expect(activeDot()).toBe(0)
    const pause = screen.getByRole('button', { name: ui.pauseCarousel })
    fireEvent.keyDown(pause, { key: 'ArrowRight' })
    expect(activeDot()).toBe(1)
    fireEvent.keyDown(track, { key: 'ArrowRight', ctrlKey: true })
    expect(activeDot()).toBe(1)
  })

  it('C-4 · el cambio que hace el usuario se anuncia con texto («Diapositiva N de M: rótulo»)', () => {
    const { container } = renderCarousel()
    const status = container.querySelector('[data-carousel-status]') as HTMLElement
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveAttribute('aria-atomic', 'true')
    expect(status).toHaveClass('sr-only')
    expect(status.textContent).toBe('')
    fireEvent.click(screen.getByRole('button', { name: ui.nextSlide }))
    expect(status.textContent).toBe(`${ui.slideAnnouncement} 2 ${ui.slideOf} 3: Rótulo dos`)
    fireEvent.click(screen.getByRole('button', { name: `${ui.goToSlide} 1` }))
    expect(status.textContent).toBe(`${ui.slideAnnouncement} 1 ${ui.slideOf} 3: Rótulo uno`)
    const track = screen.getByRole('group', { name: ui.carouselSlides })
    act(() => track.focus())
    fireEvent.keyDown(track, { key: 'ArrowLeft' })
    expect(status.textContent).toBe(`${ui.slideAnnouncement} 3 ${ui.slideOf} 3: Rótulo tres`)
  })

  it('C-4 · el autoavance no anuncia (vacía el anuncio) y el siguiente cambio del usuario se vuelve a leer', () => {
    const { container } = renderCarousel()
    const status = container.querySelector('[data-carousel-status]') as HTMLElement
    fireEvent.click(screen.getByRole('button', { name: ui.nextSlide }))
    expect(status.textContent).toBe(`${ui.slideAnnouncement} 2 ${ui.slideOf} 3: Rótulo dos`)
    advance(CAROUSEL_INTERVAL_MS)
    expect(activeDot()).toBe(2)
    expect(status.textContent).toBe('')
    advance(CAROUSEL_INTERVAL_MS)
    expect(activeDot()).toBe(0)
    expect(status.textContent).toBe('')
    fireEvent.click(screen.getByRole('button', { name: ui.nextSlide }))
    expect(status.textContent).toBe(`${ui.slideAnnouncement} 2 ${ui.slideOf} 3: Rótulo dos`)
  })
})

/**
 * C-1 del centinela de la Fase 6: el scroll suave de un cambio pedido (flechas, puntos, teclado) puede
 * quedarse quieto más de 250 ms al empezar. Ni esa pausa ni un `scrollend` antes de llegar deben devolver el
 * carrusel a la diapositiva anterior ni anunciar otra: el índice se fija al empezar y no se recalcula hasta
 * que el desplazamiento termina. jsdom no tiene scroll suave: se maqueta el riel (3 diapositivas de 1000 px)
 * y se mueve `scrollLeft` a mano; `scrollTo` no hace nada, como un scroll suave que aún no ha avanzado.
 */
describe('Carrusel · C-1 (Fase 6): el desplazamiento programático no se recalcula a mitad', () => {
  const STEP = 1000

  function layOutSlideshow() {
    const view = renderCarousel()
    const track = screen.getByRole('group', { name: ui.carouselSlides })
    Object.defineProperty(track, 'clientWidth', { configurable: true, value: STEP })
    Object.defineProperty(track, 'scrollWidth', { configurable: true, value: 3 * STEP })
    Object.defineProperty(track, 'scrollLeft', { configurable: true, writable: true, value: 0 })
    ;[...track.children].forEach((child, index) => {
      child.getBoundingClientRect = () => ({ left: index * STEP, width: STEP }) as DOMRect
    })
    const scrollTo = vi.fn()
    track.scrollTo = scrollTo as unknown as typeof track.scrollTo
    const status = view.container.querySelector('[data-carousel-status]') as HTMLElement
    /** Mueve el riel y emite `scroll` (y `scrollend` si se pide), como el navegador. */
    const scrollAt = (left: number, end = false) =>
      act(() => {
        track.scrollLeft = left
        track.dispatchEvent(new Event('scroll'))
        if (end) track.dispatchEvent(new Event('scrollend'))
      })
    return { track, status, scrollTo, scrollAt }
  }

  const said = (n: number, label: string) =>
    `${ui.slideAnnouncement} ${n} ${ui.slideOf} 3: ${label}`

  it('una pausa de 300 ms y un scrollend prematuro no lo devuelven a la anterior', () => {
    const { status, scrollTo, scrollAt } = layOutSlideshow()
    fireEvent.click(screen.getByRole('button', { name: ui.nextSlide }))
    expect(activeDot()).toBe(1)
    expect(scrollTo).toHaveBeenLastCalledWith({ left: STEP, behavior: 'smooth' })
    // El scroll suave avanza 17 px y se queda quieto: antes, la red de seguridad de 250 ms lo daba por
    // terminado, leía esa posición (diapositiva 1) y volvía atrás anunciando «Diapositiva 1 de 3».
    scrollAt(17)
    advance(300)
    expect(activeDot()).toBe(1)
    expect(status.textContent).toBe(said(2, 'Rótulo dos'))
    act(() => {
      screen.getByRole('group', { name: ui.carouselSlides }).dispatchEvent(new Event('scrollend'))
    })
    expect(activeDot()).toBe(1)
    scrollAt(600)
    scrollAt(STEP, true)
    expect(activeDot()).toBe(1)
    expect(status.textContent).toBe(said(2, 'Rótulo dos'))
    // Terminado el desplazamiento programático, el índice vuelve a seguir lo que desliza el usuario.
    scrollAt(2 * STEP, true)
    expect(activeDot()).toBe(2)
    expect(status.textContent).toBe(said(3, 'Rótulo tres'))
  })

  it('respaldo (también sin scrollend): si se queda quieto SCROLL_STALL_MS sin llegar, termina sin recalcular', () => {
    const { status, scrollAt } = layOutSlideshow()
    fireEvent.click(screen.getByRole('button', { name: ui.nextSlide }))
    scrollAt(17)
    advance(SCROLL_STALL_MS - 1)
    expect(activeDot()).toBe(1)
    advance(1)
    expect(activeDot()).toBe(1)
    expect(status.textContent).toBe(said(2, 'Rótulo dos'))
    expect(SCROLL_STALL_MS).toBeGreaterThan(250)
    // Ya no hay desplazamiento programático pendiente: el riel vuelve a mandar.
    scrollAt(2 * STEP, true)
    expect(activeDot()).toBe(2)
  })

  it('si el usuario lo interrumpe (pointerdown), el índice sigue al riel', () => {
    const { track, status, scrollAt } = layOutSlideshow()
    fireEvent.click(screen.getByRole('button', { name: ui.nextSlide }))
    scrollAt(300)
    expect(activeDot()).toBe(1)
    fireEvent.pointerDown(track)
    scrollAt(0, true)
    expect(activeDot()).toBe(0)
    expect(status.textContent).toBe(said(1, 'Rótulo uno'))
  })

  it('→ dos veces seguidas: va a la tercera sin pasar por un índice intermedio anunciado', () => {
    const { status, scrollTo, scrollAt } = layOutSlideshow()
    const next = screen.getByRole('button', { name: ui.nextSlide })
    fireEvent.click(next)
    scrollAt(400)
    fireEvent.click(next)
    expect(activeDot()).toBe(2)
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 2 * STEP, behavior: 'smooth' })
    scrollAt(1100)
    advance(300)
    scrollAt(1500, true)
    expect(activeDot()).toBe(2)
    scrollAt(2 * STEP, true)
    expect(activeDot()).toBe(2)
    expect(status.textContent).toBe(said(3, 'Rótulo tres'))
  })
})
