import { afterEach, describe, expect, it, vi } from 'vitest'
import { esErrorDeVersion, importar, MENSAJE_VERSION_NUEVA } from './modulos'

const almacen = new Map<string, string>()
vi.stubGlobal('sessionStorage', {
  getItem: (k: string) => almacen.get(k) ?? null,
  setItem: (k: string, v: string) => void almacen.set(k, v),
})
const reload = vi.fn()
vi.stubGlobal('window', { location: { reload } })

describe('Carga diferida tolerante a nuevas versiones', () => {
  afterEach(() => { almacen.clear(); reload.mockClear() })

  it('reconoce los errores de archivo de versión anterior', () => {
    expect(esErrorDeVersion(new TypeError('Failed to fetch dynamically imported module: https://x/assets/pdf-abc.js'))).toBe(true)
    expect(esErrorDeVersion(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(esErrorDeVersion(new Error('Otro error'))).toBe(false)
  })

  it('recarga una sola vez y luego informa sin entrar en bucle', async () => {
    const falla = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module: x'))
    await expect(importar(falla)).rejects.toThrow(MENSAJE_VERSION_NUEVA)
    expect(reload).toHaveBeenCalledTimes(1)
    await expect(importar(falla)).rejects.toThrow(/Recargue la página/)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('no interfiere con otros errores ni con cargas correctas', async () => {
    await expect(importar(() => Promise.resolve(42))).resolves.toBe(42)
    await expect(importar(() => Promise.reject(new Error('fallo de red')))).rejects.toThrow('fallo de red')
    expect(reload).not.toHaveBeenCalled()
  })
})
