import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { check, supabase } from '@/lib/supabase'
import type { TablesInsert, TablesUpdate } from '@/types/database'
import type { RolMiembro, TipoOrganizacion } from '@/lib/labels'

export function useEmpresas() {
  return useQuery({
    queryKey: ['empresas'],
    queryFn: async () =>
      check(await supabase.from('empresas').select('id, nombre, tipo_organizacion, sector, plantas(id, nombre)').order('nombre')),
  })
}

export function usePlantillas() {
  return useQuery({
    queryKey: ['plantillas'],
    queryFn: async () =>
      check(
        await supabase
          .from('plantillas')
          .select('id, codigo, nombre, descripcion, tipo_organizacion, plantilla_preguntas(count)')
          .order('nombre'),
      ),
  })
}

export function useAuditoria(id: string | undefined) {
  return useQuery({
    queryKey: ['auditoria', id],
    enabled: !!id,
    queryFn: async () =>
      check(
        await supabase
          .from('auditorias')
          .select('*, empresas(id, nombre, tipo_organizacion, sector), plantas(id, nombre), auditoria_miembros(usuario_id, rol_en_auditoria, perfiles(nombre, email, rol))')
          .eq('id', id!)
          .single(),
      ),
  })
}

export function usePerfiles() {
  return useQuery({
    queryKey: ['perfiles'],
    queryFn: async () => check(await supabase.from('perfiles').select('id, nombre, email, rol, activo').order('nombre')),
  })
}

export interface NuevaAuditoria {
  empresa: { id?: string; nombre?: string; tipo_organizacion?: TipoOrganizacion; sector?: string }
  planta: { id?: string; nombre?: string }
  auditoria: Omit<TablesInsert<'auditorias'>, 'empresa_id' | 'planta_id'>
  plantillaId?: string
}

export function useCrearAuditoria() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (d: NuevaAuditoria) => {
      let empresaId = d.empresa.id
      if (!empresaId) {
        const e = check(
          await supabase
            .from('empresas')
            .insert({ nombre: d.empresa.nombre!, tipo_organizacion: d.empresa.tipo_organizacion!, sector: d.empresa.sector || null })
            .select('id')
            .single(),
        )
        empresaId = e.id
      }
      let plantaId = d.planta.id ?? null
      if (!plantaId && d.planta.nombre) {
        const p = check(
          await supabase.from('plantas').insert({ empresa_id: empresaId, nombre: d.planta.nombre }).select('id').single(),
        )
        plantaId = p.id
      }
      const a = check(
        await supabase
          .from('auditorias')
          .insert({ ...d.auditoria, empresa_id: empresaId, planta_id: plantaId })
          .select('id, codigo')
          .single(),
      )
      let preguntas = 0
      if (d.plantillaId) {
        preguntas = check(await supabase.rpc('aplicar_plantilla', { p_auditoria: a.id, p_plantilla: d.plantillaId }))
      }
      return { ...a, preguntas }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auditorias'] })
      qc.invalidateQueries({ queryKey: ['empresas'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useActualizarAuditoria(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (cambios: TablesUpdate<'auditorias'>) =>
      check(await supabase.from('auditorias').update(cambios).eq('id', id).select('id').single()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auditoria', id] })
      qc.invalidateQueries({ queryKey: ['auditorias'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useEliminarAuditoria() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const r = check(await supabase.from('auditorias').delete().eq('id', id).select('id'))
      if (!r.length) throw new Error('No tiene permisos para eliminar esta auditoría')
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auditorias'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useActualizarEmpresa() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...cambios }: TablesUpdate<'empresas'> & { id: string }) =>
      check(await supabase.from('empresas').update(cambios).eq('id', id).select('id').single()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auditoria'] })
      qc.invalidateQueries({ queryKey: ['auditorias'] })
      qc.invalidateQueries({ queryKey: ['empresas'] })
    },
  })
}

export function useMiembros(auditoriaId: string) {
  const qc = useQueryClient()
  const invalidar = () => {
    qc.invalidateQueries({ queryKey: ['auditoria', auditoriaId] })
    qc.invalidateQueries({ queryKey: ['auditorias'] })
  }
  const agregar = useMutation({
    mutationFn: async (d: { usuario_id: string; rol_en_auditoria: RolMiembro }) =>
      check(await supabase.from('auditoria_miembros').insert({ auditoria_id: auditoriaId, ...d }).select()),
    onSuccess: invalidar,
  })
  const quitar = useMutation({
    mutationFn: async (usuarioId: string) => {
      const r = check(
        await supabase.from('auditoria_miembros').delete().eq('auditoria_id', auditoriaId).eq('usuario_id', usuarioId).select(),
      )
      if (!r.length) throw new Error('No tiene permisos para quitar miembros')
    },
    onSuccess: invalidar,
  })
  return { agregar, quitar }
}

export function useAplicarPlantilla(auditoriaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (plantillaId: string) =>
      check(await supabase.rpc('aplicar_plantilla', { p_auditoria: auditoriaId, p_plantilla: plantillaId })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['checklist', auditoriaId] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
