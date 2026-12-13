/**
 * Datos de campaña: única fuente de nombre, cargo, contacto, redes y SEO (docs/wiki/02-arquitectura.md).
 * Lo que aún no existe va como `null`: en producción no se publica (I-14) y en desarrollo se ve como
 * "Pendiente" (src/lib/pending.ts). Los scripts de build lo leen a través de src/entry-server.tsx.
 */

export type SocialNetwork = 'facebook' | 'instagram' | 'x' | 'tiktok' | 'youtube' | 'linktree'

export interface SiteConfig {
  /** Nombre completo del candidato. */
  readonly name: string
  /** Sigla de la marca (monograma del logo). */
  readonly shortName: string
  readonly slogan: string
  /** Cargo al que aspira. */
  readonly office: string
  readonly electionYear: number
  /**
   * Dominio propio, sin protocolo ni barra final (p. ej. `"ejemplo.co"`). Con valor, el build genera
   * `CNAME` y todas las URL absolutas lo usan; mientras sea `null` se usa `fallbackUrl`.
   */
  readonly domain: string | null
  /** URL pública mientras no haya dominio (GitHub Pages). Es un valor definido, no un marcador. */
  readonly fallbackUrl: string
  readonly whatsapp: {
    /** Número internacional solo con dígitos, sin `+` (p. ej. `"57300…"`). */
    readonly number: string | null
    /** Mensaje con el que se abre la conversación. */
    readonly message: string
  }
  /** URL completa de cada perfil. */
  readonly social: Readonly<Record<SocialNetwork, string | null>>
  readonly seo: {
    readonly title: string
    readonly description: string
    readonly locale: 'es_CO'
    /** Imagen para vistas previas (Open Graph / X), generada por `pnpm images`. */
    readonly image: {
      /** Ruta relativa a la raíz del sitio. */
      readonly path: string
      readonly type: 'image/jpeg'
      readonly width: number
      readonly height: number
      readonly alt: string
    }
  }
  /** Logo del hero (LCP), en public/img/brand/ (generado por `pnpm images`). */
  readonly logo: {
    readonly alt: string
    /** Medidas del original (proporción 1443/774). */
    readonly width: number
    readonly height: number
    /** Prefijo de los archivos: `<basePath>-<ancho>.<avif|webp>`. */
    readonly basePath: string
    /** Anchos generados por scripts/optimize-images.mjs, de menor a mayor. */
    readonly widths: readonly number[]
  }
  /** Crédito del desarrollo en el footer (el mismo que en el sitio de Gustavo). */
  readonly credits: {
    readonly label: string
    readonly url: string
  }
}

const name = 'Guillermo García Realpe'
const slogan = 'Nariño se respeta'
const office = 'Gobernación de Nariño'
const electionYear = 2027

export const site: SiteConfig = {
  name,
  shortName: 'GGR',
  slogan,
  office,
  electionYear,
  domain: null,
  fallbackUrl: 'https://oscarnarvaez.github.io/guillermogarcia/',
  whatsapp: {
    number: null,
    message: `Hola, quiero saber más sobre la campaña de ${name} a la ${office} ${electionYear}.`,
  },
  social: {
    facebook: null,
    instagram: null,
    x: null,
    tiktok: null,
    youtube: null,
    linktree: null,
  },
  seo: {
    title: `${name} | ${office} ${electionYear}`,
    description: `Campaña de ${name} a la ${office} ${electionYear}. ${slogan}: propuestas, cómo votar y sala de prensa.`,
    locale: 'es_CO',
    image: {
      path: 'img/brand/og-image.jpg',
      type: 'image/jpeg',
      width: 1200,
      height: 630,
      alt: `Logo de la campaña de ${name}: ${slogan}`,
    },
  },
  logo: {
    alt: `${name} — ${slogan}`,
    width: 1443,
    height: 774,
    basePath: 'img/brand/logo',
    widths: [480, 720, 960, 1440],
  },
  credits: {
    label: 'ZOKY',
    url: 'https://www.linkedin.com/in/oscar-julian-narvaez-5b144120b/',
  },
}
