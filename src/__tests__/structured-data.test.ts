// JSON-LD (src/lib/structured-data.ts; 03-secciones «SEO», 02-arquitectura «URL del sitio», I-6, I-14) y su
// comprobación sobre el HTML final (scripts/json-ld.mjs, D-8 de 06). Fase 5.
// Las pruebas no dependen del valor real de `site.domain`: los dos casos de 02 («URL del sitio») se prueban
// con configuraciones de prueba y las del sitio real comprueban que todo sale de `siteUrl()`.
import { describe, expect, it } from 'vitest'
import { site, type SiteConfig } from '@/config/site'
import { comoVotar, type ComoVotarContent } from '@/content/comoVotar'
import type { MediaVideo } from '@/content/media'
import { prensa, type PrensaContent } from '@/content/prensa'
import { buildHeadTags, buildSitemapXml } from '@/lib/seo'
import { siteUrl } from '@/lib/site-url'
import {
  buildStructuredData,
  serializeJsonLd,
  type JsonLdDocument,
  type JsonLdNode,
} from '@/lib/structured-data'
import {
  jsonLdBlocks,
  jsonLdDateModified,
  jsonLdProblems,
  REQUIRED_TYPES,
} from '../../scripts/json-ld.mjs'

const FALLBACK = 'https://oscarnarvaez.github.io/guillermogarcia/'
const DOMAIN_URL = 'https://ejemplo.co/'
const withDomain = (domain: string | null): SiteConfig => ({ ...site, domain })
/** Todas las redes en `null` (las pruebas no dependen de las redes reales de site.ts). */
const NO_SOCIAL = Object.fromEntries(
  Object.keys(site.social).map((key) => [key, null]),
) as unknown as SiteConfig['social']
/** URL del sitio real, sea cual sea `site.domain`. */
const SITE_URL = siteUrl()

/**
 * Los dos casos de 02 con configuraciones de prueba, y el sitio real con los valores por defecto
 * (`undefined`: la configuración del build). Cada uno con la URL esperada.
 */
const CASES: readonly (readonly [string, SiteConfig | undefined, string])[] = [
  ['sin dominio → fallbackUrl', withDomain(null), FALLBACK],
  [`con dominio → ${DOMAIN_URL}`, withDomain('ejemplo.co'), DOMAIN_URL],
  ['sitio real (site.ts) → siteUrl()', undefined, SITE_URL],
]

const nodeOf = (data: JsonLdDocument, type: string): JsonLdNode | undefined =>
  data['@graph'].find((node) => node['@type'] === type)

/** Todas las cadenas del documento, con su clave. */
function strings(value: unknown, key = ''): { key: string; value: string }[] {
  if (typeof value === 'string') return [{ key, value }]
  if (Array.isArray(value)) return value.flatMap((item) => strings(item, key))
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).flatMap(([childKey, child]) => strings(child, childKey))
  }
  return []
}

const VIDEO: MediaVideo = {
  src: 'video/como-votar.mp4',
  type: 'video/mp4',
  poster: 'video/como-votar.webp',
  width: 1080,
  height: 1920,
  title: 'Así se marca el tarjetón',
  captions: 'video/como-votar.es.vtt',
  autoplay: false,
  uploadDate: '2027-01-15',
}

const withVideo: ComoVotarContent = { ...comoVotar, video: VIDEO }

const filledPress: PrensaContent = {
  carouselLabel: prensa.carouselLabel,
  items: [
    {
      id: 'nota-a',
      kind: 'youtube',
      date: '2027-02-01',
      title: 'Entrevista',
      summary: 'Resumen de la entrevista.',
      videoId: 'M7lc1UVf-VE',
      thumbnail: null,
    },
    {
      id: 'nota-b',
      kind: 'youtube',
      date: '2027-02-02',
      title: 'Debate',
      summary: 'Resumen del debate.',
      videoId: 'abcdefghijk',
      thumbnail: { src: 'img/prensa/debate.webp', width: 640, height: 360, alt: 'Debate' },
    },
    {
      id: 'nota-c',
      kind: 'link',
      date: '2027-02-03',
      title: 'Nota',
      summary: 'Resumen de la nota.',
      url: 'https://periodico.example.co/nota',
      image: null,
    },
    {
      id: 'nota-d',
      kind: 'youtube',
      date: '2027-02-04',
      title: 'Sin publicar',
      summary: 'Todavía sin id.',
      videoId: null,
      thumbnail: null,
    },
  ],
}

