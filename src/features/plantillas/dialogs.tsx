import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Loader2, Save } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { useCategorias } from '@/features/checklist/api'
import { ControlSelect } from '@/features/evidencias/EvidenciaDialog'
import { SelectorPI } from '@/features/riesgos/componentes'
import { TIPO_ORGANIZACION, type TipoOrganizacion } from '@/lib/labels'
import { useGuardarPlantilla, useGuardarPreguntaPlantilla, type PlantillaResumen, type PreguntaPlantilla } from './api'

// ------------------------------------------------------------ Datos de la plantilla (nueva, editar o duplicar)
export function PlantillaDialog({ open, onOpenChange, plantilla, modo, onGuardada, onDuplicar }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  plantilla?: PlantillaResumen | null
  modo: 'nueva' | 'editar' | 'duplicar'
  onGuardada?: (id: string) => void
  onDuplicar?: (nombre: string) => Promise<void>
}) {
  const guardar = useGuardarPlantilla()
  const [f, setF] = useState({ nombre: '', descripcion: '', tipo: '' as TipoOrganizacion | '' })
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    if (!open) return
    setF({
      nombre: modo === 'duplicar' ? `${plantilla?.nombre} (copia)` : modo === 'editar' ? plantilla?.nombre ?? '' : '',
      descripcion: modo === 'nueva' ? '' : plantilla?.descripcion ?? '',
      tipo: modo === 'nueva' ? '' : plantilla?.tipo_organizacion ?? '',
    })
  }, [open, modo, plantilla?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = async () => {
    if (f.nombre.trim().length < 3) return toast.error('Indique un nombre para la plantilla')
    setOcupado(true)
    try {
      if (modo === 'duplicar') {
        await onDuplicar?.(f.nombre.trim())
      } else {
        const id = await guardar.mutateAsync({
          id: modo === 'editar' ? plantilla?.id : undefined, nombre: f.nombre.trim(),
          descripcion: f.descripcion.trim() || null, tipo_organizacion: f.tipo || null,
        })
        toast.success(modo === 'editar' ? 'Plantilla actualizada' : 'Plantilla creada')
        onGuardada?.(id)
      }
      onOpenChange(false)
    } catch (e) {
      const m = (e as Error).message
      toast.error('No se pudo guardar', { description: /duplicate key|unique/i.test(m) ? 'Ya existe una plantilla con ese nombre.' : m })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}
      title={modo === 'duplicar' ? 'Duplicar plantilla' : modo === 'editar' ? 'Editar plantilla' : 'Nueva plantilla'}
      description={modo === 'duplicar' ? 'Se copiarán todas las preguntas. Luego podrá adaptarlas a la organización.' : undefined}
      footer={<>
        <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
        <Button onClick={enviar} disabled={ocupado}>{ocupado ? <Loader2 className="animate-spin" /> : <Save />} {modo === 'duplicar' ? 'Duplicar' : 'Guardar'}</Button>
      </>}
    >
      <div className="grid gap-4">
        <Field label="Nombre" htmlFor="pl-nombre" required><Input id="pl-nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Field>
        {modo !== 'duplicar' && (
          <>
            <Field label="Tipo de organización" htmlFor="pl-tipo" hint="Se recomendará al crear auditorías de este tipo.">
              <Select id="pl-tipo" value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as TipoOrganizacion | '' })}>
                <option value="">Cualquier tipo</option>
                {Object.entries(TIPO_ORGANIZACION).map(([v, x]) => <option key={v} value={v}>{x.label}</option>)}
              </Select>
            </Field>
            <Field label="Descripción" htmlFor="pl-desc"><Textarea id="pl-desc" rows={3} value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} /></Field>
          </>
        )}
      </div>
    </Dialog>
  )
}

