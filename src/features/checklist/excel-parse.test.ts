import { describe, expect, it } from 'vitest'
import { parsearControl, parsearFilas, parsearRespuesta } from './excel-parse'

describe('Importación de Excel', () => {
  it('reconoce respuestas con variaciones de escritura', () => {
    expect(parsearRespuesta('Cumple')).toBe('cumple')
    expect(parsearRespuesta('NO CUMPLE')).toBe('no_cumple')
    expect(parsearRespuesta('en  proceso')).toBe('en_proceso')
    expect(parsearRespuesta('N/A')).toBe('no_aplica')
    expect(parsearRespuesta('')).toBeNull()
    expect(parsearRespuesta('quizás')).toBeUndefined()
  })

  it('normaliza códigos de control', () => {
    expect(parsearControl('A.5.15')).toBe('A.5.15')
    expect(parsearControl('8.13')).toBe('A.8.13')
    expect(parsearControl('a. 8 . 07 Protección')).toBe('A.8.7')
    expect(parsearControl('')).toBeNull()
    expect(parsearControl('X')).toBeUndefined()
  })

  it('lee filas con encabezados en otro orden, sin tildes y con título previo', () => {
    const { filas, errores } = parsearFilas([
      ['Checklist de la empresa'],
      ['Pregunta', 'Categoria', 'Control', 'Resultado', 'Observaciones'],
      ['¿Existen respaldos diarios?', 'Respaldos', 'A.8.13', 'Cumple', 'Verificado en consola'],
      ['', '', '', '', ''],
      ['¿Hay antivirus en todos los equipos?', 'Endpoints', '8.7', 'no cumple', null],
    ])
    expect(errores).toEqual([])
    expect(filas).toHaveLength(2)
    expect(filas[0]).toMatchObject({ fila: 3, categoria: 'Respaldos', control: 'A.8.13', respuesta: 'cumple', observacion: 'Verificado en consola' })
    expect(filas[1]).toMatchObject({ fila: 5, control: 'A.8.7', respuesta: 'no_cumple', observacion: null })
  })

  it('reporta valores inválidos sin perder la fila', () => {
    const { filas, errores } = parsearFilas([
      ['Pregunta', 'Respuesta', 'Probabilidad (1-5)'],
      ['¿Se prueban los respaldos?', 'Tal vez', '9'],
    ])
    expect(filas[0]).toMatchObject({ respuesta: null, probabilidad: null, categoria: 'General' })
    expect(errores).toHaveLength(3) // sin categoría, respuesta inválida, escala inválida
  })

  it('exige la columna Pregunta', () => {
    expect(parsearFilas([['Texto', 'Estado']]).errores[0]).toMatch(/Pregunta/)
  })
})
