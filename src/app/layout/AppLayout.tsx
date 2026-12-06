import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import * as DM from '@radix-ui/react-dropdown-menu'
import { ChevronDown, FlaskConical, KeyRound, LogOut, Menu, X } from 'lucide-react'
import { Logo } from '@/features/auth/LoginPage'
import { useAuth } from '@/features/auth/AuthProvider'
import { CambiarContrasenaDialog } from '@/features/auth/CambiarContrasenaDialog'
import { useAuditoriaActiva } from '@/features/auditorias/AuditoriaActiva'
import { ROL_USUARIO } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { NAVEGACION } from './navegacion'

export function AppLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const location = useLocation()
  useEffect(() => setMenuAbierto(false), [location.pathname])

  return (
    <div className="min-h-screen">
      {/* Sidebar escritorio */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {/* Sidebar móvil */}
      {menuAbierto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setMenuAbierto(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw]">
            <Sidebar onClose={() => setMenuAbierto(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <Topbar onMenu={() => setMenuAbierto(true)} />
        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function Sidebar({ onClose }: { onClose?: () => void }) {
  const { esAdmin } = useAuth()
  return (
    <nav className="flex h-full flex-col bg-navy-900 text-slate-300" aria-label="Navegación principal">
      <div className="flex h-16 items-center justify-between gap-2 border-b border-white/10 px-5">
        <div className="flex items-center gap-2.5">
          <Logo />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-white">AutoAudit 365</p>
            <p className="text-[11px] text-slate-400">Auditoría informática</p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:text-white" aria-label="Cerrar menú">
            <X className="size-5" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        {NAVEGACION.map((g) => {
          const items = g.items.filter((i) => !i.soloAdmin || esAdmin)
          if (!items.length) return null
          return (
            <div key={g.grupo} className="mb-5">
              <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{g.grupo}</p>
              <ul className="grid gap-0.5">
                {items.map((item) =>
                  item.disponible ? (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                            isActive ? 'bg-white/10 font-medium text-white' : 'hover:bg-white/5 hover:text-white',
                          )
                        }
                      >
                        <item.icon className="size-4 shrink-0" aria-hidden />
                        {item.label}
                      </NavLink>
                    </li>
                  ) : (
                    <li key={item.to}>
                      <span
                        className="flex cursor-not-allowed items-center gap-3 rounded-md px-3 py-2 text-sm text-slate-500"
                        title="Módulo en desarrollo"
                        aria-disabled
                      >
                        <item.icon className="size-4 shrink-0" aria-hidden />
                        <span className="flex-1">{item.label}</span>
                        <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] tracking-wide text-slate-500 uppercase">
                          Pronto
                        </span>
                      </span>
                    </li>
                  ),
                )}
              </ul>
            </div>
          )
        })}
      </div>
      <p className="border-t border-white/10 px-5 py-3 text-[11px] text-slate-500">ISO/IEC 27001:2022 · COBIT 2019</p>
    </nav>
  )
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const { perfil, cerrarSesion } = useAuth()
  const [cambiarClave, setCambiarClave] = useState(false)
  const { auditorias, activa, setActivaId } = useAuditoriaActiva()
  const iniciales = (perfil?.nombre ?? '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <button onClick={onMenu} className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Abrir menú">
        <Menu className="size-5" />
      </button>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <label htmlFor="auditoria-activa" className="hidden text-xs font-medium text-slate-500 md:block">
          Auditoría activa
        </label>
        {auditorias.length > 0 ? (
          <select
            id="auditoria-activa"
            value={activa?.id ?? ''}
            onChange={(e) => setActivaId(e.target.value)}
            className="h-9 max-w-full min-w-0 truncate rounded-md border border-line bg-white pr-8 pl-3 text-sm font-medium text-slate-800 shadow-sm sm:max-w-md"
          >
            {auditorias.map((a) => (
              <option key={a.id} value={a.id}>
                {a.codigo} · {a.empresas?.nombre} — {a.titulo}
                {a.es_demo ? ' (DEMO)' : ''}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-sm text-slate-500">Sin auditorías asignadas</span>
        )}
        {activa?.es_demo && (
          <span className="hidden items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-800 sm:inline-flex">
            <FlaskConical className="size-3" aria-hidden /> Demostración
          </span>
        )}
      </div>

      <DM.Root>
        <DM.Trigger className="flex items-center gap-2 rounded-md py-1 pr-1 pl-1.5 hover:bg-slate-100">
          <span className="grid size-8 place-items-center rounded-full bg-navy-800 text-xs font-semibold text-white">
            {iniciales}
          </span>
          <span className="hidden text-left leading-tight md:block">
            <span className="block text-sm font-medium text-slate-800">{perfil?.nombre}</span>
            <span className="block text-xs text-slate-500">{perfil ? ROL_USUARIO[perfil.rol] : ''}</span>
          </span>
          <ChevronDown className="size-4 text-slate-400" aria-hidden />
        </DM.Trigger>
        <DM.Portal>
          <DM.Content
            align="end"
            sideOffset={6}
            className="z-50 min-w-56 rounded-md border border-line bg-white p-1 text-sm shadow-lg"
          >
            <div className="px-3 py-2">
              <p className="font-medium text-slate-900">{perfil?.nombre}</p>
              <p className="truncate text-xs text-slate-500">{perfil?.email}</p>
            </div>
            <DM.Separator className="my-1 h-px bg-line" />
            <DM.Item
              onSelect={() => setCambiarClave(true)}
              className="flex cursor-pointer items-center gap-2 rounded px-3 py-2 text-slate-700 outline-none data-highlighted:bg-slate-100"
            >
              <KeyRound className="size-4" aria-hidden /> Cambiar contraseña
            </DM.Item>
            <DM.Item
              onSelect={cerrarSesion}
              className="flex cursor-pointer items-center gap-2 rounded px-3 py-2 text-slate-700 outline-none data-highlighted:bg-slate-100"
            >
              <LogOut className="size-4" aria-hidden /> Cerrar sesión
            </DM.Item>
          </DM.Content>
        </DM.Portal>
      </DM.Root>
      <CambiarContrasenaDialog open={cambiarClave} onOpenChange={setCambiarClave} />
    </header>
  )
}
