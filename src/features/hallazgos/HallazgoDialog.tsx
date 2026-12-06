import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2, Link2, Loader2, Paperclip, Plus, Save, X } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { ControlSelect, EvidenciaDialog } from '@/features/evidencias/EvidenciaDialog'
import { abrirArchivo, useEvidencias } from '@/features/evidencias/api'
import { SelectorPI } from '@/features/riesgos/componentes'
import {
  riesgoDe,
  useCrearHallazgo,
  useGuardarHallazgo,
  useGuardarRiesgo,
  useVincularEvidenciaHallazgo,
  type Hallazgo,
} from '@/features/riesgos/api'
import { ESTADO_HALLAZGO, FUENTE_DATO, type EstadoHallazgo, type FuenteDato } from '@/lib/labels'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  auditoriaId: string
  hallazgo?: Hallazgo | null
  editable: boolean
}

export function HallazgoDialog({ open, onOpenChange, auditoriaId, hallazgo: h, editable }: Props) {
  const crear = useCrearHallazgo(auditoriaId)
  const guardarH = useGuardarHallazgo(auditoriaId)
  const guardarR = useGuardarRiesgo(auditoriaId)
  const { vincular, desvincular } = useVincularEvidenciaHallazgo(auditoriaId)
  const evidencias = useEvidencias(open ? auditoriaId : undefined)
  const riesgo = h ? riesgoDe(h) : null

  const [f, setF] = useState({
    titulo: '', control_id: '', condicion: '', criterio: '', causa: '', efecto: '',
    recomendacion: '', responsable: '', fuente_dato: 'comprobado' as FuenteDato, estado: 'borrador' as EstadoHallazgo,
  })
  const [pi, setPi] = useState({ probabilidad: 3, impacto: 3 })
  const [conRiesgo, setConRiesgo] = useState(true)
  const [evSel, setEvSel] = useState('')
  const [adjuntar, setAdjuntar] = useState(false)

  useEffect(() => {
    if (!open) return
    setF({
      titulo: h?.titulo ?? '', control_id: h?.control_id ?? '', condicion: h?.condicion ?? '', criterio: h?.criterio ?? '',
      causa: h?.causa ?? '', efecto: h?.efecto ?? '', recomendacion: h?.recomendacion ?? '', responsable: h?.responsable ?? '',
      fuente_dato: h?.fuente_dato ?? 'comprobado', estado: h?.estado ?? 'borrador',
    })
    setPi({ probabilidad: riesgo?.probabilidad ?? 3, impacto: riesgo?.impacto ?? 3 })
    setConRiesgo(true)
    setEvSel('')
  }, [open, h?.id, h?.updated_at]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))
  const nulo = (s: string) => s.trim() || null
  const ocupado = crear.isPending || guardarH.isPending || guardarR.isPending

  const guardar = async (validar: boolean) => {
    if (f.titulo.trim().length < 5) return toast.error('El título debe tener al menos 5 caracteres')
    if (validar && !f.condicion.trim()) return toast.error('Para validar, describa la condición (lo que se encontró)')
    if (validar && !f.recomendacion.trim()) return toast.error('Para validar, indique la recomendación')
    const estado: EstadoHallazgo = validar && f.estado === 'borrador' ? 'validado' : f.estado
    const datos = {
      titulo: f.titulo.trim(), control_id: f.control_id || null, condicion: nulo(f.condicion), criterio: nulo(f.criterio),
      causa: nulo(f.causa), efecto: nulo(f.efecto), recomendacion: nulo(f.recomendacion), responsable: nulo(f.responsable),
      fuente_dato: f.fuente_dato, estado,
    }
    try {
      if (h) {
        await guardarH.mutateAsync({ id: h.id, ...datos })
        if (riesgo) {
          const cambios: Parameters<typeof guardarR.mutateAsync>[0] = { id: riesgo.id, ...pi }
          if (estado !== 'borrador' && riesgo.estado === 'pendiente_validacion') cambios.estado = 'validado'
          if (estado === 'borrador' && riesgo.estado !== 'pendiente_validacion') cambios.estado = 'pendiente_validacion'
          await guardarR.mutateAsync(cambios)
        }
        toast.success(validar ? `Hallazgo ${h.codigo} validado` : 'Cambios guardados')
      } else {
        const r = await crear.mutateAsync({
          hallazgo: { ...datos, origen: 'manual' },
          riesgo: conRiesgo
            ? {
                titulo: datos.titulo, ...pi, origen: 'manual',
                estado: estado === 'borrador' ? 'pendiente_validacion' : 'validado',
                descripcion: datos.efecto,
              }
            : undefined,
        })
        toast.success(`Hallazgo ${r.codigo} registrado`)
      }
      onOpenChange(false)
    } catch (e) {
      toast.error('No se pudo guardar', { description: (e as Error).message })
    }
  }

  const vinculadas = (h?.evidencia_hallazgos ?? []).map((e) => e.evidencias).filter((e): e is NonNullable<typeof e> => !!e)
  const disponibles = (evidencias.data ?? []).filter((e) => !vinculadas.some((v) => v.id === e.id))

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
        size="lg"
        title={h ? `${h.codigo} · ${h.origen === 'sugerido' ? 'Hallazgo sugerido' : 'Hallazgo'}` : 'Nuevo hallazgo'}
        description={h?.preguntas?.texto ? `Generado desde la pregunta: ${h.preguntas.texto}` : 'Registre el hallazgo con el formato condición – criterio – causa – efecto.'}
        footer={editable ? (
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button variant="secondary" onClick={() => guardar(false)} disabled={ocupado}><Save /> Guardar</Button>
            {(!h || h.estado === 'borrador') && (
              <Button onClick={() => guardar(true)} disabled={ocupado}>
                {ocupado ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Guardar y validar
              </Button>
            )}
          </>
        ) : <Button variant="secondary" onClick={() => onOpenChange(false)}>Cerrar</Button>}
      >
        <fieldset disabled={!editable} className="grid gap-4">
          {h?.estado === 'borrador' && (
            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Este hallazgo fue <strong>sugerido automáticamente</strong>. Revise la redacción, complete causa y efecto, ajuste el nivel de riesgo y valídelo.
              Solo los hallazgos validados se incluyen en el informe.
            </p>
          )}
          <Field label="Título" htmlFor="h-tit" required>
            <Input id="h-tit" value={f.titulo} maxLength={200} onChange={(e) => set('titulo', e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Control ISO/IEC 27001:2022" htmlFor="h-ctrl">
              <ControlSelect id="h-ctrl" value={f.control_id} onChange={(v) => set('control_id', v)} />
            </Field>
            <Field label="Responsable de atenderlo" htmlFor="h-resp" hint="Persona o área de la organización auditada.">
              <Input id="h-resp" value={f.responsable} maxLength={150} onChange={(e) => set('responsable', e.target.value)} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Condición (lo que se encontró)" htmlFor="h-cond"><Textarea id="h-cond" rows={3} value={f.condicion} onChange={(e) => set('condicion', e.target.value)} /></Field>
            <Field label="Criterio (lo que debería ser)" htmlFor="h-crit"><Textarea id="h-crit" rows={3} value={f.criterio} onChange={(e) => set('criterio', e.target.value)} /></Field>
            <Field label="Causa" htmlFor="h-causa"><Textarea id="h-causa" rows={2} value={f.causa} onChange={(e) => set('causa', e.target.value)} /></Field>
            <Field label="Efecto / impacto potencial" htmlFor="h-efecto"><Textarea id="h-efecto" rows={2} value={f.efecto} onChange={(e) => set('efecto', e.target.value)} /></Field>
          </div>
          <Field label="Recomendación" htmlFor="h-rec"><Textarea id="h-rec" rows={2} value={f.recomendacion} onChange={(e) => set('recomendacion', e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Origen del dato" htmlFor="h-fuente" hint={FUENTE_DATO[f.fuente_dato].ayuda}>
              <Select id="h-fuente" value={f.fuente_dato} onChange={(e) => set('fuente_dato', e.target.value as FuenteDato)}>
                {(Object.keys(FUENTE_DATO) as FuenteDato[]).map((x) => <option key={x} value={x}>{FUENTE_DATO[x].label}</option>)}
              </Select>
            </Field>
            {h && (
              <Field label="Estado" htmlFor="h-estado">
                <Select id="h-estado" value={f.estado} onChange={(e) => set('estado', e.target.value as EstadoHallazgo)}>
                  {(Object.keys(ESTADO_HALLAZGO) as EstadoHallazgo[]).map((x) => <option key={x} value={x}>{ESTADO_HALLAZGO[x]}</option>)}
                </Select>
              </Field>
            )}
          </div>

          <section className="rounded-md border border-line p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Nivel de riesgo {riesgo && <span className="font-normal text-slate-500">· {riesgo.codigo}</span>}</h3>
              {!h && (
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input type="checkbox" checked={conRiesgo} onChange={(e) => setConRiesgo(e.target.checked)} className="accent-blue-600" />
                  Registrar riesgo asociado
                </label>
              )}
            </div>
            {(riesgo || (!h && conRiesgo)) ? (
              <SelectorPI {...pi} onChange={setPi} disabled={!editable}
                sugerida={riesgo ? { probabilidad: riesgo.prob_sugerida, impacto: riesgo.imp_sugerido } : undefined} />
            ) : (
              <p className="text-xs text-slate-500">Este hallazgo no tiene un riesgo asociado.</p>
            )}
          </section>

          {h && (
            <section className="rounded-md border border-line p-4">
              <h3 className="mb-2 text-sm font-semibold text-slate-900">Evidencias que lo respaldan</h3>
              <div className="flex flex-wrap gap-1.5">
                {vinculadas.length === 0 && <p className="text-xs text-amber-700">Sin evidencias vinculadas.</p>}
                {vinculadas.map((e) => (
                  <span key={e.id} className="inline-flex items-center gap-1 rounded-md border border-line py-0.5 pr-1 pl-2 text-xs">
                    <Paperclip className="size-3 text-slate-400" />
                    {e.archivo_path ? (
                      <button type="button" className="hover:underline" onClick={() => abrirArchivo(e.archivo_path!).catch((x) => toast.error(x.message))}>{e.codigo} · {e.titulo}</button>
                    ) : <span>{e.codigo} · {e.titulo}</span>}
                    {editable && (
                      <button type="button" aria-label={`Desvincular ${e.codigo}`} className="p-0.5 text-slate-400 hover:text-red-600"
                        onClick={() => desvincular.mutate({ evidenciaId: e.id, hallazgoId: h.id }, { onError: (x) => toast.error(x.message) })}>
                        <X className="size-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
              {editable && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <Select aria-label="Evidencia existente" value={evSel} onChange={(e) => setEvSel(e.target.value)} className="flex-1">
                    <option value="">Vincular evidencia existente…</option>
                    {disponibles.map((e) => <option key={e.id} value={e.id}>{e.codigo} · {e.titulo}</option>)}
                  </Select>
                  <Button type="button" variant="secondary" disabled={!evSel}
                    onClick={() => vincular.mutate({ evidenciaId: evSel, hallazgoId: h.id }, { onSuccess: () => setEvSel(''), onError: (x) => toast.error(x.message) })}>
                    <Link2 /> Vincular
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => setAdjuntar(true)}><Plus /> Nueva</Button>
                </div>
              )}
            </section>
          )}
          {h?.validador && (
            <p className="text-xs text-slate-500">Validado por {h.validador.nombre}{h.validado_en ? ` el ${new Date(h.validado_en).toLocaleString('es-HN')}` : ''}.</p>
          )}
        </fieldset>
      </Dialog>
      {h && editable && (
        <EvidenciaDialog open={adjuntar} onOpenChange={setAdjuntar} auditoriaId={auditoriaId}
          hallazgo={{ id: h.id, titulo: h.titulo, control_id: h.control_id }} />
      )}
    </>
  )
}
