import type { ValorRespuesta } from '@/lib/labels'

export interface ConteoRespuestas {
  cumple: number
  no_cumple: number
  en_proceso: number
  no_aplica: number
  sin_responder: number
}

export function contarRespuestas(respuestas: (ValorRespuesta | null)[]): ConteoRespuestas {
  const c: ConteoRespuestas = { cumple: 0, no_cumple: 0, en_proceso: 0, no_aplica: 0, sin_responder: 0 }
  for (const r of respuestas) {
    if (r === null) c.sin_responder++
    else c[r]++
  }
  return c
}

/**
 * Porcentaje de cumplimiento.
 *   (Cumple + peso × En proceso) / (Cumple + No cumple + En proceso) × 100
 * Excluye "No aplica" y las preguntas sin responder. Devuelve null si no hay preguntas evaluadas.
 * Debe coincidir con las vistas SQL v_cumplimiento_*.
 */
export function porcentajeCumplimiento(c: Omit<ConteoRespuestas, 'no_aplica' | 'sin_responder'>, pesoEnProceso = 0) {
  const evaluadas = c.cumple + c.no_cumple + c.en_proceso
  if (evaluadas === 0) return null
  return Math.round((1000 * (c.cumple + pesoEnProceso * c.en_proceso)) / evaluadas) / 10
}

/** Avance del cuestionario: preguntas respondidas (incluye No aplica) sobre el total. */
export function avanceCuestionario(c: ConteoRespuestas) {
  const total = c.cumple + c.no_cumple + c.en_proceso + c.no_aplica + c.sin_responder
  if (total === 0) return 0
  return Math.round((1000 * (total - c.sin_responder)) / total) / 10
}
