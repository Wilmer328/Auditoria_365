import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import * as DM from '@radix-ui/react-dropdown-menu'
import { ChevronDown, FlaskConical, KeyRound, LogOut, Menu, X } from 'lucide-react'
import { Logo } from '@/features/auth/LoginPage'
import { useAuth } from '@/features/auth/AuthProvider'
import { CambiarContrasenaDialog } from '@/features/auth/CambiarContrasenaDialog'
import { useAuditoriaActiva } from '@/features/auditorias/AuditoriaActiva'
import { ROL_USUARIO } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { NAVEGACION, type ItemNav } from './navegacion'

const ANCHO = 'mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8'

/** Grupos del menú visibles para el usuario actual (los de administración solo para admin). */
function useMenu() {
  const { esAdmin } = useAuth()
  return NAVEGACION.map((g) => ({ ...g, items: g.items.filter((i) => i.disponible && (!i.soloAdmin || esAdmin)) })).filter((g) => g.items.length)
}

const rutaActiva = (item: ItemNav, path: string) => (item.to === '/' ? path === '/' : path === item.to || path.startsWith(item.to + '/'))

export function AppLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const location = useLocation()
  useEffect(() => setMenuAbierto(false), [location.pathname])

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 shadow-sm">
        <BarraPrincipal menuAbierto={menuAbierto} onMenu={() => setMenuAbierto(!menuAbierto)} />
        {menuAbierto && <MenuMovil />}
        <BarraContexto />
      </header>
      <main className={cn(ANCHO, 'py-6')}>
        <Outlet />
      </main>
    </div>
  )
}

// ------------------------------------------------------------ barra principal (gris carbón)
function BarraPrincipal({ menuAbierto, onMenu }: { menuAbierto: boolean; onMenu: () => void }) {
  const grupos = useMenu()
  const { pathname } = useLocation()

  return (
    <div className="bg-grafito-900 text-slate-200">
      <div className={cn(ANCHO, 'flex h-14 items-center gap-4')}>
        <button
          onClick={onMenu}
          className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuAbierto}
        >
          {menuAbierto ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>

        <NavLink to="/" className="flex shrink-0 items-center gap-2.5">
          <Logo className="size-8" fondo="#3a4048" trazo="#e8c4ca" />
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-white">AutoAudit 365</span>
            <span className="hidden text-[11px] text-slate-400 sm:block">ISO/IEC 27001:2022 · COBIT 2019</span>
          </span>
        </NavLink>

        <nav className="ml-4 hidden h-full items-stretch gap-1 lg:flex" aria-label="Navegación principal">
          {grupos.map((g) =>
            g.items.length === 1 ? (
              <EnlaceSuperior key={g.grupo} item={g.items[0]} />
            ) : (
              <GrupoSuperior key={g.grupo} titulo={g.grupo} items={g.items} activo={g.items.some((i) => rutaActiva(i, pathname))} />
            ),
          )}
        </nav>

        <div className="ml-auto">
          <MenuUsuario />
        </div>
      </div>
    </div>
  )
}

const claseSuperior = (activo: boolean) =>
  cn(
    'flex items-center gap-1.5 border-b-2 px-3 text-sm transition-colors outline-none focus-visible:bg-white/10',
    activo ? 'border-vino-200 font-medium text-white' : 'border-transparent text-slate-300 hover:text-white',
  )

function EnlaceSuperior({ item }: { item: ItemNav }) {
  return (
    <NavLink to={item.to} end={item.to === '/'} className={({ isActive }) => claseSuperior(isActive)}>
      <item.icon className="size-4" aria-hidden />
      {item.label}
    </NavLink>
  )
}

