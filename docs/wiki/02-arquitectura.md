# 02 · Arquitectura

## Stack

| Pieza | Elección | Motivo |
|---|---|---|
| Build | **Vite** | Rápido, salida estática para GitHub Pages |
| UI | **React 19 + TypeScript** (estricto) | Requisito del cliente; el verificador se apoya en los tipos |
| Estilos | **Tailwind CSS v4** (`@tailwindcss/vite`) con tokens en `@theme` | Variantes TS-TW de React Bits |
| Animación | **React Bits** (TS-TW) + **GSAP** como única librería de animación | Ver [04-animaciones.md](04-animaciones.md) |
| Fuentes | `@fontsource-variable/montserrat`, `@fontsource-variable/manrope` | Sin peticiones a terceros |
| Tests | **Vitest** + Testing Library + jsdom | |
| Calidad | ESLint (flat config) + `eslint-plugin-jsx-a11y` + `eslint-plugin-react` (para `react/jsx-no-literals`) + Prettier | |
| Gestor | **pnpm 12** (`packageManager: pnpm@12.x` en `package.json`) | Regla global del cliente |
| Node | **26** (`.nvmrc`), `engines.node`: `^22.22.2 || ^24.15.0 || >=26` (mínimo real que exigen jsdom, lighthouse y undici) | LTS vigente |

## Carpetas

```
src/
  entry-client.tsx     # hydrateRoot sobre el HTML prerenderizado
  entry-server.tsx     # render(): renderToString(<App/>) para el prerender
  App.tsx              # composición de layout y secciones
  index.css            # @import tailwindcss + @theme (tokens) + base mínima
  config/site.ts       # datos de campaña: dominio, WhatsApp, redes, SEO, cargo
  content/*.ts         # textos e imágenes de cada sección (tipados) + ui.ts (etiquetas de interfaz)
  components/
    layout/            # Navbar, Footer, WhatsAppButton, SkipLink
    sections/          # Hero, QuienSoy, Propuestas, ComoVotar, SalaPrensa
    ui/                # piezas propias reutilizables (Carousel, LazyVideo, EmbedFacade…)
    reactbits/         # componentes de React Bits incluidos en el repo (ver 04)
  hooks/               # useMediaQuery (usePrefersReducedMotion), useInView, useAuroraMount, useMotion, idle…
  lib/                 # utilidades (sin efectos al importarse): palette.ts, pending.ts, site-url.ts, save-data.ts, seo.ts, structured-data.ts…
  __tests__/           # pruebas
scripts/               # optimize-images, prerender, postbuild, build-date, check-size (+ json-ld, js-only-controls, vite-entries)
assets-src/brand/      # originales de marca (no se publican; no se editan)
public/                # estáticos publicados tal cual (img derivadas, favicons)
docs/wiki/             # esta wiki
docs/reportes/         # reportes del centinela y del verificador
```

## Flujo de contenido

`src/config/site.ts` y `src/content/*.ts` → componentes de sección → `App`.
**Ningún componente contiene texto visible escrito a mano.** Los textos de campaña viven en `config/` o `content/`, y las etiquetas
visibles de la interfaz ("Pendiente", "Ver video", "Pausar") en `src/content/ui.ts`. Los atributos de accesibilidad
(`aria-label`, `title`) pueden escribirse en el propio componente. La regla de lint `react/jsx-no-literals`
(`noStrings: true`, `ignoreProps: true`) lo hace cumplir en `src/**/*.tsx`, excepto en los tests.

### URL del sitio

`siteUrl()` (en `src/lib/`) devuelve `https://<domain>/` si `site.domain` tiene valor y, mientras sea `null`,
`site.fallbackUrl` = `https://oscarnarvaez.github.io/guillermogarcia/`. Todas las URL absolutas (canonical, `og:url`, `og:image`,
JSON-LD, `robots.txt`, `sitemap.xml`) usan `siteUrl()`. La URL de respaldo es un valor definido, no un marcador, así que no infringe I-14.

### Marcadores (valores pendientes)

Los datos que aún no existen se ponen como `null` en `site.ts` (WhatsApp, redes, dominio).

