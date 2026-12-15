import { useEffect, useRef } from 'react'
import { intro } from '@/content/intro'
import { ui } from '@/content/ui'
import { publicAsset } from '@/lib/asset'
import {
  endIntro,
  INTRO_END_SLACK_MS,
  INTRO_LAYER_ID,
  INTRO_PLAYING_CLASS,
  INTRO_REQUEST_MARGIN_MS,
  INTRO_START_TIMEOUT_MS,
  INTRO_VIDEO_SECONDS,
  introPaintTime,
  isIntroActive,
  makeBackgroundInert,
  moveFocusToStart,
  onIntroGone,
  onIntroLeave,
  onIntroPaint,
  pickIntroSource,
} from '@/lib/intro'
import { prefersSaveData } from '@/lib/save-data'

/** Selector del logo del hero (el LCP), que queda por encima de la capa y no se mueve. */
export const HERO_LOGO_SELECTOR = '[data-hero-logo] img'

/**
 * Llama a `callback` cuando el logo del hero (LCP) ya está **pintado**: la página ya se pintó (`data-intro-paint`,
 * que el script en línea anota con Paint Timing), el logo está descargado (`load`) y decodificado (`decode()`), y
 * se ha presentado un fotograma más (doble `requestAnimationFrame`: el primero corre antes del pintado de ese
 * fotograma; el segundo, en el siguiente). Los fotogramas solos no bastan: en el primer arranque del navegador,
 * `requestAnimationFrame` corre segundos antes del primer pintado (medido: 1,6 s frente a 3,6 s). Así el video no le
 * quita ancho de banda ni empieza a configurarse (canal de medios, decodificador AV1) antes del primer pintado: con el
 * navegador recién abierto, hacerlo con el logo solo descargado lo retrasaba 0,12–0,6 s (C-2 del centinela de la
 * Fase 7; 05, «LCP con la intro»). Devuelve la función que cancela la espera.
 */
function whenLogoPainted(callback: () => void): () => void {
  const logo = document.querySelector<HTMLImageElement>(HERO_LOGO_SELECTOR)
  let cancelled = false
  let frame = 0
  const paint = () => {
    if (cancelled) return
    // Sin `decode()` (navegadores antiguos) o si falla, basta con los dos fotogramas.
    const decoded =
      typeof logo?.decode === 'function' ? logo.decode().catch(() => {}) : Promise.resolve()
    void decoded.then(() => {
      if (cancelled) return
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          frame = 0
          if (!cancelled) callback()
        })
      })
    })
  }
  const stopPaint = onIntroPaint(() => {
    if (!logo || logo.complete) paint()
    else {
      logo.addEventListener('load', paint, { once: true })
      logo.addEventListener('error', paint, { once: true })
    }
  })
  return () => {
    cancelled = true
    stopPaint()
    logo?.removeEventListener('load', paint)
    logo?.removeEventListener('error', paint)
    if (frame) cancelAnimationFrame(frame)
  }
}

/**
 * Pantalla de carga del volcán (decisión del cliente, 2026-12-14; 03-secciones, «Pantalla de carga (intro)»;
 * 04, excepción de la intro). Capa fija a pantalla completa, por encima de toda la página salvo el logo del
 * hero, que se ve desde el primer pintado en su sitio y no se mueve. Cuando la lava cubre la pantalla, la capa
 * se desvanece y aparece la página.
 *
 * - En el HTML siempre está, pero `display: none` salvo con la clase `intro` en `<html>`, que pone (o no) el
 *   script en línea de index.html antes del primer pintado. Sin JS no hay intro. El servidor y el primer render
 *   del cliente son idénticos (sin fuente de video: nada se descarga si no hay intro).
 * - Tras hidratar, si la intro está activa: vuelve inerte el resto de la página y espera a que el logo (LCP) esté
 *   pintado. Si para entonces queda menos de INTRO_REQUEST_MARGIN_MS hasta el plazo de arranque (contado desde
 *   el primer pintado), no pide el video y termina; si no, elige la fuente (vertical u horizontal; AV1 o H.264)
 *   y reproduce el video silenciado. Mientras, se ve el póster desenfocado; el video entra con un fundido corto.
 * - Termina al acabar el video, con «Saltar», si falla o si no arranca a tiempo (y, desde el script en línea,
 *   con cualquier tecla, clic, rueda o gesto). Al empezar el desvanecimiento restaura la página y deja el foco
 *   al inicio (el siguiente Tab lleva al SkipLink); al acabar, libera el video.
 */
