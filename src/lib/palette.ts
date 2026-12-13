/**
 * Paleta oficial (docs/wiki/01-marca.md) para el código que necesita los colores como texto, por ejemplo
 * las props `colorStops` de Aurora (WebGL). Son exactamente los tokens `@theme` de src/index.css: el
 * test T-2 lo comprueba. Es el único archivo .ts/.tsx del sitio con valores hex (I-2).
 * En JSX y CSS se usan siempre las clases de Tailwind (`bg-ggr-900`) o `var(--color-…)`.
 */
export const brandColors = {
  'ggr-950': '#033522',
  'ggr-900': '#064729',
  gold: '#febc04',
  sea: '#03789b',
  field: '#51861e',
} as const

export const neutralColors = {
  cream: '#F7F8F3',
  white: '#FFFFFF',
  /** Solo con transparencia (sombras y superposiciones). */
  black: '#000000',
} as const

export const palette = { ...brandColors, ...neutralColors } as const

export type BrandColor = keyof typeof brandColors
export type NeutralColor = keyof typeof neutralColors
export type PaletteColor = keyof typeof palette
