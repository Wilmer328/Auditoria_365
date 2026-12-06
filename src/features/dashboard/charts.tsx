import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { COLOR_RIESGO, ESTADO_AUDITORIA, NIVEL_RIESGO, NIVELES_RIESGO, type EstadoAuditoria } from '@/lib/labels'
import type { Indicadores, NivelOSinClasificar } from '@/lib/engine/indicadores'
import { fecha, pct } from '@/lib/utils'

// Tokens del gráfico (texto neutro; el color solo en las marcas)
const SERIE = '#2563eb'
const SIN_CLASIFICAR = '#94a3b8'
const GRID = '#e7e9ee'
const EJE = '#c2c7d0'
const TEXTO = '#64748b'
const tick = { fill: TEXTO, fontSize: 12 }

interface TipProps {
  active?: boolean
  payload?: readonly { value?: unknown; payload?: unknown }[]
  label?: unknown
  formato?: (v: number) => string
}

function Tip({ active, payload, label, formato }: TipProps) {
  if (!active || !payload?.length) return null
  const p = payload[0]
  return (
    <div className="rounded-md border border-line bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-slate-900">{(p.payload as { tooltip?: string }).tooltip ?? String(label ?? '')}</p>
      <p className="mt-0.5 text-slate-600 tabular-nums">
        {formato ? formato(Number(p.value)) : String(p.value ?? '')}
        {(p.payload as { detalle?: string }).detalle && (
          <span className="text-slate-500"> · {(p.payload as { detalle?: string }).detalle}</span>
        )}
      </p>
    </div>
  )
}

/**
 * Cumplimiento por categoría: barras horizontales (HTML) de un solo tono, 0–100 %.
 * Cada fila muestra siempre su valor en texto, incluido 0 % y "Sin evaluar".
 */
export function CumplimientoPorCategoria({ data }: { data: Indicadores['porCategoria'] }) {
  return (
    <ul className="grid gap-1">
      {data.map((c) => {
        const detalle =
          c.pct === null
            ? `${c.total} pregunta(s) sin evaluar`
            : `${c.cumple} cumple · ${c.no_cumple} no cumple · ${c.en_proceso} en proceso · ${c.no_aplica} no aplica · ${c.sin_responder} sin responder`
        return (
          <li
            key={c.categoria}
            title={`${c.categoria}: ${c.pct === null ? 'sin evaluar' : pct(c.pct)} — ${detalle}`}
            className="grid grid-cols-[minmax(0,11rem)_1fr_4.5rem] items-center gap-3 rounded px-1 py-1.5 hover:bg-slate-50 sm:grid-cols-[minmax(0,13rem)_1fr_5.5rem]"
          >
            <span className="truncate text-xs text-slate-600">{c.categoria}</span>
            <span className="relative h-3.5 rounded-sm bg-slate-100">
              {c.pct !== null && c.pct > 0 && (
                <span className="absolute inset-y-0 left-0 rounded-r bg-blue-600" style={{ width: `${c.pct}%` }} />
              )}
            </span>
            <span className={`text-right text-xs tabular-nums ${c.pct === null ? 'text-slate-400' : 'font-semibold text-slate-800'}`}>
              {c.pct === null ? 'Sin evaluar' : pct(c.pct)}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** Barras por nivel de riesgo. Colores de estado + etiqueta de texto en el eje (nunca solo color). */
export function BarrasPorNivel({
  conteo,
  incluirSinClasificar = false,
  unidad,
}: {
  conteo: Partial<Record<NivelOSinClasificar, number>>
  incluirSinClasificar?: boolean
  unidad: string
}) {
  const niveles: NivelOSinClasificar[] = [...NIVELES_RIESGO, ...(incluirSinClasificar ? (['sin_clasificar'] as const) : [])]
  const filas = niveles.map((n) => ({
    nivel: n === 'sin_clasificar' ? 'Sin clasificar' : NIVEL_RIESGO[n],
    valor: conteo[n] ?? 0,
    color: n === 'sin_clasificar' ? SIN_CLASIFICAR : COLOR_RIESGO[n],
    detalle: unidad,
  }))
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={filas} margin={{ top: 20, right: 8, bottom: 4, left: -16 }} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="nivel" tick={tick} axisLine={{ stroke: EJE }} tickLine={false} interval={0} />
        <YAxis allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
        <Tooltip cursor={{ fill: '#f1f5f9' }} content={(p) => <Tip active={p.active} payload={p.payload} label={p.label} />} />
        <Bar dataKey="valor" radius={[4, 4, 0, 0]} maxBarSize={48}>
          {filas.map((f) => (
            <Cell key={f.nivel} fill={f.color} />
          ))}
          <LabelList dataKey="valor" position="top" fill="#334155" fontSize={12} fontWeight={600} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function EvolucionCumplimiento({ data }: { data: Indicadores['evolucion'] }) {
  const filas = data.map((d) => ({ ...d, tooltip: fecha(d.fecha), etiqueta: fecha(d.fecha, 'dd MMM') }))
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={filas} margin={{ top: 12, right: 16, bottom: 4, left: -16 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="etiqueta" tick={tick} axisLine={{ stroke: EJE }} tickLine={false} />
        <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tick={tick} axisLine={false} tickLine={false} />
        <Tooltip content={(p) => <Tip active={p.active} payload={p.payload} label={p.label} formato={(v) => `${v}% de cumplimiento`} />} cursor={{ stroke: EJE }} />
        <Line
          type="monotone"
          dataKey="pct"
          stroke={SERIE}
          strokeWidth={2}
          dot={{ r: 4, fill: SERIE, stroke: '#fff', strokeWidth: 2 }}
          activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function EstadoAuditorias({ estados }: { estados: Record<EstadoAuditoria, number> }) {
  const filas = (Object.keys(ESTADO_AUDITORIA) as EstadoAuditoria[]).map((e) => ({
    estado: ESTADO_AUDITORIA[e],
    valor: estados[e],
    detalle: 'auditorías',
  }))
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={filas} layout="vertical" margin={{ top: 4, right: 40, bottom: 4, left: 8 }} barCategoryGap={10}>
        <CartesianGrid horizontal={false} stroke={GRID} />
        <XAxis type="number" allowDecimals={false} tick={tick} axisLine={{ stroke: EJE }} tickLine={false} />
        <YAxis type="category" dataKey="estado" width={100} tick={tick} axisLine={{ stroke: EJE }} tickLine={false} />
        <Tooltip cursor={{ fill: '#f1f5f9' }} content={(p) => <Tip active={p.active} payload={p.payload} label={p.label} />} />
        <Bar dataKey="valor" fill="#1c3a66" radius={[0, 4, 4, 0]} maxBarSize={22}>
          <LabelList dataKey="valor" position="right" fill="#334155" fontSize={12} fontWeight={600} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
