import { Sparkles } from 'lucide-react'
import { Field, Select } from '@/components/ui/form'
import { RiskBadge } from '@/components/shared'
import { ESCALA_IMPACTO, ESCALA_PROBABILIDAD, evaluarRiesgo, nivelDesdePuntaje } from '@/lib/engine/riesgo'
import { COLOR_RIESGO, NIVEL_RIESGO, NIVELES_RIESGO } from '@/lib/labels'
import { cn } from '@/lib/utils'

/** Fondo suave por nivel (el texto siempre es oscuro para mantener contraste). */
const FONDO: Record<string, string> = {
  bajo: 'rgba(10,172,35,0.16)',
  medio: 'rgba(251,179,21,0.24)',
  alto: 'rgba(241,138,89,0.28)',
  critico: 'rgba(220,60,61,0.26)',
}

/**
 * Matriz de calor 5×5 (impacto en X, probabilidad en Y).
 * Cada celda muestra la cantidad de riesgos; un clic filtra por esa celda.
 */
export function MatrizRiesgos({
  riesgos,
  seleccion,
  onSelect,
  compacta = false,
}: {
  riesgos: { probabilidad: number; impacto: number }[]
  seleccion?: { p: number; i: number } | null
  onSelect?: (c: { p: number; i: number } | null) => void
  compacta?: boolean
}) {
  const conteo = new Map<string, number>()
  for (const r of riesgos) conteo.set(`${r.probabilidad}-${r.impacto}`, (conteo.get(`${r.probabilidad}-${r.impacto}`) ?? 0) + 1)

  return (
    <div>
      <div className="flex">
        <div className="flex w-6 items-center justify-center">
          <span className="-rotate-90 text-xs font-medium whitespace-nowrap text-slate-500">Probabilidad</span>
        </div>
        <div className="flex-1">
          <div className="grid grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-1">
            {[5, 4, 3, 2, 1].map((p) => (
              <Fila key={p} p={p} conteo={conteo} seleccion={seleccion} onSelect={onSelect} compacta={compacta} />
            ))}
            <span />
            {ESCALA_IMPACTO.map((x) => (
              <span key={x.valor} className="pt-1 text-center text-[11px] leading-tight text-slate-500" title={x.ayuda}>
                {x.valor}
                {!compacta && <span className="block truncate">{x.label}</span>}
              </span>
            ))}
          </div>
          <p className="mt-1 text-center text-xs font-medium text-slate-500">Impacto</p>
        </div>
      </div>
      <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-600">
        {[...NIVELES_RIESGO].reverse().map((n) => (
          <li key={n} className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm" style={{ background: COLOR_RIESGO[n] }} aria-hidden />
            {NIVEL_RIESGO[n]} ({n === 'bajo' ? '1–4' : n === 'medio' ? '5–9' : n === 'alto' ? '10–15' : '16–25'})
          </li>
        ))}
      </ul>
    </div>
  )
}

function Fila({ p, conteo, seleccion, onSelect, compacta }: {
  p: number
  conteo: Map<string, number>
  seleccion?: { p: number; i: number } | null
  onSelect?: (c: { p: number; i: number } | null) => void
  compacta: boolean
}) {
  const etiqueta = ESCALA_PROBABILIDAD.find((x) => x.valor === p)!
  return (
    <>
      <span className="flex items-center justify-end pr-1 text-right text-[11px] leading-tight text-slate-500" title={etiqueta.ayuda}>
        {!compacta && <span className="mr-1 hidden sm:inline">{etiqueta.label}</span>}
        {p}
      </span>
      {[1, 2, 3, 4, 5].map((i) => {
        const n = conteo.get(`${p}-${i}`) ?? 0
        const nivel = nivelDesdePuntaje(p * i)
        const sel = seleccion?.p === p && seleccion?.i === i
        return (
          <button
            key={i}
            type="button"
            disabled={!onSelect || n === 0}
            onClick={() => onSelect?.(sel ? null : { p, i })}
            title={`Probabilidad ${p} × Impacto ${i} = ${p * i} (${NIVEL_RIESGO[nivel]}) · ${n} riesgo(s)`}
            className={cn(
              'relative flex items-center justify-center rounded text-sm font-semibold text-slate-900 transition-shadow',
              compacta ? 'h-8' : 'h-12',
              n > 0 && onSelect && 'cursor-pointer hover:ring-2 hover:ring-navy-700',
              sel && 'ring-2 ring-navy-900',
            )}
            style={{ background: FONDO[nivel] }}
          >
            {n > 0 ? (
              <span className="grid size-7 place-items-center rounded-full bg-white text-xs shadow-sm tabular-nums">{n}</span>
            ) : (
              <span className="text-[10px] font-normal text-slate-500/70">{p * i}</span>
            )}
          </button>
        )
      })}
    </>
  )
}

/** Selectores de probabilidad e impacto con el nivel resultante y la sugerencia del sistema. */
export function SelectorPI({
  probabilidad,
  impacto,
  onChange,
  sugerida,
  disabled,
}: {
  probabilidad: number
  impacto: number
  onChange: (v: { probabilidad: number; impacto: number }) => void
  sugerida?: { probabilidad: number | null; impacto: number | null }
  disabled?: boolean
}) {
  const r = evaluarRiesgo(probabilidad, impacto)
  const sp = sugerida?.probabilidad
  const si = sugerida?.impacto
  const s = sp && si ? evaluarRiesgo(sp, si) : null
  const modificado = s && (sp !== probabilidad || si !== impacto)
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Probabilidad" htmlFor="pi-p">
          <Select id="pi-p" disabled={disabled} value={probabilidad} onChange={(e) => onChange({ probabilidad: Number(e.target.value), impacto })}>
            {ESCALA_PROBABILIDAD.map((x) => <option key={x.valor} value={x.valor}>{x.valor} · {x.label}</option>)}
          </Select>
        </Field>
        <Field label="Impacto" htmlFor="pi-i">
          <Select id="pi-i" disabled={disabled} value={impacto} onChange={(e) => onChange({ probabilidad, impacto: Number(e.target.value) })}>
            {ESCALA_IMPACTO.map((x) => <option key={x.valor} value={x.valor}>{x.valor} · {x.label}</option>)}
          </Select>
        </Field>
        <div className="pb-1.5">
          <RiskBadge nivel={r.nivel} puntaje={r.puntaje} />
        </div>
      </div>
      {s && (
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
          <Sparkles className="size-3.5 text-blue-600" aria-hidden />
          Sugerido por el sistema: P{sp} × I{si} = {s.puntaje} <RiskBadge nivel={s.nivel} />
          {modificado ? (
            <span className="text-amber-700">· El auditor modificó la clasificación.</span>
          ) : (
            <span>· Se mantiene la sugerencia.</span>
          )}
          {modificado && !disabled && (
            <button type="button" className="text-blue-600 hover:underline" onClick={() => onChange({ probabilidad: sp!, impacto: si! })}>
              Restaurar
            </button>
          )}
        </p>
      )}
    </div>
  )
}
