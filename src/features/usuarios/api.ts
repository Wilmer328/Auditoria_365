import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { check, clienteAltaUsuarios, supabase } from '@/lib/supabase'
import type { RolUsuario } from '@/lib/labels'

export function useUsuarios() {
  return useQuery({
    queryKey: ['usuarios'],
    queryFn: async () =>
      check(await supabase.from('perfiles')
        .select('id, nombre, email, rol, activo, created_at, auditoria_miembros(rol_en_auditoria, auditorias(codigo))')
        .order('created_at')),
  })
}
export type Usuario = NonNullable<ReturnType<typeof useUsuarios>['data']>[number]

function useInvalidar() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['usuarios'] })
    qc.invalidateQueries({ queryKey: ['perfiles'] })
  }
}

type Cambio = { id: string; rol?: RolUsuario; activo?: boolean; nombre?: string }

export function useActualizarUsuario() {
  const qc = useQueryClient()
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async ({ id, ...d }: Cambio) =>
      check(await supabase.from('perfiles').update(d).eq('id', id).select('id').single()),
    // Actualización optimista: la interfaz cambia al instante y se revierte si la base de datos lo rechaza
    onMutate: async ({ id, ...d }) => {
      await qc.cancelQueries({ queryKey: ['usuarios'] })
      const previo = qc.getQueryData<Usuario[]>(['usuarios'])
      qc.setQueryData<Usuario[]>(['usuarios'], (l) => l?.map((u) => (u.id === id ? { ...u, ...d } : u)))
      return { previo }
    },
    onError: (_e, _v, ctx) => ctx?.previo && qc.setQueryData(['usuarios'], ctx.previo),
    onSettled: invalidar,
  })
}

export const reglaContrasena = (p: string) => p.length >= 8 && /[a-zA-Z]/.test(p) && /\d/.test(p)

/**
 * Crea la cuenta con el registro público de Supabase (clave pública) y luego asigna el rol
 * con la sesión del administrador (las políticas RLS solo permiten cambiar roles a un admin).
 */
export function useCrearUsuario() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async ({ nombre, email, password, rol }: { nombre: string; email: string; password: string; rol: RolUsuario }) => {
      const { data, error } = await clienteAltaUsuarios().auth.signUp({ email, password, options: { data: { nombre } } })
      if (error) throw new Error(/already registered|already exists/i.test(error.message) ? 'Ya existe una cuenta con ese correo' : error.message)
      // Con confirmación de correo activa, un correo ya registrado devuelve un usuario sin identidades
      if (!data.user || data.user.identities?.length === 0) throw new Error('Ya existe una cuenta con ese correo')
      if (rol !== 'consulta') check(await supabase.from('perfiles').update({ rol }).eq('id', data.user.id).select('id').single())
      return { requiereConfirmacion: !data.session }
    },
    onSettled: invalidar,
  })
}
