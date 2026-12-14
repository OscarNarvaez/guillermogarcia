/**
 * URLs de YouTube para la fachada de clic para cargar (`ui/EmbedFacade.tsx`; 05 regla 5). Funciones puras.
 *
 * Dominios de terceros (impacto en la CSP futura: 02-arquitectura, «CSP futura»):
 * - `i.ytimg.com`: miniatura, la única petición a terceros permitida antes del clic (`img-src`);
 * - `www.youtube-nocookie.com`: el reproductor, solo después del clic (`frame-src`). Modo de privacidad
 *   mejorada: YouTube no guarda cookies hasta que se reproduce el video.
 */
export const YOUTUBE_THUMBNAIL_ORIGIN = 'https://i.ytimg.com'
export const YOUTUBE_EMBED_ORIGIN = 'https://www.youtube-nocookie.com'

/** Id de un video de YouTube: 11 caracteres de `[A-Za-z0-9_-]` (lo comprueba fase4-sections.test con el contenido). */
export const YOUTUBE_ID_PATTERN = /^[\w-]{11}$/

/**
 * Permisos mínimos del iframe: `autoplay` (el clic en la fachada ya expresa la intención de reproducir; sin él
 * haría falta un segundo clic), `encrypted-media` (lo exige el reproductor) y `picture-in-picture`. La pantalla
 * completa va con `allowFullScreen`. Sin `clipboard-write`, `gyroscope`, `accelerometer` ni `web-share`.
 */
export const YOUTUBE_ALLOW = 'autoplay; encrypted-media; picture-in-picture'

export function youtubeEmbedUrl(videoId: string): string {
  return `${YOUTUBE_EMBED_ORIGIN}/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&playsinline=1`
}

/** `hqdefault` (480×360) existe para cualquier video, a diferencia de `maxresdefault`. */
export function youtubeThumbnailUrl(videoId: string): string {
  return `${YOUTUBE_THUMBNAIL_ORIGIN}/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`
}

export const YOUTUBE_THUMBNAIL_SIZE = { width: 480, height: 360 } as const
