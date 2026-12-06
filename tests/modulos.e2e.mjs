// Prueba de extremo a extremo de los módulos complementarios (requiere `npm run db:start` y `npm run dev`).
// Uso: node tests/modulos.e2e.mjs [carpeta_capturas]
// Deja la auditoría de demostración como estaba: todo lo que crea lo elimina al final.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const out = process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(), 'autoaudit-modulos-'))
fs.mkdirSync(out, { recursive: true })
const base = process.env.BASE_URL ?? 'http://localhost:5173'
const SUFIJO = Date.now().toString().slice(-6)
let fallos = 0
const aparece = (t) => page.getByText(t).first().waitFor({ timeout: 5000 }).then(() => true, () => false)
const ok = (c, m) => { console.log(`${c ? '✔' : '✘'} ${m}`); if (!c) fallos++ }

const browser = await chromium.launch({ channel: 'msedge' })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
const page = await ctx.newPage()
const errores = []
page.on('pageerror', (e) => errores.push(e.message))
page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
page.on('dialog', (d) => d.accept()) // confirmaciones de eliminación

async function login(email, password) {
  await page.goto(base + '/login')
  await page.fill('#email', email)
  await page.fill('#password', password)
  await page.click('button[type=submit]')
  await page.waitForSelector('text=Lectura ejecutiva')
}

