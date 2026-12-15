import type { IntroSource } from '@/lib/intro'

/**
 * Video de la pantalla de carga (decisión del cliente, 2026-12-14; 03-secciones, «Pantalla de carga (intro)»).
 * Los archivos los genera `pnpm video` (scripts/optimize-video.mjs) en public/video/ desde
 * assets-src/video/videoOriginal.mp4, y sus presupuestos los comprueba `pnpm size` (05, D-5).
 *
 * - `sources`: en orden de preferencia. Vertical (540×960) para pantallas en vertical y horizontal (1280×720)
 *   para el resto; en cada una, AV1 primero (el más ligero) y H.264 de respaldo (cualquier Safari/iOS).
 * - `posters`: primer fotograma, diminuto a propósito (no compite con el logo como LCP; 05).
 * Los colores del video son contenido multimedia, como una foto, y no cuentan para la paleta (01, G-2).
 */
export const intro = {
  sources: [
    {
      src: 'video/intro-portrait.av1.mp4',
      type: 'video/mp4; codecs="av01.0.04M.08"',
      media: '(orientation: portrait)',
    },
    {
      src: 'video/intro-portrait.h264.mp4',
      type: 'video/mp4; codecs="avc1.64001F"',
      media: '(orientation: portrait)',
    },
    { src: 'video/intro-landscape.av1.mp4', type: 'video/mp4; codecs="av01.0.05M.08"' },
    { src: 'video/intro-landscape.h264.mp4', type: 'video/mp4; codecs="avc1.64001F"' },
  ],
  posters: {
    portrait: 'video/intro-poster-portrait.webp',
    landscape: 'video/intro-poster-landscape.webp',
  },
} as const satisfies { sources: readonly IntroSource[]; posters: Record<string, string> }
