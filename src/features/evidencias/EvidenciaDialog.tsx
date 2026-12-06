import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { FileUp, Link2, Loader2, Paperclip, X } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { check, supabase } from '@/lib/supabase'
import { FUENTE_DATO, TIPO_EVIDENCIA, type FuenteDato } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { ACCEPT, tamanoLegible, tipoDesdeArchivo, useCrearEvidencia, useEvidencias, useVincularPregunta, validarArchivo } from './api'

export function useControlesIso() {
  return useQuery({
    queryKey: ['controles-iso'],
    staleTime: Infinity,
    queryFn: async () =>
      check(await supabase.from('controles').select('id, codigo, titulo, tema').eq('marco', 'ISO27001:2022').order('codigo')),
  })
}

const GRUPOS: Record<string, string> = {
  Organizacional: '5 · Controles organizacionales',
  Personas: '6 · Controles de personas',
  Físico: '7 · Controles físicos',
  Tecnológico: '8 · Controles tecnológicos',
}

/** Selector de control ISO agrupado por tema y ordenado numéricamente. */
export function ControlSelect({ value, onChange, id }: { value: string; onChange: (v: string) => void; id?: string }) {
  const q = useControlesIso()
  const orden = (c: string) => c.replace('A.', '').split('.').map(Number)
  const ordenados = [...(q.data ?? [])].sort((a, b) => {
    const [x1, x2] = orden(a.codigo)
    const [y1, y2] = orden(b.codigo)
    return x1 - y1 || x2 - y2
  })
  const temas = [...new Set(ordenados.map((c) => c.tema))]
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— Sin control asociado —</option>
      {temas.map((t) => (
        <optgroup key={t} label={GRUPOS[t] ?? t}>
          {ordenados.filter((c) => c.tema === t).map((c) => (
            <option key={c.id} value={c.id}>{c.codigo} · {c.titulo}</option>
          ))}
        </optgroup>
      ))}
    </Select>
  )
}

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  auditoriaId: string
  /** Si se abre desde una pregunta del checklist */
  pregunta?: { id: string; texto: string; control_id: string | null; evidenciasIds: string[] }
  fuentePorDefecto?: FuenteDato
  /** Si se abre desde un hallazgo: la nueva evidencia se vincula a él */
  hallazgo?: { id: string; titulo: string; control_id: string | null }
}

