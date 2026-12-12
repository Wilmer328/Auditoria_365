import {
  AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, HeightRule, ImageRun, Packer, PageBreak, PageNumber,
  Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, VerticalAlign, WidthType,
} from 'docx'
import { nivelDesdePuntaje } from '@/lib/engine/riesgo'
import {
  COLOR_RIESGO, ESTADO_ACCION, ESTADO_HALLAZGO, ESTADO_RIESGO, FUENTE_DATO, NIVEL_RIESGO, RESPUESTA,
  TIPO_EVIDENCIA, TRATAMIENTO, type NivelRiesgo,
} from '@/lib/labels'
import { fecha } from '@/lib/utils'
import { dataUrlABytes, type Grafico } from './graficos'
import { fmt, nivelTexto, type Informe } from './modelo'
import {
  anexos, AVISO_AUTOMATICO, COLUMNAS_ACTIVOS, COLUMNAS_FIRMA, LINEA_FECHA, NOTA_ACTIVOS, AVISO_BORRADORES, AVISO_DEMO, datosGenerales, ESCALA_NIVELES, ESCALAS,
  etiquetaCobit, etiquetaControl, nombreMarco, NOTA_CONTROLES, NOTA_FIRMAS, parrafosMetodologia, periodo, secciones, TEXTO_FIRMAS, TITULO_FIRMAS,
} from './textos'
import { codigosCelda, CONTORNO_MATRIZ, fronteras, RAMPA_MATRIZ, RANGO_NIVEL } from '@/lib/matriz'

const NAVY = '0F1E3D'
const SUAVE = '64748B'
const LINEA = 'D5DAE3'
const hex = (c: string) => c.replace('#', '').toUpperCase()
/** Mezcla un color con blanco (fondo suave para avisos). */
const aclarar = (c: string, k = 0.88) =>
  [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('').toUpperCase()
const ANCHO_IMG = 600 // px (≈ ancho útil A4 con márgenes de 2,5 cm)

type Celda = string | Paragraph[]

// ------------------------------------------------------------ piezas
const p = (texto: string, op: { bold?: boolean; color?: string; size?: number; italics?: boolean; after?: number; align?: (typeof AlignmentType)[keyof typeof AlignmentType] } = {}) =>
  new Paragraph({
    alignment: op.align,
    spacing: { after: op.after ?? 120 },
    children: [new TextRun({ text: texto, bold: op.bold, color: op.color, size: op.size, italics: op.italics })],
  })

const parrafos = (texto: string | null) =>
  texto ? texto.split(/\n+/).map((t) => p(t, { align: AlignmentType.JUSTIFIED })) : [p('No registrado.', { color: SUAVE, italics: true })]

const h1 = (t: string, salto = false) =>
  new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: salto, keepNext: true, children: [new TextRun(t)] })
const h2 = (t: string) => new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, children: [new TextRun(t)] })
const nota = (t: string) => p(t, { color: SUAVE, size: 18, italics: true })

function aviso(texto: string, color: string) {
  return new Paragraph({
    spacing: { after: 160 },
    shading: { type: ShadingType.CLEAR, fill: aclarar(color), color: 'auto' },
    border: { left: { style: BorderStyle.SINGLE, size: 18, color: hex(color), space: 6 } },
    children: [new TextRun({ text: texto, size: 18 })],
  })
}

const nivelRuns = (n: NivelRiesgo | null) => [
  new TextRun({ text: '■ ', color: n ? hex(COLOR_RIESGO[n]) : 'CBD5E1' }),
  new TextRun({ text: nivelTexto(n), size: 18 }),
]
const nivelCelda = (n: NivelRiesgo | null): Paragraph[] => [new Paragraph({ children: nivelRuns(n) })]

const bordes = {
  top: { style: BorderStyle.SINGLE, size: 4, color: LINEA },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: LINEA },
  left: { style: BorderStyle.SINGLE, size: 4, color: LINEA },
  right: { style: BorderStyle.SINGLE, size: 4, color: LINEA },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: LINEA },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: LINEA },
}

