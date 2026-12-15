import { ImageIcon, PlayIcon } from '@/components/ui/icons'
import type { MediaImage } from '@/content/media'
import { ui } from '@/content/ui'
import { publicAsset } from '@/lib/asset'

/** Tonos del marcador: degradados de la paleta definidos en src/index.css (`.placeholder-tone-*`). */
const TONES = ['placeholder-tone-1', 'placeholder-tone-2', 'placeholder-tone-3'] as const

interface PlaceholderMediaProps {
  /** Foto real; con `null` se muestra el marcador (sin peso de imagen). */
  image: MediaImage | null
  /** Rótulo del marcador (texto de src/content/). */
  title: string
  /** Variante de degradado (se repite cíclicamente). */
  tone?: number
  /**
   * `image` (por defecto): «Imagen próximamente» con un marco de foto. `video`: «Video próximamente» con el
   * triángulo de reproducir (miniaturas de video que aún no existen).
   */
  kind?: 'image' | 'video'
  /**
   * Marcador grande (diapositivas de Quién soy, tarjetón) o compacto (tarjetas de la Sala de prensa, donde el
   * título ya se lee debajo y el ancho es de un tercio).
   */
  size?: 'large' | 'compact'
  className?: string
}

/**
 * Medio 16:9. Con foto: `<img>` con `width`/`height` reales, `loading="lazy"` y `decoding="async"` (está bajo
 * el primer pantallazo, 05-rendimiento regla 3; I-4). Sin foto: un bloque con degradado de la paleta y la
 * etiqueta "Imagen próximamente" o "Video próximamente" (ui.ts), anunciado como imagen con su rótulo.
 */
export function PlaceholderMedia({
  image,
  title,
  tone = 0,
  kind = 'image',
  size = 'large',
  className = '',
}: PlaceholderMediaProps) {
  if (image) {
    return (
      <img
        src={publicAsset(image.src)}
        alt={image.alt}
        width={image.width}
        height={image.height}
        loading="lazy"
        decoding="async"
        className={`aspect-video h-auto w-full object-cover ${className}`}
      />
    )
  }
  const caption = kind === 'video' ? ui.videoComingSoon : ui.imageComingSoon
  const Icon = kind === 'video' ? PlayIcon : ImageIcon
  const compact = size === 'compact'
  return (
    <div
      role="img"
      aria-label={`${title} (${caption})`}
      // `overflow-clip` y no `overflow-hidden`: no es un contenedor de desplazamiento, así que su altura mínima
      // automática es la de su contenido y, con el texto ampliado (200 %), crece por encima del 16:9 en vez de
      // recortar el rótulo (O-1 de la Fase 6; C-7 de la Fase 7, también el compacto y la fachada de video).
      className={`${TONES[tone % TONES.length]} relative grid aspect-video w-full place-items-center overflow-clip ${className}`}
    >
      {compact ? (
        <div className="flex flex-col items-center gap-2 px-6 text-center text-white">
          {/* Icono en px: no es texto, y en rem (64 px al 200 %) dejaba sin sitio al rótulo (C-7). */}
          <Icon className="size-[32px] text-gold" />
          <p className="max-w-full text-[0.6875rem] font-bold tracking-[0.2em] wrap-anywhere text-white/80 uppercase">
            {caption}
          </p>
        </div>
      ) : (
        // Margen lateral en móvil para dejar libres las flechas del carrusel, superpuestas a los lados (36 px a
        // 8 px del borde): 48 px **fijos** por debajo de `sm`, porque en rem (`px-14`) crecía con el texto ampliado
        // y, al 200 % en 320–375 px, recortaba el texto (O-1 de la verificación de la Fase 6). Los textos se parten
        // si una palabra no cabe (`wrap-anywhere`, que a tamaño normal no cambia nada).
        <div className="flex max-w-full min-w-0 flex-col items-center gap-2 px-[48px] text-center text-white sm:px-14 md:gap-3 md:px-6">
          <Icon className="size-8 text-gold md:size-12" />
          <p className="max-w-full font-display text-sm font-extrabold tracking-wide wrap-anywhere uppercase sm:text-lg md:text-2xl">
            {title}
          </p>
          <p className="max-w-full text-[0.6875rem] font-bold tracking-[0.2em] wrap-anywhere text-white/75 uppercase md:text-sm">
            {caption}
          </p>
        </div>
      )}
    </div>
  )
}
