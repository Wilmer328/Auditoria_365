import type { EstadoAuditoria, EstadoHallazgo, EstadoRiesgo, NivelRiesgo, ValorRespuesta } from '@/lib/labels'
import { contarRespuestas, porcentajeCumplimiento } from './cumplimiento'

export interface DatosIndicadores {
  auditorias: { id: string; estado: EstadoAuditoria; es_demo: boolean }[]
  preguntas: { auditoria_id: string; control_id: string | null; respuesta: ValorRespuesta | null; categoria: string; orden: number }[]
  hallazgos: { id: string; auditoria_id: string; estado: EstadoHallazgo }[]
  riesgos: { auditoria_id: string; hallazgo_id: string | null; nivel: NivelRiesgo | null; estado: EstadoRiesgo }[]
  snapshots: { auditoria_id: string; fecha: string; pct: number | null; evaluadas: number }[]
  evidencias: number
  pesoEnProceso: number
}

export type NivelOSinClasificar = NivelRiesgo | 'sin_clasificar'

/** Calcula todos los indicadores del dashboard a partir de los datos ya filtrados. */
export function calcularIndicadores(d: DatosIndicadores) {
  const estados: Record<EstadoAuditoria, number> = { planificacion: 0, en_proceso: 0, en_revision: 0, finalizada: 0 }
  for (const a of d.auditorias) estados[a.estado]++

  const conteo = contarRespuestas(d.preguntas.map((p) => p.respuesta))
  const cumplimiento = porcentajeCumplimiento(conteo, d.pesoEnProceso)

  const controles = new Set(
    d.preguntas
      .filter((p) => p.control_id && p.respuesta && p.respuesta !== 'no_aplica')
      .map((p) => `${p.auditoria_id}:${p.control_id}`),
  )

  // Cumplimiento por categoría (todas las categorías presentes, aunque no estén evaluadas)
  const cats = new Map<string, { categoria: string; orden: number; respuestas: (ValorRespuesta | null)[] }>()
  for (const p of d.preguntas) {
    const c = cats.get(p.categoria) ?? { categoria: p.categoria, orden: p.orden, respuestas: [] }
    c.respuestas.push(p.respuesta)
    cats.set(p.categoria, c)
  }
  const porCategoria = [...cats.values()]
    .sort((a, b) => a.orden - b.orden)
    .map((c) => {
      const k = contarRespuestas(c.respuestas)
      return {
        categoria: c.categoria,
        pct: porcentajeCumplimiento(k, d.pesoEnProceso),
        evaluadas: k.cumple + k.no_cumple + k.en_proceso,
        total: c.respuestas.length,
        ...k,
      }
    })

  // Riesgos activos (no cerrados) por nivel
  const riesgosActivos = d.riesgos.filter((r) => r.estado !== 'cerrado')
  const riesgosPorNivel: Record<NivelRiesgo, number> = { critico: 0, alto: 0, medio: 0, bajo: 0 }
  for (const r of riesgosActivos) if (r.nivel) riesgosPorNivel[r.nivel]++
  const riesgosPendientes = riesgosActivos.filter((r) => r.estado === 'pendiente_validacion').length

  // Hallazgos por gravedad (nivel del riesgo asociado)
  const nivelPorHallazgo = new Map(d.riesgos.filter((r) => r.hallazgo_id).map((r) => [r.hallazgo_id!, r.nivel]))
  const hallazgosPorNivel: Record<NivelOSinClasificar, number> = { critico: 0, alto: 0, medio: 0, bajo: 0, sin_clasificar: 0 }
  for (const h of d.hallazgos) hallazgosPorNivel[nivelPorHallazgo.get(h.id) ?? 'sin_clasificar']++
  const hallazgosPendientes = d.hallazgos.filter((h) => h.estado === 'borrador').length

  return {
    totalAuditorias: d.auditorias.length,
    auditoriasEnProceso: estados.planificacion + estados.en_proceso + estados.en_revision,
    auditoriasFinalizadas: estados.finalizada,
    estados,
    incluyeDemo: d.auditorias.some((a) => a.es_demo),
    conteo,
    cumplimiento,
    controlesEvaluados: controles.size,
    porCategoria,
    riesgosPorNivel,
    riesgosPendientes,
    totalRiesgos: riesgosActivos.length,
    hallazgosPorNivel,
    hallazgosPendientes,
    totalHallazgos: d.hallazgos.length,
    evidencias: d.evidencias,
    evolucion: evolucionCumplimiento(d.snapshots),
  }
}

export type Indicadores = ReturnType<typeof calcularIndicadores>

/**
 * Evolución del cumplimiento agregado. Para cada fecha toma la última fotografía
 * disponible de cada auditoría (arrastre hacia adelante) y pondera el porcentaje por preguntas evaluadas.
 */
export function evolucionCumplimiento(snaps: DatosIndicadores['snapshots']) {
  const fechas = [...new Set(snaps.map((s) => s.fecha))].sort()
  const ordenadas = [...snaps].sort((a, b) => a.fecha.localeCompare(b.fecha))
  return fechas.map((f) => {
    const ultima = new Map<string, { pct: number | null; evaluadas: number }>()
    for (const s of ordenadas) if (s.fecha <= f) ultima.set(s.auditoria_id, s)
    let ponderado = 0
    let evaluadas = 0
    for (const s of ultima.values()) {
      if (s.pct === null) continue
      ponderado += s.pct * s.evaluadas
      evaluadas += s.evaluadas
    }
    return { fecha: f, pct: evaluadas ? Math.round((10 * ponderado) / evaluadas) / 10 : null }
  })
}
