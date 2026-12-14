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
`html` usa `scroll-padding-top` igual a la altura de la navbar (`--spacing(18)`, como su `h-18`; las dos en rem, así que crecen
juntas con el texto ampliado): vale para las anclas **y** para el foco que el navegador desplaza a la vista, que así nunca queda
debajo de la navbar fija (WCAG 2.4.11). Las secciones no llevan `scroll-margin-top`, que sumaría el desfase dos veces
(C-6 del centinela de la Fase 6).

## Equivalencias con el sitio de Gustavo (referencia absoluta)

| Gustavo (`../paginaWebGustavo`) | Guillermo v1 |
|---|---|
| Navbar fija, logo que sube al inicio, menú móvil en overlay a pantalla completa, efecto "burst" al hacer clic (`index.html:488-524`) | Igual. Burst → **ClickSpark** `gold`. Menú móvil: overlay con blur, botón ✕, bloqueo del scroll, se cierra al navegar o con `Esc` |
| CTA de la navbar "Únete a nosotros" (voluntarios) con pulso infinito (`styles.css:300-333`) | CTA de la navbar "Escríbenos" → WhatsApp. **Sin pulso.** Como depende del número, en producción no aparece mientras sea `null` (I-14) |
| Hero con video de fondo + eslogan en imagen | Hero claro con **Aurora** + logo como `h1` + "Gobernación de Nariño 2027" (**SplitText**) + CTA principal "Conoce mis propuestas" → `#propuestas` (**ShinyText**), que siempre está disponible. **Sin video de fondo en la v1** (cómo añadirlo: 02, «Cómo cargar contenido real») |
| Quién soy: título en imagen, carrusel con autoavance de 7 s, flechas, puntos, teclado, resumen en caja | Igual. Carrusel propio con scroll-snap **y botón de pausa/reproducción** (WCAG 2.2.2). Resumen con **AnimatedContent** |
| Propuestas: una imagen | Rejilla de 6 ejes (icono, título y texto) con **SpotlightCard** y entrada escalonada (**AnimatedContent**) |
| ¿Cómo votar?: tarjetón + video dentro de un marco de teléfono, cargado en diferido | Igual, con marcadores de tarjetón y video |
| Sala de prensa: carrusel de 1/2/3 tarjetas por vista con embeds de YouTube/Facebook (iframes diferidos, `index.html:303-394`; Facebook en `index.html:308-317`) y enlace a nota | Igual para el carrusel y para YouTube, que usa una **fachada de clic para cargar**. **Desviación consciente para Facebook:** no se incrusta (ni iframe diferido ni fachada): **imagen propia + enlace externo**, sin SDK ni iframe. El video de Facebook se ve **en Facebook**, en otra pestaña, no en el sitio. Motivo: privacidad (el plugin de Facebook pone cookies de terceros y no tiene un modo sin cookies, a diferencia de `youtube-nocookie.com`) y rendimiento. Decisión de la orquestación (sesión principal), pendiente de confirmación del cliente |
| Footer: marca + navegación + redes + crédito "Diseñado por: ZOKY" | Igual, alimentado desde `site.ts`. Redes con la paleta (ver 01) |
| WhatsApp flotante con etiqueta "CONTACTANOS" flotando en bucle (`styles.css:1203-1233`) | Igual, con la etiqueta "CONTÁCTANOS" (con tilde, ortografía correcta), que entra una sola vez sin flotar en bucle |
| Página de voluntarios | **Fuera de la v1** |
| SEO: meta, OG, Twitter, JSON-LD (`Organization`, `WebSite`, `WebPage`, `Person`, `ItemList` de prensa y `VideoObject`), sitemap, robots, CNAME (`index.html:5-193`) | Igual, generado desde `site.ts` y `content/` (ver 02, «SEO y datos estructurados»). `ItemList` y `VideoObject` solo para las notas y los videos que existan (y el video de «¿Cómo votar?» solo con `uploadDate`); `Person` sin foto mientras no haya una real. Diferencias conscientes: `Person.affiliation` en vez de `worksFor`, `embedUrl` de `youtube-nocookie.com`, sin `Host:` en `robots.txt` ni meta `googlebot` |

