// Fase 7 · Derivados de la intro del volcán (05, «Video de la intro»; D-5 y D-7 de 06): scripts/media-info.mjs,
// scripts/intro-layer.mjs y la coherencia entre src/content/intro.ts, check-size.mjs y optimize-video.mjs.
// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { intro } from '@/content/intro'
import { INTRO_FADE_MS, INTRO_VIDEO_SECONDS } from '@/lib/intro'
import { introLayerProblems } from '../../scripts/intro-layer.mjs'
import { mp4Info, webpSize } from '../../scripts/media-info.mjs'

const read = (path: string) => readFileSync(resolve(process.cwd(), path))
const text = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')

/** Caja ISO BMFF. */
function box(type: string, ...content: Buffer[]): Buffer {
  const body = Buffer.concat(content)
  const header = Buffer.alloc(8)
  header.writeUInt32BE(body.length + 8)
  header.write(type, 4, 'latin1')
  return Buffer.concat([header, body])
}

/** MP4 sintético: `moov` con `mvhd` y una pista por manejador (`vide`, `soun`…). */
function fakeMp4(duration: number, handlers: string[], moovFirst = true): Buffer {
  const mvhd = Buffer.alloc(100)
  mvhd.writeUInt32BE(1000, 12)
  mvhd.writeUInt32BE(Math.round(duration * 1000), 16)
  const traks = handlers.map((handler) => {
    const tkhd = Buffer.alloc(84)
    tkhd.writeUInt32BE(640 * 65536, 76)
    tkhd.writeUInt32BE(360 * 65536, 80)
    const hdlr = Buffer.alloc(24)
    hdlr.write(handler, 8, 'latin1')
    const stsd = Buffer.alloc(16)
    stsd.write(handler === 'vide' ? 'avc1' : 'mp4a', 12, 'latin1')
    return box(
      'trak',
      box('tkhd', tkhd),
      box('mdia', box('hdlr', hdlr), box('minf', box('stbl', box('stsd', stsd)))),
    )
  })
  const moov = box('moov', box('mvhd', mvhd), ...traks)
  const mdat = box('mdat', Buffer.alloc(16))
  return Buffer.concat(moovFirst ? [box('ftyp', Buffer.alloc(8)), moov, mdat] : [mdat, moov])
}

describe('scripts/media-info.mjs', () => {
  it('lee duración, pistas, medidas y faststart', () => {
    const info = mp4Info(fakeMp4(3.3, ['vide']))
    expect(info.duration).toBeCloseTo(3.3)
    expect(info.tracks).toEqual([{ handler: 'vide', codec: 'avc1', width: 640, height: 360 }])
    expect(info.faststart).toBe(true)
    expect(mp4Info(fakeMp4(4.23, ['vide', 'soun'], false))).toMatchObject({
      duration: 4.23,
      faststart: false,
      tracks: [{ handler: 'vide' }, { handler: 'soun', codec: 'mp4a' }],
    })
  })

  it('webpSize lee la cabecera y rechaza lo que no es WebP', () => {
    expect(webpSize(read('public/video/intro-poster-landscape.webp'))).toEqual({
      width: 192,
      height: 108,
    })
    expect(webpSize(read('public/img/brand/og-image.jpg'))).toBeNull()
  })
})

