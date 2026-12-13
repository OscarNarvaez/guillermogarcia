// Genera los derivados de marca en public/img/brand/ a partir del original de assets-src/brand/.
// Uso: `pnpm images`. El original NUNCA se modifica (I-8); solo se lee.
//
// Salidas:
//   logo-{480,720,960,1440}.{avif,webp}   logo del hero (LCP), con transparencia
//   favicon-32.png, favicon-192.png, apple-touch-icon.png (180), icon-512.png   monograma "GGR" sobre cream
//   og-image.jpg (1200×630)            logo centrado sobre cream, para vistas previas (WhatsApp, Facebook, X)
//
// Presupuestos (docs/wiki/05-rendimiento.md, 1 KB = 1000 B): logo 480 ≤ 40 KB, logo 720 ≤ 50 KB,
// logo 960 y 1440 ≤ 80 KB, cualquier otra imagen ≤ 200 KB. Si algo se pasa, el script termina con error.

import { mkdir, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const SOURCE = fileURLToPath(
  new URL('../assets-src/brand/guillermoGarciaRealpeE.png', import.meta.url),
)
const OUT_DIR = fileURLToPath(new URL('../public/img/brand/', import.meta.url))

/** `cream` de la paleta (src/index.css; el test T-2 comprueba que es de la paleta). Fondo de favicons e imagen OG. */
const CREAM_HEX = '#F7F8F3'
const CREAM = {
  r: Number.parseInt(CREAM_HEX.slice(1, 3), 16),
  g: Number.parseInt(CREAM_HEX.slice(3, 5), 16),
  b: Number.parseInt(CREAM_HEX.slice(5, 7), 16),
}

const KB = 1000
const BUDGET_MOBILE = 40 * KB
const BUDGET_MOBILE_HIDPI = 50 * KB
const BUDGET_DESKTOP = 80 * KB
const BUDGET_OTHER = 200 * KB

/**
 * Anchos y calidades del logo. El original mide 1443×774 (proporción 1443/774) y sharp conserva la
 * proporción al redimensionar solo por ancho. El coste lo domina el canal alfa (el paisaje tiene
 * muchas separaciones transparentes), por eso la calidad baja a medida que crece el ancho: a más
 * píxeles por punto de pantalla, menos se nota. Valores comprobados a simple vista (recortes al 200 %).
 * Estos anchos deben coincidir con `site.logo.widths` (src/config/site.ts).
 */
const LOGO_VARIANTS = [
  {
    width: 480,
    budget: BUDGET_MOBILE,
    avif: { quality: 60 },
    webp: { quality: 78, alphaQuality: 70 },
  },
  {
    // Móviles de 360–414 px con DPR 2 (≈ 650–770 px): sin esta variante saltaban a la de 960.
    width: 720,
    budget: BUDGET_MOBILE_HIDPI,
    avif: { quality: 56 },
    webp: { quality: 72, alphaQuality: 65 },
  },
  {
    width: 960,
    budget: BUDGET_DESKTOP,
    avif: { quality: 52 },
    webp: { quality: 70, alphaQuality: 60 },
  },
  {
    width: 1440,
    budget: BUDGET_DESKTOP,
    avif: { quality: 45 },
    webp: { quality: 60, alphaQuality: 40 },
  },
]

/**
 * Monograma "GGR" (letras + paisaje): ocupa las filas 0–436 del original; entre las filas 437 y 448
 * hay una franja totalmente transparente que lo separa del texto "GUILLERMO GARCÍA REALPE".
 * Después del recorte, `trim` quita los márgenes transparentes.
 */
const MONOGRAM_HEIGHT = 437

/** Iconos cuadrados: tamaño en px y margen relativo alrededor del monograma. */
const ICONS = [
  { file: 'favicon-32.png', size: 32, margin: 0.03 },
  { file: 'favicon-192.png', size: 192, margin: 0.08 },
  { file: 'apple-touch-icon.png', size: 180, margin: 0.1 },
  { file: 'icon-512.png', size: 512, margin: 0.08 },
]

const OG = { file: 'og-image.jpg', width: 1200, height: 630, logoBox: { width: 1000, height: 480 } }

/** @type {{ file: string, bytes: number, budget: number }[]} */
const report = []

/** @param {string} file @param {number} budget */
async function record(file, budget) {
  const { size } = await stat(OUT_DIR + file)
  report.push({ file, bytes: size, budget })
}

/**
 * Redimensiona el logo y pone en `cream` el RGB de los píxeles 100 % transparentes. Ese RGB no se ve
 * (alfa = 0), pero el redimensionado lo deja en negro y los codificadores lo comprimen igual; en
 * `cream` cuesta menos. Los bordes semitransparentes no se tocan.
 * @param {number} width
 */
async function resizedLogo(width) {
  const { data, info } = await sharp(SOURCE)
    .resize({ width })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) {
      data[i] = CREAM.r
      data[i + 1] = CREAM.g
      data[i + 2] = CREAM.b
    }
  }
  return () => sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
}

