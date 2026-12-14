import type { ReactNode } from 'react'
import { useMotion } from '@/hooks/useMotion'
import { REVEAL, SPLIT_TEXT, splitTextDelay, wordCount } from '@/lib/animation'

interface RevealProps {
  children: ReactNode
  className?: string
  /** Retraso (s) para escalonar elementos de una misma fila: ≤ 0,1 s entre uno y el siguiente. */
  delay?: number
}

/**
 * Entrada de un bloque al aparecer en pantalla con **AnimatedContent** (una vez, ≤ 0,8 s, ≤ 40 px).
 * Mientras GSAP no ha llegado (src/hooks/useMotion.ts) renderiza el mismo `<div>` con `data-anim-pending`;
 * con reduced-motion, el `<div>` visible sin animación.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const motion = useMotion()
  if (motion.mode === 'animated') {
    const { AnimatedContent } = motion.components
    return (
      <AnimatedContent
        className={className}
        distance={REVEAL.distance}
        direction="vertical"
        duration={REVEAL.duration}
        ease={REVEAL.ease}
        initialOpacity={0}
        scale={1}
        blur={0}
        threshold={REVEAL.threshold}
        delay={delay}
        once
      >
        {children}
      </AnimatedContent>
    )
  }
  return (
    <div className={className} data-anim-pending={motion.mode === 'pending' ? '' : undefined}>
      {children}
    </div>
  )
}

interface RevealTextProps {
  text: string
  className?: string
}

/**
 * Texto que entra palabra a palabra con **SplitText** al cargar (una vez, fórmula de 04 ≤ 0,8 s,
 * desplazamiento 16 px). Mismo patrón diferido que `Reveal`. Se usa para el subtítulo del hero.
 */
export function RevealText({ text, className = '' }: RevealTextProps) {
  const motion = useMotion()
  const words = wordCount(text)
  if (motion.mode === 'animated') {
    const { SplitText } = motion.components
    // GSAP SplitText pone `aria-label` en el `<p>` partido, y `aria-label` está prohibido en un `<p>` sin rol
    // (axe `aria-prohibited-attr`). Por eso la copia visual va con `aria-hidden` y el texto se anuncia una
    // vez, en una copia solo para lectores de pantalla (el modo `aria: 'hidden'` que recomienda GSAP).
    return (
      <div className="contents">
        <p className="sr-only">{text}</p>
        <div aria-hidden="true" className="contents">
          <SplitText
            text={text}
            tag="p"
            className={className}
            splitType={SPLIT_TEXT.splitType}
            duration={SPLIT_TEXT.duration}
            delay={splitTextDelay(words)}
            ease={SPLIT_TEXT.ease}
            from={{ opacity: 0, y: SPLIT_TEXT.distance }}
            to={{ opacity: 1, y: 0 }}
            trigger="load"
            textAlign="center"
            loop={false}
            hoverEffect="none"
          />
        </div>
      </div>
    )
  }
  // Mismo bloque que SplitText (`inline-block`, centrado), para que el cambio no mueva nada (CLS).
  return (
    <p
      className={`inline-block whitespace-normal ${className}`}
      style={{ textAlign: 'center' }}
      data-anim-pending={motion.mode === 'pending' ? '' : undefined}
    >
      {text}
    </p>
  )
}
