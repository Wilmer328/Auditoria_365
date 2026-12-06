import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Info, Loader2, Save } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { CRITICIDAD, FUENTE_DATO, TIPO_ACTIVO, type FuenteDato, type NivelCriticidad, type TipoActivo } from '@/lib/labels'
import { useGuardarActivo, type Activo } from './api'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  auditoriaId: string
  activo?: Activo | null
  editable: boolean
  esDemo: boolean
}

const VACIO = {
  tipo: 'computadora' as TipoActivo, nombre: '', descripcion: '', cantidad: '', ubicacion: '', funcion: '', responsable: '',
  criticidad: '' as NivelCriticidad | '', caracterizado: false, fuente_dato: 'reportado' as FuenteDato,
}

export function ActivoDialog({ open, onOpenChange, auditoriaId, activo: a, editable, esDemo }: Props) {
  const guardar = useGuardarActivo(auditoriaId)
  const [f, setF] = useState(VACIO)

  useEffect(() => {
    if (!open) return
    setF(a ? {
      tipo: a.tipo, nombre: a.nombre, descripcion: a.descripcion ?? '', cantidad: a.cantidad?.toString() ?? '',
      ubicacion: a.ubicacion ?? '', funcion: a.funcion ?? '', responsable: a.responsable ?? '',
      criticidad: a.criticidad ?? '', caracterizado: a.caracterizado, fuente_dato: a.fuente_dato,
    } : { ...VACIO, fuente_dato: esDemo ? 'demostracion' : 'reportado' })
  }, [open, a?.id, a?.updated_at]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))
  const nulo = (s: string) => s.trim() || null

  const enviar = async () => {
    if (f.nombre.trim().length < 2) return toast.error('Indique el nombre del activo')
    const cantidad = f.cantidad.trim() === '' ? null : Number(f.cantidad)
    if (cantidad !== null && (!Number.isInteger(cantidad) || cantidad < 0)) return toast.error('La cantidad debe ser un número entero positivo')
    if (f.caracterizado && !f.funcion.trim()) return toast.error('Para marcarlo como caracterizado, registre su función verificada')
    try {
      await guardar.mutateAsync({
        id: a?.id, tipo: f.tipo, nombre: f.nombre.trim(), descripcion: nulo(f.descripcion), cantidad,
        ubicacion: nulo(f.ubicacion), funcion: nulo(f.funcion), responsable: nulo(f.responsable),
        criticidad: f.criticidad || null, caracterizado: f.caracterizado, fuente_dato: f.fuente_dato,
      })
      toast.success(a ? 'Activo actualizado' : 'Activo registrado')
      onOpenChange(false)
    } catch (e) {
      toast.error('No se pudo guardar', { description: (e as Error).message })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg"
      title={a ? a.nombre : 'Nuevo activo'}
      description="Registre solo lo identificado. Lo que no se ha verificado queda como pendiente de caracterización."
      footer={editable ? (
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={enviar} disabled={guardar.isPending}>{guardar.isPending ? <Loader2 className="animate-spin" /> : <Save />} Guardar</Button>
        </>
      ) : <Button variant="secondary" onClick={() => onOpenChange(false)}>Cerrar</Button>}
    >
      <fieldset disabled={!editable} className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo" htmlFor="a-tipo" required>
          <Select id="a-tipo" value={f.tipo} onChange={(e) => set('tipo', e.target.value as TipoActivo)}>
            {Object.entries(TIPO_ACTIVO).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Field label="Nombre" htmlFor="a-nombre" required>
          <Input id="a-nombre" value={f.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder="Ej.: Servidor local" />
        </Field>
        <Field label="Descripción" htmlFor="a-desc" className="sm:col-span-2">
          <Textarea id="a-desc" rows={2} value={f.descripcion} onChange={(e) => set('descripcion', e.target.value)} />
        </Field>
        <Field label="Cantidad" htmlFor="a-cant" hint="Déjelo vacío si no se ha inventariado.">
          <Input id="a-cant" inputMode="numeric" value={f.cantidad} onChange={(e) => set('cantidad', e.target.value)} />
        </Field>
        <Field label="Ubicación" htmlFor="a-ubic">
          <Input id="a-ubic" value={f.ubicacion} onChange={(e) => set('ubicacion', e.target.value)} />
        </Field>
        <Field label="Función" htmlFor="a-func" className="sm:col-span-2"
          hint="Anote la función confirmada (entrevista, revisión o configuración). No la suponga.">
          <Input id="a-func" value={f.funcion} onChange={(e) => set('funcion', e.target.value)} placeholder="Pendiente de caracterización" />
        </Field>
        <Field label="Responsable" htmlFor="a-resp">
          <Input id="a-resp" value={f.responsable} onChange={(e) => set('responsable', e.target.value)} />
        </Field>
        <Field label="Criticidad (criterio del auditor)" htmlFor="a-crit">
          <Select id="a-crit" value={f.criticidad} onChange={(e) => set('criticidad', e.target.value as NivelCriticidad | '')}>
            <option value="">Sin evaluar</option>
            {Object.entries(CRITICIDAD).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Field label="Origen del dato" htmlFor="a-fuente" hint={FUENTE_DATO[f.fuente_dato].ayuda}>
          <Select id="a-fuente" value={f.fuente_dato} onChange={(e) => set('fuente_dato', e.target.value as FuenteDato)}>
            {Object.entries(FUENTE_DATO).map(([v, x]) => <option key={v} value={v}>{x.label}</option>)}
          </Select>
        </Field>
        <label className="flex items-start gap-2 self-end rounded-md border border-line p-3 text-sm">
          <input type="checkbox" className="mt-0.5 accent-blue-600" checked={f.caracterizado} onChange={(e) => set('caracterizado', e.target.checked)} />
          <span>
            <span className="font-medium text-slate-800">Caracterizado</span>
            <span className="block text-xs text-slate-500">Su función y configuración fueron identificadas por el auditor.</span>
          </span>
        </label>
        {f.fuente_dato === 'comprobado' && (
          <p className="flex gap-2 rounded-md bg-blue-50 p-3 text-xs text-blue-900 sm:col-span-2">
            <Info className="size-4 shrink-0" /> "Comprobado" significa que hay evidencia. Regístrela en Evidencias para sustentarlo.
          </p>
        )}
      </fieldset>
    </Dialog>
  )
}
