import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { ArrowLeft, ListChecks, Loader2, Save, Trash2, UserPlus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardBody, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { AuditStatusBadge, DemoBanner, ErrorState, Loading, PageHeader } from '@/components/shared'
import { useAuth } from '@/features/auth/AuthProvider'
import {
  ESTADO_AUDITORIA,
  ROL_MIEMBRO,
  ROL_USUARIO,
  TIPO_ORGANIZACION,
  type EstadoAuditoria,
  type RolMiembro,
  type TipoOrganizacion,
} from '@/lib/labels'
import { fechaHora } from '@/lib/utils'
import { useAuditoriaActiva, usePuedeEditar } from './AuditoriaActiva'
import { useActualizarAuditoria, useActualizarEmpresa, useAuditoria, useEliminarAuditoria, useMiembros, usePerfiles } from './api'

export function AuditoriaDetallePage() {
  const { id } = useParams()
  const q = useAuditoria(id)
  const { auditorias, setActivaId, activa } = useAuditoriaActiva()
  const resumen = auditorias.find((a) => a.id === id)
  const puedeEditar = usePuedeEditar(resumen)
  const { esAdmin, perfil } = useAuth()
  const eliminar = useEliminarAuditoria()
  const navigate = useNavigate()

  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorState error={q.error} />
  const a = q.data!

  const borrar = async () => {
    if (!confirm(`¿Eliminar definitivamente la auditoría ${a.codigo} con todo su checklist, evidencias, hallazgos y riesgos? Esta acción queda registrada en la bitácora.`)) return
    try {
      await eliminar.mutateAsync(a.id)
      toast.success('Auditoría eliminada')
      navigate('/auditorias')
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  return (
    <>
      <Link to="/auditorias" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Auditorías
      </Link>
      <PageHeader
        title={`${a.codigo} · ${a.empresas?.nombre ?? ''}`}
        description={a.titulo}
        actions={
          <>
            {activa?.id !== a.id && (
              <Button variant="secondary" onClick={() => setActivaId(a.id)}>
                Usar como auditoría activa
              </Button>
            )}
            <Link to="/checklist" onClick={() => setActivaId(a.id)}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-medium text-white shadow-sm hover:bg-blue-700">
              <ListChecks className="size-4" /> Ir al checklist
            </Link>
          </>
        }
      />
      {a.es_demo && <DemoBanner className="mb-6" />}
      {!puedeEditar && (
        <p className="mb-4 rounded-md border border-line bg-white px-3 py-2 text-xs text-slate-600">
          Modo de solo lectura: su rol en esta auditoría no permite modificarla.
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="grid gap-6 xl:col-span-2">
          <InformacionGeneral auditoria={a} editable={puedeEditar} />
        </div>
        <div className="grid content-start gap-6">
          <EstadoCard id={a.id} estado={a.estado} editable={puedeEditar} creada={a.created_at} actualizada={a.updated_at} />
          <OrganizacionCard empresa={a.empresas} planta={a.plantas?.nombre} editable={puedeEditar} />
          <EquipoCard auditoria={a} esLider={esAdmin || (perfil?.rol === 'auditor' && a.auditoria_miembros.some((m) => m.usuario_id === perfil.id && m.rol_en_auditoria === 'lider'))} />
          {esAdmin && (
            <Card>
              <CardHeader title="Zona de administración" />
              <CardBody>
                <Button variant="danger" size="sm" onClick={borrar} disabled={eliminar.isPending}>
                  <Trash2 /> Eliminar auditoría
                </Button>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}

type Detalle = NonNullable<ReturnType<typeof useAuditoria>['data']>

function InformacionGeneral({ auditoria: a, editable }: { auditoria: Detalle; editable: boolean }) {
  const actualizar = useActualizarAuditoria(a.id)
  const campos = {
    titulo: a.titulo,
    areas: a.areas ?? '',
    objetivos: a.objetivos ?? '',
    alcance: a.alcance ?? '',
    metodologia: a.metodologia,
    auditor_responsable: a.auditor_responsable ?? '',
    personal_auditado: a.personal_auditado ?? '',
    fecha_inicio: a.fecha_inicio ?? '',
    fecha_fin: a.fecha_fin ?? '',
    resumen_ejecutivo: a.resumen_ejecutivo ?? '',
    conclusiones: a.conclusiones ?? '',
  }
  const { register, handleSubmit, reset, formState } = useForm({ defaultValues: campos })
  useEffect(() => reset(campos), [a.updated_at]) // eslint-disable-line react-hooks/exhaustive-deps

  const guardar = handleSubmit(async (d) => {
    if (d.titulo.trim().length < 5) return toast.error('El título debe tener al menos 5 caracteres')
    if (d.fecha_inicio && d.fecha_fin && d.fecha_fin < d.fecha_inicio) return toast.error('La fecha de fin no puede ser anterior al inicio')
    try {
      const nulos = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, typeof v === 'string' && v.trim() === '' ? null : v]))
      await actualizar.mutateAsync({ ...nulos, titulo: d.titulo.trim(), metodologia: d.metodologia || campos.metodologia })
      toast.success('Cambios guardados')
    } catch (e) {
      toast.error('No se pudo guardar', { description: (e as Error).message })
    }
  })

  return (
    <Card>
      <CardHeader
        title="Información general"
        description="Estos datos se usan en la portada y las secciones iniciales del informe."
        action={
          editable && (
            <Button size="sm" onClick={guardar} disabled={!formState.isDirty || actualizar.isPending}>
              {actualizar.isPending ? <Loader2 className="animate-spin" /> : <Save />} Guardar
            </Button>
          )
        }
      />
      <CardBody>
        <fieldset disabled={!editable} className="grid gap-4">
          <Field label="Título" htmlFor="d-titulo"><Input id="d-titulo" {...register('titulo')} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Auditor responsable" htmlFor="d-aud"><Input id="d-aud" {...register('auditor_responsable')} /></Field>
            <Field label="Personal auditado / contactos" htmlFor="d-pers"><Input id="d-pers" {...register('personal_auditado')} /></Field>
            <Field label="Fecha de inicio" htmlFor="d-fi"><Input id="d-fi" type="date" {...register('fecha_inicio')} /></Field>
            <Field label="Fecha de fin" htmlFor="d-ff"><Input id="d-ff" type="date" {...register('fecha_fin')} /></Field>
          </div>
          <Field label="Áreas evaluadas" htmlFor="d-areas"><Input id="d-areas" {...register('areas')} /></Field>
          <Field label="Objetivos" htmlFor="d-obj"><Textarea id="d-obj" rows={4} {...register('objetivos')} /></Field>
          <Field label="Alcance" htmlFor="d-alc"><Textarea id="d-alc" rows={3} {...register('alcance')} /></Field>
          <Field label="Metodología" htmlFor="d-met"><Textarea id="d-met" rows={3} {...register('metodologia')} /></Field>
          <Field label="Resumen ejecutivo" htmlFor="d-res" hint="Redactado por el auditor. Si se deja vacío, el informe propondrá uno automático basado en los resultados.">
            <Textarea id="d-res" rows={4} {...register('resumen_ejecutivo')} />
          </Field>
          <Field label="Conclusiones" htmlFor="d-con" hint="Criterio profesional del auditor para el cierre del informe.">
            <Textarea id="d-con" rows={4} {...register('conclusiones')} />
          </Field>
        </fieldset>
      </CardBody>
    </Card>
  )
}

function EstadoCard({ id, estado, editable, creada, actualizada }: { id: string; estado: EstadoAuditoria; editable: boolean; creada: string; actualizada: string }) {
  const actualizar = useActualizarAuditoria(id)
  return (
    <Card>
      <CardHeader title="Estado" action={<AuditStatusBadge estado={estado} />} />
      <CardBody className="grid gap-3">
        <Select
          aria-label="Cambiar estado"
          value={estado}
          disabled={!editable || actualizar.isPending}
          onChange={async (e) => {
            try {
              await actualizar.mutateAsync({ estado: e.target.value as EstadoAuditoria })
              toast.success('Estado actualizado')
            } catch (err) {
              toast.error((err as Error).message)
            }
          }}
        >
          {(Object.keys(ESTADO_AUDITORIA) as EstadoAuditoria[]).map((s) => (
            <option key={s} value={s}>{ESTADO_AUDITORIA[s]}</option>
          ))}
        </Select>
        <dl className="grid grid-cols-2 gap-1 text-xs text-slate-500">
          <dt>Creada</dt><dd className="text-right">{fechaHora(creada)}</dd>
          <dt>Última modificación</dt><dd className="text-right">{fechaHora(actualizada)}</dd>
        </dl>
      </CardBody>
    </Card>
  )
}

function OrganizacionCard({ empresa, planta, editable }: { empresa: Detalle['empresas']; planta?: string; editable: boolean }) {
  const actualizar = useActualizarEmpresa()
  if (!empresa) return null
  return (
    <Card>
      <CardHeader title="Organización" />
      <CardBody className="grid gap-3 text-sm">
        <div>
          <p className="font-medium text-slate-900">{empresa.nombre}</p>
          <p className="text-xs text-slate-500">{[empresa.sector, planta].filter(Boolean).join(' · ') || '—'}</p>
        </div>
        <Field label="Tipo de organización" htmlFor="tipo-org" hint={TIPO_ORGANIZACION[empresa.tipo_organizacion].ayuda}>
          <Select
            id="tipo-org"
            value={empresa.tipo_organizacion}
            disabled={!editable || actualizar.isPending}
            onChange={async (e) => {
              try {
                await actualizar.mutateAsync({ id: empresa.id, tipo_organizacion: e.target.value as TipoOrganizacion })
                toast.success('Tipo de organización actualizado')
              } catch (err) {
                toast.error((err as Error).message)
              }
            }}
          >
            {(Object.keys(TIPO_ORGANIZACION) as TipoOrganizacion[]).map((t) => (
              <option key={t} value={t}>{TIPO_ORGANIZACION[t].label}</option>
            ))}
          </Select>
        </Field>
      </CardBody>
    </Card>
  )
}

function EquipoCard({ auditoria: a, esLider }: { auditoria: Detalle; esLider: boolean }) {
  const perfiles = usePerfiles()
  const { agregar, quitar } = useMiembros(a.id)
  const [usuario, setUsuario] = useState('')
  const [rol, setRol] = useState<RolMiembro>('auditor')
  const miembros = new Set(a.auditoria_miembros.map((m) => m.usuario_id))
  const disponibles = (perfiles.data ?? []).filter((p) => p.activo && !miembros.has(p.id))

  return (
    <Card>
      <CardHeader title="Equipo de la auditoría" description="Solo los miembros pueden ver esta auditoría." />
      <CardBody className="grid gap-3">
        <ul className="divide-y divide-line">
          {a.auditoria_miembros.map((m) => (
            <li key={m.usuario_id} className="flex items-center justify-between gap-2 py-2 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-800">{m.perfiles?.nombre}</p>
                <p className="truncate text-xs text-slate-500">
                  {m.perfiles ? ROL_USUARIO[m.perfiles.rol] : ''} · {m.perfiles?.email}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Badge tone={m.rol_en_auditoria === 'lider' ? 'navy' : 'neutral'}>{ROL_MIEMBRO[m.rol_en_auditoria]}</Badge>
                {esLider && m.rol_en_auditoria !== 'lider' && (
                  <button
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                    aria-label={`Quitar a ${m.perfiles?.nombre}`}
                    onClick={() => quitar.mutate(m.usuario_id, { onError: (e) => toast.error(e.message) })}
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        {esLider && (
          <div className="grid gap-2 border-t border-line pt-3">
            <Select aria-label="Usuario" value={usuario} onChange={(e) => setUsuario(e.target.value)}>
              <option value="">Seleccionar usuario…</option>
              {disponibles.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre} ({ROL_USUARIO[p.rol]})</option>
              ))}
            </Select>
            <div className="flex gap-2">
              <Select aria-label="Rol en la auditoría" value={rol} onChange={(e) => setRol(e.target.value as RolMiembro)}>
                {(Object.keys(ROL_MIEMBRO) as RolMiembro[]).map((r) => (
                  <option key={r} value={r}>{ROL_MIEMBRO[r]}</option>
                ))}
              </Select>
              <Button
                size="md"
                disabled={!usuario || agregar.isPending}
                onClick={() =>
                  agregar.mutate(
                    { usuario_id: usuario, rol_en_auditoria: rol },
                    { onSuccess: () => { setUsuario(''); toast.success('Miembro agregado') }, onError: (e) => toast.error(e.message) },
                  )
                }
              >
                <UserPlus /> Agregar
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              Un usuario con rol global «Consulta» solo podrá leer, aunque se le asigne rol de auditor.
            </p>
          </div>
        )}
      </CardBody>
    </Card>
  )
}
