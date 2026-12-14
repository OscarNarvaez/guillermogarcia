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
      className={`${TONES[tone % TONES.length]} relative grid aspect-video w-full place-items-center overflow-hidden ${className}`}
    >
      {compact ? (
        <div className="flex flex-col items-center gap-2 px-6 text-center text-white">
          <Icon className="size-8 text-gold" />
          <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-white/80 uppercase">
            {caption}
          </p>
        </div>
      ) : (
        // `px-14` en móvil: deja libres las flechas del carrusel, que van superpuestas a los lados.
        <div className="flex flex-col items-center gap-2 px-14 text-center text-white md:gap-3 md:px-6">
          <Icon className="size-8 text-gold md:size-12" />
          <p className="font-display text-sm font-extrabold tracking-wide uppercase sm:text-lg md:text-2xl">
            {title}
          </p>
          <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-white/75 uppercase md:text-sm">
            {caption}
          </p>
        </div>
      )}
    </div>
  )
}