- **Producción** (`pnpm build`): todo lo que dependa de un valor `null` **no se renderiza**.
- **Desarrollo** (`pnpm dev`): se muestra desactivado (sin `href`, con `aria-disabled` y el texto o título "Pendiente"),
  para poder revisar el diseño. Se controla con `import.meta.env.DEV` dentro de un único helper en `src/lib/`.

### Cómo cargar contenido real

1. Datos de campaña → `src/config/site.ts`.
2. Textos → `src/content/<sección>.ts`.
3. Imágenes → `public/img/<sección>/` en **WebP o AVIF**, con ancho y alto reales declarados en el contenido.
4. Videos → `public/video/` en MP4 (H.264), con póster en WebP y subtítulos WebVTT en español (obligatorios, WCAG 1.2.2).
5. Dominio → `site.ts` (`domain`). El build genera `CNAME`, `robots.txt` y `sitemap.xml` automáticamente.
6. Foto del candidato para el JSON-LD (`Person.image`) → `site.ts` (`portrait`). Mientras sea `null`, el JSON-LD no lleva foto (nunca el logo).
7. **Video de fondo del hero** (Gustavo tenía uno): la v1 **no** lo tiene ni lo prepara (no hay campo en `content/hero.ts`, para no
   dejar código muerto; C-10 del centinela de la Fase 6). Añadirlo es una tarea propia, que pasa por el verificador: un campo
   `video` en `content/hero.ts` (MP4 H.264 en `public/video/`, póster WebP, medidas reales y subtítulos si tiene voz), detrás del
   logo y del velo `cream` (01: el logo siempre sobre claro), con `ui/LazyVideo` (sin póster ni fuente en el HTML; 05, regla 4),
   **nunca** como LCP ni con `autoplay` si hay `saveData` o reduced-motion, y comprobando de nuevo `pnpm size` y `pnpm lhci`.

### SEO y datos estructurados

Equivalen a los de Gustavo (`index.html:5-193`: meta en 5-57 y JSON-LD en 58-193; `robots.txt`, `sitemap.xml`) y se generan desde `site.ts` y `content/`:

- **`<head>`** (`buildHeadTags`): título, descripción, `robots` (`index, follow, max-snippet:-1, max-image-preview:large,
  max-video-preview:-1`), `author`, `geo.region`/`geo.placename` (Nariño), canonical, `hreflang` `es-CO` y `x-default`,
  `link rel="sitemap"`, Open Graph (`es_CO`, `og-image.jpg` de 1200×630) y X (`summary_large_image`; `twitter:site` solo si
  `social.x` tiene valor).
- **JSON-LD** (un `@graph`): `Organization` (la campaña, con el logo cuadrado `icon-512.png`), `WebSite`, `WebPage` y `Person`
  (nombre y cargo; foto y `sameAs` solo si existen), enlazados por `@id` (`<siteUrl()>#organization`, `#website`, `#webpage`,
  `#person`). `ItemList` de la Sala de prensa y `VideoObject` **solo** con datos reales (notas con URL o id de YouTube; el video
  de «¿Cómo votar?» solo si tiene `uploadDate`, que Google exige y nunca se inventa). Un `null` no genera nodo, propiedad ni URL
  (I-14). Una fecha de video que no sea ISO 8601 (AAAA-MM-DD) o un `id` de nota con algo distinto de minúsculas, dígitos y guiones
  (forma el fragmento `#video-<id>`) hacen **fallar el build**. Se escapan `<`, `>`, `&`, U+2028 y U+2029. D-8 lo valida en el HTML
  final y exige `https://` en todas sus URL: una nota de prensa con una URL `http://` hace fallar `pnpm size` (y el CI), no el
  build. Diferencias con Gustavo: `Person.affiliation` en vez de `worksFor` (el candidato no es empleado de su campaña) y
  `VideoObject.embedUrl` de `www.youtube-nocookie.com/embed/…` en vez de `www.youtube.com/embed/…` (el mismo reproductor sin
  cookies de la fachada).
