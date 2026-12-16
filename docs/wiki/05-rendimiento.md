# 05 · Rendimiento

El rendimiento es un requisito explícito del cliente. Estos presupuestos los comprueban `pnpm size` (en cada `pnpm check` y en CI)
y `pnpm lhci` (en CI y cuando el verificador lo pida).

## Presupuestos de peso (gzip)

| Recurso | Límite |
|---|---|
| JS inicial (todo lo que carga **cada página** antes de la interacción: `index.html`, y `trayectoria.html` y `gestion.html` con el fragmento de su contenido y lo que este importa de forma estática) | **≤ 150 KB** en cada una |
| Fragmento de Aurora (carga diferida) | **≤ 12 KB** |
| CSS total | **≤ 25 KB** |
| Logo del hero `logo-480` (móviles con DPR 1) | **≤ 40 KB** |
| Logo del hero `logo-720` (móviles con DPR ≈ 1,5–2, perfil móvil de Lighthouse) | **≤ 50 KB** |
| Logo del hero `logo-960` y `logo-1440` (escritorio y pantallas densas) | **≤ 80 KB** |
| Monograma "GGR" de la navbar (`monogram-*`, AVIF/WebP) | **≤ 12 KB** cada variante |
| Cualquier otra imagen publicada | ≤ 200 KB, en AVIF/WebP. Excepciones de formato: PNG para favicons y JPEG para `og-image.jpg` (las vistas previas de WhatsApp y Facebook no admiten bien AVIF/WebP) |
| Video de la intro, horizontal (`intro-landscape.{av1,h264}.mp4`, 1280×720) | **≤ 1000 KB** cada formato, ≤ 3,4 s, sin audio, `faststart` |
| Video de la intro, vertical (`intro-portrait.{av1,h264}.mp4`, 540×960) | **≤ 600 KB** cada formato, ≤ 3,4 s, sin audio, `faststart` |
| Pósters de la intro (`intro-poster-*.webp`) | **≤ 5 KB** y **≤ 192×108 px** de área (ver «Video de la intro») |
| Fuentes | `woff2` variables, ≤ 2 familias; el navegador solo **descarga** el subconjunto latino (`unicode-range`). Los archivos de otros subconjuntos que publica `@fontsource-variable` pueden estar en `dist/` aunque nunca se pidan |

## Metas de Lighthouse (móvil, `pnpm lhci`)

| Categoría | Mínimo |
|---|---|
| Rendimiento | **90** |
| Accesibilidad | **95** |
| Buenas prácticas | **95** |
| SEO | **95** |

Métricas: LCP ≤ 2,5 s, CLS ≤ 0,05, TBT ≤ 200 ms (los límites `maxNumericValue` de `lighthouserc.json` incluyen el valor, O-8 de
[la verificación de la Fase 1](../reportes/verificacion/2026-12-13-fase-1.md); una prueba, `lighthouserc.test.ts`, comprueba que
coinciden con esta tabla).

**Excepción por Aurora (decisión del cliente, 2026-12-13):** las metas anteriores se exigen a la página **sin Aurora montada**
(reduced-motion, sin GPU, `saveData` o pocos núcleos). El cliente **acepta** que, con Aurora, el rendimiento o el TBT queden por
debajo de las metas. Aun así se exige: LCP ≤ 2,5 s y CLS ≤ 0,05 también con Aurora, y que Aurora nunca se monte antes de la
hidratación ni bloquee el LCP. Cualquier mejora que reduzca ese coste sin quitar Aurora es bienvenida.

