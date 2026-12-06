import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { check, supabase } from '@/lib/supabase'
import type { FuenteDato, ValorRespuesta } from '@/lib/labels'
import type { TablesUpdate } from '@/types/database'
import type { FilaImportada } from './excel-parse'

const SELECT =
  'id, auditoria_id, texto, guia, orden, respuesta, observacion, fuente_dato, respondido_en, recomendacion, prob_sugerida, imp_sugerido, control_id, categoria_id, created_at, categorias(id, nombre, orden), controles(codigo, titulo), perfiles:respondido_por(nombre), evidencia_preguntas(evidencias(id, codigo, titulo, archivo_path, archivo_nombre, tipo)), hallazgos(id, codigo, estado)'

export function useChecklist(auditoriaId: string | undefined) {
  return useQuery({
    queryKey: ['checklist', auditoriaId],
    enabled: !!auditoriaId,
    queryFn: async () => {
      const data = check(await supabase.from('preguntas').select(SELECT).eq('auditoria_id', auditoriaId!))
      return data.sort(
        (a, b) =>
          (a.categorias?.orden ?? 99) - (b.categorias?.orden ?? 99) ||
          (a.categorias?.nombre ?? '').localeCompare(b.categorias?.nombre ?? '') ||
          a.orden - b.orden ||
          a.created_at.localeCompare(b.created_at),
      )
    },
  })
}
export type PreguntaChecklist = NonNullable<ReturnType<typeof useChecklist>['data']>[number]

export function useParametros() {
  return useQuery({
    queryKey: ['parametros'],
    queryFn: async () => check(await supabase.from('parametros').select('peso_en_proceso').single()),
  })
}

export function useCategorias() {
  return useQuery({
    queryKey: ['categorias'],
    queryFn: async () => check(await supabase.from('categorias').select('id, nombre, orden').order('orden')),
  })
}

function invalidar(qc: ReturnType<typeof useQueryClient>, auditoriaId: string) {
  qc.invalidateQueries({ queryKey: ['checklist', auditoriaId] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
  qc.invalidateQueries({ queryKey: ['cumplimiento-auditorias'] })
  qc.invalidateQueries({ queryKey: ['historial'] })
}

/** Guarda la respuesta con actualización optimista (la interfaz responde de inmediato). */
export function useResponder(auditoriaId: string) {
  const qc = useQueryClient()
  const clave = ['checklist', auditoriaId]
  return useMutation({
    mutationFn: async ({ id, ...cambios }: { id: string } & Pick<TablesUpdate<'preguntas'>, 'respuesta' | 'observacion' | 'fuente_dato'>) =>
      check(await supabase.from('preguntas').update(cambios).eq('id', id).select('id').single()),
    onMutate: async ({ id, ...cambios }) => {
      await qc.cancelQueries({ queryKey: clave })
      const previo = qc.getQueryData<PreguntaChecklist[]>(clave)
      qc.setQueryData<PreguntaChecklist[]>(clave, (d) => d?.map((p) => (p.id === id ? { ...p, ...cambios } : p)))
      return { previo }
    },
    onError: (_e, _v, ctx) => ctx?.previo && qc.setQueryData(clave, ctx.previo),
    onSettled: () => invalidar(qc, auditoriaId),
  })
}

export function useHistorial(preguntaId: string | null) {
  return useQuery({
    queryKey: ['historial', preguntaId],
    enabled: !!preguntaId,
    queryFn: async () =>
      check(
        await supabase
          .from('respuestas_historial')
          .select('id, valor_anterior, valor_nuevo, observacion_anterior, observacion_nueva, fecha, perfiles:usuario_id(nombre)')
          .eq('pregunta_id', preguntaId!)
          .order('fecha', { ascending: false }),
      ),
  })
}

export interface NuevaPregunta {
  categoriaId?: string
  categoriaNueva?: string
  control_id: string | null
  texto: string
  guia: string | null
  recomendacion: string | null
  prob_sugerida: number
  imp_sugerido: number
}

async function resolverCategorias(nombres: string[]) {
  const existentes = check(await supabase.from('categorias').select('id, nombre, orden'))
  const mapa = new Map(existentes.map((c) => [c.nombre.toLowerCase(), c.id]))
  const faltantes = [...new Set(nombres.map((n) => n.trim()).filter((n) => n && !mapa.has(n.toLowerCase())))]
  if (faltantes.length) {
    const base = Math.max(0, ...existentes.map((c) => c.orden)) + 1
    const nuevas = check(
      await supabase.from('categorias').insert(faltantes.map((nombre, i) => ({ nombre, orden: base + i }))).select('id, nombre'),
    )
    nuevas.forEach((c) => mapa.set(c.nombre.toLowerCase(), c.id))
  }
  return mapa
}

export function useAgregarPregunta(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (d: NuevaPregunta) => {
      let categoriaId = d.categoriaId
      if (!categoriaId && d.categoriaNueva) categoriaId = (await resolverCategorias([d.categoriaNueva])).get(d.categoriaNueva.trim().toLowerCase())
      if (!categoriaId) throw new Error('Seleccione o escriba una categoría')
      return check(
        await supabase
          .from('preguntas')
          .insert({
            auditoria_id: auditoriaId, categoria_id: categoriaId, control_id: d.control_id, texto: d.texto, guia: d.guia,
            recomendacion: d.recomendacion, prob_sugerida: d.prob_sugerida, imp_sugerido: d.imp_sugerido, orden: 1000,
          })
          .select('id')
          .single(),
      )
    },
    onSuccess: () => {
      invalidar(qc, auditoriaId)
      qc.invalidateQueries({ queryKey: ['categorias'] })
    },
  })
}