- **`sitemap.xml`**: la URL de la página con `lastmod`, `changefreq`, `priority` y sus imágenes (`image:image`: el logo del hero y
  las imágenes propias del contenido que existan). **`robots.txt`**: `Allow: /` y `Sitemap:`. Diferencia con Gustavo: sin `Host:`,
  una directiva que Google no usa. Tampoco se repite la meta `googlebot`, que diría lo mismo que `robots`.

## Build y prerender (SSG)

`pnpm build` hace cuatro cosas:

1. Build del cliente en `dist/`.
2. Build SSR de `src/entry-server.tsx` en `dist-ssr/`.
3. `scripts/prerender.mjs` renderiza `<App/>` a HTML, lo inserta en `dist/index.html` y añade al `<head>` las etiquetas de SEO
   (`src/lib/seo.ts`) y el JSON-LD (`src/lib/structured-data.ts`), como texto y fuera de React (I-6).
4. `scripts/postbuild.mjs` escribe siempre `robots.txt`, `sitemap.xml` y `404.html` (con `siteUrl()`), y `CNAME` **solo** si `site.domain` tiene valor.
   `404.html` (`build404Html()` de `src/lib/seo.ts`; C-11 del centinela de la Fase 6) es la página que GitHub Pages sirve, con
   estado 404, en cualquier ruta que no existe y a cualquier profundidad. Por eso es **autónoma**: no carga ningún archivo
   (estilos en línea con la paleta, fuentes del sistema, sin imágenes ni JS) y su único enlace, «Volver al inicio», es la URL
   absoluta de `siteUrl()`, que funciona bajo `/guillermogarcia/` y con el dominio propio. Copiar `index.html` como `404.html` (el
   truco de las SPA) rompería los recursos en rutas anidadas, porque `base` es `./`. Lleva `lang="es"` y `noindex`; textos en `ui.ts`.
   El `lastmod` del sitemap y el `dateModified` del JSON-LD son la misma fecha (`scripts/build-date.mjs`): la del **último
   commit** (`git log -1 --format=%cs`) o, si existe, `SOURCE_DATE_EPOCH`; solo sin git, la de hoy (UTC). No es la del día del
   build: cada rebuild del mismo commit da el mismo `dist/` (build reproducible) y un redespliegue sin cambios no adelanta
   `lastmod`. En el CI, `actions/checkout` con la profundidad por defecto (1) ya trae el commit HEAD, que es todo lo que hace
   falta. Se calcula **una sola vez**: el prerender la guarda en `dist-ssr/build-date.txt` y el postbuild la lee de ahí (falla si
   no existe), así que no pueden divergir; D-8 comprueba además que coinciden en `dist/`.
   Luego borra `dist-ssr/`.

Consecuencia: **todo componente debe poder renderizarse en el servidor.** No se puede acceder a `window`, `document`,
`navigator` ni `matchMedia` durante el render; solo dentro de `useEffect`, `useLayoutEffect` o manejadores de eventos.
El primer render del cliente debe producir **el mismo HTML** que el del servidor, para que no haya errores de hidratación.

`base: './'` en Vite: el sitio funciona en `https://oscarnarvaez.github.io/guillermogarcia/` y en el dominio propio
sin cambios. Las URL absolutas (canonical, OG, sitemap) salen de `siteUrl()`. Mientras no haya dominio, el `robots.txt` publicado
en `/guillermogarcia/` lo ignoran los rastreadores, porque solo cuenta el de la raíz del host. Es inofensivo, y pasa a ser efectivo con el dominio propio.

### Contenido visible sin JS

`index.html` arranca con `<html class="no-js">`, y un script en línea mínimo, al principio del `<head>`, lo cambia a `js` antes del primer pintado.
Los estados iniciales ocultos de las animaciones se expresan con el atributo `data-anim-pending`, y el CSS solo los oculta
bajo `.js [data-anim-pending] { visibility: hidden; }`. Sin JS, todo el contenido prerenderizado es visible.

