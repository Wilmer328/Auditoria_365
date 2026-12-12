import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Lock, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/form'
import { supabase } from '@/lib/supabase'
import { useAuth } from './AuthProvider'

const esquema = z.object({
  email: z.string().trim().email('Ingrese un correo válido'),
  password: z.string().min(1, 'Ingrese su contraseña'),
})
type Datos = z.infer<typeof esquema>

export function LoginPage() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Datos>({ resolver: zodResolver(esquema) })

  if (session) return <Navigate to="/" replace />

  const onSubmit = async (d: Datos) => {
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email: d.email, password: d.password })
    if (error) {
      setError(error.message === 'Invalid login credentials' ? 'Correo o contraseña incorrectos.' : error.message)
      return
    }
    const desde = (location.state as { desde?: string } | null)?.desde ?? '/'
    navigate(desde, { replace: true })
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(420px,520px)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-navy-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="text-lg font-semibold tracking-tight">AutoAudit 365</span>
        </div>
        <div className="max-w-lg">
          <h1 className="text-3xl leading-tight font-semibold">
            Auditoría informática automatizada, trazable y basada en evidencias.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Gestione auditorías, checklists ISO/IEC 27001:2022, riesgos, hallazgos e informes profesionales desde una
            sola plataforma. El criterio del auditor siempre valida los resultados.
          </p>
          <ul className="mt-8 grid gap-3 text-sm text-slate-200">
            {[
              'Cálculo automático de cumplimiento',
              'Matriz de riesgos probabilidad × impacto',
              'Bitácora completa de cambios',
              'Informes en PDF y Word',
            ].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-blue-300" aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-slate-400">Proyecto académico · Auditoría Informática · CEUTEC Honduras</p>
      </aside>

      <main className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <Logo />
            <span className="text-lg font-semibold tracking-tight text-navy-900">AutoAudit 365</span>
          </div>
          <h2 className="text-xl font-semibold text-navy-900">Iniciar sesión</h2>
          <p className="mt-1 text-sm text-slate-500">Ingrese con su cuenta autorizada.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 grid gap-4" noValidate>
            <Field label="Correo electrónico" htmlFor="email" error={errors.email?.message}>
              <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register('email')} />
            </Field>
            <Field label="Contraseña" htmlFor="password" error={errors.password?.message}>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
            </Field>
            {error && (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" disabled={isSubmitting} className="mt-2">
              {isSubmitting ? <Loader2 className="animate-spin" /> : <Lock />}
              Ingresar
            </Button>
          </form>
          <p className="mt-8 text-xs leading-relaxed text-slate-500">
            El acceso está restringido a usuarios autorizados. Toda la actividad queda registrada en la bitácora del
            sistema.
          </p>
        </div>
      </main>
    </div>
  )
}

/** Logo: lupa con un check (revisar y verificar), en gris carbón y vino. Mismo diseño que public/favicon.svg. */
export function Logo({ className = 'size-8', fondo = '#2b3036', trazo = '#e8c4ca' }: { className?: string; fondo?: string; trazo?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="7" fill={fondo} />
      <circle cx="14" cy="14" r="7.5" fill="none" stroke={trazo} strokeWidth="2.2" />
      <path d="M10.6 14.3l2.4 2.4 4.4-4.9" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19.6 19.6l5.2 5.2" stroke={trazo} strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  )
}