async function buildLogos() {
  for (const variant of LOGO_VARIANTS) {
    const image = await resizedLogo(variant.width)
    const base = `logo-${variant.width}`
    await image()
      .avif({ ...variant.avif, effort: 9, chromaSubsampling: '4:4:4' })
      .toFile(`${OUT_DIR}${base}.avif`)
    await record(`${base}.avif`, variant.budget)
    await image()
      .webp({ ...variant.webp, effort: 6, smartSubsample: true, exact: true })
      .toFile(`${OUT_DIR}${base}.webp`)
    await record(`${base}.webp`, variant.budget)
  }
}

async function monogram() {
  const cropped = await sharp(SOURCE)
    .extract({ left: 0, top: 0, width: 1443, height: MONOGRAM_HEIGHT })
    .png()
    .toBuffer()
  return sharp(cropped).trim().png().toBuffer()
}

async function buildIcons() {
  const mark = await monogram()
  for (const icon of ICONS) {
    const inner = Math.max(1, Math.round(icon.size * (1 - 2 * icon.margin)))
    const resized = await sharp(mark)
      .resize({ width: inner, height: inner, fit: 'inside' })
      .png()
      .toBuffer()
    const { width = inner, height = inner } = await sharp(resized).metadata()
    const composed = await sharp({
      create: { width: icon.size, height: icon.size, channels: 3, background: CREAM_HEX },
    })
      .composite([
        {
          input: resized,
          left: Math.round((icon.size - width) / 2),
          top: Math.round((icon.size - height) / 2),
        },
      ])
      .png()
      .toBuffer()
    // sharp aplica `flatten` antes que `composite` dentro de una misma cadena: se aplana en un segundo
    // paso para que el icono sea opaco (iOS rellena de negro la transparencia de apple-touch-icon).
    await sharp(composed)
      .flatten({ background: CREAM_HEX })
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toFile(OUT_DIR + icon.file)
    await record(icon.file, BUDGET_OTHER)
  }
}

async function buildOgImage() {
  const logo = await sharp(SOURCE)
    .resize({ width: OG.logoBox.width, height: OG.logoBox.height, fit: 'inside' })
    .png()
    .toBuffer()
  const { width = 0, height = 0 } = await sharp(logo).metadata()
  await sharp({
    create: { width: OG.width, height: OG.height, channels: 3, background: CREAM_HEX },
  })
    .composite([
      {
        input: logo,
        left: Math.round((OG.width - width) / 2),
        top: Math.round((OG.height - height) / 2),
      },
    ])
    .jpeg({ quality: 85, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(OUT_DIR + OG.file)
  await record(OG.file, BUDGET_OTHER)
}

await mkdir(OUT_DIR, { recursive: true })
await buildLogos()
await buildIcons()
await buildOgImage()

/** @param {number} bytes */
const fmt = (bytes) => `${(bytes / KB).toFixed(1)} KB`
let failed = false
console.log('\nDerivados de marca en public/img/brand/ (1 KB = 1000 B)\n')
console.log(`${'Archivo'.padEnd(24)}${'Tamaño'.padStart(10)}${'Límite'.padStart(10)}  Estado`)
for (const { file, bytes, budget } of report) {
  const ok = bytes <= budget
  failed ||= !ok
  console.log(
    `${file.padEnd(24)}${fmt(bytes).padStart(10)}${fmt(budget).padStart(10)}  ${ok ? 'OK' : 'EXCEDE'}`,
  )
}
if (failed) {
  console.error('\nAlgún derivado excede su presupuesto (docs/wiki/05-rendimiento.md).')
  process.exit(1)
}
