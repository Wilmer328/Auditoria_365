import { useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle, Plus, ShieldAlert, Sparkles, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardBody, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { DemoBanner, EmptyState, ErrorState, Loading, PageHeader, RiskBadge } from '@/components/shared'
import { useAuditoriaActiva, usePuedeEditar } from '@/features/auditorias/AuditoriaActiva'
import { SinAuditoria } from '@/features/hallazgos/HallazgosPage'
import { ESTADO_RIESGO, NIVELES_RIESGO, TRATAMIENTO } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { useEliminarRiesgo, useRiesgos, type Riesgo } from './api'
import { MatrizRiesgos } from './componentes'
import { RiesgoDialog } from './RiesgoDialog'

export function RiesgosPage() {
  const { activa, cargando } = useAuditoriaActiva()
  const editable = usePuedeEditar(activa)
  const q = useRiesgos(activa?.id)
  const eliminar = useEliminarRiesgo(activa?.id ?? '')
  const [celda, setCelda] = useState<{ p: number; i: number } | null>(null)
  const [abierto, setAbierto] = useState<Riesgo | 'nuevo' | null>(null)

  if (cargando) return <Loading />
  if (!activa) return <SinAuditoria titulo="Riesgos" />

  const lista = q.data ?? []
  const activos = lista.filter((r) => r.estado !== 'cerrado')
  const pendientes = lista.filter((r) => r.estado === 'pendiente_validacion').length
  const visibles = lista
    .filter((r) => !celda || (r.probabilidad === celda.p && r.impacto === celda.i))
    .sort((a, b) => (b.puntaje ?? 0) - (a.puntaje ?? 0) || a.numero - b.numero)

  return (
    <>
      <PageHeader
        title="Evaluación de riesgos"
        description={`${activa.codigo} · ${activa.empresas?.nombre ?? ''} — Matriz probabilidad × impacto (5×5).`}
        actions={editable && <Button onClick={() => setAbierto('nuevo')}><Plus /> Nuevo riesgo</Button>}
      />
      {activa.es_demo && <DemoBanner className="mb-4" />}
      {pendientes > 0 && (
        <div className="mb-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p><strong>{pendientes} riesgo(s) pendientes de validación.</strong> El sistema sugirió su nivel; el auditor debe confirmarlo o ajustarlo.</p>
        </div>
      )}

      {q.isLoading && <Loading />}
      {q.error && <ErrorState error={q.error} />}
      {q.data && (
        <div className="grid gap-6 2xl:grid-cols-[minmax(0,26rem)_1fr]">
          <Card className="self-start">
            <CardHeader title="Matriz de riesgos" description="Riesgos activos (no cerrados). Haga clic en una celda para filtrar." />
            <CardBody className="mx-auto max-w-2xl">
              <MatrizRiesgos riesgos={activos} seleccion={celda} onSelect={setCelda} />
              <dl className="mt-4 grid grid-cols-4 gap-2 border-t border-line pt-4 text-center">
                {NIVELES_RIESGO.map((n) => (
                  <div key={n}>
                    <dt className="flex justify-center"><RiskBadge nivel={n} /></dt>
                    <dd className="mt-1 text-lg font-semibold text-navy-900 tabular-nums">{activos.filter((r) => r.nivel === n).length}</dd>
                  </div>
                ))}
              </dl>
            </CardBody>
          </Card>

          <Card className="min-w-0">
            <CardHeader
              title="Registro de riesgos"
              description="Ordenado por puntaje, de mayor a menor."
              action={celda && (
                <button onClick={() => setCelda(null)} className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-50">
                  P{celda.p} × I{celda.i} <X className="size-3" />
                </button>
              )}
            />
            {visibles.length === 0 ? (
              <EmptyState icon={ShieldAlert} title="Sin riesgos" description="Las respuestas «No cumple» generan riesgos sugeridos automáticamente." />
            ) : (
              <Table>
                <THead>
                  <tr><TH>Código</TH><TH>Riesgo</TH><TH>P × I</TH><TH>Nivel</TH><TH>Tratamiento</TH><TH>Estado</TH><TH /></tr>
                </THead>
                <TBody>
                  {visibles.map((r) => (
                    <TR key={r.id} className={cn('cursor-pointer', r.estado === 'pendiente_validacion' && 'bg-amber-50/40')} onClick={() => setAbierto(r)}>
                      <TD className="font-mono text-xs font-semibold whitespace-nowrap text-navy-800">{r.codigo}</TD>
                      <TD className="max-w-sm">
                        <p className="font-medium text-slate-800">{r.titulo}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {[r.hallazgos?.codigo && `Hallazgo ${r.hallazgos.codigo}`, r.activos?.nombre, r.amenaza].filter(Boolean).join(' · ')}
                        </p>
                      </TD>
                      <TD className="text-xs whitespace-nowrap tabular-nums">
                        {r.probabilidad} × {r.impacto}
                        {r.origen === 'sugerido' && r.nivel !== r.nivel_sugerido && (
                          <span className="ml-1 text-amber-700" title={`Sugerido: ${r.prob_sugerida} × ${r.imp_sugerido}`}>(ajustado)</span>
                        )}
                      </TD>
                      <TD><RiskBadge nivel={r.nivel} puntaje={r.puntaje} /></TD>
                      <TD className="text-xs">
                        {TRATAMIENTO[r.tratamiento]}
                        <p className="text-slate-500">{r.acciones_tratamiento.length} acción(es)</p>
                      </TD>
                      <TD>
                        <Badge tone={r.estado === 'pendiente_validacion' ? 'yellow' : r.estado === 'cerrado' ? 'green' : 'blue'}>
                          {r.origen === 'sugerido' && r.estado === 'pendiente_validacion' && <Sparkles aria-hidden />}
                          {ESTADO_RIESGO[r.estado]}
                        </Badge>
                      </TD>
                      <TD className="text-right">
                        {editable && (
                          <button aria-label={`Eliminar ${r.codigo}`} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (confirm(`¿Eliminar el riesgo ${r.codigo} y sus acciones de tratamiento?`))
                                eliminar.mutate(r.id, { onSuccess: () => toast.success('Riesgo eliminado'), onError: (x) => toast.error(x.message) })
                            }}>
                            <Trash2 className="size-4" />
                          </button>
                        )}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        </div>
      )}

      <RiesgoDialog
        open={abierto !== null}
        onOpenChange={(o) => !o && setAbierto(null)}
        auditoriaId={activa.id}
        riesgo={abierto === 'nuevo' ? null : abierto ? lista.find((x) => x.id === abierto.id) ?? null : null}
        editable={editable}
      />
    </>
  )
}
