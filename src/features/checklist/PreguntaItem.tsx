import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  CheckCircle2,
  CircleDashed,
  CircleSlash,
  FileSearch,
  History,
  Info,
  Loader2,
  Paperclip,
  Plus,
  Trash2,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Textarea, Select } from '@/components/ui/form'
import { abrirArchivo, useVincularPregunta } from '@/features/evidencias/api'
import { EvidenciaDialog } from '@/features/evidencias/EvidenciaDialog'
import { ESTADO_HALLAZGO, FUENTE_DATO, RESPUESTA, type FuenteDato, type ValorRespuesta } from '@/lib/labels'
import { cn, fechaHora, hace } from '@/lib/utils'
import { useEliminarPregunta, useHistorial, useResponder, type PreguntaChecklist } from './api'

const OPCIONES: { valor: ValorRespuesta; icon: LucideIcon; activo: string }[] = [
  { valor: 'cumple', icon: CheckCircle2, activo: 'border-green-600 bg-green-50 text-green-800' },
  { valor: 'no_cumple', icon: XCircle, activo: 'border-red-600 bg-red-50 text-red-800' },
  { valor: 'en_proceso', icon: CircleDashed, activo: 'border-amber-500 bg-amber-50 text-amber-800' },
  { valor: 'no_aplica', icon: CircleSlash, activo: 'border-slate-500 bg-slate-100 text-slate-800' },
]

