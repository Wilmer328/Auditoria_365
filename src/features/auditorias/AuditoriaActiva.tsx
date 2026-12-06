import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { check, supabase } from '@/lib/supabase'
import { useAuth } from '@/features/auth/AuthProvider'

const SELECT =
  'id, codigo, titulo, estado, es_demo, fecha_inicio, fecha_fin, created_at, empresas(id, nombre, tipo_organizacion), plantas(nombre), auditoria_miembros(usuario_id, rol_en_auditoria)'

export function useAuditorias() {
  const { session } = useAuth()
  return useQuery({
    queryKey: ['auditorias'],
    enabled: !!session,
    queryFn: async () =>
      check(await supabase.from('auditorias').select(SELECT).order('created_at', { ascending: false })),
  })
}

export type AuditoriaResumen = NonNullable<ReturnType<typeof useAuditorias>['data']>[number]

/**
 * ¿El usuario actual puede editar esta auditoría? (misma regla que la función SQL puede_editar)
 * Admin, o rol global auditor + miembro como líder/auditor.
 */
export function usePuedeEditar(auditoria: AuditoriaResumen | null | undefined) {
  const { perfil, esAdmin } = useAuth()
  if (!auditoria || !perfil?.activo) return false
  if (esAdmin) return true
  if (perfil.rol !== 'auditor') return false
  const m = auditoria.auditoria_miembros.find((x) => x.usuario_id === perfil.id)
  return m?.rol_en_auditoria === 'lider' || m?.rol_en_auditoria === 'auditor'
}

interface Ctx {
  auditorias: AuditoriaResumen[]
  activa: AuditoriaResumen | null
  setActivaId: (id: string) => void
  cargando: boolean
}

const AuditoriaActivaContext = createContext<Ctx | null>(null)
const CLAVE = 'autoaudit.auditoriaActiva'

/** Auditoría sobre la que trabajan los módulos (activos, evidencias, checklist, riesgos…). */
export function AuditoriaActivaProvider({ children }: { children: ReactNode }) {
  const q = useAuditorias()
  const [activaId, setActivaIdState] = useState<string | null>(() => localStorage.getItem(CLAVE))

  const auditorias = useMemo(() => q.data ?? [], [q.data])
  const activa = auditorias.find((a) => a.id === activaId) ?? auditorias[0] ?? null

  useEffect(() => {
    if (activa && activa.id !== activaId) setActivaIdState(activa.id)
  }, [activa, activaId])

  const valor = useMemo<Ctx>(
    () => ({
      auditorias,
      activa,
      cargando: q.isLoading,
      setActivaId: (id) => {
        localStorage.setItem(CLAVE, id)
        setActivaIdState(id)
      },
    }),
    [auditorias, activa, q.isLoading],
  )

  return <AuditoriaActivaContext.Provider value={valor}>{children}</AuditoriaActivaContext.Provider>
}

export function useAuditoriaActiva() {
  const ctx = useContext(AuditoriaActivaContext)
  if (!ctx) throw new Error('useAuditoriaActiva debe usarse dentro de AuditoriaActivaProvider')
  return ctx
}
