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

/**
 * - `slideshow` (Quién soy): una diapositiva por vista, circular, autoavance de 7 s con pausa y puntos.
 * - `cards` (Sala de prensa): 1, 2 o 3 tarjetas por vista (por debajo de 720 px, de 720 a 1079 px y desde
 *   1080 px, como Gustavo `index.html:622`), sin bucle (‹ › desactivados en los extremos), sin autoavance
 *   ni puntos, como el `initNewsCarousel` de Gustavo (`index.html:607-657`).
 */
export type CarouselVariant = 'slideshow' | 'cards'

interface CarouselProps {
  /** Nombre accesible del carrusel. */
  label: string
  slides: readonly CarouselSlideItem[]
  interval?: number
  variant?: CarouselVariant
  /** Nombres accesibles de las flechas (por defecto, «Diapositiva anterior/siguiente»). */
  previousLabel?: string
  nextLabel?: string
}

/** Quién controla la reproducción: `auto` (avanza salvo con reduced-motion) o la elección del usuario. */
type PlayState = 'auto' | 'playing' | 'paused'

/**
 * Desplazamiento programático que deja de moverse sin llegar a su destino: tras este tiempo sin eventos
 * `scroll`, se da por terminado **sin** recalcular el índice. El scroll suave puede quedarse quieto más de
 * 250 ms entre dos fotogramas al empezar (medido: 220–250 ms en escritorio; más en un móvil modesto), así
 * que ni ese hueco ni un `scrollend` antes de llegar cuentan como el final (C-1 del centinela de la Fase 6).
 */
export const SCROLL_STALL_MS = 1000

/** Tolerancia (px) para dar por alcanzada la posición de destino (subpíxeles y redondeos de scroll-snap). */
const SCROLL_REACHED_PX = 2

interface ScrollTarget {
  readonly index: number
  readonly left: number
}

const wrap = (index: number, count: number) => ((index % count) + count) % count
const clamp = (index: number, max: number) => Math.min(Math.max(index, 0), max)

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

/**
 * Distancia (px) entre el inicio de dos diapositivas seguidas: el ancho de una diapositiva más el hueco. Con
 * una por vista es el ancho del riel. `0` si todavía no hay maquetación (servidor, jsdom).
 */
function slideStep(track: HTMLElement): number {
  const [first, second] = track.children
  if (first && second) {
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left
    if (step > 0) return step
  }
  return track.clientWidth
}

/**
 * Microinteracciones de 200 ms (`transition-ui`: color, fondo y borde, nunca el anillo de foco; P-4).
 * - Sobre oscuro (Quién soy): blanco, con hover `gold`; anillo `gold` (`surface-dark`).
 * - Sobre claro (Sala de prensa): `ggr-900` con icono blanco (10,8:1), hover `ggr-950`; anillo `ggr-900`.
 *   Desactivado (extremos): atenuado; `disabled` nativo, así que tampoco recibe el foco.
 */
// Flechas de la variante de diapositivas: en px por debajo de `md` (botón de 36 px a 8 px del borde, icono de
// 20 px). Son iconos, no texto (WCAG 1.4.4 no exige que crezcan); en rem, con el texto al 200 % ocupaban
// 16–88 px desde el borde y tapaban el rótulo del marcador, que deja 48 px fijos (C-7 del centinela de la Fase 7).
const CONTROL =
  'grid size-[36px] place-items-center rounded-full border border-white/50 bg-ggr-950/70 md:size-11 text-white backdrop-blur-sm transition-ui duration-200 ease-out hover:border-gold hover:bg-ggr-950/90 hover:text-gold'
const CARD_CONTROL =
  'grid size-11 place-items-center rounded-full bg-ggr-900 text-white shadow-[0_10px_24px_-12px_color-mix(in_oklab,var(--color-black)_45%,transparent)] transition-ui duration-200 ease-out hover:bg-ggr-950 disabled:cursor-not-allowed disabled:bg-ggr-900/35 disabled:shadow-none'

/** 1/2/3 por vista con huecos de 1,25 rem (`gap-5`, 20 px como Gustavo). Clases completas para Tailwind. */
const CARD_SLIDE =
  'w-full shrink-0 snap-start min-[720px]:w-[calc((100%_-_1.25rem)/2)] min-[1080px]:w-[calc((100%_-_2.5rem)/3)]'

