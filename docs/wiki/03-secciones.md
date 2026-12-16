# 03 · Secciones

Orden fijo de la página de inicio (navegación por anclas). Desde el 2026-12-15 hay además dos subpáginas, **Trayectoria** y
**Leyes y gestiones**, a las que se llega con los botones de «Quién soy» (ver «Páginas Trayectoria y Gestión», al final):

| # | Sección | Componente | Ancla | Fondo |
|---|---|---|---|---|
| — | Pantalla de carga (intro del volcán), una vez por sesión y solo en el inicio | `layout/VolcanoIntro` | — | Video a pantalla completa sobre `ggr-950` (ver «Pantalla de carga») |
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
| Sala de prensa: carrusel de 1/2/3 tarjetas por vista con embeds de YouTube/Facebook (iframes diferidos, `index.html:303-394`; Facebook en `index.html:308-317`) y enlace a nota | Igual para el carrusel y para YouTube, que usa una **fachada de clic para cargar**. **Desviación consciente para Facebook:** no se incrusta (ni iframe diferido ni fachada): **imagen propia + enlace externo**, sin SDK ni iframe. El video de Facebook se ve **en Facebook**, en otra pestaña, no en el sitio. Motivo: privacidad (el plugin de Facebook pone cookies de terceros y no tiene un modo sin cookies, a diferencia de `youtube-nocookie.com`) y rendimiento. Propuesta de la orquestación, **confirmada por el cliente el 2026-12-15** |
| Footer: marca + navegación + redes + crédito "Diseñado por: ZOKY" (`index.html:398-472`; redes en 415-463) | Igual, alimentado desde `site.ts`. Redes con la paleta (ver 01), en el orden de Gustavo y con **Threads** (que él no tiene) detrás de Instagram. Ver «Footer» |
| WhatsApp flotante con etiqueta "CONTACTANOS" flotando en bucle (`styles.css:1203-1233`) | Igual, con la etiqueta "CONTÁCTANOS" (con tilde, ortografía correcta), que entra una sola vez sin flotar en bucle |
| (No existe en Gustavo) | **Pantalla de carga del volcán** (intro), decisión del cliente del 2026-12-14 (Fase 7). Ver «Pantalla de carga (intro del volcán)» |
| Página de voluntarios | **Fuera de la v1** |
| (No existe en Gustavo) | **Páginas Trayectoria y Leyes y gestiones** (`/trayectoria`, `/gestion`), con el contenido del cliente del 2026-12-15 (Word e infografía), a las que se llega desde «Quién soy». Ver «Páginas Trayectoria y Gestión» |
| SEO: meta, OG, Twitter, JSON-LD (`Organization`, `WebSite`, `WebPage`, `Person`, `ItemList` de prensa y `VideoObject`), sitemap, robots, CNAME (`index.html:5-193`) | Igual, generado desde `site.ts` y `content/` (ver 02, «SEO y datos estructurados»). `ItemList` y `VideoObject` solo para las notas y los videos que existan (y el video de «¿Cómo votar?» solo con `uploadDate`); `Person` sin foto mientras no haya una real. Diferencias conscientes: `Person.affiliation` en vez de `worksFor`, `embedUrl` de `youtube-nocookie.com`, sin `Host:` en `robots.txt` ni meta `googlebot` |

## Comportamiento detallado

### Pantalla de carga (intro del volcán)

Decisión del cliente (2026-12-14), a partir de su demo (`VideoCarga_inicial.mp4`, 8,2 s). Lo esencial es la **continuidad del
logo**: el logo real del hero (el LCP) se ve desde el primer pintado en su sitio y no se mueve; el video del volcán ocupa toda la
pantalla debajo de él, la lava la cubre y la capa se desvanece hacia la página completa (navbar, subtítulo, CTA y, cuando tenga número, WhatsApp).

- **Cuándo aparece:** lo decide el script en línea del `<head>` (02, «Contenido visible sin JS») **antes del primer pintado**,
  poniendo la clase `intro` en `<html>`. Aparece **una vez por sesión** (`sessionStorage`, clave `ggr-intro`: no al recargar,
  sí en una pestaña nueva; si `sessionStorage` no está disponible, como mucho una vez por carga). **No** aparece con
  `prefers-reduced-motion: reduce`, con `saveData` (la misma lectura que `src/lib/save-data.ts`, que la app vuelve a comprobar),
  **sin JS**, con un ancla en la URL (`#propuestas`: el logo no estaría a la vista) ni con la pestaña oculta (abierta en segundo
  plano).
