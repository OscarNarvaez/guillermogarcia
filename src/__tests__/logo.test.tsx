// T-4 (I-4) y docs/wiki/05-rendimiento.md (reglas 2 y 3): imágenes con alt/width/height; logo LCP sin lazy
// y precargado con los mismos `imagesrcset`/`imagesizes` que usa el <picture>.
import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'
import App from '@/App'
import { site } from '@/config/site'

/** Quita `./` o `/` iniciales de cada candidato de un srcset (index.html usa `/`, que Vite reescribe). */
function normalizeSrcSet(srcset: string | null): string[] {
  return (srcset ?? '').split(',').map((candidate) => candidate.trim().replace(/^(?:\.\/|\/)/, ''))
}

describe('T-4 · imágenes', () => {
  it('toda <img> tiene alt, width y height', () => {
    const { container } = render(<App />)
    const images = container.querySelectorAll('img')
    expect(images.length).toBeGreaterThan(0)
    for (const image of images) {
      expect(image).toHaveAttribute('alt')
      expect(Number(image.getAttribute('width'))).toBeGreaterThan(0)
      expect(Number(image.getAttribute('height'))).toBeGreaterThan(0)
    }
  })

  it('el logo del hero es el <h1>, con la proporción del original, prioridad alta y sin lazy', () => {
    render(<App />)
    const logo = screen.getByRole('img', { name: site.logo.alt })
    expect(logo.closest('h1')).not.toBeNull()
    expect(logo).toHaveAttribute('width', '1443')
    expect(logo).toHaveAttribute('height', '774')
    expect(logo).toHaveAttribute('fetchpriority', 'high')
    expect(logo).not.toHaveAttribute('loading', 'lazy')
  })
})

describe('monograma de la navbar (01-marca, 05-rendimiento)', () => {
  it('está en el primer pantallazo: sin lazy, con width/height de la proporción del recorte y alt vacío', () => {
    const { container } = render(<App />)
    const img = container.querySelector('header button picture img')
    expect(img).not.toBeNull()
    expect(img).toHaveAttribute('alt', '')
    expect(img).toHaveAttribute('width', String(site.monogram.width))
    expect(img).toHaveAttribute('height', String(site.monogram.height))
    expect(img).not.toHaveAttribute('loading', 'lazy')
    expect(img?.closest('button')).toHaveAccessibleName(new RegExp(site.name))
  })

  it('usa monogram-*.{avif,webp} (no el logo completo), con los anchos de site.ts', () => {
    const { container } = render(<App />)
    const picture = container.querySelector('header button picture')
    for (const format of ['avif', 'webp']) {
      const srcset = picture
        ?.querySelector(`source[type="image/${format}"]`)
        ?.getAttribute('srcset')
      expect(normalizeSrcSet(srcset ?? null)).toEqual(
        site.monogram.widths.map((width) => `img/brand/monogram-${width}.${format} ${width}w`),
      )
    }
    expect(site.monogram.widths).toEqual([160, 320])
  })

  it('los archivos existen en public/ y respetan el presupuesto de 12 KB por variante', () => {
    for (const width of site.monogram.widths) {
      for (const format of ['avif', 'webp']) {
        const file = resolve(process.cwd(), `public/${site.monogram.basePath}-${width}.${format}`)
        expect(existsSync(file), file).toBe(true)
        expect(statSync(file).size, file).toBeLessThanOrEqual(12_000)
      }
    }
  })
})

describe('preload del LCP en index.html', () => {
  const doc = new DOMParser().parseFromString(indexHtml, 'text/html')
  const preload = doc.querySelector('link[rel="preload"][as="image"]')

  it('existe, es AVIF y tiene fetchpriority="high"', () => {
    // Documento de DOMParser (sin `defaultView`): se comparan atributos sin jest-dom.
    expect(preload).not.toBeNull()
    expect(preload?.getAttribute('type')).toBe('image/avif')
    expect(preload?.getAttribute('fetchpriority')).toBe('high')
  })

  it('imagesrcset e imagesizes coinciden con el <source> AVIF del logo', () => {
    const { container } = render(<App />)
    const avif = container.querySelector('h1 source[type="image/avif"]')
    expect(normalizeSrcSet(preload?.getAttribute('imagesrcset') ?? null)).toEqual(
      normalizeSrcSet(avif?.getAttribute('srcset') ?? null),
    )
    expect(preload?.getAttribute('imagesizes')).toBe(avif?.getAttribute('sizes'))
  })
})