/**
 * Carrusel propio y ligero (03-secciones, «Carrusel Quién soy» y «Sala de prensa»; Gustavo
 * `index.html:526-657`), con el patrón «Carousel» de WAI-ARIA APG:
 * - riel horizontal con scroll-snap: todas las diapositivas se renderizan visibles (nada oculto, D-7) y se
 *   puede deslizar con el dedo; el índice activo sigue al desplazamiento;
 * - `slideshow`: autoavance cada 7 s (circular). Se pausa con el **botón de pausa/reproducción** (siempre
 *   visible con JS, WCAG 2.2.2), con el ratón encima, con el foco de teclado dentro, con la pestaña oculta y
 *   fuera de pantalla. Con reduced-motion no avanza solo (el usuario puede reproducirlo con el botón);
 * - `cards`: sin autoavance; el índice es el de la primera tarjeta visible y llega como mucho a
 *   «total − tarjetas por vista», que se mide en el navegador (ResizeObserver) porque depende del ancho;
 * - flechas ‹ ›, puntos con `aria-current` (`slideshow`) y `←`/`→` con el foco dentro;
 * - `aria-roledescription` "carrusel"/"diapositiva" y etiquetas "N de M";
 * - anuncio para lectores de pantalla (`aria-live="polite"`, texto que cambia): solo cuando el cambio lo
 *   provoca el usuario (flechas, puntos, teclado o deslizar). El autoavance no anuncia, para no repetir un
 *   aviso cada 7 s mientras se lee otra parte de la página (APG: la región viva va desactivada mientras
 *   rota). Al autoavanzar se vacía el anuncio, para que el siguiente cambio del usuario se lea siempre;
 * - sin JS no hay controles (`data-requires-js`, P-5): no funcionarían. Las diapositivas siguen visibles y el
 *   riel (`data-carousel-track`) muestra su barra de desplazamiento (src/index.css, C-7 de la Fase 4), para
 *   llegar con el ratón a las que no caben.
 *
 * Seguro en el servidor: el primer render no lee nada del navegador (I-12).
 */
