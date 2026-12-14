import { ui } from '@/content/ui'

/**
 * Fecha `AAAA-MM-DD` → «21 ene 2026» (formato de las notas de Gustavo). Sin `Intl` ni `Date`: el resultado
 * no depende de la zona horaria ni de los datos ICU del entorno, así que el prerender (Node) y el navegador
 * producen el mismo texto (I-12). Lanza un error con una fecha mal escrita (lo comprueba fase4-sections.test).
 */
export function formatIsoDate(iso: string, months: readonly string[] = ui.months): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  const month = match ? Number(match[2]) : 0
  const day = match ? Number(match[3]) : 0
  if (!match || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error(`Fecha con formato inválido (se espera AAAA-MM-DD): "${iso}"`)
  }
  return `${day} ${months[month - 1]} ${match[1]}`
}
