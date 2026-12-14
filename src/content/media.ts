/**
 * Tipos de medios compartidos por las secciones (src/content/). Las imágenes reales van en WebP/AVIF en
 * public/img/<sección>/ con `width`/`height` reales y `alt` descriptivo (02-arquitectura, I-4); los videos,
 * en MP4 (H.264) en public/video/, con póster WebP y subtítulos WebVTT.
 */
export interface MediaImage {
  /** Ruta relativa a public/ (p. ej. `img/quien-soy/trayectoria-1.webp`). */
  readonly src: string
  readonly width: number
  readonly height: number
  readonly alt: string
}

/** Video propio (publicado en public/video/), cargado en diferido por `LazyVideo` (05, regla 4). */
export interface MediaVideo {
  /** Ruta relativa a public/ (p. ej. `video/como-votar.mp4`). */
  readonly src: string
  readonly type: 'video/mp4'
  /** Póster WebP, ruta relativa a public/: es lo único que se ve (y se descarga) antes de reproducir. */
  readonly poster: string
  /** Medidas reales del video: fijan la proporción (`aspect-ratio`), así que no hay CLS. */
  readonly width: number
  readonly height: number
  /** Nombre accesible del video. */
  readonly title: string
  /** Subtítulos WebVTT en español, ruta relativa a public/ (WCAG 1.2.2: obligatorios). */
  readonly captions: string
  /**
   * Reproducción automática (silenciada) al acercarse a la vista. Nunca con `saveData` ni con
   * reduced-motion: en esos casos no se carga nada hasta que el usuario pulsa «Reproducir».
   */
  readonly autoplay: boolean
  /**
   * Fecha de publicación del video (ISO 8601, AAAA-MM-DD) para el JSON-LD (`VideoObject.uploadDate`, que Google
   * exige para los resultados de video). Opcional: sin ella **no** se publica el `VideoObject` (nunca se inventa); con
   * una fecha mal escrita el build falla.
   */
  readonly uploadDate?: string
}
