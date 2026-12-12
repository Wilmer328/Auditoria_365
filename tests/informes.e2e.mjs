// Prueba de extremo a extremo de Informes, Hallazgos, Riesgos y Tratamiento
// (requiere `npm run db:start` y `npm run dev`).
// Uso: node tests/informes.e2e.mjs [carpeta_salida]
import { chromium } from 'playwright-core'
import JSZip from 'jszip'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const out = process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(), 'autoaudit-informes-'))
fs.mkdirSync(out, { recursive: true })
const base = process.env.BASE_URL ?? 'http://localhost:5173'
let fallos = 0
const ok = (c, m) => { console.log(`${c ? '✔' : '✘'} ${m}`); if (!c) fallos++ }

const browser = await chromium.launch({ channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
const page = await ctx.newPage()
const errores = []
page.on('pageerror', (e) => errores.push(e.message))
page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))

async function descargar(boton, nombre) {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.getByRole('button', { name: boton }).click()])
  const destino = path.join(out, nombre)
  await dl.saveAs(destino)
  return { destino, sugerido: dl.suggestedFilename(), bytes: fs.readFileSync(destino) }
}
const textoDocx = async (buf) => (await (await JSZip.loadAsync(buf)).file('word/document.xml').async('string')).replace(/<[^>]+>/g, '')

try {
  // Usuario de solo lectura: también puede emitir informes de las auditorías en que participa
  await page.goto(base + '/login')
  await page.fill('#email', 'consulta@autoaudit.local')
  await page.fill('#password', 'Consulta12345')
  await page.click('button[type=submit]')
  await page.waitForSelector('text=Lectura ejecutiva')

  // ---- Hallazgos / Riesgos / Tratamiento se muestran
  await page.goto(base + '/hallazgos')
  await page.getByText('Pendiente de validación').first().waitFor()
  ok(true, 'Hallazgos: se listan, con el borrador marcado como pendiente de validación')
  await page.screenshot({ path: `${out}/20-hallazgos.png` })
  await page.goto(base + '/riesgos')
  await page.getByRole('cell', { name: 'R-001' }).waitFor()
  ok(await page.getByText('Matriz de riesgos').isVisible() && await page.getByRole('cell', { name: 'R-001' }).isVisible(), 'Riesgos: matriz y registro visibles')
  await page.screenshot({ path: `${out}/21-riesgos.png` })
  await page.goto(base + '/tratamiento')
  await page.waitForLoadState('networkidle')
  await page.screenshot({ path: `${out}/22-tratamiento.png` })
  ok(await page.getByText(/acci/i).first().isVisible(), 'Tratamiento: página cargada')

  // ---- Informes
  await page.goto(base + '/informes')
  await page.getByText('Vista previa del contenido').waitFor()
  const avisos = page.getByRole('status', { name: 'Advertencias antes de generar' })
  await avisos.waitFor()
  ok((await avisos.textContent()).includes('pendientes de validación no se incluirán'), 'Advierte que los borradores no se incluirán')
  // Firmante de la organización (los demás quedan en blanco para llenar a mano)
  await page.fill('#f-nombre-0', 'Firmante E2E')
  await page.fill('#f-cargo-0', 'Cargo de prueba')
  await page.screenshot({ path: `${out}/23-informes.png` })

  const pdf = await descargar('Descargar PDF', 'informe.pdf')
  const pdfTxt = pdf.bytes.toString('latin1')
  const paginas = (pdfTxt.match(/\/Type\s*\/Page[^s]/g) ?? []).length
  ok(pdf.bytes.subarray(0, 5).toString() === '%PDF-', `PDF válido (${(pdf.bytes.length / 1024).toFixed(0)} KB, ${paginas} páginas)`)
  ok(/^Informe_AUD-\d{4}-\d{3}_\d{8}\.pdf$/.test(pdf.sugerido), `Nombre de archivo: ${pdf.sugerido}`)
  ok(paginas >= 5, 'El PDF tiene varias páginas (portada, cuerpo y anexos)')

  const w1 = await descargar('Descargar Word', 'informe-validado.docx')
  ok(w1.bytes.subarray(0, 2).toString() === 'PK', 'Word válido (paquete OOXML)')
  const t1 = await textoDocx(w1.bytes)
  ok(t1.includes('DOCUMENTO DE DEMOSTRACIÓN'), 'Word: aviso de demostración presente')
  for (const s of ['Datos generales', 'Metodología', 'Resultados del checklist', 'Hallazgos', 'Evaluación de riesgos', 'Plan de tratamiento', 'Conclusiones',
    'Firmas y aprobación', 'Anexo A. Checklist completo', 'Anexo B. Registro de evidencias', 'Anexo C. Catálogo de controles referenciados'])
    ok(t1.includes(s), `Word: sección "${s}"`)
  ok(t1.lastIndexOf('Firmas y aprobación') > t1.lastIndexOf('Catálogo de controles referenciados') && t1.lastIndexOf('Firmas y aprobación') > t1.lastIndexOf('Registro de evidencias'),
    'Word: la sección de firmas está al final del documento, después de los anexos')
  ok(t1.includes('Equipo auditor') && t1.includes('Firmante E2E') && t1.includes('Cargo de prueba'), 'Word: firmas del equipo auditor y del personal de la organización')
  ok(/A\.\d+\.\d+ – \S/.test(t1), 'Word: los códigos ISO aparecen con su descripción')
  ok(t1.includes('COBIT 2019'), 'Word: incluye la referencia COBIT 2019')
  ok(!t1.includes('Pendiente de validación'), 'Word (por defecto): no incluye hallazgos sin validar')
  ok(t1.includes('no sustituyen el criterio profesional del auditor'), 'Word: aclara que la automatización no sustituye al auditor')
  const zip = await JSZip.loadAsync(w1.bytes)
  ok(Object.keys(zip.files).filter((f) => f.startsWith('word/media/')).length === 2, 'Word: incluye los 2 gráficos')

  // Con borradores incluidos
  await page.getByLabel('Incluir hallazgos y riesgos pendientes de validación').check()
  const w2 = await descargar('Descargar Word', 'informe-con-borradores.docx')
  const t2 = await textoDocx(w2.bytes)
  ok(t2.includes('Pendiente de validación') && t2.includes('aún no han sido validados'), 'Word con borradores: los marca y avisa en portada')

  // Historial
  // El historial muestra las 20 más recientes: se comprueban las 3 primeras filas (Word, Word, PDF)
  await page.waitForFunction(() => {
    const f = [...document.querySelectorAll('table tbody tr')].slice(0, 3).map((tr) => tr.children[1]?.textContent)
    return f.join(',') === 'Word,Word,PDF'
  }, null, { timeout: 10000 })
  ok(true, 'Las 3 emisiones quedaron registradas en "Informes emitidos"')
  await page.screenshot({ path: `${out}/24-informes-historial.png` })

  ok(errores.length === 0, `Sin errores en consola${errores.length ? ': ' + errores.join(' | ') : ''}`)
} catch (e) {
  ok(false, `Error: ${e.message}`)
  await page.screenshot({ path: `${out}/error.png` }).catch(() => {})
} finally {
  await browser.close()
  console.log(`\nArchivos en: ${out}`)
  console.log(fallos ? `${fallos} comprobación(es) fallaron` : 'Todas las comprobaciones pasaron')
  process.exit(fallos ? 1 : 0)
}
