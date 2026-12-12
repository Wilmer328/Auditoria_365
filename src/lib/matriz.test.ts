import { describe, expect, it } from 'vitest'
import { codigosCelda, fronteras } from './matriz'

describe('Matriz de riesgos', () => {
  it('marca el contorno solo donde cambia el nivel', () => {
    expect(fronteras(1, 1)).toEqual({ arriba: false, derecha: false }) // 1 bajo: vecinos 2 y 2, también bajos
    expect(fronteras(1, 4)).toEqual({ arriba: true, derecha: true }) // 4 bajo: vecinos 8 y 5, medios
    expect(fronteras(3, 3)).toEqual({ arriba: true, derecha: true }) // 9 medio: vecinos 12 y 12, altos
    expect(fronteras(4, 4)).toEqual({ arriba: false, derecha: false }) // 16 crítico: vecinos 20 y 20, críticos
    expect(fronteras(5, 5)).toEqual({ arriba: false, derecha: false }) // borde exterior
  })

  it('limita los códigos visibles por celda', () => {
    expect(codigosCelda(['R-1', 'R-2', 'R-3', 'R-4', 'R-5'])).toEqual({ visibles: ['R-1', 'R-2', 'R-3'], resto: 2 })
    expect(codigosCelda(['R-1'])).toEqual({ visibles: ['R-1'], resto: 0 })
  })
})
