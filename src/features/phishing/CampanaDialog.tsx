import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Loader2, Save } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { FUENTE_DATO, type FuenteDato } from '@/lib/labels'
import { useGuardarCampana, type Campana } from './api'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  auditoriaId: string
  campana?: Campana | null
  editable: boolean
  esDemo: boolean
}

const hoy = () => new Date().toISOString().slice(0, 10)

export function CampanaDialog({ open, onOpenChange, auditoriaId, campana: c, editable, esDemo }: Props) {
  const guardar = useGuardarCampana(auditoriaId)
  const vacio = {
    nombre: '', fecha: hoy(), plataforma: '', participantes: '', enviados: '', clics: '', reportados: '', resultados: '',
    referencia_autorizacion: '', fuente_dato: (esDemo ? 'demostracion' : 'reportado') as FuenteDato,
  }
  const [f, setF] = useState(vacio)

  useEffect(() => {
    if (!open) return
    setF(c ? {
      nombre: c.nombre, fecha: c.fecha, plataforma: c.plataforma ?? '', participantes: String(c.participantes), enviados: String(c.enviados),
      clics: String(c.clics), reportados: String(c.reportados), resultados: c.resultados ?? '',
      referencia_autorizacion: c.referencia_autorizacion ?? '', fuente_dato: c.fuente_dato,
    } : vacio)
  }, [open, c?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))

  const enviar = async () => {
    const n = (s: string) => (s.trim() === '' ? 0 : Number(s))
    const [participantes, enviados, clics, reportados] = [f.participantes, f.enviados, f.clics, f.reportados].map(n)
    if (f.nombre.trim().length < 3) return toast.error('Indique el nombre de la campaña')
    if (![participantes, enviados, clics, reportados].every((x) => Number.isInteger(x) && x >= 0)) return toast.error('Las cifras deben ser números enteros positivos')
    if (participantes && enviados > participantes) return toast.error('Los correos enviados no pueden superar a los participantes')
    if (clics > enviados || reportados > enviados) return toast.error('Clics y reportes no pueden superar los correos enviados')
    if (f.fuente_dato !== 'demostracion' && !f.referencia_autorizacion.trim())
      return toast.error('Registre la autorización de la campaña', { description: 'Una simulación de phishing real requiere autorización formal de la organización.' })
    try {
      await guardar.mutateAsync({
        id: c?.id, nombre: f.nombre.trim(), fecha: f.fecha, plataforma: f.plataforma.trim() || null,
        participantes, enviados, clics, reportados, resultados: f.resultados.trim() || null,
        referencia_autorizacion: f.referencia_autorizacion.trim() || null, fuente_dato: f.fuente_dato,
      })
      toast.success(c ? 'Campaña actualizada' : 'Campaña registrada')
      onOpenChange(false)
    } catch (e) {
      toast.error('No se pudo guardar', { description: (e as Error).message })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg"
      title={c ? c.nombre : 'Registrar campaña'}
      description="Registre los resultados de una campaña ejecutada con una herramienta autorizada. AutoAudit 365 no envía correos."
      footer={editable ? (
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={enviar} disabled={guardar.isPending}>{guardar.isPending ? <Loader2 className="animate-spin" /> : <Save />} Guardar</Button>
        </>
      ) : <Button variant="secondary" onClick={() => onOpenChange(false)}>Cerrar</Button>}
    >
      <fieldset disabled={!editable} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre de la campaña" htmlFor="c-nombre" required className="sm:col-span-2">
          <Input id="c-nombre" value={f.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder="Ej.: Concienciación T1 — personal administrativo" />
        </Field>
        <Field label="Fecha" htmlFor="c-fecha" required>
          <Input id="c-fecha" type="date" value={f.fecha} onChange={(e) => set('fecha', e.target.value)} />
        </Field>
        <Field label="Plataforma utilizada" htmlFor="c-plat" hint="Herramienta con la que se ejecutó la campaña.">
          <Input id="c-plat" value={f.plataforma} onChange={(e) => set('plataforma', e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-4 sm:col-span-2 sm:grid-cols-4">
          <Field label="Participantes" htmlFor="c-part"><Input id="c-part" inputMode="numeric" value={f.participantes} onChange={(e) => set('participantes', e.target.value)} /></Field>
          <Field label="Correos enviados" htmlFor="c-env"><Input id="c-env" inputMode="numeric" value={f.enviados} onChange={(e) => set('enviados', e.target.value)} /></Field>
          <Field label="Clics" htmlFor="c-clics"><Input id="c-clics" inputMode="numeric" value={f.clics} onChange={(e) => set('clics', e.target.value)} /></Field>
          <Field label="Reportados" htmlFor="c-rep"><Input id="c-rep" inputMode="numeric" value={f.reportados} onChange={(e) => set('reportados', e.target.value)} /></Field>
        </div>
        <Field label="Resultados y observaciones" htmlFor="c-res" className="sm:col-span-2">
          <Textarea id="c-res" rows={3} value={f.resultados} onChange={(e) => set('resultados', e.target.value)} />
        </Field>
        <Field label="Referencia de autorización" htmlFor="c-aut" required={f.fuente_dato !== 'demostracion'}
          hint="Documento, acta o correo con el que la organización autorizó la campaña.">
          <Input id="c-aut" value={f.referencia_autorizacion} onChange={(e) => set('referencia_autorizacion', e.target.value)} />
        </Field>
        <Field label="Origen del dato" htmlFor="c-fuente" hint={FUENTE_DATO[f.fuente_dato].ayuda}>
          <Select id="c-fuente" value={f.fuente_dato} onChange={(e) => set('fuente_dato', e.target.value as FuenteDato)}>
            {Object.entries(FUENTE_DATO).map(([v, x]) => <option key={v} value={v}>{x.label}</option>)}
          </Select>
        </Field>
      </fieldset>
    </Dialog>
  )
}
