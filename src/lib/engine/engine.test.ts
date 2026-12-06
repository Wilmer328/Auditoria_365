import { describe, expect, it } from 'vitest'
import { evaluarRiesgo, nivelDesdePuntaje } from './riesgo'
import { avanceCuestionario, contarRespuestas, porcentajeCumplimiento } from './cumplimiento'

describe('Matriz de riesgos 5×5', () => {
  it('clasifica los límites de cada nivel', () => {
    expect(nivelDesdePuntaje(1)).toBe('bajo')
    expect(nivelDesdePuntaje(4)).toBe('bajo')
    expect(nivelDesdePuntaje(5)).toBe('medio')
    expect(nivelDesdePuntaje(9)).toBe('medio')
    expect(nivelDesdePuntaje(10)).toBe('alto')
    expect(nivelDesdePuntaje(15)).toBe('alto')
    expect(nivelDesdePuntaje(16)).toBe('critico')
    expect(nivelDesdePuntaje(25)).toBe('critico')
  })

  it('evalúa el caso de cuentas compartidas (P4 × I3 = 12, Alto)', () => {
    expect(evaluarRiesgo(4, 3)).toEqual({ puntaje: 12, nivel: 'alto' })
  })

  it('rechaza valores fuera de escala', () => {
    expect(() => evaluarRiesgo(0, 3)).toThrow()
    expect(() => evaluarRiesgo(3, 6)).toThrow()
  })
})

describe('Cumplimiento', () => {
  const c = contarRespuestas(['cumple', 'cumple', 'cumple', 'no_cumple', 'no_cumple', 'no_aplica', null, null])

  it('excluye "No aplica" y las preguntas sin responder', () => {
    expect(porcentajeCumplimiento(c)).toBe(60)
  })

  it('aplica el peso configurable de "En proceso"', () => {
    const d = contarRespuestas(['cumple', 'en_proceso'])
    expect(porcentajeCumplimiento(d, 0)).toBe(50)
    expect(porcentajeCumplimiento(d, 0.5)).toBe(75)
  })

  it('devuelve null si nada fue evaluado', () => {
    expect(porcentajeCumplimiento(contarRespuestas(['no_aplica', null]))).toBeNull()
  })

  it('calcula el avance del cuestionario', () => {
    expect(avanceCuestionario(c)).toBe(75)
  })
})
