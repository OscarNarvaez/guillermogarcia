import { useCallback, useEffect, useRef, useState } from 'react'
import ClickSpark from '@/components/reactbits/ClickSpark'
import { BrandMonogram } from '@/components/ui/BrandMonogram'
import { ExternalLink } from '@/components/ui/ExternalLink'
import { CloseIcon, MenuIcon } from '@/components/ui/icons'
import { site } from '@/config/site'
import { navigationFor } from '@/content/navigation'
import { ui } from '@/content/ui'
import { DESKTOP_NAV_QUERY, usePrefersReducedMotion } from '@/hooks/useMediaQuery'
import { useScrolledPast } from '@/hooks/useScrolledPast'
import { pageHref, type PageId } from '@/lib/pages'
import { palette } from '@/lib/palette'
import { pendingLinkProps, type PendingLinkProps } from '@/lib/pending'
import { siteWhatsappUrl } from '@/lib/whatsapp'

/** `id` del overlay móvil (destino de `aria-controls` de la hamburguesa). */
export const MOBILE_MENU_ID = 'menu-movil'

/** Elementos que pueden recibir el foco con Tab dentro del overlay (para atraparlo, P-6). */
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Desplazamiento a partir del cual la navbar gana sombra y opacidad (03-secciones). */
const SCROLL_OFFSET = 24

const ctaLabel = `${ui.writeUs} ${ui.writeUsChannel} ${ui.opensInNewTab}`

/** CTA "Escríbenos" → WhatsApp: fondo `gold` y texto `ggr-950` (8,1:1). Sin pulso (03-secciones). */
function WriteUsCta({
  link,
  className = '',
  onClick,
}: {
  link: PendingLinkProps
  className?: string
  onClick?: () => void
}) {
  return (
    <ExternalLink
      link={link}
      label={ctaLabel}
      onClick={onClick}
      className={`inline-flex items-center rounded-full bg-gold font-display font-extrabold tracking-wide text-ggr-950 uppercase transition-ui duration-200 ease-out hover:bg-ggr-900 hover:text-gold ${className}`}
    >
      {ui.writeUs}
    </ExternalLink>
  )
}

/**
 * Navbar fija, clara y translúcida (`cream/85` + blur), equivalente a la de Gustavo (`index.html:199-220`):
 * - monograma a la izquierda: botón que sube al inicio (con scroll suave salvo con reduced-motion);
 * - enlaces y CTA "Escríbenos" a la derecha en > 900 px; hamburguesa en ≤ 900 px;
 * - al pasar de 24 px de scroll gana sombra y opacidad (microinteracción de ≤ 250 ms);
 * - ClickSpark `gold` en los clics (sustituye al "burst"), desactivado con reduced-motion.
 * - Texto ampliado (WCAG 1.4.4 y 1.4.10; C-2 del centinela de la Fase 6): el monograma no es texto, así que
 *   su tamaño va en px (159 px de ancho = 48 px de alto, el `sizes` de BrandMonogram) y encoge con su
 *   proporción (`max-w-full`, `h-auto`) cuando el texto al 200 % agranda la hamburguesa y los márgenes; la
 *   hamburguesa no encoge y siempre queda dentro de la pantalla.
 * - Sin JS, la hamburguesa no se muestra (`data-requires-js`, C-3): el overlay solo existe con React. La
 *   navegación sigue al alcance en el footer, que repite los mismos enlaces.
 *
 * Menú móvil: el overlay solo se renderiza abierto (nunca oculto con clases, D-7) y es hermano del
 * `<header>`, para poder dejar `inert` al resto de la página. Mientras está abierto: foco en el primer enlace,
 * scroll del body bloqueado, el resto de la página `inert` y el foco atrapado (Tab y Shift+Tab ciclan
 * dentro). Se cierra con ✕, con `Esc`, al pulsar un enlace o al pasar a escritorio; con ✕ y `Esc` el foco vuelve a la hamburguesa (al pulsar un enlace, el foco sigue
 * al ancla de destino). El bloqueo y el `inert` se liberan siempre en la limpieza del efecto.
 *
 * En las subpáginas (Trayectoria, Leyes y gestiones; 03-secciones) los enlaces llevan a las secciones del inicio
 * (`./#quien-soy`…, `navigationFor`) y el monograma es un enlace a la página de inicio, no un botón que sube.
 */
