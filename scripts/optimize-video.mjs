// Genera los derivados de la pantalla de carga (intro del volcán) en public/video/ a partir del original
// de assets-src/video/. Uso: `pnpm video`. El original NUNCA se modifica (I-8); solo se lee.
// docs/wiki/02-arquitectura.md («Video de la intro») y docs/wiki/05-rendimiento.md (presupuestos).
//
// Salidas (todas sin audio, recortadas a INTRO_SECONDS, `faststart` y sin metadatos):
//   intro-landscape.av1.mp4 / intro-landscape.h264.mp4   1280×720 (escritorio y móviles en horizontal)
//   intro-portrait.av1.mp4  / intro-portrait.h264.mp4    540×960, recorte vertical centrado (móviles)
//   intro-poster-landscape.webp (192×108) / intro-poster-portrait.webp (108×192)   primer fotograma
//
// Formatos: AV1 primero (el más ligero; Chrome, Edge, Firefox, Opera y Safari 17+ con decodificador AV1) y
// H.264 High de respaldo (todos los navegadores, incluido cualquier Safari/iOS). La app elige con `canPlayType` y
// la orientación (pickIntroSource, src/content/intro.ts). VP9 no aporta nada: quien lo decodifica también decodifica AV1.
// El póster es diminuto a propósito: a pantalla completa, su tamaño intrínseco (≤ 192×108 = 20 736 px, la mitad
// que el logo a 320 px de ancho) y su entropía baja impiden que Chrome lo tome como LCP en lugar del logo (05, «LCP
// con la intro»). Se muestra desenfocado (src/index.css), así que su calidad baja no se nota.
//
// ffmpeg: el repo no lo instala (el CI no lo necesita: los derivados se versionan). El script lo busca en:
//   1. la variable FFMPEG_PATH;
//   2. el paquete `ffmpeg-static` que pone en el PATH `pnpm dlx` (así lo ejecuta `pnpm video`, sin tocar
//      package.json ni el lockfile; `--allow-build=ffmpeg-static` autoriza su script de instalación, que
//      descarga el binario de ffmpeg 6.1.1);
//   3. `ffmpeg` en el PATH del sistema.
// Presupuestos (1 KB = 1000 B): escritorio ≤ 1000 KB y móvil ≤ 600 KB por formato, póster ≤ 5 KB. Si algo
// se pasa, el script termina con error (check-size.mjs lo vuelve a comprobar en cada `pnpm check`).

import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { mp4Info } from './media-info.mjs'

const SOURCE = fileURLToPath(new URL('../assets-src/video/videoOriginal.mp4', import.meta.url))
const OUT_DIR = fileURLToPath(new URL('../public/video/', import.meta.url))

/**
 * Segundos del original que se publican: la erupción completa hasta que la lava cubre toda la pantalla
 * (≈ 3,1 s) y unas décimas más. El resto del original (hasta 4,23 s) es lava quieta. Con el
 * desvanecimiento (0,9 s) la intro queda por debajo de 5 s (WCAG 2.2.2). Debe coincidir con
 * `INTRO_VIDEO_SECONDS` de src/lib/intro.ts (lo comprueba intro-media.test.ts).
 */
export const INTRO_SECONDS = 3.3

const KB = 1000
export const VIDEO_BUDGETS = { landscape: 1000 * KB, portrait: 600 * KB, poster: 5 * KB }

/** Filtros de cada orientación: escala de alta calidad y, en vertical, recorte centrado 9:16. */
const ORIENTATIONS = [
  {
    name: 'landscape',
    width: 1280,
    height: 720,
    poster: { width: 192, height: 108 },
    filter: 'scale=1280:720:flags=lanczos,setsar=1',
  },
  {
    name: 'portrait',
    width: 540,
    height: 960,
    poster: { width: 108, height: 192 },
    // 1080 × 9/16 = 607,5 → 608 px de ancho, centrados (el volcán está en el centro del original).
    filter: 'crop=608:1080:(iw-608)/2:0,scale=540:960:flags=lanczos,setsar=1',
  },
]

