import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function fecha(v: string | null | undefined, patron = 'dd/MM/yyyy') {
  if (!v) return '—'
  // Las fechas "YYYY-MM-DD" se interpretan como locales (evita desfase por zona horaria)
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00`) : new Date(v)
  return format(d, patron, { locale: es })
}

export function fechaHora(v: string | null | undefined) {
  return fecha(v, "dd/MM/yyyy HH:mm")
}

export function hace(v: string | null | undefined) {
  if (!v) return '—'
  return formatDistanceToNow(new Date(v), { addSuffix: true, locale: es })
}

export function pct(v: number | null | undefined) {
  return v === null || v === undefined || Number.isNaN(v) ? '—' : `${Number(v).toFixed(1).replace(/\.0$/, '')}%`
}