- **Capa** (`layout/VolcanoIntro`, primer hijo de la aplicación): a pantalla completa (`100lvh`) al principio de la página,
  que está arriba del todo mientras dura (cualquier desplazamiento la termina); por encima de la navbar y de WhatsApp (z 65) y
  por debajo del SkipLink con foco (z 70). Es `absolute` y no `fixed`, y mientras está opaca la navbar y WhatsApp
  (`data-intro-hide`) no se pintan: vuelven al empezar el desvanecimiento, debajo de la capa que se desvanece, y la capa
  pasa entonces a `fixed` (si la saltó la rueda o un gesto, la página se desplaza y la capa no se va con ella). Así el logo
  sube sin capas compuestas aparte, que retrasaban el primer pintado en un navegador recién abierto (05).
  Está en el HTML prerenderizado, pero `display: none` salvo con la clase `intro`: sin JS no hay intro y no se oculta nada
  (D-7). Fondo inicial `ggr-950` y, encima, el **póster** (primer
  fotograma, diminuto, de la orientación de la pantalla) con un **desenfoque intencional** (`blur(12px)` y `scale(1.1)`): se
  lee como un velo deliberado y no como una imagen pixelada. El HTML no lleva la fuente del video: nada se descarga si no hay
  intro.
- **Logo:** mientras dura la intro, el hero pierde su aislamiento (`isolation: auto`) y el `<h1>` del logo sube a z 66, por
  encima de la capa, **sin cambiar de posición ni de tamaño** (solo `position: relative` y `z-index`). Comprobado en el
  navegador: el mismo rectángulo en px antes, durante y después.
- **Video:** tras hidratar, la app vuelve inerte el resto de la página y espera a que el logo (LCP) esté **pintado**
  (descargado, decodificado y con un fotograma presentado): el video nunca retrasa el primer pintado. Si para entonces quedan
  menos de 0,4 s para el plazo de arranque, no lo pide (no llegaría a tiempo) y termina. Si no, elige la fuente: **vertical**
  (540×960, recorte centrado) en pantallas en vertical y **horizontal** (1280×720) en el resto; en cada una, **AV1** si el
  navegador lo decodifica y **H.264** si no. Lo reproduce silenciado y en línea (`playsinline`), sin audio, y entra con un
  **fundido de 250 ms** sobre el póster desenfocado.
- **Fin:** el video dura 3,3 s (el original, recortado justo después de que la lava cubre la pantalla). Al terminar, la capa se
  **desvanece en 0,9 s** (solo `opacity`) y desaparece. También termina:
  - con el botón visible **«Saltar»** (`ui.skipIntro`; nombre accesible «Saltar la introducción»), y con `Esc`, **cualquier
    tecla** (salvo una modificadora sola), clic o toque, rueda, gesto o desplazamiento: lo atiende el script en línea, así que
    funciona también antes de hidratar. La tecla **solo salta** la intro: Espacio, flechas, Re Pág/Av Pág e Inicio/Fin no
    desplazan la página (se ve el hero que la intro acaba de presentar); Tab sí sigue su curso y enfoca el SkipLink;
  - si el video no se reproduce a **2,5 s del primer pintado** (red lenta, móvil lento, autoplay bloqueado, modo de bajo
    consumo), si da error, si `play()` se rechaza o si no hay fuente compatible: se va directo a la página con el mismo
    desvanecimiento. Los plazos cuentan desde el primer pintado y no desde la navegación: en red lenta, lo primero que se ve es
    la capa quieta (póster desenfocado y logo), nunca la capa ya desvaneciéndose. 2,5 s y no menos: con un móvil de gama media
    (CPU 4×) el video arranca a ≈ 1,8–2,0 s de la navegación;
  - si `ended` no llega (video atascado), a 3,7 s de empezar el video, y **siempre** a 6,2 s del primer pintado (plazo + video
    + holgura). En la práctica: video de 3,3 s y desvanecimiento de 0,9 s; como mucho ≈ 7,1 s desde el primer pintado si el
    video arranca al límite. El botón «Saltar» y cualquier tecla, clic o gesto cumplen WCAG 2.2.2 (pausar, detener u ocultar)
    aunque pase de 5 s.
