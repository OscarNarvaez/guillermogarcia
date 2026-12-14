// @vitest-environment node
// Los seis componentes de React Bits se pueden importar y renderizar en el servidor (I-12), como en
// scripts/prerender.mjs: sin window ni document. Además, el HTML inicial de SplitText y AnimatedContent
// marca su estado previo con data-anim-pending y no con visibility/opacity/clases ocultas (regla 7 de 04, D-7),
// y SpotlightCard marca sus capas decorativas en reposo con data-spotlight-idle (adaptación GGR, D-7).
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import AnimatedContent from '@/components/reactbits/AnimatedContent'
import Aurora from '@/components/reactbits/Aurora'
import ClickSpark from '@/components/reactbits/ClickSpark'
import ShinyText from '@/components/reactbits/ShinyText'
import SplitText from '@/components/reactbits/SplitText'
import SpotlightCard from '@/components/reactbits/SpotlightCard'
import { palette } from '@/lib/palette'

/** Mismo criterio que D-7 (scripts/check-size.mjs) sobre un fragmento de HTML. */
function hiddenInitialState(html: string): string[] {
  const found: string[] = []
  if (/visibility\s*:\s*hidden/i.test(html)) found.push('visibility: hidden')
  if (/opacity\s*:\s*(?:0+(?:\.0*)?|\.0+)%?(?![\d.])/i.test(html)) found.push('opacity: 0')
  for (const match of html.matchAll(/\sclass="([^"]*)"/gi)) {
    for (const token of (match[1] ?? '').split(/\s+/)) {
      const utility = token.split(':').pop()?.replace(/^!|!$/g, '')
      if (utility === 'invisible' || utility === 'opacity-0') found.push(token)
    }
  }
  return found
}

describe('React Bits en el servidor', () => {
  it('se ejecuta sin DOM', () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')
  })

  it('SplitText: data-anim-pending en vez de visibility: hidden', () => {
    const html = renderToString(
      <SplitText text="Gobernación de Nariño 2027" tag="p" duration={0.5} delay={20} />,
    )
    expect(html).toMatch(/<p\b[^>]*\sdata-anim-pending=""/)
    expect(html).toContain('Gobernación de Nariño 2027')
    expect(hiddenInitialState(html)).toEqual([])
  })

  it('AnimatedContent: data-anim-pending en vez de la clase de visibilidad oculta', () => {
    const html = renderToString(
      <AnimatedContent distance={40} duration={0.6} className="grid">
        <p>Contenido</p>
      </AnimatedContent>,
    )
    expect(html).toMatch(/^<div\b[^>]*\sdata-anim-pending=""/)
    expect(html).toMatch(/class="grid"/)
    expect(html).toContain('<p>Contenido</p>')
    expect(hiddenInitialState(html)).toEqual([])
  })

  it('ShinyText y ClickSpark (con disabled) renderizan su contenido', () => {
    const shiny = renderToString(
      <ShinyText
        text="Conoce mis propuestas"
        color={palette.white}
        shineColor={palette.gold}
        speed={4}
        disabled
      />,
    )
    expect(shiny).toContain('Conoce mis propuestas')
    expect(hiddenInitialState(shiny)).toEqual([])

    const spark = renderToString(
      <ClickSpark sparkColor={palette.gold} sparkCount={8} disabled>
        <a href="#propuestas">Propuestas</a>
      </ClickSpark>,
    )
    expect(spark).toContain('href="#propuestas"')
    expect(hiddenInitialState(spark)).toEqual([])
  })

  it('SpotlightCard: capas del haz con data-spotlight-idle y aria-hidden, sin opacity-0 (adaptación GGR)', () => {
    const html = renderToString(<SpotlightCard>Tarjeta</SpotlightCard>)
    expect(html).toContain('Tarjeta')
    expect(hiddenInitialState(html)).toEqual([])
    const layers = [...html.matchAll(/<span\b[^>]*\sdata-spotlight-idle=""[^>]*>/g)].map(
      (m) => m[0],
    )
    expect(layers).toHaveLength(3)
    for (const layer of layers) expect(layer).toContain('aria-hidden="true"')
  })

  it('Aurora y SpotlightCard no fallan en el servidor', () => {
    expect(() =>
      renderToString(
        <Aurora
          colorStops={[palette.sea, palette.gold, palette.field]}
          amplitude={0.8}
          speed={0.5}
          lightMode
        />,
      ),
    ).not.toThrow()
    expect(renderToString(<SpotlightCard>Tarjeta</SpotlightCard>)).toContain('Tarjeta')
  })
})
