// Fecha de la última modificación (AAAA-MM-DD): `lastmod` del sitemap (postbuild.mjs) y `WebPage.dateModified`
// del JSON-LD (prerender.mjs). docs/wiki/02-arquitectura.md#build-y-prerender-ssg
//
// - Es la fecha del último commit (`git log -1 --format=%cs`), o `SOURCE_DATE_EPOCH` si existe, no la del día del
//   build: cada rebuild del mismo commit da el mismo dist/ (build reproducible) y un redespliegue sin cambios no
//   adelanta `lastmod`. `actions/checkout` (profundidad 1) ya trae el commit HEAD, que es todo lo que hace falta.
// - Solo sin git (o fuera de un repositorio, p. ej. un tarball) se usa la fecha de hoy (UTC).
// - Se calcula **una sola vez**: prerender.mjs la guarda en dist-ssr/build-date.txt y postbuild.mjs la lee de ahí
//   (y luego borra dist-ssr/), así que las dos fechas no pueden divergir.

import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

const ROOT = fileURLToPath(new URL('..', import.meta.url))

/** Archivo temporal que comparten prerender.mjs (escribe) y postbuild.mjs (lee y borra con dist-ssr/). */
export const BUILD_DATE_FILE = new URL('../dist-ssr/build-date.txt', import.meta.url)

/**
 * Fecha del último commit del repositorio (AAAA-MM-DD), o `null` si no hay git o no es un repositorio.
 * @param {string} [cwd]
 * @returns {string | null}
 */
export function lastCommitDate(cwd = ROOT) {
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cs'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    return ISO_DATE.test(date) ? date : null
  } catch {
    return null
  }
}

/**
 * @typedef {object} BuildDateOptions
 * @property {Record<string, string | undefined>} [env] Variables de entorno (por defecto, `process.env`).
 * @property {() => string | null} [commitDate] Fecha del último commit (por defecto, `lastCommitDate`).
 * @property {() => Date} [now] Reloj, solo para el respaldo sin git.
 */

/**
 * Fecha de la última modificación: `SOURCE_DATE_EPOCH` (segundos, UTC), si no la del último commit y, solo sin
 * git, la de hoy (UTC).
 * @param {BuildDateOptions} [options]
 * @returns {string}
 */
export function buildDate(options = {}) {
  const env = options.env ?? process.env
  const epoch = env.SOURCE_DATE_EPOCH
  if (epoch !== undefined && epoch !== '') {
    if (!/^\d+$/.test(epoch)) {
      throw new Error(`SOURCE_DATE_EPOCH debe ser un número entero de segundos: "${epoch}"`)
    }
    return new Date(Number(epoch) * 1000).toISOString().slice(0, 10)
  }
  const commit = (options.commitDate ?? lastCommitDate)()
  if (commit !== null) return commit
  return (options.now ?? (() => new Date()))().toISOString().slice(0, 10)
}

/**
 * Guarda la fecha para postbuild.mjs (la llama prerender.mjs).
 * @param {string} date
 * @param {URL | string} [file]
 */
export async function saveBuildDate(date, file = BUILD_DATE_FILE) {
  if (!ISO_DATE.test(date)) throw new Error(`Fecha del build no válida: "${date}"`)
  await writeFile(file, `${date}\n`)
}

/**
 * Lee la fecha que guardó prerender.mjs. Falla si no existe o no es AAAA-MM-DD: nunca se calcula otra.
 * @param {URL | string} [file]
 * @returns {Promise<string>}
 */
export async function loadBuildDate(file = BUILD_DATE_FILE) {
  let date
  try {
    date = (await readFile(file, 'utf8')).trim()
  } catch {
    throw new Error(
      `No existe ${String(file)}: prerender.mjs debe ejecutarse antes de postbuild.mjs.`,
    )
  }
  if (!ISO_DATE.test(date))
    throw new Error(`Fecha del build no válida en ${String(file)}: "${date}"`)
  return date
}
