// SEO de cada página (02, «Páginas» y «SEO y datos estructurados»; D-8): título, descripción, canonical, `hreflang`,
// `og:url` y JSON-LD propios de cada página (con los mismos Organization, WebSite y Person del sitio, ProfilePage en
// «Trayectoria» y migas de pan en las subpáginas), sitemap con las tres URL y `twitter:site` con el perfil de X.
// Como seo.test.ts, no depende del valor real de `site.domain`: se prueban los dos casos de 02 y el sitio real.
import { describe, expect, it } from 'vitest'
import { site, type SiteConfig } from '@/config/site'
import { pages } from '@/content/pages'
import { PAGE_IDS, type PageId } from '@/lib/pages'
import { buildHeadTags, buildSitemapXml, escapeHtml, pageMeta, pageUrl } from '@/lib/seo'
import { siteUrl } from '@/lib/site-url'
import { buildStructuredData, type JsonLdNode } from '@/lib/structured-data'
import { jsonLdDateModified, jsonLdProblems } from '../../scripts/json-ld.mjs'

const FALLBACK = 'https://oscarnarvaez.github.io/guillermogarcia/'
const DOMAIN_URL = 'https://ejemplo.co/'
const withDomain = (domain: string | null): SiteConfig => ({ ...site, domain })
const CASES: readonly (readonly [string, SiteConfig, string])[] = [
  ['sin dominio → fallbackUrl', withDomain(null), FALLBACK],
  ['con dominio', withDomain('ejemplo.co'), DOMAIN_URL],
  ['sitio real', site, siteUrl()],
]
const DATE = '2026-12-15'

/** HTML mínimo con el <head> de una página, como lo deja el prerender. */
const htmlOf = (config: SiteConfig, page: PageId) =>
  `<html><head>${buildHeadTags(config, { page, dateModified: DATE })}</head></html>`

const nodes = (config: SiteConfig, page: PageId) =>
  buildStructuredData({ config, page, dateModified: DATE })['@graph']
const nodeOf = (graph: readonly JsonLdNode[], type: string) =>
  graph.find((node) => node['@type'] === type)

describe.each(CASES)('URL de cada página · %s', (_label, config, base) => {
  it('inicio en la raíz; subpáginas sin .html (GitHub Pages sirve /trayectoria con trayectoria.html)', () => {
    expect(pageUrl('inicio', config)).toBe(base)
    expect(pageUrl('trayectoria', config)).toBe(`${base}trayectoria`)
    expect(pageUrl('gestion', config)).toBe(`${base}gestion`)
  })

  it.each(PAGE_IDS)(
    '%s: canonical, hreflang y og:url con su URL; título y descripción propios',
    (page) => {
      const head = buildHeadTags(config, { page })
      const url = pageUrl(page, config)
      const { title, description } = pageMeta(page, config)
      expect(head).toContain(`<link rel="canonical" href="${url}" />`)
      expect(head).toContain(`<link rel="alternate" hreflang="es-CO" href="${url}" />`)
      expect(head).toContain(`<link rel="alternate" hreflang="x-default" href="${url}" />`)
      expect(head).toContain(`<meta property="og:url" content="${url}" />`)
      expect(head).toContain(`<title>${escapeHtml(title)}</title>`)
      expect(head).toContain(`<meta name="description" content="${escapeHtml(description)}" />`)
      expect(head).toContain(`<meta property="og:title" content="${escapeHtml(title)}" />`)
      // El sitemap y la imagen de las vistas previas son los del sitio.
      expect(head).toContain(`href="${base}sitemap.xml"`)
      expect(head).toContain(`content="${base}img/brand/og-image.jpg"`)
    },
  )

  it.each(PAGE_IDS)(
    '%s: el JSON-LD pasa D-8 (con los @id del sitio permitidos) y su fecha es la del sitemap',
    (page) => {
      const html = htmlOf(config, page)
      expect(jsonLdProblems(html, { siteUrl: base }).problems).toEqual([])
      expect(jsonLdDateModified(html)).toBe(DATE)
      const sitemap = buildSitemapXml(DATE, config)
      expect(sitemap).toContain(`<loc>${pageUrl(page, config)}</loc>`)
    },
  )

  it('subpáginas: los mismos Organization, WebSite y Person del sitio; su página y sus migas de pan', () => {
    const home = nodes(config, 'inicio')
    for (const page of ['trayectoria', 'gestion'] as const) {
      const graph = nodes(config, page)
      const url = pageUrl(page, config)
      for (const type of ['Organization', 'WebSite', 'Person']) {
        expect(nodeOf(graph, type), `${page} ${type}`).toEqual(nodeOf(home, type))
      }
      const webpage = graph.find((node) => node['@id'] === `${url}#webpage`)
      expect(webpage?.['@type']).toBe(page === 'trayectoria' ? 'ProfilePage' : 'WebPage')
      expect(webpage).toMatchObject({
        url,
        name: pages[page].title,
        description: pages[page].description,
        isPartOf: { '@id': `${base}#website` },
        about: { '@id': `${base}#person` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        dateModified: DATE,
      })
      if (page === 'trayectoria') expect(webpage?.mainEntity).toEqual({ '@id': `${base}#person` })
      else expect(webpage).not.toHaveProperty('mainEntity')
      expect(nodeOf(graph, 'BreadcrumbList')).toEqual({
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: base },
          { '@type': 'ListItem', position: 2, name: pages[page].name, item: url },
        ],
      })
      // La Sala de prensa y los videos solo van en el inicio.
      expect(nodeOf(graph, 'ItemList')).toBeUndefined()
      expect(nodeOf(graph, 'VideoObject')).toBeUndefined()
    }
    // El inicio no cambia: WebPage en la raíz, sin migas de pan.
    expect(nodeOf(home, 'WebPage')).not.toHaveProperty('breadcrumb')
    expect(nodeOf(home, 'BreadcrumbList')).toBeUndefined()
  })

  it('sitemap.xml: las tres URL, cada una una vez, con el mismo lastmod; imágenes solo en el inicio', () => {
    const xml = buildSitemapXml(DATE, config)
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
    expect(locs).toEqual(PAGE_IDS.map((page) => pageUrl(page, config)))
    expect(xml.match(/<lastmod>2026-12-15<\/lastmod>/g)).toHaveLength(3)
    const blocks = xml.split('<url>').slice(1)
    expect(blocks[0]).toContain('<image:image>')
    expect(blocks[0]).toContain('<priority>1.0</priority>')
    for (const block of blocks.slice(1)) {
      expect(block).not.toContain('<image:image>')
      expect(block).toContain('<priority>0.8</priority>')
    }
  })
})

