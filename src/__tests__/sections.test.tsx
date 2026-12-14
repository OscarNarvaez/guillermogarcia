// Contenido de la Fase 3 (03-secciones, 04-animaciones): hero (logo h1, subtítulo de site.ts con SplitText
// dentro de la fórmula de 04, CTA a #propuestas con ShinyText), Quién soy (resumen) y Propuestas (6 tarjetas
// con SpotlightCard adaptada: capas del haz con aria-hidden y sin la clase opacity-0, D-7).
import { render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { Propuestas } from '@/components/sections/Propuestas'
import { site } from '@/config/site'
import { hero } from '@/content/hero'
import { propuestas } from '@/content/propuestas'
import { quienSoy } from '@/content/quienSoy'
import { sections } from '@/content/sections'
import {
  AURORA,
  CTA_SHINE,
  REVEAL,
  SPLIT_TEXT,
  SPOTLIGHT,
  SPOTLIGHT_SURFACE,
  splitTextDelay,
  splitTextTotal,
  wordCount,
} from '@/lib/animation'
import { palette } from '@/lib/palette'

describe('Hero', () => {
  it('logo como único <h1>, subtítulo "Gobernación de Nariño 2027" desde site.ts y CTA a #propuestas', () => {
    const { container } = render(<App />)
    const section = container.querySelector('section#inicio') as HTMLElement
    expect(section.querySelectorAll('h1')).toHaveLength(1)
    expect(hero.subtitle).toBe(`${site.office} ${site.electionYear}`)
    expect(hero.subtitle).toBe('Gobernación de Nariño 2027')
    // El texto se anuncia una sola vez, en un <p> visible para el árbol de accesibilidad; la copia
    // partida por SplitText queda dentro de un contenedor aria-hidden (sin aria-label en un <p> sin rol).
    const announced = [...section.querySelectorAll('p')].filter(
      (p) => !p.closest('[aria-hidden="true"]'),
    )
    expect(announced.map((p) => p.textContent?.trim())).toContain(hero.subtitle)
    for (const p of section.querySelectorAll('p[aria-label]')) {
      expect(p.closest('[aria-hidden="true"]')).not.toBeNull()
    }

    const cta = within(section).getByRole('link', { name: hero.cta.label })
    expect(cta).toHaveAttribute('href', `#${sections.propuestas.id}`)
    expect(cta.className).toMatch(/\bbg-ggr-900\b/)
    expect(container.querySelector(hero.cta.href)).not.toBeNull()

    // Indicador de scroll estático hacia Quién soy.
    const next = within(section).getByRole('link', { name: new RegExp(sections.quienSoy.title) })
    expect(next).toHaveAttribute('href', `#${sections.quienSoy.id}`)
    expect(next.className).not.toMatch(/animate-/)
  })

  it('sin video de fondo en la v1 (C-10 de la Fase 6): ni campo en content/ ni <video> en el hero', () => {
    expect(Object.keys(hero).sort()).toEqual(['cta', 'next', 'subtitle'])
    const { container } = render(<App />)
    expect(container.querySelector('section#inicio video')).toBeNull()
  })

  it('C-2 (Fase 6) · el CTA no pasa del ancho disponible y puede partir su texto (texto al 200 %)', () => {
    const { container } = render(<App />)
    const section = container.querySelector('section#inicio') as HTMLElement
    const cta = within(section).getByRole('link', { name: hero.cta.label })
    const classes = cta.className.split(/\s+/)
    expect(classes).toEqual(expect.arrayContaining(['max-w-full', 'px-5', 'sm:px-7']))
    expect(classes).not.toContain('whitespace-nowrap')
    expect(cta.querySelector('svg')?.getAttribute('class')).toMatch(/\bshrink-0\b/)
  })

  it('SplitText: total = duration + (n − 1) · delay / 1000 ≤ 0,8 s y desplazamiento ≤ 40 px', () => {
    const words = wordCount(hero.subtitle)
    expect(words).toBe(4)
    expect(SPLIT_TEXT.splitType).toBe('words')
    expect(splitTextTotal(words)).toBeLessThanOrEqual(0.8)
    expect(SPLIT_TEXT.duration + ((words - 1) * splitTextDelay(words)) / 1000).toBeLessThanOrEqual(
      0.8,
    )
    expect(SPLIT_TEXT.distance).toBeLessThanOrEqual(40)
    // Un texto largo reduce el retraso por palabra para no pasar de 0,8 s.
    expect(splitTextTotal(30)).toBeLessThanOrEqual(0.8)
  })

  it('ShinyText: white → gold, ≥ 4 s por barrido; Aurora: paleta, amplitude ≤ 1, speed ≤ 0,6', () => {
    expect(CTA_SHINE).toMatchObject({ color: palette.white, shineColor: palette.gold })
    expect(CTA_SHINE.speed).toBeGreaterThanOrEqual(4)
    expect(AURORA.amplitude).toBeLessThanOrEqual(1)
    expect(AURORA.speed).toBeLessThanOrEqual(0.6)
    expect(AURORA.lightMode).toBe(true)
    for (const stop of AURORA.colorStops) expect(Object.values(palette)).toContain(stop)
  })
})

describe('Quién soy', () => {
  it('título h2, carrusel y resumen de content/ (Lorem ipsum)', () => {
    render(<App />)
    const heading = screen.getByRole('heading', { level: 2, name: sections.quienSoy.title })
    const section = heading.closest('section') as HTMLElement
    expect(section).toHaveClass('bg-ggr-950', 'surface-dark')
    for (const paragraph of quienSoy.summary) expect(section.textContent).toContain(paragraph)
  })

  it('AnimatedContent: una vez, distance ≤ 40, duration ≤ 0,8 y escalonado ≤ 0,1 s', () => {
    expect(REVEAL.distance).toBeLessThanOrEqual(40)
    expect(REVEAL.duration).toBeLessThanOrEqual(0.8)
    expect(REVEAL.stagger).toBeLessThanOrEqual(0.1)
  })
})

describe('Propuestas', () => {
  it('6 tarjetas con icono SVG, título h3 y texto, en rejilla de 1/2/3 columnas', () => {
    const { container } = render(<App />)
    const section = container.querySelector('section#propuestas') as HTMLElement
    expect(section).toHaveClass('bg-cream')
    const cards = section.querySelectorAll('li[data-proposal]')
    expect(cards).toHaveLength(6)
    expect(propuestas.axes).toHaveLength(6)
    const grid = section.querySelector('ul') as HTMLElement
    // C-2 (Fase 6): `grid-cols-1` = `minmax(0, 1fr)`; sin él, la pista crece hasta la palabra más larga.
    expect(grid.className).toMatch(/(^|\s)grid-cols-1(\s|$)/)
    expect(grid.className).toMatch(/\bmd:grid-cols-2\b/)
    expect(grid.className).toMatch(/\blg:grid-cols-3\b/)
    propuestas.axes.forEach((axis, index) => {
      const card = cards[index] as HTMLElement
      expect(card.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
      const title = within(card).getByRole('heading', { level: 3 })
      expect(title).toHaveTextContent(axis.title)
      expect(title.className).toMatch(/\bwrap-break-word\b/)
      expect(card.textContent).toContain(axis.text)
    })
  })

  it('SpotlightCard: las 3 capas del haz llevan aria-hidden y data-spotlight-idle, sin opacity-0', () => {
    const { container } = render(<Propuestas />)
    const layers = container.querySelectorAll('[data-spotlight-idle]')
    expect(layers).toHaveLength(6 * 3)
    for (const layer of layers) {
      expect(layer).toHaveAttribute('aria-hidden', 'true')
      expect(layer.childNodes).toHaveLength(0)
    }
    expect(container.querySelector('.opacity-0, .invisible')).toBeNull()
  })

  it('HTML del servidor: sin estados ocultos (D-7) salvo data-anim-pending', () => {
    const html = renderToString(<Propuestas />)
    expect(html).not.toMatch(/\bopacity-0\b|\binvisible\b|visibility\s*:\s*hidden/)
    expect(html).not.toMatch(/opacity\s*:\s*0(?![.\d])/)
    expect(html.match(/data-anim-pending=""/g)).toHaveLength(6)
  })

  it('haz de luz gold ≤ 25 % y superficies con la paleta (sin hex ni rgba)', () => {
    expect(SPOTLIGHT.spotlightColor).toBe(`color-mix(in srgb, ${palette.gold} 25%, transparent)`)
    expect(SPOTLIGHT.intensity).toBeLessThanOrEqual(1)
    const surfaces = Object.values(SPOTLIGHT_SURFACE as Record<string, string>)
    expect(surfaces).toHaveLength(3)
    for (const value of surfaces) {
      expect(value).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i)
      expect(value).toMatch(/var\(--color-(white|ggr-900|black)\)/)
    }
    const { container } = render(<Propuestas />)
    const card = container.querySelector('li[data-proposal] .isolate') as HTMLElement
    expect(card.style.getPropertyValue('--spotlight-card-surface')).toBe('var(--color-white)')
  })
})
