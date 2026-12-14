import { site } from '@/config/site'

/**
 * Contenido de "Quién soy" (Lorem ipsum hasta tener los textos y fotos reales; decisión del cliente).
 * Cada diapositiva del carrusel es 16:9. Mientras `image` sea `null` se muestra un marcador con degradado
 * de la paleta (`PlaceholderMedia`), sin peso de imagen. Para la foto real: WebP/AVIF en
 * public/img/quien-soy/, con `width`/`height` reales y `alt` descriptivo (I-4).
 */
export interface MediaImage {
  /** Ruta relativa a public/ (p. ej. `img/quien-soy/trayectoria-1.webp`). */
  readonly src: string
  readonly width: number
  readonly height: number
  readonly alt: string
}

export interface CarouselSlide {
  readonly id: string
  /** Rótulo del marcador (y nombre accesible de la diapositiva mientras no haya foto). */
  readonly title: string
  readonly image: MediaImage | null
}

export const quienSoy = {
  carouselLabel: `Trayectoria de ${site.name}`,
  slides: [
    { id: 'trayectoria-1', title: 'Lorem ipsum dolor sit amet', image: null },
    { id: 'trayectoria-2', title: 'Consectetur adipiscing elit', image: null },
    { id: 'trayectoria-3', title: 'Sed do eiusmod tempor', image: null },
  ] satisfies readonly CarouselSlide[],
  summary: [
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
    'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  ],
} as const