describe('derivados publicados (public/video/)', () => {
  const checkSize = text('scripts/check-size.mjs')

  it.each(intro.sources.map((source) => [source.src, source] as const))(
    '%s: existe, sin audio, con faststart, su códec y la duración de la intro',
    (src, source) => {
      const buffer = read(`public/${src}`)
      const info = mp4Info(buffer)
      expect(info.tracks).toHaveLength(1)
      expect(info.tracks[0]?.handler).toBe('vide')
      expect(info.tracks[0]?.codec).toBe(source.type.includes('av01') ? 'av01' : 'avc1')
      expect(info.faststart).toBe(true)
      expect(info.duration).toBeCloseTo(INTRO_VIDEO_SECONDS, 1)
      const portrait = src.includes('portrait')
      expect(buffer.length).toBeLessThanOrEqual(portrait ? 600_000 : 1_000_000)
      expect(info.tracks[0]).toMatchObject(
        portrait ? { width: 540, height: 960 } : { width: 1280, height: 720 },
      )
      // check-size.mjs mide exactamente estos archivos (D-5), con el presupuesto de 05 y no otro.
      const entry = new RegExp(`'${src.replaceAll('.', '\\.')}'[^}]*\\blimit: (\\d+) \\* KB`).exec(
        checkSize,
      )
      expect(entry?.[1]).toBe(portrait ? '600' : '1000')
    },
  )

  it('pósters: WebP diminutos (≤ 5 KB y ≤ 192×108 px de área: nunca compiten con el logo como LCP)', () => {
    for (const poster of Object.values(intro.posters)) {
      const buffer = read(`public/${poster}`)
      const size = webpSize(buffer)
      expect(buffer.length).toBeLessThanOrEqual(5_000)
      expect((size?.width ?? Infinity) * (size?.height ?? Infinity)).toBeLessThanOrEqual(192 * 108)
      expect(checkSize).toContain(`'${poster}'`)
    }
  })

  it('el video y el desvanecimiento duran menos de 5 s (WCAG 2.2.2) y optimize-video usa la misma duración', () => {
    expect(INTRO_VIDEO_SECONDS * 1000 + INTRO_FADE_MS).toBeLessThan(5000)
    expect(text('scripts/optimize-video.mjs')).toContain(`INTRO_SECONDS = ${INTRO_VIDEO_SECONDS}`)
    expect(checkSize).toMatch(/INTRO_MAX_SECONDS = 3\.4\b/)
    // optimize-video.mjs falla con los mismos presupuestos que D-5.
    expect(text('scripts/optimize-video.mjs')).toContain(
      'VIDEO_BUDGETS = { landscape: 1000 * KB, portrait: 600 * KB, poster: 5 * KB }',
    )
  })

  it('el original sigue en assets-src/video/ (I-8) y package.json lo procesa con pnpm dlx, sin dependencia nueva', () => {
    expect(read('assets-src/video/videoOriginal.mp4').length).toBe(8_711_051)
    const pkg = JSON.parse(text('package.json')) as {
      scripts: Record<string, string>
      dependencies: Record<string, string>
      devDependencies: Record<string, string>
    }
    expect(pkg.scripts.video).toMatch(
      /^pnpm dlx --package=ffmpeg-static@\S+ --allow-build=ffmpeg-static node scripts\/optimize-video\.mjs$/,
    )
    expect({ ...pkg.dependencies, ...pkg.devDependencies }).not.toHaveProperty('ffmpeg-static')
  })
})

describe('scripts/intro-layer.mjs (D-7)', () => {
  const ok =
    '<div id="intro-volcan" data-intro="" class="intro-layer"><div aria-hidden="true" data-intro-poster="portrait"></div>' +
    '<video aria-hidden="true" preload="none"></video><button type="button">Saltar</button></div><main><h1>Logo</h1></main>'

  it('acepta la capa correcta', () => {
    expect(introLayerProblems(ok)).toEqual([])
  })

  it.each([
    ['sin capa', ok.replace(' data-intro=""', '')],
    ['dos capas', ok + ok],
    ['sin la clase intro-layer', ok.replace('class="intro-layer"', 'class="fixed"')],
    ['video con src', ok.replace('<video ', '<video src="./video/x.mp4" ')],
    ['video con <source>', ok.replace('</video>', '<source src="x.mp4"></video>')],
    ['video con autoplay', ok.replace('<video ', '<video autoplay ')],
    ['video con póster', ok.replace('<video ', '<video poster="x.webp" ')],
    ['video sin preload="none"', ok.replace(' preload="none"', '')],
    ['contenido (un <p>)', ok.replace('<button', '<p>Lorem</p><button')],
    ['texto fuera del botón', ok.replace('<button', 'Cargando<button')],
    ['sin botón', ok.replace(/<button[\s\S]*?<\/button>/, '')],
  ])('rechaza: %s', (_name, markup) => {
    expect(introLayerProblems(markup).length).toBeGreaterThan(0)
  })
})
