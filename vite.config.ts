/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { pageFromPath, PAGE_ATTRIBUTE } from './src/lib/pages.ts'

const root = (path: string) => fileURLToPath(new URL(path, import.meta.url))

/**
 * Subpáginas en `pnpm dev` (02-arquitectura, «Páginas»): el servidor de desarrollo ya sirve index.html en cualquier
 * ruta sin archivo (`/trayectoria`, `/gestion`; su «fallback» de SPA), y este plugin le pone el `data-page` de esa
 * ruta a `<html>`, como hace el prerender en el build. Así el script en línea no muestra la intro en las subpáginas y
 * entry-client.tsx renderiza la página pedida. Solo en desarrollo (`apply: 'serve'`): el build no lo usa.
 */
function devPages(): Plugin {
  return {
    name: 'ggr-paginas-dev',
    apply: 'serve',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const page = pageFromPath(context.originalUrl ?? context.path)
        return html.replace('<html lang="es"', `<html lang="es" ${PAGE_ATTRIBUTE}="${page}"`)
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  // Rutas relativas: el mismo build funciona en GitHub Pages (/guillermogarcia/) y en el dominio propio.
  base: './',
  plugins: [react(), tailwindcss(), devPages()],
  resolve: {
    alias: {
      '@': root('./src'),
    },
  },
  build: {
    // El build SSR (dist-ssr/) solo lo usa el prerender y se borra después: no necesita public/.
    copyPublicDir: !isSsrBuild,
    // Licencias de terceros (02-arquitectura): el build de cliente conserva los avisos de las
    // dependencias (React MIT; la licencia estándar de GSAP prohíbe quitarlos). `license` publica además
    // el resumen en dist/.vite/license.md. D-5 (scripts/check-size.mjs) falla si no queda ningún aviso.
    license: !isSsrBuild,
    rolldownOptions: isSsrBuild ? {} : { output: { comments: { legal: true } } },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    unstubEnvs: true,
  },
}))
