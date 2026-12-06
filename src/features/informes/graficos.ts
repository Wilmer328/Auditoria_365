import { COLOR_RIESGO, NIVEL_RIESGO, NIVELES_RIESGO, type NivelRiesgo } from '@/lib/labels'
import type { Informe } from './modelo'

/**
 * Gráficos del informe dibujados en canvas y exportados como PNG.
 * La misma imagen se inserta en el PDF y en el Word.
 */
export interface Grafico {
  dataUrl: string
  ancho: number // px lógicos (para calcular proporción)
  alto: number
}

const ESCALA = 2
const TEXTO = '#334155'
const SUAVE = '#64748b'
const GRID = '#e3e7ee'
const SERIE = '#2563eb'
const FUENTE = '"Segoe UI", Arial, sans-serif'

function lienzo(ancho: number, alto: number) {
  const c = document.createElement('canvas')
  c.width = ancho * ESCALA
  c.height = alto * ESCALA
  const ctx = c.getContext('2d')!
  ctx.scale(ESCALA, ESCALA)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, ancho, alto)
  ctx.textBaseline = 'middle'
  return { c, ctx }
}

function barraRedondeada(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, horizontal: boolean) {
  if (w <= 0 || h <= 0) return
  r = Math.min(r, horizontal ? h / 2 : w / 2, horizontal ? w : h)
  ctx.beginPath()
  if (horizontal) {
    ctx.moveTo(x, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r)
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x, y + h)
  } else {
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y)
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h)
  }
  ctx.closePath()
  ctx.fill()
}

/** Cumplimiento por categoría: barras horizontales 0–100 % con el valor siempre visible. */
export function graficoCumplimiento(cats: Informe['cumplimiento']['porCategoria']): Grafico {
  const ancho = 800
  const fila = 34
  const arriba = 16
  const abajo = 30
  const izq = 260
  const der = 90
  const alto = arriba + abajo + fila * Math.max(cats.length, 1)
  const { c, ctx } = lienzo(ancho, alto)
  const plot = ancho - izq - der

  // Rejilla y eje
  ctx.font = `12px ${FUENTE}`
  ctx.textAlign = 'center'
  for (const v of [0, 25, 50, 75, 100]) {
    const x = izq + (plot * v) / 100
    ctx.strokeStyle = GRID
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(x, arriba - 4); ctx.lineTo(x, alto - abajo + 2); ctx.stroke()
    ctx.fillStyle = SUAVE
    ctx.fillText(`${v}%`, x, alto - abajo / 2 + 2)
  }

  cats.forEach((cat, i) => {
    const y = arriba + i * fila
    ctx.textAlign = 'right'
    ctx.fillStyle = TEXTO
    ctx.font = `13px ${FUENTE}`
    const etiqueta = cat.categoria.length > 36 ? cat.categoria.slice(0, 35) + '…' : cat.categoria
    ctx.fillText(etiqueta, izq - 10, y + fila / 2)
    ctx.fillStyle = '#f1f5f9'
    ctx.fillRect(izq, y + 8, plot, fila - 16)
    if (cat.pct !== null && cat.pct > 0) {
      ctx.fillStyle = SERIE
      barraRedondeada(ctx, izq, y + 8, (plot * cat.pct) / 100, fila - 16, 4, true)
    }
    ctx.textAlign = 'left'
    ctx.font = cat.pct === null ? `12px ${FUENTE}` : `bold 13px ${FUENTE}`
    ctx.fillStyle = cat.pct === null ? '#94a3b8' : TEXTO
    ctx.fillText(cat.pct === null ? 'Sin evaluar' : `${cat.pct}%`, izq + plot + 10, y + fila / 2)
  })
  return { dataUrl: c.toDataURL('image/png'), ancho, alto }
}

/** Distribución de riesgos por nivel: barras verticales con colores de estado + etiqueta de texto. */
export function graficoRiesgos(porNivel: Record<NivelRiesgo, number>): Grafico {
  const ancho = 800
  const alto = 300
  const arriba = 30
  const abajo = 40
  const izq = 50
  const { c, ctx } = lienzo(ancho, alto)
  const niveles = [...NIVELES_RIESGO]
  const max = Math.max(1, ...niveles.map((n) => porNivel[n]))
  const tope = Math.max(4, Math.ceil(max))
  const plotH = alto - arriba - abajo
  const plotW = ancho - izq - 20
  const banda = plotW / niveles.length
  const barra = Math.min(90, banda * 0.5)

  ctx.font = `12px ${FUENTE}`
  for (let v = 0; v <= tope; v += Math.ceil(tope / 4)) {
    const y = arriba + plotH - (plotH * v) / tope
    ctx.strokeStyle = GRID
    ctx.beginPath(); ctx.moveTo(izq, y); ctx.lineTo(ancho - 20, y); ctx.stroke()
    ctx.fillStyle = SUAVE
    ctx.textAlign = 'right'
    ctx.fillText(String(v), izq - 8, y)
  }
  niveles.forEach((n, i) => {
    const x = izq + banda * i + (banda - barra) / 2
    const h = (plotH * porNivel[n]) / tope
    ctx.fillStyle = COLOR_RIESGO[n]
    barraRedondeada(ctx, x, arriba + plotH - h, barra, h, 4, false)
    ctx.textAlign = 'center'
    ctx.fillStyle = TEXTO
    ctx.font = `bold 14px ${FUENTE}`
    ctx.fillText(String(porNivel[n]), x + barra / 2, arriba + plotH - h - 12)
    ctx.font = `13px ${FUENTE}`
    ctx.fillText(NIVEL_RIESGO[n], x + barra / 2, alto - abajo / 2)
  })
  ctx.strokeStyle = '#c2c7d0'
  ctx.beginPath(); ctx.moveTo(izq, arriba + plotH); ctx.lineTo(ancho - 20, arriba + plotH); ctx.stroke()
  return { dataUrl: c.toDataURL('image/png'), ancho, alto }
}

export function dataUrlABytes(dataUrl: string) {
  const b64 = dataUrl.split(',')[1]
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}