## Comportamiento detallado

### Navbar
- Escritorio (> 900 px): logo a la izquierda (lleva arriba con scroll suave) y enlaces a la derecha.
- Móvil (≤ 900 px): botón hamburguesa (`aria-expanded`, `aria-controls`) → overlay a pantalla completa con los enlaces centrados.
- Al hacer scroll más de 24 px, la navbar gana sombra y opacidad. Es una transición de microinteracción (ver la regla 1 de 04).
- El logo de la navbar está en el primer pantallazo: **sin** `loading="lazy"`.
- **Texto ampliado** (WCAG 1.4.4 y 1.4.10; C-2 del centinela de la Fase 6): con el texto al 200 % a 320–375 px no hay
  desplazamiento horizontal y la hamburguesa queda dentro de la pantalla. El monograma no es texto: su tamaño va en px
  (159 × 48) y encoge con su proporción si no cabe; la hamburguesa no encoge. Lo mismo en el resto de la página: el CTA del hero
  no pasa del ancho disponible y parte su texto, y la rejilla de Propuestas usa `grid-cols-1` (`minmax(0, 1fr)`) con títulos que
  se parten (`wrap-break-word`); el footer también es de una columna `grid-cols-1` y su marca se parte (`wrap-anywhere`,
  que solo actúa cuando una palabra no cabe: a tamaño normal no cambia nada).
- **Sin JS**, la hamburguesa no se muestra (`data-requires-js`, C-3): el overlay solo existe con React y no haría nada. La
  navegación sigue al alcance en el **footer**, que repite los mismos enlaces (y el contenido entero sigue visible).

### Carrusel "Quién soy"
- Imágenes 16:9 (marcadores hasta tener fotos).
- Avanza solo cada 7 s. Se pausa con el **botón de pausa/reproducción** (siempre visible), con hover (ratón), con el foco de teclado
  (`:focus-visible`: un toque o un clic no lo dejan parado) y cuando la pestaña no está visible.
- Los cambios que hace el usuario (flechas, puntos, `←`/`→`, deslizar) se anuncian a los lectores de pantalla en una región viva
  aparte (`aria-live="polite"`, «Diapositiva N de M: rótulo», textos en `src/content/ui.ts`). El autoavance no anuncia, para no
  repetir un aviso cada 7 s (APG «Carousel»).
  Con reduced-motion no avanza solo.
- Flechas ‹ ›, puntos (`aria-current`), `←`/`→` con el carrusel enfocado. Sin JS no se muestran (ni el botón de pausa).
- Un cambio pedido (flechas, puntos, `←`/`→` o autoavance) fija su diapositiva **al empezar**: mientras dura el scroll suave, el
  índice no se recalcula con la posición del riel, ni aunque el desplazamiento se pare un momento o llegue un `scrollend` antes
  de tiempo. Termina al llegar a su posición, si el usuario lo interrumpe (puntero o rueda: desde ahí el índice vuelve a seguir
  al riel) o tras 1 s quieto sin llegar (`SCROLL_STALL_MS`, respaldo también sin `scrollend`). Así nunca vuelve atrás ni anuncia
  la diapositiva equivocada (C-1 del centinela de la Fase 6). Igual en la Sala de prensa.
- `aria-roledescription="carrusel"` en el contenedor y `aria-roledescription="diapositiva"` en cada slide, con su etiqueta "N de M".

### Propuestas
- 6 tarjetas: icono SVG en línea, título y texto breve. Rejilla de 1 columna en móvil, 2 en tablet y 3 en escritorio.

### ¿Cómo votar?
- Contenido en `src/content/comoVotar.ts`: entradilla, tarjetón (`MediaImage`, marcador 16:9 `PlaceholderMedia` mientras sea `null`)
  y video (`MediaVideo`: MP4, póster, medidas, título, subtítulos WebVTT y `autoplay`).
