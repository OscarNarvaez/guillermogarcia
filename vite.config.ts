/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const root = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  // Rutas relativas: el mismo build funciona en GitHub Pages (/guillermogarcia/) y en el dominio propio.
  base: './',
  plugins: [react(), tailwindcss()],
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
