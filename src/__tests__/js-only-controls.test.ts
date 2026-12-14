// D-7 · `data-requires-js` solo marca controles (C-5 del centinela de la Fase 4): es el segundo estado oculto
// permitido del HTML inicial (`html:not(.js) [data-requires-js] { display: none }`), y nunca puede esconder
// contenido sin JS. La comprobación de check-size.mjs se prueba aquí con fragmentos y con la App prerenderizada.
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { jsOnlyContent } from '../../scripts/js-only-controls.mjs'

const ICON = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M0 0"></path></svg>'

describe('D-7 · jsOnlyContent', () => {
  it('acepta controles: botones con icono y aria-label, y filas de botones', () => {
    const markup = [
      `<button type="button" aria-label="Siguiente" data-requires-js="">${ICON}</button>`,
      `<div data-requires-js="" class="flex"><button aria-label="Pausar">${ICON}</button>`,
      `<div role="group" aria-label="Paginación"><button aria-label="Ir a 1"><span aria-hidden="true" class="block"></span></button></div></div>`,
    ].join('')
    expect(jsOnlyContent(markup)).toEqual({ total: 2, offenders: [] })
  })

  it.each([
    ['texto visible', '<div data-requires-js="">Diapositiva siguiente</div>'],
    ['un título', '<div data-requires-js=""><h3></h3></div>'],
    [
      'un párrafo dentro de un div anidado',
      '<div data-requires-js=""><div><div></div><p>x</p></div></div>',
    ],
    ['una imagen', '<div data-requires-js=""><img src="./a.webp" alt=""></div>'],
    ['un enlace', '<div data-requires-js=""><a href="https://example.org"></a></div>'],
    ['un artículo', '<section data-requires-js=""><article></article></section>'],
  ])('rechaza %s', (_name, markup) => {
    expect(jsOnlyContent(markup).offenders).toHaveLength(1)
  })

  it('el cierre se busca por nivel: el contenido después del control no cuenta', () => {
    const markup = `<div data-requires-js=""><div><button aria-label="x">${ICON}</button></div></div><p>Contenido</p>`
    expect(jsOnlyContent(markup)).toEqual({ total: 1, offenders: [] })
  })

  it('la App prerenderizada solo marca controles con data-requires-js', () => {
    const html = renderToString(createElement(App))
    const { total, offenders } = jsOnlyContent(html)
    // Quién soy: 2 flechas + fila de pausa y puntos; Sala de prensa: fila de flechas.
    expect(total).toBeGreaterThanOrEqual(4)
    expect(offenders).toEqual([])
  })
})
