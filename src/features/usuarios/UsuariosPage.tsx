import { useState } from 'react'
import { toast } from 'sonner'
import { Info, Loader2, Plus, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input, Select } from '@/components/ui/form'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { ErrorState, Loading, PageHeader } from '@/components/shared'
import { useAuth } from '@/features/auth/AuthProvider'
import { ROL_MIEMBRO, ROL_USUARIO, type RolUsuario } from '@/lib/labels'
import { fecha } from '@/lib/utils'
import { reglaContrasena, useActualizarUsuario, useCrearUsuario, useUsuarios } from './api'

const AYUDA_ROL: Record<RolUsuario, string> = {
  admin: 'Acceso total: usuarios, plantillas, bitácora y todas las auditorías.',
  auditor: 'Crea auditorías y edita aquellas en las que es líder o auditor.',
  consulta: 'Solo lectura de las auditorías en las que participa. Puede generar informes.',
}

export function UsuariosPage() {
  const { perfil } = useAuth()
  const q = useUsuarios()
  const actualizar = useActualizarUsuario()
  const [nuevo, setNuevo] = useState(false)

  const cambiar = (id: string, d: { rol?: RolUsuario; activo?: boolean }, msg: string) =>
    actualizar.mutate({ id, ...d }, { onSuccess: () => toast.success(msg), onError: (e) => toast.error('No se pudo actualizar', { description: e.message }) })

  return (
    <>
      <PageHeader
        title="Usuarios y roles"
        description="Administre las cuentas y su rol global. El acceso a cada auditoría se asigna en su equipo (Auditorías → detalle)."
        actions={<Button onClick={() => setNuevo(true)}><UserPlus /> Nuevo usuario</Button>}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {(Object.keys(ROL_USUARIO) as RolUsuario[]).map((r) => (
          <div key={r} className="rounded-lg border border-line bg-white p-3">
            <p className="text-sm font-semibold text-navy-900">{ROL_USUARIO[r]} <span className="font-normal text-slate-500">· {q.data?.filter((u) => u.rol === r && u.activo).length ?? 0} activo(s)</span></p>
            <p className="mt-1 text-xs text-slate-500">{AYUDA_ROL[r]}</p>
          </div>
        ))}
      </div>

      {q.isLoading && <Loading />}
      {q.error && <ErrorState error={q.error} />}
      {q.data && (
        <Card>
          <Table>
            <THead><TR><TH>Usuario</TH><TH>Rol</TH><TH>Auditorías</TH><TH>Alta</TH><TH>Estado</TH></TR></THead>
            <TBody>
              {q.data.map((u) => {
                const yo = u.id === perfil?.id
                return (
                  <TR key={u.id} className={u.activo ? '' : 'bg-slate-50 text-slate-500'}>
                    <TD>
                      <p className="font-medium text-slate-900">{u.nombre} {yo && <Badge tone="blue">Usted</Badge>}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </TD>
                    <TD>
                      <Select aria-label={`Rol de ${u.nombre}`} className="w-40" value={u.rol}
                        onChange={(e) => cambiar(u.id, { rol: e.target.value as RolUsuario }, `${u.nombre} ahora es ${ROL_USUARIO[e.target.value as RolUsuario]}`)}>
                        {Object.entries(ROL_USUARIO).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </Select>
                    </TD>
                    <TD>
                      {u.auditoria_miembros.length ? (
                        <div className="flex flex-wrap gap-1">
                          {u.auditoria_miembros.map((m, i) => (
                            <Badge key={i} tone="neutral">{m.auditorias?.codigo} · {ROL_MIEMBRO[m.rol_en_auditoria]}</Badge>
                          ))}
                        </div>
                      ) : <span className="text-xs text-slate-400">Ninguna</span>}
                    </TD>
                    <TD className="whitespace-nowrap">{fecha(u.created_at)}</TD>
                    <TD>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
                        <input type="checkbox" className="accent-blue-600" checked={u.activo}
                          aria-label={`Cuenta activa de ${u.nombre}`}
                          onChange={(e) => cambiar(u.id, { activo: e.target.checked }, e.target.checked ? `${u.nombre} reactivado` : `${u.nombre} desactivado`)} />
                        {u.activo ? 'Activa' : 'Desactivada'}
                      </label>
                    </TD>
                  </TR>
                )
              })}
            </TBody>
          </Table>
        </Card>
      )}
      <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        Una cuenta desactivada pierde el acceso a todos los datos de inmediato (lo aplica la base de datos). Siempre debe quedar al menos un administrador activo.
      </p>

      <NuevoUsuarioDialog open={nuevo} onOpenChange={setNuevo} />
    </>
  )
}

function NuevoUsuarioDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const crear = useCrearUsuario()
  const [f, setF] = useState({ nombre: '', email: '', password: '', rol: 'auditor' as RolUsuario })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))

  const enviar = async () => {
    if (f.nombre.trim().length < 3) return toast.error('Indique el nombre completo')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) return toast.error('Correo electrónico no válido')
    if (!reglaContrasena(f.password)) return toast.error('La contraseña debe tener al menos 8 caracteres, con letras y números')
    try {
      const r = await crear.mutateAsync({ nombre: f.nombre.trim(), email: f.email.trim().toLowerCase(), password: f.password, rol: f.rol })
      toast.success(`Cuenta creada para ${f.nombre.trim()}`, {
        description: r.requiereConfirmacion ? 'El usuario debe confirmar su correo antes de iniciar sesión.' : 'Comparta la contraseña temporal por un canal seguro.',
      })
      setF({ nombre: '', email: '', password: '', rol: 'auditor' })
      onOpenChange(false)
    } catch (e) {
      toast.error('No se pudo crear la cuenta', { description: (e as Error).message })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Nuevo usuario"
      description="Se crea la cuenta con una contraseña temporal. Luego asígnela a las auditorías que correspondan."
      footer={<>
        <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
        <Button onClick={enviar} disabled={crear.isPending}>{crear.isPending ? <Loader2 className="animate-spin" /> : <Plus />} Crear cuenta</Button>
      </>}
    >
      <div className="grid gap-4">
        <Field label="Nombre completo" htmlFor="u-nombre" required><Input id="u-nombre" value={f.nombre} onChange={(e) => set('nombre', e.target.value)} /></Field>
        <Field label="Correo electrónico" htmlFor="u-email" required><Input id="u-email" type="email" autoComplete="off" value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
        <Field label="Contraseña temporal" htmlFor="u-pass" required hint="Mínimo 8 caracteres, con letras y números.">
          <Input id="u-pass" type="password" autoComplete="new-password" value={f.password} onChange={(e) => set('password', e.target.value)} />
        </Field>
        <Field label="Rol" htmlFor="u-rol" hint={AYUDA_ROL[f.rol]}>
          <Select id="u-rol" value={f.rol} onChange={(e) => set('rol', e.target.value as RolUsuario)}>
            {Object.entries(ROL_USUARIO).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
      </div>
    </Dialog>
  )
}
