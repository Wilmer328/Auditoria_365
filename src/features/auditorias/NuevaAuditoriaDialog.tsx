import { useEffect, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { CheckCircle2, FileSpreadsheet, Loader2, Star } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { TIPO_ORGANIZACION, type TipoOrganizacion } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { useCrearAuditoria, useEmpresas, usePlantillas } from './api'
import { useAuditoriaActiva } from './AuditoriaActiva'
import { useAuth } from '@/features/auth/AuthProvider'

const TIPOS = Object.keys(TIPO_ORGANIZACION) as TipoOrganizacion[]

const esquema = z
  .object({
    empresaId: z.string(), // '' = nueva
    empresaNombre: z.string().trim().max(150),
    tipo: z.enum(['pyme', 'educativa', 'establecida']),
    sector: z.string().trim().max(150),
    sede: z.string().trim().max(150),
    titulo: z.string().trim().min(5, 'Mínimo 5 caracteres').max(200),
    areas: z.string().trim().max(500),
    objetivos: z.string().trim().max(3000),
    alcance: z.string().trim().max(3000),
    auditor_responsable: z.string().trim().max(150),
    personal_auditado: z.string().trim().max(500),
    fecha_inicio: z.string(),
    fecha_fin: z.string(),
    plantillaId: z.string(), // '' = sin plantilla
  })
  .superRefine((d, ctx) => {
    if (!d.empresaId && d.empresaNombre.length < 2)
      ctx.addIssue({ code: 'custom', path: ['empresaNombre'], message: 'Indique el nombre de la organización' })
    if (d.fecha_inicio && d.fecha_fin && d.fecha_fin < d.fecha_inicio)
      ctx.addIssue({ code: 'custom', path: ['fecha_fin'], message: 'La fecha de fin no puede ser anterior al inicio' })
  })
type Datos = z.infer<typeof esquema>

export function NuevaAuditoriaDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { perfil } = useAuth()
  const empresas = useEmpresas()
  const plantillas = usePlantillas()
  const crear = useCrearAuditoria()
  const { setActivaId } = useAuditoriaActiva()

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<Datos>({
    resolver: zodResolver(esquema),
    defaultValues: {
      empresaId: '',
      empresaNombre: '',
      tipo: 'pyme',
      sector: '',
      sede: '',
      titulo: 'Auditoría de seguridad informática',
      areas: '',
      objetivos:
        '1. Evaluar los controles de seguridad de la información de la organización.\n2. Identificar y clasificar los riesgos tecnológicos.\n3. Emitir recomendaciones alineadas con ISO/IEC 27001:2022 y COBIT 2019.',
      alcance: '',
      auditor_responsable: perfil?.nombre ?? '',
      personal_auditado: '',
      fecha_inicio: new Date().toISOString().slice(0, 10),
      fecha_fin: '',
      plantillaId: '',
    },
  })

  useEffect(() => {
    if (open) reset(undefined, { keepDefaultValues: true })
  }, [open, reset])

  const empresaId = useWatch({ control, name: 'empresaId' })
  const tipo = useWatch({ control, name: 'tipo' })
  const plantillaId = useWatch({ control, name: 'plantillaId' })
  const empresaSel = empresas.data?.find((e) => e.id === empresaId)
  const tipoEfectivo: TipoOrganizacion = empresaSel?.tipo_organizacion ?? tipo

  // Plantillas ordenadas: primero las recomendadas para el tipo de organización
  const lista = useMemo(() => {
    const ps = plantillas.data ?? []
    return [...ps].sort((a, b) => {
      const ra = a.tipo_organizacion === tipoEfectivo ? 0 : a.tipo_organizacion === null ? 1 : 2
      const rb = b.tipo_organizacion === tipoEfectivo ? 0 : b.tipo_organizacion === null ? 1 : 2
      return ra - rb || a.nombre.localeCompare(b.nombre)
    })
  }, [plantillas.data, tipoEfectivo])

  // Al cambiar el tipo, preseleccionar la plantilla recomendada principal
  useEffect(() => {
    const rec = (plantillas.data ?? []).find((p) => p.codigo === tipoEfectivo)
    if (rec) setValue('plantillaId', rec.id)
  }, [tipoEfectivo, plantillas.data, setValue])

  const onSubmit = handleSubmit(async (d) => {
    const plantaExistente = empresaSel?.plantas.find((p) => p.nombre.toLowerCase() === d.sede.toLowerCase())
    try {
      const r = await crear.mutateAsync({
        empresa: d.empresaId
          ? { id: d.empresaId }
          : { nombre: d.empresaNombre, tipo_organizacion: d.tipo, sector: d.sector },
        planta: plantaExistente ? { id: plantaExistente.id } : { nombre: d.sede || undefined },
        auditoria: {
          titulo: d.titulo,
          areas: d.areas || null,
          objetivos: d.objetivos || null,
          alcance: d.alcance || null,
          auditor_responsable: d.auditor_responsable || null,
          personal_auditado: d.personal_auditado || null,
          fecha_inicio: d.fecha_inicio || null,
          fecha_fin: d.fecha_fin || null,
          estado: 'planificacion',
        },
        plantillaId: d.plantillaId || undefined,
      })
      toast.success(`Auditoría ${r.codigo} creada`, {
        description: r.preguntas ? `Se cargaron ${r.preguntas} preguntas al checklist.` : 'Checklist vacío: puede importar un Excel.',
      })
      setActivaId(r.id)
      onOpenChange(false)
    } catch (e) {
      toast.error('No se pudo crear la auditoría', { description: (e as Error).message })
    }
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Nueva auditoría"
      description="Registre la organización auditada y seleccione el checklist según su tipo."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={onSubmit} disabled={crear.isPending}>
            {crear.isPending && <Loader2 className="animate-spin" />}
            Crear auditoría
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit} className="grid gap-6" noValidate>
        <section className="grid gap-4">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">1. Organización auditada</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Organización" htmlFor="empresaId">
              <Select id="empresaId" {...register('empresaId')}>
                <option value="">+ Registrar nueva organización</option>
                {empresas.data?.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre} ({TIPO_ORGANIZACION[e.tipo_organizacion].label})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Sede / planta / área" htmlFor="sede" hint="Opcional. Ej.: Planta 2, Campus central.">
              <Input id="sede" list="sedes" {...register('sede')} />
              <datalist id="sedes">
                {empresaSel?.plantas.map((p) => <option key={p.id} value={p.nombre} />)}
              </datalist>
            </Field>
          </div>

          {!empresaId && (
            <div className="grid gap-4 rounded-md border border-line bg-slate-50/60 p-4 sm:grid-cols-2">
              <Field label="Nombre de la organización" htmlFor="empresaNombre" required error={errors.empresaNombre?.message}>
                <Input id="empresaNombre" aria-invalid={!!errors.empresaNombre} {...register('empresaNombre')} />
              </Field>
              <Field label="Sector / giro" htmlFor="sector" hint="Ej.: Comercio, Manufactura, Educación media.">
                <Input id="sector" {...register('sector')} />
              </Field>
              <fieldset className="sm:col-span-2">
                <legend className="mb-1.5 text-xs font-medium text-slate-700">
                  Tipo de organización <span className="text-red-600">*</span>
                </legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {TIPOS.map((t) => (
                    <label
                      key={t}
                      className={cn(
                        'cursor-pointer rounded-md border bg-white p-3 text-sm transition-colors',
                        tipo === t ? 'border-blue-600 ring-2 ring-blue-600/20' : 'border-line hover:border-slate-300',
                      )}
                    >
                      <input type="radio" value={t} className="sr-only" {...register('tipo')} />
                      <span className="font-medium text-slate-900">{TIPO_ORGANIZACION[t].label}</span>
                      <span className="mt-1 block text-xs text-slate-500">{TIPO_ORGANIZACION[t].ayuda}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          )}
        </section>

        <section className="grid gap-4">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">2. Datos de la auditoría</h3>
          <Field label="Título" htmlFor="titulo" required error={errors.titulo?.message}>
            <Input id="titulo" aria-invalid={!!errors.titulo} {...register('titulo')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Auditor responsable" htmlFor="auditor_responsable">
              <Input id="auditor_responsable" {...register('auditor_responsable')} />
            </Field>
            <Field label="Personal auditado / contactos" htmlFor="personal_auditado" hint="Ej.: Gerente de TI, coordinador.">
              <Input id="personal_auditado" {...register('personal_auditado')} />
            </Field>
            <Field label="Fecha de inicio" htmlFor="fecha_inicio">
              <Input id="fecha_inicio" type="date" {...register('fecha_inicio')} />
            </Field>
            <Field label="Fecha de fin (estimada)" htmlFor="fecha_fin" error={errors.fecha_fin?.message}>
              <Input id="fecha_fin" type="date" aria-invalid={!!errors.fecha_fin} {...register('fecha_fin')} />
            </Field>
          </div>
          <Field label="Áreas evaluadas" htmlFor="areas">
            <Input id="areas" placeholder="Ej.: Infraestructura, accesos, respaldos, red" {...register('areas')} />
          </Field>
          <Field label="Objetivos" htmlFor="objetivos">
            <Textarea id="objetivos" rows={3} {...register('objetivos')} />
          </Field>
          <Field label="Alcance" htmlFor="alcance" hint="Qué sedes, sistemas y equipos incluye la auditoría.">
            <Textarea id="alcance" rows={2} {...register('alcance')} />
          </Field>
        </section>

        <section className="grid gap-3">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">3. Checklist inicial</h3>
          <div className="grid gap-2">
            {lista.map((p) => {
              const recomendada = p.tipo_organizacion === tipoEfectivo
              const n = p.plantilla_preguntas[0]?.count ?? 0
              return (
                <label
                  key={p.id}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm',
                    plantillaId === p.id ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20' : 'border-line hover:border-slate-300',
                  )}
                >
                  <input type="radio" value={p.id} className="mt-1 accent-blue-600" {...register('plantillaId')} />
                  <span className="flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                      {p.nombre}
                      {recomendada && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-medium text-white">
                          <Star className="size-3" aria-hidden /> Recomendada
                        </span>
                      )}
                      <span className="text-xs font-normal text-slate-500">{n} preguntas</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">{p.descripcion}</span>
                  </span>
                  {plantillaId === p.id && <CheckCircle2 className="size-4 text-blue-600" aria-hidden />}
                </label>
              )
            })}
            <label
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm',
                plantillaId === '' ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20' : 'border-line hover:border-slate-300',
              )}
            >
              <input type="radio" value="" className="mt-1 accent-blue-600" {...register('plantillaId')} />
              <span className="flex-1">
                <span className="flex items-center gap-2 font-medium text-slate-900">
                  <FileSpreadsheet className="size-4 text-slate-500" aria-hidden /> Sin plantilla
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  El checklist inicia vacío; podrá importar su propio Excel o agregar preguntas manualmente.
                </span>
              </span>
            </label>
          </div>
        </section>
      </form>
    </Dialog>
  )
}
