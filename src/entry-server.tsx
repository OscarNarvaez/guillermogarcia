import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from '@/App'
import Gestion from '@/components/pages/Gestion'
import Trayectoria from '@/components/pages/Trayectoria'
import type { PageId } from '@/lib/pages'

/*
 * Entrada del build SSR (dist-ssr/entry-server.js). La usan scripts/prerender.mjs y
 * scripts/postbuild.mjs, que leen de aquí la configuración (`site`), las páginas y los generadores de SEO.
 * Las subpáginas se importan aquí de forma estática (el build SSR no se publica); en el cliente se piden con
 * `import()` (entry-client.tsx).
 */
export { site } from '@/config/site'
// En minúsculas: un nombre en mayúsculas lo tomaría react-refresh por un componente.
export { PAGE_IDS as pageIds, pageFile } from '@/lib/pages'
export { build404Html, buildCname, buildHeadTags, buildRobotsTxt, buildSitemapXml } from '@/lib/seo'

/** HTML de la aplicación de una página, para el marcador <!--app-html--> de su HTML. */
export function render(page: PageId = 'inicio'): string {
  // Contenido de cada subpágina (el inicio no lleva: App renderiza sus secciones).
  const subpage = { inicio: undefined, trayectoria: <Trayectoria />, gestion: <Gestion /> }[page]
  return renderToString(
    <StrictMode>
      <App page={page}>{subpage}</App>
    </StrictMode>,
  )
}
