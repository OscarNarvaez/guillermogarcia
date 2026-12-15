// Fase 4 con el contenido real de src/content/ (Lorem ipsum y marcadores): «¿Cómo votar?» (#como-votar) y
// «Sala de prensa» (#noticias) con su <h2>, el carrusel de noticias en variante `cards` (1/2/3 por vista, ‹ ›
// desactivados en los extremos, sin autoavance; 03-secciones) y la política de pendientes (I-14) de los videos
// y enlaces que aún son null. Los controles que solo funcionan con JS llevan data-requires-js (P-5).
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { Carousel, CAROUSEL_INTERVAL_MS } from '@/components/ui/Carousel'
import { comoVotar } from '@/content/comoVotar'
import { prensa, type FacebookPressItem } from '@/content/prensa'
import { sections } from '@/content/sections'
import { ui } from '@/content/ui'
import { formatIsoDate } from '@/lib/date'
import { YOUTUBE_ID_PATTERN } from '@/lib/youtube'

const sectionOf = (container: HTMLElement, id: string) =>
  container.querySelector(`section#${id}`) as HTMLElement

describe('Secciones de la Fase 4 · estructura', () => {
  it('#como-votar y #noticias tienen su <h2> de content/, aria-labelledby y su fondo de 03', () => {
    const { container } = render(<App />)
    const votar = sectionOf(container, sections.comoVotar.id)
    const prensaSection = sectionOf(container, sections.prensa.id)
    for (const [section, info] of [
      [votar, sections.comoVotar],
      [prensaSection, sections.prensa],
    ] as const) {
      const heading = within(section).getByRole('heading', { level: 2, name: info.title })
      expect(section).toHaveAttribute('aria-labelledby', heading.id)
    }
    expect(votar).toHaveClass('bg-ggr-900', 'surface-dark')
    expect(prensaSection).toHaveClass('bg-cream')
    expect(prensaSection).not.toHaveClass('surface-dark')
  })

  it('¿Cómo votar?: entradilla y tarjetón (marcador 16:9 sin imagen, sin peso)', () => {
    const { container } = render(<App />)
    const votar = sectionOf(container, sections.comoVotar.id)
    expect(votar.textContent).toContain(comoVotar.intro)
    const ballot = within(votar).getByRole('img', { name: new RegExp(comoVotar.ballot.title) })
    expect(ballot.className).toMatch(/\baspect-video\b/)
    expect(comoVotar.ballot.image).toBeNull()
    expect(votar.querySelector('img')).toBeNull()
  })

  it('Sala de prensa: una tarjeta <article> por nota con <time>, <h3> y resumen', () => {
    const { container } = render(<App />)
    const region = screen.getByRole('region', { name: prensa.carouselLabel })
    expect(region.closest('section')?.id).toBe(sections.prensa.id)
    const articles = container.querySelectorAll(`#${sections.prensa.id} article`)
    expect(articles).toHaveLength(prensa.items.length)
    prensa.items.forEach((item, index) => {
      const article = articles[index] as HTMLElement
      expect(article).toHaveAttribute('data-press-kind', item.kind)
      const time = article.querySelector('time') as HTMLTimeElement
      expect(time).toHaveAttribute('datetime', item.date)
      expect(time.textContent).toBe(formatIsoDate(item.date))
      expect(within(article).getByRole('heading', { level: 3 })).toHaveTextContent(item.title)
      expect(article.textContent).toContain(item.summary)
    })
    // Hay al menos una nota de cada tipo (03-secciones).
    expect(new Set(prensa.items.map((item) => item.kind))).toEqual(
      new Set(['youtube', 'facebook', 'link']),
    )
  })

  it('SSR: sin errores, con las dos secciones, y sin <iframe>, <source> ni estados ocultos (D-7)', () => {
    let html = ''
    expect(() => {
      html = renderToString(<App />)
    }).not.toThrow()
    expect(html).toContain(`id="${sections.comoVotar.id}"`)
    expect(html).toContain(`id="${sections.prensa.id}"`)
    expect(html).not.toMatch(/<iframe/i)
    // Ningún video con fuente en el HTML inicial (el <source> del <picture> del logo no cuenta). Desde la Fase 7,
    // el <video> de la intro va antes que el logo: se busca el <source> DENTRO de cada <video>.
    expect(html).not.toMatch(/<video\b[^>]*>(?:(?!<\/video>)[\s\S])*<source/i)
    expect(html).not.toMatch(/<video\b[^>]*\ssrc=/i)
    expect(html).not.toMatch(/\.mp4/)
    expect(html).not.toMatch(/\bopacity-0\b|\binvisible\b|visibility\s*:\s*hidden/)
    expect(html).not.toMatch(/opacity\s*:\s*0(?![.\d])/)
  })
})

