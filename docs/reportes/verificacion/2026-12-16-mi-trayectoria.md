# Verificación 2026-12-16 — Texto del botón a Trayectoria: «Mi Trayectoria»

**Veredicto: CAMBIOS REQUERIDOS**

Cambio sin commit sobre `6b8e831` (rama `feat/v1`). El cliente cambió el texto del enlace a la página Trayectoria de «Conoce su
trayectoria» a «Mi Trayectoria» (`pages.trayectoria.linkLabel`). El texto es decisión del cliente y no se discute aquí. El
cambio funciona: pruebas, formato, accesibilidad y maquetación están bien. Lo que falla es el criterio de esta tarea de que no
quede «Conoce su trayectoria» en el código: queda en un comentario (A-1). Además, se reescribió una línea de un reporte de
verificación ya aprobado (A-2). Son dos ajustes de una línea cada uno, sin efecto en el sitio. No hay reporte del centinela.

## Alcance revisado

`git status` muestra solo los 6 archivos esperados. No cambian dependencias, `pnpm-lock.yaml`, `assets-src/` ni la configuración.

| Archivo | Cambio | Dictamen |
|---|---|---|
| `src/content/pages.ts:25` | `linkLabel: 'Mi Trayectoria'`. Es el único texto que cambia, y vive en `src/content/` (I-7) | ✔ |
| `src/__tests__/pages.test.tsx:88,95` | Nombre del caso y `toBe('Mi Trayectoria')`. El enlace se sigue buscando por rol y nombre (`pages.trayectoria.linkLabel`) dentro de `#quien-soy` | ✔ |
| `src/components/sections/QuienSoy.tsx:22` | Comentario: «Mi Trayectoria →» | ✔ |
| `docs/wiki/03-secciones.md:152,255` | Los dos sitios donde aparece el enlace: «Quién soy» y «Su compromiso sigue firme» | ✔ |
| `docs/wiki/registro-de-cambios.md:35` | Fila nueva: página 03, «Pendiente de verificación (con «Mi Trayectoria»)» | ✔ Ver «Registro de cambios» |
| `docs/reportes/verificacion/2026-12-15-paginas.md:113` | Reescribe lo que comprobó la verificación del 2026-12-15 | ✘ **A-2** |

### Dónde queda «Conoce su trayectoria»

Busqué con ripgrep en modo multilínea (`conoce\s+(\*\s+)?su`, `su\s+(\*\s+)?trayectoria`, sin distinguir mayúsculas), en
todo el repo menos `node_modules`, `dist` y `.git`. Así también salen los comentarios que parten la frase entre dos líneas:

- `src/components/ui/PageLinks.tsx:15-16`: el JSDoc de `PageLinks` dice «(«Leyes y gestiones →» o «Conoce su / trayectoria →»)».
  La búsqueda de una sola línea no lo encuentra porque la frase está partida. **A-1.**
- `docs/wiki/registro-de-cambios.md:35`: «(antes «Conoce su trayectoria»)». Es correcto, porque registra el cambio.
- Pruebas, el resto del código, `README.md`, `CLAUDE.md` y la wiki vigente: nada más.
- Reportes históricos: ya no hay ninguno con el texto antiguo, porque la única cita (`2026-12-15-paginas.md:113`) se reescribió (A-2).

## Pruebas ejecutadas

Entorno: Windows 11, pnpm 12.18.0, Node 26.13.1, Brave headless (puppeteer-core 26.1.0 y axe-core 4.14.1, del store de pnpm).

| Comando | Resultado |
|---|---|
| `pnpm check` | **Verde** (exit 0): `eslint .`, `tsc -b`, **38 archivos y 604 pruebas**, build. D-5 (JS inicial 100,3 KB ≤ 150 KB), D-7 y D-8 correctos en las 3 páginas y en `404.html` |
| `pnpm exec prettier --check .` | «All matched files use Prettier code style!» |
| `vite preview` en el puerto **4187** (`--strictPort`) | Lo arranqué para la revisión y lo detuve al terminar. No toqué los puertos 5173 ni 5174 |

### Revisión en el navegador (`mitray.mjs` y `mitray2.mjs` en el scratchpad)

**Nombre accesible (WCAG 2.5.3, «Label in Name»).**
- Ninguno de los dos enlaces tiene `aria-label`, así que el nombre sale del contenido. El icono de la flecha no aporta texto.
- Nombre del árbol de accesibilidad: «MI TRAYECTORIA», igual que el texto visible (`innerText` aplica `uppercase`). En el DOM, el
  texto es «Mi Trayectoria».