try {
  await login('auditor@autoaudit.local', 'Auditor12345')

  // ------------------------------------------------------------ Activos
  await page.goto(base + '/activos')
  await page.getByText('Servidor local').waitFor()
  ok(await page.getByText('Pendiente de caracterización').first().isVisible(), 'Activos: el servidor local aparece como pendiente de caracterización')
  await page.screenshot({ path: `${out}/30-activos.png` })

  // Limpia restos de ejecuciones anteriores interrumpidas
  for (const b of await page.getByRole('button', { name: /^Eliminar Switch núcleo E2E/ }).all()) await b.click()
  await page.waitForTimeout(500)
  const nombre = `Switch núcleo E2E ${SUFIJO}`
  await page.getByRole('button', { name: 'Nuevo activo' }).click()
  await page.selectOption('#a-tipo', 'red')
  await page.fill('#a-nombre', nombre)
  await page.fill('#a-cant', '2')
  await page.getByLabel('Caracterizado').check()
  await page.getByRole('button', { name: 'Guardar' }).click()
  ok(await aparece('Para marcarlo como caracterizado, registre su función verificada'), 'Activos: no permite marcar caracterizado sin función')
  await page.fill('#a-func', 'Conmutación de la red de producción')
  await page.selectOption('#a-crit', 'alta')
  await page.getByRole('button', { name: 'Guardar' }).click()
  const fila = page.locator('tr', { hasText: nombre })
  await fila.waitFor()
  ok((await fila.textContent()).includes('Conmutación de la red de producción') && (await fila.textContent()).includes('Alta'), 'Activos: activo creado con función y criticidad')

  // El activo aparece en el selector de Riesgos
  await page.goto(base + '/riesgos')
  await page.getByRole('cell', { name: 'R-001', exact: true }).click()
  await page.locator('#r-activo, select').filter({ hasText: nombre }).first().waitFor({ timeout: 10000 })
  ok(true, 'Activos: el nuevo activo está disponible al editar un riesgo')
  await page.keyboard.press('Escape')

  await page.goto(base + '/activos')
  await page.getByRole('button', { name: `Eliminar ${nombre}` }).click()
  await fila.waitFor({ state: 'detached' })
  ok(true, 'Activos: activo eliminado')

  // ------------------------------------------------------------ Phishing
  await page.goto(base + '/phishing')
  await page.getByText('Campaña de demostración (datos ficticios)').waitFor()
  ok(await page.getByText('no envía correos ni ejecuta campañas').isVisible(), 'Phishing: aclara que la app no envía correos')
  const campana = `Campaña E2E ${SUFIJO}`
  await page.getByRole('button', { name: 'Registrar campaña' }).click()
  await page.fill('#c-nombre', campana)
  await page.fill('#c-part', '50'); await page.fill('#c-env', '50'); await page.fill('#c-clics', '10'); await page.fill('#c-rep', '20')
  await page.selectOption('#c-fuente', 'reportado')
  await page.getByRole('button', { name: 'Guardar' }).click()
  ok(await aparece('Registre la autorización de la campaña'), 'Phishing: exige autorización para campañas reales')
  await page.fill('#c-aut', 'Acta de autorización TI-2026-01')
  await page.fill('#c-clics', '60')
  await page.getByRole('button', { name: 'Guardar' }).click()
  ok(await aparece('Clics y reportes no pueden superar los correos enviados'), 'Phishing: valida que clics ≤ enviados')
  await page.fill('#c-clics', '10')
  await page.getByRole('button', { name: 'Guardar' }).click()
  const tarjeta = page.locator('div.rounded-lg', { hasText: campana }).first()
  await tarjeta.waitFor()
  const txt = await tarjeta.textContent()
  ok(txt.includes('20%') && txt.includes('40%'), 'Phishing: calcula tasa de clic (20%) y de reporte (40%)')
  const kpis = await page.getByRole('region', { name: 'Resumen de campañas' }).textContent()
  ok(kpis.includes('20%') && kpis.includes('Excluye campañas de demostración'), 'Phishing: los totales no mezclan datos ficticios con reales')
  await page.screenshot({ path: `${out}/31-phishing.png` })
  await tarjeta.getByRole('button', { name: 'Eliminar' }).click()
  await page.getByText(campana).waitFor({ state: 'detached' })
  ok(true, 'Phishing: campaña eliminada')

  // ------------------------------------------------------------ Bitácora
  await page.goto(base + '/bitacora')
  await page.getByText(/registro\(s\) · página 1/).waitFor()
  await page.selectOption('#b-mod', 'activos')
  const creado = page.locator('tr', { hasText: nombre }).filter({ hasText: 'Creó' })
  const borrado = page.locator('tr', { hasText: nombre }).filter({ hasText: 'Eliminó' })
  await creado.first().waitFor()
  ok(await borrado.count() === 1 && (await creado.first().textContent()).includes('Auditor Demo'), 'Bitácora: registra quién creó y eliminó el activo')
  await creado.first().click()
  ok(await aparece('Conmutación de la red de producción'), 'Bitácora: muestra el detalle del registro')
  await page.selectOption('#b-mod', 'campanas_phishing')
  await page.selectOption('#b-acc', 'UPDATE')
  await page.selectOption('#b-acc', '')
  await page.locator('tr', { hasText: campana }).first().waitFor()
  ok(true, 'Bitácora: filtra por módulo (phishing)')
  await page.screenshot({ path: `${out}/33-bitacora.png` })
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar a Excel' }).click()])
  ok(/^bitacora-AUD-.*\.xlsx$/.test(dl.suggestedFilename()), `Bitácora: exporta a Excel (${dl.suggestedFilename()})`)

  // ------------------------------------------------------------ Usuarios y roles (solo admin)
  ok(!(await page.getByRole('link', { name: 'Usuarios y roles' }).count()), 'Usuarios: el auditor no ve la opción en el menú')
  await page.goto(base + '/usuarios')
  ok(await aparece('Acceso restringido'), 'Usuarios: el auditor no puede entrar por URL')

  await page.evaluate(() => localStorage.clear()) // cambio de usuario
  await login('admin@autoaudit.local', 'Admin12345')
  await page.goto(base + '/usuarios')
  await page.getByText('auditor@autoaudit.local').waitFor()
  const correo = `e2e-${SUFIJO}@autoaudit.local`
  await page.getByRole('button', { name: 'Nuevo usuario' }).click()
  await page.fill('#u-nombre', `Usuario E2E ${SUFIJO}`)
  await page.fill('#u-email', correo)
  await page.fill('#u-pass', 'corta')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  ok(await aparece('al menos 8 caracteres'), 'Usuarios: aplica la política de contraseñas')
  await page.fill('#u-pass', 'Temporal2026')
  await page.selectOption('#u-rol', 'auditor')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  const filaU = page.locator('tr', { hasText: correo })
  await filaU.waitFor()
  ok(await filaU.getByRole('combobox').inputValue() === 'auditor', 'Usuarios: cuenta creada con rol Auditor (el admin conserva su sesión)')
  ok(await page.getByText('admin@autoaudit.local').isVisible(), 'Usuarios: la sesión del administrador sigue activa')
  await page.screenshot({ path: `${out}/32-usuarios.png` })

  // El último administrador no puede quitarse el rol
  const nErr = errores.length
  await page.locator('tr', { hasText: 'admin@autoaudit.local' }).getByRole('combobox').selectOption('consulta')
  ok(await aparece('Debe existir al menos un administrador activo'), 'Usuarios: impide quedarse sin administradores')
  ok(await page.locator('tr', { hasText: 'admin@autoaudit.local' }).getByRole('combobox').inputValue() === 'admin', 'Usuarios: el rol rechazado se revierte en pantalla')
  errores.splice(nErr).filter((e) => !e.includes('status of 400')).forEach((e) => errores.push(e)) // el 400 es el rechazo esperado

  // El nuevo usuario cambia su contraseña temporal
  const ctx3 = await browser.newContext()
  const p3 = await ctx3.newPage()
  await p3.goto(base + '/login')
  await p3.fill('#email', correo); await p3.fill('#password', 'Temporal2026'); await p3.click('button[type=submit]')
  await p3.getByRole('button', { name: new RegExp(`Usuario E2E ${SUFIJO}`) }).click()
  await p3.getByRole('menuitem', { name: 'Cambiar contraseña' }).click()
  await p3.fill('#cp-actual', 'Incorrecta123'); await p3.fill('#cp-nueva', 'Definitiva2026'); await p3.fill('#cp-rep', 'Definitiva2026')
  await p3.getByRole('dialog').getByRole('button', { name: 'Cambiar' }).click()
  ok(await p3.getByText('La contraseña actual no es correcta').waitFor({ timeout: 8000 }).then(() => true, () => false), 'Contraseña: exige la contraseña actual correcta')
  await p3.fill('#cp-actual', 'Temporal2026')
  await p3.getByRole('dialog').getByRole('button', { name: 'Cambiar' }).click()
  ok(await p3.getByText('Contraseña actualizada').waitFor({ timeout: 8000 }).then(() => true, () => false), 'Contraseña: el usuario cambia su contraseña temporal')
  await ctx3.close()

  // Desactivar: el usuario pierde el acceso
  await filaU.getByRole('checkbox').click()
  await filaU.getByText('Desactivada').waitFor()
  const ctx2 = await browser.newContext()
  const p2 = await ctx2.newPage()
  await p2.goto(base + '/login')
  await p2.fill('#email', correo); await p2.fill('#password', 'Definitiva2026'); await p2.click('button[type=submit]')
  ok(await p2.getByText('Cuenta desactivada').waitFor({ timeout: 10000 }).then(() => true, () => false), 'Usuarios: una cuenta desactivada no puede acceder')
  await ctx2.close()

  // ------------------------------------------------------------ Demostración (admin)
  await page.goto(base + '/auditorias')
  const btnDemo = page.getByRole('button', { name: 'Cargar demostración' })
  await btnDemo.waitFor()
  ok(await btnDemo.isDisabled(), 'Demostración: no se puede duplicar si ya existe')

  // ------------------------------------------------------------ Plantillas
  await page.goto(base + '/plantillas')
  await page.getByRole('button', { name: /Pyme · Controles esenciales/ }).click()
  await page.getByText('Plantilla base · solo lectura').waitFor()
  ok(!(await page.getByRole('button', { name: 'Agregar pregunta' }).count()), 'Plantillas: la plantilla base no se puede editar')
  const nombrePl = `Pyme adaptada E2E ${SUFIJO}`
  await page.getByRole('button', { name: 'Duplicar' }).click()
  await page.fill('#pl-nombre', nombrePl)
  await page.getByRole('dialog').getByRole('button', { name: 'Duplicar' }).click()
  await page.getByRole('heading', { name: nombrePl }).waitFor()
  ok(await aparece('22 preguntas ·'), 'Plantillas: la copia conserva las 22 preguntas')
  await page.getByRole('button', { name: 'Agregar pregunta' }).click()
  await page.fill('#pp-texto', '¿Se revisan trimestralmente los accesos a la plataforma de facturación?')
  await page.fill('#pp-rec', 'Revisar accesos cada trimestre')
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
  await page.getByText('¿Se revisan trimestralmente los accesos').waitFor()
  ok(await aparece('23 preguntas ·'), 'Plantillas: pregunta agregada a la copia')
  await page.screenshot({ path: `${out}/34-plantillas.png` })
  // Disponible al crear una auditoría
  await page.goto(base + '/auditorias')
  await page.getByRole('button', { name: 'Nueva auditoría' }).first().click()
  ok(await aparece(nombrePl), 'Plantillas: la copia aparece al crear una auditoría')
  await page.keyboard.press('Escape')
  await page.goto(base + '/plantillas')
  await page.getByRole('button', { name: new RegExp(nombrePl) }).click()
  await page.getByRole('button', { name: 'Eliminar', exact: true }).click()
  await page.getByRole('button', { name: new RegExp(nombrePl) }).waitFor({ state: 'detached' })
  ok(true, 'Plantillas: copia eliminada')

  // ------------------------------------------------------------ Integraciones (informativa)
  await page.goto(base + '/integraciones')
  await page.getByText('Ninguna integración configurada').waitFor()
  ok(await page.getByText('No configurada').count() === 6, 'Integraciones: todas se muestran como no configuradas')
  ok(!(await page.getByRole('button').filter({ hasText: /conectar/i }).count()), 'Integraciones: no hay botones que simulen conexiones')
  await page.screenshot({ path: `${out}/35-integraciones.png` })
  ok(!(await page.getByText('Pronto', { exact: true }).count()), 'Menú: ya no quedan secciones "Pronto"')

  ok(errores.length === 0, `Sin errores en consola${errores.length ? ': ' + errores.join(' | ') : ''}`)
} catch (e) {
  ok(false, `Error: ${e.message}`)
  await page.screenshot({ path: `${out}/error.png` }).catch(() => {})
} finally {
  await browser.close()
  // Elimina las cuentas de prueba (solo en la base local de desarrollo)
  try {
    execFileSync('docker', ['exec', 'supabase_db_autoaudit-365', 'psql', '-U', 'postgres', '-q', '-c',
      "delete from auth.users where email like 'e2e-%@autoaudit.local'"], { stdio: 'ignore' })
  } catch { console.log('(No se pudieron eliminar las cuentas de prueba e2e-*)') }
  console.log(`\nCapturas en: ${out}`)
  console.log(fallos ? `${fallos} comprobación(es) fallaron` : 'Todas las comprobaciones pasaron')
  process.exit(fallos ? 1 : 0)
}
