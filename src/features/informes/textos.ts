import { ESCALA_IMPACTO, ESCALA_PROBABILIDAD } from '@/lib/engine/riesgo'
import { CRITICIDAD, FUENTE_DATO, TIPO_ACTIVO, type NivelRiesgo } from '@/lib/labels'
import { fecha } from '@/lib/utils'
import type { Informe } from './modelo'

/** Textos y estructura compartidos por el PDF y el Word: ambos documentos dicen exactamente lo mismo. */

export type IdSeccion =
  | 'datos' | 'objetivos' | 'alcance' | 'metodologia' | 'resumen' | 'checklist' | 'hallazgos'
  | 'riesgos' | 'recomendaciones' | 'plan' | 'concienciacion' | 'conclusiones'

const TITULOS: Record<IdSeccion, string> = {
  datos: 'Datos generales',
  objetivos: 'Objetivos de la auditoría',
  alcance: 'Alcance',
  metodologia: 'Metodología',
  resumen: 'Resumen ejecutivo',
  checklist: 'Resultados del checklist',
  hallazgos: 'Hallazgos',
  riesgos: 'Evaluación de riesgos',
  recomendaciones: 'Recomendaciones',
  plan: 'Plan de tratamiento',
  concienciacion: 'Concienciación: campañas de phishing',
  conclusiones: 'Conclusiones',
}

/** Secciones en orden, con su número. La de campañas solo aparece si hay campañas registradas. */
export function secciones(inf: Informe): { id: IdSeccion; titulo: string }[] {
  const ids: IdSeccion[] = ['datos', 'objetivos', 'alcance', 'metodologia', 'resumen', 'checklist', 'hallazgos',
    'riesgos', 'recomendaciones', 'plan', ...(inf.campanas.length ? (['concienciacion'] as const) : []), 'conclusiones']
  return ids.map((id, i) => ({ id, titulo: `${i + 1}. ${TITULOS[id]}` }))
}

export function anexos(inf: Informe) {
  const out: { id: 'checklist' | 'evidencias' | 'controles'; titulo: string }[] = []
  const letra = () => String.fromCharCode(65 + out.length)
  if (inf.anexoChecklist) out.push({ id: 'checklist', titulo: `Anexo ${letra()}. Checklist completo` })
  if (inf.anexoEvidencias) out.push({ id: 'evidencias', titulo: `Anexo ${letra()}. Registro de evidencias` })
  if (inf.controlesCitados.length) out.push({ id: 'controles', titulo: `Anexo ${letra()}. Catálogo de controles referenciados` })
  return out
}

export const AVISO_DEMO =
  'DOCUMENTO DE DEMOSTRACIÓN. Contiene datos ficticios creados para mostrar el funcionamiento del sistema. No representa resultados reales de una auditoría.'

export const AVISO_BORRADORES =
  'Este informe incluye hallazgos y riesgos sugeridos automáticamente que aún no han sido validados por el auditor (marcados como "Pendiente de validación").'

export const AVISO_AUTOMATICO =
  'Texto generado automáticamente a partir de los resultados registrados. Debe ser revisado y, de ser necesario, redactado por el auditor.'

export function parrafosMetodologia(inf: Informe) {
  const peso = inf.pesoEnProceso
  return [
    `Marco de referencia: ${inf.metodologia}`,
    'La evaluación se realizó mediante un checklist de controles. Cada control se calificó como Cumple, No cumple, En proceso o No aplica, y se documentaron observaciones y evidencias.',
    `Porcentaje de cumplimiento = (Cumple + ${peso} × En proceso) / (Cumple + No cumple + En proceso) × 100. Los controles "No aplica" y los no evaluados se excluyen del cálculo.`,
    'Los hallazgos se documentan con el formato condición, criterio, causa y efecto. El riesgo se calcula como Probabilidad × Impacto en una escala de 1 a 5 para cada factor.',
    'El sistema sugiere hallazgos y niveles de riesgo a partir de las respuestas "No cumple". Estas sugerencias no sustituyen el criterio profesional del auditor: solo se consideran resultados una vez validadas.',
  ]
}

export const ESCALA_NIVELES: { nivel: NivelRiesgo; rango: string }[] = [
  { nivel: 'bajo', rango: '1 – 4' },
  { nivel: 'medio', rango: '5 – 9' },
  { nivel: 'alto', rango: '10 – 15' },
  { nivel: 'critico', rango: '16 – 25' },
]

