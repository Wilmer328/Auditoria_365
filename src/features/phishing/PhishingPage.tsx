import { useState } from 'react'
import { toast } from 'sonner'
import { Info, MailWarning, MousePointerClick, Plus, ShieldCheck, Trash2, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DemoBanner, EmptyState, ErrorState, KpiCard, Loading, PageHeader, SourceBadge } from '@/components/shared'
import { useAuditoriaActiva, usePuedeEditar } from '@/features/auditorias/AuditoriaActiva'
import { SinAuditoria } from '@/features/hallazgos/HallazgosPage'
import { fecha, pct } from '@/lib/utils'
import { tasas, useCampanas, useEliminarCampana, type Campana } from './api'
import { CampanaDialog } from './CampanaDialog'

function Barra({ etiqueta, valor, n, color }: { etiqueta: string; valor: number | null; n: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-slate-600">{etiqueta}</span>
        <span className="font-semibold tabular-nums text-slate-800">{pct(valor)} <span className="font-normal text-slate-500">({n})</span></span>
      </div>
      <div className="h-2 rounded-full bg-slate-100">
        <div className="h-2 rounded-full" style={{ width: `${valor ?? 0}%`, background: color }} />
      </div>
    </div>
  )
}

export function PhishingPage() {
  const { activa, cargando } = useAuditoriaActiva()
  const editable = usePuedeEditar(activa)
  const q = useCampanas(activa?.id)
  const eliminar = useEliminarCampana(activa?.id ?? '')
  const [abierta, setAbierta] = useState<Campana | 'nueva' | null>(null)

  if (cargando) return <Loading />
  if (!activa) return <SinAuditoria titulo="Simulación de phishing" />

  const lista = q.data ?? []
  // Nunca se mezclan datos ficticios con reales: si hay campañas reales, los totales usan solo esas.
  const reales = lista.filter((c) => c.fuente_dato !== 'demostracion')
  const base = reales.length ? reales : lista
  const soloDemo = lista.length > 0 && reales.length === 0
  const total = base.reduce((s, c) => ({ enviados: s.enviados + c.enviados, clics: s.clics + c.clics, reportados: s.reportados + c.reportados }), { enviados: 0, clics: 0, reportados: 0 })
  const global = tasas(total)
  const nota = soloDemo ? 'Solo datos de demostración' : reales.length < lista.length ? 'Excluye campañas de demostración' : undefined

  return (
    <>
      <PageHeader
        title="Simulación de phishing"
        description={`${activa.codigo} · Registro de campañas de concienciación y sus resultados.`}
        actions={editable && <Button onClick={() => setAbierta('nueva')}><Plus /> Registrar campaña</Button>}
      />
      {activa.es_demo && <DemoBanner className="mb-4" />}

      <div className="mb-4 flex items-start gap-2 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" role="note">
        <Info className="mt-0.5 size-4 shrink-0" />
        <p>
          AutoAudit 365 <strong>no envía correos ni ejecuta campañas</strong>. Aquí se registran los resultados de campañas realizadas
          con una herramienta externa y con <strong>autorización formal</strong> de la organización.
        </p>
      </div>

      <section aria-label="Resumen de campañas" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Campañas registradas" value={lista.length} hint={reales.length < lista.length ? `${lista.length - reales.length} de demostración` : undefined} icon={MailWarning} />
        <KpiCard label="Correos enviados" value={total.enviados} hint={nota} icon={Users} />
        <KpiCard label="Tasa de clic" value={pct(global.clic)} hint={`Menor es mejor${nota ? ' · ' + nota.toLowerCase() : ''}`} icon={MousePointerClick} />
        <KpiCard label="Tasa de reporte" value={pct(global.reporte)} hint={`Mayor es mejor${nota ? ' · ' + nota.toLowerCase() : ''}`} icon={ShieldCheck} />
      </section>

      {q.isLoading && <Loading />}
      {q.error && <ErrorState error={q.error} />}
      {q.data && lista.length === 0 && (
        <Card><EmptyState icon={MailWarning} title="Sin campañas registradas" description="Registre los resultados cuando la organización haya autorizado y ejecutado una campaña." /></Card>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {lista.map((c) => {
          const t = tasas(c)
          return (
            <Card key={c.id} className="transition-shadow hover:shadow-md">
              <button className="block w-full p-5 text-left" onClick={() => setAbierta(c)}>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{c.nombre}</h3>
                  <SourceBadge fuente={c.fuente_dato} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {fecha(c.fecha)} · {c.plataforma ?? 'Plataforma no indicada'} · {c.enviados} enviados de {c.participantes} participantes
                </p>
                <div className="mt-4 grid gap-3">
                  <Barra etiqueta="Hicieron clic" valor={t.clic} n={c.clics} color="#f18a59" />
                  <Barra etiqueta="Reportaron el correo" valor={t.reporte} n={c.reportados} color="#2563eb" />
                </div>
                {c.resultados && <p className="mt-3 line-clamp-2 text-xs text-slate-600">{c.resultados}</p>}
                <p className="mt-2 text-xs text-slate-500"><strong>Autorización:</strong> {c.referencia_autorizacion ?? 'No registrada'}</p>
              </button>
              {editable && (
                <div className="flex justify-end border-t border-line px-3 py-1.5">
                  <button className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-500 hover:bg-red-50 hover:text-red-600"
                    onClick={() => {
                      if (!confirm(`¿Eliminar la campaña "${c.nombre}"?`)) return
                      eliminar.mutate(c.id, { onSuccess: () => toast.success('Campaña eliminada'), onError: (e) => toast.error(e.message) })
                    }}>
                    <Trash2 className="size-3.5" /> Eliminar
                  </button>
                </div>
              )}
            </Card>
          )
        })}
      </div>

      <CampanaDialog
        open={abierta !== null}
        onOpenChange={(o) => !o && setAbierta(null)}
        auditoriaId={activa.id}
        campana={abierta === 'nueva' ? null : abierta}
        editable={editable}
        esDemo={activa.es_demo}
      />
    </>
  )
}
