// T-3 (I-3): App renderiza las secciones con sus IDs y cada href="#…" de la navbar, del menú móvil y del footer
// apunta a un ID que existe. T-5 (I-5): todo enlace externo lleva target="_blank" y rel="noopener noreferrer".
// Aquí site.ts se sustituye por una versión con TODOS los datos rellenos (WhatsApp y redes), para que T-5
// cubra los enlaces que hoy no se renderizan por ser null.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { site } from '@/config/site'
import { navigation } from '@/content/navigation'
import { heroId, sections } from '@/content/sections'
import { ui } from '@/content/ui'

vi.mock('@/config/site', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/config/site')>()
  return {
    site: {
      ...original.site,
      whatsapp: { ...original.site.whatsapp, number: '+57 300 123 4567' },
      social: {
        facebook: 'https://www.facebook.com/ejemplo',
        instagram: 'https://www.instagram.com/ejemplo',
        threads: 'https://www.threads.com/@ejemplo',
        x: 'https://x.com/ejemplo',
        tiktok: 'https://www.tiktok.com/@ejemplo',
        youtube: 'https://www.youtube.com/@ejemplo',
        linktree: 'https://linktr.ee/ejemplo',
      },
    },
  }
})

/** Anclas de la wiki (03-secciones), escritas aquí a propósito: no se renombran. */
const WIKI_ANCHORS = ['quien-soy', 'propuestas', 'como-votar', 'noticias']

function internalHrefs(root: ParentNode): string[] {
  return [...root.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].map(
    (link) => link.getAttribute('href') ?? '',
  )
}

describe('T-3 · secciones y anclas', () => {
  it('App renderiza #inicio y las cuatro secciones de la wiki, en orden, dentro de <main>', () => {
    const { container } = render(<App />)
    const main = container.querySelector('main#contenido-principal')
    expect(main).not.toBeNull()
    const ids = [...(main?.querySelectorAll(':scope > section[id]') ?? [])].map((s) => s.id)
    expect(ids).toEqual([heroId, ...WIKI_ANCHORS])
    expect(Object.values(sections).map((section) => section.id)).toEqual(WIKI_ANCHORS)
  })

  it('cada sección esqueleto tiene su <h2> de content/ (sin scroll-margin-top propio: ver C-6)', () => {
    render(<App />)
    for (const section of Object.values(sections)) {
      const heading = screen.getByRole('heading', { level: 2, name: section.title })
      const element = heading.closest('section')
      expect(element?.id).toBe(section.id)
      expect(element).toHaveAttribute('aria-labelledby', heading.id)
      // C-2 (Fase 6): con el texto al 200 % en móvil, un título largo se parte en vez de desbordar.
      expect(heading.className).toMatch(/\bwrap-break-word\b/)
      // Con `scroll-padding-top` en html, un `scroll-mt-*` sumaría el desfase dos veces.
      expect(element?.className).not.toMatch(/\bscroll-mt-/)
    }
  })

  it('C-6 (Fase 6) · html tiene scroll-padding-top igual a la altura de la navbar (anclas y foco)', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
    const html = /@layer base\s*\{\s*html\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(html).toMatch(/scroll-padding-top:\s*--spacing\(18\);/)
    const { container } = render(<App />)
    const bar = container.querySelector('header .h-18')
    expect(bar, 'la barra de la navbar mide h-18').not.toBeNull()
    expect(container.querySelectorAll('[class*="scroll-mt-"]')).toHaveLength(0)
  })

  it('la navbar y el footer enlazan las cuatro secciones, y cada href="#…" existe', () => {
    const { container } = render(<App />)
    const header = container.querySelector('header')
    const footer = container.querySelector('footer')
    expect(header && footer).toBeTruthy()

    const navHrefs = internalHrefs(within(header as HTMLElement).getByRole('navigation'))
    const footerHrefs = internalHrefs(footer as HTMLElement)
    expect(navHrefs).toEqual(WIKI_ANCHORS.map((id) => `#${id}`))
    expect(footerHrefs).toEqual(WIKI_ANCHORS.map((id) => `#${id}`))
    expect(navigation.map((link) => link.href)).toEqual(navHrefs)

    for (const href of internalHrefs(container)) {
      expect(container.querySelector(href), href).not.toBeNull()
    }
  })

  it('los enlaces del menú móvil abierto también apuntan a IDs existentes', () => {
    const { container } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: ui.openMenu }))
    const dialog = screen.getByRole('dialog', { name: ui.menu })
    const hrefs = internalHrefs(dialog)
    expect(hrefs).toEqual(WIKI_ANCHORS.map((id) => `#${id}`))
    for (const href of hrefs) expect(container.querySelector(href), href).not.toBeNull()
  })

  it('el SkipLink apunta al <main>', () => {
    render(<App />)
    const skip = screen.getByRole('link', { name: ui.skipToContent })
    expect(skip).toHaveAttribute('href', '#contenido-principal')
    expect(document.querySelector('#contenido-principal')?.tagName).toBe('MAIN')
  })
})

describe('T-5 · enlaces externos', () => {
  function externalLinks(root: ParentNode): HTMLAnchorElement[] {
    return [...root.querySelectorAll<HTMLAnchorElement>('a[href]')].filter((link) =>
      /^(?:https?:)?\/\//i.test(link.getAttribute('href') ?? ''),
    )
  }

  function expectSafe(links: HTMLAnchorElement[]) {
    for (const link of links) {
      expect(link, link.href).toHaveAttribute('target', '_blank')
      const rel = (link.getAttribute('rel') ?? '').split(/\s+/)
      expect(rel, link.href).toEqual(expect.arrayContaining(['noopener', 'noreferrer']))
    }
  }

  it('con todos los datos rellenos: CTA, WhatsApp, las 7 redes (Threads incluida) y crédito llevan target y rel', () => {
    const { container } = render(<App />)
    const links = externalLinks(container)
    const hrefs = links.map((link) => link.getAttribute('href'))
    // CTA de la navbar + botón flotante (mismo enlace), 7 redes y el crédito de ZOKY.
    expect(
      hrefs.filter((href) => href?.startsWith('https://wa.me/573001234567?text=')),
    ).toHaveLength(2)
    expect(hrefs).toEqual(expect.arrayContaining(Object.values(site.social)))
    expect(hrefs).toContain(site.credits.url)
    expect(Object.keys(site.social)).toHaveLength(7)
    expect(hrefs).toContain('https://www.threads.com/@ejemplo')
    expect(links).toHaveLength(2 + 7 + 1)
    expectSafe(links)
  })

  it('también en el menú móvil (CTA "Escríbenos")', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: ui.openMenu }))
    const links = externalLinks(screen.getByRole('dialog'))
    expect(links).toHaveLength(1)
    expectSafe(links)
  })
})
