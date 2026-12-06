import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { check, supabase } from '@/lib/supabase'
import type { TablesInsert, TablesUpdate } from '@/types/database'

function invalidarTodo(qc: ReturnType<typeof useQueryClient>, auditoriaId: string) {
  for (const k of ['hallazgos', 'riesgos', 'acciones', 'checklist', 'evidencias']) qc.invalidateQueries({ queryKey: [k, auditoriaId] })
  qc.invalidateQueries({ queryKey: ['dashboard'] })
}

// ---------------------------------------------------------------- Hallazgos
const SELECT_HALLAZGO =
  '*, controles(codigo, titulo), preguntas(texto), riesgos(id, codigo, probabilidad, impacto, prob_sugerida, imp_sugerido, puntaje, nivel, nivel_sugerido, estado), evidencia_hallazgos(evidencias(id, codigo, titulo, archivo_path, archivo_nombre)), creador:creado_por(nombre), validador:validado_por(nombre)'

export function useHallazgos(auditoriaId: string | undefined) {
  return useQuery({
    queryKey: ['hallazgos', auditoriaId],
    enabled: !!auditoriaId,
    queryFn: async () =>
      check(await supabase.from('hallazgos').select(SELECT_HALLAZGO).eq('auditoria_id', auditoriaId!).order('numero')),
  })
}
export type Hallazgo = NonNullable<ReturnType<typeof useHallazgos>['data']>[number]

/** El riesgo asociado puede llegar como objeto o arreglo según la relación detectada. */
export function riesgoDe(h: Hallazgo) {
  const r = h.riesgos as unknown
  return (Array.isArray(r) ? r[0] : r) as
    | { id: string; codigo: string; probabilidad: number; impacto: number; prob_sugerida: number | null; imp_sugerido: number | null; puntaje: number | null; nivel: import('@/lib/labels').NivelRiesgo | null; nivel_sugerido: import('@/lib/labels').NivelRiesgo | null; estado: import('@/lib/labels').EstadoRiesgo }
    | null
    | undefined
}

export function useGuardarHallazgo(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...c }: TablesUpdate<'hallazgos'> & { id: string }) =>
      check(await supabase.from('hallazgos').update(c).eq('id', id).select('id').single()),
    onSuccess: () => invalidarTodo(qc, auditoriaId),
  })
}

export function useCrearHallazgo(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (d: { hallazgo: Omit<TablesInsert<'hallazgos'>, 'auditoria_id'>; riesgo?: Omit<TablesInsert<'riesgos'>, 'auditoria_id' | 'hallazgo_id'> }) => {
      const h = check(await supabase.from('hallazgos').insert({ ...d.hallazgo, auditoria_id: auditoriaId }).select('id, codigo').single())
      if (d.riesgo) check(await supabase.from('riesgos').insert({ ...d.riesgo, auditoria_id: auditoriaId, hallazgo_id: h.id }).select('id'))
      return h
    },
    onSuccess: () => invalidarTodo(qc, auditoriaId),
  })
}

export function useEliminarHallazgo(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (h: { id: string; riesgoId?: string; eliminarRiesgo: boolean }) => {
      if (h.riesgoId && h.eliminarRiesgo) check(await supabase.from('riesgos').delete().eq('id', h.riesgoId).select('id'))
      const r = check(await supabase.from('hallazgos').delete().eq('id', h.id).select('id'))
      if (!r.length) throw new Error('No tiene permisos para eliminar hallazgos')
    },
    onSuccess: () => invalidarTodo(qc, auditoriaId),
  })
}

export function useVincularEvidenciaHallazgo(auditoriaId: string) {
  const qc = useQueryClient()
  const vincular = useMutation({
    mutationFn: async (d: { evidenciaId: string; hallazgoId: string }) =>
      check(await supabase.from('evidencia_hallazgos').insert({ evidencia_id: d.evidenciaId, hallazgo_id: d.hallazgoId }).select()),
    onSuccess: () => invalidarTodo(qc, auditoriaId),
  })
  const desvincular = useMutation({
    mutationFn: async (d: { evidenciaId: string; hallazgoId: string }) =>
      check(await supabase.from('evidencia_hallazgos').delete().eq('evidencia_id', d.evidenciaId).eq('hallazgo_id', d.hallazgoId).select()),
    onSuccess: () => invalidarTodo(qc, auditoriaId),
  })
  return { vincular, desvincular }
}

