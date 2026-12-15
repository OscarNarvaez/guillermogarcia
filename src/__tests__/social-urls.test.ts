// URL de las redes de site.ts (02-arquitectura «Cómo cargar contenido real», 03 «Footer», I-14): cada perfil con
// valor es una URL `https://` del dominio de su red, sin parámetros ni fragmento. Así no se cuela un
// `?locale=es_LA` (forzaría el idioma de la interfaz de Facebook a quien haga clic) ni un parámetro de
// seguimiento (`?_r=…&_t=…`, como el TikTok de Gustavo), ni se intercambian dos redes por error.
import { describe, expect, it } from 'vitest'
import { site, type SocialNetwork } from '@/config/site'
import { ui } from '@/content/ui'

/** Dominios admitidos por red (con o sin `www.`). */
const HOSTS: Record<SocialNetwork, readonly string[]> = {
  facebook: ['facebook.com'],
  instagram: ['instagram.com'],
  threads: ['threads.com', 'threads.net'],
  x: ['x.com', 'twitter.com'],
  tiktok: ['tiktok.com'],
  youtube: ['youtube.com'],
  linktree: ['linktr.ee'],
}

const entries = Object.entries(site.social) as [SocialNetwork, string | null][]

describe('site.social · URL de los perfiles', () => {
  it('las mismas redes en site.ts, en ui.socialNetworks (footer) y en esta prueba', () => {
    const keys = Object.keys(site.social).sort()
    expect(Object.keys(ui.socialNetworks).sort()).toEqual(keys)
    expect(Object.keys(HOSTS).sort()).toEqual(keys)
  })

  it.each(entries.filter(([, url]) => url !== null))(
    '%s: https, de su dominio, con ruta de perfil y sin ?… ni #…',
    (network, url) => {
      const parsed = new URL(url!)
      expect(parsed.protocol).toBe('https:')
      expect(HOSTS[network]).toContain(parsed.hostname.replace(/^www\./, ''))
      expect(parsed.pathname.replace(/\/+$/, '')).not.toBe('')
      expect(url).not.toMatch(/[?#]/)
      expect(parsed.username + parsed.password + parsed.port).toBe('')
    },
  )
})
