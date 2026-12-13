import { ui } from '@/content/ui'

/**
 * Helper ÚNICO de marcadores (docs/wiki/02-arquitectura.md, I-14). Decide qué hacer con un dato de
 * site.ts que puede ser `null`:
 * - `ready`: hay valor → se usa normalmente;
 * - `pending`: no hay valor y estamos en desarrollo → se muestra desactivado, con la etiqueta "Pendiente";
 * - `hidden`: no hay valor y es producción → no se renderiza nada.
 *
 * Es el único lugar que consulta `import.meta.env.DEV` (como valor por defecto, para poder inyectar el
 * modo en los tests). Funciones puras: sin efectos y seguras en el servidor. En el build (cliente y SSR)
 * `DEV` es `false`, así que el HTML prerenderizado y la hidratación coinciden.
 */
export type PendingState<T> =
  | { readonly status: 'ready'; readonly value: T }
  | { readonly status: 'pending'; readonly label: string }
  | { readonly status: 'hidden' }

export function resolvePending<T>(
  value: T | null | undefined,
  isDev: boolean = import.meta.env.DEV,
): PendingState<T> {
  if (value !== null && value !== undefined) return { status: 'ready', value }
  return isDev ? { status: 'pending', label: ui.pending } : { status: 'hidden' }
}

/** Atributos de un enlace que depende de un dato que puede estar pendiente. */
export type PendingLinkProps =
  { readonly href: string } | { readonly 'aria-disabled': true; readonly title: string }

/**
 * Atributos para un `<a>` cuyo `href` sale de site.ts:
 * - con valor: `{ href }`;
 * - pendiente en desarrollo: sin `href`, con `aria-disabled` y `title="Pendiente"`;
 * - pendiente en producción: `null` → el componente no renderiza el enlace.
 */
export function pendingLinkProps(
  href: string | null | undefined,
  isDev: boolean = import.meta.env.DEV,
): PendingLinkProps | null {
  const state = resolvePending(href, isDev)
  switch (state.status) {
    case 'ready':
      return { href: state.value }
    case 'pending':
      return { 'aria-disabled': true, title: state.label }
    case 'hidden':
      return null
  }
}
