import { check, supabase } from '@/lib/supabase'
import type { DatosInforme } from './modelo'

const uno = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null))

/** Reúne toda la información de una auditoría para el informe (respetando RLS). */
export async function cargarDatosInforme(auditoriaId: string, generadoPor: string): Promise<DatosInforme> {
  const [aud, preg, hall, ries, evid, camp, par, act, ctl, map, eq] = await Promise.all([
    supabase.from('auditorias').select('*, empresas(nombre, tipo_organizacion, sector), plantas(nombre)').eq('id', auditoriaId).single(),
    supabase.from('preguntas')
      .select('texto, orden, respuesta, observacion, fuente_dato, categorias(nombre, orden), controles(codigo), evidencia_preguntas(evidencias(codigo))')
      .eq('auditoria_id', auditoriaId),
    supabase.from('hallazgos')
      .select('id, codigo, numero, titulo, estado, condicion, criterio, causa, efecto, recomendacion, responsable, fuente_dato, controles(codigo), evidencia_hallazgos(evidencias(codigo))')
      .eq('auditoria_id', auditoriaId),
    supabase.from('riesgos')
      .select('codigo, numero, titulo, descripcion, amenaza, vulnerabilidad, hallazgo_id, probabilidad, impacto, prob_sugerida, imp_sugerido, tratamiento, responsable, estado, activos(nombre), hallazgos(codigo), acciones_tratamiento(accion, responsable, fecha_limite, estado, avance)')
      .eq('auditoria_id', auditoriaId),
    supabase.from('evidencias')
      .select('codigo, numero, titulo, tipo, fecha_obtencion, responsable, fuente_dato, archivo_nombre, evidencia_preguntas(preguntas(controles(codigo))), evidencia_hallazgos(hallazgos(codigo))')
      .eq('auditoria_id', auditoriaId).order('numero'),
    supabase.from('campanas_phishing').select('nombre, fecha, enviados, clics, reportados, fuente_dato').eq('auditoria_id', auditoriaId).order('fecha'),
    supabase.from('parametros').select('peso_en_proceso').single(),
    supabase.from('activos').select('nombre, tipo, cantidad, funcion, ubicacion, criticidad, caracterizado, fuente_dato').eq('auditoria_id', auditoriaId),
    supabase.from('controles').select('id, marco, codigo, titulo'),
    supabase.from('control_mapeos').select('iso_id, cobit_id'),
    supabase.from('auditoria_miembros').select('rol_en_auditoria, perfiles(nombre)').eq('auditoria_id', auditoriaId),
  ])
  const controles = check(ctl)
  const porId = new Map(controles.map((c) => [c.id, c]))
  const mapeos = check(map)
  const a = check(aud)

  return {
    auditoria: {
      codigo: a.codigo ?? '', titulo: a.titulo, estado: a.estado, es_demo: a.es_demo, objetivos: a.objetivos, alcance: a.alcance,
      metodologia: a.metodologia, areas: a.areas, auditor_responsable: a.auditor_responsable, personal_auditado: a.personal_auditado,
      fecha_inicio: a.fecha_inicio, fecha_fin: a.fecha_fin, resumen_ejecutivo: a.resumen_ejecutivo, conclusiones: a.conclusiones,
      empresa: a.empresas ? { nombre: a.empresas.nombre, tipo_organizacion: a.empresas.tipo_organizacion, sector: a.empresas.sector } : null,
      planta: a.plantas?.nombre ?? null,
    },
    preguntas: check(preg).map((p) => ({
      categoria: p.categorias?.nombre ?? 'Sin categoría', categoriaOrden: p.categorias?.orden ?? 99, orden: p.orden,
      control: p.controles?.codigo ?? null, texto: p.texto, respuesta: p.respuesta, observacion: p.observacion, fuente_dato: p.fuente_dato,
      evidencias: p.evidencia_preguntas.map((e) => e.evidencias?.codigo).filter((x): x is string => !!x),
    })),
    hallazgos: check(hall).map((h) => ({
      id: h.id, codigo: h.codigo, numero: h.numero, titulo: h.titulo, estado: h.estado, condicion: h.condicion, criterio: h.criterio,
      causa: h.causa, efecto: h.efecto, recomendacion: h.recomendacion, responsable: h.responsable, fuente_dato: h.fuente_dato,
      control: h.controles?.codigo ?? null,
      evidencias: h.evidencia_hallazgos.map((e) => e.evidencias?.codigo).filter((x): x is string => !!x),
    })),
    riesgos: check(ries).map((r) => ({
      codigo: r.codigo, numero: r.numero, titulo: r.titulo, descripcion: r.descripcion, amenaza: r.amenaza, vulnerabilidad: r.vulnerabilidad,
      activo: r.activos?.nombre ?? null, hallazgo_id: r.hallazgo_id, hallazgo: uno(r.hallazgos)?.codigo ?? null,
      probabilidad: r.probabilidad, impacto: r.impacto, prob_sugerida: r.prob_sugerida, imp_sugerido: r.imp_sugerido,
      tratamiento: r.tratamiento, responsable: r.responsable, estado: r.estado,
      acciones: r.acciones_tratamiento.map((x) => ({ accion: x.accion, responsable: x.responsable, fecha_limite: x.fecha_limite, estado: x.estado, avance: x.avance })),
    })),
    evidencias: check(evid).map((e) => ({
      codigo: e.codigo, titulo: e.titulo, tipo: e.tipo, fecha_obtencion: e.fecha_obtencion, responsable: e.responsable,
      fuente_dato: e.fuente_dato, archivo_nombre: e.archivo_nombre,
      vinculos: [
        ...e.evidencia_hallazgos.map((v) => v.hallazgos?.codigo),
        ...e.evidencia_preguntas.map((v) => v.preguntas?.controles?.codigo),
      ].filter((x): x is string => !!x).filter((x, i, arr) => arr.indexOf(x) === i),
    })),
    activos: check(act),
    controles: controles.map((c) => ({
      marco: c.marco, codigo: c.codigo, titulo: c.titulo,
      cobit: mapeos.filter((m) => m.iso_id === c.id).map((m) => porId.get(m.cobit_id)?.codigo).filter((x): x is string => !!x),
    })),
    equipo: check(eq).map((m) => ({ nombre: uno(m.perfiles)?.nombre ?? '', rol: m.rol_en_auditoria })).filter((m) => m.nombre),
    campanas: check(camp),
    pesoEnProceso: Number(check(par).peso_en_proceso),
    generadoPor,
    fechaEmision: new Date().toISOString(),
  }
}