describe.each(CASES)('JSON-LD · URL del sitio · %s', (_label, config, base) => {
  const data = buildStructuredData({ config })

  it('es JSON con @context de schema.org y los 4 nodos base, enlazados por @id', () => {
    const parsed = JSON.parse(serializeJsonLd(data)) as JsonLdDocument
    expect(parsed['@context']).toBe('https://schema.org')
    expect(parsed['@graph'].map((node) => node['@type'])).toEqual([
      'Organization',
      'WebSite',
      'WebPage',
      'Person',
    ])
    expect(parsed['@graph'].map((node) => node['@id'])).toEqual([
      `${base}#organization`,
      `${base}#website`,
      `${base}#webpage`,
      `${base}#person`,
    ])
    expect(nodeOf(parsed, 'WebSite')?.publisher).toEqual({ '@id': `${base}#organization` })
    expect(nodeOf(parsed, 'WebPage')).toMatchObject({
      isPartOf: { '@id': `${base}#website` },
      about: { '@id': `${base}#person` },
      inLanguage: 'es-CO',
    })
    expect(nodeOf(parsed, 'Person')?.affiliation).toEqual({ '@id': `${base}#organization` })
  })

  it('todas las URL son absolutas, desde siteUrl(): ninguna empieza por "/"', () => {
    const all = strings(data)
    expect(all.filter(({ value }) => /^\.?\//.test(value))).toEqual([])
    const urls = all.filter(({ key }) => ['@id', 'url'].includes(key))
    expect(urls.length).toBeGreaterThan(8)
    for (const { value } of urls) expect(value.startsWith(base)).toBe(true)
    const text = serializeJsonLd(data)
    for (const other of [FALLBACK, DOMAIN_URL].filter((url) => url !== base)) {
      expect(text).not.toContain(other)
    }
    expect(nodeOf(data, 'Organization')?.logo).toEqual({
      '@type': 'ImageObject',
      url: `${base}img/brand/icon-512.png`,
      width: 512,
      height: 512,
    })
  })
})

describe('JSON-LD · grafo con el contenido actual (marcadores)', () => {
  const data = buildStructuredData()

  it('Person: Guillermo García Realpe, candidato a la Gobernación de Nariño 2027, sin datos inventados', () => {
    const person = nodeOf(data, 'Person')
    expect(person).toMatchObject({
      name: 'Guillermo García Realpe',
      jobTitle: 'Candidato a la Gobernación de Nariño 2027',
      url: SITE_URL,
    })
    // Sin foto real (null en site.ts): sin `image` (nunca el logo). `sameAs` solo si hay alguna red.
    const profiles = Object.values(site.social).filter((url) => url !== null)
    expect(Object.keys(person ?? {}).sort()).toEqual(
      [
        '@id',
        '@type',
        'affiliation',
        'jobTitle',
        'name',
        'url',
        ...(profiles.length > 0 ? ['sameAs'] : []),
      ].sort(),
    )
  })

  it('sameAs (Person y Organization) = las redes de site.ts con perfil, Threads incluida; sin las null', () => {
    const profiles = Object.values(site.social).filter((url) => url !== null)
    expect(site.social.threads).not.toBeNull()
    for (const type of ['Person', 'Organization']) {
      const node = nodeOf(data, type)
      if (profiles.length === 0) {
        expect(node).not.toHaveProperty('sameAs')
        continue
      }
      expect(node?.sameAs).toEqual(profiles)
      expect(node?.sameAs).toContain(site.social.threads)
    }
    for (const url of profiles) expect(url).toMatch(/^https:\/\/[^?#]+$/)
  })

  it('los null de site.ts y content/ no generan nodos: sin ItemList ni VideoObject', () => {
    expect(comoVotar.video).toBeNull()
    expect(nodeOf(data, 'ItemList')).toBeUndefined()
    expect(nodeOf(data, 'VideoObject')).toBeUndefined()
    expect(serializeJsonLd(data)).not.toMatch(/\bnull\b|\bundefined\b|"\s*"/)
  })

  it('con dominio propio, todos los @id y URL usan el dominio', () => {
    const custom = buildStructuredData({ config: withDomain('ejemplo.co') })
    const text = serializeJsonLd(custom)
    expect(text).not.toContain(FALLBACK)
    for (const node of custom['@graph']) expect(node['@id']).toMatch(/^https:\/\/ejemplo\.co\/#/)
  })

  it('dateModified (la fecha del build) va en WebPage, con formato AAAA-MM-DD', () => {
    expect(nodeOf(buildStructuredData(), 'WebPage')).not.toHaveProperty('dateModified')
    expect(
      nodeOf(buildStructuredData({ dateModified: '2026-12-14' }), 'WebPage')?.dateModified,
    ).toBe('2026-12-14')
    expect(() => buildStructuredData({ dateModified: '14/12/2026' })).toThrow()
  })
})

describe('JSON-LD · con datos reales', () => {
  it('foto y redes: Person.image absoluta y sameAs solo con las redes que existen', () => {
    const config: SiteConfig = {
      ...site,
      portrait: { path: 'img/candidato/retrato.webp', width: 800, height: 1000 },
      social: { ...NO_SOCIAL, facebook: 'https://www.facebook.com/ejemplo' },
    }
    const data = buildStructuredData({ config })
    expect(nodeOf(data, 'Person')).toMatchObject({
      image: { url: `${SITE_URL}img/candidato/retrato.webp`, width: 800, height: 1000 },
      sameAs: ['https://www.facebook.com/ejemplo'],
    })
    expect(nodeOf(data, 'Organization')?.sameAs).toEqual(['https://www.facebook.com/ejemplo'])
  })

  it('sin ninguna red: ni Person ni Organization llevan sameAs (sin listas vacías, I-14)', () => {
    const data = buildStructuredData({ config: { ...site, social: NO_SOCIAL } })
    expect(nodeOf(data, 'Person')).not.toHaveProperty('sameAs')
    expect(nodeOf(data, 'Organization')).not.toHaveProperty('sameAs')
  })

  it('Threads entra en sameAs como cualquier otra red', () => {
    const config: SiteConfig = {
      ...site,
      social: { ...NO_SOCIAL, threads: 'https://www.threads.com/@ejemplo' },
    }
    const data = buildStructuredData({ config })
    expect(nodeOf(data, 'Person')?.sameAs).toEqual(['https://www.threads.com/@ejemplo'])
    expect(nodeOf(data, 'Organization')?.sameAs).toEqual(['https://www.threads.com/@ejemplo'])
  })

  it('VideoObject del video de «¿Cómo votar?» solo si existe, con URL absolutas del sitio', () => {
    const video = nodeOf(buildStructuredData({ comoVotar: withVideo }), 'VideoObject')
    expect(video).toMatchObject({
      '@id': `${SITE_URL}#video-como-votar`,
      name: VIDEO.title,
      thumbnailUrl: [`${SITE_URL}video/como-votar.webp`],
      contentUrl: `${SITE_URL}video/como-votar.mp4`,
      uploadDate: '2027-01-15',
    })
    // Sin fecha en el contenido, sin VideoObject (Google exige uploadDate; nunca se inventa).
    const { uploadDate: _omit, ...undated } = VIDEO
    void _omit
    const noDate = nodeOf(
      buildStructuredData({ comoVotar: { ...comoVotar, video: undated } }),
      'VideoObject',
    )
    expect(noDate).toBeUndefined()
  })

  it('uploadDate ISO 8601: con hora y zona se acepta; mal escrita, el build falla (C-2 del centinela de la Fase 5)', () => {
    const withDate = (uploadDate: string) =>
      buildStructuredData({ comoVotar: { ...comoVotar, video: { ...VIDEO, uploadDate } } })
    expect(nodeOf(withDate('2027-01-15T08:30:00-05:00'), 'VideoObject')?.uploadDate).toBe(
      '2027-01-15T08:30:00-05:00',
    )
    for (const bad of ['enero 2027', '15/01/2027', '2027-02-30', '2027-1-5', '']) {
      expect(() => withDate(bad), bad).toThrow(/ISO 8601/)
    }
    // También la fecha de un video de YouTube de la Sala de prensa.
    const [first, ...rest] = filledPress.items
    const badPress: PrensaContent = {
      ...filledPress,
      items: [{ ...first!, date: '2027-13-01' }, ...rest],
    }
    expect(() => buildStructuredData({ prensa: badPress })).toThrow(/ISO 8601/)
  })

  it('el id de una nota forma el fragmento del @id: solo [a-z0-9-] o el build falla (C-3)', () => {
    const [first, ...rest] = filledPress.items
    for (const id of ['a b#c', 'Nota-1', 'nota_1', '']) {
      const press: PrensaContent = { ...filledPress, items: [{ ...first!, id }, ...rest] }
      expect(() => buildStructuredData({ prensa: press }), id).toThrow(
        /minúsculas, dígitos y guiones/,
      )
    }
  })

  it('Sala de prensa: ItemList con las notas publicadas y VideoObject por cada YouTube con id', () => {
    const data = buildStructuredData({ prensa: filledPress })
    const list = nodeOf(data, 'ItemList')
    expect(list?.['@id']).toBe(`${SITE_URL}#press`)
    expect(list?.itemListElement).toEqual([
      {
        '@type': 'ListItem',
        position: 1,
        url: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
        name: 'Entrevista',
      },
      {
        '@type': 'ListItem',
        position: 2,
        url: 'https://www.youtube.com/watch?v=abcdefghijk',
        name: 'Debate',
      },
      { '@type': 'ListItem', position: 3, url: 'https://periodico.example.co/nota', name: 'Nota' },
    ])
    const videos = data['@graph'].filter((node) => node['@type'] === 'VideoObject')
    expect(videos.map((node) => node['@id'])).toEqual([
      `${SITE_URL}#video-nota-a`,
      `${SITE_URL}#video-nota-b`,
    ])
    expect(videos[0]).toMatchObject({
      thumbnailUrl: ['https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg'],
      embedUrl: 'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE',
      uploadDate: '2027-02-01',
    })
    expect(videos[1]?.thumbnailUrl).toEqual([`${SITE_URL}img/prensa/debate.webp`])
  })

  it('el grafo completo pasa la comprobación del build (D-8)', () => {
    const head = buildHeadTags(
      { ...site, social: { ...site.social, x: 'https://x.com/ejemplo' } },
      { comoVotar: withVideo, prensa: filledPress, dateModified: '2026-12-14' },
    )
    const report = jsonLdProblems(`<html><head>${head}</head><body></body></html>`)
    expect(report.problems).toEqual([])
    expect(report.types).toEqual([
      ...REQUIRED_TYPES,
      'ItemList',
      'VideoObject',
      'VideoObject',
      'VideoObject',
    ])
  })
})

describe('serializeJsonLd · seguro dentro de <script>', () => {
  it('escapa </script>, <, >, &, U+2028 y U+2029 sin dejar de ser el mismo JSON', () => {
    const tricky: SiteConfig = {
      ...site,
      seo: {
        ...site.seo,
        description: 'A </script><script>alert(1)</script> & "B" \u2028 C \u2029 D',
      },
    }
    const data = buildStructuredData({ config: tricky })
    const text = serializeJsonLd(data)
    expect(text).not.toMatch(/<|>|&|\u2028|\u2029/)
    expect(text).toContain('\\u2028')
    expect(text).toContain('\\u2029')
    expect(JSON.parse(text)).toEqual(data)
    const head = buildHeadTags(tricky)
    expect(jsonLdBlocks(head)).toHaveLength(1)
    expect(head.match(/<\/script>/g)).toHaveLength(1)
  })
})

describe.each(CASES)('D-8 · jsonLdProblems (scripts/json-ld.mjs) · %s', (_label, config, base) => {
  const pageFor = (url: string, json: string) =>
    `<html><head><link rel="canonical" href="${url}" /><script type="application/ld+json">${json}</script></head></html>`
  const page = (json: string) => pageFor(base, json)
  const valid = serializeJsonLd(buildStructuredData({ config, dateModified: '2026-12-14' }))
  const mutate = (edit: (data: { '@graph': Record<string, unknown>[] }) => void) => {
    const data = JSON.parse(valid) as { '@graph': Record<string, unknown>[] }
    edit(data)
    return page(JSON.stringify(data))
  }

  it('acepta el JSON-LD del sitio', () => {
    expect(jsonLdProblems(page(valid)).problems).toEqual([])
  })

  it('rechaza un JSON-LD generado para otra URL que la canónica', () => {
    for (const other of [FALLBACK, DOMAIN_URL].filter((url) => url !== base)) {
      expect(jsonLdProblems(pageFor(other, valid)).problems.join('\n')).toMatch(/no empieza por/)
    }
  })

  it.each([
    ['sin bloque', '<html><head></head></html>', /sin <script/],
    ['JSON roto', page('{"@context": "https://schema.org",'), /JSON no válido/],
    [
      '@context distinto',
      page(valid.replace('https://schema.org', 'http://schema.org')),
      /@context/,
    ],
    [
      'URL relativa',
      mutate((d) => {
        d['@graph'][0]!.url = '/'
      }),
      /URL relativa/,
    ],
    [
      'URL sin protocolo',
      mutate((d) => {
        d['@graph'][0]!.url = 'img/brand/icon-512.png'
      }),
      /URL no absoluta/,
    ],
    [
      'un null',
      mutate((d) => {
        d['@graph'][3]!.image = null
      }),
      /: null/,
    ],
    [
      'un @id ajeno a la canónica',
      mutate((d) => {
        d['@graph'][3]!['@id'] = 'https://otro.example/#person'
      }),
      /no empieza por/,
    ],
    [
      '@id repetido',
      mutate((d) => {
        d['@graph'][1]!['@id'] = `${base}#organization`
      }),
      /@id repetido/,
    ],
    [
      'referencia rota',
      mutate((d) => {
        d['@graph'][2]!.about = { '@id': `${base}#nadie` }
      }),
      /inexistente/,
    ],
    [
      'un fragmento de @id no válido',
      mutate((d) => {
        d['@graph'][3]!['@id'] = `${base}#video-a b#c`
      }),
      /fragmento no válido/,
    ],
    [
      'un fragmento de @id con mayúsculas',
      mutate((d) => {
        d['@graph'][3]!['@id'] = `${base}#Person`
      }),
      /fragmento no válido/,
    ],
    [
      'WebPage sin dateModified',
      mutate((d) => {
        delete d['@graph'][2]!.dateModified
      }),
      /WebPage sin dateModified/,
    ],
    [
      'falta Person',
      mutate((d) => {
        d['@graph'].pop()
      }),
      /falta el nodo Person/,
    ],
  ])('rechaza: %s', (_label, html, problem) => {
    const { problems } = jsonLdProblems(html)
    expect(problems.join('\n')).toMatch(problem)
  })
})

describe('dateModified del JSON-LD = lastmod del sitemap (02, «Build y prerender»; C-3)', () => {
  it('jsonLdDateModified lee la fecha que sale de buildHeadTags, la misma del sitemap', () => {
    const date = '2026-12-14'
    const head = buildHeadTags(site, { dateModified: date })
    expect(jsonLdDateModified(head)).toBe(date)
    expect(buildSitemapXml(date)).toContain(`<lastmod>${date}</lastmod>`)
    expect(jsonLdDateModified(buildHeadTags(site))).toBeNull()
    expect(jsonLdDateModified('<html></html>')).toBeNull()
  })
})
