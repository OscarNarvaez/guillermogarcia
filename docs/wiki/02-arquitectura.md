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
  hooks/               # useInView, usePrefersReducedMotion, useCanUseWebGL…
  lib/                 # utilidades puras (sin efectos): palette.ts, pending.ts, siteUrl…
  __tests__/           # pruebas
scripts/               # optimize-images, prerender, postbuild, check-size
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

## Build y prerender (SSG)

`pnpm build` hace cuatro cosas:

1. Build del cliente en `dist/`.
2. Build SSR de `src/entry-server.tsx` en `dist-ssr/`.
3. `scripts/prerender.mjs` renderiza `<App/>` a HTML, lo inserta en `dist/index.html` y añade el JSON-LD.
4. `scripts/postbuild.mjs` escribe siempre `robots.txt` y `sitemap.xml` (con `siteUrl()`), y `CNAME` **solo** si `site.domain` tiene valor.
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
carruseles, botones «Reproducir»): llevan el atributo `data-requires-js` y el CSS los oculta con
`html:not(.js) [data-requires-js] { display: none; }`, es decir, sin JS o cuando la red de seguridad quita `js`. Nunca marca
contenido: dentro no puede haber texto visible ni etiquetas como `<h3>`, `<p>`, `<img>` o `<a>` (lo comprueba **D-7**). Sin esos
controles, los rieles de los carruseles muestran su barra de desplazamiento (`html:not(.js) [data-carousel-track]`).

**Red de seguridad:** el mismo script en línea programa un `setTimeout` de 4 s que quita la clase `js` si `<html>` todavía no tiene
el atributo `data-hydrated`. `entry-client.tsx` pone ese atributo al empezar a hidratar. Así, si el bundle no carga
(error de red, JS bloqueado a medias), el contenido marcado vuelve a ser visible.

**CSP futura:** si se añade una Content-Security-Policy, el script en línea se admitirá por **hash** (`sha256-…`), calculado en el build
(`scripts/prerender.mjs`), porque cualquier cambio de espacios o comentarios lo invalida. Nunca con `unsafe-inline`.

Dominios de terceros que tendría que admitir (Fase 4; todo lo demás, `'self'`):

| Directiva | Origen | Para qué | Cuándo se pide |
|---|---|---|---|
| `img-src` | `https://i.ytimg.com` | Miniatura de un video de YouTube sin miniatura propia | Al acercarse la tarjeta (`loading="lazy"`) |
| `frame-src` | `https://www.youtube-nocookie.com` | Reproductor de YouTube | **Solo** tras el clic en la fachada |

- El reproductor carga por su cuenta recursos de Google (`googlevideo.com`, `gstatic.com`, `i.ytimg.com`) **dentro del iframe**: los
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
| `size` | Comprobaciones sobre `dist/`: presupuestos de [05-rendimiento.md](05-rendimiento.md) (D-5), HTML sin contenido oculto ni iframes (D-7) y estructura del prerender (D-8) |
| `lhci` | Lighthouse CI sobre `dist/` con las aserciones de la wiki |
| `check` | `lint` + `typecheck` + `test` + `build` + `size` (puerta mínima de calidad) |