- **Red de seguridad:** esos plazos y los atajos de teclado y puntero viven en el script en línea, que no depende de la app: si
  la app no hidrata o falla, la intro se retira sola igual (a 2,5 s del primer pintado, porque el video nunca arranca). Si el navegador no entrega la entrada `paint`
  de Paint Timing, a 1 s del primer fotograma los plazos cuentan desde ese momento (02). Nunca queda la página tapada.
- **Cuándo se ve el video:** en escritorio con buena red, casi siempre (el póster desenfocado se ve ≈ 0,2–0,7 s). En un móvil de
  gama media (CPU 4×) con red rápida o 4G, también, gracias al plazo de 2,5 s desde el primer pintado. Con red lenta (3G), el
  video casi nunca llega a tiempo: la intro es el póster desenfocado con el logo y el desvanecimiento, o no hay intro si el
  primer fotograma llega pasados 2,5 s (05, «Cuándo se ve el video»).
- **Foco y lectores de pantalla:** mientras está, el resto de la página es `inert` (ni foco ni árbol de accesibilidad) y el botón
  «Saltar» es lo único enfocable. Al empezar el desvanecimiento se restaura todo (y la capa pasa a `inert`), y el foco queda al
  **inicio de la página**: el siguiente Tab lleva al SkipLink. Si se salta con Tab, ese mismo Tab ya lo enfoca.
- **Aurora** espera a que la intro termine para pedir su momento libre (su contexto WebGL no compite con el video). GSAP no
  cambia: el subtítulo se anima debajo de la capa y aparece ya colocado con el desvanecimiento.

**Diferencias con la demo del cliente:**

| Demo (`VideoCarga_inicial.mp4`) | Sitio |
|---|---|
| 8,2 s en total: el video completo (4,23 s), la lava quieta y un desvanecimiento de ≈ 1,2–1,4 s | Video recortado a 3,3 s y desvanecimiento de 0,9 s (más la espera del video, con el póster desenfocado, ≤ 2,5 s desde el primer pintado); «Saltar» siempre disponible (WCAG 2.2.2) |
| Sin forma de saltarla | Botón «Saltar» visible y cualquier tecla, clic, rueda o gesto |
| Siempre | Una vez por sesión, y nunca con reduced-motion, `saveData`, sin JS, con ancla o con la pestaña oculta |
| Solo horizontal | En vertical, el recorte centrado de 540×960 (el volcán en el centro) |
| Logo, navbar y CTA tal cual | Igual: el logo, el mismo de la página, quieto; navbar, subtítulo, CTA y WhatsApp aparecen con el desvanecimiento |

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
  que solo actúa cuando una palabra no cabe: a tamaño normal no cambia nada). Los marcadores de imagen y video
  (`PlaceholderMedia`, grande y compacto, y la fachada de video) recortan con `overflow-clip` y crecen en alto por encima del
  16:9 en vez de recortar su rótulo; el grande deja 48 px fijos a cada lado en móvil. Las flechas de las diapositivas de Quién
  soy y el icono del marcador compacto son iconos, no texto: por debajo de `md` van en px (botón de 36 px a 8 px del borde,
  icono de 20 px; icono compacto de 32 px) y no tapan el rótulo. El resumen de las notas de prensa parte palabras largas
  (`wrap-break-word` y `hyphens-auto`). (O-1 de la verificación de la Fase 6; C-7 y C-8 del centinela de la Fase 7.)
- **Sin JS**, la hamburguesa no se muestra (`data-requires-js`, C-3): el overlay solo existe con React y no haría nada. La
  navegación sigue al alcance en el **footer**, que repite los mismos enlaces (y el contenido entero sigue visible).
