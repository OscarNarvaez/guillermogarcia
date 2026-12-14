import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { ChevronIcon, PauseIcon, PlayIcon } from '@/components/ui/icons'
import { ui } from '@/content/ui'
import { useInView } from '@/hooks/useInView'
import { REDUCED_MOTION_QUERY, usePrefersReducedMotion } from '@/hooks/useMediaQuery'
import { usePageVisible } from '@/hooks/usePageVisible'

/** Autoavance de Gustavo (`index.html:569-571`): 7 s por diapositiva. */
export const CAROUSEL_INTERVAL_MS = 7000

/**
 * El riel con scroll-snap es una región desplazable: debe poder recibir el foco con el teclado
 * (WCAG 2.1.1, axe `scrollable-region-focusable`), como el `.who-slider` de Gustavo (`tabindex="0"`).
 */
const KEYBOARD_FOCUSABLE = 0

export interface CarouselSlideItem {
  readonly key: string
  readonly content: ReactNode
  /** Rótulo breve que se añade al anuncio «Diapositiva N de M» (opcional). */
  readonly label?: string
}

interface CarouselProps {
  /** Nombre accesible del carrusel. */
  label: string
  slides: readonly CarouselSlideItem[]
  interval?: number
}

/** Quién controla la reproducción: `auto` (avanza salvo con reduced-motion) o la elección del usuario. */
type PlayState = 'auto' | 'playing' | 'paused'

const wrap = (index: number, count: number) => ((index % count) + count) % count

/**
 * El foco pausa el autoavance solo si es de teclado (`:focus-visible`, como el foco de SpotlightCard). Un
 * toque o un clic en una flecha también enfoca el botón, pero no debe dejar el carrusel parado mientras el
 * botón sigue diciendo «Pausar». Si el navegador no entiende `:focus-visible`, cuenta como teclado.
 */
function isKeyboardFocus(target: EventTarget) {
  if (!(target instanceof Element)) return false
  try {
    return target.matches(':focus-visible')
  } catch {
    return true
  }
}

const CONTROL =
  'grid size-9 place-items-center rounded-full border border-white/50 bg-ggr-950/70 md:size-11 text-white backdrop-blur-sm transition-colors duration-200 ease-out hover:border-gold hover:bg-ggr-950/90 hover:text-gold'

/**
 * Carrusel propio y ligero (03-secciones, «Carrusel Quién soy»; Gustavo `index.html:526-605`), con el patrón
 * «Carousel» de WAI-ARIA APG:
 * - riel horizontal con scroll-snap: todas las diapositivas se renderizan visibles (nada oculto, D-7) y se
 *   puede deslizar con el dedo; el índice activo sigue al desplazamiento;
 * - autoavance cada 7 s (circular). Se pausa con el **botón de pausa/reproducción** (siempre visible,
 *   WCAG 2.2.2), con el ratón encima, con el foco dentro, con la pestaña oculta y fuera de pantalla.
 *   Con reduced-motion no avanza solo (el usuario puede reproducirlo a propósito con el botón);
 * - flechas ‹ ›, puntos con `aria-current` y `←`/`→` con el foco dentro;
 * - `aria-roledescription` "carrusel"/"diapositiva" y etiquetas "N de M";
 * - anuncio para lectores de pantalla (`aria-live="polite"`, texto que cambia): solo cuando el cambio lo
 *   provoca el usuario (flechas, puntos, teclado o deslizar). El autoavance no anuncia, para no repetir un
 *   aviso cada 7 s mientras se lee otra parte de la página (APG: la región viva va desactivada mientras
 *   rota). Al autoavanzar se vacía el anuncio, para que el siguiente cambio del usuario se lea siempre.
 *
 * Seguro en el servidor: el primer render no lee nada del navegador (I-12).
 */
