import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { check, supabase } from '@/lib/supabase'
import type { TablesInsert, TablesUpdate } from '@/types/database'

const SELECT = '*, riesgos(id, codigo, nivel, estado)'

export function useInventario(auditoriaId: string | undefined) {
  return useQuery({
    queryKey: ['inventario', auditoriaId],
    enabled: !!auditoriaId,
    queryFn: async () =>
      check(await supabase.from('activos').select(SELECT).eq('auditoria_id', auditoriaId!).order('tipo').order('nombre')),
  })
}
export type Activo = NonNullable<ReturnType<typeof useInventario>['data']>[number]

function useInvalidar(auditoriaId: string) {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['inventario', auditoriaId] })
    qc.invalidateQueries({ queryKey: ['activos', auditoriaId] }) // selector de activos en Riesgos
    qc.invalidateQueries({ queryKey: ['riesgos', auditoriaId] })
  }
}

export function useGuardarActivo(auditoriaId: string) {
  const invalidar = useInvalidar(auditoriaId)
  return useMutation({
    mutationFn: async ({ id, ...datos }: TablesUpdate<'activos'> & { id?: string }) => {
      if (id) return check(await supabase.from('activos').update(datos).eq('id', id).select('id').single())
      return check(await supabase.from('activos')
        .insert({ ...(datos as Omit<TablesInsert<'activos'>, 'auditoria_id'>), auditoria_id: auditoriaId }).select('id').single())
    },
    onSuccess: invalidar,
  })
}

export function useEliminarActivo(auditoriaId: string) {
  const invalidar = useInvalidar(auditoriaId)
  return useMutation({
    mutationFn: async (id: string) => { check(await supabase.from('activos').delete().eq('id', id).select('id')) },
    onSuccess: invalidar,
  })
}
