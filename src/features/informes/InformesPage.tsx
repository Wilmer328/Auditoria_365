import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { saveAs } from 'file-saver'
import { toast } from 'sonner'
import { AlertTriangle, CheckCircle2, FileDown, FileText, History, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardBody, CardHeader } from '@/components/ui/card'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { DemoBanner, EmptyState, ErrorState, Loading, PageHeader } from '@/components/shared'
import { useAuth } from '@/features/auth/AuthProvider'
import { useAuditoriaActiva } from '@/features/auditorias/AuditoriaActiva'
import { SinAuditoria } from '@/features/hallazgos/HallazgosPage'
import { check, supabase } from '@/lib/supabase'
import { fechaHora } from '@/lib/utils'
import { cargarDatosInforme } from './cargar'
import { graficoCumplimiento, graficoRiesgos } from './graficos'
import { construirInforme, fmt, type OpcionesInforme } from './modelo'
import { anexos, nombreArchivo, secciones } from './textos'

type Formato = 'pdf' | 'docx'

function useHistorialInformes(auditoriaId?: string) {
  return useQuery({
    queryKey: ['informes', auditoriaId],
    enabled: !!auditoriaId,
    queryFn: async () =>
      check(await supabase.from('informes_generados').select('id, formato, created_at, perfiles(nombre)')
        .eq('auditoria_id', auditoriaId!).order('created_at', { ascending: false }).limit(20)),
  })
}

