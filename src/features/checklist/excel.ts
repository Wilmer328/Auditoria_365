import type { ValorRespuesta } from '@/lib/labels'
import { importar } from '@/lib/modulos'
import { COLUMNAS, RESPUESTAS_EXCEL, parsearFilas } from './excel-parse'

export interface FilaExport {
  id: string
  categoria: string
  control: string | null
  pregunta: string
  guia: string | null
  respuesta: ValorRespuesta | null
  observacion: string | null
  recomendacion: string | null
  probabilidad: number | null
  impacto: number | null
}

const NAVY = 'FF0B1F3A'

async function libro() {
  const { default: ExcelJS } = await importar(() => import('exceljs'))
  const wb = new ExcelJS.Workbook()
  wb.creator = 'AutoAudit 365'
  wb.created = new Date()
  return wb
}

function descargar(buffer: ArrayBuffer, nombre: string) {
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

type Libro = Awaited<ReturnType<typeof libro>>

function hojaChecklist(wb: Libro, titulo: string, filas: FilaExport[]) {
  const ws = wb.addWorksheet('Checklist', { views: [{ state: 'frozen', ySplit: 2, xSplit: 0 }] })
  ws.mergeCells(1, 1, 1, COLUMNAS.length)
  const t = ws.getCell(1, 1)
  t.value = titulo
  t.font = { bold: true, size: 13, color: { argb: NAVY } }
  ws.getRow(1).height = 24

  const enc = ws.getRow(2)
  COLUMNAS.forEach((c, i) => {
    const cell = enc.getCell(i + 1)
    cell.value = c.titulo
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }
    cell.alignment = { vertical: 'middle', wrapText: true }
    ws.getColumn(i + 1).width = c.ancho
  })
  enc.height = 30

  filas.forEach((f) => {
    const r = ws.addRow([
      f.id, f.categoria, f.control ?? '', f.pregunta, f.guia ?? '',
      f.respuesta ? RESPUESTAS_EXCEL[f.respuesta] : '', f.observacion ?? '', f.recomendacion ?? '',
      f.probabilidad ?? '', f.impacto ?? '',
    ])
    r.alignment = { vertical: 'top', wrapText: true }
  })

  // Listas desplegables y validaciones (hasta 500 filas para permitir agregar preguntas)
  const ultima = Math.max(filas.length + 2, 500)
  const colResp = COLUMNAS.findIndex((c) => c.clave === 'respuesta') + 1
  const colP = COLUMNAS.findIndex((c) => c.clave === 'probabilidad') + 1
  for (let i = 3; i <= ultima; i++) {
    ws.getCell(i, colResp).dataValidation = {
      type: 'list', allowBlank: true, formulae: ['"Cumple,No cumple,En proceso,No aplica"'],
      showErrorMessage: true, errorTitle: 'Respuesta no válida', error: 'Seleccione Cumple, No cumple, En proceso o No aplica.',
    }
    for (const c of [colP, colP + 1]) {
      ws.getCell(i, c).dataValidation = {
        type: 'whole', operator: 'between', allowBlank: true, formulae: [1, 5],
        showErrorMessage: true, error: 'Ingrese un número entero del 1 al 5.',
      }
    }
  }
  ws.getColumn(1).font = { color: { argb: 'FF94A3B8' }, size: 8 }
  ws.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: COLUMNAS.length } }
}

function hojaInstrucciones(wb: Libro) {
  const ws = wb.addWorksheet('Instrucciones')
  ws.getColumn(1).width = 110
  const lineas = [
    ['Cómo usar este archivo con AutoAudit 365', true],
    ['1. Complete o agregue preguntas en la hoja "Checklist". Solo la columna "Pregunta" es obligatoria.', false],
    ['2. "Respuesta": use la lista desplegable (Cumple, No cumple, En proceso, No aplica). Déjela vacía si aún no se evalúa.', false],
    ['3. "Control ISO 27001": código del Anexo A de ISO/IEC 27001:2022, por ejemplo A.5.15 o A.8.13.', false],
    ['4. "Probabilidad" e "Impacto" (1 a 5) se usan para sugerir el nivel de riesgo cuando la respuesta sea "No cumple".', false],
    ['5. No modifique la columna "ID": permite actualizar las respuestas de preguntas existentes al volver a importar.', false],
    ['6. En AutoAudit 365: Checklist → Excel → Importar. Las preguntas nuevas se agregan y las existentes actualizan su respuesta.', false],
    ['', false],
    ['El cumplimiento se calcula excluyendo las preguntas "No aplica" y las que no tienen respuesta.', false],
    ['Las respuestas "No cumple" generan hallazgos y riesgos en borrador que el auditor debe validar.', false],
  ] as const
  lineas.forEach(([t, negrita]) => {
    const r = ws.addRow([t])
    r.font = negrita ? { bold: true, size: 13, color: { argb: NAVY } } : { size: 11 }
    r.alignment = { wrapText: true }
  })
}

export async function exportarChecklist(nombreArchivo: string, titulo: string, filas: FilaExport[]) {
  const wb = await libro()
  hojaChecklist(wb, titulo, filas)
  hojaInstrucciones(wb)
  descargar(await wb.xlsx.writeBuffer() as ArrayBuffer, nombreArchivo)
}

export async function descargarFormato() {
  const wb = await libro()
  hojaChecklist(wb, 'Formato de checklist · AutoAudit 365', [
    {
      id: '', categoria: 'Respaldos y continuidad', control: 'A.8.13',
      pregunta: '¿Se realizan copias de seguridad periódicas de la información importante?',
      guia: 'Solicitar la configuración de respaldos y registros de ejecución.', respuesta: null, observacion: null,
      recomendacion: 'Implementar copias de seguridad automáticas.', probabilidad: 3, impacto: 5,
    },
    {
      id: '', categoria: 'Control de accesos', control: 'A.5.16',
      pregunta: '¿Cada persona utiliza una cuenta individual para acceder a los equipos?',
      guia: 'Revisar las cuentas configuradas en una muestra de equipos.', respuesta: null, observacion: null,
      recomendacion: 'Asignar cuentas individuales.', probabilidad: 4, impacto: 3,
    },
  ])
  hojaInstrucciones(wb)
  descargar(await wb.xlsx.writeBuffer() as ArrayBuffer, 'formato-checklist-autoaudit365.xlsx')
}

/** Lee la primera hoja que contenga la columna "Pregunta". */
export async function leerExcel(archivo: File) {
  if (!/\.xlsx$/i.test(archivo.name)) {
    return { filas: [], errores: ['El archivo debe ser de Excel en formato .xlsx (Excel 2007 o posterior).'] }
  }
  if (archivo.size > 5 * 1024 * 1024) return { filas: [], errores: ['El archivo supera los 5 MB.'] }
  const wb = await libro()
  try {
    await wb.xlsx.load(await archivo.arrayBuffer())
  } catch {
    return { filas: [], errores: ['No se pudo leer el archivo. Verifique que sea un Excel válido (.xlsx).'] }
  }
  let ultimo = { filas: [] as ReturnType<typeof parsearFilas>['filas'], errores: ['El libro no contiene hojas.'] }
  for (const ws of wb.worksheets) {
    const matriz: unknown[][] = []
    ws.eachRow({ includeEmpty: true }, (row, n) => {
      const valores = (row.values as unknown[]).slice(1) // exceljs indexa desde 1
      matriz[n - 1] = valores
    })
    const r = parsearFilas(Array.from(matriz, (f) => f ?? []))
    if (r.filas.length) return r
    ultimo = r
  }
  return ultimo
}
