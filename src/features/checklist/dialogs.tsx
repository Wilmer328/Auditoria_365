import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Loader2, Star } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { RiskBadge } from '@/components/shared'
import { ControlSelect } from '@/features/evidencias/EvidenciaDialog'
import { useAplicarPlantilla, usePlantillas } from '@/features/auditorias/api'
import { ESCALA_IMPACTO, ESCALA_PROBABILIDAD, evaluarRiesgo } from '@/lib/engine/riesgo'
import { FUENTE_DATO, RESPUESTA, TIPO_ORGANIZACION, type FuenteDato, type TipoOrganizacion } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { useAgregarPregunta, useCategorias, useImportarChecklist } from './api'
import { descargarFormato, leerExcel } from './excel'
import type { FilaImportada } from './excel-parse'

// ---------------------------------------------------------------------------
export function AgregarPreguntaDialog({ open, onOpenChange, auditoriaId }: { open: boolean; onOpenChange: (o: boolean) => void; auditoriaId: string }) {
  const cats = useCategorias()
  const agregar = useAgregarPregunta(auditoriaId)
  const [categoria, setCategoria] = useState('')
  const [nuevaCat, setNuevaCat] = useState('')
  const [control, setControl] = useState('')
  const [texto, setTexto] = useState('')
  const [guia, setGuia] = useState('')
  const [rec, setRec] = useState('')
  const [p, setP] = useState(3)
  const [i, setI] = useState(3)

  useEffect(() => {
    if (open) { setCategoria(''); setNuevaCat(''); setControl(''); setTexto(''); setGuia(''); setRec(''); setP(3); setI(3) }
  }, [open])

  const guardar = async () => {
    if (texto.trim().length < 10) return toast.error('La pregunta debe tener al menos 10 caracteres')
    if (!categoria && nuevaCat.trim().length < 3) return toast.error('Seleccione o escriba una categoría')
    try {
      await agregar.mutateAsync({
        categoriaId: categoria || undefined, categoriaNueva: categoria ? undefined : nuevaCat.trim(),
        control_id: control || null, texto: texto.trim(), guia: guia.trim() || null, recomendacion: rec.trim() || null,
        prob_sugerida: p, imp_sugerido: i,
      })
      toast.success('Pregunta agregada al checklist')
      onOpenChange(false)
    } catch (e) {
      toast.error('No se pudo agregar', { description: (e as Error).message })
    }
  }
  const r = evaluarRiesgo(p, i)

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Agregar pregunta" description="La pregunta se agrega solo a esta auditoría." size="md"
      footer={<>
        <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
        <Button onClick={guardar} disabled={agregar.isPending}>{agregar.isPending && <Loader2 className="animate-spin" />} Agregar</Button>
      </>}>
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Categoría" htmlFor="np-cat" required>
            <Select id="np-cat" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              <option value="">+ Nueva categoría</option>
              {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </Select>
          </Field>
          {!categoria && (
            <Field label="Nombre de la nueva categoría" htmlFor="np-ncat" required>
              <Input id="np-ncat" value={nuevaCat} maxLength={100} onChange={(e) => setNuevaCat(e.target.value)} />
            </Field>
          )}
        </div>
        <Field label="Control ISO/IEC 27001:2022" htmlFor="np-ctrl"><ControlSelect id="np-ctrl" value={control} onChange={setControl} /></Field>
        <Field label="Pregunta" htmlFor="np-txt" required>
          <Textarea id="np-txt" rows={2} value={texto} maxLength={1000} onChange={(e) => setTexto(e.target.value)} placeholder="¿…?" />
        </Field>
        <Field label="Guía de verificación" htmlFor="np-guia" hint="Cómo debe comprobarse (qué evidencia solicitar).">
          <Textarea id="np-guia" rows={2} value={guia} onChange={(e) => setGuia(e.target.value)} />
        </Field>
        <Field label="Recomendación si no se cumple" htmlFor="np-rec">
          <Textarea id="np-rec" rows={2} value={rec} onChange={(e) => setRec(e.target.value)} />
        </Field>
        <fieldset className="grid gap-3 rounded-md border border-line p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <legend className="px-1 text-xs font-medium text-slate-700">Riesgo sugerido si la respuesta es «No cumple»</legend>
          <Field label="Probabilidad" htmlFor="np-p">
            <Select id="np-p" value={p} onChange={(e) => setP(Number(e.target.value))}>
              {ESCALA_PROBABILIDAD.map((x) => <option key={x.valor} value={x.valor}>{x.valor} · {x.label}</option>)}
            </Select>
          </Field>
          <Field label="Impacto" htmlFor="np-i">
            <Select id="np-i" value={i} onChange={(e) => setI(Number(e.target.value))}>
              {ESCALA_IMPACTO.map((x) => <option key={x.valor} value={x.valor}>{x.valor} · {x.label}</option>)}
            </Select>
          </Field>
          <div className="pb-1.5"><RiskBadge nivel={r.nivel} puntaje={r.puntaje} /></div>
        </fieldset>
      </div>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
export function ImportarExcelDialog({ open, onOpenChange, auditoriaId }: { open: boolean; onOpenChange: (o: boolean) => void; auditoriaId: string }) {
  const importar = useImportarChecklist(auditoriaId)
  const [leyendo, setLeyendo] = useState(false)
  const [archivo, setArchivo] = useState<string | null>(null)
  const [filas, setFilas] = useState<FilaImportada[]>([])
  const [errores, setErrores] = useState<string[]>([])
  const [fuente, setFuente] = useState<FuenteDato>('reportado')
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) { setArchivo(null); setFilas([]); setErrores([]); setFuente('reportado') }
  }, [open])

  const leer = async (f?: File) => {
    if (!f) return
    setLeyendo(true)
    try {
      const r = await leerExcel(f)
      setArchivo(f.name); setFilas(r.filas); setErrores(r.errores)
    } catch (e) {
      setErrores([(e as Error).message])
    } finally {
      setLeyendo(false)
    }
  }

  const confirmar = async () => {
    try {
      const r = await importar.mutateAsync({ filas, fuente })
      toast.success('Importación completada', {
        description: `${r.nuevas} preguntas nuevas · ${r.actualizadas} respuestas actualizadas · ${r.sinCambios} sin cambios`,
      })
      onOpenChange(false)
    } catch (e) {
      toast.error('No se pudo importar', { description: (e as Error).message })
    }
  }

  const conRespuesta = filas.filter((f) => f.respuesta).length

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Importar checklist desde Excel"
      description="Agrega preguntas nuevas y actualiza respuestas de preguntas existentes (identificadas por su ID o su texto)." size="lg"
      footer={<>
        <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
        <Button onClick={confirmar} disabled={!filas.length || importar.isPending}>
          {importar.isPending && <Loader2 className="animate-spin" />} Importar {filas.length ? `${filas.length} filas` : ''}
        </Button>
      </>}>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-3 rounded-md border-2 border-dashed border-line bg-slate-50/60 p-4">
          <FileSpreadsheet className="size-8 text-green-700" aria-hidden />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-medium text-slate-800">{archivo ?? 'Seleccione un archivo .xlsx'}</p>
            <p className="text-xs text-slate-500">
              Columnas: Categoría, Control ISO 27001, Pregunta (obligatoria), Guía, Respuesta, Observación, Recomendación, Probabilidad, Impacto.{' '}
              <button className="text-blue-600 hover:underline" onClick={() => descargarFormato().catch((e) => toast.error(e.message))}>Descargar formato</button>
            </p>
          </div>
          <Button variant="secondary" onClick={() => ref.current?.click()} disabled={leyendo}>
            {leyendo && <Loader2 className="animate-spin" />} Elegir archivo
          </Button>
          <input ref={ref} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden"
            onChange={(e) => { leer(e.target.files?.[0]); e.target.value = '' }} />
        </div>

        {errores.length > 0 && (
          <div className="max-h-32 overflow-y-auto rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <p className="mb-1 flex items-center gap-1 font-medium"><AlertTriangle className="size-3.5" /> Advertencias ({errores.length})</p>
            <ul className="list-disc pl-5">{errores.map((e, i) => <li key={i}>{e}</li>)}</ul>
          </div>
        )}

        {filas.length > 0 && (
          <>
            <p className="flex items-center gap-1.5 text-sm text-slate-700">
              <CheckCircle2 className="size-4 text-green-700" /> {filas.length} preguntas leídas, {conRespuesta} con respuesta.
            </p>
            {conRespuesta > 0 && (
              <Field label="Origen de las respuestas importadas" htmlFor="imp-fuente" hint={FUENTE_DATO[fuente].ayuda}>
                <Select id="imp-fuente" value={fuente} onChange={(e) => setFuente(e.target.value as FuenteDato)} className="sm:w-60">
                  {(Object.keys(FUENTE_DATO) as FuenteDato[]).map((f) => <option key={f} value={f}>{FUENTE_DATO[f].label}</option>)}
                </Select>
              </Field>
            )}
            <div className="max-h-64 overflow-auto rounded-md border border-line">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-slate-50 text-left text-slate-500">
                  <tr><th className="px-2 py-1.5">Fila</th><th className="px-2">Categoría</th><th className="px-2">Control</th><th className="px-2">Pregunta</th><th className="px-2">Respuesta</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filas.slice(0, 200).map((f) => (
                    <tr key={f.fila}>
                      <td className="px-2 py-1.5 text-slate-400">{f.fila}</td>
                      <td className="px-2">{f.categoria}</td>
                      <td className="px-2 font-mono">{f.control ?? '—'}</td>
                      <td className="px-2">{f.pregunta}</td>
                      <td className="px-2 whitespace-nowrap">{f.respuesta ? RESPUESTA[f.respuesta] : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500">Las respuestas «No cumple» generarán hallazgos y riesgos en borrador para su validación.</p>
          </>
        )}
      </div>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
export function AplicarPlantillaDialog({ open, onOpenChange, auditoriaId, tipo }: {
  open: boolean; onOpenChange: (o: boolean) => void; auditoriaId: string; tipo: TipoOrganizacion | null
}) {
  const plantillas = usePlantillas()
  const aplicar = useAplicarPlantilla(auditoriaId)
  const [sel, setSel] = useState('')
  const lista = [...(plantillas.data ?? [])].sort((a, b) => Number(b.tipo_organizacion === tipo) - Number(a.tipo_organizacion === tipo))

  useEffect(() => {
    if (open) setSel(plantillas.data?.find((p) => p.codigo === tipo)?.id ?? '')
  }, [open, tipo, plantillas.data])

  const confirmar = async () => {
    try {
      const n = await aplicar.mutateAsync(sel)
      toast.success(n ? `Se agregaron ${n} preguntas` : 'No se agregaron preguntas: todas ya estaban en el checklist')
      onOpenChange(false)
    } catch (e) {
      toast.error('No se pudo aplicar la plantilla', { description: (e as Error).message })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Aplicar plantilla"
      description="Agrega al checklist las preguntas de la plantilla. Las preguntas ya existentes no se duplican ni se modifican." size="md"
      footer={<>
        <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
        <Button onClick={confirmar} disabled={!sel || aplicar.isPending}>{aplicar.isPending && <Loader2 className="animate-spin" />} Aplicar</Button>
      </>}>
      <div className="grid gap-2">
        {lista.map((p) => (
          <label key={p.id} className={cn('flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm',
            sel === p.id ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20' : 'border-line hover:border-slate-300')}>
            <input type="radio" name="plantilla" checked={sel === p.id} onChange={() => setSel(p.id)} className="mt-1 accent-blue-600" />
            <span>
              <span className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                {p.nombre}
                {p.tipo_organizacion === tipo && tipo && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[11px] text-white"><Star className="size-3" /> Recomendada</span>
                )}
                <span className="text-xs font-normal text-slate-500">
                  {p.plantilla_preguntas[0]?.count ?? 0} preguntas{p.tipo_organizacion ? ` · ${TIPO_ORGANIZACION[p.tipo_organizacion].label}` : ''}
                </span>
              </span>
              <span className="mt-0.5 block text-xs text-slate-500">{p.descripcion}</span>
            </span>
          </label>
        ))}
      </div>
    </Dialog>
  )
}