- **En las subpáginas** los enlaces son los mismos, a las secciones del inicio (`./#quien-soy`…, también en el menú móvil y en
  el footer), y el monograma es un enlace a la página de inicio (`aria-label` «Guillermo García Realpe: Ir a la página de
  inicio») en vez de subir al principio.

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
- **Botones a las subpáginas** (2026-12-15): debajo del resumen, dos enlaces en píldora, «Conoce su trayectoria →»
  (`./trayectoria`) y «Leyes y gestiones →» (`./gestion`): borde `gold` y texto blanco; en hover, fondo `gold` y texto
  `ggr-950`. Entran con AnimatedContent (`Reveal`) tras el resumen. Es lo único del contenido nuevo que aparece en el inicio: el
  resumen de «Quién soy» sigue siendo el de la v1 (Lorem) hasta que el cliente lo cambie.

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

### Footer
- Fondo `ggr-950` con `surface-dark` (foco `gold`). Tres bloques, como Gustavo: marca y texto, navegación (las mismas anclas que
  la navbar; también es la alternativa sin JS al menú móvil) y «Síguenos en redes». Desde `md`, 3 columnas
  (`1.1fr 1fr 1.4fr`, como su `.footer-inner`) si hay alguna red publicada, y 2 si no hay ninguna (no se reserva una columna
  vacía); por debajo, una columna. Crédito «Diseñado por: ZOKY» debajo.
- **Redes** (`site.social`, orden de `ui.socialNetworks`): Facebook, X, TikTok, Instagram, **Threads**, YouTube y Linktree.
  Solo se publican las que tienen perfil (I-14; en desarrollo, las `null` se ven como «Pendiente»): hoy **Facebook, X, TikTok,
  Instagram y Threads** (X desde el 2026-12-15: `https://x.com/GGarciaRealpe`). Cada una es un enlace externo (`target="_blank"`, `rel="noopener noreferrer"`, I-5) con glifo SVG
  `currentColor` decorativo y el nombre visible; su nombre accesible empieza por él: «Threads de Guillermo García Realpe (se
  abre en una pestaña nueva)» (WCAG 2.5.3). Glifo y texto blancos; en hover y en foco, borde y glifo `gold` (01), y anillo
  `gold`.
- **Rejilla de las redes:** tantas columnas como quepan de al menos 10rem (`repeat(auto-fill, minmax(min(100%, 10rem), 1fr))`):
  2 en escritorio, como Gustavo, y 1 a 320–375 px, como su `max-width: 560px`. Cada botón mide ≥ 46 px de alto (tamaño
  táctil). Con el texto al 200 % pasa a una columna; el glifo (18 px), el hueco (8 px) y el relleno lateral (12 px) van en px
  porque no son texto, así que el nombre más largo («Instagram») cabe en los 224 px útiles a 320 px sin salirse de su columna
  (`wrap-anywhere` solo como último recurso). Comprobado en el navegador a 320, 375 y 1440 px y al 200 %.
- **Glifo de Threads:** el trazado oficial de Simple Icons (CC0), citado en `icons.tsx`; como ocupa todo su lienzo de 24×24,
  se dibuja con `viewBox` `-2 -2 28 28` para que pese lo mismo que los de Gustavo.

### Páginas Trayectoria y Gestión

Contenido del cliente (Word e infografía, 2026-12-15) en dos subpáginas planas (arquitectura en 02, «Páginas»). Diseño
minimalista con la paleta de 01 y solo las animaciones permitidas (04): SplitText en el rótulo de la cabecera (vía `RevealText`),
AnimatedContent (vía `Reveal`) y SpotlightCard. Las fotos son marcadores (`PlaceholderMedia`) hasta que haya fotos reales.
Las dos páginas tienen la misma navbar, footer y WhatsApp que el inicio, **sin** la intro del volcán.

- **Cabecera** (`ui/PageHeader`, fondo `cream`, como el hero): enlace «Volver al inicio» (`./`), un rótulo (entra palabra a
  palabra con SplitText, una vez y ≤ 0,8 s), el `<h1>` y la raya `gold` de las secciones. El `<h1>` (el único de la página,
  I-17) es el elemento LCP de la subpágina: **texto estático**, visible desde el primer pintado y sin animación (regla 6 de 04;
  C-1 del centinela de las páginas). Parte las palabras que no caben (`wrap-anywhere`): con el texto al 200 % a 320 px,
  «GUILLERMO» se parte en vez de desbordar.
