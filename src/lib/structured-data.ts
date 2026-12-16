import { site, type SiteConfig } from '@/config/site'
import { comoVotar as comoVotarContent, type ComoVotarContent } from '@/content/comoVotar'
import { homePageName, pages } from '@/content/pages'
import { prensa as prensaContent, type PrensaContent, type PressItem } from '@/content/prensa'
import { pagePath, type PageId } from '@/lib/pages'
import { absoluteUrl, siteUrl } from '@/lib/site-url'
import { YOUTUBE_EMBED_ORIGIN, youtubeThumbnailUrl } from '@/lib/youtube'

/**
 * Datos estructurados (JSON-LD, schema.org) de la página, como en el sitio de Gustavo (`index.html:58-193`) y
 * según 03-secciones («SEO»). Funciones puras, usadas solo en el build: `buildHeadTags()` (src/lib/seo.ts) las
 * serializa en un `<script type="application/ld+json">` que el prerender inserta en el `<head>` como texto,
 * fuera de React (I-6).
 *
 * - Un solo `@graph` con `Organization` (la campaña), `WebSite`, `WebPage` y `Person` (el candidato), enlazados
 *   por `@id` (`<siteUrl()>#organization`, `#website`, `#webpage`, `#person`).
 * - `ItemList` de la Sala de prensa y `VideoObject` **solo** con datos reales: un valor `null` de site.ts o de
 *   content/ no genera nodo, propiedad ni URL (I-14). Hoy no hay ninguno.
 * - Todas las URL son absolutas y salen de `siteUrl()` (02-arquitectura), salvo las de terceros (YouTube,
 *   redes, notas de prensa), que ya lo son.
 * - Nada de datos personales que no estén en site.ts: ni foto (mientras `site.portrait` sea `null`), ni
 *   partido, ni fecha de nacimiento.
 * - **Subpáginas** (02, «Páginas»): el mismo `Organization`, `WebSite` y `Person` (con los `@id` del sitio, así que
 *   son los mismos nodos en todas las páginas), más su propia página (`<URL de la página>#webpage`: `ProfilePage`
 *   con `mainEntity` = la persona en «Trayectoria» y `WebPage` en «Leyes y gestiones») y sus migas de pan
 *   (`BreadcrumbList`, Inicio → página, `#breadcrumb`). La Sala de prensa y los videos solo van en el inicio.
 */
export interface StructuredDataSources {
  readonly config: SiteConfig
  /** Página del grafo (por defecto, el inicio). */
  readonly page?: PageId
  readonly comoVotar: ComoVotarContent
  readonly prensa: PrensaContent
  /** Fecha del build (AAAA-MM-DD), la misma `lastmod` del sitemap: `WebPage.dateModified`. */
  readonly dateModified?: string
}

export type JsonLdNode = { readonly '@type': string; readonly '@id': string } & Record<
  string,
  unknown
>

export interface JsonLdDocument {
  readonly '@context': 'https://schema.org'
  readonly '@graph': readonly JsonLdNode[]
}

/** Idioma del contenido (BCP 47), el mismo que `og:locale` (`es_CO`). */
const LANGUAGE = 'es-CO'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
/** Fecha ISO 8601 de `uploadDate`: AAAA-MM-DD u hora con zona (AAAA-MM-DDThh:mm[:ss[.s]](Z|±hh:mm)). */
const ISO_8601 = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/
/** Fragmento de `@id` que sale del contenido (`#video-<id>`): solo minúsculas, dígitos y guiones. */
const ID_FRAGMENT = /^[a-z0-9-]+$/

/** `true` si `value` es una fecha ISO 8601 que existe en el calendario (sin 2027-02-30). */
function isIsoDate(value: string): boolean {
  if (!ISO_8601.test(value)) return false
  const day = value.slice(0, 10)
  const parsed = new Date(`${day}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day
}

/** `uploadDate` de un video: tiene que ser ISO 8601; si no, el build falla (nunca se publica mal escrita). */
function uploadDate(value: string, where: string): string {
  if (!isIsoDate(value)) {
    throw new Error(`${where}: uploadDate debe ser una fecha ISO 8601 (AAAA-MM-DD): "${value}"`)
  }
  return value
}

/** URL públicas de las redes que ya tienen valor (`sameAs`). */
function sameAs(config: SiteConfig): string[] {
  return Object.values(config.social).filter((url): url is string => url !== null)
}

/** Añade `sameAs` solo si hay alguna red (sin listas vacías). */
function withSameAs(config: SiteConfig): { sameAs?: string[] } {
  const urls = sameAs(config)
  return urls.length > 0 ? { sameAs: urls } : {}
}

/** URL pública de una nota de prensa, o `null` mientras no exista. */
function pressItemUrl(item: PressItem): string | null {
  if (item.kind === 'youtube') {
    return item.videoId === null
      ? null
      : `https://www.youtube.com/watch?v=${encodeURIComponent(item.videoId)}`
  }
  return item.url
}

/** `VideoObject` de un video de YouTube de la Sala de prensa (solo con id). */
function youtubeVideo(item: PressItem, base: string, config: SiteConfig): JsonLdNode | null {
  if (item.kind !== 'youtube' || item.videoId === null) return null
  // El id de la nota forma el fragmento del `@id`: un espacio o un segundo `#` darían una IRI rota (D-8).
  if (!ID_FRAGMENT.test(item.id)) {
    throw new Error(`prensa: el id "${item.id}" solo puede tener minúsculas, dígitos y guiones`)
  }
  return {
    '@type': 'VideoObject',
    '@id': `${base}#video-${item.id}`,
    name: item.title,
    description: item.summary,
    thumbnailUrl: [
      item.thumbnail === null
        ? youtubeThumbnailUrl(item.videoId)
        : absoluteUrl(item.thumbnail.src, config),
    ],
    uploadDate: uploadDate(item.date, `prensa ${item.id}`),
    embedUrl: `${YOUTUBE_EMBED_ORIGIN}/embed/${encodeURIComponent(item.videoId)}`,
    url: pressItemUrl(item),
    inLanguage: LANGUAGE,
  }
}

