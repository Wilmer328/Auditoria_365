import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import * as DM from '@radix-ui/react-dropdown-menu'
import { toast } from 'sonner'
import {
  ChevronDown,
  ClipboardList,
  Download,
  FileDown,
  FileSpreadsheet,
  FileUp,
  ListPlus,
  Plus,
  Search,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Select } from '@/components/ui/form'
import { DemoBanner, EmptyState, ErrorState, Loading, PageHeader } from '@/components/shared'
import { useAuditoriaActiva, usePuedeEditar } from '@/features/auditorias/AuditoriaActiva'
import { contarRespuestas, porcentajeCumplimiento, avanceCuestionario } from '@/lib/engine/cumplimiento'
import { RESPUESTA, TIPO_ORGANIZACION, type ValorRespuesta } from '@/lib/labels'
import { cn, pct } from '@/lib/utils'
import { useChecklist, useParametros, type PreguntaChecklist } from './api'
import { descargarFormato, exportarChecklist } from './excel'
import { PreguntaItem } from './PreguntaItem'
import { AgregarPreguntaDialog, AplicarPlantillaDialog, ImportarExcelDialog } from './dialogs'

type FiltroEstado = 'todas' | 'sin_responder' | ValorRespuesta

export function ChecklistPage() {
  const { activa, cargando } = useAuditoriaActiva()
  const editable = usePuedeEditar(activa)
  const q = useChecklist(activa?.id)
  const param = useParametros()
  const [categoria, setCategoria] = useState('')
  const [estado, setEstado] = useState<FiltroEstado>('todas')
  const [busqueda, setBusqueda] = useState('')
  const [dialogo, setDialogo] = useState<'agregar' | 'importar' | 'plantilla' | null>(null)

  const preguntas = useMemo(() => q.data ?? [], [q.data])
  const peso = Number(param.data?.peso_en_proceso ?? 0)

  const grupos = useMemo(() => {
    const b = busqueda.trim().toLowerCase()
    const filtradas = preguntas.filter(
      (p) =>
        (!categoria || p.categoria_id === categoria) &&
        (estado === 'todas' || (estado === 'sin_responder' ? !p.respuesta : p.respuesta === estado)) &&
        (!b || p.texto.toLowerCase().includes(b) || p.controles?.codigo.toLowerCase().includes(b) || p.observacion?.toLowerCase().includes(b)),
    )
    const m = new Map<string, { nombre: string; todas: PreguntaChecklist[]; visibles: PreguntaChecklist[] }>()
    for (const p of preguntas) {
      const k = p.categoria_id
      if (!m.has(k)) m.set(k, { nombre: p.categorias?.nombre ?? 'Sin categoría', todas: [], visibles: [] })
      m.get(k)!.todas.push(p)
    }
    for (const p of filtradas) m.get(p.categoria_id)!.visibles.push(p)
    return [...m.entries()].filter(([, g]) => g.visibles.length)
  }, [preguntas, categoria, estado, busqueda])

  if (cargando) return <Loading />
  if (!activa) {
    return (
      <>
        <PageHeader title="Checklist" />
        <Card><EmptyState icon={ClipboardList} title="No hay una auditoría activa" description="Cree o seleccione una auditoría para trabajar su checklist."
          action={<Link className="text-sm text-blue-600 hover:underline" to="/auditorias">Ir a Auditorías</Link>} /></Card>
      </>
    )
  }

  const conteo = contarRespuestas(preguntas.map((p) => p.respuesta))
  const cumplimiento = porcentajeCumplimiento(conteo, peso)
  const avance = avanceCuestionario(conteo)
  const nEvidencias = new Set(preguntas.flatMap((p) => p.evidencia_preguntas.map((e) => e.evidencias?.id))).size
  const tipoOrg = activa.empresas ? TIPO_ORGANIZACION[activa.empresas.tipo_organizacion].label : ''

  const exportar = async () => {
    try {
      await exportarChecklist(
        `checklist-${activa.codigo}.xlsx`,
        `${activa.codigo} · ${activa.empresas?.nombre ?? ''} — ${activa.titulo}`,
        preguntas.map((p) => ({
          id: p.id, categoria: p.categorias?.nombre ?? '', control: p.controles?.codigo ?? null, pregunta: p.texto,
          guia: p.guia, respuesta: p.respuesta, observacion: p.observacion, recomendacion: p.recomendacion,
          probabilidad: p.prob_sugerida, impacto: p.imp_sugerido,
        })),
      )
    } catch (e) {
      toast.error('No se pudo generar el Excel', { description: (e as Error).message })
    }
  }

  return (
    <>
      <PageHeader
        title="Checklist de auditoría"
        description={`${activa.codigo} · ${activa.empresas?.nombre ?? ''} · ${tipoOrg}`}
        actions={
          <>
            <DM.Root>
              <DM.Trigger asChild>
                <Button variant="secondary"><FileSpreadsheet /> Excel <ChevronDown className="opacity-60" /></Button>
              </DM.Trigger>
              <DM.Portal>
                <DM.Content align="end" sideOffset={6} className="z-50 min-w-64 rounded-md border border-line bg-white p-1 text-sm shadow-lg">
                  <MenuItem icon={Download} onSelect={exportar} disabled={!preguntas.length}
                    label="Exportar checklist" ayuda="Descarga preguntas y respuestas para trabajar en Excel" />
                  {editable && (
                    <MenuItem icon={FileUp} onSelect={() => setDialogo('importar')}
                      label="Importar desde Excel" ayuda="Agrega preguntas o actualiza respuestas" />
                  )}
                  <DM.Separator className="my-1 h-px bg-line" />
                  <MenuItem icon={FileDown} onSelect={() => descargarFormato().catch((e) => toast.error(e.message))}
                    label="Descargar formato vacío" ayuda="Plantilla .xlsx con las columnas esperadas" />
                </DM.Content>
              </DM.Portal>
            </DM.Root>
            {editable && (
              <>
                <Button variant="secondary" onClick={() => setDialogo('plantilla')}><ListPlus /> Aplicar plantilla</Button>
                <Button onClick={() => setDialogo('agregar')}><Plus /> Agregar pregunta</Button>
              </>
            )}
          </>
        }
      />

      {activa.es_demo && <DemoBanner className="mb-4" />}
      {!editable && (
        <p className="mb-4 rounded-md border border-line bg-white px-3 py-2 text-xs text-slate-600">
          Modo de solo lectura: su rol en esta auditoría no permite registrar respuestas.
        </p>
      )}

      {q.isLoading && <Loading />}
      {q.error && <ErrorState error={q.error} />}

      {q.data && preguntas.length === 0 && (
        <Card>
          <EmptyState
            icon={ClipboardList}
            title="El checklist está vacío"
            description="Aplique una plantilla según el tipo de organización, importe su propio Excel o agregue preguntas manualmente."
            action={editable && (
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => setDialogo('plantilla')}><ListPlus /> Aplicar plantilla</Button>
                <Button variant="secondary" onClick={() => setDialogo('importar')}><FileUp /> Importar Excel</Button>
              </div>
            )}
          />
        </Card>
      )}

      {preguntas.length > 0 && (
        <>
          {/* Resumen en vivo */}
          <section className="mb-4 grid gap-3 rounded-lg border border-line bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_2fr]" aria-label="Resumen del checklist">
            <Metric label="Cumplimiento" valor={pct(cumplimiento)} detalle="Excluye No aplica y sin responder" />
            <Metric label="Avance" valor={pct(avance)} detalle={`${preguntas.length - conteo.sin_responder} de ${preguntas.length} respondidas`} />
            <Metric label="Evidencias vinculadas" valor={String(nEvidencias)} detalle="Archivos y registros asociados" />
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              {(['cumple', 'no_cumple', 'en_proceso', 'no_aplica'] as const).map((r) => (
                <button key={r} onClick={() => setEstado(estado === r ? 'todas' : r)}
                  className={cn('rounded-full border px-2.5 py-1 text-xs', estado === r ? 'border-navy-800 bg-navy-800 text-white' : 'border-line text-slate-600 hover:bg-slate-50')}>
                  {RESPUESTA[r]}: <strong className="tabular-nums">{conteo[r]}</strong>
                </button>
              ))}
              <button onClick={() => setEstado(estado === 'sin_responder' ? 'todas' : 'sin_responder')}
                className={cn('rounded-full border px-2.5 py-1 text-xs', estado === 'sin_responder' ? 'border-navy-800 bg-navy-800 text-white' : 'border-line text-slate-600 hover:bg-slate-50')}>
                Sin responder: <strong className="tabular-nums">{conteo.sin_responder}</strong>
              </button>
            </div>
          </section>

          {/* Filtros */}
          <div className="mb-4 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input aria-label="Buscar" placeholder="Buscar por pregunta, control u observación…" className="pl-9"
                value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </div>
            <Select aria-label="Categoría" className="sm:w-64" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              <option value="">Todas las categorías</option>
              {[...new Map(preguntas.map((p) => [p.categoria_id, p.categorias?.nombre])).entries()].map(([id, n]) => (
                <option key={id} value={id}>{n}</option>
              ))}
            </Select>
            <Select aria-label="Estado" className="sm:w-48" value={estado} onChange={(e) => setEstado(e.target.value as FiltroEstado)}>
              <option value="todas">Todas las respuestas</option>
              <option value="sin_responder">Sin responder</option>
              {(Object.keys(RESPUESTA) as ValorRespuesta[]).map((r) => <option key={r} value={r}>{RESPUESTA[r]}</option>)}
            </Select>
          </div>

          {grupos.length === 0 && <Card><EmptyState icon={Search} title="Sin resultados" description="Ninguna pregunta coincide con los filtros." /></Card>}

          <div className="grid gap-4">
            {grupos.map(([id, g]) => {
              const c = contarRespuestas(g.todas.map((p) => p.respuesta))
              return (
                <Card key={id}>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-slate-50/60 px-5 py-3">
                    <h2 className="text-sm font-semibold text-navy-900">{g.nombre}</h2>
                    <p className="text-xs text-slate-500">
                      Cumplimiento <strong className="text-slate-800 tabular-nums">{pct(porcentajeCumplimiento(c, peso))}</strong>
                      {' · '}{g.todas.length - c.sin_responder}/{g.todas.length} respondidas
                    </p>
                  </div>
                  <ul className="divide-y divide-line">
                    {g.visibles.map((p) => (
                      <PreguntaItem key={p.id} pregunta={p} auditoriaId={activa.id} editable={editable} />
                    ))}
                  </ul>
                </Card>
              )
            })}
          </div>
        </>
      )}

      {editable && (
        <>
          <AgregarPreguntaDialog open={dialogo === 'agregar'} onOpenChange={(o) => setDialogo(o ? 'agregar' : null)} auditoriaId={activa.id} />
          <ImportarExcelDialog open={dialogo === 'importar'} onOpenChange={(o) => setDialogo(o ? 'importar' : null)} auditoriaId={activa.id} />
          <AplicarPlantillaDialog open={dialogo === 'plantilla'} onOpenChange={(o) => setDialogo(o ? 'plantilla' : null)}
            auditoriaId={activa.id} tipo={activa.empresas?.tipo_organizacion ?? null} />
        </>
      )}
    </>
  )
}

function Metric({ label, valor, detalle }: { label: string; valor: string; detalle: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="text-xl font-semibold text-navy-900 tabular-nums">{valor}</p>
      <p className="text-xs text-slate-500">{detalle}</p>
    </div>
  )
}

function MenuItem({ icon: Icon, label, ayuda, onSelect, disabled }: {
  icon: typeof Download; label: string; ayuda: string; onSelect: () => void; disabled?: boolean
}) {
  return (
    <DM.Item disabled={disabled} onSelect={onSelect}
      className="flex cursor-pointer items-start gap-2.5 rounded px-3 py-2 outline-none data-disabled:opacity-50 data-highlighted:bg-slate-100">
      <Icon className="mt-0.5 size-4 text-slate-500" />
      <span>
        <span className="block font-medium text-slate-800">{label}</span>
        <span className="block text-xs text-slate-500">{ayuda}</span>
      </span>
    </DM.Item>
  )
}
