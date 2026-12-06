import { useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle, Boxes, HelpCircle, Plus, Server, ShieldAlert, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { DemoBanner, EmptyState, ErrorState, KpiCard, Loading, PageHeader, RiskBadge, SourceBadge } from '@/components/shared'
import { useAuditoriaActiva, usePuedeEditar } from '@/features/auditorias/AuditoriaActiva'
import { SinAuditoria } from '@/features/hallazgos/HallazgosPage'
import { CRITICIDAD, NIVELES_RIESGO, TIPO_ACTIVO, type NivelCriticidad, type NivelRiesgo } from '@/lib/labels'
import { useEliminarActivo, useInventario, type Activo } from './api'
import { ActivoDialog } from './ActivoDialog'

const TONO_CRIT: Record<NivelCriticidad, 'neutral' | 'yellow' | 'orange' | 'red'> = { baja: 'neutral', media: 'yellow', alta: 'orange', critica: 'red' }

/** Nivel más grave entre los riesgos abiertos del activo. */
function peorNivel(a: Activo): NivelRiesgo | null {
  const niveles = a.riesgos.filter((r) => r.estado !== 'cerrado').map((r) => r.nivel)
  return NIVELES_RIESGO.find((n) => niveles.includes(n)) ?? null
}

export function ActivosPage() {
  const { activa, cargando } = useAuditoriaActiva()
  const editable = usePuedeEditar(activa)
  const q = useInventario(activa?.id)
  const eliminar = useEliminarActivo(activa?.id ?? '')
  const [abierto, setAbierto] = useState<Activo | 'nuevo' | null>(null)

  if (cargando) return <Loading />
  if (!activa) return <SinAuditoria titulo="Activos" />

  const lista = q.data ?? []
  const pendientes = lista.filter((a) => !a.caracterizado).length
  const conRiesgo = lista.filter((a) => a.riesgos.some((r) => r.estado !== 'cerrado')).length
  const unidades = lista.reduce((s, a) => s + (a.cantidad ?? 0), 0)
  const sinCantidad = lista.filter((a) => a.cantidad === null).length

  return (
    <>
      <PageHeader
        title="Inventario de activos"
        description={`${activa.codigo} · ${activa.empresas?.nombre ?? ''} — Activos de información dentro del alcance de la auditoría.`}
        actions={editable && <Button onClick={() => setAbierto('nuevo')}><Plus /> Nuevo activo</Button>}
      />
      {activa.es_demo && <DemoBanner className="mb-4" />}

      {pendientes > 0 && (
        <div className="mb-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p><strong>{pendientes} activo(s) pendientes de caracterización.</strong> Su función o configuración aún no ha sido identificada por el auditor; no deben describirse como verificados en el informe.</p>
        </div>
      )}

      <section aria-label="Resumen del inventario" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Activos registrados" value={lista.length} icon={Boxes} />
        <KpiCard label="Unidades inventariadas" value={unidades} hint={sinCantidad ? `${sinCantidad} registro(s) sin cantidad` : 'Todos con cantidad'} icon={Server} />
        <KpiCard label="Pendientes de caracterización" value={pendientes} icon={HelpCircle} />
        <KpiCard label="Con riesgos abiertos" value={conRiesgo} icon={ShieldAlert} />
      </section>

      {q.isLoading && <Loading />}
      {q.error && <ErrorState error={q.error} />}
      {q.data && (
        <Card>
          {lista.length === 0 ? (
            <EmptyState icon={Boxes} title="Sin activos registrados" description="Registre servidores, equipos, red, software y demás activos dentro del alcance." />
          ) : (
            <Table>
              <THead>
                <TR><TH>Activo</TH><TH>Tipo</TH><TH className="text-right">Cant.</TH><TH>Función</TH><TH>Criticidad</TH><TH>Riesgos</TH><TH>Origen</TH>{editable && <TH />}</TR>
              </THead>
              <TBody>
                {lista.map((a) => {
                  const abiertos = a.riesgos.filter((r) => r.estado !== 'cerrado')
                  return (
                    <TR key={a.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setAbierto(a)}>
                      <TD>
                        <p className="font-medium text-slate-900">{a.nombre}</p>
                        {a.descripcion && <p className="line-clamp-1 text-xs text-slate-500">{a.descripcion}</p>}
                        {a.ubicacion && <p className="text-xs text-slate-500">Ubicación: {a.ubicacion}</p>}
                      </TD>
                      <TD className="whitespace-nowrap">{TIPO_ACTIVO[a.tipo]}</TD>
                      <TD className="text-right tabular-nums">{a.cantidad ?? <span className="text-slate-400">—</span>}</TD>
                      <TD className="max-w-64">
                        {a.caracterizado
                          ? <span className="text-sm">{a.funcion}</span>
                          : <Badge tone="yellow"><HelpCircle aria-hidden /> Pendiente de caracterización</Badge>}
                        {!a.caracterizado && a.funcion && a.funcion !== 'Pendiente de caracterización' && (
                          <p className="mt-1 text-xs text-slate-500">Reportada: {a.funcion}</p>
                        )}
                      </TD>
                      <TD>{a.criticidad ? <Badge tone={TONO_CRIT[a.criticidad]}>{CRITICIDAD[a.criticidad]}</Badge> : <span className="text-xs text-slate-400">Sin evaluar</span>}</TD>
                      <TD className="whitespace-nowrap">
                        {abiertos.length
                          ? <span className="inline-flex items-center gap-1.5"><RiskBadge nivel={peorNivel(a)} /><span className="text-xs text-slate-500">{abiertos.map((r) => r.codigo).join(', ')}</span></span>
                          : <span className="text-xs text-slate-400">Ninguno</span>}
                      </TD>
                      <TD><SourceBadge fuente={a.fuente_dato} /></TD>
                      {editable && (
                        <TD>
                          <button aria-label={`Eliminar ${a.nombre}`} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            onClick={(e) => {
                              e.stopPropagation()
                              const aviso = a.riesgos.length ? `\nLos riesgos ${a.riesgos.map((r) => r.codigo).join(', ')} quedarán sin activo asociado.` : ''
                              if (!confirm(`¿Eliminar el activo "${a.nombre}"?${aviso}`)) return
                              eliminar.mutate(a.id, { onSuccess: () => toast.success('Activo eliminado'), onError: (er) => toast.error(er.message) })
                            }}>
                            <Trash2 className="size-4" />
                          </button>
                        </TD>
                      )}
                    </TR>
                  )
                })}
              </TBody>
            </Table>
          )}
        </Card>
      )}
      <p className="mt-3 text-xs text-slate-500">
        Para asociar un activo a un riesgo, ábralo desde <strong>Riesgos</strong> y elija el activo. La criticidad es una valoración del auditor.
      </p>

      <ActivoDialog
        open={abierto !== null}
        onOpenChange={(o) => !o && setAbierto(null)}
        auditoriaId={activa.id}
        activo={abierto === 'nuevo' ? null : abierto ? lista.find((x) => x.id === abierto.id) ?? null : null}
        editable={editable}
        esDemo={activa.es_demo}
      />
    </>
  )
}
