import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { check, supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

export type Perfil = Tables<'perfiles'>

interface AuthState {
  session: Session | null
  perfil: Perfil | null
  cargando: boolean
  /** Rol global: admin o auditor (los permisos por auditoría los aplica RLS). */
  puedeEditar: boolean
  esAdmin: boolean
  cerrarSesion: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [iniciando, setIniciando] = useState(true)
  const qc = useQueryClient()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setIniciando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  const perfilQ = useQuery({
    queryKey: ['perfil', userId],
    enabled: !!userId,
    queryFn: async () => check(await supabase.from('perfiles').select('*').eq('id', userId!).single()),
  })

  const valor = useMemo<AuthState>(() => {
    const perfil = perfilQ.data ?? null
    const activo = !!perfil?.activo
    return {
      session,
      perfil,
      cargando: iniciando || (!!userId && perfilQ.isLoading),
      puedeEditar: activo && (perfil?.rol === 'admin' || perfil?.rol === 'auditor'),
      esAdmin: activo && perfil?.rol === 'admin',
      cerrarSesion: async () => {
        await supabase.auth.signOut()
        qc.clear()
      },
    }
  }, [session, perfilQ.data, perfilQ.isLoading, iniciando, userId, qc])

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
