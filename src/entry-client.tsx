import '@/index.css'
import { type ReactNode, StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from '@/App'
import { markAppStarted } from '@/lib/hydration'
import { isPageId, PAGE_ATTRIBUTE, type PageId } from '@/lib/pages'

const container = document.getElementById('root')
if (!container) {
  throw new Error('index.html no tiene el contenedor #root')
}

/**
 * Contenido de una subpágina, pedido con `import()` (un fragmento por página): así el JS inicial del inicio no
 * crece (D-5) y cada subpágina solo descarga el suyo. El inicio no lleva: App renderiza sus secciones.
 */
async function loadSubpage(page: PageId): Promise<ReactNode> {
  switch (page) {
    case 'inicio':
      return undefined
    case 'trayectoria': {
      const { default: Trayectoria } = await import('@/components/pages/Trayectoria')
      return <Trayectoria />
    }
    case 'gestion': {
      const { default: Gestion } = await import('@/components/pages/Gestion')
      return <Gestion />
    }
  }
}

// Página que trae el HTML: `data-page` de <html> (lo pone el prerender y, en `pnpm dev`, vite.config.ts).
const attribute = document.documentElement.getAttribute(PAGE_ATTRIBUTE)
const page: PageId = isPageId(attribute) ? attribute : 'inicio'

// El fragmento de la subpágina se pide ANTES de marcar el arranque: si no llega, la red de seguridad del script en
// línea de index.html (4 s) sigue activa y quita `js`, así que nada queda oculto (02, «Contenido visible sin JS»).
const subpage = await loadSubpage(page)

// Desactiva la red de seguridad del script en línea de index.html (quita la clase `js` a los 4 s si
// la aplicación no ha arrancado) y, si ya la había quitado (red muy lenta), vuelve a poner `js` para que los
// controles reaparezcan, sin volver a ocultar contenido (src/lib/hydration.ts).
// docs/wiki/02-arquitectura.md#contenido-visible-sin-js
markAppStarted()

// El primer render del cliente es el mismo árbol que renderizó el prerender (I-12): la misma página y el mismo
// contenido.
const app = (
  <StrictMode>
    <App page={page}>{subpage}</App>
  </StrictMode>
)

// En el build, #root trae el HTML prerenderizado (un elemento) y se hidrata. En `pnpm dev` solo contiene
// el comentario <!--app-html--> (un nodo, pero no un elemento), así que se renderiza desde cero.
if (container.firstElementChild) {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}
