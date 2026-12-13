// @vitest-environment node
// T-12a (I-12) y T-17 (I-17): render() del servidor no falla y produce un único <h1>: el logo.
// Entorno `node`, como el prerender real (scripts/prerender.mjs): sin `window` ni `document`, así que
// un componente que los lea durante el render hace fallar esta prueba. Sin DOMParser: se usan regex.
import { beforeAll, describe, expect, it } from 'vitest'
import { render, site } from '@/entry-server'

/** Valor de los atributos `name` (sin distinguir mayúsculas: React emite `srcSet`) de un HTML. */
function attributeValues(html: string, name: string): string[] {
  const pattern = new RegExp(`\\s${name}="([^"]*)"`, 'gi')
  return [...html.matchAll(pattern)].map((match) => match[1] ?? '')
}

describe('T-12a · entry-server render()', () => {
  it('se ejecuta en un entorno sin DOM, como el prerender', () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')
  })

  it('no lanza errores y devuelve HTML', () => {
    let html = ''
    expect(() => {
      html = render()
    }).not.toThrow()
    expect(html.length).toBeGreaterThan(0)
  })

  it('re-exporta la configuración del sitio para los scripts de build', () => {
    expect(site.name).toBe('Guillermo García Realpe')
  })
})

describe('T-17 · un solo <h1>, el logo', () => {
  // En `beforeAll` y no al definir la suite: si render() falla, falla la prueba (no la recogida del archivo).
  let html = ''
  beforeAll(() => {
    html = render()
  })

  it('hay exactamente un <h1> y contiene el logo con su alt', () => {
    const headings = [...html.matchAll(/<h1[\s>][\s\S]*?<\/h1>/gi)].map((match) => match[0])
    expect(headings).toHaveLength(1)
    expect(html.match(/<h1[\s>]/gi)).toHaveLength(1)
    const [heading = ''] = headings
    expect(heading).toMatch(/<img\s/)
    expect(attributeValues(heading, 'alt')).toEqual([site.logo.alt])
    expect(site.logo.alt).toBe('Guillermo García Realpe — Nariño se respeta')
  })

  it('el <h1> está dentro de <main id="contenido-principal">', () => {
    expect(html).toMatch(
      /<main\b[^>]*\sid="contenido-principal"[^>]*>(?:(?!<\/main>)[\s\S])*<h1[\s>]/i,
    )
  })

  it('las URL de imágenes son relativas (funcionan en GitHub Pages y en el dominio propio)', () => {
    const urls = [
      ...attributeValues(html, 'src'),
      ...attributeValues(html, 'srcset').flatMap((srcset) =>
        srcset.split(',').map((candidate) => candidate.trim().split(/\s+/)[0] ?? ''),
      ),
    ]
    expect(urls.length).toBeGreaterThan(0)
    for (const url of urls) expect(url).toMatch(/^\.\//)
  })
})
