# Guillermo García Realpe · Gobernación de Nariño 2027

Sitio de campaña (una página principal y dos subpáginas) para la candidatura de **Guillermo García Realpe** a la **Gobernación de Nariño 2027**
(lema: *«Nariño se respeta»*). Tiene la misma estructura y el mismo comportamiento que el sitio de referencia de Gustavo García,
con la estética propia de la campaña. Se prerenderiza en el build, así que todo el contenido se ve también sin JavaScript, y se
publica en GitHub Pages.

La v1 usa **Lorem ipsum** y marcadores: los datos reales (WhatsApp, textos, fotos y videos) se cargan en la
configuración cuando lleguen (ver [Personalización rápida](#personalización-rápida)). Las redes sociales ya están cargadas
(Facebook, Instagram, Threads, TikTok y X) y el dominio ya está definido: **guillermogarciarealpe.com** (falta configurarlo en
el DNS y en GitHub: ver [Despliegue](#despliegue)).

## Características principales

- **Pantalla de carga (intro del volcán)**: al entrar por primera vez en la sesión, el video de un volcán a pantalla completa
  hace erupción, la lava cubre la pantalla y se desvanece en ≈ 1 s hacia la página, con el logo quieto en su sitio desde el
  primer instante. Mientras llega el video se ve su primer fotograma desenfocado. El video se ve si el equipo y la red lo
  cargan en 2,5 s desde que se pinta la página (escritorio y móviles de gama media con 4G, medido); si no, la intro se retira
  sola hacia la página, y con red muy lenta ni siquiera aparece. Se puede saltar en todo momento («Saltar», `Esc`, cualquier
  tecla, clic, rueda) y no aparece con `prefers-reduced-motion`, ahorro de datos ni sin JavaScript (ver [cómo cambiarla o
  desactivarla](#pantalla-de-carga-intro-del-volcán)).
- **Navbar fija** con el monograma «GGR», enlaces a las secciones, CTA «Escríbenos» (WhatsApp) y menú móvil accesible
  (overlay con foco atrapado, `Esc` y bloqueo del scroll). Chispas doradas (ClickSpark) al hacer clic.
- **Hero** claro con el logo como `<h1>` (el elemento LCP, nunca oculto), fondo Aurora en WebGL (solo si el equipo lo permite;
  si no, un degradado estático), subtítulo animado (SplitText) y CTA «Conoce mis propuestas».
- **Quién soy**: carrusel con autoavance de 7 s, botón de pausa, flechas, puntos y teclado, el resumen y dos botones a las
  subpáginas.
- **Trayectoria** (`/trayectoria`) y **Leyes y gestiones** (`/gestion`): perfil, línea de tiempo de cargos y causas
  (SpotlightCard); cifras y pestañas accesibles de leyes, gestiones y debates (sin JavaScript, los tres grupos a la vista).
  Cada una es un HTML prerenderizado propio, con su SEO y su JSON-LD, sin la intro del volcán.
- **Propuestas**: 6 ejes en tarjetas con haz de luz (SpotlightCard) y entrada escalonada.
- **¿Cómo votar?**: tarjetón y video dentro de un marco de teléfono, cargado en diferido.
- **Sala de prensa**: carrusel de 1, 2 o 3 notas por vista. YouTube con fachada de clic (sin cookies hasta reproducir);
  Facebook como imagen propia y enlace a la publicación.
- **Footer** con navegación y redes, y **botón flotante de WhatsApp**.
- **SEO** completo generado desde la configuración: meta, Open Graph, X, JSON-LD, `sitemap.xml`, `robots.txt`, `CNAME` y una
  página `404.html` propia.
- **Accesibilidad**: HTML semántico, «Saltar al contenido», foco visible con la paleta, `prefers-reduced-motion` respetado
  en todo y texto ampliable al 200 % sin desplazamiento horizontal.
- **Rendimiento**: JS inicial ≈ 100 KB gzip en el inicio (≈ 104 KB en las subpáginas, con su contenido); GSAP (animaciones) y Aurora se descargan en diferido y solo cuando hacen falta;
  presupuestos de peso y metas de Lighthouse comprobados en cada `pnpm check` y en el CI.

## Stack

| Pieza | Elección |
|---|---|
| Build | Vite, con prerender propio (SSG) |
| UI | React 19 + TypeScript estricto |
| Estilos | Tailwind CSS v4, con los colores de la marca como únicos tokens (`src/index.css`) |
| Animación | Componentes de [React Bits](https://reactbits.dev) (Aurora, SplitText, AnimatedContent, ShinyText, SpotlightCard, ClickSpark) y GSAP |
| Fuentes | Montserrat y Manrope, alojadas en el propio sitio (`@fontsource-variable`) |
| Calidad | ESLint (con `jsx-a11y`), Prettier, Vitest + Testing Library, Lighthouse CI |

## Requisitos

- **Node 26** (la versión de `.nvmrc`; `engines` admite `^22.22.2 || ^24.15.0 || >=26`).
- **pnpm 12** (la versión de `packageManager` en `package.json`). Con Corepack: `corepack enable`.
- **Solo pnpm.** No se usa `npm` ni `npx` (se usan `pnpm`, `pnpm exec` y `pnpm dlx`), y solo existe `pnpm-lock.yaml`.

## Comandos

```sh
pnpm install      # dependencias (en el CI: pnpm install --frozen-lockfile)
pnpm dev          # servidor de desarrollo; los datos pendientes (null) se ven como «Pendiente»
pnpm build        # cliente + SSR + prerender + robots.txt, sitemap.xml, 404.html y CNAME en dist/
pnpm preview      # sirve dist/
pnpm check        # lint + typecheck + test + build + size: obligatorio antes de cada commit
pnpm lhci         # Lighthouse CI sobre dist/ (las tres páginas) con las metas de la wiki
pnpm images       # regenera los derivados del logo, los favicons y la imagen OG
pnpm video        # regenera los videos y pósters de la intro (descarga ffmpeg con pnpm dlx la primera vez)
pnpm format       # Prettier
```

Por separado: `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm size` (presupuestos de peso y comprobaciones del HTML final).

`pnpm lhci` necesita un navegador Chromium. En local, si no hay Chrome instalado, se indica con `CHROME_PATH` (por ejemplo, la
ruta de Brave o de Edge). La configuración del repo (`lighthouserc.json`) mide sin GPU y con movimiento, igual que el CI.

## Estructura del proyecto

```
src/
  config/site.ts       # datos de campaña: nombre, dominio, WhatsApp, redes, SEO
  content/*.ts         # textos e imágenes de cada sección; ui.ts: etiquetas de la interfaz
  components/
    layout/            # Navbar, Footer, WhatsAppButton, SkipLink
    sections/          # Hero, QuienSoy, Propuestas, ComoVotar, SalaPrensa
    ui/                # piezas propias (Carousel, LazyVideo, EmbedFacade…)
    reactbits/         # componentes de React Bits (solo con adaptaciones registradas)
  hooks/ lib/          # utilidades (paleta, SEO, JSON-LD, URL del sitio…)
  __tests__/           # pruebas
scripts/               # optimize-images, optimize-video, prerender, postbuild, check-size…
assets-src/brand/      # original del logo (no se edita ni se publica)
assets-src/video/      # original del video de la intro (no se edita ni se publica)
public/img/            # imágenes publicadas
public/video/          # videos y pósters de la intro (generados con pnpm video)
docs/wiki/             # la wiki: Fuente de la verdad
docs/reportes/         # reportes del centinela y del verificador
.claude/agents/        # agentes programador, centinela y verificador
```

## Personalización rápida

Todo el contenido vive en `src/config/site.ts` y `src/content/`; ningún componente tiene textos escritos a mano. Lo que siga en
`null` **no se publica** en producción (en `pnpm dev` se ve como «Pendiente»). Guía completa: [02-arquitectura, «Cómo cargar
contenido real»](docs/wiki/02-arquitectura.md#cómo-cargar-contenido-real).

- **Datos de campaña** (`src/config/site.ts`):
  - `whatsapp.number`: número internacional **con el indicativo de país** (Colombia: `57` + 10 dígitos, por ejemplo
    `"573001234567"`; se admiten espacios y `+`). Un celular colombiano sin el `57` hace fallar el build a propósito, porque
    wa.me lo enviaría a otro país. `whatsapp.message`: el mensaje con que se abre la conversación.
  - `social.*`: la URL completa de cada perfil, `https://` y sin parámetros (`?locale=…`, `?_r=…`) ni `#…`: una prueba lo
    exige. Redes disponibles: Facebook, Instagram, Threads, X, TikTok, YouTube y Linktree. Hoy tienen perfil Facebook,
    Instagram, Threads, TikTok y X (`https://x.com/GGarciaRealpe`); YouTube y Linktree siguen en `null` y no se publican. En el footer salen en el orden de
    `ui.socialNetworks` (`src/content/ui.ts`) y en el JSON-LD (`sameAs`), en el de `site.social`. `twitter:site` solo existe
    si `social.x` tiene valor. Una red nueva se añade al tipo `SocialNetwork` (`site.ts`), a `ui.socialNetworks` y a
    `src/components/ui/icons.tsx` (glifo `currentColor`, citando su fuente y licencia).
  - `domain`: el dominio propio, sin protocolo ni barra (hoy `"guillermogarciarealpe.com"`). Ver [Despliegue](#despliegue).
  - `portrait`: la foto del candidato para los datos estructurados (JSON-LD).
- **Textos** (`src/content/<sección>.ts`): uno por sección. Las etiquetas de la interfaz («Pausar», «Leer la nota»…), en
  `src/content/ui.ts`.
- **Subpáginas** (ver [02-arquitectura, «Páginas»](docs/wiki/02-arquitectura.md#páginas-trayectoria-y-gestión)):
  `src/content/trayectoria.ts` (perfil, cargos y causas), `src/content/gestion.ts` (leyes, gestiones y debates: las cifras
  21, 12 y 8 se cuentan solas al añadir o quitar elementos de las listas; «+60» es un texto fijo) y `src/content/pages.ts`
  (nombre, título y descripción de cada subpágina para buscadores, y el texto de su botón en «Quién soy»).
- **Notas de prensa** (`src/content/prensa.ts`): YouTube (id del video), Facebook (URL de la publicación + imagen propia) o nota
  (URL `https://` + imagen), cada una con fecha, título y resumen.
- **Video de «¿Cómo votar?»** (`src/content/comoVotar.ts`): MP4 (H.264) en `public/video/`, póster WebP, medidas reales y
  subtítulos WebVTT en español (obligatorios).
- **Fotos de contenido**: WebP o AVIF (≤ 200 KB) en `public/img/<sección>/`, con su `width`, `height` y `alt` reales en el
  archivo de contenido.
- **Logo, favicons e imagen para redes**: solo con `pnpm images` (`scripts/optimize-images.mjs`), que los genera en
  `public/img/brand/` a partir del original de `assets-src/brand/` (que no se edita) y falla si alguno pasa de su presupuesto.
- **Colores**: solo los de la paleta (`src/index.css` y `src/lib/palette.ts`). No se añaden otros. Los colores de las fotos y
  los videos son contenido, no cuentan.
- **Año del pie de página** (`site.copyrightYear`, hoy `2027`): es un número fijo a propósito (calcularlo con `new Date()` al
  renderizar haría que el HTML prerenderizado y el del navegador no coincidieran). Cámbialo a mano cuando corresponda.

### Pantalla de carga (intro del volcán)

- **Cambiar el video:** sustituye `assets-src/video/videoOriginal.mp4` por el nuevo original (con el mismo nombre) y ejecuta
  `pnpm video`. El script genera en `public/video/` las versiones horizontal (1280×720) y vertical (540×960, recorte centrado)
  en AV1 y H.264, sin audio, y los pósters del primer fotograma, y falla si alguna pasa de su presupuesto. Si el video nuevo dura
  distinto, ajusta `INTRO_SECONDS` en `scripts/optimize-video.mjs` y `INTRO_VIDEO_SECONDS` en `src/lib/intro.ts` (el video
  y su desvanecimiento deben quedar por debajo de 5 s; el tope del script en línea, 6,2 s, es plazo + video + holgura y hay
  que recalcularlo). ffmpeg no es una dependencia del proyecto: `pnpm video` lo obtiene con `pnpm dlx`
  (o usa el de la variable `FFMPEG_PATH`).
- **Cambiar los tiempos o el botón:** plazos en `src/lib/intro.ts` y en el script en línea de `index.html` (deben coincidir; lo
  comprueban las pruebas, y al cambiar el script hay que actualizar su hash en
  [02-arquitectura](docs/wiki/02-arquitectura.md#contenido-visible-sin-js)); texto del botón en `src/content/ui.ts`
  (`skipIntro`).
- **Volver a verla:** se muestra una vez por sesión del navegador. Ábrela en una pestaña nueva, o borra la clave `ggr-intro` del
  `sessionStorage`.
- **Desactivarla:** en `index.html`, quita del script en línea el bloque «Intro del volcán» (desde el comentario hasta `})()`).
  Sin la clase `intro` en `<html>`, la capa no se muestra y el video nunca se descarga; para quitarla del todo, borra además
  `<VolcanoIntro />` de `src/App.tsx` y los archivos de `public/video/intro-*`. Cualquiera de los dos cambios pasa por el
  verificador y por la wiki (03, 04, 05 y 06).

Después de cargar contenido real: `pnpm check`, `pnpm lhci` y una revisión a mano (teclado, móvil, sin JS); ver
[06-invariantes](docs/wiki/06-invariantes.md).

## Despliegue

Se publica en **GitHub Pages** con GitHub Actions:

1. En el repositorio: **Settings → Pages → Source: GitHub Actions** (una sola vez).
2. Cada push a `main` (o una ejecución manual) lanza `.github/workflows/deploy.yml`: `pnpm install --frozen-lockfile`,
   `pnpm check` y la publicación de `dist/`.
3. `.github/workflows/ci.yml` (el centinela automático) se ejecuta en cada push y PR, y cada semana: calidad, presupuestos,
   `pnpm audit` y Lighthouse.

El build usa rutas relativas (`base: './'`): el mismo `dist/` funciona en la URL de GitHub Pages del repositorio
(`site.fallbackUrl`, bajo el subdirectorio del repo) y en un dominio propio.

**Dominio propio (`guillermogarciarealpe.com`):** está en `site.domain`, así que todas las URL absolutas (canonical, Open Graph,
`hreflang`, sitemap, `robots.txt`, JSON-LD y `404.html`) usan `https://guillermogarciarealpe.com/` y el build genera
`dist/CNAME`. Pero **con la publicación por GitHub Actions, GitHub ignora el archivo `CNAME`**: el dominio se activa a mano
(detalle en [02-arquitectura, «Dominio propio»](docs/wiki/02-arquitectura.md#dominio-propio-guillermogarciarealpecom)):

1. **Verificar el dominio en la cuenta de GitHub** (contra el secuestro del dominio): perfil → *Settings → Pages → Add a domain*.
   GitHub da un registro **TXT** `_github-pages-challenge-<usuario>` (`_github-pages-challenge-oscarnarvaez`) que se crea en el
   registrador y **se deja** puesto; luego *Verify*.
2. **DNS en el registrador:** quitar los registros de aparcamiento, redirección o reenvío que pone el registrador (y no usar
   comodines `*`); en el apex (`@`), cuatro **A** `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   y cuatro **AAAA** `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`; `www`,
   **CNAME** a `oscarnarvaez.github.io`. Si hay registros CAA, uno debe autorizar `letsencrypt.org`. La propagación puede
   tardar hasta 24 h.
3. **Repositorio → *Settings → Pages → Custom domain*:** `guillermogarciarealpe.com` → *Save* (GitHub comprueba el DNS; en la interfaz aparece *DNS check successful*).
4. Cuando el certificado esté listo, marcar ***Enforce HTTPS***.

El `CNAME` generado se mantiene: es inofensivo y sirve si se cambia a publicación desde una rama.

## Flujo de trabajo y documentación

- La **wiki** es la Fuente de la verdad: [docs/wiki/00-indice.md](docs/wiki/00-indice.md). Si el código y la wiki no coinciden,
  gana la wiki. Los invariantes de [06-invariantes](docs/wiki/06-invariantes.md) no se rompen nunca.
- Tres agentes (definidos en `.claude/agents/`) mantienen el proyecto: el **programador** implementa, el **centinela** busca
  fallos y propone parches y el **verificador** decide (APROBADO, CAMBIOS REQUERIDOS o RECHAZADO). Ningún cambio se confirma sin
  APROBADO. Ciclo y formato de los reportes: [07-flujo-agentes](docs/wiki/07-flujo-agentes.md).
- Los cambios de la wiki se anotan en [registro-de-cambios.md](docs/wiki/registro-de-cambios.md).

## Licencias de terceros

- **React** y **React DOM**: MIT.
- **GSAP** y **@gsap/react**: licencia estándar de GSAP (gratuita, **propietaria**, de Webflow): <https://gsap.com/standard-license>.
  El build conserva sus avisos en cada archivo que contiene su código (lo comprueba `pnpm size`).
- **Montserrat** y **Manrope** (`@fontsource-variable`): SIL Open Font License 1.1 (OFL).
- **Componentes de React Bits** (`src/components/reactbits/`): copiados de su registro, con las adaptaciones anotadas en
  [04-animaciones](docs/wiki/04-animaciones.md). Licencia **MIT + Commons Clause** (`LICENSE.md` de
  <https://github.com/DavidHDev/react-bits>, © David Haz): se pueden usar, también con fines comerciales, como parte de un sitio
  o una aplicación, pero no vender, sublicenciar ni redistribuir los componentes por sí solos. Este sitio los usa dentro de la
  página, que es lo permitido.
- **ffmpeg** (solo para `pnpm video`, no se publica ni es una dependencia): lo descarga `pnpm dlx` con el paquete
  `ffmpeg-static` (GPL). Los videos que genera son contenido de la campaña.

La licencia del propio repositorio todavía no está definida.
