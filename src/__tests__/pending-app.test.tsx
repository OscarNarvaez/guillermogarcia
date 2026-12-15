// T-14 (I-14) sobre la aplicación (C-9 / O-5 de la Fase 1): en modo producción no se renderiza nada que
// dependa de un `null` de site.ts (CTA "Escríbenos", WhatsApp, redes sin perfil); en desarrollo aparece como
// "Pendiente" desactivado (sin href, con aria-disabled y title). Las redes NO se suponen `null`: las pruebas
// separan las que tienen perfil de las que no a partir de `site.social`, y además prueban los dos extremos
// (todas `null` y todas con perfil) con una configuración de prueba (`socialOverride`).
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import {
  FOOTER_GRID_WITH_SOCIAL,
  FOOTER_GRID_WITHOUT_SOCIAL,
  SOCIAL_LIST_COLUMNS,
} from '@/components/layout/Footer'
import { site, type SocialNetwork } from '@/config/site'
import { prensa } from '@/content/prensa'
import { ui } from '@/content/ui'

/** Redes de prueba: sustituyen a `site.social` mientras tengan valor (se reponen tras cada prueba). */
const socialOverride = vi.hoisted(() => ({
  value: null as Readonly<Record<SocialNetwork, string | null>> | null,
}))

vi.mock('@/config/site', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/config/site')>()
  return {
    ...original,
    site: {
      ...original.site,
      get social() {
        return socialOverride.value ?? original.site.social
      },
    },
  }
})

afterEach(() => {
  socialOverride.value = null
})

/**
 * Orden del footer fijado por la wiki (03, «Footer»): el de Gustavo (`index.html:415-463`) con Threads detrás de
 * Instagram. Escrito aquí a propósito, como las anclas de T-3: si cambia `ui.socialNetworks`, esta prueba avisa.
 */
const WIKI_ORDER: readonly SocialNetwork[] = [
  'facebook',
  'x',
  'tiktok',
  'instagram',
  'threads',
  'youtube',
  'linktree',
]

/** Redes en el orden del footer (`ui.socialNetworks`). */
const NETWORKS = Object.keys(ui.socialNetworks) as SocialNetwork[]
const ALL_NULL = Object.fromEntries(NETWORKS.map((network) => [network, null])) as Record<
  SocialNetwork,
  null
>
const ALL_FILLED = Object.fromEntries(
  NETWORKS.map((network) => [network, `https://${network}.example.com/ejemplo`]),
) as Record<SocialNetwork, string>

const ready = () => NETWORKS.filter((network) => site.social[network] !== null)
const missing = () => NETWORKS.filter((network) => site.social[network] === null)

/** Enlaces de la Sala de prensa (Facebook y notas) con la URL aún en `null` (Fase 4). */
const PRESS_PENDING_LINKS = prensa.items.filter(
  (item) => item.kind !== 'youtube' && item.url === null,
).length

/** Nombre accesible del enlace de una red (empieza por el texto visible, WCAG 2.5.3). */
const socialLabel = (network: SocialNetwork) =>
  `${ui.socialNetworks[network]} ${ui.socialOf} ${site.name} ${ui.opensInNewTab}`

function socialSection(container: HTMLElement) {
  return container.querySelector<HTMLElement>(`footer section[aria-label="${ui.socialNav}"]`)
}

