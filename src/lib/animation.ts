import type { CSSProperties } from 'react'
import { palette } from '@/lib/palette'

/**
 * Parámetros de los componentes animados de React Bits (docs/wiki/04-animaciones.md, lista cerrada).
 * Los valores por defecto de React Bits superan los máximos de 04, así que **todas** las props limitadas
 * se pasan de forma explícita desde aquí. Las pruebas comprueban cada máximo.
 */

/** AnimatedContent: una vez, desplazamiento ≤ 40 px, duración ≤ 0,8 s, escalonado ≤ 0,1 s. */
export const REVEAL = {
  distance: 32,
  duration: 0.7,
  stagger: 0.08,
  threshold: 0.15,
  ease: 'power3.out',
} as const

/** SplitText: total = duration + (n − 1) · delay / 1000 ≤ 0,8 s, con n = palabras animadas. */
export const SPLIT_TEXT = {
  splitType: 'words',
  duration: 0.5,
  /** Retraso máximo por palabra (ms); se reduce si el texto es largo, para no pasar de 0,8 s. */
  maxDelayMs: 80,
  maxTotal: 0.8,
  /** Desplazamiento inicial (px), ≤ 40. */
  distance: 16,
  ease: 'power3.out',
} as const

/** Retraso por unidad (ms) que cumple la fórmula de 04 para `units` palabras. */
export function splitTextDelay(units: number): number {
  if (units <= 1) return SPLIT_TEXT.maxDelayMs
  const room = ((SPLIT_TEXT.maxTotal - SPLIT_TEXT.duration) * 1000) / (units - 1)
  return Math.min(SPLIT_TEXT.maxDelayMs, Math.floor(room))
}

/** Duración total (s) de la entrada de SplitText para `units` palabras (fórmula de 04). */
export function splitTextTotal(units: number): number {
  return SPLIT_TEXT.duration + ((Math.max(1, units) - 1) * splitTextDelay(units)) / 1000
}

/** Palabras que anima SplitText con `splitType: 'words'`. */
export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

/** ShinyText del CTA del hero: `white` → `gold` sobre `ggr-900` (≥ 6,39:1), ≥ 4 s por barrido. */
export const CTA_SHINE = {
  color: palette.white,
  shineColor: palette.gold,
  speed: 5,
  /** Pausa (s) entre barridos. */
  delay: 2.5,
} as const

/**
 * Aurora del hero, configuración **clara** detrás del logo (01-marca, 04): modo claro, bandas de la paleta
 * (`sea`, `field`, `gold`), amplitud ≤ 1, velocidad ≤ 0,6, opacidad contenida y sin interacción con el
 * puntero. `dpr` 1: es un degradado suave y así cuesta hasta 4 veces menos en pantallas densas.
 */
export const AURORA = {
  colorStops: [palette.sea, palette.field, palette.gold],
  amplitude: 0.8,
  speed: 0.4,
  blend: 0.6,
  height: 0.42,
  layers: 2,
  direction: 'top',
  lightMode: true,
  opacity: 0.6,
  mouseInteraction: false,
  dpr: 1,
} as const

/**
 * SpotlightCard de Propuestas: haz de luz `gold` al 25 % (04: `gold` o `white` a ≤ 25 %). Se usan los
 * multiplicadores del tema `dark` del componente (intensidad sin atenuar); sus colores por defecto no se
 * ven porque las superficies se sustituyen con la paleta (`SPOTLIGHT_SURFACE`).
 */
export const SPOTLIGHT = {
  spotlightColor: `color-mix(in srgb, ${palette.gold} 25%, transparent)`,
  intensity: 1,
  borderGlow: 0.8,
  spotlightSize: 260,
  flare: false,
  ambient: false,
  grain: 0,
  theme: 'dark',
} as const

/** Superficies de SpotlightCard con la paleta: fondo blanco, borde `ggr-900` translúcido, sombra `black`. */
export const SPOTLIGHT_SURFACE = {
  '--spotlight-card-surface': 'var(--color-white)',
  '--spotlight-card-border': 'color-mix(in oklab, var(--color-ggr-900) 14%, transparent)',
  '--spotlight-card-shadow':
    '0 1px 2px color-mix(in oklab, var(--color-black) 5%, transparent), 0 22px 44px -26px color-mix(in oklab, var(--color-black) 30%, transparent)',
} as CSSProperties
