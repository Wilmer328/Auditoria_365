import { Fragment, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { saveAs } from 'file-saver'
import { toast } from 'sonner'
import { ChevronDown, ChevronLeft, ChevronRight, FileSpreadsheet, History, Loader2, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Field, Input, Select } from '@/components/ui/form'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { EmptyState, ErrorState, Loading, PageHeader } from '@/components/shared'
import { useAuth } from '@/features/auth/AuthProvider'
import { useAuditoriaActiva } from '@/features/auditorias/AuditoriaActiva'
import { usePerfiles } from '@/features/auditorias/api'
import { check, supabase } from '@/lib/supabase'
import { cn, fechaHora } from '@/lib/utils'
import { importar } from '@/lib/modulos'
import { ACCIONES, cambios, MODULOS, nombreCampo, resumen, valorTexto } from './resumen'

const POR_PAGINA = 50
type Filtros = { alcance: 'activa' | 'todo'; tabla: string; accion: string; usuario: string; desde: string; hasta: string }
type Json = Record<string, unknown> | null

const TONO_ACCION: Record<string, 'green' | 'blue' | 'red'> = { INSERT: 'green', UPDATE: 'blue', DELETE: 'red' }

function consulta(f: Filtros, auditoriaId: string | undefined) {
  let q = supabase.from('v_bitacora').select('*', { count: 'exact' }).order('fecha', { ascending: false }).order('id', { ascending: false })
  if (f.alcance === 'activa' && auditoriaId) q = q.eq('auditoria_id', auditoriaId)
  if (f.tabla) q = q.eq('tabla', f.tabla)
  if (f.accion) q = q.eq('accion', f.accion)
  if (f.usuario) q = q.eq('usuario_id', f.usuario)
  if (f.desde) q = q.gte('fecha', new Date(`${f.desde}T00:00:00`).toISOString())
  if (f.hasta) q = q.lt('fecha', new Date(new Date(`${f.hasta}T00:00:00`).getTime() + 86400000).toISOString())
  return q
}

export function BitacoraPage() {
  const { esAdmin } = useAuth()
  const { activa } = useAuditoriaActiva()
  const perfiles = usePerfiles()
  const [f, setF] = useState<Filtros>({ alcance: 'activa', tabla: '', accion: '', usuario: '', desde: '', hasta: '' })
  const [pagina, setPagina] = useState(0)
  const [abierto, setAbierto] = useState<number | null>(null)
  const [exportando, setExportando] = useState(false)
  const alcance = !activa ? 'todo' : f.alcance

  const q = useQuery({
    queryKey: ['bitacora', activa?.id, { ...f, alcance }, pagina],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const r = await consulta({ ...f, alcance }, activa?.id).range(pagina * POR_PAGINA, pagina * POR_PAGINA + POR_PAGINA - 1)
      return { filas: check(r), total: r.count ?? 0 }
    },
  })
  const set = <K extends keyof Filtros>(k: K, v: Filtros[K]) => { setF((x) => ({ ...x, [k]: v })); setPagina(0) }
  const total = q.data?.total ?? 0
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))

  const exportar = async () => {
    setExportando(true)
    try {
      const filas = check(await consulta({ ...f, alcance }, activa?.id).limit(5000))
      const { default: ExcelJS } = await importar(() => import('exceljs'))
      const wb = new ExcelJS.Workbook()
      wb.creator = 'AutoAudit 365'
      const ws = wb.addWorksheet('Bitácora')
      ws.columns = [
        { header: 'Fecha', key: 'fecha', width: 20 }, { header: 'Usuario', key: 'usuario', width: 28 },
        { header: 'Módulo', key: 'modulo', width: 20 }, { header: 'Acción', key: 'accion', width: 12 },
        { header: 'Descripción', key: 'resumen', width: 70 }, { header: 'Cambios', key: 'cambios', width: 80 },
      ]
      ws.getRow(1).font = { bold: true }
      ws.views = [{ state: 'frozen', ySplit: 1 }]
      for (const b of filas) {
        ws.addRow({
          fecha: fechaHora(b.fecha), usuario: b.usuario_nombre ?? 'Sistema', modulo: MODULOS[b.tabla] ?? b.tabla,
          accion: ACCIONES[b.accion] ?? b.accion, resumen: resumen(b.tabla, b.accion, b.antes as Json, b.despues as Json),
          cambios: cambios(b.antes as Json, b.despues as Json).map((c) => `${nombreCampo(c.campo)}: ${valorTexto(c.antes)} → ${valorTexto(c.despues)}`).join('\n'),
        })
      }
      const buf = (await wb.xlsx.writeBuffer()) as ArrayBuffer
      saveAs(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        `bitacora-${alcance === 'activa' ? activa?.codigo : 'sistema'}.xlsx`)
      toast.success(`Bitácora exportada (${filas.length} registros)`)
    } catch (e) {
      toast.error('No se pudo exportar', { description: (e as Error).message })
    } finally {
      setExportando(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Bitácora"
        description="Registro automático e inalterable de las acciones realizadas en el sistema."
        actions={<Button variant="secondary" onClick={exportar} disabled={exportando || !total}>{exportando ? <Loader2 className="animate-spin" /> : <FileSpreadsheet />} Exportar a Excel</Button>}
      />
      <p className="-mt-3 mb-4 flex items-center gap-1.5 text-xs text-slate-500">
        <Lock className="size-3.5" /> Los registros los genera la base de datos y nadie puede modificarlos ni borrarlos desde la aplicación.
        {!esAdmin && ' Usted ve únicamente la actividad de las auditorías en las que participa.'}
      </p>

      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="Alcance" htmlFor="b-alc">
            <Select id="b-alc" value={alcance} onChange={(e) => set('alcance', e.target.value as Filtros['alcance'])} disabled={!activa}>
              {activa && <option value="activa">{activa.codigo}</option>}
              <option value="todo">{esAdmin ? 'Todo el sistema' : 'Todas mis auditorías'}</option>
            </Select>
          </Field>
          <Field label="Módulo" htmlFor="b-mod">
            <Select id="b-mod" value={f.tabla} onChange={(e) => set('tabla', e.target.value)}>
              <option value="">Todos</option>
              {Object.entries(MODULOS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
          <Field label="Acción" htmlFor="b-acc">
            <Select id="b-acc" value={f.accion} onChange={(e) => set('accion', e.target.value)}>
              <option value="">Todas</option>
              {Object.entries(ACCIONES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
          <Field label="Usuario" htmlFor="b-usr">
            <Select id="b-usr" value={f.usuario} onChange={(e) => set('usuario', e.target.value)}>
              <option value="">Todos</option>
              {perfiles.data?.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </Select>
          </Field>
          <Field label="Desde" htmlFor="b-desde"><Input id="b-desde" type="date" value={f.desde} onChange={(e) => set('desde', e.target.value)} /></Field>
          <Field label="Hasta" htmlFor="b-hasta"><Input id="b-hasta" type="date" value={f.hasta} onChange={(e) => set('hasta', e.target.value)} /></Field>
        </div>
      </Card>

      {q.isLoading && <Loading />}
      {q.error && <ErrorState error={q.error} />}
      {q.data && (
        <Card>
          {q.data.filas.length === 0 ? (
            <EmptyState icon={History} title="Sin registros" description="No hay actividad que coincida con los filtros." />
          ) : (
            <>
              <Table>
                <THead><TR><TH className="w-40">Fecha</TH><TH>Usuario</TH><TH>Módulo</TH><TH>Acción</TH><TH>Descripción</TH><TH /></TR></THead>
                <TBody>
                  {q.data.filas.map((b) => {
                    const c = cambios(b.antes as Json, b.despues as Json)
                    const abiertoFila = abierto === b.id
                    return (
                      <Fragment key={b.id}>
                        <TR className={cn('cursor-pointer hover:bg-slate-50', abiertoFila && 'bg-slate-50')} onClick={() => setAbierto(abiertoFila ? null : b.id)}>
                          <TD className="whitespace-nowrap tabular-nums">{fechaHora(b.fecha)}</TD>
                          <TD className="whitespace-nowrap">{b.usuario_nombre ?? <span className="text-slate-400">Sistema</span>}</TD>
                          <TD className="whitespace-nowrap">{MODULOS[b.tabla] ?? b.tabla}</TD>
                          <TD><Badge tone={TONO_ACCION[b.accion] ?? 'neutral'}>{ACCIONES[b.accion] ?? b.accion}</Badge></TD>
                          <TD className="max-w-xl"><span className="line-clamp-2">{resumen(b.tabla, b.accion, b.antes as Json, b.despues as Json).replace(/^\S+ · /, '')}</span></TD>
                          <TD><ChevronDown className={cn('size-4 text-slate-400 transition-transform', abiertoFila && 'rotate-180')} aria-label="Ver detalle" /></TD>
                        </TR>
                        {abiertoFila && (
                          <TR className="bg-slate-50">
                            <TD colSpan={6} className="pt-0">
                              {b.accion === 'UPDATE' ? (
                                c.length ? (
                                  <table className="w-full text-xs" aria-label="Cambios">
                                    <thead><tr className="text-left text-slate-500"><th className="py-1 pr-4 font-medium">Campo</th><th className="py-1 pr-4 font-medium">Antes</th><th className="py-1 font-medium">Después</th></tr></thead>
                                    <tbody>
                                      {c.map((x) => (
                                        <tr key={x.campo} className="border-t border-line align-top">
                                          <td className="py-1.5 pr-4 font-medium text-slate-700">{nombreCampo(x.campo)}</td>
                                          <td className="py-1.5 pr-4 text-slate-500 line-through decoration-slate-300">{valorTexto(x.antes)}</td>
                                          <td className="py-1.5 text-slate-900">{valorTexto(x.despues)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                ) : <p className="text-xs text-slate-500">Solo cambiaron campos técnicos (fechas de actualización).</p>
                              ) : (
                                <dl className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
                                  {Object.entries(((b.despues ?? b.antes) as Record<string, unknown>) ?? {})
                                    .filter(([k, v]) => v !== null && v !== '' && !['id', 'auditoria_id', 'created_at', 'updated_at'].includes(k))
                                    .map(([k, v]) => (
                                      <div key={k} className="flex gap-2"><dt className="shrink-0 font-medium text-slate-600">{nombreCampo(k)}:</dt><dd className="text-slate-800">{valorTexto(v)}</dd></div>
                                    ))}
                                </dl>
                              )}
                            </TD>
                          </TR>
                        )}
                      </Fragment>
                    )
                  })}
                </TBody>
              </Table>
              <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-slate-600">
                <span>{total} registro(s) · página {pagina + 1} de {paginas}</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}><ChevronLeft /> Anterior</Button>
                  <Button size="sm" variant="secondary" disabled={pagina + 1 >= paginas} onClick={() => setPagina((p) => p + 1)}>Siguiente <ChevronRight /></Button>
                </div>
              </div>
            </>
          )}
        </Card>
      )}
    </>
  )
}
