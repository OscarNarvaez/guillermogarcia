// @vitest-environment node
// Subpáginas «Trayectoria» y «Leyes y gestiones» (02, «Páginas»; 03, «Páginas Trayectoria y Gestión») en el
// servidor, como el prerender: render() sin `window` ni `document` (T-12a), un solo `<h1>` (I-17, D-8), sin la intro
// del volcán, navegación a las secciones del inicio (`./#…`, T-3) y, en «Leyes y gestiones», los tres grupos completos
// en el HTML (sin JS se ven todos; regla 7 de 04).
import { describe, expect, it } from 'vitest'
import { render } from '@/entry-server'
import { gestion } from '@/content/gestion'
import { navigation } from '@/content/navigation'
import { trayectoria } from '@/content/trayectoria'
import { INTRO_LAYER_ID } from '@/lib/intro'

const pages = {
  inicio: render('inicio'),
  trayectoria: render('trayectoria'),
  gestion: render('gestion'),
}

/** Valores de un atributo en un HTML. */
function attributeValues(html: string, name: string): string[] {
  return [...html.matchAll(new RegExp(`\\s${name}="([^"]*)"`, 'gi'))].map((match) => match[1] ?? '')
}

/** HTML de la etiqueta de apertura del elemento con ese `id`. */
function openTag(html: string, id: string): string {
  return new RegExp(`<[a-z]+\\b[^>]*\\sid="${id}"[^>]*>`, 'i').exec(html)?.[0] ?? ''
}

describe('subpáginas · render del servidor (T-12a, I-17)', () => {
  it.each(['trayectoria', 'gestion'] as const)(
    '%s: un solo <h1>, con el título de la página, dentro de <main>',
    (page) => {
      const html = pages[page]
      const headings = [...html.matchAll(/<h1[\s>][\s\S]*?<\/h1>/gi)].map((match) => match[0])
      expect(headings).toHaveLength(1)
      const title = page === 'trayectoria' ? trayectoria.header.title : gestion.header.title
      expect(headings[0]).toContain(title)
      expect(html).toMatch(
        /<main\b[^>]*\sid="contenido-principal"[^>]*>(?:(?!<\/main>)[\s\S])*<h1[\s>]/i,
      )
    },
  )

  it.each(['trayectoria', 'gestion'] as const)(
    '%s: el <h1> es texto estático, visible desde el primer pintado (regla 6 de 04); la entrada es del rótulo',
    (page) => {
      const html = pages[page]
      const header = page === 'trayectoria' ? trayectoria.header : gestion.header
      // Solo el texto: sin envolturas, sin data-anim-pending y sin SplitText (C-1 del centinela de las páginas).
      expect(html).toMatch(new RegExp(`<h1\\b[^>]*>${header.title}</h1>`))
      // El rótulo, justo encima, sí espera su entrada (SplitText, vía RevealText).
      expect(html).toMatch(
        new RegExp(`<p\\b[^>]*data-anim-pending=""[^>]*>${header.eyebrow}</p>\\s*<h1\\b`),
      )
    },
  )

  it('sin intro del volcán en las subpáginas; el inicio sí la lleva', () => {
    expect(pages.inicio).toContain(`id="${INTRO_LAYER_ID}"`)
    expect(pages.trayectoria).not.toContain(INTRO_LAYER_ID)
    expect(pages.gestion).not.toContain(INTRO_LAYER_ID)
  })

  it('la navbar y el footer de las subpáginas llevan a las secciones del inicio (./#…); el inicio, a sus anclas', () => {
    const anchors = navigation.map((link) => link.href)
    for (const page of ['trayectoria', 'gestion'] as const) {
      const hrefs = attributeValues(pages[page], 'href')
      // Navbar (escritorio) y footer: cada ancla dos veces, siempre como ./#ancla.
      for (const anchor of anchors) {
        expect(
          hrefs.filter((href) => href === `./${anchor}`),
          `${page} ${anchor}`,
        ).toHaveLength(2)
        expect(hrefs, `${page} ${anchor}`).not.toContain(anchor)
      }
      // Las anclas propias de la subpágina sí existen en ella (los enlaces a cada grupo de «Leyes y gestiones»).
      for (const href of hrefs.filter((value) => value.startsWith('#'))) {
        expect(pages[page], `${page} ${href}`).toContain(`id="${href.slice(1)}"`)
      }
    }
    const homeHrefs = attributeValues(pages.inicio, 'href')
    for (const anchor of anchors) expect(homeHrefs).toContain(anchor)
  })

  it('«Volver al inicio» (./) en la cabecera y al final, y enlace cruzado a la otra subpágina', () => {
    expect(attributeValues(pages.trayectoria, 'href').filter((href) => href === './')).toHaveLength(
      3,
    )
    expect(attributeValues(pages.gestion, 'href').filter((href) => href === './')).toHaveLength(3)
    expect(attributeValues(pages.trayectoria, 'href')).toContain('./gestion')
    expect(attributeValues(pages.gestion, 'href')).toContain('./trayectoria')
  })

  it('las URL de imágenes y recursos son relativas (GitHub Pages y dominio propio)', () => {
    for (const page of ['trayectoria', 'gestion'] as const) {
      for (const url of attributeValues(pages[page], 'src')) expect(url).toMatch(/^\.\//)
      for (const href of attributeValues(pages[page], 'href')) expect(href).not.toMatch(/^\/(?!\/)/)
    }
  })
})

describe('«Leyes y gestiones» sin JS: los tres grupos completos (regla 7 de 04)', () => {
  const html = pages.gestion

  it('cada grupo es una <section> con su <h2> y todos sus elementos', () => {
    for (const group of gestion.groups) {
      const tag = openTag(html, group.id)
      expect(tag, group.id).toMatch(/^<section\b/)
      expect(tag).toContain(`aria-labelledby="${group.id}-titulo"`)
      expect(tag).not.toMatch(/\shidden\b/)
      expect(html).toContain(`<h2 id="${group.id}-titulo"`)
      for (const item of group.items) expect(html, item).toContain(item.replace(/&/g, '&amp;'))
    }
  })

  it('solo los paneles inactivos llevan data-tab-inactive (el CSS los oculta solo con JS), y sin pestañas todavía', () => {
    const [first, ...rest] = gestion.groups
    expect(openTag(html, first.id)).not.toContain('data-tab-inactive')
    for (const group of rest) expect(openTag(html, group.id)).toContain('data-tab-inactive=""')
    expect(html).not.toContain('role="tab"')
    expect(html).not.toContain('role="tablist"')
    // En su lugar, enlaces a cada grupo, con la cifra de su lista.
    for (const group of gestion.groups)
      expect(attributeValues(html, 'href')).toContain(`#${group.id}`)
  })

  it('el destacado de «más de 60» va en el panel de debates', () => {
    const debates = html.slice(html.indexOf('id="debates"'))
    expect(debates).toContain(gestion.debatesTotal.highlight)
  })
})
