// Worker de T-12b (I-12): genera el HTML "del servidor" en un hilo de Node limpio, sin `window` ni
// `document` (los globales de jsdom solo existen en el hilo de la prueba), igual que scripts/prerender.mjs.
// Como los módulos se evalúan aquí desde cero, también se detectan las comprobaciones de entorno hechas
// al cargar un módulo (`const isServer = typeof window === 'undefined'`), no solo las del render.
//
// Carga src/entry-server.tsx con el servidor de Vite (misma configuración que el build: alias `@/`,
// plugins). El modo llega en `workerData.mode`:
// - `test` (por defecto): `import.meta.env.DEV` = true, como el lado de jsdom sin stubs;
// - `production`: DEV = false, como el prerender real. En el servidor de desarrollo de Vite, DEV depende
//   de NODE_ENV (no de `mode`), así que la prueba lanza este worker con NODE_ENV=production en su entorno.
// La página (`workerData.page`, 02 «Páginas») es `inicio` por defecto.
// Responde con `{ html, globals, env }`; si algo falla, el error llega a la prueba como evento `error`.

import { parentPort, workerData } from 'node:worker_threads'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('../../', import.meta.url))

const server = await createServer({
  root,
  mode: workerData?.mode ?? 'test',
  logLevel: 'silent',
  appType: 'custom',
  clearScreen: false,
  // Sin puerto, sin websocket, sin vigilar archivos y sin pre-empaquetar dependencias del cliente.
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
})

try {
  const entry = await server.ssrLoadModule('/src/entry-server.tsx')
  const envProbe = await server.ssrLoadModule('/src/test/env-probe.ts')
  parentPort?.postMessage({
    html: entry.render(workerData?.page ?? 'inicio'),
    // `Reflect.get`: `typeof window` no compila en un archivo con tipos de Node (no declara `window`).
    globals: {
      window: typeof Reflect.get(globalThis, 'window'),
      document: typeof Reflect.get(globalThis, 'document'),
    },
    env: envProbe.env,
  })
} finally {
  await server.close()
}
