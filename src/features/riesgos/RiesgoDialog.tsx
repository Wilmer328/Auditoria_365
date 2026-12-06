import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { CalendarClock, CheckCircle2, Loader2, Plus, Save, Trash2 } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { Badge } from '@/components/ui/badge'
import { ESTADO_ACCION, ESTADO_RIESGO, TIPO_ACTIVO, TRATAMIENTO, type EstadoAccion, type EstadoRiesgo, type TratamientoRiesgo } from '@/lib/labels'
import { fecha } from '@/lib/utils'
import { estaVencida, useAccionesMutaciones, useActivos, useCrearRiesgo, useGuardarRiesgo, type Riesgo } from './api'
import { SelectorPI } from './componentes'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  auditoriaId: string
  riesgo?: Riesgo | null
  editable: boolean
}

export function RiesgoDialog({ open, onOpenChange, auditoriaId, riesgo: r, editable }: Props) {
  const crear = useCrearRiesgo(auditoriaId)
  const guardar = useGuardarRiesgo(auditoriaId)
  const activos = useActivos(open ? auditoriaId : undefined)
  const [f, setF] = useState({
    titulo: '', descripcion: '', amenaza: '', vulnerabilidad: '', activo_id: '', responsable: '',
    tratamiento: 'mitigar' as TratamientoRiesgo, estado: 'pendiente_validacion' as EstadoRiesgo,
  })
  const [pi, setPi] = useState({ probabilidad: 3, impacto: 3 })

  useEffect(() => {
    if (!open) return
    setF({
      titulo: r?.titulo ?? '', descripcion: r?.descripcion ?? '', amenaza: r?.amenaza ?? '', vulnerabilidad: r?.vulnerabilidad ?? '',
      activo_id: r?.activo_id ?? '', responsable: r?.responsable ?? '', tratamiento: r?.tratamiento ?? 'mitigar',
      estado: r?.estado ?? 'validado',
    })
    setPi({ probabilidad: r?.probabilidad ?? 3, impacto: r?.impacto ?? 3 })
  }, [open, r?.id, r?.updated_at]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))
  const nulo = (s: string) => s.trim() || null

  const enviar = async (validar: boolean) => {
    if (f.titulo.trim().length < 5) return toast.error('El título debe tener al menos 5 caracteres')
    const datos = {
      titulo: f.titulo.trim(), descripcion: nulo(f.descripcion), amenaza: nulo(f.amenaza), vulnerabilidad: nulo(f.vulnerabilidad),
      activo_id: f.activo_id || null, responsable: nulo(f.responsable), tratamiento: f.tratamiento, ...pi,
      estado: (validar && f.estado === 'pendiente_validacion' ? 'validado' : f.estado) as EstadoRiesgo,
    }
    try {
      if (r) {
        await guardar.mutateAsync({ id: r.id, ...datos })
        toast.success(validar ? `Riesgo ${r.codigo} validado` : 'Cambios guardados')
      } else {
        const n = await crear.mutateAsync({ ...datos, origen: 'manual' })
        toast.success(`Riesgo ${n.codigo} registrado`)
      }
      onOpenChange(false)
    } catch (e) {
      toast.error('No se pudo guardar', { description: (e as Error).message })
    }
  }
  const ocupado = crear.isPending || guardar.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg"
      title={r ? `${r.codigo} · ${r.origen === 'sugerido' ? 'Riesgo sugerido' : 'Riesgo'}` : 'Nuevo riesgo'}
      description={r?.hallazgos ? `Asociado al hallazgo ${r.hallazgos.codigo}: ${r.hallazgos.titulo}` : 'Identifique el activo, la amenaza y la vulnerabilidad.'}
      footer={editable ? (
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button variant="secondary" onClick={() => enviar(false)} disabled={ocupado}><Save /> Guardar</Button>
          {r?.estado === 'pendiente_validacion' && (
            <Button onClick={() => enviar(true)} disabled={ocupado}>{ocupado ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Guardar y validar</Button>
          )}
        </>
      ) : <Button variant="secondary" onClick={() => onOpenChange(false)}>Cerrar</Button>}
    >
      <fieldset disabled={!editable} className="grid gap-4">
        <Field label="Riesgo" htmlFor="r-tit" required>
          <Input id="r-tit" value={f.titulo} maxLength={200} onChange={(e) => set('titulo', e.target.value)} />
        </Field>
        <Field label="Descripción" htmlFor="r-desc"><Textarea id="r-desc" rows={2} value={f.descripcion} onChange={(e) => set('descripcion', e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amenaza" htmlFor="r-am"><Input id="r-am" value={f.amenaza} onChange={(e) => set('amenaza', e.target.value)} /></Field>
          <Field label="Vulnerabilidad" htmlFor="r-vu"><Input id="r-vu" value={f.vulnerabilidad} onChange={(e) => set('vulnerabilidad', e.target.value)} /></Field>
          <Field label="Activo afectado" htmlFor="r-act" hint={activos.data?.length ? undefined : 'No hay activos registrados en esta auditoría.'}>
            <Select id="r-act" value={f.activo_id} onChange={(e) => set('activo_id', e.target.value)}>
              <option value="">— Sin especificar —</option>
              {activos.data?.map((a) => <option key={a.id} value={a.id}>{a.nombre} ({TIPO_ACTIVO[a.tipo]})</option>)}
            </Select>
          </Field>
          <Field label="Responsable" htmlFor="r-resp"><Input id="r-resp" value={f.responsable} onChange={(e) => set('responsable', e.target.value)} /></Field>
        </div>
        <section className="rounded-md border border-line p-4">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Evaluación</h3>
          <SelectorPI {...pi} onChange={setPi} disabled={!editable}
            sugerida={r?.prob_sugerida ? { probabilidad: r.prob_sugerida, impacto: r.imp_sugerido } : undefined} />
        </section>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tratamiento" htmlFor="r-trat">
            <Select id="r-trat" value={f.tratamiento} onChange={(e) => set('tratamiento', e.target.value as TratamientoRiesgo)}>
              {(Object.keys(TRATAMIENTO) as TratamientoRiesgo[]).map((t) => <option key={t} value={t}>{TRATAMIENTO[t]}</option>)}
            </Select>
          </Field>
          <Field label="Estado" htmlFor="r-est">
            <Select id="r-est" value={f.estado} onChange={(e) => set('estado', e.target.value as EstadoRiesgo)}>
              {(Object.keys(ESTADO_RIESGO) as EstadoRiesgo[]).map((t) => <option key={t} value={t}>{ESTADO_RIESGO[t]}</option>)}
            </Select>
          </Field>
        </div>
        {r?.validador && <p className="text-xs text-slate-500">Validado por {r.validador.nombre}.</p>}
      </fieldset>
      {r && <AccionesRiesgo riesgo={r} auditoriaId={auditoriaId} editable={editable} />}
    </Dialog>
  )
}

function AccionesRiesgo({ riesgo, auditoriaId, editable }: { riesgo: Riesgo; auditoriaId: string; editable: boolean }) {
  const { crear, eliminar } = useAccionesMutaciones(auditoriaId)
  const [accion, setAccion] = useState('')
  const [resp, setResp] = useState('')
  const [fechaL, setFechaL] = useState('')
  const [estado, setEstado] = useState<EstadoAccion>('pendiente')

  const agregar = () => {
    if (accion.trim().length < 5) return toast.error('Describa la acción (mínimo 5 caracteres)')
    crear.mutate(
      { riesgo_id: riesgo.id, accion: accion.trim(), responsable: resp.trim() || null, fecha_limite: fechaL || null, estado },
      { onSuccess: () => { setAccion(''); setResp(''); setFechaL(''); setEstado('pendiente'); toast.success('Acción agregada') }, onError: (e) => toast.error(e.message) },
    )
  }

  return (
    <section className="mt-5 rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">Plan de tratamiento</h3>
      {riesgo.acciones_tratamiento.length === 0 && <p className="mb-3 text-xs text-slate-500">Sin acciones definidas.</p>}
      <ul className="mb-3 grid gap-2">
        {riesgo.acciones_tratamiento.map((a) => (
          <li key={a.id} className="flex items-start justify-between gap-3 rounded-md bg-slate-50 px-3 py-2 text-sm">
            <div>
              <p className="text-slate-800">{a.accion}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <Badge>{ESTADO_ACCION[a.estado]} · {a.avance}%</Badge>
                {a.responsable && <span>{a.responsable}</span>}
                {a.fecha_limite && (
                  <span className={estaVencida(a) ? 'font-medium text-red-700' : ''}>
                    <CalendarClock className="mr-0.5 inline size-3" />{fecha(a.fecha_limite)}{estaVencida(a) && ' · Vencida'}
                  </span>
                )}
              </p>
            </div>
            {editable && (
              <button aria-label="Eliminar acción" className="rounded p-1 text-slate-400 hover:text-red-600"
                onClick={() => confirm('¿Eliminar esta acción?') && eliminar.mutate(a.id, { onError: (e) => toast.error(e.message) })}>
                <Trash2 className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {editable && (
        <div className="grid gap-2 border-t border-line pt-3">
          <Input aria-label="Acción correctiva" placeholder="Acción correctiva…" value={accion} onChange={(e) => setAccion(e.target.value)} />
          <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
            <Input aria-label="Responsable" placeholder="Responsable" value={resp} onChange={(e) => setResp(e.target.value)} />
            <Input aria-label="Fecha límite" type="date" value={fechaL} onChange={(e) => setFechaL(e.target.value)} />
            <Select aria-label="Estado de la acción" value={estado} onChange={(e) => setEstado(e.target.value as EstadoAccion)}>
              {(Object.keys(ESTADO_ACCION) as EstadoAccion[]).map((s) => <option key={s} value={s}>{ESTADO_ACCION[s]}</option>)}
            </Select>
            <Button onClick={agregar} disabled={crear.isPending}><Plus /> Agregar</Button>
          </div>
        </div>
      )}
    </section>
  )
}
