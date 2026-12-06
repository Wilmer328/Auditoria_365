import type { NivelRiesgo } from '@/lib/labels'

/**
 * Matriz de riesgos 5×5 (Probabilidad × Impacto).
 * Debe coincidir con la función SQL public.nivel_desde_puntaje().
 *   1–4 Bajo · 5–9 Medio · 10–15 Alto · 16–25 Crítico
 */
export function nivelDesdePuntaje(puntaje: number): NivelRiesgo {
  if (puntaje >= 16) return 'critico'
  if (puntaje >= 10) return 'alto'
  if (puntaje >= 5) return 'medio'
  return 'bajo'
}

export function evaluarRiesgo(probabilidad: number, impacto: number) {
  if (![probabilidad, impacto].every((v) => Number.isInteger(v) && v >= 1 && v <= 5)) {
    throw new Error('Probabilidad e impacto deben ser enteros entre 1 y 5')
  }
  const puntaje = probabilidad * impacto
  return { puntaje, nivel: nivelDesdePuntaje(puntaje) }
}

export const ESCALA_PROBABILIDAD = [
  { valor: 1, label: 'Rara', ayuda: 'Podría ocurrir solo en circunstancias excepcionales' },
  { valor: 2, label: 'Improbable', ayuda: 'Podría ocurrir alguna vez' },
  { valor: 3, label: 'Posible', ayuda: 'Podría ocurrir en algún momento' },
  { valor: 4, label: 'Probable', ayuda: 'Ocurrirá probablemente en la mayoría de circunstancias' },
  { valor: 5, label: 'Casi segura', ayuda: 'Se espera que ocurra' },
] as const

export const ESCALA_IMPACTO = [
  { valor: 1, label: 'Insignificante', ayuda: 'Sin efecto apreciable en la operación' },
  { valor: 2, label: 'Menor', ayuda: 'Efecto leve y fácilmente recuperable' },
  { valor: 3, label: 'Moderado', ayuda: 'Afecta procesos o la trazabilidad de forma relevante' },
  { valor: 4, label: 'Mayor', ayuda: 'Interrupción significativa o pérdida de información' },
  { valor: 5, label: 'Catastrófico', ayuda: 'Paralización de la producción o pérdida grave' },
] as const
