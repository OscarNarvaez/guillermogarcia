// La puerta de Lighthouse (05, «Excepción por Aurora» y «Metas de Lighthouse»): `pnpm lhci` con la
// configuración del repo mide sin GPU y con movimiento, igual en local que en el CI, y aserta la mediana de
// las metas de 05. Sin esta prueba, quitar los flags de lighthouserc.json no rompía nada (O-1 de la
// re-verificación 5-2; C-12 del centinela de la Fase 6) y la puerta local volvía a depender del sistema.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

interface Assertion {
  readonly minScore?: number
  readonly maxNumericValue?: number
  readonly aggregationMethod?: string
}

interface LighthouseRc {
  readonly ci: {
    readonly collect: {
      readonly staticDistDir?: string
      readonly url?: string | readonly string[]
      readonly numberOfRuns?: number
      readonly settings?: { readonly chromeFlags?: string | readonly string[] }
    }
    readonly assert: { readonly assertions: Record<string, readonly [string, Assertion]> }
  }
}

const rc = JSON.parse(
  readFileSync(resolve(process.cwd(), 'lighthouserc.json'), 'utf8'),
) as LighthouseRc

function chromeFlags(): string[] {
  const flags = rc.ci.collect.settings?.chromeFlags ?? []
  return (typeof flags === 'string' ? flags.split(/\s+/) : [...flags]).filter(Boolean)
}

describe('lighthouserc.json · la puerta mide sin GPU y con movimiento (05)', () => {
  it('fija --disable-gpu y --force-prefers-no-reduced-motion, y nada que los contradiga', () => {
    const flags = chromeFlags()
    expect(flags).toEqual(
      expect.arrayContaining(['--disable-gpu', '--force-prefers-no-reduced-motion']),
    )
    expect(flags).not.toContain('--force-prefers-reduced-motion')
    expect(flags.filter((flag) => /gpu/i.test(flag))).toEqual(['--disable-gpu'])
  })

  it('mide dist/ con al menos 3 ejecuciones', () => {
    expect(rc.ci.collect.staticDistDir).toBe('./dist')
    expect(rc.ci.collect.numberOfRuns ?? 1).toBeGreaterThanOrEqual(3)
  })

  it('mide las tres páginas y no la 404: dist/404.html es noindex a propósito y no entra en las metas', () => {
    // Sin `collect.url`, Lighthouse CI descubre todos los HTML de dist/ y la 404 (noindex) suspende SEO. Las metas
    // de 05 se asertan en cada URL: inicio, Trayectoria y Leyes y gestiones (02, «Páginas»).
    expect(rc.ci.collect.url).toEqual([
      'http://localhost/index.html',
      'http://localhost/trayectoria.html',
      'http://localhost/gestion.html',
    ])
  })

  it('aserta, como error y con la mediana, las metas de 05', () => {
    const { assertions } = rc.ci.assert
    const expected: Record<string, Assertion> = {
      'categories:performance': { minScore: 0.9 },
      'categories:accessibility': { minScore: 0.95 },
      'categories:best-practices': { minScore: 0.95 },
      'categories:seo': { minScore: 0.95 },
      'largest-contentful-paint': { maxNumericValue: 2500 },
      'cumulative-layout-shift': { maxNumericValue: 0.05 },
      'total-blocking-time': { maxNumericValue: 200 },
    }
    for (const [audit, goal] of Object.entries(expected)) {
      const [level, options] = assertions[audit] ?? []
      expect(level, audit).toBe('error')
      expect(options, audit).toMatchObject({ ...goal, aggregationMethod: 'median-run' })
    }
  })
})
