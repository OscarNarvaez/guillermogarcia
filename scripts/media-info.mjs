// Lectura mínima de los derivados de la intro para D-5 (check-size.mjs) y para optimize-video.mjs. Funciones
// puras, separadas para poder probarlas (src/__tests__/intro-media.test.ts):
// - mp4Info: duración, medidas y pistas (tipo y códec) de un MP4 (ISO BMFF). Solo recorre las cajas necesarias:
//   moov → mvhd, y trak → tkhd, mdia → hdlr y mdia → minf → stbl → stsd.
// - webpSize: ancho y alto de un WebP (VP8, VP8L o VP8X), leídos de la cabecera.

/** Cajas contenedoras que hay que abrir para llegar a mvhd, tkhd, hdlr y stsd. */
const CONTAINERS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl'])

/**
 * @typedef {object} Mp4Track
 * @property {string} handler Tipo de pista (`vide`, `soun`…).
 * @property {string} codec Primera entrada de `stsd` (`avc1`, `av01`, `mp4a`…).
 * @property {number} width Ancho de la pista en px (0 en las de audio).
 * @property {number} height Alto de la pista en px.
 */

/**
 * @typedef {object} Mp4Info
 * @property {number} duration Duración en segundos (`mvhd`).
 * @property {Mp4Track[]} tracks
 * @property {boolean} faststart `moov` va antes que `mdat` (se puede reproducir mientras se descarga).
 */

/**
 * Cajas de primer nivel de un tramo: `{ type, start, end }` (start = inicio del contenido).
 * @param {Buffer} buffer @param {number} from @param {number} to
 */
function boxes(buffer, from, to) {
  /** @type {{ type: string, start: number, end: number }[]} */
  const found = []
  let offset = from
  while (offset + 8 <= to) {
    let size = buffer.readUInt32BE(offset)
    const type = buffer.toString('latin1', offset + 4, offset + 8)
    let header = 8
    if (size === 1) {
      size = Number(buffer.readBigUInt64BE(offset + 8))
      header = 16
    } else if (size === 0) {
      size = to - offset
    }
    if (size < header || offset + size > to) break
    found.push({ type, start: offset + header, end: offset + size })
    offset += size
  }
  return found
}

/**
 * @param {Buffer} buffer Contenido completo del archivo.
 * @returns {Mp4Info}
 */
export function mp4Info(buffer) {
  const top = boxes(buffer, 0, buffer.length)
  const moov = top.find((box) => box.type === 'moov')
  const mdat = top.findIndex((box) => box.type === 'mdat')
  if (!moov) throw new Error('El MP4 no tiene caja moov')

  let duration = 0
  /** @type {Mp4Track[]} */
  const tracks = []

  /** @param {number} start @param {number} end @param {Mp4Track | null} track */
  function walk(start, end, track) {
    for (const box of boxes(buffer, start, end)) {
      if (box.type === 'mvhd') {
        const version = buffer.readUInt8(box.start)
        const timescale = buffer.readUInt32BE(box.start + (version === 1 ? 20 : 12))
        const length =
          version === 1
            ? Number(buffer.readBigUInt64BE(box.start + 24))
            : buffer.readUInt32BE(box.start + 16)
        duration = timescale ? length / timescale : 0
      } else if (box.type === 'trak') {
        const next = { handler: '', codec: '', width: 0, height: 0 }
        walk(box.start, box.end, next)
        tracks.push(next)
      } else if (box.type === 'tkhd' && track) {
        const version = buffer.readUInt8(box.start)
        // Tras versión/flags: tiempos, trackID, reservado, duración, reservado, capa, grupo, volumen,
        // reservado y matriz (36 B); luego ancho y alto en 16.16.
        const dims = box.start + (version === 1 ? 88 : 76)
        track.width = buffer.readUInt32BE(dims) / 65536
        track.height = buffer.readUInt32BE(dims + 4) / 65536
      } else if (box.type === 'hdlr' && track) {
        track.handler = buffer.toString('latin1', box.start + 8, box.start + 12)
      } else if (box.type === 'stsd' && track) {
        // versión/flags (4) + número de entradas (4) + primera entrada: tamaño (4) + tipo (4).
        track.codec = buffer.toString('latin1', box.start + 12, box.start + 16)
      } else if (CONTAINERS.has(box.type)) {
        walk(box.start, box.end, track)
      }
    }
  }

  walk(moov.start, moov.end, null)
  const moovIndex = top.indexOf(moov)
  return { duration, tracks, faststart: mdat === -1 || moovIndex < mdat }
}

/**
 * Medidas de un WebP a partir de su cabecera. `null` si no es un WebP reconocible.
 * @param {Buffer} buffer
 * @returns {{ width: number, height: number } | null}
 */
export function webpSize(buffer) {
  if (buffer.length < 30) return null
  if (buffer.toString('latin1', 0, 4) !== 'RIFF' || buffer.toString('latin1', 8, 12) !== 'WEBP')
    return null
  const chunk = buffer.toString('latin1', 12, 16)
  if (chunk === 'VP8X') {
    // Lienzo: ancho − 1 y alto − 1 en 24 bits little-endian.
    return { width: buffer.readUIntLE(24, 3) + 1, height: buffer.readUIntLE(27, 3) + 1 }
  }
  if (chunk === 'VP8 ') {
    // Fotograma clave: 3 B de etiqueta, código de inicio 9d 01 2a y medidas de 14 bits.
    if (buffer[23] !== 0x9d || buffer[24] !== 0x01 || buffer[25] !== 0x2a) return null
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff }
  }
  if (chunk === 'VP8L') {
    // Firma 0x2f y luego ancho − 1 y alto − 1 en 14 bits cada uno.
    if (buffer[20] !== 0x2f) return null
    const bits = buffer.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  return null
}
