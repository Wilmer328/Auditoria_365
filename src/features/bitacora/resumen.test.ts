import { describe, expect, it } from 'vitest'
import { cambios, etiquetaRegistro, resumen, valorTexto } from './resumen'

describe('bitácora: resumen legible', () => {
  it('identifica el registro por código y título', () => {
    expect(etiquetaRegistro('hallazgos', null, { codigo: 'H-001', titulo: 'Cuentas compartidas' })).toBe('H-001 · Cuentas compartidas')
    expect(etiquetaRegistro('preguntas', null, { texto: '¿Existe un firewall?' })).toBe('¿Existe un firewall?')
    expect(etiquetaRegistro('informes_generados', null, { formato: 'pdf' })).toBe('Informe PDF')
  })

  it('usa el estado anterior cuando el registro fue eliminado', () => {
    expect(resumen('activos', 'DELETE', { nombre: 'Switch' }, null)).toBe('Eliminó · Switch')
  })

  it('lista solo los campos que cambiaron, sin campos técnicos', () => {
    const antes = { estado: 'borrador', recomendacion: null, updated_at: '1' }
    const despues = { estado: 'validado', recomendacion: 'Asignar cuentas', updated_at: '2' }
    expect(cambios(antes, despues).map((c) => c.campo)).toEqual(['estado', 'recomendacion'])
    expect(resumen('hallazgos', 'UPDATE', { ...antes, codigo: 'H-001' }, { ...despues, codigo: 'H-001' })).toBe('Modificó · H-001 (estado, recomendación)')
  })

  it('formatea valores', () => {
    expect(valorTexto(null)).toBe('—')
    expect(valorTexto(true)).toBe('Sí')
    expect(valorTexto('no_cumple')).toBe('no cumple')
  })
})
