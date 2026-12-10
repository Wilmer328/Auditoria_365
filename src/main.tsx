import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { supabaseConfigFaltante } from '@/lib/supabase'
import { recargarPorVersionNueva } from '@/lib/modulos'
import { router } from '@/app/router'
import './index.css'

// Archivos precargados de una versión ya reemplazada: recargar para obtener la vigente
window.addEventListener('vite:preloadError', (e) => {
  if (recargarPorVersionNueva()) e.preventDefault()
})

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
})

function ConfigFaltante() {
  return (
    <div className="mx-auto mt-24 max-w-lg rounded-lg border border-line bg-white p-6 text-sm shadow-sm">
      <h1 className="text-base font-semibold text-navy-900">Configuración incompleta</h1>
      <p className="mt-2 text-slate-600">
        Faltan las variables <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code>. Copie{' '}
        <code>.env.example</code> como <code>.env.local</code>, complete los valores y reinicie el servidor.
      </p>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {supabaseConfigFaltante ? (
      <ConfigFaltante />
    ) : (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
          <Toaster richColors position="top-right" />
        </AuthProvider>
      </QueryClientProvider>
    )}
  </StrictMode>,
)