describe('Contenido de la Fase 4 (src/content/)', () => {
  it('fechas AAAA-MM-DD válidas, ids únicos y videos de YouTube con id válido o null', () => {
    const ids = new Set<string>()
    for (const item of prensa.items) {
      expect(() => formatIsoDate(item.date)).not.toThrow()
      expect(ids.has(item.id)).toBe(false)
      ids.add(item.id)
      if (item.kind === 'youtube' && item.videoId !== null) {
        expect(item.videoId).toMatch(YOUTUBE_ID_PATTERN)
      }
      if (item.kind !== 'youtube' && item.url !== null) {
        expect(item.url).toMatch(/^https:\/\//)
      }
      // 03 (C-8): Facebook no ofrece miniatura pública; con la publicación publicada, la imagen propia es
      // obligatoria. El tipo también lo exige (ver la prueba siguiente).
      if (item.kind === 'facebook' && item.url !== null) {
        expect(item.image, item.id).not.toBeNull()
      }
    }
  })

  it('tipos: una nota de Facebook con URL y sin imagen no compila (C-8)', () => {
    const base = {
      id: 'x',
      date: '2026-01-21',
      title: 't',
      summary: 's',
      kind: 'facebook',
    } as const
    const image = { src: 'img/x.webp', width: 1280, height: 720, alt: 'x' }
    const ok: FacebookPressItem[] = [
      { ...base, url: null, image: null },
      { ...base, url: null, image },
      { ...base, url: 'https://www.facebook.com/x', image },
    ]
    // @ts-expect-error -- con URL, la imagen propia es obligatoria.
    const missing: FacebookPressItem = { ...base, url: 'https://www.facebook.com/x', image: null }
    expect([...ok, missing]).toHaveLength(4)
  })

  it('formatIsoDate: «21 ene 2026», sin depender de la zona horaria; rechaza fechas mal escritas', () => {
    expect(formatIsoDate('2026-01-21')).toBe('21 ene 2026')
    expect(formatIsoDate('2025-12-08')).toBe('8 dic 2025')
    for (const bad of ['2026-1-21', '21/01/2026', '2026-13-01', '2026-00-10', '2026-01-00']) {
      expect(() => formatIsoDate(bad), bad).toThrow()
    }
  })
})

describe('Pendientes (I-14) en las secciones de la Fase 4', () => {
  it('producción: sin teléfono (video null), sin enlaces ni botones de reproducir, sin «Pendiente»', () => {
    vi.stubEnv('DEV', false)
    const { container } = render(<App />)
    const votar = sectionOf(container, sections.comoVotar.id)
    const noticias = sectionOf(container, sections.prensa.id)
    expect(comoVotar.video).toBeNull()
    expect(votar.querySelector('[data-phone], video')).toBeNull()
    expect(votar.textContent).not.toContain(ui.pending)
    expect(noticias.textContent).not.toContain(ui.pending)
    expect(noticias.querySelector('a, [role="link"], [title]')).toBeNull()
    expect(within(noticias).queryByRole('button', { name: new RegExp(ui.playVideo) })).toBeNull()
  })

  it('desarrollo: el teléfono muestra «Pendiente»; enlaces y videos de prensa, desactivados', () => {
    vi.stubEnv('DEV', true)
    const { container } = render(<App />)
    const votar = sectionOf(container, sections.comoVotar.id)
    const phone = votar.querySelector('[data-phone]') as HTMLElement
    expect(
      within(phone).getByRole('img', { name: new RegExp(comoVotar.videoTitle) }),
    ).toBeInTheDocument()
    expect(phone.textContent).toContain(ui.pending)
    expect(phone.querySelector('video')).toBeNull()

    const noticias = sectionOf(container, sections.prensa.id)
    const links = noticias.querySelectorAll('[role="link"][aria-disabled="true"]')
    expect(links).toHaveLength(prensa.items.filter((item) => item.kind !== 'youtube').length)
    for (const link of links) expect(link).toHaveAttribute('title', ui.pending)
    const videos = within(noticias).getAllByRole('button', { name: new RegExp(`^${ui.pending}`) })
    expect(videos).toHaveLength(prensa.items.filter((item) => item.kind === 'youtube').length)
    for (const button of videos) expect(button).toBeDisabled()
    expect(noticias.querySelector('iframe, a[href]')).toBeNull()
  })

  it('una tarjeta sin video en el sitio (Facebook, nota) no muestra ▶ ni «Video próximamente» (C-8)', () => {
    for (const dev of [true, false]) {
      vi.stubEnv('DEV', dev)
      const { container, unmount } = render(<App />)
      const cards = container.querySelectorAll(
        `#${sections.prensa.id} article:not([data-press-kind="youtube"])`,
      )
      expect(cards.length).toBe(prensa.items.filter((item) => item.kind !== 'youtube').length)
      for (const card of cards) {
        expect(card.textContent).not.toContain(ui.videoComingSoon)
        expect(card.querySelector('[role="img"]')?.getAttribute('aria-label')).toContain(
          ui.imageComingSoon,
        )
      }
      unmount()
    }
  })
})

/** ResizeObserver controlable (jsdom no lo trae): el carrusel mide cuántas tarjetas caben. */
const resizeCallbacks: ResizeObserverCallback[] = []
class ControlledResizeObserver {
  constructor(callback: ResizeObserverCallback) {
    resizeCallbacks.push(callback)
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

/**
 * Maqueta el riel como en el navegador: `perView` tarjetas de 320 px + 20 px de hueco caben en el riel.
 * Luego avisa a los ResizeObserver, como al montar o cambiar el ancho.
 */
function layOut(track: HTMLElement, perView: number) {
  const step = 340
  const count = track.children.length
  Object.defineProperty(track, 'clientWidth', { configurable: true, value: perView * step - 20 })
  Object.defineProperty(track, 'scrollWidth', { configurable: true, value: count * step - 20 })
  Object.defineProperty(track, 'scrollLeft', { configurable: true, writable: true, value: 0 })
  ;[...track.children].forEach((child, index) => {
    child.getBoundingClientRect = () => ({ left: index * step, width: 320 }) as DOMRect
  })
  act(() => {
    for (const callback of resizeCallbacks) callback([], {} as ResizeObserver)
  })
}

const NEWS = ['a', 'b', 'c', 'd'].map((key) => ({
  key,
  label: `Nota ${key}`,
  content: <article>{key}</article>,
}))

describe('Carrusel de noticias (variante cards)', () => {
  const originalResizeObserver = window.ResizeObserver

  beforeEach(() => {
    resizeCallbacks.length = 0
    window.ResizeObserver = ControlledResizeObserver as unknown as typeof ResizeObserver
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    window.ResizeObserver = originalResizeObserver
    vi.useRealTimers()
  })

  function renderNews() {
    render(
      <Carousel
        label="Noticias"
        slides={NEWS}
        variant="cards"
        previousLabel={ui.previousNews}
        nextLabel={ui.nextNews}
      />,
    )
    const root = screen.getByRole('region', { name: 'Noticias' })
    return {
      root,
      track: screen.getByRole('group', { name: ui.carouselSlides }),
      prev: screen.getByRole('button', { name: ui.previousNews }),
      next: screen.getByRole('button', { name: ui.nextNews }),
    }
  }

  it('1/2/3 por vista según el ancho (720 y 1080 px, como Gustavo) y todas las tarjetas visibles', () => {
    const { root, track } = renderNews()
    expect(root).toHaveAttribute('aria-roledescription', ui.carouselRole)
    expect(track).toHaveAttribute('tabindex', '0')
    const slides = [...track.children] as HTMLElement[]
    expect(slides).toHaveLength(4)
    for (const [index, slide] of slides.entries()) {
      expect(slide).toHaveAttribute('aria-roledescription', ui.slideRole)
      expect(slide).toHaveAttribute('aria-label', `${index + 1} ${ui.slideOf} 4`)
      expect(slide.className).toMatch(/(^|\s)w-full(\s|$)/)
      expect(slide.className).toContain('min-[720px]:w-[calc((100%_-_1.25rem)/2)]')
      expect(slide.className).toContain('min-[1080px]:w-[calc((100%_-_2.5rem)/3)]')
      expect(slide.className).not.toMatch(/\b(invisible|hidden|opacity-0)\b/)
    }
  })

  it('sin maquetar (servidor e hidratación): ‹ desactivado y › activo; sin pausa ni puntos', () => {
    const { prev, next } = renderNews()
    expect(prev).toBeDisabled()
    expect(next).toBeEnabled()
    expect(screen.queryByRole('button', { name: ui.pauseCarousel })).toBeNull()
    expect(screen.queryByRole('group', { name: ui.carouselPagination })).toBeNull()
  })

  it('3 por vista: › llega al final (1) y se desactiva; el foco pasa a ‹, que vuelve al principio', () => {
    const { track, prev, next } = renderNews()
    layOut(track, 3)
    expect(prev).toBeDisabled()
    expect(next).toBeEnabled()
    act(() => next.focus())
    act(() => next.click())
    expect(track.closest('[data-carousel-index]')).toHaveAttribute('data-carousel-index', '1')
    expect(next).toBeDisabled()
    expect(prev).toBeEnabled()
    expect(document.activeElement).toBe(prev)
    act(() => prev.click())
    expect(track.closest('[data-carousel-index]')).toHaveAttribute('data-carousel-index', '0')
    expect(prev).toBeDisabled()
    expect(document.activeElement).toBe(next)
  })

  it('1 por vista: llega hasta la última tarjeta (3) y no da la vuelta', () => {
    const { root, track, next } = renderNews()
    layOut(track, 1)
    for (let i = 0; i < 6; i += 1) fireEvent.click(next)
    expect(root).toHaveAttribute('data-carousel-index', '3')
    expect(next).toBeDisabled()
  })

  it('←/→ sin dar la vuelta, y el cambio del usuario se anuncia', () => {
    const { root, track } = renderNews()
    layOut(track, 2)
    act(() => track.focus())
    fireEvent.keyDown(track, { key: 'ArrowLeft' })
    expect(root).toHaveAttribute('data-carousel-index', '0')
    fireEvent.keyDown(track, { key: 'ArrowRight' })
    fireEvent.keyDown(track, { key: 'ArrowRight' })
    fireEvent.keyDown(track, { key: 'ArrowRight' })
    expect(root).toHaveAttribute('data-carousel-index', '2')
    const status = root.querySelector('[data-carousel-status]') as HTMLElement
    expect(status.textContent).toBe(`${ui.slideAnnouncement} 3 ${ui.slideOf} 4: Nota c`)
  })

  it('C-1 · → sobre «Noticias siguientes» que llega al final: el foco pasa a ‹ (misma ruta que el clic)', () => {
    const { root, track, prev, next } = renderNews()
    layOut(track, 3)
    act(() => next.focus())
    fireEvent.keyDown(next, { key: 'ArrowRight' })
    expect(root).toHaveAttribute('data-carousel-index', '1')
    expect(next).toBeDisabled()
    expect(document.activeElement).toBe(prev)
    // Más → con el foco en ‹ (ya al final): nada cambia y el foco no se pierde.
    fireEvent.keyDown(prev, { key: 'ArrowRight' })
    expect(root).toHaveAttribute('data-carousel-index', '1')
    expect(document.activeElement).toBe(prev)
    // ← sobre ‹ hasta el principio: el foco vuelve a ›.
    fireEvent.keyDown(prev, { key: 'ArrowLeft' })
    expect(root).toHaveAttribute('data-carousel-index', '0')
    expect(prev).toBeDisabled()
    expect(document.activeElement).toBe(next)
  })

  it('C-1 · 1 por vista: → repetido sobre › recorre las 4 tarjetas y deja el foco en ‹', () => {
    const { root, track, prev, next } = renderNews()
    layOut(track, 1)
    act(() => next.focus())
    for (let i = 0; i < 3; i += 1)
      fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowRight' })
    expect(root).toHaveAttribute('data-carousel-index', '3')
    expect(document.activeElement).toBe(prev)
  })

  it('C-2 · ←/→ con el foco en un enlace de una tarjeta: el foco pasa al riel (no queda fuera de la vista)', () => {
    render(
      <Carousel
        label="Noticias"
        slides={NEWS.map((slide) => ({
          ...slide,
          content: (
            <article>
              <a href={`#${slide.key}`}>Leer {slide.key}</a>
            </article>
          ),
        }))}
        variant="cards"
        previousLabel={ui.previousNews}
        nextLabel={ui.nextNews}
      />,
    )
    const root = screen.getByRole('region', { name: 'Noticias' })
    const track = screen.getByRole('group', { name: ui.carouselSlides })
    layOut(track, 1)
    const link = screen.getByRole('link', { name: 'Leer a' })
    act(() => link.focus())
    const focus = vi.spyOn(track, 'focus')
    fireEvent.keyDown(link, { key: 'ArrowRight' })
    expect(root).toHaveAttribute('data-carousel-index', '1')
    expect(document.activeElement).toBe(track)
    // Sin saltar: el riel ya está a la vista y el desplazamiento lo hace el carrusel.
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
    const status = root.querySelector('[data-carousel-status]') as HTMLElement
    expect(status.textContent).toBe(`${ui.slideAnnouncement} 2 ${ui.slideOf} 4: Nota b`)
    // Con el foco ya en el riel, →/← siguen funcionando.
    fireEvent.keyDown(track, { key: 'ArrowLeft' })
    expect(root).toHaveAttribute('data-carousel-index', '0')
    expect(document.activeElement).toBe(track)
  })

  it('C-2 · también en Quién soy (slideshow): el foco de un enlace de la diapositiva pasa al riel', () => {
    render(
      <Carousel
        label="Galería"
        slides={NEWS.map((slide) => ({
          ...slide,
          content: <a href={`#${slide.key}`}>Ver {slide.key}</a>,
        }))}
      />,
    )
    const root = screen.getByRole('region', { name: 'Galería' })
    const track = screen.getByRole('group', { name: ui.carouselSlides })
    const link = screen.getByRole('link', { name: 'Ver a' })
    act(() => link.focus())
    fireEvent.keyDown(link, { key: 'ArrowLeft' })
    expect(root).toHaveAttribute('data-carousel-index', '3')
    expect(document.activeElement).toBe(track)
  })

  it('al ensancharse (de 1 a 3 por vista) el índice se ajusta al nuevo máximo', () => {
    const { root, track, next } = renderNews()
    layOut(track, 1)
    for (let i = 0; i < 3; i += 1) fireEvent.click(next)
    expect(root).toHaveAttribute('data-carousel-index', '3')
    layOut(track, 3)
    expect(root).toHaveAttribute('data-carousel-index', '1')
    expect(next).toBeDisabled()
  })

  it('no avanza solo', () => {
    const { root, track } = renderNews()
    layOut(track, 1)
    act(() => {
      vi.advanceTimersByTime(CAROUSEL_INTERVAL_MS * 3)
    })
    expect(root).toHaveAttribute('data-carousel-index', '0')
  })
})

describe('P-5 · controles que solo funcionan con JS', () => {
  it('flechas, pausa y puntos (Quién soy y Sala de prensa) llevan data-requires-js', () => {
    render(<App />)
    const names = [
      ui.previousSlide,
      ui.nextSlide,
      ui.pauseCarousel,
      `${ui.goToSlide} 1`,
      ui.previousNews,
      ui.nextNews,
    ]
    for (const name of names) {
      const button = screen.getByRole('button', { name })
      expect(button.closest('[data-requires-js]'), name).not.toBeNull()
    }
  })

  it('src/index.css los oculta sin la clase `js` (sin JS o si la red de seguridad la quita)', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
    // Fuera de @layer (para ganar a `grid`/`flex`) y con `display: none`.
    const rule = /^html:not\(\.js\) \[data-requires-js\] \{\s*display: none;\s*\}/m
    expect(css).toMatch(rule)
    // Profundidad de llaves 0 en la posición de la regla: no está dentro de ningún @layer ni @media.
    const before = css.slice(0, css.search(rule)).replace(/\/\*[\s\S]*?\*\//g, '')
    const depth = (before.match(/\{/g) ?? []).length - (before.match(/\}/g) ?? []).length
    expect(depth, 'la regla no puede quedar dentro de una capa').toBe(0)
  })

  it('C-7 · sin JS, los rieles muestran su barra de desplazamiento (se llega a todas las tarjetas)', () => {
    render(<App />)
    const tracks = screen.getAllByRole('group', { name: ui.carouselSlides })
    expect(tracks).toHaveLength(2)
    for (const track of tracks) {
      expect(track).toHaveAttribute('data-carousel-track')
      // Con JS la barra se oculta con utilidades (capa `utilities`).
      expect(track.className).toContain('[scrollbar-width:none]')
    }
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
    const rule = /^html:not\(\.js\) \[data-carousel-track\] \{([^}]*)\}/m
    const body = rule.exec(css)?.[1] ?? ''
    expect(body).toMatch(/scrollbar-width:\s*thin;/)
    const webkit = /^html:not\(\.js\) \[data-carousel-track\]::-webkit-scrollbar \{([^}]*)\}/m
    expect(webkit.exec(css)?.[1] ?? '').toMatch(/display:\s*block;/)
    const before = css.slice(0, css.search(rule)).replace(/\/\*[\s\S]*?\*\//g, '')
    const depth = (before.match(/\{/g) ?? []).length - (before.match(/\}/g) ?? []).length
    expect(depth, 'fuera de las capas, para ganar a las utilidades').toBe(0)
  })
})
