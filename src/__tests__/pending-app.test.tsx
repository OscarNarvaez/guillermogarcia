// T-14 (I-14) sobre la aplicación (C-9 / O-5 de la Fase 1): con los null actuales de site.ts, en modo
// producción no se renderiza nada que dependa de ellos (CTA "Escríbenos", WhatsApp, redes); en desarrollo
// aparecen como "Pendiente" desactivados (sin href, con aria-disabled y title).
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { FOOTER_GRID_WITH_SOCIAL, FOOTER_GRID_WITHOUT_SOCIAL } from '@/components/layout/Footer'
import { site } from '@/config/site'
import { prensa } from '@/content/prensa'
import { ui } from '@/content/ui'

const SOCIAL_COUNT = Object.keys(site.social).length
/** Enlaces de la Sala de prensa (Facebook y notas) con la URL aún en `null` (Fase 4). */
const PRESS_PENDING_LINKS = prensa.items.filter(
  (item) => item.kind !== 'youtube' && item.url === null,
).length

describe('T-14 · App con los marcadores null de site.ts', () => {
  it('los datos de contacto y redes siguen pendientes (si cambian, esta prueba debe revisarse)', () => {
    expect(site.whatsapp.number).toBeNull()
    expect(Object.values(site.social).every((value) => value === null)).toBe(true)
  })

  it('producción: sin "Pendiente", sin aria-disabled, sin CTA, sin WhatsApp y sin redes', () => {
    vi.stubEnv('DEV', false)
    const { container } = render(<App />)

    expect(container.textContent).not.toContain(ui.pending)
    expect(container.querySelector(`[aria-disabled], [title="${ui.pending}"]`)).toBeNull()
    expect(container.textContent).not.toContain(ui.writeUs)
    expect(container.textContent).not.toContain(ui.contactUs)
    expect(container.textContent).not.toContain(ui.followUs)
    for (const name of Object.values(ui.socialNetworks)) {
      expect(screen.queryByText(name, { exact: true })).toBeNull()
    }
    expect(container.querySelector('a[href*="wa.me"], svg path[d^="M12.04 2C6.58"]')).toBeNull()

    for (const link of container.querySelectorAll('a')) {
      expect(link.getAttribute('href') ?? '').not.toMatch(/^$|null|undefined/)
    }
  })

  it('producción: sin redes visibles, el footer usa 2 columnas (sin columna vacía)', () => {
    vi.stubEnv('DEV', false)
    const { container } = render(<App />)
    const grid = container.querySelector('[data-footer-grid]')
    expect(grid).toHaveClass(FOOTER_GRID_WITHOUT_SOCIAL)
    expect(grid).not.toHaveClass(FOOTER_GRID_WITH_SOCIAL)
    expect(grid?.children).toHaveLength(2)
  })

  it('desarrollo: con las redes "Pendiente" visibles, el footer usa 3 columnas', () => {
    vi.stubEnv('DEV', true)
    const { container } = render(<App />)
    const grid = container.querySelector('[data-footer-grid]')
    expect(grid).toHaveClass(FOOTER_GRID_WITH_SOCIAL)
    expect(grid?.children).toHaveLength(3)
  })

  it('producción: el menú móvil tampoco muestra el CTA', () => {
    vi.stubEnv('DEV', false)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: ui.openMenu }))
    const dialog = screen.getByRole('dialog')
    expect(dialog.textContent).not.toContain(ui.writeUs)
    expect(dialog.querySelector('[aria-disabled]')).toBeNull()
  })

  it('desarrollo: CTA, WhatsApp y las redes aparecen como "Pendiente" desactivados, sin href', () => {
    vi.stubEnv('DEV', true)
    const { container } = render(<App />)

    const pending = [...container.querySelectorAll(`[aria-disabled="true"]`)]
    // CTA de la navbar + botón flotante + una por red + los enlaces pendientes de la Sala de prensa.
    expect(PRESS_PENDING_LINKS).toBeGreaterThan(0)
    expect(pending).toHaveLength(2 + SOCIAL_COUNT + PRESS_PENDING_LINKS)
    for (const element of pending) {
      expect(element).toHaveAttribute('title', ui.pending)
      expect(element).toHaveAttribute('role', 'link')
      expect(element.tagName).not.toBe('A')
      expect(element).not.toHaveAttribute('href')
    }
    const texts = pending.map((element) => element.textContent)
    expect(texts).toContain(ui.writeUs)
    expect(texts.some((text) => text?.includes(ui.contactUs))).toBe(true)
    for (const name of Object.values(ui.socialNetworks)) expect(texts).toContain(name)
    expect(container.textContent).toContain(ui.followUs)
  })
})
