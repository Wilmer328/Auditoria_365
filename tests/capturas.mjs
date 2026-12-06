// Toma capturas de pantalla de la app con Microsoft Edge (sin descargar navegadores).
// Uso: node tests/capturas.mjs [carpeta_salida] [email] [password]
import { chromium } from 'playwright-core'

const out = process.argv[2] ?? 'capturas'
const email = process.argv[3] ?? 'admin@autoaudit.local'
const pass = process.argv[4] ?? 'Admin12345'
const base = 'http://localhost:5173'

const browser = await chromium.launch({ channel: 'msedge' })
const errores = []
async function pagina(viewport) {
  const p = await browser.newPage({ viewport })
  p.on('pageerror', (e) => errores.push(e.message))
  p.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  return p
}

const p = await pagina({ width: 1440, height: 1600 })
await p.goto(base + '/login')
await p.screenshot({ path: `${out}/01-login.png` })
await p.fill('#email', email)
await p.fill('#password', pass)
await p.click('button[type=submit]')
await p.waitForSelector('text=Lectura ejecutiva', { timeout: 15000 })
await p.waitForTimeout(2500)
await p.screenshot({ path: `${out}/02-dashboard.png` })

const m = await pagina({ width: 390, height: 844 })
await m.context().addCookies([])
await m.goto(base + '/login')
await m.fill('#email', email)
await m.fill('#password', pass)
await m.click('button[type=submit]')
await m.waitForSelector('text=Lectura ejecutiva', { timeout: 15000 })
await m.waitForTimeout(1000)
await m.screenshot({ path: `${out}/03-movil.png`, fullPage: false })

await browser.close()
console.log(errores.length ? 'Errores en consola:\n' + errores.join('\n') : 'Sin errores en consola')
