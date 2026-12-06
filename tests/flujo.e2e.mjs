// Prueba de extremo a extremo del flujo del auditor (requiere `npm run db:start` y `npm run dev`).
// Uso: node tests/flujo.e2e.mjs [carpeta_capturas]
import { chromium } from 'playwright-core'
import { createClient } from '@supabase/supabase-js'
import ExcelJS from 'exceljs'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const out = process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(), 'autoaudit-e2e-'))
const base = process.env.BASE_URL ?? 'http://localhost:5173'
const EMPRESA = `Colegio de Prueba E2E ${Date.now()}`
let fallos = 0
const ok = (c, m) => { console.log(`${c ? '✔' : '✘'} ${m}`); if (!c) fallos++ }

const browser = await chromium.launch({ channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
const page = await ctx.newPage()
const errores = []
page.on('pageerror', (e) => errores.push(e.message))
page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
const pregunta = (texto) => page.locator('li', { hasText: texto }).filter({ has: page.getByRole('radiogroup') }).first()

try {
  // 1. Login como auditor
  await page.goto(base + '/login')
  await page.fill('#email', 'auditor@autoaudit.local')
  await page.fill('#password', 'Auditor12345')
  await page.click('button[type=submit]')
  await page.waitForSelector('text=Lectura ejecutiva')

  // 2. Crear auditoría para una institución educativa
  await page.goto(base + '/auditorias')
  await page.getByRole('button', { name: 'Nueva auditoría' }).first().click()
  await page.fill('#empresaNombre', EMPRESA)
  await page.locator('label', { hasText: 'Institución educativa' }).filter({ has: page.locator('input[type=radio][value=educativa]') }).click()
  await page.fill('#sede', 'Campus central')
  const recomendada = page.locator('label', { hasText: 'Recomendada' })
  ok((await recomendada.textContent()).includes('Institución educativa'), 'Se recomienda la plantilla "Institución educativa"')
  ok(await recomendada.locator('input[type=radio]').isChecked(), 'La plantilla recomendada queda preseleccionada')
  await page.screenshot({ path: `${out}/10-nueva-auditoria.png` })
  await page.getByRole('button', { name: 'Crear auditoría' }).click()
  await page.waitForSelector('text=/Auditoría AUD-.* creada/')
  ok(true, 'Auditoría creada')

  // 3. Checklist con 34 preguntas
  await page.goto(base + '/checklist')
  await page.waitForSelector('text=Checklist de auditoría')
  ok(await page.getByText('Institución educativa').first().isVisible(), 'El checklist indica el tipo de organización')
  await page.getByRole('radiogroup', { name: 'Respuesta' }).first().waitFor()
  const total = await page.getByRole('radiogroup', { name: 'Respuesta' }).count()
  ok(total === 34, `Checklist con ${total} preguntas (esperadas 34)`)

  // 4. Responder: No cumple genera hallazgo en borrador
  const cuentas = pregunta('cuenta individual (no compartida)')
  await cuentas.getByRole('radio', { name: 'No cumple' }).click()
  await cuentas.getByText(/H-001 · Pendiente de validación/).waitFor({ timeout: 10000 })
  ok(true, '"No cumple" generó el hallazgo H-001 pendiente de validación')

  const antivirus = pregunta('antivirus o antimalware')
  await antivirus.getByRole('radio', { name: 'Cumple', exact: true }).click()
  await antivirus.getByLabel('Observación').fill('Se verificó la consola del antivirus: 40 de 40 equipos protegidos.')
  await antivirus.getByLabel('Observación').blur()

  // 5. Adjuntar evidencia con archivo
  const archivo = path.join(out, 'consola-antivirus.txt')
  fs.writeFileSync(archivo, 'Reporte de consola: 40 equipos protegidos')
  await antivirus.getByRole('button', { name: 'Adjuntar evidencia' }).click()
  await page.locator('input[type=file]').setInputFiles(archivo)
  await page.fill('#ev-titulo', 'Reporte de consola antivirus')
  await page.getByRole('button', { name: 'Guardar evidencia' }).click()
  await antivirus.getByText('E-001 · Reporte de consola antivirus').waitFor({ timeout: 10000 })
  ok(true, 'Evidencia E-001 subida y vinculada a la pregunta')
  ok(await antivirus.getByLabel('Origen').inputValue() === 'reportado', 'Origen por defecto "Reportado" al responder sin evidencia')

  // 6. Historial de la pregunta
  await cuentas.getByRole('button', { name: 'Historial' }).click()
  await cuentas.getByText(/cambió la respuesta de Sin respuesta a No cumple/).waitFor()
  ok(true, 'El historial muestra el cambio de respuesta con el usuario')
  await page.screenshot({ path: `${out}/11-checklist.png` })

  // 7. Exportar a Excel
  await page.getByRole('button', { name: 'Excel' }).click()
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByText('Exportar checklist').click()])
  const xlsx = path.join(out, 'checklist.xlsx')
  await descarga.saveAs(xlsx)
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(xlsx)
  const ws = wb.getWorksheet('Checklist')
  let conPregunta = 0
  ws.eachRow((r, n) => { if (n > 2 && r.getCell(4).value) conPregunta++ })
  ok(conPregunta === 34, `Excel exportado con ${conPregunta} preguntas`)
  let filaCuentas
  ws.eachRow((r, n) => { if (String(r.getCell(4).value).includes('cuenta individual')) filaCuentas = n })
  ok(ws.getRow(filaCuentas).getCell(6).value === 'No cumple', 'El Excel conserva la respuesta "No cumple"')

  // 8. Modificar en Excel: responder respaldos y agregar una pregunta propia
  ws.eachRow((r) => {
    if (String(r.getCell(4).value).startsWith('¿Se realizan copias de seguridad periódicas')) {
      r.getCell(6).value = 'Cumple'
      r.getCell(7).value = 'Respaldo diario en la nube verificado.'
    }
  })
  ws.addRow(['', 'Plataformas educativas y laboratorios', 'A.8.15', '¿El sistema académico registra quién modifica las notas?', '', 'No cumple', 'No hay bitácora.', 'Activar bitácora', 3, 5])
  await wb.xlsx.writeFile(xlsx)

  // 9. Importar
  await page.getByRole('button', { name: 'Excel' }).click()
  await page.getByText('Importar desde Excel').click()
  await page.locator('input[type=file][accept*=".xlsx"]').setInputFiles(xlsx)
  await page.getByText(/35 preguntas leídas/).waitFor()
  await page.screenshot({ path: `${out}/12-importar.png` })
  await page.getByRole('button', { name: /Importar 35 filas/ }).click()
  await page.getByText(/1 preguntas nuevas · 1 respuestas actualizadas/).waitFor()
  ok(true, 'Importación: 1 pregunta nueva y 1 respuesta actualizada')
  const respaldos = pregunta('copias de seguridad periódicas')
  await respaldos.getByRole('radio', { name: 'Cumple', exact: true, checked: true }).waitFor()
  ok(await respaldos.getByLabel('Origen').inputValue() === 'reportado', 'Respuesta importada con el origen elegido')
  const nueva = pregunta('registra quién modifica las notas')
  await nueva.getByText(/H-002/).waitFor()
  ok(true, 'La pregunta importada con "No cumple" generó el hallazgo H-002')

  // 10. Evidencias y dashboard
  await page.goto(base + '/evidencias')
  await page.getByText('consola-antivirus.txt').waitFor()
  ok(true, 'La evidencia aparece en el módulo Evidencias con su archivo')
  await page.screenshot({ path: `${out}/13-evidencias.png` })
  await page.goto(base + '/')
  await page.waitForSelector('text=Lectura ejecutiva')
  await page.waitForTimeout(1500)
  const cump = await page.locator('section[aria-label="Indicadores principales"]').innerText()
  const valor = cump.match(/Cumplimiento general\s+([\d.]+%)/)?.[1]
  ok(valor === '50%', `Dashboard actualizado: cumplimiento ${valor} (2 cumple de 4 evaluadas)`)
  await page.screenshot({ path: `${out}/14-dashboard.png` })
} catch (e) {
  ok(false, `Error en el flujo: ${e.message.split('\n')[0]}`)
  await page.screenshot({ path: `${out}/error.png` })
} finally {
  ok(errores.length === 0, `Sin errores en la consola del navegador${errores.length ? ': ' + errores.join(' | ') : ''}`)
  await browser.close()
  // Limpieza: el administrador elimina la auditoría y la organización de prueba
  const sb = createClient('http://127.0.0.1:54321', 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH', { auth: { persistSession: false } })
  await sb.auth.signInWithPassword({ email: 'admin@autoaudit.local', password: 'Admin12345' })
  const { data: emp } = await sb.from('empresas').select('id, auditorias(id)').eq('nombre', EMPRESA).maybeSingle()
  if (emp) {
    for (const a of emp.auditorias) {
      const { data: objs } = await sb.storage.from('evidencias').list(a.id)
      if (objs?.length) await sb.storage.from('evidencias').remove(objs.map((o) => `${a.id}/${o.name}`))
      await sb.from('auditorias').delete().eq('id', a.id)
    }
    await sb.from('empresas').delete().eq('id', emp.id)
  }
  console.log(fallos ? `\n${fallos} verificación(es) fallaron · capturas en ${out}` : `\nFlujo completo OK · capturas en ${out}`)
  process.exit(fallos ? 1 : 0)
}