export function PreguntaItem({ pregunta: p, auditoriaId, editable }: { pregunta: PreguntaChecklist; auditoriaId: string; editable: boolean }) {
  const responder = useResponder(auditoriaId)
  const eliminar = useEliminarPregunta(auditoriaId)
  const { desvincular } = useVincularPregunta(auditoriaId)
  const [obs, setObs] = useState(p.observacion ?? '')
  const [verGuia, setVerGuia] = useState(false)
  const [verHistorial, setVerHistorial] = useState(false)
  const [adjuntar, setAdjuntar] = useState(false)
  useEffect(() => setObs(p.observacion ?? ''), [p.observacion])

  const evidencias = p.evidencia_preguntas.map((e) => e.evidencias).filter((e): e is NonNullable<typeof e> => !!e)
  const hallazgoRaw = p.hallazgos as unknown
  const hallazgo = (Array.isArray(hallazgoRaw) ? hallazgoRaw[0] : hallazgoRaw) as { id: string; codigo: string; estado: keyof typeof ESTADO_HALLAZGO } | null | undefined

  const guardar = (cambios: { respuesta?: ValorRespuesta | null; observacion?: string | null; fuente_dato?: FuenteDato | null }) =>
    responder.mutate({ id: p.id, ...cambios }, { onError: (e) => toast.error('No se pudo guardar', { description: e.message }) })

  const elegir = (v: ValorRespuesta) => {
    if (!editable) return
    const nueva = p.respuesta === v ? null : v // clic de nuevo = quitar respuesta
    const fuente: FuenteDato | null = nueva ? (p.fuente_dato ?? (evidencias.length ? 'comprobado' : 'reportado')) : p.fuente_dato
    guardar({ respuesta: nueva, fuente_dato: fuente })
  }

  const guardarObs = () => {
    const v = obs.trim() || null
    if (v !== (p.observacion ?? null)) guardar({ observacion: v })
  }

  return (
    <li className="px-5 py-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            {p.controles && (
              <span title={p.controles.titulo} className="mt-0.5 shrink-0 rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-blue-800">
                {p.controles.codigo}
              </span>
            )}
            <div className="min-w-0">
              <p className="text-sm leading-relaxed font-medium text-slate-900">{p.texto}</p>
              {p.controles && <p className="text-xs text-blue-800">Control {p.controles.codigo}: {p.controles.titulo}</p>}
            </div>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            {p.guia && (
              <button onClick={() => setVerGuia(!verGuia)} className="inline-flex items-center gap-1 hover:text-slate-800" aria-expanded={verGuia}>
                <Info className="size-3.5" /> Cómo verificar
              </button>
            )}
            <button onClick={() => setVerHistorial(!verHistorial)} className="inline-flex items-center gap-1 hover:text-slate-800" aria-expanded={verHistorial}>
              <History className="size-3.5" /> Historial
            </button>
            {p.respondido_en && (
              <span title={fechaHora(p.respondido_en)}>
                Actualizado {hace(p.respondido_en)}{p.perfiles?.nombre ? ` por ${p.perfiles.nombre}` : ''}
              </span>
            )}
            {editable && (
              <button
                onClick={() => {
                  if (confirm('¿Eliminar esta pregunta del checklist? Se eliminará también su historial de respuestas.'))
                    eliminar.mutate(p.id, { onError: (e) => toast.error(e.message) })
                }}
                className="inline-flex items-center gap-1 hover:text-red-600"
              >
                <Trash2 className="size-3.5" /> Eliminar
              </button>
            )}
          </div>
          {verGuia && p.guia && <p className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">{p.guia}</p>}
          {verHistorial && <HistorialPregunta preguntaId={p.id} />}
        </div>

        {/* Respuesta */}
        <div className="flex shrink-0 flex-wrap gap-1.5 lg:w-[25rem] lg:justify-end" role="radiogroup" aria-label="Respuesta">
          {OPCIONES.map(({ valor, icon: Icon, activo }) => {
            const sel = p.respuesta === valor
            return (
              <button key={valor} role="radio" aria-checked={sel} disabled={!editable} onClick={() => elegir(valor)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors disabled:cursor-default',
                  sel ? activo : 'border-line bg-white text-slate-600 enabled:hover:bg-slate-50',
                  !editable && !sel && 'opacity-50',
                )}>
                <Icon className="size-3.5" aria-hidden /> {RESPUESTA[valor]}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto]">
        <Textarea
          aria-label="Observación"
          rows={obs ? 2 : 1}
          placeholder={editable ? 'Observación del auditor (qué se encontró y cómo se verificó)…' : 'Sin observaciones'}
          value={obs}
          disabled={!editable}
          maxLength={4000}
          onChange={(e) => setObs(e.target.value)}
          onBlur={guardarObs}
          className="text-xs"
        />
        {p.respuesta && (
          <div className="flex items-start gap-2">
            <label className="pt-2 text-xs text-slate-500" htmlFor={`fuente-${p.id}`}>Origen</label>
            <Select id={`fuente-${p.id}`} className="h-8 w-40 text-xs" disabled={!editable}
              value={p.fuente_dato ?? ''} title={p.fuente_dato ? FUENTE_DATO[p.fuente_dato].ayuda : ''}
              onChange={(e) => guardar({ fuente_dato: (e.target.value || null) as FuenteDato | null })}>
              <option value="">— Sin indicar —</option>
              {(Object.keys(FUENTE_DATO) as FuenteDato[]).map((f) => <option key={f} value={f}>{FUENTE_DATO[f].label}</option>)}
            </Select>
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {evidencias.map((e) => (
          <span key={e.id} className="inline-flex items-center gap-1 rounded-md border border-line bg-white py-0.5 pr-1 pl-2 text-xs text-slate-700">
            <Paperclip className="size-3 text-slate-400" aria-hidden />
            {e.archivo_path ? (
              <button className="hover:text-blue-700 hover:underline" title={e.archivo_nombre ?? ''}
                onClick={() => abrirArchivo(e.archivo_path!).catch((err) => toast.error(err.message))}>
                {e.codigo} · {e.titulo}
              </button>
            ) : (
              <span title="Registro sin archivo adjunto">{e.codigo} · {e.titulo}</span>
            )}
            {editable && (
              <button aria-label={`Desvincular ${e.codigo}`} className="rounded p-0.5 text-slate-400 hover:text-red-600"
                onClick={() => desvincular.mutate({ evidenciaId: e.id, preguntaId: p.id }, { onError: (err) => toast.error(err.message) })}>
                <X className="size-3" />
              </button>
            )}
          </span>
        ))}
        {editable && (
          <button onClick={() => setAdjuntar(true)} className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 px-2 py-0.5 text-xs text-slate-600 hover:border-blue-500 hover:text-blue-700">
            <Plus className="size-3" /> Adjuntar evidencia
          </button>
        )}
        {hallazgo && (
          <Badge tone={hallazgo.estado === 'borrador' ? 'yellow' : 'blue'} className="ml-auto" title="Hallazgo generado a partir de esta respuesta">
            <FileSearch aria-hidden /> {hallazgo.codigo} · {ESTADO_HALLAZGO[hallazgo.estado]}
          </Badge>
        )}
        {responder.isPending && <Loader2 className="size-3.5 animate-spin text-slate-400" aria-label="Guardando" />}
      </div>

      {editable && (
        <EvidenciaDialog
          open={adjuntar}
          onOpenChange={setAdjuntar}
          auditoriaId={auditoriaId}
          pregunta={{ id: p.id, texto: p.texto, control_id: p.control_id, evidenciasIds: evidencias.map((e) => e.id) }}
        />
      )}
    </li>
  )
}

function HistorialPregunta({ preguntaId }: { preguntaId: string }) {
  const q = useHistorial(preguntaId)
  if (q.isLoading) return <p className="mt-2 text-xs text-slate-500">Cargando historial…</p>
  if (!q.data?.length) return <p className="mt-2 text-xs text-slate-500">Sin cambios registrados.</p>
  const r = (v: ValorRespuesta | null) => (v ? RESPUESTA[v] : 'Sin respuesta')
  return (
    <ol className="mt-2 grid gap-1.5 border-l-2 border-line pl-3">
      {q.data.map((h) => (
        <li key={h.id} className="text-xs text-slate-600">
          <span className="text-slate-400">{fechaHora(h.fecha)}</span> · <strong className="text-slate-700">{h.perfiles?.nombre ?? 'Sistema'}</strong>
          {h.valor_anterior !== h.valor_nuevo && <> cambió la respuesta de <em>{r(h.valor_anterior)}</em> a <em>{r(h.valor_nuevo)}</em></>}
          {h.observacion_anterior !== h.observacion_nueva && <>{h.valor_anterior !== h.valor_nuevo ? ' y' : ''} editó la observación</>}
        </li>
      ))}
    </ol>
  )
}
