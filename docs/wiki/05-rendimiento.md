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

Métricas: LCP < 2,5 s, CLS < 0,05, TBT < 200 ms.

**Excepción por Aurora (decisión del cliente, 2026-12-13):** las metas anteriores se exigen a la página **sin Aurora montada**
(reduced-motion, sin GPU, `saveData` o pocos núcleos), que es lo que mide `pnpm lhci` en local con Brave headless y en el CI sin GPU.
Con Aurora montada queda, en la práctica, una sola tarea larga: la creación de su contexto WebGL, el único de la página (medido sin
estrangulamiento en Brave con GPU: 6–90 ms con la GPU ya activa y hasta ≈ 0,9 s en frío). El shader se compila en paralelo y ya no
bloquea (adaptación de Aurora en 04), aunque alguna consulta de su estado puede rozar los 50 ms. Medido con Lighthouse móvil, Brave y
`--force-prefers-no-reduced-motion`, con Aurora montada: rendimiento ≈ 90–100, TBT ≈ 0,1–0,4 s, LCP 1,5 s y CLS 0,0014. Son rangos
aproximados de pocas series de 3 ejecuciones (la variación entre series es grande), no límites. El cliente **acepta** que, con Aurora, el rendimiento o el TBT queden por
debajo de las metas. Aun así se exige: LCP < 2,5 s y CLS < 0,05 también con Aurora, y que Aurora
nunca se monte antes de la hidratación ni bloquee el LCP. Cualquier mejora que reduzca ese coste sin quitar Aurora es bienvenida.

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
   petición del archivo aunque `preload` sea `none`). Con `saveData` o reduced-motion, al acercarse solo se asigna el póster (una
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
7. **Fuentes:** `font-display: swap`. La fuente de títulos se precarga si hace falta, sin provocar CLS.
8. Secciones bajo el primer pantallazo: **sin** `content-visibility: auto`. Gustavo lo usaba (`styles.css:434-437`), pero saca del árbol de
   accesibilidad las secciones fuera de pantalla (sus `h2` no aparecen al navegar por encabezados con un lector de pantalla), y en una
   página de este tamaño la ganancia de render no lo compensa (C-5 del centinela de la Fase 3).
9. **Nada de dependencias pesadas** sin pasar por el verificador (cualquier dependencia nueva de producción debe justificarse por peso).
10. Listeners de `scroll` y `resize` siempre `passive` y con throttle (rAF); preferir IntersectionObserver y ResizeObserver.
11. **GSAP en diferido:** no forma parte del JS inicial; se pide tras hidratar y solo sin reduced-motion
    (ver [04-animaciones.md](04-animaciones.md#carga-diferida-de-gsap)).
