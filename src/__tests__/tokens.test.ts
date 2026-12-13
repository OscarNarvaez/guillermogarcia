// T-2 (I-2): la paleta de src/index.css y de src/lib/palette.ts es exactamente la de docs/wiki/01-marca.md.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'
import ownSource from './tokens.test.ts?raw'
import { brandColors, neutralColors, palette } from '@/lib/palette'

// Se lee del disco (Vitest se ejecuta desde la raíz del repo): Vitest sustituye los imports de .css por
// una cadena vacía, también con `?raw`.
const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')

/** Valores de docs/wiki/01-marca.md (5 de marca + 3 neutros), escritos aquí a propósito. */
const BRAND = {
  'ggr-950': '#033522',
  'ggr-900': '#064729',
  gold: '#febc04',
  sea: '#03789b',
  field: '#51861e',
}
const NEUTRALS = {
  cream: '#F7F8F3',
  white: '#FFFFFF',
  black: '#000000',
}

const themeBlock = css.match(/@theme\s*\{([\s\S]*?)\}/)?.[1] ?? ''

/** Todas las declaraciones `--color-<nombre>: <valor>;` de un texto CSS, en orden. */
function colorDeclarations(source: string): [string, string][] {
  return [...source.matchAll(/--color-([\w*-]+)\s*:\s*([^;]+);/g)].map((match) => [
    match[1] ?? '',
    (match[2] ?? '').trim(),
  ])
}

describe('T-2 · tokens de color', () => {
  it('index.css tiene un bloque @theme', () => {
    expect(themeBlock).not.toBe('')
  })

  it('@theme empieza por `--color-*: initial` (sin paleta por defecto de Tailwind)', () => {
    const declarations = colorDeclarations(themeBlock)
    expect(declarations[0]).toEqual(['*', 'initial'])
  })

  it('@theme define exactamente los 5 tokens de marca y los 3 neutros, con sus hex exactos', () => {
    const tokens = Object.fromEntries(colorDeclarations(themeBlock).slice(1))
    expect(tokens).toStrictEqual({ ...BRAND, ...NEUTRALS })
  })

  it('no hay otras declaraciones --color- ni hex fuera de @theme en index.css', () => {
    expect(colorDeclarations(css)).toHaveLength(1 + Object.keys(palette).length)
    const outsideTheme = css.replace(themeBlock, '')
    expect(outsideTheme).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(outsideTheme).not.toMatch(/rgba?\(/)
  })

  it('src/lib/palette.ts coincide exactamente con index.css', () => {
    expect(brandColors).toStrictEqual(BRAND)
    expect(neutralColors).toStrictEqual(NEUTRALS)
    expect(palette).toStrictEqual(Object.fromEntries(colorDeclarations(themeBlock).slice(1)))
  })
})

describe('T-2 · hex en index.html, scripts/*.mjs y src/__tests__/', () => {
  const allowed = new Set(Object.values(palette).map((hex) => hex.toLowerCase()))
  // import.meta.glob exige opciones literales (Vite las analiza al compilar).
  const scripts = import.meta.glob<string>('../../scripts/*.mjs', {
    query: '?raw',
    import: 'default',
    eager: true,
  })
  const tests = import.meta.glob<string>('./**/*.{ts,tsx}', {
    query: '?raw',
    import: 'default',
    eager: true,
  })
  // El glob de Vite excluye el archivo que lo declara: este se añade aparte.
  const sources: Record<string, string> = {
    'index.html': indexHtml,
    ...scripts,
    ...tests,
    './tokens.test.ts': ownSource,
  }

  it('se revisan index.html, los scripts de build y las pruebas', () => {
    expect(Object.keys(scripts).length).toBeGreaterThanOrEqual(4)
    expect(Object.keys(tests).length).toBeGreaterThanOrEqual(5)
    expect(Object.keys(sources)).toContain('./tokens.test.ts')
  })

  it.each(Object.entries(sources))('%s solo usa hex de la paleta', (_file, source) => {
    const hexes = [...source.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((match) =>
      match[0].toLowerCase(),
    )
    const foreign = hexes.filter((hex) => !allowed.has(hex))
    expect(foreign).toEqual([])
    expect(source).not.toMatch(/rgba?\(/)
  })
})
