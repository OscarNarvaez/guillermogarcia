import { site } from '@/config/site'
import { publicAsset } from '@/lib/asset'

type LogoFormat = 'avif' | 'webp'

function logoFile(width: number, format: LogoFormat): string {
  return publicAsset(`${site.logo.basePath}-${width}.${format}`)
}

/** `srcset` del logo en un formato (p. ej. `./img/brand/logo-480.avif 480w, …`). */
function logoSrcSet(format: LogoFormat): string {
  return site.logo.widths.map((width) => `${logoFile(width, format)} ${width}w`).join(', ')
}

interface BrandLogoProps {
  /** Atributo `sizes`: ancho con que se muestra el logo en cada punto de corte. */
  sizes: string
  /**
   * Logo LCP (hero): `fetchpriority="high"`. El logo nunca se carga en diferido, porque siempre está
   * en el primer pantallazo (docs/wiki/05-rendimiento.md, reglas 2 y 3).
   */
  priority?: boolean
  className?: string
}

/** Logo de la campaña en AVIF/WebP responsivo, con `alt`, `width` y `height` desde site.ts (I-4). */
export function BrandLogo({ sizes, priority = false, className }: BrandLogoProps) {
  const { widths, alt, width, height } = site.logo
  const fallbackWidth = widths[Math.floor(widths.length / 2)] ?? width

  return (
    <picture>
      <source type="image/avif" srcSet={logoSrcSet('avif')} sizes={sizes} />
      <source type="image/webp" srcSet={logoSrcSet('webp')} sizes={sizes} />
      <img
        src={logoFile(fallbackWidth, 'webp')}
        alt={alt}
        width={width}
        height={height}
        fetchPriority={priority ? 'high' : 'auto'}
        className={className}
      />
    </picture>
  )
}
