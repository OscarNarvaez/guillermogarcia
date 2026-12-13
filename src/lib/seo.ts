import { site, type SiteConfig } from '@/config/site'
import { absoluteUrl, customDomain, siteUrl } from '@/lib/site-url'

/**
 * Generadores de SEO a partir de site.ts, usados solo en el build (prerender y postbuild, a través de
 * src/entry-server.tsx); no forman parte del bundle del cliente. Funciones puras, sin efectos.
 * Todas las URL absolutas salen de `siteUrl()` (docs/wiki/02-arquitectura.md).
 */

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/** Escapa texto para insertarlo en HTML o XML (contenido y atributos). */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char)
}

function meta(attribute: 'name' | 'property', key: string, content: string): string {
  return `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`
}

/**
 * Etiquetas del `<head>` que el prerender inserta en el marcador `<!--app-head-->` de index.html:
 * título, descripción, canonical, Open Graph (con `og:locale` es_CO) y X/Twitter.
 */
export function buildHeadTags(config: SiteConfig = site): string {
  const url = siteUrl(config)
  const { title, description, locale, image } = config.seo
  const imageUrl = absoluteUrl(image.path, config)

  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'robots', 'index, follow, max-image-preview:large'),
    meta('name', 'author', config.name),
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', config.name),
    meta('property', 'og:locale', locale),
    meta('property', 'og:url', url),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:image', imageUrl),
    meta('property', 'og:image:type', image.type),
    meta('property', 'og:image:width', String(image.width)),
    meta('property', 'og:image:height', String(image.height)),
    meta('property', 'og:image:alt', image.alt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', imageUrl),
    meta('name', 'twitter:image:alt', image.alt),
    // Fase 5 — JSON-LD (Person, WebSite, WebPage, Organization): se añadirá aquí como
    // `<script type="application/ld+json">…</script>` generado desde `config` y con las URL de `siteUrl()`.
    // Lo inserta el prerender en el <head> como texto, fuera de React (I-6: ningún componente inyecta HTML).
  ]
  return tags.join('\n    ')
}

/** robots.txt: siempre, con la línea `Sitemap:` apuntando a `siteUrl()`. */
export function buildRobotsTxt(config: SiteConfig = site): string {
  return [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${absoluteUrl('sitemap.xml', config)}`,
    '',
  ].join('\n')
}

/** sitemap.xml: siempre, con la URL de `siteUrl()`. `lastmod` en formato AAAA-MM-DD. */
export function buildSitemapXml(lastmod: string, config: SiteConfig = site): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) {
    throw new Error(`lastmod debe tener el formato AAAA-MM-DD: "${lastmod}"`)
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url>',
    `    <loc>${escapeHtml(siteUrl(config))}</loc>`,
    `    <lastmod>${lastmod}</lastmod>`,
    '  </url>',
    '</urlset>',
    '',
  ].join('\n')
}

/** Contenido de `CNAME` (GitHub Pages): solo si hay dominio propio; si no, `null` y no se escribe. */
export function buildCname(config: SiteConfig = site): string | null {
  const domain = customDomain(config)
  return domain === null ? null : `${domain}\n`
}
