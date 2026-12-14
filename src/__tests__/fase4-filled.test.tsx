// Fase 4 con contenido «real» simulado (src/content/prensa.ts y comoVotar.ts sustituidos por versiones con todos
// los datos rellenos), para cubrir lo que hoy no se publica por ser null:
// - T-5 (I-5): los enlaces de Facebook y de las notas abren en otra pestaña con rel="noopener noreferrer";
// - T-4 (I-4): las <img> (propias y miniaturas de YouTube) tienen alt, width y height, y van con loading="lazy";
// - 05 regla 5 / D-7: el HTML del servidor no tiene ningún <iframe> ni nada de Facebook (sin SDK ni iframe);
//   la única petición a terceros posible antes del clic es la miniatura de i.ytimg.com;
// - ¿Cómo votar?: con video, el teléfono monta LazyVideo sin fuente en el HTML inicial.
import { act, render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { comoVotar } from '@/content/comoVotar'
import { prensa } from '@/content/prensa'
import { sections } from '@/content/sections'
import { ui } from '@/content/ui'

vi.mock('@/content/prensa', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/content/prensa')>()
  const base = { summary: 'Resumen de prueba.', date: '2026-01-21' }
  return {
    prensa: {
      ...original.prensa,
      items: [
        {
          ...base,
          id: 'fb',
          kind: 'facebook',
          title: 'Publicación en Facebook',
          url: 'https://www.facebook.com/ejemplo/videos/123',
          image: { src: 'img/prensa/fb.webp', width: 1280, height: 720, alt: 'Foto del evento' },
        },
        {
          ...base,
          id: 'nota',
          kind: 'link',
          title: 'Nota de prensa',
          url: 'https://www.ejemplo.com/nota',
          image: {
            src: 'img/prensa/nota.webp',
            width: 1280,
            height: 720,
            alt: 'Portada de la nota',
          },
        },
        {
          ...base,
          id: 'yt',
          kind: 'youtube',
          title: 'Entrevista en video',
          videoId: 'abcDEF123_-',
          thumbnail: null,
        },
      ],
    },
  }
})

vi.mock('@/content/comoVotar', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/content/comoVotar')>()
  return {
    comoVotar: {
      ...original.comoVotar,
      ballot: {
        title: 'Tarjetón',
        image: { src: 'img/como-votar/tarjeton.webp', width: 1600, height: 900, alt: 'Tarjetón' },
      },
      video: {
        src: 'video/como-votar.mp4',
        type: 'video/mp4',
        poster: 'img/como-votar/poster.webp',
        width: 720,
        height: 1280,
        title: 'Así se vota',
        captions: 'video/como-votar.vtt',
        autoplay: false,
      },
    },
  }
})

function externalLinks(root: ParentNode): HTMLAnchorElement[] {
  return [...root.querySelectorAll<HTMLAnchorElement>('a[href]')].filter((link) =>
    /^(?:https?:)?\/\//i.test(link.getAttribute('href') ?? ''),
  )
}

describe('Sala de prensa con datos rellenos', () => {
  it('T-5 · Facebook y la nota abren en otra pestaña con rel="noopener noreferrer" y nombre accesible', () => {
    vi.stubEnv('DEV', false)
    const { container } = render(<App />)
    const noticias = container.querySelector(`#${sections.prensa.id}`) as HTMLElement
    const links = externalLinks(noticias)
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      'https://www.facebook.com/ejemplo/videos/123',
      'https://www.ejemplo.com/nota',
    ])
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank')
      const rel = (link.getAttribute('rel') ?? '').split(/\s+/)
      expect(rel).toEqual(expect.arrayContaining(['noopener', 'noreferrer']))
      expect(link.getAttribute('aria-label')).toContain(ui.opensInNewTab)
    }
    expect(within(noticias).getByRole('link', { name: new RegExp(`^${ui.watchOnFacebook}`) }))
    expect(within(noticias).getByRole('link', { name: new RegExp(`^${ui.readArticle}`) }))
  })

  it('T-4 · imágenes con alt, width y height, diferidas; la de YouTube, de i.ytimg.com', () => {
    const { container } = render(<App />)
    const noticias = container.querySelector(`#${sections.prensa.id}`) as HTMLElement
    const images = [...noticias.querySelectorAll('img')]
    expect(images).toHaveLength(3)
    for (const img of images) {
      expect(img).toHaveAttribute('alt')
      expect(img).toHaveAttribute('width')
      expect(img).toHaveAttribute('height')
      expect(img).toHaveAttribute('loading', 'lazy')
    }
    const hosts = images.map((img) => img.getAttribute('src') ?? '')
    expect(hosts).toEqual([
      './img/prensa/fb.webp',
      './img/prensa/nota.webp',
      'https://i.ytimg.com/vi/abcDEF123_-/hqdefault.jpg',
    ])
  })

  it('HTML del servidor: sin <iframe>, sin Facebook embebido; el iframe solo aparece al hacer clic', () => {
    const html = renderToString(<App />)
    expect(html).not.toMatch(/<iframe/i)
    expect(html).not.toMatch(
      /facebook\.com\/plugins|connect\.facebook\.net|youtube-nocookie|youtube\.com\/embed/,
    )
    // Recursos de terceros que se pedirían al cargar: solo la miniatura de YouTube.
    const thirdParty = [...html.matchAll(/\s(?:src|srcSet|poster)="(https?:\/\/[^"]+)"/gi)].map(
      (match) => new URL(match[1] ?? '').hostname,
    )
    expect(new Set(thirdParty)).toEqual(new Set(['i.ytimg.com']))

    const { container } = render(<App />)
    expect(container.querySelector('iframe')).toBeNull()
    act(() =>
      screen.getByRole('button', { name: `${ui.playVideo}: ${prensa.items[2]?.title}` }).click(),
    )
    const frames = container.querySelectorAll('iframe')
    expect(frames).toHaveLength(1)
    expect(new URL(frames[0]?.getAttribute('src') ?? '').hostname).toBe('www.youtube-nocookie.com')
  })
})

describe('¿Cómo votar? con imagen y video', () => {
  it('tarjetón como <img> diferida y teléfono con LazyVideo sin fuente en el HTML inicial', () => {
    const html = renderToString(<App />)
    expect(html).toContain('src="./img/como-votar/tarjeton.webp"')
    expect(html).toMatch(/<video[^>]*preload="none"/)
    expect(html).not.toContain('como-votar.mp4')

    vi.stubEnv('DEV', false)
    const { container } = render(<App />)
    const votar = container.querySelector(`#${sections.comoVotar.id}`) as HTMLElement
    const phone = votar.querySelector('[data-phone]') as HTMLElement
    const video = phone.querySelector('video') as HTMLVideoElement
    expect(video).toHaveAttribute('aria-label', comoVotar.video?.title)
    expect(video.querySelector('source')).toBeNull()
    expect(within(phone).getByRole('button', { name: `${ui.playVideo}: Así se vota` }))
    expect(phone.textContent).not.toContain(ui.pending)
  })
})
