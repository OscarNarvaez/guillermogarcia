/**
 * Datos de campaña: única fuente de nombre, cargo, contacto, redes y SEO (docs/wiki/02-arquitectura.md).
 * Lo que aún no existe va como `null`: en producción no se publica (I-14) y en desarrollo se ve como
 * "Pendiente" (src/lib/pending.ts). Los scripts de build lo leen a través de src/entry-server.tsx.
 */

export type SocialNetwork =
  'facebook' | 'instagram' | 'threads' | 'x' | 'tiktok' | 'youtube' | 'linktree'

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
   * Año del copyright del footer. Es una constante a propósito: `new Date()` en el render daría un valor
   * distinto en el prerender y en el navegador (error de hidratación, I-12) y cambiaría solo cada enero.
   */
  readonly copyrightYear: number
  /**
   * Dominio propio, sin protocolo ni barra final (p. ej. `"ejemplo.co"`). Con valor, el build genera
   * `CNAME` y todas las URL absolutas lo usan; mientras sea `null` se usa `fallbackUrl`.
   */
  readonly domain: string | null
  /** URL pública mientras no haya dominio (GitHub Pages). Es un valor definido, no un marcador. */
  readonly fallbackUrl: string
  readonly whatsapp: {
    /**
     * Número internacional con indicativo de país (Colombia: 57 + 10 dígitos, p. ej. `"573001234567"`).
     * src/lib/whatsapp.ts lo sanea y hace fallar el build si falta el indicativo.
     */
    readonly number: string | null
    /** Mensaje con el que se abre la conversación. */
    readonly message: string
  }
  /**
   * URL completa de cada perfil (`https://`, sin `?…` ni `#…`: `social-urls.test.ts`). El orden de esta
   * lista es el de `sameAs` en el JSON-LD; el del footer lo da `ui.socialNetworks`.
   */
  readonly social: Readonly<Record<SocialNetwork, string | null>>
  readonly seo: {
    readonly title: string
    readonly description: string
    readonly locale: 'es_CO'
    /** Región de la campaña (metas `geo.region`, código ISO 3166-2, y `geo.placename`). */
    readonly region: { readonly code: string; readonly placename: string }
    /** Nombre de la organización de campaña (JSON-LD `Organization`). */
    readonly organizationName: string
    /** Cargo del candidato en el JSON-LD (`Person.jobTitle`). */
    readonly jobTitle: string
    /** Logo cuadrado de la organización (JSON-LD `Organization.logo`), generado por `pnpm images`. */
    readonly organizationLogo: {
      /** Ruta relativa a la raíz del sitio. */
      readonly path: string
      readonly width: number
      readonly height: number
    }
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
  /**
   * Foto del candidato para el JSON-LD (`Person.image`): ruta relativa a public/ (WebP/AVIF/JPEG) con sus
   * medidas reales. `null` mientras no haya una foto real: el JSON-LD no lleva `image` (I-14; nunca el logo).
   */
  readonly portrait: {
    readonly path: string
    readonly width: number
    readonly height: number
  } | null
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
  /**
   * Monograma "GGR" de la navbar (mismo recorte que el favicon, fondo transparente), en public/img/brand/
   * (generado por `pnpm images`). Es decorativo dentro del botón "Ir al inicio", que lleva su propio nombre.
   */
  readonly monogram: {
    /** Medidas del recorte (proporción ≈ 3,31:1). */
    readonly width: number
    readonly height: number
    /** Prefijo de los archivos: `<basePath>-<ancho>.<avif|webp>`. */
    readonly basePath: string
    /** Anchos generados por scripts/optimize-images.mjs (DPR 1 y 2 para 48 px de alto), de menor a mayor. */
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
  copyrightYear: 2027,
  domain: 'guillermogarciarealpe.com',
  fallbackUrl: 'https://oscarnarvaez.github.io/guillermogarcia/',
  whatsapp: {
    number: null,
    message: `Hola, quiero saber más sobre la campaña de ${name} a la ${office} ${electionYear}.`,
  },
  // Perfiles confirmados por el cliente (2026-12-15). Sin parámetros de seguimiento ni de idioma: la URL de
  // Facebook llegó con `?locale=es_LA`, que forzaría el idioma de la interfaz de Facebook a quien haga clic.
  // X (@GGarciaRealpe) llegó con la biografía del candidato (2026-12-15); con ella se publica `twitter:site`.
  social: {
    facebook: 'https://www.facebook.com/GuillermoGarciaRealpe/',
    instagram: 'https://www.instagram.com/ggarciarealpe',
    threads: 'https://www.threads.com/@ggarciarealpe',
    x: 'https://x.com/GGarciaRealpe',
    tiktok: 'https://www.tiktok.com/@ggarciarealpe',
    youtube: null,
    linktree: null,
  },
  seo: {
    title: `${name} | ${office} ${electionYear}`,
    description: `Campaña de ${name} a la ${office} ${electionYear}. ${slogan}: propuestas, cómo votar y sala de prensa.`,
    locale: 'es_CO',
    region: { code: 'CO-NAR', placename: 'Nariño, Colombia' },
    organizationName: `Campaña de ${name} a la ${office} ${electionYear}`,
    jobTitle: `Candidato a la ${office} ${electionYear}`,
    organizationLogo: { path: 'img/brand/icon-512.png', width: 512, height: 512 },
    image: {
      path: 'img/brand/og-image.jpg',
      type: 'image/jpeg',
      width: 1200,
      height: 630,
      alt: `Logo de la campaña de ${name}: ${slogan}`,
    },
  },
  portrait: null,
  logo: {
    alt: `${name} — ${slogan}`,
    width: 1443,
    height: 774,
    basePath: 'img/brand/logo',
    widths: [480, 720, 960, 1440],
  },
  monogram: {
    width: 1431,
    height: 432,
    basePath: 'img/brand/monogram',
    widths: [160, 320],
  },
  credits: {
    label: 'ZOKY',
    url: 'https://www.linkedin.com/in/oscar-julian-narvaez-5b144120b/',
  },
}
