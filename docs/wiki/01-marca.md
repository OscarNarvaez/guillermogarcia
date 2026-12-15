# 01 · Marca

## Paleta oficial

Son los **únicos colores permitidos en todo el sitio, sin excepciones** (tampoco para WhatsApp ni para las redes sociales).
Se definen **una sola vez** como tokens `@theme` en `src/index.css`, después de `--color-*: initial;`, que elimina la paleta por
defecto de Tailwind (así una clase como `bg-red-500` no genera nada). Se usan siempre a través de clases de Tailwind
(`bg-ggr-900`, `text-gold`, `bg-black/40`…) o `var(--color-…)`.

### Tokens de marca (los 5 colores del cliente)

| Token | Hex | Rol |
|---|---|---|
| `ggr-950` | `#033522` | Fondo profundo de las secciones oscuras, footer |
| `ggr-900` | `#064729` | Verde institucional: títulos sobre claro, superficies, `theme-color`, anillo de foco sobre claro |
| `gold` | `#febc04` | Acento: CTA de la navbar (WhatsApp), brillo del CTA del hero, subrayados, botón flotante de WhatsApp, ClickSpark, anillo de foco sobre oscuro |
| `sea` | `#03789b` | Secundario: enlaces y detalles **sobre fondos claros** |
| `field` | `#51861e` | Terciario **decorativo** (bordes, iconos, fondos de tarjetas) |

### Tokens neutros

| Token | Hex | Rol |
|---|---|---|
| `cream` | `#F7F8F3` | Fondo de las secciones claras, hero y navbar |
| `white` | `#FFFFFF` | Texto sobre oscuro, tarjetas |
| `black` | `#000000` | **Solo con transparencia** (entre `black/5` y `black/80`; por ejemplo, `black/25` para sombras y `black/75` para la etiqueta de WhatsApp) para sombras y superposiciones. Nunca opaco |

No se introduce ningún otro tono. Las transparencias se obtienen con el modificador de opacidad de Tailwind sobre estos tokens.

**Código TypeScript que necesita colores en texto** (por ejemplo, las props `colorStops` de Aurora para WebGL): los importa de
`src/lib/palette.ts`, que exporta los mismos hex que `@theme`. Un test garantiza que coinciden. Es el único archivo `.ts`/`.tsx`
de la aplicación con hex permitido. Hay dos excepciones más:
- los archivos de `src/components/reactbits/`, cuyos valores por defecto no se usan, porque los componentes de React Bits **siempre** reciben los colores de la paleta por props;
- las pruebas de `src/__tests__/`, que pueden contener hex **solo de la paleta**, como valores esperados de T-2.

**Contenido multimedia (fotos y videos):** sus colores son **contenido**, como los de una foto, y no cuentan para la paleta ni
para G-2: por ejemplo, el cielo morado y la lava roja y naranja del video de la intro del volcán (03, «Pantalla de carga»), o
los colores de las fotos de la Sala de prensa. Lo que se **pinta en CSS** alrededor de ellos (capas, fondos de espera, botones,
degradados, velos, sombras, anillos de foco) sí usa **solo** la paleta: el fondo de la capa de la intro, mientras llega su póster,
es `ggr-950`, y su botón «Saltar» es `ggr-950` con texto blanco (13,7:1) y anillo `focus-dual`, porque pasa sobre un video de
colores variables.

Dentro de `src/index.css`, los hex solo pueden aparecer en el bloque `@theme`. Fuera de `src/`, `index.html` (`theme-color`) y `scripts/`
(fondos de la imagen OG y de los favicons) solo pueden usar hex de la paleta. T-2 lo comprueba.

### Contrastes (WCAG AA)

| Combinación | Razón | Uso permitido |
|---|---|---|
| Blanco sobre `ggr-950` / `ggr-900` | 13,7 / 10,8 | Cualquier texto |
| `gold` sobre `ggr-950` / `ggr-900` | 8,1 / ≈ 6,4 (6,39) | Cualquier texto |
| `ggr-900` / `ggr-950` sobre `cream` o blanco | ≥ 10,1 | Cualquier texto |
| `ggr-950` sobre `gold` | 8,1 | Texto e iconos de CTA y del botón de WhatsApp |
| `sea` sobre `cream` o blanco | 4,7 / 5,0 | Enlaces y texto ≥ 16 px |
| `sea` sobre `ggr-950` / `ggr-900` | 2,7 / 2,1 | **Prohibido para texto** |
| `field` sobre blanco o `cream` | 4,4 / 4,1 | **Solo** texto grande (≥ 24 px, o ≥ 18,66 px en negrita) o decoración |
| `gold` sobre blanco o `cream` | 1,7 / 1,6 | **Prohibido para texto y para anillos de foco** |

### Foco visible (WCAG 2.4.7 y 1.4.11)

