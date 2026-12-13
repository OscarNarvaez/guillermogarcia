// T-14 (I-14): los valores null de site.ts no se publican en producción; en desarrollo se ven como "Pendiente".
import { describe, expect, it, vi } from 'vitest'
import { site } from '@/config/site'
import { pendingLinkProps, resolvePending } from '@/lib/pending'

describe('T-14 · resolvePending', () => {
  it('producción: null y undefined no se renderizan', () => {
    expect(resolvePending(null, false)).toEqual({ status: 'hidden' })
    expect(resolvePending(undefined, false)).toEqual({ status: 'hidden' })
  })

  it('desarrollo: null se muestra como "Pendiente"', () => {
    expect(resolvePending(null, true)).toEqual({ status: 'pending', label: 'Pendiente' })
  })

  it('con valor, se usa en ambos modos (también valores "falsy" válidos)', () => {
    expect(resolvePending('https://ejemplo.co', false)).toEqual({
      status: 'ready',
      value: 'https://ejemplo.co',
    })
    expect(resolvePending('https://ejemplo.co', true)).toEqual({
      status: 'ready',
      value: 'https://ejemplo.co',
    })
    expect(resolvePending(0, false)).toEqual({ status: 'ready', value: 0 })
  })

  it('sin modo explícito, sigue a import.meta.env.DEV', () => {
    vi.stubEnv('DEV', false)
    expect(resolvePending(null).status).toBe('hidden')
    vi.stubEnv('DEV', true)
    expect(resolvePending(null).status).toBe('pending')
  })
})

describe('T-14 · pendingLinkProps', () => {
  it('producción: un enlace con href null no se renderiza', () => {
    expect(pendingLinkProps(null, false)).toBeNull()
  })

  it('desarrollo: sin href, con aria-disabled y title "Pendiente"', () => {
    const props = pendingLinkProps(null, true)
    expect(props).toEqual({ 'aria-disabled': true, title: 'Pendiente' })
    expect(props).not.toHaveProperty('href')
  })

  it('con valor: solo el href', () => {
    expect(pendingLinkProps('https://ejemplo.co', false)).toEqual({ href: 'https://ejemplo.co' })
  })

  it('site.ts en producción: WhatsApp y redes con null no generan enlaces', () => {
    const links = [site.whatsapp.number, ...Object.values(site.social)]
    for (const value of links) {
      const props = pendingLinkProps(value, false)
      if (value === null) expect(props).toBeNull()
      else expect(props).toEqual({ href: value })
    }
  })
})
