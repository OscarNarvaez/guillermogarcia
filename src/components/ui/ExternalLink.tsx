import type { MouseEventHandler, ReactNode } from 'react'
import type { PendingLinkProps } from '@/lib/pending'

interface ExternalLinkProps {
  /** Resultado de `pendingLinkProps()` (nunca `null`: en ese caso el componente padre no lo renderiza). */
  link: PendingLinkProps
  /** Nombre accesible cuando el enlace está listo; debe empezar por el texto visible (WCAG 2.5.3). */
  label: string
  className?: string
  onClick?: MouseEventHandler<HTMLAnchorElement>
  children: ReactNode
}

/**
 * Enlace externo que depende de un dato de site.ts que puede estar pendiente (WhatsApp, redes):
 * - listo: abre en otra pestaña con `rel="noopener noreferrer"` (I-5) y avisa de ello en su nombre accesible;
 * - pendiente (solo en desarrollo): sin `href`, con `aria-disabled` y `title="Pendiente"`, atenuado (02-arquitectura).
 * En producción, un dato pendiente no llega aquí: `pendingLinkProps()` devuelve `null` y no se renderiza (I-14).
 */
export function ExternalLink({
  link,
  label,
  className = '',
  onClick,
  children,
}: ExternalLinkProps) {
  if ('href' in link) {
    return (
      <a
        href={link.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        className={className}
        onClick={onClick}
      >
        {children}
      </a>
    )
  }
  // Pendiente: un enlace sin destino no es un <a> navegable (jsx-a11y/anchor-is-valid), así que es un
  // `span` con rol de enlace desactivado: lo anuncian igual y no recibe el foco.
  return (
    <span
      role="link"
      aria-disabled="true"
      title={link.title}
      className={`${className} cursor-not-allowed opacity-60`}
    >
      {children}
    </span>
  )
}
