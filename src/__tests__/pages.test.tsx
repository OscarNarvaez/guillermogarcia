// Páginas «Trayectoria» y «Leyes y gestiones» (02, «Páginas»; 03, «Páginas Trayectoria y Gestión»): botones de
// «Quién soy», navegación de las subpáginas (T-3: `./#…` a anclas que existen en el inicio), pestañas accesibles
// (teclado, sin JS y con la app tarde), contenido del cliente (cifras contadas, Senado sin fechas ni tiempo verbal),
// la plantilla del prerender y las rutas.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import Gestion from '@/components/pages/Gestion'
import Trayectoria from '@/components/pages/Trayectoria'
import { Tabs } from '@/components/ui/Tabs'
import { site } from '@/config/site'
import { gestion, gestionStats } from '@/content/gestion'
import { navigation, navigationFor } from '@/content/navigation'
import { pages } from '@/content/pages'
import { trayectoria } from '@/content/trayectoria'
import { ui } from '@/content/ui'
import { JS_LATE_ATTRIBUTE } from '@/lib/hydration'
import { pageFile, pageFromPath, pageHref, pagePath, PAGE_IDS, SUBPAGE_IDS } from '@/lib/pages'
import { fontPreloadTag, HTML_OPEN_TAG, pageTemplate } from '../../scripts/page-html.mjs'
import indexHtml from '../../index.html?raw'

afterEach(() => {
  document.documentElement.removeAttribute(JS_LATE_ATTRIBUTE)
})

describe('rutas de las páginas (src/lib/pages.ts)', () => {
  it('tres páginas planas en la raíz: enlaces relativos, URL sin extensión y un HTML por página', () => {
    expect(PAGE_IDS).toEqual(['inicio', 'trayectoria', 'gestion'])
    expect(SUBPAGE_IDS).toEqual(['trayectoria', 'gestion'])
    expect(PAGE_IDS.map(pageHref)).toEqual(['./', './trayectoria', './gestion'])
    expect(PAGE_IDS.map(pagePath)).toEqual(['', 'trayectoria', 'gestion'])
    expect(PAGE_IDS.map(pageFile)).toEqual(['index.html', 'trayectoria.html', 'gestion.html'])
  })

  it('pageFromPath (servidor de desarrollo): último segmento, con o sin .html, base o barra final', () => {
    expect(pageFromPath('/')).toBe('inicio')
    expect(pageFromPath('/index.html')).toBe('inicio')
    expect(pageFromPath('/trayectoria')).toBe('trayectoria')
    expect(pageFromPath('/trayectoria.html?x=1#y')).toBe('trayectoria')
    expect(pageFromPath('/guillermogarcia/gestion/')).toBe('gestion')
    expect(pageFromPath('/inicio')).toBe('inicio')
    expect(pageFromPath('/otra')).toBe('inicio')
  })
})

describe('plantilla del prerender (scripts/page-html.mjs)', () => {
  const FONT = './assets/montserrat-latin-wght-normal-abc123.woff2'

  it('pone data-page en <html> y, solo en las subpáginas, cambia la precarga del logo por la de Montserrat', () => {
    expect(indexHtml).toContain(HTML_OPEN_TAG)
    const home = pageTemplate(indexHtml, 'inicio', FONT)
    expect(home).toContain('<html lang="es" class="no-js" data-page="inicio">')
    expect(home).toMatch(/<link\s+rel="preload"\s+as="image"/)
    expect(home).not.toContain('as="font"')
    for (const page of SUBPAGE_IDS) {
      const html = pageTemplate(indexHtml, page, FONT)
      expect(html).toContain(`<html lang="es" class="no-js" data-page="${page}">`)
      expect(html).not.toMatch(/rel="preload"\s+as="image"/)
      expect(html.match(/rel="preload"/g)).toHaveLength(1)
      expect(html).toContain(
        `<link rel="preload" as="font" type="font/woff2" href="${FONT}" crossorigin />`,
      )
      // El resto de la plantilla, intacto (script en línea, marcadores, entrada del cliente).
      expect(html).toContain('<!--app-head-->')
      expect(html).toContain('<!--app-html-->')
      expect(html).toContain('/src/entry-client.tsx')
    }
  })

  it('falla con una plantilla inesperada (sin <html> esperado o sin la precarga), una página o una fuente no válidas', () => {
    expect(() =>
      pageTemplate(indexHtml.replace(HTML_OPEN_TAG, '<html>'), 'gestion', FONT),
    ).toThrow()
    expect(() =>
      pageTemplate(indexHtml.replace(/rel="preload"/, 'rel="x"'), 'gestion', FONT),
    ).toThrow()
    expect(() => pageTemplate(indexHtml, 'Gestion"', FONT)).toThrow()
    // Una subpágina sin fuente, o con una ruta que no es un woff2 del build, no se genera.
    expect(() => pageTemplate(indexHtml, 'gestion')).toThrow()
    expect(() => fontPreloadTag('./assets/x.woff2" onload="x')).toThrow()
    expect(() => fontPreloadTag('https://fonts.example/x.woff2')).toThrow()
  })
})