- Imagen del tarjetón con borde `gold` + teléfono (carcasa `ggr-950`, como `.phone-frame` de Gustavo, `styles.css:722-780`) con el
  video. Móvil: teléfono centrado bajo el tarjetón, montado sobre su borde; desde `md`, a la izquierda y superpuesto.
- El `<video>` (`ui/LazyVideo`) no descarga nada hasta acercarse a la pantalla: el HTML inicial no lleva ni póster ni fuente
  (`preload="none"`). A menos de 300 px de la vista (IntersectionObserver, como en Gustavo, `index.html:660-716`) se asigna el
  **póster**, también con `saveData` o reduced-motion (es una imagen), y, sin esas preferencias, la fuente, que no se descarga hasta
  reproducir. Con `saveData` o reduced-motion, el video solo se carga cuando el usuario pulsa «Reproducir el video» (05, regla 4).
  Mientras llega el póster, el hueco tiene su proporción (`aspect-ratio`) y el fondo `ggr-950`: sin CLS. A diferencia de Gustavo,
  que pide el póster al cargar la página (`index.html:293-295`), porque el atributo `poster` no admite carga diferida.
- Mientras `video` sea `null` se aplica la política de pendientes (02, I-14): en producción no se publica el teléfono; en desarrollo
  se ve con «Pendiente».

### Sala de prensa
- Contenido en `src/content/prensa.ts`. Tipos de tarjeta (`<article>`), todos con fecha (`<time>`, «21 ene 2026»), título `<h3>` y resumen:
  - `youtube`: id del video. Miniatura propia o, si no hay, la de `i.ytimg.com` con `loading="lazy"`; botón «Reproducir el video» y
    el `<iframe>` de `youtube-nocookie.com` se crea **solo** al hacer clic (`ui/EmbedFacade`).
  - `facebook`: URL + **imagen propia obligatoria** (Facebook no ofrece miniatura pública; lo exige el tipo `FacebookPressItem` y lo
    comprueba `fase4-sections.test`). **Sin SDK ni iframe de Facebook** (desviación consciente, ver «Equivalencias»): la tarjeta
    enlaza a la publicación («Ver en Facebook», pestaña nueva) y el video se ve en Facebook. Así no hay cookies ni scripts de
    Facebook en el sitio. Mientras falte la imagen, su marcador es de **imagen**, sin ▶ ni «Video próximamente»: el video no se
    reproduce en el sitio.
  - `link`: URL de la nota + imagen («Leer la nota», pestaña nueva).
  - Con el id o la URL en `null`: en producción no se publica el botón ni el enlace; en desarrollo, desactivados con «Pendiente» (I-14).
    Sin imagen: marcador 16:9.
- Carrusel (`ui/Carousel`, variante `cards`): 1 tarjeta por vista por debajo de 720 px, 2 hasta 1079 px y 3 desde 1080 px (los
  cortes de Gustavo, `index.html:622`). Botones ‹ › («Noticias anteriores/siguientes») debajo del riel, **desactivados en los
  extremos** (sin bucle); si la flecha que se desactiva tenía el foco, este pasa a la otra. Sin autoavance ni puntos (como Gustavo).
  `←`/`→` con el foco dentro, `aria-roledescription` y anuncio de los cambios del usuario, como en Quién soy. `←`/`→` siguen la
  misma ruta que las flechas: si la flecha enfocada se desactiva, el foco pasa a la otra. Con el foco en un enlace o un botón de una
  tarjeta (o de una diapositiva de Quién soy), el foco pasa primero al riel («Diapositivas», enfocable) y luego se desplaza, para
  que el elemento enfocado nunca quede fuera de la vista (WCAG 2.4.11).
- Sin JS, los controles de los carruseles y los botones de reproducir no se muestran (`data-requires-js`): no funcionarían. Las
  tarjetas y diapositivas siguen visibles, y los rieles muestran su barra de desplazamiento para llegar con el ratón a las que no
  caben (en los dos carruseles).