**Dónde se verifica la meta de TBT (decisión de la orquestación, 2026-12-14; desviación consciente, opción (a) de P-1 de
[la verificación de la Fase 5](../reportes/verificacion/2026-12-14-fase-5.md)):** la meta de TBT (≤ 200 ms) se verifica en el caso
**sin GPU**, el del CI, es decir, con `pnpm lhci` y la configuración del repo. Con GPU, el TBT de laboratorio de Lighthouse no es
una medida fiable en este entorno (ver abajo), así que no se le exige la meta **ni tampoco la categoría Rendimiento, que pondera el
TBT** (O-2 de [la re-verificación de la Fase 5](../reportes/verificacion/2026-12-14-fase-5-2.md)); con GPU sí se exigen LCP, CLS y
las demás categorías. En la práctica no cambia la puerta, que es la configuración del repo. Se desvía de la letra anterior, que
exigía el TBT también a la página sin Aurora con GPU («pocos núcleos»). Esta decisión acota cómo se verifica una meta que forma
parte de una decisión del cliente, así que queda **pendiente de confirmación del cliente** (O-3 de la misma re-verificación).

**La puerta es `pnpm lhci` con la configuración del repo, en local y en el CI.** `lighthouserc.json` fija
`--force-prefers-no-reduced-motion --disable-gpu`: sin GPU y sin reduced-motion, como el runner del CI (Chrome headless sin GPU, que
no emula reduced-motion). En ese caso GSAP se descarga, y el fragmento de Aurora también, pero Aurora no obtiene contexto (`failIfMajorPerformanceCaveat`) y
queda el degradado, así que se mide
la página con movimiento y sin Aurora montada. Fijar los flags hace que el resultado no dependa de si el navegador headless emula
reduced-motion (Brave headless lo hacía en la Fase 4 y ya no). Los modos con GPU son **de diagnóstico, no puerta**: en la línea de
órdenes, `--collect.settings.chromeFlags="--force-prefers-no-reduced-motion"` (con GPU y movimiento: Aurora montada) o
`--collect.settings.chromeFlags="--force-prefers-reduced-motion"` (con GPU, sin GSAP ni Aurora) **sustituyen** a los flags de la
configuración. Con Aurora montada solo se exigen LCP y CLS. La configuración mide las **tres páginas** (`collect.url`:
`index.html`, `trayectoria.html` y `gestion.html`, desde el 2026-12-15) con las mismas metas, y nada más: sin esa lista,
Lighthouse CI descubre también `dist/404.html`, que es `noindex` a propósito (02) y saca 0,54 en SEO; la 404 se comprueba
con D-7 y D-8 (06), no con estas metas (Fase 6). Medido al añadir las subpáginas (Brave, sin GPU, 3 ejecuciones por página,
con el `<h1>` estático de C-1 del centinela de las páginas; 3 series): 0,99–1/1/1/1 en las dos subpáginas, LCP 0,76–0,80 s
(el elemento LCP es el `<h1>` en todas las ejecuciones), TBT 0–101 ms y CLS 0–0,0005; el inicio, sin cambios (0,98–0,99/1/1/1,
LCP 1,44–1,59 s, CLS 0,0018).

Lo que sigue es descriptivo. Son rangos aproximados de pocas series de Lighthouse móvil con Brave, no límites: la variación entre
series domina y ninguna mediana concreta se reproduce.

- **Sin GPU (la puerta):** TBT de 10–132 ms y medianas por serie de 28–113 ms en 5 series del verificador, 0 fallos.
- **Con GPU y Aurora montada** (`--force-prefers-no-reduced-motion`): rendimiento ≈ 0,75–1, TBT ≈ 0,05–1 s (una ejecución de
  1 009 ms y rendimiento 0,78 en [el centinela de la Fase 6](../reportes/centinela/2026-12-14-fase-6.md)), LCP 1,5–1,8 s y
  CLS ≤ 0,0014.
- **Con GPU y movimiento, con Aurora bloqueada** (`blockedUrlPatterns`): TBT de 8–535 ms. Medianas por serie: 10, **248** y 133 ms
  en 3 series del verificador (1 de 3 por encima de 200), 54–189 ms (mediana 82) en la del centinela y 16 y 20 ms en las 2 del
  programador. Antes de la Fase 5, 33–344 ms.
- **Con GPU y reduced-motion** (sin GSAP ni Aurora): TBT de 16–304 ms y medianas de 101, 115 y 44 ms.