function celda(v: Celda, w: number, cabecera = false, fill?: string, va?: typeof VerticalAlign.BOTTOM) {
  return new TableCell({
    width: { size: w, type: WidthType.PERCENTAGE },
    verticalAlign: va,
    shading: cabecera ? { type: ShadingType.CLEAR, fill: 'EEF1F6', color: 'auto' } : fill ? { type: ShadingType.CLEAR, fill, color: 'auto' } : undefined,
    margins: { top: 50, bottom: 50, left: 80, right: 80 },
    children: typeof v === 'string'
      ? [new Paragraph({ children: [new TextRun({ text: v, bold: cabecera, size: 18, color: cabecera ? NAVY : undefined })] })]
      : v,
  })
}

function tabla<T>(cols: { t: string; w: number; v: (x: T) => Celda }[], filas: T[]) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: bordes,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: cols.map((c) => celda(c.t, c.w, true)) }),
      ...filas.map((f) => new TableRow({ cantSplit: true, children: cols.map((c) => celda(c.v(f), c.w)) })),
    ],
  })
}

const espacio = () => new Paragraph({ spacing: { after: 120 }, children: [] })

const imagen = (g: Grafico) =>
  new Paragraph({
    spacing: { after: 160 },
    children: [new ImageRun({ type: 'png', data: dataUrlABytes(g.dataUrl), transformation: { width: ANCHO_IMG, height: Math.round((ANCHO_IMG * g.alto) / g.ancho) } })],
  })

const campo = (l: string, v: string | null) =>
  new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: `${l}: `, bold: true, color: NAVY }), new TextRun(v || '—')] })

/** Tabla de firmas: filas altas que no se parten entre páginas. */
function tablaFirmas(titulo: string, colCargo: string, filas: { nombre: string; cargo: string }[]) {
  const W = COLUMNAS_FIRMA
  const fila = (vals: Celda[], cab: boolean) =>
    new TableRow({
      cantSplit: true,
      tableHeader: cab,
      height: cab ? undefined : { value: 900, rule: HeightRule.ATLEAST },
      children: [W.nombre, W.cargo, W.firma, W.fecha].map((w, i) => celda(vals[i], w, cab, undefined, cab ? undefined : VerticalAlign.BOTTOM)),
    })
  return [
    h2(titulo),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: bordes,
      rows: [
        fila(['Nombre', colCargo, 'Firma', 'Fecha'], true),
        ...filas.map((f) => fila([f.nombre, f.cargo, '', [new Paragraph({ children: [new TextRun({ text: LINEA_FECHA, size: 18, color: SUAVE })] })]], false)),
      ],
    }),
    espacio(),
  ]
}

const celdaControl = (c: { codigo: string; titulo: string } | null): Paragraph[] =>
  c
    ? [new Paragraph({ children: [new TextRun({ text: c.codigo, bold: true, size: 18 })] }),
       new Paragraph({ children: [new TextRun({ text: c.titulo, size: 15, color: SUAVE })] })]
    : [new Paragraph({ children: [new TextRun({ text: '—', size: 18 })] })]

