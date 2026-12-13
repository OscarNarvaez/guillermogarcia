import { site, type SiteConfig } from '@/config/site'

type UrlConfig = Pick<SiteConfig, 'domain' | 'fallbackUrl'>

const DOMAIN_PATTERN =
  /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/

/**
 * Dominio propio normalizado (sin protocolo, barra final ni mayúsculas), o `null` si aún no hay.
 * Lanza un error si `site.domain` tiene un valor que no es un dominio: mejor que el build falle a
 * publicar un CNAME o un canonical rotos.
 */
export function customDomain(config: UrlConfig = site): string | null {
  if (config.domain === null) return null
  const domain = config.domain
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '')
    .toLowerCase()
  if (!DOMAIN_PATTERN.test(domain)) {
    throw new Error(`site.domain no es un dominio válido: "${config.domain}"`)
  }
  return domain
}

/**
 * URL pública del sitio, siempre absoluta y terminada en "/": `https://<domain>/` si hay dominio
 * propio y, mientras sea `null`, `site.fallbackUrl` (GitHub Pages). docs/wiki/02-arquitectura.md.
 */
export function siteUrl(config: UrlConfig = site): string {
  const domain = customDomain(config)
  if (domain !== null) return `https://${domain}/`
  const fallback = new URL(config.fallbackUrl)
  if (fallback.protocol !== 'https:') {
    throw new Error(`site.fallbackUrl debe usar https: "${config.fallbackUrl}"`)
  }
  return fallback.href.endsWith('/') ? fallback.href : `${fallback.href}/`
}

/** URL absoluta de una ruta del sitio (p. ej. `img/brand/og-image.jpg`), a partir de `siteUrl()`. */
export function absoluteUrl(path: string, config: UrlConfig = site): string {
  return new URL(path.replace(/^\/+/, ''), siteUrl(config)).href
}