/**
 * `VideoObject` del video guía de «¿Cómo votar?» (se publica en el propio sitio). Solo si existe **y** tiene
 * `uploadDate`: Google la exige en `VideoObject` y nunca se inventa (I-14). Una fecha mal escrita hace fallar el build.
 */
function comoVotarVideo(
  comoVotar: ComoVotarContent,
  base: string,
  config: SiteConfig,
): JsonLdNode | null {
  const video = comoVotar.video
  if (video === null || video.uploadDate === undefined) return null
  const uploaded = uploadDate(video.uploadDate, 'comoVotar.video')
  return {
    '@type': 'VideoObject',
    '@id': `${base}#video-como-votar`,
    name: video.title,
    description: comoVotar.intro,
    thumbnailUrl: [absoluteUrl(video.poster, config)],
    contentUrl: absoluteUrl(video.src, config),
    encodingFormat: video.type,
    width: video.width,
    height: video.height,
    uploadDate: uploaded,
    inLanguage: LANGUAGE,
  }
}

/** Grafo JSON-LD de la página, a partir de site.ts y del contenido. */
export function buildStructuredData(sources: Partial<StructuredDataSources> = {}): JsonLdDocument {
  const config = sources.config ?? site
  const comoVotar = sources.comoVotar ?? comoVotarContent
  const prensa = sources.prensa ?? prensaContent
  const { dateModified } = sources
  if (dateModified !== undefined && !ISO_DATE.test(dateModified)) {
    throw new Error(`dateModified debe tener el formato AAAA-MM-DD: "${dateModified}"`)
  }

  const page = sources.page ?? 'inicio'
  const home = page === 'inicio'
  const base = siteUrl(config)
  // URL de la página: la del sitio en el inicio; la canónica de la subpágina en las demás (src/lib/seo.ts).
  const url = home ? base : absoluteUrl(pagePath(page), config)
  const id = {
    organization: `${base}#organization`,
    website: `${base}#website`,
    webpage: `${url}#webpage`,
    breadcrumb: `${url}#breadcrumb`,
    person: `${base}#person`,
    press: `${base}#press`,
  }
  const { seo } = config
  const meta = home ? seo : pages[page]

  const organization: JsonLdNode = {
    '@type': 'Organization',
    '@id': id.organization,
    name: seo.organizationName,
    url: base,
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl(seo.organizationLogo.path, config),
      width: seo.organizationLogo.width,
      height: seo.organizationLogo.height,
    },
    ...withSameAs(config),
  }

  const website: JsonLdNode = {
    '@type': 'WebSite',
    '@id': id.website,
    url: base,
    name: config.name,
    description: seo.description,
    inLanguage: LANGUAGE,
    publisher: { '@id': id.organization },
  }

  const webpage: JsonLdNode = {
    // «Trayectoria» es la página de perfil del candidato (schema.org ProfilePage, subtipo de WebPage).
    '@type': page === 'trayectoria' ? 'ProfilePage' : 'WebPage',
    '@id': id.webpage,
    url,
    name: meta.title,
    description: meta.description,
    inLanguage: LANGUAGE,
    isPartOf: { '@id': id.website },
    about: { '@id': id.person },
    ...(page === 'trayectoria' ? { mainEntity: { '@id': id.person } } : {}),
    ...(home ? {} : { breadcrumb: { '@id': id.breadcrumb } }),
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: absoluteUrl(seo.image.path, config),
      width: seo.image.width,
      height: seo.image.height,
    },
    ...(dateModified === undefined ? {} : { dateModified }),
  }

  const person: JsonLdNode = {
    '@type': 'Person',
    '@id': id.person,
    name: config.name,
    jobTitle: seo.jobTitle,
    url: base,
    affiliation: { '@id': id.organization },
    ...(config.portrait === null
      ? {}
      : {
          image: {
            '@type': 'ImageObject',
            url: absoluteUrl(config.portrait.path, config),
            width: config.portrait.width,
            height: config.portrait.height,
          },
        }),
    ...withSameAs(config),
  }

  const graph: JsonLdNode[] = [organization, website, webpage, person]
  if (!home) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': id.breadcrumb,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: homePageName, item: base },
        { '@type': 'ListItem', position: 2, name: pages[page].name, item: url },
      ],
    })
    // La Sala de prensa y los videos son del inicio.
    return { '@context': 'https://schema.org', '@graph': graph }
  }

  const pressEntries = prensa.items.flatMap((item) => {
    const url = pressItemUrl(item)
    return url === null ? [] : [{ url, name: item.title }]
  })
  if (pressEntries.length > 0) {
    graph.push({
      '@type': 'ItemList',
      '@id': id.press,
      name: prensa.carouselLabel,
      itemListElement: pressEntries.map((entry, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: entry.url,
        name: entry.name,
      })),
    })
  }

  const videos = [
    comoVotarVideo(comoVotar, base, config),
    ...prensa.items.map((item) => youtubeVideo(item, base, config)),
  ].filter((node): node is JsonLdNode => node !== null)
  graph.push(...videos)

  return { '@context': 'https://schema.org', '@graph': graph }
}

/**
 * JSON listo para ir dentro de `<script type="application/ld+json">`: escapa `<`, `>` y `&` (un texto con
 * `</script>` cerraría la etiqueta) y los separadores de línea U+2028/U+2029. Sigue siendo JSON válido.
 */
export function serializeJsonLd(data: JsonLdDocument): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}
