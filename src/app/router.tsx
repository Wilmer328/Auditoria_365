import { createBrowserRouter, Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '@/components/shared'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireAuth, RequireRole } from '@/features/auth/guards'
import { AuditoriaActivaProvider } from '@/features/auditorias/AuditoriaActiva'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { AuditoriasPage } from '@/features/auditorias/AuditoriasPage'
import { AuditoriaDetallePage } from '@/features/auditorias/AuditoriaDetallePage'
import { ChecklistPage } from '@/features/checklist/ChecklistPage'
import { EvidenciasPage } from '@/features/evidencias/EvidenciasPage'
import { HallazgosPage } from '@/features/hallazgos/HallazgosPage'
import { RiesgosPage } from '@/features/riesgos/RiesgosPage'
import { TratamientoPage } from '@/features/riesgos/TratamientoPage'
import { ActivosPage } from '@/features/activos/ActivosPage'
import { PhishingPage } from '@/features/phishing/PhishingPage'
import { UsuariosPage } from '@/features/usuarios/UsuariosPage'
import { BitacoraPage } from '@/features/bitacora/BitacoraPage'
import { PlantillasPage } from '@/features/plantillas/PlantillasPage'
import { IntegracionesPage } from '@/features/integraciones/IntegracionesPage'
import { InformesPage } from '@/features/informes/InformesPage'
import { AppLayout } from './layout/AppLayout'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AuditoriaActivaProvider>
          <AppLayout />
        </AuditoriaActivaProvider>
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'auditorias', element: <AuditoriasPage /> },
      { path: 'auditorias/:id', element: <AuditoriaDetallePage /> },
      { path: 'checklist', element: <ChecklistPage /> },
      { path: 'evidencias', element: <EvidenciasPage /> },
      { path: 'activos', element: <ActivosPage /> },
      { path: 'hallazgos', element: <HallazgosPage /> },
      { path: 'riesgos', element: <RiesgosPage /> },
      { path: 'tratamiento', element: <TratamientoPage /> },
      { path: 'informes', element: <InformesPage /> },
      { path: 'phishing', element: <PhishingPage /> },
      { path: 'bitacora', element: <BitacoraPage /> },
      { path: 'plantillas', element: <PlantillasPage /> },
      { path: 'integraciones', element: <IntegracionesPage /> },
      { path: 'usuarios', element: <RequireRole admin><UsuariosPage /></RequireRole> },
      {
        path: '*',
        element: (
          <EmptyState
            icon={Compass}
            title="Página no encontrada"
            description="La sección solicitada no existe o aún no está disponible."
            action={<Link to="/" className="text-sm text-blue-600 hover:underline">Volver al dashboard</Link>}
          />
        ),
      },
    ],
  },
])
