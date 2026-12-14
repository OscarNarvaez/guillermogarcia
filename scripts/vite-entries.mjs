// D-8 · Entradas artificiales en vite.config.ts (P-3 de la Fase 2; C-9 del centinela de la Fase 3).
// Función pura, separada de check-size.mjs para poder probarla (src/__tests__/vite-entries.test.ts).

/** Opciones que permitirían forzar chunks sin un `import()` real. */
export const ARTIFICIAL_ENTRY_KEYS = /** @type {const} */ (['input', 'preserveEntrySignatures'])

/**
 * Claves de ARTIFICIAL_ENTRY_KEYS que aparecen como propiedad de un objeto en el código: `clave:`,
 * `'clave':`/`"clave":` y la forma abreviada `{ clave }` (`{ clave,`, `, clave }`…). No cuenta los
 * comentarios ni los usos que no son propiedades (`const input = …`, `f(input)`).
 * @param {string} code Código de vite.config.ts.
 * @returns {string[]}
 */
export function findArtificialEntries(code) {
  const clean = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
  return ARTIFICIAL_ENTRY_KEYS.filter((key) =>
    [
      new RegExp(`(?:^|[^\\w$.])${key}\\s*:`, 'm'),
      new RegExp(`['"\`]${key}['"\`]\\s*:`),
      new RegExp(`[{,]\\s*${key}\\s*(?=[,}])`),
    ].some((pattern) => pattern.test(clean)),
  )
}
