import { Component, lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import type { AuroraProps } from '@/components/reactbits/Aurora'
import { useAuroraMount } from '@/hooks/useAuroraMount'
import { AURORA } from '@/lib/animation'

/** Sustituto de Aurora cuando su fragmento no carga: no pinta nada y queda el degradado de respaldo. */
const NoAurora: ComponentType<AuroraProps> = () => null

/**
 * Fragmento diferido de Aurora (≤ 12 KB gzip, D-5): solo se descarga si se monta. Si la descarga falla
 * (red, bloqueador o un despliegue nuevo que borró el `Aurora-<hash>.js` que pide un `index-*.js` en caché),
 * se queda el degradado: sin este `catch`, React.lazy lanzaría el error y desmontaría toda la página.
 */
const Aurora = lazy<ComponentType<AuroraProps>>(() =>
  import('@/components/reactbits/Aurora').catch(() => ({ default: NoAurora })),
)

/** Si Aurora falla al renderizar o en sus efectos, se retira sola y el resto de la página sigue montado. */
class AuroraBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * Fondo del hero (decorativo: `aria-hidden` y `pointer-events: none`):
 * 1. degradado CSS estático con la paleta (`.hero-backdrop`, src/index.css): es lo que se ve antes de
 *    montar Aurora y cuando no se monta (reduced-motion, `saveData`, ≤ 4 núcleos, sin WebGL2 acelerado o
 *    si su fragmento no carga);
 * 2. Aurora, con `React.lazy` en un momento libre y solo si se cumplen las condiciones de 04
 *    (src/hooks/useAuroraMount.ts). Se pausa sola fuera de pantalla y con la pestaña oculta;
 * 3. velo `cream` en el centro (`.hero-veil`), para que el logo se lea siempre sobre un fondo claro.
 */
export function AuroraBackdrop() {
  const mountAurora = useAuroraMount()
  return (
    <div
      aria-hidden="true"
      data-hero-backdrop=""
      className="hero-backdrop pointer-events-none absolute inset-0 -z-10"
    >
      {mountAurora && (
        <AuroraBoundary>
          <Suspense fallback={null}>
            <Aurora {...AURORA} colorStops={[...AURORA.colorStops]} />
          </Suspense>
        </AuroraBoundary>
      )}
      <div className="hero-veil absolute inset-0" />
    </div>
  )
}
