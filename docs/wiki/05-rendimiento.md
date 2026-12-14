# 05 · Rendimiento

El rendimiento es un requisito explícito del cliente. Estos presupuestos los comprueban `pnpm size` (en cada `pnpm check` y en CI)
y `pnpm lhci` (en CI y cuando el verificador lo pida).

## Presupuestos de peso (gzip)

| Recurso | Límite |
|---|---|
| JS inicial (todo lo que carga `index.html` antes de la interacción) | **≤ 150 KB** |
| Fragmento de Aurora (carga diferida) | **≤ 12 KB** |
| CSS total | **≤ 25 KB** |
| Logo del hero `logo-480` (móviles con DPR 1) | **≤ 40 KB** |
| Logo del hero `logo-720` (móviles con DPR ≈ 1,5–2, perfil móvil de Lighthouse) | **≤ 50 KB** |
| Logo del hero `logo-960` y `logo-1440` (escritorio y pantallas densas) | **≤ 80 KB** |
| Monograma "GGR" de la navbar (`monogram-*`, AVIF/WebP) | **≤ 12 KB** cada variante |
| Cualquier otra imagen publicada | ≤ 200 KB, en AVIF/WebP. Excepciones de formato: PNG para favicons y JPEG para `og-image.jpg` (las vistas previas de WhatsApp y Facebook no admiten bien AVIF/WebP) |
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
configuración. Con Aurora montada solo se exigen LCP y CLS. La configuración mide **solo** `index.html` (`collect.url`): sin
esa lista, Lighthouse CI descubre también `dist/404.html`, que es `noindex` a propósito (02) y saca 0,54 en SEO; la 404 se comprueba
con D-7 y D-8 (06), no con estas metas (Fase 6).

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

## Reglas

1. **Prerender** de toda la página (ver [02-arquitectura.md](02-arquitectura.md#build-y-prerender-ssg)): contenido visible sin JS
   (ver la regla 7 de [04-animaciones.md](04-animaciones.md)).
2. **LCP = logo del hero**: `<picture>` con AVIF + WebP y `srcset`/`sizes`, `fetchpriority="high"`, `<link rel="preload">` con `imagesrcset`,
   y `width`/`height` declarados. Nunca usa `loading="lazy"`.
3. Imágenes del **primer pantallazo** (logo del hero, logo de la navbar): sin `loading="lazy"`, con `width`/`height`.
   **Todas las demás**: `loading="lazy"`, `decoding="async"` y `width`/`height` declarados (sin CLS).
4. **Videos** (`ui/LazyVideo`): `preload="none"` y **ni póster ni fuente** en el HTML inicial (el atributo `poster` no admite carga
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
     cookies (ver 03, «Equivalencias»).
6. **Aurora:** carga diferida y condicionada (ver [04-animaciones.md](04-animaciones.md#aurora-condiciones-de-montaje)); se pausa fuera de pantalla.
7. **Fuentes:** `font-display: swap`. La fuente de títulos se precarga si hace falta, sin provocar CLS. Hoy **no** se precarga
   ninguna: medido en la Fase 5 (Lighthouse móvil, 5 ejecuciones), precargar las dos `woff2` latinas lleva el CLS de 0,0014 a 0
   pero retrasa el LCP ≈ 75 ms (1,51 → 1,58 s), porque compiten con el logo. Tampoco se incrusta el CSS en el HTML (el aviso
   «render-blocking» de Lighthouse): medido, empeora el FCP (0,76 → 0,87 s) y el LCP (1,51 → 1,70 s).
8. Secciones bajo el primer pantallazo: **sin** `content-visibility: auto`. Gustavo lo usaba (`styles.css:434-437`), pero saca del árbol de
   accesibilidad las secciones fuera de pantalla (sus `h2` no aparecen al navegar por encabezados con un lector de pantalla), y en una
   página de este tamaño la ganancia de render no lo compensa (C-5 del centinela de la Fase 3).
9. **Nada de dependencias pesadas** sin pasar por el verificador (cualquier dependencia nueva de producción debe justificarse por peso).
10. Listeners de `scroll` y `resize` siempre `passive` y con throttle (rAF); preferir IntersectionObserver y ResizeObserver.
11. **GSAP en diferido:** no forma parte del JS inicial; se pide tras hidratar, en un momento libre (`requestIdleCallback`, ≤ 1 s),
    y solo sin reduced-motion ni `saveData`; al llegar, cada entrada cambia en su propia tarea, sin una tarea larga común
    (ver [04-animaciones.md](04-animaciones.md#carga-diferida-de-gsap)). El fragmento lleva solo lo que el sitio usa: sin
    ScrollTrigger ni Observer (≈ 35 KB gzip en vez de ≈ 52; C-5 del centinela de la Fase 6), que D-5 comprueba.
