import { ExternalLink } from '@/components/ui/ExternalLink'
import { SocialIcon } from '@/components/ui/icons'
import { site, type SocialNetwork } from '@/config/site'
import { footer } from '@/content/footer'
import { navigationFor } from '@/content/navigation'
import { ui } from '@/content/ui'
import type { PageId } from '@/lib/pages'
import { pendingLinkProps } from '@/lib/pending'

/** Redes en el orden de `ui.socialNetworks` (el de Gustavo), con su enlace o su estado pendiente. */
function socialLinks() {
  return (Object.keys(ui.socialNetworks) as SocialNetwork[]).flatMap((network) => {
    const link = pendingLinkProps(site.social[network])
    return link ? [{ network, name: ui.socialNetworks[network], link }] : []
  })
}

/**
 * Rejilla del footer desde `md`: 3 columnas con el bloque de redes y 2 sin él (producción con todas las
 * redes en `null`), para no reservar una columna vacía. Clases literales completas para que Tailwind las vea.
 */
export const FOOTER_GRID_WITH_SOCIAL = 'md:grid-cols-[1.1fr_1fr_1.4fr]'
export const FOOTER_GRID_WITHOUT_SOCIAL = 'md:grid-cols-[1.1fr_1fr]'

/**
 * Columnas de la lista de redes: tantas como quepan de al menos 10rem (2 en escritorio, como Gustavo, y 1 en
 * 320–375 px, como su `max-width: 560px`). El mínimo va en rem para que, con el texto al 200 %, pase a una
 * columna en vez de desbordar; `min(100%, …)` evita que una columna sea más ancha que el footer.
 */
export const SOCIAL_LIST_COLUMNS = 'grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))]'

/**
 * Footer oscuro (`ggr-950`, `surface-dark`: foco `gold`), como el de Gustavo (`index.html:398-472`): marca,
 * texto, navegación (mismas anclas que la navbar), redes de `site.social` y crédito "Diseñado por: ZOKY".
 * Las redes `null` no se publican en producción (I-14); si no queda ninguna, tampoco el bloque "Síguenos".
 * Redes con la paleta (01-marca): glifo y texto blancos; en hover y en foco, borde y glifo `gold`.
 * Con el texto al 200 % en móvil (C-2 del centinela de la Fase 6): una columna `grid-cols-1` (`minmax(0, 1fr)`,
 * no crece hasta la palabra más larga) y la marca se parte. En los botones de redes, el glifo (18 px), el hueco
 * (8 px) y el relleno lateral (12 px) van en px, porque no son texto (como las flechas del carrusel): a tamaño
 * normal miden lo mismo que en rem y, con el texto al 200 %, el nombre más largo («Instagram») cabe en los
 * 224 px de 320 px sin salirse de su columna; `wrap-anywhere` solo lo partiría si aun así no cupiera. Su navegación es también la alternativa sin JS al
 * menú móvil (C-3). En las subpáginas, la navegación lleva a las secciones del inicio (`./#quien-soy`…).
 */
export function Footer({ page = 'inicio' }: { page?: PageId }) {
  const networks = socialLinks()

  return (
    <footer className="surface-dark bg-ggr-950 text-white">
      <div
        data-footer-grid
        className={`mx-auto grid max-w-[71.75rem] grid-cols-1 gap-10 px-6 pt-14 pb-8 ${
          networks.length > 0 ? FOOTER_GRID_WITH_SOCIAL : FOOTER_GRID_WITHOUT_SOCIAL
        }`}
      >
        <section aria-label={ui.footerBrand} className="grid content-start gap-3">
          <p className="font-display text-2xl leading-tight font-extrabold tracking-wide wrap-anywhere uppercase">
            {footer.brand}
          </p>
          <p className="max-w-[32ch] text-white/85">{footer.text}</p>
        </section>

        <nav aria-label={ui.footerNav}>
          <ul className="grid content-start gap-2">
            {navigationFor(page).map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="font-bold text-white/90 underline-offset-4 transition-ui duration-200 ease-out hover:text-gold hover:underline"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {networks.length > 0 && (
          <section aria-label={ui.socialNav} className="grid content-start gap-3">
            <p className="font-bold">{ui.followUs}</p>
            <ul data-social-list className={`grid gap-2.5 ${SOCIAL_LIST_COLUMNS}`}>
              {networks.map(({ network, name, link }) => (
                <li key={network}>
                  <ExternalLink
                    link={link}
                    label={`${name} ${ui.socialOf} ${site.name} ${ui.opensInNewTab}`}
                    className="group flex items-center gap-[8px] rounded-xl border border-white/20 bg-white/5 px-[12px] py-2.5 font-bold text-white transition-ui duration-200 ease-out hover:border-gold focus-visible:border-gold"
                  >
                    <SocialIcon
                      network={network}
                      className="size-[18px] shrink-0 text-white transition-ui duration-200 ease-out group-hover:text-gold group-focus-visible:text-gold"
                    />
                    <span className="min-w-0 wrap-anywhere">{name}</span>
                  </ExternalLink>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="mx-auto max-w-[71.75rem] px-6 pb-8">
        <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 border-t border-white/15 pt-5 text-center text-sm text-white/75">
          <span>{footer.copyright}</span>
          <span>{ui.designedBy}</span>
          <a
            href={site.credits.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${site.credits.label} ${ui.opensInNewTab}`}
            className="font-bold text-white underline-offset-4 hover:text-gold hover:underline"
          >
            {site.credits.label}
          </a>
        </p>
      </div>
    </footer>
  )
}
