import { site } from '@/config/site'
import { publicAsset } from '@/lib/asset'

type MonogramFormat = 'avif' | 'webp'

function monogramFile(width: number, format: MonogramFormat): string {
  return publicAsset(`${site.monogram.basePath}-${width}.${format}`)
}

function monogramSrcSet(format: MonogramFormat): string {
  return site.monogram.widths.map((width) => `${monogramFile(width, format)} ${width}w`).join(', ')
}

/**
 * Ancho con que se muestra: 48 px de alto (`h-12`) × proporción del recorte ≈ 159 px. Con DPR 1 el navegador
 * elige el de 160 y con DPR ≥ 2 el de 320.
 */
const MONOGRAM_SIZES = '159px'

/**
 * Monograma "GGR" de la navbar (01-marca: sobre fondo claro, sin recolorear ni deformar). Está en el primer
 * pantallazo: sin `loading="lazy"` y con `width`/`height` (05-rendimiento, regla 3; I-4). Es decorativo
 * (`alt=""`): el botón que lo contiene tiene su propio nombre accesible.
 */
export function BrandMonogram({ className }: { className?: string }) {
  const { widths, width, height } = site.monogram
  const fallbackWidth = widths[widths.length - 1] ?? width

  return (
    <picture>
      <source type="image/avif" srcSet={monogramSrcSet('avif')} sizes={MONOGRAM_SIZES} />
      <source type="image/webp" srcSet={monogramSrcSet('webp')} sizes={MONOGRAM_SIZES} />
      <img
        src={monogramFile(fallbackWidth, 'webp')}
        alt=""
        width={width}
        height={height}
        decoding="async"
        className={className}
      />
    </picture>
  )
}