/** Matriz 5×5 con escala de un solo tono, contorno entre zonas de nivel y códigos de riesgo en cada celda. */
function matriz(codigos: string[][][]) {
  const fina = { style: BorderStyle.SINGLE, size: 4, color: 'D9C3C7' }
  const gruesa = { style: BorderStyle.SINGLE, size: 18, color: hex(CONTORNO_MATRIZ) }
  const nada = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
  const fila = (p: number) =>
    new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: 20, type: WidthType.PERCENTAGE }, verticalAlign: VerticalAlign.CENTER,
          borders: { top: nada, bottom: nada, left: nada, right: nada },
          children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `${ESCALAS.probabilidad[p - 1].label} · ${p}`, size: 16, color: SUAVE })] })],
        }),
        ...[1, 2, 3, 4, 5].map((i) => {
          const nivel = nivelDesdePuntaje(p * i)
          const f = fronteras(p, i)
          const { visibles, resto } = codigosCelda(codigos[p - 1][i - 1], 3)
          return new TableCell({
            width: { size: 16, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            shading: { type: ShadingType.CLEAR, fill: hex(RAMPA_MATRIZ[nivel]), color: 'auto' },
            margins: { top: 40, bottom: 60, left: 50, right: 50 },
            borders: {
              top: p < 5 && f.arriba ? gruesa : fina,
              right: i < 5 && f.derecha ? gruesa : fina,
              bottom: fina,
              left: fina,
            },
            children: [
              new Paragraph({ children: [new TextRun({ text: String(p * i), size: 12, color: '475569' })] }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 60 },
                children: visibles.length
                  ? [
                      ...visibles.flatMap((c, k) => [
                        ...(k ? [new TextRun({ text: ' ', size: 15 })] : []),
                        new TextRun({ text: ` ${c} `, bold: true, size: 15, font: 'Consolas', shading: { type: ShadingType.CLEAR, fill: 'FFFFFF', color: 'auto' } }),
                      ]),
                      ...(resto ? [new TextRun({ text: ` +${resto}`, bold: true, size: 15 })] : []),
                    ]
                  : [new TextRun({ text: ' ', size: 15 })],
              }),
            ],
          })
        }),
      ],
    })
  const filaImpacto = new TableRow({
    children: [
      new TableCell({ width: { size: 20, type: WidthType.PERCENTAGE }, borders: { top: nada, bottom: nada, left: nada, right: nada }, children: [new Paragraph('')] }),
      ...[1, 2, 3, 4, 5].map((i) =>
        new TableCell({
          width: { size: 16, type: WidthType.PERCENTAGE }, borders: { top: fina, bottom: nada, left: nada, right: nada },
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `${i} · ${ESCALAS.impacto[i - 1].label}`, size: 16, color: SUAVE })] })],
        })),
    ],
  })
  const escala = new Table({
    width: { size: 80, type: WidthType.PERCENTAGE },
    alignment: AlignmentType.RIGHT,
    rows: [new TableRow({
      children: ESCALA_NIVELES.map((e, idx) => new TableCell({
        width: { size: 25, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: hex(RAMPA_MATRIZ[e.nivel]), color: 'auto' },
        borders: { top: fina, bottom: fina, right: fina, left: idx ? gruesa : fina },
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
          new TextRun({ text: NIVEL_RIESGO[e.nivel], bold: true, size: 16 }), new TextRun({ text: `  ${RANGO_NIVEL[e.nivel]}`, size: 16 }),
        ] })],
      })),
    })],
  })
  return [
    new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 60 }, children: [new TextRun({ text: 'PROBABILIDAD ↓', bold: true, size: 15, color: SUAVE })] }),
    new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [...[5, 4, 3, 2, 1].map(fila), filaImpacto] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 40, after: 120 }, indent: { left: 1800 }, children: [new TextRun({ text: 'IMPACTO →', bold: true, size: 15, color: SUAVE })] }),
    escala,
  ]
}