describe('T-14 · App con los marcadores null de site.ts', () => {
  it('WhatsApp sigue pendiente (si cambia, esta prueba debe revisarse) y site.social tiene todas las redes', () => {
    expect(site.whatsapp.number).toBeNull()
    expect(Object.keys(site.social).sort()).toEqual([...NETWORKS].sort())
  })

  it('producción: sin "Pendiente", sin aria-disabled, sin CTA, sin WhatsApp y sin las redes null', () => {
    vi.stubEnv('DEV', false)
    const { container } = render(<App />)

    expect(container.textContent).not.toContain(ui.pending)
    expect(container.querySelector(`[aria-disabled], [title="${ui.pending}"]`)).toBeNull()
    expect(container.textContent).not.toContain(ui.writeUs)
    expect(container.textContent).not.toContain(ui.contactUs)
    for (const network of missing()) {
      expect(screen.queryByText(ui.socialNetworks[network], { exact: true })).toBeNull()
    }
    expect(container.querySelector('a[href*="wa.me"], svg path[d^="M12.04 2C6.58"]')).toBeNull()

    for (const link of container.querySelectorAll('a')) {
      expect(link.getAttribute('href') ?? '').not.toMatch(/^$|null|undefined/)
    }
  })

  it('producción: cada red con perfil es un enlace a su URL, en el orden del footer, y Threads está entre ellas', () => {
    vi.stubEnv('DEV', false)
    const { container } = render(<App />)
    expect(ready()).toContain('threads')

    const section = socialSection(container)
    expect(section).not.toBeNull()
    expect(section?.textContent).toContain(ui.followUs)
    const links = within(section!).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      ready().map((network) => site.social[network]),
    )
    expect(links.map((link) => link.getAttribute('aria-label'))).toEqual(ready().map(socialLabel))
    expect(links.map((link) => link.textContent)).toEqual(
      ready().map((network) => ui.socialNetworks[network]),
    )
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(link.querySelector('svg[aria-hidden="true"] path')).not.toBeNull()
    }
  })

  it('producción: el footer usa 3 columnas si hay alguna red con perfil y 2 si no hay ninguna', () => {
    vi.stubEnv('DEV', false)
    const { container, unmount } = render(<App />)
    const grid = container.querySelector('[data-footer-grid]')
    const hasSocial = ready().length > 0
    expect(grid).toHaveClass(hasSocial ? FOOTER_GRID_WITH_SOCIAL : FOOTER_GRID_WITHOUT_SOCIAL)
    expect(grid?.children).toHaveLength(hasSocial ? 3 : 2)
    unmount()

    socialOverride.value = ALL_NULL
    const empty = render(<App />)
    const emptyGrid = empty.container.querySelector('[data-footer-grid]')
    expect(emptyGrid).toHaveClass(FOOTER_GRID_WITHOUT_SOCIAL)
    expect(emptyGrid).not.toHaveClass(FOOTER_GRID_WITH_SOCIAL)
    expect(emptyGrid?.children).toHaveLength(2)
    expect(empty.container.textContent).not.toContain(ui.followUs)
    expect(socialSection(empty.container)).toBeNull()
  })

  it('producción con todas las redes: las 7, Threads incluida, en el orden de ui.socialNetworks', () => {
    vi.stubEnv('DEV', false)
    socialOverride.value = ALL_FILLED
    const { container } = render(<App />)
    const grid = container.querySelector('[data-footer-grid]')
    expect(grid).toHaveClass(FOOTER_GRID_WITH_SOCIAL)
    const list = container.querySelector('[data-social-list]')
    expect(list).toHaveClass(SOCIAL_LIST_COLUMNS)
    const links = within(socialSection(container)!).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      NETWORKS.map((network) => ALL_FILLED[network]),
    )
    expect(links.map((link) => link.textContent)).toEqual(Object.values(ui.socialNetworks))
    expect(NETWORKS).toEqual(WIKI_ORDER)
    expect(links.map((link) => link.textContent)).toContain('Threads')
    // Cada red tiene su propio glifo (ninguno vacío ni repetido), decorativo y con currentColor.
    const glyphs = links.map((link) => link.querySelector('svg path')?.getAttribute('d') ?? '')
    expect(glyphs.every((d) => d.length > 20)).toBe(true)
    expect(new Set(glyphs).size).toBe(NETWORKS.length)
    for (const svg of links.map((link) => link.querySelector('svg'))) {
      expect(svg).toHaveAttribute('aria-hidden', 'true')
      expect(svg).toHaveAttribute('fill', 'currentColor')
    }
  })

  it('desarrollo: con todas las redes "Pendiente", el footer usa 3 columnas', () => {
    vi.stubEnv('DEV', true)
    socialOverride.value = ALL_NULL
    const { container } = render(<App />)
    const grid = container.querySelector('[data-footer-grid]')
    expect(grid).toHaveClass(FOOTER_GRID_WITH_SOCIAL)
    expect(grid?.children).toHaveLength(3)
    const pending = [
      ...(socialSection(container)?.querySelectorAll('[aria-disabled="true"]') ?? []),
    ]
    expect(pending.map((element) => element.textContent)).toEqual(Object.values(ui.socialNetworks))
  })

  it('producción: el menú móvil tampoco muestra el CTA', () => {
    vi.stubEnv('DEV', false)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: ui.openMenu }))
    const dialog = screen.getByRole('dialog')
    expect(dialog.textContent).not.toContain(ui.writeUs)
    expect(dialog.querySelector('[aria-disabled]')).toBeNull()
  })

  it('desarrollo: CTA, WhatsApp y las redes null aparecen como "Pendiente" desactivados, sin href', () => {
    vi.stubEnv('DEV', true)
    const { container } = render(<App />)

    const pending = [...container.querySelectorAll(`[aria-disabled="true"]`)]
    // CTA de la navbar + botón flotante + una por red sin perfil + los enlaces pendientes de la Sala de prensa.
    expect(PRESS_PENDING_LINKS).toBeGreaterThan(0)
    expect(pending).toHaveLength(2 + missing().length + PRESS_PENDING_LINKS)
    for (const element of pending) {
      expect(element).toHaveAttribute('title', ui.pending)
      expect(element).toHaveAttribute('role', 'link')
      expect(element.tagName).not.toBe('A')
      expect(element).not.toHaveAttribute('href')
    }
    const texts = pending.map((element) => element.textContent)
    expect(texts).toContain(ui.writeUs)
    expect(texts.some((text) => text?.includes(ui.contactUs))).toBe(true)
    for (const network of missing()) expect(texts).toContain(ui.socialNetworks[network])
    // Las redes con perfil son enlaces normales también en desarrollo.
    for (const network of ready()) {
      expect(texts).not.toContain(ui.socialNetworks[network])
      expect(screen.getByRole('link', { name: socialLabel(network) })).toHaveAttribute(
        'href',
        site.social[network],
      )
    }
    expect(container.textContent).toContain(ui.followUs)
  })
})
