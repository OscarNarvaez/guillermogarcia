import { ImageIcon } from '@/components/ui/icons'
import type { MediaImage } from '@/content/quienSoy'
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
  className?: string
}

/**
 * Medio 16:9 de una diapositiva. Con foto: `<img>` con `width`/`height` reales, `loading="lazy"` y
 * `decoding="async"` (está bajo el primer pantallazo, 05-rendimiento regla 3; I-4). Sin foto: un bloque con
 * degradado de la paleta y la etiqueta "Imagen próximamente" (ui.ts), anunciado como imagen con su rótulo.
 */
export function PlaceholderMedia({
  image,
  title,
  tone = 0,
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
  return (
    <div
      role="img"
      aria-label={`${title} (${ui.imageComingSoon})`}
      className={`${TONES[tone % TONES.length]} relative grid aspect-video w-full place-items-center overflow-hidden ${className}`}
    >
      {/* `px-14` en móvil: deja libres las flechas del carrusel, que van superpuestas a los lados. */}
      <div className="flex flex-col items-center gap-2 px-14 text-center text-white md:gap-3 md:px-6">
        <ImageIcon className="size-8 text-gold md:size-12" />
        <p className="font-display text-sm font-extrabold tracking-wide uppercase sm:text-lg md:text-2xl">
          {title}
        </p>
        <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-white/75 uppercase md:text-sm">
          {ui.imageComingSoon}
        </p>
      </div>
    </div>
  )
}