function GrupoSuperior({ titulo, items, activo }: { titulo: string; items: ItemNav[]; activo: boolean }) {
  const { pathname } = useLocation()
  return (
    <DM.Root modal={false}>
      <DM.Trigger className={cn(claseSuperior(activo), 'data-[state=open]:text-white')}>
        {titulo}
        <ChevronDown className="size-3.5 opacity-70" aria-hidden />
      </DM.Trigger>
      <DM.Portal>
        <DM.Content align="start" sideOffset={0} className="z-50 min-w-60 rounded-b-md border border-t-0 border-line bg-white p-1 text-sm shadow-lg">
          {items.map((item) => {
            const actual = rutaActiva(item, pathname)
            return (
              <DM.Item key={item.to} asChild>
                <Link
                  to={item.to}
                  aria-current={actual ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded px-3 py-2 outline-none data-highlighted:bg-slate-100',
                    actual ? 'bg-slate-100 font-medium text-grafito-900' : 'text-slate-700',
                  )}
                >
                  <span className={cn('h-4 w-0.5 shrink-0 rounded-full', actual ? 'bg-vino-700' : 'bg-transparent')} aria-hidden />
                  <item.icon className="size-4 shrink-0 text-slate-500" aria-hidden />
                  {item.label}
                </Link>
              </DM.Item>
            )
          })}
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  )
}

// ------------------------------------------------------------ menú en pantallas pequeñas
function MenuMovil() {
  const grupos = useMenu()
  return (
    <nav className="max-h-[calc(100vh-3.5rem)] overflow-y-auto border-t border-white/10 bg-grafito-900 lg:hidden" aria-label="Navegación principal">
      <div className={cn(ANCHO, 'grid gap-4 py-4 sm:grid-cols-2')}>
        {grupos.map((g) => (
          <div key={g.grupo}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{g.grupo}</p>
            <ul className="grid gap-0.5">
              {g.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-md border-l-2 px-3 py-2 text-sm',
                        isActive ? 'border-vino-200 bg-white/10 font-medium text-white' : 'border-transparent text-slate-300 hover:bg-white/5 hover:text-white',
                      )
                    }
                  >
                    <item.icon className="size-4 shrink-0" aria-hidden />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  )
}

// ------------------------------------------------------------ franja de contexto (auditoría activa)
function BarraContexto() {
  const { auditorias, activa, setActivaId } = useAuditoriaActiva()
  return (
    <div className="border-b border-line bg-white">
      <div className={cn(ANCHO, 'flex h-12 items-center gap-2')}>
        <label htmlFor="auditoria-activa" className="hidden text-xs font-medium text-slate-500 md:block">
          Auditoría activa
        </label>
        {auditorias.length > 0 ? (
          <select
            id="auditoria-activa"
            value={activa?.id ?? ''}
            onChange={(e) => setActivaId(e.target.value)}
            className="h-8 max-w-full min-w-0 truncate rounded-md border border-line bg-white pr-8 pl-3 text-sm font-medium text-slate-800 shadow-sm sm:max-w-md"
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
    </div>
  )
}

// ------------------------------------------------------------ menú del usuario
function MenuUsuario() {
  const { perfil, cerrarSesion } = useAuth()
  const [cambiarClave, setCambiarClave] = useState(false)
  const iniciales = (perfil?.nombre ?? '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <>
      <DM.Root>
        <DM.Trigger className="flex items-center gap-2 rounded-md py-1 pr-1 pl-1.5 hover:bg-white/10">
          <span className="grid size-8 place-items-center rounded-full bg-grafito-700 text-xs font-semibold text-white ring-1 ring-white/15">
            {iniciales}
          </span>
          <span className="hidden text-left leading-tight md:block">
            <span className="block text-sm font-medium text-white">{perfil?.nombre}</span>
            <span className="block text-xs text-slate-400">{perfil ? ROL_USUARIO[perfil.rol] : ''}</span>
          </span>
          <ChevronDown className="size-4 text-slate-400" aria-hidden />
        </DM.Trigger>
        <DM.Portal>
          <DM.Content align="end" sideOffset={6} className="z-50 min-w-56 rounded-md border border-line bg-white p-1 text-sm shadow-lg">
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
    </>
  )
}
