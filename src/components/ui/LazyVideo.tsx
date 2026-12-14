import { useEffect, useRef, useState } from 'react'
import { PlayOverlay } from '@/components/ui/PlayOverlay'
import type { MediaVideo } from '@/content/media'
import { ui } from '@/content/ui'
import { publicAsset } from '@/lib/asset'
import { canLoadVideoAutomatically, VIDEO_ROOT_MARGIN } from '@/lib/video'

/**
 * - `idle`: HTML inicial, sin póster ni fuente.
 * - `poster`: cerca de la vista con `saveData` o reduced-motion: solo el póster (una imagen), sin fuente.
 * - `near`: cerca de la vista sin esas preferencias: póster y fuente (sin descargar el video todavía).
 * - `requested`: el usuario pulsó «Reproducir»: póster, fuente, carga y reproducción.
 */
type LoadState = 'idle' | 'poster' | 'near' | 'requested'

interface LazyVideoProps {
  video: MediaVideo
  className?: string
}

/**
 * Video propio con carga diferida, equivalente a `hydrateVideo` + `initDeferredMedia` de Gustavo
 * (`index.html:660-716`; 05 regla 4):
 * - el HTML inicial lleva `preload="none"` y **ni póster ni fuente**: no se descarga nada. El hueco ya tiene
 *   su proporción (`width`/`height` y `aspect-ratio`) y el fondo `ggr-950`, así que no hay CLS cuando llega el
 *   póster. El atributo `poster` no admite carga diferida (Gustavo lo pide al cargar la página, C-3 de la
 *   Fase 4): por eso se asigna al acercarse;
 * - a menos de 300 px de la vista (IntersectionObserver, una sola vez) se asigna el póster, también con
 *   `saveData` o reduced-motion (es una imagen, no el video);
 * - sin `saveData` ni reduced-motion, a la vez se asigna la fuente, sin `load()`: con `preload="none"` el
 *   navegador no pide el archivo hasta que se reproduce. Solo si el contenido pide `autoplay`, se reproduce
 *   silenciado;
 * - con `saveData` o reduced-motion no se asigna la fuente sola: ni carga ni reproducción automática. El botón
 *   «Reproducir el video» asigna la fuente y reproduce (con sonido) a petición del usuario;
 * - controles nativos (accesibles con teclado) en cuanto hay fuente; antes, el botón propio, que sin JS no
 *   se muestra (`data-requires-js`). Sin IntersectionObserver no se asigna nada solo: el botón asigna póster
 *   y fuente;
 * - subtítulos WebVTT obligatorios (`<track kind="captions">`, WCAG 1.2.2).
 */
export function LazyVideo({ video, className = '' }: LazyVideoProps) {
  const ref = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<LoadState>('idle')
  const loaded = state === 'near' || state === 'requested'
  const showPoster = state !== 'idle'

  // Al acercarse a la vista: póster siempre; fuente solo si la carga automática está permitida.
  useEffect(() => {
    const element = ref.current
    // Sin IntersectionObserver (navegadores muy antiguos) no se asigna nada solo: queda el botón.
    if (!element || state !== 'idle' || typeof IntersectionObserver === 'undefined') {
      return undefined
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        setState((current) =>
          current === 'idle' ? (canLoadVideoAutomatically() ? 'near' : 'poster') : current,
        )
      },
      { rootMargin: VIDEO_ROOT_MARGIN, threshold: 0.01 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [state])

  // Con la fuente ya en el DOM. Al insertar un `<source>` en un `<video>` sin fuente, el navegador ya
  // selecciona el recurso solo y, con `preload="none"`, se detiene sin pedir nada. `load()` no se llama al
  // acercarse: en Chromium fuerza una petición del archivo (comprobado en Brave). Solo cuando se va a
  // reproducir (botón o `autoplay`), que de todos modos descarga el video.
  useEffect(() => {
    const element = ref.current
    if (!element || !loaded) return
    if (state === 'requested') {
      element.load()
      element.focus()
      void element.play()?.catch(() => {})
    } else if (video.autoplay && canLoadVideoAutomatically()) {
      element.load()
      element.muted = true
      void element.play()?.catch(() => {})
    }
  }, [loaded, state, video.autoplay])

  return (
    <div className={`relative ${className}`}>
      <video
        ref={ref}
        poster={showPoster ? publicAsset(video.poster) : undefined}
        preload="none"
        playsInline
        controls={loaded}
        // Con controles, una parada de tabulación explícita (los navegadores ya la dan a `<video controls>`):
        // así el foco que se le pasa tras pulsar «Reproducir» no se pierde.
        tabIndex={loaded ? 0 : undefined}
        width={video.width}
        height={video.height}
        aria-label={video.title}
        data-video-state={state}
        className="block h-auto w-full bg-ggr-950 object-cover"
        style={{ aspectRatio: `${video.width} / ${video.height}` }}
      >
        {loaded && <source src={publicAsset(video.src)} type={video.type} />}
        <track
          kind="captions"
          src={publicAsset(video.captions)}
          srcLang="es"
          label={ui.captionsLanguage}
        />
      </video>
      {!loaded && (
        <PlayOverlay
          label={`${ui.playVideo}: ${video.title}`}
          onClick={() => setState('requested')}
        />
      )}
    </div>
  )
}
