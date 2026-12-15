// Navbar (03-secciones, I-18): menú móvil con aria-expanded/aria-controls, overlay solo cuando está abierto,
// foco, Esc, bloqueo y liberación del scroll, cierre al navegar o al pasar a escritorio, `inert` en el resto
// de la página, botón "Ir al inicio" (scroll suave salvo reduced-motion) y estado al hacer scroll.
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { MOBILE_MENU_ID } from '@/components/layout/Navbar'
import { site } from '@/config/site'
import { navigation } from '@/content/navigation'
import { ui } from '@/content/ui'
import { DESKTOP_NAV_QUERY, REDUCED_MOTION_QUERY } from '@/hooks/useMediaQuery'
import { setMediaQuery } from '@/test/media'

function renderApp() {
  const view = render(<App />)
  const toggle = screen.getByRole('button', { name: ui.openMenu })
  return { ...view, toggle }
}

/** Hijos directos del contenedor de la página (SkipLink, header, main, footer, WhatsApp, overlay). */
function pageParts(container: HTMLElement) {
  return [...container.children] as HTMLElement[]
}

afterEach(() => {
  document.body.style.overflow = ''
})

describe('Navbar · menú móvil', () => {
  it('cerrado: aria-expanded="false", aria-controls y ningún overlay en el DOM (ni oculto)', () => {
    const { toggle, container } = renderApp()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveAttribute('aria-controls', MOBILE_MENU_ID)
    expect(container.querySelector(`#${MOBILE_MENU_ID}`)).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(container.querySelector('[inert]')).toBeNull()
  })

  it('abierto: overlay oscuro con id de aria-controls, foco en el primer enlace, scroll bloqueado y resto inert', () => {
    document.body.style.overflow = 'clip'
    const { toggle, container } = renderApp()
    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const dialog = screen.getByRole('dialog', { name: ui.menu })
    expect(dialog).toHaveAttribute('id', MOBILE_MENU_ID)
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog.className).toMatch(/\bsurface-dark\b/)
    expect(dialog.className).toMatch(/\bbg-ggr-950\/90\b/)
    // Ninguna utilidad que lo oculte sin variante (`min-[901px]:hidden` solo aplica en escritorio).
    const tokens = dialog.className.split(/\s+/)
    for (const hiding of ['invisible', 'opacity-0', 'hidden']) expect(tokens).not.toContain(hiding)

    expect(document.activeElement).toBe(
      within(dialog).getByRole('link', { name: navigation[0]?.label ?? '' }),
    )
    expect(dialog.contains(document.activeElement)).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')

    const parts = pageParts(container)
    expect(parts).toContain(dialog)
    for (const part of parts) {
      if (part === dialog) expect(part).not.toHaveAttribute('inert')
      else expect(part, part.tagName).toHaveAttribute('inert')
    }
    expect(container.querySelector('main')).toHaveAttribute('inert')
    expect(container.querySelector('header')).toHaveAttribute('inert')
    expect(container.querySelector('footer')).toHaveAttribute('inert')
  })

  it('Esc: cierra, libera el scroll (valor previo), quita inert y devuelve el foco a la hamburguesa', () => {
    document.body.style.overflow = 'clip'
    const { toggle, container } = renderApp()
    fireEvent.click(toggle)
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(document.body.style.overflow).toBe('clip')
    expect(container.querySelector('[inert]')).toBeNull()
    expect(document.activeElement).toBe(toggle)
  })

  it('otras teclas no cierran el menú', () => {
    const { toggle } = renderApp()
    fireEvent.click(toggle)
    fireEvent.keyDown(document, { key: 'Enter' })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('✕: cierra y devuelve el foco a la hamburguesa', () => {
    const { toggle } = renderApp()
    fireEvent.click(toggle)
    fireEvent.click(screen.getByRole('button', { name: ui.closeMenu }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(toggle)
  })

  it('pulsar un enlace cierra el menú y libera el scroll; el foco no vuelve a la hamburguesa', () => {
    const { toggle, container } = renderApp()
    fireEvent.click(toggle)
    const dialog = screen.getByRole('dialog')
    const link = within(dialog).getByRole('link', { name: navigation[2]?.label ?? '' })
    expect(link).toHaveAttribute('href', navigation[2]?.href)
    fireEvent.click(link)

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.body.style.overflow).toBe('')
    expect(container.querySelector('[inert]')).toBeNull()
    expect(document.activeElement).not.toBe(toggle)
  })

  it('pasar a escritorio (> 900 px) cierra el menú', () => {
    const { toggle, container } = renderApp()
    fireEvent.click(toggle)
    act(() => setMediaQuery(DESKTOP_NAV_QUERY, true))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.body.style.overflow).toBe('')
    expect(container.querySelector('[inert]')).toBeNull()
  })

  it('desmontar con el menú abierto libera el scroll', () => {
    const { toggle, unmount } = renderApp()
    fireEvent.click(toggle)
    expect(document.body.style.overflow).toBe('hidden')
    unmount()
    expect(document.body.style.overflow).toBe('')
  })

  it('foco atrapado (P-6): Tab tras el último elemento vuelve al primero y Shift+Tab, al revés', () => {
    const { toggle } = renderApp()
    fireEvent.click(toggle)
    const dialog = screen.getByRole('dialog')
    const close = within(dialog).getByRole('button', { name: ui.closeMenu })
    const links = [...dialog.querySelectorAll<HTMLElement>('a[href]')]
    expect(within(dialog).getByText(ui.writeUs)).not.toHaveAttribute('href')
    const last = links[links.length - 1] as HTMLElement
    // En desarrollo el CTA está "Pendiente" (sin href, no enfocable): el último es "Sala de prensa".
    expect(last).toHaveAttribute('href', navigation[navigation.length - 1]?.href)

    last.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(document.activeElement).toBe(close)

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)

    // En medio del recorrido no interviene (el navegador mueve el foco de forma normal).
    const first = links[0] as HTMLElement
    first.focus()
    const tab = fireEvent.keyDown(document, { key: 'Tab' })
    expect(tab).toBe(true)
    expect(document.activeElement).toBe(first)

    // Si el foco estuviera fuera del overlay, Tab lo devuelve dentro.
    act(() => (document.activeElement as HTMLElement | null)?.blur())
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(dialog.contains(document.activeElement)).toBe(true)
  })

  it('el SkipLink conserva su relleno al recibir el foco (P-1)', () => {
    renderApp()
    const skip = screen.getByRole('link', { name: ui.skipToContent })
    const tokens = skip.className.split(/\s+/)
    expect(tokens).toEqual(
      expect.arrayContaining(['focus:not-sr-only', 'focus:px-4', 'focus:py-3']),
    )
    // `not-sr-only` aplica `padding: 0`: el relleno debe ir después, con la misma variante.
    expect(tokens.indexOf('focus:px-4')).toBeGreaterThan(tokens.indexOf('focus:not-sr-only'))
  })

  it('el SkipLink con foco aparece debajo de la navbar, sin tapar el monograma (O-2 de la Fase 7)', () => {
    const { container } = renderApp()
    const skip = screen.getByRole('link', { name: ui.skipToContent })
    const tokens = skip.className.split(/\s+/)
    // Navbar de `h-18` (4,5 rem): el enlace empieza 0,5 rem por debajo (`top-20` = 5 rem).
    expect(container.querySelector('header .h-18')).not.toBeNull()
    expect(tokens).toContain('focus:top-20')
    expect(tokens.some((token) => /^focus:top-(?!20$)/.test(token))).toBe(false)
  })

  it('abrir y cerrar varias veces no deja restos', () => {
    const { toggle, container } = renderApp()
    for (let i = 0; i < 3; i++) {
      fireEvent.click(toggle)
      fireEvent.keyDown(document, { key: 'Escape' })
    }
    expect(document.body.style.overflow).toBe('')
    expect(container.querySelector('[inert]')).toBeNull()
    expect(container.querySelector(`#${MOBILE_MENU_ID}`)).toBeNull()
  })
})

