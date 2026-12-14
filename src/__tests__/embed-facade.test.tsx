// Fachada de clic para cargar de YouTube (03-secciones, «Sala de prensa»; 05 regla 5; D-7; I-18): el HTML del
// servidor y cualquier render sin clic NO tienen <iframe>; la miniatura de i.ytimg.com va con loading="lazy";
// el botón «Reproducir el video: <título>» crea, al hacer clic, un iframe de youtube-nocookie.com con title,
// allow mínimo, allowfullscreen, loading="lazy" y referrerpolicy, y le pasa el foco. Con el id en null se
// aplica la política de pendientes (I-14): en producción, sin botón; en desarrollo, «Pendiente» desactivado.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { EmbedFacade } from '@/components/ui/EmbedFacade'
import { ui } from '@/content/ui'
import {
  YOUTUBE_ALLOW,
  YOUTUBE_EMBED_ORIGIN,
  YOUTUBE_ID_PATTERN,
  youtubeEmbedUrl,
  youtubeThumbnailUrl,
} from '@/lib/youtube'

const ID = 'abcDEF123_-'
const TITLE = 'Entrevista de prueba'
const PLAY = `${ui.playVideo}: ${TITLE}`

describe('EmbedFacade · antes del clic', () => {
  it('HTML del servidor: sin <iframe>, miniatura de i.ytimg.com diferida y botón con nombre', () => {
    const html = renderToString(<EmbedFacade videoId={ID} title={TITLE} thumbnail={null} />)
    expect(html).not.toMatch(/<iframe/i)
    expect(html).not.toContain('youtube-nocookie')
    expect(html).toContain(`src="${youtubeThumbnailUrl(ID)}"`)
    expect(html).toMatch(/loading="lazy"/)
    expect(html).toContain(`aria-label="${PLAY}"`)
  })

  it('render del cliente: ni iframe ni peticiones al reproductor hasta el clic', () => {
    const { container } = render(<EmbedFacade videoId={ID} title={TITLE} thumbnail={null} />)
    expect(container.querySelector('iframe')).toBeNull()
    const img = container.querySelector('img') as HTMLImageElement
    expect(img.getAttribute('src')).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`)
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('decoding', 'async')
    expect(img).toHaveAttribute('alt', '')
    expect(img).toHaveAttribute('width')
    expect(img).toHaveAttribute('height')
    // El botón es un <button> real (teclado: Tab + Enter/Espacio) y no funciona sin JS (P-5).
    const button = screen.getByRole('button', { name: PLAY })
    expect(button.tagName).toBe('BUTTON')
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveAttribute('data-requires-js')
  })

  it('con miniatura propia no pide nada a i.ytimg.com', () => {
    const { container } = render(
      <EmbedFacade
        videoId={ID}
        title={TITLE}
        thumbnail={{ src: 'img/prensa/nota.webp', width: 1280, height: 720, alt: 'Nota' }}
      />,
    )
    const img = container.querySelector('img') as HTMLImageElement
    expect(img.getAttribute('src')).toBe('./img/prensa/nota.webp')
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(container.innerHTML).not.toContain('ytimg')
  })
})

describe('EmbedFacade · al hacer clic', () => {
  it('crea UN iframe de youtube-nocookie.com con title, allow mínimo, lazy y referrerpolicy, y lo enfoca', () => {
    const { container } = render(<EmbedFacade videoId={ID} title={TITLE} thumbnail={null} />)
    act(() => screen.getByRole('button', { name: PLAY }).click())
    const frames = container.querySelectorAll('iframe')
    expect(frames).toHaveLength(1)
    const frame = frames[0] as HTMLIFrameElement
    const src = frame.getAttribute('src') ?? ''
    expect(src).toBe(youtubeEmbedUrl(ID))
    expect(src.startsWith(`${YOUTUBE_EMBED_ORIGIN}/embed/${ID}?`)).toBe(true)
    expect(new URL(src).hostname).toBe('www.youtube-nocookie.com')
    expect(frame).toHaveAttribute('title', `${ui.youtubeVideo}: ${TITLE}`)
    expect(frame).toHaveAttribute('allow', YOUTUBE_ALLOW)
    expect(YOUTUBE_ALLOW.split(';').map((p) => p.trim())).toEqual([
      'autoplay',
      'encrypted-media',
      'picture-in-picture',
    ])
    expect(frame).toHaveAttribute('allowfullscreen')
    expect(frame).toHaveAttribute('loading', 'lazy')
    expect(frame).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
    expect(document.activeElement).toBe(frame)
    // La miniatura y el botón desaparecen; la caja 16:9 se mantiene (sin CLS).
    expect(container.querySelector('img')).toBeNull()
    expect(screen.queryByRole('button', { name: PLAY })).toBeNull()
    expect(frame.parentElement?.className).toMatch(/\baspect-video\b/)
  })

  it('el id se codifica en la URL y tiene el formato de YouTube', () => {
    expect(YOUTUBE_ID_PATTERN.test(ID)).toBe(true)
    expect(YOUTUBE_ID_PATTERN.test('corto')).toBe(false)
    expect(youtubeEmbedUrl('a b')).toContain('/embed/a%20b?')
  })
})

describe('EmbedFacade · id pendiente (null)', () => {
  it('producción: marcador, sin botón, sin «Pendiente», sin iframe ni miniatura de terceros', () => {
    vi.stubEnv('DEV', false)
    const { container } = render(<EmbedFacade videoId={null} title={TITLE} thumbnail={null} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(container.textContent).not.toContain(ui.pending)
    expect(container.querySelector('iframe, img')).toBeNull()
    expect(screen.getByRole('img', { name: new RegExp(ui.videoComingSoon) })).toBeVisible()
  })

  it('desarrollo: botón desactivado con «Pendiente» que no crea nada al pulsarlo', () => {
    vi.stubEnv('DEV', true)
    const { container } = render(<EmbedFacade videoId={null} title={TITLE} thumbnail={null} />)
    const button = screen.getByRole('button', { name: new RegExp(`^${ui.pending}`) })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('title', ui.pending)
    expect(button).toHaveTextContent(ui.pending)
    fireEvent.click(button)
    expect(container.querySelector('iframe')).toBeNull()
  })
})
