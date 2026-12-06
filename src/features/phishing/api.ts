import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { check, supabase } from '@/lib/supabase'
import type { TablesUpdate } from '@/types/database'

export function useCampanas(auditoriaId: string | undefined) {
  return useQuery({
    queryKey: ['campanas', auditoriaId],
    enabled: !!auditoriaId,
    queryFn: async () =>
      check(await supabase.from('campanas_phishing').select('*').eq('auditoria_id', auditoriaId!).order('fecha', { ascending: false })),
  })
}
export type Campana = NonNullable<ReturnType<typeof useCampanas>['data']>[number]

/** Tasas de una campaña (sobre correos enviados). */
export function tasas(c: { enviados: number; clics: number; reportados: number }) {
  const t = (n: number) => (c.enviados ? Math.round((n / c.enviados) * 1000) / 10 : null)
  return { clic: t(c.clics), reporte: t(c.reportados) }
}

export function useGuardarCampana(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...d }: TablesUpdate<'campanas_phishing'> & { id?: string }) => {
      if (id) return check(await supabase.from('campanas_phishing').update(d).eq('id', id).select('id').single())
      return check(await supabase.from('campanas_phishing')
        .insert({ ...d, nombre: d.nombre!, fecha: d.fecha!, auditoria_id: auditoriaId }).select('id').single())
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['campanas', auditoriaId] }),
  })
}

export function useEliminarCampana(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => { check(await supabase.from('campanas_phishing').delete().eq('id', id).select('id')) },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['campanas', auditoriaId] }),
  })
}
