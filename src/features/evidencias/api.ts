import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { check, supabase } from '@/lib/supabase'
import type { FuenteDato } from '@/lib/labels'

export const MAX_BYTES = 10 * 1024 * 1024
/** Debe coincidir con allowed_mime_types del bucket "evidencias". */
export const TIPOS_PERMITIDOS: Record<string, string> = {
  'image/png': 'PNG',
  'image/jpeg': 'JPG',
  'image/webp': 'WEBP',
  'application/pdf': 'PDF',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
  'application/msword': 'DOC',
  'application/vnd.ms-excel': 'XLS',
  'text/plain': 'TXT',
  'text/csv': 'CSV',
}
export const ACCEPT = Object.keys(TIPOS_PERMITIDOS).join(',')

export function validarArchivo(f: File): string | null {
  if (!TIPOS_PERMITIDOS[f.type]) return `Tipo de archivo no permitido (${f.type || 'desconocido'}). Use imágenes, PDF, Word, Excel o texto.`
  if (f.size > MAX_BYTES) return 'El archivo supera el máximo de 10 MB.'
  return null
}

export function tipoDesdeArchivo(f: File) {
  if (f.type.startsWith('image/')) return 'fotografia'
  return 'documento'
}

export function tamanoLegible(bytes: number | null) {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const SELECT =
  'id, codigo, numero, titulo, descripcion, tipo, archivo_path, archivo_nombre, archivo_tipo, archivo_tamano, fecha_obtencion, responsable, fuente_dato, created_at, controles(codigo, titulo), perfiles:subida_por(nombre), evidencia_preguntas(pregunta_id, preguntas(texto, controles(codigo))), evidencia_hallazgos(hallazgo_id, hallazgos(codigo, titulo))'

export function useEvidencias(auditoriaId: string | undefined) {
  return useQuery({
    queryKey: ['evidencias', auditoriaId],
    enabled: !!auditoriaId,
    queryFn: async () =>
      check(await supabase.from('evidencias').select(SELECT).eq('auditoria_id', auditoriaId!).order('numero')),
  })
}
export type Evidencia = NonNullable<ReturnType<typeof useEvidencias>['data']>[number]

export interface NuevaEvidencia {
  auditoriaId: string
  archivo?: File | null
  titulo: string
  descripcion?: string
  tipo: string
  fecha_obtencion: string
  responsable?: string
  fuente_dato: FuenteDato
  control_id?: string | null
  preguntaId?: string
  hallazgoId?: string
}

function invalidar(qc: ReturnType<typeof useQueryClient>, auditoriaId: string) {
  qc.invalidateQueries({ queryKey: ['evidencias', auditoriaId] })
  qc.invalidateQueries({ queryKey: ['checklist', auditoriaId] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
}

export function useCrearEvidencia() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (d: NuevaEvidencia) => {
      let ruta: string | null = null
      if (d.archivo) {
        const error = validarArchivo(d.archivo)
        if (error) throw new Error(error)
        const nombreSeguro = d.archivo.name.normalize('NFD').replace(/[^\w.-]+/g, '_').slice(-120)
        ruta = `${d.auditoriaId}/${crypto.randomUUID()}-${nombreSeguro}`
        const up = await supabase.storage.from('evidencias').upload(ruta, d.archivo, { contentType: d.archivo.type })
        if (up.error) throw new Error(`No se pudo subir el archivo: ${up.error.message}`)
      }
      const ins = await supabase
        .from('evidencias')
        .insert({
          auditoria_id: d.auditoriaId,
          titulo: d.titulo,
          descripcion: d.descripcion || null,
          tipo: d.tipo,
          fecha_obtencion: d.fecha_obtencion,
          responsable: d.responsable || null,
          fuente_dato: d.fuente_dato,
          control_id: d.control_id || null,
          archivo_path: ruta,
          archivo_nombre: d.archivo?.name ?? null,
          archivo_tipo: d.archivo?.type ?? null,
          archivo_tamano: d.archivo?.size ?? null,
        })
        .select('id, codigo')
        .single()
      if (ins.error) {
        if (ruta) await supabase.storage.from('evidencias').remove([ruta])
        throw new Error(ins.error.message)
      }
      if (d.preguntaId) {
        check(await supabase.from('evidencia_preguntas').insert({ evidencia_id: ins.data.id, pregunta_id: d.preguntaId }).select())
      }
      if (d.hallazgoId) {
        check(await supabase.from('evidencia_hallazgos').insert({ evidencia_id: ins.data.id, hallazgo_id: d.hallazgoId }).select())
      }
      return ins.data
    },
    onSuccess: (_r, d) => invalidar(qc, d.auditoriaId),
  })
}

export function useEliminarEvidencia(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ev: { id: string; archivo_path: string | null }) => {
      const r = check(await supabase.from('evidencias').delete().eq('id', ev.id).select('id'))
      if (!r.length) throw new Error('No tiene permisos para eliminar evidencias')
      if (ev.archivo_path) await supabase.storage.from('evidencias').remove([ev.archivo_path])
    },
    onSuccess: () => invalidar(qc, auditoriaId),
  })
}

export function useVincularPregunta(auditoriaId: string) {
  const qc = useQueryClient()
  const vincular = useMutation({
    mutationFn: async (d: { evidenciaId: string; preguntaId: string }) =>
      check(await supabase.from('evidencia_preguntas').insert({ evidencia_id: d.evidenciaId, pregunta_id: d.preguntaId }).select()),
    onSuccess: () => invalidar(qc, auditoriaId),
  })
  const desvincular = useMutation({
    mutationFn: async (d: { evidenciaId: string; preguntaId: string }) =>
      check(
        await supabase.from('evidencia_preguntas').delete().eq('evidencia_id', d.evidenciaId).eq('pregunta_id', d.preguntaId).select(),
      ),
    onSuccess: () => invalidar(qc, auditoriaId),
  })
  return { vincular, desvincular }
}

/** Abre el archivo mediante una URL firmada de corta duración (el bucket es privado). */
export async function abrirArchivo(ruta: string) {
  const ventana = window.open('', '_blank')
  const { data, error } = await supabase.storage.from('evidencias').createSignedUrl(ruta, 120)
  if (error || !data) {
    ventana?.close()
    throw new Error(error?.message ?? 'No se pudo generar el enlace')
  }
  if (ventana) ventana.location.href = data.signedUrl
  else window.location.href = data.signedUrl
}
