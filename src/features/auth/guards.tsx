import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ShieldOff } from 'lucide-react'
import { EmptyState, Loading } from '@/components/shared'
import { useAuth } from './AuthProvider'

/**
 * Protege rutas en el frontend (experiencia de usuario).
 * La protección real de los datos la aplican las políticas RLS en la base de datos.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, perfil, cargando, cerrarSesion } = useAuth()
  const location = useLocation()

  if (cargando) return <Loading label="Verificando sesión…" />
  if (!session) return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  if (perfil && !perfil.activo) {
    return (
      <EmptyState
        icon={ShieldOff}
        title="Cuenta desactivada"
        description="Su cuenta fue desactivada por un administrador."
        action={
          <button className="text-sm text-blue-600 hover:underline" onClick={cerrarSesion}>
            Cerrar sesión
          </button>
        }
      />
    )
  }
  return <>{children}</>
}

export function RequireRole({ admin, children }: { admin?: boolean; children: ReactNode }) {
  const { esAdmin, puedeEditar } = useAuth()
  const permitido = admin ? esAdmin : puedeEditar
  if (!permitido) {
    return (
      <EmptyState
        icon={ShieldOff}
        title="Acceso restringido"
        description="Su rol no tiene permisos para acceder a esta sección."
      />
    )
  }
  return <>{children}</>
}