describe('Navbar · monograma, scroll y escritorio', () => {
  it('el monograma es un botón que sube al inicio con scroll suave', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    renderApp()
    const home = screen.getByRole('button', { name: `${site.name}: ${ui.backToTop}` })
    expect(home.querySelector('img')).toHaveAttribute('alt', '')
    fireEvent.click(home)
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
  })

  it('con reduced-motion, sin scroll suave', () => {
    setMediaQuery(REDUCED_MOTION_QUERY, true)
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: `${site.name}: ${ui.backToTop}` }))
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' })
  })

  it('al pasar de 24 px de scroll, la navbar gana sombra y opacidad (y las pierde al volver)', async () => {
    const { container } = renderApp()
    const header = container.querySelector('header') as HTMLElement
    const surface = header.firstElementChild as HTMLElement
    expect(header).not.toHaveAttribute('data-scrolled')
    expect(surface.className).toMatch(/\bbg-cream\/85\b/)

    const setScrollY = (value: number) =>
      Object.defineProperty(window, 'scrollY', { value, configurable: true, writable: true })
    setScrollY(24)
    fireEvent.scroll(window)
    await new Promise((resolve) => requestAnimationFrame(resolve))
    expect(header).not.toHaveAttribute('data-scrolled')

    setScrollY(25)
    fireEvent.scroll(window)
    await waitFor(() => expect(header).toHaveAttribute('data-scrolled'))
    expect(surface.className).toMatch(/\bbg-cream\/95\b/)
    expect(surface.className).toMatch(/shadow-\[/)

    setScrollY(0)
    fireEvent.scroll(window)
    await waitFor(() => expect(header).not.toHaveAttribute('data-scrolled'))
  })

  it('escritorio: enlaces y CTA dentro de <nav>, con la hamburguesa marcada para ocultarse > 900 px', () => {
    const { toggle, container } = renderApp()
    const nav = container.querySelector('header nav') as HTMLElement
    expect(nav).toHaveAttribute('aria-label', ui.mainNav)
    expect(nav.className).toMatch(/\bmin-\[901px\]:block\b/)
    expect(toggle.className).toMatch(/\bmin-\[901px\]:hidden\b/)
    expect([...nav.querySelectorAll('a')].map((link) => link.textContent)).toEqual(
      navigation.map((link) => link.label),
    )
  })
})

