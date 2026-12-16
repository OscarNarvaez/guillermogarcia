# Wiki del proyecto: Fuente de la verdad

Esta wiki define qué es el sitio, cómo está construido y qué reglas debe respetar cualquier cambio.
Los agentes `programador`, `centinela` y `verificador` la consultan antes de actuar.

| Página | Para qué sirve |
|---|---|
| [01-marca.md](01-marca.md) | Paleta, tipografía, logo, tono de voz y contrastes |
| [02-arquitectura.md](02-arquitectura.md) | Stack, carpetas, flujo de contenido, prerender y despliegue |
| [03-secciones.md](03-secciones.md) | Secciones, anclas, comportamiento, equivalencias con el sitio de Gustavo y las páginas Trayectoria y Gestión |
| [04-animaciones.md](04-animaciones.md) | Componentes de React Bits permitidos y reglas de movimiento |
| [05-rendimiento.md](05-rendimiento.md) | Presupuestos de peso y métricas mínimas de Lighthouse |
| [06-invariantes.md](06-invariantes.md) | Lo que nunca se puede alterar |
| [07-flujo-agentes.md](07-flujo-agentes.md) | Ciclo programador → centinela → verificador y formato de los reportes |
| [registro-de-cambios.md](registro-de-cambios.md) | Historial de cambios de la wiki |

## Proyecto en una frase

Sitio de campaña de **Guillermo García Realpe** a la **Gobernación de Nariño 2027** (lema: *"Nariño se respeta"*),
equivalente en estructura al sitio de Gustavo García (`../paginaWebGustavo`), que es la **referencia absoluta**
para la estructura y el comportamiento. La estética propia de Guillermo está en [01-marca.md](01-marca.md).

## Estado del contenido

La v1 usa **Lorem ipsum** y marcadores. Los datos reales (WhatsApp, textos, imágenes y videos)
se cargan en `src/config/site.ts` y `src/content/` cuando lleguen. Ver [02-arquitectura.md](02-arquitectura.md#cómo-cargar-contenido-real).
Las redes sociales ya están en `site.ts` (Facebook, Instagram, Threads, TikTok y X; YouTube y Linktree siguen en `null`).
Desde el 2026-12-15 el sitio tiene dos subpáginas con contenido real del cliente, **Trayectoria** (`/trayectoria`) y **Leyes y
gestiones** (`/gestion`), enlazadas desde «Quién soy» (03 y 02, «Páginas»); sus fotos siguen siendo marcadores.
El dominio ya está en `site.ts` (`guillermogarciarealpe.com`); el DNS y *Settings → Pages* se configuran a mano
(02, «Despliegue» → «Dominio propio»).
