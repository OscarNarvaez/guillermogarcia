import type { MediaImage } from '@/content/media'

/**
 * Sala de prensa (03-secciones; Gustavo `index.html:303-394`): tarjetas con fecha, título y resumen en un
 * carrusel de 1/2/3 por vista. Tres tipos:
 * - `youtube`: id del video (11 caracteres). Miniatura propia (`thumbnail`) o, si es `null`, la de
 *   `i.ytimg.com` con carga diferida. El `<iframe>` (`youtube-nocookie.com`) se crea **solo** al hacer clic
 *   (`EmbedFacade`, 05 regla 5);
 * - `facebook`: URL de la publicación + **imagen propia obligatoria** (Facebook no ofrece miniatura pública).
 *   Sin SDK ni iframe de Facebook: la tarjeta enlaza a la publicación en una pestaña nueva;
 * - `link`: URL de la nota + imagen.
 *
 * Lorem ipsum hasta tener las notas reales (decisión del cliente). Lo que aún no existe va como `null`:
 * - `videoId`/`url` = `null` → política de pendientes (I-14): en producción no se publica el botón ni el
 *   enlace; en desarrollo se ven desactivados con «Pendiente»;
 * - `thumbnail`/`image` = `null` → marcador 16:9 con degradado de la paleta (`PlaceholderMedia`).
 */
interface PressItemBase {
  readonly id: string
  /** Fecha de publicación, `AAAA-MM-DD` (se muestra con `formatIsoDate`). */
  readonly date: string
  readonly title: string
  readonly summary: string
}

export interface YouTubePressItem extends PressItemBase {
  readonly kind: 'youtube'
  /** Id del video de YouTube (p. ej. el `v=` de la URL), o `null` mientras no exista. */
  readonly videoId: string | null
  /** Miniatura propia; con `null` se usa la de `i.ytimg.com` (si hay `videoId`) o el marcador. */
  readonly thumbnail: MediaImage | null
}

/**
 * Facebook: con la URL publicada, la imagen propia es **obligatoria** (lo exige el tipo y lo comprueba
 * fase4-sections.test). Mientras la URL sea `null`, la imagen puede faltar (marcador de imagen, sin ▶: el
 * video no se reproduce en el sitio sino en Facebook).
 */
export type FacebookPressItem = PressItemBase & { readonly kind: 'facebook' } & (
    | {
        /** URL de la publicación o del video en Facebook, todavía sin publicar. */
        readonly url: null
        readonly image: MediaImage | null
      }
    | {
        /** URL de la publicación o del video en Facebook, con `https://` (D-8 rechaza `http://`). */
        readonly url: string
        /** Imagen propia (Facebook no ofrece miniatura pública). */
        readonly image: MediaImage
      }
  )

export interface LinkPressItem extends PressItemBase {
  readonly kind: 'link'
  /** URL de la nota, con `https://`: el JSON-LD la publica y D-8 rechaza `http://` (02, «SEO y datos estructurados»). */
  readonly url: string | null
  readonly image: MediaImage | null
}

export type PressItem = YouTubePressItem | FacebookPressItem | LinkPressItem

export interface PrensaContent {
  /** Nombre accesible del carrusel. */
  readonly carouselLabel: string
  readonly items: readonly PressItem[]
}

export const prensa: PrensaContent = {
  carouselLabel: 'Noticias de la campaña',
  items: [
    {
      id: 'nota-1',
      kind: 'facebook',
      date: '2026-12-10',
      title: 'Lorem ipsum dolor sit amet',
      summary:
        'Consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
      url: null,
      image: null,
    },
    {
      id: 'nota-2',
      kind: 'link',
      date: '2026-11-28',
      title: 'Ut enim ad minim veniam',
      summary:
        'Quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor.',
      url: null,
      image: null,
    },
    {
      id: 'nota-3',
      kind: 'youtube',
      date: '2026-11-08',
      title: 'Duis aute irure dolor',
      summary:
        'In reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat.',
      videoId: null,
      thumbnail: null,
    },
    {
      id: 'nota-4',
      kind: 'youtube',
      date: '2026-10-17',
      title: 'Excepteur sint occaecat',
      summary:
        'Cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Sed ut perspiciatis.',
      videoId: null,
      thumbnail: null,
    },
  ],
}
