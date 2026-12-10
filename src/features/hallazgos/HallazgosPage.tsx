import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { AlertTriangle, FileSearch, Paperclip, Plus, Sparkles, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DemoBanner, EmptyState, ErrorState, Loading, PageHeader, RiskBadge, SourceBadge } from '@/components/shared'
import { useAuditoriaActiva, usePuedeEditar } from '@/features/auditorias/AuditoriaActiva'
import { riesgoDe, useEliminarHallazgo, useHallazgos, type Hallazgo } from '@/features/riesgos/api'
import { ESTADO_HALLAZGO, NIVELES_RIESGO, type EstadoHallazgo } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { HallazgoDialog } from './HallazgoDialog'

const TONO: Record<EstadoHallazgo, 'yellow' | 'blue' | 'orange' | 'green'> = {
  borrador: 'yellow', validado: 'blue', en_tratamiento: 'orange', cerrado: 'green',
}

export function HallazgosPage() {
  const { activa, cargando } = useAuditoriaActiva()
  const editable = usePuedeEditar(activa)
  const q = useHallazgos(activa?.id)
  const eliminar = useEliminarHallazgo(activa?.id ?? '')
  const [filtro, setFiltro] = useState<EstadoHallazgo | 'todos'>('todos')
  const [abierto, setAbierto] = useState<Hallazgo | null | 'nuevo'>(null)

  if (cargando) return <Loading />
  if (!activa) return <SinAuditoria titulo="Hallazgos" />

  const lista = q.data ?? []
  const conteo = Object.fromEntries((Object.keys(ESTADO_HALLAZGO) as EstadoHallazgo[]).map((e) => [e, lista.filter((h) => h.estado === e).length])) as Record<EstadoHallazgo, number>
  // Orden: pendientes primero, luego por gravedad del riesgo
  const rango = (h: Hallazgo) => { const n = riesgoDe(h)?.nivel; return n ? NIVELES_RIESGO.indexOf(n) : 9 }
  const visibles = lista
    .filter((h) => filtro === 'todos' || h.estado === filtro)
    .sort((a, b) => Number(b.estado === 'borrador') - Number(a.estado === 'borrador') || rango(a) - rango(b) || a.numero - b.numero)

  return (
    <>
      <PageHeader
        title="Hallazgos"
        description={`${activa.codigo} · ${activa.empresas?.nombre ?? ''} — Revise, complete y valide los hallazgos antes de emitir el informe.`}
        actions={editable && <Button onClick={() => setAbierto('nuevo')}><Plus /> Nuevo hallazgo</Button>}
      />
      {activa.es_demo && <DemoBanner className="mb-4" />}

      {conteo.borrador > 0 && (
        <div className="mb-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p><strong>{conteo.borrador} hallazgo(s) pendientes de validación.</strong> Fueron sugeridos a partir de respuestas «No cumple» y no aparecerán en el informe hasta que un auditor los valide.</p>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {(['todos', ...Object.keys(ESTADO_HALLAZGO)] as const).map((e) => (
          <button key={e} onClick={() => setFiltro(e as EstadoHallazgo | 'todos')}
            className={cn('rounded-full border px-3 py-1 text-xs', filtro === e ? 'border-navy-800 bg-navy-800 text-white' : 'border-line bg-white text-slate-600 hover:bg-slate-50')}>
            {e === 'todos' ? `Todos: ${lista.length}` : `${ESTADO_HALLAZGO[e as EstadoHallazgo]}: ${conteo[e as EstadoHallazgo]}`}
          </button>
        ))}
      </div>

      {q.isLoading && <Loading />}
      {q.error && <ErrorState error={q.error} />}
      {q.data && visibles.length === 0 && (
        <Card><EmptyState icon={FileSearch} title="Sin hallazgos" description="Las respuestas «No cumple» del checklist generan hallazgos automáticamente. También puede registrarlos manualmente." /></Card>
      )}

      <div className="grid gap-3">
        {visibles.map((h) => {
          const r = riesgoDe(h)
          const nEv = h.evidencia_hallazgos.length
          return (
            <Card key={h.id} className={cn('transition-shadow hover:shadow-md', h.estado === 'borrador' && 'border-amber-300')}>
              <button className="block w-full px-5 py-4 text-left" onClick={() => setAbierto(h)}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-navy-800">{h.codigo}</span>
                  <RiskBadge nivel={r?.nivel ?? null} puntaje={r?.puntaje} />
                  <Badge tone={TONO[h.estado]}>{ESTADO_HALLAZGO[h.estado]}</Badge>
                  {h.origen === 'sugerido' && <Badge tone="neutral"><Sparkles aria-hidden /> Sugerido</Badge>}
                  <SourceBadge fuente={h.fuente_dato} />
                  {h.controles && <span className="text-[11px] text-blue-800"><span className="font-mono">{h.controles.codigo}</span> – {h.controles.titulo}</span>}
                </div>
                <h3 className="mt-2 text-sm font-semibold text-slate-900">{h.titulo}</h3>
                {h.condicion && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{h.condicion}</p>}
                {h.recomendacion && <p className="mt-1.5 line-clamp-1 text-xs text-slate-500"><strong className="text-slate-600">Recomendación:</strong> {h.recomendacion}</p>}
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                  <span className={cn('inline-flex items-center gap-1', !nEv && 'text-amber-700')}><Paperclip className="size-3" /> {nEv} evidencia(s)</span>
                  {h.responsable && <span>Responsable: {h.responsable}</span>}
                </div>
              </button>
              {editable && (
                <div className="flex justify-end border-t border-line px-3 py-1.5">
                  <button className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-500 hover:bg-red-50 hover:text-red-600"
                    onClick={() => {
                      if (!confirm(`¿Eliminar el hallazgo ${h.codigo}${r ? ` y su riesgo ${r.codigo}` : ''}?`)) return
                      eliminar.mutate({ id: h.id, riesgoId: r?.id, eliminarRiesgo: true }, { onSuccess: () => toast.success('Hallazgo eliminado'), onError: (e) => toast.error(e.message) })
                    }}>
                    <Trash2 className="size-3.5" /> Eliminar
                  </button>
                </div>
              )}
            </Card>
          )
        })}
      </div>

      <HallazgoDialog
        open={abierto !== null}
        onOpenChange={(o) => !o && setAbierto(null)}
        auditoriaId={activa.id}
        hallazgo={abierto === 'nuevo' ? null : abierto ? lista.find((x) => x.id === abierto.id) ?? null : null}
        editable={editable}
      />
    </>
  )
}

export function SinAuditoria({ titulo }: { titulo: string }) {
  return (
    <>
      <PageHeader title={titulo} />
      <Card><EmptyState title="No hay una auditoría activa" description="Cree o seleccione una auditoría."
        action={<Link className="text-sm text-blue-600 hover:underline" to="/auditorias">Ir a Auditorías</Link>} /></Card>
    </>
  )
}
