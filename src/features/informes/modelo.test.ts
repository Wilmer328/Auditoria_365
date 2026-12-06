import { describe, expect, it } from 'vitest'
import { construirInforme, type DatosInforme } from './modelo'

const base: DatosInforme = {
  auditoria: {
    codigo: 'AUD-1', titulo: 'Prueba', estado: 'en_proceso', es_demo: false, objetivos: 'O', alcance: 'A', metodologia: 'M', areas: null,
    auditor_responsable: 'Auditor', personal_auditado: null, fecha_inicio: '2026-01-01', fecha_fin: null,
    resumen_ejecutivo: null, conclusiones: 'Conclusión del auditor',
    empresa: { nombre: 'Colegio X', tipo_organizacion: 'educativa', sector: null }, planta: null,
  },
  preguntas: [
    { categoria: 'Accesos', categoriaOrden: 1, orden: 1, control: 'A.5.16', texto: 'P1', respuesta: 'no_cumple', observacion: null, fuente_dato: 'comprobado', evidencias: [] },
    { categoria: 'Accesos', categoriaOrden: 1, orden: 2, control: 'A.5.17', texto: 'P2', respuesta: 'cumple', observacion: null, fuente_dato: 'reportado', evidencias: [] },
    { categoria: 'Respaldos', categoriaOrden: 2, orden: 1, control: 'A.8.13', texto: 'P3', respuesta: null, observacion: null, fuente_dato: null, evidencias: [] },
  ],
  hallazgos: [
    { id: 'h1', codigo: 'H-001', numero: 1, titulo: 'Validado', estado: 'validado', condicion: 'c', criterio: null, causa: null, efecto: null, recomendacion: 'R1', responsable: null, fuente_dato: 'comprobado', control: 'A.5.16', evidencias: ['E-001'] },
    { id: 'h2', codigo: 'H-002', numero: 2, titulo: 'Borrador', estado: 'borrador', condicion: 'c', criterio: null, causa: null, efecto: null, recomendacion: 'R2', responsable: null, fuente_dato: 'reportado', control: null, evidencias: [] },
  ],
  riesgos: [
    { codigo: 'R-001', numero: 1, titulo: 'R validado', descripcion: null, amenaza: null, vulnerabilidad: null, activo: null, hallazgo_id: 'h1', hallazgo: 'H-001', probabilidad: 4, impacto: 3, prob_sugerida: 4, imp_sugerido: 3, tratamiento: 'mitigar', responsable: null, estado: 'validado', acciones: [{ accion: 'Acción', responsable: null, fecha_limite: null, estado: 'pendiente', avance: 0 }] },
    { codigo: 'R-002', numero: 2, titulo: 'R borrador', descripcion: null, amenaza: null, vulnerabilidad: null, activo: null, hallazgo_id: 'h2', hallazgo: 'H-002', probabilidad: 5, impacto: 5, prob_sugerida: 5, imp_sugerido: 5, tratamiento: 'mitigar', responsable: null, estado: 'pendiente_validacion', acciones: [] },
  ],
  evidencias: [],
  activos: [],
  campanas: [],
  pesoEnProceso: 0,
  generadoPor: 'Tester',
  fechaEmision: '2026-01-10T10:00:00Z',
}

const op = { incluirBorradores: false, incluirAnexoChecklist: true, incluirAnexoEvidencias: true }

describe('Modelo del informe', () => {
  it('excluye hallazgos y riesgos no validados por defecto', () => {
    const inf = construirInforme(base, op)
    expect(inf.hallazgos.map((h) => h.codigo)).toEqual(['H-001'])
    expect(inf.riesgos.map((r) => r.codigo)).toEqual(['R-001'])
    expect(inf.recomendaciones).toHaveLength(1)
    expect(inf.advertencias.join(' ')).toMatch(/1 hallazgo\(s\) pendientes/)
  })

  it('incluye borradores solo si se solicita, marcados como tales', () => {
    const inf = construirInforme(base, { ...op, incluirBorradores: true })
    expect(inf.hallazgos.map((h) => [h.codigo, h.borrador])).toEqual([['H-002', true], ['H-001', false]]) // crítico primero
  })

  it('calcula cumplimiento, matriz y nivel del hallazgo', () => {
    const inf = construirInforme(base, op)
    expect(inf.cumplimiento.pct).toBe(50)
    expect(inf.cumplimiento.porCategoria.map((c) => c.pct)).toEqual([50, null])
    expect(inf.matriz[3][2]).toBe(1) // P4 × I3
    expect(inf.hallazgos[0]).toMatchObject({ nivel: 'alto', puntaje: 12, riesgo: 'R-001' })
    expect(inf.plan).toHaveLength(1)
  })

  it('usa el texto del auditor y marca lo automático', () => {
    const inf = construirInforme(base, op)
    expect(inf.conclusiones).toEqual({ texto: 'Conclusión del auditor', automatico: false })
    expect(inf.resumen.automatico).toBe(true)
    expect(inf.resumen.texto).toMatch(/cumplimiento general de 50%/)
  })
})
