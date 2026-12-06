import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { FlaskConical, FolderKanban, Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { AuditStatusBadge, EmptyState, ErrorState, Loading, PageHeader, ProgressBar } from '@/components/shared'
import { useAuth } from '@/features/auth/AuthProvider'
import { check, supabase } from '@/lib/supabase'
import { TIPO_ORGANIZACION } from '@/lib/labels'
import { fecha } from '@/lib/utils'
import { useAuditoriaActiva, useAuditorias } from './AuditoriaActiva'
import { NuevaAuditoriaDialog } from './NuevaAuditoriaDialog'

export function AuditoriasPage() {
  const { puedeEditar, esAdmin } = useAuth()
  const qc = useQueryClient()
  const q = useAuditorias()
  const { activa, setActivaId } = useAuditoriaActiva()
  const [nueva, setNueva] = useState(false)
  const cump = useQuery({
    queryKey: ['cumplimiento-auditorias'],
    queryFn: async () => check(await supabase.from('v_cumplimiento_auditoria').select('auditoria_id, pct, total, sin_responder')),
  })
  const hayDemo = (q.data ?? []).some((a) => a.es_demo)
  const demo = useMutation({
    mutationFn: async () => check(await supabase.rpc('crear_auditoria_demo', {})) as string,
    onSuccess: (id) => {
      qc.invalidateQueries()
      setActivaId(id)
      toast.success('Auditoría de demostración creada', { description: 'Contiene datos marcados como reportados o de demostración.' })
    },
    onError: (e) => toast.error('No se pudo crear la demostración', { description: e.message }),
  })
  const cumpPor = new Map((cump.data ?? []).map((c) => [c.auditoria_id, c]))

  return (
    <>
      <PageHeader
        title="Auditorías"
        description="Registre auditorías y seleccione la auditoría activa con la que trabajará en los demás módulos."
        actions={
          <>
            {esAdmin && q.data && (
              <Button variant="secondary" disabled={hayDemo || demo.isPending} onClick={() => demo.mutate()}
                title={hayDemo ? 'Ya existe una auditoría de demostración' : 'Crea la auditoría de ejemplo de Empire Electronics'}>
                {demo.isPending ? <Loader2 className="animate-spin" /> : <FlaskConical />} Cargar demostración
              </Button>
            )}
            {puedeEditar && (
              <Button onClick={() => setNueva(true)}>
                <Plus /> Nueva auditoría
              </Button>
            )}
          </>
        }
      />
      {q.isLoading && <Loading />}
      {q.error && <ErrorState error={q.error} />}
      {q.data && (
        <Card>
          {q.data.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="Aún no hay auditorías"
              description={puedeEditar ? 'Cree la primera auditoría para comenzar.' : 'No tiene auditorías asignadas.'}
              action={puedeEditar && <Button onClick={() => setNueva(true)}><Plus /> Nueva auditoría</Button>}
            />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Código</TH>
                  <TH>Organización</TH>
                  <TH>Título</TH>
                  <TH>Estado</TH>
                  <TH>Fechas</TH>
                  <TH className="w-44">Cumplimiento</TH>
                  <TH className="text-right">Acciones</TH>
                </tr>
              </THead>
              <TBody>
                {q.data.map((a) => {
                  const c = cumpPor.get(a.id)
                  return (
                    <TR key={a.id}>
                      <TD className="font-medium whitespace-nowrap text-navy-900">
                        <Link to={`/auditorias/${a.id}`} className="hover:text-blue-700 hover:underline">
                          {a.codigo}
                        </Link>
                        {a.es_demo && (
                          <Badge tone="violet" className="ml-2">
                            <FlaskConical aria-hidden /> Demo
                          </Badge>
                        )}
                      </TD>
                      <TD>
                        <p className="font-medium text-slate-800">{a.empresas?.nombre}</p>
                        <p className="text-xs text-slate-500">
                          {a.empresas ? TIPO_ORGANIZACION[a.empresas.tipo_organizacion].label : ''}
                          {a.plantas ? ` · ${a.plantas.nombre}` : ''}
                        </p>
                      </TD>
                      <TD className="max-w-xs">{a.titulo}</TD>
                      <TD><AuditStatusBadge estado={a.estado} /></TD>
                      <TD className="text-xs whitespace-nowrap text-slate-500">
                        {fecha(a.fecha_inicio)} – {fecha(a.fecha_fin)}
                      </TD>
                      <TD>
                        {c?.total ? <ProgressBar value={c.pct === null ? null : Number(c.pct)} /> : <span className="text-xs text-slate-400">Sin checklist</span>}
                      </TD>
                      <TD className="text-right whitespace-nowrap">
                        {activa?.id === a.id ? (
                          <Badge tone="blue">Activa</Badge>
                        ) : (
                          <Button variant="ghost" size="sm" onClick={() => setActivaId(a.id)}>
                            Activar
                          </Button>
                        )}
                        <Link to={`/auditorias/${a.id}`} className="ml-1 inline-flex h-8 items-center rounded-md px-3 text-xs font-medium text-blue-700 hover:bg-blue-50">
                          Ver detalle
                        </Link>
                      </TD>
                    </TR>
                  )
                })}
              </TBody>
            </Table>
          )}
        </Card>
      )}
      <NuevaAuditoriaDialog open={nueva} onOpenChange={setNueva} />
    </>
  )
}