export const ESCALAS = { probabilidad: ESCALA_PROBABILIDAD, impacto: ESCALA_IMPACTO }

/** Tonos claros de la paleta de estado para fondos de celda (el texto se mantiene oscuro). */
export const TINTE_RIESGO: Record<NivelRiesgo, string> = {
  bajo: '#d7f3dc',
  medio: '#fef0c7',
  alto: '#fde2d4',
  critico: '#f8d3d3',
}

export function datosGenerales(inf: Informe): [string, string][] {
  const m = inf.meta
  return [
    ['Organización', m.empresa || '—'],
    ['Tipo de organización', m.tipoOrganizacion || '—'],
    ['Sector', m.sector ?? '—'],
    ['Sede / planta', m.sede ?? '—'],
    ['Código de auditoría', m.codigo],
    ['Estado', m.estado],
    ['Período', periodo(m.fechaInicio, m.fechaFin)],
    ['Auditor responsable', m.auditor ?? '—'],
    ['Personal auditado', m.personal ?? '—'],
    ['Fecha de emisión', fecha(m.fechaEmision, "dd/MM/yyyy HH:mm")],
    ['Generado por', m.generadoPor],
  ]
}

type ActivoInf = Informe['activos'][number]
/** Columnas del inventario de activos (iguales en PDF y Word). */
export const COLUMNAS_ACTIVOS: { t: string; w: number; v: (a: ActivoInf) => string }[] = [
  { t: 'Activo', w: 24, v: (a) => a.nombre },
  { t: 'Tipo', w: 12, v: (a) => TIPO_ACTIVO[a.tipo] },
  { t: 'Cant.', w: 7, v: (a) => (a.cantidad === null ? '—' : String(a.cantidad)) },
  { t: 'Función', w: 29, v: (a) => (a.caracterizado ? a.funcion ?? '—' : 'Pendiente de caracterización') },
  { t: 'Criticidad', w: 13, v: (a) => (a.criticidad ? CRITICIDAD[a.criticidad] : 'Sin evaluar') },
  { t: 'Origen', w: 15, v: (a) => FUENTE_DATO[a.fuente_dato].label },
]
export const NOTA_ACTIVOS =
  'Los activos "Pendiente de caracterización" fueron reportados por la organización, pero su función o configuración aún no ha sido identificada por el auditor.'

export function periodo(inicio: string | null, fin: string | null) {
  if (!inicio && !fin) return 'No definido'
  if (!fin) return `Desde ${fecha(inicio)} (en curso)`
  return `${fecha(inicio)} al ${fecha(fin)}`
}

export const nombreArchivo = (inf: Informe, ext: 'pdf' | 'docx') =>
  `Informe_${inf.meta.codigo || 'auditoria'}_${fecha(inf.meta.fechaEmision, 'yyyyMMdd')}.${ext}`

// ---------------------------------------------------------------- controles
type ControlTexto = { codigo: string; titulo: string }
/** "A.5.15 – Control de acceso": todo código de control se muestra con su descripción. */
export const etiquetaControl = (c: ControlTexto) => `${c.codigo} – ${c.titulo}`
export const etiquetaCobit = (cs: ControlTexto[]) => (cs.length ? cs.map(etiquetaControl).join('; ') : 'Sin correspondencia registrada')
export const nombreMarco = (marco: string) => (marco.startsWith('ISO') ? 'ISO/IEC 27001:2022' : marco.startsWith('COBIT') ? 'COBIT 2019' : marco || '—')

export const NOTA_CONTROLES =
  'Descripción de cada código de control citado en este informe. Los títulos de ISO/IEC 27001:2022 (Anexo A) son una traducción no oficial y deben verificarse contra la norma licenciada. ' +
  'Los objetivos de COBIT 2019 se incluyen como complemento; su correspondencia con los controles ISO es orientativa.'

// ---------------------------------------------------------------- firmas
/** La sección de firmas cierra el documento: va después de todos los anexos. */
export const TITULO_FIRMAS = 'Firmas y aprobación'
export const TEXTO_FIRMAS =
  'Con su firma, las personas indicadas dejan constancia de haber revisado y recibido el presente informe de auditoría.'
export const NOTA_FIRMAS =
  'La firma del personal de la organización acredita la recepción del informe y el conocimiento de su contenido.'
export const COLUMNAS_FIRMA = { nombre: 32, cargo: 23, firma: 29, fecha: 16 } as const
export const LINEA_FECHA = '___/___/_____'
