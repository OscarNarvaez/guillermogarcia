# 06 · Invariantes

Reglas que **ningún cambio puede romper**. El verificador rechaza cualquier propuesta que viole una de ellas,
salvo que la misma propuesta modifique esta página con justificación y aprobación explícita.

| # | Invariante | Cómo se comprueba |
|---|---|---|
| I-1 | **Solo pnpm.** Prohibido `npm`/`npx`; no se commitea `package-lock.json` ni `yarn.lock` | Grep de `npm `/`npx ` en `package.json`, `.github/`, `scripts/` y docs (excepto el ecosistema `npm` de Dependabot); solo existe `pnpm-lock.yaml` |
| I-2 | **Solo la paleta** de [01-marca.md](01-marca.md), sin excepciones | (a) Test **T-2**. (b) Grep de hex y `rgb(a)` en `src/` (ver **G-2** abajo), **excluyendo** `src/index.css` (`@theme`), `src/lib/palette.ts`, `src/components/reactbits/` y `src/__tests__/`: cero resultados. (c) Los usos de componentes React Bits pasan colores de `palette.ts` o de tokens por props |
| I-3 | **Anclas** `#quien-soy`, `#propuestas`, `#como-votar` y `#noticias` existen y la navbar apunta a ellas | Test **T-3** |
| I-4 | Toda `<img>` tiene `alt` (vacío solo si es decorativa) y `width`/`height` | Test **T-4** y lint (`jsx-a11y`) |
| I-5 | **Todo** enlace externo (`http(s)://` a otro dominio) abre con `target="_blank"` y lleva `rel="noopener noreferrer"` | Test **T-5** y grep |
| I-6 | Sin `dangerouslySetInnerHTML` en `src/` (el JSON-LD lo inyecta el prerender, como texto, desde `site.ts` y `content/`) | Grep de `dangerouslySetInnerHTML` en `src/`: cero resultados |
| I-7 | Los textos de campaña solo viven en `src/content/` y `src/config/site.ts`; las etiquetas visibles de la interfaz, en `src/content/ui.ts` | Lint `react/jsx-no-literals` (`noStrings: true`, `ignoreProps: true`) en `src/**/*.tsx` sin errores |
| I-8 | `assets-src/` no se modifica (originales de marca) | `git status --porcelain -- assets-src/` vacío y `git log` sin cambios en esa ruta desde que se añadió |
| I-9 | `src/components/reactbits/` solo cambia con una adaptación registrada en [04-animaciones.md](04-animaciones.md) y marcada con `// ADAPTACIÓN GGR:` | Revisión del diff contra la tabla de adaptaciones |
| I-10 | Solo los componentes y librerías de animación de la lista cerrada de [04-animaciones.md](04-animaciones.md) | Grep **G-10** (abajo) de imports de `motion`, `framer-motion`, `three`, `ogl`, `lottie` o `@react-three` en `src/`: cero resultados; revisión de `dependencies` |
| I-11 | `prefers-reduced-motion` siempre respetado | Test **T-11** y revisión de la regla 5 de 04 (`disabled` en ShinyText y ClickSpark) |
| I-12 | El código renderiza en el servidor sin errores y **sin diferencias de hidratación** | Tests **T-12a** y **T-12b**; `pnpm build` |
| I-13 | Los presupuestos de [05-rendimiento.md](05-rendimiento.md) se cumplen | `pnpm size` (bloqueante); `pnpm lhci` (cuando el entorno lo permite) |
| I-14 | Los valores `null` de `site.ts` no se publican en producción | Test **T-14** |
| I-15 | Sin secretos ni credenciales en el repo (`.env*` ignorados) | Grep (`token`, `secret`, `password`, `api[_-]?key`, `ghp_`, `AKIA`) y `.gitignore` |
| I-16 | `pnpm check` en verde antes de cualquier commit | Ejecución por el verificador. **n.a. en la Fase 0** (todavía no existe `package.json`) |
| I-17 | `lang="es"` y `es_CO` en metadatos; un solo `<h1>` (el logo del hero) | Test **T-17** |
| I-18 | Accesibilidad por teclado: menú, carruseles, fachadas y botones operables con teclado, y foco visible según [01-marca.md](01-marca.md#foco-visible-wcag-247-y-1411) (`ggr-900` sobre claro, `gold` sobre oscuro, `focus-dual` en elementos fijos) | Tests de interacción por componente + revisión manual **R-2** |

## Búsquedas de referencia

Expresiones para ripgrep (`rg`), fuera de la tabla porque las barras `|` romperían las celdas.
**Se ejecutan desde la raíz del repo**: desde otra carpeta no se aplican las exclusiones.

```sh
# G-2 (I-2): hex y rgb(a) fuera de la paleta
rg -n -e '#[0-9a-fA-F]{3,8}\b' -e 'rgba?\(' src/ \
   -g '!src/index.css' -g '!src/lib/palette.ts' -g '!src/components/reactbits/**' -g '!src/__tests__/**'

# G-10 (I-10): librerías de animación no permitidas (import estático, dinámico o de efectos)
rg -n "(from|import)\s*\(?\s*['\"](motion|framer-motion|three|ogl|lottie|@react-three)" src/
```

## Pruebas automáticas obligatorias (Vitest)

Se deben ir añadiendo a medida que existan las piezas que comprueban. Una vez creada, una prueba no se elimina sin aprobación del verificador.

| ID | Prueba | Invariante |
|---|---|---|
| T-2 | `src/index.css` contiene `--color-*: initial` y **exactamente** los 5 tokens de marca + `cream`, `white`, `black`; no hay hex fuera del bloque `@theme`; `src/lib/palette.ts` coincide con ellos; los hex de `index.html`, `scripts/*.mjs` y `src/__tests__/` pertenecen a la paleta | I-2 |
| T-3 | `App` renderiza todas las secciones con sus IDs, y cada `href="#…"` de la navbar y del footer apunta a un ID existente | I-3 |
| T-4 | Todas las `<img>` renderizadas tienen `alt`, `width` y `height` | I-4 |
| T-5 | Todos los `<a>` con `href` externo tienen `target="_blank"` y `rel="noopener noreferrer"` | I-5 |
| T-11 | Con `matchMedia('(prefers-reduced-motion: reduce)')` simulado, Aurora no se monta, el carrusel no avanza solo y ningún elemento conserva `data-anim-pending` tras montar | I-11 |
| T-12a | `render()` de `entry-server` (`renderToString`) no lanza errores | I-12 |
| T-12b | El HTML del servidor se hidrata con `hydrateRoot` en jsdom **sin** `onRecoverableError` ni `console.error` | I-12 |
| T-14 | En modo producción, ningún enlace ni botón depende de un valor `null` (WhatsApp, redes); en dev se muestran como "Pendiente" desactivados | I-14 |
| T-17 | El HTML prerenderizado tiene un solo `<h1>`; `index.html` tiene `lang="es"` | I-17 |

### Comprobaciones sobre el build (`pnpm size`, `scripts/check-size.mjs`; se ejecutan después de `build` dentro de `pnpm check`)

| ID | Comprobación | Regla |
|---|---|---|
| D-5 | Presupuestos de peso de [05-rendimiento.md](05-rendimiento.md). Además, al menos un aviso de licencia en `dist/assets` y, en **cada** chunk que contiene código de GSAP, el aviso de su licencia (`gsap.com/standard-license`). El fragmento `motion-components-*.js` existe y no contiene ScrollTrigger ni Observer (sus avisos `ScrollTrigger 3.`/`Observer 3.`; regla 11 de 05) | I-13, 02 (licencias), 04 (carga diferida de GSAP) |
| D-7 | `dist/index.html` no contiene las clases `invisible` ni `opacity-0`, ni `visibility: hidden` / `visibility:hidden`, ni `opacity: 0` / `opacity:0` en estilos en línea; el único estado oculto de **contenido** permitido es el atributo `data-anim-pending`. Los **controles** que solo funcionan con JS (flechas, pausa, puntos, «Reproducir», hamburguesa del menú móvil) llevan `data-requires-js` y se ocultan solo sin la clase `js`: ningún elemento `data-requires-js` contiene texto visible ni etiquetas de contenido (`<h1>`…`<h6>`, `<p>`, `<article>`, `<img>`, `<a>`…; `scripts/js-only-controls.mjs`). Tampoco contiene ningún `<iframe` | Regla 7 de 04, regla 5 de 05 |
| D-8 | `dist/index.html` está prerenderizado (`#root` contiene elementos), tiene **exactamente un** `<h1>` y ningún `src`/`href`/`srcset` empieza por `/` (rompería GitHub Pages bajo `/guillermogarcia/`); si algún archivo de `src/` **fuera** de `components/reactbits/` importa Aurora, el fragmento de Aurora existe y se mide (no puede salir n.a. en silencio). Se prohíben las entradas artificiales en `vite.config.ts` para forzar chunks (`input` o `preserveEntrySignatures`; lo comprueba el mismo script). El **JSON-LD** del `<head>` es válido (`scripts/json-ld.mjs`): JSON parseable, `@context` `https://schema.org`, nodos `Organization`, `WebSite`, `WebPage` y `Person`, `@id` únicos que son la URL canónica + `#` + un fragmento de minúsculas, dígitos y guiones, referencias `@id` existentes, URL absolutas (ninguna empieza por `/`), sin `null` y `WebPage.dateModified` (AAAA-MM-DD), que es igual al `lastmod` de `dist/sitemap.xml`. Además, `dist/404.html` (D-7 y D-8): existe; es autónoma (sin `<script>`, `<link>`, `<img>`, `<iframe>` ni otra URL que el enlace al inicio, absoluto e igual a la canónica de `dist/index.html`); `lang="es"`, `noindex` y un `<h1>`; y cumple las reglas de D-7 | I-12, I-17, 02 (`base`, `404.html`), I-13, I-14 |

## Revisión manual obligatoria (antes del cierre de la Fase 6 y de cada pase a producción)

| ID | Revisión |
|---|---|
| R-1 | Capturas a 375 px y a 1440 px de todas las secciones, y a 320 y 375 px con el texto al 200 % (sin desplazamiento horizontal y con «Abrir menú» a la vista; WCAG 1.4.4 y 1.4.10) |
| R-2 | Recorrido solo con teclado: SkipLink, menú móvil (`Esc` y foco), carruseles (flechas, puntos, pausa), fachadas de video |
| R-3 | DevTools → "Emulate prefers-reduced-motion": sin Aurora, sin entradas animadas, carrusel quieto |
| R-4 | WebGL desactivado: se ve el degradado de respaldo del hero |
| R-5 | Sin JS: todo el contenido prerenderizado es visible |
| R-6 | Sin saltos de layout (CLS) al cargar las fuentes y las imágenes |
