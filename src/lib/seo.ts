import { site, type SiteConfig } from '@/config/site'
import { comoVotar as comoVotarContent } from '@/content/comoVotar'
import type { MediaImage } from '@/content/media'
import { pages } from '@/content/pages'
import { prensa as prensaContent } from '@/content/prensa'
import { quienSoy, type CarouselSlide } from '@/content/quienSoy'
import { ui } from '@/content/ui'
import { PAGE_IDS, pagePath, type PageId } from '@/lib/pages'
import { palette } from '@/lib/palette'
import { absoluteUrl, customDomain, siteUrl } from '@/lib/site-url'
import {
  buildStructuredData,
  serializeJsonLd,
  type StructuredDataSources,
} from '@/lib/structured-data'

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

/** Directivas para los buscadores (las mismas que Gustavo, `index.html:12`). */
export const ROBOTS_DIRECTIVES =
  'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1'

/**
 * Usuario de X (`@usuario`) a partir de la URL del perfil (`https://x.com/usuario` o `twitter.com`), o
 * `null` si no hay perfil o la URL no es de un perfil. Para `twitter:site`.
 */
export function xHandle(profileUrl: string | null): string | null {
  if (profileUrl === null) return null
  let url: URL
  try {
    url = new URL(profileUrl)
  } catch {
    return null
  }
  if (!/^(?:www\.)?(?:x|twitter)\.com$/i.test(url.hostname)) return null
  const handle = url.pathname.split('/').filter(Boolean)[0] ?? ''
  return /^\w{1,15}$/.test(handle) ? `@${handle}` : null
}

/**
 * URL canónica de una página (02-arquitectura, «Páginas»): `siteUrl()` para el inicio y `siteUrl()` + `trayectoria`
 * (sin `.html`: GitHub Pages sirve `/trayectoria` con `trayectoria.html`) para las subpáginas.
 */
export function pageUrl(page: PageId = 'inicio', config: SiteConfig = site): string {
  return page === 'inicio' ? siteUrl(config) : absoluteUrl(pagePath(page), config)
}

/** Título y descripción de una página: los de `site.seo` en el inicio y los de `content/pages.ts` en las demás. */
export function pageMeta(
  page: PageId = 'inicio',
  config: SiteConfig = site,
): { readonly title: string; readonly description: string } {
  return page === 'inicio' ? config.seo : pages[page]
}

/** Opciones del `<head>` además de site.ts: página, contenido para el JSON-LD y fecha del build. */
export type HeadOptions = Partial<Omit<StructuredDataSources, 'config'>>

/**
 * Etiquetas del `<head>` que el prerender inserta en el marcador `<!--app-head-->` de cada página:
 * título, descripción, robots, canonical, `hreflang`, sitemap, región, Open Graph (con `og:locale` es_CO),
 * X/Twitter y el JSON-LD (src/lib/structured-data.ts). Equivalen a las de Gustavo (`index.html:5-193`).
 * Cada página lleva su título, su descripción y su URL (canonical, `hreflang` y `og:url`).
 */
export function buildHeadTags(config: SiteConfig = site, options: HeadOptions = {}): string {
  const url = pageUrl(options.page, config)
  const { title, description } = pageMeta(options.page, config)
  const { locale, image, region } = config.seo
  const imageUrl = absoluteUrl(image.path, config)
  const twitterSite = xHandle(config.social.x)
  const jsonLd = serializeJsonLd(buildStructuredData({ ...options, config }))

  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'robots', ROBOTS_DIRECTIVES),
    meta('name', 'author', config.name),
    meta('name', 'geo.region', region.code),
    meta('name', 'geo.placename', region.placename),
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    `<link rel="alternate" hreflang="es-CO" href="${escapeHtml(url)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(url)}" />`,
    `<link rel="sitemap" type="application/xml" title="Sitemap" href="${escapeHtml(absoluteUrl('sitemap.xml', config))}" />`,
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
    ...(twitterSite === null ? [] : [meta('name', 'twitter:site', twitterSite)]),
    // JSON-LD: lo inserta el prerender en el <head> como texto, fuera de React (I-6: ningún componente
    // inyecta HTML). `serializeJsonLd` escapa `<`, `>`, `&`, U+2028 y U+2029, así que no puede cerrar la etiqueta.
    `<script type="application/ld+json">${jsonLd}</script>`,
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

/** Imágenes propias del contenido que ya existen (las `null` no cuentan, I-14). */
export interface PageImageSources {
  readonly slides: readonly CarouselSlide[]
  readonly ballot: MediaImage | null
  readonly press: readonly (MediaImage | null)[]
}

const defaultPageImages: PageImageSources = {
  slides: quienSoy.slides,
  ballot: comoVotarContent.ballot.image,
  press: prensaContent.items.map((item) => (item.kind === 'youtube' ? item.thumbnail : item.image)),
}

/**
 * Imágenes de la página para el sitemap (`image:image`, como Gustavo): el logo del hero (su variante más
 * grande) y las imágenes propias del contenido que ya existan, sin repetir. URL absolutas con `siteUrl()`.
 */
