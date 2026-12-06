import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** true si faltan variables de entorno (se muestra una pantalla de configuración). */
export const supabaseConfigFaltante = !url || !anonKey

// Solo se usa la clave pública (anon/publishable). La seguridad real la aplican las políticas RLS.
export const supabase = createClient<Database>(url ?? 'http://localhost', anonKey ?? 'missing', {
  auth: { persistSession: true, autoRefreshToken: true },
})

/**
 * Registra una cuenta nueva con la clave pública, en un cliente aislado que no guarda sesión,
 * para que el administrador que la crea no pierda la suya. No usa claves secretas.
 */
export function clienteAltaUsuarios() {
  return createClient<Database>(url ?? 'http://localhost', anonKey ?? 'missing', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'autoaudit-alta' },
  })
}

/** Lanza el error de Supabase para que React Query lo gestione. */
export function check<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message)
  return res.data as NonNullable<T>
}
