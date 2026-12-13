// URL del sitio y SEO generado desde site.ts (docs/wiki/02-arquitectura.md#url-del-sitio, I-14, I-17).
import { describe, expect, it, vi } from 'vitest'
import indexHtml from '../../index.html?raw'
import { site, type SiteConfig } from '@/config/site'
import { buildCname, buildHeadTags, buildRobotsTxt, buildSitemapXml, escapeHtml } from '@/lib/seo'
import { absoluteUrl, siteUrl } from '@/lib/site-url'

const FALLBACK = 'https://oscarnarvaez.github.io/guillermogarcia/'
const withDomain = (domain: string | null): SiteConfig => ({ ...site, domain })

describe('siteUrl()', () => {
  it('sin dominio usa la URL de respaldo de GitHub Pages', () => {
    expect(site.domain).toBeNull()
    expect(site.fallbackUrl).toBe(FALLBACK)
    expect(siteUrl()).toBe(FALLBACK)
  })

  it('con dominio usa https://<dominio>/ (normalizado)', () => {
    expect(siteUrl(withDomain('ejemplo.co'))).toBe('https://ejemplo.co/')
    expect(siteUrl(withDomain(' HTTPS://Ejemplo.co/ '))).toBe('https://ejemplo.co/')
  })

  it('rechaza un dominio inválido', () => {
    expect(() => siteUrl(withDomain('no es un dominio'))).toThrow()
    expect(() => siteUrl(withDomain('ejemplo.co/ruta'))).toThrow()
  })

  it('absoluteUrl() cuelga las rutas de siteUrl()', () => {
    expect(absoluteUrl('img/brand/og-image.jpg')).toBe(`${FALLBACK}img/brand/og-image.jpg`)
    expect(absoluteUrl('/sitemap.xml', withDomain('ejemplo.co'))).toBe(
      'https://ejemplo.co/sitemap.xml',
    )
  })
})

describe('buildHeadTags()', () => {
  const head = buildHeadTags()

  it('incluye título, descripción, canonical, Open Graph (es_CO) y X', () => {
    expect(head).toContain(`<title>${escapeHtml(site.seo.title)}</title>`)
    expect(head).toContain(
      `<meta name="description" content="${escapeHtml(site.seo.description)}" />`,
    )
    expect(head).toContain(`<link rel="canonical" href="${FALLBACK}" />`)
    expect(head).toContain(`<meta property="og:url" content="${FALLBACK}" />`)
    expect(head).toContain('<meta property="og:locale" content="es_CO" />')
    expect(head).toContain(
      `<meta property="og:image" content="${FALLBACK}img/brand/og-image.jpg" />`,
    )
    expect(head).toContain('<meta property="og:image:width" content="1200" />')
    expect(head).toContain('<meta property="og:image:height" content="630" />')
    expect(head).toContain('<meta name="twitter:card" content="summary_large_image" />')
  })

  it('con dominio, todas las URL absolutas usan el dominio', () => {
    const custom = buildHeadTags(withDomain('ejemplo.co'))
    expect(custom).toContain('<link rel="canonical" href="https://ejemplo.co/" />')
    expect(custom).toContain('content="https://ejemplo.co/img/brand/og-image.jpg"')
    expect(custom).not.toContain(FALLBACK)
  })

  it('no publica valores null (I-14)', () => {
    expect(head).not.toMatch(/\bnull\b|\bundefined\b/)
  })

  it('escapa los textos de site.ts', () => {
    const tricky: SiteConfig = { ...site, seo: { ...site.seo, title: 'A "B" <C> & \'D\'' } }
    expect(buildHeadTags(tricky)).toContain(
      '<title>A &quot;B&quot; &lt;C&gt; &amp; &#39;D&#39;</title>',
    )
  })
})

describe('robots.txt, sitemap.xml y CNAME', () => {
  it('robots.txt siempre incluye Sitemap: con siteUrl()', () => {
    expect(buildRobotsTxt()).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${FALLBACK}sitemap.xml\n`)
  })

  it('sitemap.xml siempre usa siteUrl()', () => {
    const xml = buildSitemapXml('2026-12-13')
    expect(xml).toContain(`<loc>${FALLBACK}</loc>`)
    expect(xml).toContain('<lastmod>2026-12-13</lastmod>')
    expect(() => buildSitemapXml('13/12/2026')).toThrow()
  })

  it('CNAME solo existe si hay dominio', () => {
    expect(buildCname()).toBeNull()
    expect(buildCname(withDomain('Ejemplo.co'))).toBe('ejemplo.co\n')
  })
})

describe('T-17 · index.html', () => {
  // Los elementos de un documento de DOMParser no tienen `defaultView`: jest-dom no los acepta, así
  // que aquí se comparan atributos directamente.
  const doc = new DOMParser().parseFromString(indexHtml, 'text/html')

  it('declara lang="es" y arranca con la clase no-js', () => {
    expect(doc.documentElement.getAttribute('lang')).toBe('es')
    expect(doc.documentElement.classList.contains('no-js')).toBe(true)
  })

  it('el primer script del <head> cambia no-js por js, con la red de seguridad de 4 s', () => {
    const firstScript = doc.head.querySelector('script')
    expect(firstScript?.hasAttribute('src')).toBe(false)
    const code = firstScript?.textContent ?? ''
    expect(code).toMatch(/replace\(\s*'no-js'\s*,\s*'js'\s*\)/)
    expect(code).toMatch(/setTimeout\(/)
    expect(code).toMatch(/\b4000\b/)
    expect(code).toMatch(/hasAttribute\(\s*'data-hydrated'\s*\)/)
    expect(code).toMatch(/classList\.remove\(\s*'js'\s*\)/)
  })

  it('el script en línea va al principio del <head> (justo tras meta charset)', () => {
    const children = [...doc.head.children]
    expect(children[0]?.matches('meta[charset]')).toBe(true)
    expect(children[1]?.tagName).toBe('SCRIPT')
  })

  it('red de seguridad: sin data-hydrated a los 4 s quita `js`; con data-hydrated la mantiene', () => {
    const code = doc.head.querySelector('script')?.textContent ?? ''
    const html = document.documentElement
    vi.useFakeTimers()
    try {
      for (const hydrated of [false, true]) {
        html.className = 'no-js'
        html.removeAttribute('data-hydrated')
        new Function(code)()
        expect(html).toHaveClass('js')
        if (hydrated) html.setAttribute('data-hydrated', '')
        vi.advanceTimersByTime(4000)
        expect(html.classList.contains('js')).toBe(hydrated)
      }
    } finally {
      vi.useRealTimers()
      html.className = ''
      html.removeAttribute('data-hydrated')
    }
  })

  it('tiene los marcadores del prerender, una sola vez cada uno', () => {
    expect(indexHtml.split('<!--app-head-->')).toHaveLength(2)
    expect(indexHtml.split('<!--app-html-->')).toHaveLength(2)
    expect(doc.querySelector('#root')).not.toBeNull()
  })
})
