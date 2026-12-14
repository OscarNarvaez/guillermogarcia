import type { MediaImage, MediaVideo } from '@/content/media'

/**
 * «¿Cómo votar?» (03-secciones; Gustavo `index.html:286-301`): imagen del tarjetón + video guía dentro de un
 * marco de teléfono. Lorem ipsum y marcadores hasta tener el material real (decisión del cliente):
 * - `ballot.image` = `null` → marcador 16:9 con degradado de la paleta (`PlaceholderMedia`), como en Quién soy;
 * - `video` = `null` → política de pendientes (02-arquitectura, I-14): en producción no se publica el teléfono;
 *   en desarrollo se ve con la etiqueta «Pendiente». Con valor, `LazyVideo` no descarga nada hasta acercarse
 *   a la vista (05, regla 4).
 */
export interface ComoVotarContent {
  readonly intro: string
  readonly ballot: {
    /** Rótulo del marcador del tarjetón (y su nombre accesible mientras no haya imagen). */
    readonly title: string
    readonly image: MediaImage | null
  }
  /** Nombre del video guía: rótulo del marcador «Pendiente» mientras `video` sea `null`. */
  readonly videoTitle: string
  readonly video: MediaVideo | null
}

export const comoVotar: ComoVotarContent = {
  intro:
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  ballot: { title: 'Lorem ipsum: el tarjetón', image: null },
  videoTitle: 'Lorem ipsum: así se marca el tarjetón',
  video: null,
}
