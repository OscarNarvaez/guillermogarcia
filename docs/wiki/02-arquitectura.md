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
  entry-client.tsx     # hydrateRoot sobre el HTML prerenderizado (lee data-page; import() del contenido de la subpágina)
  entry-server.tsx     # render(page): renderToString(<App/>) de cada página para el prerender
  App.tsx              # composición de layout y secciones (o del contenido de una subpágina)
  index.css            # @import tailwindcss + @theme (tokens) + base mínima
  config/site.ts       # datos de campaña: dominio, WhatsApp, redes, SEO, cargo
  content/*.ts         # textos e imágenes de cada sección (tipados) + ui.ts (etiquetas de interfaz)
                       #   trayectoria.ts y gestion.ts (subpáginas) y pages.ts (nombre, título y descripción de cada una)
  components/
    layout/            # VolcanoIntro (pantalla de carga), Navbar, Footer, WhatsAppButton, SkipLink
    sections/          # Hero, QuienSoy, Propuestas, ComoVotar, SalaPrensa
    pages/             # Trayectoria y Gestion: contenido de las subpáginas (un fragmento JS cada una)
    ui/                # piezas propias reutilizables (Carousel, LazyVideo, EmbedFacade, PageHeader, Timeline, Tabs, PageLinks…)
    reactbits/         # componentes de React Bits incluidos en el repo (ver 04)
  hooks/               # useMediaQuery (usePrefersReducedMotion), useInView, useAuroraMount, useMotion, idle…
  lib/                 # utilidades (sin efectos al importarse): palette.ts, pages.ts, pending.ts, site-url.ts, save-data.ts, intro.ts, seo.ts, structured-data.ts…
  __tests__/           # pruebas
scripts/               # optimize-images, optimize-video, prerender (+ page-html), postbuild, build-date, check-size (+ json-ld, js-only-controls, intro-layer, media-info, vite-entries)
assets-src/brand/      # originales de marca (no se publican; no se editan)
assets-src/video/      # original del video de la intro (videoOriginal.mp4; no se publica; no se edita)
public/                # estáticos publicados tal cual (img derivadas, favicons, video/ de la intro)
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
`hreflang`, JSON-LD, `robots.txt`, `sitemap.xml` y el enlace de `404.html`) usan `siteUrl()`. La URL de respaldo es un valor
definido, no un marcador, así que no infringe I-14.

**Dominio actual (2026-12-15):** `site.domain = 'guillermogarciarealpe.com'`, así que la URL del sitio es
`https://guillermogarciarealpe.com/` y el build escribe `dist/CNAME` con `guillermogarciarealpe.com`. `fallbackUrl` se conserva
(vuelve a usarse si `domain` se pone a `null`). Para que el dominio funcione de verdad hacen falta los pasos de «Despliegue».
Las pruebas (`seo.test.ts`, `structured-data.test.ts`) no dependen del valor real de `domain`: prueban los dos casos con
configuraciones de prueba y comprueban que el sitio real lo saca todo de `siteUrl()`.

### Marcadores (valores pendientes)

Los datos que aún no existen se ponen como `null` en `site.ts` (WhatsApp, las redes sin perfil, foto del candidato).

- **Producción** (`pnpm build`): todo lo que dependa de un valor `null` **no se renderiza**.
- **Desarrollo** (`pnpm dev`): se muestra desactivado (sin `href`, con `aria-disabled` y el texto o título "Pendiente"),
  para poder revisar el diseño. Se controla con `import.meta.env.DEV` dentro de un único helper en `src/lib/`.

### Cómo cargar contenido real

1. Datos de campaña → `src/config/site.ts`. **Redes** (`site.social`, tipo `SocialNetwork`): Facebook, Instagram, Threads, X,
   TikTok, YouTube y Linktree. Desde el 2026-12-15 tienen perfil Facebook, Instagram, Threads, TikTok y **X**
   (`https://x.com/GGarciaRealpe`, que da también `twitter:site` = `@GGarciaRealpe`); YouTube y Linktree siguen en `null`. Cada URL es `https://`, del dominio de su red y **sin** parámetros ni fragmento (`social-urls.test.ts`):
   el `?locale=es_LA` con que llegó la de Facebook forzaría el idioma de la interfaz de Facebook a quien haga clic, y un
   `?_r=…&_t=…` (como el TikTok de Gustavo) es de seguimiento. Una red nueva necesita su valor en el tipo, su nombre en
   `ui.socialNetworks` (que fija el orden del footer) y su glifo en `src/components/ui/icons.tsx` (`currentColor`, con su
   fuente y licencia citadas; el de Threads es el de Simple Icons, CC0).
2. Textos → `src/content/<sección>.ts`. Los de las subpáginas, en `src/content/trayectoria.ts` y `src/content/gestion.ts`, y su
   nombre, título y descripción (SEO) en `src/content/pages.ts` (ver «Páginas»).
3. Imágenes → `public/img/<sección>/` en **WebP o AVIF**, con ancho y alto reales declarados en el contenido.
4. Videos → `public/video/` en MP4 (H.264), con póster en WebP y subtítulos WebVTT en español (obligatorios, WCAG 1.2.2).
5. Dominio → `site.ts` (`domain`). El build genera `CNAME`, `robots.txt` y `sitemap.xml` automáticamente; el DNS y
   *Settings → Pages* se configuran a mano (ver «Despliegue»).
6. Foto del candidato para el JSON-LD (`Person.image`) → `site.ts` (`portrait`). Mientras sea `null`, el JSON-LD no lleva foto (nunca el logo).
7. **Video de la pantalla de carga (intro del volcán)**: ver «Video de la intro» (abajo) y el README.
8. **Video de fondo del hero** (Gustavo tenía uno): la v1 **no** lo tiene ni lo prepara (no hay campo en `content/hero.ts`, para no
   dejar código muerto; C-10 del centinela de la Fase 6). Añadirlo es una tarea propia, que pasa por el verificador: un campo
   `video` en `content/hero.ts` (MP4 H.264 en `public/video/`, póster WebP, medidas reales y subtítulos si tiene voz), detrás del
   logo y del velo `cream` (01: el logo siempre sobre claro), con `ui/LazyVideo` (sin póster ni fuente en el HTML; 05, regla 4),
   **nunca** como LCP ni con `autoplay` si hay `saveData` o reduced-motion, y comprobando de nuevo `pnpm size` y `pnpm lhci`.

### SEO y datos estructurados

Equivalen a los de Gustavo (`index.html:5-193`: meta en 5-57 y JSON-LD en 58-193; `robots.txt`, `sitemap.xml`) y se generan desde `site.ts` y `content/`:

- **`<head>`** (`buildHeadTags`, una vez por página): título, descripción, `robots` (`index, follow, max-snippet:-1, max-image-preview:large,
  max-video-preview:-1`), `author`, `geo.region`/`geo.placename` (Nariño), canonical, `hreflang` `es-CO` y `x-default`,
  `link rel="sitemap"`, Open Graph (`es_CO`, `og-image.jpg` de 1200×630) y X (`summary_large_image`; `twitter:site` solo si
  `social.x` tiene valor: hoy `@GGarciaRealpe`). Título, descripción, canonical, `hreflang` y `og:url` son los de cada página
  (`pageMeta` y `pageUrl` de `seo.ts`; los de las subpáginas, de `content/pages.ts`), con la URL sin `.html`.
- **JSON-LD** (un `@graph`): `Organization` (la campaña, con el logo cuadrado `icon-512.png`), `WebSite`, `WebPage` y `Person`
  (nombre y cargo; foto y `sameAs` solo si existen; `sameAs`, en `Organization` y `Person`, lleva las URL de `site.social` con
  valor, en su orden, hoy Facebook, Instagram, Threads, X y TikTok), enlazados por `@id` (`<siteUrl()>#organization`, `#website`, `#webpage`,
  `#person`). **Por página** (cada HTML lleva su propio `@graph`): `Organization`, `WebSite` y `Person` son los mismos, con los
  `@id` del sitio; el nodo de la página tiene el `@id` `<URL de la página>#webpage` y es `WebPage` en el inicio y en Leyes y
  gestiones, y **`ProfilePage`** en Trayectoria (con `mainEntity` = la persona). Las subpáginas añaden `breadcrumb` y un
  `BreadcrumbList` (`<URL>#breadcrumb`: Inicio → la página) y no llevan `ItemList` ni `VideoObject`, que son del inicio. D-8
  admite en cada HTML los `@id` con el prefijo de su canonical o de `siteUrl()`. `ItemList` de la Sala de prensa y `VideoObject` **solo** con datos reales (notas con URL o id de YouTube; el video
  de «¿Cómo votar?» solo si tiene `uploadDate`, que Google exige y nunca se inventa). Un `null` no genera nodo, propiedad ni URL
  (I-14). Una fecha de video que no sea ISO 8601 (AAAA-MM-DD) o un `id` de nota con algo distinto de minúsculas, dígitos y guiones
  (forma el fragmento `#video-<id>`) hacen **fallar el build**. Se escapan `<`, `>`, `&`, U+2028 y U+2029. D-8 lo valida en el HTML
  final y exige `https://` en todas sus URL: una nota de prensa con una URL `http://` hace fallar `pnpm size` (y el CI), no el
  build. Diferencias con Gustavo: `Person.affiliation` en vez de `worksFor` (el candidato no es empleado de su campaña) y
  `VideoObject.embedUrl` de `www.youtube-nocookie.com/embed/…` en vez de `www.youtube.com/embed/…` (el mismo reproductor sin
  cookies de la fachada).
- **`sitemap.xml`**: una `<url>` por página (3), con `lastmod` (la misma fecha en las tres), `changefreq` y `priority` (inicio
  `weekly` y 1.0; subpáginas `monthly` y 0.8); las imágenes (`image:image`: el logo del hero y las imágenes propias del contenido
  que existan) solo en la del inicio. **`robots.txt`**: `Allow: /` y `Sitemap:`. Diferencia con Gustavo: sin `Host:`,
  una directiva que Google no usa. Tampoco se repite la meta `googlebot`, que diría lo mismo que `robots`.

## Páginas (Trayectoria y Gestión)

Desde el 2026-12-15 el sitio tiene **tres páginas planas** en la raíz: el inicio (`/`, `index.html`), **Trayectoria**
(`/trayectoria`, `trayectoria.html`) y **Leyes y gestiones** (`/gestion`, `gestion.html`). Su contenido y diseño están en 03
(«Páginas Trayectoria y Gestión»). No hay enrutador: cada página es un HTML prerenderizado propio.

- **`src/lib/pages.ts`** (sin importaciones: lo usa también `vite.config.ts`) define `PAGE_IDS`, el enlace de cada página
  (`pageHref`: `./` y `./trayectoria`, relativos al documento, que funcionan igual en `pnpm dev`, `pnpm preview`, bajo
  `/guillermogarcia/` y con el dominio propio), su archivo (`pageFile`) y su ruta canónica sin extensión (`pagePath`).
  GitHub Pages (y `vite preview`) sirve `/trayectoria` con `trayectoria.html`, así que los enlaces, el canonical, el sitemap y el
  JSON-LD usan la URL **sin** `.html`.
- **`data-page` en `<html>`** (no en `#root`): el prerender (`scripts/page-html.mjs`) lo pone en cada HTML. Lo necesita el
  script en línea del `<head>`, que corre antes de que exista `#root`: fuera del inicio **no muestra la intro del volcán**
  (condición `(page && page !== 'inicio')`; el hash vigente de la CSP ya la incluye). `entry-client.tsx` lo lee para saber qué
  hidratar; un valor desconocido cuenta como el inicio.
- **Plantilla:** las tres páginas salen de `dist/index.html`. En las subpáginas, `page-html.mjs` cambia la precarga del logo del
  hero (LCP solo del inicio) por la de la **fuente de títulos** (el woff2 latino de Montserrat que emite Vite, con `crossorigin`):
  allí el LCP es el `<h1>`, texto estático (medido con Lighthouse en las dos subpáginas), y sin la precarga se pinta primero
  con la fuente de respaldo y el cambio a Montserrat lo parte en otra línea y desplaza lo de debajo (Lighthouse móvil,
  `gestion.html`: CLS 0,094 sin precarga, por encima de la meta, y 0 con ella; el LCP no cambia, ≈ 0,76 s). Precargar también
  Manrope solo baja el CLS de Trayectoria de 0,0005 a 0: no compensa la descarga de más. D-7 comprueba la precarga (una sola,
  con `crossorigin`, del archivo que pide el CSS publicado).
- **Cliente:** `entry-client.tsx` importa con `import()` el componente de la subpágina (`components/pages/Trayectoria` o
  `Gestion`, un fragmento JS propio que el inicio no descarga) **antes** de `markAppStarted`: si el fragmento no llega, la red de
  seguridad de 4 s sigue armada y el contenido prerenderizado queda visible. Después hidrata `<App page>{subpágina}</App>`. El
  fragmento de la subpágina no lleva `modulepreload` (un viaje de red más antes de hidratar; el contenido ya se ve por el SSR).
- **`App`** recibe la página: la intro del volcán solo se monta en el inicio; `Navbar` y `Footer` usan `navigationFor(page)`
  (`content/navigation.ts`): las mismas anclas, con `./` delante fuera del inicio (`./#quien-soy`), sin duplicar la lista. En las
  subpáginas el monograma de la navbar es un enlace al inicio (`aria-label` «<nombre>: Ir a la página de inicio») en vez del
  botón de subir.
- **Desarrollo:** `pnpm dev` ya sirve `index.html` en cualquier ruta; el plugin `devPages()` de `vite.config.ts` (solo `serve`)
  le pone el `data-page` de la URL (`/trayectoria`, `/gestion`, con o sin `.html`, también bajo una base), con `pageFromPath`.
- **Contenido:** `content/trayectoria.ts` y `content/gestion.ts` (textos del cliente, Word e infografía del 2026-12-15) y
  `content/pages.ts` (nombre, título, descripción y texto del botón de cada subpágina, aparte para que «Quién soy», que va en el
  JS del inicio, no arrastre el contenido de las subpáginas). Las cifras de Leyes y gestiones (21, 12 y 8) se **calculan** de la
  longitud de cada lista; «+60» es la cifra del cliente, fija.

## Build y prerender (SSG)

`pnpm build` hace cuatro cosas:

1. Build del cliente en `dist/`.
2. Build SSR de `src/entry-server.tsx` en `dist-ssr/`.
3. `scripts/prerender.mjs` renderiza `<App/>` de cada página a HTML, lo inserta en una copia de la plantilla `dist/index.html`
   (`dist/index.html`, `dist/trayectoria.html` y `dist/gestion.html`; ver «Páginas») y añade al `<head>` las etiquetas de SEO
   (`src/lib/seo.ts`) y el JSON-LD (`src/lib/structured-data.ts`) de esa página, como texto y fuera de React (I-6).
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
sin cambios. Las URL absolutas (canonical, OG, sitemap) salen de `siteUrl()`. Sin dominio, el `robots.txt` publicado
en `/guillermogarcia/` lo ignoran los rastreadores, porque solo cuenta el de la raíz del host. Con el dominio propio (ya configurado
en `site.ts`) el sitio se sirve en la raíz del host y `robots.txt` pasa a ser efectivo.

### Contenido visible sin JS

`index.html` arranca con `<html class="no-js">`, y un script en línea mínimo, al principio del `<head>`, lo cambia a `js` antes del primer pintado.
Los estados iniciales ocultos de las animaciones se expresan con el atributo `data-anim-pending`, y el CSS solo los oculta
bajo `.js [data-anim-pending] { visibility: hidden; }`. Sin JS, todo el contenido prerenderizado es visible.

El segundo estado oculto permitido es el de los **controles que solo funcionan con JS** (flechas, pausa y puntos de los
carruseles, botones «Reproducir» y la hamburguesa del menú móvil, cuya alternativa sin JS es la navegación del footer): llevan el atributo `data-requires-js` y el CSS los oculta con
`html:not(.js) [data-requires-js] { display: none; }`, es decir, sin JS o cuando la red de seguridad quita `js` (hasta que la app arranca). Nunca marca
contenido: dentro no puede haber texto visible ni etiquetas como `<h3>`, `<p>`, `<img>` o `<a>` (lo comprueba **D-7**). Sin esos
controles, los rieles de los carruseles muestran su barra de desplazamiento (`html:not(.js) [data-carousel-track]`).

El tercero, solo en Leyes y gestiones, son los **paneles inactivos de las pestañas** (`data-tab-inactive`): el HTML
prerenderizado lleva los tres grupos (leyes, gestiones y debates), cada uno con su `<h2>`, y una lista de enlaces `#leyes`,
`#gestiones` y `#debates` en lugar de las pestañas. El CSS oculta los dos grupos inactivos solo con
`.js:not([data-js-late]) [data-tab-inactive] { display: none; }` (el patrón de `data-anim-pending`): sin JS, o si la red de
seguridad quitó `js`, se ven los tres. Al hidratar (instantánea de servidor `false` en `useSyncExternalStore`, I-12) se cambian
por pestañas ARIA con `hidden` en los paneles inactivos; si la app arrancó tarde (`data-js-late`), se queda la versión sin
pestañas, con todo a la vista.

**Intro del volcán (Fase 7):** el mismo script en línea decide, **antes del primer pintado**, si se muestra la pantalla de carga
(03, «Pantalla de carga»): una vez por sesión (`sessionStorage`), sin reduced-motion, sin `saveData`, sin ancla en la URL y con la
pestaña visible. Si se muestra, pone la clase `intro` en `<html>` (el CSS, que bloquea el pintado, muestra la capa desde el primer
fotograma: sin parpadeo de la página) y es también su red de seguridad, aunque la app no hidrate. Sus plazos cuentan **desde el
primer pintado**, no desde el script: la entrada `paint` de Paint Timing; sin Paint Timing, su primer `requestAnimationFrame`; y si el
observador no avisa en 1 s desde ese fotograma (respaldo; A-1 de la verificación de la Fase 7), la entrada `paint` de la línea de
tiempo (con CPU lenta el aviso se retrasa, pero la entrada ya está) o, si no la hay, ese momento. No el fotograma: con CPU 4× va
≈ 1 s por delante del pintado y el plazo del video quedaría recortado.
Lo anota en `data-intro-paint`, que es lo que espera la app para pedir el video, así que tampoco ella se queda esperando.
Así, en red lenta lo primero que se ve nunca es la capa ya desvaneciéndose (C-5 del centinela de la Fase 7). La termina si a 2,5 s del primer pintado el video
no se reproduce (la app pone `intro-playing`), siempre a 6,2 s del primer pintado (plazo + video + holgura), y con cualquier tecla,
clic, rueda, gesto o desplazamiento. Las teclas que desplazarían la página bajo la capa (Espacio, flechas, Re Pág/Av Pág,
Inicio/Fin) solo la saltan (`preventDefault`; su listener no es pasivo); Tab sigue su curso y lleva al SkipLink. La app
(`layout/VolcanoIntro` y `src/lib/intro.ts`) solo reproduce el video, vuelve inerte el resto y restaura el foco; las dos partes
comparten el protocolo de clases (`intro`, `intro-playing`, `intro-out`), el atributo `data-intro-paint` y las constantes (una
prueba exige que coincidan). El
script no puede importar módulos: replica la lectura de `saveData` de `src/lib/save-data.ts` (`connection.saveData === true`), y
la app la repite con el helper al hidratar, así que no pueden divergir (C-9 de la Fase 6 se mantiene). Es JavaScript inline
mínimo (ES5) y cuenta en el JS inicial de D-5.

**Red de seguridad:** el mismo script en línea programa un `setTimeout` de 4 s que quita la clase `js` si `<html>` todavía no tiene
el atributo `data-hydrated`. `entry-client.tsx` pone ese atributo al empezar a hidratar (`markAppStarted`, `src/lib/hydration.ts`).
Así, si el bundle no carga (error de red, JS bloqueado a medias), el contenido marcado vuelve a ser visible. **Si la app arranca
después** (red muy lenta, p. ej. 3G lento en zonas rurales: la red de seguridad vence a ≈ 6 s y la app hidrata a ≈ 11 s), vuelve a
poner `js` con el atributo `data-js-late`: los controles `data-requires-js` («Abrir menú», flechas, puntos y pausa) reaparecen,
y el contenido ya visible no parpadea, porque `data-anim-pending` solo se oculta con `.js:not([data-js-late])` y las entradas
quedan en modo estático, sin pedir GSAP (C-6 del centinela de la Fase 7; `hydration-late.test.tsx`).

**CSP futura:** si se añade una Content-Security-Policy, el script en línea se admitirá por **hash** (`sha256-…`), calculado en el build
(`scripts/prerender.mjs` lo escribe en la salida de `pnpm build`), porque cualquier cambio de espacios o comentarios lo invalida.
Nunca con `unsafe-inline`. **Hash vigente** del script en línea del `<head>` (clase `js`, red de seguridad e intro del volcán;
Fase 7): `script-src 'sha256-QwyKCmGoXYOrmGOsd0lfId0AYrm4DCEG9KMz9sFkUzI='`. Una prueba (`intro-inline.test.ts`) exige que
este valor coincida con el script de `index.html`: si se cambia el script, hay que actualizarlo aquí. El JSON-LD
(`application/ld+json`) no se ejecuta y no necesita hash.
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
- El video propio (`media-src`) y los subtítulos se sirven desde el propio sitio (`'self'`), también los de la intro del volcán
  (`media-src 'self'`) y sus pósters (`img-src 'self'`). Los pósters van en un atributo `style` (`background-image`), como otros
  estilos en línea que ya genera el prerender (`--spotlight-card-*`, el ruido de SpotlightCard): una CSP que los admita necesita
  `style-src-attr` con `'unsafe-inline'` (o `'unsafe-hashes'` con sus hashes); no cambia nada respecto a la Fase 6.
- Si se añade otro proveedor de embebidos, se amplía esta tabla.

### Licencias de terceros

El build de cliente **conserva** los comentarios `@license`/`@preserve` de las dependencias (React MIT, GSAP Standard License, que exige
no quitar sus avisos). Lo comprueba D-5: debe haber al menos un aviso de licencia en `dist/assets` y cada chunk con código de GSAP
debe conservar el suyo (`gsap.com/standard-license`). La licencia de GSAP es **propietaria** (Webflow), aunque gratuita y compatible con el sitio.

## Video de la intro

- **Original:** `assets-src/video/videoOriginal.mp4` (volcán de dibujo animado, 4,23 s, 1920×1080, 30 fps, con audio; 8,7 MB).
  Es una **copia** del material del cliente; no se edita ni se publica (I-8), como el PNG del logo.
- **Derivados** (`public/video/`, versionados; los genera **solo** `pnpm video`, `scripts/optimize-video.mjs`): recorte a 3,3 s,
  sin audio, sin metadatos, `faststart` y 30 fps.

  | Archivo | Medidas | Códec | Para |
  |---|---|---|---|
  | `intro-landscape.av1.mp4` / `.h264.mp4` | 1280×720 | AV1 / H.264 High | Pantallas en horizontal |
  | `intro-portrait.av1.mp4` / `.h264.mp4` | 540×960 (recorte centrado 9:16) | AV1 / H.264 High | Pantallas en vertical |
  | `intro-poster-landscape.webp` / `-portrait.webp` | 192×108 / 108×192 | WebP | Primer fotograma, desenfocado (CSS) mientras llega el video |

- **Formatos:** **AV1** primero, el más ligero (≈ 35–40 % menos que H.264), que decodifican Chrome, Edge, Opera y Firefox en
  cualquier equipo (por software) y Safari 17+ con decodificador AV1 por hardware; **H.264 High** de respaldo, que reproduce
  cualquier navegador, incluido todo Safari/iOS. La app elige con `canPlayType` y la orientación (`src/content/intro.ts`), como
  haría `<source>`, pero sin dejar las fuentes en el HTML. VP9 no se publica: no amplía la compatibilidad (quien decodifica VP9
  también decodifica AV1, y Safari sin AV1 usa H.264) y añadiría peso al repo.
- **ffmpeg:** no es una dependencia del proyecto. `pnpm video` lo obtiene con `pnpm dlx --package=ffmpeg-static@5.3.0
  --allow-build=ffmpeg-static`: un entorno temporal, fuera de `package.json` y del lockfile, así que el CI (que no regenera los
  derivados, porque están versionados) no descarga nada. `ffmpeg-static` necesita su script de instalación (descarga el binario
  de ffmpeg 6.1.1 con libaom, libx264 y libwebp), y pnpm bloquea los scripts de instalación salvo los autorizados: se autoriza
  **solo** para esa ejecución con `--allow-build`, sin tocar `pnpm-workspace.yaml`. Alternativa: la variable `FFMPEG_PATH` (o un
  `ffmpeg` en el `PATH`). Una devDependency, aunque fuera opcional, se instalaría en cada `pnpm install --frozen-lockfile` del CI
  (≈ 80 MB).
- Presupuestos y LCP: [05-rendimiento.md](05-rendimiento.md#video-de-la-intro). Comportamiento: 03, «Pantalla de carga».

## Despliegue

- `.github/workflows/deploy.yml`: en cada push a `main` (o de forma manual) ejecuta build y luego `actions/deploy-pages`.
  Requiere *Settings → Pages → Source: GitHub Actions*.
- `.github/workflows/ci.yml`: el centinela automático. Ver [07-flujo-agentes.md](07-flujo-agentes.md).
- Ni el CI ni `pnpm lhci` dependen de la URL del sitio: `lighthouserc.json` audita `dist/` servido en local
  (`staticDistDir`, `http://localhost/index.html`) y `deploy.yml` toma la URL publicada de `actions/deploy-pages`.

### Dominio propio (`guillermogarciarealpe.com`)

Con la publicación por **GitHub Actions**, GitHub **ignora** el archivo `CNAME` del artefacto: el dominio se configura en
*Settings → Pages*. El build lo sigue generando (`dist/CNAME`) porque es inofensivo y sirve si algún día se publica desde una rama.
Pasos, en este orden (cifras y textos contrastados con la documentación oficial de GitHub Pages el 2026-12-15:
«Managing a custom domain», «Verifying your custom domain», «Securing your site with HTTPS» y «Troubleshooting custom domains»):

1. **Verificar el dominio en la cuenta de GitHub** (evita que otra cuenta lo secuestre): foto de perfil → *Settings* → *Pages*
   (sección «Code, planning, and automation») → *Add a domain* → `guillermogarciarealpe.com`. GitHub da un registro **TXT** con
   nombre `_github-pages-challenge-<usuario>` (para la cuenta dueña del repo, `_github-pages-challenge-oscarnarvaez`; GitHub muestra
   el valor exacto) que se crea en el registrador; luego *Verify*. El TXT **se deja** puesto: si se borra, el dominio deja de estar
   verificado. La verificación cubre también los subdominios inmediatos (`www`).
2. **DNS en el registrador** (zona de `guillermogarciarealpe.com`):
   - **Quitar** los registros que el registrador pone por defecto (página de aparcamiento, redirección o reenvío web, `A`/`AAAA`
     propios en `@` o en `www`) y no usar registros comodín (`*.guillermogarciarealpe.com`: riesgo de secuestro aunque el dominio
     esté verificado).
   - Apex (`@`): cuatro **A** → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`, y cuatro **AAAA** →
     `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`.
   - `www`: **CNAME** → `oscarnarvaez.github.io` (sin el nombre del repositorio). Con el apex como dominio del sitio, GitHub
     redirige `www` al apex.
   - Si hay registros **CAA**, al menos uno debe autorizar `letsencrypt.org` (si no, no se emite el certificado).
   - Los cambios de DNS pueden tardar hasta 24 h en propagarse.
3. **Repositorio → *Settings → Pages* → *Custom domain***: `guillermogarciarealpe.com` → *Save*. GitHub comprueba el DNS
   (en la interfaz aparece *DNS check successful*).
4. **HTTPS:** cuando el certificado esté listo (puede tardar; GitHub indica hasta 24 h para que la opción esté disponible),
   marcar ***Enforce HTTPS*** en la misma página. Si el certificado no se emite al cabo de un rato, revisar que no queden
   registros extra en el DNS y, si hace falta, *Remove* el dominio y volver a guardarlo.
5. **Comprobar:** `https://guillermogarciarealpe.com/` sirve el sitio con candado, `https://www.guillermogarciarealpe.com/`
   redirige al dominio (documentado) y `https://guillermogarciarealpe.com/robots.txt`, `/sitemap.xml` y una ruta inexistente
   (que debe dar la `404.html`) responden. `https://oscarnarvaez.github.io/guillermogarcia/` también suele redirigir al dominio,
   pero la documentación de GitHub no lo garantiza. Si no lo hace, no es un fallo: la canónica ya apunta al dominio.

Mientras no se hagan estos pasos, el sitio sigue en `https://oscarnarvaez.github.io/guillermogarcia/`, pero con canonical,
Open Graph, sitemap y JSON-LD apuntando al dominio: por eso conviene configurarlo **antes** (o justo después) de publicar
este build en `main`.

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
| `video` | Regenera los derivados de la intro del volcán desde `assets-src/video/` (ffmpeg con `pnpm dlx`; ver «Video de la intro») |
| `size` | Comprobaciones sobre `dist/`: presupuestos de [05-rendimiento.md](05-rendimiento.md) (D-5, también los del video de la intro; el JS inicial, en cada página), HTML sin contenido oculto ni iframes, capa de la intro sin contenido ni fuente y subpáginas sin intro (D-7), estructura del prerender de las tres páginas y sitemap (D-8) y `404.html` autónoma (D-7 y D-8) |
| `lhci` | Lighthouse CI sobre `dist/` (las tres páginas) con las aserciones de la wiki |
| `check` | `lint` + `typecheck` + `test` + `build` + `size` (puerta mínima de calidad) |