export function Carousel({
  label,
  slides,
  interval = CAROUSEL_INTERVAL_MS,
  variant = 'slideshow',
  previousLabel = ui.previousSlide,
  nextLabel = ui.nextSlide,
}: CarouselProps) {
  const count = slides.length
  const cards = variant === 'cards'
  const loop = !cards
  const rootRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const prevRef = useRef<HTMLButtonElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  /**
   * Desplazamiento programático en curso (flechas, puntos, teclado o autoavance): el índice pedido y la
   * posición del riel a la que va. Se fija al empezar y, mientras dura, el scroll **no** recalcula el índice.
   */
  const scrollTargetRef = useRef<ScrollTarget | null>(null)
  const [index, setIndex] = useState(0)
  /**
   * Último índice al que se puede llegar. `slideshow`: la última diapositiva. `cards`: hasta medir, también
   * (servidor e hidratación: ‹ desactivado y › activo); luego, «total − tarjetas por vista».
   */
  const [maxIndex, setMaxIndex] = useState(Math.max(0, count - 1))
  const [playState, setPlayState] = useState<PlayState>('auto')
  const [hovered, setHovered] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  /** Índice ya pintado: el seguimiento del scroll lo compara para saber si el usuario cambió de diapositiva. */
  const indexRef = useRef(0)
  const reducedMotion = usePrefersReducedMotion()
  const pageVisible = usePageVisible()
  const inView = useInView(rootRef)

  const autoplay = !cards
  const playing = autoplay && (playState === 'playing' || (playState === 'auto' && !reducedMotion))
  const advancing = playing && !hovered && !focusWithin && pageVisible && inView && count > 1
  const atStart = !loop && index <= 0
  const atEnd = !loop && index >= maxIndex

  /** Índice válido: circular en `slideshow`, limitado a [0, maxIndex] en `cards`. */
  const normalize = useCallback(
    (next: number) => (loop ? wrap(next, count) : clamp(next, maxIndex)),
    [loop, count, maxIndex],
  )

  /** Cambio pedido por el usuario: se anuncia. */
  const goTo = useCallback(
    (next: number) => {
      const target = normalize(next)
      if (!loop && target === indexRef.current) return
      setIndex(target)
      const label = slides[target]?.label
      setAnnouncement(
        `${ui.slideAnnouncement} ${target + 1} ${ui.slideOf} ${count}${label ? `: ${label}` : ''}`,
      )
    },
    [normalize, loop, count, slides],
  )

  /** Flecha que debe recibir el foco cuando se pinte el nuevo índice (ver `step`). */
  const focusAfterRef = useRef<HTMLButtonElement | null>(null)

  /**
   * Flechas y `←`/`→` (la misma ruta). En `cards`, la flecha que llega a un extremo queda desactivada
   * (`disabled` la saca del orden de foco): si tenía el foco, este pasa a la flecha contraria en cuanto se
   * pinta el cambio (antes estaría desactivada si venía del extremo opuesto), para no perderlo.
   */
  const step = useCallback(
    (delta: number) => {
      const target = normalize(index + delta)
      // Ya en el extremo, `goTo` no hace nada, y la flecha de ese lado está desactivada (no puede tener el
      // foco): no queda ningún traspaso de foco pendiente.
      goTo(target)
      if (loop) return
      const leaving = delta > 0 ? nextRef.current : prevRef.current
      const reachesEdge = delta > 0 ? target >= maxIndex : target <= 0
      if (reachesEdge && leaving && document.activeElement === leaving) {
        focusAfterRef.current = delta > 0 ? prevRef.current : nextRef.current
      }
    },
    [normalize, index, loop, goTo, maxIndex],
  )

  useEffect(() => {
    indexRef.current = index
    const pending = focusAfterRef.current
    focusAfterRef.current = null
    pending?.focus()
  }, [index])

  // `cards`: cuántas tarjetas caben (1, 2 o 3 según el ancho) fija el último índice. Se mide al montar y con
  // cada cambio de tamaño del riel (ResizeObserver, 05 regla 10). Sin maquetación (jsdom) no se toca.
  useEffect(() => {
    const track = trackRef.current
    if (!cards || !track) return undefined
    const measure = () => {
      const distance = slideStep(track)
      if (distance <= 0 || !track.clientWidth) return
      const last = Math.max(0, Math.round((track.scrollWidth - track.clientWidth) / distance))
      setMaxIndex(last)
      setIndex((current) => Math.min(current, last))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    return () => observer.disconnect()
  }, [cards, count])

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
    const distance = slideStep(track)
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth)
    const left = cards ? Math.min(index * distance, maxScroll) : index * distance
    // Ya en su sitio no hay nada que hacer, salvo que siga en curso un desplazamiento hacia otra diapositiva
    // (el usuario volvió antes de que se moviera): entonces se pide este destino, que cancela el anterior.
    if (Math.abs(track.scrollLeft - left) < SCROLL_REACHED_PX && !scrollTargetRef.current) return
    scrollTargetRef.current = { index, left }
    const smooth = !window.matchMedia(REDUCED_MOTION_QUERY).matches
    if (typeof track.scrollTo === 'function') {
      track.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' })
    } else {
      track.scrollLeft = left
    }
  }, [index, cards])

  // El índice sigue al riel cuando lo desliza el usuario (listener pasivo y limitado con rAF, 05 regla 10).
  // Un desplazamiento programático no cambia el índice, ni a mitad ni al terminar: el índice ya es el pedido
  // desde que empezó (C-1 del centinela de la Fase 6). Termina cuando
  // - el riel llega a la posición de destino (en cualquier evento `scroll` o en `scrollend`);
  // - el usuario lo interrumpe (`pointerdown` o `wheel`): desde ahí, el índice vuelve a seguir al riel;
  // - o se queda quieto `SCROLL_STALL_MS` sin llegar (respaldo, también sin `scrollend` nativo).
  // Un `scrollend` antes de llegar no lo termina: el scroll suave puede pararse un momento y seguir.
  useEffect(() => {
    const track = trackRef.current
    if (!track) return undefined
    let frame = 0
    let stall = 0
    const current = () => normalize(Math.round(track.scrollLeft / Math.max(1, slideStep(track))))
    /** Fuera de un desplazamiento programático, un índice distinto solo puede venir del usuario. */
    const follow = () => {
      const next = current()
      if (next !== indexRef.current) goTo(next)
    }
    const reached = (target: ScrollTarget) =>
      Math.abs(track.scrollLeft - target.left) < SCROLL_REACHED_PX
    const endProgrammatic = () => {
      window.clearTimeout(stall)
      scrollTargetRef.current = null
    }
    const sync = () => {
      frame = 0
      if (scrollTargetRef.current === null) follow()
    }
    const onScroll = () => {
      const target = scrollTargetRef.current
      if (target === null) {
        if (!frame) frame = window.requestAnimationFrame(sync)
      } else if (reached(target)) {
        endProgrammatic()
      } else {
        window.clearTimeout(stall)
        stall = window.setTimeout(endProgrammatic, SCROLL_STALL_MS)
      }
    }
    const onScrollEnd = () => {
      const target = scrollTargetRef.current
      if (target === null) follow()
      else if (reached(target)) endProgrammatic()
    }
    track.addEventListener('scroll', onScroll, { passive: true })
    track.addEventListener('scrollend', onScrollEnd)
    track.addEventListener('pointerdown', endProgrammatic, { passive: true })
    track.addEventListener('wheel', endProgrammatic, { passive: true })
    return () => {
      track.removeEventListener('scroll', onScroll)
      track.removeEventListener('scrollend', onScrollEnd)
      track.removeEventListener('pointerdown', endProgrammatic)
      track.removeEventListener('wheel', endProgrammatic)
      if (frame) window.cancelAnimationFrame(frame)
      window.clearTimeout(stall)
    }
  }, [normalize, goTo])

  // ←/→ con el foco dentro del carrusel (en el riel, en sus botones o en el contenido de una diapositiva),
  // como Gustavo (`index.html:592-601`). Se escucha en el contenedor, que delega las teclas de sus hijos.
  // - Misma ruta que las flechas (`step`): si la flecha enfocada se desactiva, el foco pasa a la otra.
  // - Con el foco en un enlace o un botón de una diapositiva, desplazar el riel lo dejaría fuera de la vista
  //   (WCAG 2.4.11). Antes de desplazar, el foco pasa al riel: es el elemento enfocable del propio carrusel
  //   (región desplazable con nombre, «Diapositivas»), sigue a la vista con su anillo y la región viva anuncia
  //   la diapositiva nueva. Así `←`/`→` hacen lo mismo en todo el carrusel, como dice 03, y el foco nunca sale
  //   del widget (APG: el foco solo se mueve como respuesta a una acción del usuario y dentro del componente).
  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const delta = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      if (!delta) return
      event.preventDefault()
      const track = trackRef.current
      const target = event.target
      if (track && target instanceof Node && target !== track && track.contains(target)) {
        track.focus({ preventScroll: true })
      }
      step(delta)
    }
    root.addEventListener('keydown', onKeyDown)
    return () => root.removeEventListener('keydown', onKeyDown)
  }, [step])

  const onPointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    // Solo el ratón: en pantallas táctiles, un toque no debe dejar el carrusel pausado para siempre.
    if (event.pointerType === 'mouse') setHovered(true)
  }

  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusWithin(false)
  }

  const slideNodes = slides.map((slide, slideIndex) => (
    <div
      key={slide.key}
      role="group"
      aria-roledescription={ui.slideRole}
      aria-label={`${slideIndex + 1} ${ui.slideOf} ${count}`}
      aria-current={slideIndex === index ? 'true' : undefined}
      className={cards ? CARD_SLIDE : 'w-full shrink-0 snap-start snap-always'}
    >
      {slide.content}
    </div>
  ))

  const status = (
    <p className="sr-only" aria-live="polite" aria-atomic="true" data-carousel-status="">
      {announcement}
    </p>
  )

  if (cards) {
    return (
      <div
        ref={rootRef}
        role="region"
        aria-roledescription={ui.carouselRole}
        aria-label={label}
        data-carousel-index={index}
        data-carousel-variant={variant}
      >
        {/* `p-2 -m-2`: deja ver la sombra y el anillo de foco de las tarjetas, que el riel recortaría. */}
        <div
          ref={trackRef}
          role="group"
          tabIndex={KEYBOARD_FOCUSABLE}
          aria-label={ui.carouselSlides}
          data-carousel-track=""
          className="-m-2 flex snap-x snap-mandatory scroll-px-2 gap-5 overflow-x-auto overscroll-x-contain rounded-2xl p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {slideNodes}
        </div>

        {status}

        <div data-requires-js="" className="mt-8 flex items-center justify-center gap-4">
          <button
            ref={prevRef}
            type="button"
            onClick={() => step(-1)}
            disabled={atStart}
            aria-label={previousLabel}
            className={CARD_CONTROL}
          >
            <ChevronIcon direction="left" className="size-5" />
          </button>
          <button
            ref={nextRef}
            type="button"
            onClick={() => step(1)}
            disabled={atEnd}
            aria-label={nextLabel}
            className={CARD_CONTROL}
          >
            <ChevronIcon direction="right" className="size-5" />
          </button>
        </div>
      </div>
    )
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
      data-carousel-variant={variant}
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-ggr-900 shadow-[0_24px_60px_-20px_color-mix(in_oklab,var(--color-black)_60%,transparent)]">
        <div
          ref={trackRef}
          role="group"
          tabIndex={KEYBOARD_FOCUSABLE}
          aria-label={ui.carouselSlides}
          data-carousel-track=""
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {slideNodes}
        </div>

        <button
          type="button"
          onClick={() => step(-1)}
          aria-label={previousLabel}
          data-requires-js=""
          className={`${CONTROL} absolute top-1/2 left-[8px] -translate-y-1/2 md:left-4`}
        >
          <ChevronIcon direction="left" className="size-[20px] md:size-5" />
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label={nextLabel}
          data-requires-js=""
          className={`${CONTROL} absolute top-1/2 right-[8px] -translate-y-1/2 md:right-4`}
        >
          <ChevronIcon direction="right" className="size-[20px] md:size-5" />
        </button>
      </div>

      {status}

      <div data-requires-js="" className="mt-5 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setPlayState(playing ? 'paused' : 'playing')}
          aria-label={playing ? ui.pauseCarousel : ui.playCarousel}
          className="grid size-11 place-items-center rounded-full border border-white/40 text-white transition-ui duration-200 ease-out hover:border-gold hover:text-gold"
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
