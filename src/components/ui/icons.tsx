import type { ReactNode } from 'react'
import type { ProposalIconName } from '@/content/propuestas'
import type { CauseIconName } from '@/content/trayectoria'
import type { SocialNetwork } from '@/config/site'

/**
 * Glifos SVG en línea (los mismos trazados que el sitio de Gustavo, `index.html:415-463, 480-483`, salvo
 * Threads, que él no tiene: ver `THREADS_PATH`).
 * Usan `currentColor`: el color lo pone la clase de texto del contenedor, siempre de la paleta (01-marca).
 * Son decorativos (`aria-hidden`): el nombre accesible lo da el texto del enlace o del botón.
 */

/**
 * Threads: trazado oficial de la marca tomado de Simple Icons (`simple-icons@16.41.0`, `icons/threads.svg`,
 * https://simpleicons.org, licencia CC0-1.0), sin cambios. Ocupa todo el lienzo de 24×24, así que se dibuja
 * con un `viewBox` algo mayor (`SOCIAL_VIEWBOX`) para que pese lo mismo que los glifos de Gustavo, que dejan
 * ≈ 2 unidades de margen.
 */
const THREADS_PATH =
  'M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z'

const SOCIAL_PATHS: Record<SocialNetwork, string> = {
  facebook:
    'M13.56 22v-8.2h2.76l.41-3.2h-3.17V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.13c-.29-.04-1.3-.13-2.48-.13-2.45 0-4.13 1.5-4.13 4.25v2.35H7.5v3.2h2.74V22h3.32z',
  x: 'M18.9 2h3.7l-8.1 9.2L24 22h-7.4l-5.8-7-6.1 7H1l8.7-9.9L0 2h7.6l5.2 6.3L18.9 2zm-1.3 17.8h2.1L6.4 4.1H4.2l13.4 15.7z',
  tiktok:
    'M14.5 3c.3 2.2 1.6 3.8 3.8 4v2.8a6.9 6.9 0 0 1-3.8-1.1v6.3a5.5 5.5 0 1 1-4.7-5.5v2.9a2.7 2.7 0 1 0 1.9 2.6V3h2.8z',
  threads: THREADS_PATH,
  instagram:
    'M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9zm10.25 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  youtube:
    'M21.6 7.2a2.9 2.9 0 0 0-2-2C17.8 4.7 12 4.7 12 4.7s-5.8 0-7.6.5a2.9 2.9 0 0 0-2 2C2 9 2 12 2 12s0 3 .4 4.8a2.9 2.9 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.9 2.9 0 0 0 2-2C22 15 22 12 22 12s0-3-.4-4.8zM10 15.2V8.8L15.5 12 10 15.2z',
  linktree:
    'M11 2h2v6.2l2.9-2.9 1.4 1.4L14.4 9.6H20v2h-5.6l2.9 2.9-1.4 1.4-2.9-2.9V20h-2v-7l-2.9 2.9-1.4-1.4 2.9-2.9H4v-2h5.6L6.7 6.7l1.4-1.4L11 8.2V2z',
}

/** Lienzo de cada glifo: 24×24 salvo Threads (2 unidades de margen alrededor de su trazado de 24×24). */
const SOCIAL_VIEWBOX: Partial<Record<SocialNetwork, string>> = { threads: '-2 -2 28 28' }

const WHATSAPP_PATH =
  'M12.04 2C6.58 2 2.14 6.21 2.14 11.42c0 1.82.52 3.53 1.42 4.99L2 22l5.77-1.5a10.24 10.24 0 0 0 4.27.92c5.46 0 9.9-4.21 9.9-9.42C21.94 6.2 17.5 2 12.04 2zm0 17.07c-1.36 0-2.68-.35-3.86-1.02l-.28-.16-3.42.88.92-3.13-.18-.29a7.55 7.55 0 0 1-1.15-4.06c0-4.16 3.58-7.55 7.97-7.55 4.4 0 7.97 3.39 7.97 7.55 0 4.16-3.57 7.55-7.97 7.55zm4.37-5.64c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.55.12-.16.23-.63.77-.78.93-.14.15-.29.17-.53.06-.24-.12-1-.36-1.9-1.13-.7-.58-1.17-1.3-1.31-1.52-.14-.23-.02-.35.1-.47.1-.1.24-.26.36-.39.12-.13.16-.23.24-.38.08-.15.04-.29-.02-.41-.06-.12-.55-1.3-.76-1.78-.2-.48-.4-.41-.55-.42l-.47-.01c-.16 0-.41.06-.63.29-.22.23-.83.81-.83 1.98 0 1.16.85 2.28.97 2.44.12.16 1.67 2.66 4.06 3.63.57.24 1.02.38 1.37.49.57.18 1.09.15 1.5.09.46-.07 1.42-.58 1.62-1.13.2-.55.2-1.02.14-1.13-.06-.11-.22-.17-.46-.29z'

interface IconProps {
  className?: string
}

