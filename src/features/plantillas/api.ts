import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { check, supabase } from '@/lib/supabase'
import type { TablesInsert, TablesUpdate } from '@/types/database'

export function useListaPlantillas() {
  return useQuery({
    queryKey: ['plantillas-gestion'],
    queryFn: async () =>
      check(await supabase.from('plantillas')
        .select('id, codigo, nombre, descripcion, tipo_organizacion, sistema, created_at, plantilla_preguntas(count)')
        .order('sistema', { ascending: false }).order('nombre')),
  })
}
export type PlantillaResumen = NonNullable<ReturnType<typeof useListaPlantillas>['data']>[number]

export function usePreguntasPlantilla(plantillaId: string | undefined) {
  return useQuery({
    queryKey: ['plantilla-preguntas', plantillaId],
    enabled: !!plantillaId,
    queryFn: async () =>
      check(await supabase.from('plantilla_preguntas')
        .select('*, categorias(nombre, orden), controles(codigo, titulo)')
        .eq('plantilla_id', plantillaId!).order('orden')),
  })
}
export type PreguntaPlantilla = NonNullable<ReturnType<typeof usePreguntasPlantilla>['data']>[number]

function useInvalidar() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['plantillas-gestion'] })
    qc.invalidateQueries({ queryKey: ['plantillas'] }) // selector al crear auditoría / aplicar plantilla
    qc.invalidateQueries({ queryKey: ['plantilla-preguntas'] })
  }
}

export function useDuplicarPlantilla() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async ({ origen, nombre }: { origen: string; nombre: string }) =>
      check(await supabase.rpc('duplicar_plantilla', { p_origen: origen, p_nombre: nombre })) as string,
    onSuccess: invalidar,
  })
}

export function useGuardarPlantilla() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async ({ id, ...d }: TablesUpdate<'plantillas'> & { id?: string }) => {
      if (id) return check(await supabase.from('plantillas').update(d).eq('id', id).select('id').single()).id
      return check(await supabase.from('plantillas').insert(d as TablesInsert<'plantillas'>).select('id').single()).id
    },
    onSuccess: invalidar,
  })
}

export function useEliminarPlantilla() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async (id: string) => { check(await supabase.from('plantillas').delete().eq('id', id).select('id')) },
    onSuccess: invalidar,
  })
}

export function useGuardarPreguntaPlantilla() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async ({ id, ...d }: TablesUpdate<'plantilla_preguntas'> & { id?: string }) => {
      if (id) return check(await supabase.from('plantilla_preguntas').update(d).eq('id', id).select('id').single())
      return check(await supabase.from('plantilla_preguntas').insert(d as TablesInsert<'plantilla_preguntas'>).select('id').single())
    },
    onSuccess: invalidar,
  })
}

export function useEliminarPreguntaPlantilla() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async (id: string) => { check(await supabase.from('plantilla_preguntas').delete().eq('id', id).select('id')) },
    onSuccess: invalidar,
  })
}