describe('JSON-LD de las subpáginas · comprobación D-8', () => {
  it('sin la URL del sitio, los nodos compartidos (con @id del sitio) no pasan: hace falta siteUrl', () => {
    const html = htmlOf(site, 'gestion')
    expect(jsonLdProblems(html).problems.join(' ')).toMatch(/no empieza por/)
    expect(jsonLdProblems(html, { siteUrl: siteUrl() }).problems).toEqual([])
  })

  it('rechaza un @id de otra subpágina y una miga de pan con URL relativa', () => {
    const good = htmlOf(site, 'trayectoria')
    const otherPage = good.replace(
      `${pageUrl('trayectoria')}#breadcrumb`,
      `${pageUrl('gestion')}#breadcrumb`,
    )
    expect(jsonLdProblems(otherPage, { siteUrl: siteUrl() }).problems.length).toBeGreaterThan(0)
    const relative = good.replace(`"item":"${pageUrl('trayectoria')}"`, '"item":"trayectoria"')
    expect(relative).not.toBe(good)
    expect(jsonLdProblems(relative, { siteUrl: siteUrl() }).problems.join(' ')).toMatch(
      /URL no absoluta/,
    )
  })

  it('una página sin nodo de página (WebPage o ProfilePage) no pasa', () => {
    const html = htmlOf(site, 'trayectoria').replace('"@type":"ProfilePage"', '"@type":"Thing"')
    expect(jsonLdProblems(html, { siteUrl: siteUrl() }).problems).toContain('falta el nodo WebPage')
  })
})

describe('X en site.ts (decisión del cliente, 2026-12-15)', () => {
  it('perfil @GGarciaRealpe: twitter:site en todas las páginas y en sameAs de Person y Organization', () => {
    expect(site.social.x).toBe('https://x.com/GGarciaRealpe')
    for (const page of PAGE_IDS) {
      expect(buildHeadTags(site, { page })).toContain(
        '<meta name="twitter:site" content="@GGarciaRealpe" />',
      )
      const graph = nodes(site, page)
      expect(nodeOf(graph, 'Person')?.sameAs).toContain(site.social.x)
      expect(nodeOf(graph, 'Organization')?.sameAs).toContain(site.social.x)
    }
  })
})