describe('«Quién soy» · botones a las subpáginas', () => {
  it('dos enlaces, «Conoce su trayectoria» y «Leyes y gestiones», a ./trayectoria y ./gestion', () => {
    render(<App />)
    const section = document.getElementById('quien-soy') as HTMLElement
    const trayectoriaLink = within(section).getByRole('link', { name: pages.trayectoria.linkLabel })
    const gestionLink = within(section).getByRole('link', { name: pages.gestion.linkLabel })
    expect(trayectoriaLink).toHaveAttribute('href', './trayectoria')
    expect(gestionLink).toHaveAttribute('href', './gestion')
    expect(pages.trayectoria.linkLabel).toBe('Conoce su trayectoria')
    expect(pages.gestion.linkLabel).toBe('Leyes y gestiones')
    // Píldora con borde gold sobre ggr-950 (foco gold por `surface-dark`), mismos enlaces internos (sin target).
    expect(section).toHaveClass('surface-dark')
    for (const link of [trayectoriaLink, gestionLink]) {
      expect(link.className).toMatch(/\bborder-gold\b/)
      expect(link).not.toHaveAttribute('target')
    }
  })

  it('el contenido nuevo no se muestra en la página de inicio (solo los botones)', () => {
    const { container } = render(<App />)
    const text = container.textContent ?? ''
    expect(text).not.toContain(trayectoria.profile.summary)
    expect(text).not.toContain(gestion.groups[0].items[0])
    expect(text).not.toContain(trayectoria.header.slogan)
  })
})

describe('T-3 · navegación de las subpáginas', () => {
  it('navigationFor: las mismas anclas, con ./ delante fuera del inicio', () => {
    expect(navigationFor('inicio')).toBe(navigation)
    for (const page of SUBPAGE_IDS) {
      expect(navigationFor(page)).toEqual(
        navigation.map((link) => ({ label: link.label, href: `./${link.href}` })),
      )
    }
  })

  it.each(SUBPAGE_IDS)(
    '%s: navbar, menú móvil y footer llevan a anclas que existen en el inicio',
    (page) => {
      const home = render(<App />)
      const homeIds = new Set([...home.container.querySelectorAll('[id]')].map((node) => node.id))
      home.unmount()

      const content = page === 'trayectoria' ? <Trayectoria /> : <Gestion />
      const { container } = render(<App page={page}>{content}</App>)
      const header = container.querySelector('header') as HTMLElement
      const footer = container.querySelector('footer') as HTMLElement
      fireEvent.click(screen.getByRole('button', { name: ui.openMenu }))
      const dialog = screen.getByRole('dialog', { name: ui.menu })
      for (const scope of [within(header).getByRole('navigation'), footer, dialog]) {
        const hrefs = [...scope.querySelectorAll('a[href^="./#"]')].map(
          (link) => link.getAttribute('href') ?? '',
        )
        expect(hrefs).toEqual(navigation.map((link) => `./${link.href}`))
        for (const href of hrefs) expect(homeIds.has(href.slice(3)), href).toBe(true)
        expect(scope.querySelectorAll('a[href^="#"]')).toHaveLength(0)
      }
    },
  )

  it('el monograma de la navbar enlaza al inicio en las subpáginas (y sube al principio en el inicio)', () => {
    const { unmount } = render(
      <App page="gestion">
        <Gestion />
      </App>,
    )
    expect(screen.getByRole('link', { name: `${site.name}: ${ui.goHome}` })).toHaveAttribute(
      'href',
      './',
    )
    unmount()
    render(<App />)
    expect(
      screen.getByRole('button', { name: `${site.name}: ${ui.backToTop}` }),
    ).toBeInTheDocument()
  })

  it('sin intro del volcán en las subpáginas', () => {
    const { container } = render(
      <App page="trayectoria">
        <Trayectoria />
      </App>,
    )
    expect(container.querySelector('[data-intro]')).toBeNull()
    expect(container.querySelectorAll('h1')).toHaveLength(1)
  })
})