// ------------------------------------------------------------ documento
export async function generarDocx(inf: Informe, graficos: { cumplimiento: Grafico; riesgos: Grafico }) {
  const m = inf.meta
  const S = Object.fromEntries(secciones(inf).map((x) => [x.id, x.titulo])) as Record<string, string>
  const c = inf.cumplimiento.conteo

  const portada = [
    p('AUTOAUDIT 365', { color: '2563EB', bold: true, size: 20, after: 600 }),
    p('Informe de auditoría de seguridad de la información', { bold: true, size: 48, color: NAVY, after: 200 }),
    p(m.titulo, { size: 28, color: SUAVE, after: 480 }),
    ...(m.esDemo ? [aviso(AVISO_DEMO, '#dc3c3d')] : []),
    ...(m.incluyeBorradores ? [aviso(AVISO_BORRADORES, '#fbb315')] : []),
    tabla<[string, string]>(
      [{ t: 'Campo', w: 32, v: (x) => x[0] }, { t: 'Valor', w: 68, v: (x) => x[1] }],
      [
        ['Organización', m.empresa], ['Tipo', m.tipoOrganizacion], ['Sede', m.sede ?? '—'], ['Código', m.codigo],
        ['Período', periodo(m.fechaInicio, m.fechaFin)], ['Auditor responsable', m.auditor ?? '—'],
        ['Marco de referencia', inf.metodologia], ['Fecha de emisión', fecha(m.fechaEmision)],
        ['Cumplimiento general', fmt(inf.cumplimiento.pct)], ['Hallazgos', String(inf.hallazgos.length)],
        ['Riesgos altos o críticos', String(inf.riesgosPorNivel.critico + inf.riesgosPorNivel.alto)],
      ],
    ),
    new Paragraph({ children: [new PageBreak()] }),
  ]

  const cuerpo = [
    h1(S.datos),
    tabla<[string, string]>([{ t: 'Campo', w: 32, v: (x) => x[0] }, { t: 'Valor', w: 68, v: (x) => x[1] }], datosGenerales(inf)),

    h1(S.objetivos), ...parrafos(inf.objetivos),
    h1(S.alcance), ...parrafos(inf.alcance),
    ...(inf.areas ? [h2('Áreas evaluadas'), ...parrafos(inf.areas)] : []),
    ...(inf.activos.length
      ? [h2('Activos en el alcance'), tabla(COLUMNAS_ACTIVOS, inf.activos), ...(inf.activos.some((x) => !x.caracterizado) ? [nota(NOTA_ACTIVOS)] : [])]
      : []),

    h1(S.metodologia),
    ...parrafosMetodologia(inf).map((t) => p(t, { align: AlignmentType.JUSTIFIED })),
    h2('Escala de niveles de riesgo'),
    tabla([{ t: 'Nivel', w: 30, v: (x) => nivelCelda(x.nivel) }, { t: 'Puntaje (P × I)', w: 70, v: (x) => x.rango }], ESCALA_NIVELES),
    h2('Origen de los datos'),
    tabla([{ t: 'Origen', w: 25, v: (x) => x.label }, { t: 'Significado', w: 75, v: (x) => x.ayuda }], Object.values(FUENTE_DATO)),

    h1(S.resumen),
    ...(inf.resumen.automatico ? [aviso(AVISO_AUTOMATICO, '#2563eb')] : []),
    ...parrafos(inf.resumen.texto),

    h1(S.checklist, true),
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun('Cumplimiento general: '), new TextRun({ text: fmt(inf.cumplimiento.pct), bold: true }),
        new TextRun(`. Controles: ${c.cumple} cumplen, ${c.no_cumple} no cumplen, ${c.en_proceso} en proceso, ${c.no_aplica} no aplican y ${c.sin_responder} sin evaluar.`),
      ],
    }),
    h2('Cumplimiento por categoría'),
    imagen(graficos.cumplimiento),
    tabla(
      [
        { t: 'Categoría', w: 40, v: (x) => x.categoria }, { t: 'Cumple', w: 11, v: (x) => String(x.cumple) },
        { t: 'No cumple', w: 12, v: (x) => String(x.no_cumple) }, { t: 'En proceso', w: 12, v: (x) => String(x.en_proceso) },
        { t: 'N/A', w: 10, v: (x) => String(x.no_aplica) }, { t: '%', w: 15, v: (x) => (x.pct === null ? 'Sin evaluar' : fmt(x.pct)) },
      ],
      inf.cumplimiento.porCategoria,
    ),

    h1(S.hallazgos, true),
    ...(inf.hallazgos.length ? [] : [nota(`No se registraron hallazgos${m.incluyeBorradores ? '' : ' validados'}.`)]),
    ...inf.hallazgos.flatMap((h) => [
      new Paragraph({
        heading: HeadingLevel.HEADING_2, keepNext: true,
        children: [new TextRun(`${h.codigo} · ${h.titulo}   `), ...nivelRuns(h.nivel)],
      }),
      nota(`Estado: ${ESTADO_HALLAZGO[h.estado]} · Origen: ${FUENTE_DATO[h.fuente_dato].label}` +
        (h.riesgo ? ` · Riesgo ${h.riesgo} (${h.puntaje})` : '')),
      ...(h.control
        ? [campo('Control ISO/IEC 27001:2022', etiquetaControl(h.control)), campo('Objetivo COBIT 2019 relacionado', etiquetaCobit(h.control.cobit))]
        : []),
      campo('Condición', h.condicion), campo('Criterio', h.criterio), campo('Causa', h.causa), campo('Efecto', h.efecto),
      campo('Recomendación', h.recomendacion), campo('Responsable', h.responsable),
      campo('Evidencias', h.evidencias.join(', ') || 'Sin evidencias vinculadas'),
      espacio(),
    ]),

    h1(S.riesgos, true),
    h2('Matriz de riesgos (Probabilidad × Impacto)'),
    ...matriz(inf.matrizCodigos),
    new Paragraph({
      spacing: { before: 80, after: 160 },
      children: [new TextRun({ text: 'Cada celda muestra los códigos de los riesgos abiertos y, en la esquina, el puntaje P × I. Las líneas gruesas separan los niveles.', size: 16, color: SUAVE })],
    }),
    h2('Distribución por nivel (riesgos abiertos)'),
    imagen(graficos.riesgos),
    h2('Registro de riesgos'),
    inf.riesgos.length
      ? tabla(
          [
            { t: 'Código', w: 9, v: (x) => x.codigo },
            { t: 'Riesgo', w: 33, v: (x) => [new Paragraph({ children: [new TextRun({ text: x.titulo, bold: true, size: 18 })] }), ...(x.activo ? [new Paragraph({ children: [new TextRun({ text: `Activo: ${x.activo}`, size: 16, color: SUAVE })] })] : [])] },
            { t: 'P × I', w: 10, v: (x) => `${x.probabilidad} × ${x.impacto} = ${x.puntaje}` },
            { t: 'Nivel', w: 12, v: (x) => nivelCelda(x.nivel) },
            { t: 'Tratamiento', w: 13, v: (x) => TRATAMIENTO[x.tratamiento] },
            { t: 'Estado', w: 13, v: (x) => ESTADO_RIESGO[x.estado] },
            { t: 'Hallazgo', w: 10, v: (x) => x.hallazgo ?? '—' },
          ],
          inf.riesgos,
        )
      : nota('No se registraron riesgos.'),

    h1(S.recomendaciones),
    inf.recomendaciones.length
      ? tabla(
          [
            { t: '#', w: 6, v: (x) => String(x.n) }, { t: 'Hallazgo', w: 11, v: (x) => x.hallazgo },
            { t: 'Prioridad', w: 13, v: (x) => nivelCelda(x.nivel) }, { t: 'Recomendación', w: 50, v: (x) => x.texto },
            { t: 'Responsable', w: 20, v: (x) => x.responsable ?? '—' },
          ],
          inf.recomendaciones,
        )
      : nota('No hay recomendaciones registradas en los hallazgos.'),

    h1(S.plan),
    inf.plan.length
      ? tabla(
          [
            { t: 'Riesgo', w: 10, v: (x) => x.riesgo }, { t: 'Acción', w: 38, v: (x) => x.accion },
            { t: 'Responsable', w: 17, v: (x) => x.responsable ?? '—' }, { t: 'Fecha límite', w: 12, v: (x) => fecha(x.fecha_limite) },
            { t: 'Estado', w: 13, v: (x) => ESTADO_ACCION[x.estado] }, { t: 'Avance', w: 10, v: (x) => `${x.avance}%` },
          ],
          inf.plan,
        )
      : nota('No se registraron acciones de tratamiento.'),

    ...(inf.campanas.length
      ? [
          h1(S.concienciacion),
          tabla(
            [
              { t: 'Campaña', w: 30, v: (x) => x.nombre }, { t: 'Fecha', w: 12, v: (x) => fecha(x.fecha) },
              { t: 'Enviados', w: 11, v: (x) => String(x.enviados) },
              { t: 'Clics', w: 13, v: (x) => `${x.clics} (${x.enviados ? Math.round((x.clics / x.enviados) * 100) : 0}%)` },
              { t: 'Reportados', w: 14, v: (x) => String(x.reportados) }, { t: 'Origen', w: 20, v: (x) => FUENTE_DATO[x.fuente_dato].label },
            ],
            inf.campanas,
          ),
        ]
      : []),

    h1(S.conclusiones),
    ...(inf.conclusiones.automatico ? [aviso(AVISO_AUTOMATICO, '#2563eb')] : []),
    ...parrafos(inf.conclusiones.texto),
  ]

  const anexosDoc = anexos(inf).flatMap((an) => [
    h1(an.titulo, true),
    ...(an.id === 'checklist'
      ? (inf.anexoChecklist ?? []).flatMap((cat) => [
          h2(cat.categoria),
          tabla(
            [
              { t: 'Control', w: 17, v: (x) => celdaControl(x.control) }, { t: 'Pregunta', w: 35, v: (x) => x.texto },
              { t: 'Respuesta', w: 11, v: (x) => (x.respuesta ? RESPUESTA[x.respuesta] : 'Sin evaluar') },
              { t: 'Observación', w: 23, v: (x) => x.observacion ?? '' },
              { t: 'Origen / evid.', w: 14, v: (x) => [x.fuente_dato ? FUENTE_DATO[x.fuente_dato].label : '', x.evidencias.join(', ')].filter(Boolean).join(' · ') || '—' },
            ],
            cat.preguntas,
          ),
          espacio(),
        ])
      : an.id === 'controles'
        ? [
            nota(NOTA_CONTROLES),
            tabla(
              [
                { t: 'Código', w: 12, v: (x) => x.codigo }, { t: 'Marco', w: 20, v: (x) => nombreMarco(x.marco) },
                { t: 'Descripción', w: 68, v: (x) => x.titulo },
              ],
              inf.controlesCitados,
            ),
          ]
      : inf.evidencias.length
        ? [tabla(
            [
              { t: 'Código', w: 9, v: (x) => x.codigo }, { t: 'Título', w: 27, v: (x) => x.titulo },
              { t: 'Tipo', w: 12, v: (x) => TIPO_EVIDENCIA[x.tipo] ?? x.tipo }, { t: 'Fecha', w: 11, v: (x) => fecha(x.fecha_obtencion) },
              { t: 'Origen', w: 12, v: (x) => FUENTE_DATO[x.fuente_dato].label },
              { t: 'Archivo', w: 15, v: (x) => x.archivo_nombre ?? 'Sin archivo' },
              { t: 'Vinculada a', w: 14, v: (x) => x.vinculos.join(', ') || '—' },
            ],
            inf.evidencias,
          )]
        : [nota('No se registraron evidencias.')]),
  ])

  // Firmas: cierran el documento, después de todos los anexos
  const firmasDoc = [
    h1(TITULO_FIRMAS, true),
    p(TEXTO_FIRMAS, { align: AlignmentType.JUSTIFIED }),
    ...tablaFirmas('Equipo auditor', 'Papel en la auditoría', inf.firmas.auditores.map((x) => ({ nombre: x.nombre, cargo: x.papel }))),
    ...tablaFirmas(`Personal de ${m.empresa || 'la organización'}`, 'Cargo', inf.firmas.empresa),
    nota(NOTA_FIRMAS),
  ]

  const encabezado = new Header({
    children: [
      ...(m.esDemo ? [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'DOCUMENTO DE DEMOSTRACIÓN — DATOS FICTICIOS', bold: true, color: 'DC3C3D', size: 16 })] })] : []),
      new Paragraph({
        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: LINEA, space: 4 } },
        children: [new TextRun({ text: `AutoAudit 365 · Informe de auditoría ${m.codigo} · ${m.empresa}`, size: 16, color: SUAVE })],
      }),
    ],
  })
  const pie = new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.RIGHT,
      children: [
        new TextRun({ text: m.esDemo ? 'Documento de demostración — datos ficticios · ' : 'Documento confidencial · ', size: 16, color: SUAVE }),
        new TextRun({ children: ['Página ', PageNumber.CURRENT, ' de ', PageNumber.TOTAL_PAGES], size: 16, color: SUAVE }),
      ],
    })],
  })

  const doc = new Document({
    creator: 'AutoAudit 365',
    title: `Informe ${m.codigo} — ${m.titulo}`,
    description: 'Informe de auditoría generado por AutoAudit 365',
    styles: {
      default: { document: { run: { font: 'Calibri', size: 20 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { size: 30, bold: true, color: NAVY },
          paragraph: { spacing: { before: 360, after: 160 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: NAVY, space: 4 } } } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { size: 23, bold: true, color: NAVY }, paragraph: { spacing: { before: 200, after: 100 } } },
      ],
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1417, bottom: 1417, left: 1417, right: 1417 } } },
      headers: { default: encabezado },
      footers: { default: pie },
      children: [...portada, ...cuerpo, ...anexosDoc, ...firmasDoc],
    }],
  })
  return Packer.toBlob(doc)
}