export function useEliminarPregunta(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const r = check(await supabase.from('preguntas').delete().eq('id', id).select('id'))
      if (!r.length) throw new Error('No tiene permisos para eliminar preguntas')
    },
    onSuccess: () => invalidar(qc, auditoriaId),
  })
}

export interface ResultadoImportacion {
  nuevas: number
  actualizadas: number
  sinCambios: number
}

/**
 * Importa preguntas desde Excel.
 * - Si la fila trae un ID de esta auditoría (o el mismo texto), actualiza solo respuesta y observación.
 * - Si no existe, la agrega con todos sus datos.
 */
export function useImportarChecklist(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ filas, fuente }: { filas: FilaImportada[]; fuente: FuenteDato }): Promise<ResultadoImportacion> => {
      const actuales = check(
        await supabase.from('preguntas').select('id, texto, respuesta, observacion').eq('auditoria_id', auditoriaId),
      )
      const porId = new Map(actuales.map((p) => [p.id, p]))
      const porTexto = new Map(actuales.map((p) => [p.texto.trim().toLowerCase(), p]))
      const controles = check(await supabase.from('controles').select('id, codigo').eq('marco', 'ISO27001:2022'))
      const ctrl = new Map(controles.map((c) => [c.codigo, c.id]))

      const res: ResultadoImportacion = { nuevas: 0, actualizadas: 0, sinCambios: 0 }
      const nuevas: FilaImportada[] = []
      for (const f of filas) {
        const existente = (f.id && porId.get(f.id)) || porTexto.get(f.pregunta.trim().toLowerCase())
        if (!existente) {
          nuevas.push(f)
          continue
        }
        const respuesta: ValorRespuesta | null = f.respuesta
        if (existente.respuesta === respuesta && (existente.observacion ?? null) === f.observacion) {
          res.sinCambios++
          continue
        }
        check(
          await supabase
            .from('preguntas')
            .update({ respuesta, observacion: f.observacion, ...(respuesta ? { fuente_dato: fuente } : {}) })
            .eq('id', existente.id)
            .select('id'),
        )
        res.actualizadas++
      }

      if (nuevas.length) {
        const cats = await resolverCategorias(nuevas.map((f) => f.categoria))
        check(
          await supabase.from('preguntas').insert(
            nuevas.map((f, i) => ({
              auditoria_id: auditoriaId,
              categoria_id: cats.get(f.categoria.trim().toLowerCase())!,
              control_id: (f.control && ctrl.get(f.control)) || null,
              texto: f.pregunta,
              guia: f.guia,
              recomendacion: f.recomendacion,
              prob_sugerida: f.probabilidad ?? 3,
              imp_sugerido: f.impacto ?? 3,
              respuesta: f.respuesta,
              observacion: f.observacion,
              fuente_dato: f.respuesta ? fuente : null,
              orden: 500 + i,
            })),
          ).select('id'),
        )
        res.nuevas = nuevas.length
      }
      return res
    },
    onSuccess: () => {
      invalidar(qc, auditoriaId)
      qc.invalidateQueries({ queryKey: ['categorias'] })
    },
  })
}
