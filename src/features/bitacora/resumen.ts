/** Traducción de los registros técnicos de la bitácora a texto legible. Sin dependencias (probado con Vitest). */

export const MODULOS: Record<string, string> = {
  auditorias: 'Auditorías',
  auditoria_miembros: 'Equipo de auditoría',
  activos: 'Activos',
  preguntas: 'Checklist',
  evidencias: 'Evidencias',
  hallazgos: 'Hallazgos',
  riesgos: 'Riesgos',
  acciones_tratamiento: 'Plan de tratamiento',
  campanas_phishing: 'Phishing',
  perfiles: 'Usuarios',
  informes_generados: 'Informes',
  empresas: 'Empresas',
  plantas: 'Plantas / sedes',
  parametros: 'Parámetros',
}

export const ACCIONES: Record<string, string> = { INSERT: 'Creó', UPDATE: 'Modificó', DELETE: 'Eliminó' }

/** Campos técnicos que no aportan al lector. */
const IGNORAR = new Set(['updated_at', 'created_at', 'respondido_en', 'respondido_por', 'validado_en', 'validado_por', 'numero', 'id', 'auditoria_id'])

type Json = Record<string, unknown> | null

/** Identificador legible del registro afectado. */
export function etiquetaRegistro(tabla: string, antes: Json, despues: Json): string {
  const r = (despues ?? antes ?? {}) as Record<string, unknown>
  const s = (k: string) => (typeof r[k] === 'string' && r[k] ? (r[k] as string) : null)
  const corto = (t: string, n = 70) => (t.length > n ? t.slice(0, n - 1) + '…' : t)
  if (tabla === 'informes_generados') return `Informe ${String(r.formato ?? '').toUpperCase()}`
  if (tabla === 'auditoria_miembros') return `Miembro (${s('rol_en_auditoria') ?? '—'})`
  const codigo = s('codigo')
  const titulo = s('titulo') ?? s('nombre') ?? s('accion') ?? s('texto')
  if (codigo && titulo) return `${codigo} · ${corto(titulo)}`
  return corto(codigo ?? titulo ?? s('email') ?? 'Registro')
}

export interface Cambio { campo: string; antes: unknown; despues: unknown }

/** Campos que cambiaron en una modificación (ignorando campos técnicos). */
export function cambios(antes: Json, despues: Json): Cambio[] {
  if (!antes || !despues) return []
  return Object.keys(despues)
    .filter((k) => !IGNORAR.has(k) && JSON.stringify(antes[k]) !== JSON.stringify(despues[k]))
    .map((k) => ({ campo: k, antes: antes[k], despues: despues[k] }))
}

const CAMPOS: Record<string, string> = {
  recomendacion: 'Recomendación', condicion: 'Condición', observacion: 'Observación', descripcion: 'Descripción',
  funcion: 'Función', ubicacion: 'Ubicación', metodologia: 'Metodología', conclusiones: 'Conclusiones',
  fecha_limite: 'Fecha límite', fuente_dato: 'Origen del dato', control_id: 'Control', activo_id: 'Activo',
  hallazgo_id: 'Hallazgo', rol_en_auditoria: 'Rol en la auditoría', referencia_autorizacion: 'Referencia de autorización',
  peso_en_proceso: 'Peso de "En proceso"', resumen_ejecutivo: 'Resumen ejecutivo', categoria_id: 'Categoría',
}
export const nombreCampo = (k: string) => CAMPOS[k] ?? (k.charAt(0).toUpperCase() + k.slice(1)).replace(/_/g, ' ')

export function valorTexto(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Sí' : 'No'
  if (typeof v === 'object') return JSON.stringify(v)
  const t = String(v).replace(/_/g, ' ')
  return t.length > 160 ? t.slice(0, 159) + '…' : t
}

/** Resumen de una línea: "Modificó Hallazgos H-001 · … (estado, recomendación)". */
export function resumen(tabla: string, accion: string, antes: Json, despues: Json) {
  const base = `${ACCIONES[accion] ?? accion} · ${etiquetaRegistro(tabla, antes, despues)}`
  if (accion !== 'UPDATE') return base
  const c = cambios(antes, despues)
  return c.length ? `${base} (${c.map((x) => nombreCampo(x.campo).toLowerCase()).join(', ')})` : base
}
