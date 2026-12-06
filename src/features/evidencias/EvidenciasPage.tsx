import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ExternalLink, Paperclip, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { DemoBanner, EmptyState, ErrorState, Loading, PageHeader, SourceBadge } from '@/components/shared'
import { useAuditoriaActiva, usePuedeEditar } from '@/features/auditorias/AuditoriaActiva'
import { TIPO_EVIDENCIA } from '@/lib/labels'
import { fecha } from '@/lib/utils'
import { abrirArchivo, tamanoLegible, useEliminarEvidencia, useEvidencias } from './api'
import { EvidenciaDialog } from './EvidenciaDialog'

export function EvidenciasPage() {
  const { activa, cargando } = useAuditoriaActiva()
  const editable = usePuedeEditar(activa)
  const q = useEvidencias(activa?.id)
  const eliminar = useEliminarEvidencia(activa?.id ?? '')
  const [nueva, setNueva] = useState(false)

  if (cargando) return <Loading />
  if (!activa) {
    return (
      <>
        <PageHeader title="Evidencias" />
        <Card><EmptyState icon={Paperclip} title="No hay una auditoría activa"
          action={<Link className="text-sm text-blue-600 hover:underline" to="/auditorias">Ir a Auditorías</Link>} /></Card>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Evidencias"
        description={`${activa.codigo} · ${activa.empresas?.nombre ?? ''} — Archivos y registros que respaldan las respuestas y hallazgos.`}
        actions={editable && <Button onClick={() => setNueva(true)}><Plus /> Registrar evidencia</Button>}
      />
      {activa.es_demo && <DemoBanner className="mb-4" />}
      {q.isLoading && <Loading />}
      {q.error && <ErrorState error={q.error} />}
      {q.data && (
        <Card>
          {q.data.length === 0 ? (
            <EmptyState icon={Paperclip} title="Sin evidencias registradas"
              description="Puede adjuntar evidencias directamente desde cada pregunta del checklist o registrarlas aquí." />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Código</TH><TH>Evidencia</TH><TH>Tipo</TH><TH>Archivo</TH><TH>Respalda a</TH><TH>Origen</TH><TH>Obtenida</TH><TH />
                </tr>
              </THead>
              <TBody>
                {q.data.map((e) => (
                  <TR key={e.id}>
                    <TD className="font-medium whitespace-nowrap text-navy-900">{e.codigo}</TD>
                    <TD className="max-w-sm">
                      <p className="font-medium text-slate-800">{e.titulo}</p>
                      {e.descripcion && <p className="mt-0.5 text-xs text-slate-500">{e.descripcion}</p>}
                      {e.controles && <p className="mt-1 font-mono text-[11px] text-blue-800">{e.controles.codigo} · <span className="font-sans">{e.controles.titulo}</span></p>}
                    </TD>
                    <TD className="text-xs whitespace-nowrap">{TIPO_EVIDENCIA[e.tipo] ?? e.tipo}</TD>
                    <TD className="text-xs">
                      {e.archivo_path ? (
                        <button className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                          onClick={() => abrirArchivo(e.archivo_path!).catch((err) => toast.error(err.message))}>
                          <ExternalLink className="size-3" /> {e.archivo_nombre}
                          <span className="text-slate-400">({tamanoLegible(e.archivo_tamano)})</span>
                        </button>
                      ) : <span className="text-slate-400">Sin archivo</span>}
                    </TD>
                    <TD className="max-w-xs text-xs">
                      {e.evidencia_preguntas.length === 0 && e.evidencia_hallazgos.length === 0 && <span className="text-amber-700">Sin vincular</span>}
                      <ul className="grid gap-0.5">
                        {e.evidencia_preguntas.map((v) => (
                          <li key={v.pregunta_id} className="line-clamp-2" title={v.preguntas?.texto}>
                            {v.preguntas?.controles?.codigo && <span className="font-mono text-blue-800">{v.preguntas.controles.codigo} </span>}
                            {v.preguntas?.texto}
                          </li>
                        ))}
                        {e.evidencia_hallazgos.map((v) => (
                          <li key={v.hallazgo_id}><strong>{v.hallazgos?.codigo}</strong> {v.hallazgos?.titulo}</li>
                        ))}
                      </ul>
                    </TD>
                    <TD><SourceBadge fuente={e.fuente_dato} /></TD>
                    <TD className="text-xs whitespace-nowrap text-slate-500">
                      {fecha(e.fecha_obtencion)}
                      {e.responsable && <p>{e.responsable}</p>}
                    </TD>
                    <TD className="text-right">
                      {editable && (
                        <button aria-label={`Eliminar ${e.codigo}`} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          onClick={() => {
                            if (confirm(`¿Eliminar la evidencia ${e.codigo}${e.archivo_nombre ? ' y su archivo' : ''}? Queda registrado en la bitácora.`))
                              eliminar.mutate({ id: e.id, archivo_path: e.archivo_path }, {
                                onSuccess: () => toast.success('Evidencia eliminada'), onError: (err) => toast.error(err.message),
                              })
                          }}>
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
      )}
      {editable && <EvidenciaDialog open={nueva} onOpenChange={setNueva} auditoriaId={activa.id} />}
    </>
  )
}
