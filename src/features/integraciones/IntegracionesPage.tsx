import { Link } from 'react-router-dom'
import { CircleSlash, KeyRound, PlugZap, ServerCog, ShieldCheck } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/shared'

/**
 * Página informativa. AutoAudit 365 no tiene integraciones configuradas y no simula conexiones:
 * toda la evidencia se obtiene y carga manualmente por el auditor.
 */
interface Integracion {
  nombre: string
  proposito: string
  situacion: string
  requiere: string[]
  hoy: string
}

const INTEGRACIONES: Integracion[] = [
  {
    nombre: 'Directorio de usuarios (Active Directory / Microsoft Entra ID)',
    proposito: 'Verificar cuentas compartidas, cuentas inactivas y pertenencia a grupos privilegiados.',
    situacion: 'Por confirmar: no se ha verificado si la organización utiliza un directorio ni cuál.',
    requiere: ['Confirmar el servicio de directorio utilizado', 'Cuenta o aplicación con permisos de solo lectura autorizada por la organización', 'Función de servidor (Supabase Edge Function) que guarde las credenciales como secreto'],
    hoy: 'Solicitar un listado de cuentas exportado por el administrador y cargarlo como evidencia.',
  },
  {
    nombre: 'Consola antimalware (CrowdStrike, reportado por la empresa)',
    proposito: 'Comprobar la cobertura del agente en los equipos y el estado de las detecciones.',
    situacion: 'La empresa reporta usar CrowdStrike. Licencia, módulos y cobertura no han sido verificados.',
    requiere: ['Credenciales de API de solo lectura emitidas por la organización', 'Confirmar el alcance de la licencia', 'Función de servidor para consultar la API sin exponer claves'],
    hoy: 'Capturas o reportes exportados de la consola, cargados como evidencia.',
  },
  {
    nombre: 'Firewall perimetral',
    proposito: 'Revisar reglas, servicios expuestos y registros.',
    situacion: 'Marca, modelo y forma de administración por identificar.',
    requiere: ['Identificar el equipo y su interfaz de gestión', 'Autorización para acceso de solo lectura o exportación de configuración'],
    hoy: 'Exportación de la configuración o capturas revisadas junto al ingeniero de redes.',
  },
  {
    nombre: 'Sistema de respaldos',
    proposito: 'Verificar la ejecución de respaldos y las pruebas de restauración.',
    situacion: 'Respaldos diarios reportados; herramienta y destino por identificar.',
    requiere: ['Identificar la solución de respaldo', 'Acceso a los registros de ejecución'],
    hoy: 'Registros de ejecución y evidencia de una prueba de restauración.',
  },
  {
    nombre: 'Sistema de tickets de soporte',
    proposito: 'Medir tiempos de atención y trazabilidad de incidentes.',
    situacion: 'No existe: el soporte se atiende por WhatsApp y correo. La empresa contempla un sistema en 2027.',
    requiere: ['Que la organización implemente el sistema', 'Definir la API o exportación disponible'],
    hoy: 'Muestras de solicitudes recibidas por correo o WhatsApp como evidencia.',
  },
  {
    nombre: 'Plataforma de simulación de phishing',
    proposito: 'Importar automáticamente los resultados de las campañas.',
    situacion: 'No se ha definido plataforma ni se ha ejecutado ninguna campaña real.',
    requiere: ['Autorización formal de la organización', 'Seleccionar la plataforma', 'Exportación de resultados o API'],
    hoy: 'Registrar los resultados manualmente en Simulación de phishing.',
  },
]

export function IntegracionesPage() {
  return (
    <>
      <PageHeader
        title="Integraciones"
        description="Conexiones con sistemas de la organización que podrían automatizar la obtención de evidencia."
      />

      <div className="mb-6 grid gap-3 md:grid-cols-3">
        <Card className="p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-navy-900"><CircleSlash className="size-4 text-slate-500" /> Ninguna integración configurada</p>
          <p className="mt-1 text-xs text-slate-600">AutoAudit 365 no se conecta a sistemas externos ni simula esas conexiones. Toda la evidencia la carga el auditor.</p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-navy-900"><KeyRound className="size-4 text-slate-500" /> Credenciales fuera del navegador</p>
          <p className="mt-1 text-xs text-slate-600">Una integración real guardaría sus claves como secretos del servidor (Supabase Edge Functions), nunca en el frontend.</p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-navy-900"><ShieldCheck className="size-4 text-slate-500" /> Autorización y solo lectura</p>
          <p className="mt-1 text-xs text-slate-600">Cada conexión requiere autorización de la organización y permisos de solo lectura. Los datos obtenidos seguirían marcándose por su origen.</p>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {INTEGRACIONES.map((i) => (
          <Card key={i.nombre} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="flex items-start gap-2 text-sm font-semibold text-slate-900"><ServerCog className="mt-0.5 size-4 shrink-0 text-slate-400" /> {i.nombre}</h2>
              <Badge tone="neutral">No configurada</Badge>
            </div>
            <p className="mt-2 text-sm text-slate-600">{i.proposito}</p>
            <dl className="mt-3 space-y-2 text-xs">
              <div><dt className="font-semibold text-slate-700">Situación conocida</dt><dd className="text-slate-600">{i.situacion}</dd></div>
              <div>
                <dt className="font-semibold text-slate-700">Qué se necesitaría</dt>
                <dd><ul className="list-disc pl-4 text-slate-600">{i.requiere.map((r) => <li key={r}>{r}</li>)}</ul></dd>
              </div>
              <div><dt className="font-semibold text-slate-700">Cómo se obtiene la evidencia hoy</dt><dd className="text-slate-600">{i.hoy}</dd></div>
            </dl>
          </Card>
        ))}
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
        <PlugZap className="size-3.5" /> Mientras no exista una integración, registre la evidencia en <Link className="text-blue-600 hover:underline" to="/evidencias">Evidencias</Link> indicando su origen (reportado o comprobado).
      </p>
    </>
  )
}
