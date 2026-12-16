# Guillermo García Realpe · Gobernación de Nariño 2027

Sitio de campaña en React (Vite + React 19 + TypeScript + Tailwind v4), basado en el sitio de referencia `../paginaWebGustavo`.

## Reglas que no se negocian

- **Solo pnpm.** Nunca `npm` ni `npx`: usa `pnpm`, `pnpm dlx` y `pnpm exec`.
- **La wiki es la Fuente de la verdad:** [docs/wiki/00-indice.md](docs/wiki/00-indice.md). Léela antes de cualquier cambio.
  Si el código y la wiki no coinciden, gana la wiki; hay que corregir el código o, con aprobación del verificador, la wiki.
- Los invariantes de [docs/wiki/06-invariantes.md](docs/wiki/06-invariantes.md) no se rompen nunca.
- Los textos de campaña solo viven en `src/content/` y `src/config/site.ts`, y las etiquetas visibles de la interfaz en `src/content/ui.ts`.
- Solo existen los colores de la paleta (tokens de `src/index.css`, reflejados en `src/lib/palette.ts`), sin excepciones.
- Antes de dar un cambio por terminado: `pnpm check` en verde.

## Flujo de trabajo con agentes

Los agentes están definidos en `.claude/agents/`: `programador`, `centinela` y `verificador`.
El ciclo y el formato de los reportes se explican en [docs/wiki/07-flujo-agentes.md](docs/wiki/07-flujo-agentes.md).
Ningún cambio se confirma (commit) sin veredicto **APROBADO** del verificador..
