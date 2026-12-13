import { BrandLogo } from '@/components/ui/BrandLogo'

/**
 * El logo ocupa como máximo 640 px (`max-w-160`) y, por debajo, todo el ancho menos los 24 px de margen
 * de cada lado (`px-6`). Debe coincidir con `imagesizes` del preload de index.html (lo comprueba un test).
 */
const HERO_LOGO_SIZES = '(min-width: 688px) 640px, calc(100vw - 48px)'

/** Fase 1: base mínima. Las secciones reales (navbar, hero, etc.) llegan en las fases siguientes. */
export default function App() {
  return (
    <main
      id="contenido-principal"
      className="grid min-h-dvh place-items-center bg-cream px-6 py-12"
    >
      <h1 className="w-full max-w-160">
        <BrandLogo sizes={HERO_LOGO_SIZES} priority className="block h-auto w-full" />
      </h1>
    </main>
  )
}