- El nombre empieza por el texto visible en «Quién soy» (`#quien-soy a[data-page-link="trayectoria"]`) y en «Su compromiso sigue
  firme» de `/gestion` (`#compromiso nav a[href="./trayectoria"]`), a 320, 375 y 1440 px, con el texto al 100 % y al 200 %.

**Maquetación.** El texto al 200 % se simula con `font-size: 200%` en `<html>`.
- `scrollWidth` es igual al ancho de la ventana en todos los casos: no hay desplazamiento horizontal.
- Inicio, 320 px al 200 %:
  - La píldora mide 224 px, el mismo ancho que su lista (48–272), sin desbordar.
  - `wrap-anywhere` parte «TRAYECTORIA» en varias líneas (TR/AY/ECT/ORI/A), igual que antes y que «Leyes y gestiones» (O-3 de
    la verificación de las páginas).
  - Con el texto nuevo, la píldora es más baja: 292 px de alto, frente a 412 px con el texto antiguo, que medí cambiando solo
    el DOM.
- Gestión, 320 px al 200 %:
  - El enlace ocupa de 12 a 308 px: sobresale 36 px a cada lado de su lista (48–272), pero queda dentro de la ventana.
  - Con «Conoce su trayectoria» las medidas son idénticas, porque la palabra más larga, «TRAYECTORIA», no cambia.
  - Es un comportamiento previo de `PageLinks` y no lo introduce este cambio. Ver O-3.
- A 375, 1440 y 320 px con el texto al 100 % no hay desbordes. Las píldoras se ven limpias: «MI TRAYECTORIA →» y
  «LEYES Y GESTIONES →» en la misma fila a 1440 px.
