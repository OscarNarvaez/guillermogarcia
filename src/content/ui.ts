/**
 * Etiquetas visibles de la interfaz (no son textos de campaña). Ningún componente escribe texto visible
 * a mano (I-7, regla de lint `react/jsx-no-literals`): lo lee de aquí, de src/content/ o de src/config/site.ts.
 */
export const ui = {
  /** Texto o título de un elemento cuyo dato aún es `null` en site.ts (solo en desarrollo). */
  pending: 'Pendiente',
} as const

export type UiLabels = typeof ui
