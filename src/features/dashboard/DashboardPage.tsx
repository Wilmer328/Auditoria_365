import { useState } from 'react'
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileSearch,
  FolderKanban,
  Gauge,
  Paperclip,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/ui/card'
import { DemoBanner, EmptyState, ErrorState, KpiCard, Loading, PageHeader } from '@/components/shared'
import { useAuditoriaActiva } from '@/features/auditorias/AuditoriaActiva'
import { COLOR_RIESGO, NIVEL_RIESGO, type NivelRiesgo } from '@/lib/labels'
import type { Indicadores } from '@/lib/engine/indicadores'
import { cn, pct } from '@/lib/utils'
import { useIndicadores } from './api'
import { BarrasPorNivel, CumplimientoPorCategoria, EstadoAuditorias, EvolucionCumplimiento } from './charts'

type Alcance = 'activa' | 'todas'

export function DashboardPage() {
  const { activa, auditorias, cargando } = useAuditoriaActiva()
  const [alcance, setAlcance] = useState<Alcance>('activa')
  const auditoriaId = alcance === 'activa' ? (activa?.id ?? null) : null
  const q = useIndicadores(auditoriaId)

  if (cargando) return <Loading />
  if (!auditorias.length) {
    return (
      <>
        <PageHeader title="Dashboard ejecutivo" />
        <Card>
          <EmptyState
            icon={FolderKanban}
            title="No tiene auditorías asignadas"
            description="Cuando un administrador o auditor líder le asigne una auditoría, sus indicadores aparecerán aquí."
          />
        </Card>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Dashboard ejecutivo"
        description={
          alcance === 'activa' && activa
            ? `${activa.codigo} · ${activa.empresas?.nombre ?? ''}${activa.plantas ? ` · ${activa.plantas.nombre}` : ''}`
            : `Consolidado de ${auditorias.length} auditoría${auditorias.length === 1 ? '' : 's'}`
        }
        actions={
          <div className="inline-flex rounded-md border border-line bg-white p-0.5 shadow-sm" role="group" aria-label="Alcance">
            {(['activa', 'todas'] as const).map((a) => (
              <button
                key={a}
                onClick={() => setAlcance(a)}
                aria-pressed={alcance === a}
                className={cn(
                  'rounded px-3 py-1.5 text-xs font-medium',
                  alcance === a ? 'bg-navy-800 text-white' : 'text-slate-600 hover:bg-slate-100',
                )}
              >
                {a === 'activa' ? 'Auditoría activa' : 'Todas las auditorías'}
              </button>
            ))}
          </div>
        }
      />

      {q.isLoading && <Loading label="Calculando indicadores…" />}
      {q.error && <ErrorState error={q.error} />}
      {q.data && <Contenido ind={q.data} />}
    </>
  )
}

function Contenido({ ind }: { ind: Indicadores }) {
  const kpisRiesgo: { nivel: NivelRiesgo; icon: LucideIcon }[] = [
    { nivel: 'critico', icon: AlertOctagon },
    { nivel: 'alto', icon: ShieldAlert },
    { nivel: 'medio', icon: AlertTriangle },
    { nivel: 'bajo', icon: ShieldCheck },
  ]

  return (
    <div className="grid gap-6">
      {ind.incluyeDemo && <DemoBanner />}

      <LecturaEjecutiva ind={ind} />

      <section aria-label="Indicadores principales" className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
        <KpiCard label="Cumplimiento general" value={pct(ind.cumplimiento)} icon={Gauge}
          hint={`${ind.conteo.cumple} cumple de ${ind.conteo.cumple + ind.conteo.no_cumple + ind.conteo.en_proceso} evaluadas`} />
        <KpiCard label="Total de auditorías" value={ind.totalAuditorias} icon={FolderKanban} />
        <KpiCard label="Auditorías en proceso" value={ind.auditoriasEnProceso} icon={PlayCircle} />
        <KpiCard label="Auditorías finalizadas" value={ind.auditoriasFinalizadas} icon={CheckCircle2} />
        <KpiCard label="Controles evaluados" value={ind.controlesEvaluados} icon={ClipboardList}
          hint={`${ind.conteo.sin_responder} preguntas sin responder`} />
        <KpiCard label="Evidencias recopiladas" value={ind.evidencias} icon={Paperclip} />
        <KpiCard label="Hallazgos" value={ind.totalHallazgos} icon={FileSearch}
          hint={ind.hallazgosPendientes ? `${ind.hallazgosPendientes} pendiente(s) de validación` : 'Todos validados'} />
        {kpisRiesgo.map(({ nivel, icon }) => (
          <KpiCard key={nivel} label={`Riesgos ${NIVEL_RIESGO[nivel].toLowerCase()}s`} value={ind.riesgosPorNivel[nivel]}
            icon={icon} accent={COLOR_RIESGO[nivel]} />
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Cumplimiento por categoría"
            description="Porcentaje sobre preguntas evaluadas (excluye “No aplica” y preguntas sin responder)" />
          <CardBody>
            {ind.porCategoria.length ? <CumplimientoPorCategoria data={ind.porCategoria} /> : <EmptyState title="Sin checklist aplicado" />}
          </CardBody>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title="Distribución de riesgos" description="Riesgos activos según la matriz probabilidad × impacto"
            action={ind.riesgosPendientes ? <PendientesTag n={ind.riesgosPendientes} /> : undefined} />
          <CardBody>
            {ind.totalRiesgos ? <BarrasPorNivel conteo={ind.riesgosPorNivel} unidad="riesgos" />
              : <EmptyState title="Sin riesgos registrados" />}
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader title="Hallazgos por nivel de gravedad" description="Según el nivel del riesgo asociado"
            action={ind.hallazgosPendientes ? <PendientesTag n={ind.hallazgosPendientes} /> : undefined} />
          <CardBody>
            {ind.totalHallazgos ? <BarrasPorNivel conteo={ind.hallazgosPorNivel} incluirSinClasificar unidad="hallazgos" />
              : <EmptyState title="Sin hallazgos" />}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Evolución del cumplimiento" description="Una fotografía diaria por cada cambio en el checklist" />
          <CardBody>
            {ind.evolucion.length > 1 ? (
              <EvolucionCumplimiento data={ind.evolucion} />
            ) : (
              <div className="flex h-[240px] flex-col items-center justify-center text-center">
                <p className="text-3xl font-semibold text-navy-900 tabular-nums">{pct(ind.evolucion[0]?.pct ?? null)}</p>
                <p className="mt-2 max-w-xs text-sm text-slate-500">
                  {ind.evolucion.length
                    ? 'Primer registro de cumplimiento. La tendencia se mostrará a medida que el checklist se actualice en días distintos.'
                    : 'Aún no hay registros de cumplimiento.'}
                </p>
              </div>
            )}
          </CardBody>
        </Card>
        <Card className="lg:col-span-2 xl:col-span-1">
          <CardHeader title="Estado de las auditorías" />
          <CardBody>
            <EstadoAuditorias estados={ind.estados} />
          </CardBody>
        </Card>
      </div>
    </div>
  )
}

function PendientesTag({ n }: { n: number }) {
  return (
    <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
      {n} por validar
    </span>
  )
}

/** Resumen en lenguaje sencillo para la gerencia. */
function LecturaEjecutiva({ ind }: { ind: Indicadores }) {
  const evaluadas = ind.conteo.cumple + ind.conteo.no_cumple + ind.conteo.en_proceso
  const graves = ind.riesgosPorNivel.critico + ind.riesgosPorNivel.alto
  const peores = ind.porCategoria
    .filter((c) => c.pct !== null && c.pct < 100)
    .sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0))
    .slice(0, 2)

  const frases: string[] = []
  if (evaluadas === 0) {
    frases.push('Todavía no se ha evaluado ningún control del checklist.')
  } else {
    frases.push(
      `Se han evaluado ${evaluadas} preguntas del checklist y el cumplimiento general es de ${pct(ind.cumplimiento)}.`,
    )
    if (ind.conteo.sin_responder) frases.push(`Quedan ${ind.conteo.sin_responder} preguntas por evaluar, por lo que el resultado es preliminar.`)
  }
  if (graves) {
    frases.push(`Hay ${graves} riesgo${graves === 1 ? '' : 's'} de nivel alto o crítico que requiere${graves === 1 ? '' : 'n'} atención prioritaria.`)
  } else if (ind.totalRiesgos) {
    frases.push('No se registran riesgos de nivel alto o crítico.')
  }
  if (peores.length) frases.push(`Las áreas con menor cumplimiento son: ${peores.map((c) => `${c.categoria} (${pct(c.pct)})`).join(' y ')}.`)
  if (ind.hallazgosPendientes || ind.riesgosPendientes) {
    frases.push(
      `${ind.hallazgosPendientes} hallazgo(s) y ${ind.riesgosPendientes} riesgo(s) fueron sugeridos automáticamente y esperan la validación del auditor.`,
    )
  }

  return (
    <Card className="border-l-4 border-l-navy-700">
      <CardBody className="py-4">
        <p className="text-xs font-semibold tracking-wide text-navy-700 uppercase">Lectura ejecutiva</p>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{frases.join(' ')}</p>
      </CardBody>
    </Card>
  )
}