describe('«Leyes y gestiones» · pestañas (APG «Tabs»)', () => {
  function renderGestion() {
    return render(
      <App page="gestion">
        <Gestion />
      </App>,
    )
  }

  it('tras montar: tablist con su nombre, una pestaña por grupo con su cifra y solo el panel activo visible', () => {
    renderGestion()
    const tablist = screen.getByRole('tablist', { name: gestion.groupsLabel })
    const tabs = within(tablist).getAllByRole('tab')
    expect(tabs.map((tab) => tab.textContent)).toEqual(
      gestion.groups.map((group) => `${group.tabLabel}${group.items.length}`),
    )
    expect(tabs.map((tab) => tab.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false'])
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1])
    for (const [index, group] of gestion.groups.entries()) {
      const panel = document.getElementById(group.id) as HTMLElement
      expect(panel).toHaveAttribute('role', 'tabpanel')
      expect(panel).toHaveAttribute('aria-labelledby', tabs[index]?.id)
      expect(tabs[index]).toHaveAttribute('aria-controls', group.id)
      expect(panel.hidden).toBe(index !== 0)
      expect(panel).not.toHaveAttribute('data-tab-inactive')
      expect(panel.tabIndex).toBe(0)
    }
  })

  it('teclado: → y ← cíclicas, Inicio y Fin; la pestaña elegida recibe el foco y muestra su panel', () => {
    renderGestion()
    const tabs = screen.getAllByRole('tab')
    const [first, second, third] = tabs as [HTMLElement, HTMLElement, HTMLElement]
    act(() => first.focus())
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    expect(second).toHaveFocus()
    expect(second).toHaveAttribute('aria-selected', 'true')
    expect(document.getElementById(gestion.groups[1].id)?.hidden).toBe(false)
    expect(document.getElementById(gestion.groups[0].id)?.hidden).toBe(true)
    fireEvent.keyDown(second, { key: 'End' })
    expect(third).toHaveFocus()
    fireEvent.keyDown(third, { key: 'ArrowRight' })
    expect(first).toHaveFocus()
    fireEvent.keyDown(first, { key: 'ArrowLeft' })
    expect(third).toHaveFocus()
    fireEvent.keyDown(third, { key: 'Home' })
    expect(first).toHaveFocus()
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1])
    // Otras teclas no hacen nada.
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    expect(first).toHaveAttribute('aria-selected', 'true')
  })

  it('clic en una pestaña muestra su panel, con su lista de ✓ y, en debates, el destacado de «más de 60»', () => {
    renderGestion()
    fireEvent.click(screen.getByRole('tab', { name: new RegExp(gestion.groups[2].tabLabel) }))
    const panel = screen.getByRole('tabpanel')
    expect(panel.id).toBe('debates')
    expect(within(panel).getAllByRole('listitem')).toHaveLength(gestion.groups[2].items.length)
    expect(panel).toHaveTextContent(gestion.debatesTotal.highlight)
  })

  describe('enlace directo a un grupo (#leyes, #gestiones, #debates; C-2 del centinela)', () => {
    // jsdom no implementa scrollIntoView: se simula en cada prueba y se quita después.
    let scrollIntoView = vi.fn()
    beforeEach(() => {
      scrollIntoView = vi.fn()
      Element.prototype.scrollIntoView = scrollIntoView
    })
    afterEach(() => {
      window.history.replaceState(null, '', window.location.pathname)
      delete (Element.prototype as Partial<Element>).scrollIntoView
    })

    const selectedPanel = () => screen.getByRole('tabpanel').id

    it('al entrar con #debates se abre su pestaña y se lleva a la vista', async () => {
      window.history.replaceState(null, '', '#debates')
      renderGestion()
      expect(selectedPanel()).toBe('debates')
      expect(screen.getByRole('tab', { selected: true })).toHaveAttribute(
        'aria-controls',
        'debates',
      )
      expect(document.getElementById('leyes')?.hidden).toBe(true)
      await waitFor(() => expect(scrollIntoView).toHaveBeenCalled())
      expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('debates'))
    })

    it('si el ancla cambia con la página abierta, cambia la pestaña; otro ancla no hace nada', () => {
      renderGestion()
      expect(selectedPanel()).toBe('leyes')
      act(() => {
        window.history.replaceState(null, '', '#gestiones')
        window.dispatchEvent(new HashChangeEvent('hashchange'))
      })
      expect(selectedPanel()).toBe('gestiones')
      act(() => {
        window.history.replaceState(null, '', '#contenido-principal')
        window.dispatchEvent(new HashChangeEvent('hashchange'))
      })
      expect(selectedPanel()).toBe('gestiones')
    })

    it('la pestaña que elige el usuario no se deshace al volver a renderizar (el ancla solo se aplica al cambiar)', () => {
      window.history.replaceState(null, '', '#debates')
      const { rerender } = renderGestion()
      fireEvent.click(screen.getByRole('tab', { name: new RegExp(gestion.groups[1].tabLabel) }))
      rerender(
        <App page="gestion">
          <Gestion />
        </App>,
      )
      expect(selectedPanel()).toBe('gestiones')
    })

    it('tampoco si el padre pasa pestañas nuevas en cada render (el ancla depende de los ids, no del array)', () => {
      const tabs = () =>
        ['a', 'b', 'c'].map((id) => ({ id, label: id.toUpperCase(), title: id, content: null }))
      window.history.replaceState(null, '', '#b')
      const { rerender } = render(<Tabs label="Grupos" items={tabs()} />)
      expect(selectedPanel()).toBe('b')
      fireEvent.click(screen.getByRole('tab', { name: 'C' }))
      rerender(<Tabs label="Grupos" items={tabs()} />)
      expect(selectedPanel()).toBe('c')
    })
  })

  it('si la app arrancó tarde (data-js-late), se queda sin pestañas: enlaces y los tres grupos a la vista', () => {
    document.documentElement.setAttribute(JS_LATE_ATTRIBUTE, '')
    renderGestion()
    expect(screen.queryByRole('tablist')).toBeNull()
    const nav = screen.getByRole('navigation', { name: gestion.groupsLabel })
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(gestion.groups.map((group) => `#${group.id}`))
    for (const group of gestion.groups) {
      expect(document.getElementById(group.id)?.hidden).toBe(false)
    }
  })

  it('CSS: los paneles inactivos se ocultan solo con JS y sin data-js-late (patrón de data-requires-js)', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')
    const rule = /([^{}]*)\{\s*display:\s*none;\s*\}/g
    const selectors = [...css.matchAll(rule)].map((match) =>
      (match[1] ?? '').trim().split('\n').pop(),
    )
    expect(selectors).toContain('.js:not([data-js-late]) [data-tab-inactive]')
  })
})

