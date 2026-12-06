import type { LucideIcon } from 'lucide-react'
import {
  AlertTriangle,
  ClipboardCheck,
  FileSearch,
  FileText,
  FolderKanban,
  History,
  LayoutDashboard,
  ListChecks,
  MailWarning,
  Paperclip,
  PlugZap,
  Server,
  Users,
  Wrench,
} from 'lucide-react'

export interface ItemNav {
  to: string
  label: string
  icon: LucideIcon
  /** false = módulo aún no desarrollado (se muestra deshabilitado, sin simular funcionalidad). */
  disponible: boolean
  soloAdmin?: boolean
}

export const NAVEGACION: { grupo: string; items: ItemNav[] }[] = [
  {
    grupo: 'General',
    items: [{ to: '/', label: 'Dashboard ejecutivo', icon: LayoutDashboard, disponible: true }],
  },
  {
    grupo: 'Auditoría',
    items: [
      { to: '/auditorias', label: 'Auditorías', icon: FolderKanban, disponible: true },
      { to: '/checklist', label: 'Checklist', icon: ListChecks, disponible: true },
      { to: '/evidencias', label: 'Evidencias', icon: Paperclip, disponible: true },
      { to: '/activos', label: 'Activos', icon: Server, disponible: true },
      { to: '/hallazgos', label: 'Hallazgos', icon: FileSearch, disponible: true },
      { to: '/riesgos', label: 'Riesgos', icon: AlertTriangle, disponible: true },
      { to: '/tratamiento', label: 'Plan de tratamiento', icon: Wrench, disponible: true },
      { to: '/informes', label: 'Informes', icon: FileText, disponible: true },
    ],
  },
  {
    grupo: 'Programas',
    items: [{ to: '/phishing', label: 'Simulación de phishing', icon: MailWarning, disponible: true }],
  },
  {
    grupo: 'Administración',
    items: [
      { to: '/plantillas', label: 'Plantillas de checklist', icon: ClipboardCheck, disponible: true },
      { to: '/usuarios', label: 'Usuarios y roles', icon: Users, disponible: true, soloAdmin: true },
      { to: '/bitacora', label: 'Bitácora', icon: History, disponible: true },
      { to: '/integraciones', label: 'Integraciones', icon: PlugZap, disponible: true },
    ],
  },
]