export function Carousel({ label, slides, interval = CAROUSEL_INTERVAL_MS }: CarouselProps) {
  const count = slides.length
  const rootRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  /** Destino de un desplazamiento programático en curso (mientras dura, el scroll no cambia el índice). */
  const scrollTargetRef = useRef<number | null>(null)
  const [index, setIndex] = useState(0)
  const [playState, setPlayState] = useState<PlayState>('auto')
  const [hovered, setHovered] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  /** Índice ya pintado: el seguimiento del scroll lo compara para saber si el usuario cambió de diapositiva. */
  const indexRef = useRef(0)
  const reducedMotion = usePrefersReducedMotion()
  const pageVisible = usePageVisible()
  const inView = useInView(rootRef)

  const playing = playState === 'playing' || (playState === 'auto' && !reducedMotion)
  const advancing = playing && !hovered && !focusWithin && pageVisible && inView && count > 1

  /** Cambio pedido por el usuario: se anuncia. */
  const goTo = useCallback(
    (next: number) => {
      const target = wrap(next, count)
      setIndex(target)
      const label = slides[target]?.label
      setAnnouncement(
        `${ui.slideAnnouncement} ${target + 1} ${ui.slideOf} ${count}${label ? `: ${label}` : ''}`,
      )
    },
    [count, slides],
  )

  useEffect(() => {
    indexRef.current = index
  }, [index])

  // Autoavance (sin anuncio): cada cambio de diapositiva (o de condiciones) reinicia la cuenta, como
  // `restart()` de Gustavo.
  useEffect(() => {
    if (!advancing) return undefined
    const timer = window.setTimeout(() => {
      setIndex(wrap(index + 1, count))
      setAnnouncement('')
    }, interval)
    return () => window.clearTimeout(timer)
  }, [advancing, index, interval, count])

  // El riel sigue al índice (flechas, puntos, teclado y autoavance).
  useEffect(() => {
    const track = trackRef.current
    if (!track || !track.clientWidth) return
    const left = index * track.clientWidth
    if (Math.abs(track.scrollLeft - left) < 2) return
    scrollTargetRef.current = index
    const smooth = !window.matchMedia(REDUCED_MOTION_QUERY).matches
    if (typeof track.scrollTo === 'function') {
      track.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' })
    } else {
      track.scrollLeft = left
    }
  }, [index])

  // El índice sigue al riel cuando lo desliza el usuario (listener pasivo y limitado con rAF, 05 regla 10).
  useEffect(() => {
    const track = trackRef.current
    if (!track) return undefined
    let frame = 0
    let release = 0
    const current = () => wrap(Math.round(track.scrollLeft / Math.max(1, track.clientWidth)), count)
    /** Fuera de un desplazamiento programático, un índice distinto solo puede venir del usuario. */
    const follow = () => {
      const next = current()
      if (next !== indexRef.current) goTo(next)
    }
    const sync = () => {
      frame = 0
      const target = scrollTargetRef.current
      if (target !== null) {
        if (current() !== target) return
        scrollTargetRef.current = null
        return
      }
      follow()
    }
    const onScroll = () => {
      // Red de seguridad por si el navegador no emite `scrollend`.
      window.clearTimeout(release)
      release = window.setTimeout(onScrollEnd, 250)
      if (!frame) frame = window.requestAnimationFrame(sync)
    }
    const onScrollEnd = () => {
      scrollTargetRef.current = null
      follow()
    }
    const onUserScroll = () => {
      scrollTargetRef.current = null
    }
    track.addEventListener('scroll', onScroll, { passive: true })
    track.addEventListener('scrollend', onScrollEnd)
    track.addEventListener('pointerdown', onUserScroll, { passive: true })
    track.addEventListener('wheel', onUserScroll, { passive: true })
    return () => {
      track.removeEventListener('scroll', onScroll)
      track.removeEventListener('scrollend', onScrollEnd)
      track.removeEventListener('pointerdown', onUserScroll)
      track.removeEventListener('wheel', onUserScroll)
      if (frame) window.cancelAnimationFrame(frame)
      window.clearTimeout(release)
    }
  }, [count, goTo])

  // ←/→ con el foco dentro del carrusel (en el riel o en cualquiera de sus botones), como Gustavo
  // (`index.html:592-601`). Se escucha en el contenedor, que delega las teclas de sus hijos enfocables.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key === 'ArrowLeft') goTo(index - 1)
      else if (event.key === 'ArrowRight') goTo(index + 1)
      else return
      event.preventDefault()
    }
    root.addEventListener('keydown', onKeyDown)
    return () => root.removeEventListener('keydown', onKeyDown)
  }, [goTo, index])

  const onPointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    // Solo el ratón: en pantallas táctiles, un toque no debe dejar el carrusel pausado para siempre.
    if (event.pointerType === 'mouse') setHovered(true)
  }

  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusWithin(false)
  }

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription={ui.carouselRole}
      aria-label={label}
      onPointerEnter={onPointerEnter}
      onPointerLeave={() => setHovered(false)}
      onFocus={(event) => setFocusWithin(isKeyboardFocus(event.target))}
      onBlur={onBlur}
      data-carousel-index={index}
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-ggr-900 shadow-[0_24px_60px_-20px_color-mix(in_oklab,var(--color-black)_60%,transparent)]">
        <div
          ref={trackRef}
          role="group"
          tabIndex={KEYBOARD_FOCUSABLE}
          aria-label={ui.carouselSlides}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((slide, slideIndex) => (
            <div
              key={slide.key}
              role="group"
              aria-roledescription={ui.slideRole}
              aria-label={`${slideIndex + 1} ${ui.slideOf} ${count}`}
              aria-current={slideIndex === index ? 'true' : undefined}
              className="w-full shrink-0 snap-start snap-always"
            >
              {slide.content}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => goTo(index - 1)}
          aria-label={ui.previousSlide}
          className={`${CONTROL} absolute top-1/2 left-2 -translate-y-1/2 md:left-4`}
        >
          <ChevronIcon direction="left" className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => goTo(index + 1)}
          aria-label={ui.nextSlide}
          className={`${CONTROL} absolute top-1/2 right-2 -translate-y-1/2 md:right-4`}
        >
          <ChevronIcon direction="right" className="size-5" />
        </button>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true" data-carousel-status="">
        {announcement}
      </p>

      <div className="mt-5 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setPlayState(playing ? 'paused' : 'playing')}
          aria-label={playing ? ui.pauseCarousel : ui.playCarousel}
          className="grid size-11 place-items-center rounded-full border border-white/40 text-white transition-colors duration-200 ease-out hover:border-gold hover:text-gold"
        >
          {playing ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
        </button>
        <div role="group" aria-label={ui.carouselPagination} className="flex items-center gap-1">
          {slides.map((slide, slideIndex) => {
            const active = slideIndex === index
            return (
              <button
                key={slide.key}
                type="button"
                onClick={() => goTo(slideIndex)}
                aria-label={`${ui.goToSlide} ${slideIndex + 1}`}
                aria-current={active ? 'true' : undefined}
                className="group grid size-8 place-items-center rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2.5 rounded-full transition-[background-color,border-color] duration-200 ease-out ${
                    active
                      ? 'w-7 bg-gold'
                      : 'w-2.5 border border-white/70 bg-white/15 group-hover:bg-white/50'
                  }`}
                />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
