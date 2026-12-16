import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { isJsLate } from '@/lib/hydration'

export interface TabItem {
  /** Ancla del panel: destino de su enlace sin JS. Minúsculas, dígitos y guiones. */
  readonly id: string
  /** Rótulo de la pestaña. */
  readonly label: string
  /** Cifra junto al rótulo (p. ej. el número de elementos del panel). */
  readonly badge?: string
  /** Título del panel (`<h2>`). */
  readonly title: string
  readonly content: ReactNode
}

interface TabsProps {
  /** Nombre accesible del grupo de pestañas (y, sin JS, de la navegación entre los grupos). */
  label: string
  items: readonly TabItem[]
}

/** Atributo de los paneles inactivos en el HTML inicial: src/index.css los oculta solo con JS (`.js`). */
export const TAB_INACTIVE_ATTRIBUTE = 'data-tab-inactive'

const subscribe = () => () => {}

/**
 * ¿Pestañas de verdad? En el servidor y durante la hidratación, no (`false`), así que el HTML prerenderizado y el
 * primer render del cliente coinciden (I-12); justo después, sí, salvo si la app arrancó tarde (`data-js-late`: la
 * red de seguridad ya mostró los tres grupos y no se vuelven a ocultar; 02, «Contenido visible sin JS»).
 */
function useEnhanced(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => !isJsLate(),
    () => false,
  )
}

const CHIP =
  'inline-flex items-center gap-2 rounded-full border px-4 py-2 font-display text-sm font-bold tracking-wide transition-ui duration-200 ease-out'
const CHIP_IDLE = 'border-ggr-900/25 text-ggr-900 hover:border-ggr-900/60 hover:bg-ggr-900/5'
const CHIP_SELECTED = 'border-ggr-900 bg-ggr-900 text-white'
const BADGE = 'rounded-full px-2 py-0.5 text-xs tabular-nums'

/**
 * Pestañas accesibles (APG «Tabs», activación automática) con mejora progresiva (03-secciones, «Páginas Trayectoria y
 * Gestión»; regla 7 de 04):
 * - **HTML inicial** (prerender y primer render del cliente): una navegación con un enlace a cada grupo
 *   (`#leyes`…) y los paneles como `<section>` con su `<h2>`. Sin JS se ven los tres grupos completos y los
 *   enlaces llevan a cada uno. Con JS, src/index.css oculta desde el primer pintado los paneles inactivos
 *   (`data-tab-inactive`, solo bajo `.js:not([data-js-late])`: el mismo patrón que `data-requires-js`, al revés).
 * - **Tras hidratar**: `role="tablist"` con botones `role="tab"` (`aria-selected`, `aria-controls`, foco itinerante:
 *   solo la pestaña activa está en el orden de Tab), `←`/`→` (cíclicas), `Inicio` y `Fin`; los paneles pasan a
 *   `role="tabpanel"`, enfocables, y los inactivos llevan `hidden` (estado de interfaz, regla 7 de 04).
 * - Si la app arrancó tarde, se queda como en el HTML inicial (los tres grupos a la vista).
 * - **Enlace directo a un grupo** (`/gestion#debates`, el mismo ancla que el enlace sin JS): tras hidratar se abre su
 *   pestaña y se lleva a la vista; igual si el ancla cambia con la página abierta (`hashchange`). Va en un efecto,
 *   después de hidratar: el primer render sigue siendo el del servidor (I-12). C-2 del centinela de las páginas.
 * Las pestañas y los enlaces tienen el mismo aspecto: el cambio no mueve nada (sin CLS).
 */
export function Tabs({ label, items }: TabsProps) {
  const enhanced = useEnhanced()
  const [selected, setSelected] = useState(0)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  // Los ids, y no `items` (un array nuevo en cada render del padre): el efecto no debe volver a aplicar el ancla y
  // deshacer la pestaña que el usuario eligió.
  const ids = items.map((item) => item.id).join(' ')

  // Panel del ancla que hay que llevar a la vista (un objeto nuevo en cada petición, aunque sea el mismo panel).
  const [reveal, setReveal] = useState<{ readonly id: string } | null>(null)

  useEffect(() => {
    if (!enhanced) return
    const panelIds = ids.split(' ')
    const openFromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      const index = panelIds.indexOf(id)
      if (index < 0) return
      setSelected(index)
      setReveal({ id })
    }
    openFromHash()
    window.addEventListener('hashchange', openFromHash)
    return () => window.removeEventListener('hashchange', openFromHash)
  }, [enhanced, ids])

  // Después del render que quita `hidden` al panel (el navegador no pudo desplazarse a él mientras estaba oculto).
  useEffect(() => {
    if (reveal) document.getElementById(reveal.id)?.scrollIntoView()
  }, [reveal])

  const select = (index: number) => {
    const next = (index + items.length) % items.length
    setSelected(next)
    tabRefs.current[next]?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: items.length - 1,
    }
    const target = moves[event.key]
    if (target === undefined) return
    event.preventDefault()
    select(target)
  }

  const tabId = (id: string) => `pestana-${id}`

  return (
    <div data-tabs="">
      {enhanced ? (
        <div role="tablist" aria-label={label} className="flex flex-wrap justify-center gap-2">
          {items.map((item, index) => {
            const active = index === selected
            return (
              <button
                key={item.id}
                ref={(node) => {
                  tabRefs.current[index] = node
                }}
                type="button"
                role="tab"
                id={tabId(item.id)}
                aria-selected={active}
                aria-controls={item.id}
                tabIndex={active ? 0 : -1}
                onClick={() => setSelected(index)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={`${CHIP} ${active ? CHIP_SELECTED : CHIP_IDLE}`}
              >
                {item.label}
                {item.badge && (
                  <span className={`${BADGE} ${active ? 'bg-white/15' : 'bg-ggr-900/10'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      ) : (
        <nav aria-label={label}>
          <ul className="flex flex-wrap justify-center gap-2">
            {items.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className={`${CHIP} ${CHIP_IDLE}`}>
                  {item.label}
                  {item.badge && <span className={`${BADGE} bg-ggr-900/10`}>{item.badge}</span>}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {items.map((item, index) => {
        const active = index === selected
        const headingId = `${item.id}-titulo`
        return (
          <section
            key={item.id}
            id={item.id}
            data-tab-panel={item.id}
            {...(enhanced
              ? {
                  role: 'tabpanel',
                  'aria-labelledby': tabId(item.id),
                  tabIndex: 0,
                  hidden: !active,
                }
              : {
                  'aria-labelledby': headingId,
                  [TAB_INACTIVE_ATTRIBUTE]: index === 0 ? undefined : '',
                })}
            className="mt-10 rounded-2xl"
          >
            <h2
              id={headingId}
              className="text-center font-display text-xl font-extrabold tracking-wide wrap-break-word text-ggr-900 uppercase md:text-2xl"
            >
              {item.title}
            </h2>
            {item.content}
          </section>
        )
      })}
    </div>
  )
}