/** Calidades comprobadas a simple vista (dibujo animado de colores planos; `-tune animation` en H.264). */
const CODECS = [
  {
    suffix: 'av1',
    args: ['-c:v', 'libaom-av1', '-crf', '40', '-b:v', '0', '-cpu-used', '3', '-row-mt', '1'],
  },
  {
    suffix: 'h264',
    args: [
      ...['-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', '27'],
      ...['-profile:v', 'high', '-x264-params', 'info=0'],
    ],
  },
]

/** Opciones comunes: sin audio ni metadatos, 4:2:0, `moov` al principio y salida reproducible. */
const COMMON = [
  ...['-an', '-sn', '-dn', '-map_metadata', '-1', '-map_chapters', '-1'],
  ...['-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart'],
  ...['-fflags', '+bitexact', '-flags:v', '+bitexact'],
]

/** Ruta de ffmpeg (ver la cabecera). */
function findFfmpeg() {
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
    if (!/node_modules[\\/]\.bin[\\/]?$/.test(dir)) continue
    const candidate = path.join(dir, '..', 'ffmpeg-static', exe)
    if (existsSync(candidate)) return candidate
  }
  const probe = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' })
  if (probe.status === 0) return 'ffmpeg'
  throw new Error(
    'No se encontró ffmpeg. Ejecuta `pnpm video` (lo obtiene con pnpm dlx) o define FFMPEG_PATH.',
  )
}

/** @param {string} ffmpeg @param {string[]} args */
function run(ffmpeg, args) {
  const result = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: 'inherit',
  })
  if (result.status !== 0) throw new Error(`ffmpeg terminó con código ${result.status}`)
}

const ffmpeg = findFfmpeg()
await mkdir(OUT_DIR, { recursive: true })
/** @type {string[]} */
const problems = []

for (const orientation of ORIENTATIONS) {
  const budget = VIDEO_BUDGETS[/** @type {'landscape' | 'portrait'} */ (orientation.name)]
  for (const codec of CODECS) {
    const file = path.join(OUT_DIR, `intro-${orientation.name}.${codec.suffix}.mp4`)
    await rm(file, { force: true })
    run(ffmpeg, [
      ...['-i', SOURCE, '-t', String(INTRO_SECONDS), '-vf', orientation.filter],
      ...codec.args,
      ...COMMON,
      file,
    ])
    const { size } = await stat(file)
    const info = mp4Info(await readFile(file))
    const video = info.tracks.filter((track) => track.handler === 'vide')
    console.log(
      `${path.basename(file)}: ${(size / KB).toFixed(1)} KB, ${info.duration.toFixed(2)} s, ` +
        `${video[0]?.width}×${video[0]?.height}, pistas ${info.tracks.map((t) => t.handler).join('+')}`,
    )
    if (size > budget) problems.push(`${path.basename(file)} pesa ${size} B (límite ${budget})`)
    if (info.tracks.length !== 1 || video.length !== 1)
      problems.push(`${path.basename(file)} debe tener solo una pista de video (sin audio)`)
  }

  // Póster: primer fotograma, diminuto (ver la cabecera).
  const { poster: posterSize } = orientation
  const poster = path.join(OUT_DIR, `intro-poster-${orientation.name}.webp`)
  run(ffmpeg, [
    ...['-i', SOURCE, '-frames:v', '1'],
    ...[
      '-vf',
      `${orientation.filter},scale=${posterSize.width}:${posterSize.height}:flags=lanczos`,
    ],
    ...['-c:v', 'libwebp', '-quality', '55', '-compression_level', '6'],
    ...['-map_metadata', '-1', '-fflags', '+bitexact', '-flags:v', '+bitexact'],
    poster,
  ])
  const { size } = await stat(poster)
  console.log(`${path.basename(poster)}: ${(size / KB).toFixed(1)} KB`)
  if (size > VIDEO_BUDGETS.poster)
    problems.push(`${path.basename(poster)} pesa ${size} B (límite ${VIDEO_BUDGETS.poster})`)
}

if (problems.length) {
  for (const problem of problems) console.error(`✘ ${problem}`)
  process.exit(1)
}
console.log('Derivados de la intro dentro de presupuesto.')
