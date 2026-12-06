import { useState } from 'react'
import { toast } from 'sonner'
import { ClipboardCheck, Copy, Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardBody } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { EmptyState, ErrorState, Loading, PageHeader, RiskBadge } from '@/components/shared'
import { useAuth } from '@/features/auth/AuthProvider'
import { evaluarRiesgo } from '@/lib/engine/riesgo'
import { TIPO_ORGANIZACION } from '@/lib/labels'
import { cn } from '@/lib/utils'
import {
  useDuplicarPlantilla, useEliminarPlantilla, useEliminarPreguntaPlantilla, useListaPlantillas, usePreguntasPlantilla,
  type PlantillaResumen, type PreguntaPlantilla,
} from './api'
import { PlantillaDialog, PreguntaPlantillaDialog } from './dialogs'

const nPreguntas = (p: PlantillaResumen) => p.plantilla_preguntas[0]?.count ?? 0

export function PlantillasPage() {
  const { puedeEditar } = useAuth()
  const lista = useListaPlantillas()
  const [selId, setSelId] = useState<string | null>(null)
  const sel = lista.data?.find((p) => p.id === selId) ?? lista.data?.[0] ?? null
  const preguntas = usePreguntasPlantilla(sel?.id)
  const duplicar = useDuplicarPlantilla()
  const eliminar = useEliminarPlantilla()
  const eliminarPregunta = useEliminarPreguntaPlantilla()
  const [dlg, setDlg] = useState<'nueva' | 'editar' | 'duplicar' | null>(null)
  const [preg, setPreg] = useState<PreguntaPlantilla | 'nueva' | null>(null)
  const editable = puedeEditar && !!sel && !sel.sistema

  const grupos = new Map<string, PreguntaPlantilla[]>()
  for (const p of [...(preguntas.data ?? [])].sort((a, b) => (a.categorias?.orden ?? 99) - (b.categorias?.orden ?? 99) || a.orden - b.orden)) {
    const k = p.categorias?.nombre ?? 'Sin categoría'
    grupos.set(k, [...(grupos.get(k) ?? []), p])
  }
  const siguienteOrden = Math.max(0, ...(preguntas.data ?? []).map((p) => p.orden)) + 10

  return (
    <>
      <PageHeader
        title="Plantillas de checklist"
        description="Bancos de preguntas que se aplican al crear una auditoría. Las plantillas base se duplican para adaptarlas."
        actions={puedeEditar && <Button variant="secondary" onClick={() => setDlg('nueva')}><Plus /> Nueva plantilla vacía</Button>}
      />
      {lista.isLoading && <Loading />}
      {lista.error && <ErrorState error={lista.error} />}

      {lista.data && (
        <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
          <nav aria-label="Plantillas" className="space-y-2">
            {lista.data.map((p) => (
              <button key={p.id} onClick={() => setSelId(p.id)}
                className={cn('block w-full rounded-lg border bg-white p-3 text-left shadow-sm transition-colors',
                  sel?.id === p.id ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-line hover:bg-slate-50')}>
                <p className="text-sm font-medium text-slate-900">{p.nombre}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                  <span>{nPreguntas(p)} preguntas</span>
                  <span>·</span>
                  <span>{p.tipo_organizacion ? TIPO_ORGANIZACION[p.tipo_organizacion].label : 'Cualquier tipo'}</span>
                  {p.sistema && <Badge tone="neutral"><Lock aria-hidden /> Base</Badge>}
                </div>
              </button>
            ))}
          </nav>

          {sel && (
            <Card>
              <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold text-navy-900">
                    {sel.nombre} {sel.sistema && <Badge tone="neutral"><Lock aria-hidden /> Plantilla base · solo lectura</Badge>}
                  </h2>
                  {sel.descripcion && <p className="mt-1 max-w-2xl text-sm text-slate-600">{sel.descripcion}</p>}
                  <p className="mt-1 text-xs text-slate-500">
                    {nPreguntas(sel)} preguntas · {sel.tipo_organizacion ? `Recomendada para: ${TIPO_ORGANIZACION[sel.tipo_organizacion].label}` : 'Aplicable a cualquier tipo de organización'}
                  </p>
                </div>
                {puedeEditar && (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setDlg('duplicar')}><Copy /> Duplicar</Button>
                    {editable && <Button size="sm" variant="secondary" onClick={() => setDlg('editar')}><Pencil /> Editar</Button>}
                    {editable && (
                      <Button size="sm" variant="secondary" className="text-red-600" onClick={() => {
                        if (!confirm(`¿Eliminar la plantilla "${sel.nombre}" y sus ${nPreguntas(sel)} preguntas?\nLas auditorías que ya la usaron no se ven afectadas.`)) return
                        eliminar.mutate(sel.id, { onSuccess: () => { setSelId(null); toast.success('Plantilla eliminada') }, onError: (e) => toast.error(e.message) })
                      }}><Trash2 /> Eliminar</Button>
                    )}
                  </div>
                )}
              </div>

              <CardBody className="space-y-5">
                {editable && <Button size="sm" onClick={() => setPreg('nueva')}><Plus /> Agregar pregunta</Button>}
                {sel.sistema && puedeEditar && (
                  <p className="rounded-md bg-slate-50 p-3 text-xs text-slate-600">
                    Las plantillas base no se modifican para conservar el catálogo original. Use <strong>Duplicar</strong> para crear una versión adaptada a la organización.
                  </p>
                )}
                {preguntas.isLoading && <Loading />}
                {preguntas.data?.length === 0 && <EmptyState icon={ClipboardCheck} title="Plantilla sin preguntas" description="Agregue las preguntas que se evaluarán." />}
                {[...grupos.entries()].map(([cat, ps]) => (
                  <section key={cat} aria-label={cat}>
                    <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">{cat} · {ps.length}</h3>
                    <ul className="divide-y divide-line rounded-md border border-line">
                      {ps.map((p) => {
                        const r = p.prob_sugerida && p.imp_sugerido ? evaluarRiesgo(p.prob_sugerida, p.imp_sugerido) : null
                        return (
                          <li key={p.id} className="flex items-start gap-3 px-3 py-2.5">
                            <span className="w-12 shrink-0 pt-0.5 font-mono text-[11px] text-blue-800" title={p.controles?.titulo}>{p.controles?.codigo ?? '—'}</span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm text-slate-900">{p.texto}</p>
                              {p.guia && <p className="mt-0.5 text-xs text-slate-500">{p.guia}</p>}
                            </div>
                            {r && <span title="Riesgo sugerido si «No cumple»"><RiskBadge nivel={r.nivel} puntaje={r.puntaje} /></span>}
                            {editable && (
                              <div className="flex shrink-0 gap-1">
                                <button aria-label="Editar pregunta" className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={() => setPreg(p)}><Pencil className="size-4" /></button>
                                <button aria-label="Eliminar pregunta" className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => {
                                  if (!confirm('¿Eliminar esta pregunta de la plantilla?')) return
                                  eliminarPregunta.mutate(p.id, { onSuccess: () => toast.success('Pregunta eliminada'), onError: (e) => toast.error(e.message) })
                                }}><Trash2 className="size-4" /></button>
                              </div>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                ))}
              </CardBody>
            </Card>
          )}
        </div>
      )}

      <PlantillaDialog
        open={dlg !== null}
        onOpenChange={(o) => !o && setDlg(null)}
        modo={dlg ?? 'nueva'}
        plantilla={sel}
        onGuardada={(id) => setSelId(id)}
        onDuplicar={async (nombre) => {
          const id = await duplicar.mutateAsync({ origen: sel!.id, nombre })
          setSelId(id)
          toast.success('Plantilla duplicada', { description: 'Ya puede adaptar sus preguntas.' })
        }}
      />
      {sel && (
        <PreguntaPlantillaDialog
          open={preg !== null}
          onOpenChange={(o) => !o && setPreg(null)}
          plantillaId={sel.id}
          pregunta={preg === 'nueva' ? null : preg}
          siguienteOrden={siguienteOrden}
        />
      )}
    </>
  )
}
