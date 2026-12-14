// URL del sitio y SEO generado desde site.ts (docs/wiki/02-arquitectura.md#url-del-sitio, I-14, I-17).
import { describe, expect, it, vi } from 'vitest'
import indexHtml from '../../index.html?raw'
import { site, type SiteConfig } from '@/config/site'
import { ui } from '@/content/ui'
import { palette } from '@/lib/palette'
import {
  build404Html,
  buildCname,
  buildHeadTags,
  buildRobotsTxt,
  buildSitemapXml,
  escapeHtml,
  pageImageUrls,
  ROBOTS_DIRECTIVES,
  xHandle,
} from '@/lib/seo'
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

  it('robots, región, hreflang y sitemap como en Gustavo (index.html:12, 33-38)', () => {
    expect(ROBOTS_DIRECTIVES).toBe(
      'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
    )
    expect(head).toContain(`<meta name="robots" content="${ROBOTS_DIRECTIVES}" />`)
    expect(head).toContain('<meta name="geo.region" content="CO-NAR" />')
    expect(head).toContain('<meta name="geo.placename" content="Nariño, Colombia" />')
    expect(head).toContain(`<link rel="alternate" hreflang="es-CO" href="${FALLBACK}" />`)
    expect(head).toContain(`<link rel="alternate" hreflang="x-default" href="${FALLBACK}" />`)
    expect(head).toContain(
      `<link rel="sitemap" type="application/xml" title="Sitemap" href="${FALLBACK}sitemap.xml" />`,
    )
  })

  it('canonical, og:url y el JSON-LD apuntan a la misma URL (siteUrl())', () => {
    const doc = new DOMParser().parseFromString(`<head>${head}</head>`, 'text/html')
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href')
    expect(doc.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(canonical)
    const scripts = doc.querySelectorAll('script[type="application/ld+json"]')
    expect(scripts).toHaveLength(1)
    const data = JSON.parse(scripts[0]?.textContent ?? '') as { '@graph': { url?: string }[] }
    expect(data['@graph'].filter((node) => node.url).map((node) => node.url)).toEqual(
      Array(4).fill(canonical),
    )
  })

  it('twitter:site solo si hay perfil de X (null → no se publica, I-14)', () => {
    expect(site.social.x).toBeNull()
    expect(head).not.toContain('twitter:site')
    const withX = buildHeadTags({
      ...site,
      social: { ...site.social, x: 'https://x.com/ggr_2027' },
    })
    expect(withX).toContain('<meta name="twitter:site" content="@ggr_2027" />')
    expect(xHandle('https://twitter.com/ejemplo/')).toBe('@ejemplo')
    expect(xHandle('https://www.x.com/ejemplo?lang=es')).toBe('@ejemplo')
    expect(xHandle('https://example.org/ejemplo')).toBeNull()
    expect(xHandle('https://x.com/')).toBeNull()
    expect(xHandle('no es una URL')).toBeNull()
    expect(xHandle(null)).toBeNull()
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

  it('sitemap.xml lista las imágenes de la página con URL absolutas (como Gustavo)', () => {
    const xml = buildSitemapXml('2026-12-13')
    expect(xml).toContain('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"')
    expect(xml).toContain(`<image:loc>${FALLBACK}img/brand/logo-1440.webp</image:loc>`)
    // Con el contenido actual (marcadores null), solo el logo.
    expect(pageImageUrls()).toEqual([`${FALLBACK}img/brand/logo-1440.webp`])
    const photo = { src: 'img/quien-soy/foto.webp', width: 1600, height: 900, alt: 'Foto' }
    expect(
      pageImageUrls(withDomain('ejemplo.co'), {
        slides: [{ id: 'a', title: 'A', image: photo }],
        ballot: null,
        press: [photo, null],
      }),
    ).toEqual([
      'https://ejemplo.co/img/brand/logo-1440.webp',
      'https://ejemplo.co/img/quien-soy/foto.webp',
    ])
    expect(
      new DOMParser().parseFromString(xml, 'application/xml').querySelector('parsererror'),
    ).toBeNull()
  })

  it('sitemap.xml incluye la imagen del tarjetón y las de la prensa, cada una por su lado (O-2 de la verificación)', () => {
    const image = (src: string) => ({ src, width: 1200, height: 800, alt: 'Imagen' })
    const urls = pageImageUrls(site, {
      slides: [],
      ballot: image('img/como-votar/tarjeton.webp'),
      press: [image('img/prensa/nota-1.webp'), null, image('img/prensa/nota-2.webp')],
    })
    expect(urls).toEqual([
      `${FALLBACK}img/brand/logo-1440.webp`,
      `${FALLBACK}img/como-votar/tarjeton.webp`,
      `${FALLBACK}img/prensa/nota-1.webp`,
      `${FALLBACK}img/prensa/nota-2.webp`,
    ])
    const xml = buildSitemapXml('2026-12-13', site, urls)
    for (const url of urls) expect(xml).toContain(`<image:loc>${url}</image:loc>`)
  })

  it('CNAME solo existe si hay dominio', () => {
    expect(buildCname()).toBeNull()
    expect(buildCname(withDomain('Ejemplo.co'))).toBe('ejemplo.co\n')
  })
})

describe('404.html (C-11 del centinela de la Fase 6)', () => {
  it('autónoma: sin scripts, hojas de estilo, imágenes ni rutas relativas; solo enlaza a siteUrl()', () => {
    for (const config of [site, withDomain('ejemplo.co')]) {
      const html = build404Html(config)
      expect(html).not.toMatch(/<(?:script|link|img|picture|iframe|video)\b/i)
      const urls = [...html.matchAll(/\s(?:href|src|srcset)="([^"]*)"/g)].map((match) => match[1])
      expect(urls).toEqual([siteUrl(config)])
    }
    expect(build404Html()).toContain(`<a href="${FALLBACK}">${ui.notFoundBack}</a>`)
    expect(build404Html(withDomain('ejemplo.co'))).toContain('<a href="https://ejemplo.co/">')
  })

  it('lang="es", noindex, un solo <h1> con el texto de ui.ts y colores solo de la paleta', () => {
    const html = build404Html()
    expect(html).toMatch(/^<!doctype html>\s*<html lang="es">/)
    expect(html).toContain('<meta name="robots" content="noindex" />')
    expect(html.match(/<h1\b/g)).toHaveLength(1)
    expect(html).toContain(`<h1>${ui.notFoundTitle}</h1>`)
    expect(html).toContain(`<title>${ui.notFoundTitle} · ${site.name}</title>`)
    const colors = new Set(Object.values(palette).map((hex) => hex.toLowerCase()))
    const used = html.match(/#[0-9a-f]{3,8}\b/gi) ?? []
    expect(used.length).toBeGreaterThan(0)
    for (const hex of used) expect(colors.has(hex.toLowerCase()), hex).toBe(true)
    expect(html).not.toMatch(/rgba?\(/)
  })

  it('texto al 200 % sin scroll horizontal (WCAG 1.4.10): el <main> de la rejilla puede encogerse y partir palabras', () => {
    // `body` es una rejilla centrada: sin `min-width: 0` el <main> toma el ancho mínimo de «ENCONTRADA»
    // y a 375 px con texto al 200 % desborda (460 px medidos en Brave).
    const main = /\n\s*main \{([^}]*)\}/.exec(build404Html())?.[1] ?? ''
    expect(main).toMatch(/(?:^|;)\s*width: 100%;/)
    expect(main).toMatch(/min-width: 0;/)
    expect(main).toMatch(/overflow-wrap: break-word;/)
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
