# 04 · Animaciones

Objetivo del cliente: **profesional y minimalista, nunca exagerado, siempre con el mejor rendimiento.**
Fuente obligatoria de los componentes animados: **React Bits** (<https://reactbits.dev>), variante **TS-TW**.

## Lista cerrada de componentes permitidos

| Componente | Dependencias | Dónde se usa | Parámetros obligatorios / máximos |
|---|---|---|---|
| **Aurora** | ninguna (WebGL2) | Fondo del hero | `colorStops` de `src/lib/palette.ts`; `amplitude` ≤ 1; `speed` ≤ 0,6; configuración **clara** detrás del logo (props de modo claro y opacidad del componente); carga diferida (ver abajo) |
| **SplitText** | `gsap`, `@gsap/react` | Subtítulo del hero ("Gobernación de Nariño 2027") | Una vez. **Total = `duration` (s) + (n − 1) · `delay` (ms) / 1000 ≤ 0,8 s**, donde n = número de unidades animadas (caracteres, palabras o líneas, según `splitType`). Ojo: en React Bits, `duration` va en segundos y `delay` en milisegundos por unidad. Desplazamiento ≤ 40 px |
| **AnimatedContent** | `gsap` | Entrada de bloques y tarjetas al aparecer en pantalla | Una vez; `duration` ≤ 0,8 s; `distance` ≤ 40; escalonado ≤ 0,1 s |
| **ShinyText** | ninguna | Texto del CTA principal del hero, sobre un botón de fondo `ggr-900` | `speed` ≥ 4 (segundos por barrido); `color` = `white` y `shineColor` = `gold`, para que el texto nunca baje de 6,39:1 sobre `ggr-900` en ningún punto del barrido. Prohibido usar sus colores por defecto (el `#ffffff` sobre `gold` da 1,7:1) |
| **SpotlightCard** | ninguna | Tarjetas de propuestas | Color del haz de luz (`spotlightColor`): `gold` o `white` a ≤ 25 % de opacidad; superficies (fondo y borde) **siempre** sobrescritas con la paleta |
| **ClickSpark** | ninguna | Clics en la navbar (reemplaza el "burst" de Gustavo) | `sparkColor` = `gold`; `sparkCount` ≤ 10 |

Los **valores por defecto** de React Bits suelen superar estos máximos (por ejemplo, SplitText usa `duration` 1,25 s,
AnimatedContent `distance` 100 y ShinyText `speed` 2). Por eso **todas** las props limitadas se pasan de forma explícita.

**Cualquier otro componente de React Bits, o cualquier otra librería de animación (`motion`, `framer-motion`, `three`, `ogl`, `lottie`…),
requiere modificar esta página con aprobación del verificador.** GSAP es la única librería de animación; los plugins se importan
solo cuando un componente de la lista los necesita.

## Reglas de movimiento

1. **Animaciones de entrada y continuas:** solo `transform`, `opacity` y `filter`.
   **Microinteracciones** (hover, foco, estado activo, navbar al hacer scroll; ≤ 250 ms): además, `color`, `background-color`,
   `border-color` y `box-shadow`. **Nunca** se animan propiedades de layout (`width`, `height`, `top`, `left`, `margin`, `padding`…).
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
6. **El elemento LCP (logo del hero) nunca empieza oculto ni animado.** Las entradas solo se aplican a elementos secundarios.
7. **Nada oculto sin JS:** el HTML prerenderizado no puede llevar contenido con `opacity: 0`, `visibility: hidden` ni la clase `invisible`
   como estado inicial. El estado oculto previo a una entrada se marca con el atributo `data-anim-pending`, que el CSS solo oculta
   bajo `.js` (ver [02-arquitectura.md](02-arquitectura.md#contenido-visible-sin-js)). El componente quita el atributo cuando empieza su animación,
   y **de inmediato** si hay `prefers-reduced-motion: reduce`. El HTML estático lo comprueba **D-7** y la retirada con reduced-motion,
   **T-11** (ver 06). Los elementos ocultos por **estado de interfaz** (overlay del menú cerrado, diapositivas inactivas, contenido
   de pestañas) usan el atributo `hidden`, `inert` o no se renderizan; nunca la clase `invisible`.

## Aurora: condiciones de montaje

Se monta con `React.lazy` dentro de `requestIdleCallback` (o `setTimeout` como respaldo) **solo si se cumplen todas estas condiciones**:

- el navegador soporta WebGL2;
- no hay `prefers-reduced-motion: reduce`;
- no está activo `navigator.connection.saveData`;
- `navigator.hardwareConcurrency` es mayor que 4 (o no se conoce).

Si alguna falla, se queda el **degradado CSS estático** con los colores de la paleta, que también es lo que se ve antes de montarla.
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
| ShinyText, ClickSpark | Ninguna: la versión actual del registro (TS-TW) ya acepta `disabled` (regla 5), y los dos solo tocan `window`/`document` dentro de efectos (seguros en SSR) | — | No requiere adaptación (Fase 2). ClickSpark lo recibe en la navbar; ShinyText, en la Fase 3 |
| Aurora | Ninguna por ahora: solo usa el DOM dentro de efectos | — | Sin adaptación (Fase 2). El montaje diferido y condicionado es del componente que la carga (Fase 3) |
| SpotlightCard | Sus 3 capas decorativas (haz de luz) usan la clase `opacity-0` en reposo, que D-7 prohíbe. Se sustituye por un estado de opacidad que no use esa clase (por ejemplo, `opacity` controlada por una variable CSS o el atributo `data-spotlight-idle`), con `aria-hidden` en esas capas | D-7 (las capas son decorativas y vacías, no contenido) | Pendiente (Fase 3) |
