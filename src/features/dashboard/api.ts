import { useQuery } from '@tanstack/react-query'
import { check, supabase } from '@/lib/supabase'
import { calcularIndicadores } from '@/lib/engine/indicadores'

/** Carga los datos del dashboard. `auditoriaId = null` → todas las auditorías visibles para el usuario (RLS). */
export function useIndicadores(auditoriaId: string | null) {
  return useQuery({
    queryKey: ['dashboard', auditoriaId],
    queryFn: async () => {
      const filtro = <T extends { eq: (c: string, v: string) => T }>(q: T) =>
        auditoriaId ? q.eq('auditoria_id', auditoriaId) : q

      let audQ = supabase.from('auditorias').select('id, estado, es_demo')
      if (auditoriaId) audQ = audQ.eq('id', auditoriaId)

      const [auditorias, preguntas, hallazgos, riesgos, snapshots, evidencias, parametros] = await Promise.all([
        audQ,
        filtro(supabase.from('preguntas').select('auditoria_id, control_id, respuesta, categorias(nombre, orden)')),
        filtro(supabase.from('hallazgos').select('id, auditoria_id, estado')),
        filtro(supabase.from('riesgos').select('auditoria_id, hallazgo_id, nivel, estado')),
        filtro(supabase.from('cumplimiento_snapshots').select('auditoria_id, fecha, pct, evaluadas')),
        filtro(supabase.from('evidencias').select('id', { count: 'exact', head: true })),
        supabase.from('parametros').select('peso_en_proceso').single(),
      ])
      if (evidencias.error) throw new Error(evidencias.error.message)

      return calcularIndicadores({
        auditorias: check(auditorias),
        preguntas: check(preguntas).map((p) => ({
          auditoria_id: p.auditoria_id,
          control_id: p.control_id,
          respuesta: p.respuesta,
          categoria: p.categorias?.nombre ?? 'Sin categoría',
          orden: p.categorias?.orden ?? 99,
        })),
        hallazgos: check(hallazgos),
        riesgos: check(riesgos),
        snapshots: check(snapshots).map((s) => ({ ...s, pct: s.pct === null ? null : Number(s.pct) })),
        evidencias: evidencias.count ?? 0,
        pesoEnProceso: Number(check(parametros).peso_en_proceso),
      })
    },
  })
}
