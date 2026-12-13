# 07 · Flujo de agentes

Tres agentes, definidos en `.claude/agents/`, mantienen el proyecto. La sesión principal de Claude Code actúa como **orquestador**.

```
                 ┌──────────────┐  propuesta de cambio  ┌──────────────┐
  tarea ───────▶ │ programador  │ ─────────────────────▶│              │
                 └──────────────┘                       │              │   APROBADO ──▶ commit
                        ▲                               │ verificador  │
                        │ ajustes                       │              │   CAMBIOS REQUERIDOS ──▶ programador
                        │                               │              │   RECHAZADO ──▶ se revierte y se replantea
                 ┌──────────────┐  hallazgos + parches  │              │
  CI / manual ─▶ │  centinela   │ ─────────────────────▶│              │
                 └──────────────┘                       └──────────────┘
```

## Roles

| Agente | Puede editar | Responsabilidad |
|---|---|---|
| **programador** | Código, contenido, configuración y, con aprobación, la wiki | Implementar tareas respetando la wiki; ejecutar `pnpm check`; entregar un reporte de cambio |
| **centinela** | Solo `docs/reportes/centinela/` | Detectar bugs, vulnerabilidades, regresiones de rendimiento o accesibilidad y desvíos de la wiki; **proponer** parches sin aplicarlos |
| **verificador** | Solo `docs/reportes/verificacion/` | Contrastar cada propuesta (del programador o del centinela) con la wiki y las pruebas; emitir el veredicto |

## Ciclo por tarea o fase

1. El orquestador entrega la tarea al **programador**, con su alcance (archivos o secciones).
2. El programador implementa, ejecuta `pnpm check` y devuelve su **reporte de cambio**.
3. El **centinela** analiza el resultado (diff + repo) y escribe su reporte.
4. Si hay hallazgos de severidad **alta** o **media** dentro del alcance, el programador los corrige y se vuelve al paso 2.
   Los hallazgos fuera del alcance se registran como pendientes.
5. El **verificador** recibe el reporte de cambio y el del centinela, revisa el diff y ejecuta las pruebas.
6. Veredicto:
   - **APROBADO** → el orquestador hace el commit en la rama de trabajo.
   - **CAMBIOS REQUERIDOS** → el programador ajusta y **se repite la verificación** (pasos 2–5).
   - **RECHAZADO** → el cambio se revierte y se replantea.
7. Los cambios de la wiki siguen el mismo ciclo y además se anotan en [registro-de-cambios.md](registro-de-cambios.md).

## Política de git

- Se trabaja en la rama `feat/v1` (o en la rama de trabajo que indique el cliente), nunca directamente en `main`.
- **Un commit por fase o tarea**, y solo después de un veredicto APROBADO. Lo hace el orquestador, no los agentes.
  El mensaje va en español y termina con la línea de coautoría que indique el entorno.
- **Sin push** salvo petición expresa del cliente. El merge a `main` (que dispara el despliegue) lo decide el cliente.
- Los reportes del centinela y del verificador se commitean junto con la fase a la que pertenecen.

## Centinela automático (CI)

`.github/workflows/ci.yml` se ejecuta en cada push, en cada PR, cada lunes (cron) y de forma manual:
`pnpm install --frozen-lockfile` → `lint` → `typecheck` → `test` → `build` → `size` → `pnpm audit --audit-level=high` → Lighthouse CI.
`dependabot.yml` propone cada semana actualizaciones de npm y de GitHub Actions. Un fallo del CI se trata como un hallazgo del centinela:
se abre una tarea para el programador y pasa por el verificador.

## Formato de los reportes

### Reporte de cambio (programador → orquestador/verificador)

```
## Reporte de cambio: <tarea>
- Alcance: <archivos o secciones>
- Archivos tocados: <lista>
- Reglas de la wiki involucradas: <p. ej. 04 regla 5, I-4>
- Decisiones y riesgos: <…>
- Comandos ejecutados: `pnpm check` → <resultado resumido>
- Pendientes: <…>
```

### Reporte del centinela — `docs/reportes/centinela/AAAA-MM-DD[-n].md`

```
# Centinela AAAA-MM-DD — <alcance>
| ID | Severidad (alta/media/baja) | Tipo (bug/seguridad/rendimiento/a11y/wiki) | Archivo:línea | Hallazgo |
Por cada hallazgo: evidencia, regla de la wiki afectada y parche propuesto (diff) — NO aplicado.
Comandos ejecutados y su resultado.
```

### Reporte de verificación — `docs/reportes/verificacion/AAAA-MM-DD-<fase|tarea>.md`

```
# Verificación AAAA-MM-DD — <fase/tarea>
Veredicto: APROBADO | CAMBIOS REQUERIDOS | RECHAZADO
Checklist de invariantes I-1…I-18 (✔/✘/n.a.) con evidencia.
Pruebas ejecutadas y su resultado.
Hallazgos del centinela: aceptados / descartados (con motivo).
Ajustes requeridos (si los hay), cada uno citando la regla de la wiki.
```

## Criterios de aprobación

Para el veredicto **APROBADO** hace falta **todo** esto:

1. `pnpm check` en verde, ejecutado por el propio verificador (n.a. en la Fase 0, sin `package.json`).
2. Ningún invariante de [06-invariantes.md](06-invariantes.md) en ✘.
3. Ningún hallazgo del centinela de severidad alta sin resolver dentro del alcance.
4. El cambio cumple lo pedido en la tarea y no altera nada fuera de su alcance.
5. Las pruebas T-* de [06-invariantes.md](06-invariantes.md) que correspondan a las piezas existentes están implementadas y pasan.
6. Si el cambio afecta a rendimiento (dependencias, imágenes, hero, carga de recursos): `pnpm lhci` cumple [05-rendimiento.md](05-rendimiento.md),
   cuando el entorno lo permita. Si no se puede ejecutar, se deja constancia y se compensa con `pnpm size`.