- **Trayectoria** (`/trayectoria`, `pages/Trayectoria`; textos en `content/trayectoria.ts`):
  1. Cabecera: rótulo «Trayectoria», `<h1>` con el nombre, lema «Un nariñense que trabaja por la gente y por la vida» y la frase
     de presentación.
  2. **Perfil** (`#perfil`, `ggr-950`): marcador de foto, resumen y una lista de datos (`<dl>`: formación, maestría, origen y
     partido; rótulos en `gold`).
  3. **Recorrido** (`#recorrido`, `cream`): línea de tiempo vertical (`ui/Timeline`, una `<ol>` sobre una línea `gold` con un
     punto por cargo; cada hito entra con AnimatedContent, escalonado de 0,08 s que se reinicia cada 3). Los cargos del Senado
     (Senador, Vicepresidente del Senado, Comisión Quinta) van **sin fechas ni tiempo verbal** (decisión del cliente); los
     demás conservan su periodo cuando lo hay.
  4. **Sus causas** (`#causas`, `ggr-900`): tres SpotlightCard (con la gente, con el ambiente, con los animales), con icono y
     texto, entrada escalonada. Los textos son los del último párrafo del Word, literales (solo la mayúscula inicial de cada
     fragmento), con una única excepción por la decisión sobre el Senado y el Congreso (sin tiempo verbal): «pertenece a la
     bancada animalista del Congreso» pasa a «integrante de la bancada animalista del Congreso» (C-4 del centinela).
  5. Cierre (`cream`): la frase «Experiencia, trabajo y resultados que se ven y se sienten.», el agradecimiento y los enlaces
     «Leyes y gestiones →» y «Volver al inicio» (`ui/PageLinks`).
- **Leyes y gestiones** (`/gestion`, `pages/Gestion`; textos en `content/gestion.ts`):
  1. Cabecera: rótulo con el nombre, `<h1>` «Leyes y gestiones» y tres cifras: **+60** debates y audiencias públicas (cifra del
     cliente), **21** leyes e iniciativas y **12** gestiones regionales (calculadas de las listas).
  2. **Pestañas** (`ui/Tabs`, fondo blanco; patrón APG «Tabs» con activación automática): «Leyes e iniciativas» (21),
     «Gestiones regionales» (12) y «Debates» (8), cada una con su número. Cada panel tiene su `<h2>` y una lista de ✓ (icono
     `field`) en una o dos columnas; el de debates añade el destacado de «más de 60» (borde `gold`, fondo `gold/15`). Teclado:
     Tab entra en la pestaña activa, ←/→ cíclicas, Inicio y Fin (la pestaña elegida recibe el foco y muestra su panel), y Tab
     lleva al panel. **Sin JS** (o si la app arrancó tarde) no hay pestañas: una lista de enlaces `#leyes`, `#gestiones` y
     `#debates` y los tres grupos a la vista, uno tras otro (02, «Contenido visible sin JS», `data-tab-inactive`). Con JS, un
     **enlace directo a un grupo** (`/gestion#debates`) abre su pestaña tras hidratar y la lleva a la vista, y lo mismo si el
     ancla cambia con la página abierta; el primer render sigue siendo el del servidor (I-12; C-2 del centinela).
  3. **Su compromiso sigue firme** (`#compromiso`, `ggr-950`): tres pilares en píldoras con icono (con la gente, con el
     ambiente, con los animales), la frase de cierre en `gold` y los enlaces «Conoce su trayectoria →» y «Volver al inicio».
- **Datos que no se publican:** los datos de contacto de la oficina del Senado (correo, dirección y teléfono) que trae el
  Word no se publican, ni en el sitio ni en el repositorio, que es público (decisión del cliente). T-20 lo comprueba con
  patrones genéricos (cualquier correo, 7 o más dígitos seguidos, «Tel»/«Teléfono», direcciones del tipo «Carrera/Calle» +
  número, «No.» con dos números y guion, «Of.» + número), sin repetir los datos. Erratas del documento corregidas: «Pontificia»
  y «océanos».
- **Texto ampliado y anchos:** revisadas en Brave a 320, 375 y 1440 px y con el texto al 200 % a 320 y 375 px, sin
  desplazamiento horizontal; los hitos de la línea de tiempo llevan `min-w-0` para que una palabra larga no ensanche la rejilla.
