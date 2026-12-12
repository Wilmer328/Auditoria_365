import { contarRespuestas, porcentajeCumplimiento, type ConteoRespuestas } from '@/lib/engine/cumplimiento'
import { nivelDesdePuntaje } from '@/lib/engine/riesgo'
import {
  ESTADO_AUDITORIA,
  FUENTE_DATO,
  NIVEL_RIESGO,
  NIVELES_RIESGO,
  TIPO_ORGANIZACION,
  type EstadoAccion,
  type EstadoAuditoria,
  type EstadoHallazgo,
  type EstadoRiesgo,
  type FuenteDato,
  type NivelCriticidad,
  type TipoActivo,
  type NivelRiesgo,
  type RolMiembro,
  type TipoOrganizacion,
  type TratamientoRiesgo,
  type ValorRespuesta,
} from '@/lib/labels'

// ---------------------------------------------------------------- Datos de entrada
export interface DatosInforme {
  auditoria: {
    codigo: string; titulo: string; estado: EstadoAuditoria; es_demo: boolean
    objetivos: string | null; alcance: string | null; metodologia: string; areas: string | null
    auditor_responsable: string | null; personal_auditado: string | null
    fecha_inicio: string | null; fecha_fin: string | null
    resumen_ejecutivo: string | null; conclusiones: string | null
    empresa: { nombre: string; tipo_organizacion: TipoOrganizacion; sector: string | null } | null
    planta: string | null
  }
  preguntas: {
    categoria: string; categoriaOrden: number; orden: number; control: string | null; texto: string
    respuesta: ValorRespuesta | null; observacion: string | null; fuente_dato: FuenteDato | null; evidencias: string[]
  }[]
  hallazgos: {
    id: string; codigo: string; numero: number; titulo: string; estado: EstadoHallazgo
    condicion: string | null; criterio: string | null; causa: string | null; efecto: string | null
    recomendacion: string | null; responsable: string | null; fuente_dato: FuenteDato
    control: string | null; evidencias: string[]
  }[]
  riesgos: {
    codigo: string; numero: number; titulo: string; descripcion: string | null; amenaza: string | null; vulnerabilidad: string | null
    activo: string | null; hallazgo_id: string | null; hallazgo: string | null
    probabilidad: number; impacto: number; prob_sugerida: number | null; imp_sugerido: number | null
    tratamiento: TratamientoRiesgo; responsable: string | null; estado: EstadoRiesgo
    acciones: { accion: string; responsable: string | null; fecha_limite: string | null; estado: EstadoAccion; avance: number }[]
  }[]
  evidencias: {
    codigo: string; titulo: string; tipo: string; fecha_obtencion: string; responsable: string | null
    fuente_dato: FuenteDato; archivo_nombre: string | null; vinculos: string[]
  }[]
  activos: {
    nombre: string; tipo: TipoActivo; cantidad: number | null; funcion: string | null; ubicacion: string | null
    criticidad: NivelCriticidad | null; caracterizado: boolean; fuente_dato: FuenteDato
  }[]
  campanas: { nombre: string; fecha: string; enviados: number; clics: number; reportados: number; fuente_dato: FuenteDato }[]
  /** Catálogo de controles (ISO y COBIT); `cobit` = códigos COBIT 2019 asociados a un control ISO. */
  controles: { marco: string; codigo: string; titulo: string; cobit: string[] }[]
  /** Miembros del equipo de la auditoría. */
  equipo: { nombre: string; rol: RolMiembro }[]
  pesoEnProceso: number
  generadoPor: string
  fechaEmision: string
}

export interface OpcionesInforme {
  incluirBorradores: boolean
  incluirAnexoChecklist: boolean
  incluirAnexoEvidencias: boolean
  /** Personal de la organización que firmará; los campos vacíos quedan en blanco para llenar a mano. */
  firmantesEmpresa?: FirmanteEmpresa[]
}

export interface FirmanteEmpresa { nombre: string; cargo: string }
export const FILAS_FIRMA_EMPRESA = 3
const MIN_FILAS_FIRMA_AUDITORES = 3

export interface ControlRef { codigo: string; titulo: string; marco: string }
export interface ControlInforme extends ControlRef { cobit: ControlRef[] }

/** Orden natural de códigos: A.5.2 antes que A.5.10. */
const compararCodigo = (x: string, y: string) => x.localeCompare(y, 'es', { numeric: true })

