// Adaptaciones de Aurora (04, tabla de adaptaciones; C-2 del centinela de la Fase 3), con un contexto WebGL2
// simulado que registra las llamadas:
// - Aurora pide su único contexto con failIfMajorPerformanceCaveat; si el navegador lo niega (sin aceleración),
//   el canvas queda vacío y no pasa nada más (se ve el degradado de respaldo);
// - con KHR_parallel_shader_compile, no consulta LINK_STATUS (que bloquea el hilo principal hasta terminar de
//   compilar) hasta que COMPLETION_STATUS_KHR dice que está listo, y no dibuja antes;
// - sin la extensión, se comporta como el original (LINK_STATUS en el momento);
// - si se desmonta a mitad del enlazado, libera el programa y sus shaders.
import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Aurora from '@/components/reactbits/Aurora'

const LINK_STATUS = 0x8b82
const ACTIVE_UNIFORMS = 0x8b86
const COMPLETION_STATUS_KHR = 0x91b1

/** Contexto WebGL2 simulado: cada método registra su nombre en `calls`. */
function fakeGl({ parallel, completeAfter = 0 }: { parallel: boolean; completeAfter?: number }) {
  const calls: string[] = []
  let polls = 0
  const extension = { COMPLETION_STATUS_KHR }
  const constants: Record<string, number> = {
    LINK_STATUS,
    ACTIVE_UNIFORMS,
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    ARRAY_BUFFER: 3,
    STATIC_DRAW: 4,
    FLOAT: 5,
    TRIANGLES: 6,
  }
  const gl = new Proxy(constants, {
    get(target, key: string) {
      if (key in target) return target[key]
      return (...args: unknown[]) => {
        calls.push(key)
        switch (key) {
          case 'getExtension':
            return args[0] === 'KHR_parallel_shader_compile' && parallel ? extension : null
          case 'getProgramParameter':
            if (args[1] === COMPLETION_STATUS_KHR) {
              polls += 1
              calls.push('COMPLETION_STATUS_KHR')
              return polls > completeAfter
            }
            if (args[1] === LINK_STATUS) {
              calls.push('LINK_STATUS')
              return true
            }
            return 0
          case 'createShader':
          case 'createProgram':
          case 'createBuffer':
          case 'createVertexArray':
            return {}
          default:
            return undefined
        }
      }
    },
  })
  return { gl, calls }
}

describe('Aurora · contexto acelerado y shader sin bloquear (adaptaciones GGR)', () => {
  let frames: FrameRequestCallback[] = []
  const restore: (() => void)[] = []
  let getContext: ReturnType<typeof vi.spyOn>

  function define(target: object, key: string, value: unknown) {
    const previous = Object.getOwnPropertyDescriptor(target, key)
    Object.defineProperty(target, key, { configurable: true, writable: true, value })
    restore.push(() => {
      if (previous) Object.defineProperty(target, key, previous)
      else Reflect.deleteProperty(target, key)
    })
  }

  /** Ejecuta los rAF pendientes (una vuelta). */
  function flushFrame() {
    const pending = frames
    frames = []
    for (const callback of pending) callback(performance.now())
  }

  function useGl(gl: unknown) {
    getContext.mockImplementation(((type: string) => (type === 'webgl2' ? gl : null)) as never)
  }

  beforeEach(() => {
    frames = []
    define(window, 'requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback),
    )
    define(window, 'cancelAnimationFrame', () => undefined)
    define(
      window,
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
  })

  afterEach(() => {
    getContext.mockRestore()
    for (const undo of restore.splice(0).reverse()) undo()
  })

  it('pide un solo contexto webgl2 con failIfMajorPerformanceCaveat; si no lo obtiene, el canvas queda vacío', () => {
    useGl(null)
    const { container } = render(<Aurora lightMode />)
    const webglCalls = getContext.mock.calls.filter((call: unknown[]) => call[0] === 'webgl2')
    expect(webglCalls).toHaveLength(1)
    expect(webglCalls[0]?.[1]).toMatchObject({ failIfMajorPerformanceCaveat: true })
    expect(container.querySelector('canvas')).toBeInTheDocument()
    expect(frames).toHaveLength(0)
  })

  it('con KHR_parallel_shader_compile: no consulta LINK_STATUS ni dibuja hasta que el shader está listo', () => {
    const { gl, calls } = fakeGl({ parallel: true, completeAfter: 2 })
    useGl(gl)
    render(<Aurora lightMode />)
    expect(calls).toContain('linkProgram')
    // Ni COMPILE_STATUS ni LINK_STATUS durante el montaje: son las consultas que bloquean.
    expect(calls).not.toContain('getShaderParameter')
    expect(calls).not.toContain('LINK_STATUS')
    expect(calls).not.toContain('drawArrays')

    flushFrame()
    flushFrame()
    expect(calls.filter((call) => call === 'COMPLETION_STATUS_KHR')).toHaveLength(2)
    expect(calls).not.toContain('LINK_STATUS')
    expect(calls).not.toContain('drawArrays')

    flushFrame()
    const linked = calls.indexOf('LINK_STATUS')
    expect(linked).toBeGreaterThan(calls.lastIndexOf('COMPLETION_STATUS_KHR'))
    expect(calls.indexOf('drawArrays')).toBeGreaterThan(linked)
  })

  it('sin la extensión: enlaza en el momento, como el original', () => {
    const { gl, calls } = fakeGl({ parallel: false })
    useGl(gl)
    render(<Aurora lightMode />)
    expect(calls).toContain('LINK_STATUS')
    expect(calls).not.toContain('COMPLETION_STATUS_KHR')
    expect(calls).toContain('drawArrays')
  })

  it('si se desmonta a mitad del enlazado, libera el programa y sus shaders', () => {
    const { gl, calls } = fakeGl({ parallel: true, completeAfter: 10 })
    useGl(gl)
    const { unmount } = render(<Aurora lightMode />)
    flushFrame()
    unmount()
    expect(calls.filter((call) => call === 'deleteShader')).toHaveLength(2)
    expect(calls).toContain('deleteProgram')
    expect(calls).not.toContain('LINK_STATUS')
  })
})
