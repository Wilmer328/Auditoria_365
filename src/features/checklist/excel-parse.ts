import type { ValorRespuesta } from '@/lib/labels'

/** Columnas del formato Excel de AutoAudit 365 (en este orden). */
export const COLUMNAS = [
  { clave: 'id', titulo: 'ID (no modificar)', ancho: 12 },
  { clave: 'categoria', titulo: 'Categoría', ancho: 26 },
  { clave: 'control', titulo: 'Control ISO 27001', ancho: 14 },
  { clave: 'pregunta', titulo: 'Pregunta', ancho: 60 },
  { clave: 'guia', titulo: 'Guía de verificación', ancho: 40 },
  { clave: 'respuesta', titulo: 'Respuesta', ancho: 14 },
  { clave: 'observacion', titulo: 'Observación', ancho: 45 },
  { clave: 'recomendacion', titulo: 'Recomendación', ancho: 45 },
  { clave: 'probabilidad', titulo: 'Probabilidad (1-5)', ancho: 13 },
  { clave: 'impacto', titulo: 'Impacto (1-5)', ancho: 12 },
] as const

export type ClaveColumna = (typeof COLUMNAS)[number]['clave']

export const RESPUESTAS_EXCEL: Record<ValorRespuesta, string> = {
  cumple: 'Cumple',
  no_cumple: 'No cumple',
  en_proceso: 'En proceso',
  no_aplica: 'No aplica',
}

export interface FilaImportada {
  fila: number
  id: string | null
  categoria: string
  control: string | null
  pregunta: string
  guia: string | null
  respuesta: ValorRespuesta | null
  observacion: string | null
  recomendacion: string | null
  probabilidad: number | null
  impacto: number | null
}

const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** Sinónimos aceptados en los encabezados (sin tildes, minúsculas). */
const SINONIMOS: Record<ClaveColumna, string[]> = {
  id: ['id', 'id (no modificar)'],
  categoria: ['categoria', 'dominio', 'area'],
  control: ['control', 'control iso', 'control iso 27001', 'control iso 27001:2022', 'iso 27001'],
  pregunta: ['pregunta', 'pregunta de auditoria', 'item', 'criterio'],
  guia: ['guia', 'guia de verificacion', 'como verificar'],
  respuesta: ['respuesta', 'resultado', 'estado', 'cumplimiento'],
  observacion: ['observacion', 'observaciones', 'comentario', 'comentarios'],
  recomendacion: ['recomendacion', 'recomendaciones'],
  probabilidad: ['probabilidad', 'probabilidad (1-5)'],
  impacto: ['impacto', 'impacto (1-5)'],
}

export function parsearRespuesta(v: string): ValorRespuesta | null | undefined {
  const n = normalizar(v)
  if (!n) return null
  if (['cumple', 'si', 'cumplido'].includes(n)) return 'cumple'
  if (['no cumple', 'no', 'incumple'].includes(n)) return 'no_cumple'
  if (['en proceso', 'parcial', 'en progreso', 'parcialmente'].includes(n)) return 'en_proceso'
  if (['no aplica', 'n/a', 'na'].includes(n)) return 'no_aplica'
  return undefined // valor no reconocido
}

export function parsearControl(v: string): string | null | undefined {
  const t = v.trim()
  if (!t) return null
  const m = t.match(/^(?:A\s*\.?\s*)?([5-8])\s*\.\s*(\d{1,2})\b/i)
  return m ? `A.${m[1]}.${Number(m[2])}` : undefined
}

function escala(v: string): number | null | undefined {
  const t = v.trim()
  if (!t) return null
  const n = Number(t)
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : undefined
}

const texto = (v: unknown): string => {
  if (v === null || v === undefined) return ''
  if (typeof v === 'object' && v !== null) {
    const o = v as { text?: unknown; richText?: { text: string }[]; result?: unknown }
    if (o.richText) return o.richText.map((r) => r.text).join('')
    if (o.text !== undefined) return texto(o.text)
    if (o.result !== undefined) return texto(o.result)
  }
  return String(v).trim()
}

/**
 * Convierte las filas de una hoja (primera fila = encabezados) en preguntas validadas.
 * No depende de la librería de Excel, para poder probarse de forma aislada.
 */
export function parsearFilas(filas: unknown[][]): { filas: FilaImportada[]; errores: string[] } {
  const errores: string[] = []
  if (!filas.length) return { filas: [], errores: ['La hoja está vacía.'] }

  // Ubicar la fila de encabezados (la primera que contenga "Pregunta")
  const idxEnc = filas.findIndex((f) => f.some((c) => SINONIMOS.pregunta.includes(normalizar(texto(c)))))
  if (idxEnc === -1) return { filas: [], errores: ['No se encontró la columna "Pregunta" en los encabezados.'] }

  const enc = filas[idxEnc].map((c) => normalizar(texto(c)))
  const col = {} as Record<ClaveColumna, number>
  for (const { clave } of COLUMNAS) col[clave] = enc.findIndex((h) => SINONIMOS[clave].includes(h))
  if (col.categoria === -1) errores.push('No se encontró la columna "Categoría": se usará "General".')

  const salida: FilaImportada[] = []
  filas.slice(idxEnc + 1).forEach((f, i) => {
    const n = idxEnc + i + 2 // número de fila en Excel (1-based)
    const get = (k: ClaveColumna) => (col[k] >= 0 ? texto(f[col[k]]) : '')
    const pregunta = get('pregunta')
    if (!pregunta) return // fila vacía
    if (pregunta.length < 5) return void errores.push(`Fila ${n}: la pregunta es demasiado corta.`)

    const respuesta = parsearRespuesta(get('respuesta'))
    if (respuesta === undefined)
      errores.push(`Fila ${n}: respuesta "${get('respuesta')}" no reconocida (use Cumple, No cumple, En proceso o No aplica). Se dejará sin responder.`)
    const control = parsearControl(get('control'))
    if (control === undefined) errores.push(`Fila ${n}: control "${get('control')}" no reconocido (formato A.5.15). Se omitirá el control.`)
    const probabilidad = escala(get('probabilidad'))
    const impacto = escala(get('impacto'))
    if (probabilidad === undefined || impacto === undefined)
      errores.push(`Fila ${n}: probabilidad e impacto deben ser números del 1 al 5. Se usará el valor por defecto.`)

    const id = get('id')
    salida.push({
      fila: n,
      id: /^[0-9a-f-]{36}$/i.test(id) ? id : null,
      categoria: get('categoria').slice(0, 100) || 'General',
      control: control ?? null,
      pregunta: pregunta.slice(0, 1000),
      guia: get('guia') || null,
      respuesta: respuesta ?? null,
      observacion: get('observacion') || null,
      recomendacion: get('recomendacion') || null,
      probabilidad: probabilidad ?? null,
      impacto: impacto ?? null,
    })
  })
  if (!salida.length) errores.push('No se encontraron preguntas en el archivo.')
  return { filas: salida, errores }
}
