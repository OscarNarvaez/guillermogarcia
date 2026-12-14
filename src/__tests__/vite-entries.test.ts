// D-8 · vite.config.ts sin entradas artificiales (P-3 de la Fase 2): la comprobación de check-size.mjs
// detecta también la forma abreviada `{ input }` (C-9 del centinela de la Fase 3).
import { describe, expect, it } from 'vitest'
import { findArtificialEntries } from '../../scripts/vite-entries.mjs'
import viteConfig from '../../vite.config.ts?raw'

describe('D-8 · findArtificialEntries', () => {
  it.each([
    ['propiedad', 'build: { rollupOptions: { input: { main: "index.html" } } }', ['input']],
    ['entre comillas', "rollupOptions: { 'input': x }", ['input']],
    ['abreviada sola', 'const input = { a: "a.html" }\nrollupOptions: { input }', ['input']],
    ['abreviada en lista', 'rollupOptions: { plugins, input, output }', ['input']],
    ['abreviada al final', 'rollupOptions: {\n  output,\n  input\n}', ['input']],
    [
      'preserveEntrySignatures',
      "rollupOptions: { preserveEntrySignatures: 'strict' }",
      ['preserveEntrySignatures'],
    ],
    [
      'las dos',
      'rollupOptions: { input, preserveEntrySignatures }',
      ['input', 'preserveEntrySignatures'],
    ],
  ])('detecta %s', (_name, code, expected) => {
    expect(findArtificialEntries(code)).toEqual(expected)
  })

  it.each([
    ['comentarios', '// input: x\n/* rollupOptions: { input } */\nexport default {}'],
    ['variable sin usar como propiedad', 'const input = 1\nconsole.log(input)'],
    ['otra clave que contiene la palabra', 'rollupOptions: { inputs: 1, myinput: 2 }'],
    ['acceso a propiedad', 'const a = options.input ? 1 : 2'],
  ])('no da falsos positivos con %s', (_name, code) => {
    expect(findArtificialEntries(code)).toEqual([])
  })

  it('el vite.config.ts real está limpio', () => {
    expect(viteConfig).toContain('defineConfig')
    expect(findArtificialEntries(viteConfig)).toEqual([])
  })
})
