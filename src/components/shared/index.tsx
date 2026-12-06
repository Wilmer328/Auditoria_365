import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { AlertTriangle, CheckCircle2, FlaskConical, Inbox, Loader2, MessageSquareText } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn, pct } from '@/lib/utils'
import {
  COLOR_RIESGO,
  ESTADO_AUDITORIA,
  FUENTE_DATO,
  NIVEL_RIESGO,
  type EstadoAuditoria,
  type FuenteDato,
  type NivelRiesgo,
} from '@/lib/labels'

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-navy-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  accent,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon: LucideIcon
  /** Color del acento (solo para niveles de riesgo); el valor siempre usa texto neutro. */
  accent?: string
}) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-line bg-white p-4 shadow-sm">
      {accent && <span className="absolute inset-y-0 left-0 w-1" style={{ background: accent }} aria-hidden />}
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <Icon className="size-4 text-slate-400" aria-hidden />
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-navy-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

export function RiskBadge({ nivel, puntaje }: { nivel: NivelRiesgo | null; puntaje?: number | null }) {
  if (!nivel) return <Badge>Sin clasificar</Badge>
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-800 whitespace-nowrap">
      <span className="size-2.5 rounded-full" style={{ background: COLOR_RIESGO[nivel] }} aria-hidden />
      {NIVEL_RIESGO[nivel]}
      {puntaje != null && <span className="text-slate-500 tabular-nums">· {puntaje}</span>}
    </span>
  )
}

export function SourceBadge({ fuente }: { fuente: FuenteDato | null | undefined }) {
  if (!fuente) return null
  const tone = fuente === 'comprobado' ? 'green' : fuente === 'reportado' ? 'neutral' : 'violet'
  const Icon = fuente === 'comprobado' ? CheckCircle2 : fuente === 'reportado' ? MessageSquareText : FlaskConical
  return (
    <Badge tone={tone} title={FUENTE_DATO[fuente].ayuda}>
      <Icon aria-hidden />
      {FUENTE_DATO[fuente].label}
    </Badge>
  )
}

export function AuditStatusBadge({ estado }: { estado: EstadoAuditoria }) {
  const tone = ({ planificacion: 'neutral', en_proceso: 'blue', en_revision: 'yellow', finalizada: 'green' } as const)[estado]
  return <Badge tone={tone}>{ESTADO_AUDITORIA[estado]}</Badge>
}

export function DemoBanner({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-md border border-violet-200 bg-violet-50 px-3 py-2 text-xs text-violet-900',
        className,
      )}
      role="note"
    >
      <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>
        <strong>Datos de demostración.</strong> Esta información sirve para mostrar el funcionamiento del sistema y{' '}
        <strong>no constituye un resultado de auditoría</strong>. Los datos marcados como "Reportado" provienen de la
        empresa y aún no han sido verificados con evidencia.
      </p>
    </div>
  )
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: {
  icon?: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 rounded-full bg-slate-100 p-3">
        <Icon className="size-5 text-slate-500" aria-hidden />
      </div>
      <p className="text-sm font-medium text-slate-900">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      {label}
    </div>
  )
}

export function ErrorState({ error }: { error: unknown }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>
        <p className="font-medium">No se pudo cargar la información</p>
        <p className="mt-0.5 text-red-700">{error instanceof Error ? error.message : String(error)}</p>
      </div>
    </div>
  )
}

export function ProgressBar({ value, className }: { value: number | null; className?: string }) {
  const v = Math.max(0, Math.min(100, value ?? 0))
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-blue-600" style={{ width: `${v}%` }} />
      </div>
      <span className="w-12 text-right text-xs tabular-nums text-slate-600">{pct(value)}</span>
    </div>
  )
}
