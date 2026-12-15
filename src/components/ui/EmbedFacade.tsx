import { useEffect, useRef, useState } from 'react'
import { PlaceholderMedia } from '@/components/ui/PlaceholderMedia'
import { PlayOverlay } from '@/components/ui/PlayOverlay'
import type { MediaImage } from '@/content/media'
import { ui } from '@/content/ui'
import { publicAsset } from '@/lib/asset'
import { resolvePending } from '@/lib/pending'
import {
  YOUTUBE_ALLOW,
  YOUTUBE_THUMBNAIL_SIZE,
  youtubeEmbedUrl,
  youtubeThumbnailUrl,
} from '@/lib/youtube'

interface EmbedFacadeProps {
  /** Id del video; `null` = pendiente (I-14: en producción sin botón, en desarrollo «Pendiente»). */
  videoId: string | null
  /** Título del video (nombre accesible del botón y `title` del iframe). */
  title: string
  /** Miniatura propia; si es `null`, la de `i.ytimg.com` (o el marcador si tampoco hay id). */
  thumbnail: MediaImage | null
  /** Tono del marcador. */
  tone?: number
}

/**
 * Fachada de clic para cargar de YouTube (03-secciones, «Sala de prensa»; 05 regla 5), en vez de los iframes
 * diferidos de Gustavo (`index.html:328-376`, `initDeferredEmbeds`):
 * - el HTML inicial (y cualquier render sin clic) **no** tiene `<iframe>` (D-7): solo la miniatura, con
 *   `loading="lazy"`, y un botón «Reproducir el video: <título>»;
 * - al hacer clic se crea el iframe de `youtube-nocookie.com` con `title`, `allow` mínimo, `loading="lazy"`
 *   y `referrerpolicy="strict-origin-when-cross-origin"` (YouTube exige el origen para reproducir embebido), y
 *   recibe el foco, para que el teclado siga en el reproductor;
 * - proporción 16:9 fija antes y después del clic (sin CLS).
 */
export function EmbedFacade({ videoId, title, thumbnail, tone = 0 }: EmbedFacadeProps) {
  const [active, setActive] = useState(false)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const video = resolvePending(videoId)

  useEffect(() => {
    if (active) frameRef.current?.focus()
  }, [active])

  if (active && video.status === 'ready') {
    return (
      <div className="relative aspect-video w-full overflow-hidden bg-ggr-950">
        <iframe
          ref={frameRef}
          src={youtubeEmbedUrl(video.value)}
          title={`${ui.youtubeVideo}: ${title}`}
          allow={YOUTUBE_ALLOW}
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
        />
      </div>
    )
  }

  return (
    // `overflow-clip`: crece en alto con el marcador cuando el texto está ampliado (C-7 de la Fase 7).
    <div className="relative aspect-video w-full overflow-clip bg-ggr-950">
      {thumbnail ? (
        <img
          src={publicAsset(thumbnail.src)}
          alt={thumbnail.alt}
          width={thumbnail.width}
          height={thumbnail.height}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      ) : video.status === 'ready' ? (
        // Decorativa: el botón de encima ya nombra el video.
        <img
          src={youtubeThumbnailUrl(video.value)}
          alt=""
          width={YOUTUBE_THUMBNAIL_SIZE.width}
          height={YOUTUBE_THUMBNAIL_SIZE.height}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <PlaceholderMedia image={null} title={title} kind="video" size="compact" tone={tone} />
      )}

      {video.status === 'ready' && (
        <PlayOverlay label={`${ui.playVideo}: ${title}`} onClick={() => setActive(true)} />
      )}
      {video.status === 'pending' && (
        // Solo en desarrollo (02-arquitectura, «Marcadores»): desactivado y con «Pendiente».
        <button
          type="button"
          disabled
          title={video.label}
          aria-label={`${video.label}: ${ui.playVideo} ${title}`}
          className="absolute inset-x-0 bottom-3 mx-auto w-fit cursor-not-allowed rounded-full bg-black/60 px-3 py-1 text-xs font-bold tracking-wider text-white uppercase"
        >
          {video.label}
        </button>
      )}
    </div>
  )
}