describe('Navbar · sin JS y texto ampliado (centinela de la Fase 6)', () => {
  it('C-3 · la hamburguesa solo se muestra con JS (data-requires-js) y el footer repite la navegación', () => {
    const { toggle, container } = renderApp()
    expect(toggle).toHaveAttribute('data-requires-js')
    // Sin JS, la alternativa visible: los mismos enlaces en el footer (que no dependen de JS).
    const footerNav = within(container.querySelector('footer') as HTMLElement).getByRole(
      'navigation',
      { name: ui.footerNav },
    )
    expect(footerNav.closest('[data-requires-js]')).toBeNull()
    expect([...footerNav.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual(
      navigation.map((link) => link.href),
    )
  })

  it('C-2 · el monograma va en px y encoge con su proporción; la hamburguesa no encoge', () => {
    const { toggle } = renderApp()
    const home = screen.getByRole('button', { name: `${site.name}: ${ui.backToTop}` })
    const img = home.querySelector('img') as HTMLImageElement
    const classes = img.className.split(/\s+/)
    // 159 px de ancho = 48 px de alto con la proporción del recorte (sin rem: no crece con el texto).
    expect(Math.round((48 * site.monogram.width) / site.monogram.height)).toBe(159)
    expect(classes).toEqual(expect.arrayContaining(['w-[159px]', 'max-w-full', 'h-auto']))
    expect(classes.some((name) => /^(?:h|size)-(?:\d|\[)/.test(name))).toBe(false)
    expect(home.className.split(/\s+/)).toContain('min-w-0')
    expect(home.className).not.toMatch(/\bshrink-0\b/)
    expect(toggle.className.split(/\s+/)).toContain('shrink-0')
  })

  it('C-2 · el footer usa una columna minmax(0, 1fr) en móvil y su marca se parte', () => {
    const { container } = renderApp()
    const grid = container.querySelector('[data-footer-grid]') as HTMLElement
    expect(grid.className.split(/\s+/)).toContain('grid-cols-1')
    const brand = grid.querySelector('p') as HTMLElement
    expect(brand.className).toMatch(/\bwrap-anywhere\b/)
  })
})
