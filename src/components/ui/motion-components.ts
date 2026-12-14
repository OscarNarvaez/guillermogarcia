/**
 * Punto de entrada del fragmento diferido de GSAP (src/hooks/useMotion.ts): los dos componentes de React Bits
 * que dependen de `gsap` (04-animaciones). Solo se importa con `import()`, nunca de forma estática, para que
 * GSAP no forme parte del JS inicial (05-rendimiento).
 */
export { default as AnimatedContent } from '@/components/reactbits/AnimatedContent'
export { default as SplitText } from '@/components/reactbits/SplitText'
