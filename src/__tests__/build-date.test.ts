// @vitest-environment node
// Fecha de la última modificación (scripts/build-date.mjs; 02-arquitectura, «Build y prerender»): `lastmod` del
// sitemap y `WebPage.dateModified`. Reproducible (C-1 del centinela de la Fase 5).
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  buildDate,
  ISO_DATE,
  lastCommitDate,
  loadBuildDate,
  saveBuildDate,
} from '../../scripts/build-date.mjs'

const NEVER = () => {
  throw new Error('no debería consultarse')
}

describe('buildDate()', () => {
  it('SOURCE_DATE_EPOCH manda (segundos, UTC), sin consultar git ni el reloj', () => {
    expect(buildDate({ env: { SOURCE_DATE_EPOCH: '0' }, commitDate: NEVER, now: NEVER })).toBe(
      '1970-01-01',
    )
    // 2026-12-14T23:59:59Z: la fecha es la UTC, no la local.
    expect(buildDate({ env: { SOURCE_DATE_EPOCH: '1797292799' }, commitDate: NEVER })).toBe(
      '2026-12-14',
    )
    expect(() => buildDate({ env: { SOURCE_DATE_EPOCH: 'ayer' } })).toThrow(/SOURCE_DATE_EPOCH/)
  })

  it('sin SOURCE_DATE_EPOCH, la fecha del último commit, no la de hoy', () => {
    expect(buildDate({ env: {}, commitDate: () => '2026-12-01', now: NEVER })).toBe('2026-12-01')
    expect(buildDate({ env: { SOURCE_DATE_EPOCH: '' }, commitDate: () => '2026-12-01' })).toBe(
      '2026-12-01',
    )
  })

  it('solo sin git se usa la fecha de hoy (UTC)', () => {
    const now = () => new Date('2027-03-05T23:30:00Z')
    expect(buildDate({ env: {}, commitDate: () => null, now })).toBe('2027-03-05')
  })

  it('en este repositorio es la fecha del commit HEAD, igual en cada llamada (build reproducible)', () => {
    const commit = lastCommitDate()
    const first = buildDate({ env: {} })
    expect(first).toMatch(ISO_DATE)
    expect(buildDate({ env: {} })).toBe(first)
    if (commit !== null) expect(first).toBe(commit)
  })
})

describe('saveBuildDate() / loadBuildDate(): una sola fecha para prerender y postbuild', () => {
  let dir: string | null = null
  afterEach(async () => {
    if (dir !== null) await rm(dir, { recursive: true, force: true })
    dir = null
  })

  it('postbuild lee exactamente la fecha que guardó prerender', async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'build-date-'))
    const file = path.join(dir, 'build-date.txt')
    await saveBuildDate('2026-12-14', file)
    await expect(loadBuildDate(file)).resolves.toBe('2026-12-14')
  })

  it('sin el archivo o con una fecha rota, postbuild falla en vez de calcular otra', async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'build-date-'))
    const file = path.join(dir, 'build-date.txt')
    await expect(loadBuildDate(file)).rejects.toThrow(/prerender\.mjs/)
    await writeFile(file, '14/12/2026\n')
    await expect(loadBuildDate(file)).rejects.toThrow(/no válida/)
    await expect(saveBuildDate('hoy', file)).rejects.toThrow(/no válida/)
  })
})