Con GPU, el exceso **no viene de GSAP**. Desde la Fase 5, GSAP se pide en un momento libre y cada entrada cambia en su propia
tarea (regla 11), así que sus tareas quedan en ≈ 50–120 ms con CPU 4×. Medido con trazas (CPU 4×) en las Fases 4 y 5, el exceso viene
de:
- una **tarea de renderizado ligada a la GPU** («Unattributable» en Lighthouse, ≈ 185–497 ms simulados, poco después del FCP:
  estilo, maquetación y pintado del primer pantallazo), que aparece también sin Aurora y con reduced-motion;
- una **tarea ocasional de la aplicación en `index-*.js`** de ≈ 500 ms (hidratación o pintado), que aparece también con
  reduced-motion, sin GSAP ni Aurora.

**Las dos desaparecen sin GPU**, y por eso el caso del CI es estable. Con Aurora montada se suma la **creación de su contexto
WebGL**, el único de la página: sin estrangulamiento, 6–90 ms con la GPU ya activa y hasta ≈ 0,9 s en frío. El shader se compila
en paralelo y ya no bloquea (adaptación de Aurora en 04), aunque alguna consulta de su estado puede rozar los 50 ms. Reducir el
trabajo del hilo principal en la hidratación y el primer pintado (por ejemplo, hidratar por partes lo que queda bajo el primer
pantallazo) queda como mejora posible: opción (b) de P-1.

En local, `pnpm lhci` necesita un navegador Chromium. Si no hay Chrome instalado, se indica con la variable `CHROME_PATH`
(por ejemplo, la ruta de Brave o de Edge). En CI se usa el Chrome del runner.

## Video de la intro

Pantalla de carga del volcán (decisión del cliente, 2026-12-14; 03, «Pantalla de carga»; 02, «Video de la intro»).
Presupuestos en la tabla de arriba, comprobados por `pnpm size` (D-5) y por `pnpm video` al generarlos.

- **No es JS inicial ni se descarga sin intro.** El HTML no lleva la fuente del video (ni `<source>`, ni `src`, ni `poster`; D-7):
  la app la asigna tras hidratar, **solo** si la intro está activa y **después de que el logo (LCP) esté pintado** (primer
  pintado anotado por el script en línea, logo descargado y decodificado y un fotograma más), así que el video no compite con
  él ni retrasa el primer pintado. Si para entonces quedan menos de 0,4 s para el plazo de arranque, no se pide. Con reduced-motion, `saveData`, sin JS o en una visita repetida de la sesión no se pide ni el
  video ni el póster (el póster es un `background-image` de una capa con `display: none`). Excepción consciente a la regla 4
  (`LazyVideo`): este video no espera a acercarse a la pantalla, porque es el primer pantallazo, pero sigue sin fuente en el HTML.
- **Pesos actuales** (Fase 7): horizontal 298,8 KB (AV1) / 455,0 KB (H.264); vertical 193,2 KB (AV1) / 308,0 KB (H.264);
  pósters 0,8 (horizontal) y 1,0 KB (vertical). Cuando se pide, un móvil descarga ≈ 193 KB (vertical AV1) y Safari sin AV1,
  ≈ 308 KB; con red lenta no se pide (ver abajo).
- **Cuándo se ve el video** (Fase 7, correcciones del centinela; Brave, navegador caliente, pestaña nueva sin caché, red
  emulada por CDP, 3 cargas por caso). Plazo de arranque: 2,5 s desde el primer pintado.

  | Caso | Primer pintado (= LCP, logo) | Video pedido | Primer fotograma del video | Resultado |
  |---|---|---|---|---|
  | 1440 px, cable (5 Mb/s, 28 ms) | 0,52 s | 0,99–1,02 s | 1,18–1,21 s | Video; póster desenfocado ≈ 0,7 s |
  | 1440 px, 4G lento (1,6 Mb/s, 150 ms) | 1,32–1,37 s | 2,80–2,83 s | 3,34–3,36 s | Video; póster ≈ 2 s |
  | 375 px, CPU 4×, cable | 1,03–1,06 s | 2,00–2,02 s | 2,19–2,22 s | Video; póster ≈ 1,2 s |
  | 375 px, CPU 4×, 4G lento | 1,79–1,87 s | 3,27–3,31 s | 3,78–3,82 s | Video; póster ≈ 2 s |
  | 375 px, CPU 4×, 3G rápido (1,44 Mb/s, 563 ms) | 2,59–2,77 s | 4,24–4,36 s | 5,22–5,39 s | Casi nunca: video en 1 de 6 cargas; en el resto el plazo vence 15–100 ms antes y la intro es el póster y el desvanecimiento. En otras tandas (verificador), el primer fotograma llega pasados 2,5 s y no hay intro |
  | 375 px, CPU 4×, 3G lento (500 kb/s, 2 s) | 7,35–7,41 s | — | — | Sin intro: el primer fotograma llega pasados 2,5 s y la capa se quita antes de pintarse |

  Con el plazo anterior (1,5 s desde el script en línea), en el móvil con CPU 4× el video no llegaba nunca. En todos los casos
  el LCP es el logo, el video se pide después del primer pintado y la página termina sin `inert` ni capa.