export function EvidenciaDialog({ open, onOpenChange, auditoriaId, pregunta, hallazgo, fuentePorDefecto = 'comprobado' }: Props) {
  const [modo, setModo] = useState<'nueva' | 'existente'>('nueva')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [tipo, setTipo] = useState('documento')
  const [fechaOb, setFechaOb] = useState(new Date().toISOString().slice(0, 10))
  const [responsable, setResponsable] = useState('')
  const [fuente, setFuente] = useState<FuenteDato>(fuentePorDefecto)
  const [control, setControl] = useState('')
  const [existente, setExistente] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const crear = useCrearEvidencia()
  const { vincular } = useVincularPregunta(auditoriaId)
  const evidencias = useEvidencias(open && pregunta ? auditoriaId : undefined)

  useEffect(() => {
    if (!open) return
    setModo('nueva'); setArchivo(null); setTitulo(''); setDescripcion(''); setTipo('documento')
    setFechaOb(new Date().toISOString().slice(0, 10)); setResponsable(''); setFuente(fuentePorDefecto)
    setControl(pregunta?.control_id ?? hallazgo?.control_id ?? ''); setExistente('')
  }, [open, pregunta?.id, pregunta?.control_id, hallazgo?.control_id, fuentePorDefecto])

  const elegir = (f: File | undefined) => {
    if (!f) return
    const err = validarArchivo(f)
    if (err) return toast.error(err)
    setArchivo(f)
    setTipo(tipoDesdeArchivo(f))
    if (!titulo) setTitulo(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 150))
  }

  const guardar = async () => {
    try {
      if (modo === 'existente') {
        if (!existente || !pregunta) return toast.error('Seleccione una evidencia')
        await vincular.mutateAsync({ evidenciaId: existente, preguntaId: pregunta.id })
        toast.success('Evidencia vinculada a la pregunta')
      } else {
        if (titulo.trim().length < 3) return toast.error('Indique un título (mínimo 3 caracteres)')
        if (!fechaOb) return toast.error('Indique la fecha de obtención')
        const r = await crear.mutateAsync({
          auditoriaId,
          archivo,
          titulo: titulo.trim(),
          descripcion: descripcion.trim(),
          tipo,
          fecha_obtencion: fechaOb,
          responsable: responsable.trim(),
          fuente_dato: fuente,
          control_id: control || null,
          preguntaId: pregunta?.id,
          hallazgoId: hallazgo?.id,
        })
        toast.success(`Evidencia ${r.codigo} registrada`)
      }
      onOpenChange(false)
    } catch (e) {
      toast.error('No se pudo guardar la evidencia', { description: (e as Error).message })
    }
  }

  const disponibles = (evidencias.data ?? []).filter((e) => !pregunta?.evidenciasIds.includes(e.id))
  const ocupado = crear.isPending || vincular.isPending

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={pregunta ? 'Adjuntar evidencia a la pregunta' : hallazgo ? 'Adjuntar evidencia al hallazgo' : 'Registrar evidencia'}
      description={pregunta?.texto ?? hallazgo?.titulo}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={guardar} disabled={ocupado}>
            {ocupado && <Loader2 className="animate-spin" />}
            {modo === 'existente' ? 'Vincular' : 'Guardar evidencia'}
          </Button>
        </>
      }
    >
      {pregunta && (
        <div className="mb-4 inline-flex rounded-md border border-line p-0.5" role="tablist">
          {([['nueva', 'Nueva evidencia', FileUp], ['existente', 'Vincular existente', Link2]] as const).map(([m, l, Icon]) => (
            <button key={m} role="tab" aria-selected={modo === m} onClick={() => setModo(m)}
              className={cn('flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium', modo === m ? 'bg-navy-800 text-white' : 'text-slate-600 hover:bg-slate-100')}>
              <Icon className="size-3.5" /> {l}
            </button>
          ))}
        </div>
      )}

      {modo === 'existente' ? (
        <Field label="Evidencia ya registrada en esta auditoría" htmlFor="ev-exist">
          <Select id="ev-exist" value={existente} onChange={(e) => setExistente(e.target.value)}>
            <option value="">Seleccionar…</option>
            {disponibles.map((e) => (
              <option key={e.id} value={e.id}>{e.codigo} · {e.titulo}{e.archivo_nombre ? ` (${e.archivo_nombre})` : ''}</option>
            ))}
          </Select>
        </Field>
      ) : (
        <div className="grid gap-4">
          <div
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => { e.preventDefault(); setArrastrando(false); elegir(e.dataTransfer.files[0]) }}
            className={cn('rounded-md border-2 border-dashed p-5 text-center transition-colors', arrastrando ? 'border-blue-500 bg-blue-50' : 'border-line bg-slate-50/60')}
          >
            {archivo ? (
              <div className="flex items-center justify-center gap-2 text-sm">
                <Paperclip className="size-4 text-slate-500" />
                <span className="font-medium text-slate-800">{archivo.name}</span>
                <span className="text-slate-500">({tamanoLegible(archivo.size)})</span>
                <button onClick={() => setArchivo(null)} className="rounded p-0.5 text-slate-400 hover:text-red-600" aria-label="Quitar archivo">
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <>
                <FileUp className="mx-auto size-6 text-slate-400" />
                <p className="mt-2 text-sm text-slate-700">
                  Arrastre un archivo o{' '}
                  <button className="font-medium text-blue-600 hover:underline" onClick={() => inputRef.current?.click()}>selecciónelo</button>
                </p>
                <p className="mt-1 text-xs text-slate-500">Fotografías, PDF, Word, Excel o texto · máximo 10 MB · opcional</p>
              </>
            )}
            <input ref={inputRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => { elegir(e.target.files?.[0]); e.target.value = '' }} />
          </div>

          <Field label="Título" htmlFor="ev-titulo" required>
            <Input id="ev-titulo" value={titulo} maxLength={150} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Captura de configuración de respaldos" />
          </Field>
          <Field label="Descripción" htmlFor="ev-desc" hint="Qué demuestra esta evidencia y cómo se obtuvo.">
            <Textarea id="ev-desc" rows={2} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipo" htmlFor="ev-tipo">
              <Select id="ev-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                {Object.entries(TIPO_EVIDENCIA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
            <Field label="Fecha de obtención" htmlFor="ev-fecha" required>
              <Input id="ev-fecha" type="date" value={fechaOb} onChange={(e) => setFechaOb(e.target.value)} />
            </Field>
            <Field label="Responsable / fuente" htmlFor="ev-resp" hint="Quién la proporcionó u obtuvo.">
              <Input id="ev-resp" value={responsable} maxLength={150} onChange={(e) => setResponsable(e.target.value)} />
            </Field>
            <Field label="Origen del dato" htmlFor="ev-fuente" hint={FUENTE_DATO[fuente].ayuda}>
              <Select id="ev-fuente" value={fuente} onChange={(e) => setFuente(e.target.value as FuenteDato)}>
                {(Object.keys(FUENTE_DATO) as FuenteDato[]).map((f) => <option key={f} value={f}>{FUENTE_DATO[f].label}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Control ISO/IEC 27001:2022 relacionado" htmlFor="ev-control">
            <ControlSelect id="ev-control" value={control} onChange={setControl} />
          </Field>
        </div>
      )}
    </Dialog>
  )
}
