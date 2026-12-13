// Worker de T-12b (I-12): genera el HTML "del servidor" en un hilo de Node limpio, sin `window` ni
// `document` (los globales de jsdom solo existen en el hilo de la prueba), igual que scripts/prerender.mjs.
// Como los módulos se evalúan aquí desde cero, también se detectan las comprobaciones de entorno hechas
// al cargar un módulo (`const isServer = typeof window === 'undefined'`), no solo las del render.
//
// Carga src/entry-server.tsx con el servidor de Vite (misma configuración que el build: alias `@/`,
// plugins) en modo `test`, para que `import.meta.env` coincida con el del lado de jsdom (DEV = true).
// Responde con `{ html, globals }`; si algo falla, el error llega a la prueba como evento `error`.

import { parentPort } from 'node:worker_threads'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('../../', import.meta.url))

const server = await createServer({
  root,
  mode: 'test',
  logLevel: 'silent',
  appType: 'custom',
  clearScreen: false,
  // Sin puerto, sin websocket, sin vigilar archivos y sin pre-empaquetar dependencias del cliente.
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
})

try {
  const entry = await server.ssrLoadModule('/src/entry-server.tsx')
  parentPort?.postMessage({
    html: entry.render(),
    // `Reflect.get`: `typeof window` no compila en un archivo con tipos de Node (no declara `window`).
    globals: {
      window: typeof Reflect.get(globalThis, 'window'),
      document: typeof Reflect.get(globalThis, 'document'),
    },
  })
} finally {
  await server.close()
}
