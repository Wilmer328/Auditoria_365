import { nivelDesdePuntaje } from '@/lib/engine/riesgo'
import type { NivelRiesgo } from '@/lib/labels'

/**
 * Diseño de la matriz de riesgos (app, PDF y Word).
 * Escala secuencial de un solo tono (vino), de claro a oscuro según el nivel, con contorno entre zonas.
 * El texto siempre es oscuro: todos los tonos mantienen contraste ≥ 4.5:1 con #1e293b.
 */
export const RAMPA_MATRIZ: Record<NivelRiesgo, string> = {
  bajo: '#f7f0f1',
  medio: '#ecd6da',
  alto: '#dcb0b8',
  critico: '#c98d98',
}

/** Color del contorno que separa las zonas de nivel. */
export const CONTORNO_MATRIZ = '#6b1d2a'

export const RANGO_NIVEL: Record<NivelRiesgo, string> = {
  bajo: '1–4',
  medio: '5–9',
  alto: '10–15',
  critico: '16–25',
}

/** Indica si la celda (p, i) limita con otra zona por arriba o por la derecha (cada frontera se dibuja una sola vez). */
export function fronteras(p: number, i: number) {
  const n = nivelDesdePuntaje(p * i)
  return {
    arriba: p < 5 && nivelDesdePuntaje((p + 1) * i) !== n,
    derecha: i < 5 && nivelDesdePuntaje(p * (i + 1)) !== n,
  }
}

/** Códigos a mostrar en una celda: hasta `max`, el resto como "+n". */
export function codigosCelda(codigos: string[], max = 3) {
  return { visibles: codigos.slice(0, max), resto: Math.max(0, codigos.length - max) }
}