export function VolcanoIntro() {
  const layerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const layer = layerRef.current
    const video = videoRef.current
    if (!layer || !video || !isIntroActive()) return
    // La misma lectura de `saveData` que el resto del sitio (C-9 de la Fase 6). El script en línea ya la
    // replica antes del primer pintado; esta comprobación garantiza que no diverjan.
    if (prefersSaveData()) {
      endIntro()
      return
    }

    const cleanups: (() => void)[] = []
    // StrictMode (`pnpm dev`) monta, limpia y vuelve a montar: lo que quede pendiente de un montaje ya limpiado
    // (el `play()` que se rechaza con AbortError al reasignar la fuente) no termina la intro (C-3).
    let disposed = false
    const restore = makeBackgroundInert(layer)
    cleanups.push(restore)

    const timers: number[] = []
    cleanups.push(() => {
      for (const timer of timers) window.clearTimeout(timer)
    })

    const onPlaying = () => {
      const { classList } = document.documentElement
      if (classList.contains(INTRO_PLAYING_CLASS)) return
      classList.add(INTRO_PLAYING_CLASS)
      // Respaldo de `ended` (video atascado a mitad): el video y una holgura, desde que empieza.
      timers.push(
        window.setTimeout(endIntro, Math.round(INTRO_VIDEO_SECONDS * 1000) + INTRO_END_SLACK_MS),
      )
    }
    video.addEventListener('playing', onPlaying)
    video.addEventListener('ended', endIntro)
    video.addEventListener('error', endIntro)
    cleanups.push(() => {
      video.removeEventListener('playing', onPlaying)
      video.removeEventListener('ended', endIntro)
      video.removeEventListener('error', endIntro)
    })

    cleanups.push(
      whenLogoPainted(() => {
        if (!isIntroActive()) return
        // Plazos desde el primer pintado, como los del script en línea.
        const paint = introPaintTime() ?? performance.now()
        const left = paint + INTRO_START_TIMEOUT_MS - performance.now()
        // Si ya no da tiempo a que arranque, no se pide: menos póster y nada descargado en balde (C-1).
        if (left < INTRO_REQUEST_MARGIN_MS) {
          endIntro()
          return
        }
        // Plazo de arranque (respaldo del del script en línea). Con el video en marcha manda `ended` o el
        // respaldo de `onPlaying`; el tope del script en línea (INTRO_MAX_VISIBLE_MS) cubre lo demás.
        timers.push(
          window.setTimeout(() => {
            if (!document.documentElement.classList.contains(INTRO_PLAYING_CLASS)) endIntro()
          }, left),
        )
        const source = pickIntroSource(
          intro.sources,
          (type) => video.canPlayType(type),
          (query) => window.matchMedia(query).matches,
        )
        if (!source) {
          endIntro()
          return
        }
        video.muted = true
        video.src = publicAsset(source.src)
        video.play()?.catch(() => {
          if (!disposed) endIntro()
        })
      }),
    )

    // Al empezar el desvanecimiento (lo inicie quien lo inicie): página operable y foco al inicio.
    const stopLeave = onIntroLeave(() => {
      restore()
      moveFocusToStart(layer)
    })
    cleanups.push(stopLeave)
    // Al terminar: se libera el video (decodificador y memoria).
    const stopGone = onIntroGone(() => {
      video.pause()
      video.removeAttribute('src')
      video.load()
    })
    cleanups.push(stopGone)

    return () => {
      disposed = true
      for (const cleanup of cleanups) cleanup()
      // Lo que haya empezado este montaje se deshace: el siguiente (StrictMode), si lo hay, empieza de cero.
      if (video.hasAttribute('src')) {
        video.pause()
        video.removeAttribute('src')
        video.load()
      }
    }
  }, [])

  return (
    <div ref={layerRef} id={INTRO_LAYER_ID} data-intro="" className="intro-layer">
      <div
        aria-hidden="true"
        data-intro-poster="portrait"
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${publicAsset(intro.posters.portrait)})` }}
      />
      <div
        aria-hidden="true"
        data-intro-poster="landscape"
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${publicAsset(intro.posters.landscape)})` }}
      />
      {/* Sin `<track>`: el video es decorativo (`aria-hidden`), sin pista de audio (D-5) y sin texto que transcribir.
          Se silencia en el efecto (`video.muted = true`) y no con la prop `muted`, que desajusta la hidratación (I-12). */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={videoRef}
        aria-hidden="true"
        tabIndex={-1}
        playsInline
        preload="none"
        disablePictureInPicture
        disableRemotePlayback
        className="absolute inset-0 size-full object-cover"
      />
      <button
        type="button"
        onClick={endIntro}
        aria-label={ui.skipIntroLabel}
        className="focus-dual absolute top-4 right-4 rounded-full border border-white/40 bg-ggr-950 px-5 py-2.5 font-display text-sm font-bold tracking-wider text-white uppercase transition-ui duration-200 ease-out [--elevation:0_8px_24px_color-mix(in_oklab,var(--color-black)_25%,transparent)] hover:bg-ggr-900 md:top-6 md:right-6"
      >
        {ui.skipIntro}
      </button>
    </div>
  )
}