// ------------------------------------------------------------ Pregunta de plantilla
export function PreguntaPlantillaDialog({ open, onOpenChange, plantillaId, pregunta: p, siguienteOrden }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  plantillaId: string
  pregunta?: PreguntaPlantilla | null
  siguienteOrden: number
}) {
  const guardar = useGuardarPreguntaPlantilla()
  const categorias = useCategorias()
  const vacio = { categoria_id: '', control_id: '', texto: '', guia: '', hallazgo_titulo: '', recomendacion: '', amenaza: '', vulnerabilidad: '' }
  const [f, setF] = useState(vacio)
  const [pi, setPi] = useState({ probabilidad: 3, impacto: 3 })

  useEffect(() => {
    if (!open) return
    setF(p ? {
      categoria_id: p.categoria_id, control_id: p.control_id ?? '', texto: p.texto, guia: p.guia ?? '',
      hallazgo_titulo: p.hallazgo_titulo ?? '', recomendacion: p.recomendacion ?? '', amenaza: p.amenaza ?? '', vulnerabilidad: p.vulnerabilidad ?? '',
    } : { ...vacio, categoria_id: categorias.data?.[0]?.id ?? '' })
    setPi({ probabilidad: p?.prob_sugerida ?? 3, impacto: p?.imp_sugerido ?? 3 })
  }, [open, p?.id, categorias.data]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof typeof f>(k: K, v: string) => setF((x) => ({ ...x, [k]: v }))
  const nulo = (s: string) => s.trim() || null

  const enviar = async () => {
    if (f.texto.trim().length < 10) return toast.error('Redacte la pregunta (al menos 10 caracteres)')
    if (!f.categoria_id) return toast.error('Seleccione una categoría')
    try {
      await guardar.mutateAsync({
        id: p?.id, plantilla_id: plantillaId, categoria_id: f.categoria_id, control_id: f.control_id || null,
        texto: f.texto.trim(), guia: nulo(f.guia), hallazgo_titulo: nulo(f.hallazgo_titulo), recomendacion: nulo(f.recomendacion),
        amenaza: nulo(f.amenaza), vulnerabilidad: nulo(f.vulnerabilidad), prob_sugerida: pi.probabilidad, imp_sugerido: pi.impacto,
        ...(p ? {} : { orden: siguienteOrden }),
      })
      toast.success(p ? 'Pregunta actualizada' : 'Pregunta agregada')
      onOpenChange(false)
    } catch (e) {
      toast.error('No se pudo guardar', { description: (e as Error).message })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg" title={p ? 'Editar pregunta' : 'Nueva pregunta'}
      description="Si en una auditoría se responde «No cumple», estos datos se usan para sugerir el hallazgo y el riesgo."
      footer={<>
        <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
        <Button onClick={enviar} disabled={guardar.isPending}>{guardar.isPending ? <Loader2 className="animate-spin" /> : <Save />} Guardar</Button>
      </>}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Pregunta" htmlFor="pp-texto" required className="sm:col-span-2">
          <Textarea id="pp-texto" rows={2} value={f.texto} onChange={(e) => set('texto', e.target.value)} placeholder="¿Se realizan copias de seguridad periódicas…?" />
        </Field>
        <Field label="Categoría" htmlFor="pp-cat" required>
          <Select id="pp-cat" value={f.categoria_id} onChange={(e) => set('categoria_id', e.target.value)}>
            {categorias.data?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </Select>
        </Field>
        <Field label="Control ISO/IEC 27001:2022" htmlFor="pp-ctrl"><ControlSelect id="pp-ctrl" value={f.control_id} onChange={(v) => set('control_id', v)} /></Field>
        <Field label="Guía para el auditor" htmlFor="pp-guia" className="sm:col-span-2" hint="Qué evidencia solicitar o cómo verificar.">
          <Textarea id="pp-guia" rows={2} value={f.guia} onChange={(e) => set('guia', e.target.value)} />
        </Field>
        <Field label="Título del hallazgo sugerido" htmlFor="pp-hall"><Input id="pp-hall" value={f.hallazgo_titulo} onChange={(e) => set('hallazgo_titulo', e.target.value)} /></Field>
        <Field label="Recomendación sugerida" htmlFor="pp-rec"><Input id="pp-rec" value={f.recomendacion} onChange={(e) => set('recomendacion', e.target.value)} /></Field>
        <Field label="Amenaza" htmlFor="pp-am"><Input id="pp-am" value={f.amenaza} onChange={(e) => set('amenaza', e.target.value)} /></Field>
        <Field label="Vulnerabilidad" htmlFor="pp-vul"><Input id="pp-vul" value={f.vulnerabilidad} onChange={(e) => set('vulnerabilidad', e.target.value)} /></Field>
        <div className="sm:col-span-2">
          <p className="mb-2 text-xs font-medium text-slate-700">Riesgo sugerido si «No cumple» (el auditor podrá ajustarlo)</p>
          <SelectorPI probabilidad={pi.probabilidad} impacto={pi.impacto} onChange={setPi} />
        </div>
      </div>
    </Dialog>
  )
}
