import { useState } from 'react'
import { toast } from 'sonner'
import { AlertOctagon, CalendarClock, CheckCircle2, Gauge, ListTodo, Wrench } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Select } from '@/components/ui/form'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { DemoBanner, EmptyState, ErrorState, KpiCard, Loading, PageHeader, RiskBadge } from '@/components/shared'
import { useAuditoriaActiva, usePuedeEditar } from '@/features/auditorias/AuditoriaActiva'
import { SinAuditoria } from '@/features/hallazgos/HallazgosPage'
import { ESTADO_ACCION, type EstadoAccion } from '@/lib/labels'
import { cn, fecha } from '@/lib/utils'
import { estaVencida, useAcciones, useAccionesMutaciones, useRiesgos } from './api'
import { RiesgoDialog } from './RiesgoDialog'

export function TratamientoPage() {
  const { activa, cargando } = useAuditoriaActiva()
  const editable = usePuedeEditar(activa)
  const q = useAcciones(activa?.id)
  const riesgos = useRiesgos(activa?.id)
  const { guardar } = useAccionesMutaciones(activa?.id ?? '')
  const [riesgoId, setRiesgoId] = useState<string | null>(null)

  if (cargando) return <Loading />
  if (!activa) return <SinAuditoria titulo="Plan de tratamiento" />

  const lista = q.data ?? []
  const vigentes = lista.filter((a) => a.estado !== 'cancelada')
  const completadas = vigentes.filter((a) => a.estado === 'completada').length
  const vencidas = lista.filter(estaVencida).length
  const avance = vigentes.length ? Math.round(vigentes.reduce((s, a) => s + a.avance, 0) / vigentes.length) : 0
  const sinPlan = (riesgos.data ?? []).filter((r) => r.estado !== 'cerrado' && r.estado !== 'pendiente_validacion' && r.acciones_tratamiento.length === 0)

  const cambiar = (id: string, c: { estado?: EstadoAccion; avance?: number }) => {
    // Coherencia: completar ⇒ 100 %; avance 100 % ⇒ completada
    if (c.estado === 'completada') c.avance = 100
    if (c.avance === 100 && !c.estado) c.estado = 'completada'
    guardar.mutate({ id, ...c }, { onError: (e) => toast.error(e.message) })
  }

  return (
    <>
      <PageHeader title="Plan de tratamiento" description={`${activa.codigo} · ${activa.empresas?.nombre ?? ''} — Acciones correctivas, responsables y plazos.`} />
      {activa.es_demo && <DemoBanner className="mb-4" />}

      <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Acciones" value={vigentes.length} icon={ListTodo} />
        <KpiCard label="Completadas" value={completadas} icon={CheckCircle2} />
        <KpiCard label="Vencidas" value={vencidas} icon={AlertOctagon} accent={vencidas ? '#dc3c3d' : undefined} />
        <KpiCard label="Avance promedio" value={`${avance}%`} icon={Gauge} />
      </section>

      {sinPlan.length > 0 && (
        <p className="mb-4 rounded-md border border-line bg-white px-4 py-3 text-sm text-slate-700">
          <strong>{sinPlan.length} riesgo(s) validados sin acciones:</strong>{' '}
          {sinPlan.map((r, i) => (
            <span key={r.id}>{i > 0 && ', '}
              <button className="text-blue-700 hover:underline" onClick={() => setRiesgoId(r.id)}>{r.codigo}</button>
            </span>
          ))}. Abra el riesgo para definir su plan.
        </p>
      )}

      {q.isLoading && <Loading />}
      {q.error && <ErrorState error={q.error} />}
      {q.data && (
        <Card>
          {lista.length === 0 ? (
            <EmptyState icon={Wrench} title="Sin acciones de tratamiento" description="Defina acciones desde el detalle de cada riesgo." />
          ) : (
            <Table>
              <THead>
                <tr><TH>Acción</TH><TH>Riesgo</TH><TH>Responsable</TH><TH>Fecha límite</TH><TH>Estado</TH><TH className="w-40">Avance</TH></tr>
              </THead>
              <TBody>
                {lista.map((a) => {
                  const venc = estaVencida(a)
                  return (
                    <TR key={a.id} className={cn(venc && 'bg-red-50/50')}>
                      <TD className="max-w-md text-slate-800">{a.accion}</TD>
                      <TD className="whitespace-nowrap">
                        <button className="font-mono text-xs font-semibold text-navy-800 hover:underline" onClick={() => setRiesgoId(a.riesgo_id)}>
                          {a.riesgos?.codigo}
                        </button>
                        <div className="mt-1"><RiskBadge nivel={a.riesgos?.nivel ?? null} /></div>
                      </TD>
                      <TD className="text-xs">{a.responsable ?? <span className="text-slate-400">Sin asignar</span>}</TD>
                      <TD className={cn('text-xs whitespace-nowrap', venc && 'font-medium text-red-700')}>
                        {a.fecha_limite ? <><CalendarClock className="mr-1 inline size-3" />{fecha(a.fecha_limite)}{venc && <span className="block">Vencida</span>}</> : <span className="text-slate-400">Sin fecha</span>}
                      </TD>
                      <TD>
                        <Select aria-label="Estado" className="h-8 w-36 text-xs" value={a.estado} disabled={!editable}
                          onChange={(e) => cambiar(a.id, { estado: e.target.value as EstadoAccion })}>
                          {(Object.keys(ESTADO_ACCION) as EstadoAccion[]).map((s) => <option key={s} value={s}>{ESTADO_ACCION[s]}</option>)}
                        </Select>
                      </TD>
                      <TD>
                        <div className="flex items-center gap-2">
                          <input type="range" min={0} max={100} step={10} defaultValue={a.avance} disabled={!editable} aria-label="Avance"
                            onMouseUp={(e) => cambiar(a.id, { avance: Number((e.target as HTMLInputElement).value) })}
                            onKeyUp={(e) => cambiar(a.id, { avance: Number((e.target as HTMLInputElement).value) })}
                            className="w-24 accent-blue-600" key={`${a.id}-${a.avance}`} />
                          <span className="w-9 text-right text-xs tabular-nums">{a.avance}%</span>
                        </div>
                      </TD>
                    </TR>
                  )
                })}
              </TBody>
            </Table>
          )}
        </Card>
      )}

      <RiesgoDialog open={!!riesgoId} onOpenChange={(o) => !o && setRiesgoId(null)} auditoriaId={activa.id}
        riesgo={(riesgos.data ?? []).find((r) => r.id === riesgoId) ?? null} editable={editable} />
    </>
  )
}