- **LCP con la intro:** el LCP **sigue siendo el logo**. El póster no compite: Chrome cuenta una imagen ampliada por su tamaño
  intrínseco (≤ 192×108 = 20 736 px), la mitad que el logo más pequeño (≈ 39 700 px a 320 px de ancho; 57 225 px a 375 px), y
  su entropía es muy baja (≈ 1 KB a pantalla completa). En la primera versión medía 320×180 (57 600 px), más que el logo a
  375 px: se redujo para que el margen no dependa del filtro de entropía de Chrome. Se muestra con `filter: blur(12px)`, que no
  cambia su tamaño intrínseco. Los fotogramas del video (la fuente se asigna después del primer pintado) tampoco pasan a ser el
  LCP: medido en el navegador (`largest-contentful-paint`: un solo candidato, `logo-720.avif`, a 375 y a 1440 px, en las 18
  cargas de la tabla anterior) y en las ejecuciones de Lighthouse de abajo (`lcp-breakdown-insight`: `h1 > picture > img`,
  `logo-720.avif`). Si un cambio futuro lo convirtiera en el LCP, la intro no cumpliría esta página.
- **Navegador recién abierto** (C-2 del centinela y A-2 de la verificación de la Fase 7). El video se pide siempre después del
  primer pintado (C-2; 36/36 cargas en frío del verificador). Pero la **capa** sí costaba en frío; no es ruido:
  - **Medido por el verificador** con la capa `fixed`: Brave nuevo en cada carga, 6 + 6 cargas, sin solapamiento. Primer pintado
    (= LCP):
    - 1440 px: +0,38 s (medianas 1,82 frente a 1,44 s sin intro);
    - 375 px con CPU 4×: +0,12 s (1,83 frente a 1,70 s);
    - lo mismo sin video.
  - **Origen:** ≈ 0,1 s de la capa con el póster y ≈ 0,2–0,3 s de quitar el aislamiento del hero y elevar el logo sobre una capa
    fija con elementos fijos debajo (el navegador compone capas aparte). Con el navegador caliente, sin diferencia.
  - **Cumplía 05:** LCP ≤ 2,02 s y siempre el logo.
  - **Mejora:** la capa pasa a `absolute` (`100lvh`, al principio de la página; `fixed` solo al desvanecerse) y la navbar y WhatsApp no se pintan mientras
    está opaca (03). El logo sigue siendo el real, en su sitio (el mismo rectángulo en todas las cargas), y el hero sigue sin
    aislamiento durante la intro. Medido tras la mejora, con la app y el video normales y 6 + 6 cargas alternas:

    | Navegador | Viewport | Con intro (mediana) | Sin intro (mediana) | Diferencia |
    |---|---|---|---|---|
    | Frío (Brave nuevo en cada carga) | 1440 px | 1,53 s [1,39–1,66] | 1,47 s [1,33–2,11] | +0,06 s |
    | Frío (Brave nuevo en cada carga) | 375 px, CPU 4× | 1,75 s [1,73–1,79] | 1,68 s [1,67–1,82] | +0,07 s |
    | Caliente (contexto nuevo) | 1440 px | 0,16 s | 0,16 s | Ninguna |
    | Caliente (contexto nuevo) | 375 px, CPU 4× | 0,19 s | 0,19 s | Ninguna |

    LCP = logo en todas. En tandas de atribución con CSS inyectado (app bloqueada), la capa `fixed` costaba +0,25 a +0,83 s
    a 1440 px según la tanda; la `absolute` sin fijos debajo, −0,01 a +0,13 s.
  - Sigue como punto a vigilar en R-7 (dispositivos reales).
