import { ExternalLink } from '@/components/ui/ExternalLink'
import { WhatsAppIcon } from '@/components/ui/icons'
import { ui } from '@/content/ui'
import { pendingLinkProps } from '@/lib/pending'
import { siteWhatsappUrl } from '@/lib/whatsapp'

/**
 * Botón flotante de WhatsApp (Gustavo `index.html:475-485`, `styles.css:1180-1244`), con la paleta (01-marca):
 * - fondo `gold` y glifo `ggr-950` (8,1:1); la sombra `black/25` se declara en `--elevation` para que
 *   `focus-dual` (elemento fijo sobre fondos claros y oscuros) sume el halo blanco sin borrarla. Solo se
 *   anima el desplazamiento (`translate`), no la sombra: con foco, la sombra lleva el halo, que es parte del
 *   anillo de foco y no se anima (regla 1 de 04; C-6 de la Fase 4);
 * - etiqueta "CONTÁCTANOS" en `white` sobre `black/75`, que entra una sola vez (sin el bucle de Gustavo);
 * - enlace `https://wa.me/<dígitos>?text=<mensaje>` saneado en src/lib/whatsapp.ts;
 * - con el número `null`: no se renderiza en producción (I-14) y en desarrollo sale "Pendiente".
 */
export function WhatsAppButton() {
  const link = pendingLinkProps(siteWhatsappUrl())
  if (!link) return null

  return (
    // `data-intro-hide`: no se pinta mientras la capa de la intro está opaca (src/index.css).
    <div data-intro-hide="" className="fixed right-6 bottom-6 z-40">
      <ExternalLink
        link={link}
        label={`${ui.contactUs} ${ui.contactUsChannel} ${ui.opensInNewTab}`}
        className="focus-dual relative grid size-16 place-items-center rounded-full bg-gold text-ggr-950 transition-[translate] duration-200 ease-out [--elevation:0_16px_30px_color-mix(in_oklab,var(--color-black)_25%,transparent)] hover:-translate-y-0.5 hover:[--elevation:0_20px_36px_color-mix(in_oklab,var(--color-black)_30%,transparent)]"
      >
        <span className="whatsapp-label-enter pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 rounded-xl bg-black/75 px-3 py-1.5 text-[11px] font-bold tracking-wide whitespace-nowrap text-white shadow-[0_10px_22px_color-mix(in_oklab,var(--color-black)_20%,transparent)]">
          {ui.contactUs}
        </span>
        <WhatsAppIcon className="size-7" />
      </ExternalLink>
    </div>
  )
}