- Opacidad 1 y ningún error de consola en ninguna carga.
- Capturas en `C:\Users\Narvaez\AppData\Local\Temp\claude\s\320826235958\scratchpad\shots-mitray\`.

**axe** (`wcag2a/aa`, `wcag21a/aa`, `wcag22aa` y `best-practice`):
- **0 incidencias** en el inicio y en `gestion` a 1440 y 320 px, con y sin reduced-motion.
- Los «incompletos» son los habituales: `color-contrast` sobre fondos con degradado o imagen, y un
  `label-content-name-mismatch` en el enlace de X del footer (`a[href$="GGarciaRealpe"]`), fuera de este alcance.
- Ninguno de los incompletos es el enlace a Trayectoria.

## Checklist de invariantes (I-1 … I-18)

| # | Estado | Evidencia |
|---|---|---|
| I-1 | ✔ | Solo pnpm; no hay `package-lock.json` ni `yarn.lock`; el lockfile no cambia |
| I-2 | ✔ | No hay estilos nuevos; T-2 en verde |
| I-3 | ✔ | Las anclas no cambian; T-3 en verde |
| I-4 | ✔ | Sin `<img>` nuevas; T-4 en verde |
| I-5 | ✔ | El enlace es interno (`./trayectoria`), sin `target`; T-5 en verde |
| I-6 | ✔ | No hay `dangerouslySetInnerHTML` en `src/` |
| I-7 | ✔ | El texto vive en `src/content/pages.ts`; `react/jsx-no-literals` en verde |
| I-8 | ✔ | `git status --porcelain -- assets-src/` vacío |
| I-9 | ✔ | `src/components/reactbits/` no cambia |
| I-10 | ✔ | Sin imports nuevos |
| I-11 | ✔ | No cambia el movimiento; T-11 en verde |
| I-12 | ✔ | T-12a/T-12b, T-20 (hidratación de las subpáginas) y `pnpm build` en verde |
| I-13 | ✔ | `pnpm size` en verde: JS inicial 100,3 KB |
| I-14 | ✔ | T-14 en verde |
| I-15 | ✔ | El diff no trae secretos |
| I-16 | ✔ | `pnpm check` en verde, ejecutado por el verificador |
| I-17 | ✔ | Un `<h1>` por página (D-8) |
| I-18 | ✔ | Los enlaces y su foco (`surface-dark`, `gold`) no cambian; el nombre accesible empieza por el texto visible |

## Hallazgos del centinela

No hay reporte del centinela para este cambio.

## Registro de cambios

La fila 35 describe bien el cambio: el texto anterior, el campo, los dos lugares donde aparece, 03 y la prueba. Cuando se
apliquen A-1 y A-2, conviene añadir a la fila «y los comentarios de `QuienSoy.tsx` y `PageLinks.tsx`», para que refleje todos
los archivos tocados.

**Hoy la celda «Aprobado por» sigue como «Pendiente de verificación (con «Mi Trayectoria»)».** Cuando la re-verificación
(`2026-12-16-mi-trayectoria-2.md`) apruebe el cambio, el texto exacto para esa celda será:

```
Verificador: APROBADO en [la verificación de «Mi Trayectoria»](../reportes/verificacion/2026-12-16-mi-trayectoria-2.md)
```

## Ajustes requeridos

- **A-1 · Comentario con el texto antiguo en `src/components/ui/PageLinks.tsx:15-16`.**
  - El JSDoc de `PageLinks` aún dice «Conoce su trayectoria →». Es un criterio de esta tarea (que el texto antiguo no quede
    en el código), y el comentario de `QuienSoy.tsx` sí se actualizó.
  - Cambio propuesto:
    `(«Leyes y gestiones →» o «Mi Trayectoria →») y «Volver al inicio».`
    Hay que ajustar el salto de línea del comentario y pasar `pnpm exec prettier --check .`.
- **A-2 · Se reescribió un reporte de verificación ya aprobado.**
  - Archivo: `docs/reportes/verificacion/2026-12-15-paginas.md:113`.
  - Ese reporte deja constancia de lo que se comprobó el 2026-12-15 en Brave: el enlace se llamaba entonces «Conoce su
    trayectoria». Está commiteado como evidencia del APROBADO de las páginas (07, «Política de git»). Con la línea cambiada,
    el reporte afirma algo que no se comprobó ese día.
  - Además, 07 («Roles») no da a nadie salvo al verificador permiso para editar `docs/reportes/verificacion/`, y el verificador
    escribe reportes nuevos, no reescribe los antiguos. La comprobación vigente del texto nuevo está en este reporte.
  - Hay dos opciones válidas:
    - (a) restaurar la línea original: `Inicio → «Conoce su trayectoria» → /trayectoria`;
    - (b) mantener el texto nuevo con una nota explícita, p. ej. «Inicio → «Conoce su trayectoria» (desde el 2026-12-16,
      «Mi Trayectoria») → `/trayectoria`».

Tras los ajustes hace falta una nueva verificación completa (`2026-12-16-mi-trayectoria-2.md`). Debe ser breve: grep, `pnpm check`
y `prettier --check`. La revisión en el navegador de este reporte sigue valiendo si no cambia nada más.

## Observaciones no bloqueantes

- **O-1 · Tono: primera frente a tercera persona.**
  - «Mi Trayectoria» encaja con «Quién soy», que habla en primera persona.
  - En `/gestion` queda debajo de «Su compromiso sigue firme», dentro de un `<nav>` llamado «Más sobre el candidato»
    (`ui.morePages`). Trayectoria también usa la tercera persona («Sus causas»).
  - Al final de Gestión se mezclan, pues, las dos personas. Es decisión del cliente. Si quiere uniformarlo, puede usar otro
    texto solo en Gestión (otro campo en `pages.ts`) o pasar los títulos a primera persona.
- **O-2 · Mayúscula de «Trayectoria».**
  - En los dos sitios se ve en mayúsculas (`uppercase`), así que la «T» no cambia nada a la vista.
  - Solo se nota en el DOM, en lo que copia el usuario y quizá en la lectura de algún lector de pantalla.
  - En español, la norma es «Mi trayectoria», salvo que se quiera tratar como nombre de la página («Trayectoria» es su `name`).
    Es decisión del cliente.
- **O-3 · `PageLinks` a 320 px con el texto al 200 % (previo a este cambio).**
  - El enlace cruzado de Gestión sobresale 36 px de su lista, sin salirse de la ventana: no hay desplazamiento horizontal y
    cumple WCAG 1.4.10.
  - Ocurre igual con el texto antiguo y se debe a que «TRAYECTORIA» no se parte. Si se quiere, se resuelve en otra tarea con
    `max-w-full` y `wrap-anywhere` en el enlace, como en las píldoras de «Quién soy».
- **O-4 · `label-content-name-mismatch` incompleto en el enlace de X del footer.** axe lo marca como «incompleto», no como
  incidencia. Queda fuera de este alcance y ya aparecía en revisiones anteriores.
