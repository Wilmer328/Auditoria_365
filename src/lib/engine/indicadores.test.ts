import { describe, expect, it } from 'vitest'
import { calcularIndicadores, evolucionCumplimiento } from './indicadores'

describe('Indicadores del dashboard', () => {
  const ind = calcularIndicadores({
    auditorias: [
      { id: 'a', estado: 'en_proceso', es_demo: true },
      { id: 'b', estado: 'finalizada', es_demo: false },
    ],
    preguntas: [
      { auditoria_id: 'a', control_id: 'c1', respuesta: 'cumple', categoria: 'Accesos', orden: 1 },
      { auditoria_id: 'a', control_id: 'c1', respuesta: 'no_cumple', categoria: 'Accesos', orden: 1 },
      { auditoria_id: 'a', control_id: 'c2', respuesta: 'no_aplica', categoria: 'Red', orden: 2 },
      { auditoria_id: 'b', control_id: 'c1', respuesta: 'cumple', categoria: 'Accesos', orden: 1 },
      { auditoria_id: 'b', control_id: 'c3', respuesta: null, categoria: 'Red', orden: 2 },
    ],
    hallazgos: [
      { id: 'h1', auditoria_id: 'a', estado: 'validado' },
      { id: 'h2', auditoria_id: 'a', estado: 'borrador' },
      { id: 'h3', auditoria_id: 'b', estado: 'validado' },
    ],
    riesgos: [
      { auditoria_id: 'a', hallazgo_id: 'h1', nivel: 'alto', estado: 'validado' },
      { auditoria_id: 'a', hallazgo_id: 'h2', nivel: 'critico', estado: 'pendiente_validacion' },
      { auditoria_id: 'b', hallazgo_id: null, nivel: 'bajo', estado: 'cerrado' },
    ],
    snapshots: [],
    evidencias: 4,
    pesoEnProceso: 0,
  })

  it('cuenta auditorías por estado', () => {
    expect(ind.totalAuditorias).toBe(2)
    expect(ind.auditoriasEnProceso).toBe(1)
    expect(ind.auditoriasFinalizadas).toBe(1)
    expect(ind.incluyeDemo).toBe(true)
  })

  it('calcula cumplimiento general y controles evaluados', () => {
    expect(ind.cumplimiento).toBe(66.7) // 2 cumple de 3 evaluadas
    expect(ind.controlesEvaluados).toBe(2) // a:c1 y b:c1 (No aplica y sin responder excluidos)
  })

  it('agrupa cumplimiento por categoría', () => {
    expect(ind.porCategoria.map((c) => [c.categoria, c.pct])).toEqual([
      ['Accesos', 66.7],
      ['Red', null],
    ])
  })

  it('clasifica riesgos activos y hallazgos por gravedad', () => {
    expect(ind.riesgosPorNivel).toEqual({ critico: 1, alto: 1, medio: 0, bajo: 0 })
    expect(ind.riesgosPendientes).toBe(1)
    expect(ind.hallazgosPorNivel).toMatchObject({ critico: 1, alto: 1, sin_clasificar: 1 })
    expect(ind.hallazgosPendientes).toBe(1)
  })
})

describe('Evolución del cumplimiento', () => {
  it('arrastra la última fotografía de cada auditoría y pondera', () => {
    const e = evolucionCumplimiento([
      { auditoria_id: 'a', fecha: '2026-01-01', pct: 50, evaluadas: 2 },
      { auditoria_id: 'b', fecha: '2026-01-02', pct: 100, evaluadas: 2 },
      { auditoria_id: 'a', fecha: '2026-01-03', pct: 100, evaluadas: 2 },
    ])
    expect(e).toEqual([
      { fecha: '2026-01-01', pct: 50 },
      { fecha: '2026-01-02', pct: 75 },
      { fecha: '2026-01-03', pct: 100 },
    ])
  })
})
