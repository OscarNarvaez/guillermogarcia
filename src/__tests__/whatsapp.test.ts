// Enlace de WhatsApp construido y saneado en src/lib/whatsapp.ts (03-secciones, 01-marca; I-14 con null).
import { describe, expect, it } from 'vitest'
import { site } from '@/config/site'
import { siteWhatsappUrl, whatsappUrl } from '@/lib/whatsapp'

describe('whatsappUrl()', () => {
  it('null → null (el componente decide con pending.ts)', () => {
    expect(whatsappUrl(null, 'Hola')).toBeNull()
    expect(site.whatsapp.number).toBeNull()
    expect(siteWhatsappUrl()).toBeNull()
  })

  it('deja solo los dígitos del número (+, espacios, guiones, puntos, paréntesis)', () => {
    expect(whatsappUrl('+57 (300) 123-45.67')).toBe('https://wa.me/573001234567')
    expect(whatsappUrl('573001234567')).toBe('https://wa.me/573001234567')
  })

  it('quita el prefijo internacional 00', () => {
    expect(whatsappUrl('0057 300 123 4567')).toBe('https://wa.me/573001234567')
  })

  it('rechaza números que wa.me no admite (cortos, largos, sin indicativo o sin dígitos)', () => {
    for (const bad of [
      '',
      '   ',
      'abc',
      '1234567',
      '1234567890123456',
      '0300123456',
      '+0 300 123 4567',
    ]) {
      expect(() => whatsappUrl(bad, 'Hola')).toThrow(/no es un número internacional válido/)
    }
  })

  it('rechaza un celular colombiano de 10 dígitos sin el indicativo 57, con un error claro', () => {
    for (const bad of ['3001234567', '300 123 4567', '(300) 123-4567', '321.555.0000']) {
      expect(() => whatsappUrl(bad, 'Hola')).toThrow(
        /celular colombiano sin el indicativo de país.*57 \+ 10 dígitos/,
      )
    }
  })

  it('con indicativo 57 exige 10 dígitos de celular (3…) o fijo (60…)', () => {
    for (const bad of ['57 300 123 456', '57 300 123 45678', '57 200 123 4567', '57 61 234 5678']) {
      expect(() => whatsappUrl(bad)).toThrow(/no es un número colombiano válido/)
    }
    expect(whatsappUrl('+57 321 555 0000')).toBe('https://wa.me/573215550000')
    expect(whatsappUrl('+57 602 123 4567')).toBe('https://wa.me/576021234567')
  })

  it('P-5 (Fase 2) · con + o 00 delante, un número extranjero de 10 dígitos que empieza por 3 se acepta', () => {
    expect(whatsappUrl('+32 2 123 45 67')).toBe('https://wa.me/3221234567')
    expect(whatsappUrl(' +36 1 234 5678')).toBe('https://wa.me/3612345678')
    expect(whatsappUrl('0032 2 123 45 67')).toBe('https://wa.me/3221234567')
    // Sin prefijo internacional sigue siendo, con mucha más probabilidad, un celular colombiano sin el 57.
    expect(() => whatsappUrl('32 2 123 45 67')).toThrow(/celular colombiano sin el indicativo/)
  })

  it('acepta números internacionales de otros países con su indicativo', () => {
    expect(whatsappUrl('+1 (202) 555-0123')).toBe('https://wa.me/12025550123')
    expect(whatsappUrl('+34 612 345 678')).toBe('https://wa.me/34612345678')
    expect(whatsappUrl('+593 99 123 4567')).toBe('https://wa.me/593991234567')
  })

  it('codifica el mensaje (tildes, ñ, ¿?, &, #, espacios y saltos de línea) en ?text=', () => {
    const url = whatsappUrl('573001234567', ' ¿Hola, Nariño? Señal & #Nariño\nGracias ')
    expect(url).toBe(
      'https://wa.me/573001234567?text=%C2%BFHola%2C%20Nari%C3%B1o%3F%20Se%C3%B1al%20%26%20%23Nari%C3%B1o%0AGracias',
    )
    const parsed = new URL(url ?? '')
    expect(parsed.origin).toBe('https://wa.me')
    expect(parsed.pathname).toBe('/573001234567')
    expect(parsed.searchParams.get('text')).toBe('¿Hola, Nariño? Señal & #Nariño\nGracias')
    expect([...parsed.searchParams.keys()]).toEqual(['text'])
  })

  it('sin mensaje (o solo espacios), sin ?text=', () => {
    expect(whatsappUrl('573001234567', '')).toBe('https://wa.me/573001234567')
    expect(whatsappUrl('573001234567', '   ')).toBe('https://wa.me/573001234567')
  })

  it('el mensaje de site.ts se codifica completo', () => {
    const url = new URL(whatsappUrl('573001234567', site.whatsapp.message) ?? '')
    expect(url.searchParams.get('text')).toBe(site.whatsapp.message)
  })
})
