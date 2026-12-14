# 03 · Secciones

Orden fijo de la página (una sola página, navegación por anclas):

| # | Sección | Componente | Ancla | Fondo |
|---|---|---|---|---|
| — | Enlace "Saltar al contenido" | `layout/SkipLink` | apunta a `#contenido-principal` (el `<main>`), como Gustavo (`index.html:197, 222`) | — |
| 0 | Navbar fija | `layout/Navbar` | — | Claro translúcido (`cream/85` + blur) |
| 1 | Hero | `sections/Hero` | `#inicio` | Claro + Aurora clara |
| 2 | Quién soy | `sections/QuienSoy` | `#quien-soy` | Oscuro (`ggr-950`, `surface-dark`) |
| 3 | Propuestas | `sections/Propuestas` | `#propuestas` | Claro (`cream`) |
| 4 | ¿Cómo votar? | `sections/ComoVotar` | `#como-votar` | Oscuro (`ggr-900`, `surface-dark`) |
| 5 | Sala de prensa | `sections/SalaPrensa` | `#noticias` | Claro (`cream`) |
| 6 | Footer | `layout/Footer` | — | Oscuro (`ggr-950`, `surface-dark`) |
| — | WhatsApp flotante | `layout/WhatsAppButton` | — | `gold` con glifo `ggr-950` (ver 01) |

Las anclas `#quien-soy`, `#propuestas`, `#como-votar` y `#noticias` son las mismas que en el sitio de Gustavo y **no se renombran**.
Cada sección usa `scroll-margin-top` igual a la altura de la navbar.

## Equivalencias con el sitio de Gustavo (referencia absoluta)

| Gustavo (`../paginaWebGustavo`) | Guillermo v1 |
|---|---|
| Navbar fija, logo que sube al inicio, menú móvil en overlay a pantalla completa, efecto "burst" al hacer clic (`index.html:488-524`) | Igual. Burst → **ClickSpark** `gold`. Menú móvil: overlay con blur, botón ✕, bloqueo del scroll, se cierra al navegar o con `Esc` |
| CTA de la navbar "Únete a nosotros" (voluntarios) con pulso infinito (`styles.css:300-333`) | CTA de la navbar "Escríbenos" → WhatsApp. **Sin pulso.** Como depende del número, en producción no aparece mientras sea `null` (I-14) |
| Hero con video de fondo + eslogan en imagen | Hero claro con **Aurora** + logo como `h1` + "Gobernación de Nariño 2027" (**SplitText**) + CTA principal "Conoce mis propuestas" → `#propuestas` (**ShinyText**), que siempre está disponible. Preparado para un video de fondo opcional (`content`) |
| Quién soy: título en imagen, carrusel con autoavance de 7 s, flechas, puntos, teclado, resumen en caja | Igual. Carrusel propio con scroll-snap **y botón de pausa/reproducción** (WCAG 2.2.2). Resumen con **AnimatedContent** |
| Propuestas: una imagen | Rejilla de 6 ejes (icono, título y texto) con **SpotlightCard** y entrada escalonada (**AnimatedContent**) |
| ¿Cómo votar?: tarjetón + video dentro de un marco de teléfono, cargado en diferido | Igual, con marcadores de tarjetón y video |
| Sala de prensa: carrusel de 1/2/3 tarjetas por vista con embeds de YouTube/Facebook y enlace a nota | Igual. Los embeds usan **fachada de clic para cargar** |
| Footer: marca + navegación + redes + crédito "Diseñado por: ZOKY" | Igual, alimentado desde `site.ts`. Redes con la paleta (ver 01) |
| WhatsApp flotante con etiqueta "CONTACTANOS" flotando en bucle (`styles.css:1203-1233`) | Igual, con la etiqueta "CONTÁCTANOS" (con tilde, ortografía correcta), que entra una sola vez sin flotar en bucle |
| Página de voluntarios | **Fuera de la v1** |
| SEO: meta, OG, Twitter, JSON-LD (`Organization`, `WebSite`, `WebPage`, `Person`, `ItemList` de prensa y `VideoObject`), sitemap, robots, CNAME (`index.html:5-193`) | Igual, generado desde `site.ts` y `content/`. `VideoObject` solo para los videos que existan |

## Comportamiento detallado

### Navbar
- Escritorio (> 900 px): logo a la izquierda (lleva arriba con scroll suave) y enlaces a la derecha.
- Móvil (≤ 900 px): botón hamburguesa (`aria-expanded`, `aria-controls`) → overlay a pantalla completa con los enlaces centrados.
- Al hacer scroll más de 24 px, la navbar gana sombra y opacidad. Es una transición de microinteracción (ver la regla 1 de 04).
- El logo de la navbar está en el primer pantallazo: **sin** `loading="lazy"`.

### Carrusel "Quién soy"
- Imágenes 16:9 (marcadores hasta tener fotos).
- Avanza solo cada 7 s. Se pausa con el **botón de pausa/reproducción** (siempre visible), con hover (ratón), con el foco de teclado
  (`:focus-visible`: un toque o un clic no lo dejan parado) y cuando la pestaña no está visible.
- Los cambios que hace el usuario (flechas, puntos, `←`/`→`, deslizar) se anuncian a los lectores de pantalla en una región viva
  aparte (`aria-live="polite"`, «Diapositiva N de M: rótulo», textos en `src/content/ui.ts`). El autoavance no anuncia, para no
  repetir un aviso cada 7 s (APG «Carousel»).
  Con reduced-motion no avanza solo.
- Flechas ‹ ›, puntos (`aria-current`), `←`/`→` con el carrusel enfocado.
- `aria-roledescription="carrusel"` en el contenedor y `aria-roledescription="diapositiva"` en cada slide, con su etiqueta "N de M".

### Propuestas
- 6 tarjetas: icono SVG en línea, título y texto breve. Rejilla de 1 columna en móvil, 2 en tablet y 3 en escritorio.

### ¿Cómo votar?
- Imagen del tarjetón (marcador) + teléfono con video. El `<video>` no descarga nada hasta acercarse a la pantalla
  (`preload="none"` + IntersectionObserver, como en Gustavo, `index.html:660-716`).

### Sala de prensa
- Tipos de tarjeta, todos con fecha, título y resumen:
  - `youtube`: id del video. Miniatura de `i.ytimg.com` con `loading="lazy"`; el iframe es de `youtube-nocookie.com`.
  - `facebook`: URL + **imagen propia obligatoria** (Facebook no ofrece miniatura pública).
  - `link`: URL de la nota + imagen.
- 1 tarjeta por vista en móvil, 2 en tablet y 3 en escritorio. Botones ‹ › desactivados en los extremos.
- YouTube y Facebook: miniatura + botón de play; el `<iframe>` se crea **solo** al hacer clic.