El segundo y último estado oculto permitido es el de los **controles que solo funcionan con JS** (flechas, pausa y puntos de los
carruseles, botones «Reproducir» y la hamburguesa del menú móvil, cuya alternativa sin JS es la navegación del footer): llevan el atributo `data-requires-js` y el CSS los oculta con
`html:not(.js) [data-requires-js] { display: none; }`, es decir, sin JS o cuando la red de seguridad quita `js`. Nunca marca
contenido: dentro no puede haber texto visible ni etiquetas como `<h3>`, `<p>`, `<img>` o `<a>` (lo comprueba **D-7**). Sin esos
controles, los rieles de los carruseles muestran su barra de desplazamiento (`html:not(.js) [data-carousel-track]`).

**Red de seguridad:** el mismo script en línea programa un `setTimeout` de 4 s que quita la clase `js` si `<html>` todavía no tiene
el atributo `data-hydrated`. `entry-client.tsx` pone ese atributo al empezar a hidratar. Así, si el bundle no carga
(error de red, JS bloqueado a medias), el contenido marcado vuelve a ser visible.

**CSP futura:** si se añade una Content-Security-Policy, el script en línea se admitirá por **hash** (`sha256-…`), calculado en el build
(`scripts/prerender.mjs`), porque cualquier cambio de espacios o comentarios lo invalida. Nunca con `unsafe-inline`.
GitHub Pages no permite cabeceras HTTP propias: la CSP solo podría ir en `<meta http-equiv="Content-Security-Policy">`, donde
`frame-ancestors` (impedir que otro sitio encuadre este), `report-uri` y `sandbox` **no funcionan**. Para esas directivas haría
falta un CDN o proxy delante que añada cabeceras.

Dominios de terceros que tendría que admitir (Fase 4; todo lo demás, `'self'`):

| Directiva | Origen | Para qué | Cuándo se pide |
|---|---|---|---|
| `img-src` | `https://i.ytimg.com` | Miniatura de un video de YouTube sin miniatura propia | Al acercarse la tarjeta (`loading="lazy"`) |
| `frame-src` | `https://www.youtube-nocookie.com` | Reproductor de YouTube | **Solo** tras el clic en la fachada |

- El reproductor carga por su cuenta recursos de Google (`googlevideo.com`, `gstatic.com`, `i.ytimg.com`, entre otros) **dentro del iframe**: los
  rige la política de YouTube, no la del sitio, así que no hace falta añadirlos.
- Facebook no necesita nada: no hay SDK ni iframe, solo un enlace externo (los enlaces no están sujetos a la CSP).
- El video propio (`media-src`) y los subtítulos se sirven desde el propio sitio (`'self'`).
- Si se añade otro proveedor de embebidos, se amplía esta tabla.

### Licencias de terceros

El build de cliente **conserva** los comentarios `@license`/`@preserve` de las dependencias (React MIT, GSAP Standard License, que exige
no quitar sus avisos). Lo comprueba D-5: debe haber al menos un aviso de licencia en `dist/assets` y cada chunk con código de GSAP
debe conservar el suyo (`gsap.com/standard-license`). La licencia de GSAP es **propietaria** (Webflow), aunque gratuita y compatible con el sitio.

## Despliegue

- `.github/workflows/deploy.yml`: en cada push a `main` (o de forma manual) ejecuta build y luego `actions/deploy-pages`.
  Requiere *Settings → Pages → Source: GitHub Actions*.
- `.github/workflows/ci.yml`: el centinela automático. Ver [07-flujo-agentes.md](07-flujo-agentes.md).

## Scripts de `package.json`

| Script | Qué hace |
|---|---|
| `dev` | Servidor de desarrollo |
| `build` | Cliente + SSR + prerender + postbuild |
| `preview` | Sirve `dist/` |
| `lint` / `format` | ESLint / Prettier |
| `typecheck` | `tsc` sin emitir archivos |
| `test` | Vitest (una sola ejecución) |
| `images` | Regenera los derivados de imagen desde `assets-src/` |
| `size` | Comprobaciones sobre `dist/`: presupuestos de [05-rendimiento.md](05-rendimiento.md) (D-5), HTML sin contenido oculto ni iframes (D-7), estructura del prerender (D-8) y `404.html` autónoma (D-7 y D-8) |
| `lhci` | Lighthouse CI sobre `dist/` con las aserciones de la wiki |
| `check` | `lint` + `typecheck` + `test` + `build` + `size` (puerta mínima de calidad) |
