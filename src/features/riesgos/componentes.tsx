import { Sparkles } from 'lucide-react'
import { Field, Select } from '@/components/ui/form'
import { RiskBadge } from '@/components/shared'
import { ESCALA_IMPACTO, ESCALA_PROBABILIDAD, evaluarRiesgo, nivelDesdePuntaje } from '@/lib/engine/riesgo'
import { NIVEL_RIESGO, NIVELES_RIESGO } from '@/lib/labels'
import { codigosCelda, CONTORNO_MATRIZ, fronteras, RAMPA_MATRIZ, RANGO_NIVEL } from '@/lib/matriz'
import { cn } from '@/lib/utils'

/**
 * Matriz 5×5 (impacto en X, probabilidad en Y) con escala de un solo tono y contorno entre zonas de nivel.
 * Cada celda muestra los códigos de sus riesgos; un clic filtra por esa celda.
 */
export function MatrizRiesgos({
  riesgos,
  seleccion,
  onSelect,
  compacta = false,
}: {
  riesgos: { probabilidad: number; impacto: number; codigo?: string | null }[]
  seleccion?: { p: number; i: number } | null
  onSelect?: (c: { p: number; i: number } | null) => void
  compacta?: boolean
}) {
  const celdas = new Map<string, string[]>()
  for (const r of riesgos) {
    const k = `${r.probabilidad}-${r.impacto}`
    celdas.set(k, [...(celdas.get(k) ?? []), r.codigo ?? '•'])
  }

  return (
    <div>
      <div className="flex">
        <div className="flex w-6 items-center justify-center">
          <span className="-rotate-90 text-xs font-semibold tracking-wide whitespace-nowrap text-slate-600 uppercase">Probabilidad</span>
        </div>
        <div className="flex-1">
          <div className="grid grid-cols-[auto_repeat(5,minmax(0,1fr))]">
            {[5, 4, 3, 2, 1].map((p) => (
              <Fila key={p} p={p} celdas={celdas} seleccion={seleccion} onSelect={onSelect} compacta={compacta} />
            ))}
            <span />
            {ESCALA_IMPACTO.map((x) => (
              <span key={x.valor} className="pt-1.5 text-center text-[11px] leading-tight text-slate-500" title={x.ayuda}>
                <span className="font-semibold text-slate-700">{x.valor}</span>
                {!compacta && <span className="block truncate">{x.label}</span>}
              </span>
            ))}
          </div>
          <p className="mt-1 text-center text-xs font-semibold tracking-wide text-slate-600 uppercase">Impacto</p>
        </div>
      </div>
      <div className="mt-4 flex flex-col items-center gap-1.5">
        <ol className="flex w-full max-w-md overflow-hidden rounded border" style={{ borderColor: CONTORNO_MATRIZ }} aria-label="Escala de niveles">
          {[...NIVELES_RIESGO].reverse().map((n, idx) => (
            <li
              key={n}
              className="flex-1 px-1 py-1 text-center text-[11px] leading-tight text-slate-800"
              style={{ background: RAMPA_MATRIZ[n], borderLeft: idx ? `2px solid ${CONTORNO_MATRIZ}` : undefined }}
            >
              <span className="block font-semibold">{NIVEL_RIESGO[n]}</span>
              <span className="tabular-nums">{RANGO_NIVEL[n]}</span>
            </li>
          ))}
        </ol>
        <p className="text-[11px] text-slate-500">Intensidad según el puntaje P × I · Las líneas gruesas separan los niveles</p>
      </div>
    </div>
  )
}

function Fila({ p, celdas, seleccion, onSelect, compacta }: {
  p: number
  celdas: Map<string, string[]>
  seleccion?: { p: number; i: number } | null
  onSelect?: (c: { p: number; i: number } | null) => void
  compacta: boolean
}) {
  const etiqueta = ESCALA_PROBABILIDAD.find((x) => x.valor === p)!
  const linea = `2px solid ${CONTORNO_MATRIZ}`
  const fina = '1px solid rgba(107,29,42,0.18)'
  return (
    <>
      <span className="flex items-center justify-end pr-2 text-right text-[11px] leading-tight text-slate-500" title={etiqueta.ayuda}>
        {!compacta && <span className="mr-1 hidden sm:inline">{etiqueta.label}</span>}
        <span className="font-semibold text-slate-700">{p}</span>
      </span>
      {[1, 2, 3, 4, 5].map((i) => {
        const codigos = celdas.get(`${p}-${i}`) ?? []
        const n = codigos.length
        const nivel = nivelDesdePuntaje(p * i)
        const sel = seleccion?.p === p && seleccion?.i === i
        const f = fronteras(p, i)
        const { visibles, resto } = codigosCelda(codigos, compacta ? 0 : 3)
        return (
          <button
            key={i}
            type="button"
            disabled={!onSelect || n === 0}
            onClick={() => onSelect?.(sel ? null : { p, i })}
            title={`Probabilidad ${p} × Impacto ${i} = ${p * i} (${NIVEL_RIESGO[nivel]}) · ${n} riesgo(s)${n ? ': ' + codigos.join(', ') : ''}`}
            aria-label={`Probabilidad ${p}, impacto ${i}: ${n} riesgo(s)`}
            className={cn(
              'relative flex flex-wrap content-center items-center justify-center gap-1 px-1 text-slate-900 transition-shadow',
              compacta ? 'h-9' : 'h-16',
              n > 0 && onSelect && 'cursor-pointer hover:shadow-[inset_0_0_0_2px_rgba(30,41,59,0.55)]',
              sel && 'shadow-[inset_0_0_0_3px_#1e293b]',
            )}
            style={{
              background: RAMPA_MATRIZ[nivel],
              borderTop: p === 5 ? fina : f.arriba ? linea : fina,
              borderRight: i === 5 ? fina : f.derecha ? linea : fina,
              borderBottom: p === 1 ? fina : undefined,
              borderLeft: i === 1 ? fina : undefined,
            }}
          >
            <span className="absolute top-0.5 left-1 text-[9px] text-slate-600 tabular-nums">{p * i}</span>
            {n > 0 && (compacta || !visibles.length ? (
              <span className="text-sm font-bold tabular-nums">{n}</span>
            ) : (
              <>
                {visibles.map((c, k) => (
                  <span key={k} className="rounded-sm border border-slate-800/25 bg-white/85 px-1 font-mono text-[10px] leading-4 font-semibold">{c}</span>
                ))}
                {resto > 0 && <span className="text-[10px] font-semibold">+{resto}</span>}
              </>
            ))}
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
