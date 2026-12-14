// Reglas de la wiki que se comprueban leyendo el código (sin comentarios):
// - P-2 de la Fase 3 · regla 8 de 05: ninguna sección (ni ningún estilo) usa `content-visibility` ni
//   `contain-intrinsic-size`, que sacaban los <h2> fuera de pantalla del árbol de accesibilidad (C-5);
// - P-4 de la Fase 3 · regla 1 de 04 y 01 («Foco visible»): el anillo de foco no transiciona de color. Los
//   componentes no usan `transition-colors`, `transition-all` ni la clase `transition` sola (incluyen
//   `outline-color` y, la última, `box-shadow`) sino `transition-ui`, que solo anima color, fondo, borde,
//   subrayado, fill y stroke. Tampoco `transition-[…outline…]`, y un elemento `focus-dual` (cuyo halo es una
//   sombra) no anima `box-shadow` (C-6 y C-9 del centinela de la Fase 4);
// - C-9 del centinela de la Fase 6: `navigator.connection` (ahorro de datos) solo se lee en src/lib/save-data.ts,
//   para que Aurora, GSAP y los videos decidan con la misma condición (04 y 05, regla 4).
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = process.cwd()
const SRC = resolve(ROOT, 'src')

/** Archivos de la aplicación (sin pruebas): .ts, .tsx y .css. */
function sourceFiles(dir = SRC): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory())
      return entry.name === '__tests__' || entry.name === 'test' ? [] : sourceFiles(path)
    return /\.(tsx?|css)$/.test(entry.name) ? [path] : []
  })
}

/** Quita comentarios de bloque y de línea (sin tocar `https://`), para no contar las explicaciones. */
function code(path: string): string {
  return readFileSync(path, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1')
}

const files = sourceFiles()

describe('P-2 · regla 8 de 05: sin content-visibility', () => {
  it('hay archivos que revisar (control)', () => {
    expect(files.length).toBeGreaterThan(20)
    expect(files.some((file) => file.endsWith('Section.tsx'))).toBe(true)
    expect(files.some((file) => file.endsWith('index.css'))).toBe(true)
  })

  it('ningún archivo de src/ usa content-visibility ni contain-intrinsic-size', () => {
    const offenders = files.filter((file) =>
      /content-visibility|contain-intrinsic|contentVisibility|containIntrinsic/i.test(code(file)),
    )
    expect(offenders.map((file) => relative(ROOT, file))).toEqual([])
  })
})

/** Literales de cadena (comillas simples, dobles e invertidas) de un código ya sin comentarios. */
function strings(source: string): string[] {
  return [...source.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((match) => match[2] ?? '')
}

/** Clases de una cadena que rompen P-4 (vacío si ninguna). */
function focusTransitionViolations(value: string): string[] {
  const tokens = value.split(/\s+/).filter(Boolean)
  // Variantes (`hover:`, `md:`…) aparte: lo que cuenta es la utilidad.
  const utilities = tokens.map((token) => token.split(':').pop() ?? '')
  const found = utilities.filter(
    (utility) =>
      /^transition(-colors|-all)?$/.test(utility) ||
      /^transition-\[[^\]]*outline[^\]]*\]$/.test(utility),
  )
  if (utilities.includes('focus-dual')) {
    found.push(
      ...utilities.filter(
        (utility) =>
          utility === 'transition-shadow' || /^transition-\[[^\]]*shadow[^\]]*\]$/.test(utility),
      ),
    )
  }
  return found
}

describe('P-4 · el anillo de foco no transiciona', () => {
  const components = files.filter(
    (file) => file.endsWith('.tsx') && !file.includes(`${join('components', 'reactbits')}`),
  )

  it.each([
    ['transition-colors', 'rounded transition-colors duration-200', ['transition-colors']],
    ['transition-all', 'hover:transition-all', ['transition-all']],
    ['transition sola', 'grid transition duration-200', ['transition']],
    [
      'outline en la lista',
      'transition-[color,outline-color]',
      ['transition-[color,outline-color]'],
    ],
    [
      'box-shadow en focus-dual',
      'focus-dual transition-[translate,box-shadow]',
      ['transition-[translate,box-shadow]'],
    ],
    ['transition-shadow en focus-dual', 'focus-dual transition-shadow', ['transition-shadow']],
    ['box-shadow sin focus-dual (permitido)', 'transition-[background-color,box-shadow]', []],
    ['transition-ui (permitido)', 'focus-dual transition-ui transition-[translate]', []],
    ['texto que no es una clase', 'Sin transition-colors aquí no', ['transition-colors']],
  ])('detecta %s', (_name, value, expected) => {
    expect(focusTransitionViolations(value)).toEqual(expected)
  })

  it('ningún componente propio anima el anillo de foco (transition, transition-colors/all, outline, halo)', () => {
    const offenders = components.flatMap((file) =>
      strings(code(file))
        .flatMap(focusTransitionViolations)
        .map((utility) => `${relative(ROOT, file)}: ${utility}`),
    )
    expect(offenders).toEqual([])
  })

  it('control: el botón de WhatsApp (focus-dual) se revisa y solo anima el desplazamiento', () => {
    const whatsapp = components.find((file) => file.endsWith('WhatsAppButton.tsx')) as string
    const classes = strings(code(whatsapp)).find((value) => value.includes('focus-dual')) ?? ''
    expect(classes).toMatch(/\btransition-\[translate\]/)
  })

  it('transition-ui anima colores, fondo y borde, pero no outline ni box-shadow', () => {
    const css = code(resolve(SRC, 'index.css'))
    const block = /@utility transition-ui \{([^}]*)\}/.exec(css)?.[1] ?? ''
    const property = /transition-property:\s*([^;]+);/.exec(block)?.[1] ?? ''
    const properties = property.split(',').map((value) => value.trim())
    expect(properties).toEqual(
      expect.arrayContaining(['color', 'background-color', 'border-color']),
    )
    for (const value of properties) expect(value).not.toMatch(/outline|all|shadow/)
  })

  it('los controles con transición de color la usan (los carruseles, como muestra)', () => {
    const carousel = code(resolve(SRC, 'components/ui/Carousel.tsx'))
    expect(carousel).toMatch(/\btransition-ui\b/)
  })
})

describe('C-9 (Fase 6) · una sola lectura de saveData', () => {
  it('solo src/lib/save-data.ts lee navigator.connection; Aurora, GSAP y los videos usan prefersSaveData', () => {
    const readers = files.filter((file) => /\.connection\b|\bsaveData\s*===/.test(code(file)))
    expect(readers.map((file) => relative(ROOT, file).replaceAll('\\', '/'))).toEqual([
      'src/lib/save-data.ts',
    ])
    for (const user of [
      'src/hooks/useAuroraMount.ts',
      'src/hooks/useMotion.ts',
      'src/lib/video.ts',
    ]) {
      expect(code(resolve(ROOT, user)), user).toMatch(/\bprefersSaveData\(\)/)
    }
  })
})
