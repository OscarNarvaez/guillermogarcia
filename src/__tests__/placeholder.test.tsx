// O-1 de la verificación de la Fase 6 (WCAG 1.4.4): con el texto al 200 % en 320–375 px, el marcador grande de
// PlaceholderMedia (diapositivas de Quién soy, tarjetón de ¿Cómo votar?) recortaba su texto, porque su margen
// lateral iba en rem (`px-14`: 112 px por lado al 200 %). Ahora es fijo en px por debajo de `sm` y los textos se
// parten si una palabra no cabe. Se comprueba en el navegador (R-1); aquí, las clases que lo garantizan.
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { QuienSoy } from '@/components/sections/QuienSoy'
import { SalaPrensa } from '@/components/sections/SalaPrensa'
import { EmbedFacade } from '@/components/ui/EmbedFacade'
import { PlaceholderMedia } from '@/components/ui/PlaceholderMedia'
import { prensa } from '@/content/prensa'
import { ui } from '@/content/ui'

describe('PlaceholderMedia · texto ampliado (O-1 de la Fase 6)', () => {
  it('marcador grande: margen lateral fijo en px en móvil, rem solo desde sm, y textos que se parten', () => {
    render(<PlaceholderMedia image={null} title="Lorem ipsum: el tarjetón" />)
    const caption = screen.getByText(ui.imageComingSoon)
    const title = screen.getByText('Lorem ipsum: el tarjetón')
    const box = title.parentElement!
    expect(box).toHaveClass('px-[48px]', 'sm:px-14', 'min-w-0', 'max-w-full')
    expect(box).not.toHaveClass('px-14')
    for (const text of [title, caption]) expect(text).toHaveClass('wrap-anywhere', 'max-w-full')
    // Crece en alto con el texto ampliado: `overflow-clip` no es un contenedor de desplazamiento, así que la
    // caja 16:9 toma como altura mínima la de su contenido (con `overflow-hidden` se quedaba en 16:9 y lo recortaba).
    const media = screen.getByRole('img')
    expect(media).toHaveClass('aspect-video', 'overflow-clip')
    expect(media).not.toHaveClass('overflow-hidden')
  })

  it('marcador compacto: su rótulo se parte, crece en alto (overflow-clip) y su icono va en px (C-7 de la Fase 7)', () => {
    render(<PlaceholderMedia image={null} title="Nota" kind="video" size="compact" />)
    expect(screen.getByText(ui.videoComingSoon)).toHaveClass('wrap-anywhere', 'max-w-full')
    const media = screen.getByRole('img')
    expect(media).toHaveClass('aspect-video', 'overflow-clip')
    expect(media).not.toHaveClass('overflow-hidden')
    const icon = media.querySelector('svg')
    expect(icon).toHaveClass('size-[32px]')
    expect(icon).not.toHaveClass('size-8')
  })
})

describe('Texto ampliado (C-7 y C-8 del centinela de la Fase 7)', () => {
  it('la fachada de video sin miniatura crece con su marcador (overflow-clip)', () => {
    const { container } = render(
      <EmbedFacade videoId={null} title="Nota" thumbnail={null} tone={0} />,
    )
    const box = container.firstElementChild
    expect(box).toHaveClass('aspect-video', 'overflow-clip')
    expect(box).not.toHaveClass('overflow-hidden')
  })

  it('las flechas de las diapositivas van en px por debajo de md (botón 36 px a 8 px del borde, icono 20 px)', () => {
    render(<QuienSoy />)
    for (const [label, side] of [
      [ui.previousSlide, 'left'],
      [ui.nextSlide, 'right'],
    ] as const) {
      const button = screen.getByRole('button', { name: label })
      expect(button).toHaveClass('size-[36px]', `${side}-[8px]`, 'md:size-11', `md:${side}-4`)
      expect(button).not.toHaveClass('size-9', `${side}-2`)
      expect(button.querySelector('svg')).toHaveClass('size-[20px]', 'md:size-5')
    }
  })

  it('el resumen de las notas de prensa parte palabras largas', () => {
    render(<SalaPrensa />)
    const item = prensa.items[0]!
    expect(screen.getByText(item.summary)).toHaveClass('wrap-break-word', 'hyphens-auto')
  })
})