- **Sobre fondos claros** (`cream`, blanco): anillo `ggr-900` (10:1), 2 px y con `outline-offset` de 2–3 px.
- **Sobre fondos oscuros** (`ggr-950`, `ggr-900`): anillo `gold` (≈ 6,4:1 como mínimo, 6,39 sobre `ggr-900`).
- **Elementos fijos que pasan por encima de fondos claros y oscuros** (botón flotante de WhatsApp y cualquier otro elemento
  `position: fixed` fuera de la navbar): **anillo doble**, con la clase `focus-dual`:
  `outline: 2px solid ggr-950; outline-offset: 0; box-shadow: 0 0 0 4px white, <sombra propia del elemento>`. El halo se
  **combina** con la sombra del elemento, no la reemplaza. Para eso, la sombra de un elemento `focus-dual` se declara en la variable CSS
  `--elevation` y **nunca** con utilidades `shadow-*` ni `ring-*` de Tailwind, que la capa `utilities` antepondría al halo y lo borrarían.
  Sobre oscuro, el halo blanco da ≥ 10,8:1. Sobre claro, la banda `ggr-950` da 8,1:1 frente al botón `gold` y 13,7:1 frente al halo blanco.
- Se implementa con `:focus-visible`: el valor por defecto es `ggr-900`, las superficies oscuras llevan la clase `surface-dark`
  (que cambia el anillo a `gold`) y los elementos fijos llevan `focus-dual`.

## Tipografía

Fuentes alojadas en el propio sitio con `@fontsource-variable` (sin Google Fonts); el navegador solo descarga el subconjunto latino (ver 05).

| Uso | Familia | Token | Pesos |
|---|---|---|---|
| Títulos, navegación, botones | **Montserrat Variable** (se parece a las letras del logo) | `--font-display` | 600–800 |
| Texto corrido | **Manrope Variable** | `--font-sans` | 400–700 |

Los títulos van en mayúsculas con `letter-spacing` leve, igual que el estilo de Gustavo.

## Logo

- El original es `assets-src/brand/guillermoGarciaRealpeE.png` (1443×774, fondo transparente). **No se edita ni se borra.**
- Los derivados (AVIF/WebP en varios anchos, favicons, imagen OG) **solo** se generan con `pnpm images`
  (`scripts/optimize-images.mjs`) en `public/img/brand/`.
- El logo tiene letras verde oscuro, así que **siempre va sobre un fondo claro** (`cream` o blanco). Nunca sobre `ggr-950` o `ggr-900`.
  Por eso el hero y la navbar son claros, y la Aurora del hero se configura clara detrás del logo (ver 04).
  **Única excepción, por decisión del cliente (2026-12-14):** durante la intro del volcán (decorativa; como mucho ≈ 7,1 s desde el primer pintado: tope de 6,2 s más el desvanecimiento de 0,9 s, 03), el logo del hero
  se ve sobre el video (cielo morado y lava) y, los milisegundos que tarda en llegar el póster, sobre el fondo de espera `ggr-950`, como en su demo; al terminar queda sobre el hero claro de siempre. No se recolorea ni
  se mueve.
- No se recolorea, no se deforma (siempre `aspect-ratio` 1443/774) y no se recorta, salvo el monograma "GGR"
  (letras + paisaje, sin el texto inferior) para los favicons grandes (≥ 180 px) y para la navbar, que genera el script.
  Los **favicons pequeños** (`favicon-32` y cualquiera ≤ 48 px) usan **solo la primera "G"** del monograma, centrada sobre `cream`,
  porque a ese tamaño el monograma completo es ilegible (decisión del cliente). En la navbar se usa el
  **monograma sobre fondo transparente** (`monogram-*`), no el logo completo: es más ligero y legible a ese tamaño, y el nombre completo ya está en el hero.

## WhatsApp y redes sociales

Se representan **con la paleta**, no con los colores corporativos de cada plataforma (decisión que se desvía del sitio de Gustavo
para mantener la marca coherente y el contraste correcto):

- **Botón flotante de WhatsApp:** fondo `gold` y glifo `ggr-950` (8,1:1), con sombra `black/25`. Su etiqueta "CONTÁCTANOS" va en
  `white` sobre `black/75`, como en Gustavo (`styles.css:1208-1209`), y da ≥ 10,4:1 sobre cualquier fondo del sitio.
- **Redes en el footer** (sobre `ggr-950`): glifo y texto blancos; en hover y en foco, borde y glifo `gold`.

## Overlay del menú móvil

Oscuro translúcido como en Gustavo (`styles.css:1290-1291`), con la paleta: `ggr-950/90` + `backdrop-blur`, enlaces en `white`
y la clase `surface-dark` (el anillo de foco pasa a `gold`).

## Tono de voz

Cercano, firme y territorial: Nariño, sus municipios, la costa y la sierra. Frases cortas y en segunda persona del plural ("construyamos").
Mientras no haya textos reales, se usa **Lorem ipsum** (decisión del cliente).