- **`pnpm lhci` con la intro activa** (la configuración del repo no emula reduced-motion y Lighthouse empieza cada ejecución con
  el almacenamiento vacío, así que **la intro se muestra en cada ejecución**: se pide `intro-portrait.av1.mp4` a ≈ 260–300 ms,
  después del primer pintado observado, ≈ 175–215 ms). Fase 7 tras los ajustes de la verificación (capa `absolute`, respaldo de
  Paint Timing), 2 series × 3 ejecuciones, `benchmarkIndex` 1 486–1 938: **0 aserciones fallidas**; rendimiento 0,99–1,
  accesibilidad, buenas prácticas y SEO 1; LCP 1 504–1 507 ms, TBT 14–94 ms (medianas 51 y 83), CLS 0,0018, Speed Index
  1,5–1,7 s; el elemento LCP es el logo (`h1 > picture > img`, `logo-720.avif`) en las 6. Diagnóstico sin intro en la misma
  sesión (`--force-prefers-reduced-motion`, con GPU): rendimiento 0,99–1, LCP 1 506–1 511 ms, TBT 31–116 ms (mediana 52),
  CLS 0,0013, 0 fallos. Las tareas largas son las mismas en los dos casos (análisis del HTML y estilo, ≈ 130–165 ms, e `index-*.js`): la
  intro no añade ninguna (el video se decodifica fuera del hilo principal y el desvanecimiento es solo `opacity`).
  El TBT varía entre series más que entre variantes (Fase 6: 3–47 ms; primera medición de la Fase 7: medianas 124 y 144 ms).
- **Destellos (WCAG 2.3.1):** analizado sobre los 99 fotogramas del derivado horizontal (64×36, luminancia relativa): la
  luminancia media sube de forma gradual de 0,047 a 0,22 y baja a ≈ 0,15–0,17 (como mucho 0,021 de un fotograma al siguiente);
  una sola transición ≥ 0,1 en toda la intro (ningún par opuesto, muy lejos de 3 destellos por segundo), y el rojo saturado
  crece de forma monótona (0 → 92 % de la pantalla en ≈ 3 s), sin parpadear.

## Reglas