export function SocialIcon({ network, className }: IconProps & { network: SocialNetwork }) {
  return (
    <svg
      viewBox={SOCIAL_VIEWBOX[network] ?? '0 0 24 24'}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d={SOCIAL_PATHS[network]} />
    </svg>
  )
}

export function WhatsAppIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d={WHATSAPP_PATH} />
    </svg>
  )
}

/** ✕ del menú móvil (trazo, para que se vea igual en cualquier fuente). */
export function CloseIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

/** Hamburguesa (tres líneas). */
export function MenuIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

/** Glifo de trazo (24×24, `currentColor`), decorativo. */
function StrokeIcon({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  )
}

/** Flechas del carrusel (‹ ›) y del CTA. */
export function ChevronIcon({
  className,
  direction,
}: IconProps & { direction: 'left' | 'right' | 'down' }) {
  const d = { left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7' }[direction]
  return (
    <StrokeIcon className={className}>
      <path d={d} />
    </StrokeIcon>
  )
}

export function ArrowLeftIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </StrokeIcon>
  )
}

/** ✓ de las listas de «Leyes y gestiones». */
export function CheckIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </StrokeIcon>
  )
}

export function ArrowRightIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </StrokeIcon>
  )
}

/** Pausa (dos barras) y reproducción (triángulo), rellenos. */
export function PauseIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
    </svg>
  )
}

export function PlayIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M8 5.5v13a.75.75 0 0 0 1.14.64l10.4-6.5a.75.75 0 0 0 0-1.28L9.14 4.86A.75.75 0 0 0 8 5.5z" />
    </svg>
  )
}

/** Marco de imagen (marcador de PlaceholderMedia). */
export function ImageIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className}>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.75" />
      <path d="M21 16l-5-5-8.5 8.5" />
    </StrokeIcon>
  )
}

/** Iconos de los ejes de Propuestas (genéricos hasta tener los ejes reales). */
const PROPOSAL_GLYPHS: Record<ProposalIconName, ReactNode> = {
  shield: (
    <>
      <path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z" />
      <path d="M8.75 12l2.25 2.25 4.25-4.5" />
    </>
  ),
  sprout: (
    <>
      <path d="M12 21v-9" />
      <path d="M12 12c0-4.5-3-7-8-7 0 4.5 3 7 8 7z" />
      <path d="M12 14.5c0-3.6 2.4-5.5 7.5-5.5 0 3.6-2.4 5.5-7.5 5.5z" />
    </>
  ),
  book: (
    <>
      <path d="M3.5 5.5c3-1.3 5.8-1.2 8.5.5v13c-2.7-1.7-5.5-1.8-8.5-.5z" />
      <path d="M20.5 5.5c-3-1.3-5.8-1.2-8.5.5v13c2.7-1.7 5.5-1.8 8.5-.5z" />
    </>
  ),
  heart: (
    <>
      <path d="M12 20s-7.5-4.4-7.5-10A4.25 4.25 0 0 1 12 7.4 4.25 4.25 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" />
      <path d="M8 12h2.25l1.25-2.25 2 4.5 1.25-2.25H16" />
    </>
  ),
  road: (
    <>
      <path d="M9 3L5 21M15 3l4 18" />
      <path d="M12 5v2.5M12 11v2.5M12 17v2.5" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19.5c.6-3.2 2.7-5 5.5-5s4.9 1.8 5.5 5" />
      <circle cx="16.5" cy="9" r="2.25" />
      <path d="M16.5 14c2.2 0 3.7 1.4 4.1 4" />
    </>
  ),
}

export function ProposalIcon({ name, className }: IconProps & { name: ProposalIconName }) {
  return <StrokeIcon className={className}>{PROPOSAL_GLYPHS[name]}</StrokeIcon>
}

/**
 * Iconos de las causas de «Trayectoria» (con la gente, con el ambiente, con los animales), dibujados aquí como los
 * de Propuestas: trazo de 24×24 con `currentColor`.
 */
const CAUSE_GLYPHS: Record<CauseIconName, ReactNode> = {
  people: PROPOSAL_GLYPHS.people,
  leaf: (
    <>
      <path d="M5 19c0-8 5-13 14-14-.5 9-5.5 14-14 14z" />
      <path d="M5 19l7.5-7.5" />
    </>
  ),
  paw: (
    <>
      <path d="M12 12.5c-2.6 0-5 2.6-5 5 0 1.5 1.2 2.5 2.6 2.5 1 0 1.6-.5 2.4-.5s1.4.5 2.4.5c1.4 0 2.6-1 2.6-2.5 0-2.4-2.4-5-5-5z" />
      <circle cx="8.25" cy="7.25" r="1.75" />
      <circle cx="15.75" cy="7.25" r="1.75" />
      <circle cx="4.75" cy="11.5" r="1.5" />
      <circle cx="19.25" cy="11.5" r="1.5" />
    </>
  ),
}

export function CauseIcon({ name, className }: IconProps & { name: CauseIconName }) {
  return <StrokeIcon className={className}>{CAUSE_GLYPHS[name]}</StrokeIcon>
}