// ---------------------------------------------------------------- Riesgos
const SELECT_RIESGO =
  '*, hallazgos(id, codigo, titulo, estado), activos(id, nombre, tipo), acciones_tratamiento(id, accion, responsable, fecha_limite, estado, avance), validador:validado_por(nombre)'

export function useRiesgos(auditoriaId: string | undefined) {
  return useQuery({
    queryKey: ['riesgos', auditoriaId],
    enabled: !!auditoriaId,
    queryFn: async () =>
      check(await supabase.from('riesgos').select(SELECT_RIESGO).eq('auditoria_id', auditoriaId!).order('numero')),
  })
}
export type Riesgo = NonNullable<ReturnType<typeof useRiesgos>['data']>[number]

export function useGuardarRiesgo(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...c }: TablesUpdate<'riesgos'> & { id: string }) =>
      check(await supabase.from('riesgos').update(c).eq('id', id).select('id').single()),
    onSuccess: () => invalidarTodo(qc, auditoriaId),
  })
}

export function useCrearRiesgo(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (r: Omit<TablesInsert<'riesgos'>, 'auditoria_id'>) =>
      check(await supabase.from('riesgos').insert({ ...r, auditoria_id: auditoriaId }).select('id, codigo').single()),
    onSuccess: () => invalidarTodo(qc, auditoriaId),
  })
}

export function useEliminarRiesgo(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const r = check(await supabase.from('riesgos').delete().eq('id', id).select('id'))
      if (!r.length) throw new Error('No tiene permisos para eliminar riesgos')
    },
    onSuccess: () => invalidarTodo(qc, auditoriaId),
  })
}

export function useActivos(auditoriaId: string | undefined) {
  return useQuery({
    queryKey: ['activos', auditoriaId],
    enabled: !!auditoriaId,
    queryFn: async () =>
      check(await supabase.from('activos').select('id, nombre, tipo').eq('auditoria_id', auditoriaId!).order('nombre')),
  })
}

// ---------------------------------------------------------------- Plan de tratamiento
export function useAcciones(auditoriaId: string | undefined) {
  return useQuery({
    queryKey: ['acciones', auditoriaId],
    enabled: !!auditoriaId,
    queryFn: async () =>
      check(
        await supabase
          .from('acciones_tratamiento')
          .select('*, riesgos(id, codigo, titulo, nivel, puntaje, hallazgos(codigo))')
          .eq('auditoria_id', auditoriaId!)
          .order('fecha_limite', { ascending: true, nullsFirst: false }),
      ),
  })
}
export type Accion = NonNullable<ReturnType<typeof useAcciones>['data']>[number]

export function useAccionesMutaciones(auditoriaId: string) {
  const qc = useQueryClient()
  const ok = () => invalidarTodo(qc, auditoriaId)
  const crear = useMutation({
    mutationFn: async (a: Omit<TablesInsert<'acciones_tratamiento'>, 'auditoria_id'>) =>
      // auditoria_id lo asigna el trigger a partir del riesgo
      check(await supabase.from('acciones_tratamiento').insert({ ...a, auditoria_id: auditoriaId }).select('id').single()),
    onSuccess: ok,
  })
  const guardar = useMutation({
    mutationFn: async ({ id, ...c }: TablesUpdate<'acciones_tratamiento'> & { id: string }) =>
      check(await supabase.from('acciones_tratamiento').update(c).eq('id', id).select('id').single()),
    onSuccess: ok,
  })
  const eliminar = useMutation({
    mutationFn: async (id: string) => {
      const r = check(await supabase.from('acciones_tratamiento').delete().eq('id', id).select('id'))
      if (!r.length) throw new Error('No tiene permisos para eliminar acciones')
    },
    onSuccess: ok,
  })
  return { crear, guardar, eliminar }
}

/** Una acción está vencida si tiene fecha límite pasada y no está completada ni cancelada. */
export function estaVencida(a: { fecha_limite: string | null; estado: string }) {
  if (!a.fecha_limite || a.estado === 'completada' || a.estado === 'cancelada') return false
  return a.fecha_limite < new Date().toISOString().slice(0, 10)
}