1. **Prerender** de toda la página (ver [02-arquitectura.md](02-arquitectura.md#build-y-prerender-ssg)): contenido visible sin JS
   (ver la regla 7 de [04-animaciones.md](04-animaciones.md)).
2. **LCP = logo del hero**: `<picture>` con AVIF + WebP y `srcset`/`sizes`, `fetchpriority="high"`, `<link rel="preload">` con `imagesrcset`,
   y `width`/`height` declarados. Nunca usa `loading="lazy"`.
3. Imágenes del **primer pantallazo** (logo del hero, logo de la navbar): sin `loading="lazy"`, con `width`/`height`.
   **Todas las demás**: `loading="lazy"`, `decoding="async"` y `width`/`height` declarados (sin CLS).
4. **Videos** (`ui/LazyVideo`; para el video de la intro, ver «Video de la intro»): `preload="none"` y **ni póster ni fuente** en el HTML inicial (el atributo `poster` no admite carga
   diferida). Con IntersectionObserver (`rootMargin` ≥ 300 px), como `hydrateVideo` + `initDeferredMedia` de Gustavo
   (`index.html:660-716`), se asigna el póster y la fuente, pero **sin** llamar a `load()` al acercarse (en Chromium fuerza la
   petición del archivo aunque `preload` sea `none`), salvo con `autoplay`: entonces se llama a `load()` y se reproduce
   silenciado al acercarse (reproducir descarga el video de todos modos). Con `saveData` o reduced-motion, al acercarse solo se asigna el póster (una
   imagen); la fuente no se asigna sola (ni carga ni reproducción automática): el video se carga y reproduce cuando el usuario pulsa
   «Reproducir el video». Proporción reservada con `width`/`height` y `aspect-ratio`, y fondo de la paleta (sin CLS).
5. **Embeds de terceros:** **ningún iframe de terceros en el HTML inicial** (D-7).
   - YouTube: fachada de clic para cargar (`ui/EmbedFacade`); el iframe de `youtube-nocookie.com` se crea solo al hacer clic, con
     `title`, `allow` mínimo (`autoplay; encrypted-media; picture-in-picture`), `loading="lazy"` y `referrerpolicy`. La única petición
     a terceros permitida antes del clic es la miniatura de YouTube (`i.ytimg.com`), con carga diferida (o una miniatura propia).
   - Facebook: **sin SDK ni iframe**; imagen propia y enlace externo a la publicación (pestaña nueva, I-5). Desviación consciente
     respecto a Gustavo (`index.html:308-317`, iframe diferido): el plugin de Facebook pone cookies de terceros y no tiene modo sin
     cookies (ver 03, «Equivalencias»). Confirmada por el cliente el 2026-12-15.
6. **Aurora:** carga diferida y condicionada (ver [04-animaciones.md](04-animaciones.md#aurora-condiciones-de-montaje)); se pausa fuera de pantalla.
7. **Fuentes:** `font-display: swap`. La fuente de títulos se precarga si hace falta, sin provocar CLS. Hoy **no** se precarga
   ninguna: medido en la Fase 5 (Lighthouse móvil, 5 ejecuciones), precargar las dos `woff2` latinas lleva el CLS de 0,0014 a 0
   pero retrasa el LCP ≈ 75 ms (1,51 → 1,58 s), porque compiten con el logo. Tampoco se incrusta el CSS en el HTML (el aviso
   «render-blocking» de Lighthouse): medido, empeora el FCP (0,76 → 0,87 s) y el LCP (1,51 → 1,70 s). **Excepción, las
   subpáginas:** precargan el woff2 latino de **Montserrat** (no el logo, que no tienen). Su LCP es el `<h1>`, texto estático
   (Lighthouse, 6 de 6 ejecuciones), y sin la precarga se pinta con la fuente de respaldo y el cambio a Montserrat lo parte en
   otra línea y desplaza lo de debajo: `gestion.html`, CLS 0,094 sin precarga (por encima de la meta) y 0 con ella, con el mismo
   LCP (≈ 0,76 s). Precargar también Manrope solo baja el CLS de Trayectoria de 0,0005 a 0, con el mismo LCP: no compensa la
   descarga de más. Ver 02, «Páginas», y D-7.
8. Secciones bajo el primer pantallazo: **sin** `content-visibility: auto`. Gustavo lo usaba (`styles.css:434-437`), pero saca del árbol de
   accesibilidad las secciones fuera de pantalla (sus `h2` no aparecen al navegar por encabezados con un lector de pantalla), y en una
   página de este tamaño la ganancia de render no lo compensa (C-5 del centinela de la Fase 3).
9. **Nada de dependencias pesadas** sin pasar por el verificador (cualquier dependencia nueva de producción debe justificarse por peso).
10. Listeners de `scroll` y `resize` siempre `passive` y con throttle (rAF); preferir IntersectionObserver y ResizeObserver.
11. **GSAP en diferido:** no forma parte del JS inicial; se pide tras hidratar, en un momento libre (`requestIdleCallback`, ≤ 1 s),
    y solo sin reduced-motion ni `saveData`; al llegar, cada entrada cambia en su propia tarea, sin una tarea larga común
    (ver [04-animaciones.md](04-animaciones.md#carga-diferida-de-gsap)). El fragmento lleva solo lo que el sitio usa: sin
    ScrollTrigger ni Observer (≈ 35 KB gzip en vez de ≈ 52; C-5 del centinela de la Fase 6), que D-5 comprueba.