// ---------------------------------------------------------------- Modelo de salida
export type Informe = ReturnType<typeof construirInforme>

const orden = (n: NivelRiesgo | null) => (n ? NIVELES_RIESGO.indexOf(n) : 9)

export function construirInforme(d: DatosInforme, op: OpcionesInforme) {
  const a = d.auditoria
  const incluidoH = (e: EstadoHallazgo) => op.incluirBorradores || e !== 'borrador'
  const incluidoR = (e: EstadoRiesgo) => op.incluirBorradores || e !== 'pendiente_validacion'

  // Catálogo de controles: cada código del informe se acompaña de su descripción
  const catalogo = new Map(d.controles.map((c) => [c.codigo, c]))
  const control = (codigo: string | null): ControlInforme | null => {
    const c = codigo ? catalogo.get(codigo) : undefined
    if (!c) return codigo ? { codigo, titulo: 'Sin descripción en el catálogo', marco: '', cobit: [] } : null
    return {
      codigo: c.codigo, titulo: c.titulo, marco: c.marco,
      cobit: c.cobit.map((k) => catalogo.get(k)).filter((x): x is NonNullable<typeof x> => !!x)
        .map((x) => ({ codigo: x.codigo, titulo: x.titulo, marco: x.marco })).sort((x, y) => compararCodigo(x.codigo, y.codigo)),
    }
  }

  // Cumplimiento
  const conteo = contarRespuestas(d.preguntas.map((p) => p.respuesta))
  const cumplimiento = porcentajeCumplimiento(conteo, d.pesoEnProceso)
  const cats = new Map<string, { categoria: string; orden: number; resp: (ValorRespuesta | null)[] }>()
  for (const p of d.preguntas) {
    const c = cats.get(p.categoria) ?? { categoria: p.categoria, orden: p.categoriaOrden, resp: [] }
    c.resp.push(p.respuesta)
    cats.set(p.categoria, c)
  }
  const porCategoria = [...cats.values()]
    .sort((x, y) => x.orden - y.orden || x.categoria.localeCompare(y.categoria))
    .map((c) => {
      const k = contarRespuestas(c.resp)
      return { categoria: c.categoria, total: c.resp.length, ...k, pct: porcentajeCumplimiento(k, d.pesoEnProceso) }
    })

  // Riesgos
  const riesgos = d.riesgos
    .filter((r) => incluidoR(r.estado))
    .map((r) => {
      const puntaje = r.probabilidad * r.impacto
      return {
        ...r, puntaje, nivel: nivelDesdePuntaje(puntaje), borrador: r.estado === 'pendiente_validacion',
        nivelSugerido: r.prob_sugerida && r.imp_sugerido ? nivelDesdePuntaje(r.prob_sugerida * r.imp_sugerido) : null,
      }
    })
    .sort((x, y) => y.puntaje - x.puntaje || x.numero - y.numero)
  const activos = riesgos.filter((r) => r.estado !== 'cerrado')
  const matriz: number[][] = Array.from({ length: 5 }, () => Array(5).fill(0)) // [p-1][i-1]
  const matrizCodigos: string[][][] = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => [] as string[]))
  for (const r of activos) {
    matriz[r.probabilidad - 1][r.impacto - 1]++
    matrizCodigos[r.probabilidad - 1][r.impacto - 1].push(r.codigo)
  }
  const riesgosPorNivel = Object.fromEntries(NIVELES_RIESGO.map((n) => [n, activos.filter((r) => r.nivel === n).length])) as Record<NivelRiesgo, number>

  // Hallazgos (nivel tomado de su riesgo asociado, si existe)
  const riesgoPorHallazgo = new Map(d.riesgos.filter((r) => r.hallazgo_id).map((r) => [r.hallazgo_id!, r]))
  const hallazgos = d.hallazgos
    .filter((h) => incluidoH(h.estado))
    .map((h) => {
      const r = riesgoPorHallazgo.get(h.id)
      const puntaje = r ? r.probabilidad * r.impacto : null
      return { ...h, control: control(h.control), riesgo: r?.codigo ?? null, puntaje, nivel: puntaje ? nivelDesdePuntaje(puntaje) : null, borrador: h.estado === 'borrador' }
    })
    .sort((x, y) => orden(x.nivel) - orden(y.nivel) || x.numero - y.numero)

  const recomendaciones = hallazgos
    .filter((h) => h.recomendacion)
    .map((h, i) => ({ n: i + 1, hallazgo: h.codigo, nivel: h.nivel, texto: h.recomendacion!, responsable: h.responsable }))

  const plan = riesgos.flatMap((r) => r.acciones.map((ac) => ({ ...ac, riesgo: r.codigo, nivel: r.nivel })))

  // Advertencias para el auditor (no se imprimen en el informe)
  const hallazgosBorrador = d.hallazgos.filter((h) => h.estado === 'borrador').length
  const riesgosBorrador = d.riesgos.filter((r) => r.estado === 'pendiente_validacion').length
  const advertencias: string[] = []
  if (!op.incluirBorradores && hallazgosBorrador) advertencias.push(`${hallazgosBorrador} hallazgo(s) pendientes de validación no se incluirán.`)
  if (!op.incluirBorradores && riesgosBorrador) advertencias.push(`${riesgosBorrador} riesgo(s) pendientes de validación no se incluirán.`)
  if (conteo.sin_responder) advertencias.push(`${conteo.sin_responder} pregunta(s) del checklist están sin responder.`)
  const sinEvidencia = hallazgos.filter((h) => !h.evidencias.length).length
  if (sinEvidencia) advertencias.push(`${sinEvidencia} hallazgo(s) no tienen evidencias vinculadas.`)
  const sinCaracterizar = d.activos.filter((x) => !x.caracterizado).length
  if (sinCaracterizar) advertencias.push(`${sinCaracterizar} activo(s) siguen pendientes de caracterización (se indicará en el informe).`)
  if (!a.resumen_ejecutivo) advertencias.push('El resumen ejecutivo se generará automáticamente (puede redactarlo en el detalle de la auditoría).')
  if (!a.conclusiones) advertencias.push('Las conclusiones se generarán como borrador automático (puede redactarlas en el detalle de la auditoría).')

  // Controles citados en el informe (checklist y hallazgos) más sus objetivos COBIT asociados
  const citados = new Map<string, ControlRef>()
  for (const c of [...d.preguntas.map((p) => control(p.control)), ...hallazgos.map((h) => h.control)]) {
    if (!c) continue
    citados.set(c.codigo, c)
    for (const k of c.cobit) citados.set(k.codigo, k)
  }
  const esIso = (c: ControlRef) => c.marco.startsWith('ISO')
  const controlesCitados = [...citados.values()].sort((x, y) => Number(esIso(y)) - Number(esIso(x)) || compararCodigo(x.codigo, y.codigo))

  // Firmas: equipo auditor (líder primero) y personal de la organización
  const auditores = d.equipo
    .filter((m) => m.rol !== 'lector')
    .sort((x, y) => Number(y.rol === 'lider') - Number(x.rol === 'lider') || x.nombre.localeCompare(y.nombre))
    .map((m) => ({ nombre: m.nombre, papel: m.rol === 'lider' ? 'Auditor líder' : 'Auditor' }))
  while (auditores.length < MIN_FILAS_FIRMA_AUDITORES) auditores.push({ nombre: '', papel: '' })
  const empresa = Array.from({ length: FILAS_FIRMA_EMPRESA }, (_, i) => ({
    nombre: op.firmantesEmpresa?.[i]?.nombre.trim() ?? '',
    cargo: op.firmantesEmpresa?.[i]?.cargo.trim() ?? '',
  }))

  const fuentes = new Set([...d.preguntas.map((p) => p.fuente_dato), ...hallazgos.map((h) => h.fuente_dato)].filter(Boolean) as FuenteDato[])

  return {
    meta: {
      codigo: a.codigo, titulo: a.titulo, esDemo: a.es_demo, estado: ESTADO_AUDITORIA[a.estado],
      empresa: a.empresa?.nombre ?? '', tipoOrganizacion: a.empresa ? TIPO_ORGANIZACION[a.empresa.tipo_organizacion].label : '',
      sector: a.empresa?.sector ?? null, sede: a.planta, auditor: a.auditor_responsable, personal: a.personal_auditado,
      fechaInicio: a.fecha_inicio, fechaFin: a.fecha_fin, fechaEmision: d.fechaEmision, generadoPor: d.generadoPor,
      incluyeBorradores: op.incluirBorradores,
    },
    objetivos: a.objetivos,
    alcance: a.alcance,
    areas: a.areas,
    metodologia: a.metodologia,
    pesoEnProceso: d.pesoEnProceso,
    resumen: a.resumen_ejecutivo
      ? { texto: a.resumen_ejecutivo, automatico: false }
      : { texto: resumenAutomatico(cumplimiento, conteo, hallazgos, riesgosPorNivel, porCategoria), automatico: true },
    conclusiones: a.conclusiones
      ? { texto: a.conclusiones, automatico: false }
      : { texto: conclusionesAutomaticas(cumplimiento, riesgosPorNivel, conteo), automatico: true },
    cumplimiento: { pct: cumplimiento, conteo, porCategoria },
    hallazgos,
    riesgos,
    riesgosPorNivel,
    matriz,
    matrizCodigos,
    recomendaciones,
    plan,
    evidencias: d.evidencias.map((e) => ({
      ...e,
      vinculos: e.vinculos.map((v) => { const c = catalogo.get(v); return c ? `${c.codigo} – ${c.titulo}` : v }),
    })),
    activos: [...d.activos].sort((x, y) => x.tipo.localeCompare(y.tipo) || x.nombre.localeCompare(y.nombre)),
    campanas: d.campanas,
    anexoChecklist: op.incluirAnexoChecklist
      ? [...cats.values()].sort((x, y) => x.orden - y.orden).map((c) => ({
          categoria: c.categoria,
          preguntas: d.preguntas.filter((p) => p.categoria === c.categoria).sort((x, y) => x.orden - y.orden)
            .map((p) => ({ ...p, control: control(p.control) })),
        }))
      : null,
    anexoEvidencias: op.incluirAnexoEvidencias,
    controlesCitados,
    firmas: { auditores, empresa },
    fuentes: [...fuentes].map((f) => ({ fuente: f, ...FUENTE_DATO[f] })),
    advertencias,
  }
}

