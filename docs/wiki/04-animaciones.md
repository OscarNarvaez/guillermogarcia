# 04 · Animaciones

Objetivo del cliente: **profesional y minimalista, nunca exagerado, siempre con el mejor rendimiento.**
Fuente obligatoria de los componentes animados: **React Bits** (<https://reactbits.dev>), variante **TS-TW**.

## Lista cerrada de componentes permitidos

| Componente | Dependencias | Dónde se usa | Parámetros obligatorios / máximos |
|---|---|---|---|
| **Aurora** | ninguna (WebGL2) | Fondo del hero | `colorStops` de `src/lib/palette.ts`; `amplitude` ≤ 1; `speed` ≤ 0,6; configuración **clara** detrás del logo (props de modo claro y opacidad del componente); carga diferida (ver abajo) |
| **SplitText** | `gsap`, `@gsap/react` | Subtítulo del hero ("Gobernación de Nariño 2027") y rótulo de la cabecera de las subpáginas (`ui/PageHeader`, encima del `<h1>`, que es estático: regla 6) | Una vez. **Total = `duration` (s) + (n − 1) · `delay` (ms) / 1000 ≤ 0,8 s**, donde n = número de unidades animadas (caracteres, palabras o líneas, según `splitType`). Ojo: en React Bits, `duration` va en segundos y `delay` en milisegundos por unidad. Desplazamiento ≤ 40 px |
| **AnimatedContent** | `gsap` | Entrada de bloques y tarjetas al aparecer en pantalla (también los botones de «Quién soy», los hitos de la línea de tiempo, las causas y las cifras de las subpáginas) | Una vez; `duration` ≤ 0,8 s; `distance` ≤ 40; escalonado ≤ 0,1 s |
| **ShinyText** | ninguna | Texto del CTA principal del hero, sobre un botón de fondo `ggr-900` | `speed` ≥ 4 (segundos por barrido); `color` = `white` y `shineColor` = `gold`, para que el texto nunca baje de 6,39:1 sobre `ggr-900` en ningún punto del barrido. Prohibido usar sus colores por defecto (el `#ffffff` sobre `gold` da 1,7:1) |
| **SpotlightCard** | ninguna | Tarjetas de propuestas y de las causas de Trayectoria | Color del haz de luz (`spotlightColor`): `gold` o `white` a ≤ 25 % de opacidad; superficies (fondo y borde) **siempre** sobrescritas con la paleta |
| **ClickSpark** | ninguna | Clics en la navbar (reemplaza el "burst" de Gustavo) | `sparkColor` = `gold`; `sparkCount` ≤ 10 |

Los **valores por defecto** de React Bits suelen superar estos máximos (por ejemplo, SplitText usa `duration` 1,25 s,
AnimatedContent `distance` 100 y ShinyText `speed` 2). Por eso **todas** las props limitadas se pasan de forma explícita.

### Carga diferida de GSAP

SplitText y AnimatedContent son los únicos que dependen de `gsap` (≈ 35 KB gzip el fragmento `motion-components-*.js`, sin
ScrollTrigger). No van en el JS inicial: se piden con
`import()` (`src/components/ui/motion-components.ts`) **después de hidratar**, en el **primer momento libre** (`requestIdleCallback`
con un plazo máximo de 1 s, `MOTION_IDLE_TIMEOUT_MS`), y **solo sin** `prefers-reduced-motion: reduce` **ni** `saveData`
(`src/hooks/useMotion.ts`). Los envoltorios `Reveal` (AnimatedContent) y `RevealText` (SplitText) de `src/components/ui/Reveal.tsx`
renderizan, mientras tanto, el mismo contenido con `data-anim-pending` (regla 7): el HTML prerenderizado y el primer render del cliente
son idénticos (I-12). Con reduced-motion o `saveData`, GSAP no se descarga y el contenido se muestra sin animación; si la carga falla,
también, y si no termina en **2,5 s** (`MOTION_LOAD_TIMEOUT_MS`) contados desde que se decide cargar (tras hidratar, no desde la
petición: la espera del momento libre entra en el plazo), igual: la red de seguridad de 4 s de `index.html` ya no cubre este fragmento,
porque la hidratación ha empezado. Una vez mostrado así, el contenido no se vuelve a ocultar ni a animar aunque GSAP llegue después:
el subtítulo del hero, la primera entrada y visible al cargar, se ve sin parpadeo en cualquier caso.
Para no crear tareas largas (TBT), cuando GSAP llega **cada entrada pasa a su componente animado en su propia tarea** (`setTimeout`),
en el orden en que se montaron (el subtítulo del hero, primero), y no todas a la vez en la tarea que evalúa el módulo.
Ni SplitText ni AnimatedContent registran ScrollTrigger al cargarse (al registrarse arranca un bucle `requestAnimationFrame`
perpetuo): las entradas `once` usan IntersectionObserver (ver la tabla de adaptaciones). Tampoco lo **importan** de forma
estática: solo lo piden con `import()` las ramas que lo usan (SplitText con `trigger` distinto de `'load'`; AnimatedContent con
`scrub` u `once={false}`), que el sitio no usa. Así ScrollTrigger y Observer (≈ 18 KB gzip) van en su propio fragmento, que el
sitio nunca pide, y no en el de GSAP (C-5 del centinela de la Fase 6; `pnpm size` lo comprueba, D-5).
Los parámetros limitados de todos los componentes animados están en `src/lib/animation.ts`.
`RevealText` anuncia el texto una sola vez, en un `<p class="sr-only">`, y deja la copia que parte SplitText dentro de un contenedor
`aria-hidden`: GSAP pone `aria-label` en el elemento partido, y `aria-label` está prohibido en un `<p>` sin rol (axe `aria-prohibited-attr`).

**Cualquier otro componente de React Bits, o cualquier otra librería de animación (`motion`, `framer-motion`, `three`, `ogl`, `lottie`…),
requiere modificar esta página con aprobación del verificador.** GSAP es la única librería de animación; los plugins se importan
solo cuando un componente de la lista los necesita.

## Reglas de movimiento

1. **Animaciones de entrada y continuas:** solo `transform`, `opacity` y `filter`.
   **Microinteracciones** (hover, foco, estado activo, navbar al hacer scroll; ≤ 250 ms): además, `color`, `background-color`,
   `border-color` y `box-shadow`. **Nunca** se animan propiedades de layout (`width`, `height`, `top`, `left`, `margin`, `padding`…).
   El **anillo de foco no se anima** (aparece ya con su color de 01): los componentes usan la utilidad `transition-ui` de
   `src/index.css` (color, fondo, borde, subrayado, `fill` y `stroke`) y nunca `transition-colors`, `transition-all` ni la clase
   `transition` sola, que incluyen `outline-color`, ni `transition-[…]` con `outline`. En un elemento `focus-dual`, el halo blanco
   es una sombra y forma parte del anillo: ese elemento **no** anima `box-shadow` (el botón de WhatsApp solo anima `translate`). Lo
   comprueba `rules.test.ts`.
2. Las entradas ocurren **una sola vez** por elemento (`once`), al entrar en pantalla.
3. Nada de animaciones infinitas que llamen la atención (pulsos, rebotes, flotación). Única excepción: el barrido lento de ShinyText y la propia Aurora.
4. Duraciones: micro-interacciones de 150–250 ms; entradas ≤ 800 ms. Curvas `power2/power3.out` o `ease-out`.
5. **`prefers-reduced-motion: reduce` siempre se respeta:**
   - Aurora no se monta (queda el degradado estático).
   - Las entradas (SplitText, AnimatedContent) se muestran directamente en su estado final.
   - El carrusel no avanza solo.
   - ShinyText y ClickSpark reciben `disabled`.
   - El scroll suave se desactiva.
   - Existe además una regla CSS global de respaldo, como en Gustavo (`styles.css:1500-1509`).
6. **El elemento LCP nunca empieza oculto ni animado** (el logo del hero en el inicio; el `<h1>` de texto en las subpáginas, que
   tampoco lleva SplitText: la entrada de su cabecera es la del rótulo). Las entradas solo se aplican a elementos secundarios.
7. **Nada oculto sin JS:** el HTML prerenderizado no puede llevar contenido con `opacity: 0`, `visibility: hidden` ni la clase `invisible`
   como estado inicial. El estado oculto previo a una entrada se marca con el atributo `data-anim-pending`, que el CSS solo oculta
   bajo `.js` y sin `data-js-late` (ver [02-arquitectura.md](02-arquitectura.md#contenido-visible-sin-js)): si la app arranca
   después de la red de seguridad de 4 s, vuelve a poner `js` para que reaparezcan los controles, pero el contenido ya visible no
   se oculta de nuevo y las entradas quedan sin animación. Otro estado oculto del HTML inicial
   es `data-requires-js`, y solo para **controles** que no funcionan sin JS (flechas, pausa, puntos, «Reproducir» y la hamburguesa
   del menú móvil), nunca para
   contenido; se ocultan solo **sin** la clase `js` (02, D-7). El último es `data-tab-inactive`, solo para los paneles inactivos de
   las pestañas de Leyes y gestiones, con la misma regla que `data-anim-pending` (`.js:not([data-js-late])`): sin JS se ven los tres
   grupos (02, «Contenido visible sin JS»). El componente quita el atributo cuando empieza su animación,
   y **de inmediato** si hay `prefers-reduced-motion: reduce`. El HTML estático lo comprueba **D-7** y la retirada con reduced-motion,
   **T-11** (ver 06). Los elementos ocultos por **estado de interfaz** (overlay del menú cerrado, diapositivas inactivas, contenido
   de pestañas) usan el atributo `hidden`, `inert` o no se renderizan; nunca la clase `invisible`.

## Excepción: pantalla de carga (intro del volcán)

Decisión del cliente (2026-12-14, Fase 7; comportamiento en [03-secciones.md](03-secciones.md#pantalla-de-carga-intro-del-volcán)).
Es la **única** excepción a las reglas 3 y 4 (duraciones ≤ 800 ms) y al «nunca exagerado»: un **video a pantalla completa**
de 3,3 s, un fundido de entrada del video de 250 ms y un desvanecimiento de 0,9 s. No es un componente de React Bits ni usa
ninguna librería de animación (I-10 no cambia): es un `<video>`, una transición CSS de `opacity` y una animación CSS de
`opacity` (`@keyframes intro-out` de `src/index.css`). Condiciones, todas obligatorias:

1. **Una vez por sesión** (`sessionStorage`), decidida antes del primer pintado por el script en línea de `index.html`.
2. **Nunca** con `prefers-reduced-motion: reduce` (regla 5), con `saveData`, sin JS, con un ancla en la URL ni con la pestaña
   oculta; y se retira, con el mismo desvanecimiento, si el video no se reproduce a 2,5 s del **primer pintado** (no se pide si
   ya no da tiempo: menos de 0,4 s de margen).
3. **Duración acotada** por plazo de arranque + video + desvanecimiento: como mucho 2,5 s de espera con el póster desenfocado,
   3,3 s de video (≤ 3,4 s, D-5) y 0,9 s de desvanecimiento; tope de 6,2 s visible desde el primer pintado. Puede pasar de 5 s:
   WCAG 2.2.2 se cumple con el mecanismo para detenerla (condición 4), visible y disponible desde el primer fotograma.
4. **Siempre se puede saltar:** botón visible «Saltar» (foco `focus-dual`, 01) y cualquier tecla, clic, rueda, gesto o
   desplazamiento. La tecla solo salta la intro: las que desplazan (Espacio, flechas, Re Pág/Av Pág, Inicio/Fin) no mueven la
   página; Tab lleva al SkipLink.
5. **Regla 6:** el logo del hero (LCP) no empieza oculto ni se anima: se ve por encima de la capa desde el primer pintado, en su
   posición, y no se mueve al terminar. Ninguna otra entrada cambia. La navbar y WhatsApp, tapados por la capa, no se pintan
   mientras está opaca y aparecen al empezar el desvanecimiento, debajo de ella: no es una animación de entrada.
6. **Regla 7:** la capa está en el HTML pero solo se muestra con la clase `intro`; sin JS no hay intro y no se oculta contenido.
   Su estado oculto (`display: none` sin la clase) es el contrario de los de la regla 7: tapa la página **solo con JS**, y la red
   de seguridad del script en línea la retira siempre (D-7 lo comprueba: capa sin contenido y video sin fuente).
7. **Regla 1:** el fundido del video y el desvanecimiento solo animan `opacity`, y la capa deja de recibir el puntero al
   empezar. El póster lleva un `filter: blur()` y un `transform: scale()` **estáticos** (no se animan). Nada infinito (regla 3).
8. **Sin destellos** (WCAG 2.3.1): el video es un paso gradual del morado al rojo en ≈ 3 s, sin alternancias de luminancia ni
   de rojo saturado; el desvanecimiento es una sola transición del rojo a la página. Medido sobre los fotogramas del derivado
   (ver 05, «Video de la intro»).
9. **Mientras dura**, el resto de la página es `inert` y Aurora espera a que termine para montarse.

## Aurora: condiciones de montaje

Se monta con `React.lazy` dentro de `requestIdleCallback` (o `setTimeout` como respaldo) **solo si se cumplen todas estas condiciones**:

- el navegador soporta WebGL2 **acelerado por hardware**. El montaje solo comprueba que exista `WebGL2RenderingContext` (sin crear un
  contexto de prueba: el primer contexto WebGL de la página es caro y Aurora tendría que crear después el suyo). Aurora pide su **único**
  contexto con `failIfMajorPerformanceCaveat: true`: si el navegador solo puede renderizar por software (sin GPU o con la GPU
  desactivada), lo niega, el canvas queda vacío y se sigue viendo el degradado;
- no hay `prefers-reduced-motion: reduce`;
- no está activo `navigator.connection.saveData` (se lee siempre con `prefersSaveData()` de `src/lib/save-data.ts`, el mismo
  que usan la carga de GSAP y los videos, para que las tres decisiones no diverjan; C-9 del centinela de la Fase 6);
- `navigator.hardwareConcurrency` es mayor que 4 (o no se conoce).

Además, si la pantalla de carga (intro del volcán) está en pantalla, el montaje espera a que termine (`onIntroGone` de
`src/lib/intro.ts`): el contexto WebGL no compite con el video.

Si alguna falla, se queda el **degradado CSS estático** con los colores de la paleta, que también es lo que se ve antes de montarla.
También si el fragmento `Aurora-*.js` no carga (red, bloqueador o un despliegue nuevo que borró el hash que pide un `index-*.js` en
caché) o si Aurora falla al montarse: el `import()` tiene `catch` y Aurora va dentro de un límite de errores propio
(`ui/AuroraBackdrop.tsx`), así que el resto de la página nunca se desmonta.
El canvas tiene `aria-hidden="true"` y `pointer-events: none`.

## Componentes de React Bits en el repo

- Viven en `src/components/reactbits/<Nombre>.tsx`, instalados con
  `pnpm dlx shadcn@latest add @react-bits/<Nombre>-TS-TW` (registro en `components.json`). Si eso falla, se instalan con jsrepo
  o copiando el código del registro `https://reactbits.dev/r/<Nombre>-TS-TW.json`.
- **No se editan** salvo adaptaciones necesarias (tipos, SSR, reduced-motion, visibilidad sin JS). Cada adaptación se anota
  en un comentario `// ADAPTACIÓN GGR: …` dentro del archivo **y** en la tabla siguiente.
- Sus colores por defecto no se usan: siempre se pasan los de la paleta por props.

| Componente | Adaptación | Motivo | Estado |
|---|---|---|---|
| SplitText | Sustituir el `visibility: hidden` inicial por `data-anim-pending` y quitarlo al iniciar la animación. Además, con reduced-motion se retira **antes** de esperar a las fuentes (`document.fonts`), no después | Regla 7 (el subtítulo del hero no puede salir oculto sin JS) y regla 5 ("de inmediato") | Hecha (Fase 2): 2 marcas `// ADAPTACIÓN GGR:`; T-11 y `reactbits-ssr.test.tsx` |
| AnimatedContent | Sustituir la clase `invisible` inicial por `data-anim-pending` y quitarlo al iniciar la animación (donde el original hacía `gsap.set(el, { visibility: 'visible' })`, justo antes de que GSAP aplique el estado inicial) y, con reduced-motion, de inmediato | Regla 7 y regla 1 de 05 | Hecha (Fase 2): 2 marcas `// ADAPTACIÓN GGR:`; T-11 y `reactbits-ssr.test.tsx` |
| AnimatedContent | ScrollTrigger ya no se registra al importar el módulo (al registrarse arranca un bucle `requestAnimationFrame` perpetuo, `_rafBugFix`, aunque no haya disparadores). Las entradas `once` sin `scrub` usan un IntersectionObserver equivalente (`rootMargin` inferior de −`threshold`·100 %; también se reproducen si el bloque ya quedó por encima de la vista) que se desconecta al dispararse; ScrollTrigger solo se registra con `scrub` o `once={false}` | Regla 10 de 05 (preferir IntersectionObserver) y «mejor rendimiento» (C-8 del centinela de la Fase 3) | Hecha (Fase 3): 2 marcas `// ADAPTACIÓN GGR:` más (4 en total); `scroll-trigger.test.tsx` y comprobación en el navegador (0 llamadas a rAF de `motion-components` con la página quieta) |
| SplitText | ScrollTrigger solo se registra si `trigger` no es `'load'` (el sitio usa `'load'`), por el mismo bucle perpetuo | Igual que la fila anterior (C-8) | Hecha (Fase 3): 1 marca `// ADAPTACIÓN GGR:` más (3 en total); `scroll-trigger.test.tsx` |
| SplitText | ScrollTrigger ya no se importa de forma estática (solo su tipo): con `trigger` distinto de `'load'`, el efecto lo pide con `import()` y parte el texto cuando llega (se repite con el estado `scrollTriggerLoaded`; mientras tanto, `data-anim-pending`); si no llega, el texto se muestra sin animación. La limpieza usa la referencia cargada. Con `trigger="load"` (el sitio) no cambia nada: ni petición ni animación distinta | C-5 del centinela de la Fase 6: ScrollTrigger y Observer (≈ 18 KB gzip) viajaban en el fragmento de GSAP sin usarse (51,5 → 34,7 KB gzip) | Hecha (Fase 6): 2 marcas `// ADAPTACIÓN GGR:` más (5 en total); `scroll-trigger.test.tsx`, D-5 de `pnpm size` y comprobación en el navegador (subtítulo animado igual que antes y 0 peticiones de `ScrollTrigger-*.js`) |
| AnimatedContent | ScrollTrigger tampoco se importa de forma estática: con `scrub` u `once={false}`, se pide con `import()` y se crea dentro del mismo `gsap.context` (`ctx.add`, así `ctx.revert()` lo deshace); si el componente se desmonta antes, no se crea, y si el fragmento no carga, la entrada se muestra terminada (`tl.progress(1)`) | Igual que la fila anterior (C-5 de la Fase 6) | Hecha (Fase 6): 2 marcas `// ADAPTACIÓN GGR:` más (6 en total); `scroll-trigger.test.tsx` y D-5 |
| ShinyText, ClickSpark | Ninguna: la versión actual del registro (TS-TW) ya acepta `disabled` (regla 5), y los dos solo tocan `window`/`document` dentro de efectos (seguros en SSR) | — | No requiere adaptación (Fase 2). ClickSpark lo recibe en la navbar; ShinyText, en la Fase 3 |
| Aurora | (1) Su contexto WebGL2 se pide con `failIfMajorPerformanceCaveat: true`: es el único de la página (el montaje ya no crea uno de prueba). (2) La compilación y el enlazado del shader no bloquean: sin consultar `COMPILE_STATUS`/`LINK_STATUS` al pedirlos; con `KHR_parallel_shader_compile` se espera en rAF a `COMPLETION_STATUS_KHR` y solo entonces se consulta `LINK_STATUS` y se empieza a dibujar (sin la extensión, como el original). (3) Si se desmonta antes, libera el programa y los shaders. El montaje diferido y condicionado lo hacen `ui/AuroraBackdrop.tsx` y `hooks/useAuroraMount.ts` | Excepción por Aurora de 05 («cualquier mejora que reduzca ese coste»): el contexto de prueba (0,24–0,9 s) y el enlazado síncrono (0,2–0,25 s) eran dos tareas largas (C-2 del centinela de la Fase 3) | Hecha (Fase 3): 5 marcas `// ADAPTACIÓN GGR:`; `aurora-webgl.test.tsx` |
| SpotlightCard | Sus 3 capas decorativas (haz de luz) usaban la clase `opacity-0` en reposo, que D-7 prohíbe. Se sustituye por el atributo `data-spotlight-idle`, al que `src/index.css` da `opacity: 0`; el componente pone su opacidad en línea al moverse el haz. Las capas siguen con `aria-hidden` | D-7 (las capas son decorativas y vacías, no contenido) | Hecha (Fase 3): 1 marca `// ADAPTACIÓN GGR:`; `reactbits-ssr.test.tsx` y `sections.test.tsx` |