describe('contenido del cliente (Word e infografía, 2026-12-15)', () => {
  it('cifras: las de las listas se cuentan (21 leyes, 12 gestiones, 8 debates); +60 es la cifra fija del cliente', () => {
    const [leyes, gestiones, debates] = gestion.groups
    expect([leyes.items.length, gestiones.items.length, debates.items.length]).toEqual([21, 12, 8])
    expect(gestionStats.map((stat) => stat.value)).toEqual([
      '+60',
      String(leyes.items.length),
      String(gestiones.items.length),
    ])
    expect(gestion.debatesTotal.highlight).toContain('más de 60 debates y audiencias públicas')
    // Sin repetidos.
    for (const group of gestion.groups) expect(new Set(group.items).size).toBe(group.items.length)
  })

  it('erratas corregidas («Pontificia», «océanos»)', () => {
    const all = JSON.stringify({ trayectoria, gestion, pages })
    expect(all).toContain('Pontificia Universidad Javeriana')
    expect(all).not.toContain('Pontifica ')
    expect(all).toContain('Ley de los océanos')
    expect(all).not.toContain('oceáanos')
  })

  it('sin datos de contacto de la oficina del Senado (correo, dirección y teléfono del Word): patrones genéricos', () => {
    // Decisión del cliente: no se publican. La prueba no repite los datos (el repositorio es público): busca
    // cualquier dato de contacto con forma de correo, teléfono o dirección en el contenido y en el texto visible
    // de las subpáginas (C-3 del centinela de las páginas).
    const visible = (['trayectoria', 'gestion'] as const).map((page) => {
      const { container, unmount } = render(
        <App page={page}>{page === 'trayectoria' ? <Trayectoria /> : <Gestion />}</App>,
      )
      const text = container.textContent
      unmount()
      return text
    })
    const all = [JSON.stringify({ site, trayectoria, gestion, pages }), ...visible].join('\n')
    const contactPatterns: Record<string, RegExp> = {
      correo: /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/i,
      'teléfono (7 o más dígitos, con o sin separadores)': /\d(?:[\s./-]?\d){6,}/,
      'rótulo de teléfono': /\bTel(?:[ée]fono)?\b/i,
      dirección: /\b(?:Carrera|Calle|Avenida|Cra|Kra|Cl|Av)\.?\s*\d/i,
      'número de la dirección («No.» y dos números con guion)': /\bNo\.?\s*\d+\s*-\s*\d+/i,
      'oficina («Of.» y un número)': /\bOf(?:icina)?\.?\s*\d/i,
      edificio: /\bEdificio\b/i,
    }
    for (const [name, pattern] of Object.entries(contactPatterns)) {
      expect(all.match(pattern)?.[0], name).toBeUndefined()
    }
    // El contenido legítimo que más se parece no cae en los patrones.
    for (const legit of [
      'Ley 1751 de 2015',
      '@GGarciaRealpe',
      'https://x.com/GGarciaRealpe',
      '1994–1997',
    ]) {
      for (const pattern of Object.values(contactPatterns)) expect(legit).not.toMatch(pattern)
    }
    expect(all).toContain('Ley 1751 de 2015')
  })

  it('el Senado, sin fechas ni tiempo verbal (decisión del cliente)', () => {
    const senate = trayectoria.timeline.items.filter((item) => /Senad/.test(item.title))
    expect(senate.map((item) => item.id)).toEqual([
      'senador',
      'vicepresidente-senado',
      'comision-quinta',
    ])
    for (const item of senate) {
      expect(item).not.toHaveProperty('period')
      expect(item.title).not.toMatch(/\d/)
    }
    const texts = JSON.stringify({ trayectoria, pages })
    expect(texts).not.toMatch(
      /actualmente|en la actualidad|\bfue\b|ha tenido la oportunidad|realizó|\b20(?:10|12)\b/i,
    )
    // Los demás cargos conservan sus fechas.
    const periods = Object.fromEntries(
      trayectoria.timeline.items.map((item) => [
        item.id,
        'period' in item ? item.period : undefined,
      ]),
    )
    expect(periods['ministerio-interior']).toBe('1994–1997')
    expect(periods['candidato-gobernacion']).toBe('2000 y 2003')
  })

  it('tres causas en SpotlightCard: con la gente, con el ambiente, con los animales', () => {
    const { container } = render(
      <App page="trayectoria">
        <Trayectoria />
      </App>,
    )
    const cards = [...container.querySelectorAll('[data-cause]')]
    expect(cards.map((card) => card.getAttribute('data-cause'))).toEqual([
      'gente',
      'ambiente',
      'animales',
    ])
    // Texto del Word (C-4 del centinela); única excepción, «pertenece a» → «integrante de» (Congreso sin tiempo verbal).
    const [gente, ambiente, animales] = trayectoria.causes.items
    expect(gente.text).toContain(
      'en la búsqueda de la paz nacional y en lograr precios justos en los combustibles',
    )
    expect(ambiente.text).toBe('Es un aliado de la defensa del medio ambiente.')
    expect(animales.text).toContain(
      'defensor de los derechos de los animales, integrante de la bancada animalista del Congreso',
    )
    expect(animales.text).not.toContain('pertenece')
    // La línea de tiempo es una lista ordenada con todos los cargos.
    expect(container.querySelectorAll('ol > li[data-timeline-item]')).toHaveLength(
      trayectoria.timeline.items.length,
    )
  })
})

describe('texto al 200 % en 320 px (R-1, WCAG 1.4.10): las palabras largas se parten en vez de desbordar', () => {
  it('el <h1> de la cabecera parte palabras y cada hito puede encogerse', () => {
    const { container } = render(
      <App page="trayectoria">
        <Trayectoria />
      </App>,
    )
    const h1 = container.querySelector('h1')
    // `wrap-anywhere` y no `wrap-break-word`: el <h1> es un elemento flexible centrado y solo `anywhere` reduce su
    // ancho mínimo (el de la palabra más larga).
    expect(h1?.className.split(' ')).toContain('wrap-anywhere')
    for (const item of container.querySelectorAll('li[data-timeline-item]')) {
      expect(item.className.split(' ')).toContain('min-w-0')
    }
  })
})
