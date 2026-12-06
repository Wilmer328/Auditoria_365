import { useState } from 'react'
import { toast } from 'sonner'
import { KeyRound, Loader2 } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/form'
import { supabase } from '@/lib/supabase'
import { reglaContrasena } from '@/features/usuarios/api'
import { useAuth } from './AuthProvider'

/** Cambio de contraseña del propio usuario (p. ej. tras recibir una contraseña temporal). */
export function CambiarContrasenaDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { perfil } = useAuth()
  const [f, setF] = useState({ actual: '', nueva: '', repetir: '' })
  const [ocupado, setOcupado] = useState(false)

  const cerrar = (o: boolean) => { if (!o) setF({ actual: '', nueva: '', repetir: '' }); onOpenChange(o) }

  const enviar = async () => {
    if (!reglaContrasena(f.nueva)) return toast.error('La nueva contraseña debe tener al menos 8 caracteres, con letras y números')
    if (f.nueva !== f.repetir) return toast.error('Las contraseñas no coinciden')
    if (f.nueva === f.actual) return toast.error('La nueva contraseña debe ser distinta de la actual')
    setOcupado(true)
    try {
      // Verifica la contraseña actual antes de cambiarla
      const v = await supabase.auth.signInWithPassword({ email: perfil?.email ?? '', password: f.actual })
      if (v.error) throw new Error('La contraseña actual no es correcta')
      const { error } = await supabase.auth.updateUser({ password: f.nueva })
      if (error) throw new Error(error.message)
      toast.success('Contraseña actualizada')
      cerrar(false)
    } catch (e) {
      toast.error('No se pudo cambiar la contraseña', { description: (e as Error).message })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={cerrar} size="sm" title="Cambiar contraseña"
      footer={<>
        <Button variant="secondary" onClick={() => cerrar(false)}>Cancelar</Button>
        <Button onClick={enviar} disabled={ocupado}>{ocupado ? <Loader2 className="animate-spin" /> : <KeyRound />} Cambiar</Button>
      </>}
    >
      <div className="grid gap-4">
        <Field label="Contraseña actual" htmlFor="cp-actual">
          <Input id="cp-actual" type="password" autoComplete="current-password" value={f.actual} onChange={(e) => setF({ ...f, actual: e.target.value })} />
        </Field>
        <Field label="Nueva contraseña" htmlFor="cp-nueva" hint="Mínimo 8 caracteres, con letras y números.">
          <Input id="cp-nueva" type="password" autoComplete="new-password" value={f.nueva} onChange={(e) => setF({ ...f, nueva: e.target.value })} />
        </Field>
        <Field label="Repetir nueva contraseña" htmlFor="cp-rep">
          <Input id="cp-rep" type="password" autoComplete="new-password" value={f.repetir} onChange={(e) => setF({ ...f, repetir: e.target.value })} />
        </Field>
      </div>
    </Dialog>
  )
}