export function pageImageUrls(
  config: SiteConfig = site,
  sources: PageImageSources = defaultPageImages,
): string[] {
  const largestLogo = Math.max(...config.logo.widths)
  const paths = [
    `${config.logo.basePath}-${largestLogo}.webp`,
    ...sources.slides.map((slide) => slide.image?.src ?? null),
    sources.ballot?.src ?? null,
    ...sources.press.map((image) => image?.src ?? null),
  ].filter((path): path is string => path !== null)
  return [...new Set(paths.map((path) => absoluteUrl(path, config)))]
}

/** Frecuencia y prioridad de cada página en el sitemap: el inicio cambia más y es la principal. */
const SITEMAP_ENTRY: Record<PageId, { readonly changefreq: string; readonly priority: string }> = {
  inicio: { changefreq: 'weekly', priority: '1.0' },
  trayectoria: { changefreq: 'monthly', priority: '0.8' },
  gestion: { changefreq: 'monthly', priority: '0.8' },
}

/**
 * sitemap.xml: siempre, con una `<url>` por página (02, «Páginas»): el inicio (`siteUrl()`) con sus imágenes
 * (extensión `image` de Google, como Gustavo) y cada subpágina con su URL canónica. Todas con el mismo `lastmod`
 * (AAAA-MM-DD), que es el `dateModified` del JSON-LD de cada página (D-8).
 */
export function buildSitemapXml(
  lastmod: string,
  config: SiteConfig = site,
  images: readonly string[] = pageImageUrls(config),
): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) {
    throw new Error(`lastmod debe tener el formato AAAA-MM-DD: "${lastmod}"`)
  }
  const urls = PAGE_IDS.flatMap((page) => [
    '  <url>',
    `    <loc>${escapeHtml(pageUrl(page, config))}</loc>`,
    `    <lastmod>${lastmod}</lastmod>`,
    `    <changefreq>${SITEMAP_ENTRY[page].changefreq}</changefreq>`,
    `    <priority>${SITEMAP_ENTRY[page].priority}</priority>`,
    ...(page === 'inicio' ? images : []).flatMap((image) => [
      '    <image:image>',
      `      <image:loc>${escapeHtml(image)}</image:loc>`,
      '    </image:image>',
    ]),
    '  </url>',
  ])
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

/** Contenido de `CNAME` (GitHub Pages): solo si hay dominio propio; si no, `null` y no se escribe. */
export function buildCname(config: SiteConfig = site): string | null {
  const domain = customDomain(config)
  return domain === null ? null : `${domain}\n`
}

/**
 * dist/404.html (C-11 del centinela de la Fase 6): la página que GitHub Pages sirve, con estado 404, para
 * cualquier ruta que no existe, en cualquier profundidad (`/guillermogarcia/a/b/c`). Por eso es **autónoma**:
 * no carga ningún archivo (ni CSS, ni fuentes, ni imágenes, ni JS; estilos en línea con la paleta de
 * palette.ts y fuentes del sistema) y su único enlace, «Volver al inicio», es la URL absoluta `siteUrl()`,
 * que funciona bajo `/guillermogarcia/` y con el dominio propio. Una ruta relativa (o copiar index.html, el
 * truco de las SPA) se rompería en las rutas anidadas, porque `base` es `./`. `noindex`: no se indexa.
 */
export function build404Html(config: SiteConfig = site): string {
  const home = escapeHtml(siteUrl(config))
  const c = palette
  const title = `${ui.notFoundTitle} · ${config.name}`
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="robots" content="noindex" />
    <meta name="theme-color" content="${c['ggr-900']}" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <style>
      html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
      body { margin: 0; min-height: 100vh; min-height: 100svh; display: grid; place-items: center; padding: 1.5rem; box-sizing: border-box; background: ${c.cream}; color: ${c['ggr-950']}; font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; }
      main { width: 100%; min-width: 0; max-width: 34rem; text-align: center; overflow-wrap: break-word; }
      .brand { margin: 0; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; font-size: 0.875rem; color: ${c['ggr-900']}; }
      .brand::after { content: ''; display: block; width: 3rem; height: 0.25rem; margin: 0.75rem auto 0; border-radius: 9999px; background: ${c.gold}; }
      h1 { margin: 1.5rem 0 0.75rem; font-size: clamp(1.75rem, 6vw, 2.5rem); line-height: 1.15; font-weight: 800; letter-spacing: 0.02em; text-transform: uppercase; color: ${c['ggr-900']}; overflow-wrap: break-word; }
      p { margin: 0; }
      a { display: inline-block; margin-top: 2rem; padding: 0.875rem 1.75rem; border-radius: 9999px; background: ${c['ggr-900']}; color: ${c.white}; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; text-decoration: none; }
      a:hover { background: ${c['ggr-950']}; }
      a:focus-visible { outline: 2px solid ${c['ggr-900']}; outline-offset: 3px; }
    </style>
  </head>
  <body>
    <main>
      <p class="brand">${escapeHtml(config.name)}</p>
      <h1>${escapeHtml(ui.notFoundTitle)}</h1>
      <p>${escapeHtml(ui.notFoundText)}</p>
      <a href="${home}">${escapeHtml(ui.notFoundBack)}</a>
    </main>
  </body>
</html>
`
}
