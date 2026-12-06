/// <reference types="vitest/config" />
import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/**
 * Cabeceras de seguridad de producción (vercel.json) aplicadas también a `npm run preview`,
 * para probar localmente la versión compilada con la misma política CSP.
 * En local se añade el origen de Supabase local a connect-src/img-src.
 */
function cabecerasProduccion(supabaseUrl?: string): Record<string, string> {
  const cfg = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'vercel.json'), 'utf8')) as {
    headers: { source: string; headers: { key: string; value: string }[] }[]
  }
  const origen = supabaseUrl ? new URL(supabaseUrl).origin : null
  return Object.fromEntries(
    cfg.headers.find((h) => h.source === '/(.*)')!.headers.map(({ key, value }) => {
      if (key === 'Content-Security-Policy' && origen && !origen.endsWith('.supabase.co')) {
        value = value
          .replace(/connect-src ([^;]+)/, `connect-src $1 ${origen} ${origen.replace(/^http/, 'ws')}`)
          .replace(/img-src ([^;]+)/, `img-src $1 ${origen}`)
      }
      return [key, value]
    }),
  )
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_')
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, 'src') },
    },
    // Librerías que se cargan bajo demanda (informes, Excel): se preparan al iniciar
    // para evitar que el servidor de desarrollo recargue la página la primera vez que se usan.
    optimizeDeps: {
      include: ['@react-pdf/renderer', 'docx', 'file-saver', 'exceljs'],
    },
    build: {
      chunkSizeWarningLimit: 2000,
    },
    preview: {
      port: 4173,
      headers: cabecerasProduccion(env.VITE_SUPABASE_URL),
    },
    test: {
      include: ['src/**/*.test.ts'],
    },
  }
})