export function Navbar({ page = 'inicio' }: { page?: PageId }) {
  const links = navigationFor(page)
  const [open, setOpen] = useState(false)
  const scrolled = useScrolledPast(SCROLL_OFFSET)
  const reducedMotion = usePrefersReducedMotion()
  const toggleRef = useRef<HTMLButtonElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const firstLinkRef = useRef<HTMLAnchorElement>(null)
  const restoreFocusRef = useRef(false)
  const cta = pendingLinkProps(siteWhatsappUrl())

  const closeMenu = useCallback((restoreFocus: boolean) => {
    restoreFocusRef.current = restoreFocus
    setOpen(false)
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const overlay = overlayRef.current

    // El resto de la página (hermanos del overlay: SkipLink, header, main, footer, WhatsApp) queda inert.
    const siblings = overlay?.parentElement ? [...overlay.parentElement.children] : []
    const inerted = siblings.filter((node) => node !== overlay && !node.hasAttribute('inert'))
    for (const node of inerted) node.setAttribute('inert', '')

    const { body } = document
    const previousOverflow = body.style.overflow
    body.style.overflow = 'hidden'

    firstLinkRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMenu(true)
        return
      }
      if (event.key !== 'Tab' || !overlay) return
      // Foco atrapado (P-6 de la verificación de la Fase 2): Tab y Shift+Tab ciclan dentro del overlay.
      const focusables = [...overlay.querySelectorAll<HTMLElement>(FOCUSABLE)]
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (!first || !last) return
      const active = document.activeElement
      const inside = active instanceof Node && overlay.contains(active)
      if (event.shiftKey && (!inside || active === first)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (!inside || active === last)) {
        event.preventDefault()
        first.focus()
      }
    }
    const desktop = window.matchMedia(DESKTOP_NAV_QUERY)
    const onViewportChange = () => {
      if (desktop.matches) closeMenu(false)
    }
    document.addEventListener('keydown', onKeyDown)
    desktop.addEventListener('change', onViewportChange)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      desktop.removeEventListener('change', onViewportChange)
      body.style.overflow = previousOverflow
      for (const node of inerted) node.removeAttribute('inert')
    }
  }, [open, closeMenu])

  // Después de cerrar (y de quitar el inert), el foco vuelve a la hamburguesa si se cerró con ✕ o Esc.
  useEffect(() => {
    if (open || !restoreFocusRef.current) return
    restoreFocusRef.current = false
    toggleRef.current?.focus()
  }, [open])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
  }

  return (
    <>
      <header
        data-scrolled={scrolled ? '' : undefined}
        data-intro-hide=""
        className="fixed inset-x-0 top-0 z-50"
      >
        {/* Fondo translúcido en una capa aparte: un backdrop-filter en el propio header lo convertiría en
            el bloque contenedor de sus descendientes fijos. */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 -z-10 backdrop-blur-md transition-[background-color,box-shadow] duration-200 ease-out ${
            scrolled
              ? 'bg-cream/95 shadow-[0_10px_30px_-12px_color-mix(in_oklab,var(--color-black)_30%,transparent)]'
              : 'bg-cream/85'
          }`}
        />
        <ClickSpark
          sparkColor={palette.gold}
          sparkCount={8}
          sparkSize={10}
          sparkRadius={22}
          duration={450}
          disabled={reducedMotion}
        >
          <div className="mx-auto flex h-18 max-w-[71.75rem] items-center justify-between gap-4 px-6">
            {page === 'inicio' ? (
              <button
                type="button"
                onClick={scrollToTop}
                aria-label={`${site.name}: ${ui.backToTop}`}
                className="-ml-1 min-w-0 rounded-lg p-1"
              >
                <BrandMonogram className="block h-auto w-[159px] max-w-full" />
              </button>
            ) : (
              <a
                href={pageHref('inicio')}
                aria-label={`${site.name}: ${ui.goHome}`}
                className="-ml-1 min-w-0 rounded-lg p-1"
              >
                <BrandMonogram className="block h-auto w-[159px] max-w-full" />
              </a>
            )}

            <nav aria-label={ui.mainNav} className="hidden min-[901px]:block">
              <ul className="flex items-center gap-1">
                {links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="block rounded-full px-3 py-2 font-display text-sm font-bold tracking-wide text-ggr-900 uppercase transition-ui duration-200 ease-out hover:bg-ggr-900/10"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
                {cta && (
                  <li className="ml-2">
                    <WriteUsCta link={cta} className="px-4 py-2 text-sm" />
                  </li>
                )}
              </ul>
            </nav>

            <button
              ref={toggleRef}
              type="button"
              data-requires-js=""
              aria-expanded={open}
              aria-controls={MOBILE_MENU_ID}
              aria-label={ui.openMenu}
              onClick={() => setOpen((value) => !value)}
              className="grid size-11 shrink-0 place-items-center rounded-xl border border-ggr-900/25 text-ggr-900 transition-ui duration-200 ease-out hover:bg-ggr-900/10 min-[901px]:hidden"
            >
              <MenuIcon className="size-6" />
            </button>
          </div>
        </ClickSpark>
      </header>

      {open && (
        <div
          ref={overlayRef}
          id={MOBILE_MENU_ID}
          role="dialog"
          aria-modal="true"
          aria-label={ui.menu}
          className="surface-dark nav-overlay-enter fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-y-auto bg-ggr-950/90 px-6 py-20 backdrop-blur-lg min-[901px]:hidden"
        >
          <button
            type="button"
            onClick={() => closeMenu(true)}
            aria-label={ui.closeMenu}
            className="absolute top-4 right-4 grid size-11 place-items-center rounded-full border border-white/35 text-white transition-ui duration-200 ease-out hover:bg-white/10"
          >
            <CloseIcon className="size-5" />
          </button>
          <nav aria-label={ui.mainNav}>
            <ul className="flex flex-col items-center gap-6 text-center">
              {links.map((link, index) => (
                <li key={link.href}>
                  <a
                    ref={index === 0 ? firstLinkRef : undefined}
                    href={link.href}
                    onClick={() => closeMenu(false)}
                    className="font-display text-[clamp(1.5rem,7vw,2rem)] font-extrabold tracking-wide text-white uppercase transition-ui duration-200 ease-out hover:text-gold"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              {cta && (
                <li className="mt-2">
                  <WriteUsCta
                    link={cta}
                    onClick={() => closeMenu(false)}
                    className="px-6 py-3 text-lg"
                  />
                </li>
              )}
            </ul>
          </nav>
        </div>
      )}
    </>
  )
}