export function InformesPage() {
  const { activa, cargando } = useAuditoriaActiva()
  const { perfil } = useAuth()
  const qc = useQueryClient()
  const [op, setOp] = useState<OpcionesInforme>({ incluirBorradores: false, incluirAnexoChecklist: true, incluirAnexoEvidencias: true })
  const nombre = perfil?.nombre ?? 'Usuario'

  const datos = useQuery({
    queryKey: ['informe-datos', activa?.id],
    enabled: !!activa,
    queryFn: () => cargarDatosInforme(activa!.id, nombre),
  })
  const historial = useHistorialInformes(activa?.id)
  const vista = useMemo(() => (datos.data ? construirInforme(datos.data, op) : null), [datos.data, op])

  const generar = useMutation({
    mutationFn: async (formato: Formato) => {
      // Datos frescos en el momento de emitir
      const d = await cargarDatosInforme(activa!.id, nombre)
      const inf = construirInforme(d, op)
      const graficos = { cumplimiento: graficoCumplimiento(inf.cumplimiento.porCategoria), riesgos: graficoRiesgos(inf.riesgosPorNivel) }
      const blob = formato === 'pdf'
        ? await (await import('./pdf')).generarPdf(inf, graficos)
        : await (await import('./docx')).generarDocx(inf, graficos)
      saveAs(blob, nombreArchivo(inf, formato))
      check(await supabase.from('informes_generados').insert({ auditoria_id: activa!.id, formato }).select('id'))
    },
    onSuccess: (_, formato) => {
      toast.success(`Informe ${formato === 'pdf' ? 'PDF' : 'Word'} generado`)
      qc.invalidateQueries({ queryKey: ['informes', activa?.id] })
      qc.invalidateQueries({ queryKey: ['informe-datos', activa?.id] })
    },
    onError: (e) => toast.error('No se pudo generar el informe', { description: e instanceof Error ? e.message : String(e) }),
  })

  if (cargando) return <Loading />
  if (!activa) return <SinAuditoria titulo="Informes" />

  const opcion = (k: keyof OpcionesInforme, label: string, ayuda: string) => (
    <label className="flex cursor-pointer items-start gap-3 rounded-md border border-line p-3 hover:bg-slate-50">
      <input type="checkbox" className="mt-0.5 accent-blue-600" checked={op[k]} onChange={(e) => setOp({ ...op, [k]: e.target.checked })} />
      <span>
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        <span className="block text-xs text-slate-500">{ayuda}</span>
      </span>
    </label>
  )

  return (
    <>
      <PageHeader
        title="Informes"
        description={`Genere el informe de ${activa.codigo} en PDF o Word a partir de los datos registrados.`}
      />
      {activa.es_demo && <DemoBanner className="mb-4" />}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Contenido del informe" description="Por defecto solo se incluye lo validado por el auditor." />
            <CardBody className="grid gap-2 sm:grid-cols-1">
              {opcion('incluirBorradores', 'Incluir hallazgos y riesgos pendientes de validación',
                'Se marcarán como "Pendiente de validación" y el informe llevará un aviso en la portada.')}
              {opcion('incluirAnexoChecklist', 'Anexo: checklist completo', 'Todas las preguntas con su respuesta, observación, origen del dato y evidencias.')}
              {opcion('incluirAnexoEvidencias', 'Anexo: registro de evidencias', 'Listado de evidencias con tipo, fecha, origen y a qué están vinculadas.')}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Vista previa del contenido" description="Secciones y cifras que tendrá el documento con las opciones actuales." />
            <CardBody>
              {datos.isLoading && <Loading label="Reuniendo datos de la auditoría…" />}
              {datos.error && <ErrorState error={datos.error} />}
              {vista && (
                <>
                  <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      ['Cumplimiento', fmt(vista.cumplimiento.pct)],
                      ['Hallazgos', vista.hallazgos.length],
                      ['Riesgos', vista.riesgos.length],
                      ['Acciones del plan', vista.plan.length],
                    ].map(([l, v]) => (
                      <div key={l} className="rounded-md bg-slate-50 px-3 py-2">
                        <dt className="text-xs text-slate-500">{l}</dt>
                        <dd className="text-lg font-semibold text-navy-900">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <ol className="space-y-1 text-sm text-slate-700 sm:columns-2">
                    <li className="text-slate-500">Portada</li>
                    {secciones(vista).map((s) => <li key={s.id}>{s.titulo}</li>)}
                    {anexos(vista).map((a) => <li key={a.id}>{a.titulo}</li>)}
                  </ol>
                </>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Generar" />
            <CardBody className="space-y-3">
              {vista && vista.advertencias.length > 0 ? (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3" role="status" aria-label="Advertencias antes de generar">
                  <p className="mb-1 flex items-center gap-1.5 text-sm font-medium text-amber-900">
                    <AlertTriangle className="size-4" /> Revise antes de generar
                  </p>
                  <ul className="list-disc space-y-1 pl-5 text-xs text-amber-900">
                    {vista.advertencias.map((a) => <li key={a}>{a}</li>)}
                  </ul>
                  <p className="mt-2 text-xs text-amber-800">
                    Puede completar la información en <Link className="underline" to="/hallazgos">Hallazgos</Link>,{' '}
                    <Link className="underline" to="/checklist">Checklist</Link> o el{' '}
                    <Link className="underline" to={`/auditorias/${activa.id}`}>detalle de la auditoría</Link>.
                  </p>
                </div>
              ) : vista ? (
                <p className="flex items-center gap-1.5 rounded-md bg-green-50 p-3 text-sm text-green-800">
                  <CheckCircle2 className="size-4" /> Sin advertencias.
                </p>
              ) : null}
              <Button className="w-full" disabled={!vista || generar.isPending} onClick={() => generar.mutate('pdf')}>
                {generar.isPending && generar.variables === 'pdf' ? <Loader2 className="animate-spin" /> : <FileDown />} Descargar PDF
              </Button>
              <Button className="w-full" variant="secondary" disabled={!vista || generar.isPending} onClick={() => generar.mutate('docx')}>
                {generar.isPending && generar.variables === 'docx' ? <Loader2 className="animate-spin" /> : <FileText />} Descargar Word
              </Button>
              <p className="text-xs text-slate-500">
                El informe se genera en su navegador con los datos vigentes. Los textos automáticos se señalan como tales y deben ser revisados por el auditor.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Informes emitidos" description="Registro de cada generación (queda en la bitácora)." />
            {historial.isLoading ? <Loading /> : historial.data?.length ? (
              <Table>
                <THead><TR><TH>Fecha</TH><TH>Formato</TH><TH>Por</TH></TR></THead>
                <TBody>
                  {historial.data.map((h) => (
                    <TR key={h.id}>
                      <TD className="whitespace-nowrap">{fechaHora(h.created_at)}</TD>
                      <TD>{h.formato === 'pdf' ? 'PDF' : 'Word'}</TD>
                      <TD>{h.perfiles?.nombre ?? '—'}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            ) : <EmptyState icon={History} title="Aún no se han generado informes" />}
          </Card>
        </div>
      </div>
    </>
  )
}
