import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from '@/App'

/*
 * Entrada del build SSR (dist-ssr/entry-server.js). La usan scripts/prerender.mjs y
 * scripts/postbuild.mjs, que leen de aquí la configuración (`site`) y los generadores de SEO.
 */
export { site } from '@/config/site'
export { build404Html, buildCname, buildHeadTags, buildRobotsTxt, buildSitemapXml } from '@/lib/seo'

/** HTML de la aplicación para el marcador <!--app-html--> de index.html. */
export function render(): string {
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