function resumenAutomatico(
  pct: number | null,
  c: ConteoRespuestas,
  hallazgos: { nivel: NivelRiesgo | null }[],
  porNivel: Record<NivelRiesgo, number>,
  porCategoria: { categoria: string; pct: number | null }[],
) {
  const evaluadas = c.cumple + c.no_cumple + c.en_proceso
  const partes: string[] = []
  if (!evaluadas) return 'A la fecha de emisión no se han evaluado controles del checklist.'
  partes.push(
    `Se evaluaron ${evaluadas} controles mediante el checklist de auditoría, con un nivel de cumplimiento general de ${fmt(pct)}` +
      ` (${c.cumple} cumplen, ${c.no_cumple} no cumplen y ${c.en_proceso} están en proceso; ${c.no_aplica} no aplican).`,
  )
  if (c.sin_responder) partes.push(`${c.sin_responder} controles quedaron sin evaluar, por lo que los resultados deben interpretarse como parciales.`)
  partes.push(`Se identificaron ${hallazgos.length} hallazgo(s).`)
  const graves = porNivel.critico + porNivel.alto
  if (graves) partes.push(`${graves} riesgo(s) se clasificaron en nivel alto o crítico y requieren atención prioritaria.`)
  const bajas = porCategoria.filter((x) => x.pct !== null && x.pct < 60).map((x) => `${x.categoria} (${fmt(x.pct)})`)
  if (bajas.length) partes.push(`Las áreas con menor cumplimiento son: ${bajas.slice(0, 3).join(', ')}.`)
  return partes.join(' ')
}

function conclusionesAutomaticas(pct: number | null, porNivel: Record<NivelRiesgo, number>, c: ConteoRespuestas) {
  if (pct === null) return 'No es posible emitir conclusiones sin controles evaluados.'
  const nivel = pct >= 85 ? 'un nivel alto' : pct >= 60 ? 'un nivel intermedio' : 'un nivel bajo'
  const graves = porNivel.critico + porNivel.alto
  return [
    `Con base en los controles evaluados, la organización presenta ${nivel} de cumplimiento (${fmt(pct)}) respecto a los controles de ISO/IEC 27001:2022 incluidos en el alcance.`,
    graves
      ? `Se recomienda priorizar el tratamiento de los ${graves} riesgo(s) de nivel alto o crítico según el plan de tratamiento propuesto.`
      : 'No se identificaron riesgos de nivel alto o crítico; se recomienda mantener y mejorar los controles existentes.',
    c.sin_responder ? 'Se recomienda completar la evaluación de los controles pendientes.' : '',
  ].filter(Boolean).join(' ')
}

export const fmt = (v: number | null) => (v === null ? '—' : `${v}%`)
export const nivelTexto = (n: NivelRiesgo | null) => (n ? NIVEL_RIESGO[n] : 'Sin clasificar')
